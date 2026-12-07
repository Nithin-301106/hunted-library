/**
 * Web Audio API horror audio engine combining preloaded original WAV music & SFX
 * with procedural synthesis fallbacks and 4-bus volume control (Master, Music, SFX, Ambience).
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.ambientGain = null;

    this.muted = false;
    this.masterVolume = 0.9;
    this.musicVolume = 0.7;
    this.sfxVolume = 0.8;
    this.ambientVolume = 0.75;

    this.musicNodes = null;
    this.musicPlaying = false;
    this.ambientNodes = null;
    this.ambientPlaying = false;

    this.lastHeartbeat = 0;
    this.lastJumpScare = 0;
    this.buffers = new Map();
    this.pendingRawBuffers = new Map();
    this._noiseBuffer = null;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.masterGain);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = this.ambientVolume;
      this.ambientGain.connect(this.masterGain);

      this._decodePendingBuffers();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicPlaying && !this.musicNodes) {
      this.startMusic();
    }
    if (this.ambientPlaying && !this.ambientNodes) {
      this.startAmbient();
    }
  }

  suspendForBackground() {
    if (this.ctx && this.ctx.state === "running") {
      this.ctx.suspend().catch(() => {});
    }
  }

  resumeFromBackground() {
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  async _decodePendingBuffers() {
    if (!this.ctx || this.pendingRawBuffers.size === 0) return;
    const entries = Array.from(this.pendingRawBuffers.entries());
    this.pendingRawBuffers.clear();
    for (const [name, arrayBuffer] of entries) {
      try {
        const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer.slice(0));
        this.buffers.set(name, audioBuffer);
        if (name === "music_theme" && this.musicPlaying) {
          this.stopMusic(true);
          this.startMusic();
        } else if (name === "ambient_library" && this.ambientPlaying) {
          this.stopAmbient(true);
          this.startAmbient();
        }
      } catch {
        // Fallback synthesis handles undecoded assets cleanly
      }
    }
  }

  isMuted() {
    return this.muted;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVolume, this.ctx.currentTime, 0.04);
    }
    return this.muted;
  }

  setMasterVolume(volume) {
    this.masterVolume = Math.max(0, Math.min(1, Number(volume)));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVolume, this.ctx.currentTime, 0.04);
    }
  }

  setMusicVolume(volume) {
    this.musicVolume = Math.max(0, Math.min(1, Number(volume)));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.04);
    }
  }

  setSfxVolume(volume) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(volume)));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.04);
    }
  }

  setAmbientVolume(volume) {
    this.ambientVolume = Math.max(0, Math.min(1, Number(volume)));
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(this.ambientVolume, this.ctx.currentTime, 0.04);
    }
  }

  setVolume(volume) {
    this.setMasterVolume(volume);
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  async loadSound(name, url) {
    try {
      const res = await fetch(url);
      if (!res.ok) return false;
      const arrayBuffer = await res.arrayBuffer();
      if (!this.ctx) {
        this.pendingRawBuffers.set(name, arrayBuffer);
        return true;
      }
      const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
      this.buffers.set(name, audioBuffer);
      if (name === "music_theme" && this.musicPlaying) {
        this.stopMusic(true);
        this.startMusic();
      } else if (name === "ambient_library" && this.ambientPlaying) {
        this.stopAmbient(true);
        this.startAmbient();
      }
      return true;
    } catch {
      return false;
    }
  }

  playBuffer(name, volume = 0.7, bus = "sfx", rate = 1) {
    if (!this.ctx || !this.masterGain || this.muted) return false;
    const buffer = this.buffers.get(name);
    if (!buffer) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    const targetBus =
      bus === "music" ? this.musicGain : bus === "ambient" ? this.ambientGain : this.sfxGain;
    gain.connect(targetBus || this.masterGain);
    src.start();
    return true;
  }

  _getNoiseBuffer() {
    if (!this.ctx) return null;
    if (this._noiseBuffer) return this._noiseBuffer;
    const len = this.ctx.sampleRate * 1.5;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this._noiseBuffer = buf;
    return buf;
  }

  startMusic() {
    this.musicPlaying = true;
    if (!this.ctx || !this.musicGain || this.musicNodes) return;

    const themeBuffer = this.buffers.get("music_theme");
    if (themeBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = themeBuffer;
      src.loop = true;
      const g = this.ctx.createGain();
      g.gain.value = 0.42;
      src.connect(g);
      g.connect(this.musicGain);
      src.start();
      this.musicNodes = { kind: "buffer", src, g };
      return;
    }

    // Fallback gothic minor drone score
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc1.type = "sawtooth";
    osc1.frequency.setValueAtTime(73.4, now);
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(110, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(210, now);
    g.gain.setValueAtTime(0.08, now);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(g);
    g.connect(this.musicGain);
    osc1.start(now);
    osc2.start(now);
    this.musicNodes = { kind: "osc", osc1, osc2, g };
  }

  stopMusic(keepWantedFlag = false) {
    if (!keepWantedFlag) this.musicPlaying = false;
    if (!this.musicNodes) return;
    try {
      if (this.musicNodes.kind === "buffer") {
        this.musicNodes.src.stop();
      } else {
        this.musicNodes.osc1.stop();
        this.musicNodes.osc2.stop();
      }
    } catch {
      // Already stopped
    }
    this.musicNodes = null;
  }

  startAmbient() {
    this.ambientPlaying = true;
    this.unlock();
    if (!this.ctx || !this.masterGain || this.ambientNodes) return;

    const ambBuffer = this.buffers.get("ambient_library");
    if (ambBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = ambBuffer;
      src.loop = true;
      const g = this.ctx.createGain();
      g.gain.value = 0.36;
      src.connect(g);
      g.connect(this.ambientGain || this.masterGain);
      src.start();
      this.ambientNodes = { kind: "buffer", src, g };
      return;
    }

    const now = this.ctx.currentTime;
    const oscLow = this.ctx.createOscillator();
    const oscEerie = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const ambientGain = this.ctx.createGain();

    oscLow.type = "sawtooth";
    oscLow.frequency.setValueAtTime(42, now);

    oscEerie.type = "triangle";
    oscEerie.frequency.setValueAtTime(63.5, now);

    lfo.type = "sine";
    lfo.frequency.setValueAtTime(0.14, now);
    lfoGain.gain.setValueAtTime(45, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(140, now);

    ambientGain.gain.setValueAtTime(0.12, now);

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    oscLow.connect(filter);
    oscEerie.connect(filter);
    filter.connect(ambientGain);
    ambientGain.connect(this.ambientGain || this.masterGain);

    oscLow.start(now);
    oscEerie.start(now);
    lfo.start(now);

    this.ambientNodes = { kind: "osc", oscLow, oscEerie, lfo, ambientGain };
  }

  stopAmbient(keepWantedFlag = false) {
    if (!keepWantedFlag) this.ambientPlaying = false;
    if (!this.ambientNodes) return;
    try {
      if (this.ambientNodes.kind === "buffer") {
        this.ambientNodes.src.stop();
      } else {
        this.ambientNodes.oscLow.stop();
        this.ambientNodes.oscEerie.stop();
        this.ambientNodes.lfo.stop();
      }
    } catch {
      // Already stopped
    }
    this.ambientNodes = null;
  }

  _tone({ type = "sine", freq = 220, endFreq = null, duration = 0.15, gain = 0.15, delay = 0, bus = "sfx" }) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    const targetBus = bus === "ambient" ? this.ambientGain : bus === "music" ? this.musicGain : this.sfxGain;
    g.connect(targetBus || this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noiseBurst({ filterFreq = 1200, filterType = "bandpass", q = 2.0, duration = 0.5, gain = 0.12, bus = "sfx" }) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const noise = this._getNoiseBuffer();
    if (!noise) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gain, now + duration * 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(g);
    const targetBus = bus === "ambient" ? this.ambientGain : this.sfxGain;
    g.connect(targetBus || this.masterGain);
    src.start(now);
    src.stop(now + duration + 0.03);
  }

  playFootstep(sprinting = false) {
    const rate = 0.92 + Math.random() * 0.16;
    if (sprinting && this.playBuffer("footstep_run", 0.45, "sfx", rate)) return;
    if (!sprinting && this.playBuffer("footstep", 0.28, "sfx", rate)) return;
    const pitch = sprinting ? 115 + Math.random() * 35 : 85 + Math.random() * 25;
    this._tone({
      type: "triangle",
      freq: pitch,
      endFreq: 42,
      duration: sprinting ? 0.08 : 0.1,
      gain: sprinting ? 0.14 : 0.07
    });
  }

  playClick() {
    this._tone({ type: "square", freq: 920, endFreq: 420, duration: 0.045, gain: 0.09 });
  }

  playPickup() {
    this._tone({ type: "sine", freq: 440, endFreq: 660, duration: 0.14, gain: 0.14 });
    this._tone({ type: "sine", freq: 660, endFreq: 880, duration: 0.18, gain: 0.12, delay: 0.08 });
  }

  playPage() {
    this._tone({ type: "triangle", freq: 340, endFreq: 520, duration: 0.12, gain: 0.1 });
  }

  playWhisper() {
    const rate = 0.88 + Math.random() * 0.24;
    if (this.playBuffer("whispers", 0.48, "ambient", rate)) return;
    this._noiseBurst({ filterFreq: 1850, filterType: "bandpass", q: 4.5, duration: 1.1, gain: 0.14, bus: "ambient" });
    this._tone({ type: "sine", freq: 390, endFreq: 260, duration: 0.9, gain: 0.03, bus: "ambient" });
  }

  playPuzzleSuccess() {
    if (this.playBuffer("puzzle_solve", 0.55, "sfx")) return;
    [330, 415, 494, 659].forEach((f, idx) => {
      this._tone({ type: "triangle", freq: f, duration: 0.28, gain: 0.16, delay: idx * 0.09 });
    });
  }

  playPuzzleFail() {
    if (this.playBuffer("puzzle_fail", 0.5, "sfx")) return;
    this._tone({ type: "sawtooth", freq: 150, endFreq: 95, duration: 0.26, gain: 0.15 });
  }

  playDoorUnlock() {
    this._tone({ type: "sawtooth", freq: 110, endFreq: 72, duration: 0.35, gain: 0.18 });
    this._tone({ type: "triangle", freq: 520, endFreq: 780, duration: 0.25, gain: 0.14, delay: 0.12 });
  }

  playDoorCreak() {
    const rate = 0.94 + Math.random() * 0.12;
    if (this.playBuffer("door_creak", 0.5, "sfx", rate)) return;
    this._tone({ type: "sawtooth", freq: 190, endFreq: 135, duration: 0.24, gain: 0.14 });
    this._tone({ type: "triangle", freq: 145, endFreq: 95, duration: 0.2, gain: 0.1, delay: 0.08 });
  }

  playObjectDrop() {
    this._tone({ type: "triangle", freq: 740, endFreq: 480, duration: 0.14, gain: 0.2 });
    this._tone({ type: "sine", freq: 1120, endFreq: 680, duration: 0.22, gain: 0.14, delay: 0.05 });
  }

  playEnemyWarning(enemyType = "librarian") {
    const rateMap = { librarian: 1.0, crawler: 1.25, student: 1.12, keeper: 0.8 };
    const rate = rateMap[enemyType] || 1.0;
    if (this.playBuffer("enemy_warning", 0.56, "sfx", rate)) return;
    this._tone({ type: "sawtooth", freq: 190 * rate, endFreq: 540 * rate, duration: 0.42, gain: 0.2 });
    this._tone({ type: "sine", freq: 820 * rate, endFreq: 290 * rate, duration: 0.5, gain: 0.12, delay: 0.05 });
  }

  playGhostAlert(enemyType = "librarian") {
    this.playEnemyWarning(enemyType);
  }

  playJumpScare(nowMs = performance.now()) {
    if (nowMs - this.lastJumpScare < 2400) return;
    this.lastJumpScare = nowMs;
    if (this.playBuffer("jump_scare", 0.68, "sfx")) return;
    this._noiseBurst({ filterFreq: 1400, filterType: "highpass", q: 1.0, duration: 0.65, gain: 0.32 });
    this._tone({ type: "sawtooth", freq: 760, endFreq: 210, duration: 0.55, gain: 0.26 });
    this._tone({ type: "sine", freq: 95, endFreq: 34, duration: 0.5, gain: 0.34 });
  }

  playHurt() {
    this._tone({ type: "sawtooth", freq: 160, endFreq: 45, duration: 0.35, gain: 0.32 });
  }

  playDisturbance(kind) {
    if (kind === "whisper") {
      this.playWhisper();
    } else if (kind === "thud") {
      this._tone({ type: "triangle", freq: 72, endFreq: 32, duration: 0.32, gain: 0.16, bus: "ambient" });
    } else if (kind === "flicker") {
      this._tone({ type: "sawtooth", freq: 185, endFreq: 110, duration: 0.18, gain: 0.06, bus: "ambient" });
    } else if (kind === "draft") {
      this._tone({ type: "sine", freq: 290, endFreq: 165, duration: 0.55, gain: 0.05, bus: "ambient" });
    }
  }

  playVictory() {
    [261.6, 329.6, 392, 523.2].forEach((f, idx) => {
      this._tone({ type: "sine", freq: f, duration: 0.45, gain: 0.18, delay: idx * 0.11 });
    });
  }

  updateHeartbeat(intensity, nowMs) {
    if (intensity <= 0.1 || !this.ctx || this.muted) return;
    const intervalMs = 950 - intensity * 560;
    if (nowMs - this.lastHeartbeat >= intervalMs) {
      this.lastHeartbeat = nowMs;
      const vol = 0.08 + intensity * 0.22;
      this._tone({ type: "sine", freq: 64, endFreq: 38, duration: 0.12, gain: vol });
      this._tone({ type: "sine", freq: 58, endFreq: 34, duration: 0.14, gain: vol * 0.75, delay: 0.14 });
    }
  }
}

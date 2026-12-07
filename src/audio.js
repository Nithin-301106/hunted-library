/**
 * Procedural Web Audio API horror synthesizer with optional external asset support.
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.musicVolume = 0.7;
    this.sfxVolume = 0.8;
    this.ambientNodes = null;
    this.lastHeartbeat = 0;
    this.buffers = new Map();
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  isMuted() {
    return this.muted;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.04);
    }
    return this.muted;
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

  setVolume(volume) {
    this.setMusicVolume(volume);
    this.setSfxVolume(volume);
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  async loadSound(name, url) {
    this.unlock();
    if (!this.ctx) return false;
    try {
      const res = await fetch(url);
      if (!res.ok) return false;
      const arrayBuffer = await res.arrayBuffer();
      const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
      this.buffers.set(name, audioBuffer);
      return true;
    } catch {
      return false;
    }
  }

  playBuffer(name, volume = 0.6, bus = "sfx") {
    if (!this.ctx || !this.masterGain || this.muted) return false;
    const buffer = this.buffers.get(name);
    if (!buffer) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    const targetBus = bus === "music" ? this.musicGain : this.sfxGain;
    gain.connect(targetBus || this.masterGain);
    src.start();
    return true;
  }

  startAmbient() {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.ambientNodes) return;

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
    ambientGain.connect(this.musicGain || this.masterGain);

    oscLow.start(now);
    oscEerie.start(now);
    lfo.start(now);

    this.ambientNodes = { oscLow, oscEerie, lfo, ambientGain };
  }

  stopAmbient() {
    if (!this.ambientNodes) return;
    try {
      this.ambientNodes.oscLow.stop();
      this.ambientNodes.oscEerie.stop();
      this.ambientNodes.lfo.stop();
    } catch {
      // Already stopped
    }
    this.ambientNodes = null;
  }

  _tone({ type = "sine", freq = 220, endFreq = null, duration = 0.15, gain = 0.15, delay = 0 }) {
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
    g.connect(this.sfxGain || this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playFootstep(sprinting = false) {
    if (this.playBuffer("footstep", sprinting ? 0.45 : 0.25)) return;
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

  playPuzzleSuccess() {
    [330, 415, 494, 659].forEach((f, idx) => {
      this._tone({ type: "triangle", freq: f, duration: 0.28, gain: 0.16, delay: idx * 0.09 });
    });
  }

  playPuzzleFail() {
    this._tone({ type: "sawtooth", freq: 150, endFreq: 95, duration: 0.26, gain: 0.15 });
  }

  playDoorUnlock() {
    this._tone({ type: "sawtooth", freq: 110, endFreq: 72, duration: 0.35, gain: 0.18 });
    this._tone({ type: "triangle", freq: 520, endFreq: 780, duration: 0.25, gain: 0.14, delay: 0.12 });
  }

  playDoorCreak() {
    this._tone({ type: "sawtooth", freq: 190, endFreq: 135, duration: 0.24, gain: 0.14 });
    this._tone({ type: "triangle", freq: 145, endFreq: 95, duration: 0.2, gain: 0.1, delay: 0.08 });
  }

  playObjectDrop() {
    this._tone({ type: "triangle", freq: 740, endFreq: 480, duration: 0.14, gain: 0.2 });
    this._tone({ type: "sine", freq: 1120, endFreq: 680, duration: 0.22, gain: 0.14, delay: 0.05 });
  }

  playGhostAlert() {
    this._tone({ type: "sawtooth", freq: 210, endFreq: 620, duration: 0.45, gain: 0.22 });
    this._tone({ type: "sine", freq: 880, endFreq: 310, duration: 0.55, gain: 0.14, delay: 0.06 });
  }

  playHurt() {
    this._tone({ type: "sawtooth", freq: 160, endFreq: 45, duration: 0.35, gain: 0.32 });
  }

  playDisturbance(kind) {
    if (kind === "thud") {
      this._tone({ type: "triangle", freq: 72, endFreq: 32, duration: 0.32, gain: 0.16 });
    } else if (kind === "flicker") {
      this._tone({ type: "sawtooth", freq: 185, endFreq: 110, duration: 0.18, gain: 0.06 });
    } else if (kind === "draft") {
      this._tone({ type: "sine", freq: 290, endFreq: 165, duration: 0.55, gain: 0.05 });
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

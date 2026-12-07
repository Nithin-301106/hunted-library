(function (global) {
  'use strict';

  const AudioManager = {
    ctx: null,
    masterGain: null,
    musicGain: null,
    sfxGain: null,
    droneOsc1: null,
    droneOsc2: null,
    droneFilter: null,
    started: false,
    heartbeatTimer: 0,
    footstepTimer: 0,
    settings: {
      masterVol: 80,
      musicVol: 65,
      sfxVol: 85,
      muted: false
    },

    init(settings) {
      if (settings) this.applySettings(settings);
    },

    unlock() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        this.applySettings(this.settings);
        this._startAmbientDrone();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      this.started = true;
    },

    applySettings(s) {
      this.settings = Object.assign({}, this.settings, s);
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const master = this.settings.muted ? 0 : (this.settings.masterVol / 100);
      const music = (this.settings.musicVol / 100) * 0.25;
      const sfx = (this.settings.sfxVol / 100) * 0.65;
      this.masterGain.gain.setTargetAtTime(master, now, 0.04);
      this.musicGain.gain.setTargetAtTime(music, now, 0.04);
      this.sfxGain.gain.setTargetAtTime(sfx, now, 0.04);
    },

    _startAmbientDrone() {
      if (!this.ctx || this.droneOsc1) return;
      const ctx = this.ctx;
      this.droneFilter = ctx.createBiquadFilter();
      this.droneFilter.type = 'lowpass';
      this.droneFilter.frequency.value = 260;

      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.value = 55; // Deep A1 drone

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 82.41; // E2 fifth

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.18;
      lfoGain.gain.value = 60;
      lfo.connect(lfoGain);
      lfoGain.connect(this.droneFilter.frequency);

      const g1 = ctx.createGain();
      g1.gain.value = 0.28;
      const g2 = ctx.createGain();
      g2.gain.value = 0.22;

      osc1.connect(g1);
      osc2.connect(g2);
      g1.connect(this.droneFilter);
      g2.connect(this.droneFilter);
      this.droneFilter.connect(this.musicGain);

      osc1.start();
      osc2.start();
      lfo.start();
      this.droneOsc1 = osc1;
      this.droneOsc2 = osc2;
    },

    updateAmbience(dt, dangerLevel, isPlaying) {
      if (!this.ctx || !this.droneFilter) return;
      const targetFreq = isPlaying ? (220 + dangerLevel * 580) : 180;
      this.droneFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.25);

      if (isPlaying && dangerLevel > 0.28) {
        this.heartbeatTimer -= dt;
        if (this.heartbeatTimer <= 0) {
          this.playHeartbeat(dangerLevel);
          this.heartbeatTimer = Math.max(0.38, 1.15 - dangerLevel * 0.72);
        }
      } else {
        this.heartbeatTimer = 0.2;
      }
    },

    _tone(freq, dur, type, vol, slideTo) {
      if (!this.ctx || this.settings.muted) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      }
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol || 0.3, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },

    _noise(dur, filterFreq, vol) {
      if (!this.ctx || this.settings.muted) return;
      const ctx = this.ctx;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = filterFreq || 600;
      const g = ctx.createGain();
      g.gain.value = vol || 0.25;
      src.connect(flt);
      flt.connect(g);
      g.connect(this.sfxGain);
      src.start();
    },

    playFootstep(running) {
      this._noise(0.08, running ? 420 : 260, running ? 0.24 : 0.12);
      this._tone(running ? 110 : 85, 0.07, 'triangle', running ? 0.16 : 0.08, 45);
    },

    playDoorCreak() {
      this._tone(160, 0.45, 'sawtooth', 0.16, 95);
      this._tone(215, 0.35, 'triangle', 0.1, 140);
    },

    playPickup() {
      this._tone(520, 0.12, 'sine', 0.22, 780);
      setTimeout(() => this._tone(780, 0.16, 'sine', 0.2, 980), 70);
    },

    playPuzzleSolve() {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((f, idx) => {
        setTimeout(() => this._tone(f, 0.28, 'triangle', 0.24), idx * 90);
      });
    },

    playSwitch() {
      this._tone(260, 0.09, 'square', 0.18, 160);
    },

    playBell() {
      this._tone(1180, 0.55, 'sine', 0.28, 1140);
      this._tone(1760, 0.45, 'sine', 0.14, 1700);
    },

    playGhostWarn() {
      this._tone(290, 0.55, 'sawtooth', 0.18, 140);
      this._noise(0.45, 950, 0.14);
    },

    playHeartbeat(intensity) {
      const v = Math.min(0.45, 0.15 + intensity * 0.3);
      this._tone(56, 0.12, 'sine', v, 34);
      setTimeout(() => this._tone(52, 0.14, 'sine', v * 0.75, 32), 140);
    },

    playHurt() {
      this._noise(0.3, 450, 0.35);
      this._tone(190, 0.3, 'sawtooth', 0.3, 60);
    },

    playJumpScare() {
      this._noise(0.65, 1300, 0.48);
      this._tone(540, 0.5, 'sawtooth', 0.34, 180);
      this._tone(145, 0.6, 'square', 0.28, 55);
    },

    playVictory() {
      const chord = [261.63, 329.63, 392.0, 523.25];
      chord.forEach((f, i) => setTimeout(() => this._tone(f, 0.6, 'triangle', 0.22), i * 130));
    },

    playDefeat() {
      const notes = [220, 196, 164.8, 110];
      notes.forEach((f, i) => setTimeout(() => this._tone(f, 0.45, 'sawtooth', 0.18), i * 160));
    }
  };

  global.HL = global.HL || {};
  global.HL.Audio = AudioManager;
})(window);

// Retro Mario Kart-inspired Web Audio synthesizer (zero external audio files needed)

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.engineOsc = null;
    this.engineGain = null;
    this.racing = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(muted ? 0 : 0.035, this.ctx.currentTime, 0.05);
    }
    if (muted) {
      this.stopMusic();
    } else if (this.racing) {
      this.startMusic();
    }
  }

  playTone(freq, duration = 0.14, type = 'square', volume = 0.08, delay = 0, slideTo = null) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  playCountdown(isGo = false) {
    if (isGo) {
      this.playTone(880, 0.36, 'square', 0.11, 0, 1046.5);
      this.playTone(659.25, 0.34, 'triangle', 0.09, 0.04);
    } else {
      this.playTone(440, 0.16, 'square', 0.09);
    }
  }

  playPowerup(kind) {
    if (kind === 'soda') {
      // Fizzy ascending bubbles
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        this.playTone(f, 0.09, 'triangle', 0.1, i * 0.045);
      });
    } else if (kind === 'cake') {
      // Sweet celebratory arpeggio
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
        this.playTone(f, 0.13, 'square', 0.08, i * 0.055);
      });
    } else {
      // Crispy golden nugget fanfare
      [493.88, 659.25, 987.77, 1318.5].forEach((f, i) => {
        this.playTone(f, 0.12, 'sawtooth', 0.07, i * 0.05);
      });
    }
  }

  playHop() {
    this.playTone(260, 0.11, 'triangle', 0.09, 0, 520);
  }

  playMiniBoost() {
    this.playTone(440, 0.18, 'sawtooth', 0.07, 0, 880);
  }

  playHorn(freq = 500) {
    this.playTone(freq, 0.14, 'sawtooth', 0.08, 0);
    this.playTone(freq * 1.25, 0.16, 'square', 0.07, 0.12);
  }

  playGoatBleatAndBonk() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Comical goat "BAAAAAH!" vibrato sawtooth
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.linearRampToValueAtTime(270, now + 0.42);

    lfo.frequency.setValueAtTime(26, now);
    lfoGain.gain.setValueAtTime(28, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.48);
    lfo.stop(now + 0.48);

    // Cartoon boing launch
    this.playTone(170, 0.25, 'sine', 0.14, 0.03, 560);
  }

  playRescueChime() {
    [659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, 0.15, 'sine', 0.09, i * 0.08);
    });
  }

  playLapFanfare(isFinalLap = false) {
    const notes = isFinalLap
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone(f, 0.14, 'square', 0.08, i * 0.075);
    });
  }

  playVictoryFanfare() {
    const melody = [
      [523.25, 0], [659.25, 0.12], [783.99, 0.24], [1046.5, 0.36],
      [783.99, 0.54], [1046.5, 0.68],
    ];
    melody.forEach(([f, d]) => {
      this.playTone(f, 0.22, 'square', 0.09, d);
      this.playTone(f * 0.5, 0.22, 'triangle', 0.07, d);
    });
  }

  startEngine() {
    const ctx = this.ensureContext();
    if (!ctx || this.engineOsc) return;

    this.engineOsc = ctx.createOscillator();
    this.engineGain = ctx.createGain();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 62;
    this.engineGain.gain.value = this.muted ? 0 : 0.032;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;

    this.engineOsc.connect(filter);
    filter.connect(this.engineGain);
    this.engineGain.connect(ctx.destination);
    this.engineOsc.start();
  }

  updateEngine(speedRatio, isBoosting) {
    if (!this.engineOsc || !this.ctx) return;
    const base = 58 + Math.max(0, speedRatio) * 95 + (isBoosting ? 35 : 0);
    this.engineOsc.frequency.setTargetAtTime(base, this.ctx.currentTime, 0.05);
    if (this.engineGain) {
      const targetVol = this.muted ? 0 : (0.022 + Math.min(1, speedRatio) * 0.024);
      this.engineGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.06);
    }
  }

  stopEngine() {
    if (this.engineOsc) {
      try { this.engineOsc.stop(); } catch (_) {}
      this.engineOsc.disconnect();
      this.engineOsc = null;
      this.engineGain = null;
    }
  }

  startMusic() {
    this.racing = true;
    if (this.muted || this.bgmTimer) return;
    this.ensureContext();

    // Cheerful bouncy Mario Kart-inspired fairytale melody (C major pentatonic + jaunty bass)
    const lead = [
      523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99, 880.0, 0, 783.99, 0,
      698.46, 880.0, 783.99, 659.25, 587.33, 659.25, 783.99, 659.25,
      587.33, 659.25, 587.33, 493.88, 523.25, 0, 392.0, 0,
    ];
    const bass = [
      130.81, 196.0, 130.81, 196.0, 146.83, 220.0, 146.83, 196.0,
      130.81, 196.0, 164.81, 196.0, 174.61, 220.0, 196.0, 146.83,
      174.61, 220.0, 164.81, 196.0, 146.83, 196.0, 130.81, 196.0,
      146.83, 196.0, 196.0, 146.83, 130.81, 196.0, 130.81, 196.0,
    ];

    this.bgmTimer = window.setInterval(() => {
      if (this.muted) return;
      const idx = this.bgmStep % lead.length;
      const l = lead[idx];
      const b = bass[idx];
      if (l > 0) {
        this.playTone(l, 0.13, 'square', 0.032);
      }
      if (b > 0) {
        this.playTone(b, 0.14, 'triangle', 0.045);
      }
      this.bgmStep++;
    }, 175);
  }

  stopMusic() {
    this.racing = false;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

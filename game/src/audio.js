// All sound is synthesized with WebAudio: mote chimes, a graze zap, thunder
// on every strike, a soft wind bed, and a short sting when a kite is lost.
// No audio files ship with the game. M toggles mute.

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.windGain = null;
  }

  ensure() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.startWind();
  }

  startWind() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.035;
    src.connect(filter).connect(this.windGain).connect(ctx.destination);
    src.start();
  }

  setWind(level) {
    if (!this.windGain || this.muted) return;
    this.windGain.gain.setTargetAtTime(0.02 + level * 0.05, this.ctx.currentTime, 0.4);
  }

  tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  noise(dur, gain, filterFreq) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start();
  }

  mote(multiplier) {
    const base = 660 + Math.min(multiplier, 8) * 40;
    this.tone(base, 0.14, 'sine', 0.1);
    this.tone(base * 1.5, 0.18, 'sine', 0.07);
  }

  graze() {
    this.tone(1500, 0.09, 'square', 0.05, 700);
    this.noise(0.07, 0.05, 5200);
  }

  thunder() {
    this.noise(0.7, 0.16, 240);
    this.tone(52, 0.6, 'sine', 0.1, 34);
  }

  hit() {
    this.tone(220, 0.3, 'sawtooth', 0.12, 60);
    this.noise(0.25, 0.1, 900);
  }

  waveUp() {
    this.tone(440, 0.12, 'triangle', 0.09);
    setTimeout(() => this.tone(660, 0.16, 'triangle', 0.09), 110);
  }

  gameOver() {
    this.tone(392, 0.25, 'triangle', 0.1);
    setTimeout(() => this.tone(311, 0.25, 'triangle', 0.1), 200);
    setTimeout(() => this.tone(233, 0.5, 'triangle', 0.1), 400);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.windGain) this.windGain.gain.value = this.muted ? 0 : 0.035;
    return this.muted;
  }
}

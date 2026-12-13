// Fully synthesised WebAudio: no audio files. Starts on first user gesture,
// ambient water + distant birds underneath, one-shots for every game beat.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
    this.reelTimer = 0;
  }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.startAmbient();
  }
  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
  tone(freq, dur, { type = 'sine', gain = 0.18, slide = 0, delay = 0 } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  noise(dur, { gain = 0.2, freq = 900, q = 0.7, delay = 0, slide = 0 } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.setValueAtTime(freq, t0); filter.Q.value = q;
    if (slide) filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq + slide), t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
  }
  startAmbient() {
    // Looping filtered noise = lapping water; slow LFO breathes the volume.
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = last * 0.96 + (Math.random() * 2 - 1) * 0.04; data[i] = last * 3; }
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 520;
    const g = this.ctx.createGain(); g.gain.value = 0.055;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.14;
    const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(filter).connect(g).connect(this.master);
    src.start(); lfo.start();
    // Occasional soft bird chirp while the tab lives.
    const chirp = () => {
      if (!this.muted && Math.random() < 0.75) {
        const base = 2200 + Math.random() * 1400;
        this.tone(base, 0.16, { gain: 0.028, slide: 500 });
        this.tone(base * 1.12, 0.13, { gain: 0.022, slide: -350, delay: 0.19 });
      }
      this.birdTimer = setTimeout(chirp, 5000 + Math.random() * 9000);
    };
    this.birdTimer = setTimeout(chirp, 3500);
  }
  cast() { this.noise(0.35, { gain: 0.1, freq: 1400, slide: -900 }); }
  splash(big = false) {
    this.noise(big ? 0.55 : 0.32, { gain: big ? 0.3 : 0.18, freq: big ? 700 : 950, slide: -500 });
    this.tone(big ? 180 : 260, 0.22, { gain: 0.07, slide: -120 });
  }
  plip() { this.tone(880, 0.12, { gain: 0.14, slide: 520 }); this.tone(1320, 0.16, { gain: 0.1, delay: 0.09 }); }
  nibble() { this.tone(520, 0.07, { gain: 0.05, slide: 160 }); }
  hook() { this.noise(0.16, { gain: 0.16, freq: 2000, slide: 800 }); this.tone(340, 0.18, { type: 'triangle', gain: 0.14, slide: 260 }); }
  reelTick(dt) {
    this.reelTimer -= dt;
    if (this.reelTimer <= 0) { this.reelTimer = 0.07; this.noise(0.03, { gain: 0.045, freq: 3200, q: 2 }); }
  }
  creak(tension) {
    if (Math.random() < 0.3) this.tone(120 + tension * 190, 0.14, { type: 'sawtooth', gain: 0.02 + tension * 0.03, slide: 60 });
  }
  snap() { this.noise(0.12, { gain: 0.3, freq: 2600, q: 3 }); this.tone(140, 0.4, { type: 'triangle', gain: 0.16, slide: -70, delay: 0.05 }); }
  escape() { this.tone(420, 0.35, { type: 'triangle', gain: 0.1, slide: -220 }); }
  coin() { this.tone(1568, 0.1, { gain: 0.1 }); this.tone(2093, 0.22, { gain: 0.1, delay: 0.07 }); }
  fanfare(rarity = 0) {
    const base = [523, 587, 659, 784, 880][Math.min(4, rarity)];
    [0, 4, 7, 12].forEach((semi, i) => {
      this.tone(base * Math.pow(2, semi / 12), 0.34, { type: 'triangle', gain: 0.13, delay: i * 0.1 });
    });
    if (rarity >= 3) this.tone(base * 2, 0.6, { gain: 0.1, delay: 0.42 });
  }
  quest() { [784, 988, 1175].forEach((f, i) => this.tone(f, 0.26, { type: 'triangle', gain: 0.12, delay: i * 0.11 })); }
  buy() { this.coin(); this.tone(1047, 0.2, { type: 'triangle', gain: 0.1, delay: 0.13 }); }
  deny() { this.tone(196, 0.22, { type: 'square', gain: 0.05 }); }
}

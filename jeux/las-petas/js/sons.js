// =====================================================================
//  SONS — tous fabriqués par le code (Web Audio API), aucun fichier audio
// =====================================================================

const Son = {
  ctx: null,
  muet: localStorage.getItem("las-petas-muet") === "1",

  init() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === "suspended") this.ctx.resume();
  },

  basculer() {
    this.muet = !this.muet;
    localStorage.setItem("las-petas-muet", this.muet ? "1" : "0");
    return this.muet;
  },

  note(f1, f2, duree, type = "sine", vol = 0.15, delai = 0) {
    if (!this.ctx || this.muet) return;
    const t = this.ctx.currentTime + delai;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + duree);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    o.connect(g).connect(this.ctx.destination);
    o.start(t); o.stop(t + duree + 0.05);
  },

  bruit(duree, filtreType, freq, vol = 0.2, delai = 0) {
    if (!this.ctx || this.muet) return;
    const t = this.ctx.currentTime + delai;
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * duree, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = filtreType; f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t);
  },

  // 💨 Le grand classique : une onde grave qui "vibre" + un souffle filtré
  prout() {
    if (!this.ctx || this.muet) return;
    const t = this.ctx.currentTime;
    const duree = 0.5 + Math.random() * 0.6;
    const o = this.ctx.createOscillator(); o.type = "sawtooth";
    const base = 70 + Math.random() * 50;
    o.frequency.setValueAtTime(base * 1.4, t);
    o.frequency.exponentialRampToValueAtTime(base * 0.7, t + duree);
    // Vibration irrégulière (c'est elle qui fait "prrrrt")
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 22 + Math.random() * 18;
    const lg = this.ctx.createGain(); lg.gain.value = base * 0.5;
    lfo.connect(lg).connect(o.frequency);
    const f = this.ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 500; f.Q.value = 4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.4, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    o.connect(f).connect(g).connect(this.ctx.destination);
    o.start(t); lfo.start(t); o.stop(t + duree + 0.05); lfo.stop(t + duree + 0.05);
    this.bruit(duree * 0.8, "bandpass", 300, 0.08, 0.05);
  },

  // Rot : grave, avec une voyelle "ouaaah"
  rot() {
    if (!this.ctx || this.muet) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); o.type = "sawtooth";
    o.frequency.setValueAtTime(110, t);
    o.frequency.linearRampToValueAtTime(75, t + 0.7);
    const f = this.ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 3;
    f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(700, t + 0.7);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
    o.connect(f).connect(g).connect(this.ctx.destination);
    o.start(t); o.stop(t + 0.8);
  },

  jeton()   { this.note(2400, 2200, 0.05, "triangle", 0.12); this.note(3100, 2900, 0.05, "triangle", 0.08, 0.04); },
  carte()   { this.bruit(0.08, "highpass", 2500, 0.15); },
  tic()     { this.note(1800, 1600, 0.02, "square", 0.05); },
  caisse()  { this.note(1568, 1568, 0.12, "triangle", 0.15); this.note(2093, 2093, 0.3, "triangle", 0.15, 0.1); this.bruit(0.15, "highpass", 4000, 0.06); },
  gain()    { [523, 659, 784, 1047].forEach((f, i) => this.note(f, f, 0.25, "square", 0.06, i * 0.08)); },
  gros()    { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.note(f, f, 0.28, "square", 0.07, i * 0.09)); },
  perte()   { [392, 370, 349, 262].forEach((f, i) => this.note(f, f * 0.98, 0.35, "sawtooth", 0.06, i * 0.18)); },
  coeur(n)  { const v = 0.12 + n * 0.09; this.note(75, 45, 0.16, "sine", v); this.note(65, 40, 0.18, "sine", v * 0.75, 0.2); }, // boum-boum
  boum()    { this.note(110, 28, 0.9, "sine", 0.4); this.bruit(0.5, "lowpass", 220, 0.3); },
  erreur()  { this.note(200, 140, 0.25, "square", 0.06); },
  succes()  { [784, 988, 1175, 1568].forEach((f, i) => this.note(f, f, 0.3, "triangle", 0.12, i * 0.1)); },
  verre()   { this.note(2637, 2637, 0.25, "sine", 0.1); this.note(3520, 3520, 0.4, "sine", 0.06, 0.05); },
};

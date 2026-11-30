// =====================================================================
//  SONS — tous fabriqués par le code (Web Audio API)
//  Le volume baisse avec la distance : on entend les combats au loin.
// =====================================================================

const Son = {
  ctx: null, maitre: null, muet: localStorage.getItem("boum-muet") === "1",
  bruitBuffer: null,

  init() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.maitre = this.ctx.createGain();
    this.maitre.gain.value = this.muet ? 0 : 0.7;
    this.maitre.connect(this.ctx.destination);
    const n = this.ctx.sampleRate;
    this.bruitBuffer = this.ctx.createBuffer(1, n, n);
    const d = this.bruitBuffer.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  },
  basculer() {
    this.muet = !this.muet;
    localStorage.setItem("boum-muet", this.muet ? "1" : "0");
    if (this.maitre) this.maitre.gain.value = this.muet ? 0 : 0.7;
    return this.muet;
  },

  // Volume selon la distance au joueur (0 au-delà de 60 m)
  volume(x, z) {
    if (x === undefined || !Jeu.moi) return 1;
    return limiter(1 - distance(x, z, Jeu.moi.x, Jeu.moi.z) / 60, 0, 1);
  },

  bruit(duree, type, freq, vol, delai = 0, freqFin = null) {
    if (!this.ctx || vol <= 0.01) return;
    const t = this.ctx.currentTime + delai;
    const src = this.ctx.createBufferSource(); src.buffer = this.bruitBuffer;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t);
    if (freqFin) f.frequency.exponentialRampToValueAtTime(freqFin, t + duree);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    src.connect(f).connect(g).connect(this.maitre);
    src.start(t, Math.random() * 0.5); src.stop(t + duree + 0.05);
  },
  note(f1, f2, duree, type = "sine", vol = 0.15, delai = 0) {
    if (!this.ctx || vol <= 0.01) return;
    const t = this.ctx.currentTime + delai;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + duree);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    o.connect(g).connect(this.maitre); o.start(t); o.stop(t + duree + 0.05);
  },

  tir(arme, x, z) {
    const v = this.volume(x, z);
    switch (arme) {
      case "pistolet": this.bruit(0.12, "bandpass", 1800, 0.45 * v); this.note(300, 80, 0.08, "square", 0.08 * v); break;
      case "pompe": this.bruit(0.35, "lowpass", 1400, 0.8 * v, 0, 200); this.note(120, 40, 0.25, "sine", 0.5 * v); break;
      case "assaut": this.bruit(0.08, "bandpass", 2200, 0.4 * v); this.note(220, 90, 0.06, "square", 0.06 * v); break;
      case "sniper": this.bruit(0.6, "lowpass", 3000, 0.9 * v, 0, 150); this.note(180, 40, 0.5, "sine", 0.5 * v); break;
      case "bazooka": this.bruit(0.5, "bandpass", 600, 0.5 * v, 0, 2000); break;
      case "poele": this.note(900, 700, 0.25, "triangle", 0.25 * v); this.note(1400, 1300, 0.3, "sine", 0.12 * v); break;
    }
  },
  explosion(x, z) {
    const v = this.volume(x, z);
    this.bruit(1.2, "lowpass", 900, 1.0 * v, 0, 60);
    this.note(90, 25, 0.9, "sine", 0.8 * v);
  },
  impact(x, z) { this.bruit(0.05, "highpass", 3000, 0.15 * this.volume(x, z)); },
  touche() { this.note(1400, 1100, 0.05, "square", 0.08); },          // tu as touché quelqu'un
  aie() { this.note(220, 110, 0.2, "sawtooth", 0.15); this.bruit(0.1, "lowpass", 600, 0.2); },
  ramasse() { this.note(700, 1100, 0.1, "triangle", 0.15); },
  recharge() { this.note(500, 500, 0.05, "square", 0.08); this.note(700, 700, 0.06, "square", 0.08, 0.25); },
  soin() { [523, 659, 784].forEach((f, i) => this.note(f, f, 0.2, "sine", 0.1, i * 0.08)); },
  vide() { this.note(200, 180, 0.05, "square", 0.06); },
  zone() { this.note(440, 440, 0.25, "square", 0.08); this.note(440, 440, 0.25, "square", 0.08, 0.35); },
  elimine() { [784, 988, 1319].forEach((f, i) => this.note(f, f, 0.15, "square", 0.08, i * 0.07)); },
  victoire() { [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => this.note(f, f, 0.3, "square", 0.09, i * 0.13)); },
  defaite() { [392, 370, 349, 262].forEach((f, i) => this.note(f, f * 0.97, 0.4, "sawtooth", 0.08, i * 0.22)); },
  vent() { this.bruit(3, "bandpass", 500, 0.12, 0, 1500); },
};

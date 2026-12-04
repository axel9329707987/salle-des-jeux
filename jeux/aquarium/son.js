// =====================================================================
//  LES SONS DE L'AQUARIUM — une nappe douce et des bulles, inventées en direct (aucun fichier)
// =====================================================================

const Son = {
  ctx: null, sortie: null, filtre: null, muet: false, prochain: 0, n: 0,
  CLE: "aquarium-muet", VOLUME: 0.55,
  ACCORDS: [[0, 7, 14, 16], [-4, 3, 8, 15], [-7, 0, 9, 12], [-5, 2, 7, 11]],
  TON: { claire: 0, chaude: 2, froide: -2, abysses: -5 },

  lire() { try { this.muet = localStorage.getItem(this.CLE) === "1"; } catch (e) { /* stockage bloqué */ } },
  init() {
    if (this.ctx) return;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const ctx = this.ctx = new C();
    const salle = ctx.createBuffer(2, ctx.sampleRate * 3, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = salle.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.4); }
    const echo = ctx.createConvolver(), dose = ctx.createGain();
    echo.buffer = salle; dose.gain.value = 0.6;
    this.filtre = ctx.createBiquadFilter(); this.filtre.type = "lowpass"; this.filtre.frequency.value = 900;
    this.sortie = ctx.createGain(); this.sortie.gain.value = this.muet ? 0 : this.VOLUME;
    this.filtre.connect(this.sortie); this.filtre.connect(echo).connect(dose).connect(this.sortie);
    this.sortie.connect(ctx.destination);
    this.prochain = ctx.currentTime + 0.2;
    setInterval(() => this.avancer(), 500);
    document.addEventListener("visibilitychange", () => { if (document.hidden) ctx.suspend(); else ctx.resume(); });
  },
  basculer() {
    this.init();
    this.muet = !this.muet;
    if (this.ctx) this.sortie.gain.setTargetAtTime(this.muet ? 0 : this.VOLUME, this.ctx.currentTime, 0.15);
    try { localStorage.setItem(this.CLE, this.muet ? "1" : "0"); } catch (e) { /* stockage bloqué */ }
  },
  hz: (d) => 110 * Math.pow(2, d / 12),
  note(f, t, duree, fort, attaque, type = "sine", f2 = f) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + duree);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(fort, t + attaque); g.gain.setTargetAtTime(0, t + attaque + duree * 0.3, duree * 0.22);
    o.connect(g).connect(this.filtre); o.start(t); o.stop(t + duree * 1.8);
  },
  avancer() {
    if (!this.ctx || this.ctx.state !== "running" || this.ctx.currentTime < this.prochain - 1) return;
    const t = Math.max(this.prochain, this.ctx.currentTime + 0.05), ton = this.TON[Vie.d.eau] || 0;
    this.ACCORDS[this.n++ % 4].forEach((d, i) => this.note(this.hz(ton + d), t + i * 0.2, 9, 0.055, 3, i ? "triangle" : "sine"));
    for (let i = 0; i < 3; i++) this.note(this.hz(ton + 24 + auHasard([0, 2, 4, 7, 9, 12])), t + alea(0.5, 8), 2.4, 0.028, 0.03);
    for (let i = 0; i < 2; i++) this.bulle(t + alea(0, 8));
    this.prochain = t + 9;
  },
  bulle(t) { if (this.ctx) { const f = alea(260, 520); this.note(f, t || this.ctx.currentTime, 0.14, 0.05, 0.01, "sine", f * 2.1); } },
  suite(l, fort = 0.09, ecart = 0.12) { if (this.ctx && !this.muet) l.forEach((d, i) => this.note(this.hz(24 + d), this.ctx.currentTime + i * ecart, 1.3, fort, 0.01, "triangle")); },
  decouverte() { this.suite([0, 4, 7, 12, 16]); },
  naissance() { this.suite([7, 12], 0.07); },
  caresse() { this.suite([7, 9], 0.04, 0.1); },
  marque() { this.suite([12, 16], 0.07, 0.08); },
  mort() { this.suite([3, -2], 0.05, 0.25); },
};

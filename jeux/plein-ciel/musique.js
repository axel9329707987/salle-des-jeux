// =====================================================================
//  LA MUSIQUE — une nappe calme, inventée en direct (aucun fichier). Elle suit le ciel et l'altitude :
//  plus on monte, plus elle est claire et aérienne. Utilisée par Son (game.js).
// =====================================================================

const Musique = {
  ctx: null, sortie: null, filtre: null, prochain: 0, n: 0, altitude: 0,
  VOLUME: 0.5,
  // Quatre accords doux (en demi-tons), qui tournent
  ACCORDS: [[0, 7, 12, 16, 19], [-3, 4, 9, 12, 16], [5, 9, 12, 17, 21], [-5, 2, 7, 11, 14]],
  GAMME: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21],
  DUREE: 7,

  init(ctx, muet) {
    if (this.ctx) return;
    this.ctx = ctx;
    const salle = ctx.createBuffer(2, ctx.sampleRate * 3, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = salle.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.6); }
    const echo = ctx.createConvolver(), dose = ctx.createGain();
    echo.buffer = salle; dose.gain.value = 0.5;
    this.filtre = ctx.createBiquadFilter(); this.filtre.type = "lowpass"; this.filtre.frequency.value = 700;
    this.sortie = ctx.createGain(); this.sortie.gain.value = muet ? 0 : this.VOLUME;
    this.filtre.connect(this.sortie); this.filtre.connect(echo).connect(dose).connect(this.sortie);
    this.sortie.connect(ctx.destination);
    this.prochain = ctx.currentTime + 0.3;
    setInterval(() => this.avancer(), 500);
    document.addEventListener("visibilitychange", () => { if (document.hidden) ctx.suspend(); else ctx.resume(); });
  },
  muet(oui) { if (this.ctx) this.sortie.gain.setTargetAtTime(oui ? 0 : this.VOLUME, this.ctx.currentTime, 0.2); },
  hz: (demiTons) => 130.81 * Math.pow(2, demiTons / 12),

  note(f, t, duree, fort, attaque, type) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = f; o.detune.value = Math.random() * 10 - 5;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(fort, t + attaque);
    g.gain.setTargetAtTime(0, t + attaque + duree * 0.35, duree * 0.22);
    o.connect(g).connect(this.filtre);
    o.start(t); o.stop(t + duree * 1.9);
  },
  avancer() {
    const t0 = this.ctx.currentTime;
    if (this.ctx.state !== "running" || t0 < this.prochain - 1) return;
    const t = Math.max(this.prochain, t0 + 0.05), haut = Math.min(1, this.altitude / 24000), ton = Ciels.actuel ? Ciels.actuel.note : 0;
    this.filtre.frequency.setTargetAtTime(650 + haut * 2300, t, 2);
    for (const [i, d] of this.ACCORDS[this.n % this.ACCORDS.length].entries()) this.note(this.hz(ton + d), t + i * 0.12, this.DUREE, 0.05, 2.2, i ? "triangle" : "sine");
    // Quelques notes légères, plus hautes et plus nombreuses en altitude
    const nb = 2 + Math.round(haut * 4);
    for (let i = 0; i < nb; i++) {
      const d = this.GAMME[Math.floor(Math.random() * this.GAMME.length)];
      this.note(this.hz(ton + 12 + (haut > 0.5 ? 12 : 0) + d), t + 0.6 + Math.random() * (this.DUREE - 1.2), 2, 0.035, 0.02, "sine");
    }
    this.n++;
    this.prochain = t + this.DUREE;
  },
};

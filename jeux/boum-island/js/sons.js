// =====================================================================
//  SONS — tous fabriqués par le code (Web Audio API), sans fichier audio
//  Chaque son est placé dans l'espace : il vient de gauche ou de droite,
//  il est plus étouffé et plus faible quand il est loin, avec un peu d'écho.
// =====================================================================

const Son = {
  ctx: null, maitre: null, echo: null, muet: localStorage.getItem("boum-muet") === "1",
  bruitBuffer: null,

  init() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    const ctx = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
    // Compresseur : les gros bruits ne saturent pas, les petits restent audibles
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
    comp.connect(ctx.destination);
    this.maitre = ctx.createGain();
    this.maitre.gain.value = this.muet ? 0 : 0.8;
    this.maitre.connect(comp);
    // Bruit blanc (2 s) réutilisé par tous les sons
    const n = ctx.sampleRate * 2;
    this.bruitBuffer = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = this.bruitBuffer.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // Écho de plein air : une « réverbération » courte fabriquée avec du bruit qui s'éteint
    const longueur = ctx.sampleRate * 1.4, ir = ctx.createBuffer(2, longueur, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const v = ir.getChannelData(c);
      for (let i = 0; i < longueur; i++) v[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / longueur, 3.2);
    }
    const conv = ctx.createConvolver(); conv.buffer = ir;
    this.echo = ctx.createGain(); this.echo.gain.value = 0.22;
    this.echo.connect(conv).connect(this.maitre);
  },
  suspendre(oui) { if (this.ctx) oui ? this.ctx.suspend() : this.ctx.resume(); },
  basculer() {
    this.muet = !this.muet;
    localStorage.setItem("boum-muet", this.muet ? "1" : "0");
    if (this.maitre) this.maitre.gain.value = this.muet ? 0 : 0.8;
    return this.muet;
  },

  // Volume selon la distance au joueur (0 au-delà de 70 m)
  volume(x, z) {
    if (x === undefined || !Jeu.moi) return 1;
    return limiter(1 - distance(x, z, Jeu.moi.x, Jeu.moi.z) / 70, 0, 1);
  },

  // Sortie « dans l'espace » pour un son venant de (x, z) : gauche/droite + étouffé au loin
  sortie(x, z) {
    const ctx = this.ctx;
    const entree = ctx.createGain();
    if (x === undefined || !Jeu.moi) { entree.connect(this.maitre); entree.connect(this.echo); return entree; }
    const d = distance(x, z, Jeu.moi.x, Jeu.moi.z);
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const filtre = ctx.createBiquadFilter(); filtre.type = "lowpass";
    filtre.frequency.value = 600 + 17000 * Math.pow(Math.max(0, 1 - d / 70), 2.2);
    entree.gain.value = this.volume(x, z);
    let n = entree.connect(filtre);
    if (pan) { pan.pan.value = limiter((x - Jeu.moi.x) / 22, -0.9, 0.9); n = n.connect(pan); }
    n.connect(this.maitre);
    // Plus c'est loin, plus on entend l'écho par rapport au son direct
    const envoi = ctx.createGain(); envoi.gain.value = 0.6 + d / 60;
    n.connect(envoi).connect(this.echo);
    return entree;
  },

  // Briques de base -------------------------------------------------------------
  bruit(duree, type, freq, vol, delai = 0, freqFin = null, dest = null, q = 1) {
    if (!this.ctx || vol <= 0.005) return;
    const t = this.ctx.currentTime + delai;
    const src = this.ctx.createBufferSource(); src.buffer = this.bruitBuffer;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t);
    if (freqFin) f.frequency.exponentialRampToValueAtTime(freqFin, t + duree);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    src.connect(f).connect(g).connect(dest || this.maitre);
    src.start(t, Math.random() * 1.5); src.stop(t + duree + 0.05);
  },
  note(f1, f2, duree, type = "sine", vol = 0.15, delai = 0, dest = null) {
    if (!this.ctx || vol <= 0.005) return;
    const t = this.ctx.currentTime + delai;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + duree);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g).connect(dest || this.maitre); o.start(t); o.stop(t + duree + 0.05);
  },
  // Petit « clic » mécanique (culasse, chargeur…)
  clic(vol, delai = 0, freq = 3000, dest = null) {
    this.bruit(0.035, "bandpass", freq, vol, delai, null, dest, 4);
    this.note(freq * 0.6, freq * 0.4, 0.03, "square", vol * 0.25, delai, dest);
  },

  // Armes : chaque tir = claquement + corps + basse + queue ----------------------
  tir(arme, x, z) {
    if (!this.ctx || this.volume(x, z) <= 0) return;
    const s = this.sortie(x, z);
    switch (arme) {
      case "pistolet":
        this.bruit(0.025, "highpass", 4000, 0.5, 0, null, s);
        this.bruit(0.1, "bandpass", 1300, 0.9, 0, 500, s, 0.8);
        this.note(170, 50, 0.1, "sine", 0.55, 0, s);
        this.bruit(0.3, "lowpass", 900, 0.12, 0.02, 200, s);
        break;
      case "assaut":
        this.bruit(0.02, "highpass", 4500, 0.45, 0, null, s);
        this.bruit(0.07, "bandpass", 1700, 0.8, 0, 700, s, 0.9);
        this.note(140, 45, 0.07, "sine", 0.5, 0, s);
        this.bruit(0.18, "lowpass", 1000, 0.1, 0.015, 250, s);
        break;
      case "pompe":
        this.bruit(0.03, "highpass", 3500, 0.6, 0, null, s);
        this.bruit(0.32, "lowpass", 2600, 1.1, 0, 250, s);
        this.note(95, 30, 0.28, "sine", 0.95, 0, s);
        this.bruit(0.7, "lowpass", 700, 0.18, 0.04, 120, s);
        // « Tchk-tchk » de la pompe
        this.clic(0.35, 0.38, 2200, s); this.clic(0.4, 0.5, 2800, s);
        break;
      case "sniper":
        this.bruit(0.05, "highpass", 3000, 0.8, 0, null, s);
        this.bruit(0.5, "lowpass", 3200, 1.0, 0, 180, s);
        this.note(75, 25, 0.55, "sine", 1.0, 0, s);
        this.bruit(1.1, "lowpass", 600, 0.22, 0.05, 90, s);
        this.clic(0.3, 0.55, 2000, s); this.clic(0.3, 0.75, 2600, s);
        break;
      case "bazooka":
        this.bruit(0.6, "bandpass", 350, 0.7, 0, 2600, s, 1.5);
        this.note(110, 40, 0.3, "sine", 0.7, 0, s);
        this.bruit(0.25, "highpass", 1500, 0.3, 0, null, s);
        break;
      case "poele": // « BOOONG » métallique
        [[520, 0.5], [1347, 0.25], [2240, 0.15], [3100, 0.08]].forEach(([f, v]) => this.note(f, f * 0.98, 0.7, "sine", v * 0.5, 0, s));
        this.bruit(0.05, "bandpass", 2500, 0.4, 0, null, s, 2);
        break;
    }
  },
  explosion(x, z) {
    if (!this.ctx) return;
    const s = this.sortie(x, z);
    this.bruit(1.6, "lowpass", 1400, 1.3, 0, 70, s);
    this.note(65, 22, 1.1, "sine", 1.1, 0, s);
    this.bruit(0.4, "highpass", 2000, 0.35, 0.02, null, s);  // crépitements
    for (let i = 0; i < 5; i++) this.bruit(0.05, "bandpass", hasard(1500, 4000), 0.15, 0.15 + Math.random() * 0.5, null, s, 3);
  },
  impact(x, z) {
    if (!this.ctx) return;
    const s = this.sortie(x, z);
    this.bruit(0.04, "bandpass", 2600, 0.35, 0, null, s, 2);
    if (Math.random() < 0.25) this.note(2600, 1700, 0.15, "sine", 0.08, 0, s); // ricochet « piiiou »
  },

  // Retours pour toi -----------------------------------------------------------
  touche(bouclier = false) { // tu as touché quelqu'un : petit « tic » bien net
    this.note(bouclier ? 2600 : 1900, bouclier ? 2400 : 1600, 0.05, "square", 0.07);
    this.bruit(0.03, "highpass", 5000, 0.15);
  },
  aie() { this.bruit(0.15, "lowpass", 380, 0.6); this.note(130, 60, 0.15, "sine", 0.35); },
  ramasse() { this.note(420, 900, 0.08, "sine", 0.22); this.note(1200, 1250, 0.07, "triangle", 0.1, 0.06); },
  recharge(duree = 1.5) { // chargeur qui sort… qui rentre… culasse
    this.clic(0.25, 0, 1800);
    this.bruit(0.12, "bandpass", 900, 0.15, duree * 0.15, 600, null, 2);
    this.clic(0.35, duree * 0.6, 2400);
    this.clic(0.3, duree * 0.88, 3200); this.clic(0.25, duree * 0.95, 2600);
  },
  soin() {
    [659, 880, 1047].forEach((f, i) => { this.note(f, f, 0.35, "sine", 0.12, i * 0.09); this.note(f * 1.005, f, 0.35, "triangle", 0.04, i * 0.09); });
  },
  vide() { this.clic(0.3, 0, 1500); },
  pas(sable) { this.bruit(0.07, sable ? "bandpass" : "lowpass", sable ? 1200 : 420, sable ? 0.07 : 0.11, 0, null, null, 0.7); },
  zone() { // sirène qui monte
    for (const d of [0, 0.7]) { this.note(330, 520, 0.6, "sawtooth", 0.06, d); this.note(330, 520, 0.6, "sine", 0.12, d); }
  },
  elimine() {
    this.note(150, 60, 0.15, "sine", 0.5);
    [660, 880, 1320].forEach((f, i) => this.note(f, f, 0.18, "square", 0.07, 0.05 + i * 0.07));
  },
  victoire() { [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => { this.note(f, f, 0.32, "square", 0.07, i * 0.13); this.note(f / 2, f / 2, 0.32, "triangle", 0.1, i * 0.13); }); },
  defaite() { [392, 370, 349, 262].forEach((f, i) => this.note(f, f * 0.97, 0.45, "sawtooth", 0.07, i * 0.24)); },
  vent() { this.bruit(3, "bandpass", 400, 0.2, 0, 1600, null, 0.8); },

  // Événements ---------------------------------------------------------------
  largage() { // un avion passe, puis un signal
    this.note(70, 110, 2.2, "sawtooth", 0.07); this.bruit(2.2, "lowpass", 300, 0.12, 0, 700);
    [784, 988, 1175].forEach((f, i) => this.note(f, f, 0.25, "triangle", 0.1, 0.3 + i * 0.14));
  },
  prime() { [523, 659, 784, 1047].forEach((f, i) => this.note(f, f, 0.22, "square", 0.05, i * 0.1)); },
  // Le vent de la tempête : monte au début, retombe à la fin
  tempete(oui) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (oui && !this.ventTempete) {
      const src = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      src.buffer = this.bruitBuffer; src.loop = true;
      f.type = "bandpass"; f.frequency.value = 650; f.Q.value = 0.6;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.22, t + 3);
      src.connect(f).connect(g).connect(this.maitre); src.start();
      this.ventTempete = { src, g };
      this.bruit(2.5, "lowpass", 140, 0.6, 0.8, 50); // tonnerre
    } else if (!oui && this.ventTempete) {
      const v = this.ventTempete; this.ventTempete = null;
      v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0.0001, t + 3);
      v.src.stop(t + 3.1);
    }
  },

  // Coffres -----------------------------------------------------------------
  coffre(x, z) {
    const s = this.sortie(x, z);
    this.note(170, 260, 0.35, "sawtooth", 0.06, 0, s);           // grincement
    this.bruit(0.4, "highpass", 6000, 0.12, 0.1, null, s);         // scintillement
    [1047, 1319, 1568, 2093, 2637].forEach((f, i) => this.note(f, f, 0.35, "sine", 0.13, 0.12 + i * 0.07, s));
  },
  coffreProche(x, z) { // le petit « ting ting » qui donne envie d'aller voir
    const s = this.sortie(x, z);
    this.note(2637, 2637, 0.25, "sine", 0.09, 0, s);
    this.note(3520, 3520, 0.3, "sine", 0.07, 0.11, s);
  },

  // Ambiance : vagues + oiseaux, et le moteur de l'avion -----------------------
  ambiance() {
    if (!this.ctx || this.vagues) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = this.bruitBuffer; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 520;
    const g = ctx.createGain(); g.gain.value = 0.05;
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 0.13; lg.gain.value = 0.04;
    lfo.connect(lg).connect(g.gain);
    src.connect(f).connect(g).connect(this.maitre);
    src.start(); lfo.start();
    this.vagues = g;
    const oiseau = () => {
      if (!Jeu.moi || Jeu.etat !== "jeu") { setTimeout(oiseau, 4000); return; }
      const d = hasard(0, 0.15);
      for (let i = 0; i < entier(2, 4); i++) { const b = hasard(2600, 3400); this.note(b, b * 1.3, 0.09, "sine", 0.035, d + i * 0.14); }
      setTimeout(oiseau, hasard(5000, 11000));
    };
    setTimeout(oiseau, 3000);
  },
  moteurAvion(allume) {
    if (!this.ctx) return;
    if (allume && !this.moteur) {
      const ctx = this.ctx, o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = "sawtooth"; o.frequency.value = 62; o2.type = "square"; o2.frequency.value = 31;
      f.type = "lowpass"; f.frequency.value = 380; g.gain.value = 0.0001;
      g.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + 1);
      o.connect(f); o2.connect(f); f.connect(g).connect(this.maitre);
      o.start(); o2.start();
      this.moteur = { o, o2, g };
    } else if (!allume && this.moteur) {
      const m = this.moteur, t = this.ctx.currentTime;
      m.g.gain.cancelScheduledValues(t); m.g.gain.setValueAtTime(m.g.gain.value, t);
      m.g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      m.o.stop(t + 1.3); m.o2.stop(t + 1.3);
      this.moteur = null;
    }
  },
};

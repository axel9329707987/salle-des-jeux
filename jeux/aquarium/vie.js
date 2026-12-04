// =====================================================================
//  LA VIE DE L'AQUARIUM — gènes, faim, petits, chasse, sauvegarde. Aucun dessin ici (voir rendu.js).
//  Le monde fait 1000 de haut et Vie.largeur de large ; z va de 0 (devant) à 1 (au fond).
// =====================================================================

const REGLAGES = {
  cle: "aquarium-v1",
  eclosion: 35,            // secondes avant qu'un œuf s'ouvre
  adulte: 150,             // secondes pour devenir adulte
  vieillesse: 4200,        // âge moyen où une créature non gardée meurt
  faim: 540,               // secondes pour se vider le ventre
  jeune: 240,              // secondes pour mourir de faim, ventre vide
  ponte: 130,              // attente entre deux œufs
  maxCreatures: 26, maxPlantes: 8, reserveMax: 24, recharge: 2.2,
  mutation: 0.1,
  gardesDebut: 3, gardesMax: 8, especesParGarde: 6,
  absenceMax: 24 * 3600, ralenti: 24, // une journée d'absence = une heure de vie
  jetons: 2, jetonsParJour: 10,
  fond: 890,               // hauteur du sable
};

const GENRES = ["Lunelle", "Perline", "Filandre", "Ombrelle", "Nacrelle"];
const QUEUES = ["", "voilée", "fourchue", "effilée", "palmée"];
const MOTIFS = ["", "rayée", "perlée", "ourlée", "étoilée"];
const ANTENNES = ["", "à fanal", "à cornes", "à filaments"];
const EAUX = {
  claire: { nom: "Claire", texte: "Équilibrée : tout peut naître." },
  chaude: { nom: "Chaude", texte: "Couleurs vives, longues nageoires." },
  froide: { nom: "Froide", texte: "Bleus et violets, corps transparents." },
  abysses: { nom: "Abysses", texte: "Lumières, antennes et étoiles." },
};

const alea = (a, b) => a + Math.random() * (b - a);
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const auHasard = (l) => l[Math.floor(Math.random() * l.length)];

// ----- Les gènes -----
const CHOIX = { corps: 5, queue: 5, motif: 5, antenne: 4 };                 // une forme parmi plusieurs
const PART = { lon: [0.75, 1.4], haut: [0.7, 1.35], nag: [0.5, 1.6], oeil: [0.6, 1.5], lueur: [0, 1], trans: [0, 1], taille: [0.7, 1.35], courage: [0, 1], social: [0, 1], chasse: [0, 1], vif: [0.7, 1.3] }; // une valeur
const Genes = {
  nouveau() {
    const g = { t: alea(0, 360), t2: alea(0, 360) };
    for (const k in CHOIX) g[k] = Math.floor(alea(0, CHOIX[k]));
    for (const k in PART) g[k] = alea(...PART[k]);
    if (Math.random() < 0.6) g.antenne = 0;
    if (Math.random() < 0.4) g.motif = 0;
    if (g.chasse > 0.75 && Math.random() < 0.5) g.chasse = 0.4;
    return g;
  },
  // Un petit : chaque gène vient d'un parent, avec parfois une mutation que l'eau favorise
  petit(a, b, eau) {
    const g = {}, M = REGLAGES.mutation;
    for (const k of ["t", "t2"]) {
      const ecart = ((b[k] - a[k] + 540) % 360) - 180;
      g[k] = a[k] + ecart * Math.random() + alea(-14, 14);
      if (Math.random() < M) g[k] = alea(0, 360);
    }
    for (const k in CHOIX) g[k] = Math.random() < M ? Math.floor(alea(0, CHOIX[k])) : auHasard([a, b])[k];
    for (const k in PART) {
      const [bas, haut] = PART[k];
      g[k] = borne(a[k] + (b[k] - a[k]) * Math.random() + alea(-1, 1) * (haut - bas) * (Math.random() < M ? 0.5 : 0.06), bas, haut);
    }
    const p = 0.28;
    if (eau === "chaude" && Math.random() < p) { g.t = alea(-40, 60); g.nag = borne(g.nag + 0.25, 0.5, 1.6); }
    if (eau === "froide" && Math.random() < p) { g.t = alea(180, 280); g.trans = borne(g.trans + 0.25, 0, 1); }
    if (eau === "abysses" && Math.random() < p) { g.lueur = borne(g.lueur + 0.3, 0, 1); if (Math.random() < 0.5) g.antenne = 1 + Math.floor(alea(0, 3)); else if (Math.random() < 0.4) g.motif = 4; }
    g.t = (g.t + 720) % 360; g.t2 = (g.t2 + 720) % 360;
    return g;
  },
  espece: (g) => `${g.corps}${g.queue}${g.motif}${g.antenne}`,
  nom(cle) {
    const [c, q, m, a] = [...cle].map(Number);
    return [GENRES[c], QUEUES[q], MOTIFS[m], ANTENNES[a]].filter(Boolean).join(" ");
  },
  caractere(g) {
    const l = [];
    if (g.chasse > 0.75) l.push("chasseuse");
    l.push(g.courage > 0.66 ? "curieuse" : g.courage < 0.33 ? "timide" : "calme");
    if (g.social > 0.66) l.push("aime la compagnie"); else if (g.social < 0.25) l.push("solitaire");
    return l.join(", ");
  },
};

const Vie = {
  largeur: 1400,
  d: null,               // ce qui est sauvegardé
  nourriture: [],        // {x, y, z, vy}
  doigt: null,           // {x, y} : où le joueur regarde
  evenements: [],        // messages pour l'écran
  t: 0, tPlancton: 0, tVisite: 70,

  neuf() {
    const d = { v: 1, creatures: [], plantes: [], especes: {}, eau: "claire", reserve: REGLAGES.reserveMax, id: 1, t: Date.now(), jour: "", gagnes: 0, nes: 0 };
    this.d = d;
    for (const x of [0.4, 0.56]) this.pondre(Genes.nouveau(), x * this.largeur, REGLAGES.fond - 10, 1, REGLAGES.eclosion * alea(0.75, 0.85));
    // Les deux premières se plaisent et ne chassent pas : l'aquarium démarre toujours
    for (const c of d.creatures) { c.g.chasse = Math.min(c.g.chasse, 0.4); c.g.social = Math.max(c.g.social, 0.6); c.g.courage = Math.max(c.g.courage, 0.5); }
    d.plantes.push({ x: 0.2, type: 0, h: 1, t: 130 }, { x: 0.82, type: 1, h: 1, t: 330 });
  },

  // ----- Sauvegarde -----
  charger() {
    let brut = null;
    try { brut = localStorage.getItem(REGLAGES.cle); } catch (e) { /* stockage bloqué */ }
    try {
      const d = JSON.parse(brut);
      if (d && d.v === 1 && Array.isArray(d.creatures) && Array.isArray(d.plantes) && d.especes) {
        const bons = (g) => g && Number.isFinite(g.t) && Number.isFinite(g.t2) && Object.keys(CHOIX).every((k) => Number.isInteger(g[k]) && g[k] >= 0 && g[k] < CHOIX[k]) && Object.keys(PART).every((k) => Number.isFinite(g[k]));
        d.creatures = d.creatures.filter((c) => c && bons(c.g) && Number.isFinite(c.x) && Number.isFinite(c.y));
        d.plantes = d.plantes.filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.h) && Number.isFinite(p.t));
        for (const k of Object.keys(d.especes)) if (!d.especes[k] || !bons(d.especes[k].g) || Genes.espece(d.especes[k].g) !== k) delete d.especes[k];
        if (!EAUX[d.eau]) d.eau = "claire";
        this.d = d;
        for (const c of d.creatures) this.preparer(c);
        return this.rattraper((Date.now() - d.t) / 1000);
      }
    } catch (e) { /* illisible */ }
    if (brut) try { localStorage.setItem(REGLAGES.cle + "-abimee", brut); } catch (e) { /* plein */ }
    this.neuf();
    return null;
  },
  sauver() {
    this.d.t = Date.now();
    const propre = (k, v) => (k[0] === "_" ? undefined : typeof v === "number" && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v);
    try { localStorage.setItem(REGLAGES.cle, JSON.stringify(this.d, propre)); } catch (e) { /* stockage plein */ }
  },
  // Ce qui sert seulement à bouger : jamais sauvegardé (commence par _)
  preparer(c) { c._vx = c._vx || 0; c._vy = c._vy || 0; c._sens = c._sens || (Math.random() < 0.5 ? -1 : 1); c._vue = c._vue ?? c._sens; c._ph = alea(0, 9); c._but = null; c._tBut = 0; c._peur = 0; c._nage = 0; },

  // ----- Naissances et morts -----
  pondre(g, x, y, gen, age = 0, parents = null) {
    const c = { id: this.d.id++, g, x, y, z: alea(0.1, 0.8), oeuf: true, age, ventre: 0.8, sante: 1, garde: false, nom: "", gen, parents, ponte: REGLAGES.ponte * 0.4, vie: REGLAGES.vieillesse * alea(0.75, 1.3) };
    this.preparer(c);
    this.d.creatures.push(c);
    return c;
  },
  eclore(c) {
    c.oeuf = false; c.age = 0; c.ventre = 0.75;
    this.d.nes++;
    const cle = Genes.espece(c.g), nouvelle = !this.d.especes[cle];
    if (nouvelle) this.d.especes[cle] = { g: { ...c.g }, n: 1, quand: Date.now() };
    else this.d.especes[cle].n++;
    this.dire(nouvelle ? "decouverte" : "naissance", c, cle);
    return nouvelle;
  },
  mourir(c, cause) {
    this.d.creatures = this.d.creatures.filter((x) => x !== c);
    this.dire("mort", c, cause);
  },
  dire(type, c, info) { this.evenements.push({ type, c, info }); },
  // Un écran étroit contient moins de monde
  maximum() { return this.largeur < 800 ? 15 : REGLAGES.maxCreatures; },
  relacher(c) { this.d.creatures = this.d.creatures.filter((x) => x !== c); },
  gardesMax() { return Math.min(REGLAGES.gardesMax, REGLAGES.gardesDebut + Math.floor(Object.keys(this.d.especes).length / REGLAGES.especesParGarde)); },
  gardes() { return this.d.creatures.filter((c) => c.garde).length; },
  garder(c) {
    if (!c.garde && this.gardes() >= this.gardesMax()) return false;
    c.garde = !c.garde;
    return true;
  },
  nom: (c) => c.nom || Genes.nom(Genes.espece(c.g)),
  taille: (c) => c.g.taille * (0.38 + 0.62 * Math.min(1, c.age / REGLAGES.adulte)),
  adulte: (c) => !c.oeuf && c.age > REGLAGES.adulte,
  chasseuse: (c) => c.g.chasse > 0.75,
  proie(c, p) { return p !== c && !p.oeuf && !p.garde && this.taille(p) < this.taille(c) * 0.85 && Genes.espece(p.g) !== Genes.espece(c.g); },

  // Ce qui vieillit, que le joueur soit là ou non
  vieillir(c, dt) {
    c.age += dt;
    if (c.oeuf) { if (c.age > REGLAGES.eclosion) this.eclore(c); return; }
    c.ponte = Math.max(0, c.ponte - dt);
    c.ventre = Math.max(0, c.ventre - dt / REGLAGES.faim);
    if (c.ventre > 0) c.sante = Math.min(1, c.sante + dt / 60);
    else c.sante -= dt / REGLAGES.jeune;
    if (c.garde) { c.sante = Math.max(0.15, c.sante); return; }
    if (c.sante <= 0) this.mourir(c, "faim");
    else if (c.age > c.vie) this.mourir(c, "vieillesse");
  },
  peutPondre: (c) => Vie.adulte(c) && c.ventre > 0.55 && c.ponte <= 0 && c.sante > 0.6,
  seReproduire(a, b) {
    const n = this.d.creatures.length;
    if (n >= this.maximum()) return false;
    a.ponte = b.ponte = REGLAGES.ponte * alea(0.8, 1.4) * (1 + n / 7); // plus il y a de monde, plus c'est lent
    a.ventre -= 0.18; b.ventre -= 0.18;
    const o = this.pondre(Genes.petit(a.g, b.g, this.d.eau), borne((a.x + b.x) / 2, 40, this.largeur - 40), (a.y + b.y) / 2, Math.max(a.gen, b.gen) + 1, 0, [this.nom(a), this.nom(b)]);
    this.dire("oeuf", o);
    return true;
  },

  // ----- L'absence : la vie continue au ralenti -----
  rattraper(secondes) {
    if (!(secondes > 60)) return null;
    const avant = this.evenements;
    this.evenements = [];
    let reste = Math.min(secondes, REGLAGES.absenceMax) / REGLAGES.ralenti;
    const pas = 5;
    while (reste > 0) {
      const dt = Math.min(pas, reste);
      reste -= dt;
      for (const c of [...this.d.creatures]) this.vieillir(c, dt);
      const l = this.d.creatures.filter((c) => !c.oeuf);
      // Le plancton des plantes se partage entre toutes, les plus affamées d'abord
      let plancton = this.d.plantes.length * 0.0042 * dt + 0.01 * dt;
      for (const c of [...l].sort((a, b) => a.ventre - b.ventre)) { const k = Math.min(plancton, 1 - c.ventre, 0.1); c.ventre += k; plancton -= k; }
      for (const c of l) {
        if (!this.d.creatures.includes(c)) continue;
        if (this.chasseuse(c) && c.ventre < 0.25 && Math.random() < dt / 120) {
          const p = l.find((x) => this.d.creatures.includes(x) && this.proie(c, x));
          if (p) { c.ventre = Math.min(1, c.ventre + 0.6); this.mourir(p, "mangée"); }
        }
        if (this.peutPondre(c) && Math.random() < dt / 80) { const b = l.find((x) => x !== c && this.peutPondre(x)); if (b) this.seReproduire(c, b); }
      }
    }
    this.d.reserve = REGLAGES.reserveMax;
    if (this.d.creatures.length < 2) this.visite();
    const ev = this.evenements;
    this.evenements = avant;
    return {
      secondes,
      nes: ev.filter((e) => e.type === "naissance" || e.type === "decouverte").length,
      decouvertes: ev.filter((e) => e.type === "decouverte"),
      morts: ev.filter((e) => e.type === "mort"),
      oeufs: this.d.creatures.filter((c) => c.oeuf).length,
      faim: this.d.creatures.filter((c) => !c.oeuf && c.ventre < 0.25).length,
    };
  },
  visite() { const o = this.pondre(Genes.nouveau(), alea(0.15, 0.85) * this.largeur, -20, 1, 0); this.dire("visite", o); },

  // ----- Les gestes du joueur -----
  nourrir(x, y) {
    if (this.d.reserve < 1) return false;
    this.d.reserve--;
    for (let i = 0; i < 4; i++) this.nourriture.push({ x: x + alea(-26, 26), y: y + alea(-14, 14), z: alea(0.1, 0.7), vy: alea(22, 38), force: 0.14, p: alea(0, 6) });
    return true;
  },
  planter(x) {
    if (this.d.plantes.length >= REGLAGES.maxPlantes) return "Le sable est plein : 8 plantes au maximum.";
    const px = borne(x / this.largeur, 0.04, 0.96);
    if (this.d.plantes.some((p) => Math.abs(p.x - px) * this.largeur < 45)) return "Trop près d'une autre plante.";
    this.d.plantes.push({ x: px, type: Math.floor(alea(0, 3)), h: 0.15, t: alea(0, 360) });
    return "";
  },

  // ----- La vie en direct -----
  maj(dt) {
    this.t += dt;
    const d = this.d;
    d.reserve = Math.min(REGLAGES.reserveMax, d.reserve + dt / REGLAGES.recharge);
    for (const p of d.plantes) p.h = Math.min(1, p.h + dt / 90);
    // Les plantes lâchent un peu de plancton
    this.tPlancton -= dt;
    if (this.tPlancton <= 0 && this.nourriture.length < 60) {
      this.tPlancton = 9 / (1 + d.plantes.length * 0.6);
      const p = d.plantes.length ? auHasard(d.plantes) : { x: Math.random(), h: 1 };
      this.nourriture.push({ x: p.x * this.largeur, y: REGLAGES.fond - 120 * p.h, z: alea(0.2, 0.7), vy: alea(-16, -7), force: 0.07, plancton: true, p: alea(0, 6) });
    }
    // Un œuf inconnu arrive quand il reste de la place
    this.tVisite -= dt;
    if (this.tVisite <= 0) {
      this.tVisite = alea(200, 320);
      if (d.creatures.length < 10) this.visite();
    }
    for (const n of this.nourriture) {
      n.x += Math.sin(this.t * 1.3 + n.p) * 9 * dt;
      n.y += n.vy * dt;
      n.age = (n.age || 0) + dt;
      if (n.y > REGLAGES.fond) { n.y = REGLAGES.fond; n.vy = 0; }
    }
    this.nourriture = this.nourriture.filter((n) => n.age < 60 && n.y > 20 && !n.mange);
    for (const c of [...d.creatures]) { this.vieillir(c, dt); if (d.creatures.includes(c)) this.bouger(c, dt); }
    this.couples(dt);
  },
  couples(dt) {
    const l = this.d.creatures.filter(this.peutPondre);
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
      const a = l[i], b = l[j];
      if (!this.peutPondre(a) || !this.peutPondre(b)) continue;
      if (Math.hypot(a.x - b.x, a.y - b.y) < 130 && Math.random() < dt * 0.35) this.seReproduire(a, b);
    }
  },

  bouger(c, dt) {
    if (c.oeuf) { // l'œuf tombe et roule un peu
      if (c.y < REGLAGES.fond - 8) c.y = Math.min(REGLAGES.fond - 8, c.y + 42 * dt);
      return;
    }
    const g = c.g, s = this.taille(c), faim = c.ventre < 0.7;
    c._peur = Math.max(0, c._peur - dt);
    let vitesse = 46 * g.vif, fx = 0, fy = 0, presse = 1;
    // 1. Fuir une chasseuse affamée
    for (const p of this.d.creatures) {
      if (p._proie === c.id) { const dx = c.x - p.x, dy = c.y - p.y, q = Math.hypot(dx, dy) || 1; if (q < 260) { fx += dx / q * 3; fy += dy / q * 3; presse = 2.1; } }
    }
    // 2. Chasser
    c._proie = 0;
    if (presse === 1 && this.chasseuse(c) && c.ventre < 0.35 && this.adulte(c)) {
      let cible = null, best = 420;
      for (const p of this.d.creatures) if (this.proie(c, p)) { const q = Math.hypot(p.x - c.x, p.y - c.y); if (q < best) { best = q; cible = p; } }
      if (cible) {
        c._proie = cible.id; presse = 2.3;
        fx += (cible.x - c.x) / best * 3; fy += (cible.y - c.y) / best * 3;
        if (best < 34 * s) { c.ventre = Math.min(1, c.ventre + 0.6); this.mourir(cible, "mangée"); }
      }
    }
    // 3. Manger
    if (faim && presse === 1) {
      let n = null, best = 380;
      for (const p of this.nourriture) if (!p.mange) { const q = Math.hypot(p.x - c.x, p.y - c.y); if (q < best) { best = q; n = p; } }
      if (n) {
        fx += (n.x - c.x) / best * 2; fy += (n.y - c.y) / best * 2; presse = 1.5;
        if (best < 26 + 18 * s) { n.mange = true; c.ventre = Math.min(1, c.ventre + n.force); c._nage += 1; this.dire("miam", c); }
      }
    }
    // 4. Le doigt du joueur : les curieuses viennent, les timides s'en vont
    if (this.doigt && presse === 1) {
      const dx = this.doigt.x - c.x, dy = this.doigt.y - c.y, q = Math.hypot(dx, dy) || 1;
      if (g.courage > 0.6 && q < 420 && q > 70) { fx += dx / q * 1.6; fy += dy / q * 1.6; presse = 1.25; }
      else if (g.courage < 0.33 && q < 170) { fx -= dx / q * 3; fy -= dy / q * 3; presse = 1.9; }
    }
    // 5. La compagnie
    for (const p of this.d.creatures) {
      if (p === c || p.oeuf) continue;
      const dx = p.x - c.x, dy = p.y - c.y, q = Math.hypot(dx, dy) || 1;
      if (q < 60) { fx -= dx / q * 0.8; fy -= dy / q * 0.8; }
      else if (q < 300 && g.social > 0.5 && (Genes.espece(p.g) === Genes.espece(c.g) || (this.peutPondre(c) && this.peutPondre(p)))) { fx += dx / q * 0.45; fy += dy / q * 0.45; }
      else if (q < 160 && g.social < 0.25) { fx -= dx / q * 0.4; fy -= dy / q * 0.4; }
    }
    // 6. Se promener
    c._tBut -= dt;
    if (!c._but || c._tBut <= 0 || Math.hypot(c._but.x - c.x, c._but.y - c.y) < 40) {
      c._but = { x: alea(0.08, 0.92) * this.largeur, y: alea(130, REGLAGES.fond - 90), z: alea(0.05, 0.9) };
      c._tBut = alea(5, 13);
    }
    const bx = c._but.x - c.x, by = c._but.y - c.y, bq = Math.hypot(bx, by) || 1;
    fx += bx / bq * 0.8; fy += by / bq * 0.8;
    c.z += (c._but.z - c.z) * Math.min(1, dt * 0.12);
    // Bords
    const m = 70;
    if (c.x < m) fx += (m - c.x) / 18; if (c.x > this.largeur - m) fx -= (c.x - this.largeur + m) / 18;
    if (c.y < 110) fy += (110 - c.y) / 18; if (c.y > REGLAGES.fond - 60) fy -= (c.y - REGLAGES.fond + 60) / 18;

    const f = Math.hypot(fx, fy) || 1;
    vitesse *= presse * (0.8 + 0.2 * s) * (0.55 + 0.45 * c.sante);
    const pulse = g.corps === 3 ? 0.55 + 0.75 * Math.max(0, Math.sin(c._nage * 0.7)) : 1; // les méduses avancent par à-coups
    const k = Math.min(1, dt * 1.5);
    c._vx += (fx / f * vitesse * pulse - c._vx) * k;
    c._vy += (fy / f * vitesse * pulse * 0.75 - c._vy) * k;
    c.x = borne(c.x + c._vx * dt, 10, this.largeur - 10);
    c.y = borne(c.y + c._vy * dt, 40, REGLAGES.fond - 10);
    c._nage += dt * (2.2 + Math.hypot(c._vx, c._vy) * 0.055);
    if (Math.abs(c._vx) > 6) c._sens = Math.sign(c._vx);
    c._vue += (c._sens - c._vue) * Math.min(1, dt * 4);
  },
};

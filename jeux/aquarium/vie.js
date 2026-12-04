// =====================================================================
//  LA VIE DE L'AQUARIUM — gènes, faim, petits, chasse, sauvegarde. Aucun dessin ici (voir rendu.js).
//  Le monde fait 3000 de haut (surface, récif, abysses) et Vie.largeur de large ; z va de 0 (devant) à 1 (au fond).
// =====================================================================

const REGLAGES = {
  cle: "aquarium-v1",
  eclosion: 35,            // secondes avant qu'un œuf s'ouvre
  adulte: 150,             // secondes pour devenir adulte
  vieillesse: 4200,        // âge moyen où une créature non gardée meurt
  faim: 540,               // secondes pour se vider le ventre
  jeune: 240,              // secondes pour mourir de faim, ventre vide
  ponte: 130,              // attente entre deux œufs
  maxCreatures: 40, maxPlantes: 12, reserveMax: 24, recharge: 2.2,
  mutation: 0.1,
  gardesDebut: 3, gardesMax: 8, especesParGarde: 6,
  absenceMax: 24 * 3600, ralenti: 24, // une journée d'absence = une heure de vie
  jetons: 2, jetonsParJour: 10,
  fond: 1890,              // le sable du récif (un plateau percé d'une faille)
  abysses: 2890,           // le fond des abysses
  hauteur: 3000,           // trois étages de 1000
  plafondAbysses: 2060,    // le dessous du plateau du récif
  faille: [0.64, 0.82],    // où le plateau s'ouvre vers les abysses (part de la largeur), à côté de la barre d'outils
};
// Où chaque étage se promène : 0 surface, 1 récif, 2 abysses
const ZONES = [[120, 880], [1130, 1830], [2150, 2830]];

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
  petit(a, b, eau, M = REGLAGES.mutation) {
    const g = {};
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
  espece: (g) => g.legende ? `L${g.legende}` : `${g.corps}${g.queue}${g.motif}${g.antenne}`,
  nom(cle) {
    if (cle[0] === "L") return LEGENDES[+cle.slice(1)].nom;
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
  graines: [],           // graines qui flottent : {x, y, type, age, p}
  t: 0, tPlancton: 0, tVisite: 70, tGraine: 45, heureForcee: null,

  neuf() {
    const d = { v: 1, version: 2, creatures: [], plantes: [], especes: {}, eau: "claire", reserve: REGLAGES.reserveMax, id: 1, t: Date.now(), jour: "", gagnes: 0, nes: 0 };
    this.d = d;
    for (const x of [0.4, 0.56]) this.pondre(Genes.nouveau(), x * this.largeur, REGLAGES.fond - 10, 1, REGLAGES.eclosion * alea(0.75, 0.85));
    // Les deux premières se plaisent et ne chassent pas : l'aquarium démarre toujours
    for (const c of d.creatures) { c.g.chasse = Math.min(c.g.chasse, 0.4); c.g.social = Math.max(c.g.social, 0.6); c.g.courage = Math.max(c.g.courage, 0.5); }
    this.completer(d);
    d.plantes.push({ x: 0.2, type: 0, h: 1, t: 130 }, { x: 0.9, type: 1, h: 1, t: 330 });
  },

  // Le jour et la nuit suivent l'heure de l'appareil : 0 = plein jour, 1 = pleine nuit
  nuit() {
    const m = new Date(), h = this.heureForcee ?? m.getHours() + m.getMinutes() / 60;
    const u = borne(h < 12 ? (8 - h) / 2 : (h - 19) / 2, 0, 1);
    return u * u * (3 - 2 * u);
  },
  // Une plante de ce type, assez grande, se trouve-t-elle près de là ?
  pres(o, type, r = 170) { return Math.abs((o.y ?? REGLAGES.fond) - REGLAGES.fond) < 450 && this.d.plantes.some((p) => p.type === type && p.h > 0.6 && Math.abs(p.x * this.largeur - o.x) < r); }, // les plantes n'agissent qu'au récif
  plancton() { const n = this.nuit(); return Math.min(10, this.d.plantes.reduce((s, p) => s + PLANTES[p.type].plancton * (p.type === 6 ? 1 + n * 1.5 : 1), 0)); },
  nomParent: (p) => (typeof p === "string" ? p : p.nom),
  parents: (a, b) => [a, b].map((c) => ({ nom: Vie.nom(c), g: { ...c.g }, p: (c.parents || []).map(Vie.nomParent) })),
  // Ce que les anciennes sauvegardes n'ont pas encore
  completer(d) {
    const compte = (o, ok, defaut) => { const r = {}; if (!o || typeof o !== "object") return defaut; for (const k of Object.keys(o)) if (ok(+k) && Number.isInteger(o[k]) && o[k] >= 0) r[k] = o[k]; return r; };
    const plante = (k) => Number.isInteger(k) && k >= 0 && k < PLANTES.length;
    d.graines = compte(d.graines, plante, { 0: 2, 1: 1, 2: 1 });
    d.essais = compte(d.essais, (k) => k >= 1 && k < LEGENDES.length, {});
    d.plantesVues = compte(d.plantesVues, plante, { 0: 1, 1: 1, 2: 1 });
    for (const p of d.plantes) d.plantesVues[p.type] = 1;
    for (const c of d.creatures) Ame.completer(c, d.creatures);
    for (const c of d.creatures) if (c.parents) c.parents = Array.isArray(c.parents) ? c.parents.filter((p) => typeof p === "string" || (p && typeof p.nom === "string" && this.bons(p.g) && Array.isArray(p.p))) : null;
  },
  bons: (g) => !!g && Number.isFinite(g.t) && Number.isFinite(g.t2) && (g.legende === undefined || (Number.isInteger(g.legende) && g.legende > 0 && g.legende < LEGENDES.length)) && Object.keys(CHOIX).every((k) => Number.isInteger(g[k]) && g[k] >= 0 && g[k] < CHOIX[k]) && Object.keys(PART).every((k) => Number.isFinite(g[k])),

  // ----- Sauvegarde -----
  charger() {
    let brut = null;
    try { brut = localStorage.getItem(REGLAGES.cle); } catch (e) { /* stockage bloqué */ }
    try {
      const d = JSON.parse(brut);
      if (d && d.v === 1 && Array.isArray(d.creatures) && Array.isArray(d.plantes) && d.especes) {
        const bons = this.bons;
        d.creatures = d.creatures.filter((c) => c && bons(c.g) && Number.isFinite(c.x) && Number.isFinite(c.y));
        d.plantes = d.plantes.filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.h) && Number.isFinite(p.t) && Number.isInteger(p.type) && p.type >= 0 && p.type < PLANTES.length);
        for (const k of Object.keys(d.especes)) if (!d.especes[k] || !bons(d.especes[k].g) || Genes.espece(d.especes[k].g) !== k) delete d.especes[k];
        if (!EAUX[d.eau]) d.eau = "claire";
        this.completer(d);
        // L'aquarium d'avant devient le récif (on garde une copie, au cas où)
        if (d.version !== 2) {
          try { localStorage.setItem(REGLAGES.cle + "-avant-profondeur", brut); } catch (e) { /* plein */ }
          for (const c of d.creatures) c.y += 1000;
          const [f0, f1] = REGLAGES.faille;
          const m = 64 / this.largeur, pas = 50 / this.largeur, n = [0, 0];
          for (const p of d.plantes) if (p.x > f0 - m && p.x < f1 + m) { const g = p.x < (f0 + f1) / 2 ? 0 : 1; p.x = g ? f1 + m + n[1]++ * pas : f0 - m - n[0]++ * pas; }
          d.version = 2;
        }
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
    if (y > REGLAGES.fond - 10 && y < REGLAGES.plafondAbysses + 10 && !this.dansFaille(x)) y = REGLAGES.fond - 10; // jamais dans la roche du plateau
    const c = { id: this.d.id++, g, x, y, z: alea(0.1, 0.8), oeuf: true, age, ventre: 0.8, sante: 1, garde: false, nom: "", gen, parents, lien: 0, amie: 0, rivale: 0, mere: 0, journal: [], ponte: REGLAGES.ponte * 0.4, vie: REGLAGES.vieillesse * alea(0.75, 1.3) };
    this.preparer(c);
    this.d.creatures.push(c);
    return c;
  },
  eclore(c) {
    c.oeuf = false; c.age = 0; c.ventre = 0.75;
    Ame.noter(c, c.parents && c.parents.length ? `Naissance. Parents : ${c.parents.map(this.nomParent).join(" et ")}.` : "Naissance, d'un œuf inconnu.");
    this.d.nes++;
    const cle = Genes.espece(c.g), nouvelle = !this.d.especes[cle];
    if (nouvelle) this.d.especes[cle] = { g: { ...c.g }, n: 1, quand: Date.now() };
    else this.d.especes[cle].n++;
    this.dire(nouvelle ? "decouverte" : "naissance", c, cle);
    return nouvelle;
  },
  mourir(c, cause) {
    Ame.partir(c, true);
    this.d.creatures = this.d.creatures.filter((x) => x !== c);
    this.dire("mort", c, cause);
  },
  dire(type, c, info) { this.evenements.push({ type, c, info }); },
  // Un écran étroit contient moins de monde
  maximum() { return this.largeur < 800 ? 24 : REGLAGES.maxCreatures; },
  // ----- Les trois étages -----
  dansFaille(x) { const u = x / this.largeur; return u > REGLAGES.faille[0] && u < REGLAGES.faille[1]; },
  // Le sol sous ce point : le sable du récif, ou le fond des abysses (sous le plateau, ou dans la faille)
  sol(x, y) { return y > REGLAGES.fond + 5 || this.dansFaille(x) ? REGLAGES.abysses : REGLAGES.fond; },
  plafond(x, y) { return y > REGLAGES.fond + 5 && !this.dansFaille(x) ? REGLAGES.plafondAbysses : 40; },
  etageDe: (y) => (y < 1000 ? 0 : y < 2000 ? 1 : 2),
  // L'étage où elle aime vivre : celles qui brillent en bas, les vives et courageuses en haut
  etage(c) {
    if (c._etage === undefined) { const g = c.g; c._etage = g.legende ? LEGENDES[g.legende].etage ?? 1 : g.lueur > 0.69 ? 2 : g.vif > 1.02 && g.courage > 0.45 ? 0 : 1; }
    return c._etage;
  },
  // Pour passer du récif aux abysses (ou l'inverse), on passe par la faille
  chemin(c, p) {
    const dessus = c.y < REGLAGES.fond + 5, la = p.y < REGLAGES.fond + 5;
    if (dessus === la || this.dansFaille(c.x)) return p;
    const [f0, f1] = REGLAGES.faille;
    return { x: borne(c.x, (f0 + 0.04) * this.largeur, (f1 - 0.04) * this.largeur), y: dessus ? REGLAGES.fond - 60 : REGLAGES.plafondAbysses + 60 };
  },
  // Garde une créature dans l'eau : pas dans le sable, pas dans la roche du plateau
  contenir(c) {
    if (c.y > REGLAGES.fond + 5 && c.y < REGLAGES.plafondAbysses + 5) c.x = borne(c.x, REGLAGES.faille[0] * this.largeur + 12, REGLAGES.faille[1] * this.largeur - 12);
    c.y = borne(c.y, this.plafond(c.x, c.y) + 10, this.sol(c.x, c.y) - 10);
  },
  relacher(c) { Ame.partir(c); this.d.creatures = this.d.creatures.filter((x) => x !== c); },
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
  proie(c, p) { return p !== c && !p.oeuf && !p.garde && !p.g.legende && !this.pres(p, 1, 90) && this.taille(p) < this.taille(c) * 0.85 && Genes.espece(p.g) !== Genes.espece(c.g); },

  // Ce qui vieillit, que le joueur soit là ou non
  vieillir(c, dt) {
    c.age += dt;
    if (c.oeuf) { if (this.pres(c, 3)) c.age += dt; if (c.age > REGLAGES.eclosion) this.eclore(c); return; }
    c.ponte = Math.max(0, c.ponte - dt);
    c.ventre = Math.max(0, c.ventre - dt / REGLAGES.faim);
    if (c.ventre > 0) c.sante = Math.min(1, c.sante + dt / 60);
    else c.sante -= dt / REGLAGES.jeune;
    if (this.pres(c, 2)) c.sante = Math.min(1, c.sante + dt / 40);
    if (this.pres(c, 7)) c.vie += dt * 0.5;
    if (c.garde || c.g.legende) { c.sante = Math.max(0.15, c.sante); return; } // gardées et légendaires ne meurent jamais
    if (c.sante <= 0) this.mourir(c, "faim");
    else if (c.age > c.vie) this.mourir(c, "vieillesse");
  },
  peutPondre: (c) => Vie.adulte(c) && c.ventre > 0.55 && c.ponte <= 0 && c.sante > 0.6,
  seReproduire(a, b) {
    const n = this.d.creatures.length;
    if (n >= this.maximum() - 3) return false; // trois places restent libres pour le labo
    a.ponte = b.ponte = REGLAGES.ponte * alea(0.8, 1.4) * (1 + n / 5); // plus il y a de monde, plus c'est lent
    a.ventre -= 0.18; b.ventre -= 0.18;
    const x = borne((a.x + b.x) / 2, 40, this.largeur - 40);
    const g = Genes.petit(a.g, b.g, this.d.eau, REGLAGES.mutation * (this.pres({ x }, 9) ? 2 : 1));
    const p = this.d.plantes.find((q) => q.h > 0.6 && Math.abs(q.x * this.largeur - x) < 110); // la plante d'à côté marque parfois le petit
    if (p && Math.random() < 0.3) Plantes.influer(g, p.type, p.t);
    const o = this.pondre(g, x, (a.y + b.y) / 2, Math.max(a.gen, b.gen) + 1, 0, this.parents(a, b));
    o.mere = a.id;
    Ame.noter(a, `A eu un œuf avec ${this.nom(b)}.`); Ame.noter(b, `A eu un œuf avec ${this.nom(a)}.`);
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
      let plancton = this.plancton() * 0.0042 * dt + 0.01 * dt;
      for (const c of [...l].sort((a, b) => a.ventre - b.ventre)) { const k = Math.min(plancton, 1 - c.ventre, 0.1); c.ventre += k; plancton -= k; }
      for (const c of l) {
        if (!this.d.creatures.includes(c)) continue;
        if (this.chasseuse(c) && c.ventre < 0.25 && !this.pres(c, 5) && Math.random() < dt / 120) {
          const p = l.find((x) => this.d.creatures.includes(x) && this.proie(c, x));
          if (p) { c.ventre = Math.min(1, c.ventre + 0.6); this.mourir(p, "mangée"); }
        }
        if (this.peutPondre(c) && Math.random() < dt / 80) { const b = l.find((x) => x !== c && this.peutPondre(x)); if (b) this.seReproduire(c, b); }
      }
    }
    this.d.reserve = REGLAGES.reserveMax;
    // Les plantes ont grandi et laissé quelques graines
    for (const p of this.d.plantes) p.h = Math.min(1, p.h + secondes / 90);
    let graines = 0;
    for (let i = 0; i < 3; i++) if (this.d.plantes.length && Math.random() < secondes / 14400) { const t = this.graineDe(auHasard(this.d.plantes)); this.ramasser(t); graines++; }
    if (this.d.creatures.length < 2) this.visite();
    const ev = this.evenements;
    this.evenements = avant;
    return {
      secondes, graines,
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
    for (let i = 0; i < 4; i++) this.nourriture.push({ x: x + alea(-26, 26), y: y + alea(-14, 14), z: alea(0.1, 0.7), vy: alea(14, 24), force: 0.14, p: alea(0, 6) });
    return true;
  },
  // La graine que donne une plante : la sienne, ou un croisement avec une voisine
  graineDe(p) {
    const l = this.d.plantes.filter((q) => q.type !== p.type && q.h >= 0.9 && Math.abs(q.x - p.x) * this.largeur < 200).map((q) => Plantes.croiser(p.type, q.type)).filter((t) => t !== undefined);
    return l.length && Math.random() < 0.35 ? auHasard(l) : p.type;
  },
  ramasser(type) { const d = this.d, neuve = !d.plantesVues[type]; d.graines[type] = (d.graines[type] || 0) + 1; d.plantesVues[type] = 1; return neuve; },
  deterrer(p) { this.d.plantes = this.d.plantes.filter((q) => q !== p); this.ramasser(p.type); },
  planter(x, type) {
    if (x > REGLAGES.faille[0] * this.largeur - 60 && x < REGLAGES.faille[1] * this.largeur + 60) return "Pas de sable ici : c'est la faille.";
    if (!this.d.graines[type]) return "Tu n'as plus cette graine.";
    if (this.d.plantes.length >= REGLAGES.maxPlantes) return `Le sable est plein : ${REGLAGES.maxPlantes} plantes au maximum.`;
    const px = borne(x / this.largeur, 0.04, 0.96);
    if (this.d.plantes.some((p) => Math.abs(p.x - px) * this.largeur < 45)) return "Trop près d'une autre plante.";
    this.d.graines[type]--;
    this.d.plantes.push({ x: px, type, h: 0.15, t: alea(0, 360) });
    return "";
  },

  // ----- La vie en direct -----
  maj(dt) {
    this.t += dt;
    const d = this.d, nuit = this.nuit();
    this.estNuit = nuit > 0.6;
    d.reserve = Math.min(REGLAGES.reserveMax, d.reserve + dt / REGLAGES.recharge);
    for (const p of d.plantes) p.h = Math.min(1, p.h + dt / 90);
    // Les plantes lâchent un peu de plancton
    this.tPlancton -= dt;
    if (this.tPlancton <= 0 && this.nourriture.length < 60) {
      this.tPlancton = 9 / (1 + this.plancton() * 0.6);
      const p = d.plantes.length ? auHasard(d.plantes) : { x: Math.random(), h: 1 };
      this.nourriture.push({ x: p.x * this.largeur, y: REGLAGES.fond - 120 * p.h, z: alea(0.2, 0.7), vy: alea(-16, -7), force: 0.07, plancton: true, p: alea(0, 6) });
    }
    // La neige marine tombe dans les abysses : c'est leur plancton
    this.tNeige = (this.tNeige || 0) - dt;
    if (this.tNeige <= 0) {
      this.tNeige = alea(2.5, 4);
      if (this.nourriture.filter((n) => n.neige).length < 25) this.nourriture.push({ x: alea(0.05, 0.95) * this.largeur, y: REGLAGES.plafondAbysses + 20, z: alea(0.2, 0.8), vy: alea(6, 10), force: 0.07, plancton: true, neige: true, p: alea(0, 6) });
    }
    // Un œuf inconnu arrive quand il reste de la place
    this.tVisite -= dt * (1 + 0.6 * Math.min(2, d.plantes.filter((p) => p.type === 8 && p.h > 0.6).length));
    if (this.tVisite <= 0) {
      this.tVisite = alea(200, 320);
      if (d.creatures.length < 10) this.visite();
    }
    // Une plante adulte lâche une graine
    this.tGraine -= dt;
    if (this.tGraine <= 0) {
      this.tGraine = alea(110, 200);
      const l = d.plantes.filter((p) => p.h >= 0.9);
      if (l.length && this.graines.length < 4) { const p = auHasard(l); this.graines.push({ x: borne(p.x * this.largeur, 40, this.largeur - 40), y: REGLAGES.fond - 130, type: this.graineDe(p), age: 0, p: alea(0, 6) }); this.dire("graine"); }
    }
    for (const s of this.graines) { s.age += dt; s.x = borne(s.x + Math.sin(this.t * 0.6 + s.p) * 12 * dt, 30, this.largeur - 30); s.y += (REGLAGES.fond - 330 - s.y) * Math.min(1, dt * 0.05); }
    this.graines = this.graines.filter((s) => s.age < 150);
    for (const n of this.nourriture) {
      n.x += Math.sin(this.t * 1.3 + n.p) * 9 * dt;
      n.y += n.vy * dt;
      n.age = (n.age || 0) + dt;
      const sol = this.sol(n.x, n.y);
      if (n.y > sol) { n.y = sol; n.vy = 0; }
      else if (n.vy === 0 && n.y < sol - 2) n.vy = 18; // il a glissé au-dessus de la faille : il retombe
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
      const bas = this.sol(c.x, c.y) - 8;
      if (c.y < bas) c.y = Math.min(bas, c.y + 42 * dt);
      return;
    }
    const g = c.g, s = this.taille(c), faim = c.ventre < 0.7;
    c._peur = Math.max(0, c._peur - dt);
    // La nuit, celles qui ne brillent pas dorment près du sable. Un doigt ou un repas les réveille.
    c._reveil = Math.max(0, (c._reveil || 0) - dt);
    if (this.doigt && Math.hypot(this.doigt.x - c.x, this.doigt.y - c.y) < 150) c._reveil = 30;
    if (faim && this.nourriture.some((n) => !n.plancton && Math.hypot(n.x - c.x, n.y - c.y) < 300)) c._reveil = 30;
    c._dort = !!this.estNuit && !g.legende && g.lueur < 0.6 && c.ventre > 0.3 && !c._reveil;
    const auLabo = Labo.enCours && (c === Labo.enCours.a || c === Labo.enCours.b);
    if (auLabo) { c._dort = false; c._reveil = 30; }
    c._miam = Math.max(0, (c._miam || 0) - dt);
    let vitesse = (c._dort ? 13 : 46) * g.vif, fx = 0, fy = 0, fz = 0, presse = 1;
    // 1. Fuir une chasseuse affamée
    for (const p of this.d.creatures) {
      if (p._proie === c.id) { const dx = c.x - p.x, dy = c.y - p.y, q = Math.hypot(dx, dy) || 1; if (q < 260) { c._reveil = 10; fx += dx / q * 3; fy += dy / q * 3; presse = 2.1; } }
    }
    // 2. Chasser
    c._proie = 0;
    if (presse === 1 && this.chasseuse(c) && c.ventre < 0.35 && !this.pres(c, 5) && this.adulte(c)) {
      let cible = null, best = 420;
      for (const p of this.d.creatures) if (this.proie(c, p)) { const q = Math.hypot(p.x - c.x, p.y - c.y); if (q < best) { best = q; cible = p; } }
      if (cible) {
        c._proie = cible.id; presse = 2.3;
        const t = this.chemin(c, cible), tq = Math.hypot(t.x - c.x, t.y - c.y) || 1;
        fx += (t.x - c.x) / tq * 3; fy += (t.y - c.y) / tq * 3;
        if (best < 34 * s) { c.ventre = Math.min(1, c.ventre + 0.6); this.mourir(cible, "mangée"); }
      }
    }
    // 3. Manger
    if (faim && presse === 1 && !c._dort) {
      let n = null, best = c.ventre < 0.35 ? 600 : 380; // très affamée, elle voit plus loin
      for (const p of this.nourriture) if (!p.mange) { const q = Math.hypot(p.x - c.x, p.y - c.y); if (q < best) { best = q; n = p; } }
      if (n) {
        const t = this.chemin(c, n), tq = Math.hypot(t.x - c.x, t.y - c.y) || 1;
        fx += (t.x - c.x) / tq * 2; fy += (t.y - c.y) / tq * 2; presse = 1.5;
        if (best < 26 + 18 * s) { const avait = c.ventre; n.mange = true; c.ventre = Math.min(1, c.ventre + n.force); c._nage += 1; c._miam = 0.45; if (!n.plancton) Ame.attacher(c, AME.repas); this.dire("miam", c, { x: n.x, y: n.y, plancton: !!n.plancton, faim: avait < 0.4 }); }
      }
    }
    // 4. Le doigt du joueur : les curieuses viennent, les timides s'en vont
    if (this.doigt && presse === 1) {
      const dx = this.doigt.x - c.x, dy = this.doigt.y - c.y, q = Math.hypot(dx, dy) || 1;
      if (g.courage > 0.6 && q < 420 && q > 70) { fx += dx / q * 1.6; fy += dy / q * 1.6; presse = 1.25; }
      else if (g.courage < 0.33 && c.lien < 0.4 && q < 170) { fx -= dx / q * 3; fy -= dy / q * 3; presse = 1.9; }
    }
    // 5. La compagnie
    for (const p of this.d.creatures) {
      if (p === c || p.oeuf) continue;
      const dx = p.x - c.x, dy = p.y - c.y, q = Math.hypot(dx, dy) || 1;
      // Chacune garde son espace, plus grand pour les grandes
      const esp = 50 * (s + this.taille(p)) + 14;
      if (q < esp) { const k = (1 - q / esp) * 4.5; fx -= dx / q * k; fy -= dy / q * k; }
      else if (q < 300 && g.social > 0.5 && this.chemin(c, p) === p && (Genes.espece(p.g) === Genes.espece(c.g) || (this.peutPondre(c) && this.peutPondre(p)))) { fx += dx / q * 0.45; fy += dy / q * 0.45; }
      else if (q < 160 && g.social < 0.25) { fx -= dx / q * 0.4; fy -= dy / q * 0.4; }
      // Proches à l'écran et à la même profondeur : l'une passe devant, l'autre derrière (on les voit en 3D)
      if (q < esp * 2.2) { const dz = p.z - c.z; if (Math.abs(dz) < 0.25) fz -= (dz || (c.id < p.id ? 0.01 : -0.01)) > 0 ? 1 - q / (esp * 2.2) : -(1 - q / (esp * 2.2)); }
    }
    // 5 bis. Ses envies : jouer, bouder, te suivre (voir ame.js)
    const envie = Ame.envies(c, dt, presse);
    fx += envie.x; fy += envie.y;
    // 6. Se promener
    // Elle se promène dans son étage ; si elle en est sortie, elle y revient
    c._tBut -= dt;
    const et = this.etage(c), Z = ZONES[et];
    const finie = !c._but || (c._but.dodo ? !c._dort : c._tBut <= 0 || Math.hypot(c._but.x - c.x, c._but.y - c.y) < 40 || c._but.y < Z[0] - 60 || c._but.y > Z[1] + 60);
    if (finie) {
      c._but = { x: alea(0.08, 0.92) * this.largeur, y: alea(Z[0], Z[1]), z: alea(0.05, 0.9) };
      c._tBut = alea(5, 13);
    }
    // Les dormeuses s'étalent le long du sable, chacune à sa place
    // La nuit : le récif et les abysses dorment étalés sur leur fond, la surface flotte sur place
    if (c._dort && !c._but.dodo) {
      const u = (c.id * 0.618) % 1;
      let x = (0.06 + u * 0.88) * this.largeur + alea(-30, 30);
      if (et === 1 && this.dansFaille(x)) x = (x / this.largeur < (REGLAGES.faille[0] + REGLAGES.faille[1]) / 2 ? REGLAGES.faille[0] - 0.04 : REGLAGES.faille[1] + 0.04) * this.largeur;
      c._but = et === 0 ? { x: c.x, y: borne(c.y, Z[0], Z[1]), z: c.z, dodo: 1 }
        : { x, y: et === 1 ? alea(REGLAGES.fond - 150, REGLAGES.fond - 75) : alea(REGLAGES.abysses - 100, REGLAGES.abysses - 30), z: c._but.z, dodo: 1 };
    }
    const vers = this.chemin(c, c._but), bx = vers.x - c.x, by = vers.y - c.y, bq = Math.hypot(bx, by) || 1;
    fx += bx / bq * 0.8; fy += by / bq * 0.8;
    c.z += (c._but.z - c.z) * Math.min(1, dt * 0.12);
    if (!auLabo) c.z = borne(c.z + borne(fz, -1, 1) * dt * 0.25, 0.03, 0.95);
    // Les deux parents du labo vont tourner dans la cloche
    if (auLabo) {
      const cl = Labo.cloche(), ang = this.t * 1.1 + (c === Labo.enCours.a ? 0 : Math.PI);
      const ici = this.chemin(c, { x: cl.x + Math.cos(ang) * cl.r * 0.42, y: cl.y - cl.r * 0.42 + Math.sin(ang) * cl.r * 0.2 });
      const dx = ici.x - c.x, dy = ici.y - c.y, q = Math.hypot(dx, dy) || 1;
      fx = dx / q * 6 + fx * 0.15; fy = dy / q * 6 + fy * 0.15; presse = q > 120 ? 1.8 : 0.7;
      c.z += (0.5 - c.z) * Math.min(1, dt); // au milieu de la cloche
    }
    // Bords
    const m = 70;
    if (c.x < m) fx += (m - c.x) / 18; if (c.x > this.largeur - m) fx -= (c.x - this.largeur + m) / 18;
    const haut = this.plafond(c.x, c.y) + 70, bas = this.sol(c.x, c.y) - 60;
    if (c.y < haut) fy += (haut - c.y) / 18; if (c.y > bas) fy -= (c.y - bas) / 18;

    const f = Math.hypot(fx, fy) || 1;
    vitesse *= presse * envie.allure * (0.8 + 0.2 * s) * (0.55 + 0.45 * c.sante);
    const pulse = g.corps === 3 ? 0.55 + 0.75 * Math.max(0, Math.sin(c._nage * 0.7)) : 1; // les méduses avancent par à-coups
    const k = Math.min(1, dt * 1.5);
    c._vx += (fx / f * vitesse * pulse - c._vx) * k;
    c._vy += (fy / f * vitesse * pulse * 0.75 - c._vy) * k;
    c.x = borne(c.x + c._vx * dt, 10, this.largeur - 10);
    c.y += c._vy * dt;
    this.contenir(c);
    // Si deux se touchent quand même, elles s'écartent doucement
    for (const p of this.d.creatures) {
      if (p === c || p.oeuf) continue;
      const dx = c.x - p.x, dy = c.y - p.y, q = Math.hypot(dx, dy) || 1, min = 38 * (s + this.taille(p));
      if (q < min) { const u = Math.min(1, dt * 3) * (min - q) * 0.5; c.x = borne(c.x + dx / q * u, 10, this.largeur - 10); c.y += dy / q * u * 0.6; this.contenir(c); }
    }
    c._nage += dt * (2.2 + Math.hypot(c._vx, c._vy) * 0.055);
    if (Math.abs(c._vx) > 6) c._sens = Math.sign(c._vx);
    c._vue += (c._sens - c._vue) * Math.min(1, dt * 4);
  },
};

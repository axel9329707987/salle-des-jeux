// =====================================================================
//  PLEIN CIEL — devine le mot secret, plus tu es proche, plus l'avion monte
// =====================================================================
//  1. RÉGLAGES            5. LE MONDE (dessin du ciel dans le canvas)
//  2. DONNÉES DE MOTS     6. INTERFACE (carnet, messages)
//  3. ÉTAT DU JEU         7. SONS
//  4. LOGIQUE D'UN ESSAI  8. DÉMARRAGE
// =====================================================================

const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.round(n).toLocaleString("fr-FR");
const limiter = (v, min, max) => Math.max(min, Math.min(max, v));


// ===================== 1. RÉGLAGES =====================

const ALTITUDE_MAX = 20000;     // la Porte de lumière : on y arrive en trouvant le mot
const ALTITUDE_RANG_1 = 18500;  // altitude du mot le plus proche
const ALTITUDE_MIN_VOL = 600;   // altitude du mot le moins proche qui fait encore décoller

const GAIN_DEPART = 60;
const GAIN_MIN = 10;
const COUT_INDICE = 10;
const RANGS_INDICES = [400, 100, 20];

// Les zones du ciel (altitude de départ en mètres)
const ZONES = [
  { nom: "Crépuscule",    depuis: 0 },
  { nom: "Mer de nuages", depuis: 3000 },
  { nom: "Aurores",       depuis: 8000 },
  { nom: "Le Seuil",      depuis: 14000 },
];


// ===================== 2. DONNÉES DE MOTS =====================

const MOTS = DONNEES_MOTS.mots.split("\n");
const NB_VOISINS = DONNEES_MOTS.nbVoisins;
const VOISINS = (() => {
  const binaire = atob(DONNEES_MOTS.voisins);
  const octets = new Uint8Array(binaire.length);
  for (let i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i);
  return new Uint16Array(octets.buffer);
})();

function cle(mot) {
  return mot.toLowerCase().trim()
    .replace(/œ/g, "oe").replace(/æ/g, "ae")
    .normalize("NFD").replace(/[̀-ͯ]/g, "");
}
const INDEX_EXACT = new Map(MOTS.map((m, i) => [m, i]));
const INDEX_SANS_ACCENT = new Map();
MOTS.forEach((m, i) => { if (!INDEX_SANS_ACCENT.has(cle(m))) INDEX_SANS_ACCENT.set(cle(m), i); });

function chercherMot(texte) {
  const t = texte.toLowerCase().trim();
  if (INDEX_EXACT.has(t)) return INDEX_EXACT.get(t);
  const k = cle(t);
  return INDEX_SANS_ACCENT.has(k) ? INDEX_SANS_ACCENT.get(k) : -1;
}

// Rang 1 → 18 500 m, rang 2 000 → 600 m (échelle logarithmique)
function altitudePourRang(rang) {
  if (rang === null) return 0;
  const t = 1 - Math.log(rang) / Math.log(NB_VOISINS);
  return Math.round(ALTITUDE_MIN_VOL + (ALTITUDE_RANG_1 - ALTITUDE_MIN_VOL) * t);
}


// ===================== 3. ÉTAT DU JEU =====================

let S = null;

function nouvellePartie() {
  const k = choisirSecret();
  const rangs = new Map();
  for (let r = 0; r < NB_VOISINS; r++) rangs.set(VOISINS[k * NB_VOISINS + r], r + 1);
  S = { k, secret: DONNEES_MOTS.secrets[k], rangs, essais: [], altitude: 0, record: 0, indices: 0, fini: false };
  $("saisie").value = "";
  $("ecran-fin").classList.add("cache");
  Monde.reinitialiser();
  radio("Tour de contrôle : avion prêt sur la piste. Propose ton premier mot !");
  majInterface();
  $("saisie").focus();
}

function choisirSecret() {
  const recents = JSON.parse(localStorage.getItem("plein-ciel-recents") || "[]");
  const nb = DONNEES_MOTS.secrets.length;
  let k;
  do { k = Math.floor(Math.random() * nb); } while (recents.includes(k) && recents.length < nb);
  recents.push(k);
  localStorage.setItem("plein-ciel-recents", JSON.stringify(recents.slice(-40)));
  return k;
}

function gainActuel() {
  const base = Math.max(GAIN_MIN, GAIN_DEPART - S.essais.filter((e) => !e.indice).length);
  return Math.max(5, base - S.indices * COUT_INDICE);
}


// ===================== 4. LOGIQUE D'UN ESSAI =====================

function proposer(texte, estIndice = false) {
  if (S.fini || !texte.trim()) return;
  const n = chercherMot(texte);
  if (n === -1) { erreurSaisie(); radio(`« ${texte.trim()} » ? Ce mot n'est pas dans mon dictionnaire.`); return; }
  const mot = MOTS[n];
  if (S.essais.some((e) => e.mot === mot)) { erreurSaisie(); radio(`Tu as déjà essayé « ${mot} ».`); return; }
  $("saisie").value = "";

  if (n === S.secret) {
    S.essais.push({ mot, rang: 0, altitude: ALTITUDE_MAX, indice: estIndice });
    victoire();
    return;
  }

  const rang = S.rangs.has(n) ? S.rangs.get(n) : null;
  const altitude = altitudePourRang(rang);
  const avant = S.altitude;
  const ancienRecord = S.record;
  S.essais.push({ mot, rang, altitude, indice: estIndice });
  S.altitude = altitude;
  S.record = Math.max(S.record, altitude);

  const delta = altitude - avant;
  let msg;
  if (rang === null) {
    msg = avant === 0 ? `« ${mot} » est bien trop loin… l'avion reste sur la piste.`
                      : `« ${mot} » est bien trop loin : retour à la piste !`;
    Son.descente();
  } else if (avant === 0) {
    msg = `Décollage ! « ${mot} » t'emmène à ${fmt(altitude)} m.`;
    Son.decollage();
  } else if (delta > 0) {
    msg = `Ça monte ! « ${mot} » : +${fmt(delta)} m.`;
    Son.montee();
  } else if (delta < 0) {
    msg = `Ça redescend… « ${mot} » est moins proche (−${fmt(-delta)} m).`;
    Son.descente();
  } else {
    msg = `« ${mot} » : même altitude.`;
  }
  if (rang !== null && altitude > ancienRecord && S.essais.length > 1) { msg += " 🏆 Nouveau record !"; Son.record(); }
  if (rang !== null && rang <= 10) msg += " 🔥 Tu y es presque !";
  if (estIndice) msg = "💡 Indice : " + msg;

  radio(msg);
  Monde.allerA(altitude);
  Monde.ajouterRepere(mot, altitude, estIndice);
  majInterface();
}

function donnerIndice() {
  if (S.fini || S.indices >= RANGS_INDICES.length) return;
  let rang = RANGS_INDICES[S.indices];
  const essayes = new Set(S.essais.map((e) => e.mot));
  const meilleur = Math.min(...S.essais.filter((e) => e.rang).map((e) => e.rang), Infinity);
  if (meilleur <= rang) rang = Math.max(2, Math.floor(meilleur / 2));
  let n = VOISINS[S.k * NB_VOISINS + rang - 1];
  while (essayes.has(MOTS[n]) && rang > 1) { rang--; n = VOISINS[S.k * NB_VOISINS + rang - 1]; }
  S.indices++;
  proposer(MOTS[n], true);
}

function victoire() {
  S.fini = true;
  S.altitude = ALTITUDE_MAX;
  S.record = ALTITUDE_MAX;
  const gain = gainActuel();
  const nb = S.essais.length;
  Plateforme.ajouterCredits(gain);
  Plateforme.enregistrerPartie(true);
  majCredits(true);
  radio(`🎉 C'est ça ! Cap sur la Porte de lumière : le mot était « ${MOTS[S.secret]} » !`);
  Son.decollage();
  Monde.allerA(ALTITUDE_MAX);
  Monde.ajouterRepere(MOTS[S.secret], ALTITUDE_MAX, false);
  majInterface();
  // L'écran de fin s'affiche quand l'avion a franchi la Porte (voir Monde.maj)
  Monde.quandPorteFranchie = () => setTimeout(() => afficherFin(true,
    `Tu as trouvé « ${MOTS[S.secret]} » en ${nb} essai${nb > 1 ? "s" : ""}` +
    (S.indices ? ` (avec ${S.indices} indice${S.indices > 1 ? "s" : ""})` : "") + ".",
    `💰 +${gain} crédits !`), 1600);
}

function abandonner() {
  if (S.fini) return;
  if (S.essais.length && !confirm("Abandonner ce mot ? Tu ne gagneras pas de crédits.")) return;
  S.fini = true;
  Plateforme.enregistrerPartie(false);
  radio(`Atterrissage d'urgence… le mot était « ${MOTS[S.secret]} ».`);
  Monde.allerA(0);
  majInterface();
  setTimeout(() => afficherFin(false, `Le mot secret était « ${MOTS[S.secret]} ».`, "Pas de crédits cette fois."), 2200);
}

function afficherFin(gagne, texte, credits) {
  $("fin-titre").textContent = gagne ? "✨ Porte franchie !" : "🛬 Retour au hangar";
  $("fin-texte").textContent = texte;
  $("fin-credits").textContent = credits;
  const proches = [];
  for (let r = 0; r < 12; r++) proches.push(MOTS[VOISINS[S.k * NB_VOISINS + r]]);
  $("fin-voisins").innerHTML = proches.map((m) => `<span>${m}</span>`).join("");
  $("ecran-fin").classList.remove("cache");
}


// ===================== 5. LE MONDE =====================
// Tout le ciel est dessiné 60 fois par seconde dans un <canvas>.
// Le monde a deux coordonnées : x (distance parcourue, en pixels) et alt (altitude, en mètres).
// La caméra suit l'avion ; les objets lointains bougent moins vite (effet de profondeur = "parallaxe").

const cv = $("canvas");
const ctx = cv.getContext("2d");
let W = 0, H = 0;

const ECHELLE = 0.2;       // pixels par mètre : 20 000 m = 4 000 px de haut
const AVION_X = 0.38;      // position horizontale de l'avion à l'écran (0 = gauche, 1 = droite)
const AVION_Y = 0.56;      // position verticale de l'avion à l'écran quand la caméra le suit
const SOL_BAS = 64;        // hauteur du sol visible quand l'avion est sur la piste

// Couleurs du ciel selon l'altitude : [altitude, [r, g, b]]
const COULEURS_CIEL = [
  [0,     [255, 128, 96]],
  [1200,  [196, 58, 112]],
  [3500,  [96, 30, 112]],
  [8000,  [44, 16, 84]],
  [14000, [18, 8, 46]],
  [20000, [6, 2, 14]],
];

function couleurCiel(alt) {
  const c = COULEURS_CIEL;
  if (alt <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) {
    if (alt <= c[i][0]) {
      const t = (alt - c[i - 1][0]) / (c[i][0] - c[i - 1][0]);
      return c[i - 1][1].map((v, j) => Math.round(v + (c[i][1][j] - v) * t));
    }
  }
  return c[c.length - 1][1];
}
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// ----- "Sprites" : petites images de lueur pré-dessinées (beaucoup plus rapide que de les redessiner) -----
function creerLueur(couleur, taille = 64) {
  const c = document.createElement("canvas");
  c.width = c.height = taille;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(taille / 2, taille / 2, 0, taille / 2, taille / 2, taille / 2);
  grad.addColorStop(0, couleur);
  grad.addColorStop(0.35, couleur.replace(/[\d.]+\)$/, "0.45)"));
  grad.addColorStop(1, couleur.replace(/[\d.]+\)$/, "0)"));
  g.fillStyle = grad;
  g.fillRect(0, 0, taille, taille);
  return c;
}
function creerBande(couleur) { // bande verticale qui s'efface vers le haut (pour les aurores)
  const c = document.createElement("canvas");
  c.width = 4; c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 128, 0, 0);
  grad.addColorStop(0, couleur.replace(/[\d.]+\)$/, "0)"));
  grad.addColorStop(0.15, couleur);
  grad.addColorStop(1, couleur.replace(/[\d.]+\)$/, "0)"));
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 128);
  return c;
}
const LUEUR = {
  rose:    creerLueur("rgba(255,95,168,1)"),
  corail:  creerLueur("rgba(255,150,100,1)"),
  magenta: creerLueur("rgba(217,75,255,1)"),
  blanc:   creerLueur("rgba(255,240,250,1)"),
  nuageSombre: creerLueur("rgba(84,40,120,0.9)", 128),
  nuageClair:  creerLueur("rgba(255,170,210,0.8)", 128),
  nuageLilas:  creerLueur("rgba(200,160,255,0.75)", 128),
};
const BANDES = [creerBande("rgba(217,75,255,0.9)"), creerBande("rgba(255,95,168,0.9)"), creerBande("rgba(255,150,100,0.8)")];

// ----- Décor généré une seule fois -----
const hasard = (a, b) => a + Math.random() * (b - a);
const TUILE = 2600; // le décor se répète tous les 2 600 px

const ETOILES = Array.from({ length: 170 }, () => ({ x: Math.random(), y: Math.random(), r: hasard(0.4, 1.6), p: hasard(0, 6) }));
const NEBULEUSES = Array.from({ length: 5 }, (_, i) => ({ x: hasard(0, TUILE), alt: hasard(14500, 19500), r: hasard(180, 320), s: [LUEUR.magenta, LUEUR.rose, LUEUR.corail][i % 3] }));
const NUAGES = [];
for (const para of [0.55, 0.8, 1.0, 1.3]) {
  const nb = para > 1 ? 10 : 24;
  for (let i = 0; i < nb; i++) {
    const enMer = Math.random() < 0.75; // la plupart des nuages forment la "mer de nuages"
    const r = hasard(40, 90) * (0.6 + para * 0.5);
    const nbBosses = 4 + Math.floor(Math.random() * 3);
    NUAGES.push({
      para,
      x: hasard(0, TUILE),
      alt: enMer ? hasard(3200, 7200) : hasard(700, 2800),
      r,
      bas: !enMer,
      // un nuage = plusieurs "bosses" qui se chevauchent
      bosses: Array.from({ length: nbBosses }, (_, j) => {
        const p = j / (nbBosses - 1); // de 0 (gauche) à 1 (droite)
        return {
          dx: (p - 0.5) * r * 2.4 + hasard(-0.2, 0.2) * r,
          dy: -Math.sin(p * Math.PI) * r * hasard(0.35, 0.6),
          s: hasard(0.55, 0.95) * (1 - Math.abs(p - 0.5) * 0.6),
        };
      }),
    });
  }
}
const AURORES = [
  { alt: 9800, phase: 0, bande: 0 },
  { alt: 11500, phase: 2, bande: 1 },
  { alt: 13000, phase: 4, bande: 2 },
];

// ----- État du monde -----
const A = { x: 0, alt: 0, cible: 0, vitesse: 0, roulage: 0, vy: 0, angle: 0 }; // l'avion
const CAM = { x: 0, alt: 0 };
let T = 0;                 // temps écoulé (secondes)
let trainee = [];          // traînée lumineuse : positions passées de l'avion
let particules = [];       // étincelles du moteur et de la victoire
let reperes = [];          // un repère par mot proposé
let poussieres = [];       // poussières qui flottent à l'écran
let stries = [];           // traits de vitesse
let flash = 0;             // éclair blanc (victoire)
let zoneMax = 0;           // zone la plus haute déjà atteinte (pour la bannière)
let porte = { franchie: false, eclat: 0 };

const Monde = {
  quandPorteFranchie: null,

  reinitialiser() {
    A.cible = 0; A.alt = 0; A.vitesse = 0; A.roulage = 0; A.vy = 0; A.angle = 0;
    trainee = []; particules = []; reperes = [];
    zoneMax = 0; porte = { franchie: false, eclat: 0 };
    this.quandPorteFranchie = null;
  },

  allerA(alt) {
    if (A.alt < 1 && alt > 0 && A.vitesse < 60) A.roulage = 1.2; // on roule sur la piste avant de décoller
    A.cible = alt;
  },

  ajouterRepere(mot, alt, indice) {
    const enAvance = alt > 0 || A.alt > 1 ? 260 : 70;
    reperes.push({ x: A.x + enAvance, alt, mot, indice, t0: T });
    if (reperes.length > 40) reperes.shift();
  },
};

// Conversions monde → écran
const yEcran = (alt, para = 1) => H * AVION_Y - (alt - CAM.alt) * ECHELLE * para;
const altA = (y) => CAM.alt + (H * AVION_Y - y) / ECHELLE;
const modulo = (v, m) => ((v % m) + m) % m;

function redimensionner() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  poussieres = Array.from({ length: 50 }, () => ({ x: hasard(0, W), y: hasard(0, H), r: hasard(0.6, 2), v: hasard(5, 18), p: hasard(0, 6) }));
}

// ---------- Mise à jour (physique simple) ----------
function maj(dt) {
  T += dt;
  const enVol = A.cible > 0 || A.alt > 1;
  const vCible = enVol || A.roulage > 0 ? 190 : 0;
  A.vitesse += (vCible - A.vitesse) * Math.min(1, dt * (vCible > A.vitesse ? 1.4 : 0.7));

  const avant = A.alt;
  if (A.roulage > 0) A.roulage -= dt;
  else {
    A.alt += (A.cible - A.alt) * (1 - Math.exp(-dt * 1.25));
    if (Math.abs(A.cible - A.alt) < 2) A.alt = A.cible;
  }
  A.vy = (A.alt - avant) / Math.max(dt, 0.001);
  const angleCible = -Math.sign(A.vy) * Math.min(0.42, Math.sqrt(Math.abs(A.vy)) * 0.006);
  A.angle += (angleCible - A.angle) * Math.min(1, dt * 5);
  A.x += A.vitesse * dt;

  // Caméra : suit l'avion, mais ne descend pas sous le sol
  const camMin = (H - SOL_BAS - H * AVION_Y) / ECHELLE;
  CAM.alt += (Math.max(A.alt, camMin) - CAM.alt) * Math.min(1, dt * 3.2);
  CAM.x = A.x - W * AVION_X;

  // Traînée
  if (A.vitesse > 30) {
    // position de la queue de l'avion (on tient compte de son inclinaison)
    trainee.push({ x: A.x - 52 * Math.cos(A.angle), alt: A.alt + (52 * Math.sin(A.angle)) / ECHELLE });
    if (trainee.length > 260) trainee.shift();
  }

  // Étincelles du moteur
  if (A.vitesse > 20) {
    const nb = Math.random() < A.vitesse / 200 ? 2 : 1;
    for (let i = 0; i < nb; i++) {
      particules.push({
        x: A.x - 50 - hasard(0, 6), alt: A.alt + hasard(-12, 12), vx: hasard(-60, -10), valt: hasard(-40, 40),
        vie: 0, max: hasard(0.5, 1.1), taille: hasard(6, 14), s: Math.random() < 0.6 ? LUEUR.rose : LUEUR.corail,
      });
    }
  }
  for (const p of particules) { p.vie += dt; p.x += p.vx * dt; p.alt += p.valt * dt; }
  particules = particules.filter((p) => p.vie < p.max);

  // Traits de vitesse quand on monte ou descend vite
  if (Math.abs(A.vy) > 2500 && Math.random() < 0.7) {
    stries.push({ x: hasard(0, W), y: A.vy > 0 ? -40 : H + 40, l: hasard(40, 120), v: Math.sign(A.vy) * hasard(900, 1500), vie: 0 });
  }
  for (const s of stries) { s.y += s.v * dt; s.vie += dt; }
  stries = stries.filter((s) => s.vie < 1);

  // Zones : bannière quand on entre dans une nouvelle zone
  let z = 0;
  ZONES.forEach((zone, i) => { if (A.alt >= zone.depuis) z = i; });
  $("zone-nom").textContent = A.alt < 1 ? "Piste" : ZONES[z].nom;
  if (z > zoneMax) {
    zoneMax = z;
    const b = $("zone-banniere");
    b.textContent = ZONES[z].nom;
    b.classList.remove("visible"); void b.offsetWidth; b.classList.add("visible");
    Son.zone();
  }

  // Porte de lumière franchie ?
  if (!porte.franchie && A.cible === ALTITUDE_MAX && A.alt > ALTITUDE_MAX - 150) {
    porte.franchie = true;
    flash = 1;
    for (let i = 0; i < 180; i++) {
      const ang = hasard(0, Math.PI * 2), v = hasard(80, 700);
      particules.push({ x: A.x + 40, alt: A.alt, vx: Math.cos(ang) * v, valt: Math.sin(ang) * v * 3,
        vie: 0, max: hasard(1, 2.4), taille: hasard(8, 22), s: [LUEUR.rose, LUEUR.magenta, LUEUR.corail, LUEUR.blanc][i % 4] });
    }
    Son.victoire();
    if (Monde.quandPorteFranchie) Monde.quandPorteFranchie();
  }
  flash = Math.max(0, flash - dt * 0.8);
  porte.eclat += dt;

  $("altitude-nombre").textContent = fmt(A.alt);
  Son.moteur(A.vitesse, A.vy);
}

// ---------- Dessin ----------
function dessiner() {
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;

  // 1. Dégradé du ciel selon l'altitude de ce qu'on voit
  const g = ctx.createLinearGradient(0, H, 0, 0);
  for (let i = 0; i <= 4; i++) g.addColorStop(i / 4, rgb(couleurCiel(altA(H - (H * i) / 4))));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.globalCompositeOperation = "lighter"; // les lumières s'additionnent

  // 2. Étoiles (de plus en plus visibles en montant)
  const visEtoiles = limiter((CAM.alt - 6000) / 8000, 0, 1);
  if (visEtoiles > 0) {
    for (const e of ETOILES) {
      const x = modulo(e.x * W * 1.7 - CAM.x * 0.03, W);
      const y = modulo(e.y * H * 1.5 + CAM.alt * ECHELLE * 0.04, H);
      ctx.globalAlpha = visEtoiles * (0.45 + 0.55 * Math.sin(T * 2 + e.p) ** 2);
      ctx.fillStyle = "#fff";
      ctx.fillRect(x, y, e.r, e.r);
    }
  }

  // 3. Nébuleuses (tout en haut)
  for (const n of NEBULEUSES) {
    const y = yEcran(n.alt, 0.4);
    if (y < -n.r || y > H + n.r) continue;
    const x = modulo(n.x - CAM.x * 0.15, TUILE) - n.r;
    ctx.globalAlpha = 0.22;
    for (const dx of [0, TUILE]) if (x + dx - n.r < W) ctx.drawImage(n.s, x + dx - n.r, y - n.r, n.r * 2, n.r * 2);
  }

  // 4. Lueur du soleil couchant à l'horizon
  const yHorizon = yEcran(0);
  if (yHorizon < H + 300) {
    ctx.globalAlpha = 0.7;
    ctx.drawImage(LUEUR.corail, W * 0.72 - 260, yHorizon - 230, 520, 400);
    ctx.globalAlpha = 0.35;
    ctx.drawImage(LUEUR.rose, W * 0.72 - 420, yHorizon - 300, 840, 520);
  }

  // 5. Aurores (rubans qui ondulent)
  for (const a of AURORES) {
    const base = yEcran(a.alt, 0.6);
    if (base < -60 || base > H + 200) continue;
    ctx.globalAlpha = 0.16;
    for (let x = 0; x < W; x += 4) {
      const wx = x + CAM.x * 0.2;
      const y = base + Math.sin(wx * 0.005 + T * 0.6 + a.phase) * 34 + Math.sin(wx * 0.017 - T * 1.1) * 10;
      const h = 90 + Math.sin(wx * 0.011 + T * 0.8 + a.phase) * 50;
      ctx.drawImage(BANDES[a.bande], x, y - h, 4, h);
    }
  }

  ctx.globalCompositeOperation = "source-over";

  // 6. Montagnes et sol
  if (yHorizon < H + 10) dessinerSol(yHorizon);

  // 7. Nuages de fond (derrière l'avion)
  dessinerNuages((n) => n.para <= 1);

  // 8. Ligne du record, repères des mots, traînée
  dessinerRecord();
  dessinerTrainee();
  dessinerReperes();

  // 9. Porte de lumière
  dessinerPorte();

  // 10. Particules + avion
  ctx.globalCompositeOperation = "lighter";
  for (const p of particules) {
    const k = 1 - p.vie / p.max;
    ctx.globalAlpha = k * 0.9;
    const t = p.taille * (0.5 + k);
    ctx.drawImage(p.s, p.x - CAM.x - t / 2, yEcran(p.alt) - t / 2, t, t);
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  dessinerAvion(A.x - CAM.x, yEcran(A.alt) - 16, A.angle);

  // 11. Nuages de premier plan (devant l'avion → effet de profondeur)
  dessinerNuages((n) => n.para > 1);

  // 12. Traits de vitesse et poussières
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = "#ffd6ec";
  ctx.lineWidth = 1.5;
  for (const s of stries) {
    ctx.globalAlpha = 0.35 * (1 - s.vie);
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x, s.y - Math.sign(s.v) * s.l); ctx.stroke();
  }
  for (const p of poussieres) {
    p.y -= p.v * 0.016; p.x -= A.vitesse * 0.004;
    if (p.y < -5) p.y = H + 5;
    if (p.x < -5) p.x = W + 5;
    ctx.globalAlpha = 0.25 + 0.25 * Math.sin(T * 1.5 + p.p);
    ctx.fillStyle = CAM.alt > 9000 ? "#e6d4ff" : "#ffc2dc";
    ctx.fillRect(p.x, p.y, p.r, p.r);
  }

  // 13. Éclair de victoire
  if (flash > 0) {
    ctx.globalAlpha = flash;
    ctx.fillStyle = "#ffe6f4";
    ctx.fillRect(0, 0, W, H);
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;

  // 14. Altimètre
  dessinerAltimetre();
}

function hauteurMontagne(x, graine) {
  return 70 + 40 * Math.sin(x * 0.0035 + graine) + 22 * Math.sin(x * 0.0091 + graine * 2) + 9 * Math.sin(x * 0.027 + graine);
}

function dessinerSol(yH) {
  // Montagnes lointaines puis proches
  const couches = [
    { para: 0.3, couleur: "#3a1446", graine: 1, echelle: 1.3 },
    { para: 0.55, couleur: "#240b30", graine: 4, echelle: 0.9 },
  ];
  for (const c of couches) {
    ctx.fillStyle = c.couleur;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, yH - hauteurMontagne(x + CAM.x * c.para, c.graine) * c.echelle);
    ctx.lineTo(W, H);
    ctx.fill();
  }
  // Petites lumières de villages sur les montagnes proches
  ctx.globalCompositeOperation = "lighter";
  for (let i = -1; i < W / 70 + 1; i++) {
    const wx = Math.floor(CAM.x * 0.55 / 70) * 70 + i * 70;
    const graine = Math.sin(wx * 12.9898) * 43758.5;
    if (graine - Math.floor(graine) > 0.45) continue;
    const x = wx - CAM.x * 0.55 + (graine % 30);
    const y = yH - hauteurMontagne(wx, 4) * 0.9 * 0.4;
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(T * 2 + wx);
    ctx.drawImage(LUEUR.corail, x - 6, y - 6, 12, 12);
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;

  // Sol + piste
  ctx.fillStyle = "#12061c";
  ctx.fillRect(0, yH, W, H - yH + 400);
  ctx.fillStyle = "#1f0f2e";
  ctx.fillRect(0, yH + 2, W, 26);
  ctx.fillStyle = "rgba(255, 230, 245, 0.55)";
  for (let x = -modulo(CAM.x, 90); x < W; x += 90) ctx.fillRect(x, yH + 14, 45, 3);
  // Feux de piste qui clignotent en "vague"
  ctx.globalCompositeOperation = "lighter";
  for (let x = -modulo(CAM.x, 60); x < W; x += 60) {
    const wx = x + CAM.x;
    const k = 0.5 + 0.5 * Math.sin(T * 5 - wx * 0.02);
    ctx.globalAlpha = 0.3 + 0.7 * k;
    ctx.drawImage(LUEUR.rose, x - 7, yH - 5, 14, 14);
    ctx.drawImage(LUEUR.blanc, x - 5, yH + 24, 10, 10);
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
}

function dessinerNuages(filtre) {
  for (const n of NUAGES) {
    if (!filtre(n)) continue;
    const y = yEcran(n.alt, n.para);
    if (y < -n.r || y > H + n.r) continue;
    const x0 = modulo(n.x - CAM.x * n.para, TUILE) - n.r * 2;
    for (const dx of [0, -TUILE]) {
      const x = x0 + dx;
      if (x > W + n.r || x < -n.r * 3) continue;
      const devant = n.para > 1;
      const clair = n.bas ? LUEUR.nuageClair : LUEUR.nuageLilas;
      // Corps sombre de chaque bosse
      ctx.globalAlpha = devant ? 0.45 : 0.9;
      for (const b of n.bosses) {
        const t = n.r * 2 * b.s;
        ctx.drawImage(LUEUR.nuageSombre, x + b.dx - t / 2, y + b.dy - t / 2, t, t);
      }
      // Lumière rose par en dessous (le soleil couchant éclaire les nuages d'en bas)
      ctx.globalAlpha = (devant ? 0.3 : 0.65) * (n.bas ? 1 : 0.8);
      for (const b of n.bosses) {
        const t = n.r * 1.5 * b.s;
        ctx.drawImage(clair, x + b.dx - t / 2, y + b.dy - t / 2 + n.r * 0.25 * b.s, t, t * 0.75);
      }
      // Base plate et lumineuse du nuage
      ctx.globalAlpha = devant ? 0.25 : 0.5;
      ctx.drawImage(LUEUR.nuageClair, x - n.r * 1.4, y + n.r * 0.05, n.r * 2.8, n.r * 0.6);
    }
  }
  ctx.globalAlpha = 1;
}

function dessinerRecord() {
  if (!S || S.record <= 0 || S.fini) return;
  const y = yEcran(S.record) - 16;
  if (y < -10 || y > H + 10) return;
  ctx.save();
  ctx.setLineDash([8, 8]);
  ctx.lineDashOffset = -T * 20;
  ctx.strokeStyle = "rgba(255, 170, 130, 0.7)";
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(W, y); ctx.stroke();
  ctx.restore();
  ctx.font = "bold 12px Segoe UI, sans-serif";
  ctx.fillStyle = "#ffc2a3";
  ctx.textAlign = "right";
  ctx.fillText(`🏆 record ${fmt(S.record)} m`, W - 14, y - 6);
}

function dessinerTrainee() {
  if (trainee.length < 2) return;
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  for (let i = 1; i < trainee.length; i++) {
    const a = trainee[i - 1], b = trainee[i];
    const k = i / trainee.length;
    ctx.strokeStyle = `rgba(255, ${Math.round(80 + 80 * k)}, 170, ${k * 0.55})`;
    ctx.lineWidth = 1 + k * 4;
    ctx.beginPath();
    ctx.moveTo(a.x - CAM.x, yEcran(a.alt) - 16);
    ctx.lineTo(b.x - CAM.x, yEcran(b.alt) - 16);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";
}

function dessinerReperes() {
  ctx.textAlign = "center";
  ctx.font = "bold 13px Segoe UI, sans-serif";
  reperes.forEach((r, i) => {
    const x = r.x - CAM.x;
    const y = yEcran(r.alt) - 16;
    if (x < -80 || x > W + 80 || y < -40 || y > H + 40) return;
    const apparition = limiter((T - r.t0) * 2, 0, 1);
    const dernier = i === reperes.length - 1;
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = apparition * (0.7 + 0.3 * Math.sin(T * 4 + i));
    const t = dernier ? 26 : 18;
    ctx.drawImage(r.indice ? LUEUR.corail : LUEUR.magenta, x - t / 2, y - t / 2, t, t);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = apparition;
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(x, y, dernier ? 4 : 3, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(20, 5, 35, 0.85)";
    ctx.strokeText(r.mot, x, y - 14);
    ctx.fillStyle = dernier ? "#ffd6ec" : "rgba(240, 225, 255, 0.85)";
    ctx.fillText(r.mot, x, y - 14);
  });
  ctx.globalAlpha = 1;
}

function dessinerPorte() {
  const y = yEcran(ALTITUDE_MAX) - 16;
  if (y < -220 || y > H + 220) return;
  const x = W * 0.62;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.5 + 0.2 * Math.sin(T * 2);
  ctx.drawImage(LUEUR.magenta, x - 260, y - 200, 520, 400);
  ctx.translate(x, y);
  const ouverture = porte.franchie ? 1 + Math.min(1.5, porte.eclat * 0.4) : 1;
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate(T * (0.3 + i * 0.2) * (i % 2 ? -1 : 1));
    ctx.scale(1, 0.38);
    ctx.strokeStyle = ["rgba(255,95,168,0.9)", "rgba(217,75,255,0.8)", "rgba(255,180,140,0.7)"][i];
    ctx.lineWidth = 6 - i * 1.5;
    ctx.setLineDash([40 + i * 20, 18]);
    ctx.beginPath(); ctx.arc(0, 0, (110 + i * 22) * ouverture, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // Étincelles qui tournent autour
  for (let i = 0; i < 16; i++) {
    const a = T * 0.8 + (i / 16) * Math.PI * 2;
    ctx.globalAlpha = 0.8;
    ctx.drawImage(LUEUR.blanc, Math.cos(a) * 130 * ouverture - 6, Math.sin(a) * 50 * ouverture - 6, 12, 12);
  }
  ctx.restore();
}

// L'avion, dessiné en formes simples. (x, y) = centre, angle en radians
function dessinerAvion(x, y, angle) {
  const auSol = A.alt < 30;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (!auSol) ctx.translate(0, Math.sin(T * 2.2) * 3); // il flotte un peu

  // Halo du moteur
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.5 + 0.25 * Math.sin(T * 20);
  ctx.drawImage(LUEUR.rose, -86, -26, 52, 52);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;

  // Roues (rentrées en vol)
  if (auSol || A.alt < 400) {
    const sortie = auSol ? 1 : 1 - A.alt / 400;
    ctx.fillStyle = "#1a0c26";
    ctx.fillRect(8, 8, 3, 8 * sortie);
    ctx.beginPath(); ctx.arc(10, 8 + 9 * sortie, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-34, 10 + 4 * sortie, 3.5, 0, Math.PI * 2); ctx.fill();
  }

  // Dérive (queue)
  ctx.fillStyle = "#b07ad6";
  ctx.beginPath(); ctx.moveTo(-46, -4); ctx.lineTo(-60, -27); ctx.lineTo(-48, -27); ctx.lineTo(-30, -7); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ff5fa8";
  ctx.fillRect(-57, -27, 9, 4);

  // Fuselage
  const corps = ctx.createLinearGradient(0, -12, 0, 10);
  corps.addColorStop(0, "#f3e8ff");
  corps.addColorStop(0.55, "#c9a8ff");
  corps.addColorStop(1, "#6b3f9e");
  ctx.fillStyle = corps;
  ctx.beginPath();
  ctx.moveTo(-56, -2);
  ctx.quadraticCurveTo(-48, -11, -18, -11);
  ctx.lineTo(34, -10);
  ctx.quadraticCurveTo(56, -7, 58, 0);
  ctx.quadraticCurveTo(56, 8, 34, 9);
  ctx.lineTo(-18, 9);
  ctx.quadraticCurveTo(-48, 7, -56, -2);
  ctx.fill();
  // Bande magenta
  ctx.fillStyle = "#ff5fa8";
  ctx.fillRect(-40, 0, 86, 3);

  // Cockpit lumineux
  const vitre = ctx.createLinearGradient(0, -22, 0, -8);
  vitre.addColorStop(0, "#ffffff");
  vitre.addColorStop(1, "#ff9ccf");
  ctx.fillStyle = vitre;
  ctx.beginPath(); ctx.ellipse(14, -11, 15, 8, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#3a1650";
  ctx.beginPath(); ctx.arc(12, -14, 3.6, 0, Math.PI * 2); ctx.fill(); // pilote

  // Aile
  ctx.fillStyle = "#7d4bb8";
  ctx.beginPath(); ctx.ellipse(-2, 4, 30, 5, -0.05, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e6d4ff";
  ctx.beginPath(); ctx.ellipse(-2, 2.5, 28, 2, -0.05, 0, Math.PI * 2); ctx.fill();

  // Hélice (flou de rotation)
  ctx.fillStyle = "#f3e8ff";
  ctx.beginPath(); ctx.arc(59, 0, 4, 0, Math.PI * 2); ctx.fill();
  const vitesseHelice = A.vitesse > 5 ? 40 : 6;
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = "#ffd6ec";
  ctx.beginPath(); ctx.ellipse(62, 0, 2.5, 22 * Math.abs(Math.sin(T * vitesseHelice)) + 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;

  // Feux de navigation qui clignotent
  ctx.globalCompositeOperation = "lighter";
  if (Math.sin(T * 6) > 0.3) ctx.drawImage(LUEUR.rose, -64, -34, 14, 14);
  if (Math.sin(T * 6 + 2) > 0.5) ctx.drawImage(LUEUR.blanc, -36, -2, 12, 12);
  ctx.globalCompositeOperation = "source-over";
  ctx.restore();
}

function dessinerAltimetre() {
  ctx.font = "11px Consolas, monospace";
  ctx.textAlign = "left";
  const bas = Math.max(0, Math.floor(altA(H) / 500) * 500);
  for (let alt = bas; alt <= altA(0); alt += 500) {
    const y = yEcran(alt) - 16;
    const majeur = alt % 2000 === 0;
    ctx.fillStyle = majeur ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.3)";
    ctx.fillRect(0, y, majeur ? 16 : 8, 1);
    if (majeur && alt > 0) ctx.fillText(`${fmt(alt)} m`, 20, y + 4);
  }
  // Noms de zones sur l'altimètre
  ctx.font = "bold 10px Segoe UI, sans-serif";
  for (const z of ZONES) {
    if (z.depuis === 0) continue;
    const y = yEcran(z.depuis) - 16;
    if (y < 0 || y > H) continue;
    ctx.fillStyle = "rgba(255, 180, 220, 0.12)";
    ctx.fillRect(0, y, W, 1);
    ctx.fillStyle = "rgba(255, 200, 230, 0.6)";
    ctx.fillText(z.nom.toUpperCase(), 20, y - 6);
  }
}

// Boucle d'animation
let dernierTemps = performance.now();
function boucle(maintenant) {
  const dt = Math.min(0.05, (maintenant - dernierTemps) / 1000);
  dernierTemps = maintenant;
  maj(dt);
  dessiner();
  requestAnimationFrame(boucle);
}


// ===================== 6. INTERFACE =====================

function radio(message) {
  const r = $("radio");
  r.textContent = "📻 " + message;
  r.classList.remove("nouveau"); void r.offsetWidth; r.classList.add("nouveau");
}

function erreurSaisie() {
  const s = $("saisie");
  s.classList.remove("erreur"); void s.offsetWidth; s.classList.add("erreur");
  Son.erreur();
}

function majInterface() {
  majCarnet();
  const nb = S.essais.length;
  $("essais").textContent = `${nb} essai${nb > 1 ? "s" : ""}`;
  $("gain").textContent = S.fini ? "" : `Gain si tu trouves : 💰 ${gainActuel()}`;
  const restants = RANGS_INDICES.length - S.indices;
  $("btn-indice").textContent = `💡 Indice (−${COUT_INDICE}) · ${restants}`;
  $("btn-indice").disabled = S.fini || restants === 0;
  $("btn-abandon").disabled = S.fini;
  $("saisie").disabled = S.fini;
}

function majCarnet() {
  const liste = $("liste");
  if (!S.essais.length) { liste.innerHTML = `<div class="vide">Aucun mot pour l'instant.</div>`; return; }
  const dernier = { ...S.essais[S.essais.length - 1], num: S.essais.length, enTete: true };
  const tries = S.essais.map((e, i) => ({ ...e, num: i + 1 })).sort((a, b) => b.altitude - a.altitude);
  liste.innerHTML = "";
  for (const e of [dernier, ...tries]) {
    const ligne = document.createElement("div");
    ligne.className = "ligne" + (e.enTete ? " derniere" : "") + (e.altitude === 0 ? " au-sol" : "");
    const detail = e.rang === 0 ? "🎯 trouvé" : e.rang === null ? "au sol" : `${fmt(e.altitude)} m`;
    ligne.innerHTML = `
      <span class="num">${e.indice ? "💡" : "#" + e.num}</span>
      <span class="mot"></span>
      <div class="barre"><div style="width:${(e.altitude / ALTITUDE_MAX) * 100}%"></div></div>
      <span class="alt">${detail}</span>`;
    ligne.querySelector(".mot").textContent = e.mot + (e.rang && e.rang <= 10 ? " 🔥" : "");
    if (e.rang) ligne.title = `${e.rang}e mot le plus proche`;
    liste.appendChild(ligne);
  }
}

function majCredits(anim = false) {
  $("credits").textContent = `💰 ${Plateforme.credits()}`;
  if (anim) { $("credits").classList.remove("bump"); void $("credits").offsetWidth; $("credits").classList.add("bump"); }
}


// ===================== 7. SONS =====================

const Son = {
  ctx: null, muet: false, moteurGain: null, moteurOsc: null,
  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    // Ronronnement du moteur : une onde grave filtrée, dont le volume suit la vitesse
    this.moteurOsc = this.ctx.createOscillator();
    this.moteurOsc.type = "sawtooth";
    this.moteurOsc.frequency.value = 55;
    const filtre = this.ctx.createBiquadFilter();
    filtre.type = "lowpass"; filtre.frequency.value = 260;
    this.moteurGain = this.ctx.createGain();
    this.moteurGain.gain.value = 0;
    this.moteurOsc.connect(filtre).connect(this.moteurGain).connect(this.ctx.destination);
    this.moteurOsc.start();
  },
  moteur(vitesse, vy) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.moteurGain.gain.setTargetAtTime(this.muet ? 0 : 0.035 * (vitesse / 190), t, 0.2);
    this.moteurOsc.frequency.setTargetAtTime(50 + vitesse * 0.12 + limiter(vy * 0.004, -15, 40), t, 0.2);
  },
  note(f1, f2, duree, type = "sine", vol = 0.15, delai = 0) {
    if (!this.ctx || this.muet) return;
    const t = this.ctx.currentTime + delai;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(f2, t + duree);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    o.connect(g).connect(this.ctx.destination);
    o.start(t); o.stop(t + duree + 0.05);
  },
  decollage() { this.note(220, 660, 1.3, "sine", 0.08); this.note(330, 990, 1.3, "triangle", 0.04, 0.1); },
  montee()    { this.note(440, 880, 0.35, "sine", 0.12); },
  descente()  { this.note(520, 200, 0.6, "triangle", 0.1); },
  record()    { [659, 880, 1175].forEach((f, i) => this.note(f, f, 0.3, "triangle", 0.1, 0.15 + i * 0.1)); },
  zone()      { [392, 587, 784].forEach((f, i) => this.note(f, f * 1.01, 0.9, "sine", 0.06, i * 0.18)); },
  erreur()    { this.note(180, 120, 0.2, "square", 0.05); },
  victoire()  { [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => this.note(f, f * 1.01, 0.5, "triangle", 0.12, i * 0.1)); },
};


// ===================== 8. DÉMARRAGE =====================

$("formulaire").onsubmit = (ev) => { ev.preventDefault(); Son.init(); proposer($("saisie").value); };
$("btn-indice").onclick = () => { Son.init(); donnerIndice(); };
$("btn-abandon").onclick = abandonner;
$("btn-rejouer").onclick = () => nouvellePartie();
$("btn-son").onclick = () => { Son.muet = !Son.muet; $("btn-son").textContent = Son.muet ? "🔇" : "🔊"; };
$("btn-jouer").onclick = () => { Son.init(); $("ecran-titre").classList.add("cache"); $("saisie").focus(); };
window.addEventListener("resize", redimensionner);

$("pilote").textContent = `· Pilote ${Plateforme.titre()}`;
majCredits();
redimensionner();
nouvellePartie();
requestAnimationFrame(boucle);

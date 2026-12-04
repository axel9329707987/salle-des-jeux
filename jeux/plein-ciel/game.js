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

const GAIN_DEPART = 100;
const GAIN_MIN = 20;
const COUT_INDICE = 10;
const RANGS_INDICES = [400, 100, 20];

// Les zones du ciel (altitude de départ en mètres)
const ZONES = [
  { nom: "Crépuscule",    depuis: 0 },
  { nom: "Mer de nuages", depuis: 3000 },
  { nom: "Aurores",       depuis: 8000 },
  { nom: "Le Seuil",      depuis: 14000 },
];


// Le mode Ascension (ascension.js) n'a pas de plafond : une zone de plus au-dessus de la Porte
const ZONES_ASCENSION = [...ZONES, { nom: "L'Espace", depuis: ALTITUDE_MAX }];
let MODE = "mot"; // "mot" = trouver le mot secret, "ascension" = questions
const zonesActives = () => (MODE === "ascension" ? ZONES_ASCENSION : ZONES);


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
  const k = cle(t);
  // Tapé sans accent ("demon") → on prend la forme la plus courante ("démon"),
  // car beaucoup de joueurs ne tapent pas les accents.
  if (t === k && INDEX_SANS_ACCENT.has(k)) return INDEX_SANS_ACCENT.get(k);
  if (INDEX_EXACT.has(t)) return INDEX_EXACT.get(t);
  return INDEX_SANS_ACCENT.has(k) ? INDEX_SANS_ACCENT.get(k) : -1;
}

// "Sens compressé" des 20 000 mots les plus courants : 64 nombres entre -127 et 127 par mot
const NB_REDUITS = DONNEES_MOTS.nbReduits;
const DIMS = DONNEES_MOTS.dims;
const REDUITS = (() => {
  const binaire = atob(DONNEES_MOTS.reduits);
  const t = new Int8Array(binaire.length);
  for (let i = 0; i < binaire.length; i++) t[i] = binaire.charCodeAt(i) << 24 >> 24; // octet → nombre signé
  return t;
})();

// Proximité approximative entre deux mots courants (≈ entre -1 et 1)
function proximiteReduite(a, b) {
  if (a >= NB_REDUITS || b >= NB_REDUITS) return null;
  let s = 0;
  for (let d = 0; d < DIMS; d++) s += REDUITS[a * DIMS + d] * REDUITS[b * DIMS + d];
  return s / (127 * 127);
}

const ALTITUDE_PETIT_VOL = 150; // altitude d'un mot "vaguement lié" (nature, chose, vie…)

// Altitude d'un mot qui n'est PAS dans les 2 000 plus proches :
// petit décollage (150 à 600 m) s'il est plus proche que 80 % des mots, sinon il reste au sol.
function altitudeLointaine(n) {
  const s = proximiteReduite(n, S.secret);
  if (s === null) return 0;
  const [vague, dernier] = DONNEES_MOTS.seuils[S.k];
  if (s <= vague) return 0;
  const t = limiter((s - vague) / Math.max(0.01, dernier - vague), 0, 1);
  return Math.round(ALTITUDE_PETIT_VOL + (ALTITUDE_MIN_VOL - ALTITUDE_PETIT_VOL) * t);
}

// Échelle de "température" : dit au joueur, en mots simples, à quel point il est proche.
// rangMax = dernier rang de la tranche (null = hors des 2 000 plus proches).
const TEMPERATURES = [
  { rangMax: 10,   emoji: "🔥", nom: "Brûlant",    cls: "t-brulant",  conseil: "tu y es presque, cherche un mot de la même famille !" },
  { rangMax: 100,  emoji: "🌶️", nom: "Très chaud", cls: "t-tres-chaud", conseil: "c'est vraiment le bon thème." },
  { rangMax: 300,  emoji: "☀️", nom: "Chaud",      cls: "t-chaud",    conseil: "bon thème, cherche plus précis." },
  { rangMax: 1000, emoji: "🌤️", nom: "Tiède",      cls: "t-tiede",    conseil: "il y a un lien, mais encore large." },
  { rangMax: 2000, emoji: "🌥️", nom: "Frais",      cls: "t-frais",    conseil: "un petit lien de sens." },
];
const TEMP_FROID   = { emoji: "❄️", nom: "Froid",   cls: "t-froid",   conseil: "un rapport très vague." };
const TEMP_GLACIAL = { emoji: "🧊", nom: "Glacial", cls: "t-glacial", conseil: "aucun rapport, change de thème." };
const TEMP_TROUVE  = { emoji: "🎯", nom: "Trouvé !", cls: "t-trouve", conseil: "" };

function temperature(e) {
  if (e.rang === 0) return TEMP_TROUVE;
  if (e.rang) return TEMPERATURES.find((t) => e.rang <= t.rangMax);
  return e.altitude > 0 ? TEMP_FROID : TEMP_GLACIAL;
}

// "12e mot le plus proche" / "hors du top 2 000"
function texteRang(rang) {
  if (rang === 0) return "le mot secret";
  if (!rang) return `hors du top ${fmt(NB_VOISINS)}`;
  return `${fmt(rang)}${rang === 1 ? "er" : "e"} mot le plus proche`;
}

function meilleurEssai() {
  let m = null;
  for (const e of S.essais) if (!m || e.altitude > m.altitude) m = e;
  return m;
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
  if ($("ecran-titre").classList.contains("cache")) $("saisie").focus();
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
  if (n === -1) { erreurSaisie(); radio(`Je ne connais pas « ${texte.trim()} » : vérifie l'orthographe ou essaie un autre mot.`, "t-erreur"); return; }
  const mot = MOTS[n];
  if (S.essais.some((e) => e.mot === mot)) { erreurSaisie(); radio(`Tu as déjà essayé « ${mot} » : regarde le carnet de vol.`, "t-erreur"); return; }
  $("saisie").value = "";

  if (n === S.secret) {
    S.essais.push({ mot, rang: 0, altitude: ALTITUDE_MAX, indice: estIndice });
    victoire();
    return;
  }

  const rang = S.rangs.has(n) ? S.rangs.get(n) : null;
  const altitude = rang !== null ? altitudePourRang(rang) : altitudeLointaine(n);
  const avant = S.altitude;
  const ancienRecord = S.record;
  S.essais.push({ mot, rang, altitude, indice: estIndice });
  S.altitude = altitude;
  S.record = Math.max(S.record, altitude);

  // Message radio : 1) la température du mot, 2) son rang, 3) la comparaison avec TON MEILLEUR mot
  const t = temperature({ rang, altitude });
  const delta = altitude - avant;
  let msg = `« ${mot} » : ${t.emoji} ${t.nom}`;
  if (rang !== null) msg += ` (${texteRang(rang)})`;
  msg += ` — ${t.conseil}`;

  let suite;
  if (altitude > ancienRecord && S.essais.length > 1) {
    suite = "🏆 Ton meilleur mot jusqu'ici !";
    Son.record();
  } else if (altitude > 0 && altitude === S.record && S.essais.length === 1) {
    suite = "Décollage !";
  } else if (S.record > 0 && altitude < S.record) {
    const meilleur = meilleurEssai();
    suite = `Moins bien que « ${meilleur.mot} » (${temperature(meilleur).emoji}).`;
  }
  if (suite) msg += " " + suite;

  if (altitude === 0) Son.descente();
  else if (avant === 0) Son.decollage();
  else if (delta > 0) Son.montee();
  else if (delta < 0) Son.descente();

  if (estIndice) msg = "💡 Indice : " + msg;

  radio(msg, t.cls);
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
  if (nb <= 25) Plateforme.signaler("ciel-rapide"); // défi « trouvé en 25 essais max »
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
    `💰 +${gain} jetons !`), 1600);
}

function abandonner() {
  if (S.fini) return;
  if (S.essais.length && !confirm("Abandonner ce mot ? Tu ne gagneras pas de jetons.")) return;
  S.fini = true;
  Plateforme.enregistrerPartie(false);
  radio(`Atterrissage d'urgence… le mot était « ${MOTS[S.secret]} ».`);
  Monde.allerA(0);
  majInterface();
  setTimeout(() => afficherFin(false, `Le mot secret était « ${MOTS[S.secret]} ».`, "Pas de jetons cette fois."), 2200);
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
let AVION_X = 0.38;      // position horizontale de l'avion à l'écran (0 = gauche, 1 = droite)
let AVION_Y = 0.56;      // position verticale de l'avion à l'écran quand la caméra le suit
const SOL_BAS = 64;        // hauteur du sol visible quand l'avion est sur la piste

// Les couleurs du ciel, les nuages et l'espace sont dans ciels.js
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
};
const BANDES = [creerBande("rgba(217,75,255,0.9)"), creerBande("rgba(255,95,168,0.9)"), creerBande("rgba(255,150,100,0.8)")];

// ----- Décor généré une seule fois -----
const hasard = (a, b) => a + Math.random() * (b - a);
const TUILE = 2600; // le décor se répète tous les 2 600 px

const ETOILES = Array.from({ length: 170 }, () => ({ x: Math.random(), y: Math.random(), r: hasard(0.4, 1.6), p: hasard(0, 6) }));
const NUAGES = [];
for (const para of [0.55, 0.8, 1.0, 1.3]) {
  const nb = para > 1 ? 7 : 20;
  for (let i = 0; i < nb; i++) {
    const enMer = Math.random() < 0.75; // la plupart des nuages forment la "mer de nuages"
    NUAGES.push({
      para, x: hasard(0, TUILE), alt: enMer ? hasard(3200, 7200) : hasard(900, 2800),
      l: hasard(230, 430) * (0.5 + para * 0.55), sprite: Math.floor(hasard(0, 7)), miroir: Math.random() < 0.5,
    });
  }
}
const AURORES = [
  { alt: 9800, phase: 0, bande: 0 },
  { alt: 11500, phase: 2, bande: 1 },
  { alt: 13000, phase: 4, bande: 2 },
];

// ----- État du monde -----
const A = { x: 0, alt: 0, cible: 0, vitesse: 0, roulage: 0, vy: 0, angle: 0, rot: 0, effort: 0, pousse: 0, choc: 0, pose: 9 }; // l'avion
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
let reserveParticules = 0;
let VITRINE = false;       // l'accueil : l'avion vole tout seul derrière le menu
let ALT_VITRINE = 1650;   // plus haut sur téléphone : l'avion vole au-dessus du titre

// La façon de voler de chaque modèle (les points gagnés, eux, ne changent pas)
//  nerf : vitesse de réaction · amorti : 1 = net, moins = il dépasse un peu · nez : agilité du nez · penche : angle de montée
const VOLS = {
  helice:  { nerf: 2.7, amorti: 0.92, nez: 7, penche: 0.46, flotte: 3 },
  planeur: { nerf: 2.2, amorti: 0.82, nez: 4.5, penche: 0.34, flotte: 6 },
  biplan:  { nerf: 2.3, amorti: 0.95, nez: 5, penche: 0.4, flotte: 4 },
  jet:     { nerf: 3.3, amorti: 0.98, nez: 9, penche: 0.56, flotte: 1.5 },
  raie:    { nerf: 2.5, amorti: 0.84, nez: 5.5, penche: 0.46, flotte: 6 },
};

// Avion et traînée équipés dans la Salle des jeux (boutique / inventaire)
const MON_AVION = Plateforme.equipe("avion");
const MA_TRAINEE = Plateforme.equipe("trainee");
const VOL = VOLS[MON_AVION.modele] || VOLS.helice;
const STYLE_TRAINEE = AvionsCiel.styleTrainee(MA_TRAINEE);

const Monde = {
  quandPorteFranchie: null,

  // garderCiel : on remet l'avion sur la piste sans changer de ciel
  reinitialiser(garderCiel = false) {
    if (!garderCiel) Ciels.changer(null, cv);
    A.cible = 0; A.alt = 0; A.vitesse = 0; A.roulage = 0; A.vy = 0; A.angle = 0; A.rot = 0; A.effort = 0; A.pousse = 0; A.choc = 0; A.pose = 9;
    trainee = []; particules = []; reperes = [];
    zoneMax = 0; porte = { franchie: false, eclat: 0 };
    this.quandPorteFranchie = null;
  },

  allerA(alt) {
    if (A.alt < 1 && alt > 0 && A.vitesse < 60) A.roulage = 1.2; // on roule sur la piste avant de décoller
    A.cible = alt;
  },

  // Une erreur en vol : l'avion perd son élan, tangue et fume un instant
  choc() { if (A.alt > 60) A.choc = 1.6; },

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
  const etroit = innerWidth < 820;
  ALT_VITRINE = etroit ? 2600 : 1650;
  AVION_X = !VITRINE ? 0.38 : etroit ? 0.5 : 0.7;
  AVION_Y = !VITRINE ? 0.56 : etroit ? 0.15 : 0.42;
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  poussieres = Array.from({ length: 50 }, () => ({ x: hasard(0, W), y: hasard(0, H), r: hasard(0.6, 2), v: hasard(5, 18), p: hasard(0, 6) }));
}

// Léger balancement en vol, et petit rebond des roues à l'atterrissage (en pixels)
function flottement() {
  if (A.alt < 1) return -Math.abs(Math.sin(A.pose * 9)) * 7 * Math.exp(-A.pose * 4);
  return Math.sin(T * 2.2) * VOL.flotte * Math.min(1, A.alt / 300);
}

// Les roues touchent la piste : rebond et poussière
function atterrir() {
  A.pose = 0;
  if (MON_AVION.modele === "raie") return;
  for (let i = 0; i < 12; i++) particules.push({ forme: "fumee", couleur: "215,208,225", x: A.x + hasard(-30, 24), alt: -50, vx: hasard(-60, 30), valt: hasard(10, 90), gravite: 0, taille: hasard(8, 14), grandit: 2, vie: 0, max: hasard(0.5, 1) });
}

// La lumière du ciel sur l'avion (dans l'espace : une clarté froide, la même pour tous)
function lumiereAvion() {
  const l = Ciels.actuel.lumiere, haut = limiter((CAM.alt - 7000) / 8000, 0, 1);
  return { teinte: haut > 0.5 ? "205,200,255" : l.teinte, nuit: l.nuit + (0.34 - l.nuit) * haut };
}

// ---------- Mise à jour (la physique du vol) ----------
function maj(dt) {
  T += dt;
  const enVol = A.cible > 0 || A.alt > 1;
  const turbo = document.body.classList.contains("turbo") && enVol;
  A.choc = Math.max(0, A.choc - dt);
  A.pose += dt;
  A.pousse += ((turbo ? 1 : 0) - A.pousse) * Math.min(1, dt * 2);
  // En montant il perd un peu de vitesse, en descendant il en reprend
  const pente = limiter(A.vy / 1500, -1, 1);
  const vCible = enVol || A.roulage > 0 ? (190 + A.pousse * 70 - pente * 45) * (A.choc > 0.8 ? 0.6 : 1) : 0;
  A.vitesse += (vCible - A.vitesse) * Math.min(1, dt * (A.roulage > 0 ? 1.4 : vCible > A.vitesse ? 1.6 : 0.8));

  // Montée : un vrai élan (accélération puis freinage en douceur)
  let acc = 0;
  if (A.roulage > 0) A.roulage -= dt;
  else if (A.alt > 0 || A.cible > 0) {
    const pas = 4; // petits pas : le vol reste le même si l'image saute
    for (let i = 0; i < pas; i++) {
      // Pour se poser, il vise un peu sous la piste : les roues touchent pour de bon
      const ecart = (A.cible > 0 ? A.cible : -50) - A.alt;
      const nerf = VOL.nerf * (A.choc > 1.25 ? 0.5 : 1);
      acc = nerf * nerf * ecart - 2 * VOL.amorti * nerf * A.vy;
      A.vy += acc * dt / pas;
      A.alt += A.vy * dt / pas;
      if (A.alt <= 0) {
        if (A.cible <= 0) {
          if (A.vy < -20) atterrir();
          A.vy = 0; A.alt = 0; acc = 0;
          break;
        }
        A.alt = 0; A.vy = Math.max(0, A.vy);
      }
    }
    if (A.cible > 0 && Math.abs(A.cible - A.alt) < 1 && Math.abs(A.vy) < 4) { A.alt = A.cible; A.vy = 0; }
  }
  A.effort += (limiter(acc / 2500, -1, 1) - A.effort) * Math.min(1, dt * 6);

  // Le nez : il suit la pente, anticipe l'élan, et se lève juste avant le décollage
  let angleCible = -VOL.penche * Math.tanh(A.vy / 900) - A.effort * 0.12;
  if (A.alt < 1) angleCible = A.roulage > 0 && A.roulage < 0.4 ? -0.14 : 0;
  else if (A.cible <= 0 && A.alt < 350) angleCible = Math.min(angleCible, 0) - 0.1 * (1 - A.alt / 350); // arrondi avant la piste
  else angleCible += Math.sin(T * 1.1) * 0.012 * VOL.flotte / 3;
  if (A.choc > 0) angleCible += Math.sin(A.choc * 13) * 0.24 * A.choc / 1.6 + (A.choc > 0.9 ? 0.18 : 0);
  for (let i = 0; i < 2; i++) {
    A.rot += ((angleCible - A.angle) * VOL.nez * VOL.nez - A.rot * 1.5 * VOL.nez) * dt / 2;
    A.angle += A.rot * dt / 2;
  }
  A.angle = limiter(A.angle, -0.75, 0.75);
  A.x += A.vitesse * dt;
  if (VITRINE) {
    A.cible = A.alt = ALT_VITRINE + Math.sin(T * 0.35) * 70;
    A.vy = 0; A.effort = Math.sin(T * 0.7) * 0.2; A.rot = 0; A.choc = 0;
    A.angle = -0.04 - Math.cos(T * 0.35) * 0.05 + Math.sin(T * 0.9) * 0.015;
  }

  // Caméra : suit l'avion, mais ne descend pas sous le sol
  const camMin = VITRINE ? 0 : (H - SOL_BAS - H * AVION_Y) / ECHELLE;
  CAM.alt += (Math.max(A.alt, camMin) - CAM.alt) * Math.min(1, dt * 3.2);
  CAM.x = A.x - W * AVION_X;

  // Position de la queue de l'avion équipé (on tient compte de son inclinaison)
  const [qx, qy] = AvionsCiel.pointQueue(MON_AVION);
  const queueX = A.x + qx * Math.cos(A.angle) - qy * Math.sin(A.angle);
  const queueAlt = A.alt - (qx * Math.sin(A.angle) + qy * Math.cos(A.angle) + flottement()) / ECHELLE;

  // Traînée : un point tous les quelques pixels, effacé au bout d'un moment (le turbo l'allonge)
  if (A.vitesse > 30) {
    const d = trainee[trainee.length - 1];
    if (!d || queueX - d.x > 5 || Math.abs(queueAlt - d.alt) * ECHELLE > 5) trainee.push({ x: queueX, alt: queueAlt, t: T });
  }
  A.queueX = queueX; A.queueAlt = queueAlt;
  const duree = 1.9 + A.pousse * 1.3;
  while (trainee.length && T - trainee[0].t > duree) trainee.shift();
  // Fumée grise après une erreur
  if (A.choc > 0 && Math.random() < dt * 34) particules.push({ forme: "fumee", couleur: "70,66,86", x: queueX + 30, alt: queueAlt, vx: hasard(-40, -5), valt: hasard(20, 120), gravite: 0, taille: hasard(10, 17), grandit: 2.4, vie: 0, max: hasard(0.8, 1.5) });

  // Particules de la traînée équipée (voir plateforme/avions.js)
  if (A.vitesse > 20) {
    reserveParticules += STYLE_TRAINEE.chance * (A.vitesse / 190) * (1 + A.pousse) * dt * 60;
    while (reserveParticules >= 1) {
      reserveParticules--;
      const p = STYLE_TRAINEE.particule();
      particules.push({
        ...p, x: queueX, alt: queueAlt + hasard(-6, 6),
        valt: p.vy / ECHELLE,                       // px/s → m/s
        gravite: p.gravite ? p.gravite / ECHELLE : 0,
        max: p.vie, vie: 0,
      });
    }
  }
  for (const p of particules) {
    p.vie += dt; p.x += p.vx * dt; p.alt += p.valt * dt;
    if (p.gravite) p.valt -= p.gravite * dt;
  }
  particules = particules.filter((p) => p.vie < p.max);

  // Traits de vitesse quand on monte ou descend vite
  if ((Math.abs(A.vy) > 2500 || (A.pousse > 0.5 && A.vy > 500)) && Math.random() < dt * 40) {
    stries.push({ x: hasard(0, W), y: A.vy > 0 ? -40 : H + 40, l: hasard(40, 120), v: Math.sign(A.vy) * hasard(900, 1500), vie: 0 });
  }
  for (const s of stries) { s.y += s.v * dt; s.vie += dt; }
  stries = stries.filter((s) => s.vie < 1);

  // Zones : bannière quand on entre dans une nouvelle zone
  let z = 0;
  const zones = zonesActives();
  zones.forEach((zone, i) => { if (A.alt >= zone.depuis) z = i; });
  $("zone-nom").textContent = A.alt < 1 ? "Piste" : zones[z].nom;
  if (z > zoneMax && !VITRINE) {
    zoneMax = z;
    const b = $("zone-banniere");
    b.textContent = zones[z].nom;
    b.classList.remove("visible"); void b.offsetWidth; b.classList.add("visible");
    Son.zone();
  }

  // Porte de lumière franchie ?
  const passePorte = MODE === "ascension" ? A.cible > ALTITUDE_MAX && A.alt > ALTITUDE_MAX : A.cible === ALTITUDE_MAX && A.alt > ALTITUDE_MAX - 150;
  if (!porte.franchie && passePorte) {
    porte.franchie = true;
    flash = 1;
    for (let i = 0; i < 180; i++) {
      const ang = hasard(0, Math.PI * 2), v = hasard(80, 700);
      particules.push({ x: A.x + 40, alt: A.alt, vx: Math.cos(ang) * v, valt: Math.sin(ang) * v * 3,
        vie: 0, max: hasard(1, 2.4), taille: hasard(8, 22), forme: i % 5 === 0 ? "etoile" : "lueur", rot: hasard(0, 3),
        couleur: ["255,95,168", "217,75,255", "255,150,100", "255,240,250"][i % 4] });
    }
    Son.victoire();
    if (Monde.quandPorteFranchie) Monde.quandPorteFranchie();
  }
  flash = Math.max(0, flash - dt * 0.8);
  porte.eclat += dt;

  $("altitude-nombre").textContent = fmt(A.alt);
  Musique.altitude = A.alt;
  Son.moteur(VITRINE ? 0 : A.vitesse, A.vy + A.effort * 2500 + A.pousse * 2500);
}

// ---------- Dessin ----------
function dessiner(dt) {
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;

  // 1. Dégradé du ciel selon l'altitude de ce qu'on voit
  const g = ctx.createLinearGradient(0, H, 0, 0);
  for (let i = 0; i <= 4; i++) g.addColorStop(i / 4, rgb(Ciels.couleur(altA(H - (H * i) / 4))));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.globalCompositeOperation = "lighter"; // les lumières s'additionnent

  // 2. Étoiles (de plus en plus visibles en montant)
  const visEtoiles = Math.max(Ciels.actuel.etoiles * 0.8, limiter((CAM.alt - 6000) / 8000, 0, 1));
  if (visEtoiles > 0) {
    for (const e of ETOILES) {
      const x = modulo(e.x * W * 1.7 - CAM.x * 0.03, W);
      const y = modulo(e.y * H * 1.5 + CAM.alt * ECHELLE * 0.04, H);
      ctx.globalAlpha = visEtoiles * (0.45 + 0.55 * Math.sin(T * 2 + e.p) ** 2);
      ctx.fillStyle = "#fff";
      ctx.fillRect(x, y, e.r, e.r);
    }
  }

  // 3. L'espace (planètes, voie lactée, la Terre en dessous)
  Ciels.espace(ctx, W, H, T, CAM.alt, yEcran);

  // 4. Soleil ou lune, et brume à l'horizon
  const yHorizon = yEcran(0);
  Ciels.astre(ctx, W, yEcran(0, 0.35), W < 560);
  ctx.globalCompositeOperation = "source-over";
  if (yHorizon < H + 150) Ciels.brume(ctx, W, yHorizon);
  ctx.globalCompositeOperation = "lighter";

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

  Ciels.eclairs(ctx, W, H, T, CAM.alt);

  // 7. Nuages de fond (derrière l'avion)
  dessinerNuages((n) => n.para <= 1);

  // 8. Ligne du record, repères des mots, traînée
  if (!VITRINE) dessinerRecord();
  dessinerTrainee();
  dessinerReperes();

  // 9. Porte de lumière
  dessinerPorte();

  // 10. Particules + avion
  for (const p of particules) {
    AvionsCiel.dessinerParticule(ctx, p, p.x - CAM.x, yEcran(p.alt) - 16, 1 - p.vie / p.max, T);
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
    p.y -= p.v * dt; p.x -= A.vitesse * 0.24 * dt;
    if (p.y < -5) p.y = H + 5;
    if (p.x < -5) p.x = W + 5;
    ctx.globalAlpha = 0.25 + 0.25 * Math.sin(T * 1.5 + p.p);
    ctx.fillStyle = CAM.alt > 9000 ? "#e6d4ff" : Ciels.actuel.poussiere;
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
  if (!VITRINE) dessinerAltimetre();
  Ciels.fondu(ctx, W, H, dt);
}

function hauteurMontagne(x, graine) {
  return 70 + 40 * Math.sin(x * 0.0035 + graine) + 22 * Math.sin(x * 0.0091 + graine * 2) + 9 * Math.sin(x * 0.027 + graine);
}

function dessinerSol(yH) {
  // Montagnes lointaines puis proches
  const couches = [
    { para: 0.16, couleur: Ciels.actuel.montagnes[0], graine: 7, echelle: 1.75 },
    { para: 0.3, couleur: Ciels.actuel.montagnes[1], graine: 1, echelle: 1.3 },
    { para: 0.55, couleur: Ciels.actuel.montagnes[2], graine: 4, echelle: 0.9 },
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
  for (let i = -1; Ciels.actuel.lumieres && i < W / 70 + 1; i++) {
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
  ctx.fillStyle = Ciels.actuel.sol;
  ctx.fillRect(0, yH, W, H - yH + 400);
  if (VITRINE) return; // pas de piste derrière l'accueil
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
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
    const l = n.l * (W < 560 ? 0.75 : 1), h = l / 2, y = yEcran(n.alt, n.para) + Math.sin(T * 0.25 + n.x) * 4;
    if (y < -h || y > H + h) continue;
    const x0 = modulo(n.x - CAM.x * n.para - T * 6, TUILE) - l / 2;
    // Plus un nuage est loin, plus il se fond dans le ciel. Ceux de devant laissent voir l'avion.
    ctx.globalAlpha = n.para > 1 ? 0.4 : 0.45 + n.para * 0.45;
    for (const dx of [0, -TUILE]) {
      const x = x0 + dx;
      if (x > W + l / 2 || x < -l / 2) continue;
      ctx.save();
      ctx.translate(x, y);
      if (n.miroir) ctx.scale(-1, 1);
      ctx.drawImage(Ciels.sprite(n.sprite), -l / 2, -h * 0.6, l, h);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}

function dessinerRecord() {
  if (MODE === "ascension") {
    const r = Ascension.rival;
    if (r && !r.passe) ligneCiel(r.alt, `✈ ${r.nom} ${fmt(r.alt)} m`, "201, 168, 255");
    if (Ascension.compte && !Ascension.recordPasse) ligneCiel(Ascension.record, `🏆 record ${fmt(Ascension.record)} m`, "255, 170, 130");
  } else if (S && !S.fini) ligneCiel(S.record, `🏆 record ${fmt(S.record)} m`, "255, 170, 130");
}

// Une ligne pointillée à une altitude (record, ami à dépasser)
function ligneCiel(alt, texte, couleur) {
  if (alt <= 0) return;
  const y = yEcran(alt) - 16;
  if (y < -10 || y > H + 10) return;
  ctx.save();
  ctx.setLineDash([8, 8]);
  ctx.lineDashOffset = -T * 20;
  ctx.strokeStyle = `rgba(${couleur}, 0.7)`;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(W, y); ctx.stroke();
  ctx.restore();
  ctx.font = "bold 12px Segoe UI, sans-serif";
  ctx.fillStyle = `rgb(${couleur})`;
  ctx.textAlign = "right";
  ctx.fillText(texte, W - 14, y - 6);
}

function dessinerTrainee() {
  const points = trainee.map((p) => ({ x: p.x - CAM.x, y: yEcran(p.alt) - 16, t: p.t }));
  if (points.length && A.vitesse > 30) points.push({ x: A.queueX - CAM.x, y: yEcran(A.queueAlt) - 16, t: T }); // elle part toujours de la queue
  AvionsCiel.dessinerLigne(ctx, STYLE_TRAINEE, points, T, Math.min(1, A.vitesse / 150) + A.pousse * 0.3);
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

// L'avion équipé (dessiné par plateforme/avions.js). (x, y) = centre, angle en radians
function dessinerAvion(x, y, angle) {
  const auSol = A.alt < 30;
  ctx.save();
  ctx.translate(x, y);
  ctx.translate(0, flottement());
  ctx.rotate(angle);
  if (MON_AVION.modele === "raie") ctx.translate(0, auSol ? -6 : 0); // la raie plane au-dessus de la piste
  const sortieRoues = auSol ? 1 : Math.max(0, 1 - A.alt / 400);
  AvionsCiel.dessinerAvion(ctx, MON_AVION, { T, vitesse: A.vitesse, sortieRoues, pousse: A.pousse, effort: A.effort, lumiere: lumiereAvion() });
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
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
  for (const z of zonesActives()) {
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
  dessiner(dt);
  requestAnimationFrame(boucle);
}


// ===================== 6. INTERFACE =====================

function radio(message, cls = "") {
  const r = $("radio");
  r.textContent = "📻 " + message;
  r.className = cls;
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
  const m = meilleurEssai();
  const bloc = $("meilleur");
  if (m && m.altitude > 0) {
    const t = temperature(m);
    bloc.className = t.cls;
    bloc.innerHTML = `Meilleur mot : <strong></strong> · ${t.emoji} ${t.nom} <small>(${texteRang(m.rang)})</small>`;
    bloc.querySelector("strong").textContent = m.mot;
  } else {
    bloc.className = "";
    bloc.textContent = m ? "Toujours au sol : essaie un thème complètement différent." : "Commence par des mots variés (animal, objet, émotion, lieu…) pour trouver le thème.";
  }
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
    const t = temperature(e);
    ligne.classList.add(t.cls);
    const rang = e.rang === 0 ? "🎯" : e.rang ? `top ${fmt(e.rang)}` : "—";
    const alt = e.altitude === 0 ? "au sol" : `${fmt(e.altitude)} m`;
    ligne.innerHTML = `
      <span class="num">${e.indice ? "💡" : "#" + e.num}</span>
      <span class="mot"></span>
      <span class="temp">${t.emoji} ${t.nom}</span>
      <div class="barre"><div style="width:${(e.altitude / ALTITUDE_MAX) * 100}%"></div></div>
      <span class="rang">${rang}</span>
      <span class="alt">${alt}</span>`;
    ligne.querySelector(".mot").textContent = e.mot;
    ligne.title = `${e.mot} : ${texteRang(e.rang)}`;
    liste.appendChild(ligne);
    if (e.enTete) {
      const sep = document.createElement("div");
      sep.className = "separateur";
      sep.textContent = "Classement : du plus chaud au plus froid";
      liste.appendChild(sep);
    }
  }
}

function majCredits(anim = false) {
  $("credits").textContent = `💰 ${Plateforme.credits()}`;
  if (anim) { $("credits").classList.remove("bump"); void $("credits").offsetWidth; $("credits").classList.add("bump"); }
}


// ===================== 7. SONS =====================

const Son = {
  ctx: null, muet: false, sonMoteur: null,
  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    // Le bruit de moteur dépend de l'avion équipé (voir plateforme/avions.js)
    Musique.init(this.ctx, this.muet);
    this.sonMoteur = AvionsCiel.creerSonMoteur(this.ctx, this.ctx.destination, MON_AVION);
  },
  moteur(vitesse, vy) {
    if (this.sonMoteur) this.sonMoteur.regler(vitesse, vy, this.muet);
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
// Le choix du son est gardé d'une visite à l'autre
const CLE_MUET = "plein-ciel-muet";
try { Son.muet = localStorage.getItem(CLE_MUET) === "1"; } catch (e) { /* stockage bloqué */ }
const majBoutonSon = () => { for (const id of ["btn-son", "btn-son-titre"]) $(id).textContent = Son.muet ? "🔇" : "🔊"; };
for (const id of ["btn-son", "btn-son-titre"]) $(id).onclick = () => {
  Son.init();
  Son.muet = !Son.muet;
  Musique.muet(Son.muet);
  majBoutonSon();
  try { localStorage.setItem(CLE_MUET, Son.muet ? "1" : "0"); } catch (e) { /* stockage bloqué */ }
};
majBoutonSon();
// Le navigateur n'autorise la musique qu'après un premier clic
addEventListener("pointerdown", () => Son.init(), { once: true });

// ----- L'accueil : le ciel en plein écran, l'avion qui vole doucement -----
function majVitrine() {
  const oui = ["ecran-titre", "ecran-soiree", "ecran-defi"].some((id) => !$(id).classList.contains("cache"));
  if (oui !== VITRINE) {
    VITRINE = oui;
    document.body.classList.toggle("vitrine", oui);
    trainee = []; particules = []; reperes = [];
    if (oui) { A.alt = A.cible = ALT_VITRINE; A.vitesse = 190; A.roulage = 0; }
    else Monde.reinitialiser(true);
    redimensionner();
    Ciels.couperFondu(); // l'ancienne image n'a plus la bonne taille
    $("zone-banniere").classList.remove("visible");
    CAM.alt = oui ? ALT_VITRINE : (H - SOL_BAS - H * AVION_Y) / ECHELLE;
  }
}
for (const id of ["ecran-titre", "ecran-soiree", "ecran-defi"]) new MutationObserver(majVitrine).observe($(id), { attributes: true, attributeFilter: ["class"] });
$("btn-jouer").onclick = () => { Son.init(); $("ecran-titre").classList.add("cache"); $("saisie").focus(); };
window.addEventListener("resize", redimensionner);

$("pilote").textContent = `· Pilote ${Plateforme.titre()} · ${MON_AVION.nom}`;
$("equipement").innerHTML = `Ton avion : <strong>${MON_AVION.nom}</strong> · Traînée : <strong>${MA_TRAINEE.nom}</strong>
  <br><small>Débloque-en d'autres dans la boutique de la Salle des jeux !</small>`;
majCredits();
redimensionner();
nouvellePartie();
majVitrine();
requestAnimationFrame(boucle);

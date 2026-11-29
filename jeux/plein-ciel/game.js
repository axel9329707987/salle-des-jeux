// =====================================================================
//  PLEIN CIEL — devine le mot secret, plus tu es proche, plus l'avion monte
// =====================================================================
//  1. RÉGLAGES        4. LOGIQUE D'UN ESSAI
//  2. DONNÉES DE MOTS 5. AFFICHAGE (ciel, avion, carnet)
//  3. ÉTAT DU JEU     6. SONS + DÉMARRAGE
// =====================================================================


// ===================== 1. RÉGLAGES =====================

const ALTITUDE_MAX = 10000;    // altitude quand on trouve le mot
const ALTITUDE_RANG_1 = 9000;  // altitude du mot le plus proche (juste avant de trouver)
const ALTITUDE_MIN_VOL = 300;  // altitude du mot "le moins proche" qui fait encore décoller

const GAIN_DEPART = 60;        // crédits si tu trouves du 1er coup
const GAIN_MIN = 10;           // crédits minimum si tu trouves
const COUT_INDICE = 10;        // crédits retirés par indice
const RANGS_INDICES = [400, 100, 20]; // l'indice n°1 donne un mot classé ~400e, puis ~100e, puis ~20e


// ===================== 2. DONNÉES DE MOTS =====================
// donnees.js (généré par outils/preparer_mots.py) contient :
//  - mots : 35 000 mots, du plus courant au plus rare
//  - secrets : les numéros des mots qui peuvent être à deviner
//  - voisins : pour chaque secret, ses 2 000 mots les plus proches, du plus proche au moins proche

const MOTS = DONNEES_MOTS.mots.split("\n");
const NB_VOISINS = DONNEES_MOTS.nbVoisins;
const VOISINS = (() => {
  const binaire = atob(DONNEES_MOTS.voisins);
  const octets = new Uint8Array(binaire.length);
  for (let i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i);
  return new Uint16Array(octets.buffer); // 2 octets par numéro de mot
})();

// "Clé" d'un mot sans accents ni majuscules : "Éléphant" → "elephant", "oeuf" → "oeuf", "œuf" → "oeuf"
function cle(mot) {
  return mot.toLowerCase().trim()
    .replace(/œ/g, "oe").replace(/æ/g, "ae")
    .normalize("NFD").replace(/[̀-ͯ]/g, "");
}

const INDEX_EXACT = new Map(MOTS.map((m, i) => [m, i]));
const INDEX_SANS_ACCENT = new Map();
MOTS.forEach((m, i) => { if (!INDEX_SANS_ACCENT.has(cle(m))) INDEX_SANS_ACCENT.set(cle(m), i); });

// Trouve le numéro d'un mot tapé par le joueur (avec ou sans accents), ou -1
function chercherMot(texte) {
  const t = texte.toLowerCase().trim();
  if (INDEX_EXACT.has(t)) return INDEX_EXACT.get(t);
  const k = cle(t);
  return INDEX_SANS_ACCENT.has(k) ? INDEX_SANS_ACCENT.get(k) : -1;
}

// Rang → altitude. Rang 1 = 9 000 m, rang 2 000 = 300 m (échelle "logarithmique" :
// on gagne beaucoup d'altitude en passant du 100e au 10e mot, moins du 2000e au 1000e).
function altitudePourRang(rang) {
  if (rang === null) return 0;
  const t = 1 - Math.log(rang) / Math.log(NB_VOISINS);
  return Math.round(ALTITUDE_MIN_VOL + (ALTITUDE_RANG_1 - ALTITUDE_MIN_VOL) * t);
}


// ===================== 3. ÉTAT DU JEU =====================

let S = null;

function nouvellePartie() {
  const k = choisirSecret();
  const rangs = new Map(); // numéro de mot → rang (1 = le plus proche)
  for (let r = 0; r < NB_VOISINS; r++) rangs.set(VOISINS[k * NB_VOISINS + r], r + 1);

  S = {
    k,
    secret: DONNEES_MOTS.secrets[k],   // numéro du mot secret
    rangs,
    essais: [],                        // { mot, rang, altitude, indice }
    altitude: 0,
    record: 0,
    indices: 0,
    fini: false,
  };
  $("saisie").value = "";
  $("ecran-fin").classList.add("cache");
  radio("Tour de contrôle : avion prêt sur la piste. Propose ton premier mot !");
  majTout();
  placerAvion(0, true);
  $("saisie").focus();
}

// Choisit un secret au hasard, en évitant les 40 derniers joués sur ce navigateur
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

  if (n === -1) {
    erreurSaisie();
    radio(`« ${texte.trim()} » ? Ce mot n'est pas dans mon dictionnaire.`);
    return;
  }
  const mot = MOTS[n];
  if (S.essais.some((e) => e.mot === mot)) {
    erreurSaisie();
    radio(`Tu as déjà essayé « ${mot} ».`);
    return;
  }

  // Trouvé !
  if (n === S.secret) {
    S.essais.push({ mot, rang: 0, altitude: ALTITUDE_MAX, indice: estIndice });
    $("saisie").value = "";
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
  $("saisie").value = "";

  // Message de la tour de contrôle
  const delta = altitude - avant;
  let msg;
  if (rang === null) {
    msg = avant === 0 ? `« ${mot} » est bien trop loin… l'avion reste cloué au sol.`
                      : `« ${mot} » est bien trop loin : on redescend se poser !`;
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
  placerAvion(altitude);
  majTout();
}

function donnerIndice() {
  if (S.fini || S.indices >= RANGS_INDICES.length) return;
  // On cherche un mot autour du rang prévu, pas encore essayé, et meilleur que le record si possible
  let rang = RANGS_INDICES[S.indices];
  const essayes = new Set(S.essais.map((e) => e.mot));
  const meilleurRang = Math.min(...S.essais.filter((e) => e.rang).map((e) => e.rang), Infinity);
  if (meilleurRang <= rang) rang = Math.max(2, Math.floor(meilleurRang / 2));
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
  const nbEssais = S.essais.length;
  Plateforme.ajouterCredits(gain);
  Plateforme.enregistrerPartie(true);
  majCredits(true);
  radio(`🎉 Bravo pilote ! Le mot était « ${MOTS[S.secret]} » !`);
  Son.victoire();
  placerAvion(ALTITUDE_MAX);
  majTout();
  $("ciel").classList.remove("victoire"); void $("ciel").offsetWidth; $("ciel").classList.add("victoire");

  setTimeout(() => afficherFin(true,
    `Tu as trouvé « ${MOTS[S.secret]} » en ${nbEssais} essai${nbEssais > 1 ? "s" : ""}` +
    (S.indices ? ` (avec ${S.indices} indice${S.indices > 1 ? "s" : ""})` : "") + ".",
    `💰 +${gain} crédits !`), 2200);
}

function abandonner() {
  if (S.fini) return;
  if (S.essais.length && !confirm("Abandonner ce mot ? Tu ne gagneras pas de crédits.")) return;
  S.fini = true;
  Plateforme.enregistrerPartie(false);
  radio(`Atterrissage d'urgence… le mot était « ${MOTS[S.secret]} ».`);
  placerAvion(0);
  majTout();
  setTimeout(() => afficherFin(false, `Le mot secret était « ${MOTS[S.secret]} ».`, "Pas de crédits cette fois."), 1500);
}

function afficherFin(gagne, texte, credits) {
  $("fin-titre").textContent = gagne ? "✨ Dans les étoiles !" : "🛬 Retour au hangar";
  $("fin-texte").textContent = texte;
  $("fin-credits").textContent = credits;
  const proches = [];
  for (let r = 0; r < 12; r++) proches.push(MOTS[VOISINS[S.k * NB_VOISINS + r]]);
  $("fin-voisins").innerHTML = proches.map((m) => `<span>${m}</span>`).join("");
  $("ecran-fin").classList.remove("cache");
}


// ===================== 5. AFFICHAGE =====================

const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString("fr-FR");

const HAUTEUR_SOL = 50;   // px (doit correspondre au CSS de #sol)
const MARGE_HAUT = 70;    // px laissés en haut du ciel

// Altitude (m) → position en pixels depuis le bas du ciel
function yPour(altitude) {
  const h = $("ciel").clientHeight;
  return HAUTEUR_SOL - 6 + (altitude / ALTITUDE_MAX) * (h - HAUTEUR_SOL - MARGE_HAUT);
}

let minuteurInclinaison = null;
let altitudeAffichee = 0;

function placerAvion(altitude, instantane = false) {
  const avion = $("avion");
  const avant = altitudeAffichee;
  avion.style.transition = instantane ? "none" : "";
  avion.style.bottom = `${yPour(altitude)}px`;

  // Inclinaison du nez selon que l'on monte ou descend
  avion.classList.remove("monte", "descend");
  if (!instantane && altitude !== avant) avion.classList.add(altitude > avant ? "monte" : "descend");
  clearTimeout(minuteurInclinaison);
  minuteurInclinaison = setTimeout(() => avion.classList.remove("monte", "descend"), 1500);

  // Compteur d'altitude qui défile
  animerCompteur(avant, altitude, instantane ? 0 : 1700);
  altitudeAffichee = altitude;
  $("ciel").classList.toggle("au-sol", altitude === 0);
}

function animerCompteur(de, a, duree) {
  const debut = performance.now();
  const etape = (t) => {
    const p = duree ? Math.min(1, (t - debut) / duree) : 1;
    const doux = 1 - Math.pow(1 - p, 3);
    $("altitude-nombre").textContent = fmt(Math.round(de + (a - de) * doux));
    if (p < 1) requestAnimationFrame(etape);
  };
  requestAnimationFrame(etape);
}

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

function majTout() {
  majCarnet();
  majTrajet();
  majRecord();
  const nb = S.essais.length;
  $("essais").textContent = `${nb} essai${nb > 1 ? "s" : ""}`;
  $("gain").textContent = S.fini ? "" : `Gain si tu trouves : 💰 ${gainActuel()}`;
  const indicesRestants = RANGS_INDICES.length - S.indices;
  $("btn-indice").textContent = `💡 Indice (−${COUT_INDICE}) · ${indicesRestants}`;
  $("btn-indice").disabled = S.fini || indicesRestants === 0;
  $("btn-abandon").disabled = S.fini;
  $("saisie").disabled = S.fini;
}

function majRecord() {
  const m = $("marque-record");
  m.classList.toggle("visible", S.record > 0);
  m.style.bottom = `${yPour(S.record)}px`;
}

// Le carnet : les mots triés du plus haut au plus bas, le dernier mot mis en évidence
function majCarnet() {
  const liste = $("liste");
  if (!S.essais.length) { liste.innerHTML = `<div class="vide">Aucun mot pour l'instant.</div>`; return; }
  const dernier = S.essais[S.essais.length - 1];
  const tries = S.essais.map((e, i) => ({ ...e, num: i + 1 })).sort((a, b) => b.altitude - a.altitude);
  liste.innerHTML = "";
  for (const e of [dernier && { ...dernier, num: S.essais.length, enTete: true }, ...tries]) {
    const ligne = document.createElement("div");
    ligne.className = "ligne" + (e.enTete ? " derniere" : "") + (e.altitude === 0 ? " au-sol" : "");
    const pourcent = (e.altitude / ALTITUDE_MAX) * 100;
    const detail = e.rang === 0 ? "🎯" : e.rang === null ? "au sol" : `${fmt(e.altitude)} m`;
    ligne.innerHTML = `
      <span class="num">${e.indice ? "💡" : "#" + e.num}</span>
      <span class="mot"></span>
      <div class="barre"><div style="width:${pourcent}%"></div></div>
      <span class="alt">${detail}</span>`;
    ligne.querySelector(".mot").textContent = e.mot + (e.rang && e.rang <= 10 ? " 🔥" : "");
    if (e.rang) ligne.title = `${e.rang}e mot le plus proche`;
    liste.appendChild(ligne);
  }
}

// Le trajet de l'avion dans le ciel : un point par essai, espacés vers la gauche
function majTrajet() {
  const largeur = $("ciel").clientWidth;
  const h = $("ciel").clientHeight;
  const xAvion = largeur * 0.58 - 55;
  const ecart = 46;
  const points = [];
  const groupe = $("points-trajet");
  groupe.innerHTML = "";
  const nb = S.essais.length;
  S.essais.forEach((e, i) => {
    const x = xAvion - (nb - 1 - i) * ecart;
    if (x < 60) return; // trop à gauche : on ne l'affiche plus
    const y = h - yPour(e.altitude) - 30; // ~ milieu de l'avion
    points.push(`${x},${y}`);
    if (i === nb - 1) return; // le dernier point est caché sous l'avion
    const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    c.setAttribute("cx", x); c.setAttribute("cy", y); c.setAttribute("r", 5);
    c.setAttribute("class", "point-trajet" + (e.indice ? " indice" : ""));
    groupe.appendChild(c);
    if (i >= nb - 5) { // étiquettes pour les 4 derniers mots seulement
      const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
      t.setAttribute("x", x); t.setAttribute("y", y - 10); t.setAttribute("text-anchor", "middle");
      t.setAttribute("class", "etiquette-trajet");
      t.textContent = e.mot;
      groupe.appendChild(t);
    }
  });
  $("ligne-trajet").setAttribute("points", points.join(" "));
}

function majCredits(anim = false) {
  $("credits").textContent = `💰 ${Plateforme.credits()}`;
  if (anim) { $("credits").classList.remove("bump"); void $("credits").offsetWidth; $("credits").classList.add("bump"); }
}

// Décor : étoiles, nuages, graduations de l'altimètre
function creerDecor() {
  for (let i = 0; i < 40; i++) {
    const e = document.createElement("div");
    e.className = "etoile";
    e.style.left = `${Math.random() * 100}%`;
    e.style.top = `${Math.random() * 100}%`;
    e.style.animationDelay = `${-Math.random() * 3}s`;
    $("etoiles").appendChild(e);
  }
  for (let i = 0; i < 12; i++) {
    const n = document.createElement("div");
    const loin = i % 3 === 0;
    n.className = "nuage" + (loin ? " loin" : "");
    n.style.bottom = `${15 + Math.random() * 65}%`;
    const duree = loin ? 40 + Math.random() * 20 : 14 + Math.random() * 12;
    n.style.animationDuration = `${duree}s`;
    n.style.animationDelay = `${-Math.random() * duree}s`;
    $("nuages").appendChild(n);
  }
  majAltimetre();
}

function majAltimetre() {
  const a = $("altimetre");
  a.innerHTML = "";
  for (let alt = 0; alt <= ALTITUDE_MAX; alt += 2000) {
    if (alt === 0) continue;
    const g = document.createElement("div");
    g.className = "graduation";
    g.style.bottom = `${yPour(alt) + 20}px`;
    g.textContent = `${fmt(alt)} m`;
    a.appendChild(g);
  }
}

window.addEventListener("resize", () => {
  if (!S) return;
  majAltimetre();
  placerAvion(S.altitude, true);
  majRecord();
  majTrajet();
});


// ===================== 6. SONS + DÉMARRAGE =====================

const Son = {
  ctx: null, muet: false,
  init() { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); },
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
  decollage() { this.note(110, 330, 1.2, "sawtooth", 0.06); this.note(220, 660, 1.2, "sine", 0.08); },
  montee()    { this.note(400, 800, 0.35); },
  descente()  { this.note(500, 200, 0.5, "triangle", 0.12); },
  record()    { [784, 988, 1319].forEach((f, i) => this.note(f, f, 0.25, "triangle", 0.12, 0.15 + i * 0.1)); },
  erreur()    { this.note(180, 120, 0.2, "square", 0.06); },
  victoire()  { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.note(f, f * 1.01, 0.4, "triangle", 0.15, i * 0.12)); },
};

$("formulaire").onsubmit = (ev) => { ev.preventDefault(); Son.init(); proposer($("saisie").value); };
$("btn-indice").onclick = () => { Son.init(); donnerIndice(); };
$("btn-abandon").onclick = abandonner;
$("btn-rejouer").onclick = () => { nouvellePartie(); };
$("btn-son").onclick = () => { Son.muet = !Son.muet; $("btn-son").textContent = Son.muet ? "🔇" : "🔊"; };
$("btn-jouer").onclick = () => {
  Son.init();
  $("ecran-titre").classList.add("cache");
  $("saisie").focus();
};

// Liens avec la plateforme
Plateforme.appliquerCosmetiques();
$("pilote").textContent = `· Pilote ${Plateforme.titre()}`;
majCredits();

creerDecor();
nouvellePartie();

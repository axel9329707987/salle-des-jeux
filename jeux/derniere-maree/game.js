// =====================================================================
//  LA DERNIÈRE MARÉE — un duel au tromblon au fond de l'océan
// =====================================================================
//  Le fichier est découpé en parties :
//   1. RÉGLAGES      → les valeurs faciles à modifier (PV, objets…)
//   2. SONS          → bruitages fabriqués par le navigateur (Web Audio)
//   3. OUTILS        → petites fonctions utiles
//   4. ÉTAT DU JEU   → toutes les infos de la partie en cours
//   5. RÈGLES        → recharger, tirer, utiliser un objet, fin de marée
//   6. CAPITAINE (IA)→ comment l'adversaire décide quoi faire
//   7. AFFICHAGE     → mettre l'écran à jour
//   8. DÉMARRAGE     → boutons et lancement
// =====================================================================


// ===================== 1. RÉGLAGES =====================

// Chaque "marée" (manche) : points de vie de départ et nombre d'objets
// donnés à chacun à chaque fois que le tromblon est rechargé.
const MAREES = [
  { pv: 3, objets: 1 },
  { pv: 4, objets: 2 },
  { pv: 5, objets: 3 },
];

// Jetons de la plateforme gagnés pour chaque marée remportée (1re, 2e, 3e)
const GAINS_MAREE = [20, 30, 50];
const BONUS_VICTOIRE = 60; // en plus, si tu gagnes les 3 marées

const MAX_OBJETS = 8;      // nombre max d'objets qu'on peut garder
const CHARGES_MIN = 2;      // nombre de charges min dans le tromblon
const CHARGES_MAX = 8;      // nombre de charges max

// La liste des objets. Pour en ajouter un : ajoute une ligne ici,
// puis un "case" dans la fonction effetObjet() plus bas.
const OBJETS = {
  longuevue:  { nom: "Longue-vue",        icone: "🔭", desc: "Regarde si la charge actuelle est une braise ou de la fumée." },
  rhum:       { nom: "Rhum",              icone: "🍶", desc: "Regagne 1 lanterne de vie." },
  filet:      { nom: "Filet",             icone: "🕸️", desc: "L'adversaire est empêtré et passe son prochain tour." },
  poudre:     { nom: "Poudre noire",      icone: "💥", desc: "Le prochain tir fait 2 dégâts au lieu de 1." },
  soufflet:   { nom: "Soufflet",          icone: "🌬️", desc: "Éjecte la charge actuelle sans tirer (tout le monde la voit)." },
  boussole:   { nom: "Boussole folle",    icone: "🧭", desc: "Inverse la charge actuelle : braise ↔ fumée." },
  perle:      { nom: "Perle noire",       icone: "⚫", desc: "Révèle une charge au hasard plus loin dans le tromblon." },
  coquillage: { nom: "Coquillage maudit", icone: "🐚", desc: "Pile ou face : +2 lanternes… ou −1 lanterne. Attention, ça peut tuer !" },
};
const LISTE_OBJETS = Object.keys(OBJETS);


// ===================== 2. SONS =====================
// Aucun fichier audio : tous les sons sont créés par le code.

const Son = {
  ctx: null,
  maitre: null,
  muet: false,

  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.maitre = this.ctx.createGain();
    this.maitre.gain.value = 0.6;
    this.maitre.connect(this.ctx.destination);
    this.ambiance();
  },

  // Fabrique un "buffer" de bruit blanc (comme le grésillement d'une radio)
  bruit(duree) {
    const taille = Math.floor(this.ctx.sampleRate * duree);
    const buffer = this.ctx.createBuffer(1, taille, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < taille; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  },

  // Bruit sourd de l'océan, en boucle
  ambiance() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.bruit(3);
    src.loop = true;
    const filtre = this.ctx.createBiquadFilter();
    filtre.type = "lowpass";
    filtre.frequency.value = 350;
    const volume = this.ctx.createGain();
    volume.gain.value = 0.06;
    // Un "LFO" fait monter et descendre le volume lentement → effet de vagues
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.12;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.04;
    lfo.connect(lfoGain).connect(volume.gain);
    src.connect(filtre).connect(volume).connect(this.maitre);
    src.start();
    lfo.start();
  },

  // Une note simple (type d'onde, fréquence de départ → d'arrivée, durée, volume)
  note(type, f1, f2, duree, vol = 0.3, delai = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delai;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, t);
    osc.frequency.exponentialRampToValueAtTime(f2, t + duree);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    osc.connect(g).connect(this.maitre);
    osc.start(t);
    osc.stop(t + duree + 0.05);
  },

  boom() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.bruit(1);
    const filtre = this.ctx.createBiquadFilter();
    filtre.type = "lowpass";
    filtre.frequency.setValueAtTime(2000, t);
    filtre.frequency.exponentialRampToValueAtTime(80, t + 0.8);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    src.connect(filtre).connect(g).connect(this.maitre);
    src.start(t);
    this.note("sine", 140, 35, 0.6, 0.9);
  },

  clic()      { this.note("square", 1100, 700, 0.05, 0.2); this.note("sine", 300, 200, 0.4, 0.05, 0.05); },
  objet()     { this.note("sine", 420, 900, 0.18, 0.25); },
  soin()      { this.note("sine", 500, 1000, 0.3, 0.2); this.note("sine", 750, 1500, 0.3, 0.15, 0.12); },
  rate()      { this.note("sawtooth", 300, 90, 0.5, 0.15); },
  charger(n)  { for (let i = 0; i < n; i++) this.note("triangle", 260, 180, 0.08, 0.3, i * 0.18); },
  victoire()  { [523, 659, 784, 1047].forEach((f, i) => this.note("triangle", f, f, 0.35, 0.25, i * 0.18)); },
  defaite()   { [392, 330, 262, 196].forEach((f, i) => this.note("sawtooth", f, f * 0.98, 0.45, 0.15, i * 0.25)); },

  basculer() {
    this.muet = !this.muet;
    if (this.maitre) this.maitre.gain.value = this.muet ? 0 : 0.6;
    return this.muet;
  },
};


// ===================== 3. OUTILS =====================

const $ = (id) => document.getElementById(id);
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
const hasard = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min; // entier entre min et max inclus
const autre = (qui) => (qui === "joueur" ? "capitaine" : "joueur");

// Hasard de la partie : dépend de la graine, de la marée, du sujet et du nombre de fois.
// Même graine et mêmes choix = même partie (c'est ce qui permet les défis, voir defi.js).
function suiteHasard(sujet) {
  const cle = `${S.maree}:${sujet}`;
  S.tirages[cle] = (S.tirages[cle] || 0) + 1;
  return hasardAGraine(`${S.graine}:${cle}:${S.tirages[cle]}`);
}
const entre = (alea, min, max) => Math.floor(alea() * (max - min + 1)) + min;

// Mélange un tableau (algorithme de Fisher-Yates)
function melanger(t, alea) {
  for (let i = t.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [t[i], t[j]] = [t[j], t[i]];
  }
  return t;
}

// Rejoue une animation CSS sur un élément (on retire la classe puis on la remet)
function rejouerAnim(el, classe) {
  el.classList.remove(classe);
  void el.offsetWidth; // petite astuce pour forcer le navigateur à "oublier" l'animation
  el.classList.add(classe);
  clearTimeout(el._minuteur);
  el._minuteur = setTimeout(() => el.classList.remove(classe), 900); // on l'enlève après l'animation
}

function journal(message) {
  S.journal.unshift(message);
  S.journal = S.journal.slice(0, 6); // on garde les 6 derniers messages
  majJournal();
}

async function bandeau(titre, sous = "") {
  $("bandeau-titre").textContent = titre;
  $("bandeau-sous").textContent = sous;
  $("bandeau").classList.add("visible");
  await attendre(1900);
  $("bandeau").classList.remove("visible");
  await attendre(500);
}


// ===================== 4. ÉTAT DU JEU =====================
// "S" contient TOUT ce qui décrit la partie. Si tu veux comprendre le jeu,
// commence par lire ces lignes.

let S = null;

function nouvelEtat() {
  return {
    maree: 0,                 // numéro de la marée (0, 1, 2)
    pvMax: 3,
    pv: { joueur: 3, capitaine: 3 },
    objets: { joueur: [], capitaine: [] },
    chargeur: [],             // true = braise, false = fumée. chargeur[0] = la charge actuelle
    connuJoueur: [],          // ce que TU sais de chaque charge : null (inconnu), true ou false
    connuCapitaine: [],       // ce que le Capitaine sait
    filet: { joueur: false, capitaine: false }, // empêtré = passe son prochain tour
    poudre: false,            // le prochain tir fait 2 dégâts
    tour: "joueur",           // à qui de jouer
    occupe: true,             // true pendant les animations (boutons bloqués)
    fini: false,              // marée terminée
    apercu: null,             // composition affichée pendant le rechargement
    iaActive: false,
    creditsPartie: 0,         // jetons gagnés pendant cette partie
    journal: [],
    score: 0,
    tirs: 0,                  // tes tirs pendant cette marée
    graine: "", tirages: {},  // le hasard de la partie
    rival: null, essai: 1, compte: true, // défi par lien (compte = false : ne rapporte rien)
  };
}


// ===================== 5. RÈGLES =====================

async function nouvellePartie(defi = false) {
  S = Object.assign(nouvelEtat(), Defi.preparer(defi));
  $("rival").textContent = S.rival ? `${S.rival.nom} : ${Defi.fmt(S.rival.score)} points` : "";
  journal("Le Capitaine Noyé pose le tromblon sur la table. « Jouons, voyageur. »");
  await demarrerMaree();
}

async function demarrerMaree() {
  const m = MAREES[S.maree];
  S.pvMax = m.pv;
  S.pv = { joueur: m.pv, capitaine: m.pv };
  S.objets = { joueur: [], capitaine: [] };
  S.filet = { joueur: false, capitaine: false };
  S.poudre = false;
  S.tirs = 0;
  S.fini = false;
  S.occupe = true;
  majUI();
  await bandeau(`Marée ${S.maree + 1}`, `${m.pv} lanternes de vie chacun${S.compte ? ` · 💰 ${GAINS_MAREE[S.maree]} jetons en jeu` : ""}`);
  await recharger();
}

// Remplit le tromblon avec un mélange caché de braises et de fumée
async function recharger() {
  S.occupe = true;
  const alea = suiteHasard("charge");
  const total = entre(alea, CHARGES_MIN, CHARGES_MAX);
  const braises = entre(alea, 1, total - 1); // au moins 1 braise et 1 fumée
  const fumees = total - braises;

  const charges = [];
  for (let i = 0; i < total; i++) charges.push(i < braises);
  S.chargeur = melanger(charges, alea);
  S.connuJoueur = S.chargeur.map(() => null);
  S.connuCapitaine = S.chargeur.map(() => null);
  S.filet = { joueur: false, capitaine: false };
  S.poudre = false;

  donnerObjets("joueur");
  donnerObjets("capitaine");

  // On montre la composition (dans l'ordre trié, donc sans révéler l'ordre réel !)
  S.apercu = { braises, fumees };
  journal(`Le tromblon est chargé : ${braises} braise${braises > 1 ? "s" : ""} et ${fumees} fumée${fumees > 1 ? "s" : ""}.`);
  Son.charger(total);
  majUI();
  await attendre(2600);
  S.apercu = null;

  S.tour = "joueur"; // après chaque rechargement, c'est toi qui commences
  S.occupe = false;
  majUI();
}

function donnerObjets(qui) {
  const nb = MAREES[S.maree].objets;
  const alea = suiteHasard("objets-" + qui);
  for (let i = 0; i < nb; i++) {
    if (S.objets[qui].length >= MAX_OBJETS) break;
    const id = LISTE_OBJETS[entre(alea, 0, LISTE_OBJETS.length - 1)];
    S.objets[qui].push(id);
  }
}

// Un tir ! tireur et cible valent "joueur" ou "capitaine"
async function tirer(tireur, cible) {
  S.occupe = true;
  if (tireur === "joueur") S.tirs++;
  majUI();

  // 1) On vise (le tromblon tourne)
  const tromblon = $("tromblon");
  tromblon.classList.add(cible === "capitaine" ? "vise-capitaine" : "vise-joueur");
  await attendre(800);

  // 2) On retire la charge actuelle
  const braise = S.chargeur.shift();
  S.connuJoueur.shift();
  S.connuCapitaine.shift();
  const degats = S.poudre ? 2 : 1;
  S.poudre = false;

  // 3) Résultat
  if (braise) {
    Son.boom();
    rejouerAnim($("flamme"), "boum");
    S.pv[cible] = Math.max(0, S.pv[cible] - degats);
    if (cible === "joueur") {
      rejouerAnim($("flash"), "actif");
      rejouerAnim(document.body, "tremble");
    } else {
      rejouerAnim($("capitaine"), "touche");
    }
    journal(messageTir(tireur, cible, true, degats));
  } else {
    Son.clic();
    journal(messageTir(tireur, cible, false, degats));
  }
  majUI(cible);
  await attendre(1200);
  tromblon.classList.remove("vise-capitaine", "vise-joueur");
  await attendre(400);

  // 4) Quelqu'un est mort ?
  if (S.pv[cible] <= 0) {
    await finMaree(cible === "capitaine");
    return;
  }

  // 5) Qui joue ensuite ?
  //    Fumée sur soi-même → on rejoue. Sinon → c'est à l'autre.
  let prochain = !braise && tireur === cible ? tireur : autre(tireur);
  if (prochain !== tireur && S.filet[prochain]) {
    S.filet[prochain] = false;
    journal(prochain === "joueur"
      ? "Tu es empêtré dans le filet… tu passes ton tour !"
      : "Le Capitaine se débat dans le filet et passe son tour !");
    prochain = tireur;
  }

  // 6) Tromblon vide → on recharge
  if (S.chargeur.length === 0) {
    await attendre(500);
    await recharger();
  } else {
    S.tour = prochain;
    S.occupe = false;
    majUI();
  }

  if (S.tour === "capitaine") tourCapitaine();
}

function messageTir(tireur, cible, braise, degats) {
  const d = degats > 1 ? ` (${degats} dégâts, merci la poudre !)` : "";
  if (tireur === "joueur" && cible === "capitaine")
    return braise ? `BOUM ! Une braise en plein dans le Capitaine${d} !` : "Clic… Ce n'était que de la fumée. Le Capitaine ricane.";
  if (tireur === "joueur" && cible === "joueur")
    return braise ? `BOUM ! Tu te tires dessus… c'était une braise${d} !` : "Clic. De la fumée ! Tu rejoues.";
  if (tireur === "capitaine" && cible === "joueur")
    return braise ? `BOUM ! Le Capitaine te tire dessus : braise${d} !` : "Clic… Le Capitaine te visait, mais ce n'était que de la fumée.";
  return braise ? `BOUM ! Le Capitaine se tire dessus… braise${d} !` : "Clic. Le Capitaine se tire dessus : fumée. Il rejoue.";
}

// Vérifie si un objet peut être utilisé maintenant. Renvoie un message d'erreur, ou null si c'est bon.
function objetImpossible(qui, id) {
  if (id === "rhum" && S.pv[qui] >= S.pvMax) return "Tu as déjà toutes tes lanternes.";
  if (id === "filet" && S.filet[autre(qui)]) return "L'adversaire est déjà empêtré.";
  if (id === "poudre" && S.poudre) return "La poudre noire est déjà versée.";
  return null;
}

async function utiliserObjet(qui, index) {
  const id = S.objets[qui][index];
  const erreur = objetImpossible(qui, id);
  if (erreur) {
    if (qui === "joueur") { Son.rate(); $("info-objet").textContent = erreur; }
    return;
  }

  S.objets[qui].splice(index, 1); // on retire l'objet de l'inventaire
  S.occupe = true;
  effetObjet(qui, id);
  majUI(qui);
  await attendre(1000);

  // Le coquillage peut tuer !
  if (S.pv[qui] <= 0) {
    await finMaree(qui === "capitaine");
    return;
  }
  // Le soufflet a peut-être vidé le tromblon
  if (S.chargeur.length === 0) {
    await recharger();
    return;
  }
  S.occupe = false;
  majUI();
}

// Ce que fait chaque objet
function effetObjet(qui, id) {
  const moi = qui === "joueur";
  const adv = autre(qui);
  Son.objet();

  switch (id) {
    case "longuevue": {
      const c = S.chargeur[0];
      if (moi) {
        S.connuJoueur[0] = c;
        journal(`🔭 Tu regardes dans la longue-vue : la charge actuelle est ${c ? "une BRAISE" : "de la FUMÉE"}.`);
      } else {
        S.connuCapitaine[0] = c;
        journal("🔭 Le Capitaine scrute le tromblon avec sa longue-vue… et ne dit rien.");
      }
      break;
    }
    case "rhum":
      S.pv[qui] = Math.min(S.pvMax, S.pv[qui] + 1);
      Son.soin();
      journal(moi ? "🍶 Une gorgée de rhum : +1 lanterne." : "🍶 Le Capitaine boit une gorgée de rhum : +1 lanterne.");
      break;

    case "filet":
      S.filet[adv] = true;
      journal(moi ? "🕸️ Tu lances un filet sur le Capitaine : il passera son prochain tour." : "🕸️ Le Capitaine te jette un filet : tu passeras ton prochain tour.");
      break;

    case "poudre":
      S.poudre = true;
      journal(moi ? "💥 Tu verses de la poudre noire : le prochain tir fera 2 dégâts." : "💥 Le Capitaine verse de la poudre noire dans le tromblon…");
      break;

    case "soufflet": {
      const c = S.chargeur.shift();
      S.connuJoueur.shift();
      S.connuCapitaine.shift();
      journal(`🌬️ ${moi ? "Tu souffles" : "Le Capitaine souffle"} la charge hors du tromblon : c'était ${c ? "une braise" : "de la fumée"}.`);
      break;
    }
    case "boussole":
      S.chargeur[0] = !S.chargeur[0];
      // Ceux qui connaissaient la charge savent qu'elle s'est inversée
      if (S.connuJoueur[0] !== null) S.connuJoueur[0] = !S.connuJoueur[0];
      if (S.connuCapitaine[0] !== null) S.connuCapitaine[0] = !S.connuCapitaine[0];
      journal(moi ? "🧭 La boussole s'affole : la charge actuelle est inversée !" : "🧭 Le Capitaine fait tourner une boussole folle… la charge actuelle est inversée !");
      break;

    case "perle": {
      const n = S.chargeur.length;
      const i = n > 1 ? entre(suiteHasard("perle-" + qui), 1, n - 1) : 0; // une charge "plus loin" si possible
      const c = S.chargeur[i];
      if (moi) {
        S.connuJoueur[i] = c;
        journal(`⚫ La perle murmure : la charge n°${i + 1} est ${c ? "une BRAISE" : "de la FUMÉE"}.`);
      } else {
        S.connuCapitaine[i] = c;
        journal("⚫ Le Capitaine porte une perle noire à son oreille…");
      }
      break;
    }
    case "coquillage":
      if (suiteHasard("coquillage-" + qui)() < 0.5) {
        S.pv[qui] = Math.min(S.pvMax, S.pv[qui] + 2);
        Son.soin();
        journal(moi ? "🐚 Le coquillage chante : +2 lanternes !" : "🐚 Le coquillage chante pour le Capitaine : +2 lanternes.");
      } else {
        S.pv[qui] -= 1;
        Son.rate();
        if (moi) { rejouerAnim($("flash"), "actif"); rejouerAnim(document.body, "tremble"); }
        else rejouerAnim($("capitaine"), "touche");
        journal(moi ? "🐚 Le coquillage hurle : −1 lanterne !" : "🐚 Le coquillage hurle au visage du Capitaine : −1 lanterne !");
      }
      break;
  }
}

async function finMaree(joueurGagne) {
  S.fini = true;
  S.occupe = true;
  S.score += Defi.scoreMaree(S, joueurGagne);
  majUI();
  await attendre(1000);

  if (!joueurGagne) {
    Son.defaite();
    afficherFin(false);
    return;
  }

  // Marée gagnée → jetons pour la plateforme !
  const gain = GAINS_MAREE[S.maree];
  gagnerCredits(gain);
  journal(S.compte ? `💰 Marée remportée : +${gain} jetons !` : "Marée remportée !");
  if (S.compte) Plateforme.signaler("maree"); // défis de la Salle des jeux

  S.maree++;
  if (S.maree >= MAREES.length) {
    gagnerCredits(BONUS_VICTOIRE);
    Son.victoire();
    afficherFin(true);
    return;
  }
  Son.victoire();
  journal("Le Capitaine s'effondre… puis se reforme dans un nuage d'écume.");
  await demarrerMaree();
}

function gagnerCredits(n) {
  if (!S.compte) return; // défi déjà joué
  Plateforme.ajouterCredits(n);
  S.creditsPartie += n;
  majCredits(true);
}

function majCredits(anim = false) {
  $("credits").textContent = `💰 ${Plateforme.credits()}`;
  if (anim) rejouerAnim($("credits"), "bump");
}

function afficherFin(victoire) {
  Plateforme.enregistrerPartie(victoire && S.compte);
  Defi.finir();
  $("fin-credits").textContent = S.creditsPartie > 0
    ? `💰 +${S.creditsPartie} jetons gagnés${victoire ? ` (dont ${BONUS_VICTOIRE} de bonus de victoire)` : ""} !`
    : !S.compte ? "Défi déjà joué : pas de jetons cette fois."
    : "Aucun jeton gagné cette fois… gagne au moins une marée !";
  $("fin-titre").textContent = victoire ? "Tu remontes à la surface !" : "Englouti…";
  $("fin-texte").textContent = victoire
    ? "Le Capitaine Noyé incline son tricorne. « Bien joué, voyageur. La mer te rend ta liberté. »"
    : `Tes lanternes s'éteignent une à une à la marée ${S.maree + 1}. Le Capitaine ajoute ton nom à son registre…`;
  $("ecran-fin").classList.remove("cache");
}


// ===================== 6. LE CAPITAINE (IA) =====================

async function tourCapitaine() {
  if (S.iaActive) return; // évite de lancer deux fois l'IA
  S.iaActive = true;
  const partie = S;       // si une nouvelle partie démarre, on s'arrête

  while (S === partie && S.tour === "capitaine" && !S.fini) {
    $("capitaine").classList.add("reflechit");
    majUI();
    await attendre(1100);
    $("capitaine").classList.remove("reflechit");
    if (S !== partie || S.fini || S.tour !== "capitaine") break;

    const action = choisirAction();
    if (action.type === "objet") {
      await utiliserObjet("capitaine", action.index);
    } else {
      await tirer("capitaine", action.cible);
    }
  }
  partie.iaActive = false;
}

// Le "cerveau" du Capitaine : il regarde la situation et choisit
function choisirAction() {
  const inv = S.objets.capitaine;
  const a = (id) => (objetImpossible("capitaine", id) ? -1 : inv.indexOf(id));
  const objet = (index) => ({ type: "objet", index });

  const total = S.chargeur.length;
  const braises = S.chargeur.filter((c) => c).length; // tout le monde connaît la composition
  const connu = S.connuCapitaine[0];
  // Probabilité que la charge actuelle soit une braise
  const p = connu === null ? braises / total : connu ? 1 : 0;
  const manque = S.pvMax - S.pv.capitaine;

  if (manque >= 1 && a("rhum") >= 0) return objet(a("rhum"));
  if (manque >= 2 && S.pv.capitaine >= 2 && a("coquillage") >= 0) return objet(a("coquillage"));
  if (p > 0 && p < 1 && a("longuevue") >= 0) return objet(a("longuevue"));
  if (p === 0 && a("boussole") >= 0) return objet(a("boussole"));       // fumée → braise !
  if (p > 0 && p < 1 && Math.abs(p - 0.5) < 0.2 && a("soufflet") >= 0) return objet(a("soufflet"));
  if (total >= 3 && a("perle") >= 0) return objet(a("perle"));
  if (p >= 0.5 && total > 1 && a("filet") >= 0) return objet(a("filet"));
  if (p === 1 && a("poudre") >= 0) return objet(a("poudre"));

  // Décision de tir
  let cible;
  if (p > 0.5) cible = "joueur";
  else if (p < 0.5) cible = "capitaine";
  else cible = suiteHasard("doute")() < 0.5 ? "joueur" : "capitaine";
  return { type: "tir", cible };
}


// ===================== 7. AFFICHAGE =====================

function peutJouer() {
  return S && S.tour === "joueur" && !S.occupe && !S.fini;
}

// "touche" = qui vient de perdre/gagner des PV (pour l'animation)
function majUI(touche = null) {
  $("maree").textContent = `Marée ${Math.min(S.maree + 1, MAREES.length)} / ${MAREES.length}`;
  afficherPV("joueur", touche === "joueur");
  afficherPV("capitaine", touche === "capitaine");
  afficherObjets();
  afficherEtats();
  afficherChargeur();

  const jouable = peutJouer();
  $("btn-tirer-capitaine").disabled = !jouable;
  $("btn-tirer-moi").disabled = !jouable;

  let texte = "";
  if (S.apercu) texte = "Le Capitaine charge le tromblon…";
  else if (S.fini) texte = "";
  else if (S.tour === "joueur") texte = S.occupe ? "…" : "À toi de jouer.";
  else texte = "Le Capitaine réfléchit…";
  $("etat-tour").textContent = texte;
}

function afficherPV(qui, anim) {
  const el = $(qui === "joueur" ? "pv-joueur" : "pv-capitaine");
  const ancien = el.querySelectorAll(".lanterne.allumee").length;
  el.innerHTML = "";
  for (let i = 0; i < S.pvMax; i++) {
    const l = document.createElement("div");
    l.className = "lanterne";
    if (i < S.pv[qui]) l.classList.add("allumee");
    else if (anim && i < ancien) l.classList.add("eteinte-anim"); // celle qui vient de s'éteindre
    el.appendChild(l);
  }
}

function afficherObjets() {
  // Objets du Capitaine (visibles mais pas cliquables)
  const zc = $("objets-capitaine");
  zc.innerHTML = "";
  S.objets.capitaine.forEach((id) => {
    const s = document.createElement("span");
    s.className = "objet";
    s.textContent = OBJETS[id].icone;
    s.title = `${OBJETS[id].nom} — ${OBJETS[id].desc}`;
    zc.appendChild(s);
  });

  // Tes objets (des boutons)
  const zj = $("objets-joueur");
  zj.innerHTML = "";
  S.objets.joueur.forEach((id, index) => {
    const b = document.createElement("button");
    b.className = "objet";
    b.textContent = OBJETS[id].icone;
    b.title = `${OBJETS[id].nom} — ${OBJETS[id].desc}`;
    b.disabled = !peutJouer();
    b.onmouseenter = () => ($("info-objet").textContent = `${OBJETS[id].nom} : ${OBJETS[id].desc}`);
    b.onclick = () => { if (peutJouer()) utiliserObjet("joueur", index); };
    zj.appendChild(b);
  });
}

function afficherEtats() {
  for (const qui of ["joueur", "capitaine"]) {
    const el = $(qui === "joueur" ? "etats-joueur" : "etats-capitaine");
    el.innerHTML = "";
    if (S.filet[qui]) el.innerHTML += `<span class="badge">🕸️ Empêtré</span>`;
  }
  if (S.poudre && !S.fini) {
    const el = $(S.tour === "joueur" ? "etats-joueur" : "etats-capitaine");
    el.innerHTML += `<span class="badge">💥 Poudre : 2 dégâts</span>`;
  }
}

function afficherChargeur() {
  const el = $("chargeur");
  el.innerHTML = "";
  if (S.apercu) {
    // Pendant le rechargement : on montre braises puis fumées (ordre trié)
    const liste = [...Array(S.apercu.braises).fill(true), ...Array(S.apercu.fumees).fill(false)];
    liste.forEach((c, i) => {
      const d = document.createElement("div");
      d.className = "charge apercu " + (c ? "braise" : "fumee");
      d.style.animationDelay = `${i * 0.18}s`;
      el.appendChild(d);
    });
    return;
  }
  // Sinon : charges cachées, sauf celles que tu connais
  S.chargeur.forEach((_, i) => {
    const d = document.createElement("div");
    const k = S.connuJoueur[i];
    d.className = "charge " + (k === null ? "inconnue" : k ? "braise" : "fumee");
    if (i === 0) { d.classList.add("actuelle"); d.title = "Charge actuelle"; }
    el.appendChild(d);
  });
}

function majJournal() {
  $("journal").innerHTML = S.journal.map((m) => `<p>${m}</p>`).join("");
}

function creerBulles() {
  const conteneur = $("bulles");
  for (let i = 0; i < 18; i++) {
    const b = document.createElement("div");
    b.className = "bulle";
    const taille = hasard(4, 16);
    b.style.width = b.style.height = `${taille}px`;
    b.style.left = `${hasard(0, 100)}%`;
    b.style.animationDuration = `${hasard(8, 20)}s`;
    b.style.animationDelay = `-${hasard(0, 20)}s`;
    conteneur.appendChild(b);
  }
}


// ===================== 8. DÉMARRAGE =====================

$("btn-tirer-capitaine").onclick = () => { if (peutJouer()) tirer("joueur", "capitaine"); };
$("btn-tirer-moi").onclick = () => { if (peutJouer()) tirer("joueur", "joueur"); };

$("btn-son").onclick = () => {
  const muet = Son.basculer();
  $("btn-son").textContent = muet ? "🔇" : "🔊";
};

$("btn-jouer").onclick = () => {
  Son.init(); // le son ne peut démarrer qu'après un clic (règle des navigateurs)
  $("ecran-titre").classList.add("cache");
  nouvellePartie();
};

$("btn-rejouer").onclick = () => {
  $("ecran-fin").classList.add("cache");
  nouvellePartie();
};

// Liens avec la plateforme : skins équipés, titre et jetons
Plateforme.appliquerCosmetiques();
$("nom-joueur").textContent = `Toi · ${Plateforme.titre()}`;
majCredits();

creerBulles();

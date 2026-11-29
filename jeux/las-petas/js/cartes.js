// =====================================================================
//  CARTES — paquet, affichage, et évaluation des mains de poker
// =====================================================================
//  Une carte = { r: rang (2 à 14, 11 = Valet, 12 = Dame, 13 = Roi, 14 = As), c: couleur ("♠♥♦♣") }

const COULEURS = ["♠", "♥", "♦", "♣"];
const NOM_RANG = { 11: "V", 12: "D", 13: "R", 14: "A" };
const rangTexte = (r) => NOM_RANG[r] || String(r);

function nouveauPaquet(nbPaquets = 1) {
  const p = [];
  for (let n = 0; n < nbPaquets; n++)
    for (const c of COULEURS)
      for (let r = 2; r <= 14; r++) p.push({ r, c });
  return melanger(p);
}

// HTML d'une carte. cachee = dos visible. delai = pour l'animation de distribution.
// Une carte déjà affichée (carte._vue) n'est pas re-distribuée quand on redessine l'écran.
function carteHTML(carte, cachee = false, delai = 0, extra = "") {
  const rouge = carte.c === "♥" || carte.c === "♦";
  const t = rangTexte(carte.r);
  let style = `animation-delay:${delai}ms`;
  if (carte._vue && !(carte._retourner && !cachee)) style = "animation:none";
  if (carte._retourner && !cachee) { extra += " retourne"; carte._retourner = false; }
  carte._vue = true;
  return `<div class="carte ${rouge ? "rouge" : "noire"} ${cachee ? "cachee" : ""} ${extra}" style="${style}">
    <span class="coin">${t}<br>${carte.c}</span><span class="centre">${carte.c}</span><span class="coin bas">${t}<br>${carte.c}</span>
  </div>`;
}

// ===================== POKER : évaluation =====================
// Une main de 5 cartes reçoit un "score" : plus il est grand, meilleure est la main.
// Catégories : 0 Hauteur, 1 Paire, 2 Double paire, 3 Brelan, 4 Quinte, 5 Couleur, 6 Full, 7 Carré, 8 Quinte flush
const NOMS_MAINS = ["Hauteur", "Paire", "Double paire", "Brelan", "Quinte", "Couleur", "Full", "Carré", "Quinte flush"];

function score5(cartes) {
  const rangs = cartes.map((c) => c.r).sort((a, b) => b - a);
  const couleur = cartes.every((c) => c.c === cartes[0].c);
  // Quinte (attention : A-2-3-4-5, l'As compte pour 1)
  let hautQuinte = 0;
  const uniques = [...new Set(rangs)];
  if (uniques.length === 5) {
    if (uniques[0] - uniques[4] === 4) hautQuinte = uniques[0];
    else if (uniques.join() === "14,5,4,3,2") hautQuinte = 5;
  }
  // Compter les rangs identiques
  const compte = {};
  for (const r of rangs) compte[r] = (compte[r] || 0) + 1;
  const groupes = Object.entries(compte)
    .map(([r, n]) => [n, +r])
    .sort((a, b) => b[0] - a[0] || b[1] - a[1]); // par nombre puis par rang
  const ordre = groupes.map((g) => g[1]);

  let cat;
  if (hautQuinte && couleur) cat = 8;
  else if (groupes[0][0] === 4) cat = 7;
  else if (groupes[0][0] === 3 && groupes[1][0] === 2) cat = 6;
  else if (couleur) cat = 5;
  else if (hautQuinte) cat = 4;
  else if (groupes[0][0] === 3) cat = 3;
  else if (groupes[0][0] === 2 && groupes[1][0] === 2) cat = 2;
  else if (groupes[0][0] === 2) cat = 1;
  else cat = 0;

  const departage = hautQuinte && (cat === 8 || cat === 4) ? [hautQuinte] : ordre;
  // On "empile" la catégorie et les cartes de départage dans un seul nombre (base 15)
  let s = cat;
  for (let i = 0; i < 5; i++) s = s * 15 + (departage[i] || 0);
  return s;
}

const COMBINAISONS_7 = (() => { // les 21 façons de choisir 5 cartes parmi 7
  const res = [];
  for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) {
    res.push([0, 1, 2, 3, 4, 5, 6].filter((i) => i !== a && i !== b));
  }
  return res;
})();

// Meilleure main possible avec 5 à 7 cartes → { score, nom, cartes }
function meilleureMain(cartes) {
  if (cartes.length === 5) return { score: score5(cartes), cartes };
  let meilleur = null;
  const combis = cartes.length === 7 ? COMBINAISONS_7
    : [0, 1, 2, 3, 4, 5].map((x) => [0, 1, 2, 3, 4, 5].filter((i) => i !== x)); // 6 cartes
  for (const combi of combis) {
    const main = combi.map((i) => cartes[i]);
    const s = score5(main);
    if (!meilleur || s > meilleur.score) meilleur = { score: s, cartes: main };
  }
  return meilleur;
}

function nomMain(score) {
  const cat = Math.floor(score / 15 ** 5);
  const haut = Math.floor(score / 15 ** 4) % 15;
  if (cat === 8 && haut === 14) return "Quinte flush royale !!!";
  const noms = { 14: "As", 13: "Rois", 12: "Dames", 11: "Valets" };
  const singulier = { 14: "As", 13: "Roi", 12: "Dame", 11: "Valet" };
  if (cat === 1 || cat === 3 || cat === 7) return `${NOMS_MAINS[cat]} ${haut === 14 ? "d'As" : `de ${noms[haut] || haut}`}`;
  if (cat === 0) return `Hauteur ${singulier[haut] || haut}`;
  return NOMS_MAINS[cat];
}
const categorie = (score) => Math.floor(score / 15 ** 5);

// ===================== POKER : chances de gagner =====================
// Pour décider, les adversaires "imaginent" des centaines de fins de partie au hasard
// (méthode de Monte-Carlo) et comptent combien ils en gagnent.
function chancesDeGagner(maMain, board, nbAdversaires, simulations = 220) {
  const connues = new Set([...maMain, ...board].map((c) => c.r + c.c));
  const reste = [];
  for (const c of COULEURS) for (let r = 2; r <= 14; r++) if (!connues.has(r + c)) reste.push({ r, c });
  let gagne = 0;
  for (let s = 0; s < simulations; s++) {
    // tirage partiel au hasard (on mélange juste ce qu'il faut)
    const besoin = 5 - board.length + nbAdversaires * 2;
    for (let i = 0; i < besoin; i++) {
      const j = i + Math.floor(Math.random() * (reste.length - i));
      [reste[i], reste[j]] = [reste[j], reste[i]];
    }
    const boardFinal = board.concat(reste.slice(0, 5 - board.length));
    const moi = meilleureMain(maMain.concat(boardFinal)).score;
    let k = 5 - board.length, meilleurAdv = 0;
    for (let a = 0; a < nbAdversaires; a++) {
      const adv = meilleureMain([reste[k], reste[k + 1]].concat(boardFinal)).score;
      if (adv > meilleurAdv) meilleurAdv = adv;
      k += 2;
    }
    if (moi > meilleurAdv) gagne += 1;
    else if (moi === meilleurAdv) gagne += 0.5;
  }
  return gagne / simulations;
}

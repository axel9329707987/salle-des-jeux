// =====================================================================
//  ÉTAT — l'argent du joueur, ses biens, ses succès, et la sauvegarde
//  ⚠️ Ce sont des dollars DU JEU : ils n'ont aucun lien avec de l'argent réel,
//     ni avec les jetons de la Salle des jeux (qui se gagnent avec les succès et en jouant, voir compterManche).
// =====================================================================

const CLE_LAS_PETAS = "las-petas-v1"; // (le jeu s'appelait Las Pétas avant : on garde la même sauvegarde)
const ARGENT_DE_DEPART = 1000;

// ----- Succès : chacun rapporte des jetons de la Salle des jeux (une seule fois) -----
const SUCCES = [
  { id: "bj-naturel",   nom: "Casino Royale",              desc: "Faire un blackjack d'entrée (As + figure).", credits: 10 },
  { id: "bj-5cartes",   nom: "Rain Man",          desc: "Gagner une main de blackjack avec 5 cartes ou plus.", credits: 20 },
  { id: "rl-plein",     nom: "Dans le mille, Émile",   desc: "Gagner sur un numéro plein à la roulette.", credits: 25 },
  { id: "rl-zero",      nom: "Zero Dark Thirty",              desc: "Gagner sur le 0.", credits: 40 },
  { id: "pk-pot",       nom: "Dis bonjour à mon p'tit pot",              desc: "Remporter un pot au poker.", credits: 10 },
  { id: "pk-couleur",   nom: "Ocean's Eleven",              desc: "Gagner au poker avec une couleur ou mieux.", credits: 25 },
  { id: "pk-bluff",     nom: "Arrête-moi si tu peux",    desc: "Faire coucher toute la table avec une main pourrie.", credits: 20 },
  { id: "pk-elimine",   nom: "Léon",                desc: "Éliminer un adversaire au poker.", credits: 20 },
  { id: "voiture",      nom: "Fast & Fauché",           desc: "Acheter ta première voiture.", credits: 15 },
  { id: "maison",       nom: "Maman, j'ai acheté une maison",             desc: "Acheter ta première maison.", credits: 20 },
  { id: "pari-gagne",   nom: "Le monde est à toi",         desc: "Miser un de tes biens… et gagner.", credits: 40 },
  { id: "pari-perdu",   nom: "Into the Wild",       desc: "Perdre un de tes biens au casino.", credits: 10 },
  { id: "tournee",      nom: "Le Dude approuve",         desc: "Payer un verre à tous les clients du bar.", credits: 15 },
  { id: "ruine",        nom: "Titanic",             desc: "Tomber à 0 $ (bravo…).", credits: 5 },
  { id: "millionnaire", nom: "Le Loup de Lost Vegas",             desc: "Avoir 1 000 000 $ en poche.", credits: 50 },
  { id: "ile",          nom: "Bienvenue à Jurassic Park", desc: "Acheter l'île de Jurassic Park.", credits: 60 },
  { id: "rein",         nom: "Rein ne va plus",        desc: "Vendre un rein à Momo.", credits: 15 },
  { id: "deux-reins",   nom: "Dialyse Royale",         desc: "Vendre tes DEUX reins. Champion.", credits: 30 },
];

const MANCHES_PAR_PARTIE = 10;
const JETONS_PARTIE = { gagnee: 25, perdue: 10 };

// La progression a changé ailleurs (autre onglet, code importé) : on la relira
addEventListener("storage", (e) => { if (e.key === CLE_LAS_PETAS || e.key === null) { Etat.d = null; Etat.charger(); } });

const Etat = {
  d: null,

  charger() {
    if (this.d) return this.d;
    let lu = null;
    try { lu = JSON.parse(localStorage.getItem(CLE_LAS_PETAS)); } catch (e) { lu = null; }
    if (!lu || !Number.isFinite(lu.argent)) lu = {};
    const depart = {
      argent: ARGENT_DE_DEPART,
      biens: [],          // ids des maisons et voitures possédées
      succes: {},         // id → date
      bonus: {},          // effets du bar en cours (porte-bonheur, remise, œil de lynx…)
      stats: { mains: 0, argentMax: ARGENT_DE_DEPART, verres: 0 },
      dernierePitie: 0,
      seance: { manches: 0, bilan: 0 }, // voir compterManche
    };
    this.d = { ...depart, ...lu, stats: { ...depart.stats, ...lu.stats } };
    return this.d;
  },

  sauver() {
    try { localStorage.setItem(CLE_LAS_PETAS, JSON.stringify(this.d)); } catch (e) { /* stockage bloqué */ }
  },

  // Une « partie » pour la Salle des jeux = 10 mains ou tours. Gagnée si tu finis au-dessus de zéro.
  compterManche(bilan) {
    const s = this.charger().seance;
    s.manches++;
    s.bilan += bilan;
    const finie = s.manches >= MANCHES_PAR_PARTIE;
    if (finie) this.d.seance = { manches: 0, bilan: 0 };
    this.sauver();
    if (finie) {
      const gain = s.bilan > 0 ? JETONS_PARTIE.gagnee : JETONS_PARTIE.perdue;
      Plateforme.ajouterCredits(gain);
      Plateforme.enregistrerPartie(s.bilan > 0);
      toast(`Série de ${MANCHES_PAR_PARTIE} coups ${s.bilan > 0 ? "gagnante" : "terminée"} : +${gain} jetons Salle des jeux`);
    }
  },

  argent() { return this.charger().argent; },

  // Ajoute (ou retire si n < 0) de l'argent, met à jour l'affichage
  modifier(n) {
    const d = this.charger();
    d.argent = Math.max(0, Math.round(d.argent + n));
    d.stats.argentMax = Math.max(d.stats.argentMax, d.argent);
    this.sauver();
    majHUD(n);
    if (d.argent >= 1000000) debloquer("millionnaire");
    if (d.argent === 0 && this.biens().length === 0) debloquer("ruine");
  },

  // Retire de l'argent si possible ; renvoie false sinon
  payer(n) {
    if (this.argent() < n) { toast("Pas assez de cash, mon gars.", "mauvais"); Son.erreur(); return false; }
    this.modifier(-n);
    return true;
  },

  biens() { return this.charger().biens; },
  possede(id) { return this.biens().includes(id); },
  ajouterBien(id) { if (!this.possede(id)) { this.d.biens.push(id); this.sauver(); majHUD(0); } },
  retirerBien(id) { this.d.biens = this.d.biens.filter((b) => b !== id); this.sauver(); majHUD(0); },

  // Valeur totale : cash + valeur des biens
  patrimoine() {
    return this.argent() + this.biens().reduce((s, id) => s + (BIENS[id] ? BIENS[id].prix : 0), 0);
  },

  bonus(id) { return this.charger().bonus[id]; },
  donnerBonus(id, valeur = true) { this.charger().bonus[id] = valeur; this.sauver(); },
  utiliserBonus(id) { const v = this.charger().bonus[id]; delete this.d.bonus[id]; this.sauver(); return v; },
};

function debloquer(id) {
  const d = Etat.charger();
  if (d.succes[id]) return;
  const s = SUCCES.find((x) => x.id === id);
  if (!s) return;
  d.succes[id] = Date.now();
  Etat.sauver();
  Plateforme.ajouterCredits(s.credits);
  toast(`🏆 Succès : ${s.nom} ! +${s.credits} jetons Salle des jeux`, "succes-toast");
  Son.succes();
}

// Statut selon le patrimoine (affiché en haut)
function statut() {
  const p = Etat.patrimoine();
  if (Etat.charger().reins === 0) return "💀 Sans reins (mais digne)";
  if (p < 200) return "🪣 Clochard";
  if (p < 5000) return "🐀 Petit joueur";
  if (p < 50000) return "😎 Flambeur";
  if (p < 500000) return "💼 Gros bonnet";
  if (p < 2000000) return "🦈 Requin";
  return "👑 Parrain de Lost Vegas";
}

function majHUD(variation = 0) {
  const el = $("#hud-argent");
  el.textContent = dollars(Etat.argent());
  if (variation > 0) rejouer(el, "bump-plus");
  if (variation < 0) rejouer(el, "bump-moins");
  $("#hud-patrimoine").textContent = dollars(Etat.patrimoine());
  $("#hud-statut").textContent = statut();
}

// =====================================================================
//  BOUM ISLAND — les réglages du jeu (armes, objets, zone, noms…)
//  C'est ICI qu'on modifie l'équilibrage : dégâts, cadences, durées…
// =====================================================================

const NB_JOUEURS = 20;         // toi + 19 bots
const PV_MAX = 100;
const BOUCLIER_MAX = 100;
const VITESSE = 6.2;           // vitesse de marche (mètres / seconde)
const RAYON_PERSO = 0.6;

// ----- Raretés : plus c'est rare, plus ça tape fort -----
const RARETES_ARMES = [
  { id: "commun",     nom: "Commun",     couleur: "#b8c0c8", bonus: 1.0,  chance: 55 },
  { id: "rare",       nom: "Rare",       couleur: "#3d9bff", bonus: 1.1,  chance: 28 },
  { id: "epique",     nom: "Épique",     couleur: "#b45cff", bonus: 1.22, chance: 13 },
  { id: "legendaire", nom: "Légendaire", couleur: "#ffb21f", bonus: 1.35, chance: 4 },
];

// ----- Les armes -----
// degats par balle, cadence (tirs / seconde), chargeur, dispersion (radians), vitesse des balles,
// portee (mètres), plombs (fusil à pompe), auto (on peut laisser le clic enfoncé)
const ARMES = {
  poele:   { nom: "Poêle à frire", icone: "🍳", melee: true, degats: 34, cadence: 1.7, portee: 2.3 },
  pistolet:{ nom: "Pistolet",       icone: "🔫", degats: 16, cadence: 3,   chargeur: 12, dispersion: 0.045, vitesse: 80,  portee: 38, rechargement: 1.2, couleur: 0x555a66 },
  pompe:   { nom: "Fusil à pompe",  icone: "💥", degats: 9,  cadence: 1.0, chargeur: 5,  dispersion: 0.2,  vitesse: 70,  portee: 15, plombs: 7, rechargement: 2.2, couleur: 0x7a4a2a },
  assaut:  { nom: "Fusil d'assaut", icone: "⚡", degats: 9,  cadence: 6.5, chargeur: 30, dispersion: 0.075, vitesse: 100, portee: 45, auto: true, rechargement: 2.0, couleur: 0x3a4a3a },
  sniper:  { nom: "Sniper",         icone: "🎯", degats: 70, cadence: 0.7, chargeur: 4,  dispersion: 0.004, vitesse: 170, portee: 95, rechargement: 2.6, couleur: 0x2a2a3a, zoom: true },
  bazooka: { nom: "Bazooka à confettis", icone: "🚀", degats: 70, cadence: 0.6, chargeur: 1, dispersion: 0.01, vitesse: 34, portee: 60, explosif: 4.5, rechargement: 2.4, couleur: 0xff4fd8, seulementLegendaire: true },
};
const ARMES_A_FEU = ["pistolet", "pompe", "assaut", "sniper", "bazooka"];

// ----- Difficulté (choisie sur l'écran titre) -----
// degats  = dégâts des bots CONTRE TOI (1 = normaux)
// precision = multiplie l'erreur de visée des bots (plus grand = ils ratent plus)
// reaction  = multiplie leur temps de réaction · credits = multiplie tes crédits gagnés
const DIFFICULTES = {
  facile:    { nom: "Tranquille", degats: 0.45, precision: 1.9, reaction: 1.7, credits: 0.7 },
  normal:    { nom: "Normal",     degats: 0.7,  precision: 1.35, reaction: 1.25, credits: 1 },
  difficile: { nom: "Sans pitié", degats: 1,    precision: 1,   reaction: 1,   credits: 1.4 },
};
// Les bots se font moins mal ENTRE EUX : sinon ils s'éliminent tous en une minute
// et tu n'as jamais le temps de t'équiper.
const DEGATS_ENTRE_BOTS = 0.5;

// ----- Objets à ramasser (soins, grenades, munitions) -----
const OBJETS = {
  bandage:  { nom: "Bandage",            icone: "✚", couleur: "#f5f5f5", duree: 2.2, soin: 15, maxSoin: 75 },
  trousse:  { nom: "Trousse de soin",    icone: "💊", couleur: "#ff4d4d", duree: 5,   soin: 100, maxSoin: 100 },
  smoothie: { nom: "Smoothie Blindé",    icone: "🥤", couleur: "#4dc3ff", duree: 2.8, bouclier: 50 },
  grenade:  { nom: "Grenade",            icone: "💣", couleur: "#5a8a3a" },
  munitions:{ nom: "Munitions",          icone: "📦", couleur: "#d9b25c" },
};

// ----- La zone (le cercle qui rétrécit) -----
// attente : secondes avant de rétrécir · retrecit : durée du rétrécissement · rayon : taille finale · degats : par seconde dehors
const PHASES_ZONE = [
  { attente: 50, retrecit: 35, rayon: 58, degats: 2 },
  { attente: 40, retrecit: 28, rayon: 36, degats: 4 },
  { attente: 32, retrecit: 22, rayon: 20, degats: 7 },
  { attente: 25, retrecit: 18, rayon: 9,  degats: 11 },
  { attente: 20, retrecit: 16, rayon: 0,  degats: 16 },
];

// ----- Les combattants (bots) -----
const NOMS_BOTS = [
  "Jean-Kévin le Campeur", "Mémé Sniper", "Le Mec en Slip", "Docteur Pastèque", "Bernard Bazooka",
  "Tata Grenade", "Kévin Bellefortune", "Tony Montagne", "Mamie Corleone", "Gérard « Ace » Rotin",
  "Le Stagiaire", "Captain Couscous", "Josiane la Démolisseuse", "Gros Lulu", "Le Fantôme du Wifi",
  "Brenda Paillette", "Rain Woman", "M. Loup", "Jean-Mi", "Pascal le Grand Frère", "Tonton Pétard", "Lady Kalach",
];
const COULEURS_PERSOS = [0xff5a5a, 0x5ab4ff, 0xffd34d, 0x6be36b, 0xff8a3d, 0xc77dff, 0x4de0d0, 0xff6fb5, 0xa0a0a0, 0x8b5a2b];
const CHAPEAUX = ["aucun", "casquette", "cone", "haut-de-forme", "bandeau", "couronne"];

// ----- Phrases du fil des éliminations -----
const PHRASES_KILL = {
  poele: ["a aplati {v} à la poêle", "a fait une omelette de {v}", "a servi {v} bien saisi"],
  pistolet: ["a dégommé {v} au pistolet", "a troué {v}"],
  pompe: ["a pulvérisé {v} au fusil à pompe", "a fait de {v} du gruyère"],
  assaut: ["a arrosé {v} au fusil d'assaut", "a rafalé {v} sans pitié"],
  sniper: ["a snipé {v} de l'autre bout de l'île", "a fait un no-scope sur {v} (sûrement par chance)"],
  bazooka: ["a transformé {v} en confettis", "a envoyé {v} en orbite"],
  grenade: ["a envoyé {v} en orbite à la grenade", "a fait exploser {v} (et ses chaussettes)"],
  zone: ["{v} a fondu dans la zone", "{v} a oublié de courir"],
};

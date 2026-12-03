// =====================================================================
//  GRANDS THÈMES du Blind Test (Rap FR, Rap US…) et titres à écarter
//  Se charge juste après catalogue.js : réutilise ses genres et ses artistes.
// =====================================================================

// Un artiste peut sortir un morceau d'un autre style (ex. un titre afro chez un artiste drill).
// Écris ici le titre (ou son début) : il ne sortira plus dans ce genre.
const TITRES_EXCLUS = {
  "drill-fr": ["nanani nanana", "fleurs", "mami wata", "notre dame", "kassav", "pure codei", "bodies", "sabor", "love", "alicia ariana", "calme toi"],
  "trap-fr": ["sexy woman", "kiffeuse", "chérie coco"],
  "drill-us": ["what you know bout love", "anxiety"],
};

// sources = les id des genres de catalogue.js à mélanger
const RAP_FR = ["nouvelle-vague", "cloud-fr", "rapfr-lyrical", "drill-fr", "trap-fr", "rap-marseille", "rap-belge", "rapfr-2010", "rapfr-classique"];
const RAP_US = ["opium", "underground-us", "emo-rap", "atlanta", "rapus-hits", "memphis", "drill-us", "rapus-oldschool", "west-coast", "rapus-2000"];

// Artistes de ces genres qui ne sont plus dans l'actualité : pas dans « Rap FR actuel »
const PLUS_ACTUELS = ["Booba", "Kaaris", "Gradur", "Niska", "RK", "Hornet La Frappe", "Lomepal", "Mister V", "Timal", "Landy", "Leto", "Naps", "Kalash Criminel", "Koba LaD",
  "Osirus Jack", "CG6", "Lyonzon", "Sopico", "Doums", "YUZMV", "Ashh", "Bené", "Cinco", "Djadja & Dinaz", "Maes", "Laylow", "Hamza", "Wit.", "Varnish La Piscine", "Lala &Ce"];

const GRANDS_THEMES = [
  { id: "g-rapfr", nom: "Rap FR", sources: RAP_FR },
  { id: "g-rapfr-actuel", nom: "Rap FR actuel", sources: ["nouvelle-vague", "cloud-fr", "drill-fr", "trap-fr"], sans: PLUS_ACTUELS },
  { id: "g-rapus", nom: "Rap US", sources: RAP_US },
  { id: "g-rap", nom: "Tout le rap", sources: [...RAP_FR, ...RAP_US, "uk-rap"] },
  { id: "g-drill", nom: "Drill", sources: ["drill-fr", "drill-us", "uk-rap"] },
  { id: "g-afro", nom: "Tout l'afro", sources: ["afro-trap", "afrobeats", "afro-house"] },
  { id: "g-pop", nom: "Toute la pop", sources: ["pop-fr", "pop-us", "kpop"] },
  { id: "g-rnb", nom: "Tout le R&B", sources: ["rnb-us", "rnb-fr"] },
  { id: "g-latino-iles", nom: "Latino", sources: ["latino", "corridos"] },
  { id: "g-techno", nom: "Toute la techno", sources: ["techno-uptempo", "techno-classique", "hardstyle", "hardcore", "tekno"] },
  { id: "g-electro", nom: "Toute l'électro", sources: ["house", "french-touch", "edm", "trance", "dnb", "dubstep", "phonk", "synthwave", "afro-house"] },
  { id: "g-rock", nom: "Tout le rock", sources: ["rock-classique", "grunge", "nu-metal", "metal", "pop-punk", "rock-fr"] },
].map((g) => ({
  ...g, categorie: "Grands thèmes", large: true,
  // Chaque artiste une seule fois, les plus suivis d'abord
  artistes: [...new Map(CATALOGUE_THEMES.filter((t) => g.sources.includes(t.id)).flatMap((t) => t.artistes.filter((a) => !(g.sans || []).includes(a[1])).map((a) => [a[0], a]))).values()]
    .sort((a, b) => b[2] - a[2]),
}));

// Trop d'artistes pour tout charger d'un coup : un grand thème en tire 40
// (16 parmi les 40 plus connus, 24 au hasard dans le reste), différents à chaque ouverture du jeu.
function artistesAJouer(t) {
  const ids = t.artistes.map((a) => a[0]);
  if (!t.large || ids.length <= 40) return ids;
  const connus = melanger(ids.slice(0, 40)).slice(0, 16);
  return [...connus, ...melanger(ids.filter((id) => !connus.includes(id))).slice(0, 24)];
}

// Fabrique le test « ce titre est-il à écarter de ce thème ? »
function titreRefuse(t) {
  const genres = t.id === "g-drill" ? t.sources : [t.id];
  const exclus = genres.flatMap((id) => TITRES_EXCLUS[id] || []);
  return (m) => { const titre = m.titre.toLowerCase(); return exclus.some((e) => titre === e || titre.startsWith(e + " ")); };
}

// =====================================================================
//  PLATEFORME — le code partagé par l'accueil ET par tous les jeux
// =====================================================================
//  Ce fichier gère :
//   - les crédits du joueur
//   - le catalogue des objets (cosmétiques) et leur rareté
//   - la boutique, les coffres, l'inventaire et les objets équipés
//   - la sauvegarde (dans le navigateur, avec localStorage)
//
//  Un jeu n'a besoin que de 3 fonctions :
//    Plateforme.ajouterCredits(nombre)
//    Plateforme.enregistrerPartie(victoire)
//    Plateforme.appliquerCosmetiques()
// =====================================================================

const NOM_PLATEFORME = "La Salle des Jeux";
const CREDITS_DE_DEPART = 100;
const CLE_SAUVEGARDE = "salle-des-jeux-v1";

// ----- Raretés -----
// prix = prix en boutique (null = impossible à acheter, seulement dans les coffres)
// doublon = crédits rendus si on gagne un objet qu'on a déjà
const RARETES = {
  commun:     { nom: "Commun",     couleur: "#9aa7ad", prix: 30,   doublon: 10 },
  rare:       { nom: "Rare",       couleur: "#4aa3ff", prix: 80,   doublon: 25 },
  epique:     { nom: "Épique",     couleur: "#b46bff", prix: 200,  doublon: 60 },
  legendaire: { nom: "Légendaire", couleur: "#ffc23d", prix: null, doublon: 150 },
};

// ----- Emplacements (ce qu'on peut personnaliser) -----
// ⚠️ Comme pour le catalogue : ajoute les nouveaux emplacements À LA FIN (codes de sauvegarde).
const EMPLACEMENTS = {
  tromblon: "Tromblon",
  lanterne: "Lanternes de vie",
  fond:     "Fond marin",
  titre:    "Titre",
  avion:    "Avion",
  trainee:  "Traînée",
};

// À quel jeu sert chaque emplacement (pour ranger la boutique et l'inventaire)
const JEU_DE_L_EMPLACEMENT = {
  titre:    "Partout",
  tromblon: "La Dernière Marée",
  lanterne: "La Dernière Marée",
  fond:     "La Dernière Marée",
  avion:    "Plein Ciel",
  trainee:  "Plein Ciel",
};

// ----- Catalogue des objets -----
// vars   = variables CSS appliquées quand l'objet est équipé (couleurs)
// classe = classe CSS spéciale (pour les effets animés)
// defaut = objet possédé dès le début (pas en boutique ni dans les coffres)
const CATALOGUE = [
  // Tromblons
  { id: "tromblon-classique", nom: "Tromblon classique", emplacement: "tromblon", rarete: "commun", defaut: true,
    vars: { "--t-bois": "#6b3f1f", "--t-canon": "#7d8a93", "--t-anneau": "#c9a24a", "--t-lueur": "transparent" } },
  { id: "tromblon-rouille", nom: "Tromblon rouillé", emplacement: "tromblon", rarete: "commun",
    vars: { "--t-bois": "#4e3320", "--t-canon": "#9a5b36", "--t-anneau": "#6e4a2a", "--t-lueur": "transparent" } },
  { id: "tromblon-algue", nom: "Tromblon d'algues", emplacement: "tromblon", rarete: "commun",
    vars: { "--t-bois": "#2f4a2a", "--t-canon": "#4f8a5a", "--t-anneau": "#a7d36b", "--t-lueur": "transparent" } },
  { id: "tromblon-corail", nom: "Tromblon de corail", emplacement: "tromblon", rarete: "rare",
    vars: { "--t-bois": "#7a3b3b", "--t-canon": "#ff7f6e", "--t-anneau": "#ffd1c1", "--t-lueur": "#ff7f6e" } },
  { id: "tromblon-nacre", nom: "Tromblon de nacre", emplacement: "tromblon", rarete: "rare",
    vars: { "--t-bois": "#c9c2d6", "--t-canon": "#eef0ff", "--t-anneau": "#9fd8ff", "--t-lueur": "#cfe8ff" } },
  { id: "tromblon-or", nom: "Tromblon doré", emplacement: "tromblon", rarete: "epique",
    vars: { "--t-bois": "#3a2410", "--t-canon": "#e8bf4a", "--t-anneau": "#fff1b0", "--t-lueur": "#ffcf4a" } },
  { id: "tromblon-os", nom: "Tromblon d'os", emplacement: "tromblon", rarete: "epique",
    vars: { "--t-bois": "#d9cfb8", "--t-canon": "#efe7d4", "--t-anneau": "#5c4f3a", "--t-lueur": "#fff6dc" } },
  { id: "tromblon-spectral", nom: "Tromblon spectral", emplacement: "tromblon", rarete: "legendaire", classe: "tromblon-spectral",
    vars: { "--t-bois": "#1b4a55", "--t-canon": "#7ff7e8", "--t-anneau": "#ffffff", "--t-lueur": "#5ff5e0" } },

  // Lanternes
  { id: "lanterne-ambre", nom: "Lanternes d'ambre", emplacement: "lanterne", rarete: "commun", defaut: true,
    vars: { "--lanterne": "#ffc857", "--lanterne-clair": "#fff3c4", "--lanterne-fonce": "#b86b1a" } },
  { id: "lanterne-glace", nom: "Lanternes de glace", emplacement: "lanterne", rarete: "commun",
    vars: { "--lanterne": "#8fd8ff", "--lanterne-clair": "#f0fbff", "--lanterne-fonce": "#2a6a9a" } },
  { id: "lanterne-emeraude", nom: "Lanternes d'émeraude", emplacement: "lanterne", rarete: "rare",
    vars: { "--lanterne": "#3ddc84", "--lanterne-clair": "#d4ffe6", "--lanterne-fonce": "#1a7a45" } },
  { id: "lanterne-abysse", nom: "Lanternes abyssales", emplacement: "lanterne", rarete: "rare",
    vars: { "--lanterne": "#b46bff", "--lanterne-clair": "#f0e0ff", "--lanterne-fonce": "#4a1a8a" } },
  { id: "lanterne-sang", nom: "Lanternes de sang", emplacement: "lanterne", rarete: "epique",
    vars: { "--lanterne": "#ff3b3b", "--lanterne-clair": "#ffd0d0", "--lanterne-fonce": "#7a0f0f" } },
  { id: "lanterne-prisme", nom: "Lanternes prismatiques", emplacement: "lanterne", rarete: "legendaire", classe: "lanternes-prisme",
    vars: { "--lanterne": "#ff5fd2", "--lanterne-clair": "#ffffff", "--lanterne-fonce": "#7a1a8a" } },

  // Fonds
  { id: "fond-abysses", nom: "Abysses", emplacement: "fond", rarete: "commun", defaut: true,
    vars: { "--fond-haut": "#0b2a3a", "--fond-bas": "#02080d" } },
  { id: "fond-lagon", nom: "Lagon", emplacement: "fond", rarete: "commun",
    vars: { "--fond-haut": "#0f5a5e", "--fond-bas": "#031a1c" } },
  { id: "fond-tempete", nom: "Tempête", emplacement: "fond", rarete: "rare",
    vars: { "--fond-haut": "#34414d", "--fond-bas": "#050708" } },
  { id: "fond-crepuscule", nom: "Crépuscule", emplacement: "fond", rarete: "rare",
    vars: { "--fond-haut": "#4a2560", "--fond-bas": "#08040f" } },
  { id: "fond-abime", nom: "Abîme rouge", emplacement: "fond", rarete: "epique",
    vars: { "--fond-haut": "#5a1018", "--fond-bas": "#0a0203" } },
  { id: "fond-aurore", nom: "Aurore sous-marine", emplacement: "fond", rarete: "legendaire", classe: "fond-aurore",
    vars: { "--fond-haut": "#0b3a3a", "--fond-bas": "#02080d" } },

  // Titres
  { id: "titre-mousse", nom: "Mousse", emplacement: "titre", rarete: "commun", defaut: true },
  { id: "titre-matelot", nom: "Matelot", emplacement: "titre", rarete: "commun" },
  { id: "titre-vigie", nom: "Vigie", emplacement: "titre", rarete: "commun" },
  { id: "titre-corsaire", nom: "Corsaire", emplacement: "titre", rarete: "rare" },
  { id: "titre-flibustier", nom: "Flibustier", emplacement: "titre", rarete: "rare" },
  { id: "titre-loup", nom: "Loup de mer", emplacement: "titre", rarete: "epique" },
  { id: "titre-terreur", nom: "Terreur des abysses", emplacement: "titre", rarete: "epique" },
  { id: "titre-roi", nom: "Roi des marées", emplacement: "titre", rarete: "legendaire" },

  // ===== Plein Ciel : avions =====
  // modele = forme de l'avion (voir plateforme/avions.js), c = ses couleurs, moteur = couleur de sa lueur
  { id: "avion-libellule", nom: "Libellule", emplacement: "avion", rarete: "commun", defaut: true, modele: "helice", moteur: "255,95,168",
    c: { haut: "#f3e8ff", milieu: "#c9a8ff", bas: "#6b3f9e", bande: "#ff5fa8", aile: "#7d4bb8", aileClair: "#e6d4ff", queue: "#b07ad6", vitre: "#ff9ccf" } },
  { id: "avion-corsaire", nom: "Corsaire", emplacement: "avion", rarete: "commun", modele: "helice", moteur: "255,150,100",
    c: { haut: "#fff1e0", milieu: "#ff8a5c", bas: "#a3301f", bande: "#fff1e0", aile: "#c2412b", aileClair: "#ffc9a8", queue: "#ffd9b8", vitre: "#ffe0a8" } },
  { id: "avion-menthe", nom: "Brise menthe", emplacement: "avion", rarete: "commun", modele: "helice", moteur: "120,255,190",
    c: { haut: "#f0fff8", milieu: "#8af0c4", bas: "#2a8a68", bande: "#ffffff", aile: "#3fb48a", aileClair: "#d4ffec", queue: "#a8f5d4", vitre: "#c8fff0" } },
  { id: "avion-planeur", nom: "Planeur nacré", emplacement: "avion", rarete: "rare", modele: "planeur", moteur: "255,220,240",
    c: { haut: "#ffffff", milieu: "#f2e4f7", bas: "#b49ac4", bande: "#ff5fa8", aile: "#f7eefc", aileClair: "#ffffff", queue: "#ff5fa8", vitre: "#9fd0ff" } },
  { id: "avion-biplan", nom: "Vieux biplan", emplacement: "avion", rarete: "rare", modele: "biplan", moteur: "255,180,110",
    c: { haut: "#f5e3c0", milieu: "#d9a55c", bas: "#7a4a1e", bande: "#b8322a", aile: "#c98a3e", aileClair: "#f5dca8", queue: "#b8322a", vitre: "#3a2416" } },
  { id: "avion-fleche", nom: "Flèche noire", emplacement: "avion", rarete: "epique", modele: "jet", moteur: "217,75,255",
    c: { haut: "#5a4a6e", milieu: "#2a1e38", bas: "#0e0816", bande: "#d94bff", aile: "#1e1428", aileClair: "#7a5c9a", queue: "#2a1e38", vitre: "#ff5fa8" } },
  { id: "avion-raie", nom: "Raie abyssale", emplacement: "avion", rarete: "epique", modele: "raie", moteur: "201,140,255",
    c: { haut: "#e2ccff", milieu: "#9a6ee8", bas: "#3c1f86", bande: "#e2b8ff", aile: "#4a2a8a", aileClair: "#ffffff", queue: "#e2b8ff", vitre: "#ffffff" } },
  { id: "avion-comete", nom: "Comète", emplacement: "avion", rarete: "legendaire", modele: "jet", moteur: "255,240,250", halo: "255,220,245",
    c: { haut: "#ffffff", milieu: "#ffe6f4", bas: "#e0b8ff", bande: "#ffd36b", aile: "#fff4fb", aileClair: "#ffffff", queue: "#ffd36b", vitre: "#ffd36b" } },

  // ===== Plein Ciel : traînées (voir plateforme/avions.js pour les effets) =====
  { id: "trainee-rose", nom: "Lueur rose", emplacement: "trainee", rarete: "commun", defaut: true, style: "rose" },
  { id: "trainee-fumee", nom: "Fumée blanche", emplacement: "trainee", rarete: "commun", style: "fumee" },
  { id: "trainee-braises", nom: "Braises", emplacement: "trainee", rarete: "commun", style: "braises" },
  { id: "trainee-coeurs", nom: "Cœurs", emplacement: "trainee", rarete: "rare", style: "coeurs" },
  { id: "trainee-menthe", nom: "Sillage menthe", emplacement: "trainee", rarete: "rare", style: "menthe" },
  { id: "trainee-etoiles", nom: "Poussière d'étoiles", emplacement: "trainee", rarete: "epique", style: "etoiles" },
  { id: "trainee-arcenciel", nom: "Arc-en-ciel", emplacement: "trainee", rarete: "epique", style: "arcenciel" },
  { id: "trainee-aurore", nom: "Ruban d'aurore", emplacement: "trainee", rarete: "legendaire", style: "aurore" },
];

// ----- Coffres -----
// chances = pourcentage pour chaque rareté (le total doit faire 100)
const COFFRES = [
  { id: "coffre-bois", nom: "Coffre en bois", icone: "📦", prix: 60,
    chances: { commun: 70, rare: 25, epique: 5, legendaire: 0 } },
  { id: "coffre-capitaine", nom: "Coffre du Capitaine", icone: "🧰", prix: 160,
    chances: { commun: 30, rare: 42, epique: 22, legendaire: 6 } },
];


// =====================================================================
//  Les fonctions
// =====================================================================

const Plateforme = {
  donnees: null,

  // --- Sauvegarde ---
  charger() {
    if (this.donnees) return this.donnees;
    let d = null;
    try { d = JSON.parse(localStorage.getItem(CLE_SAUVEGARDE)); } catch (e) { d = null; }
    if (!d) {
      d = {
        credits: CREDITS_DE_DEPART,
        inventaire: CATALOGUE.filter((o) => o.defaut).map((o) => o.id),
        equipe: {},
        stats: { parties: 0, victoires: 0, creditsGagnes: 0, coffresOuverts: 0 },
      };
    }
    // Mise à niveau des anciennes sauvegardes : on ajoute les objets de départ des nouveaux
    // emplacements (ex. l'avion et la traînée de Plein Ciel) s'ils manquent.
    for (const o of CATALOGUE) {
      if (!o.defaut) continue;
      if (!d.inventaire.includes(o.id)) d.inventaire.push(o.id);
      if (!d.equipe[o.emplacement]) d.equipe[o.emplacement] = o.id;
    }
    this.donnees = d;
    this.sauver();
    return d;
  },

  sauver() {
    localStorage.setItem(CLE_SAUVEGARDE, JSON.stringify(this.donnees));
  },

  reinitialiser() {
    localStorage.removeItem(CLE_SAUVEGARDE);
    this.donnees = null;
    this.charger();
  },

  // --- Code de sauvegarde (pour changer de PC) ---
  // Le code contient : crédits, objets possédés, objets équipés et stats.
  // Les objets sont rangés par leur POSITION dans CATALOGUE :
  // ⚠️ ajoute toujours les nouveaux objets À LA FIN du catalogue,
  //    et n'en supprime jamais, sinon les anciens codes seront faux.
  exporterCode() {
    const d = this.charger();
    let possedes = 0n; // un "BigInt" : un nombre géant où chaque bit = un objet possédé
    CATALOGUE.forEach((o, i) => { if (d.inventaire.includes(o.id)) possedes |= 1n << BigInt(i); });
    const equipes = Object.keys(EMPLACEMENTS).map((e) => CATALOGUE.findIndex((o) => o.id === d.equipe[e]));
    const s = d.stats;
    // Version 2 du code : on note aussi le nombre d'emplacements (pour pouvoir en ajouter plus tard)
    const contenu = [2, d.credits, possedes, equipes.length, ...equipes, s.parties, s.victoires, s.creditsGagnes, s.coffresOuverts]
      .map((n) => n.toString(36))
      .join(".");
    return `SDJ-${btoa(contenu).replace(/=+$/, "")}-${empreinte(contenu)}`;
  },

  importerCode(code) {
    const morceaux = code.trim().split("-");
    if (morceaux.length !== 3 || morceaux[0] !== "SDJ") return { ok: false, message: "Ce n'est pas un code de sauvegarde valide." };
    let contenu;
    try { contenu = atob(morceaux[1]); } catch (e) { return { ok: false, message: "Code abîmé : vérifie que tu l'as copié en entier." }; }
    if (empreinte(contenu) !== morceaux[2]) return { ok: false, message: "Code abîmé ou modifié : il ne peut pas être utilisé." };

    let v = contenu.split(".");
    const entier = (t) => parseInt(t, 36);
    // Version 1 (premiers codes) : 4 emplacements, sans le nombre noté → on le rajoute
    if (v[0] === "1") v = ["2", v[1], v[2], "4", ...v.slice(3)];
    if (v[0] !== "2") return { ok: false, message: "Code d'une version inconnue." };
    const nbCode = entier(v[3]);
    if (v.length !== 4 + nbCode + 4) return { ok: false, message: "Code abîmé : vérifie que tu l'as copié en entier." };
    v = [v[0], v[1], v[2], ...v.slice(4)]; // on retire le nombre : même disposition que la version 1
    const nb = nbCode;
    const possedes = [...v[2]].reduce((acc, c) => acc * 36n + BigInt(parseInt(c, 36)), 0n);

    const d = {
      credits: entier(v[1]),
      inventaire: CATALOGUE.filter((o, i) => o.defaut || (possedes >> BigInt(i)) & 1n).map((o) => o.id),
      equipe: {},
      stats: {
        parties: entier(v[3 + nb]), victoires: entier(v[4 + nb]),
        creditsGagnes: entier(v[5 + nb]), coffresOuverts: entier(v[6 + nb]),
      },
    };
    Object.keys(EMPLACEMENTS).forEach((e, i) => {
      const o = i < nb ? CATALOGUE[entier(v[3 + i])] : null; // emplacement absent d'un vieux code → défaut
      const parDefaut = CATALOGUE.find((x) => x.defaut && x.emplacement === e);
      d.equipe[e] = o && o.emplacement === e && d.inventaire.includes(o.id) ? o.id : parDefaut.id;
    });
    this.donnees = d;
    this.sauver();
    return { ok: true, message: "Sauvegarde récupérée !" };
  },

  // --- Crédits ---
  credits() { return this.charger().credits; },

  ajouterCredits(n) {
    const d = this.charger();
    d.credits += n;
    if (n > 0) d.stats.creditsGagnes += n;
    this.sauver();
  },

  depenser(n) {
    const d = this.charger();
    if (d.credits < n) return false;
    d.credits -= n;
    this.sauver();
    return true;
  },

  enregistrerPartie(victoire) {
    const d = this.charger();
    d.stats.parties++;
    if (victoire) d.stats.victoires++;
    this.sauver();
  },

  // --- Objets ---
  objet(id) { return CATALOGUE.find((o) => o.id === id); },
  possede(id) { return this.charger().inventaire.includes(id); },

  acheter(id) {
    const o = this.objet(id);
    const prix = RARETES[o.rarete].prix;
    if (prix === null || o.defaut) return { ok: false, message: "Cet objet ne s'achète pas." };
    if (this.possede(id)) return { ok: false, message: "Tu l'as déjà !" };
    if (!this.depenser(prix)) return { ok: false, message: "Pas assez de crédits." };
    this.charger().inventaire.push(id);
    this.sauver();
    return { ok: true, message: `${o.nom} ajouté à ton inventaire !` };
  },

  // Tire une rareté au hasard selon les pourcentages du coffre
  tirerRarete(chances) {
    let r = Math.random() * 100;
    for (const [rarete, pourcent] of Object.entries(chances)) {
      if (r < pourcent) return rarete;
      r -= pourcent;
    }
    return "commun";
  },

  ouvrirCoffre(idCoffre) {
    const coffre = COFFRES.find((c) => c.id === idCoffre);
    if (!this.depenser(coffre.prix)) return { ok: false, message: "Pas assez de crédits." };

    const rarete = this.tirerRarete(coffre.chances);
    const possibles = CATALOGUE.filter((o) => o.rarete === rarete && !o.defaut);
    const gagne = possibles[Math.floor(Math.random() * possibles.length)];

    const d = this.charger();
    d.stats.coffresOuverts++;
    let doublon = false, rembourse = 0;
    if (this.possede(gagne.id)) {
      doublon = true;
      rembourse = RARETES[rarete].doublon;
      d.credits += rembourse;
    } else {
      d.inventaire.push(gagne.id);
    }
    this.sauver();
    return { ok: true, objet: gagne, doublon, rembourse };
  },

  // --- Équipement ---
  equiper(id) {
    if (!this.possede(id)) return;
    const o = this.objet(id);
    this.charger().equipe[o.emplacement] = id;
    this.sauver();
  },

  equipe(emplacement) {
    return this.objet(this.charger().equipe[emplacement]);
  },

  titre() { return this.equipe("titre").nom; },

  // Applique les couleurs/effets des objets équipés sur un élément (par défaut : toute la page)
  appliquerCosmetiques(element = document.documentElement, classesSur = document.body) {
    for (const emplacement of Object.keys(EMPLACEMENTS)) {
      appliquerObjetSur(this.equipe(emplacement), element, classesSur);
    }
  },
};

// Calcule une "empreinte" de 6 caractères à partir d'un texte.
// Si quelqu'un modifie son code (ex. pour se rajouter des crédits), l'empreinte ne correspond plus.
// (Ça bloque les petits malins, pas un vrai hacker qui lirait ce fichier.)
function empreinte(texte) {
  let h = 2166136261;
  for (const c of texte + "|maree-noyee") {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(36).toUpperCase().padStart(6, "0").slice(-6);
}

// Applique UN objet (ses couleurs et sa classe spéciale) sur un élément HTML.
// Utilisé aussi par l'accueil pour les petits aperçus.
function appliquerObjetSur(o, element, classesSur = element) {
  if (!o) return;
  for (const [nom, valeur] of Object.entries(o.vars || {})) element.style.setProperty(nom, valeur);
  // On enlève les classes spéciales des autres objets du même emplacement
  for (const autre of CATALOGUE) {
    if (autre.emplacement === o.emplacement && autre.classe) classesSur.classList.remove(autre.classe);
  }
  if (o.classe) classesSur.classList.add(o.classe);
}

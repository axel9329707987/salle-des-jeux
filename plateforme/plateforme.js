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
//    Plateforme.ajouterCredits(nombre)      (des « jetons » : la monnaie de la Salle)
//    Plateforme.enregistrerPartie(victoire)
//    Plateforme.appliquerCosmetiques()
//  Et, pour faire avancer des défis propres au jeu :
//    Plateforme.signaler("nom-evenement", quantite)   (voir DEFIS_JOUR plus bas)
// =====================================================================

const NOM_PLATEFORME = "La Salle des Jeux";
const CREDITS_DE_DEPART = 100;
const CLE_SAUVEGARDE = "salle-des-jeux-v1";
const CLE_SECOURS = "salle-des-jeux-secours"; // dernière copie saine
const CLE_ABIMEE = "salle-des-jeux-abimee";   // sauvegarde illisible, gardée au cas où

// ----- Raretés -----
// prix = prix par défaut en boutique (null = impossible à acheter ; un objet peut aussi définir o.prix)
// doublon = crédits rendus si on gagne un objet qu'on a déjà
const RARETES = {
  commun:     { nom: "Commun",     couleur: "#9aa7ad", prix: 30,   doublon: 10 },
  rare:       { nom: "Rare",       couleur: "#4aa3ff", prix: 80,   doublon: 25 },
  epique:     { nom: "Épique",     couleur: "#b46bff", prix: 200,  doublon: 60 },
  legendaire: { nom: "Légendaire", couleur: "#ffc23d", prix: 500,  doublon: 150 },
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
  "boum-teinture":  "Teinture du perso",
  "boum-parachute": "Parachute",
  "boum-poele":     "Poêle",
  "bt-visu":        "Visualiseur",
  "vegas-dos":      "Dos de cartes",
  "vegas-tapis":    "Tapis de jeu",
};

// À quel jeu sert chaque emplacement (pour ranger la boutique et l'inventaire)
const JEU_DE_L_EMPLACEMENT = {
  titre:    "Partout",
  tromblon: "La Dernière Marée",
  lanterne: "La Dernière Marée",
  fond:     "La Dernière Marée",
  avion:    "Plein Ciel",
  trainee:  "Plein Ciel",
  "boum-teinture":  "Boum Island",
  "boum-parachute": "Boum Island",
  "boum-poele":     "Boum Island",
  "bt-visu":        "Blind Test",
  "vegas-dos":      "Lost Vegas",
  "vegas-tapis":    "Lost Vegas",
};

// La monnaie de la Salle : les « jetons » (avant : « crédits » — la sauvegarde garde le nom `credits`)
const MONNAIE = { un: "jeton", plusieurs: "jetons" };
const jetons = (n) => `${n} ${Math.abs(n) > 1 ? MONNAIE.plusieurs : MONNAIE.un}`;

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
  // modele = moteur et façon de voler, forme = son dessin s'il est à part (voir plateforme/avions.js), c = ses couleurs, moteur = couleur de sa lueur
  { id: "avion-libellule", nom: "Libellule", emplacement: "avion", rarete: "commun", defaut: true, modele: "helice", moteur: "255,95,168",
    c: { haut: "#f3e8ff", milieu: "#c9a8ff", bas: "#6b3f9e", bande: "#ff5fa8", aile: "#7d4bb8", aileClair: "#e6d4ff", queue: "#b07ad6", vitre: "#ff9ccf" } },
  { id: "avion-corsaire", nom: "Corsaire", emplacement: "avion", rarete: "commun", modele: "helice", forme: "corsaire", moteur: "255,150,100",
    c: { haut: "#fff1e0", milieu: "#ff8a5c", bas: "#a3301f", bande: "#fff1e0", aile: "#c2412b", aileClair: "#ffc9a8", queue: "#ffd9b8", vitre: "#ffe0a8" } },
  { id: "avion-menthe", nom: "Brise menthe", emplacement: "avion", rarete: "commun", modele: "helice", forme: "brise", moteur: "120,255,190",
    c: { haut: "#f0fff8", milieu: "#8af0c4", bas: "#2a8a68", bande: "#ffffff", aile: "#3fb48a", aileClair: "#d4ffec", queue: "#a8f5d4", vitre: "#c8fff0" } },
  { id: "avion-planeur", nom: "Planeur nacré", emplacement: "avion", rarete: "rare", modele: "planeur", moteur: "255,220,240",
    c: { haut: "#ffffff", milieu: "#f2e4f7", bas: "#b49ac4", bande: "#ff5fa8", aile: "#f7eefc", aileClair: "#ffffff", queue: "#ff5fa8", vitre: "#9fd0ff" } },
  { id: "avion-biplan", nom: "Vieux biplan", emplacement: "avion", rarete: "rare", modele: "biplan", moteur: "255,180,110",
    c: { haut: "#f5e3c0", milieu: "#d9a55c", bas: "#7a4a1e", bande: "#b8322a", aile: "#c98a3e", aileClair: "#f5dca8", queue: "#b8322a", vitre: "#3a2416" } },
  { id: "avion-fleche", nom: "Flèche noire", emplacement: "avion", rarete: "epique", modele: "jet", moteur: "217,75,255",
    c: { haut: "#5a4a6e", milieu: "#2a1e38", bas: "#0e0816", bande: "#d94bff", aile: "#1e1428", aileClair: "#7a5c9a", queue: "#2a1e38", vitre: "#ff5fa8" } },
  { id: "avion-raie", nom: "Raie abyssale", emplacement: "avion", rarete: "epique", modele: "raie", moteur: "201,140,255",
    c: { haut: "#e2ccff", milieu: "#9a6ee8", bas: "#3c1f86", bande: "#e2b8ff", aile: "#4a2a8a", aileClair: "#ffffff", queue: "#e2b8ff", vitre: "#ffffff" } },
  { id: "avion-comete", nom: "Comète", emplacement: "avion", rarete: "legendaire", modele: "jet", forme: "comete", moteur: "255,240,250", halo: "255,220,245",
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

  // ===== Événement de Noël (objets limités : seulement dans le Coffre de Noël) =====
  // evenement = l'objet n'est ni en boutique ni dans les coffres normaux
  { id: "tromblon-sucre", nom: "Tromblon sucre d'orge", emplacement: "tromblon", rarete: "rare", evenement: "noel",
    vars: { "--t-bois": "#7a1418", "--t-canon": "#f4f1ea", "--t-anneau": "#e0262e", "--t-lueur": "#ffd6d6" } },
  { id: "lanterne-guirlande", nom: "Guirlande de Noël", emplacement: "lanterne", rarete: "rare", evenement: "noel",
    vars: { "--lanterne": "#3ddc84", "--lanterne-clair": "#fff6c8", "--lanterne-fonce": "#b8141c" } },
  { id: "titre-lutin", nom: "Lutin farceur", emplacement: "titre", rarete: "rare", evenement: "noel" },
  { id: "trainee-flocons", nom: "Flocons", emplacement: "trainee", rarete: "rare", style: "neige", evenement: "noel" },
  { id: "fond-noel", nom: "Nuit de Noël", emplacement: "fond", rarete: "epique", evenement: "noel",
    vars: { "--fond-haut": "#123d4a", "--fond-bas": "#03080f" } },
  { id: "avion-traineau", nom: "Traîneau express", emplacement: "avion", rarete: "epique", modele: "biplan", forme: "traineau", moteur: "255,215,140", evenement: "noel",
    c: { haut: "#fff4f0", milieu: "#e0262e", bas: "#7a0f14", bande: "#ffd36b", aile: "#1f7a3e", aileClair: "#bff5cf", queue: "#ffd36b", vitre: "#ffe9a8" } },
  { id: "titre-pere-noel", nom: "Père Noël des abysses", emplacement: "titre", rarete: "legendaire", evenement: "noel" },

  // ===== Boum Island : teintures du perso (recolorent la tenue, voir plateforme/skins.js) =====
  // teinte = { sat, lum, mix, force } · brille = lueur du perso (0 à 1)
  { id: "teinture-origine", nom: "Couleurs d'origine", emplacement: "boum-teinture", rarete: "commun", defaut: true, teinte: null },
  { id: "teinture-nuit", nom: "Opération nuit", emplacement: "boum-teinture", rarete: "commun", teinte: { sat: 0.35, lum: 0.62, mix: "#2a3c6a", force: 0.3 } },
  { id: "teinture-desert", nom: "Désert", emplacement: "boum-teinture", rarete: "commun", teinte: { sat: 0.4, mix: "#e0bd7e", force: 0.45 } },
  { id: "teinture-camo", nom: "Camouflage", emplacement: "boum-teinture", rarete: "rare", teinte: { sat: 0.5, mix: "#5f7a38", force: 0.55 } },
  { id: "teinture-bonbon", nom: "Barbe à papa", emplacement: "boum-teinture", rarete: "rare", teinte: { sat: 0.6, lum: 1.12, mix: "#ff8fd0", force: 0.5 } },
  { id: "teinture-givre", nom: "Givre", emplacement: "boum-teinture", rarete: "rare", teinte: { sat: 0.3, lum: 1.18, mix: "#9fe6ff", force: 0.6 } },
  { id: "teinture-or", nom: "Or massif", emplacement: "boum-teinture", rarete: "epique", teinte: { sat: 0, lum: 1.05, mix: "#ffc23d", force: 0.85 }, brille: 0.12 },
  { id: "teinture-toxique", nom: "Toxique", emplacement: "boum-teinture", rarete: "epique", teinte: { sat: 0.2, mix: "#7dff3a", force: 0.7 }, brille: 0.18 },
  { id: "teinture-spectre", nom: "Spectre", emplacement: "boum-teinture", rarete: "legendaire", teinte: { sat: 0, lum: 1.2, mix: "#5ff5e0", force: 0.8 }, brille: 0.45 },

  // ===== Boum Island : voiles de parachute =====
  { id: "voile-jaune", nom: "Voile jaune", emplacement: "boum-parachute", rarete: "commun", defaut: true, motif: "uni", couleurs: ["#ffe14d"] },
  { id: "voile-plage", nom: "Rayures de plage", emplacement: "boum-parachute", rarete: "commun", motif: "bandes", couleurs: ["#ff4d4d", "#fff6ea"] },
  { id: "voile-menthe", nom: "Menthe à l'eau", emplacement: "boum-parachute", rarete: "commun", motif: "bandes", couleurs: ["#3ddc97", "#e8fff4"] },
  { id: "voile-damier", nom: "Damier de course", emplacement: "boum-parachute", rarete: "rare", motif: "damier", couleurs: ["#16161a", "#f2f2f2"] },
  { id: "voile-pois", nom: "Pois roses", emplacement: "boum-parachute", rarete: "rare", motif: "pois", couleurs: ["#ff5fa8", "#fff0f8"] },
  { id: "voile-pasteque", nom: "Pastèque", emplacement: "boum-parachute", rarete: "rare", motif: "pasteque" },
  { id: "voile-arcenciel", nom: "Arc-en-ciel", emplacement: "boum-parachute", rarete: "epique", motif: "arcenciel" },
  { id: "voile-flammes", nom: "Flammes", emplacement: "boum-parachute", rarete: "epique", motif: "flammes", couleurs: ["#ffd23f", "#ff5a1a", "#9e0f24"] },
  { id: "voile-galaxie", nom: "Galaxie", emplacement: "boum-parachute", rarete: "legendaire", motif: "galaxie", brille: 0.3 },

  // ===== Boum Island : poêles (metal = couleur du métal, brille = lueur) =====
  { id: "poele-fonte", nom: "Fonte noire", emplacement: "boum-poele", rarete: "commun", defaut: true, metal: "#2c2c30" },
  { id: "poele-cuivre", nom: "Cuivre", emplacement: "boum-poele", rarete: "commun", metal: "#c8743a" },
  { id: "poele-bonbon", nom: "Poêle bonbon", emplacement: "boum-poele", rarete: "commun", metal: "#ff7fc0" },
  { id: "poele-chef", nom: "Inox du chef", emplacement: "boum-poele", rarete: "rare", metal: "#d8dce6" },
  { id: "poele-emeraude", nom: "Émeraude", emplacement: "boum-poele", rarete: "rare", metal: "#18b46a", brille: 0.15 },
  { id: "poele-or", nom: "Poêle en or", emplacement: "boum-poele", rarete: "epique", metal: "#ffc23d", brille: 0.35 },
  { id: "poele-lave", nom: "Lave", emplacement: "boum-poele", rarete: "epique", metal: "#ff4a1a", brille: 0.7 },
  { id: "poele-cosmique", nom: "Poêle cosmique", emplacement: "boum-poele", rarete: "legendaire", metal: "#b46bff", brille: 1.1 },

  // ===== Blind Test : visualiseurs (couleurs du cercle de barres) =====
  { id: "visu-radium", nom: "Radium", emplacement: "bt-visu", rarete: "commun", defaut: true, visu: ["#b6ff3b", "#2bff5c"] },
  { id: "visu-magenta", nom: "Magenta", emplacement: "bt-visu", rarete: "commun", visu: ["#ff4fd8", "#b46bff"] },
  { id: "visu-glacier", nom: "Glacier", emplacement: "bt-visu", rarete: "commun", visu: ["#9fe6ff", "#3d7bff"] },
  { id: "visu-sunset", nom: "Coucher de soleil", emplacement: "bt-visu", rarete: "rare", visu: ["#ffd23f", "#ff4d6d"] },
  { id: "visu-braise", nom: "Braise", emplacement: "bt-visu", rarete: "rare", visu: ["#ff9a1a", "#d61f1f"] },
  { id: "visu-or", nom: "Disque d'or", emplacement: "bt-visu", rarete: "epique", visu: ["#fff1b0", "#e8a52a"] },
  { id: "visu-platine", nom: "Disque de platine", emplacement: "bt-visu", rarete: "epique", visu: ["#ffffff", "#8fa3b8"] },
  { id: "visu-spectre", nom: "Spectre total", emplacement: "bt-visu", rarete: "legendaire", anime: true },

  // ===== Lost Vegas : dos de cartes =====
  { id: "dos-royale", nom: "Royale bordeaux", emplacement: "vegas-dos", rarete: "commun", defaut: true, dos: { fond: "#9e0f24", or: "#e8c46a", motif: "croisillons" } },
  { id: "dos-marine", nom: "Bleu marine", emplacement: "vegas-dos", rarete: "commun", dos: { fond: "#173a8a", or: "#e8c46a", motif: "croisillons" } },
  { id: "dos-tapis", nom: "Vert tapis", emplacement: "vegas-dos", rarete: "commun", dos: { fond: "#0f6a3a", or: "#f2e6c4", motif: "losanges" } },
  { id: "dos-parrain", nom: "Le Parrain", emplacement: "vegas-dos", rarete: "rare", dos: { fond: "#141416", or: "#d4a640", motif: "losanges", lettres: "♠" } },
  { id: "dos-prune", nom: "Velours prune", emplacement: "vegas-dos", rarete: "rare", dos: { fond: "#4a0f4a", or: "#f0c8ff", motif: "rayons" } },
  { id: "dos-neon", nom: "Néon du Strip", emplacement: "vegas-dos", rarete: "epique", dos: { fond: "#120830", or: "#ff2e4d", motif: "neon", bord: "#1c1030" } },
  { id: "dos-billet", nom: "Billet vert", emplacement: "vegas-dos", rarete: "epique", dos: { fond: "#2f6a3a", or: "#d8f0c8", motif: "rayons", lettres: "$" } },
  { id: "dos-diamant", nom: "Diamant", emplacement: "vegas-dos", rarete: "legendaire", dos: { fond: "#dff3ff", or: "#3d7bff", motif: "losanges", centre: "#ffffff", lettres: "◆" } },

  // ===== Lost Vegas : tapis (couleur du feutre des tables) =====
  { id: "tapis-vert", nom: "Feutre vert", emplacement: "vegas-tapis", rarete: "commun", defaut: true, tapis: ["#14804c", "#08442a"] },
  { id: "tapis-bleu", nom: "Bleu nuit", emplacement: "vegas-tapis", rarete: "commun", tapis: ["#1f56b0", "#0a1f4a"] },
  { id: "tapis-rouge", nom: "Velours rouge", emplacement: "vegas-tapis", rarete: "rare", tapis: ["#b0182e", "#4a0710"] },
  { id: "tapis-violet", nom: "Violet Prince", emplacement: "vegas-tapis", rarete: "rare", tapis: ["#7030b8", "#24083f"] },
  { id: "tapis-noir", nom: "High roller", emplacement: "vegas-tapis", rarete: "epique", tapis: ["#34343c", "#08080a"] },
  { id: "tapis-or", nom: "Feutre doré", emplacement: "vegas-tapis", rarete: "legendaire", tapis: ["#d0a030", "#5a3a08"] },

  // ===== Nouveaux skins tactiques & Légendaires (ajoutés à la fin pour préserver les codes de sauvegarde) =====
  { id: "voile-cyber", nom: "Ailes Cyber-Néon", emplacement: "boum-parachute", rarete: "epique",
    motif: "cyber", couleurs: ["#00f5d4", "#ff2e93", "#0b0d1a"], brille: 0.45 },
  { id: "voile-carbone", nom: "Carbone & Or", emplacement: "boum-parachute", rarete: "epique",
    motif: "carbone", couleurs: ["#18181f", "#F59E0B", "#fde68a"], brille: 0.25 },
  { id: "voile-holodrone", nom: "Holodrone", emplacement: "boum-parachute", rarete: "legendaire", prix: 550,
    motif: "holodrone", couleurs: ["#38bdf8", "#a855f7", "#0f172a"], brille: 0.65 },
  { id: "voile-braise", nom: "Ailes de Braise", emplacement: "boum-parachute", rarete: "legendaire", prix: 650,
    motif: "braise", couleurs: ["#ff3b1a", "#ffb703", "#1c0a09"], brille: 0.8 },
  { id: "poele-lingot", nom: "Lingot Noir & Or", emplacement: "boum-poele", rarete: "legendaire", prix: 600,
    metal: "#16161b", accent: "#fbbf24", stylePoele: "lingot", brille: 0.85 },
  { id: "titre-tripot", nom: "Roi du Tripot", emplacement: "titre", rarete: "legendaire", prix: 750,
    classe: "titre-tripot" },
];

// ----- Coffres -----
// chances = pourcentage pour chaque rareté (le total doit faire 100)
const COFFRES = [
  { id: "coffre-bois", nom: "Coffre en bois", icone: "📦", prix: 60,
    chances: { commun: 70, rare: 25, epique: 5, legendaire: 0 } },
  { id: "coffre-capitaine", nom: "Coffre du Capitaine", icone: "🧰", prix: 160,
    chances: { commun: 30, rare: 42, epique: 22, legendaire: 6 } },
  // Coffre d'événement : seulement pendant l'événement, ne contient que ses objets
  { id: "coffre-noel", nom: "Coffre de Noël", icone: "🎄", prix: 120, evenement: "noel",
    chances: { commun: 0, rare: 60, epique: 30, legendaire: 10 } },
];

// ----- Événements saisonniers -----
// debut / fin au format "MM-JJ" (fin incluse). Un événement peut passer le Nouvel An.
const EVENEMENTS = {
  noel: { nom: "Noël à la Salle des jeux", icone: "🎄", debut: "12-01", fin: "01-06", finTexte: "6 janvier" },
};

// ----- Cadeau quotidien -----
// Ce qu'on reçoit au jour 1, 2, … 7 de la série (puis ça recommence).
// "coffre" = un Coffre du Capitaine ouvert gratuitement.
const CADEAUX_SERIE = [20, 25, 30, 40, 50, 60, "coffre"];
const MULTIPLICATEUR_NOEL = 2; // pendant Noël, les crédits du cadeau sont doublés

// ----- Défis -----
// ev = l'événement à compter (voir Plateforme.signaler), but = combien il en faut, gain = crédits
// Événements envoyés automatiquement : "partie", "victoire", "partie:<jeu>", "victoire:<jeu>",
// "credits" (gagnés dans un jeu), "coffre". Les jeux en envoient d'autres (maree, boum-kill…).
// Le cas spécial ev: "jeux" compte le nombre de jeux DIFFÉRENTS joués.
const DEFIS_JOUR = [
  { id: "jouer-3",     texte: "Joue 3 parties (n'importe quel jeu)",           ev: "partie",               but: 3,  gain: 25 },
  { id: "gagner-1",    texte: "Gagne 1 partie",                                 ev: "victoire",             but: 1,  gain: 30 },
  { id: "credits-80",  texte: "Gagne 80 jetons en jouant",                     ev: "credits",              but: 80, gain: 30 },
  { id: "coffre-1",    texte: "Ouvre un coffre",                                ev: "coffre",               but: 1,  gain: 20 },
  { id: "maree-2",     texte: "Remporte 2 marées à La Dernière Marée",          ev: "maree",                but: 2,  gain: 35, jeu: "derniere-maree" },
  { id: "ciel-1",      texte: "Trouve un mot à Plein Ciel",                     ev: "victoire:plein-ciel",  but: 1,  gain: 35, jeu: "plein-ciel" },
  { id: "ciel-rapide", texte: "Trouve un mot à Plein Ciel en 25 essais max",    ev: "ciel-rapide",          but: 1,  gain: 50, jeu: "plein-ciel" },
  { id: "boum-top10",  texte: "Finis dans le top 10 à Boum Island",             ev: "boum-top10",           but: 1,  gain: 30, jeu: "boum-island" },
  { id: "boum-kills",  texte: "Élimine 5 bots à Boum Island",                   ev: "boum-kill",            but: 5,  gain: 35, jeu: "boum-island" },
  { id: "vegas-10",    texte: "Joue 10 mains ou tours au casino de Lost Vegas", ev: "vegas-manche",         but: 10, gain: 30, jeu: "las-petas" },
  { id: "vegas-bj",    texte: "Gagne 3 mains de blackjack à Lost Vegas",        ev: "vegas-bj",             but: 3,  gain: 35, jeu: "las-petas" },
  { id: "bt-12",       texte: "Trouve 12 musiques au Blind Test",               ev: "bt-trouve",            but: 12, gain: 35, jeu: "blind-test" },
];
const DEFIS_SEMAINE = [
  { id: "s-4jeux",     texte: "Joue à 4 jeux différents de la Salle",           ev: "jeux",                    but: 4,   gain: 100 },
  { id: "s-gagner-8",  texte: "Gagne 8 parties",                                ev: "victoire",                but: 8,   gain: 120 },
  { id: "s-credits",   texte: "Gagne 500 jetons en jouant",                    ev: "credits",                 but: 500, gain: 120 },
  { id: "s-ciel-4",    texte: "Trouve 4 mots à Plein Ciel",                     ev: "victoire:plein-ciel",     but: 4,   gain: 120 },
  { id: "s-boum-25",   texte: "Élimine 25 bots à Boum Island",                  ev: "boum-kill",               but: 25,  gain: 120 },
  { id: "s-boum-top1", texte: "Fais TOP 1 à Boum Island",                       ev: "boum-top1",               but: 1,   gain: 150 },
  { id: "s-maree",     texte: "Gagne une partie entière de La Dernière Marée",  ev: "victoire:derniere-maree", but: 1,   gain: 120 },
  { id: "s-vegas-40",  texte: "Joue 40 mains ou tours à Lost Vegas",            ev: "vegas-manche",            but: 40,  gain: 100 },
  { id: "s-bt-60",     texte: "Trouve 60 musiques au Blind Test",               ev: "bt-trouve",               but: 60,  gain: 120 },
  { id: "s-bt-parfait", texte: "Fais un sans-faute au Blind Test (10 manches ou plus)", ev: "bt-sans-faute",   but: 1,   gain: 150 },
];
const NB_DEFIS_JOUR = 3;
const NB_DEFIS_SEMAINE = 3;
const BONUS_TOUS_DEFIS_JOUR = 40; // en plus, quand les 3 défis du jour sont faits


// =====================================================================
//  Les fonctions
// =====================================================================

const Plateforme = {
  donnees: null,
  brut: null, // le texte enregistré d'où viennent this.donnees

  // --- Sauvegarde ---
  // Toujours passer par charger() : si un AUTRE ONGLET a enregistré entre-temps, on relit.
  charger() {
    let brut = null;
    try { brut = localStorage.getItem(CLE_SAUVEGARDE); } catch (e) { /* stockage bloqué : on joue sans */ }
    if (this.donnees && brut === this.brut) return this.donnees;
    let d = lireSauvegarde(brut);
    if (!d && brut !== null) {
      // Sauvegarde abîmée : on la met de côté et on reprend la dernière copie saine
      try {
        localStorage.setItem(CLE_ABIMEE, brut);
        d = lireSauvegarde(localStorage.getItem(CLE_SECOURS));
      } catch (e) { /* tant pis */ }
    } else if (d && !this.secoursFait) {
      this.secoursFait = true; // une copie de secours par page ouverte
      try { localStorage.setItem(CLE_SECOURS, brut); } catch (e) { /* plus de place */ }
    }
    if (!d) {
      d = {
        credits: CREDITS_DE_DEPART,
        inventaire: CATALOGUE.filter((o) => o.defaut).map((o) => o.id),
        equipe: {},
        stats: { parties: 0, victoires: 0, creditsGagnes: 0, coffresOuverts: 0 },
      };
    }
    if (!d.id) d.id = Math.random().toString(36).slice(2, 10); // sert au tirage des coffres
    // Mise à niveau des anciennes sauvegardes : on ajoute les objets de départ des nouveaux
    // emplacements (ex. l'avion et la traînée de Plein Ciel) s'ils manquent.
    for (const o of CATALOGUE) {
      if (!o.defaut) continue;
      if (!d.inventaire.includes(o.id)) d.inventaire.push(o.id);
      if (!d.equipe[o.emplacement]) d.equipe[o.emplacement] = o.id;
    }
    this.donnees = d;
    this.brut = brut;
    if (JSON.stringify(d) !== brut) this.sauver();
    return d;
  },

  // Renvoie false si le navigateur refuse d'enregistrer (la partie continue quand même)
  sauver() {
    const brut = JSON.stringify(this.donnees);
    try { localStorage.setItem(CLE_SAUVEGARDE, brut); } catch (e) { return false; }
    this.brut = brut;
    return true;
  },

  // Remplace la progression (code importé). Le cadeau et les défis déjà faits ici le restent.
  remplacer(d) {
    const actuel = this.charger();
    const avant = this.donnees;
    const dernier = (c) => (c && c.dernier) || "";
    if (dernier(actuel.cadeau) >= dernier(d.cadeau)) d.cadeau = actuel.cadeau;
    if (!d.club && actuel.club) d.club = actuel.club; // les anciens codes ne contiennent pas la réputation
    // Les parties déjà payées aujourd'hui le restent
    if (d.club && actuel.club && actuel.club.jour === d.club.jour) {
      for (const [j, n] of Object.entries(actuel.club.parJeu)) d.club.parJeu[j] = Math.max(n, d.club.parJeu[j] || 0);
      d.club.variete = [...new Set([...d.club.variete, ...actuel.club.variete])];
    }
    d.defis = fusionnerDefis(actuel.defis, d.defis);
    if ((actuel.programme || "") > (d.programme || "")) d.programme = actuel.programme; // bonus déjà pris
    this.donnees = d;
    if (!this.sauver()) { this.donnees = avant; throw new Error("stockage plein"); }
    this.donnees = null; // on relira : charger() ajoute les objets de départ qui manqueraient
  },

  reinitialiser() {
    // Le cadeau et les défis du jour restent faits (sinon on pourrait les reprendre à l'infini)
    const { cadeau, defis, programme } = this.charger();
    try { localStorage.removeItem(CLE_SAUVEGARDE); localStorage.removeItem(CLE_SECOURS); } catch (e) { /* bloqué */ }
    this.donnees = null;
    this.brut = null;
    const d = this.charger();
    if (cadeau) d.cadeau = cadeau;
    if (defis) d.defis = defis;
    if (programme) d.programme = programme;
    this.sauver();
  },

  // --- Anciens codes de sauvegarde (les nouveaux, complets, sont dans sauvegarde.js) ---
  // Ils contiennent : crédits, objets possédés, objets équipés et stats.
  // Les objets sont rangés par leur POSITION dans CATALOGUE :
  // ⚠️ ajoute toujours les nouveaux objets À LA FIN du catalogue,
  //    et n'en supprime jamais, sinon les anciens codes seront faux.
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
    // Un code qui donne des nombres impossibles ne doit rien casser
    if (!normaliserSauvegarde(d)) return { ok: false, message: "Code abîmé : il ne peut pas être utilisé." };
    d.id = "v2" + morceaux[2];
    // Le cadeau du jour et les défis ne sont pas dans ces codes : on garde ceux de ce navigateur
    try { this.remplacer(d); } catch (e) { return { ok: false, message: "Impossible d'enregistrer : le navigateur manque de place." }; }
    return { ok: true, message: "Sauvegarde récupérée !" };
  },

  // --- Crédits ---
  credits() { return this.charger().credits; },

  ajouterCredits(n) {
    const d = this.charger();
    d.credits += n;
    if (n > 0) d.stats.creditsGagnes += n;
    this.sauver();
    if (n > 0 && jeuActuel()) this.signaler("credits", n); // seuls les crédits gagnés EN JOUANT comptent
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
    const jeu = jeuActuel();
    this.signaler("partie");
    if (jeu) this.signaler("partie:" + jeu);
    if (victoire) {
      this.signaler("victoire");
      if (jeu) this.signaler("victoire:" + jeu);
    }
  },

  // --- Objets ---
  objet(id) { return CATALOGUE.find((o) => o.id === id); },
  possede(id) { return this.charger().inventaire.includes(id); },

  acheter(id) {
    const o = this.objet(id);
    if (!o) return { ok: false, message: "Objet introuvable." };
    const prix = o.prix !== undefined ? o.prix : RARETES[o.rarete].prix;
    if (prix === null || o.defaut || o.evenement) return { ok: false, message: "Cet objet ne s'achète pas." };
    if (this.possede(id)) return { ok: false, message: "Tu l'as déjà !" };
    if (!this.depenser(prix)) return { ok: false, message: "Pas assez de jetons." };
    this.charger().inventaire.push(id);
    this.sauver();
    return { ok: true, message: `${o.nom} ajouté à ton inventaire !` };
  },

  // Tire une rareté au hasard selon les pourcentages du coffre
  tirerRarete(chances, alea) {
    let r = alea() * 100;
    for (const [rarete, pourcent] of Object.entries(chances)) {
      if (r < pourcent) return rarete;
      r -= pourcent;
    }
    return "commun";
  },

  // Un coffre d'événement n'existe que pendant son événement
  coffresDisponibles() {
    return COFFRES.filter((c) => !c.evenement || this.evenementActif() === c.evenement);
  },

  // gratuit = true pour le coffre offert par le cadeau quotidien
  ouvrirCoffre(idCoffre, gratuit = false) {
    const coffre = COFFRES.find((c) => c.id === idCoffre);
    if (coffre.evenement && this.evenementActif() !== coffre.evenement) return { ok: false, message: "Ce coffre n'est plus disponible." };
    if (!gratuit && !this.depenser(coffre.prix)) return { ok: false, message: "Pas assez de jetons." };

    // Objets possibles : ceux de l'événement pour un coffre d'événement, sinon les objets normaux
    const dansCoffre = (o) => !o.defaut && (coffre.evenement ? o.evenement === coffre.evenement : !o.evenement);
    // Le tirage dépend de la sauvegarde : réimporter un code redonne le même objet
    const d = this.charger();
    const alea = hasardAGraine(`${d.id}:${d.stats.coffresOuverts}:${idCoffre}`);
    let rarete = this.tirerRarete(coffre.chances, alea);
    let possibles = CATALOGUE.filter((o) => o.rarete === rarete && dansCoffre(o));
    if (!possibles.length) { // aucune rareté de ce type dans ce coffre : on prend n'importe lequel
      possibles = CATALOGUE.filter(dansCoffre);
      rarete = possibles[0].rarete;
    }
    const gagne = possibles[Math.floor(alea() * possibles.length)];
    rarete = gagne.rarete;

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
    this.signaler("coffre");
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
    // Objet inconnu de cette version de la page : on montre celui de départ
    return this.objet(this.charger().equipe[emplacement]) || CATALOGUE.find((o) => o.defaut && o.emplacement === emplacement);
  },

  titre() { return this.equipe("titre").nom; },

  // Applique les couleurs/effets des objets équipés sur un élément (par défaut : toute la page)
  appliquerCosmetiques(element = document.documentElement, classesSur = document.body) {
    for (const emplacement of Object.keys(EMPLACEMENTS)) {
      appliquerObjetSur(this.equipe(emplacement), element, classesSur);
    }
  },

  // --- Date du jour (une fonction à part pour pouvoir tester d'autres dates dans la console) ---
  maintenant() { return new Date(); },

  // --- Événements saisonniers ---
  // Renvoie l'id de l'événement en cours ("noel") ou null
  evenementActif() {
    const md = dateTexte(this.maintenant()).slice(5); // "MM-JJ"
    for (const [id, e] of Object.entries(EVENEMENTS)) {
      const dedans = e.debut <= e.fin ? md >= e.debut && md <= e.fin : md >= e.debut || md <= e.fin;
      if (dedans) return id;
    }
    return null;
  },

  // --- Cadeau quotidien ---
  // disponible : peut-on le réclamer aujourd'hui ? jour : 1 à 7 dans la série
  etatCadeau() {
    const d = this.charger();
    const c = d.cadeau || { dernier: null, serie: 0 };
    const auj = this.maintenant();
    if (c.dernier === dateTexte(auj)) {
      return { disponible: false, serie: c.serie, jour: ((c.serie - 1) % 7) + 1 };
    }
    const hier = new Date(auj); hier.setDate(hier.getDate() - 1);
    const serie = c.dernier === dateTexte(hier) ? c.serie + 1 : 1;
    return { disponible: true, serie, jour: ((serie - 1) % 7) + 1, serieCassee: c.serie > 1 && serie === 1 };
  },

  // Crédits (ou "coffre") du jour n (1 à 7), en comptant le bonus de Noël
  valeurCadeau(jour) {
    const v = CADEAUX_SERIE[jour - 1];
    return v === "coffre" ? v : v * (this.evenementActif() === "noel" ? MULTIPLICATEUR_NOEL : 1);
  },

  reclamerCadeau() {
    const e = this.etatCadeau();
    if (!e.disponible) return { ok: false };
    const d = this.charger();
    d.cadeau = { dernier: dateTexte(this.maintenant()), serie: e.serie };
    this.sauver();
    const v = this.valeurCadeau(e.jour);
    if (v === "coffre") return { ok: true, jour: e.jour, serie: e.serie, coffre: this.ouvrirCoffre("coffre-capitaine", true) };
    d.credits += v;
    this.sauver();
    return { ok: true, jour: e.jour, serie: e.serie, credits: v };
  },

  // --- Défis du jour et de la semaine ---
  // Prépare les défis si on a changé de jour ou de semaine. Tout le monde a les mêmes défis
  // le même jour (le tirage dépend seulement de la date).
  majDefis() {
    const d = this.charger();
    const auj = this.maintenant();
    const jour = dateTexte(auj), semaine = dateTexte(lundiDe(auj));
    if (!d.defis) d.defis = {};
    const f = d.defis;
    if (f.jour !== jour) {
      f.jour = jour;
      f.liste = tirerDefis(DEFIS_JOUR, NB_DEFIS_JOUR, jour).map((x) => ({ id: x.id, p: 0, fini: false }));
      f.bonus = false;
    }
    if (f.semaine !== semaine) {
      f.semaine = semaine;
      f.listeSemaine = tirerDefis(DEFIS_SEMAINE, NB_DEFIS_SEMAINE, "s" + semaine).map((x) => ({ id: x.id, p: 0, fini: false }));
      f.jeux = [];
    }
    return f;
  },

  // Un jeu signale ce qui vient de se passer : Plateforme.signaler("boum-kill", 3)
  signaler(ev, n = 1) {
    const f = this.majDefis();
    const d = this.charger();
    const jeu = jeuActuel();
    if (jeu && !f.jeux.includes(jeu)) f.jeux.push(jeu);

    const avancer = (liste, defs, type) => {
      for (const etat of liste) {
        const def = defs.find((x) => x.id === etat.id);
        if (!def || etat.fini) continue;
        if (def.ev === "jeux") etat.p = Math.min(def.but, f.jeux.length);
        else if (def.ev === ev) etat.p = Math.min(def.but, etat.p + n);
        else continue;
        if (etat.p >= def.but) {
          etat.fini = true;
          d.credits += def.gain;
          if (typeof Club !== "undefined") Club.defiReussi(type === "du jour" ? REPUTATION.defiJour : REPUTATION.defiSemaine);
          this.annoncer(`Défi ${type} réussi : ${def.texte} · +${jetons(def.gain)}`);
        }
      }
    };
    avancer(f.liste, DEFIS_JOUR, "du jour");
    avancer(f.listeSemaine, DEFIS_SEMAINE, "de la semaine");
    if (!f.bonus && f.liste.every((x) => x.fini)) {
      f.bonus = true;
      d.credits += BONUS_TOUS_DEFIS_JOUR;
      if (typeof Club !== "undefined") Club.gagner(REPUTATION.tousLesDefis);
      this.annoncer(`Tous les défis du jour ! Bonus +${jetons(BONUS_TOUS_DEFIS_JOUR)}`);
    }
    if (typeof Club !== "undefined") Club.evenement(ev, n, jeu); // réputation et succès (club.js)
    this.sauver();
  },

  // Pour l'affichage : les défis avec leur texte, leur progression et le temps restant
  etatDefis() {
    const f = this.majDefis();
    this.sauver();
    const complet = (liste, defs) => liste.filter((e) => defs.some((x) => x.id === e.id)).map((e) => ({ ...defs.find((x) => x.id === e.id), p: e.p, fini: e.fini }));
    const auj = this.maintenant();
    const minuit = new Date(auj); minuit.setHours(24, 0, 0, 0);
    const lundi = lundiDe(auj); lundi.setDate(lundi.getDate() + 7);
    return {
      jour: complet(f.liste, DEFIS_JOUR), semaine: complet(f.listeSemaine, DEFIS_SEMAINE),
      bonus: f.bonus, bonusGain: BONUS_TOUS_DEFIS_JOUR,
      resteJour: minuit - auj, resteSemaine: lundi - auj,
    };
  },

  // Petit message en haut de l'écran (marche sur l'accueil ET dans les jeux)
  annoncer(texte) {
    if (typeof document === "undefined" || !document.body) return;
    let zone = document.getElementById("sdj-annonces");
    if (!zone) {
      zone = document.createElement("div");
      zone.id = "sdj-annonces";
      zone.style.cssText = "position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:2147483000;display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none;width:min(520px,92vw)";
      document.body.appendChild(zone);
    }
    const m = document.createElement("div");
    m.textContent = texte;
    m.style.cssText = "background:rgba(16,16,20,0.92);backdrop-filter:blur(10px);color:#f4f4f5;border:1px solid rgba(245,158,11,0.55);border-radius:12px;padding:10px 16px;font:600 0.92rem 'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,0.6),0 0 24px rgba(245,158,11,0.18);text-align:center;transition:opacity .4s,transform .4s;opacity:0;transform:translateY(-12px)";
    zone.appendChild(m);
    requestAnimationFrame(() => { m.style.opacity = "1"; m.style.transform = "none"; });
    setTimeout(() => { m.style.opacity = "0"; m.style.transform = "translateY(-12px)"; }, 4200);
    setTimeout(() => m.remove(), 4700);
  },
};

// ----- Vérification d'une sauvegarde -----
function lireSauvegarde(brut) {
  if (!brut) return null;
  try { return normaliserSauvegarde(JSON.parse(brut)); } catch (e) { return null; }
}
// Répare ce qui peut l'être ; renvoie null si ce n'est pas une sauvegarde.
// (On garde les objets inconnus : ils peuvent venir d'une version plus récente du site.)
function normaliserSauvegarde(d) {
  const objet = (x) => !!x && typeof x === "object" && !Array.isArray(x);
  if (!objet(d) || !Number.isFinite(d.credits) || d.credits < 0 || !Array.isArray(d.inventaire)) return null;
  d.credits = Math.floor(d.credits);
  d.inventaire = [...new Set(d.inventaire.filter((x) => typeof x === "string"))];
  if (!objet(d.equipe)) d.equipe = {};
  if (!objet(d.stats)) d.stats = {};
  for (const s of ["parties", "victoires", "creditsGagnes", "coffresOuverts"]) {
    if (!Number.isFinite(d.stats[s]) || d.stats[s] < 0) d.stats[s] = 0;
  }
  if (!objet(d.cadeau) || typeof d.cadeau.dernier !== "string" || !Number.isFinite(d.cadeau.serie)) delete d.cadeau;
  const listeOk = (l) => Array.isArray(l) && l.every((x) => objet(x) && Number.isFinite(x.p));
  if (!objet(d.defis) || !listeOk(d.defis.liste) || !listeOk(d.defis.listeSemaine) || !Array.isArray(d.defis.jeux)) delete d.defis;
  if (typeof d.programme !== "string") delete d.programme; // date du dernier bonus du programme du jour
  if (d.club !== undefined && typeof normaliserClub === "function") normaliserClub(d);
  return d;
}
// Deux listes de défis : on garde les plus récents, et ce qui est fait d'un côté reste fait
function fusionnerDefis(ici, code) {
  if (!ici || !code) return ici || code;
  const f = { ...ici };
  const unir = (a, b) => a.map((x) => {
    const y = b.find((z) => z.id === x.id) || x;
    return { ...x, p: Math.max(x.p, y.p), fini: x.fini || y.fini };
  });
  if (code.jour > ici.jour) Object.assign(f, { jour: code.jour, liste: code.liste, bonus: code.bonus });
  else if (code.jour === ici.jour) Object.assign(f, { liste: unir(ici.liste, code.liste), bonus: ici.bonus || code.bonus });
  if (code.semaine > ici.semaine) Object.assign(f, { semaine: code.semaine, listeSemaine: code.listeSemaine, jeux: code.jeux });
  else if (code.semaine === ici.semaine) Object.assign(f, { listeSemaine: unir(ici.listeSemaine, code.listeSemaine), jeux: [...new Set([...ici.jeux, ...code.jeux])] });
  return f;
}
// Hasard à graine (mulberry32) : le même texte donne toujours la même suite de nombres
function hasardAGraine(texte) {
  let a = 2166136261;
  for (const c of texte) a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ----- Petits outils de date et de tirage -----
// "2026-12-01" (date de l'ordinateur, pas l'heure anglaise)
function dateTexte(dt) {
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}
// Le lundi de la semaine de cette date, à minuit
function lundiDe(dt) {
  const l = new Date(dt);
  l.setHours(0, 0, 0, 0);
  l.setDate(l.getDate() - ((l.getDay() + 6) % 7));
  return l;
}
// Le jeu de la page actuelle ("plein-ciel"…), ou null sur l'accueil
function jeuActuel() {
  const m = typeof location !== "undefined" && location.pathname.match(/\/jeux\/([^/]+)\//);
  return m ? m[1] : null;
}
// Tire n défis au hasard (toujours les mêmes pour une même graine), au plus un par jeu
function tirerDefis(liste, n, graine) {
  let h = parseInt(empreinte(graine), 36);
  const hasard = () => { h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5) >>> 0; return h / 4294967296; };
  const melange = liste.map((x) => [hasard(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const choisis = [], jeux = new Set();
  for (const x of melange) {
    if (choisis.length >= n) break;
    if (x.jeu && jeux.has(x.jeu)) continue;
    choisis.push(x);
    if (x.jeu) jeux.add(x.jeu);
  }
  return choisis;
}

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

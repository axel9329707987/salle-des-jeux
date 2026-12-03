// =====================================================================
//  CLUB — réputation, rangs et succès communs aux 5 jeux
//  Se charge juste après plateforme.js, sur l'accueil ET dans chaque jeu.
//  La réputation ne se dépense pas et ne descend jamais.
// =====================================================================

// Les jeux de la Salle : identifiant = nom du dossier dans jeux/
const JEUX_DU_CLUB = {
  "blind-test": "Blind Test",
  "boum-island": "Boum Island",
  "las-petas": "Lost Vegas",
  "plein-ciel": "Plein Ciel",
  "derniere-maree": "La Dernière Marée",
};

// Réputation à atteindre, et jetons offerts en arrivant à ce rang
const RANGS = [
  { nom: "Visiteur", depuis: 0,     jetons: 0,    couleur: "#9aa7ad" },
  { nom: "Habitué",  depuis: 150,   jetons: 50,   couleur: "#7dd3a8" },
  { nom: "Membre",   depuis: 500,   jetons: 100,  couleur: "#4aa3ff" },
  { nom: "Initié",   depuis: 1200,  jetons: 150,  couleur: "#8b7bff" },
  { nom: "VIP",      depuis: 2500,  jetons: 250,  couleur: "#d46bff" },
  { nom: "Associé",  depuis: 5000,  jetons: 400,  couleur: "#ff6bb0" },
  { nom: "Maître",   depuis: 9000,  jetons: 600,  couleur: "#ff9a4d" },
  { nom: "Légende",  depuis: 15000, jetons: 1000, couleur: "#ffc23d" },
];

const REPUTATION = {
  parties: [30, 15, 10, 10, 10], // 1re, 2e… partie du jour dans UN jeu ; ensuite 0 → mieux vaut varier
  victoire: 10,                  // en plus, pour ces mêmes parties
  defiJour: 20, defiSemaine: 60, tousLesDefis: 30,
  variete: { 3: 40, 5: 80 },     // avoir joué à 3, puis 5 jeux différents dans la journée
  depart: 6, departMax: 600,     // cadeau aux anciens joueurs, par partie et par victoire déjà faites
};

// Succès : ev = événement compté (voir Plateforme.signaler) ou valeur = fonction qui donne le nombre actuel
const SUCCES_CLUB = [
  { id: "c-premiere",   groupe: "Le club", nom: "Bienvenue",          texte: "Termine ta première partie",               but: 1,   rep: 20,  jetons: 20,  valeur: (d) => d.stats.parties },
  { id: "c-parties-50", groupe: "Le club", nom: "Pilier de la salle", texte: "Termine 50 parties",                       but: 50,  rep: 80,  jetons: 80,  valeur: (d) => d.stats.parties },
  { id: "c-parties-250", groupe: "Le club", nom: "Jamais rassasié",   texte: "Termine 250 parties",                      but: 250, rep: 200, jetons: 200, valeur: (d) => d.stats.parties },
  { id: "c-victoires-25", groupe: "Le club", nom: "Goût de la victoire", texte: "Gagne 25 parties",                      but: 25,  rep: 80,  jetons: 80,  valeur: (d) => d.stats.victoires },
  { id: "c-victoires-100", groupe: "Le club", nom: "Centurion",       texte: "Gagne 100 parties",                        but: 100, rep: 200, jetons: 200, valeur: (d) => d.stats.victoires },
  { id: "c-touche",     groupe: "Le club", nom: "Touche-à-tout",      texte: "Termine une partie dans les 5 jeux",       but: 5,   rep: 80,  jetons: 60,  valeur: (d) => Club.nbJeux("partie:") },
  { id: "c-chelem",     groupe: "Le club", nom: "Grand chelem",       texte: "Gagne une partie dans les 5 jeux",         but: 5,   rep: 200, jetons: 200, valeur: (d) => Club.nbJeux("victoire:") },
  { id: "c-tournee",    groupe: "Le club", nom: "Tournée du soir",    texte: "Joue à 3 jeux le même jour",               but: 3,   rep: 40,  jetons: 30,  ev: "max:jeux-du-jour" },
  { id: "c-marathon",   groupe: "Le club", nom: "Marathon",           texte: "Joue aux 5 jeux le même jour",             but: 5,   rep: 100, jetons: 100, ev: "max:jeux-du-jour" },
  { id: "c-defis-10",   groupe: "Le club", nom: "Ponctuel",           texte: "Réussis 10 défis du jour ou de la semaine", but: 10, rep: 60,  jetons: 50,  ev: "defi-reussi" },
  { id: "c-defis-75",   groupe: "Le club", nom: "Infatigable",        texte: "Réussis 75 défis du jour ou de la semaine", but: 75, rep: 200, jetons: 200, ev: "defi-reussi" },
  { id: "c-serie-7",    groupe: "Le club", nom: "Une semaine pleine", texte: "Récupère ton cadeau 7 jours de suite",     but: 7,   rep: 60,  jetons: 50,  valeur: (d) => (d.cadeau ? d.cadeau.serie : 0) },
  { id: "c-serie-30",   groupe: "Le club", nom: "Fidèle",             texte: "Récupère ton cadeau 30 jours de suite",    but: 30,  rep: 250, jetons: 250, valeur: (d) => (d.cadeau ? d.cadeau.serie : 0) },
  { id: "c-objets-30",  groupe: "Le club", nom: "Collectionneur",     texte: "Possède 30 objets",                        but: 30,  rep: 60,  jetons: 50,  valeur: (d) => d.inventaire.length },
  { id: "c-objets-75",  groupe: "Le club", nom: "Conservateur",       texte: "Possède 75 objets",                        but: 75,  rep: 200, jetons: 150, valeur: (d) => d.inventaire.length },
  { id: "bt-100",       groupe: "Blind Test", nom: "Bonne oreille",   texte: "Trouve 100 musiques",                      but: 100, rep: 60,  jetons: 50,  ev: "bt-trouve" },
  { id: "bt-500",       groupe: "Blind Test", nom: "Discothèque",     texte: "Trouve 500 musiques",                      but: 500, rep: 150, jetons: 150, ev: "bt-trouve" },
  { id: "bt-parfait",   groupe: "Blind Test", nom: "Sans une fausse note", texte: "Fais 3 sans-faute (10 manches ou plus)", but: 3, rep: 100, jetons: 100, ev: "bt-sans-faute" },
  { id: "bi-50",        groupe: "Boum Island", nom: "Chasseur",       texte: "Élimine 50 bots",                          but: 50,  rep: 60,  jetons: 50,  ev: "boum-kill" },
  { id: "bi-top1",      groupe: "Boum Island", nom: "Dernier debout", texte: "Finis TOP 1",                              but: 1,   rep: 60,  jetons: 60,  ev: "boum-top1" },
  { id: "bi-top1-10",   groupe: "Boum Island", nom: "Roi de l'île",   texte: "Finis 10 fois TOP 1",                      but: 10,  rep: 200, jetons: 200, ev: "boum-top1" },
  { id: "lv-100",       groupe: "Lost Vegas", nom: "Table réservée",  texte: "Joue 100 mains ou tours",                  but: 100, rep: 60,  jetons: 50,  ev: "vegas-manche" },
  { id: "lv-bj-30",     groupe: "Lost Vegas", nom: "Compteur de cartes", texte: "Gagne 30 mains de blackjack",           but: 30,  rep: 80,  jetons: 80,  ev: "vegas-bj" },
  { id: "pc-mots-10",   groupe: "Plein Ciel", nom: "Mot à mot",       texte: "Trouve 10 mots secrets",                   but: 10,  rep: 80,  jetons: 80,  ev: "victoire:plein-ciel" },
  { id: "pc-8000",      groupe: "Plein Ciel", nom: "Parmi les aurores", texte: "Atteins 8 000 m en Ascension",           but: 8000, rep: 60, jetons: 50,  ev: "max:ciel-altitude" },
  { id: "pc-20000",     groupe: "Plein Ciel", nom: "L'Espace",        texte: "Atteins 20 000 m en Ascension",            but: 20000, rep: 200, jetons: 200, ev: "max:ciel-altitude" },
  { id: "pc-defi",      groupe: "Plein Ciel", nom: "Défi relevé",     texte: "Bats un ami grâce à un lien de défi",      but: 1,   rep: 60,  jetons: 50,  ev: "defi-gagne" },
  { id: "dm-20",        groupe: "La Dernière Marée", nom: "Loup de mer", texte: "Remporte 20 marées",                    but: 20,  rep: 60,  jetons: 50,  ev: "maree" },
  { id: "dm-5",         groupe: "La Dernière Marée", nom: "Insubmersible", texte: "Gagne 5 parties entières",            but: 5,   rep: 120, jetons: 120, ev: "victoire:derniere-maree" },
];

const Club = {
  // { pts, rang, jour, parJeu: { jeu: parties du jour }, variete: paliers déjà payés }
  etat() {
    const d = Plateforme.charger();
    if (!d.club) {
      const s = d.stats;
      const pts = Math.min(REPUTATION.departMax, (s.parties + s.victoires) * REPUTATION.depart);
      // Les rangs offerts au départ ne paient pas de jetons
      d.club = { pts, rang: this.indiceRang(pts), jour: "", parJeu: {}, variete: [], compteurs: {}, succes: {} };
    }
    const c = d.club, jour = dateTexte(Plateforme.maintenant());
    if (c.jour !== jour) Object.assign(c, { jour, parJeu: {}, variete: [] });
    return c;
  },

  indiceRang(pts) { return RANGS.filter((r) => pts >= r.depuis).length - 1; },
  rang() { return RANGS[this.indiceRang(this.etat().pts)]; },
  rangSuivant() { return RANGS[this.indiceRang(this.etat().pts) + 1] || null; },

  // Dans combien de jeux ce compteur a-t-il bougé ? ("partie:" ou "victoire:")
  nbJeux(debut) {
    const k = this.etat().compteurs;
    return Object.keys(JEUX_DU_CLUB).filter((j) => k[debut + j] > 0).length;
  },

  // Ajoute de la réputation, et paie les rangs atteints
  gagner(n) {
    const c = this.etat();
    c.pts += n;
    const rang = this.indiceRang(c.pts);
    while (c.rang < rang) {
      c.rang++;
      const r = RANGS[c.rang];
      Plateforme.charger().credits += r.jetons;
      Plateforme.annoncer(`Nouveau rang au club : ${r.nom} · +${jetons(r.jetons)}`);
    }
  },

  // Appelé par Plateforme.signaler, qui enregistre ensuite
  evenement(ev, n, jeu) {
    const c = this.etat();
    c.compteurs[ev] = (c.compteurs[ev] || 0) + n;
    if (jeu in JEUX_DU_CLUB) {
      if (ev === "partie:" + jeu) {
        const deja = c.parJeu[jeu] || 0;
        c.parJeu[jeu] = deja + 1;
        this.gagner(REPUTATION.parties[deja] || 0);
        const nb = Object.keys(c.parJeu).length;
        c.compteurs["max:jeux-du-jour"] = Math.max(c.compteurs["max:jeux-du-jour"] || 0, nb);
        const bonus = REPUTATION.variete[nb];
        if (bonus && !c.variete.includes(nb)) {
          c.variete.push(nb);
          this.gagner(bonus);
          Plateforme.annoncer(`${nb} jeux différents aujourd'hui · +${bonus} réputation`);
        }
      }
      // Seules les parties qui rapportent encore paient la victoire
      if (ev === "victoire:" + jeu && (c.parJeu[jeu] || 0) <= REPUTATION.parties.length) this.gagner(REPUTATION.victoire);
    }
    this.verifier();
  },

  defiReussi(points) {
    const c = this.etat();
    c.compteurs["defi-reussi"] = (c.compteurs["defi-reussi"] || 0) + 1;
    this.gagner(points);
  },

  // Pour un record (ex. altitude) : on garde le plus grand nombre
  maximum(nom, valeur) {
    const k = this.etat().compteurs;
    if (valeur <= (k["max:" + nom] || 0)) return;
    k["max:" + nom] = valeur;
    this.verifier();
    Plateforme.sauver();
  },

  progres(s) {
    const v = s.valeur ? s.valeur(Plateforme.charger()) : this.etat().compteurs[s.ev] || 0;
    return Math.min(s.but, Math.max(0, v));
  },

  // Donne les succès atteints. Renvoie true s'il y en a un nouveau.
  verifier() {
    const c = this.etat();
    let nouveau = false;
    for (const s of SUCCES_CLUB) {
      if (c.succes[s.id] || this.progres(s) < s.but) continue;
      c.succes[s.id] = dateTexte(Plateforme.maintenant());
      nouveau = true;
      Plateforme.charger().credits += s.jetons;
      Plateforme.annoncer(`Succès : ${s.nom} · +${s.rep} réputation, +${jetons(s.jetons)}`);
      this.gagner(s.rep);
    }
    return nouveau;
  },
};

// Vérifie la partie « club » d'une sauvegarde (voir normaliserSauvegarde)
function normaliserClub(d) {
  const c = d.club, objet = (x) => !!x && typeof x === "object" && !Array.isArray(x);
  if (!objet(c) || !Number.isFinite(c.pts) || c.pts < 0) { delete d.club; return; }
  for (const k of ["parJeu", "compteurs", "succes"]) if (!objet(c[k])) c[k] = {};
  for (const k of ["parJeu", "compteurs"]) for (const n in c[k]) if (!Number.isFinite(c[k][n])) delete c[k][n];
  if (!Array.isArray(c.variete)) c.variete = [];
  if (typeof c.jour !== "string") c.jour = "";
  if (!Number.isInteger(c.rang) || c.rang < 0 || c.rang >= RANGS.length) c.rang = Club.indiceRang(c.pts);
}

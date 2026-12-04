// =====================================================================
//  MODE ASCENSION — une question, quatre réponses : monte le plus haut possible
//  Bonne réponse = l'avion monte (plus tu réponds vite, plus il monte).
//  Mauvaise réponse ou temps écoulé = fin du vol.
//  Les questions sont dans questions.js ; le ciel est dessiné par game.js.
// =====================================================================

const ASC = {
  gainMin: 350,            // mètres gagnés en répondant à la dernière seconde
  gainVitesse: 450,        // mètres en plus si on répond tout de suite
  serieTurbo: 5,           // bonnes réponses d'affilée pour allumer le turbo
  turbo: 1.5,              // le turbo multiplie les mètres gagnés
  tempsDepart: 15,         // secondes par question au sol
  tempsMin: 8,             // secondes par question tout en haut
  metresParSeconde: 2500,  // une seconde de moins tous les 2 500 m
  seuils: [3000, 8000, 14000], // altitudes où les questions deviennent plus dures
  metresParJeton: 250,
  bonusRecord: 15,
  memoire: 260,            // nombre de questions récentes qu'on évite de reposer
};
const CLE_RECORD_ASC = "plein-ciel-ascension-record";
const CLE_VUES_ASC = "plein-ciel-ascension-vues";

function lireStockage(cleStock, defaut) {
  try { const v = JSON.parse(localStorage.getItem(cleStock)); return v === null ? defaut : v; } catch (e) { return defaut; }
}
function ecrireStockage(cleStock, v) {
  try { localStorage.setItem(cleStock, JSON.stringify(v)); } catch (e) { /* stockage bloqué : on joue sans */ }
}

const Ascension = {
  record: Number(lireStockage(CLE_RECORD_ASC, 0)) || 0,
  vues: [].concat(lireStockage(CLE_VUES_ASC, [])),
  alt: 0, serie: 0, meilleureSerie: 0, nb: 0,
  question: null,       // question affichée
  ouverte: false,       // peut-on encore répondre ?
  recordPasse: false, recordProche: false,
  fin: 0, duree: 0, minuteur: null, suite: null,

  duJour: false,        // vol du jour (voir vol-du-jour.js) ou vol libre ?
  carres: "",           // "1" = bonne réponse, "0" = erreur (pour le partage)

  defi: false,          // vol lancé par un lien de défi (voir defi.js)
  rival: null,          // { nom, alt } de l'ami à dépasser
  graine: "", ids: [], essai: 1, compte: true,
  soiree: false,        // partie à plusieurs (voir soiree.js)

  // mode : "libre", "jour" ou "defi"
  commencer(mode = "libre") {
    const duJour = mode === "jour";
    this.arreter();
    Soiree.quitter();
    if (duJour && !VolDuJour.demarrer()) { VolDuJour.majTitre(); return; } // déjà joué aujourd'hui
    this.duJour = duJour;
    this.defi = mode === "defi";
    this.graine = this.defi ? Defi.recu.graine : Defi.nouvelleGraine();
    this.ids = [];
    this.essai = 1;
    this.compte = true; // faux : vol déjà connu, il ne rapporte ni jetons ni record
    this.rival = null;
    if (this.defi) {
      const deja = Defi.deja(this.graine);
      this.essai = (deja ? deja.essais : 0) + 1;
      this.compte = !deja;
      this.rival = { nom: Defi.recu.nom, alt: Defi.recu.alt, passe: false, proche: false };
      Defi.preparer();
      Defi.noter(this.graine, 0, this.essai); // dès le départ : recharger la page compte comme un essai
      Liens.effacer();
    }
    $("ecran-defi").classList.add("cache");
    this.carres = "";
    MODE = "ascension";
    document.body.classList.add("mode-ascension");
    $("ecran-titre").classList.add("cache");
    $("ecran-fin-ascension").classList.add("cache");
    Object.assign(this, { alt: 0, serie: 0, meilleureSerie: 0, nb: 0, recordPasse: false, recordProche: false });
    Monde.reinitialiser();
    Son.decollage();
    radio(duJour ? `Vol du jour n° ${VolDuJour.jour} : un seul essai.` : this.rival ? `${this.rival.nom} t'attend à ${fmt(this.rival.alt)} m.` : this.record ? `Ton record : ${fmt(this.record)} m. La piste est à toi.` : "Premier vol : monte aussi haut que tu peux.");
    this.poser();
  },

  arreter() {
    clearInterval(this.minuteur);
    clearTimeout(this.suite);
    this.ouverte = false;
  },

  quitter() {
    this.arreter();
    Soiree.quitter();
    for (const id of ["ecran-soiree", "ecran-fin-soiree"]) $(id).classList.add("cache");
    document.body.classList.remove("turbo");
    document.body.classList.remove("mode-ascension");
    MODE = "mot";
    $("ecran-fin-ascension").classList.add("cache");
  },

  // ----- Choix de la question -----
  niveau() { return ASC.seuils.filter((s) => this.alt >= s).length; },

  tirer() {
    if (this.defi) return this.retenir(Defi.question(this.nb));
    if (this.duJour) return this.retenir(VolDuJour.question(this.nb));
    let n = this.niveau();
    if (n > 0 && Math.random() < 0.2) n--; // de temps en temps, une question plus douce
    const neuves = QUESTIONS[n].filter((x) => !this.vues.includes(x.q));
    // Tout a déjà été vu : on reprend celle qui date le plus
    const x = neuves.length ? neuves[Math.floor(Math.random() * neuves.length)]
      : [...QUESTIONS[n]].sort((a, b) => this.vues.lastIndexOf(a.q) - this.vues.lastIndexOf(b.q))[0];
    return this.retenir(x);
  },

  retenir(x) {
    this.vues = [...this.vues.filter((q) => q !== x.q), x.q].slice(-ASC.memoire);
    ecrireStockage(CLE_VUES_ASC, this.vues);
    return x;
  },

  poser() {
    this.question = this.tirer();
    this.ids.push(numeroQuestion(this.question.q));
    // L'ordre des réponses dépend de la graine : le même pour les deux joueurs d'un défi
    const choix = this.question.ordre || VolDuJour.melange(this.question.choix, hasardAGraine(this.graine + this.question.q));
    $("asc-question").textContent = this.question.q;
    $("asc-reponses").innerHTML = "";
    choix.forEach((texte, i) => {
      const b = document.createElement("button");
      b.className = "asc-reponse";
      b.innerHTML = `<kbd>${i + 1}</kbd><span></span>`;
      b.querySelector("span").textContent = texte;
      b.dataset.texte = texte;
      b.onclick = () => this.repondre(texte);
      $("asc-reponses").appendChild(b);
    });
    this.majInfos();
    this.duree = Math.max(ASC.tempsMin, ASC.tempsDepart - this.alt / ASC.metresParSeconde) * 1000;
    this.fin = performance.now() + this.duree;
    this.ouverte = true;
    this.majTemps();
    clearInterval(this.minuteur);
    this.minuteur = setInterval(() => this.majTemps(), 100);
  },

  majTemps() {
    const reste = Math.max(0, this.fin - performance.now());
    $("asc-barre").style.width = `${(reste / this.duree) * 100}%`;
    $("asc-temps").classList.toggle("presse", reste < 3000);
    if (reste <= 0 && this.ouverte) this.repondre(null);
  },

  majInfos() {
    const turbo = this.serie >= ASC.serieTurbo;
    document.body.classList.toggle("turbo", turbo);
    $("asc-numero").textContent = `Question ${this.nb + 1}`;
    $("asc-serie").textContent = turbo ? `Turbo · série de ${this.serie}` : `Turbo : ${this.serie} / ${ASC.serieTurbo}`;
    $("asc-record").textContent = this.rival ? (this.rival.passe ? `${this.rival.nom} est derrière toi` : `${this.rival.nom} : ${fmt(this.rival.alt)} m`) : this.soiree || !this.record ? "" : this.recordPasse ? "Nouveau record" : `Record : ${fmt(this.record)} m`;
  },

  // ----- Réponse (null = temps écoulé) -----
  repondre(texte) {
    if (!this.ouverte) return;
    this.ouverte = false;
    clearInterval(this.minuteur);
    const reste = limiter((this.fin - performance.now()) / this.duree, 0, 1);
    const bonne = this.question.choix[0];
    if (reste <= 0) texte = null; // trop tard, même si le clic est arrivé
    for (const b of $("asc-reponses").children) {
      b.disabled = true;
      if (b.dataset.texte === bonne) b.classList.add("bonne");
      else if (b.dataset.texte === texte) b.classList.add("mauvaise");
    }
    if (this.soiree) Soiree.juger(texte === bonne, reste, texte);
    else if (texte === bonne) this.monter(reste);
    else this.perdre(texte);
  },

  // Mètres gagnés. Le turbo s'allume à la 5e bonne réponse, il agit dès la suivante.
  gain(reste, serie) {
    return Math.round((ASC.gainMin + ASC.gainVitesse * reste) * (serie > ASC.serieTurbo ? ASC.turbo : 1));
  },

  monter(reste) {
    this.nb++;
    this.serie++;
    this.meilleureSerie = Math.max(this.meilleureSerie, this.serie);
    const turbo = this.serie > ASC.serieTurbo;
    const gain = this.gain(reste, this.serie);
    this.alt += gain;
    this.carres += "1";
    if (this.duJour) VolDuJour.noter(this.alt, this.nb, this.carres, false);
    Monde.allerA(this.alt);
    Monde.ajouterRepere(`+${fmt(gain)} m`, this.alt, turbo);

    let message = `+${fmt(gain)} m${turbo ? " avec le turbo" : ""}.`;
    const r = this.rival;
    const recordBattu = this.record && !this.recordPasse && this.alt > this.record && this.compte;
    if (recordBattu) this.recordPasse = true;
    if (r && !r.passe && this.alt > r.alt) {
      r.passe = true;
      message = `Tu dépasses ${r.nom} !`;
      flash = 0.5;
      Son.record();
    } else if (r && !r.passe && !r.proche && r.alt - this.alt < 1500) {
      r.proche = true;
      message = `${r.nom} est à ${fmt(r.alt - this.alt)} m.`;
      Son.montee();
    } else if (recordBattu) {
      message = "Record dépassé ! Chaque mètre compte, maintenant.";
      flash = 0.5;
      Son.record();
    } else if (this.compte && this.record && !this.recordPasse && !this.recordProche && this.record - this.alt < 1500) {
      this.recordProche = true;
      message = `Ton record est à ${fmt(this.record - this.alt)} m.`;
      Son.montee();
    } else if (this.serie === ASC.serieTurbo) {
      message = "Turbo allumé : tu montes une fois et demie plus vite.";
      Son.zone();
    } else Son.montee();
    radio(message);
    this.majInfos();
    $("asc-numero").textContent = `+${fmt(gain)} m`;
    this.suite = setTimeout(() => this.poser(), 1000);
  },

  perdre(texte) {
    const altitude = this.alt;
    this.carres += "0";
    if (this.duJour) VolDuJour.noter(altitude, this.nb, this.carres, true);
    const ancien = this.record;
    const battu = this.compte && altitude > ancien;
    if (this.defi) Defi.noter(this.graine, altitude, this.essai);
    if (this.compte) {
      Club.maximum("ciel-altitude", altitude);
      if (this.rival && altitude > this.rival.alt) Plateforme.signaler("defi-gagne");
    }
    if (battu) { this.record = altitude; ecrireStockage(CLE_RECORD_ASC, altitude); }
    const jetons = !this.compte ? 0 : Math.floor(altitude / ASC.metresParJeton) + (battu && ancien ? ASC.bonusRecord : 0) + (this.duJour && this.nb ? VJ.bonus : 0);
    if (jetons) Plateforme.ajouterCredits(jetons);
    Plateforme.enregistrerPartie(false); // une « victoire » à Plein Ciel = trouver un mot
    majCredits(jetons > 0);
    document.body.classList.remove("turbo");
    Son.descente();
    Monde.choc();
    Monde.allerA(0);
    radio(texte === null ? "Temps écoulé. On redescend." : "Mauvaise réponse. On redescend.");

    $("asc-fin-titre").textContent = battu ? "Nouveau record" : "Fin du vol";
    $("asc-fin-altitude").textContent = `${fmt(altitude)} m`;
    $("asc-fin-record").textContent = battu
      ? (ancien ? `Ton ancien record était de ${fmt(ancien)} m.` : "C'est ton premier record.")
      : ancien >= altitude && altitude ? `Il te manquait ${fmt(ancien - altitude)} m pour ton record (${fmt(ancien)} m).` : "Réponds à une première question pour décoller.";
    $("asc-fin-details").textContent = `${this.nb} bonne${this.nb > 1 ? "s" : ""} réponse${this.nb > 1 ? "s" : ""}`;
    $("asc-fin-jour").classList.toggle("cache", !this.duJour);
    $("btn-asc-copier").classList.toggle("cache", !this.duJour);
    this.finDefi(altitude);
    $("btn-asc-rejouer").textContent = this.duJour || this.defi ? "Vol libre" : "Rejouer";
    if (this.duJour) {
      const serie = VolDuJour.serie();
      $("asc-fin-jour").textContent = `Vol du jour n° ${VolDuJour.jour}${serie > 1 ? ` · ${serie} jours de suite` : ""}`;
    }
    $("asc-fin-question").textContent = this.question.q;
    $("asc-fin-reponse").textContent = this.question.choix[0];
    $("asc-fin-jetons").textContent = jetons ? `💰 +${jetons} jetons` : "";
    this.suite = setTimeout(() => {
      if (battu || (this.rival && altitude > this.rival.alt)) Son.record();
      $("ecran-fin-ascension").classList.remove("cache");
      $("btn-asc-rejouer").focus();
    }, 1500);
  },

  // La partie « défi » de l'écran de fin
  finDefi(altitude) {
    const r = this.rival;
    if (r) {
      const ecart = altitude - r.alt;
      $("asc-fin-titre").textContent = ecart > 0 ? "Défi gagné" : ecart < 0 ? "Défi perdu" : "Égalité";
      $("asc-fin-record").textContent = ecart > 0 ? `Tu bats ${r.nom} de ${fmt(ecart)} m.` : ecart < 0 ? `${r.nom} garde ${fmt(-ecart)} m d'avance.` : `Même altitude que ${r.nom}.`;
    }
    $("btn-asc-reessayer").classList.toggle("cache", !r);
    $("asc-fin-defi").classList.toggle("cache", this.duJour || !altitude);
    const b = $("btn-asc-defier");
    b.dataset.texte = b.textContent = r ? "Renvoyer le défi" : "Défier un ami";
  },
};

// ----- Boutons et clavier -----
$("btn-ascension").onclick = () => { Son.init(); Ascension.commencer(); };
$("btn-asc-rejouer").onclick = () => Ascension.commencer();
for (const id of ["btn-asc-modes", "btn-mot-modes"]) {
  $(id).onclick = () => {
    Ascension.quitter();
    $("ecran-fin").classList.add("cache");
    nouvellePartie();
    majTitreAscension();
    VolDuJour.majTitre();
    $("ecran-titre").classList.remove("cache");
  };
}
document.addEventListener("keydown", (ev) => {
  if (MODE !== "ascension" || !Ascension.ouverte || ev.repeat) return;
  const m = /^(?:Digit|Numpad)([1-4])$/.exec(ev.code);
  if (m) { ev.preventDefault(); Ascension.repondre($("asc-reponses").children[m[1] - 1].dataset.texte); }
});
function majTitreAscension() {
  $("asc-titre-record").textContent = Ascension.record ? `Ton record : ${fmt(Ascension.record)} m` : "Pas encore de record";
}
majTitreAscension();

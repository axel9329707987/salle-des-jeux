// =====================================================================
//  SOIRÉE ASCENSION — 2 à 6 joueurs, chacun son tour sur le même écran
//  Chacun a sa propre altitude et 2 vies. Une erreur coûte une vie.
//  Le plus haut gagne. Ce mode utilise les questions et les réglages d'Ascension.
// =====================================================================

const SOIREE = {
  vies: 2,
  jetons: 1,         // par bonne réponse, tous joueurs confondus
  maxJoueurs: 6,
  cle: "plein-ciel-soiree",
  couleurs: ["#ff5fa8", "#6fd3ff", "#ffc46b", "#7dffb2", "#c9a8ff", "#ff8f7a"],
};

const Soiree = {
  noms: null,
  joueurs: [],   // { nom, couleur, alt, serie, nb, vies }
  tour: 0,       // à qui de jouer

  // ----- Écran des joueurs -----
  menu() {
    if (!this.noms) {
      this.noms = lireStockage(SOIREE.cle, []);
      if (!Array.isArray(this.noms) || this.noms.length < 2) this.noms = ["Joueur 1", "Joueur 2"];
      this.noms = this.noms.slice(0, SOIREE.maxJoueurs).map((n) => String(n).slice(0, 14));
    }
    const zone = $("soiree-joueurs");
    zone.innerHTML = "";
    this.noms.forEach((n, i) => {
      const ligne = document.createElement("div");
      ligne.className = "soiree-nom";
      ligne.style.setProperty("--joueur", SOIREE.couleurs[i]);
      ligne.innerHTML = `<input type="text" maxlength="14" autocomplete="off" spellcheck="false" aria-label="Nom du joueur ${i + 1}">`;
      const champ = ligne.firstChild;
      champ.value = n;
      champ.oninput = () => { this.noms[i] = champ.value; ecrireStockage(SOIREE.cle, this.noms); };
      if (this.noms.length > 2) {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = "✕";
        b.setAttribute("aria-label", `Retirer le joueur ${i + 1}`);
        b.onclick = () => { this.noms.splice(i, 1); this.changer(); };
        ligne.appendChild(b);
      }
      zone.appendChild(ligne);
    });
    $("btn-soiree-ajouter").classList.toggle("cache", this.noms.length >= SOIREE.maxJoueurs);
    $("ecran-titre").classList.add("cache");
    $("ecran-fin-soiree").classList.add("cache");
    $("ecran-soiree").classList.remove("cache");
  },
  changer() { ecrireStockage(SOIREE.cle, this.noms); this.menu(); },
  ajouter() {
    let n = 1;
    while (this.noms.includes("Joueur " + n)) n++;
    this.noms.push("Joueur " + n);
    this.changer();
  },

  // ----- La partie -----
  commencer() {
    this.joueurs = this.noms.map((n, i) => ({
      nom: n.trim() || `Joueur ${i + 1}`, couleur: SOIREE.couleurs[i], alt: 0, serie: 0, nb: 0, vies: SOIREE.vies,
    }));
    Ascension.arreter();
    Object.assign(Ascension, {
      soiree: true, duJour: false, defi: false, compte: false, rival: null,
      graine: String(Math.random()), ids: [], essai: 1, recordPasse: false, recordProche: false,
    });
    MODE = "ascension";
    document.body.classList.add("mode-ascension", "mode-soiree");
    for (const id of ["ecran-soiree", "ecran-titre", "ecran-fin-soiree"]) $(id).classList.add("cache");
    Monde.reinitialiser();
    Son.decollage();
    this.tour = 0;
    this.annoncer();
  },

  // L'ami le plus haut, affiché dans le ciel comme un rival à dépasser
  meneur(j) {
    const m = this.joueurs.filter((x) => x !== j).sort((a, b) => b.alt - a.alt)[0];
    return m && m.alt ? { nom: m.nom, alt: m.alt, passe: j.alt > m.alt, proche: true } : null;
  },

  // Avant chaque question : on laisse le temps de passer l'écran au bon joueur
  annoncer() {
    const j = this.joueurs[this.tour];
    Object.assign(Ascension, { alt: j.alt, serie: j.serie, nb: j.nb, rival: this.meneur(j) });
    Monde.allerA(j.alt);
    Ascension.majInfos();
    this.afficher();
    $("asc-barre").style.width = "100%";
    $("asc-temps").classList.remove("presse");
    $("asc-question").textContent = `Au tour de ${j.nom}`;
    radio(this.joueurs.filter((x) => x.vies).length === 1 ? `${j.nom}, dernier en vol. Monte le plus haut possible.`
      : j.vies === 1 ? `${j.nom}, dernière vie.` : `${j.nom}, prépare-toi.`);
    const b = document.createElement("button");
    b.className = "btn gros";
    b.id = "btn-soiree-pret";
    b.textContent = "Je suis prêt";
    b.onclick = () => Ascension.poser();
    $("asc-reponses").replaceChildren(b);
    b.focus();
  },

  // Appelé par Ascension.repondre (texte null = temps écoulé)
  juger(juste, reste, texte) {
    const j = this.joueurs[this.tour];
    if (juste) {
      j.serie++;
      j.nb++;
      const gain = Ascension.gain(reste, j.serie);
      j.alt += gain;
      Object.assign(Ascension, { alt: j.alt, serie: j.serie, nb: j.nb, rival: this.meneur(j) });
      Monde.allerA(j.alt);
      Son.montee();
      Ascension.majInfos();
      $("asc-numero").textContent = `+${fmt(gain)} m`;
      radio(`${j.nom} monte à ${fmt(j.alt)} m.`);
    } else {
      j.serie = 0;
      j.vies--;
      document.body.classList.remove("turbo");
      Son.descente();
      Monde.choc();
      radio(`${texte === null ? "Temps écoulé" : "Mauvaise réponse"}. ${j.vies ? `${j.nom} perd une vie.` : `${j.nom} est éliminé à ${fmt(j.alt)} m.`}`);
    }
    this.afficher();
    Ascension.suite = setTimeout(() => this.suivant(), juste ? 1400 : 2600);
  },

  suivant() {
    if (this.terminee()) { this.finir(); return; }
    do this.tour = (this.tour + 1) % this.joueurs.length; while (!this.joueurs[this.tour].vies);
    this.annoncer();
  },

  // Fini si plus personne ne vole, ou si le dernier en vol est déjà devant tout le monde
  terminee() {
    const enVol = this.joueurs.filter((j) => j.vies);
    if (enVol.length > 1) return false;
    return !enVol.length || this.joueurs.every((j) => j === enVol[0] || j.alt < enVol[0].alt);
  },

  afficher() {
    const zone = $("soiree-tableau");
    zone.innerHTML = "";
    this.joueurs.forEach((j, i) => {
      const d = document.createElement("div");
      d.className = (i === this.tour ? "joue " : "") + (j.vies ? "" : "elimine");
      d.style.setProperty("--joueur", j.couleur);
      d.innerHTML = `<b></b><span>${fmt(j.alt)} m</span><small>${j.vies ? "♥".repeat(j.vies) : "Éliminé"}</small>`;
      d.firstChild.textContent = j.nom;
      zone.appendChild(d);
    });
  },

  // ----- Classement -----
  finir() {
    Ascension.arreter();
    document.body.classList.remove("turbo");
    const bonnes = this.joueurs.reduce((s, j) => s + j.nb, 0);
    const gain = bonnes * SOIREE.jetons;
    if (gain) Plateforme.ajouterCredits(gain);
    if (bonnes) Plateforme.enregistrerPartie(false);
    majCredits(gain > 0);
    const rangs = [...this.joueurs].sort((a, b) => b.alt - a.alt);
    const premiers = rangs.filter((j) => j.alt === rangs[0].alt);
    $("soiree-titre").textContent = premiers.length === 1 ? `${premiers[0].nom} gagne` : "Égalité";
    $("soiree-altitude").textContent = `${fmt(rangs[0].alt)} m`;
    $("soiree-classement").innerHTML = "";
    for (const j of rangs) {
      const place = rangs.findIndex((x) => x.alt === j.alt) + 1; // même altitude, même place
      const d = document.createElement("div");
      d.style.setProperty("--joueur", j.couleur);
      d.innerHTML = `<em>${place}</em><b></b><small>${j.nb} bonne${j.nb > 1 ? "s" : ""} réponse${j.nb > 1 ? "s" : ""}</small><span>${fmt(j.alt)} m</span>`;
      d.querySelector("b").textContent = j.nom;
      $("soiree-classement").appendChild(d);
    }
    $("soiree-jetons").textContent = gain ? `💰 +${gain} jeton${gain > 1 ? "s" : ""}` : "";
    Son.record();
    $("ecran-fin-soiree").classList.remove("cache");
    $("btn-soiree-rejouer").focus();
  },

  quitter() {
    Ascension.soiree = false;
    document.body.classList.remove("mode-soiree");
  },
};

$("btn-soiree").onclick = () => { Son.init(); Soiree.menu(); };
$("btn-soiree-ajouter").onclick = () => Soiree.ajouter();
$("btn-soiree-jouer").onclick = () => Soiree.commencer();
$("btn-soiree-rejouer").onclick = () => Soiree.commencer();
$("btn-soiree-noms").onclick = () => Soiree.menu();
$("btn-soiree-retour").onclick = () => $("btn-asc-modes").click();
$("btn-soiree-modes").onclick = () => $("btn-asc-modes").click();

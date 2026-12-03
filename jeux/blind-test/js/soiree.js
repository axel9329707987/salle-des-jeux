// =====================================================================
//  MODE SOIRÉE — 2 à 6 joueurs sur le même écran
//  Le premier qui buzze coupe la musique et voit les 4 propositions.
//  Bonne réponse : points. Erreur : points perdus et bloqué pour la manche.
//  Se charge avant game.js : ses fonctions ne sont appelées qu'une fois le jeu lancé.
// =====================================================================

const SOIREE = {
  duree: 28,            // secondes de musique (l'extrait dure 30 s)
  tempsReponse: 7,      // secondes pour répondre après avoir buzzé
  points: { base: 100, vitesse: 100 },  // 100 + jusqu'à 100 si très rapide
  erreur: 75,           // points perdus si on se trompe (buzzer au hasard ne rapporte rien)
  jetons: 2,            // par musique trouvée, tous joueurs confondus
  maxJoueurs: 6,
  cle: "blind-test-soiree",
  // Une touche de clavier et une couleur par joueur (touches éloignées les unes des autres)
  touches: ["a", "p", "v", "n", "t", "i"],
  couleurs: ["#9dff2e", "#4ac8ff", "#ff5c8a", "#ffc93c", "#b98cff", "#ff8a3c"],
};

const Soiree = {
  joueurs: [],   // pendant une partie : { nom, score, trouves, bloque }
  noms: null,    // noms du menu

  // ----- Menu : les joueurs -----
  menu() {
    if (!this.noms) {
      try { this.noms = JSON.parse(localStorage.getItem(SOIREE.cle)); } catch (e) { /* illisible : on repart à zéro */ }
      if (!Array.isArray(this.noms) || this.noms.length < 2) this.noms = ["Joueur 1", "Joueur 2"];
      this.noms = this.noms.slice(0, SOIREE.maxJoueurs).map((n) => String(n).slice(0, 14));
    }
    $("panneau-soiree").classList.toggle("cache", reglages.mode !== "soiree");
    $("aide-muet").classList.toggle("cache", reglages.mode !== "muet");
    const zone = $("soiree-joueurs");
    zone.innerHTML = this.noms.map((n, i) => `
      <div class="soiree-nom" style="--joueur:${SOIREE.couleurs[i]}">
        <kbd>${SOIREE.touches[i].toUpperCase()}</kbd>
        <input type="text" maxlength="14" value="${echapper(n)}" aria-label="Nom du joueur ${i + 1}" spellcheck="false" autocomplete="off">
        ${this.noms.length > 2 ? `<button type="button" aria-label="Retirer ce joueur">✕</button>` : ""}
      </div>`).join("")
      + (this.noms.length < SOIREE.maxJoueurs ? `<button type="button" class="btn secondaire" id="soiree-ajouter">+ Joueur</button>` : "");
    zone.querySelectorAll(".soiree-nom").forEach((ligne, i) => {
      ligne.querySelector("input").addEventListener("input", (e) => { this.noms[i] = e.target.value; this.garderNoms(); });
      const b = ligne.querySelector("button");
      if (b) b.addEventListener("click", () => { this.noms.splice(i, 1); this.garderNoms(); this.menu(); });
    });
    const plus = $("soiree-ajouter");
    if (plus) plus.addEventListener("click", () => {
      let n = 1;
      while (this.noms.includes("Joueur " + n)) n++;
      this.noms.push("Joueur " + n);
      this.garderNoms();
      this.menu();
    });
  },
  garderNoms() { try { localStorage.setItem(SOIREE.cle, JSON.stringify(this.noms)); } catch (e) { /* tant pis */ } },

  // ----- Début de partie -----
  commencer() {
    this.joueurs = this.noms.map((n, i) => ({ nom: n.trim() || `Joueur ${i + 1}`, score: 0, trouves: 0, bloque: false }));
    $("soiree-buzzers").innerHTML = this.joueurs.map((j, i) => `
      <button type="button" data-i="${i}" style="--joueur:${SOIREE.couleurs[i]}">
        <kbd>${SOIREE.touches[i].toUpperCase()}</kbd><b>${echapper(j.nom)}</b><span></span>
      </button>`).join("");
    // pointerdown : plus rapide qu'un clic, et plusieurs doigts à la fois
    $("soiree-buzzers").querySelectorAll("button").forEach((b) =>
      b.addEventListener("pointerdown", (e) => { e.preventDefault(); this.buzzer(Number(b.dataset.i)); }));
    this.afficher();
  },

  // ----- Une manche -----
  preparer() {
    for (const j of this.joueurs) j.bloque = false;
    $("zone-qcm").classList.add("cache");
    $("soiree-annonce").textContent = "Écoutez bien…";
    this.afficher();
  },
  ouvrir() {
    $("soiree-annonce").textContent = "Buzzez dès que vous savez !";
    this.afficher();
  },
  peutBuzzer(i) {
    return !!(manche && manche.debut && !manche.fini && manche.buzzeur == null && this.joueurs[i] && !this.joueurs[i].bloque);
  },

  buzzer(i) {
    if (!this.peutBuzzer(i)) return;
    manche.buzzeur = i;
    manche.pause = performance.now();
    cancelAnimationFrame(manche.minuteur);
    Son.pause();
    Son.bruits.go();
    $("btn-passer").disabled = true;
    $("soiree-annonce").textContent = `${this.joueurs[i].nom} répond !`;
    $("zone-qcm").classList.remove("cache");
    // Un doigt qui visait un buzzer ne doit pas cocher une réponse par accident
    const ici = manche;
    this.activerReponses(false);
    setTimeout(() => { if (ici === manche && manche.buzzeur === i && !manche.fini) this.activerReponses(true); }, 250);
    this.afficher();
    this.compter();
  },
  activerReponses(oui) {
    $("propositions").querySelectorAll("button").forEach((b) => (b.disabled = !oui || b.classList.contains("barre")));
  },

  // Le temps pour répondre (la barre du minuteur change de rôle)
  compter() {
    if (!manche || manche.fini || manche.buzzeur == null) return;
    const reste = SOIREE.tempsReponse - (performance.now() - manche.pause) / 1000;
    if (reste <= 0) { this.rater(null); return; }
    $("minuteur-barre").style.transform = `scaleX(${reste / SOIREE.tempsReponse})`;
    $("minuteur-texte").textContent = Math.ceil(reste) + " s pour répondre";
    $("minuteur").classList.toggle("urgent", reste < 3);
    manche.minuteur = requestAnimationFrame(() => this.compter());
  },

  repondre(k) {
    const b = $("propositions").querySelector(`[data-i="${k}"]`);
    if (!manche || manche.fini || manche.buzzeur == null || !b || b.disabled) return;
    if (manche.options[k] !== manche.morceau) { this.rater(k); return; }
    const j = this.joueurs[manche.buzzeur];
    cancelAnimationFrame(manche.minuteur);
    manche.debut += performance.now() - manche.pause; // la pause ne compte pas
    const p = Math.round(SOIREE.points.base + SOIREE.points.vitesse * (tempsRestant() / manche.duree));
    j.score += p;
    j.trouves++;
    manche.gagnant = manche.buzzeur;
    manche.titre = manche.artiste = true;
    manche.points = p;
    flotter(`+${p}`);
    Son.reprendre(); // on profite de la fin du morceau
    finManche();
  },

  // Mauvaise réponse (k) ou trop tard (null)
  rater(k) {
    cancelAnimationFrame(manche.minuteur);
    const j = this.joueurs[manche.buzzeur];
    j.score -= SOIREE.erreur;
    j.bloque = true;
    manche.debut += performance.now() - manche.pause;
    manche.buzzeur = null;
    if (k !== null) $("propositions").querySelector(`[data-i="${k}"]`).classList.add("barre");
    this.activerReponses(false);
    flash("faux");
    flotter(`−${SOIREE.erreur}`);
    if (this.joueurs.every((x) => x.bloque)) { Son.reprendre(); finManche(); return; }
    Son.bruits.faux();
    $("zone-qcm").classList.add("cache");
    $("minuteur").classList.remove("urgent");
    $("soiree-annonce").textContent = `${k === null ? "Trop tard" : "Raté"}, ${j.nom} ! Aux autres…`;
    $("btn-passer").disabled = false;
    Son.reprendre();
    this.afficher();
    tic();
  },

  // Après la révélation : qui a trouvé ?
  finDeManche() {
    const g = this.joueurs[manche.gagnant];
    $("rev-verdict").textContent = g ? `${g.nom} a trouvé !` : "Personne n'a trouvé";
    if (g) $("rev-points").textContent = `+${manche.points} points`;
    $("soiree-annonce").textContent = "";
    $("zone-qcm").classList.add("cache");
    this.afficher();
  },

  afficher() {
    const max = Math.max(...this.joueurs.map((j) => j.score));
    $("soiree-buzzers").querySelectorAll("button").forEach((b, i) => {
      const j = this.joueurs[i];
      b.querySelector("span").textContent = `${j.score} pts`;
      b.classList.toggle("pret", this.peutBuzzer(i));
      b.classList.toggle("bloque", j.bloque);
      b.classList.toggle("repond", !!manche && manche.buzzeur === i && !manche.fini);
      b.classList.toggle("gagnant", !!manche && manche.fini && manche.gagnant === i);
      b.classList.toggle("tete", max > 0 && j.score === max);
    });
  },

  // ----- Fin de partie : le podium -----
  fin() {
    const trouves = partie.trouves;
    const gain = trouves * SOIREE.jetons;
    if (gain) Plateforme.ajouterCredits(gain);
    if (trouves) Plateforme.enregistrerPartie(false); // une partie jouée, mais ni victoire ni boîte : on est plusieurs
    majCredits(gain > 0);
    const rangs = this.joueurs.map((j, i) => ({ ...j, i })).sort((a, b) => b.score - a.score || b.trouves - a.trouves);
    // Ex æquo : même place
    const place = (j) => rangs.findIndex((x) => x.score === j.score && x.trouves === j.trouves);
    const premiers = rangs.filter((j) => place(j) === 0);
    $("fin-titre").textContent = premiers.length === 1 ? `${premiers[0].nom} gagne !` : "Égalité !";
    $("soiree-podium").innerHTML = rangs.map((j) => `
      <div class="rang-${place(j) + 1}" style="--joueur:${SOIREE.couleurs[j.i]}">
        <em>${place(j) + 1}</em>
        <b>${echapper(j.nom)}</b>
        <small>${j.trouves} trouvée${j.trouves > 1 ? "s" : ""}</small>
        <span>${j.score} pts</span>
      </div>`).join("");
    $("fin-record").textContent = "";
    $("fin-credits").textContent = gain ? `+${jetons(gain)}` : "";
  },

  // Les touches du clavier
  touche(e) {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || !partie || partie.mode !== "soiree") return;
    const i = SOIREE.touches.indexOf(e.key.toLowerCase());
    if (i >= 0) { e.preventDefault(); this.buzzer(i); }
  },
};

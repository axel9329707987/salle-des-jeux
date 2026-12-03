// =====================================================================
//  PROGRAMME DU JOUR — 4 choses à faire chaque jour, en haut de l'accueil
//  Cadeau, vol du jour, un jeu choisi par la date, un défi. Tout fait = bonus.
// =====================================================================

const PROGRAMME = {
  bonus: 40, // jetons quand tout est fait
  // Le jeu change chaque jour, dans cet ordre (Plein Ciel a déjà son vol du jour)
  jeux: ["blind-test", "derniere-maree", "las-petas", "boum-island"],
};

const Programme = {
  aujourdhui() { return dateTexte(Plateforme.maintenant()); },

  jeuDuJour() {
    const d = Plateforme.maintenant();
    const n = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    return PROGRAMME.jeux[n % PROGRAMME.jeux.length];
  },

  // Le vol du jour est rangé par Plein Ciel (voir vol-du-jour.js)
  vol() {
    try {
      const v = JSON.parse(localStorage.getItem("plein-ciel-vol-du-jour"));
      return v && v.date === this.aujourdhui() ? v : null;
    } catch (e) { return null; }
  },

  etapes() {
    const jeu = this.jeuDuJour(), nomJeu = JEUX_DU_CLUB[jeu], vol = this.vol();
    const defis = Plateforme.etatDefis().jour;
    const nb = defis.filter((x) => x.fini).length;
    return [
      { id: "cadeau", nom: "Cadeau du jour", fait: !Plateforme.etatCadeau().disponible, texte: "À récupérer", fini: "Récupéré", bouton: "Récupérer" },
      { id: "vol", nom: "Vol du jour", fait: !!vol, texte: "Plein Ciel, un seul essai", fini: vol ? `${vol.alt.toLocaleString("fr-FR")} m` : "", bouton: "Jouer", lien: "jeux/plein-ciel/index.html#vol-du-jour" },
      { id: "jeu", nom: nomJeu, fait: (Club.etat().parJeu[jeu] || 0) > 0, texte: jeu === "las-petas" ? "Joue 10 coups au casino" : "Joue une partie", fini: "Partie jouée", bouton: "Jouer", lien: `jeux/${jeu}/index.html` },
      { id: "defi", nom: "Un défi du jour", fait: nb > 0, texte: "Réussis-en un sur trois", fini: `${nb} sur ${defis.length} réussi${nb > 1 ? "s" : ""}`, bouton: "Voir" },
    ];
  },

  recupere() { return Plateforme.charger().programme === this.aujourdhui(); },

  reclamer() {
    if (this.recupere() || !this.etapes().every((e) => e.fait)) return 0;
    const d = Plateforme.charger();
    d.programme = this.aujourdhui();
    d.credits += PROGRAMME.bonus;
    d.stats.creditsGagnes += PROGRAMME.bonus;
    Plateforme.sauver();
    return PROGRAMME.bonus;
  },
};

function afficherProgramme() {
  const etapes = Programme.etapes(), nb = etapes.filter((e) => e.fait).length, pris = Programme.recupere();
  $("bloc-programme").innerHTML = `
    <div class="bloc-titre"><h2>${ic("calendrier")}Programme du jour</h2><span class="reste">${pris ? "terminé" : `${nb} sur ${etapes.length}`}</span></div>
    <ol class="programme">${etapes.map((e) => `
      <li class="${e.fait ? "fait" : ""}">${ic(e.fait ? "check" : "rond")}
        <span><b>${e.nom}</b><small>${e.fait ? e.fini : e.texte}</small></span>
        ${e.fait ? "" : e.lien ? `<a class="defi-jouer" href="${e.lien}">${e.bouton}${ic("fleche")}</a>` : `<button class="defi-jouer" data-etape="${e.id}">${e.bouton}</button>`}
      </li>`).join("")}</ol>
    ${nb === etapes.length && !pris
      ? `<button class="action brille" id="btn-programme">Récupérer le bonus de ${jetons(PROGRAMME.bonus)}</button>`
      : `<p class="bonus-defis${pris ? " fini" : ""}">${ic("etoile")}${pris ? "Bonus récupéré. À demain !" : `Tout faire rapporte <b>+${PROGRAMME.bonus}</b> jetons.`}</p>`}`;
  const bouton = (id) => $("bloc-programme").querySelector(`[data-etape="${id}"]`);
  if (bouton("cadeau")) bouton("cadeau").onclick = reclamerCadeau;
  if (bouton("defi")) bouton("defi").onclick = () => $("bloc-defis").scrollIntoView({ behavior: "smooth", block: "center" });
  if ($("btn-programme")) $("btn-programme").onclick = () => {
    const n = Programme.reclamer();
    if (n) {
      [659, 784, 1047, 1319].forEach((f, i) => note(f, 0.25, i * 0.1));
      toast(`Programme terminé : +${jetons(n)}`);
      majEntete(true);
    }
    afficherProgramme();
    afficherStats();
  };
}

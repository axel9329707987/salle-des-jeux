// =====================================================================
//  ACCUEIL — carte de membre (rang) et page Club. Les règles sont dans club.js
// =====================================================================

function majRang() {
  const c = Club.etat(), r = Club.rang(), suivant = Club.rangSuivant();
  $("rang-joueur").textContent = r.nom;
  $("rang-joueur").style.setProperty("--rang", r.couleur);
  $("reputation-rempli").style.width = `${suivant ? Math.round(((c.pts - r.depuis) / (suivant.depuis - r.depuis)) * 100) : 100}%`;
  $("reputation-txt").textContent = suivant ? `Réputation ${c.pts}/${suivant.depuis}` : `Réputation ${c.pts}`;
}

function afficherClub() {
  const c = Club.etat(), actuel = Club.indiceRang(c.pts), suivant = Club.rangSuivant();

  // ----- Les rangs -----
  $("club-rang").innerHTML = `
    <div class="bloc-titre"><h2>${ic("etoile")}Ton rang</h2><span class="reste">${suivant ? `${suivant.depuis - c.pts} points avant ${suivant.nom}` : "Rang le plus haut"}</span></div>
    <ol class="echelle">${RANGS.map((r, i) => `
      <li class="${i < actuel ? "passe" : i === actuel ? "actuel" : ""}" style="--rang:${r.couleur}">
        <b>${r.nom}</b><small>${r.depuis}</small>${r.jetons ? `<span>+${r.jetons}${JETON}</span>` : ""}
      </li>`).join("")}</ol>`;

  // ----- Aujourd'hui, jeu par jeu -----
  const nb = Object.keys(c.parJeu).length;
  const lignes = Object.entries(JEUX_DU_CLUB).map(([id, nom]) => {
    const n = c.parJeu[id] || 0, points = REPUTATION.parties[n] || 0;
    return `<li class="defi${points ? "" : " fini"}">
      <div class="defi-haut"><span>${ic(points ? "rond" : "check")}${nom}</span><b>${points ? `+${points} prochaine partie` : "fini pour aujourd'hui"}</b></div>
      <div class="defi-bas"><div class="defi-barre"><div style="width:${Math.min(100, (n / REPUTATION.parties.length) * 100)}%"></div></div>
        <small>${Math.min(n, REPUTATION.parties.length)}/${REPUTATION.parties.length}</small>
        <a class="defi-jouer" href="jeux/${id}/index.html">Jouer${ic("fleche")}</a></div>
    </li>`;
  }).join("");
  const varietes = Object.entries(REPUTATION.variete).map(([k, p]) => `${k} jeux : <b>+${p}</b>${nb >= k ? " ✓" : ""}`).join(" · ");
  $("club-jour").innerHTML = `
    <div class="bloc-titre"><h2>${ic("calendrier")}Réputation du jour</h2><span class="reste">${nb} jeu${nb > 1 ? "x" : ""} joué${nb > 1 ? "s" : ""}</span></div>
    <ul class="liste-defis">${lignes}</ul>
    <p class="bonus-defis">${ic("etoile")}Varie tes jeux. ${varietes}</p>
    <p class="aide-cadeau">Une victoire ajoute ${REPUTATION.victoire} points. Un défi du jour en donne ${REPUTATION.defiJour}, un défi de la semaine ${REPUTATION.defiSemaine}.</p>`;

  // ----- Les succès -----
  const groupes = [...new Set(SUCCES_CLUB.map((s) => s.groupe))];
  const faits = SUCCES_CLUB.filter((s) => c.succes[s.id]).length;
  $("club-succes").innerHTML = `<div class="bloc-titre titre-succes"><h2>${ic("cible")}Succès</h2><span class="reste">${faits}/${SUCCES_CLUB.length}</span></div>` +
    groupes.map((g) => `<h3 class="groupe-succes">${g}</h3><ul class="grille-succes">${SUCCES_CLUB.filter((s) => s.groupe === g).map((s) => {
      const fait = !!c.succes[s.id], p = fait ? s.but : Club.progres(s);
      return `<li class="defi${fait ? " fini" : ""}">
        <div class="defi-haut"><span>${ic(fait ? "check" : "rond")}<strong>${s.nom}</strong></span><b>+${s.jetons}${JETON}</b></div>
        <p>${s.texte} <em>+${s.rep} réputation</em></p>
        <div class="defi-bas"><div class="defi-barre"><div style="width:${(p / s.but) * 100}%"></div></div><small>${p}/${s.but}</small></div>
      </li>`;
    }).join("")}</ul>`).join("");
}

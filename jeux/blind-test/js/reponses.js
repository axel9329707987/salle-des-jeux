// =====================================================================
//  RÉPONSES — vérifie ce que le joueur tape au clavier
//  On est gentil avec l'orthographe : pas d'accents, pas de majuscules, petites fautes acceptées,
//  on ignore « (Remastered 2011) », « feat. … », « - Radio Edit »…
//  Une seule saisie peut trouver l'artiste ET le titre (« queen bohemian rhapsody »).
// =====================================================================

const Reponses = (() => {
  // Texte « nettoyé » : minuscules, sans accents ni ponctuation
  function nettoyer(t) {
    return (t || "")
      .toLowerCase()
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/&/g, " et ")
      .replace(/['’`´]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  // Enlève les morceaux de titre qui ne font pas partie du « vrai » nom
  function simplifierTitre(titre) {
    return (titre || "")
      .replace(/\s*[\(\[][^\)\]]*[\)\]]/g, "")             // (feat. X), [Remastered]
      .replace(/\s+-\s+.*$/, "")                            // - Radio Edit, - Live
      .replace(/\s+(feat|ft|featuring)\.?\s+.*$/i, "")      // feat. X sans parenthèses
      .trim() || titre;
  }

  // Un nom peut avoir plusieurs formes acceptées : « Daft Punk » ou « Daft Punk & Pharrell » → chaque artiste
  function formesArtiste(nom) {
    const formes = new Set([nom]);
    for (const p of nom.split(/\s*(?:,|&| x | et | and | feat\.? | ft\.? | featuring )\s*/i)) {
      if (!p.trim()) continue;
      formes.add(p.trim());
      // « Michel Sardou » → « Sardou » suffit (nom de famille d'au moins 5 lettres)
      const mots = p.trim().split(/\s+/);
      if (mots.length === 2 && mots[1].length >= 5) formes.add(mots[1]);
    }
    return [...formes].map(nettoyer).filter(Boolean).flatMap(sansArticle);
  }
  function formesTitre(titre) {
    return [...new Set([titre, simplifierTitre(titre)])].map(nettoyer).filter(Boolean).flatMap(sansArticle);
  }
  // « The Beatles » → on accepte aussi « beatles »
  function sansArticle(t) {
    const m = t.match(/^(the|le|la|les|l) (.{3,})$/);
    return m ? [t, m[2]] : [t];
  }

  function distance(a, b) {
    if (a === b) return 0;
    const ligne = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let prec = ligne[0];
      ligne[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const tmp = ligne[j];
        ligne[j] = Math.min(ligne[j] + 1, ligne[j - 1] + 1, prec + (a[i - 1] === b[j - 1] ? 0 : 1));
        prec = tmp;
      }
    }
    return ligne[b.length];
  }

  // Fautes tolérées selon la longueur de la réponse
  const tolerance = (n) => (n <= 3 ? 0 : n <= 6 ? 1 : n <= 12 ? 2 : 3);

  // La saisie contient-elle cette réponse ? (en entier, ou un bout de la saisie ressemble à la réponse)
  function correspond(saisie, reponse) {
    if (!saisie || !reponse) return false;
    if (distance(saisie, reponse) <= tolerance(reponse.length)) return true;
    // La réponse se trouve telle quelle dans la saisie (mot entier)
    if ((" " + saisie + " ").includes(" " + reponse + " ")) return true;
    // Un groupe de mots de la saisie ressemble à la réponse (« queen bohemian rapsody »)
    const motsS = saisie.split(" "), nb = reponse.split(" ").length;
    for (let taille = Math.max(1, nb - 1); taille <= nb + 1; taille++) {
      for (let i = 0; i + taille <= motsS.length; i++) {
        const bout = motsS.slice(i, i + taille).join(" ");
        if (bout.length >= 3 && distance(bout, reponse) <= tolerance(reponse.length)) return true;
      }
    }
    return false;
  }

  // Renvoie { artiste: bool, titre: bool } pour une saisie
  function verifier(saisie, morceau) {
    const s = nettoyer(saisie);
    if (s.length < 2) return { artiste: false, titre: false };
    return {
      artiste: formesArtiste(morceau.artiste).some((f) => correspond(s, f)),
      titre: formesTitre(morceau.titre).some((f) => correspond(s, f)),
    };
  }

  // Indice : « D**t P**k » (première lettre de chaque mot)
  function indice(texte) {
    return simplifierTitre(texte).replace(/[A-Za-zÀ-ÿ0-9]+/g, (mot) => mot[0] + "•".repeat(Math.max(0, mot.length - 1)));
  }

  return { verifier, indice, simplifierTitre, nettoyer };
})();

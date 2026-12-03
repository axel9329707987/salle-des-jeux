// =====================================================================
//  AMBIANCE — les couleurs du jeu suivent la waveform équipée (Salle des jeux),
//  et une fine ligne d'onde bouge doucement en bas de l'écran (plus fort avec la musique).
//  Se charge après game.js.
// =====================================================================

const Ambiance = (() => {
  const canvas = $("fond-onde"), g = canvas.getContext("2d");
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let skin = null, couleurs = [], derniereCouleur = 0, dernierDessin = 0, niveau = 0;

  function lireSkin() {
    try { skin = Plateforme.equipe("bt-visu"); } catch (e) { skin = null; }
    colorer(performance.now());
  }
  function colorer(t) {
    derniereCouleur = t;
    couleurs = Skins.couleursVisu(skin, t / 1000);
    const s = document.documentElement.style;
    s.setProperty("--radium", couleurs[0]);
    s.setProperty("--theme2", couleurs[1]);
    Visu.couleurs(couleurs[0], couleurs[1]);
  }

  function taille() {
    const d = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * d);
    canvas.height = Math.round(canvas.offsetHeight * d);
    dessiner(performance.now());
  }

  function dessiner(t) {
    const W = canvas.width, H = canvas.height, s = t / 1000;
    let energie = 0;
    const spectre = Son.enLecture() ? Son.spectre() : null;
    if (spectre) { for (let i = 2; i < 12; i++) energie += spectre[i]; energie /= 2550; }
    niveau += (energie - niveau) * 0.12;
    g.clearRect(0, 0, W, H);
    const pas = Math.max(6, W / 160);
    for (let k = 0; k < 2; k++) {
      g.beginPath();
      for (let x = 0; x <= W + pas; x += pas) {
        const u = x / W, bord = Math.sin(Math.PI * Math.min(1, u)); // plate sur les côtés
        const y = H / 2 + H * (0.09 + niveau * 0.28) * bord * (Math.sin(u * 13 + s * 0.6 + k * 1.3) * 0.6 + Math.sin(u * 29 - s * 0.9 + k) * 0.4);
        if (x) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.strokeStyle = couleurs[k];
      g.globalAlpha = k ? 0.18 : 0.34;
      g.lineWidth = Math.max(1, H / 90);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  function boucle(t) {
    requestAnimationFrame(boucle);
    if (skin && skin.anime && t - derniereCouleur > 100) colorer(t);
    if (!calme && t - dernierDessin > 33) { dernierDessin = t; dessiner(t); }
  }

  lireSkin();
  addEventListener("resize", taille);
  addEventListener("pageshow", (e) => { if (e.persisted) lireSkin(); });
  taille();
  requestAnimationFrame(boucle);
  return { couleurs: () => couleurs };
})();

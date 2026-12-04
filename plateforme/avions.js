// =====================================================================
//  AVIONS ET TRAÎNÉES DE PLEIN CIEL
//  Partagé par le jeu (jeux/plein-ciel) et par la boutique (aperçus animés).
// =====================================================================
//  - MODELES  : la FORME de chaque avion (les couleurs viennent du CATALOGUE, plateforme.js)
//  - TRAINEES : l'EFFET de chaque traînée (rubans + particules)
//  Tous les avions sont dessinés tournés vers la droite, centrés sur (0, 0), ~115 px de long.
// =====================================================================

const AvionsCiel = (() => {
  const alea = (a, b) => a + Math.random() * (b - a);

  // ---------- Lueurs pré-dessinées (une par couleur, gardées en mémoire) ----------
  const cacheLueurs = {};
  function lueur(rgb) { // rgb = "255,95,168"
    if (cacheLueurs[rgb]) return cacheLueurs[rgb];
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, `rgba(${rgb},1)`);
    grad.addColorStop(0.35, `rgba(${rgb},0.45)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return (cacheLueurs[rgb] = c);
  }

  function glow(ctx, rgb, x, y, taille, alpha = 1) {
    const avant = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = alpha;
    ctx.drawImage(lueur(rgb), x - taille / 2, y - taille / 2, taille, taille);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = avant;
  }

  // ---------- Peinture : chaque pièce prend la lumière du ciel ----------
  // e = état : { T, vitesse, sortieRoues (0 à 1), pousse (0 à 1 : turbo), effort (-1 à 1 : l'aile plie),
  //              lumiere: { teinte: "r,g,b", nuit: 0 à 1 } }
  const chemins = {};
  const P = (s) => chemins[s] || (chemins[s] = new Path2D(s)); // tracé SVG, gardé en mémoire

  function degrade(ctx, haut, bas, ...couleurs) {
    const g = ctx.createLinearGradient(0, haut, 0, bas);
    couleurs.forEach((c, i) => g.addColorStop(i / (couleurs.length - 1), c));
    return g;
  }
  // Une pièce : sa couleur, puis un voile bleu si la nuit tombe
  function piece(ctx, trace, couleur, e) {
    const p = P(trace);
    ctx.fillStyle = couleur; ctx.fill(p);
    if (e.lumiere.nuit > 0.02) { ctx.fillStyle = `rgba(16, 20, 66, ${e.lumiere.nuit * 0.5})`; ctx.fill(p); }
  }
  // Une aile : dégradée, avec le bord éclairé par le ciel
  function aile(ctx, trace, c, e, haut, bas, loin = false) {
    piece(ctx, trace, loin ? c.bas : degrade(ctx, haut, bas, c.aileClair, c.aile, c.bas), e);
    if (loin) return;
    ctx.strokeStyle = `rgba(${e.lumiere.teinte}, 0.55)`; ctx.lineWidth = 1; ctx.lineJoin = "round";
    ctx.stroke(P(trace));
  }
  // Le fuselage : volume, décor collé dessus, ombre sous le ventre, lumière sur le dos
  function fuselage(ctx, trace, c, e, haut, bas, decor) {
    const p = P(trace);
    piece(ctx, trace, degrade(ctx, haut, bas, c.haut, c.milieu, c.milieu, c.bas), e);
    ctx.save();
    ctx.clip(p);
    if (decor) { decor(); if (e.lumiere.nuit > 0.02) { ctx.fillStyle = `rgba(16, 20, 66, ${e.lumiere.nuit * 0.18})`; ctx.fillRect(-90, -50, 180, 100); } }
    ctx.fillStyle = degrade(ctx, haut + (bas - haut) * 0.5, bas, "rgba(20, 8, 50, 0)", "rgba(20, 8, 50, 0.38)");
    ctx.fillRect(-90, haut, 180, bas - haut);
    // Le contour est coupé par le fuselage : il ne reste qu'un liseré de lumière à l'intérieur
    ctx.strokeStyle = degrade(ctx, haut, haut + (bas - haut) * 0.6, `rgba(${e.lumiere.teinte}, 0.95)`, `rgba(${e.lumiere.teinte}, 0)`);
    ctx.lineWidth = 3.4; ctx.stroke(p);
    ctx.restore();
  }
  function verriere(ctx, trace, c, e, haut, bas, reflet) {
    const allumee = e.lumiere.nuit > 0.3;
    ctx.fillStyle = allumee ? degrade(ctx, haut, bas, "#ffe9b8", "#ffb765") : degrade(ctx, haut, bas, "#f4fbff", c.vitre, "#34587f");
    ctx.fill(P(trace));
    ctx.strokeStyle = "rgba(30, 12, 60, 0.35)"; ctx.lineWidth = 1; ctx.stroke(P(trace));
    if (reflet) { ctx.strokeStyle = "rgba(255, 255, 255, 0.85)"; ctx.lineWidth = 1.6; ctx.lineCap = "round"; ctx.stroke(P(reflet)); }
    if (allumee) glow(ctx, "255,200,120", 20, (haut + bas) / 2, 46, 0.4 * e.lumiere.nuit);
  }
  function bande(ctx, trace, couleur, epaisseur) { ctx.strokeStyle = couleur; ctx.lineWidth = epaisseur; ctx.lineCap = "butt"; ctx.stroke(P(trace)); }

  function helice(ctx, x, y, r, e, couleur) {
    ctx.fillStyle = couleur;
    ctx.beginPath(); ctx.moveTo(x - 4, y - 5); ctx.quadraticCurveTo(x + 6, y - 2, x + 6, y); ctx.quadraticCurveTo(x + 6, y + 2, x - 4, y + 5); ctx.fill();
    if (e.vitesse > 40) { // elle tourne vite : un disque flou
      ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
      ctx.beginPath(); ctx.ellipse(x, y, 4, r, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.5)"; ctx.lineWidth = 1.2;
      const a = e.T * 23;
      ctx.beginPath(); ctx.ellipse(x, y, 4, r, 0, a, a + 1.1); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, y, 4, r, 0, a + 3.14, a + 4.24); ctx.stroke();
    } else {
      const h = Math.abs(Math.sin(e.T * (1.5 + e.vitesse * 0.2))) * r;
      ctx.fillStyle = "rgba(60, 40, 80, 0.8)";
      ctx.beginPath(); ctx.ellipse(x, y, 1.8, h + 3, 0, 0, 7); ctx.fill();
    }
  }
  function roues(ctx, sortie, avant = 16, arriere = -40, yAr = 4) {
    if (sortie <= 0) return;
    ctx.strokeStyle = "#4a3a60"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(avant - 3, 7); ctx.lineTo(avant, 8 + 9 * sortie); ctx.moveTo(arriere, yAr - 4); ctx.lineTo(arriere - 2, yAr + 12 * sortie); ctx.stroke();
    ctx.fillStyle = "#1c1230";
    ctx.beginPath(); ctx.arc(avant, 8 + 9 * sortie, 4.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(arriere - 2, yAr + 13 * sortie, 3, 0, 7); ctx.fill();
    ctx.fillStyle = "#a99cc0";
    ctx.beginPath(); ctx.arc(avant, 8 + 9 * sortie, 1.6, 0, 7); ctx.fill();
  }
  function flamme(ctx, x, y, h, e, rgb) {
    const l = 16 + (e.vitesse / 190) * 14 + e.pousse * 26 + Math.sin(e.T * 40) * 3;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const [k, a] of [[1, 0.55], [0.55, 0.9]]) {
      const g = ctx.createLinearGradient(x, 0, x - l * k, 0);
      g.addColorStop(0, `rgba(${k < 1 ? "255,255,255" : rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x, y - h * k); ctx.quadraticCurveTo(x - l * k * 0.5, y - h * k, x - l * k, y); ctx.quadraticCurveTo(x - l * k * 0.5, y + h * k, x, y + h * k); ctx.fill();
    }
    ctx.restore();
  }

  // ---------- Les avions ----------
  // La forme d'un avion : « forme » dans le CATALOGUE, sinon « modele » (qui donne aussi son moteur et son vol)
  const MODELES = {
    // Libellule : fine et élancée, verrière bulle
    helice: {
      queue: [-60, -3],
      feux: [[-64, -31], [-32, 16]],
      dessiner(ctx, c, e) {
        roues(ctx, e.sortieRoues);
        aile(ctx, "M14 -8 L-3 -25 C-7 -29 -15 -29 -17 -26 L-10 -7Z", c, e, -28, -6, true);
        piece(ctx, "M-57 -3 C-63 -13 -68 -23 -66 -31 C-57 -33 -50 -27 -46 -18 L-33 -7Z", degrade(ctx, -32, -4, c.bande, c.queue, c.queue), e);
        fuselage(ctx, "M-62 -4 C-38 -11 -8 -15 18 -14 C40 -13 56 -8 58 0 C57 8 42 11 22 11 C-8 11 -38 4 -62 -4Z", c, e, -15, 11, () => {
          bande(ctx, "M-62 1 C-20 5 20 6 60 -1", c.bande, 3.2);
          ctx.fillStyle = c.bande; ctx.fillRect(50, -15, 12, 30);
        });
        verriere(ctx, "M2 -13 C8 -27 30 -27 40 -10 C28 -13 14 -14 2 -13Z", c, e, -25, -10, "M10 -18 C15 -23 22 -23 27 -21");
        piece(ctx, "M-42 -5 L-64 3 C-69 5 -67 8 -61 7 L-34 0Z", degrade(ctx, -5, 7, c.aileClair, c.aile), e);
        aile(ctx, "M24 1 L-17 16 C-25 19 -34 19 -35 15 L-10 0Z", c, e, 0, 18);
        helice(ctx, 60, 0, 22, e, c.haut);
      },
    },

    // Corsaire : trapu, gros nez rond, ailes en mouette
    corsaire: {
      queue: [-56, -4],
      feux: [[-55, -29], [-32, 14]],
      dessiner(ctx, c, e) {
        roues(ctx, e.sortieRoues, 12, -40, 4);
        aile(ctx, "M20 -10 L10 -17 L-2 -14 L-20 -25 C-25 -27 -28 -24 -25 -21 L-6 -8Z", c, e, -26, -8, true);
        piece(ctx, "M-52 -4 C-58 -14 -62 -26 -54 -30 C-45 -33 -40 -24 -34 -9Z", degrade(ctx, -31, -5, c.queue, c.queue, c.milieu), e);
        fuselage(ctx, "M-58 -4 C-42 -11 -18 -15 4 -16 L40 -17 C53 -16 57 -9 57 -1 C57 9 52 14 40 14 C6 15 -34 8 -58 -4Z", c, e, -17, 15, () => {
          ctx.fillStyle = c.queue; ctx.fillRect(40, -20, 20, 40);
          ctx.fillStyle = "rgba(60, 12, 8, 0.35)"; ctx.fillRect(38, -20, 2, 40);
          ctx.fillStyle = c.bande; ctx.fillRect(-32, -20, 4, 40); ctx.fillRect(-25, -20, 4, 40);
        });
        verriere(ctx, "M-20 -14 C-15 -25 2 -28 14 -16 C4 -16 -8 -15 -20 -14Z", c, e, -25, -14, "M-11 -19 C-6 -23 0 -23 4 -21");
        ctx.strokeStyle = "rgba(60, 20, 30, 0.5)"; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(-4, -15); ctx.lineTo(-2, -23); ctx.stroke();
        piece(ctx, "M-36 -6 L-58 2 C-62 5 -60 8 -54 7 L-28 0Z", degrade(ctx, -6, 7, c.aileClair, c.aile), e);
        aile(ctx, "M28 3 L10 13 L-4 9 L-28 16 C-35 18 -38 14 -33 11 L-6 0Z", c, e, 0, 17);
        helice(ctx, 59, -1, 24, e, c.bande);
      },
    },

    // Brise menthe : avion de tourisme, aile haute et grande cabine vitrée
    brise: {
      queue: [-62, -8],
      feux: [[-64, -35], [-20, -23]],
      dessiner(ctx, c, e) {
        roues(ctx, e.sortieRoues, 14, 40, 3);
        aile(ctx, "M18 -17 L6 -29 C2 -32 -8 -32 -9 -29 L0 -17Z", c, e, -31, -16, true);
        piece(ctx, "M-58 -8 C-66 -18 -70 -30 -66 -35 C-57 -37 -50 -30 -44 -19 L-32 -9Z", degrade(ctx, -36, -8, c.milieu, c.queue, c.aile), e);
        fuselage(ctx, "M-64 -9 C-34 -11 -16 -14 -6 -18 C14 -21 28 -18 35 -9 C50 -8 56 -3 56 2 C55 9 40 12 22 12 C-6 12 -36 2 -64 -9Z", c, e, -20, 12, () => {
          bande(ctx, "M-66 -5 C-30 3 10 5 60 1", c.bande, 4);
          bande(ctx, "M-66 0 C-30 8 10 9 60 5", c.aile, 1.6);
        });
        verriere(ctx, "M-2 -15 C12 -18 24 -16 31 -8 L6 -5 C0 -6 -4 -11 -2 -15Z", c, e, -17, -5, "M3 -12 C9 -14 15 -14 19 -12");
        ctx.strokeStyle = c.bas; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(11, -16); ctx.lineTo(12, -5); ctx.moveTo(6, 6); ctx.lineTo(-8, -19); ctx.stroke();
        piece(ctx, "M-46 -9 L-66 -3 C-71 -1 -69 2 -63 1 L-38 -5Z", degrade(ctx, -9, 1, c.aileClair, c.aile), e);
        aile(ctx, "M26 -19 C28 -23 20 -24 12 -24 L-20 -26 C-30 -26 -32 -20 -22 -18 L14 -15 C20 -15 24 -16 26 -19Z", c, e, -26, -14);
        helice(ctx, 58, 1, 20, e, c.bande);
      },
    },

    // Planeur : long, fin, ailes immenses qui plient
    planeur: {
      queue: [-66, -2],
      feux: [[-68, -25], [-70, 12]],
      dessiner(ctx, c, e) {
        if (e.sortieRoues > 0) { ctx.fillStyle = "#1c1230"; ctx.beginPath(); ctx.arc(6, 7 + 8 * e.sortieRoues, 4.5, 0, 7); ctx.fill(); }
        const f = Math.sin(e.T * 1.8) * 1.2 - e.effort * 7; // le bout des ailes plie quand on monte
        ctx.save(); ctx.transform(1, -f * 0.012, 0, 1, 0, 0);
        aile(ctx, "M14 -8 C4 -17 -18 -27 -38 -32 C-42 -32 -42 -30 -38 -28 C-22 -21 -8 -12 -2 -7Z", c, e, -32, -6, true);
        ctx.restore();
        piece(ctx, "M-60 -3 C-65 -10 -70 -20 -69 -25 L-60 -25 L-48 -4Z", degrade(ctx, -25, -3, c.queue, c.milieu), e);
        piece(ctx, "M-78 -24 C-78 -27 -56 -28 -53 -26 C-52 -24 -74 -22 -78 -24Z", c.queue, e);
        fuselage(ctx, "M-68 -2 C-42 -4 -18 -5 2 -10 C24 -14 48 -9 66 3 C50 9 22 10 4 7 C-16 4 -42 1 -68 -2Z", c, e, -13, 9, () => bande(ctx, "M-70 0 C-30 2 20 5 70 4", c.bande, 2));
        verriere(ctx, "M14 -10 C28 -18 46 -11 56 -2 C42 -3 26 -6 14 -10Z", c, e, -15, -2, "M24 -12 C32 -13 38 -10 43 -7");
        ctx.save(); ctx.transform(1, -f * 0.02, 0, 1, 0, 0);
        aile(ctx, "M20 0 C-4 5 -42 13 -74 13 C-80 13 -80 11 -74 9 C-44 5 -20 -1 -4 -4Z", c, e, -3, 13);
        piece(ctx, "M-62 12 C-70 13 -80 14 -80 11 C-78 10 -70 9 -62 8Z", c.bande, e);
        ctx.restore();
      },
    },

    // Biplan : deux ailes, haubans, pilote avec écharpe
    biplan: {
      queue: [-52, -3],
      feux: [[-55, -24], [-26, -24]],
      dessiner(ctx, c, e) {
        ctx.strokeStyle = "#4a2f1c"; ctx.lineWidth = 2; ctx.lineCap = "round"; // train fixe
        ctx.beginPath(); ctx.moveTo(8, 9); ctx.lineTo(12, 17); ctx.lineTo(22, 9); ctx.moveTo(-42, 1); ctx.lineTo(-46, 13); ctx.stroke();
        ctx.fillStyle = "#22140e"; ctx.beginPath(); ctx.arc(12, 17, 5, 0, 7); ctx.fill();
        ctx.fillStyle = c.bande; ctx.beginPath(); ctx.arc(12, 17, 2, 0, 7); ctx.fill();
        aile(ctx, "M24 -23 L12 -33 C8 -35 -2 -35 -4 -32 L4 -23Z", c, e, -34, -22, true);
        piece(ctx, "M-48 -3 C-55 -12 -60 -22 -53 -25 C-45 -28 -38 -20 -30 -7Z", degrade(ctx, -26, -4, c.queue, c.queue, c.milieu), e);
        fuselage(ctx, "M-54 -3 C-38 -11 -14 -13 6 -13 L34 -13 C48 -12 51 -6 51 0 C51 8 46 12 34 12 C2 13 -30 6 -54 -3Z", c, e, -13, 12, () => {
          ctx.fillStyle = c.bande; ctx.fillRect(34, -14, 4, 30); ctx.fillRect(-30, -14, 5, 30);
          ctx.strokeStyle = "rgba(60, 30, 10, 0.25)"; ctx.lineWidth = 1;
          for (const x of [-16, 8, 26]) { ctx.beginPath(); ctx.moveTo(x, -14); ctx.lineTo(x, 14); ctx.stroke(); }
        });
        // Pilote dans le cockpit ouvert
        ctx.fillStyle = "#2a1810"; ctx.beginPath(); ctx.ellipse(-4, -12, 9, 2.6, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = c.bande; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-7, -14); ctx.bezierCurveTo(-14, -16 + Math.sin(e.T * 8) * 2, -20, -11 + Math.sin(e.T * 8 + 1) * 3, -28, -14 + Math.sin(e.T * 8 + 2) * 4); ctx.stroke();
        ctx.fillStyle = "#f2c9a0"; ctx.beginPath(); ctx.arc(-4, -16.5, 4.4, 0, 7); ctx.fill();
        ctx.fillStyle = "#6b3f1f"; ctx.beginPath(); ctx.arc(-4.4, -17.5, 4.7, 2.6, 6.2); ctx.fill();
        ctx.fillStyle = "#bfe3ff"; ctx.beginPath(); ctx.ellipse(-0.8, -17, 1.8, 1.6, 0, 0, 7); ctx.fill();
        piece(ctx, "M-36 -5 L-54 2 C-58 4 -56 7 -51 6 L-28 0Z", degrade(ctx, -5, 6, c.aileClair, c.aile), e);
        aile(ctx, "M28 5 L-4 13 C-14 16 -24 15 -24 12 L2 3Z", c, e, 2, 15);
        ctx.strokeStyle = "rgba(70, 40, 22, 0.9)"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-10, -22); ctx.lineTo(-6, 11); ctx.moveTo(16, -21); ctx.lineTo(18, 6); ctx.stroke();
        ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-10, -22); ctx.lineTo(18, 6); ctx.stroke();
        aile(ctx, "M30 -22 C32 -26 24 -27 14 -27 L-18 -29 C-30 -29 -34 -24 -24 -22 L16 -18 C24 -17 28 -19 30 -22Z", c, e, -29, -18);
        helice(ctx, 53, 0, 22, e, c.bande);
      },
    },

    // Flèche noire : aile delta, lignes de lumière
    jet: {
      queue: [-60, 0],
      feux: [[-64, -26], [-50, 18]],
      dessiner(ctx, c, e, o) {
        roues(ctx, e.sortieRoues, 18, -30, 5);
        flamme(ctx, -57, 0, 5, e, o.moteur);
        aile(ctx, "M12 -8 L-36 -22 L-45 -21 L-32 -7Z", c, e, -22, -6, true);
        piece(ctx, "M-30 -8 L-58 -27 L-67 -27 L-54 -6Z", degrade(ctx, -27, -6, c.aileClair, c.queue), e);
        fuselage(ctx, "M-58 -6 C-30 -10 6 -13 30 -9 C50 -6 64 -1 74 4 C54 7 20 9 -20 9 L-58 5Z", c, e, -12, 9, () => {
          bande(ctx, "M-60 2 C-20 3 30 4 74 3", c.bande, 1.6);
        });
        ctx.fillStyle = "#0c0614"; ctx.fill(P("M-57 -6 L-61 -4 L-61 4 L-57 5Z"));
        verriere(ctx, "M16 -11 C28 -16 44 -10 54 -3 C42 -4 28 -7 16 -11Z", c, e, -14, -3, "M26 -11 C33 -11 39 -8 43 -6");
        aile(ctx, "M32 3 L-44 20 L-57 18 L-42 3Z", c, e, 2, 20);
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = `rgba(${o.moteur}, ${0.55 + 0.25 * Math.sin(e.T * 3) + e.pousse * 0.2})`; ctx.lineWidth = 1.4;
        ctx.stroke(P("M32 3 L-44 20")); ctx.stroke(P("M-30 -8 L-58 -27"));
        ctx.restore();
      },
    },

    // Comète : une goutte de nacre aux ailes en croissant
    comete: {
      queue: [-58, 0],
      feux: [],
      dessiner(ctx, c, e, o) {
        roues(ctx, e.sortieRoues, 18, -30, 6);
        flamme(ctx, -52, 0, 7, e, o.moteur);
        aile(ctx, "M16 -11 C2 -22 -22 -32 -50 -33 C-36 -26 -24 -17 -16 -9Z", c, e, -32, -8, true);
        piece(ctx, "M-30 -8 C-44 -16 -58 -22 -74 -22 C-63 -14 -58 -6 -54 0Z", degrade(ctx, -22, 0, c.queue, c.milieu), e);
        fuselage(ctx, "M-60 0 C-32 -13 8 -18 36 -11 C55 -7 66 -1 69 3 C55 10 30 14 4 12 C-20 11 -46 6 -60 0Z", c, e, -16, 13, () => {
          bande(ctx, "M-60 3 C-20 9 30 10 70 3", c.bande, 2.2);
          ctx.fillStyle = degrade(ctx, -16, 13, "rgba(160, 220, 255, 0.35)", "rgba(255, 180, 240, 0.3)"); ctx.fillRect(-60, -18, 70, 34); // reflet nacré
        });
        verriere(ctx, "M16 -14 C30 -19 46 -11 55 -4 C42 -6 28 -9 16 -14Z", c, e, -17, -4, "M26 -14 C33 -13 39 -10 43 -8");
        aile(ctx, "M24 2 C2 8 -22 21 -58 21 C-40 15 -30 6 -20 0Z", c, e, 0, 21);
        ctx.strokeStyle = c.bande; ctx.lineWidth = 1.4; ctx.stroke(P("M24 2 C2 8 -22 21 -58 21"));
      },
    },

    // Traîneau express (Noël) : caisse laquée, patins dorés, hotte et lanterne
    traineau: {
      queue: [-46, 4],
      feux: [],
      dessiner(ctx, c, e) {
        ctx.strokeStyle = c.bande; ctx.lineCap = "round"; ctx.lineWidth = 1.8;
        ctx.stroke(P("M-28 10 L-30 20 M6 10 L4 20 M34 8 L36 19"));
        ctx.lineWidth = 3; ctx.stroke(P("M-48 17 C-46 20 -42 20 -36 20 L38 20 C56 20 66 12 64 4 C63 -2 56 -2 56 3"));
        piece(ctx, "M-34 -10 C-42 -26 -30 -38 -14 -36 C2 -38 10 -24 4 -8Z", degrade(ctx, -37, -8, c.aileClair, c.aile, "#0f4a24"), e);
        ctx.strokeStyle = c.bande; ctx.lineWidth = 2; ctx.stroke(P("M-30 -25 C-18 -20 -8 -20 4 -25"));
        fuselage(ctx, "M-50 -24 C-58 -10 -52 10 -38 11 L36 11 C54 10 60 -2 56 -20 C50 -8 40 -6 28 -7 C10 -8 -2 -4 -14 -8 C-28 -12 -34 -28 -50 -24Z", c, e, -24, 11, () => {
          bande(ctx, "M-54 4 C-20 8 20 8 58 2", c.bande, 2);
          bande(ctx, "M-50 -24 C-34 -28 -28 -12 -14 -8 C-2 -4 10 -8 28 -7 C40 -6 50 -8 56 -20", c.haut, 5);
        });
        aile(ctx, "M18 1 L-20 13 C-27 15 -34 14 -34 11 L-10 -1Z", c, e, 0, 14);
        ctx.fillStyle = c.bande; ctx.fill(P("M53 -22 L59 -22 L60 -13 L52 -13Z"));
        glow(ctx, "255,215,140", 56, -17, 40, 0.75 + 0.15 * Math.sin(e.T * 5));
      },
    },

    // Raie abyssale : une aile vivante, qui bat doucement
    raie: {
      queue: [-40, 1],
      feux: [],
      dessiner(ctx, c, e, o) {
        const b = Math.sin(e.T * (2.4 + e.pousse * 1.6)), h = 1 + b * 0.2;
        glow(ctx, o.moteur, 0, 0, 150, 0.28);
        // Queue en fouet, de plus en plus fine
        ctx.strokeStyle = c.bande; ctx.lineCap = "round";
        let x0 = -34, y0 = 0;
        for (let i = 1; i <= 14; i++) {
          const x = -34 - i * 3.6, y = Math.sin(e.T * 4 - i * 0.45) * i * 0.6;
          ctx.lineWidth = 3.4 - i * 0.2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke(); x0 = x; y0 = y;
        }
        const nageoire = (s, couleur) => {
          ctx.fillStyle = couleur;
          ctx.beginPath(); ctx.moveTo(34, 0);
          ctx.bezierCurveTo(22, s * 10, 8, s * 20 * h, -20 - b * 4, s * 33 * h);
          ctx.bezierCurveTo(-16, s * 18 * h, -20, s * 8, -40, 0); ctx.closePath(); ctx.fill();
        };
        nageoire(-1, degrade(ctx, -34, 0, c.bas, c.milieu));
        nageoire(1, degrade(ctx, 0, 32, c.milieu, c.bas));
        ctx.strokeStyle = `rgba(${e.lumiere.teinte}, 0.6)`; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(34, 0); ctx.bezierCurveTo(22, -10, 8, -20 * h, -20 - b * 4, -33 * h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(34, 0); ctx.bezierCurveTo(22, 10, 8, 20 * h, -20 - b * 4, 33 * h); ctx.stroke();
        piece(ctx, "M52 0 C46 -9 24 -12 4 -8 C-12 -6 -28 -3 -42 0 C-28 4 -12 7 4 9 C24 12 46 8 52 0Z", degrade(ctx, -11, 11, c.haut, c.milieu, c.bas), e);
        ctx.strokeStyle = c.haut; ctx.lineWidth = 3;
        ctx.stroke(P("M48 -4 C57 -5 60 -9 58 -13 M48 4 C56 6 59 9 57 12"));
        ctx.fillStyle = "#1a0c3a"; ctx.beginPath(); ctx.arc(38, -4, 2.4, 0, 7); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(38.8, -4.8, 0.9, 0, 7); ctx.fill();
        [[18, -8], [4, -13 * h], [-9, -20 * h], [18, 8], [4, 13 * h], [-9, 20 * h], [-18, 0], [0, 0]].forEach(([x, y], i) => glow(ctx, o.moteur, x, y, 11, 0.55 + 0.4 * Math.sin(e.T * 2.5 + i)));
      },
    },
  };
  const forme = (objet) => MODELES[objet.forme] || MODELES[objet.modele] || MODELES.helice;

  // Dessine l'avion "objet" (du CATALOGUE). Le contexte doit déjà être placé/tourné.
  function dessinerAvion(ctx, objet, e) {
    const m = forme(objet);
    e = { pousse: 0, effort: 0, lumiere: { teinte: "255,235,245", nuit: 0.12 }, ...e };
    // Halo (avions légendaires)
    if (objet.halo) {
      glow(ctx, objet.halo, 0, 0, 170 + Math.sin(e.T * 2) * 14, 0.22);
      for (let i = 0; i < 5; i++) {
        const a = e.T * 1.5 + (i / 5) * Math.PI * 2;
        glow(ctx, objet.halo, Math.cos(a) * 70, Math.sin(a) * 26, 10, 0.9);
      }
    }
    // Lueur du moteur
    glow(ctx, objet.moteur, m.queue[0] - 6, m.queue[1], 30 + e.pousse * 34, (0.25 + e.pousse * 0.35) * Math.min(1, e.vitesse / 120));
    m.dessiner(ctx, objet.c, e, objet);
    // Feux de navigation qui clignotent
    m.feux.forEach(([x, y], i) => {
      const k = Math.max(0, Math.sin(e.T * 4 + i * 2)) ** 3; // ils s'allument en douceur, plus forts la nuit
      if (k > 0.02) glow(ctx, i === 0 ? "255,90,110" : "235,250,255", x, y, 10 + e.lumiere.nuit * 12, k);
    });
  }

  function pointQueue(objet) {
    return forme(objet).queue;
  }

  // ---------- Les traînées ----------
  // rubans : chaque ruban a sa couleur (pres : près de l'avion, loin : au bout), sa largeur l, sa force a,
  //          son ondulation (onde en px, freq, vitesse, phase) et son décalage dec (en px)
  // particule() : nouvelle particule (vitesses en px/s, vers la gauche = négatif)
  // chance      : nombre moyen de particules par image
  const au = (...liste) => liste[Math.floor(Math.random() * liste.length)];
  const R = (pres, loin, l, a, o = {}) => ({ pres, loin, l, a, onde: 0, freq: 2, vitesse: 1, phase: 0, dec: 0, ...o });
  const TRAINEES = {
    rose: { // un voile de soie
      rubans: [R("255,170,205", "255,120,190", 15, 0.3, { onde: 5, freq: 2.2 }), R("255,225,235", "255,130,170", 5, 0.75, { onde: 3, freq: 2.2, phase: 0.4 })],
      chance: 0.25,
      particule: () => ({ forme: "lueur", couleur: au("255,150,195", "255,190,150"), taille: alea(5, 10), vie: alea(0.6, 1.2), vx: alea(-40, -10), vy: alea(-6, 6) }),
    },
    fumee: { // épaisse, elle gonfle
      rubans: [R("255,255,255", "225,225,240", 26, 0.4, { onde: 4, freq: 1.4, ouvre: 1 }), R("255,255,255", "245,245,255", 9, 0.6, { onde: 2, freq: 1.4 })],
      chance: 0.7,
      particule: () => ({ forme: "fumee", couleur: "245,244,252", taille: alea(9, 15), vie: alea(1, 1.8), vx: alea(-25, -5), vy: alea(-5, 5), grandit: 2.4 }),
    },
    braises: { // un feu vif et des braises qui retombent
      rubans: [R("255,150,60", "200,40,30", 12, 0.45, { onde: 4, freq: 5, vitesse: 3 }), R("255,235,160", "255,110,40", 4, 0.9, { onde: 2, freq: 5, vitesse: 3 })],
      chance: 0.9,
      particule: () => ({ forme: "lueur", couleur: au("255,140,60", "255,90,40", "255,210,120"), taille: alea(3, 7), vie: alea(0.6, 1.5), vx: alea(-60, -10), vy: alea(-10, 25), gravite: 120 }),
    },
    coeurs: { // deux rubans qui se croisent
      rubans: [R("255,150,200", "255,90,160", 5, 0.7, { onde: 9, freq: 4 }), R("255,205,230", "225,120,255", 5, 0.7, { onde: 9, freq: 4, phase: Math.PI })],
      chance: 0.1,
      particule: () => ({ forme: "coeur", couleur: au("255,95,168", "255,160,205", "235,110,220"), taille: alea(9, 14), vie: alea(1.2, 2), vx: alea(-30, -5), vy: alea(10, 24), rot: alea(-0.3, 0.3) }), // vy > 0 = monte
    },
    menthe: { // trois filets d'air
      rubans: [-7, 0, 7].map((dec, i) => R("225,255,243", "90,225,170", i === 1 ? 5 : 3, i === 1 ? 0.75 : 0.5, { dec, onde: 4, freq: 1.8, vitesse: 1.6, phase: i * 0.9 })),
      chance: 0.18,
      particule: () => ({ forme: "lueur", couleur: au("120,255,190", "210,255,235"), taille: alea(4, 8), vie: alea(0.8, 1.4), vx: alea(-40, -10), vy: alea(-8, 8) }),
    },
    etoiles: { // un fil de lumière et des étoiles qui restent en l'air
      rubans: [R("255,240,200", "190,170,255", 14, 0.16), R("255,252,235", "255,215,150", 2.2, 0.8)],
      chance: 0.5,
      particule: () => ({ forme: "etoile", couleur: au("255,250,225", "255,215,150", "225,205,255"), taille: alea(5, 11), vie: alea(1, 2), vx: alea(-12, 0), vy: alea(-12, 12), rot: alea(0, 3) }),
    },
    arcenciel: { // un vrai arc-en-ciel : sept bandes côte à côte
      rubans: ["255,95,105", "255,160,80", "255,225,95", "110,225,130", "90,200,245", "110,130,255", "195,115,245"].map((c, i) => R(c, c, 3.6, 0.8, { dec: (i - 3) * 3.1, onde: 5, freq: 1.8, vitesse: 1.2 })),
      chance: 0.12,
      particule: () => ({ forme: "etoile", couleur: "255,255,255", taille: alea(4, 8), vie: alea(0.6, 1.1), vx: alea(-30, -5), vy: alea(-10, 10), rot: alea(0, 3) }),
    },
    aurore: { // des voiles de lumière qui se croisent
      rubans: [R("120,255,205", "60,190,255", 22, 0.32, { onde: 13, freq: 1.5 }), R("235,130,255", "110,120,255", 18, 0.36, { onde: 15, freq: 1.9, phase: 2 }), R("255,150,200", "190,90,255", 12, 0.42, { onde: 10, freq: 2.4, phase: 4 }), R("255,255,255", "190,255,235", 2.5, 0.8, { onde: 8, freq: 1.7, phase: 1 })],
      chance: 0.3,
      particule: () => ({ forme: Math.random() < 0.5 ? "etoile" : "lueur", couleur: au("210,255,240", "240,200,255", "255,255,255"), taille: alea(4, 9), vie: alea(0.9, 1.6), vx: alea(-25, 0), vy: alea(-14, 14), rot: alea(0, 3) }),
    },
    neige: { // Noël : un souffle glacé, des flocons qui tombent
      rubans: [R("255,255,255", "170,215,255", 12, 0.28, { onde: 4, freq: 1.6 }), R("255,255,255", "215,238,255", 3, 0.75, { onde: 3, freq: 1.6 })],
      chance: 0.55,
      particule: () => ({ forme: "flocon", couleur: au("255,255,255", "205,232,255"), taille: alea(5, 10), vie: alea(1.4, 2.4), vx: alea(-20, -3), vy: alea(-26, -8), rot: alea(0, 3) }),
    },
  };

  function styleTrainee(objet) { return TRAINEES[objet && objet.style] || TRAINEES.rose; }

  // Dessine une particule à l'écran. k = vie restante (1 → 0)
  function dessinerParticule(ctx, p, x, y, k, T) {
    const t = p.taille * (p.grandit ? 1 + (1 - k) * p.grandit : 0.5 + k);
    if (p.forme === "fumee") {
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = k * 0.35;
      ctx.drawImage(lueur(p.couleur), x - t / 2, y - t / 2, t, t);
      return;
    }
    if (p.forme === "flocon") {
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = Math.min(1, k * 1.6);
      ctx.strokeStyle = `rgb(${p.couleur})`; ctx.lineWidth = 1.2;
      ctx.save(); ctx.translate(x + Math.sin(T * 2 + p.rot * 3) * 4, y); ctx.rotate(p.rot + T * 0.6);
      ctx.beginPath();
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI, c = Math.cos(a) * p.taille / 2, s = Math.sin(a) * p.taille / 2; ctx.moveTo(-c, -s); ctx.lineTo(c, s); }
      ctx.stroke(); ctx.restore();
      return;
    }
    ctx.globalCompositeOperation = "lighter";
    if (p.forme === "coeur") {
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = k;
      ctx.fillStyle = `rgb(${p.couleur})`;
      ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot || 0);
      const s = t / 16;
      ctx.beginPath();
      ctx.moveTo(0, 5 * s);
      ctx.bezierCurveTo(-9 * s, -1 * s, -5 * s, -9 * s, 0, -4 * s);
      ctx.bezierCurveTo(5 * s, -9 * s, 9 * s, -1 * s, 0, 5 * s);
      ctx.fill();
      ctx.restore();
      return;
    }
    if (p.forme === "etoile") {
      const scint = 0.6 + 0.4 * Math.sin(T * 12 + p.rot * 5);
      ctx.globalAlpha = k * scint;
      ctx.fillStyle = `rgb(${p.couleur})`;
      ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot + T);
      const r = t / 2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rr = i % 2 ? r * 0.25 : r;
        const a = (i / 8) * Math.PI * 2;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.fill();
      ctx.restore();
      ctx.globalAlpha = k * 0.5 * scint;
      ctx.drawImage(lueur(p.couleur), x - t, y - t, t * 2, t * 2);
      return;
    }
    ctx.globalAlpha = k * 0.9;
    ctx.drawImage(lueur(p.couleur), x - t / 2, y - t / 2, t, t);
  }

  // Dessine les rubans. points = [{x, y, t}] à l'écran, du plus ancien au plus récent (t : heure de naissance)
  // Chaque ruban est une seule forme remplie : fin à la queue de l'avion, il s'ouvre puis s'efface.
  function dessinerLigne(ctx, style, points, T, force = 1) {
    const n = points.length;
    if (n < 3) return;
    const x0 = points[0].x, x1 = points[n - 1].x;
    if (x1 - x0 < 2) return;
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    for (const r of style.rubans) {
      const g = ctx.createLinearGradient(x0, 0, x1, 0), a = Math.min(1, r.a * force);
      g.addColorStop(0, `rgba(${r.loin},0)`); g.addColorStop(0.3, `rgba(${r.loin},${a * 0.3})`); g.addColorStop(0.75, `rgba(${r.pres},${a * 0.85})`); g.addColorStop(1, `rgba(${r.pres},${a})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      const bord = [];
      for (let i = 0; i < n; i++) {
        const p = points[i], u = (x1 - p.x) / (x1 - x0), ouvert = Math.min(1, u * 5); // u : 0 à l'avion, 1 au bout
        const y = p.y + r.dec * (0.35 + 0.65 * ouvert) + Math.sin((p.t === undefined ? i * 0.03 : p.t) * r.freq * 2 + T * r.vitesse + r.phase) * r.onde * Math.min(1, u * 2.5);
        const l = r.l * (0.3 + 0.7 * ouvert) * (r.ouvre ? 0.6 + u * 1.5 : 1 - u * 0.45) / 2;
        bord.push([p.x, y + l]);
        if (i) ctx.lineTo(p.x, y - l); else ctx.moveTo(p.x, y - l);
      }
      for (let i = n - 1; i >= 0; i--) ctx.lineTo(bord[i][0], bord[i][1]);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---------- Aperçu animé (pour la boutique) ----------
  // Crée un petit "film" dans un canvas : l'avion vole avec sa traînée.
  function creerApercu(canvas, avion, trainee) {
    const ctx = canvas.getContext("2d");
    const style = styleTrainee(trainee);
    let T = Math.random() * 10;
    let particules = [];
    let historique = [];
    let reserve = 0;
    return {
      canvas,
      avancer(dt) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const W = canvas.clientWidth, H = canvas.clientHeight;
        if (!W || !H) return;
        if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        T += dt;
        const echelle = Math.min(0.95, H / 110, W / 175);
        const xA = W * 0.62, yA = H / 2 + Math.sin(T * 1.8) * H * 0.12;
        const angle = -Math.cos(T * 1.8) * 0.12;
        const [qx, qy] = pointQueue(avion);
        const xQ = xA + qx * echelle * Math.cos(angle), yQ = yA + qx * echelle * Math.sin(angle) + qy * echelle;

        // Historique (la traînée défile vers la gauche)
        for (const h of historique) h.x -= 140 * dt;
        historique.push({ x: xQ, y: yQ, t: T });
        historique = historique.filter((h) => h.x > -10).slice(-140);
        // Particules
        reserve += style.chance * dt * 60;
        while (reserve >= 1) {
          reserve--;
          const p = style.particule();
          particules.push({ ...p, x: xQ, y: yQ, age: 0, vx: (p.vx - 140) * 0.8, vy: -p.vy * 0.8 });
        }
        for (const p of particules) {
          p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.gravite) p.vy += p.gravite * 0.5 * dt;
        }
        particules = particules.filter((p) => p.age < p.vie);

        // Fond
        const g = ctx.createLinearGradient(0, H, 0, 0);
        g.addColorStop(0, "#e58d8f"); g.addColorStop(0.45, "#8a5a9c"); g.addColorStop(1, "#33306b"); // crépuscule
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);

        dessinerLigne(ctx, style, historique, T);
        for (const p of particules) dessinerParticule(ctx, { ...p, taille: p.taille * 0.8 }, p.x, p.y, 1 - p.age / p.vie, T);
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        ctx.save();
        ctx.translate(xA, yA);
        ctx.rotate(angle);
        ctx.scale(echelle, echelle);
        dessinerAvion(ctx, avion, { T, vitesse: 190, sortieRoues: 0 });
        ctx.restore();
      },
    };
  }

  // ---------- Sons de moteur (un par forme d'avion) ----------
  // Tous fabriqués par le code avec la Web Audio API : oscillateurs, bruit, filtres.
  // creerSonMoteur renvoie un objet avec regler(vitesse, vy, muet) et arreter().
  function bruitBlanc(ac, secondes = 2) {
    const buf = ac.createBuffer(1, ac.sampleRate * secondes, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    return src;
  }
  function osc(ac, type, freq) { const o = ac.createOscillator(); o.type = type; o.frequency.value = freq; return o; }
  function filtre(ac, type, freq, q = 1) { const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; return f; }
  function gain(ac, v) { const g = ac.createGain(); g.gain.value = v; return g; }
  // "Tremolo" : fait onduler doucement le volume d'un son (onde sinus = sans grésillement)
  function tremolo(ac, cible, freq, profondeur) {
    const lfo = osc(ac, "sine", freq), g = gain(ac, profondeur);
    lfo.connect(g).connect(cible.gain);
    return lfo;
  }

  // Le "son de base" de tous les moteurs : une onde grave, très filtrée (on n'entend que le grondement).
  // C'est le son d'origine de Plein Ciel ; chaque avion le modifie un peu.
  function grondement(ac, sortie, { base = 50, filtreHz = 260, volume = 1 } = {}) {
    const o = osc(ac, "sawtooth", base), f = filtre(ac, "lowpass", filtreHz, 0.7), g = gain(ac, volume);
    o.connect(f).connect(g).connect(sortie);
    return { o, f, g };
  }

  const SONS = {
    // Hélice : le son d'origine + un léger "vrombissement" des pales
    helice(ac, sortie) {
      const m = grondement(ac, sortie, { volume: 0.9 });
      const pales = tremolo(ac, m.g, 18, 0.12);
      return { sources: [m.o, pales], regler(t, v, vy) {
        m.o.frequency.setTargetAtTime(50 + v * 0.12 + Math.max(-15, Math.min(40, vy * 0.004)), t, 0.2);
        pales.frequency.setTargetAtTime(10 + v * 0.06, t, 0.3);
      } };
    },
    // Planeur : grondement très léger + souffle de vent doux (bruit très filtré)
    planeur(ac, sortie) {
      const m = grondement(ac, sortie, { base: 40, filtreHz: 160, volume: 0.35 });
      const b = bruitBlanc(ac), f = filtre(ac, "lowpass", 380, 0.5), g = gain(ac, 0.35);
      const rafale = tremolo(ac, g, 0.3, 0.15);
      b.connect(f).connect(g).connect(sortie);
      return { sources: [m.o, b, rafale], regler(t, v, vy) {
        m.o.frequency.setTargetAtTime(38 + v * 0.06, t, 0.4);
        f.frequency.setTargetAtTime(260 + v * 1.2 + Math.min(300, Math.abs(vy) * 0.03), t, 0.4);
      } };
    },
    // Biplan : grondement plus grave qui "toussote" doucement (vieux moteur)
    biplan(ac, sortie) {
      const m = grondement(ac, sortie, { base: 38, filtreHz: 200, volume: 1 });
      const toux = tremolo(ac, m.g, 6, 0.3);
      return { sources: [m.o, toux], regler(t, v, vy) {
        m.o.frequency.setTargetAtTime(36 + v * 0.08 + Math.max(-10, Math.min(25, vy * 0.003)), t, 0.25);
        toux.frequency.setTargetAtTime(4 + v * 0.03, t, 0.3);
      } };
    },
    // Jet : grondement + souffle sourd + sifflement très discret
    jet(ac, sortie) {
      const m = grondement(ac, sortie, { base: 55, filtreHz: 300, volume: 0.7 });
      const b = bruitBlanc(ac), f = filtre(ac, "lowpass", 600, 0.5), gb = gain(ac, 0.3);
      const sif = osc(ac, "sine", 700), gs = gain(ac, 0.03);
      b.connect(f).connect(gb).connect(sortie);
      sif.connect(gs).connect(sortie);
      return { sources: [m.o, b, sif], regler(t, v, vy) {
        m.o.frequency.setTargetAtTime(52 + v * 0.13 + Math.max(-15, Math.min(40, vy * 0.004)), t, 0.2);
        f.frequency.setTargetAtTime(400 + v * 2 + Math.max(0, Math.min(500, vy * 0.04)), t, 0.3);
        sif.frequency.setTargetAtTime(600 + v * 1.5, t, 0.4);
      } };
    },
    // Raie abyssale : chant grave et doux qui ondule (pas de moteur)
    raie(ac, sortie) {
      const a = osc(ac, "sine", 110), b2 = osc(ac, "sine", 111.5);
      const vib = osc(ac, "sine", 0.3), vg = gain(ac, 10);
      vib.connect(vg); vg.connect(a.frequency); vg.connect(b2.frequency);
      const g = gain(ac, 0.9);
      a.connect(g); b2.connect(g); g.connect(sortie);
      return { sources: [a, b2, vib], regler(t, v, vy) {
        const base = 95 + v * 0.12 + Math.max(-20, Math.min(50, vy * 0.005));
        a.frequency.setTargetAtTime(base, t, 0.6);
        b2.frequency.setTargetAtTime(base * 1.015, t, 0.6);
      } };
    },
  };

  // Scintillement en plus pour les avions à halo (légendaires)
  function scintillement(ac, sortie) {
    const notes = [1319, 1568, 1976].map((f) => osc(ac, "triangle", f));
    const g = gain(ac, 0.015);
    const lfo = tremolo(ac, g, 5, 0.01);
    notes.forEach((n) => n.connect(g));
    g.connect(sortie);
    return { sources: [...notes, lfo], regler() {} };
  }

  function creerSonMoteur(ac, destination, objet) {
    const volume = gain(ac, 0);
    volume.connect(destination);
    const couches = [(SONS[objet.modele] || SONS.helice)(ac, volume)];
    if (objet.halo) couches.push(scintillement(ac, volume));
    couches.forEach((c) => c.sources.forEach((s) => s.start()));
    return {
      regler(vitesse, vy = 0, muet = false) {
        const t = ac.currentTime;
        volume.gain.setTargetAtTime(muet ? 0 : 0.035 * Math.min(1, vitesse / 190), t, 0.2);
        couches.forEach((c) => c.regler(t, vitesse, vy));
      },
      arreter() {
        volume.gain.setTargetAtTime(0, ac.currentTime, 0.15);
        setTimeout(() => couches.forEach((c) => c.sources.forEach((s) => { try { s.stop(); } catch (e) { /* déjà arrêté */ } })), 600);
      },
    };
  }

  // Joue le moteur pendant ~2,5 s (décollage puis ralenti) — pour le bouton "Écouter" de la boutique
  function ecouter(ac, objet) {
    const m = creerSonMoteur(ac, ac.destination, objet);
    const etapes = [[0, 60, 0], [300, 190, 2500], [1200, 190, 0], [2000, 80, -1500]];
    etapes.forEach(([ms, v, vy]) => setTimeout(() => m.regler(v, vy), ms));
    setTimeout(() => m.arreter(), 2600);
  }

  return { MODELES, TRAINEES, dessinerAvion, pointQueue, styleTrainee, dessinerParticule, dessinerLigne, creerApercu, lueur, creerSonMoteur, ecouter };
})();

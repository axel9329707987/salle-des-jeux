// =====================================================================
//  AVIONS ET TRAÎNÉES DE PLEIN CIEL
//  Partagé par le jeu (jeux/plein-ciel) et par la boutique (aperçus animés).
// =====================================================================
//  - MODELES  : la FORME de chaque avion (les couleurs viennent du CATALOGUE, plateforme.js)
//  - TRAINEES : l'EFFET de chaque traînée (ligne + particules)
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

  function degradeCorps(ctx, c, haut, bas) {
    const g = ctx.createLinearGradient(0, haut, 0, bas);
    g.addColorStop(0, c.haut);
    g.addColorStop(0.55, c.milieu);
    g.addColorStop(1, c.bas);
    return g;
  }

  function cockpit(ctx, c, x, y, rx, ry, pilote = true) {
    const g = ctx.createLinearGradient(0, y - ry, 0, y);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(1, c.vitre);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, Math.PI, 0); ctx.fill();
    if (pilote) {
      ctx.fillStyle = "rgba(30, 10, 45, 0.85)";
      ctx.beginPath(); ctx.arc(x - 2, y - ry * 0.45, ry * 0.45, 0, Math.PI * 2); ctx.fill();
    }
  }

  function helice(ctx, x, e, couleur = "#ffd6ec") {
    const vitesse = e.vitesse > 5 ? 40 : 6;
    ctx.fillStyle = "#f3e8ff";
    ctx.beginPath(); ctx.arc(x - 2, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = couleur;
    ctx.beginPath(); ctx.ellipse(x + 1, 0, 2.5, 22 * Math.abs(Math.sin(e.T * vitesse)) + 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  function roues(ctx, sortie, avant = [10, 8], arriere = [-34, 10]) {
    if (sortie <= 0) return;
    ctx.fillStyle = "#1a0c26";
    ctx.fillRect(avant[0] - 1.5, avant[1], 3, 8 * sortie);
    ctx.beginPath(); ctx.arc(avant[0], avant[1] + 9 * sortie, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(arriere[0], arriere[1] + 4 * sortie, 3.5, 0, Math.PI * 2); ctx.fill();
  }

  // ---------- Les modèles d'avions ----------
  // e = état : { T (temps), vitesse, sortieRoues (0 à 1) }
  const MODELES = {
    // Petit avion à hélice
    helice: {
      queue: [-54, 0],
      dessiner(ctx, c, e) {
        roues(ctx, e.sortieRoues);
        ctx.fillStyle = c.queue;
        ctx.beginPath(); ctx.moveTo(-46, -4); ctx.lineTo(-60, -27); ctx.lineTo(-48, -27); ctx.lineTo(-30, -7); ctx.closePath(); ctx.fill();
        ctx.fillStyle = c.bande; ctx.fillRect(-57, -27, 9, 4);
        ctx.fillStyle = degradeCorps(ctx, c, -12, 10);
        ctx.beginPath();
        ctx.moveTo(-56, -2); ctx.quadraticCurveTo(-48, -11, -18, -11); ctx.lineTo(34, -10);
        ctx.quadraticCurveTo(56, -7, 58, 0); ctx.quadraticCurveTo(56, 8, 34, 9); ctx.lineTo(-18, 9);
        ctx.quadraticCurveTo(-48, 7, -56, -2); ctx.fill();
        ctx.fillStyle = c.bande; ctx.fillRect(-40, 0, 86, 3);
        cockpit(ctx, c, 14, -10, 15, 8);
        ctx.fillStyle = c.aile;
        ctx.beginPath(); ctx.ellipse(-2, 4, 30, 5, -0.05, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = c.aileClair;
        ctx.beginPath(); ctx.ellipse(-2, 2.5, 28, 2, -0.05, 0, Math.PI * 2); ctx.fill();
        helice(ctx, 61, e);
      },
      feux: [[-57, -27], [-30, 4]],
    },

    // Planeur : long, fin, ailes immenses, pas d'hélice
    planeur: {
      queue: [-58, -1],
      dessiner(ctx, c, e) {
        if (e.sortieRoues > 0) {
          ctx.fillStyle = "#1a0c26";
          ctx.beginPath(); ctx.arc(4, 6 + 4 * e.sortieRoues, 4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = c.queue;
        ctx.beginPath(); ctx.moveTo(-50, -2); ctx.lineTo(-62, -25); ctx.lineTo(-55, -25); ctx.lineTo(-40, -4); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.ellipse(-58, -25, 11, 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = degradeCorps(ctx, c, -8, 6);
        ctx.beginPath();
        ctx.moveTo(-62, -1); ctx.quadraticCurveTo(-40, -6, -10, -7); ctx.lineTo(38, -6);
        ctx.quadraticCurveTo(58, -3, 62, 0); ctx.quadraticCurveTo(58, 4, 38, 5); ctx.lineTo(-10, 5);
        ctx.quadraticCurveTo(-40, 4, -62, -1); ctx.fill();
        ctx.fillStyle = c.bande; ctx.fillRect(-50, -1, 96, 2);
        cockpit(ctx, c, 20, -5, 14, 6);
        // Grande aile fine (elle ondule légèrement)
        const flex = Math.sin(e.T * 3) * 0.6;
        ctx.fillStyle = c.aile;
        ctx.beginPath(); ctx.ellipse(-4, 1 + flex, 60, 3.4, -0.02, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = c.aileClair;
        ctx.beginPath(); ctx.ellipse(-4, 0 + flex, 57, 1.2, -0.02, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = c.bande;
        ctx.beginPath(); ctx.ellipse(54, 1 + flex, 6, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      },
      feux: [[-62, -25], [58, 1]],
    },

    // Biplan : deux ailes, haubans, pilote avec écharpe
    biplan: {
      queue: [-50, 0],
      dessiner(ctx, c, e) {
        // Train fixe (toujours visible)
        ctx.strokeStyle = "#3a2416"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(8, 8); ctx.lineTo(4, 18); ctx.moveTo(16, 8); ctx.lineTo(4, 18); ctx.stroke();
        ctx.fillStyle = "#1a0c16";
        ctx.beginPath(); ctx.arc(4, 18, 5, 0, Math.PI * 2); ctx.fill();
        // Aile du bas
        ctx.fillStyle = c.aile;
        ctx.beginPath(); ctx.ellipse(6, 7, 32, 4, 0, 0, Math.PI * 2); ctx.fill();
        // Queue
        ctx.fillStyle = c.queue;
        ctx.beginPath(); ctx.moveTo(-40, -3); ctx.lineTo(-52, -22); ctx.lineTo(-44, -23); ctx.lineTo(-28, -6); ctx.closePath(); ctx.fill();
        // Fuselage
        ctx.fillStyle = degradeCorps(ctx, c, -12, 11);
        ctx.beginPath();
        ctx.moveTo(-50, -2); ctx.quadraticCurveTo(-42, -12, -15, -12); ctx.lineTo(30, -11);
        ctx.quadraticCurveTo(46, -9, 48, 0); ctx.quadraticCurveTo(46, 9, 30, 10); ctx.lineTo(-15, 10);
        ctx.quadraticCurveTo(-42, 8, -50, -2); ctx.fill();
        ctx.fillStyle = c.bande; ctx.fillRect(-36, -2, 70, 3);
        // Pilote dans le cockpit ouvert, avec lunettes et écharpe
        ctx.fillStyle = "#2a1810";
        ctx.beginPath(); ctx.ellipse(-4, -11, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#f2c9a0";
        ctx.beginPath(); ctx.arc(-4, -16, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#6b3f1f";
        ctx.beginPath(); ctx.arc(-4, -17.5, 4.6, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "#9fd0ff"; ctx.fillRect(-2, -18, 4, 2.5);
        ctx.strokeStyle = c.bande; ctx.lineWidth = 3; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-6, -13);
        ctx.quadraticCurveTo(-16, -14 + Math.sin(e.T * 9) * 3, -24, -11 + Math.sin(e.T * 9 + 1) * 4); ctx.stroke();
        // Aile du haut + haubans
        ctx.strokeStyle = "#5a3a20"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-14, -20); ctx.lineTo(-12, 5); ctx.moveTo(24, -20); ctx.lineTo(26, 5);
        ctx.moveTo(-14, -20); ctx.lineTo(26, 5); ctx.stroke();
        ctx.fillStyle = c.aile;
        ctx.beginPath(); ctx.ellipse(6, -22, 34, 4.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = c.aileClair;
        ctx.beginPath(); ctx.ellipse(6, -23.5, 32, 1.6, 0, 0, Math.PI * 2); ctx.fill();
        helice(ctx, 51, e, "#f5e3c0");
      },
      feux: [[-50, -22], [38, -22]],
    },

    // Jet : nez pointu, ailes en flèche, flamme de réacteur
    jet: {
      queue: [-66, 0],
      dessiner(ctx, c, e, objet) {
        roues(ctx, e.sortieRoues, [14, 6], [-30, 7]);
        // Flamme du réacteur
        const f = 18 + Math.sin(e.T * 40) * 4 + (e.vitesse / 190) * 14;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createLinearGradient(-60, 0, -60 - f, 0);
        g.addColorStop(0, `rgba(${objet.moteur},0.95)`);
        g.addColorStop(1, `rgba(${objet.moteur},0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(-60, -4); ctx.lineTo(-60 - f, 0); ctx.lineTo(-60, 4); ctx.fill();
        ctx.restore();
        // Dérive en flèche
        ctx.fillStyle = c.queue;
        ctx.beginPath(); ctx.moveTo(-46, -6); ctx.lineTo(-60, -28); ctx.lineTo(-52, -28); ctx.lineTo(-30, -7); ctx.closePath(); ctx.fill();
        ctx.fillStyle = c.bande; ctx.fillRect(-59, -28, 7, 3);
        // Fuselage pointu
        ctx.fillStyle = degradeCorps(ctx, c, -10, 8);
        ctx.beginPath();
        ctx.moveTo(-60, -5); ctx.lineTo(-40, -9); ctx.lineTo(28, -8);
        ctx.quadraticCurveTo(52, -6, 66, 0); ctx.quadraticCurveTo(52, 5, 28, 7); ctx.lineTo(-40, 7); ctx.lineTo(-60, 5);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#14091f"; ctx.fillRect(-63, -4, 4, 8); // tuyère
        ctx.fillStyle = c.bande;
        ctx.beginPath(); ctx.moveTo(-36, -1); ctx.lineTo(40, -1); ctx.lineTo(50, 1); ctx.lineTo(-36, 2); ctx.fill();
        cockpit(ctx, c, 24, -6, 16, 6, false);
        // Aile en flèche
        ctx.fillStyle = c.aile;
        ctx.beginPath(); ctx.moveTo(10, 2); ctx.lineTo(-26, 20); ctx.lineTo(-14, 20); ctx.lineTo(26, 3); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = c.aileClair; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(24, 3); ctx.lineTo(-14, 20); ctx.stroke();
      },
      feux: [[-56, -28], [-20, 20]],
    },

    // Raie abyssale : une aile volante vivante, qui bat des ailes et brille
    raie: {
      queue: [-36, 0],
      dessiner(ctx, c, e, objet) {
        const bat = 1 + Math.sin(e.T * 3.2) * 0.22;
        // Queue en fouet
        ctx.strokeStyle = c.bande; ctx.lineWidth = 2; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-34, 0);
        for (let i = 1; i <= 10; i++) ctx.lineTo(-34 - i * 4, Math.sin(e.T * 6 - i * 0.6) * i * 0.6);
        ctx.stroke();
        // Aura (pour qu'elle ressorte sur les fonds sombres)
        glow(ctx, objet.moteur, 4, 0, 150, 0.35);
        // Corps-aile
        ctx.fillStyle = degradeCorps(ctx, c, -26 * bat, 26 * bat);
        ctx.beginPath();
        ctx.moveTo(48, 0);
        ctx.quadraticCurveTo(32, -12, 12, -11);
        ctx.quadraticCurveTo(-4, -24 * bat, -22, -26 * bat);
        ctx.quadraticCurveTo(-14, -8, -36, 0);
        ctx.quadraticCurveTo(-14, 8, -22, 26 * bat);
        ctx.quadraticCurveTo(-4, 24 * bat, 12, 11);
        ctx.quadraticCurveTo(32, 12, 48, 0);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.55)"; // contour lumineux
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // Nervures
        ctx.strokeStyle = c.aileClair; ctx.globalAlpha = 0.35; ctx.lineWidth = 1;
        for (const s of [-1, 1]) {
          ctx.beginPath(); ctx.moveTo(20, 0); ctx.quadraticCurveTo(0, s * 10, -18, s * 22 * bat); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        // Nageoires avant (petites cornes)
        ctx.strokeStyle = c.haut; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(44, -3); ctx.quadraticCurveTo(54, -6, 52, -11); ctx.stroke();
        // Œil
        ctx.fillStyle = c.vitre;
        ctx.beginPath(); ctx.arc(36, -3, 2, 0, Math.PI * 2); ctx.fill();
        // Taches lumineuses qui pulsent
        const taches = [[18, -6], [6, -12 * bat], [-8, -18 * bat], [6, 12 * bat], [-8, 18 * bat], [-20, 0]];
        taches.forEach(([x, y], i) => glow(ctx, objet.moteur, x, y, 12, 0.5 + 0.5 * Math.sin(e.T * 3 + i)));
      },
      feux: [],
    },
  };

  // Dessine l'avion "objet" (du CATALOGUE). Le contexte doit déjà être placé/tourné.
  function dessinerAvion(ctx, objet, e) {
    const m = MODELES[objet.modele] || MODELES.helice;
    // Halo (avions légendaires)
    if (objet.halo) {
      glow(ctx, objet.halo, 0, 0, 190 + Math.sin(e.T * 3) * 20, 0.35);
      for (let i = 0; i < 5; i++) {
        const a = e.T * 1.5 + (i / 5) * Math.PI * 2;
        glow(ctx, objet.halo, Math.cos(a) * 70, Math.sin(a) * 26, 10, 0.9);
      }
    }
    // Lueur du moteur
    glow(ctx, objet.moteur, m.queue[0] - 6, m.queue[1], 52, 0.5 + 0.25 * Math.sin(e.T * 20));
    m.dessiner(ctx, objet.c, e, objet);
    // Feux de navigation qui clignotent
    m.feux.forEach(([x, y], i) => {
      if (Math.sin(e.T * 6 + i * 2) > 0.3) glow(ctx, i === 0 ? "255,95,168" : "255,245,250", x, y, 13, 1);
    });
  }

  function pointQueue(objet) {
    return (MODELES[objet.modele] || MODELES.helice).queue;
  }

  // ---------- Les traînées ----------
  // ligne(k, T, i) : couleur de la ligne (k = 0 au bout, 1 près de l'avion ; i = numéro du point)
  // largeur(k)     : épaisseur de la ligne
  // particule()    : nouvelle particule (vitesses en px/s, vers la gauche = négatif)
  // chance         : nombre moyen de particules par image
  const ARC = ["255,90,90", "255,170,80", "255,235,90", "110,240,140", "110,180,255", "200,120,255"];
  const TRAINEES = {
    rose: {
      ligne: (k) => `rgba(255, ${Math.round(80 + 80 * k)}, 170, ${k * 0.55})`,
      largeur: (k) => 1 + k * 4,
      chance: 1.4,
      particule: () => ({ forme: "lueur", couleur: Math.random() < 0.6 ? "255,95,168" : "255,150,100", taille: alea(6, 14), vie: alea(0.5, 1.1), vx: alea(-60, -10), vy: alea(-8, 8) }),
    },
    fumee: {
      ligne: (k) => `rgba(240, 232, 250, ${k * 0.3})`,
      largeur: (k) => 2 + k * 9,
      chance: 1.2,
      particule: () => ({ forme: "fumee", couleur: "235,228,245", taille: alea(10, 18), vie: alea(0.9, 1.7), vx: alea(-30, -5), vy: alea(-6, 2), grandit: 2.2 }),
    },
    braises: {
      ligne: (k) => `rgba(255, ${Math.round(110 + 70 * k)}, 60, ${k * 0.5})`,
      largeur: (k) => 1 + k * 3,
      chance: 2,
      particule: () => ({ forme: "lueur", couleur: ["255,140,60", "255,90,40", "255,210,120"][Math.floor(Math.random() * 3)], taille: alea(3, 8), vie: alea(0.6, 1.4), vx: alea(-70, -10), vy: alea(-30, 0), gravite: 160 }),
    },
    coeurs: {
      ligne: (k) => `rgba(255, 130, 195, ${k * 0.45})`,
      largeur: (k) => 1 + k * 3,
      chance: 0.35,
      particule: () => ({ forme: "coeur", couleur: ["255,95,168", "255,160,205", "217,75,255"][Math.floor(Math.random() * 3)], taille: alea(9, 16), vie: alea(0.9, 1.6), vx: alea(-50, -10), vy: alea(8, 30), rot: alea(-0.4, 0.4) }), // vy > 0 = monte
    },
    menthe: {
      ligne: (k) => `rgba(120, 255, 195, ${k * 0.55})`,
      largeur: (k) => 1 + k * 4,
      chance: 1.4,
      particule: () => ({ forme: "lueur", couleur: Math.random() < 0.6 ? "120,255,190" : "210,255,235", taille: alea(5, 12), vie: alea(0.5, 1.1), vx: alea(-60, -10), vy: alea(-8, 8) }),
    },
    etoiles: {
      ligne: (k) => `rgba(255, 240, 210, ${k * 0.35})`,
      largeur: (k) => 1 + k * 2,
      chance: 0.9,
      particule: () => ({ forme: "etoile", couleur: ["255,250,225", "255,215,150", "225,205,255"][Math.floor(Math.random() * 3)], taille: alea(6, 13), vie: alea(0.8, 1.6), vx: alea(-50, -5), vy: alea(-14, 14), rot: alea(0, 3) }),
    },
    arcenciel: {
      ligne: (k, T, i) => `hsla(${(i * 5 + T * 160) % 360}, 100%, 65%, ${k * 0.75})`,
      largeur: (k) => 2 + k * 5,
      chance: 1.3,
      particule: () => ({ forme: "lueur", couleur: ARC[Math.floor(Math.random() * ARC.length)], taille: alea(5, 11), vie: alea(0.5, 1), vx: alea(-60, -10), vy: alea(-10, 10) }),
    },
    aurore: {
      ruban: true, // 3 rubans ondulants en plus de la ligne
      ligne: (k, T, i) => `hsla(${300 + Math.sin(i * 0.05 + T) * 30}, 100%, 70%, ${k * 0.5})`,
      largeur: (k) => 1 + k * 3,
      chance: 1.6,
      particule: () => Math.random() < 0.3
        ? { forme: "etoile", couleur: "255,250,255", taille: alea(6, 11), vie: alea(0.8, 1.4), vx: alea(-40, -5), vy: alea(-15, 15), rot: alea(0, 3) }
        : { forme: "lueur", couleur: ["217,75,255", "255,95,168", "255,150,100"][Math.floor(Math.random() * 3)], taille: alea(8, 16), vie: alea(0.6, 1.3), vx: alea(-50, -10), vy: alea(-10, 10) },
    },
    neige: { // Noël : flocons qui tombent doucement
      ligne: (k) => `rgba(220, 240, 255, ${k * 0.4})`,
      largeur: (k) => 1 + k * 3,
      chance: 1.1,
      particule: () => ({ forme: "etoile", couleur: Math.random() < 0.7 ? "240,248,255" : "170,215,255", taille: alea(5, 11), vie: alea(1, 1.8), vx: alea(-40, -8), vy: alea(-18, -4), rot: alea(0, 3) }),
    },
  };
  const couleursRuban = ["217,75,255", "255,95,168", "255,150,100"];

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
    ctx.globalCompositeOperation = "lighter";
    if (p.forme === "coeur") {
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
      ctx.globalAlpha = k * 0.4;
      ctx.drawImage(lueur(p.couleur), x - t, y - t, t * 2, t * 2);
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

  // Dessine la ligne de traînée. points = [{x, y}] à l'écran, du plus ancien au plus récent
  function dessinerLigne(ctx, style, points, T) {
    if (points.length < 2) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    const n = points.length;
    for (let i = 1; i < n; i++) {
      const k = i / n;
      ctx.strokeStyle = style.ligne(k, T, i);
      ctx.lineWidth = style.largeur(k);
      ctx.beginPath(); ctx.moveTo(points[i - 1].x, points[i - 1].y); ctx.lineTo(points[i].x, points[i].y); ctx.stroke();
    }
    if (style.ruban) {
      couleursRuban.forEach((rgb, b) => {
        for (let i = 1; i < n; i++) {
          const k = i / n;
          const o1 = Math.sin((i - 1) * 0.15 - T * 4 + b * 2) * 7 * k;
          const o2 = Math.sin(i * 0.15 - T * 4 + b * 2) * 7 * k;
          ctx.strokeStyle = `rgba(${rgb}, ${k * 0.35})`;
          ctx.lineWidth = 2 + k * 5;
          ctx.beginPath();
          ctx.moveTo(points[i - 1].x, points[i - 1].y + o1);
          ctx.lineTo(points[i].x, points[i].y + o2);
          ctx.stroke();
        }
      });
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
        historique.push({ x: xQ, y: yQ });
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
        g.addColorStop(0, "#5a1f6e"); g.addColorStop(1, "#160926");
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

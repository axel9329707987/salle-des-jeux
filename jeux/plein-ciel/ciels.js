// =====================================================================
//  LES CIELS — un ciel différent à chaque vol, les nuages, l'espace et ses astres
//  Se charge avant game.js. Pour ajouter un ciel : un bloc de plus dans CIELS.
// =====================================================================

// ciel : [altitude, couleur] du sol vers le haut (la suite, l'espace, est commune à tous les ciels)
// astre : soleil ou lune près de l'horizon (x = place à l'écran, haut = pixels au-dessus de l'horizon)
// nuage : couleur du dessus, du dessous, et de la lumière (dessous : true = éclairé par en dessous)
const CIELS = [
  { id: "crepuscule", nom: "Crépuscule",
    lumiere: { teinte: "255,190,140", nuit: 0.22 }, // sur l'avion
    ciel: [[0, [255, 146, 104]], [1300, [214, 78, 118]], [3800, [112, 42, 122]], [8000, [48, 22, 92]]],
    astre: { couleur: "255,186,120", x: 0.72, haut: 26, r: 46 },
    montagnes: ["#7a3566", "#4c1f52", "#2a1038"], sol: "#160822", brume: "255,140,120",
    nuage: { haut: "#6d3c86", bas: "#ffa7a0", lueur: "255,180,170", dessous: true },
    etoiles: 0.1, lumieres: true, poussiere: "#ffc2dc", note: 0 },
  { id: "aube", nom: "Aube",
    lumiere: { teinte: "255,226,180", nuit: 0.04 }, // sur l'avion
    ciel: [[0, [255, 214, 168]], [1400, [255, 170, 168]], [3800, [146, 150, 214]], [8000, [58, 76, 148]]],
    astre: { couleur: "255,236,190", x: 0.66, haut: 44, r: 40 },
    montagnes: ["#c48aa0", "#8a6590", "#4a4272"], sol: "#262448", brume: "255,220,190",
    nuage: { haut: "#fff2ea", bas: "#c79cc0", lueur: "255,240,215", dessous: false },
    etoiles: 0, lumieres: false, poussiere: "#fff0dc", note: 3 },
  { id: "jour", nom: "Plein jour",
    lumiere: { teinte: "255,255,245", nuit: 0 }, // sur l'avion
    ciel: [[0, [190, 228, 250]], [1600, [122, 190, 244]], [4200, [62, 134, 222]], [8500, [26, 66, 150]]],
    astre: { couleur: "255,250,225", x: 0.76, haut: 190, r: 34 },
    montagnes: ["#8fb4d2", "#5b8fa8", "#2f6672"], sol: "#1c3f48", brume: "225,242,255",
    nuage: { haut: "#ffffff", bas: "#a9c3e2", lueur: "255,255,255", dessous: false },
    etoiles: 0, lumieres: false, poussiere: "#ffffff", note: 5 },
  { id: "orage", nom: "Orage",
    lumiere: { teinte: "190,206,236", nuit: 0.34 }, // sur l'avion
    ciel: [[0, [132, 142, 158]], [1400, [84, 94, 120]], [4200, [44, 50, 80]], [8000, [24, 30, 62]]],
    astre: null,
    montagnes: ["#4e586c", "#343c50", "#1e2434"], sol: "#12161f", brume: "150,164,184",
    nuage: { haut: "#7d88a0", bas: "#2b3144", lueur: "170,186,214", dessous: false },
    etoiles: 0, lumieres: true, poussiere: "#c8d8f0", eclairs: true, note: -2 },
  { id: "nuit", nom: "Nuit étoilée",
    lumiere: { teinte: "140,176,255", nuit: 0.62 }, // sur l'avion
    ciel: [[0, [38, 62, 112]], [1600, [24, 42, 92]], [4200, [16, 28, 72]], [8000, [12, 18, 54]]],
    astre: { couleur: "220,232,255", x: 0.74, haut: 210, r: 32, lune: true },
    montagnes: ["#253a66", "#172648", "#0d162e"], sol: "#070c1a", brume: "90,124,190",
    nuage: { haut: "#8fa6d4", bas: "#202e58", lueur: "200,218,255", dessous: false },
    etoiles: 0.75, lumieres: true, poussiere: "#dbe6ff", note: -4 },
];
const CIEL_HAUT = [[14000, [16, 12, 48]], [20000, [6, 5, 22]], [32000, [3, 3, 13]]];

const Ciels = (() => {
  const alea = (a, b) => a + Math.random() * (b - a);
  let actuel = null, sprites = [], ancien = null, fondu = 0, dernierEclair = 0, eclair = null;

  function toile(l, h) { const c = document.createElement("canvas"); c.width = l; c.height = h; return c; }

  // ----- Les nuages : dessinés une seule fois par ciel, puis recopiés (rapide) -----
  function creerNuage(s) {
    const L = 480, M = 240, base = 168, c = toile(L, M), g = c.getContext("2d"), boules = [];
    for (let i = 0; i < 46; i++) {
      const p = alea(0.04, 0.96), bosse = Math.pow(Math.sin(Math.PI * p), 0.75) * (0.75 + 0.25 * Math.sin(p * 11 + i));
      const r = (14 + 36 * bosse) * alea(0.65, 1.05);
      boules.push({ x: 60 + p * 360, y: base - Math.random() * 92 * bosse - r * 0.15, r });
    }
    for (const b of boules) {
      const d = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      d.addColorStop(0, "rgba(255,255,255,0.95)"); d.addColorStop(0.55, "rgba(255,255,255,0.6)"); d.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = d; g.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    }
    // Le dessous s'efface doucement
    g.globalCompositeOperation = "destination-out";
    let d = g.createLinearGradient(0, base - 6, 0, base + 46);
    d.addColorStop(0, "rgba(0,0,0,0)"); d.addColorStop(1, "rgba(0,0,0,1)");
    g.fillStyle = d; g.fillRect(0, base - 6, L, M);
    // La couleur : du dessus vers le dessous
    g.globalCompositeOperation = "source-atop";
    d = g.createLinearGradient(0, 40, 0, base + 24);
    d.addColorStop(0, s.haut); d.addColorStop(1, s.bas);
    g.fillStyle = d; g.fillRect(0, 0, L, M);
    // La lumière sur chaque bosse
    for (const b of boules) {
      const y = b.y + (s.dessous ? b.r * 0.4 : -b.r * 0.4), r = b.r * 0.8, x = b.x + b.r * 0.2;
      d = g.createRadialGradient(x, y, 0, x, y, r);
      d.addColorStop(0, `rgba(${s.lueur},0.3)`); d.addColorStop(1, `rgba(${s.lueur},0)`);
      g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return c;
  }

  // ----- Les astres de l'espace -----
  function sphere(r, couleurs, options = {}) {
    const t = r * 2 + 60, c = toile(t * (options.anneau ? 1.7 : 1), t), g = c.getContext("2d"), x = c.width / 2, y = t / 2;
    const halo = g.createRadialGradient(x, y, r * 0.9, x, y, r + 28);
    halo.addColorStop(0, `rgba(${options.halo || "255,255,255"},0.3)`); halo.addColorStop(1, `rgba(${options.halo || "255,255,255"},0)`);
    g.fillStyle = halo; g.fillRect(0, 0, c.width, t);
    const anneau = (de, a) => {
      for (let i = 0; i < 9; i++) {
        g.strokeStyle = `rgba(${options.anneau},${0.15 + 0.3 * Math.abs(Math.sin(i * 1.7))})`; g.lineWidth = 3;
        g.beginPath(); g.ellipse(x, y, r * 1.28 + i * 4.2, (r * 1.28 + i * 4.2) * 0.26, -0.28, de, a); g.stroke();
      }
    };
    if (options.anneau) anneau(Math.PI, Math.PI * 2);
    g.save();
    g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
    const d = g.createLinearGradient(x - r, y - r, x + r * 0.5, y + r);
    couleurs.forEach((k, i) => d.addColorStop(i / (couleurs.length - 1), k));
    g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2);
    if (options.bandes) for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${options.bandes},${alea(0.04, 0.2)})`; g.fillRect(x - r, y - r + i * r / 7 + alea(-4, 4), r * 2, alea(3, r / 7)); }
    if (options.crateres) for (let i = 0; i < 26; i++) {
      const a = alea(0, 6.28), q = Math.sqrt(Math.random()) * r, k = alea(2, r * 0.17);
      g.fillStyle = `rgba(0,0,0,${alea(0.05, 0.16)})`; g.beginPath(); g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, k, 0, 7); g.fill();
      g.fillStyle = "rgba(255,255,255,0.08)"; g.beginPath(); g.arc(x + Math.cos(a) * q + k * 0.2, y + Math.sin(a) * q + k * 0.2, k * 0.75, 0, 7); g.fill();
    }
    // Le côté dans l'ombre
    const o = g.createRadialGradient(x - r * 0.45, y - r * 0.45, r * 0.3, x - r * 0.2, y - r * 0.2, r * 1.35);
    o.addColorStop(0, "rgba(0,0,0,0)"); o.addColorStop(1, "rgba(2,1,14,0.92)");
    g.fillStyle = o; g.fillRect(x - r, y - r, r * 2, r * 2);
    g.restore();
    if (options.anneau) anneau(0, Math.PI);
    return c;
  }
  function galaxie() {
    const c = toile(560, 380), g = c.getContext("2d");
    g.translate(280, 190); g.rotate(-0.4); g.scale(1, 0.42);
    const d = g.createRadialGradient(0, 0, 0, 0, 0, 250);
    d.addColorStop(0, "rgba(255,240,220,0.9)"); d.addColorStop(0.12, "rgba(255,200,220,0.4)"); d.addColorStop(0.5, "rgba(130,110,255,0.14)"); d.addColorStop(1, "rgba(80,80,255,0)");
    g.fillStyle = d; g.fillRect(-280, -280, 560, 560);
    for (let i = 0; i < 1500; i++) {
      const q = Math.pow(Math.random(), 0.7), bras = (i % 2) * Math.PI, a = bras + q * 5.2 + alea(-0.35, 0.35) * (1.2 - q), r = 18 + q * 225;
      g.fillStyle = `rgba(${i % 3 ? "200,200,255" : "255,200,225"},${alea(0.15, 0.8) * (1.1 - q)})`;
      g.fillRect(Math.cos(a) * r, Math.sin(a) * r, alea(0.6, 2), alea(1, 4));
    }
    return c;
  }
  function voieLactee() {
    const c = toile(1400, 700), g = c.getContext("2d");
    g.translate(700, 350); g.rotate(-0.36);
    for (let i = 0; i < 150; i++) {
      const x = alea(-760, 760), y = (Math.random() + Math.random() - 1) * 120, r = alea(50, 150);
      const d = g.createRadialGradient(x, y, 0, x, y, r), k = ["120,110,230", "200,110,210", "90,150,230", "255,170,190"][i % 4];
      d.addColorStop(0, `rgba(${k},0.05)`); d.addColorStop(1, `rgba(${k},0)`);
      g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 1100; i++) { g.fillStyle = `rgba(255,255,255,${alea(0.1, 0.65)})`; const t = alea(0.5, 1.5); g.fillRect(alea(-780, 780), (Math.random() + Math.random() + Math.random() - 1.5) * 150, t, t); }
    return c;
  }
  // Fabriqués seulement quand on approche de l'espace
  let astres = null, voie = null;
  const CYCLE = 52000; // au-delà, les mêmes astres reviennent
  function preparerEspace() {
    if (astres) return;
    voie = voieLactee();
    astres = [
      { alt: 25500, x: 0.78, img: sphere(78, ["#f4f1ea", "#b9b6b4", "#8c8a90"], { crateres: true, halo: "230,235,255" }) },
      { alt: 34500, x: 0.2, img: sphere(96, ["#ffe0b0", "#e0a268", "#a2684c"], { bandes: "120,60,30", anneau: "255,220,170", halo: "255,210,160" }) },
      { alt: 43500, x: 0.74, img: galaxie() },
      { alt: 52500, x: 0.18, img: sphere(62, ["#ff9d6e", "#c85336", "#7a2a24"], { crateres: true, halo: "255,140,100" }) },
      { alt: 60500, x: 0.76, img: sphere(88, ["#b8fff2", "#4fb6d8", "#2a5aa8"], { bandes: "255,255,255", halo: "120,220,255" }) },
      { alt: 69000, x: 0.24, img: sphere(54, ["#e2c4ff", "#9466d8", "#4a2c86"], { bandes: "60,20,110", halo: "200,150,255" }) },
    ];
  }

  // Un nouveau ciel, différent du précédent. copie : le canvas, pour passer en douceur de l'un à l'autre.
  function changer(id, copie) {
    const choix = CIELS.filter((c) => c !== actuel);
    const suivant = CIELS.find((c) => c.id === id) || choix[Math.floor(Math.random() * choix.length)];
    if (copie && copie.width && actuel) { ancien = toile(copie.width, copie.height); ancien.getContext("2d").drawImage(copie, 0, 0); fondu = 1; }
    actuel = suivant;
    actuel.palette = [...actuel.ciel, ...CIEL_HAUT];
    sprites = Array.from({ length: 7 }, () => creerNuage(actuel.nuage));
    ZONES[0].nom = actuel.nom;
    eclair = null;
  }

  return {
    get actuel() { return actuel; },
    changer,
    sprite: (i) => sprites[i % sprites.length],
    couleur(alt) {
      const c = actuel.palette;
      if (alt <= c[0][0]) return c[0][1];
      for (let i = 1; i < c.length; i++) if (alt <= c[i][0]) {
        const t = (alt - c[i - 1][0]) / (c[i][0] - c[i - 1][0]);
        return c[i - 1][1].map((v, j) => Math.round(v + (c[i][1][j] - v) * t));
      }
      return c[c.length - 1][1];
    },

    // Soleil ou lune, près de l'horizon
    astre(ctx, W, yHorizon, petit) {
      const a = actuel.astre;
      if (!a || yHorizon - a.haut > ctx.canvas.height + 400) return;
      const x = W * a.x, y = yHorizon - a.haut * (petit ? 0.6 : 1), r = a.r * (petit ? 0.75 : 1);
      const halo = (taille, force) => {
        const d = ctx.createRadialGradient(x, y, 0, x, y, taille);
        d.addColorStop(0, `rgba(${a.couleur},${force})`); d.addColorStop(1, `rgba(${a.couleur},0)`);
        ctx.fillStyle = d; ctx.fillRect(x - taille, y - taille, taille * 2, taille * 2);
      };
      ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 1;
      halo(r * 10, a.lune ? 0.14 : 0.3); halo(r * 3.4, a.lune ? 0.25 : 0.5);
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = a.lune ? `rgb(${a.couleur})` : "#fff8e8";
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      if (a.lune) {
        ctx.fillStyle = "rgba(120,140,190,0.28)";
        for (const [dx, dy, k] of [[-0.3, -0.25, 0.22], [0.25, 0.1, 0.3], [-0.15, 0.42, 0.16], [0.35, -0.4, 0.13]]) { ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, k * r, 0, 7); ctx.fill(); }
      }
    },

    // Brume au ras de l'horizon
    brume(ctx, W, yHorizon) {
      const d = ctx.createLinearGradient(0, yHorizon - 150, 0, yHorizon);
      d.addColorStop(0, `rgba(${actuel.brume},0)`); d.addColorStop(1, `rgba(${actuel.brume},0.4)`);
      ctx.fillStyle = d; ctx.fillRect(0, yHorizon - 150, W, 150);
    },

    // Éclairs lointains de l'orage : rares et doux
    eclairs(ctx, W, H, T, alt) {
      if (!actuel.eclairs || alt > 8500) return;
      if (!eclair && T - dernierEclair > 5 + Math.random() * 400) {
        let x = Math.random() * W, y = -10;
        const pts = [[x, y]];
        while (y < H * 0.6) { x += alea(-26, 26); y += alea(14, 34); pts.push([x, y]); }
        eclair = { t: T, pts }; dernierEclair = T;
      }
      if (!eclair) return;
      const k = 1 - (T - eclair.t) / 0.7;
      if (k <= 0) { eclair = null; return; }
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = k * 0.12; ctx.fillStyle = "#c8dcff"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#e6f0ff"; ctx.lineJoin = "round";
      for (const [l, a] of [[7, 0.15], [2, 0.8]]) { ctx.globalAlpha = k * a; ctx.lineWidth = l; ctx.beginPath(); eclair.pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    },

    // L'espace : voie lactée, planètes, la Terre en dessous, étoiles filantes
    espace(ctx, W, H, T, alt, yEcran) {
      if (alt < 13000) return;
      preparerEspace();
      const vis = Math.min(1, (alt - 13000) / 7000);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = vis * 0.95;
      const l = Math.max(W * 1.25, 900), h = l / 2;
      ctx.drawImage(voie, (W - l) / 2 - Math.sin(T * 0.02) * 20, (H - h) / 2 + Math.sin(alt / 9000) * 40, l, h);
      ctx.globalCompositeOperation = "source-over";
      const tour = Math.max(0, Math.floor((alt - 22000) / CYCLE)), k = Math.min(1, W / 760);
      for (const n of [tour, tour + 1]) for (const a of astres) {
        const y = yEcran(a.alt + n * CYCLE, 0.35), dl = a.img.width * k, dh = a.img.height * k;
        if (y < -dh || y > H + dh) continue;
        ctx.globalAlpha = 1;
        ctx.drawImage(a.img, W * a.x - dl / 2, y - dh / 2 + Math.sin(T * 0.3 + a.alt) * 3, dl, dh);
      }
      // La Terre s'éloigne : son bord courbe apparaît vers 16 000 m puis descend lentement
      const e = (alt - 16000) / 1000;
      if (e > 0) {
        const r = W * Math.max(0.9, 2.6 - e * 0.02), haut = H * (0.8 + Math.max(0, 1 - e / 4) * 0.35 + Math.max(0, e - 4) * 0.006), cx = W * 0.45, cy = haut + r;
        if (haut < H + 40) {
          ctx.globalAlpha = Math.min(1, e / 3);
          const d = ctx.createRadialGradient(cx, cy, r * 0.94, cx, cy, r + 70);
          d.addColorStop(0, "rgba(20,60,130,1)"); d.addColorStop(0.42, "rgba(70,150,235,1)"); d.addColorStop(0.47, "rgba(170,225,255,0.9)"); d.addColorStop(0.56, "rgba(90,170,255,0.28)"); d.addColorStop(1, "rgba(60,130,255,0)");
          ctx.fillStyle = d; ctx.fillRect(0, Math.max(0, haut - 70), W, H);
          ctx.save();
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
          ctx.fillStyle = "rgba(255,255,255,0.16)";
          for (let i = 0; i < 16; i++) {
            const a = -Math.PI / 2 + ((i * 0.061 + T * 0.004) % 0.96) - 0.48, q = r - 14 - (i * 37 % 90);
            ctx.save(); ctx.translate(cx + Math.cos(a) * q, cy + Math.sin(a) * q); ctx.rotate(a + Math.PI / 2);
            ctx.beginPath(); ctx.ellipse(0, 0, 40 + (i * 29 % 60), 4 + (i % 3) * 2, 0, 0, 7); ctx.fill(); ctx.restore();
          }
          ctx.restore();
        }
      }
      // Une étoile filante de temps en temps
      const f = (T % 9) / 1.1;
      if (f < 1 && alt > 17000) {
        const n = Math.floor(T / 9), x = W * ((n * 0.37) % 0.7 + 0.15) + f * 220, y = H * ((n * 0.23) % 0.35 + 0.05) + f * 90;
        const d = ctx.createLinearGradient(x, y, x - 90, y - 37);
        d.addColorStop(0, "rgba(255,255,255,0.9)"); d.addColorStop(1, "rgba(255,255,255,0)");
        ctx.globalAlpha = Math.sin(Math.PI * f); ctx.strokeStyle = d; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 90, y - 37); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },

    // Passage en douceur d'un ciel à l'autre
    couperFondu() { fondu = 0; ancien = null; },
    fondu(ctx, W, H, dt) {
      if (fondu <= 0) return;
      fondu -= dt / 1.2;
      if (fondu <= 0) { ancien = null; return; }
      ctx.globalAlpha = fondu; ctx.drawImage(ancien, 0, 0, W, H); ctx.globalAlpha = 1;
    },
  };
})();

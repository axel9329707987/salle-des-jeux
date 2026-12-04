// =====================================================================
//  LES PLANTES — dix espèces : ce qu'elles font, comment elles se croisent, leur dessin
//  Sauvegardées par leur numéro : ajouter à la fin, ne jamais changer l'ordre.
// =====================================================================
//  plancton : nourriture donnée · gene : ce qu'elle change chez les petits nés à côté (et dans le labo)

const PLANTES = [
  { nom: "Algue ruban", effet: "Donne du plancton.", labo: "La couleur tire vers le vert.", plancton: 1 },
  { nom: "Corail branche", effet: "Cache les proies : on ne les chasse pas près de lui.", labo: "Change la queue.", plancton: 0.4 },
  { nom: "Anémone", effet: "Soigne les créatures proches.", labo: "Allonge les nageoires.", plancton: 0.5 },
  { nom: "Herbier", effet: "Les œufs éclosent deux fois plus vite.", labo: "Rend sociable.", plancton: 0.7 },
  { nom: "Kelp géant", effet: "Donne beaucoup de plancton.", labo: "Fait grandir.", plancton: 2.4 },
  { nom: "Corail cerveau", effet: "Calme les chasseuses proches.", labo: "Rend courageuse.", plancton: 0.3 },
  { nom: "Fleur de lune", effet: "S'ouvre la nuit et nourrit les créatures éveillées.", labo: "Rend lumineuse.", plancton: 1 },
  { nom: "Éponge tubulaire", effet: "Fait des bulles et ralentit la vieillesse.", labo: "Rend transparente.", plancton: 0.6 },
  { nom: "Gorgone éventail", effet: "Attire plus d'œufs inconnus.", labo: "Donne un motif.", plancton: 0.5 },
  { nom: "Lotus abyssal", effet: "Double les mutations autour d'elle.", labo: "Donne une antenne.", plancton: 0.6 },
];
// Deux plantes adultes voisines peuvent donner la graine d'une troisième
const CROISEMENTS = { "0-2": 3, "0-1": 8, "1-2": 5, "0-3": 4, "2-4": 7, "3-5": 6, "6-8": 9 };

const Plantes = {
  croiser: (a, b) => CROISEMENTS[`${Math.min(a, b)}-${Math.max(a, b)}`],
  // Ce qu'une plante change dans les gènes d'un petit
  influer(g, type, teinte = 120) {
    const plus = (k, v) => { g[k] = borne(g[k] + v, ...PART[k]); };
    if (type === 0) g.t = (teinte + alea(-15, 15) + 720) % 360;
    else if (type === 1) g.queue = Math.floor(alea(0, 5));
    else if (type === 2) plus("nag", 0.35);
    else if (type === 3) plus("social", 0.4);
    else if (type === 4) plus("taille", 0.2);
    else if (type === 5) plus("courage", 0.4);
    else if (type === 6) plus("lueur", 0.4);
    else if (type === 7) plus("trans", 0.4);
    else if (type === 8) g.motif = 1 + Math.floor(alea(0, 4));
    else if (type === 9) g.antenne = 1 + Math.floor(alea(0, 3));
    return g;
  },

  // ----- Dessins : x, y = le pied ; h = hauteur voulue ; e = échelle ; nuit de 0 à 1 -----
  dessiner(ctx, p, x, y, e, T, nuit, i) {
    const h = 150 * p.h * e, k = Math.min(1, p.h + 0.15), c = (l, a = 1, d = 0, s = 55) => `hsla(${p.t + d},${s}%,${l}%,${a})`;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    const L = (dh, px, py, t, a) => Rendu.lueur(ctx, p.t + dh, px, py, t, a);
    switch (p.type) {
      case 0: this.feuilles(ctx, x, y, h * 1.15, e, T, i, c, 5, 1); break;
      case 4: { // kelp géant : une longue tige et ses feuilles
        for (let b = 0; b < 3; b++) {
          const l = h * (2.5 - b * 0.45), bx = x + (b - 1) * 20 * e;
          const pt = (u) => [bx + Math.sin(T * 0.5 + u * 3 + b + i) * 26 * e * u, y - l * u];
          ctx.strokeStyle = c(30); ctx.lineWidth = 4 * e * k;
          ctx.beginPath(); for (let u = 0; u <= 1.001; u += 0.1) ctx.lineTo(...pt(u)); ctx.stroke();
          for (let u = 0.12; u < 1; u += 0.1) for (const s of [-1, 1]) {
            const [px, py] = pt(u), w = 26 * e * k * (1.1 - u * 0.5), q = Math.sin(T * 0.9 + u * 9 + b) * 5 * e;
            ctx.fillStyle = c(34 + u * 22, 0.92);
            ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + s * w * 0.6, py - 10 * e + q, px + s * w, py + 9 * e + q); ctx.quadraticCurveTo(px + s * w * 0.4, py + 7 * e, px, py); ctx.fill();
          }
        }
        break;
      }
      case 1: {
        const br = (bx, by, a, l, n) => {
          const ex = bx + Math.cos(a) * l, ey = by + Math.sin(a) * l;
          ctx.strokeStyle = c(62 - n * 8); ctx.lineWidth = (2.2 + n * 2.6) * e * k;
          ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
          if (n) { const s = Math.sin(T * 0.6 + n + i) * 0.03; br(ex, ey, a - 0.45 + s, l * 0.72, n - 1); br(ex, ey, a + 0.42 + s, l * 0.7, n - 1); if (n === 3) br(ex, ey, a + s, l * 0.8, 1); }
          else { ctx.fillStyle = c(80); ctx.beginPath(); ctx.arc(ex, ey, 3 * e * k, 0, 7); ctx.fill(); if (nuit > 0.4) L(0, ex, ey, 24 * e, 0.5 * nuit); }
        };
        br(x, y, -1.57, h * 0.34, 3); break;
      }
      case 2: {
        ctx.fillStyle = c(34); ctx.beginPath(); ctx.ellipse(x, y, 30 * e * k, 12 * e * k, 0, 0, 7); ctx.fill();
        for (let j = 0; j < 17; j++) {
          const u = (j - 8) / 8, l = h * (0.6 - Math.abs(u) * 0.2), ex = x + u * 52 * e * k + Math.sin(T * 1.1 + j * 0.7) * 9 * e, ey = y - l;
          ctx.strokeStyle = c(42 + (j % 3) * 7); ctx.lineWidth = 5.5 * e * k;
          ctx.beginPath(); ctx.moveTo(x + u * 20 * e, y - 4 * e); ctx.quadraticCurveTo(x + u * 34 * e, y - l * 0.6, ex, ey); ctx.stroke();
          ctx.fillStyle = c(82); ctx.beginPath(); ctx.arc(ex, ey, 4.2 * e * k, 0, 7); ctx.fill();
          if (nuit > 0.4) L(0, ex, ey, 22 * e, 0.4 * nuit);
        }
        break;
      }
      case 3: // herbier : une petite prairie
        for (let j = 0; j < 26; j++) {
          const u = (j - 12.5) / 12.5, l = h * (0.42 + 0.22 * Math.abs(Math.sin(j * 2.7))), bx = x + u * 74 * e * k, b = Math.sin(T * 0.9 + j * 0.5 + i) * 11 * e;
          ctx.strokeStyle = c(30 + (j % 4) * 8); ctx.lineWidth = 3.4 * e * k;
          ctx.beginPath(); ctx.moveTo(bx, y + Math.abs(u) * 4 * e); ctx.quadraticCurveTo(bx, y - l * 0.6, bx + b, y - l); ctx.stroke();
        }
        break;
      case 5: { // corail cerveau : un dôme à méandres
        const r = h * 0.4 + 8 * e, g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.8, 2, x, y - r * 0.3, r * 1.3);
        g.addColorStop(0, c(76)); g.addColorStop(1, c(30)); ctx.fillStyle = g;
        ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, r * 1.25, r, 0, Math.PI, 0); ctx.fill(); ctx.clip();
        ctx.strokeStyle = c(26, 0.55); ctx.lineWidth = 2.6 * e;
        for (let j = 0; j < 7; j++) { ctx.beginPath(); for (let u = -1; u <= 1.01; u += 0.1) ctx.lineTo(x + u * r * 1.3, y - r * (j * 0.16) + Math.sin(u * 9 + j * 2 + p.t) * r * 0.08 - r * 0.15 * (1 - u * u)); ctx.stroke(); }
        ctx.restore(); break;
      }
      case 6: { // fleur de lune : fermée le jour, ouverte la nuit
        const o = 0.15 + nuit * 0.85, sx = x + Math.sin(T * 0.7 + i) * 9 * e, sy = y - h * 0.85;
        ctx.strokeStyle = c(34); ctx.lineWidth = 4 * e * k; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 10 * e, y - h * 0.4, sx, sy); ctx.stroke();
        this.feuilles(ctx, x, y, h * 0.4, e, T, i, c, 3, 0.8);
        if (nuit > 0.1) L(0, sx, sy, 190 * e * k, 0.4 * nuit);
        for (let j = 0; j < 7; j++) {
          const a = -Math.PI / 2 + (j - 3) * 0.42 * o, l = 40 * e * k, ex = sx + Math.cos(a) * l, ey = sy + Math.sin(a) * l, w = 0.24 + 0.16 * o;
          ctx.fillStyle = c(88 - Math.abs(j - 3) * 6, 0.86, j * 7, 70);
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + Math.cos(a - w) * l * 0.8, sy + Math.sin(a - w) * l * 0.8, ex, ey); ctx.quadraticCurveTo(sx + Math.cos(a + w) * l * 0.8, sy + Math.sin(a + w) * l * 0.8, sx, sy); ctx.fill();
        }
        if (nuit > 0.5) L(40, sx, sy - 8 * e, 40 * e, 0.9);
        break;
      }
      case 7: // éponge : des tubes
        for (let j = 0; j < 5; j++) {
          const l = h * (0.45 + 0.22 * Math.abs(Math.sin(j * 1.9 + p.t))), w = 11 * e * k, bx = x + (j - 2) * 20 * e * k, tx = bx + (j - 2) * 6 * e, ty = y - l;
          const g = ctx.createLinearGradient(bx - w, 0, bx + w, 0); g.addColorStop(0, c(32)); g.addColorStop(0.4, c(66)); g.addColorStop(1, c(38)); ctx.fillStyle = g;
          ctx.beginPath(); ctx.moveTo(bx - w * 0.7, y); ctx.quadraticCurveTo(bx - w * 0.8, y - l * 0.5, tx - w, ty); ctx.lineTo(tx + w, ty); ctx.quadraticCurveTo(bx + w * 0.8, y - l * 0.5, bx + w * 0.7, y); ctx.fill();
          ctx.fillStyle = c(18); ctx.beginPath(); ctx.ellipse(tx, ty, w, w * 0.4, 0, 0, 7); ctx.fill(); ctx.strokeStyle = c(78); ctx.lineWidth = 1.6 * e; ctx.stroke();
        }
        break;
      case 8: { // gorgone : un éventail de dentelle
        const b = Math.sin(T * 0.5 + i) * 0.04;
        for (let j = 0; j < 15; j++) {
          const a = -Math.PI / 2 + (j - 7) * 0.13 + b, l = h * (1.02 - Math.abs(j - 7) * 0.035), ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l;
          ctx.strokeStyle = c(56 - Math.abs(j - 7) * 2, 0.95, 0, 70); ctx.lineWidth = 2.4 * e * k;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.4, y - l * 0.5, ex, ey); ctx.stroke();
        }
        ctx.strokeStyle = c(72, 0.5, 0, 70); ctx.lineWidth = 1.3 * e;
        for (let r = 0.35; r < 1; r += 0.13) { ctx.beginPath(); ctx.arc(x, y, h * r, -Math.PI / 2 - 0.86 + b, -Math.PI / 2 + 0.86 + b); ctx.stroke(); }
        break;
      }
      case 9: { // lotus abyssal : un cœur de lumière
        const sy = y - h * 0.22, bat = 0.7 + 0.3 * Math.sin(T * 1.4 + i);
        L(0, x, sy, 220 * e * k, 0.35 * bat + 0.2 * nuit);
        for (let r = 2; r >= 0; r--) for (let j = 0; j < 7; j++) {
          const a = -Math.PI / 2 + (j - 3) * (0.46 - r * 0.02), l = (54 - (2 - r) * 13) * e * k, ex = x + Math.cos(a) * l * 1.2, ey = sy + Math.sin(a) * l * 0.9 + r * 6 * e;
          ctx.fillStyle = c(24 + (2 - r) * 18, 0.95, (2 - r) * 24, 70);
          ctx.beginPath(); ctx.moveTo(x, sy + 16 * e); ctx.quadraticCurveTo(ex - 14 * e, ey + 14 * e, ex, ey); ctx.quadraticCurveTo(ex + 14 * e, ey + 14 * e, x, sy + 16 * e); ctx.fill();
        }
        L(50, x, sy, 44 * e * k, 0.9 * bat);
        for (let j = 0; j < 4; j++) { const u = (T * 0.16 + j / 4) % 1; L(50, x + Math.sin(T + j * 2) * 22 * e, sy - u * 120 * e, 13 * e, 0.8 * (1 - u) * k); }
        break;
      }
    }
  },
  feuilles(ctx, x, y, h, e, T, i, c, n, large) {
    for (let j = 0; j < n; j++) {
      const l = h * (0.72 + 0.3 * Math.abs(Math.sin(j * 2.3 + i))), bx = x + (j - (n - 1) / 2) * 11 * e, b1 = Math.sin(T * 0.8 + j + i) * 14 * e, b2 = Math.sin(T * 0.8 + j + i + 1.2) * 26 * e, w = large * e;
      const g = ctx.createLinearGradient(0, y, 0, y - l); g.addColorStop(0, c(16)); g.addColorStop(1, c(54));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(bx - 4 * w, y);
      ctx.bezierCurveTo(bx - 11 * w + b1 * 0.4, y - l * 0.35, bx - 9 * w + b1, y - l * 0.7, bx + b2, y - l);
      ctx.bezierCurveTo(bx + 11 * w + b1, y - l * 0.7, bx + 10 * w + b1 * 0.4, y - l * 0.35, bx + 4 * w, y); ctx.fill();
      ctx.strokeStyle = c(64, 0.35); ctx.lineWidth = 1.2 * e; ctx.beginPath(); ctx.moveTo(bx, y); ctx.bezierCurveTo(bx + b1 * 0.4, y - l * 0.35, bx + b1, y - l * 0.7, bx + b2, y - l); ctx.stroke();
    }
  },
  portrait(cv, type, teinte, h = 0.85) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), W = cv.clientWidth || 120, H = cv.clientHeight || 90;
    cv.width = W * dpr; cv.height = H * dpr;
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.dessiner(ctx, { type, t: teinte, h: type === 4 ? h * 0.45 : h }, W / 2, H - 8, H / 185, 1.3, type === 6 ? 1 : 0.2, 1);
  },
};

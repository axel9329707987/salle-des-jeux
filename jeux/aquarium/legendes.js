// =====================================================================
//  LES ESPÈCES LÉGENDAIRES — on les obtient seulement au laboratoire, avec la bonne recette
//  Sauvegardées par leur numéro (1 à 12) : ajouter à la fin, ne jamais changer l'ordre.
// =====================================================================
//  recette(a, b, m) : a et b = gènes des parents · m = { eau, nuit (vrai/faux), plante (numéro ou null) }

const LEGENDE = { chance: 0.4, essaisSurs: 4, jetons: 40 };
const deux = (a, b, f, g) => (f(a) && g(b)) || (f(b) && g(a));
const corps = (n) => (x) => x.corps === n;
const chaud = (x) => x.t < 48 || x.t > 325;

const LEGENDES = [
  null,
  { nom: "Dragon de corail", etage: 1, teinte: [8, 45], indice: "Un ruban et une nacre, dans l'eau claire, nourris d'un corail en branches.", recette: (a, b, m) => deux(a, b, corps(2), corps(4)) && m.eau === "claire" && m.plante === 1 },
  { nom: "Raie de lune", etage: 0, teinte: [225, 50], indice: "Deux nacres qui s'aiment la nuit, sous une fleur qui ne s'ouvre qu'alors.", recette: (a, b, m) => a.corps === 4 && b.corps === 4 && m.nuit && m.plante === 6 },
  { nom: "Lanterne royale", etage: 2, teinte: [285, 48], indice: "Deux fanaux se sont trouvés au plus profond des abysses.", recette: (a, b, m) => a.antenne === 1 && b.antenne === 1 && m.eau === "abysses" },
  { nom: "Hippocampe d'ambre", etage: 1, teinte: [36, 18], indice: "Un ruban, une perle, une eau chaude et une prairie.", recette: (a, b, m) => deux(a, b, corps(2), corps(1)) && m.eau === "chaude" && m.plante === 3 },
  { nom: "Nautile d'opale", etage: 2, teinte: [190, 300], indice: "Deux perles et l'éponge qui souffle des bulles.", recette: (a, b, m) => a.corps === 1 && b.corps === 1 && m.plante === 7 },
  { nom: "Reine des ombrelles", etage: 0, teinte: [318, 265], indice: "Deux ombrelles, la nuit, qui ne portent pas la même traîne.", recette: (a, b, m) => a.corps === 3 && b.corps === 3 && a.queue !== b.queue && m.nuit },
  { nom: "Carpe d'or", etage: 0, teinte: [44, 14], indice: "En plein jour, eau claire : une lunelle voilée, une lunelle fourchue.", recette: (a, b, m) => a.corps === 0 && b.corps === 0 && deux(a, b, (x) => x.queue === 1, (x) => x.queue === 2) && m.eau === "claire" && !m.nuit },
  { nom: "Axolotl d'aurore", etage: 1, teinte: [334, 165], indice: "Des filaments dans l'eau froide, et l'anémone qui soigne.", recette: (a, b, m) => (a.antenne === 3 || b.antenne === 3) && m.eau === "froide" && m.plante === 2 },
  { nom: "Baleine de poche", etage: 0, teinte: [216, 195], indice: "Deux géantes dans l'eau froide. L'enfant sera petit.", recette: (a, b, m) => a.taille > 1.12 && b.taille > 1.12 && m.eau === "froide" },
  { nom: "Serpent d'étoiles", etage: 2, teinte: [238, 205], indice: "Deux étoilées, de nuit, là où il fait déjà noir.", recette: (a, b, m) => a.motif === 4 && b.motif === 4 && m.nuit && m.eau === "abysses" },
  { nom: "Phénix des mers", etage: 0, teinte: [14, 46], indice: "Deux couleurs de feu, l'eau chaude, la lumière du jour.", recette: (a, b, m) => chaud(a) && chaud(b) && m.eau === "chaude" && !m.nuit },
  { nom: "Poulpe de velours", etage: 2, teinte: [272, 330], indice: "Une ombrelle et une chasseuse, dans les abysses, près du corail qui apaise.", recette: (a, b, m) => deux(a, b, corps(3), (x) => x.chasse > 0.75) && m.eau === "abysses" && m.plante === 5 },
];

const Legendes = {
  // La légende que donnerait ce croisement, ou 0
  trouver(a, b, m) { for (let i = 1; i < LEGENDES.length; i++) if (LEGENDES[i].recette(a, b, m)) return i; return 0; },
  gene(id, g) { const l = LEGENDES[id]; return { ...g, legende: id, t: l.teinte[0], t2: l.teinte[1], taille: borne(g.taille, 1.05, 1.35), lueur: 0.9, chasse: Math.min(g.chasse, 0.5), courage: Math.max(g.courage, 0.65) }; },

  // ----- Dessins : tournées vers la droite, ~110 de long. n = nage, T = temps -----
  dessiner(ctx, g, n, T, o) {
    const [h, h2] = LEGENDES[g.legende].teinte, c = (l, a = 1, d = 0, s = 78) => `hsla(${h + d},${o.faible ? 30 : s}%,${l}%,${a})`, c2 = (l, a = 1, s = 82) => `hsla(${h2},${o.faible ? 30 : s}%,${l}%,${a})`;
    const lu = (x, y, t, a, dh = h) => Rendu.lueur(ctx, dh, x, y, t, a, 90, 68), oeil = (x, y, r) => Rendu.oeil(ctx, { t: h, t2: h2 }, x, y, r, T);
    const vert = (y1, y2, ...l) => { const q = ctx.createLinearGradient(0, y1, 0, y2); l.forEach((x, i) => q.addColorStop(i / (l.length - 1), x)); return q; };
    const forme = (f, d, trait) => { const p = typeof d === "string" ? new Path2D(d) : d; if (f) { ctx.fillStyle = f; ctx.fill(p); } if (trait) { ctx.strokeStyle = trait; ctx.lineWidth = 1.4; ctx.stroke(p); } return p; };
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    lu(0, 0, 250, 0.42);
    // Un corps de serpent : points de la tête à la queue
    const corde = (N, L, amp, f, v = 1.6) => Array.from({ length: N + 1 }, (_, i) => { const u = i / N; return { u, x: L * (0.5 - u), y: Math.sin(n * v - u * f) * amp * (0.15 + u) }; });
    const tube = (pts, w, couleur) => { ctx.fillStyle = couleur; ctx.beginPath(); for (const p of pts) ctx.lineTo(p.x, p.y - w(p.u)); for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].x, pts[i].y + w(pts[i].u)); ctx.fill(); };

    switch (g.legende) {
      case 1: { // Dragon de corail
        const P = corde(26, 136, 15, 7), w = (u) => 10 * Math.pow(1 - u, 0.7) + 2;
        for (let i = 3; i < 25; i += 3) for (const s of [-1, 1]) { const p = P[i], l = 23 * (1 - p.u * 0.5), b = Math.sin(n * 1.2 - i) * 5; ctx.fillStyle = c2(62, 0.75); ctx.beginPath(); ctx.moveTo(p.x + 4, p.y); ctx.quadraticCurveTo(p.x - 4, p.y + s * l * 0.8, p.x - 15 + b, p.y + s * (l + w(p.u))); ctx.quadraticCurveTo(p.x - 9, p.y + s * l * 0.5, p.x - 8, p.y); ctx.fill(); }
        tube(P, w, vert(-18, 20, c(72), c(52), c(34)));
        ctx.fillStyle = c2(82, 0.8); for (let i = 3; i < 24; i += 2) { ctx.beginPath(); ctx.arc(P[i].x, P[i].y + 2, 1.9, 0, 7); ctx.fill(); }
        forme(vert(-16, 12, c(74), c(46)), "M58 -11C70 -15 84 -9 98 0C86 7 72 11 60 10Z", c(88, 0.5));
        ctx.strokeStyle = c2(72); ctx.lineWidth = 3; ctx.stroke(new Path2D("M62 -11C56 -20 46 -24 40 -24M70 -12C66 -24 56 -30 48 -32"));
        ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(92, 2); ctx.bezierCurveTo(88, 16, 76, 18, 66, 22 + Math.sin(T * 2) * 4); ctx.stroke(); oeil(74, -4, 5.5); break;
      }
      case 2: { // Raie de lune
        const b = Math.sin(n * 0.8) * 0.2 + 1;
        ctx.strokeStyle = c(66); let px = -34, py = 0; for (let i = 1; i < 14; i++) { const x = -34 - i * 5, y = Math.sin(n - i * 0.4) * i * 0.8; ctx.lineWidth = 4 - i * 0.26; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke(); px = x; py = y; }
        const d = new Path2D(); d.moveTo(54, 0); d.bezierCurveTo(40, -18, 18, -30 * b, -8, -66 * b); d.bezierCurveTo(-14, -40, -16, -18, -40, 0); d.bezierCurveTo(-16, 18, -14, 40, -8, 66 * b); d.bezierCurveTo(18, 30 * b, 40, 18, 54, 0);
        forme(vert(-66, 66, c(30), c(52), c(30)), d, c(88, 0.7)); ctx.save(); ctx.clip(d);
        for (let i = 0; i < 26; i++) lu(Math.sin(i * 7.3) * 34, Math.sin(i * 3.1) * 56 * b, 6 + (i % 3) * 3, 0.5 + 0.5 * Math.sin(T * 2 + i), 210);
        ctx.restore(); lu(2, 0, 58, 0.8, 50); ctx.fillStyle = "#fff6d8"; ctx.beginPath(); ctx.arc(2, 0, 12, 0, 7); ctx.fill(); ctx.fillStyle = c(46); ctx.beginPath(); ctx.arc(7, -3, 10, 0, 7); ctx.fill(); oeil(40, -8, 4); oeil(40, 8, 4); break;
      }
      case 3: { // Lanterne royale
        forme(c2(60, 0.55), "M-34 0C-56 -30 -70 -22 -74 -30C-66 -6 -66 6 -74 30C-70 22 -56 30 -34 0Z"); forme(c2(60, 0.5), "M-18 -36C-22 -54 -4 -58 10 -42Z");
        const d = forme(vert(-44, 44, c(52), c(34), c(18)), "M52 2C48 -38 -10 -54 -38 -6C-12 46 44 44 52 2Z", c(80, 0.6));
        ctx.save(); ctx.clip(d); for (let i = 0; i < 9; i++) lu(-26 + i * 8, Math.sin(i * 2) * 22, 11, 0.6 + 0.4 * Math.sin(T * 2 + i), h2); ctx.restore();
        forme("#1a0828", "M52 4C40 12 22 14 8 8C22 26 46 24 52 4Z"); ctx.fillStyle = "#fff"; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(46 - i * 8, 8 + (i > 2 ? 1 : 0)); ctx.lineTo(41 - i * 8, 9); ctx.lineTo(43 - i * 8, 17 - i); ctx.fill(); }
        const ex = 64 + Math.sin(T) * 5, ey = -46 + Math.sin(T * 1.4) * 4; ctx.strokeStyle = c(70); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(12, -40); ctx.quadraticCurveTo(26, -76, ex, ey); ctx.stroke(); lu(ex, ey, 110, 0.9, h2); forme("#fff6cf", `M${ex - 9} ${ey + 4}L${ex - 11} ${ey - 8}L${ex - 4} ${ey - 2}L${ex} ${ey - 11}L${ex + 4} ${ey - 2}L${ex + 11} ${ey - 8}L${ex + 9} ${ey + 4}Z`); oeil(20, -12, 10); break;
      }
      case 4: { // Hippocampe d'ambre
        ctx.save(); ctx.rotate(Math.sin(n * 0.6) * 0.08);
        forme(c2(68, 0.6), `M-14 -8C-34 -22 -40 ${4 + Math.sin(n * 3) * 4} -30 18C-24 14 -16 10 -13 6Z`);
        const d = forme(vert(-60, 62, c(78), c(56), c(40)), "M8 -58C-12 -58 -20 -40 -10 -26C-22 -10 -20 12 -6 26C2 36 2 48 -8 50C-18 50 -18 38 -10 38C-22 32 -30 46 -22 56C-10 68 14 60 14 38C14 24 24 10 20 -8C18 -18 12 -22 14 -28C24 -30 34 -30 44 -28C48 -32 46 -36 42 -37C34 -38 28 -42 26 -48C22 -56 16 -58 8 -58Z", c(90, 0.6));
        ctx.save(); ctx.clip(d); ctx.strokeStyle = c(34, 0.4); ctx.lineWidth = 2; for (let y = -22; y < 60; y += 8) { ctx.beginPath(); ctx.moveTo(-34, y); ctx.quadraticCurveTo(0, y + 7, 30, y - 2); ctx.stroke(); } ctx.restore();
        forme(c2(60), "M2 -57L-4 -72L4 -66L9 -76L13 -66L21 -70L15 -57Z"); oeil(12, -42, 6); ctx.restore(); break;
      }
      case 5: { // Nautile d'opale
        for (let i = 0; i < 9; i++) { ctx.strokeStyle = c2(74, 0.85); ctx.lineWidth = 4.5 - (i % 3); const a = -14 + i * 5; ctx.beginPath(); ctx.moveTo(26, 12 + a * 0.4); ctx.bezierCurveTo(46, 10 + a, 56, 14 + a + Math.sin(T * 2 + i) * 7, 72 + Math.sin(T * 1.5 + i) * 6, 6 + a * 1.5); ctx.stroke(); }
        const d = new Path2D("M34 20C44 -28 6 -58 -28 -42C-66 -24 -60 34 -22 44C6 50 30 42 34 20Z"), q = ctx.createRadialGradient(-20, -18, 4, -10, 0, 56);
        q.addColorStop(0, "#fff"); q.addColorStop(0.35, c(82)); q.addColorStop(0.65, c(72, 1, 110)); q.addColorStop(1, c(62, 1, 60)); forme(q, d, "#fff");
        ctx.save(); ctx.clip(d); for (let i = 0; i < 9; i++) { ctx.strokeStyle = `hsla(${h + i * 34 + T * 20},80%,62%,.5)`; ctx.lineWidth = 5; const a = 0.5 + i * 0.62; ctx.beginPath(); ctx.moveTo(-12, 2); ctx.quadraticCurveTo(-12 + Math.cos(a + 0.6) * 30, 2 + Math.sin(a + 0.6) * 30, -12 + Math.cos(a) * 60, 2 + Math.sin(a) * 60); ctx.stroke(); } ctx.restore();
        ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 2.5; ctx.beginPath(); for (let a = 0; a < 11; a += 0.3) ctx.lineTo(-12 + Math.cos(a) * a * 2.6, 2 + Math.sin(a) * a * 2.6); ctx.stroke(); oeil(30, 6, 8); break;
      }
      case 6: { // Reine des ombrelles
        const p = Math.sin(n * 0.7), r = 46 * (1 - p * 0.08), H = 46 * (1 + p * 0.1);
        for (let i = 0; i < 7; i++) { const u = (i - 3) / 3; ctx.strokeStyle = i % 2 ? c2(78, 0.45) : c(80, 0.5); ctx.lineWidth = i % 2 ? 11 : 3; ctx.beginPath(); for (let v = 0; v <= 1.01; v += 0.1) ctx.lineTo(u * r * 0.6 + Math.sin(T * 1.3 + v * 5 + i) * 13 * v, 6 + v * (92 + (i % 3) * 14)); ctx.stroke(); }
        const d = new Path2D(); d.moveTo(-r, 8); d.bezierCurveTo(-r * 1.1, -H * 1.3, r * 1.1, -H * 1.3, r, 8); for (let i = 0; i < 8; i++) { const x = r - (i + 1) * r / 4; d.quadraticCurveTo(x + r / 8, 18 + p * 3, x, 8); }
        const q = ctx.createRadialGradient(-10, -26, 2, 0, -8, 56); q.addColorStop(0, "#fff"); q.addColorStop(0.5, c(76, 0.75)); q.addColorStop(1, c2(58, 0.85)); forme(q, d, "#fff");
        for (let i = 0; i < 5; i++) lu(-26 + i * 13, -4 - Math.sin(i / 4 * 3.14) * 14, 16, 0.6 + 0.4 * Math.sin(T * 2 + i), 50);
        forme("#ffe9a0", `M-20 ${-H * 0.82}L-24 ${-H - 18}L-11 ${-H - 4}L0 ${-H - 24}L11 ${-H - 4}L24 ${-H - 18}L20 ${-H * 0.82}Q0 ${-H - 3} -20 ${-H * 0.82}Z`); lu(0, -H - 20, 40, 0.6, 50); oeil(6, 0, 6); oeil(27, 0, 5.5); break;
      }
      case 7: { // Carpe d'or
        const b = Math.sin(n * 1.5); forme(c2(62, 0.5), `M-36 0C-62 ${-40 + b * 8} -92 -34 -104 ${-18 + b * 10}C-84 -8 -86 8 -100 ${26 - b * 10}C-84 38 -60 ${36 + b * 8} -36 0Z`);
        forme(c2(64, 0.55), `M14 -20C-2 -50 -34 -44 -44 ${-34 + b * 4}C-30 -28 -26 -18 -24 -12Z`); forme(c2(64, 0.55), `M10 16C0 44 -18 46 -34 ${42 + b * 6}C-20 32 -16 20 -14 12Z`);
        const d = forme(vert(-26, 26, c(80), c(58), c(88)), "M60 2C50 -22 10 -32 -40 -4Q-44 0 -40 4C10 30 50 22 60 2Z", "#fff6d0");
        ctx.save(); ctx.clip(d); ctx.strokeStyle = c(40, 0.4); ctx.lineWidth = 1.3; for (let i = 0; i < 8; i++) for (let j = -3; j < 4; j++) { ctx.beginPath(); ctx.arc(24 - i * 9, j * 9 + (i % 2) * 4.5, 6, 1.6, 4.7); ctx.stroke(); } ctx.fillStyle = c2(54, 0.8); for (const [x, y, r] of [[20, -18, 15], [-12, -8, 12], [-30, 4, 8]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.7, 0.3, 0, 7); ctx.fill(); } ctx.restore();
        ctx.strokeStyle = c(78); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(56, 8); ctx.quadraticCurveTo(62, 20, 50 + Math.sin(T * 2) * 4, 28); ctx.stroke(); lu(0, 0, 90, 0.3 + 0.15 * Math.sin(T * 2)); oeil(42, -4, 6); break;
      }
      case 8: { // Axolotl d'aurore
        const b = Math.sin(n * 1.4); forme(c(78, 0.7), `M-24 -8C-50 -20 -76 ${-16 + b * 8} -86 ${b * 12}C-74 ${14 + b * 8} -48 14 -24 8Z`);
        ctx.strokeStyle = c(70); ctx.lineWidth = 6; for (const [x, s] of [[14, 1], [-16, -1]]) { ctx.beginPath(); ctx.moveTo(x, 12); ctx.quadraticCurveTo(x - 4, 24, x - 10 + b * s * 6, 27); ctx.stroke(); }
        forme(vert(-18, 18, c(88), c(74), c(86)), "M40 0C40 -20 4 -18 -30 -9Q-40 0 -30 9C4 18 40 20 40 0Z");
        for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const a = 2.2 + i * 0.5, bx = 30, by = -6, l = 34, ex = bx + Math.cos(a) * l + Math.sin(T * 1.6 + i) * 4, ey = by + s * Math.sin(a) * l; ctx.strokeStyle = `hsl(${h2 + i * 60},80%,68%)`; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(bx, by + s * 6); ctx.quadraticCurveTo(bx - 10, by + s * 24, ex, ey); ctx.stroke(); ctx.lineWidth = 2; for (let k = 0.4; k < 1; k += 0.2) { ctx.beginPath(); ctx.moveTo(bx + (ex - bx) * k, by + (ey - by) * k); ctx.lineTo(bx + (ex - bx) * k - 7, by + (ey - by) * k + s * 6); ctx.stroke(); } lu(ex, ey, 22, 0.7, h2 + i * 60); }
        forme(vert(-24, 24, c(92), c(78)), "M62 0C62 -26 22 -28 20 0C22 26 62 24 62 0Z", "#fff"); ctx.strokeStyle = c(40); ctx.lineWidth = 2; ctx.stroke(new Path2D("M60 8Q50 15 40 10")); oeil(50, -5, 5); break;
      }
      case 9: { // Baleine de poche
        const b = Math.sin(n); forme(c(44), `M-50 ${b * 4}C-62 -6 -84 ${-26 + b * 12} -88 ${-14 + b * 14}C-80 0 -80 0 -88 ${16 + b * 14}C-80 ${22 + b * 8} -62 10 -50 ${4 + b * 4}Z`);
        const d = forme(vert(-34, 36, c(58), c(40), c2(88)), "M66 4C62 -36 -4 -44 -54 0C-10 40 58 40 66 4Z", c(80, 0.5));
        ctx.save(); ctx.clip(d); for (let i = 0; i < 22; i++) lu(-40 + (i * 37) % 96, -26 + (i * 23) % 34, 5 + (i % 4) * 3, 0.5 + 0.5 * Math.sin(T * 1.6 + i), 200); ctx.strokeStyle = c(50, 0.35); ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(64, 10 + i * 4); ctx.quadraticCurveTo(26, 22 + i * 4, -8, 18 + i * 4); ctx.stroke(); } ctx.restore();
        ctx.save(); ctx.translate(14, 20); ctx.rotate(0.5 + b * 0.25); forme(c(36), "M8 -4C2 10 -14 26 -28 24C-24 10 -12 -2 -2 -6Z"); ctx.restore(); ctx.strokeStyle = "rgba(220,245,255,.7)"; ctx.lineWidth = 2; for (let i = -1; i < 2; i++) { ctx.beginPath(); ctx.moveTo(14, -34); ctx.quadraticCurveTo(14 + i * 4, -50, 14 + i * 13, -48 - Math.abs(Math.sin(T * 1.5)) * 6); ctx.stroke(); } oeil(42, 2, 5.5); break;
      }
      case 10: { // Serpent d'étoiles
        const P = corde(22, 168, 24, 8, 1.1); ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = c(72, 0.55); ctx.lineWidth = 2; ctx.beginPath(); for (const p of P) ctx.lineTo(p.x, p.y); ctx.stroke(); tube(P, (u) => 13 * Math.pow(1 - u, 0.6) * (u < 0.1 ? 0.6 + u * 4 : 1), c(60, 0.22)); ctx.restore();
        for (let i = 0; i < P.length; i += 2) { const p = P[i], r = 5 * (1 - p.u * 0.5), s = 0.7 + 0.3 * Math.sin(T * 3 + i); lu(p.x, p.y, 34 * s, 0.9, i % 4 ? h : 48); ctx.fillStyle = "#fff"; ctx.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + T * 0.4, q = k % 2 ? r * 0.35 : r; ctx.lineTo(p.x + Math.cos(a) * q, p.y + Math.sin(a) * q); } ctx.fill(); }
        for (let i = 3; i < 20; i += 4) { const p = P[i], s = i % 8 === 3 ? 1 : -1; ctx.strokeStyle = c(80, 0.5); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 12, p.y + s * 26); ctx.stroke(); lu(p.x - 12, p.y + s * 26, 16, 0.9, 48); } oeil(P[0].x - 8, P[0].y - 3, 5); break;
      }
      case 11: { // Phénix des mers
        const b = Math.sin(n * 1.1); for (let i = 0; i < 5; i++) { const u = (i - 2) / 2; forme(`hsla(${h2 - i * 9},95%,${64 - Math.abs(u) * 8}%,.7)`, `M-18 0C-50 ${u * 20} -78 ${u * 44 + b * 8} ${-112 + Math.abs(u) * 18} ${u * 52 + Math.sin(T * 1.6 + i) * 9}C-74 ${u * 24} -40 ${u * 8 + 8} -18 4Z`); lu(-104 + Math.abs(u) * 18, u * 50 + Math.sin(T * 1.6 + i) * 9, 26, 0.8, h2); }
        for (const s of [-1, 1]) forme(s < 0 ? c2(62, 0.85) : c2(70, 0.9), `M22 ${s * 6}C8 ${s * 30} -14 ${s * (56 + b * 10)} -46 ${s * (60 + b * 14)}C-34 ${s * 46} -36 ${s * 38} -44 ${s * 32}C-26 ${s * 32} -26 ${s * 24} -32 ${s * 16}C-18 ${s * 18} -10 ${s * 8} -6 ${s * 2}Z`);
        forme(vert(-16, 16, c2(82), c(58), c(42)), "M62 -2C50 -18 20 -20 -24 0C18 18 50 16 62 -2Z", "#ffeeb0"); ctx.strokeStyle = c2(68); ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(36 - i * 4, -14); ctx.quadraticCurveTo(30 - i * 6, -30, 16 - i * 9, -32 - i * 3 + b * 3); ctx.stroke(); } forme(c2(58), "M60 -5L74 0L59 4Z"); oeil(44, -4, 5); break;
      }
      case 12: { // Poulpe de velours
        for (let i = 0; i < 8; i++) { const u = (i - 3.5) / 3.5, pts = []; for (let v = 0; v <= 1.01; v += 0.1) pts.push({ x: -4 + u * 26 - v * 42 + Math.sin(n + v * 4 + i) * 7 * v, y: 18 + v * 46 + u * 16 * v + Math.sin(T * 1.4 + v * 5 + i * 1.3) * 10 * v }); pts.forEach((p, k) => { p.u = k / 10; }); ctx.strokeStyle = c(40 + (i % 3) * 8); for (let k = 1; k < pts.length; k++) { ctx.lineWidth = 12 * (1 - k / 11) + 1.5; ctx.beginPath(); ctx.moveTo(pts[k - 1].x, pts[k - 1].y); ctx.lineTo(pts[k].x, pts[k].y); ctx.stroke(); } ctx.fillStyle = c2(78, 0.8); for (let k = 2; k < 10; k += 2) { ctx.beginPath(); ctx.arc(pts[k].x + 2, pts[k].y, 2.4 * (1 - k / 12), 0, 7); ctx.fill(); } }
        const d = forme(vert(-56, 26, c(70), c(46), c(34)), "M40 8C44 -14 34 -30 18 -38C-4 -62 -44 -56 -50 -30C-52 -10 -34 2 -26 18C-8 32 34 30 40 8Z", c(84, 0.5)); ctx.save(); ctx.clip(d); for (let i = 0; i < 12; i++) lu(-38 + (i * 29) % 64, -44 + (i * 17) % 44, 10, 0.5 + 0.4 * Math.sin(T * 1.5 + i), h2); ctx.restore(); oeil(24, -4, 8.5); oeil(4, -2, 7.5); break;
      }
    }
  },
};

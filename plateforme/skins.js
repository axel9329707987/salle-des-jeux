// =====================================================================
//  SKINS — les dessins partagés des objets de la boutique
//  Le MÊME code dessine l'aperçu dans la boutique (accueil) et l'objet dans le jeu,
//  comme ça ce qu'on achète est exactement ce qu'on voit en jouant.
//  Les données de chaque objet (couleurs, motif…) sont dans CATALOGUE (plateforme.js).
// =====================================================================

const Skins = {
  // ----- Petits outils de couleur -----
  rgb(hex) {
    const n = parseInt(hex.replace("#", ""), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  },
  hex([r, g, b]) {
    return "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  },

  // =====================================================================
  //  TEINTURE (Boum Island) : recolore la texture du perso, pixel par pixel
  //  t = { sat: saturation gardée (1 = normale), lum: luminosité, mix: "#couleur", force: 0 à 1 }
  //  mix/force : on mélange chaque pixel avec la couleur, en gardant ses ombres et lumières.
  // =====================================================================
  teindrePixel(r, g, b, t) {
    const gris = 0.3 * r + 0.59 * g + 0.11 * b;
    const sat = t.sat ?? 1;
    r = gris + (r - gris) * sat; g = gris + (g - gris) * sat; b = gris + (b - gris) * sat;
    if (t.mix) {
      const [mr, mg, mb] = this.rgb(t.mix);
      const k = (gris / 255) * 1.55, f = t.force ?? 0.5;
      r += (mr * k - r) * f; g += (mg * k - g) * f; b += (mb * k - b) * f;
    }
    const l = t.lum ?? 1;
    return [r * l, g * l, b * l];
  },
  teindreCanvas(ctx, w, h, t) {
    if (!t) return;
    const img = ctx.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const [r, g, b] = this.teindrePixel(d[i], d[i + 1], d[i + 2], t);
      d[i] = r; d[i + 1] = g; d[i + 2] = b;
    }
    ctx.putImageData(img, 0, 0);
  },
  // Une couleur seule (pour l'ancien perso en formes de base) : nombre 0xRRGGBB → nombre
  teindreCouleur(n, t) {
    if (!t) return n;
    const [r, g, b] = this.teindrePixel((n >> 16) & 255, (n >> 8) & 255, n & 255, t);
    return parseInt(this.hex([r, g, b]).slice(1), 16);
  },

  // Aperçu de la teinture : un petit perso dessiné puis teint avec la même fonction que dans le jeu
  apercuTeinture(canvas, o) {
    const W = (canvas.width = 220), H = (canvas.height = 120), g = canvas.getContext("2d");
    g.clearRect(0, 0, W, H);
    const perso = (x, haut, bas, chapeau) => {
      g.fillStyle = "#2a2a30"; g.fillRect(x - 15, 96, 12, 10); g.fillRect(x + 3, 96, 12, 10);  // chaussures
      g.fillStyle = bas; g.fillRect(x - 14, 76, 11, 22); g.fillRect(x + 3, 76, 11, 22);       // jambes
      g.fillStyle = haut; g.beginPath(); g.roundRect(x - 20, 50, 40, 30, 9); g.fill();          // buste
      g.fillStyle = "#f1c6a0"; g.beginPath(); g.arc(x, 34, 20, 0, Math.PI * 2); g.fill();      // tête
      g.fillStyle = chapeau; g.beginPath(); g.arc(x, 30, 21, Math.PI, 0); g.fill();            // bonnet
      g.fillStyle = "#1a1a22"; g.fillRect(x - 8, 34, 4, 6); g.fillRect(x + 5, 34, 4, 6);     // yeux
    };
    perso(70, "#1f3f8a", "#6a6f7a", "#d94040");
    perso(150, "#c4682a", "#eae2d2", "#3fa84a");
    this.teindreCanvas(g, W, H, o.teinte);
  },

  // =====================================================================
  //  VOILE DE PARACHUTE (Boum Island) : une texture où u = tour de la voile, v = du haut au bord
  //  o.motif : uni, bandes, damier, pois, pasteque, arcenciel, flammes, galaxie
  // =====================================================================
  dessinerVoile(ctx, W, H, o) {
    const c = o.couleurs || ["#ffe14d"];
    const fuseaux = 16; // la voile a 16 « fuseaux » (comme un vrai parachute)
    const lf = W / fuseaux;
    switch (o.motif) {
      case "bandes":
        for (let i = 0; i < fuseaux; i++) { ctx.fillStyle = c[i % c.length]; ctx.fillRect(i * lf, 0, lf + 1, H); }
        break;
      case "arcenciel": {
        const arc = ["#ff4d4d", "#ff9a1a", "#ffd23f", "#3ddc84", "#3d9bff", "#7a5cff", "#d94bff", "#ff5fa8"];
        for (let i = 0; i < fuseaux; i++) { ctx.fillStyle = arc[i % arc.length]; ctx.fillRect(i * lf, 0, lf + 1, H); }
        break;
      }
      case "damier": {
        const lignes = 4;
        for (let i = 0; i < fuseaux; i++) for (let j = 0; j < lignes; j++) {
          ctx.fillStyle = c[(i + j) % 2]; ctx.fillRect(i * lf, (j * H) / lignes, lf + 1, H / lignes + 1);
        }
        break;
      }
      case "pois":
        ctx.fillStyle = c[0]; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = c[1];
        for (let i = 0; i < fuseaux; i++) for (let j = 0; j < 3; j++) {
          ctx.beginPath(); ctx.arc(i * lf + lf / 2, H * (0.2 + j * 0.3) + (i % 2) * H * 0.08, Math.min(lf, H / 4) * 0.28, 0, Math.PI * 2); ctx.fill();
        }
        break;
      case "pasteque": {
        ctx.fillStyle = "#ff3d5a"; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#fff4d6"; ctx.fillRect(0, H * 0.78, W, H * 0.06);
        ctx.fillStyle = "#2f9a3a"; ctx.fillRect(0, H * 0.84, W, H * 0.16);
        ctx.fillStyle = "#1a1a1a";
        for (let i = 0; i < fuseaux * 2; i++) {
          const x = (i + 0.5) * (lf / 2), y = H * (0.25 + ((i * 37) % 5) * 0.1);
          ctx.beginPath(); ctx.ellipse(x, y, lf * 0.07, H * 0.035, 0, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case "flammes": {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        c.forEach((col, i) => grad.addColorStop(i / (c.length - 1), col));
        ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = c[0];
        for (let i = 0; i < fuseaux; i++) {
          ctx.beginPath(); ctx.moveTo(i * lf, H);
          ctx.quadraticCurveTo(i * lf + lf * 0.1, H * 0.55, i * lf + lf / 2, H * (0.35 + (i % 3) * 0.08));
          ctx.quadraticCurveTo(i * lf + lf * 0.9, H * 0.55, (i + 1) * lf, H); ctx.fill();
        }
        break;
      }
      case "galaxie": {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, "#0a0420"); grad.addColorStop(0.7, "#2a0e5a"); grad.addColorStop(1, "#7a2cff");
        ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
        let h = 7;
        const hasard = () => ((h = (h * 16807) % 2147483647) / 2147483647);
        for (let i = 0; i < 90; i++) {
          ctx.fillStyle = `rgba(255,255,255,${0.4 + hasard() * 0.6})`;
          ctx.beginPath(); ctx.arc(hasard() * W, hasard() * H * 0.85, 0.6 + hasard() * 1.8, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      default:
        ctx.fillStyle = c[0]; ctx.fillRect(0, 0, W, H);
    }
    // Coutures entre les fuseaux
    ctx.strokeStyle = "rgba(0,0,0,0.18)"; ctx.lineWidth = Math.max(1, W / 256);
    for (let i = 0; i <= fuseaux; i++) { ctx.beginPath(); ctx.moveTo(i * lf, 0); ctx.lineTo(i * lf, H); ctx.stroke(); }
  },

  // Aperçu : un parachute vu de face (dôme), avec la même texture
  apercuParachute(canvas, o) {
    const W = (canvas.width = 220), H = (canvas.height = 120), g = canvas.getContext("2d");
    g.clearRect(0, 0, W, H);
    const tex = document.createElement("canvas"); tex.width = 256; tex.height = 64;
    this.dessinerVoile(tex.getContext("2d"), 256, 64, o);
    const cx = W / 2, haut = 12, R = 82, bas = 62;
    g.save();
    g.beginPath(); g.moveTo(cx - R, bas); g.bezierCurveTo(cx - R, haut - 6, cx + R, haut - 6, cx + R, bas);
    for (let i = 6; i >= 0; i--) { const x = cx - R + (i / 6) * 2 * R; g.quadraticCurveTo(x + R / 6, bas - 8, x, bas); }
    g.clip();
    // On ne montre que la moitié avant de la voile (8 fuseaux), étirée sur la largeur
    g.drawImage(tex, 0, 0, 128, 64, cx - R, haut - 6, 2 * R, bas - haut + 8);
    g.restore();
    g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 1;
    for (const x of [-R + 6, -R / 2, 0, R / 2, R - 6]) { g.beginPath(); g.moveTo(cx + x, bas - 2); g.lineTo(cx, 98); g.stroke(); }
    g.fillStyle = "#f1c6a0"; g.beginPath(); g.arc(cx, 98, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#1f3f8a"; g.fillRect(cx - 6, 104, 12, 12);
  },

  // =====================================================================
  //  POÊLE (Boum Island) : la couleur du métal de la poêle (o.metal) + sa lueur (o.brille)
  // =====================================================================
  apercuPoele(element, o) {
    const m = o.metal || "#2c2c30", clair = this.hex(this.rgb(m).map((v) => v + (255 - v) * 0.35));
    const lueur = o.brille ? `filter: drop-shadow(0 0 ${6 + o.brille * 10}px ${m})` : "";
    element.innerHTML = `<svg viewBox="0 0 220 120" style="width:100%;height:100%;${lueur}">
      <rect x="18" y="56" width="78" height="12" rx="6" fill="#5a3a1a"/><rect x="88" y="54" width="18" height="16" rx="4" fill="${m}"/>
      <ellipse cx="150" cy="62" rx="56" ry="42" fill="${m}"/><ellipse cx="150" cy="60" rx="48" ry="35" fill="${clair}" opacity="0.35"/>
      <ellipse cx="150" cy="62" rx="44" ry="32" fill="${m}"/>
      <ellipse cx="146" cy="60" rx="22" ry="16" fill="#fff"/><circle cx="148" cy="58" r="8" fill="#ffc21a"/>
      <path d="M112 40 Q130 26 158 26" stroke="#fff" stroke-opacity="0.35" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
  },

  // =====================================================================
  //  VISUALISEUR (Blind Test) : couleurs du cercle de barres autour du vinyle
  //  o.visu = [couleur 1, couleur 2], o.anime = true → les couleurs tournent (arc-en-ciel)
  // =====================================================================
  couleursVisu(o, t = 0) {
    if (o && o.anime) {
      const h = (t * 40) % 360;
      return [`hsl(${h}, 100%, 62%)`, `hsl(${(h + 120) % 360}, 100%, 55%)`];
    }
    return (o && o.visu) || ["#b6ff3b", "#2bff5c"];
  },
  apercuVisu(canvas, o) {
    const W = (canvas.width = 220), H = (canvas.height = 120), g = canvas.getContext("2d");
    const dessiner = (t) => {
      g.clearRect(0, 0, W, H);
      const [c1, c2] = this.couleursVisu(o, t);
      const cx = W / 2, cy = H / 2, r = 30;
      const grad = g.createLinearGradient(0, cy - 50, 0, cy + 50);
      grad.addColorStop(0, c1); grad.addColorStop(1, c2);
      g.strokeStyle = grad; g.lineCap = "round"; g.lineWidth = 3; g.shadowColor = c1; g.shadowBlur = 10;
      for (let k = 0; k < 40; k++) {
        const a = (k / 40) * Math.PI * 2;
        const v = 0.35 + 0.3 * Math.sin(t * 6 + k * 0.9) * Math.sin(t * 2.3 + k * 0.4);
        const l = 4 + Math.max(0, v) * 22;
        g.beginPath(); g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a) * (r + l), cy + Math.sin(a) * (r + l)); g.stroke();
      }
      g.shadowBlur = 0;
      g.fillStyle = "#111"; g.beginPath(); g.arc(cx, cy, r - 4, 0, Math.PI * 2); g.fill();
      g.fillStyle = c1; g.beginPath(); g.arc(cx, cy, 9, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#111"; g.beginPath(); g.arc(cx, cy, 2.5, 0, Math.PI * 2); g.fill();
    };
    dessiner(0);
    return { canvas, avancer: (() => { let t = 0; return (dt) => { t += dt; dessiner(t); }; })() };
  },

  // =====================================================================
  //  DOS DE CARTE (Lost Vegas) : o.dos = { fond, or, motif: "croisillons" | "losanges" | "neon" | "rayons" }
  //  W × H : la taille du canvas (la carte remplit tout).
  // =====================================================================
  dessinerDosCarte(g, W, H, o) {
    const d = (o && o.dos) || { fond: "#9e0f24", or: "#e8c46a", motif: "croisillons" };
    const arrondi = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
    const s = W / 256; // tout est prévu pour une carte de 256 de large
    arrondi(2 * s, 2 * s, W - 4 * s, H - 4 * s, 22 * s);
    g.fillStyle = d.bord || "#fffaf0"; g.fill();
    arrondi(14 * s, 14 * s, W - 28 * s, H - 28 * s, 14 * s);
    g.fillStyle = d.fond; g.fill();
    g.save(); g.clip();
    g.strokeStyle = d.motifCouleur || this.hex(this.rgb(d.or)) + "59"; g.lineWidth = 2 * s;
    if (d.motif === "losanges") {
      const p = 26 * s;
      for (let y = 0; y < H + p; y += p) for (let x = 0; x < W + p; x += p) {
        g.beginPath(); g.moveTo(x, y - p / 2); g.lineTo(x + p / 2, y); g.lineTo(x, y + p / 2); g.lineTo(x - p / 2, y); g.closePath(); g.stroke();
      }
    } else if (d.motif === "neon") {
      g.shadowColor = d.or; g.shadowBlur = 8 * s; g.strokeStyle = d.or; g.lineWidth = 3 * s;
      for (let i = 1; i <= 4; i++) { arrondi(14 * s + i * 14 * s, 14 * s + i * 14 * s, W - 28 * s - i * 28 * s, H - 28 * s - i * 28 * s, 10 * s); g.stroke(); }
      g.shadowBlur = 0;
    } else if (d.motif === "rayons") {
      g.translate(W / 2, H / 2);
      for (let i = 0; i < 36; i++) { g.rotate(Math.PI / 18); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, H); g.stroke(); }
      g.setTransform(1, 0, 0, 1, 0, 0);
    } else {
      for (let i = -H; i < W + H; i += 18 * s) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i + H, H); g.stroke();
        g.beginPath(); g.moveTo(i + H, 0); g.lineTo(i, H); g.stroke();
      }
    }
    g.restore();
    g.strokeStyle = d.or; g.lineWidth = 4 * s; arrondi(24 * s, 24 * s, W - 48 * s, H - 48 * s, 10 * s); g.stroke();
    g.beginPath(); g.arc(W / 2, H / 2, 48 * s, 0, Math.PI * 2); g.fillStyle = d.centre || d.fond; g.fill(); g.stroke();
    g.fillStyle = d.or; g.font = `bold ${44 * s}px Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(d.lettres || "LV", W / 2, H / 2 + 2 * s);
  },
  apercuDosCarte(canvas, o) {
    const W = (canvas.width = 220), H = (canvas.height = 120), g = canvas.getContext("2d");
    g.clearRect(0, 0, W, H);
    const c = document.createElement("canvas"); c.width = 256; c.height = 358;
    this.dessinerDosCarte(c.getContext("2d"), 256, 358, o);
    // Deux cartes en éventail
    for (const [x, a] of [[92, -0.18], [128, 0.14]]) {
      g.save(); g.translate(x, 64); g.rotate(a); g.shadowColor = "rgba(0,0,0,0.6)"; g.shadowBlur = 8;
      g.drawImage(c, -36, -50, 72, 100); g.restore();
    }
  },

  // =====================================================================
  //  TAPIS (Lost Vegas) : o.tapis = [centre, bord] du feutre
  // =====================================================================
  couleursTapis(o) { return (o && o.tapis) || ["#14804c", "#08442a"]; },
  apercuTapis(element, o) {
    const [c1, c2] = this.couleursTapis(o);
    element.style.background = `radial-gradient(ellipse at 50% 40%, ${c1}, ${c2} 85%)`;
    element.innerHTML = `<svg viewBox="0 0 220 120" style="width:100%;height:100%">
      <ellipse cx="110" cy="64" rx="80" ry="34" fill="none" stroke="rgba(255,240,200,0.55)" stroke-width="2"/>
      <text x="110" y="40" text-anchor="middle" font-family="Georgia, serif" font-size="11" font-weight="bold" fill="rgba(255,225,140,0.7)">ROYALE WITH CHEESE</text>
      <g transform="translate(96 66)"><circle r="11" fill="#e53935"/><circle r="11" fill="none" stroke="#fff" stroke-dasharray="4 3" stroke-width="2"/></g>
      <g transform="translate(122 72)"><circle r="11" fill="#1e88e5"/><circle r="11" fill="none" stroke="#fff" stroke-dasharray="4 3" stroke-width="2"/></g></svg>`;
  },
};

// =====================================================================
//  SKINS — les dessins partagés des objets de la boutique
//  Le MÊME code dessine l'aperçu dans la boutique (accueil) et l'objet dans le jeu,
//  comme ça ce qu'on achète est exactement ce qu'on voit en jouant.
//  Les données de chaque objet (couleurs, motif…) sont dans CATALOGUE (plateforme.js).
// =====================================================================

let _skinUid = 0;
const nextUid = () => ++_skinUid;

const Skins = {
  // ----- Petits outils de couleur -----
  rgb(hex) {
    const n = parseInt(hex.replace("#", ""), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  },
  hex([r, g, b]) {
    return "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  },
  mix(hexA, hexB, t) {
    const a = this.rgb(hexA), b = this.rgb(hexB);
    return this.hex([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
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
      if (d[i + 3] === 0) continue;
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

  // Aperçu de la teinture : duo d'opérateurs stylisés et ombrés, teints avec le même algorithme que le jeu
  apercuTeinture(canvas, o) {
    const W = (canvas.width = 220), H = (canvas.height = 120), g = canvas.getContext("2d");
    g.clearRect(0, 0, W, H);

    const operateur = (x, haut, veste, bas, casque, visiere) => {
      g.save();
      // Bottes tactiques
      g.fillStyle = "#1c1e26";
      g.beginPath(); g.roundRect(x - 16, 94, 13, 11, 3); g.roundRect(x + 3, 94, 13, 11, 3); g.fill();
      g.fillStyle = "#4c5266";
      g.fillRect(x - 15, 102, 11, 2); g.fillRect(x + 4, 102, 11, 2);

      // Jambes avec reflets
      const gJ = g.createLinearGradient(x - 14, 72, x + 14, 96);
      gJ.addColorStop(0, bas); gJ.addColorStop(1, "#1e2028");
      g.fillStyle = gJ;
      g.beginPath(); g.roundRect(x - 14, 73, 11, 23, 3); g.roundRect(x + 3, 73, 11, 23, 3); g.fill();

      // Torse / gilet tactique avec épaulettes et sangle
      const gT = g.createLinearGradient(x - 22, 46, x + 22, 78);
      gT.addColorStop(0, haut); gT.addColorStop(1, "#171922");
      g.fillStyle = gT;
      g.beginPath(); g.roundRect(x - 21, 47, 42, 30, 9); g.fill();

      // Plaque thoracique
      g.fillStyle = veste;
      g.beginPath(); g.roundRect(x - 15, 50, 30, 22, 5); g.fill();
      g.strokeStyle = "rgba(255,255,255,0.28)"; g.lineWidth = 1.2;
      g.stroke();

      // Reflet spéculaire sur l'épaule gauche
      g.strokeStyle = "rgba(255,255,255,0.45)"; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x - 17, 51); g.lineTo(x - 6, 51); g.stroke();

      // Ceinture
      g.fillStyle = "#161820"; g.fillRect(x - 19, 71, 38, 4);
      g.fillStyle = "#e2e8f0"; g.fillRect(x - 4, 71, 8, 4);

      // Tête + ombre de menton
      const gF = g.createRadialGradient(x - 5, 29, 3, x, 33, 22);
      gF.addColorStop(0, "#ffe0c2"); gF.addColorStop(0.75, "#ebb284"); gF.addColorStop(1, "#b87a52");
      g.fillStyle = gF;
      g.beginPath(); g.arc(x, 33, 19, 0, Math.PI * 2); g.fill();

      // Casque / capuche profilée
      const gC = g.createLinearGradient(x - 20, 12, x + 20, 34);
      gC.addColorStop(0, casque); gC.addColorStop(1, "#1b1d26");
      g.fillStyle = gC;
      g.beginPath(); g.arc(x, 30, 20.5, Math.PI * 0.98, Math.PI * 2.02); g.closePath(); g.fill();
      g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 1.2; g.stroke();

      // Visière tactique lumineuse
      g.fillStyle = visiere;
      g.beginPath(); g.roundRect(x - 13, 30, 26, 7, 3.5); g.fill();
      g.fillStyle = "rgba(255,255,255,0.65)";
      g.fillRect(x - 10, 31.5, 11, 1.5);
      g.restore();
    };

    operateur(72, "#2563eb", "#1e3a8a", "#64748b", "#ef4444", "#38bdf8");
    operateur(148, "#ea580c", "#9a3412", "#d6cfc2", "#22c55e", "#facc15");

    // On applique la vraie teinture pixel par pixel
    this.teindreCanvas(g, W, H, o.teinte);

    // Socle lumineux et halo arrière pour garantir un contraste net sur fond sombre
    const couleurLueur = (o.teinte && o.teinte.mix) || "#94a3b8";
    const [lr, lg, lb] = this.rgb(couleurLueur);
    g.save();
    g.globalCompositeOperation = "destination-over";
    const halo = g.createRadialGradient(W / 2, 58, 12, W / 2, 62, 92);
    halo.addColorStop(0, `rgba(${lr}, ${lg}, ${lb}, ${o.brille ? 0.34 + o.brille * 0.35 : 0.22})`);
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    g.fillStyle = halo;
    g.fillRect(0, 0, W, H);

    // Ombre + anneau de socle au sol
    g.fillStyle = "rgba(0, 0, 0, 0.55)";
    g.beginPath(); g.ellipse(W / 2, 106, 76, 8, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = `rgba(${lr}, ${lg}, ${lb}, ${o.brille ? 0.65 : 0.35})`;
    g.lineWidth = 1.5;
    g.beginPath(); g.ellipse(W / 2, 106, 76, 8, 0, 0, Math.PI * 2); g.stroke();
    g.restore();
  },

  // =====================================================================
  //  VOILE DE PARACHUTE (Boum Island) : une texture où u = tour de la voile, v = du haut au bord
  //  Utilisée en jeu pour la voile 3D.
  // =====================================================================
  dessinerVoile(ctx, W, H, o) {
    const c = o.couleurs || ["#ffe14d"];
    const fuseaux = 16; // la voile a 16 « fuseaux »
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
      case "cyber": {
        ctx.fillStyle = "#0b0d1a"; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#00f5d4"; ctx.fillRect(0, H * 0.72, W, H * 0.12);
        ctx.fillStyle = "#ff2e93"; ctx.fillRect(0, H * 0.86, W, H * 0.14);
        ctx.strokeStyle = "#00f5d4"; ctx.lineWidth = Math.max(1.5, W / 140);
        for (let i = 0; i < fuseaux; i += 2) {
          ctx.strokeRect(i * lf + 2, H * 0.12, lf * 1.6, H * 0.45);
        }
        break;
      }
      case "carbone": {
        ctx.fillStyle = "#16161c"; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#24242e";
        const s = Math.max(4, W / 48);
        for (let y = 0; y < H; y += s) for (let x = 0; x < W; x += s) {
          if (((x / s) + (y / s)) % 2 === 0) ctx.fillRect(x, y, s * 0.6, s * 0.6);
        }
        ctx.fillStyle = "#F59E0B"; ctx.fillRect(0, H * 0.78, W, H * 0.14);
        ctx.fillStyle = "#fde68a"; ctx.fillRect(0, H * 0.92, W, H * 0.08);
        break;
      }
      case "holodrone": {
        const grad = ctx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, "#0f172a"); grad.addColorStop(0.5, "#38bdf8"); grad.addColorStop(1, "#a855f7");
        ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1;
        for (let i = 0; i < fuseaux; i++) {
          ctx.beginPath(); ctx.moveTo(i * lf, 0); ctx.lineTo(i * lf + lf * 0.5, H); ctx.stroke();
        }
        break;
      }
      case "braise": {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, "#1c0a09"); grad.addColorStop(0.55, "#b91c1c"); grad.addColorStop(0.85, "#ff5a1a"); grad.addColorStop(1, "#ffb703");
        ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#ffd166";
        for (let i = 0; i < fuseaux; i++) {
          ctx.beginPath();
          ctx.moveTo(i * lf, H);
          ctx.lineTo(i * lf + lf * 0.5, H * (0.28 + (i % 2) * 0.14));
          ctx.lineTo((i + 1) * lf, H);
          ctx.fill();
        }
        break;
      }
      default:
        ctx.fillStyle = c[0]; ctx.fillRect(0, 0, W, H);
    }
    // Coutures entre les fuseaux
    ctx.strokeStyle = "rgba(0,0,0,0.22)"; ctx.lineWidth = Math.max(1, W / 256);
    for (let i = 0; i <= fuseaux; i++) { ctx.beginPath(); ctx.moveTo(i * lf, 0); ctx.lineTo(i * lf, H); ctx.stroke(); }
  },

  // =====================================================================
  //  APERÇU PARACHUTE / PLANEUR TACTIQUE (SVG/CSS moderne style Fortnite / Valorant / Apex)
  // =====================================================================
  apercuParachute(cible, o) {
    // Compatibilité au cas où un appelant passerait un <canvas>
    if (cible && typeof cible.getContext === "function") {
      const W = (cible.width = 220), H = (cible.height = 120), g = cible.getContext("2d");
      g.clearRect(0, 0, W, H);
      const tex = document.createElement("canvas"); tex.width = 256; tex.height = 64;
      this.dessinerVoile(tex.getContext("2d"), 256, 64, o);
      g.drawImage(tex, 18, 16, W - 36, 56);
      return;
    }

    const u = nextUid();
    const c = o.couleurs || ["#ffe14d"];
    const motif = o.motif || "uni";

    // Choix du châssis selon la famille du skin
    const estDrone = motif === "cyber" || motif === "holodrone";
    const estAilesFeu = motif === "braise" || motif === "flammes" || motif === "galaxie";

    if (estDrone) {
      const c1 = c[0] || "#38bdf8", c2 = c[1] || "#a855f7", base = c[2] || "#0b0d1a";
      const estHolo = motif === "holodrone";
      cible.innerHTML = `
        <svg class="svg-planeur planeur-drone" viewBox="0 0 220 120" aria-hidden="true">
          <defs>
            <linearGradient id="pd-wing-${u}" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="${c1}" stop-opacity="${estHolo ? "0.78" : "0.22"}"/>
              <stop offset="50%" stop-color="${base}" stop-opacity="${estHolo ? "0.6" : "0.95"}"/>
              <stop offset="100%" stop-color="${c2}" stop-opacity="${estHolo ? "0.75" : "0.35"}"/>
            </linearGradient>
            <linearGradient id="pd-metal-${u}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#3f4656"/>
              <stop offset="50%" stop-color="#191d26"/>
              <stop offset="100%" stop-color="#0b0d13"/>
            </linearGradient>
            <pattern id="pd-hex-${u}" width="12" height="10" patternUnits="userSpaceOnUse">
              <path d="M6 0 L12 3 L12 7 L6 10 L0 7 L0 3 Z" fill="none" stroke="${c1}" stroke-opacity="0.28" stroke-width="0.7"/>
            </pattern>
            <filter id="pd-glow-${u}" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3" result="b"/>
              <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
          </defs>
          <!-- Halo ambiant -->
          <ellipse cx="110" cy="54" rx="84" ry="26" fill="${c1}" opacity="0.13"/>
          <!-- Câbles de suspension tactiques -->
          <g stroke="rgba(200,230,255,0.4)" stroke-width="1.1">
            <line x1="60" y1="54" x2="104" y2="96"/><line x1="160" y1="54" x2="116" y2="96"/>
            <line x1="92" y1="50" x2="108" y2="96"/><line x1="128" y1="50" x2="112" y2="96"/>
          </g>
          <!-- Ailes principales en flèche -->
          <path d="M110 24 L26 42 L14 60 L64 56 L96 42 Z" fill="url(#pd-wing-${u})" stroke="${c1}" stroke-width="1.3"/>
          <path d="M110 24 L194 42 L206 60 L156 56 L124 42 Z" fill="url(#pd-wing-${u})" stroke="${c2}" stroke-width="1.3"/>
          <!-- Grille techno -->
          <path d="M110 24 L26 42 L14 60 L64 56 L96 42 Z" fill="url(#pd-hex-${u})"/>
          <path d="M110 24 L194 42 L206 60 L156 56 L124 42 Z" fill="url(#pd-hex-${u})"/>
          <!-- Ailerons secondaires énergétiques -->
          <path d="M36 60 L18 72 L52 67 Z" fill="${c1}" opacity="0.85" filter="url(#pd-glow-${u})"/>
          <path d="M184 60 L202 72 L168 67 Z" fill="${c2}" opacity="0.85" filter="url(#pd-glow-${u})"/>
          <!-- Tracés néon sur les ailes -->
          <path d="M30 47 L78 39 L94 43" fill="none" stroke="${c1}" stroke-width="2" filter="url(#pd-glow-${u})"/>
          <path d="M190 47 L142 39 L126 43" fill="none" stroke="${c2}" stroke-width="2" filter="url(#pd-glow-${u})"/>
          <!-- Nacelles de propulsion -->
          <polygon points="62,36 78,34 74,56 56,56" fill="url(#pd-metal-${u})" stroke="#64748b" stroke-width="1"/>
          <polygon points="158,36 142,34 146,56 164,56" fill="url(#pd-metal-${u})" stroke="#64748b" stroke-width="1"/>
          <ellipse cx="65" cy="57" rx="6" ry="2.6" fill="${c1}" filter="url(#pd-glow-${u})"/>
          <ellipse cx="155" cy="57" rx="6" ry="2.6" fill="${c2}" filter="url(#pd-glow-${u})"/>
          <!-- Bloc central drone -->
          <polygon points="110,16 130,30 124,52 96,52 90,30" fill="url(#pd-metal-${u})" stroke="rgba(255,255,255,0.45)" stroke-width="1.2"/>
          <polygon points="110,22 121,31 117,44 103,44 99,31" fill="${base}" stroke="${c1}" stroke-width="1.1"/>
          <circle cx="110" cy="34" r="5" fill="${c1}" filter="url(#pd-glow-${u})"/>
          <circle cx="110" cy="34" r="2.2" fill="#fff"/>
          <!-- Barre de prise du joueur -->
          <path d="M98 96 L122 96" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>
          <circle cx="110" cy="96" r="3" fill="${c1}"/>
        </svg>`;
      return;
    }

    if (estAilesFeu) {
      const estGalaxie = motif === "galaxie";
      const estBraise = motif === "braise";
      const cA = estGalaxie ? "#6366f1" : (estBraise ? "#ffb703" : (c[0] || "#ffd23f"));
      const cB = estGalaxie ? "#c084fc" : (estBraise ? "#ff3b1a" : (c[1] || "#ff5a1a"));
      const cDark = estGalaxie ? "#0b0724" : "#1c0a09";
      const etoiles = estGalaxie
        ? `<g fill="#fff">${[[44,36,1.3],[68,28,0.9],[84,42,1.1],[136,40,1.2],[158,28,1],[176,38,1.4],[110,22,1.1]].map(([x,y,r]) => `<circle cx="${x}" cy="${y}" r="${r}" opacity="0.9"/>`).join("")}</g>`
        : `<g fill="${cA}" opacity="0.85"><circle cx="42" cy="68" r="1.6"/><circle cx="178" cy="66" r="1.5"/><circle cx="72" cy="72" r="1.2"/><circle cx="148" cy="74" r="1.3"/></g>`;

      cible.innerHTML = `
        <svg class="svg-planeur planeur-ailes" viewBox="0 0 220 120" aria-hidden="true">
          <defs>
            <linearGradient id="pa-grad-${u}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${cDark}"/>
              <stop offset="55%" stop-color="${cB}"/>
              <stop offset="100%" stop-color="${cA}"/>
            </linearGradient>
            <linearGradient id="pa-spine-${u}" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#475569"/>
              <stop offset="50%" stop-color="#1e293b"/>
              <stop offset="100%" stop-color="#090a0f"/>
            </linearGradient>
            <filter id="pa-glow-${u}" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.2" result="b"/>
              <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
          </defs>
          <ellipse cx="110" cy="48" rx="86" ry="30" fill="${cB}" opacity="0.16"/>
          <g stroke="rgba(255,230,200,0.42)" stroke-width="1.1">
            <line x1="68" y1="52" x2="104" y2="96"/><line x1="152" y1="52" x2="116" y2="96"/>
            <line x1="94" y1="48" x2="108" y2="96"/><line x1="126" y1="48" x2="112" y2="96"/>
          </g>
          <!-- Ailes multi-lames gauche -->
          <path d="M106 28 L52 16 L12 36 L44 44 L86 40 Z" fill="url(#pa-grad-${u})" stroke="${cA}" stroke-width="1.1"/>
          <path d="M98 38 L34 38 L16 56 L58 55 L92 47 Z" fill="url(#pa-grad-${u})" stroke="${cA}" stroke-width="1"/>
          <path d="M92 46 L48 56 L36 72 L76 62 L98 51 Z" fill="url(#pa-grad-${u})" opacity="0.9"/>
          <!-- Ailes multi-lames droite -->
          <path d="M114 28 L168 16 L208 36 L176 44 L134 40 Z" fill="url(#pa-grad-${u})" stroke="${cA}" stroke-width="1.1"/>
          <path d="M122 38 L186 38 L204 56 L162 55 L128 47 Z" fill="url(#pa-grad-${u})" stroke="${cA}" stroke-width="1"/>
          <path d="M128 46 L172 56 L184 72 L144 62 L122 51 Z" fill="url(#pa-grad-${u})" opacity="0.9"/>
          <!-- Nervures lumineuses -->
          <path d="M102 32 L54 22 L24 35 M118 32 L166 22 L196 35" fill="none" stroke="${cA}" stroke-width="1.6" filter="url(#pa-glow-${u})"/>
          ${etoiles}
          <!-- Crête centrale blindée -->
          <polygon points="110,14 126,32 118,56 102,56 94,32" fill="url(#pa-spine-${u})" stroke="${cA}" stroke-width="1.3"/>
          <polygon points="110,22 117,33 110,48 103,33" fill="${cA}" filter="url(#pa-glow-${u})"/>
          <path d="M98 96 L122 96" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>
        </svg>`;
      return;
    }

    // Silhouette "Planeur Tactique Apex/Fortnite" pour les voiles sport & motifs
    let fillPattern = "";
    let fillRef = c[0];
    if (motif === "bandes") {
      fillPattern = `<pattern id="pt-pat-${u}" width="24" height="60" patternUnits="userSpaceOnUse">
        <rect width="12" height="60" fill="${c[0]}"/><rect x="12" width="12" height="60" fill="${c[1] || c[0]}"/>
      </pattern>`;
      fillRef = `url(#pt-pat-${u})`;
    } else if (motif === "damier") {
      fillPattern = `<pattern id="pt-pat-${u}" width="18" height="18" patternUnits="userSpaceOnUse">
        <rect width="9" height="9" fill="${c[0]}"/><rect x="9" y="9" width="9" height="9" fill="${c[0]}"/>
        <rect x="9" width="9" height="9" fill="${c[1]}"/><rect y="9" width="9" height="9" fill="${c[1]}"/>
      </pattern>`;
      fillRef = `url(#pt-pat-${u})`;
    } else if (motif === "pois") {
      fillPattern = `<pattern id="pt-pat-${u}" width="18" height="18" patternUnits="userSpaceOnUse">
        <rect width="18" height="18" fill="${c[0]}"/><circle cx="5" cy="5" r="3" fill="${c[1]}"/><circle cx="14" cy="14" r="3" fill="${c[1]}"/>
      </pattern>`;
      fillRef = `url(#pt-pat-${u})`;
    } else if (motif === "pasteque") {
      fillPattern = `<linearGradient id="pt-pat-${u}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ff3d5a"/><stop offset="68%" stop-color="#ff3d5a"/>
        <stop offset="76%" stop-color="#fff4d6"/><stop offset="82%" stop-color="#22c55e"/><stop offset="100%" stop-color="#15803d"/>
      </linearGradient>`;
      fillRef = `url(#pt-pat-${u})`;
    } else if (motif === "arcenciel") {
      fillPattern = `<linearGradient id="pt-pat-${u}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#ff4d4d"/><stop offset="20%" stop-color="#ffd23f"/>
        <stop offset="45%" stop-color="#3ddc84"/><stop offset="70%" stop-color="#38bdf8"/>
        <stop offset="100%" stop-color="#d946ef"/>
      </linearGradient>`;
      fillRef = `url(#pt-pat-${u})`;
    } else if (motif === "carbone") {
      fillPattern = `<pattern id="pt-pat-${u}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="8" height="8" fill="#13141a"/>
        <rect width="4" height="4" fill="#232530"/><rect x="4" y="4" width="4" height="4" fill="#1d1f29"/>
      </pattern>`;
      fillRef = `url(#pt-pat-${u})`;
    } else {
      fillPattern = `<linearGradient id="pt-pat-${u}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${this.mix(c[0], "#ffffff", 0.25)}"/>
        <stop offset="60%" stop-color="${c[0]}"/>
        <stop offset="100%" stop-color="${this.mix(c[0], "#000000", 0.35)}"/>
      </linearGradient>`;
      fillRef = `url(#pt-pat-${u})`;
    }

    const accent = motif === "carbone" ? "#F59E0B" : (motif === "arcenciel" ? "#f8fafc" : (c[1] || c[0]));
    const estCarbone = motif === "carbone";
    const pepins = motif === "pasteque"
      ? `<g fill="#111"><ellipse cx="70" cy="36" rx="1.6" ry="2.8"/><ellipse cx="86" cy="32" rx="1.6" ry="2.8"/><ellipse cx="134" cy="32" rx="1.6" ry="2.8"/><ellipse cx="150" cy="36" rx="1.6" ry="2.8"/></g>`
      : "";

    cible.innerHTML = `
      <svg class="svg-planeur planeur-tactique" viewBox="0 0 220 120" aria-hidden="true">
        <defs>
          ${fillPattern}
          <linearGradient id="pt-metal-${u}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#4b5563"/><stop offset="50%" stop-color="#1f2937"/><stop offset="100%" stop-color="#0b0d13"/>
          </linearGradient>
          <linearGradient id="pt-or-${u}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#92400e"/>
          </linearGradient>
          <linearGradient id="pt-shade-${u}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fff" stop-opacity="0.28"/>
            <stop offset="45%" stop-color="#fff" stop-opacity="0"/>
            <stop offset="100%" stop-color="#000" stop-opacity="0.4"/>
          </linearGradient>
        </defs>
        <!-- Câbles -->
        <g stroke="rgba(226,232,240,0.45)" stroke-width="1.15">
          <line x1="48" y1="53" x2="102" y2="96"/><line x1="172" y1="53" x2="118" y2="96"/>
          <line x1="82" y1="49" x2="107" y2="96"/><line x1="138" y1="49" x2="113" y2="96"/>
        </g>
        <!-- Corps de la voile delta en 3D stylisée -->
        <path d="M110 18 Q62 20 22 44 L14 60 L54 54 L94 48 L110 46 L126 48 L166 54 L206 60 L198 44 Q158 20 110 18 Z"
              fill="${fillRef}" stroke="${estCarbone ? "url(#pt-or-" + u + ")" : "rgba(255,255,255,0.4)"}" stroke-width="${estCarbone ? "1.8" : "1.1"}"/>
        <path d="M110 18 Q62 20 22 44 L14 60 L54 54 L94 48 L110 46 L126 48 L166 54 L206 60 L198 44 Q158 20 110 18 Z"
              fill="url(#pt-shade-${u})"/>
        ${pepins}
        <!-- Liseré de bord d'attaque métallique / or -->
        <path d="M22 44 Q62 20 110 18 Q158 20 198 44" fill="none" stroke="${estCarbone ? "url(#pt-or-" + u + ")" : accent}" stroke-width="${estCarbone ? "2.6" : "2"}" opacity="0.95"/>
        <!-- Côtes structurelles -->
        <g stroke="rgba(10,12,18,0.55)" stroke-width="1.6">
          <path d="M62 27 L54 54"/><path d="M88 21 L84 49"/><path d="M132 21 L136 49"/><path d="M158 27 L166 54"/>
        </g>
        <!-- Winglets latéraux -->
        <polygon points="14,60 22,44 28,62" fill="url(#pt-metal-${u})" stroke="${estCarbone ? "#fbbf24" : "rgba(255,255,255,0.3)"}" stroke-width="1"/>
        <polygon points="206,60 198,44 192,62" fill="url(#pt-metal-${u})" stroke="${estCarbone ? "#fbbf24" : "rgba(255,255,255,0.3)"}" stroke-width="1"/>
        <!-- Châssis central -->
        <polygon points="110,15 123,28 118,52 102,52 97,28" fill="url(#pt-metal-${u})" stroke="${estCarbone ? "#F59E0B" : "rgba(255,255,255,0.45)"}" stroke-width="1.2"/>
        <polygon points="110,21 116,30 110,44 104,30" fill="${estCarbone ? "#F59E0B" : accent}" opacity="0.9"/>
        <!-- Barre de prise -->
        <path d="M97 96 L123 96" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>
      </svg>`;
  },

  // =====================================================================
  //  POÊLE (Boum Island) : rendu métallique contrasté + variantes spéciales
  // =====================================================================
  apercuPoele(element, o) {
    const u = nextUid();
    const m = o.metal || "#2c2c30";
    const clair = this.mix(m, "#ffffff", 0.42);
    const fonce = this.mix(m, "#000000", 0.52);
    const lueur = o.brille ? `filter: drop-shadow(0 0 ${7 + o.brille * 11}px ${o.accent || m});` : "";

    // Poêle Légendaire : Lingot Noir & Or
    if (o.stylePoele === "lingot") {
      element.innerHTML = `<svg viewBox="0 0 220 120" style="width:100%;height:100%;${lueur}">
        <defs>
          <linearGradient id="pl-or-${u}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef08a"/><stop offset="45%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#92400e"/>
          </linearGradient>
          <radialGradient id="pl-noir-${u}" cx="42%" cy="38%" r="65%">
            <stop offset="0%" stop-color="#363844"/><stop offset="55%" stop-color="#15161c"/><stop offset="100%" stop-color="#070709"/>
          </radialGradient>
        </defs>
        <!-- Manche forgé noir & or -->
        <rect x="16" y="55" width="76" height="12" rx="5" fill="#14151b" stroke="url(#pl-or-${u})" stroke-width="1.4"/>
        <circle cx="24" cy="61" r="2.6" fill="#070709" stroke="#F59E0B" stroke-width="1"/>
        <rect x="82" y="52" width="22" height="18" rx="4" fill="url(#pl-or-${u})"/>
        <!-- Corps octogonal style lingot -->
        <polygon points="122,20 176,20 202,42 202,80 176,102 122,102 98,80 98,42"
                 fill="url(#pl-noir-${u})" stroke="url(#pl-or-${u})" stroke-width="3.2"/>
        <polygon points="125,27 173,27 194,45 194,77 173,95 125,95 106,77 106,45"
                 fill="none" stroke="rgba(251,191,36,0.42)" stroke-width="1.2"/>
        <!-- Emblème losange gravé or -->
        <polygon points="150,42 170,61 150,80 130,61" fill="none" stroke="url(#pl-or-${u})" stroke-width="2.2"/>
        <polygon points="150,51 160,61 150,71 140,61" fill="url(#pl-or-${u})" opacity="0.88"/>
        <path d="M114 34 L132 25 L168 25" stroke="#fff" stroke-opacity="0.5" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      </svg>`;
      return;
    }

    const estLave = o.id === "poele-lave";
    const estCosmique = o.id === "poele-cosmique";
    const extraMotif = estLave
      ? `<g stroke="#fde047" stroke-width="1.6" stroke-linecap="round" opacity="0.88">
           <path d="M148 60 L128 45 L118 48"/><path d="M148 60 L172 44 L180 50"/><path d="M148 60 L166 78 L158 84"/><path d="M148 60 L124 72"/>
           <circle cx="148" cy="60" r="6" fill="#fef08a" stroke="none"/>
         </g>`
      : estCosmique
      ? `<g fill="#fff">
           <circle cx="132" cy="46" r="1.4" opacity="0.9"/><circle cx="168" cy="50" r="1.8" opacity="0.85"/>
           <circle cx="154" cy="76" r="1.2" opacity="0.9"/><circle cx="128" cy="68" r="1.1" opacity="0.75"/>
           <circle cx="150" cy="60" r="9" fill="none" stroke="#e9d5ff" stroke-width="1.4" opacity="0.7"/>
         </g>`
      : `<ellipse cx="150" cy="61" rx="34" ry="24" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1"/>
         <ellipse cx="150" cy="61" rx="22" ry="15" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>`;

    element.innerHTML = `<svg viewBox="0 0 220 120" style="width:100%;height:100%;${lueur}">
      <defs>
        <linearGradient id="pm-corps-${u}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${clair}"/><stop offset="48%" stop-color="${m}"/><stop offset="100%" stop-color="${fonce}"/>
        </linearGradient>
        <radialGradient id="pm-fond-${u}" cx="38%" cy="34%" r="68%">
          <stop offset="0%" stop-color="${clair}"/><stop offset="45%" stop-color="${m}"/><stop offset="100%" stop-color="${fonce}"/>
        </radialGradient>
        <linearGradient id="pm-manche-${u}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#4b5563"/><stop offset="45%" stop-color="#1f2937"/><stop offset="100%" stop-color="#090a0f"/>
        </linearGradient>
      </defs>
      <!-- Manche ergonomique avec rivet -->
      <rect x="16" y="55" width="76" height="12" rx="6" fill="url(#pm-manche-${u})" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
      <circle cx="25" cy="61" r="2.5" fill="#070709" stroke="rgba(255,255,255,0.35)" stroke-width="1"/>
      <rect x="82" y="53" width="22" height="16" rx="4" fill="url(#pm-corps-${u})" stroke="rgba(255,255,255,0.28)" stroke-width="1"/>
      <!-- Bord épais de la poêle -->
      <ellipse cx="150" cy="62" rx="56" ry="42" fill="url(#pm-corps-${u})" stroke="rgba(255,255,255,0.34)" stroke-width="1.4"/>
      <!-- Intérieur texturé -->
      <ellipse cx="150" cy="61" rx="46" ry="34" fill="url(#pm-fond-${u})" stroke="${fonce}" stroke-width="1.5"/>
      ${extraMotif}
      <!-- Reflet spéculaire net -->
      <path d="M112 37 Q132 23 164 24" stroke="#fff" stroke-opacity="0.52" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <path d="M184 82 Q172 92 154 94" stroke="#fff" stroke-opacity="0.2" stroke-width="2" fill="none" stroke-linecap="round"/>
    </svg>`;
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
      <ellipse cx="110" cy="64" rx="82" ry="36" fill="none" stroke="rgba(255,240,200,0.6)" stroke-width="2"/>
      <ellipse cx="110" cy="64" rx="76" ry="30" fill="none" stroke="rgba(255,240,200,0.22)" stroke-dasharray="3 4" stroke-width="1"/>
      <text x="110" y="40" text-anchor="middle" font-family="Georgia, serif" font-size="10.5" font-weight="bold" letter-spacing="0.8" fill="rgba(255,225,140,0.8)">ROYALE WITH CHEESE</text>
      <g transform="translate(96 66)"><circle r="11" fill="#e53935"/><circle r="11" fill="none" stroke="#fff" stroke-dasharray="4 3" stroke-width="2"/><circle r="5.5" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1"/></g>
      <g transform="translate(122 72)"><circle r="11" fill="#1e88e5"/><circle r="11" fill="none" stroke="#fff" stroke-dasharray="4 3" stroke-width="2"/><circle r="5.5" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1"/></g></svg>`;
  },
};

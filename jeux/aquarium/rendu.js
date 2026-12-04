// =====================================================================
//  LE DESSIN DE L'AQUARIUM — l'eau, le sable, les plantes, les créatures. Aucune règle ici (voir vie.js).
// =====================================================================

const PALETTES = {
  claire: { haut: [38, 120, 150], milieu: [14, 62, 104], bas: [8, 26, 62], sable: [64, 92, 116], rayon: "190,245,255" },
  chaude: { haut: [72, 150, 140], milieu: [26, 88, 112], bas: [46, 34, 78], sable: [132, 104, 110], rayon: "255,235,190" },
  froide: { haut: [96, 140, 190], milieu: [38, 72, 136], bas: [16, 28, 82], sable: [92, 108, 150], rayon: "220,235,255" },
  abysses: { haut: [14, 30, 66], milieu: [8, 16, 46], bas: [4, 6, 24], sable: [28, 30, 62], rayon: "110,130,255" },
};

// La 3D est-elle là ? (voir trois.js)
const en3D = () => typeof Trois !== "undefined" && Trois.ok;

const Rendu = {
  cv: null, ctx: null, W: 0, H: 0, T: 0, ech: 1, pal: null, bulles: [], poussiere: [], eclats: [], coeurs: [],
  cam: 1000, camBut: 1000, // la caméra : le haut de la vue, dans le monde (on arrive au récif)
  halos: {}, nuit: 0,

  init(cv, cv3d) {
    this.cv = cv; this.ctx = cv.getContext("2d"); this.base = JSON.parse(JSON.stringify(PALETTES[Vie.d.eau])); this.pal = { ...this.base };
    this.taille();
    // La vraie 3D si l'appareil sait la faire ; sinon on garde le dessin à plat
    if (cv3d && window.THREE && typeof Trois !== "undefined" && !Trois.init(cv3d)) cv3d.remove();
  },
  taille() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5); // assez net, et fluide sur téléphone
    this.W = this.cv.clientWidth || innerWidth; this.H = this.cv.clientHeight || innerHeight;
    this.cv.width = this.W * dpr; this.cv.height = this.H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ech = this.H / 1000;
    const avant = Vie.largeur;
    Vie.largeur = this.W / this.ech;
    if (Vie.d) for (const c of Vie.d.creatures) c.x = c.x / avant * Vie.largeur;
    if (en3D()) Trois.taille();
    this.poussiere = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), r: alea(0.5, 1.8), v: alea(2, 8), p: alea(0, 6) }));
  },
  // écran → monde
  monde(x, y) {
    if (en3D()) return Trois.monde(x, y, Trois.derniere && Trois.zoom > 0.5 ? Trois.derniere.z : 0.5);
    return { x: x / this.ech, y: y / this.ech + this.cam };
  },
  // monde → écran : où tombe un point (en pixels), et combien de pixels pour une unité du monde
  versEcran(x, y, z = 0.5) {
    if (en3D()) { const s = Trois.ecran(x, y, z); return { x: s.x, y: s.y, k: s.k * this.ech }; }
    return { x: x * this.ech, y: (y - this.cam) * this.ech, k: this.prof(z) * this.ech };
  },
  // Glisser doucement vers un étage (0 surface, 1 récif, 2 abysses)
  allerA(etage) { this.camBut = borne(etage * 1000, 0, REGLAGES.hauteur - 1000); },
  etageVu() { return Vie.etageDe(this.cam + 500); },
  // La couleur de l'eau selon la profondeur : claire en haut, presque noire en bas
  eau(y) {
    const p = this.pal, pts = [[0, p.haut.map((v) => v + (230 - v) * 0.3)], [1000, p.haut], [1500, p.milieu], [2000, p.bas], [2350, p.bas.map((v) => v * 0.22)], [3000, p.bas.map((v) => v * 0.1)]];
    let i = 1;
    while (i < pts.length - 1 && y > pts[i][0]) i++;
    const [y0, a] = pts[i - 1], [y1, b] = pts[i], u = borne((y - y0) / (y1 - y0), 0, 1);
    return a.map((v, j) => v + (b[j] - v) * u);
  },
  // Devant : plus bas et plus grand. Au fond : plus petit.
  prof: (z) => 1.12 - z * 0.42,
  rgb: (c, a = 1) => `rgba(${c.map(Math.round).join(",")},${a})`,

  halo(h, s = 90, l = 65) {
    const cle = `${Math.round(h / 12)}-${s}-${l}`;
    if (this.halos[cle]) return this.halos[cle];
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"), d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    d.addColorStop(0, `hsla(${h},${s}%,${l}%,1)`); d.addColorStop(0.2, `hsla(${h},${s}%,${l}%,.5)`); d.addColorStop(0.45, `hsla(${h},${s}%,${l}%,.17)`); d.addColorStop(0.72, `hsla(${h},${s}%,${l}%,.04)`); d.addColorStop(1, `hsla(${h},${s}%,${l}%,0)`);
    g.fillStyle = d; g.fillRect(0, 0, 64, 64);
    return (this.halos[cle] = c);
  },
  lueur(ctx, h, x, y, t, a, s, l) {
    if (a <= 0.01 || this._ombre) return;
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha *= Math.min(1, a);
    ctx.drawImage(this.halo(h, s, l), x - t / 2, y - t / 2, t, t); ctx.restore();
  },

  // ----- Toute l'image -----
  dessiner(dt, choisie) {
    const { ctx, W, H } = this;
    this.T += dt;
    const cible = PALETTES[Vie.d.eau];
    this.nuit = Vie.nuit();
    for (const k of ["haut", "milieu", "bas", "sable"]) {
      this.base[k] = this.base[k].map((v, i) => v + (cible[k][i] - v) * Math.min(1, dt * 1.2));
      this.pal[k] = this.base[k].map((v, i) => v * (1 - this.nuit * [0.68, 0.6, 0.42][i]));
    }
    this.pal.rayon = this.nuit > 0.5 ? "160,190,255" : cible.rayon;
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    this.cam += (this.camBut - this.cam) * Math.min(1, dt * 3);
    if (en3D()) return this.dessiner3D(dt, choisie);
    const cam = this.cam, e = this.ech, d = Vie.d;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    for (const u of [0, 0.5, 1]) g.addColorStop(u, this.rgb(this.eau(cam + u * 1000)));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    this.rayons();
    // Tout le reste est dessiné dans le monde, décalé par la caméra
    ctx.save(); ctx.translate(0, -cam * e);
    if (cam < 160) this.surface();
    if (cam > 640 && cam < 2080) { this.rochers(); this.sable(); }
    if (cam > 1820) this.abysses();
    // Du fond vers l'avant (seulement ce qui est à l'écran)
    const vu = (y) => y > cam - 250 && y < cam + 1250, recif = vu(REGLAGES.fond);
    const plantes = recif ? d.plantes.map((p, i) => ({ z: i % 2 ? 0.85 : 0.35, f: () => this.plante(p, i) })) : [];
    const betes = d.creatures.filter((c) => vu(c.y)).map((c) => ({ z: c.z, f: () => this.placer(c, c === choisie) }));
    const miam = Vie.nourriture.filter((n) => vu(n.y)).map((n) => ({ z: n.z, f: () => this.grain(n) }));
    const graines = Vie.graines.filter((q) => vu(q.y)).map((q) => ({ z: 0.02, f: () => this.graine(q) }));
    const labo = recif ? [{ z: 0.5, f: () => this.cloche(false) }, { z: 0.2, f: () => this.cloche(true) }] : [];
    for (const o of [...labo, ...plantes, ...betes, ...miam, ...graines].sort((a, b) => b.z - a.z)) o.f();
    this.particules(dt);
    ctx.restore();
    this.vignette();
  },
  // Bord doux tout autour
  vignette() {
    const { ctx, W, H } = this, v = ctx.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.4, W / 2, H / 2, Math.hypot(W, H) * 0.6);
    v.addColorStop(0, `rgba(2,6,24,${this.nuit * 0.2})`); v.addColorStop(1, `rgba(2,6,24,${0.5 + this.nuit * 0.2})`);
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  },
  // Avec la 3D : trois.js dessine le bac ; ce calque transparent, posé dessus, ajoute la lumière, les bulles et les petits signes
  dessiner3D(dt, choisie) {
    const { ctx, W, H } = this, e = this.ech, cam = this.cam, L = Vie.largeur;
    Trois.dessiner(dt, choisie);
    ctx.clearRect(0, 0, W, H);
    this.rayons();
    // Le plan du milieu du bac, tel que la caméra le voit : les bulles, les éclats et les graines y vivent
    const a = Trois.ecran(L / 2, cam + 500), b = Trois.ecran(L / 2 + 100, cam + 500), k = (b.x - a.x) / 100 / e;
    const vu = (y) => Math.abs(y - Trois.centre) < 750;
    ctx.save(); ctx.transform(k, 0, 0, k, a.x - L / 2 * e * k, a.y - (cam + 500) * e * k);
    if (cam < 160) this.surface();
    for (const q of Vie.graines) if (vu(q.y)) this.graine(q);
    if (Labo.enCours && Math.random() < 0.1) { const cl = Labo.cloche(); this.bulle((cl.x + alea(-cl.r * 0.6, cl.r * 0.6)) * e, (cl.y - 12) * e, alea(1.5, 3.2)); }
    this.particules(dt);
    ctx.restore();
    // Les petits signes au-dessus des créatures
    for (const c of Vie.d.creatures) {
      if (!vu(c.y)) continue;
      const s = Trois.ecran(c.x, c.y, c.z);
      if (s.y < -80 || s.y > H + 80) continue;
      ctx.save(); ctx.translate(s.x, s.y);
      if (c === choisie && Trois.zoom < 0.9) { ctx.globalAlpha = 1 - Trois.zoom; this.anneau(c, s.k * e); ctx.globalAlpha = 1; }
      this.marques(c, s.k * e);
      ctx.restore();
    }
    this.vignette();
  },
  // Un rayon de lumière aux bords doux, dessiné une fois par couleur
  rayon() {
    if (this.rayonDe === this.pal.rayon) return this.rayonImage;
    const c = document.createElement("canvas"); c.width = 64; c.height = 128;
    const g = c.getContext("2d"), l = g.createLinearGradient(0, 0, 64, 0), v = g.createLinearGradient(0, 0, 0, 128);
    l.addColorStop(0, `rgba(${this.pal.rayon},0)`); l.addColorStop(0.5, `rgba(${this.pal.rayon},.22)`); l.addColorStop(1, `rgba(${this.pal.rayon},0)`);
    g.fillStyle = l; g.fillRect(0, 0, 64, 128);
    v.addColorStop(0, "rgba(0,0,0,1)"); v.addColorStop(1, "rgba(0,0,0,0)");
    g.globalCompositeOperation = "destination-in"; g.fillStyle = v; g.fillRect(0, 0, 64, 128);
    this.rayonDe = this.pal.rayon;
    return (this.rayonImage = c);
  },
  rayons() {
    const { ctx, W, H, T } = this, img = this.rayon(), k = this.cam <= 1000 ? 1 : Math.max(0, 1 - (this.cam - 1000) / 900);
    if (k <= 0) return;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 6; i++) {
      const x = W * (0.1 + i * 0.18) + Math.sin(T * 0.17 + i * 2) * W * 0.05, l = Math.max(90, W * (0.12 + 0.06 * Math.sin(T * 0.23 + i)));
      ctx.globalAlpha = (0.55 + 0.45 * Math.sin(T * 0.3 + i * 1.7)) * (1 - this.nuit * 0.55) * k;
      ctx.save(); ctx.translate(x, -20); ctx.transform(1, 0, -0.18, 1, 0, 0); ctx.drawImage(img, -l / 2, 0, l, H * 0.9); ctx.restore();
    }
    ctx.restore();
  },
  rochers() {
    const { ctx, W, ech: e } = this, sol = REGLAGES.fond * e, H = (REGLAGES.fond + 40) * e;
    for (const [k, a, dec] of [[1, 0.35, 0], [0.62, 0.55, 400]]) {
      ctx.fillStyle = this.rgb(this.pal.bas, a);
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W + 12; x += 12) {
        const m = x / e + dec;
        ctx.lineTo(x, sol - (95 + 70 * Math.sin(m * 0.0052) + 38 * Math.sin(m * 0.013 + 1) + 12 * Math.sin(m * 0.041)) * k * e);
      }
      ctx.lineTo(W, H); ctx.fill();
    }
  },
  // Le plateau du récif : du sable dessus, de la roche dessous, ouvert par la faille
  sable() {
    const { ctx, W, T, ech: e } = this, sol = (REGLAGES.fond - 22) * e, dessous = REGLAGES.plafondAbysses * e;
    const a = REGLAGES.faille[0] * W, b = REGLAGES.faille[1] * W;
    const vague = (x) => sol + (10 * Math.sin(x / e * 0.008) + 5 * Math.sin(x / e * 0.023 + 2)) * e;
    const roche = (x) => dessous + (14 * Math.sin(x / e * 0.011) + 8 * Math.sin(x / e * 0.031 + 1)) * e;
    const recul = (y, k) => (8 + Math.abs(14 * Math.sin(y / e * 0.05 + k) + 10 * Math.sin(y / e * 0.013 + k * 2))) * e + (y - sol) * 0.2;
    const g = ctx.createLinearGradient(0, sol, 0, dessous);
    g.addColorStop(0, this.rgb(this.pal.sable)); g.addColorStop(0.2, this.rgb(this.pal.sable.map((v) => v * 0.45))); g.addColorStop(1, this.rgb(this.pal.bas.map((v) => v * 0.3)));
    ctx.fillStyle = g;
    // à gauche de la faille
    ctx.beginPath(); ctx.moveTo(-14, roche(-14));
    for (let x = -14; x < a; x += 14) ctx.lineTo(x, vague(x));
    for (let y = sol; y <= dessous; y += 12) ctx.lineTo(a - recul(y, 1), y);
    for (let x = a - recul(dessous, 1); x > -14; x -= 14) ctx.lineTo(x, roche(x));
    ctx.fill();
    // à droite
    ctx.beginPath(); ctx.moveTo(b + recul(dessous, 2), roche(b));
    for (let y = dessous; y >= sol; y -= 12) ctx.lineTo(b + recul(y, 2), y);
    for (let x = b; x <= W + 14; x += 14) ctx.lineTo(x, vague(x));
    for (let x = W + 14; x > b; x -= 14) ctx.lineTo(x, roche(x));
    ctx.fill();
    // Galets et coquillages, toujours à la même place (pas dans la faille)
    for (let i = 0; i < 16; i++) {
      const x = (i * 0.618 % 1) * W, y = sol + (34 + (i * 37) % 62) * e, r = (5 + (i * 7) % 9) * e;
      if (x > a - 40 * e && x < b + 40 * e) continue;
      if (i % 5 === 2) { // coquillage
        ctx.fillStyle = `hsla(${20 + i * 9},40%,${72 - this.nuit * 34}%,.8)`; ctx.beginPath(); ctx.arc(x, y, r * 1.2, Math.PI, 0); ctx.quadraticCurveTo(x, y + r, x - r * 1.2, y); ctx.fill();
        ctx.strokeStyle = "rgba(60,30,40,.3)"; ctx.lineWidth = 1; for (let j = -2; j < 3; j++) { ctx.beginPath(); ctx.moveTo(x, y + r * 0.4); ctx.lineTo(x + j * r * 0.45, y - r * (1.05 - Math.abs(j) * 0.18)); ctx.stroke(); }
      } else { ctx.fillStyle = this.rgb(this.pal.sable.map((v) => v * (0.5 + (i % 3) * 0.16)), 0.75); ctx.beginPath(); ctx.ellipse(x, y, r * 1.5, r * 0.85, 0, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.1)"; ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.3, r * 0.8, r * 0.3, 0, 0, 7); ctx.fill(); }
    }
    // Reflets de l'eau sur le sable
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = `rgba(${this.pal.rayon},.09)`; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      for (const [x0, x1] of [[0, a - 30 * e], [b + 30 * e, W]]) {
        ctx.beginPath();
        for (let x = x0; x <= x1; x += 16) ctx.lineTo(x, sol + (26 + i * 20) * e + Math.sin(x * 0.02 + T * 0.8 + i * 2) * 6 * e + Math.sin(x * 0.047 - T * 0.6 + i) * 4 * e);
        ctx.stroke();
      }
    }
    ctx.restore();
  },
  // La ligne d'eau, tout en haut
  surface() {
    const { ctx, W, T, ech: e } = this, g = ctx.createLinearGradient(0, 0, 0, 120 * e);
    g.addColorStop(0, `rgba(${this.pal.rayon},${0.5 - this.nuit * 0.3})`); g.addColorStop(1, `rgba(${this.pal.rayon},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 120 * e);
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      ctx.strokeStyle = `rgba(255,255,255,${(0.4 - k * 0.1) * (1 - this.nuit * 0.5)})`; ctx.beginPath();
      for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, (10 + k * 12) * e + Math.sin(x * 0.012 + T * (1.1 + k * 0.4) + k) * 5 * e + Math.sin(x * 0.031 - T * 0.7 + k) * 3 * e);
      ctx.stroke();
    }
    ctx.restore();
  },
  // Le fond des abysses : roche sombre, pierres, quelques lueurs posées
  abysses() {
    const { ctx, W, T, ech: e } = this, sol = (REGLAGES.abysses - 18) * e, bas = (REGLAGES.hauteur + 40) * e, roche = [46, 44, 72].map((v) => v * (1 - this.nuit * 0.35));
    const g = ctx.createLinearGradient(0, sol, 0, bas);
    g.addColorStop(0, this.rgb(roche)); g.addColorStop(1, "rgb(2,3,8)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, bas);
    for (let x = 0; x <= W + 14; x += 14) ctx.lineTo(x, sol + (12 * Math.sin(x / e * 0.006 + 3) + 6 * Math.sin(x / e * 0.027)) * e);
    ctx.lineTo(W, bas); ctx.fill();
    for (let i = 0; i < 12; i++) {
      const x = ((i * 0.618 + 0.3) % 1) * W, y = sol + (26 + (i * 29) % 50) * e, r = (6 + (i * 5) % 10) * e;
      ctx.fillStyle = this.rgb(roche.map((v) => v * (0.7 + (i % 3) * 0.2)), 0.9); ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * 0.8, 0, 0, 7); ctx.fill();
      if (i % 2 === 0) this.lueur(ctx, 170 + i * 12, x + r, y - r * 0.6, 40 * e, 0.45 + 0.3 * Math.sin(T * 1.3 + i), 85, 65);
    }
  },
  plante(p, i) { Plantes.dessiner(this.ctx, p, p.x * this.W, (REGLAGES.fond + (i % 2 ? -12 : 16)) * this.ech, this.ech, this.T, Math.max(this.nuit, Vie.d.eau === "abysses" ? 0.7 : 0), i); },
  // Une graine qui flotte et brille : on la touche pour la prendre
  graine(s) {
    const { ctx, ech: e, T } = this, x = s.x * e, y = (s.y + Math.sin(T * 1.2 + s.p) * 8) * e, r = Math.max(6, 11 * e);
    ctx.globalAlpha = Math.min(1, s.age, (150 - s.age) / 8);
    this.lueur(ctx, 84, x, y, r * (7 + Math.sin(T * 3 + s.p)), 0.8, 90, 72);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(T + s.p) * 0.4);
    ctx.fillStyle = "#f3ffd6"; ctx.beginPath(); ctx.moveTo(0, -r); ctx.bezierCurveTo(r, -r * 0.3, r * 0.7, r, 0, r); ctx.bezierCurveTo(-r * 0.7, r, -r, -r * 0.3, 0, -r); ctx.fill();
    ctx.strokeStyle = "#8fc46a"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -r * 0.5); ctx.quadraticCurveTo(r * 0.25, 0, 0, r * 0.7); ctx.stroke();
    ctx.restore(); ctx.globalAlpha = 1;
  },
  grain(n) {
    const { ctx, ech: e } = this, x = n.x * e, y = n.y * e, a = Math.min(1, (60 - (n.age || 0)) / 5);
    if (n.neige) { this.lueur(ctx, 200, x, y, 12 * e, 0.45 * a, 30, 85); ctx.globalAlpha = 0.75 * a; ctx.fillStyle = "#dfefff"; ctx.beginPath(); ctx.arc(x, y, 1.6 * e + 0.5, 0, 7); ctx.fill(); ctx.globalAlpha = 1; return; }
    if (n.plancton) { this.lueur(ctx, 150, x, y, 14 * e, 0.5 * a, 70, 75); return; }
    ctx.globalAlpha = a; ctx.fillStyle = "#ffb85c"; ctx.beginPath(); ctx.arc(x, y, 5.2 * e, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff1d6"; ctx.beginPath(); ctx.arc(x - 1.6 * e, y - 1.6 * e, 1.9 * e, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    this.lueur(ctx, 36, x, y, 26 * e, 0.45 * a);
  },
  particules(dt) {
    const { ctx, W, H, T } = this;
    ctx.fillStyle = `rgba(${this.pal.rayon},1)`;
    for (const p of this.poussiere) {
      p.y -= p.v * dt / H;
      if (p.y < 0) p.y = 1;
      ctx.globalAlpha = 0.14 + 0.14 * Math.sin(T + p.p);
      ctx.beginPath(); ctx.arc(p.x * W + Math.sin(T * 0.4 + p.p) * 10, p.y * H + this.cam * this.ech, p.r, 0, 7); ctx.fill();
    }
    if (Math.random() < dt * 0.9 && this.bulles.length < 30) { // des bulles montent du sol visible
      const x = alea(0, W), s = Vie.sol(x / this.ech, this.cam + 1000 < REGLAGES.plafondAbysses ? REGLAGES.fond : REGLAGES.abysses - 1);
      if (s < this.cam + 1000) this.bulle(x, s * this.ech, alea(1.5, 4.5));
    }
    ctx.strokeStyle = `rgba(${this.pal.rayon},.8)`; ctx.lineWidth = 1;
    for (const b of this.bulles) {
      b.y -= b.v * dt; b.x += Math.sin(T * 2.4 + b.p) * 12 * dt;
      ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.stroke();
      ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.2, 0, 7); ctx.stroke();
    }
    this.bulles = this.bulles.filter((b) => b.y > this.cam * this.ech - 10);
    for (const s of this.eclats) { s.vie += dt; s.x += s.vx * dt; s.y += s.vy * dt; this.lueur(ctx, s.h, s.x, s.y, s.t * (1 - s.vie / s.max), 1 - s.vie / s.max, 90, 72); }
    this.eclats = this.eclats.filter((s) => s.vie < s.max);
    for (const h of this.coeurs) { h.vie += dt; h.y -= 26 * dt; ctx.globalAlpha = Math.max(0, 1 - h.vie / 1.4); this.coeur(ctx, h.x + Math.sin(h.vie * 5) * 3, h.y, 6 * this.ech + 2); }
    this.coeurs = this.coeurs.filter((h) => h.vie < 1.4);
    ctx.globalAlpha = 1;
  },
  // Des miettes quand elle mange (et un petit cœur si elle avait faim)
  miettes(x, y, faim) {
    for (let i = 0; i < 7; i++) { const a = alea(0, 6.3), v = alea(10, 45); this.eclats.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, h: 36, t: alea(5, 10), vie: 0, max: alea(0.4, 0.9) }); }
    if (faim) this.coeurs.push({ x, y: y - 14 * this.ech, vie: 0 });
  },
  // La cloche du labo, posée sur le sable (le fond derrière les poissons, le verre devant)
  cloche(devant) {
    const { ctx, ech: e, T } = this, cl = Labo.cloche(), x = cl.x * e, y = cl.y * e, r = cl.r * e, actif = !!Labo.enCours;
    ctx.save();
    if (!devant) {
      if (actif) this.lueur(ctx, 170, x, y - r * 0.45, r * 1.6, 0.35 + 0.15 * Math.sin(T * 3), 80, 70);
      ctx.fillStyle = `rgba(170,230,255,${actif ? 0.13 : 0.06})`; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.95, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
      if (actif && Math.random() < 0.1) this.bulle(x + alea(-r * 0.6, r * 0.6), y - 12 * e, alea(1.5, 3.2));
    } else {
      ctx.strokeStyle = `rgba(200,240,255,${actif ? 0.6 : 0.32})`; ctx.lineWidth = 2 * e; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.95, 0, Math.PI, 0); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 4 * e; ctx.lineCap = "round"; ctx.beginPath(); ctx.ellipse(x, y, r * 0.8, r * 0.76, 0, Math.PI * 1.15, Math.PI * 1.4); ctx.stroke();
      const sg = ctx.createLinearGradient(0, y - 6 * e, 0, y + 14 * e); sg.addColorStop(0, "#9fb3c8"); sg.addColorStop(1, "#4a5a70");
      ctx.fillStyle = sg; ctx.beginPath(); ctx.roundRect(x - r * 1.06, y - 6 * e, r * 2.12, 18 * e, 6 * e); ctx.fill();
      ctx.fillStyle = actif ? `hsl(150,80%,${55 + 15 * Math.sin(T * 5)}%)` : "#5d6f86"; ctx.beginPath(); ctx.arc(x, y + 3 * e, 3.5 * e, 0, 7); ctx.fill();
      if (actif) this.lueur(ctx, 150, x, y + 3 * e, 14 * e, 0.6);
    }
    ctx.restore();
  },
  bulle(x, y, r) { this.bulles.push({ x, y, r, v: alea(24, 60), p: alea(0, 6) }); },
  eclat(c, n = 22) {
    const x = c.x * this.ech, y = c.y * this.ech;
    for (let i = 0; i < n; i++) { const a = alea(0, 6.3), v = alea(15, 90); this.eclats.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, h: i % 2 ? c.g.t : c.g.t2, t: alea(8, 24), vie: 0, max: alea(0.6, 1.6) }); }
  },

  // ----- Une créature à sa place dans l'eau -----
  placer(c, choisie) {
    const { ctx, ech: e, T } = this, k = this.prof(c.z) * e;
    ctx.save();
    ctx.translate(c.x * e, c.y * e);
    if (choisie) this.anneau(c, k);
    if (c.oeuf) this.oeuf(c, k);
    else {
      const v = Math.hypot(c._vx, c._vy), pente = c.g.corps === 3 ? 0 : Math.atan2(c._vy, Math.abs(c._vx) + 22) * 0.6;
      const vue = Math.abs(c._vue) < 0.2 ? 0.2 * Math.sign(c._vue || 1) : c._vue; // elle se retourne
      ctx.save(); ctx.scale(vue, 1);
      if (c.g.corps === 3) ctx.rotate(c._vx * Math.sign(vue) * 0.004); else ctx.rotate(pente);
      ctx.globalAlpha = 1 - c.z * 0.28;
      const s = Vie.taille(c) * k;
      ctx.scale(s, s);
      if (c._miam > 0) { const m = Math.sin(Math.PI * (1 - c._miam / 0.45)); ctx.scale(1 - 0.08 * m, 1 + 0.22 * m); } // elle avale
      this.creature(ctx, c.g, c._nage, T + c._ph, { dort: c._dort, humeur: c._humeur, faible: c.sante < 0.6, v, bebe: c.age < REGLAGES.adulte ? 1 - c.age / REGLAGES.adulte : 0 });
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    this.marques(c, k);
    ctx.restore();
  },
  // L'anneau qui tourne autour de la créature choisie
  anneau(c, k) {
    const { ctx, T } = this;
    ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1.5; ctx.setLineDash([5, 7]); ctx.lineDashOffset = -T * 12; ctx.beginPath(); ctx.arc(0, 0, (c.oeuf ? 34 : 40 + 42 * Vie.taille(c)) * k, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  },
  // Au-dessus d'elle : son humeur, le cœur si on la garde, le petit point si elle a faim
  marques(c, k) {
    const { ctx, T } = this;
    if (!c.oeuf && c._bulle > 0 && c._humeur) this.humeur(ctx, c._humeur, (c.garde ? 18 : 6), -(44 + 34 * Vie.taille(c)) * k - 8, Math.min(1, c._bulle, (3.6 - c._bulle) * 3));
    if (c.garde) { const y = -(c.oeuf ? 32 : 34 + 34 * Vie.taille(c)) * k + Math.sin(T * 2 + c._ph) * 2; this.coeur(ctx, 0, y, 5.5); }
    else if (!c.oeuf && c.ventre < 0.2) { ctx.fillStyle = "#ffcf8f"; ctx.globalAlpha = 0.5 + 0.4 * Math.sin(T * 4); ctx.beginPath(); ctx.arc(0, -(34 + 34 * Vie.taille(c)) * k, 3.5, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  },
  // Un petit signe au-dessus d'elle quand son humeur change
  humeur(ctx, h, x, y, a) {
    if (a <= 0 || !["effrayee", "faim", "triste", "faible", "aise", "fachee", "joueuse", "seule", "contente"].includes(h)) return;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y + Math.sin(this.T * 3) * 2);
    ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(-9, 13, 3, 0, 7); ctx.fill();
    ctx.strokeStyle = ctx.fillStyle = { effrayee: "#d9622b", faim: "#c98a2c", triste: "#3f78c9", faible: "#6b7688", aise: "#f0568c", fachee: "#d13b3b", joueuse: "#8a4fd0", seule: "#3f78c9", contente: "#2c9a6a" }[h];
    ctx.lineWidth = 2.2; ctx.lineCap = "round"; ctx.beginPath();
    if (h === "aise") { this.coeur(ctx, 0, 0.5, 5.5); }
    else if (h === "effrayee") { ctx.moveTo(0, -6); ctx.lineTo(0, 1.5); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 5.5, 1.5, 0, 7); ctx.fill(); }
    else if (h === "triste" || h === "seule") { ctx.moveTo(0, -7); ctx.quadraticCurveTo(6, 1, 3.6, 4); ctx.arc(0, 2.6, 4.4, 0.4, 2.74); ctx.quadraticCurveTo(-6, 1, 0, -7); ctx.fill(); }
    else if (h === "fachee") { for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.moveTo(p * 2, q * 6); ctx.quadraticCurveTo(p * 2, q * 2, p * 6, q * 2); } ctx.stroke(); }
    else if (h === "joueuse") { ctx.moveTo(-1, 5); ctx.lineTo(-1, -6); ctx.lineTo(5, -4); ctx.stroke(); ctx.beginPath(); ctx.ellipse(-3, 5, 3, 2.2, -0.3, 0, 7); ctx.fill(); }
    else if (h === "faim") { ctx.arc(0, 0, 4.5, 0, 7); ctx.fill(); }
    else if (h === "faible") { for (let i = -1; i < 2; i++) { ctx.moveTo(i * 5 + 1.4, 0); ctx.arc(i * 5, 0, 1.4, 0, 7); } ctx.fill(); }
    else { ctx.arc(0, -1, 5.5, 0.3, 2.84); ctx.stroke(); ctx.beginPath(); ctx.arc(-3, -3.5, 1.3, 0, 7); ctx.arc(3, -3.5, 1.3, 0, 7); ctx.fill(); }
    ctx.restore();
  },
  coeur(ctx, x, y, s) {
    ctx.fillStyle = "#ff8fb4"; ctx.beginPath(); ctx.moveTo(x, y + s);
    ctx.bezierCurveTo(x - s * 1.8, y - s * 0.3, x - s * 0.9, y - s * 1.6, x, y - s * 0.6); ctx.bezierCurveTo(x + s * 0.9, y - s * 1.6, x + s * 1.8, y - s * 0.3, x, y + s); ctx.fill();
  },
  oeuf(c, k) {
    const { ctx, T } = this, pret = borne(c.age / REGLAGES.eclosion, 0, 1), r = 15 * k * (0.75 + 0.25 * pret);
    ctx.rotate(Math.sin(T * (3 + pret * 9) + c._ph) * 0.06 * (0.3 + pret));
    if (c.g.legende) this.lueur(ctx, 46, 0, 0, r * 14, 0.6 + 0.3 * Math.sin(T * 2.6));
    this.lueur(ctx, c.g.t, 0, 0, r * 7, 0.35 + 0.25 * Math.sin(T * 2 + c._ph) + pret * 0.2);
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.4, 0, 0, 0, r * 1.2);
    g.addColorStop(0, `hsla(${c.g.t},90%,92%,.95)`); g.addColorStop(0.6, `hsla(${c.g.t},75%,66%,.75)`); g.addColorStop(1, `hsla(${c.g.t2},70%,46%,.85)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.86, r * 1.08, 0, 0, 7); ctx.fill();
    ctx.fillStyle = `hsla(${c.g.t2},70%,20%,${0.2 + pret * 0.4})`; // la petite ombre qui bouge dedans
    ctx.beginPath(); ctx.ellipse(Math.sin(T * 1.7 + c._ph) * r * 0.2, r * 0.12, r * 0.4 * (0.4 + pret * 0.6), r * 0.26, Math.sin(T) * 0.5, 0, 7); ctx.fill();
  },

  // ----- Le corps d'une créature, tournée vers la droite, ~100 de long. Tout vient des gènes. -----
  creature(ctx, g, nage, T, o = {}) {
    this._dort = o.dort; this._humeur = o.humeur;
    if (g.legende) return Legendes.dessiner(ctx, g, nage, T, o);
    const teint = (l, a = 1, h = g.t, s = 72) => `hsla(${h},${o.faible ? s * 0.4 : s}%,${l}%,${a})`;
    const L = 92 * g.lon * (g.corps === 2 ? 1.35 : g.corps === 1 ? 0.78 : 1), dos = (g.corps === 1 ? 37 : g.corps === 2 ? 11 : g.corps === 4 ? 44 : 23) * g.haut;
    const plein = 0.92 - g.trans * 0.42;
    this.lueur(ctx, g.t, 0, 0, L * 2.3, (0.08 + g.lueur * 0.4) * (o.faible ? 0.4 : 1) * (1 + this.nuit * 0.7), 85, 60);
    if (g.corps === 3) return this.meduse(ctx, g, nage, T, o, teint, plein);

    // La colonne ondule de la tête (u = 0) à la queue (u = 1)
    const N = 18, amp = (g.corps === 2 ? 13 : g.corps === 4 ? 2.5 : 6.5) * (0.55 + Math.min(1, (o.v || 20) / 60) * 0.5);
    const P = (u) => ({ x: L * (0.5 - u), y: Math.sin(nage * 1.6 - u * (g.corps === 2 ? 6 : 3.2)) * amp * u * u * (g.corps === 2 ? 1.1 : 1) });
    const W = (u) => {
      if (g.corps === 2) return dos * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.12)), 0.5) * (1 - u * 0.55);
      if (g.corps === 4) return dos * Math.pow(Math.sin(Math.PI * Math.pow(u * 0.96 + 0.02, 0.85)), 1.15) + 3 * (1 - u);
      const tete = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u * 0.93 + 0.035, g.corps === 1 ? 0.86 : 0.66))), 0.8);
      return dos * tete + 2.6;
    };
    const pts = Array.from({ length: N + 1 }, (_, i) => { const u = i / N, p = P(u); return { ...p, w: W(u) }; });
    const contour = new Path2D();
    contour.moveTo(pts[0].x + 4, pts[0].y);
    for (const p of pts) contour.lineTo(p.x, p.y - p.w);
    for (let i = N; i >= 0; i--) contour.lineTo(pts[i].x, pts[i].y + pts[i].w * (g.corps === 1 ? 0.95 : 0.86));
    contour.closePath();
    const fin = pts[N], bat = Math.sin(nage * 1.6 - 3.6);

    // Nageoire du fond et queue
    this.nageoire(ctx, L * 0.1, dos * 0.4, 30 * g.nag, -0.5 + bat * 0.25, teint(40, 0.5, g.t2));
    this.queue(ctx, g, fin.x + 2, fin.y, bat, teint, dos);
    // Voile du dos
    ctx.fillStyle = teint(58, 0.55, g.t2);
    const a = Math.floor(N * (g.corps === 2 ? 0.14 : 0.28)), b = Math.floor(N * (g.corps === 2 ? 1 : 0.82)), hv = (g.corps === 2 ? 13 : 21) * g.nag;
    const voile = (signe, force) => {
      ctx.beginPath(); ctx.moveTo(pts[a].x, pts[a].y - signe * pts[a].w * 0.7);
      for (let i = a; i <= b; i++) { const u = (i - a) / (b - a); ctx.lineTo(pts[i].x - 7 * g.nag * u, pts[i].y - signe * (pts[i].w * 0.8 + hv * force * Math.pow(Math.sin(Math.PI * (0.12 + u * 0.85)), 0.7) * (0.85 + 0.15 * Math.sin(i * 2.1 + nage)))); }
      ctx.lineTo(pts[b].x, pts[b].y - signe * pts[b].w * 0.5); ctx.fill();
    };
    voile(1, 1); if (g.corps !== 1) voile(-1, 0.6);
    if (g.corps === 4) { // longues nageoires de la Nacrelle
      for (const s of [-1, 1]) {
        const q = pts[8], bx = q.x - 34 * g.nag, by = q.y + s * (dos + 34 * g.nag);
        ctx.beginPath(); ctx.moveTo(pts[5].x, pts[5].y + s * dos * 0.7); ctx.quadraticCurveTo(q.x - 4, q.y + s * (dos + 12), bx + bat * 6, by); ctx.quadraticCurveTo(q.x - 12, q.y + s * dos * 0.9, pts[12].x, pts[12].y + s * dos * 0.4); ctx.fill();
      }
    }
    // Corps
    const gr = ctx.createLinearGradient(0, -dos, 0, dos);
    gr.addColorStop(0, teint(70, plein)); gr.addColorStop(0.45, teint(54, plein)); gr.addColorStop(1, teint(78, plein * 0.8, g.t2, 55));
    ctx.fillStyle = gr; ctx.fill(contour);
    ctx.save(); ctx.clip(contour);
    this.motif(ctx, g, L, dos, teint, T);
    const om = ctx.createLinearGradient(0, -dos, 0, dos);
    om.addColorStop(0, "rgba(255,255,255,.34)"); om.addColorStop(0.35, "rgba(255,255,255,0)"); om.addColorStop(1, "rgba(6,10,50,.3)");
    ctx.fillStyle = om; ctx.fillRect(-L, -dos - 10, L * 2, dos * 2 + 20);
    if (g.trans > 0.5) { // on devine l'intérieur
      ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1.2; ctx.beginPath(); for (const p of pts) ctx.lineTo(p.x, p.y); ctx.stroke();
      ctx.beginPath(); for (let i = 5; i < N - 2; i++) { ctx.moveTo(pts[i].x, pts[i].y - pts[i].w * 0.5); ctx.lineTo(pts[i].x - 4, pts[i].y + pts[i].w * 0.45); } ctx.globalAlpha *= 0.5; ctx.stroke(); ctx.globalAlpha *= 2;
      this.lueur(ctx, g.t2, L * 0.16, dos * 0.2, 26, 0.6 + 0.25 * Math.sin(T * 3));
    }
    ctx.restore();
    ctx.strokeStyle = teint(86, 0.5); ctx.lineWidth = 1.2; ctx.stroke(contour);
    // Nageoire de devant, antennes, œil, bouche
    this.nageoire(ctx, L * 0.12, dos * 0.35, 27 * g.nag, 0.5 + bat * 0.35, teint(72, 0.65, g.t2));
    this.antennes(ctx, g, L * 0.36, -W(0.14) * 0.85, T, teint);
    const ox = L * (g.corps === 1 ? 0.27 : 0.34), oy = -W(0.16) * 0.22, r = 6.2 * g.oeil * (1 + (o.bebe || 0) * 0.5) * (g.corps === 2 ? 0.7 : 1);
    this.oeil(ctx, g, ox, oy, r, T);
    if (g.chasse > 0.75) { ctx.strokeStyle = "rgba(10,10,40,.55)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(L * 0.49, 4); ctx.lineTo(L * 0.4, 6); ctx.stroke(); ctx.fillStyle = "#fff"; for (let i = 0; i < 3; i++) { const x = L * (0.47 - i * 0.03); ctx.beginPath(); ctx.moveTo(x, 4); ctx.lineTo(x - 3, 4.4); ctx.lineTo(x - 1.5, 8); ctx.fill(); } }
    else { ctx.strokeStyle = "rgba(10,10,40,.4)"; ctx.lineWidth = 1.3; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(L * 0.485, 2); ctx.quadraticCurveTo(L * 0.455, 6, L * 0.425, 4); ctx.stroke(); }
  },
  nageoire(ctx, x, y, l, a, couleur) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = couleur;
    ctx.beginPath(); ctx.moveTo(6, -2); ctx.quadraticCurveTo(-l * 0.2, l * 0.15, -l, l * 0.55); ctx.quadraticCurveTo(-l * 0.55, l * 0.75, -l * 0.25, l * 0.6); ctx.quadraticCurveTo(2, l * 0.45, 6, -2); ctx.fill();
    ctx.restore();
  },
  queue(ctx, g, x, y, bat, teint, dos) {
    const l = 40 * g.nag, h = (17 + dos * 0.45) * (0.7 + g.nag * 0.3);
    ctx.save(); ctx.translate(x, y); ctx.rotate(bat * 0.22); ctx.scale(1 - Math.abs(bat) * 0.14, 1);
    const gr = ctx.createLinearGradient(0, 0, -l, 0); gr.addColorStop(0, teint(56, 0.85)); gr.addColorStop(1, teint(72, 0.4, g.t2));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(6, -3);
    if (g.queue === 0) { ctx.bezierCurveTo(-l * 0.4, -h, -l, -h * 0.7, -l * 0.85, 0); ctx.bezierCurveTo(-l, h * 0.7, -l * 0.4, h, 6, 3); }
    else if (g.queue === 1) { const w = bat * 9; ctx.bezierCurveTo(-l * 0.5, -h * 1.1, -l * 1.1, -h * 1.5 + w, -l * 1.75, -h * 0.9 + w); ctx.bezierCurveTo(-l * 1.2, -h * 0.4, -l * 1.5, h * 0.2 + w, -l * 1.8, h * 1.1 - w); ctx.bezierCurveTo(-l * 1.1, h * 1.3, -l * 0.5, h, 6, 3); }
    else if (g.queue === 2) { ctx.quadraticCurveTo(-l * 0.5, -h * 0.4, -l * 1.15, -h * 1.2); ctx.quadraticCurveTo(-l * 0.55, -h * 0.1, -l * 0.5, 0); ctx.quadraticCurveTo(-l * 0.55, h * 0.1, -l * 1.15, h * 1.2); ctx.quadraticCurveTo(-l * 0.5, h * 0.4, 6, 3); }
    else if (g.queue === 3) { ctx.quadraticCurveTo(-l * 0.8, -h * 0.3, -l * 2, bat * 10); ctx.quadraticCurveTo(-l * 0.8, h * 0.3, 6, 3); }
    else { for (let i = 0; i <= 6; i++) { const a = Math.PI * (0.72 + i * 0.0935), r = l * 1.05; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * -r * 0.95); if (i < 6) { const m = a + Math.PI * 0.047; ctx.lineTo(Math.cos(m) * r * 0.82, Math.sin(m) * -r * 0.8); } } ctx.lineTo(6, 3); }
    ctx.fill(); ctx.strokeStyle = teint(88, 0.35); ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
  },
  motif(ctx, g, L, dos, teint, T) {
    const c = teint(34, 0.6, g.t2, 70), clair = teint(88, 0.85, g.t2);
    if (g.motif === 1) { ctx.fillStyle = c; for (let i = 0; i < 5; i++) { const x = L * (0.24 - i * 0.145); ctx.beginPath(); ctx.moveTo(x, -dos - 8); ctx.quadraticCurveTo(x - 10, 0, x - 2, dos + 8); ctx.lineTo(x - 9, dos + 8); ctx.quadraticCurveTo(x - 17, 0, x - 8, -dos - 8); ctx.fill(); } }
    else if (g.motif === 2) { ctx.fillStyle = clair; for (let i = 0; i < 16; i++) { const x = L * (0.26 - (i % 8) * 0.092), y = (i < 8 ? -0.42 : 0.12) * dos + Math.sin(i * 2.3) * dos * 0.14; ctx.beginPath(); ctx.arc(x, y, 1.5 + (i % 3) * 1.1, 0, 7); ctx.fill(); } }
    else if (g.motif === 3) { const b = ctx.createLinearGradient(0, -dos, 0, dos); b.addColorStop(0.1, teint(30, 0.75, g.t2)); b.addColorStop(0.42, teint(30, 0, g.t2)); ctx.fillStyle = b; ctx.fillRect(-L, -dos - 8, L * 2, dos * 2 + 16); ctx.strokeStyle = clair; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(L * 0.3, -dos * 0.06); ctx.quadraticCurveTo(0, dos * 0.12, -L * 0.45, 0); ctx.stroke(); }
    else if (g.motif === 4) for (let i = 0; i < 10; i++) this.lueur(ctx, g.t2, L * (0.22 - i * 0.07), Math.sin(i * 2.1) * dos * 0.5, 9 + (i % 3) * 4, 0.6 + 0.4 * Math.sin(T * 2 + i * 1.3), 90, 80);
  },
  antennes(ctx, g, x, y, T, teint) {
    if (!g.antenne) return;
    ctx.strokeStyle = teint(72, 0.9, g.t2); ctx.lineWidth = 2; ctx.lineCap = "round";
    if (g.antenne === 1) { const ex = x + 22 + Math.sin(T * 1.5) * 4, ey = y - 25 + Math.sin(T * 1.9) * 4; ctx.beginPath(); ctx.moveTo(x - 4, y + 4); ctx.quadraticCurveTo(x, y - 28, ex, ey); ctx.stroke(); this.lueur(ctx, g.t2, ex, ey, 46, 0.85 + 0.15 * Math.sin(T * 3), 90, 72); ctx.fillStyle = "#fffbe8"; ctx.beginPath(); ctx.arc(ex, ey, 4, 0, 7); ctx.fill(); }
    else if (g.antenne === 2) { for (const s of [0, 9]) { ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - s, y + 4); ctx.quadraticCurveTo(x - 4 - s, y - 10, x + 4 - s, y - 17); ctx.stroke(); } }
    else for (let i = 0; i < 4; i++) { ctx.lineWidth = 1.4; const b = Math.sin(T * 1.6 + i) * 6; ctx.beginPath(); ctx.moveTo(x - i * 5, y + 3); ctx.bezierCurveTo(x + 6 - i * 6, y - 14, x - 14 - i * 8, y - 22 + b, x - 30 - i * 9, y - 18 + b); ctx.stroke(); }
  },
  oeil(ctx, g, x, y, r, T) {
    const H = this._dort ? "" : this._humeur;
    if (H === "aise") { // yeux fermés de plaisir
      ctx.strokeStyle = "#0a0a22"; ctx.lineWidth = Math.max(1.6, r * 0.34); ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(x, y + r * 0.4, r * 0.85, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); return;
    }
    if (H === "effrayee") r *= 1.22;
    ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    if (this._dort || Math.sin(T * 0.7) > 0.992) { ctx.fillStyle = `hsl(${g.t},50%,50%)`; ctx.beginPath(); ctx.arc(x, y, r + 0.5, 0, 7); ctx.fill(); return; } // clignement
    ctx.fillStyle = `hsl(${g.t2},70%,32%)`; ctx.beginPath(); ctx.arc(x + r * 0.14, y, r * 0.74, 0, 7); ctx.fill();
    ctx.fillStyle = "#0a0a22"; ctx.beginPath(); ctx.arc(x + r * 0.18, y, r * 0.48, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x + r * 0.4, y - r * 0.32, r * 0.24, 0, 7); ctx.fill();
    // La paupière dit l'humeur
    const biais = { fachee: 0.5, triste: -0.42, seule: -0.36, faible: 0, faim: -0.2 }[H];
    if (biais !== undefined) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r + 0.6, 0, 7); ctx.clip(); ctx.translate(x, y); ctx.rotate(biais); ctx.fillStyle = `hsl(${g.t},45%,46%)`; ctx.fillRect(-r * 2, -r * 2, r * 4, r * 1.62); ctx.restore(); }
  },
  meduse(ctx, g, nage, T, o, teint, plein) {
    const p = Math.sin(nage * 0.7), r = 36 * g.lon * (1 - p * 0.09), h = 34 * g.haut * (1 + p * 0.12), long = 62 * g.nag;
    ctx.lineCap = "round";
    const n = [6, 8, 4, 5, 9][g.queue];
    for (let i = 0; i < n; i++) { // tentacules
      const u = (i + 0.5) / n * 2 - 1, large = g.queue === 1 || g.queue === 2 || g.queue === 4;
      ctx.strokeStyle = teint(72, 0.5, i % 2 ? g.t : g.t2); ctx.lineWidth = g.queue === 2 ? 6 : large ? 3.6 : 2;
      ctx.beginPath();
      for (let k = 0; k <= 10; k++) { const v = k / 10; ctx.lineTo(u * r * 0.72 * (1 - v * 0.25) + Math.sin(T * 1.5 + v * 4 + i) * 8 * v, 6 + v * long * (g.queue === 3 ? 1.6 : 1) * (0.75 + 0.25 * Math.sin(i * 2.1))); }
      ctx.stroke();
    }
    const c = new Path2D();
    c.moveTo(-r, 6); c.bezierCurveTo(-r * 1.04, -h * 1.15, r * 1.04, -h * 1.15, r, 6);
    for (let i = 0; i < 6; i++) { const x1 = r - (i + 1) * r / 3; c.quadraticCurveTo(x1 + r / 6, 14 + p * 3, x1, 6); }
    const gr = ctx.createRadialGradient(-r * 0.2, -h * 0.5, 2, 0, -h * 0.1, r * 1.25);
    gr.addColorStop(0, teint(90, plein)); gr.addColorStop(0.5, teint(64, plein * 0.75)); gr.addColorStop(1, teint(52, plein * 0.85, g.t2));
    ctx.fillStyle = gr; ctx.fill(c);
    ctx.save(); ctx.clip(c); ctx.translate(0, -h * 0.3); this.motif(ctx, g, r * 1.7, h * 0.7, teint, T); ctx.restore();
    this.lueur(ctx, g.t2, 0, -h * 0.2, r * 1.3, 0.4 + g.lueur * 0.4 + 0.15 * p);
    ctx.strokeStyle = teint(90, 0.6); ctx.lineWidth = 1.4; ctx.stroke(c);
    this.antennes(ctx, g, r * 0.3, -h * 0.72, T, teint);
    const e = 5 * g.oeil * (1 + (o.bebe || 0) * 0.5);
    this.oeil(ctx, g, r * 0.12, -2, e, T); this.oeil(ctx, g, r * 0.56, -2, e * 0.92, T);
  },
  // Petit portrait (carnet, fiche)
  portrait(cv, g, ombre = false) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), W = cv.clientWidth || 140, H = cv.clientHeight || 96;
    cv.width = W * dpr; cv.height = H * dpr;
    const ctx = cv.getContext("2d"), k = g.legende ? Math.min(W / 250, H / 165) : Math.min(W / 215, H / 150);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const [dx, dy] = g.legende ? { 1: [-12, 0], 2: [22, 0], 3: [4, 16], 4: [4, 4], 6: [0, -14], 7: [24, 0], 8: [12, 0], 9: [12, 4], 11: [24, 0], 12: [14, -8] }[g.legende] || [0, 0] : [14, g.corps === 3 ? -12 : 0];
    ctx.translate(W / 2 + dx * k, H / 2 + dy * k); ctx.scale(k, k);
    this._ombre = ombre;
    this.creature(ctx, g, 1.2, 1.4, { v: 30 });
    this._ombre = false;
  },
};

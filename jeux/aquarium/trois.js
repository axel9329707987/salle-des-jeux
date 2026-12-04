// =====================================================================
//  L'AQUARIUM EN 3D — la scène (Three.js) : décor, créatures, plantes, nourriture.
//  Le monde garde ses coordonnées de vie.js (x, y, z de 0 devant à 1 au fond) ; ici on les pose en 3D.
//  On regarde le bac de face, comme à travers la vitre : la vue penche un peu avec le doigt,
//  et toucher une créature la montre en gros plan.
//  Si le WebGL ne marche pas, rendu.js garde l'ancien dessin à plat.
// =====================================================================

const PROF = 700;   // profondeur du bac, de z = 0 (contre la vitre) à z = 1 (au fond)
const DIST = 1374;  // distance de la caméra au plan du milieu (z = 0.5) : on y voit 1000 de haut
const FOV = 40;

const Trois = {
  ok: false, T: 0,
  betes: new Map(),   // id de créature → son objet 3D
  plantes: new Map(), // plante → son panneau
  vise: { x: 0, y: 0 }, regard: { x: 0, y: 0 }, zoom: 0,

  init(cv) {
    try { return this.demarrer(cv); } catch (e) { this.ok = false; return false; }
  },
  demarrer(cv) {
    this.rendu = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
    if (!this.rendu.getContext()) return false;
    this.rendu.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x0e3e68, DIST - 200, DIST + 1500);
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 50, 6000);
    // La lumière vient d'en haut, plus faible en descendant
    this.ciel = new THREE.HemisphereLight(0xcff4ff, 0x0a1a30, 1.1);
    this.soleil = new THREE.DirectionalLight(0xffffff, 0.9);
    this.soleil.position.set(-300, 1400, 600);
    this.scene.add(this.ciel, this.soleil, this.soleil.target);
    this.decor();
    this.nourriture();
    this.cloche();
    this.taille();
    this.ok = true;
    return true;
  },
  taille() {
    if (!this.rendu) return;
    const W = innerWidth, H = innerHeight;
    this.rendu.setSize(W, H, false);
    this.camera.aspect = W / H;
    this.camera.updateProjectionMatrix();
  },

  // ----- Du monde de vie.js à la 3D -----
  // Plus on est au fond, plus on est loin : la largeur du bac s'élargit pour que x reste le même à l'écran.
  s: (z) => (DIST - PROF * 0.5 + z * PROF) / DIST,
  pos(x, y, z, v = new THREE.Vector3()) { return v.set((x - Vie.largeur / 2) * this.s(z), -y, (0.5 - z) * PROF); },
  // Où un point du monde tombe à l'écran (en pixels), et à quelle échelle
  ecran(x, y, z = 0.5) {
    const v = this.pos(x, y, z, this._v || (this._v = new THREE.Vector3()));
    const d = v.distanceTo(this.camera.position);
    v.project(this.camera);
    return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, k: DIST / d };
  },
  // Le point de l'eau sous le doigt, à la profondeur z (le milieu du bac si on ne dit rien)
  monde(sx, sy, z = 0.5) {
    const r = this._r || (this._r = new THREE.Raycaster()), p = this._p || (this._p = new THREE.Vector2());
    p.set(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1);
    r.setFromCamera(p, this.camera);
    const o = r.ray.origin, dir = r.ray.direction, t = ((0.5 - z) * PROF - o.z) / dir.z;
    return { x: (o.x + dir.x * t) / this.s(z) + Vie.largeur / 2, y: -(o.y + dir.y * t) };
  },

  // ----- Textures peintes une fois -----
  texture(l, h, peindre) {
    const c = document.createElement("canvas"); c.width = l; c.height = h;
    peindre(c.getContext("2d"), l, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  },
  grain: (g, l, h, n, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? a : b},${Math.random() * 0.22})`; g.fillRect(Math.random() * l, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); } },

  // ----- Le décor : plateau du récif percé de la faille, fond des abysses, rochers -----
  // Une surface du monde (x de x0 à x1, z de z0 à z1) à la hauteur y(x, z), découpée en petits carreaux
  sol(x0, x1, z0, z1, y, nx, nz, mat) {
    const g = new THREE.BufferGeometry(), p = [], uv = [], ix = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, v = this.pos(x, y(x, z), z);
      p.push(v.x, v.y, v.z); uv.push(x / 260, z * PROF / 260);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; ix.push(a, c, b, b, c, d); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix); g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  },
  // Une paroi verticale le long de x = cste (bord de la faille), de y0 à y1
  paroi(xf, z0, z1, y0, y1, n, mat, creux) {
    const g = new THREE.BufferGeometry(), p = [], uv = [], ix = [], ny = 8;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= n; i++) {
      const z = z0 + (z1 - z0) * i / n, y = y0 + (y1 - y0) * j / ny;
      const x = xf + creux * (10 + 14 * Math.abs(Math.sin(y * 0.05 + z * 9)) + (y - y0) * 0.2);
      const v = this.pos(x, y, z); p.push(v.x, v.y, v.z); uv.push(z * 3, y / 200);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; ix.push(a, b, c, b, d, c); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix); g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  },
  decor() {
    const sable = this.texture(256, 256, (g, l, h) => { g.fillStyle = "#c9b08a"; g.fillRect(0, 0, l, h); this.grain(g, l, h, 2600, "255,240,210", "90,70,50"); });
    const roche = this.texture(256, 256, (g, l, h) => { g.fillStyle = "#4b4f68"; g.fillRect(0, 0, l, h); this.grain(g, l, h, 1800, "150,160,190", "15,15,30"); });
    this.matSable = new THREE.MeshLambertMaterial({ map: sable, color: 0xffffff });
    this.matRoche = new THREE.MeshLambertMaterial({ map: roche, color: 0x8890a8, side: THREE.DoubleSide });
    this.matAbysses = new THREE.MeshLambertMaterial({ map: roche, color: 0x5a5a80 });
    const L = () => Vie.largeur, F = REGLAGES.fond, P = REGLAGES.plafondAbysses, [f0, f1] = REGLAGES.faille;
    const onde = (x, z) => F + 8 * Math.sin(x * 0.008 + z * 5) + 5 * Math.sin(x * 0.023 + 2 + z * 11);
    const dessous = (x, z) => P + 12 * Math.sin(x * 0.011 + z * 7) + 7 * Math.sin(x * 0.031 + 1);
    this.groupeDecor = new THREE.Group();
    this.scene.add(this.groupeDecor);
    this.batirDecor = () => {
      for (const m of [...this.groupeDecor.children]) { this.groupeDecor.remove(m); if (m.isSprite) m.material.dispose(); else m.geometry.dispose(); }
      const l = L(), a = f0 * l, b = f1 * l, z0 = -0.6, z1 = 1.7;
      this.groupeDecor.add(
        this.sol(-l * 0.4, a, z0, z1, onde, 40, 16, this.matSable),
        this.sol(b, l * 1.4, z0, z1, onde, 24, 16, this.matSable),
        this.sol(-l * 0.4, a, z0, z1, dessous, 30, 10, this.matRoche),
        this.sol(b, l * 1.4, z0, z1, dessous, 20, 10, this.matRoche),
        this.paroi(a, z0, z1, F - 4, P, 16, this.matRoche, -1),
        this.paroi(b, z0, z1, F - 4, P, 16, this.matRoche, 1),
        this.sol(-l * 0.4, l * 1.4, z0, z1, (x, z) => REGLAGES.abysses + 10 * Math.sin(x * 0.006 + 3 + z * 4) + 6 * Math.sin(x * 0.027), 50, 16, this.matAbysses),
      );
      // Des rochers posés au fond du récif et des abysses
      const geo = new THREE.DodecahedronGeometry(1, 0);
      for (let i = 0; i < 16; i++) {
        const abysse = i >= 10, u = (i * 0.618 + 0.11) % 1, x = u * l;
        if (!abysse && x > a - 70 && x < b + 70) continue;
        const z = 0.75 + ((i * 0.37) % 1) * 0.8, r = 30 + ((i * 53) % 70), m = new THREE.Mesh(geo, abysse ? this.matAbysses : this.matRoche);
        m.position.copy(this.pos(x, (abysse ? REGLAGES.abysses : F) + r * 0.25, z));
        m.scale.set(r * 1.5, r * 0.8, r); m.rotation.set(i, i * 2, 0);
        this.groupeDecor.add(m);
      }
      // Quelques lueurs posées sur le fond des abysses
      for (let i = 0; i < 9; i++) {
        const s = this.halo(170 + i * 17, 0.8);
        s.position.copy(this.pos(((i * 0.618 + 0.3) % 1) * l, REGLAGES.abysses - 8, 0.2 + ((i * 0.41) % 1) * 1.1));
        s.scale.setScalar(60 + (i % 3) * 25); s.userData.ph = i;
        this.groupeDecor.add(s);
      }
      this.largeurDecor = l;
    };
    this.batirDecor();
  },

  // Un halo lumineux (pour les yeux qui brillent, les fanaux, les lueurs)
  halo(h, a = 1) {
    if (!this._halo) this._halo = this.texture(64, 64, (g) => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, "rgba(255,255,255,1)"); d.addColorStop(0.25, "rgba(255,255,255,.45)"); d.addColorStop(0.6, "rgba(255,255,255,.08)"); d.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });
    const m = new THREE.SpriteMaterial({ map: this._halo, color: new THREE.Color().setHSL(h / 360, 0.9, 0.65), transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false });
    return new THREE.Sprite(m);
  },

  // ----- La nourriture : des points lumineux -----
  nourriture() {
    const tex = this.texture(32, 32, (g) => { const d = g.createRadialGradient(16, 16, 0, 16, 16, 16); d.addColorStop(0, "rgba(255,255,255,1)"); d.addColorStop(0.35, "rgba(255,255,255,.8)"); d.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = d; g.fillRect(0, 0, 32, 32); });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(300 * 3), 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(300 * 3), 3));
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ size: 22, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.points.frustumCulled = false;
    this.scene.add(this.points);
  },
  majNourriture() {
    const g = this.points.geometry, p = g.attributes.position.array, c = g.attributes.color.array, v = this._v2 || (this._v2 = new THREE.Vector3());
    let n = 0;
    for (const q of Vie.nourriture) {
      if (n >= 300) break;
      this.pos(q.x, q.y, q.z, v); p.set([v.x, v.y, v.z], n * 3);
      const a = Math.min(1, (60 - (q.age || 0)) / 5);
      c.set(q.neige ? [0.75 * a, 0.85 * a, a] : q.plancton ? [0.35 * a, a, 0.55 * a] : [a, 0.62 * a, 0.25 * a], n * 3);
      n++;
    }
    g.setDrawRange(0, n);
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
  },

  // ----- La cloche du labo : une vraie cloche de verre sur un socle -----
  cloche() {
    const verre = new THREE.MeshPhongMaterial({ color: 0xbfefff, transparent: true, opacity: 0.16, shininess: 120, specular: 0xffffff, side: THREE.DoubleSide, depthWrite: false });
    const metal = new THREE.MeshPhongMaterial({ color: 0x55657a, shininess: 25, specular: 0x222831 });
    this.cl = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), verre);
    const socle = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.1, 0.14, 32), [metal, new THREE.MeshLambertMaterial({ color: 0x1d2a3c }), metal]); // le dessus, sous le verre, reste sombre
    socle.position.y = -0.04;
    this.voyant = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), new THREE.MeshBasicMaterial({ color: 0x5d6f86 }));
    this.voyant.position.set(0, 0, 1.09);
    this.lueurCloche = this.halo(170, 0);
    this.lueurCloche.position.y = 0.45; this.lueurCloche.scale.setScalar(3.2);
    this.cl.add(dome, socle, this.voyant, this.lueurCloche);
    this.scene.add(this.cl);
  },
  majCloche() {
    const cl = Labo.cloche(), actif = !!Labo.enCours;
    this.pos(cl.x, cl.y, 0.5, this.cl.position);
    this.cl.scale.setScalar(cl.r);
    this.lueurCloche.material.opacity = actif ? 0.45 + 0.2 * Math.sin(this.T * 3) : 0;
    this.voyant.material.color.setHSL(actif ? 0.42 : 0.6, actif ? 0.8 : 0.15, actif ? 0.55 + 0.15 * Math.sin(this.T * 5) : 0.45);
  },

  // ----- Les plantes : peintes une fois sur un panneau qui se balance -----
  majPlantes(nuit) {
    const vues = new Set(), sombre = Math.max(nuit, Vie.d.eau === "abysses" ? 0.7 : 0);
    Vie.d.plantes.forEach((p, i) => {
      vues.add(p);
      let o = this.plantes.get(p);
      const cle = `${p.type}-${Math.round(p.h * 20)}-${Math.round(sombre * 5)}`;
      if (!o) { o = { mesh: new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })) }; this.plantes.set(p, o); this.scene.add(o.mesh); }
      if (o.cle !== cle) { // repeindre quand elle a poussé (ou à la tombée de la nuit)
        const c = o.c || (o.c = document.createElement("canvas")); c.width = 320; c.height = 460;
        const g = c.getContext("2d"); g.clearRect(0, 0, 320, 460);
        Plantes.dessiner(g, p, 160, 440, 1, 0, sombre, i);
        if (o.mesh.material.map) o.mesh.material.map.dispose();
        o.mesh.material.map = new THREE.CanvasTexture(c); o.mesh.material.needsUpdate = true;
        o.cle = cle;
      }
      const z = i % 2 ? 0.85 : 0.35, s = this.s(z);
      this.pos(p.x * Vie.largeur, REGLAGES.fond + (i % 2 ? -12 : 16) - 220, z, o.mesh.position);
      o.mesh.scale.set(320 * s, 460 * s, 1);
      o.mesh.rotation.z = Math.sin(this.T * 0.7 + i * 1.7) * 0.025;
    });
    for (const [p, o] of this.plantes) if (!vues.has(p)) { this.scene.remove(o.mesh); o.mesh.geometry.dispose(); if (o.mesh.material.map) o.mesh.material.map.dispose(); o.mesh.material.dispose(); this.plantes.delete(p); }
  },

  // ----- Les créatures, bâties en 3D d'après leurs gènes -----
  // La nage : la colonne ondule de côté, de plus en plus fort vers la queue (calculé par la carte graphique)
  onduler(mat, u) {
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = "uniform float uNage, uAmp, uL, uK;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  float uu = clamp(0.5 - position.x / uL, 0.0, 1.45);\n  transformed.z += sin(uNage * 1.6 - uu * uK) * uAmp * uu * uu;");
    };
    mat.customProgramCacheKey = () => "onde";
    return mat;
  },
  // Un panneau peint : le rectangle (x0..x1, y0..y1) du dessin à plat, posé tel quel en 3D (y vers le haut)
  panneau(x0, x1, y0, y1, peindre, max = 512) {
    const sc = Math.min(2.4, max / (x1 - x0), max / (y1 - y0)), c = document.createElement("canvas");
    c.width = Math.ceil((x1 - x0) * sc); c.height = Math.ceil((y1 - y0) * sc);
    const g = c.getContext("2d");
    g.setTransform(sc, 0, 0, sc, -x0 * sc, -y0 * sc); peindre(g);
    const geo = new THREE.PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, -(y0 + y1) / 2, 0);
    return { geo, tex: new THREE.CanvasTexture(c), c, g, sc, x0, y0 };
  },
  teint: (g, faible) => (l, a = 1, h = g.t, s = 72) => `hsla(${h},${faible ? s * 0.4 : s}%,${l}%,${a})`,
  hsl: (h, s, l) => new THREE.Color().setHSL(h / 360, s, l),
  plan() { if (!this._plan) { this._plan = new THREE.PlaneGeometry(1, 1); this._plan.userData.partage = true; } return this._plan; },
  // Un œil peint (il dit l'humeur, il cligne, il dort), posé sur un petit disque de chaque côté
  oeil(o) {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    o.oeil = { c, g: c.getContext("2d"), tex: new THREE.CanvasTexture(c), cle: null };
    return new THREE.MeshBasicMaterial({ map: o.oeil.tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  },
  peindreOeil(o, c, T) {
    const cle = c._dort ? "z" : `${c._humeur || ""}${Math.sin(T * 0.7) > 0.992 ? "b" : ""}`, e = o.oeil;
    if (e.cle === cle) return;
    e.cle = cle; Rendu._dort = c._dort; Rendu._humeur = c._humeur;
    e.g.clearRect(0, 0, 64, 64); Rendu.oeil(e.g, c.g, 32, 32, 24, T);
    e.tex.needsUpdate = true;
  },

  batir(c, faible) {
    const o = { g: new THREE.Group(), type: c.oeuf ? "oeuf" : c.g.legende ? "leg" : c.g.corps === 3 ? "meduse" : "poisson" };
    o.g.rotation.order = "YZX";
    this[o.type](c, o, faible);
    return o;
  },

  poisson(c, o, faible) {
    const g = c.g, R = Rendu, co = g.corps, teint = this.teint(g, faible);
    const L = 92 * g.lon * (co === 2 ? 1.35 : co === 1 ? 0.78 : 1), dos = [23, 37, 11, 23, 44][co] * g.haut;
    const W = (u) => {
      if (co === 2) return dos * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.12)), 0.5) * (1 - u * 0.55);
      if (co === 4) return dos * Math.pow(Math.sin(Math.PI * Math.pow(u * 0.96 + 0.02, 0.85)), 1.15) + 3 * (1 - u);
      return dos * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u * 0.93 + 0.035, co === 1 ? 0.86 : 0.66))), 0.8) + 2.6;
    };
    const ep = [0.45, 0.62, 0.95, 0.45, 0.3][co], plein = 0.92 - g.trans * 0.42, ventre = co === 1 ? 0.95 : 0.86;
    const u = { uNage: { value: 0 }, uAmp: { value: 0 }, uL: { value: L }, uK: { value: co === 2 ? 6 : 3.2 } };
    const lum = this.hsl(g.t, faible ? 0.3 : 0.8, 0.5).multiplyScalar(0.06 + g.lueur * 0.5);
    o.u = u; o.amp = (co === 2 ? 13 : co === 4 ? 2.5 : 6.5) * (co === 2 ? 1.1 : 1);
    // 1. Les nageoires du milieu (dos, ventre, queue) et les antennes : un seul panneau qui traverse le corps
    const N = 18, pts = Array.from({ length: N + 1 }, (_, i) => ({ x: L * (0.5 - i / N), w: W(i / N) }));
    const l = 40 * g.nag, hq = (17 + dos * 0.45) * (0.7 + g.nag * 0.3), hv = (co === 2 ? 13 : 21) * g.nag;
    const Y = Math.max(dos + hv + 40, hq * 1.7, dos + 40 * g.nag + 14);
    const fin = this.panneau(-L * 0.5 - l * 2.1 - 14, L * 0.5 + 44, -Y, Y, (ctx) => {
      R.nageoire(ctx, L * 0.1, dos * 0.4, 30 * g.nag, -0.5, teint(40, 0.5, g.t2));
      R.queue(ctx, g, pts[N].x + 2, 0, 0, teint, dos);
      ctx.fillStyle = teint(58, 0.55, g.t2);
      const a = Math.floor(N * (co === 2 ? 0.14 : 0.28)), b = Math.floor(N * (co === 2 ? 1 : 0.82));
      const voile = (signe, force) => {
        ctx.beginPath(); ctx.moveTo(pts[a].x, -signe * pts[a].w * 0.7);
        for (let i = a; i <= b; i++) { const v = (i - a) / (b - a); ctx.lineTo(pts[i].x - 7 * g.nag * v, -signe * (pts[i].w * 0.8 + hv * force * Math.pow(Math.sin(Math.PI * (0.12 + v * 0.85)), 0.7) * (0.85 + 0.15 * Math.sin(i * 2.1)))); }
        ctx.lineTo(pts[b].x, -signe * pts[b].w * 0.5); ctx.fill();
      };
      voile(1, 1); if (co !== 1) voile(-1, 0.6);
      if (co === 4) for (const s of [-1, 1]) { // les longues nageoires de la Nacrelle
        const q = pts[8], bx = q.x - 34 * g.nag, by = s * (dos + 34 * g.nag);
        ctx.beginPath(); ctx.moveTo(pts[5].x, s * dos * 0.7); ctx.quadraticCurveTo(q.x - 4, s * (dos + 12), bx, by); ctx.quadraticCurveTo(q.x - 12, s * dos * 0.9, pts[12].x, s * dos * 0.4); ctx.fill();
      }
      R.antennes(ctx, g, L * 0.36, -W(0.14) * 0.85, 0, teint);
    });
    o.g.add(new THREE.Mesh(fin.geo, this.onduler(new THREE.MeshLambertMaterial({ map: fin.tex, transparent: true, side: THREE.DoubleSide, depthWrite: false, emissive: lum.clone().multiplyScalar(0.7), emissiveMap: fin.tex }), u)));
    // 2. Le corps : des anneaux ovales de la tête à la queue, peints de côté (couleurs, motif, bouche)
    const D = dos + 12, peau = this.panneau(-L * 0.55, L * 0.55, -D, D, (ctx) => {
      const gr = ctx.createLinearGradient(0, -dos, 0, dos);
      gr.addColorStop(0, teint(70)); gr.addColorStop(0.45, teint(54)); gr.addColorStop(1, teint(78, 1, g.t2, 55));
      ctx.fillStyle = gr; ctx.fillRect(-L, -D, L * 2, D * 2);
      R.motif(ctx, g, L, dos, teint, 0);
      if (g.trans > 0.5) { // on devine l'intérieur
        ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(L * 0.5, 0); ctx.lineTo(-L * 0.5, 0); ctx.stroke();
        ctx.beginPath(); for (let i = 5; i < N - 2; i++) { ctx.moveTo(pts[i].x, -pts[i].w * 0.5); ctx.lineTo(pts[i].x - 4, pts[i].w * 0.45); } ctx.globalAlpha = 0.5; ctx.stroke(); ctx.globalAlpha = 1;
        R.lueur(ctx, g.t2, L * 0.16, dos * 0.2, 26, 0.8);
      }
      if (g.chasse > 0.75) { ctx.strokeStyle = "rgba(10,10,40,.55)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(L * 0.49, 4); ctx.lineTo(L * 0.4, 6); ctx.stroke(); ctx.fillStyle = "#fff"; for (let i = 0; i < 3; i++) { const x = L * (0.47 - i * 0.03); ctx.beginPath(); ctx.moveTo(x, 4); ctx.lineTo(x - 3, 4.4); ctx.lineTo(x - 1.5, 8); ctx.fill(); } }
      else { ctx.strokeStyle = "rgba(10,10,40,.45)"; ctx.lineWidth = 1.3; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(L * 0.485, 2); ctx.quadraticCurveTo(L * 0.455, 6, L * 0.425, 4); ctx.stroke(); }
    }, 256);
    const NC = 24, M = 16, p = [], uv = [], ix = [];
    for (let i = 0; i <= NC; i++) {
      const v = i / NC, x = L * (0.5 - v) + (i === 0 ? 4 : 0), bout = i === 0 || i === NC ? 0 : i === 1 ? 0.72 : 1, w = W(v) * bout;
      for (let j = 0; j <= M; j++) {
        const a = j / M * Math.PI * 2, cy = Math.cos(a), y = cy > 0 ? cy * w : cy * w * ventre, z = Math.sin(a) * w * ep;
        p.push(x, y, z); uv.push((x + L * 0.55) / (L * 1.1), (y + D) / (2 * D));
      }
    }
    for (let i = 0; i < NC; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + 1, cc = a + M + 1, d = cc + 1; ix.push(a, cc, b, b, cc, d); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(ix); geo.computeVertexNormals();
    const clair = plein < 0.85;
    o.g.add(new THREE.Mesh(geo, this.onduler(new THREE.MeshPhongMaterial({ map: peau.tex, emissive: lum, emissiveMap: peau.tex, shininess: 45, specular: 0x2a3a4a, transparent: clair, opacity: clair ? plein : 1 }), u)));
    peau.geo.dispose();
    // 3. Les nageoires de côté, qui battent
    const lp = 27 * g.nag, pec = this.panneau(-lp * 1.25 - 4, 10, -lp * 0.3 - 6, lp * 0.75 + 6, (ctx) => R.nageoire(ctx, 0, 0, lp, 0.5, teint(72, 0.65, g.t2)), 128);
    const matPec = new THREE.MeshLambertMaterial({ map: pec.tex, transparent: true, side: THREE.DoubleSide, depthWrite: false, emissive: lum });
    o.pec = [1, -1].map((s) => { const m = new THREE.Mesh(pec.geo, matPec); m.position.set(L * 0.12, -dos * 0.35, s * W(0.38) * ep * 0.85); m.userData.cote = s; o.g.add(m); return m; });
    // 4. Les yeux, un de chaque côté
    const matOeil = this.oeil(o), oy = W(0.16) * 0.22, oz = W(0.16) * ep * 0.97 + 0.8;
    o.r = 6.2 * g.oeil * (co === 2 ? 0.7 : 1);
    o.yeux = [1, -1].map((s) => { const m = new THREE.Mesh(this.plan(), matOeil); m.position.set(L * (co === 1 ? 0.27 : 0.34), oy, s * oz); o.g.add(m); return m; });
    // 5. Sa lueur, et la lumière de son fanal
    o.halo = this.halo(g.t, 0); o.halo.scale.setScalar(L * 2.3); o.g.add(o.halo);
    if (g.antenne === 1) { o.fanal = this.halo(g.t2, 1); o.fanal.position.set(L * 0.36 + 22, W(0.14) * 0.85 + 25, 0); o.fanal.scale.setScalar(46); o.g.add(o.fanal); }
  },

  meduse(c, o, faible) {
    const g = c.g, teint = this.teint(g, faible), plein = 0.92 - g.trans * 0.42, r = 36 * g.lon, h = 34 * g.haut;
    // La cloche, tournée autour de son axe ; le motif court tout autour
    const P = [];
    for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; P.push(new THREE.Vector2(Math.sin(a) * r * 1.02 + 0.01, Math.cos(a) * h * 1.12 - 6)); }
    P.push(new THREE.Vector2(r * 0.9, -11));
    const peau = this.texture(256, 128, (ctx) => {
      const gr = ctx.createLinearGradient(0, 128, 0, 0);
      gr.addColorStop(0, teint(90)); gr.addColorStop(0.5, teint(64)); gr.addColorStop(1, teint(52, 1, g.t2));
      ctx.fillStyle = gr; ctx.fillRect(0, 0, 256, 128);
      for (const x of [64, 192]) { ctx.save(); ctx.translate(x, 70); Rendu.motif(ctx, g, 150, 40, teint, 0); ctx.restore(); }
    });
    const lum = this.hsl(g.t2, faible ? 0.3 : 0.8, 0.5).multiplyScalar(0.12 + g.lueur * 0.5);
    o.cloche = new THREE.Mesh(new THREE.LatheGeometry(P, 28), new THREE.MeshPhongMaterial({ map: peau, emissive: lum, emissiveMap: peau, transparent: true, opacity: plein * 0.88, side: THREE.DoubleSide, depthWrite: false, shininess: 90, specular: 0x557788 }));
    o.g.add(o.cloche);
    o.coeur = this.halo(g.t2, 0); o.coeur.position.y = h * 0.35; o.g.add(o.coeur);
    // Les tentacules : des rubans qui ondulent
    const n = [6, 8, 4, 5, 9][g.queue], geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 22 * 3), 3));
    const col = [], ix = [];
    for (let i = 0; i < n; i++) {
      const cl = this.hsl(i % 2 ? g.t : g.t2, faible ? 0.3 : 0.72, 0.72);
      for (let k = 0; k < 22; k++) col.push(cl.r, cl.g, cl.b);
      for (let k = 0; k < 10; k++) { const a = i * 22 + k * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(ix);
    o.tent = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
    o.tent.frustumCulled = false; o.n = n; o.rm = r;
    o.g.add(o.tent);
    const matOeil = this.oeil(o);
    o.r = 5 * g.oeil;
    o.yeux = [0.12, 0.56].map((k) => { const m = new THREE.Mesh(this.plan(), matOeil); m.userData.k = k; o.g.add(m); return m; });
    o.halo = this.halo(g.t, 0); o.halo.scale.setScalar(92 * g.lon * 2.3); o.g.add(o.halo);
  },

  // Les légendaires gardent leur dessin, repeint sur un panneau
  leg(c, o) {
    o.p = this.panneau(-200, 200, -150, 150, () => {}, 480);
    o.g.add(new THREE.Mesh(o.p.geo, new THREE.MeshBasicMaterial({ map: o.p.tex, transparent: true, depthWrite: false, side: THREE.DoubleSide })));
    o.tour = 0;
  },

  oeuf(c, o) {
    const g = c.g;
    if (!this._sphere) { this._sphere = new THREE.SphereGeometry(1, 20, 14); this._sphere.userData.partage = true; }
    o.corps = new THREE.Mesh(this._sphere, new THREE.MeshPhongMaterial({ color: this.hsl(g.t, 0.75, 0.72), emissive: this.hsl(g.t2, 0.7, 0.28), transparent: true, opacity: 0.86, shininess: 100, specular: 0xffffff }));
    o.ombre = new THREE.Mesh(this._sphere, new THREE.MeshBasicMaterial({ color: this.hsl(g.t2, 0.7, 0.2), transparent: true, opacity: 0.4, depthWrite: false }));
    o.corps.add(o.ombre);
    o.halo = this.halo(g.t, 0); o.g.add(o.corps, o.halo);
    if (g.legende) { o.lumiere = this.halo(46, 0); o.g.add(o.lumiere); }
  },

  jeter(o) {
    this.scene.remove(o.g);
    o.g.traverse((m) => {
      if (m.isSprite) { m.material.dispose(); return; }
      if (m.geometry && !m.geometry.userData.partage) m.geometry.dispose();
      if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); }
    });
  },

  majBetes(nuit, centre) {
    const vues = new Set();
    for (const c of Vie.d.creatures) {
      vues.add(c);
      let o = this.betes.get(c);
      // faible : deux seuils, pour ne pas la rebâtir sans cesse quand sa santé hésite ; les légendaires n'en changent pas
      const faible = o && o.faible ? c.sante < 0.65 : c.sante < 0.55, cle = `${c.oeuf ? 1 : 0}${faible && !c.g.legende ? 1 : 0}`, visible = Math.abs(c.y - centre) < 820;
      if (o && o.cle !== cle) { this.jeter(o); this.betes.delete(c); o = null; }
      if (!o) { if (!visible) continue; o = this.batir(c, faible); o.cle = cle; o.faible = faible; this.betes.set(c, o); this.scene.add(o.g); }
      o.g.visible = visible;
      if (visible) this.placerBete(c, o, nuit, faible);
    }
    for (const [c, o] of this.betes) if (!vues.has(c)) { this.jeter(o); this.betes.delete(c); }
  },

  placerBete(c, o, nuit, faible) {
    const T = this.T + (c._ph || 0), g = c.g, s = Vie.taille(c);
    this.pos(c.x, c.y, c.z, o.g.position);
    if (o.type === "oeuf") {
      const pret = borne(c.age / REGLAGES.eclosion, 0, 1), r = 15 * (0.75 + 0.25 * pret);
      o.corps.scale.set(r * 0.86, r * 1.08, r * 0.86);
      o.g.rotation.z = Math.sin(T * (3 + pret * 9)) * 0.06 * (0.3 + pret);
      o.ombre.scale.set(0.4 * (0.4 + pret * 0.6), 0.26, 0.5); o.ombre.position.set(Math.sin(T * 1.7) * 0.2, -0.12, 0); o.ombre.material.opacity = 0.2 + pret * 0.4;
      o.halo.scale.setScalar(r * 7); o.halo.material.opacity = 0.35 + 0.25 * Math.sin(T * 2) + pret * 0.2;
      if (o.lumiere) { o.lumiere.scale.setScalar(r * 14); o.lumiere.material.opacity = 0.6 + 0.3 * Math.sin(T * 2.6); }
      return;
    }
    const v = Math.hypot(c._vx, c._vy), bebe = c.age < REGLAGES.adulte ? 1 - c.age / REGLAGES.adulte : 0;
    let sx = s, sy = s;
    if (c._miam > 0) { const m = Math.sin(Math.PI * (1 - c._miam / 0.45)); sx *= 1 - 0.08 * m; sy *= 1 + 0.22 * m; } // elle avale
    const pente = Math.atan2(c._vy, Math.abs(c._vx) + 22) * 0.6;
    if (o.halo) o.halo.material.opacity = Math.min(1, (0.08 + g.lueur * 0.4) * (faible ? 0.4 : 1) * (1 + nuit * 0.7));
    if (o.type === "leg") {
      const vue = Math.abs(c._vue) < 0.2 ? 0.2 * Math.sign(c._vue || 1) : c._vue;
      o.g.scale.set(sx * vue, sy, s); o.g.rotation.set(0, 0, -Math.sign(vue) * pente);
      if ((o.tour = (o.tour + 1) % 2) === 0) { // repeinte une image sur deux
        const P = o.p, ctx = P.g;
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, P.c.width, P.c.height);
        ctx.setTransform(P.sc, 0, 0, P.sc, -P.x0 * P.sc, -P.y0 * P.sc);
        Rendu._dort = c._dort; Rendu._humeur = c._humeur;
        Legendes.dessiner(ctx, g, c._nage, T, { dort: c._dort, humeur: c._humeur, faible, v, bebe });
        P.tex.needsUpdate = true;
      }
      return;
    }
    this.peindreOeil(o, c, T);
    const r = o.r * (1 + bebe * 0.5) * 64 / 24;
    if (o.type === "meduse") {
      const p = Math.sin(c._nage * 0.7), vue = borne(c._vue, -1, 1);
      o.g.scale.set(sx, sy, s); o.g.rotation.set(0, 0, -c._vx * 0.004);
      o.cloche.scale.set(1 - p * 0.09, 1 + p * 0.12, 1 - p * 0.09);
      o.coeur.scale.setScalar(o.rm * 2.6); o.coeur.material.opacity = Math.min(1, 0.4 + g.lueur * 0.4 + 0.15 * p);
      for (const m of o.yeux) { const k = m.userData.k, x = o.rm * k * vue; m.position.set(x, 2, Math.sqrt(Math.max(0, o.rm * o.rm - x * x)) + 1.5); m.scale.setScalar(r * (k > 0.3 ? 0.92 : 1)); }
      // les rubans des tentacules
      const a = o.tent.geometry.attributes.position.array, long = 62 * g.nag * (g.queue === 3 ? 1.6 : 1), lg = g.queue === 2 ? 6 : g.queue === 1 || g.queue === 4 ? 3.6 : 2;
      let n = 0;
      for (let i = 0; i < o.n; i++) {
        const ang = (i + 0.5) / o.n * Math.PI * 2, cx = Math.cos(ang) * o.rm * 0.72, cz = Math.sin(ang) * o.rm * 0.6, l = long * (0.75 + 0.25 * Math.sin(i * 2.1));
        for (let k = 0; k <= 10; k++) {
          const t = k / 10, x = cx * (1 - t * 0.25) + Math.sin(T * 1.5 + t * 4 + i) * 8 * t, y = -6 - t * l * (1 + p * 0.06), w = lg * (1 - t * 0.6) / 2, z = cz * (1 - t * 0.25);
          a[n++] = x - w; a[n++] = y; a[n++] = z;
          a[n++] = x + w; a[n++] = y; a[n++] = z;
        }
      }
      o.tent.geometry.attributes.position.needsUpdate = true;
      return;
    }
    // Un poisson : il se tourne vers nous quand il fait demi-tour, et penche le nez quand il monte ou descend
    o.g.scale.set(sx, sy, s);
    o.g.rotation.set(0, -Math.acos(borne(c._vue, -1, 1)), -pente);
    o.u.uNage.value = c._nage; o.u.uAmp.value = o.amp * (0.55 + Math.min(1, (v || 20) / 60) * 0.5);
    const bat = Math.sin(c._nage * 1.6 - 3.6);
    for (const m of o.pec) m.rotation.y = m.userData.cote * (0.35 + 0.3 * bat);
    for (const m of o.yeux) m.scale.setScalar(r);
    if (o.fanal) o.fanal.material.opacity = 0.85 + 0.15 * Math.sin(T * 3);
  },

  // ----- Une image -----
  dessiner(dt, choisie) {
    this.T += dt;
    if (this.largeurDecor !== Vie.largeur) this.batirDecor();
    const R = Rendu, nuit = R.nuit, cam = R.cam;
    // La caméra : face au bac ; elle penche un peu vers le doigt, et s'approche de la créature choisie
    const cible = choisie && Vie.d.creatures.includes(choisie) ? choisie : null;
    if (cible) this.derniere = cible;
    this.zoom += ((cible ? 1 : 0) - this.zoom) * Math.min(1, dt * 2.2);
    if (this.zoom < 0.002 && !cible) this.derniere = null;
    const k = Math.min(1, dt * 2.5);
    this.regard.x += (this.vise.x - this.regard.x) * k; this.regard.y += (this.vise.y - this.regard.y) * k;
    const ox = this.regard.x * 70, oy = -this.regard.y * 50;
    // En gros plan, la créature se met à côté de sa fiche (à gauche sur grand écran, en haut sur téléphone)
    // (plus elle est petite, plus on s'approche ; sur un écran étroit, on recule un peu)
    const z = this.zoom, d = this.derniere, cx = d ? this.pos(d.x, d.y, d.z) : null, pres = d ? Math.max(190, 440 * Vie.taille(d) + 40) * Math.max(1, 0.8 / this.camera.aspect) : DIST, vh = 0.728 * pres;
    const dx = innerWidth > 640 ? vh * this.camera.aspect * 0.16 : 0, dy = innerWidth > 640 ? 0 : -vh * 0.2;
    const yc = -(cam + 500), zc = DIST;
    const tx = cx ? (cx.x + dx) * z : 0, ty = cx ? yc + (cx.y + dy - yc) * z : yc;
    const dz = cx ? zc + (cx.z + pres - zc) * z : zc;
    this.camera.position.set(tx + ox * (1 - z * 0.6), ty + oy * (1 - z * 0.6), dz);
    this.camera.lookAt(tx, ty, cx ? cx.z * z : 0);
    this.camera.updateMatrixWorld();
    this.centre = -ty; // la profondeur vraiment regardée (en gros plan, celle de la créature)
    // L'eau autour : sa couleur, le brouillard et la lumière suivent la profondeur regardée
    const haut = this.centre - 500, eau = R.eau(this.centre).map((v) => v / 255), fond = new THREE.Color(eau[0], eau[1], eau[2]);
    this.scene.background = fond; this.scene.fog.color.copy(fond);
    const clair = haut <= 900 ? 1 : Math.max(0.18, 1 - (haut - 900) / 1300);
    this.ciel.intensity = (0.55 + 0.75 * clair) * (1 - nuit * 0.55);
    this.soleil.intensity = 0.95 * clair * (1 - nuit * 0.6);
    this.matSable.color.setRGB(...R.pal.sable.map((v) => Math.min(1, v / 200)));
    for (const s of this.groupeDecor.children) if (s.isSprite) s.material.opacity = 0.5 + 0.3 * Math.sin(this.T * 1.3 + s.userData.ph);
    this.majCloche();
    this.cl.visible = Math.abs(this.cl.position.y - ty) < 1300;
    this.majPlantes(nuit);
    this.majNourriture();
    this.majBetes(nuit, -ty);
    this.rendu.render(this.scene, this.camera);
  },
};

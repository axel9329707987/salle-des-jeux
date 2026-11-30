// =====================================================================
//  MONDE — l'île (terrain, arbres, rochers, maisons) et les collisions
//  Repère : le sol est le plan (x, z), y est la hauteur. 1 unité ≈ 1 mètre.
// =====================================================================

const Monde = {
  obstacles: [],     // cercles qui bloquent tout : troncs, rochers { x, z, r }
  murs: [],          // rectangles qui bloquent tout : murs des maisons { x1, z1, x2, z2 }
  maisons: [],       // { x, z, w, d, toit }
  grille: new Map(), // découpage en cases de 8 m pour aller vite
  TAILLE_CASE: 8,
  formeIle: null,    // paramètres du contour de l'île

  // Rayon de l'île dans une direction (le contour ondule)
  rayonIle(angle) {
    const f = this.formeIle;
    return 82 + 7 * Math.sin(3 * angle + f[0]) + 4 * Math.sin(5 * angle + f[1]) + 2.5 * Math.sin(9 * angle + f[2]);
  },
  dansIle(x, z, marge = 0) { return Math.hypot(x, z) < this.rayonIle(Math.atan2(z, x)) - marge; },

  // Un point au hasard sur l'île, loin des obstacles
  pointLibre(margeBord = 8, rayon = 1.5, maxR = 999) {
    for (let essai = 0; essai < 200; essai++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * Math.min(maxR, 85);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (this.dansIle(x, z, margeBord) && this.estLibre(x, z, rayon)) return { x, z };
    }
    return { x: 0, z: 0 };
  },
  estLibre(x, z, r) {
    for (const o of this.proches(x, z)) {
      if (o.r !== undefined) { if (distance(x, z, o.x, o.z) < r + o.r) return false; }
      else if (x > o.x1 - r && x < o.x2 + r && z > o.z1 - r && z < o.z2 + r) return false;
    }
    for (const m of this.maisons) if (Math.abs(x - m.x) < m.w / 2 + r + 0.5 && Math.abs(z - m.z) < m.d / 2 + r + 0.5) return false;
    return true;
  },

  // ---------- Grille ----------
  cle(i, j) { return i * 1000 + j; },
  ajouterGrille(o, x1, z1, x2, z2) {
    const T = this.TAILLE_CASE;
    for (let i = Math.floor(x1 / T); i <= Math.floor(x2 / T); i++)
      for (let j = Math.floor(z1 / T); j <= Math.floor(z2 / T); j++) {
        const k = this.cle(i, j);
        if (!this.grille.has(k)) this.grille.set(k, []);
        this.grille.get(k).push(o);
      }
  },
  proches(x, z, rayon = 2) {
    const T = this.TAILLE_CASE, res = new Set();
    for (let i = Math.floor((x - rayon) / T); i <= Math.floor((x + rayon) / T); i++)
      for (let j = Math.floor((z - rayon) / T); j <= Math.floor((z + rayon) / T); j++) {
        const l = this.grille.get(this.cle(i, j));
        if (l) for (const o of l) res.add(o);
      }
    return res;
  },
  ajouterCercle(x, z, r) { const o = { x, z, r }; this.obstacles.push(o); this.ajouterGrille(o, x - r, z - r, x + r, z + r); return o; },
  ajouterMur(x1, z1, x2, z2) { const o = { x1: Math.min(x1, x2), z1: Math.min(z1, z2), x2: Math.max(x1, x2), z2: Math.max(z1, z2) }; this.murs.push(o); this.ajouterGrille(o, o.x1, o.z1, o.x2, o.z2); return o; },

  // ---------- Déplacement avec collisions ----------
  // Renvoie la nouvelle position après avoir "glissé" contre les obstacles
  deplacer(x, z, dx, dz, r = RAYON_PERSO) {
    let nx = x + dx, nz = z + dz;
    for (let passe = 0; passe < 2; passe++) {
      for (const o of this.proches(nx, nz, r + 1)) {
        if (o.r !== undefined) {
          const d = distance(nx, nz, o.x, o.z), min = r + o.r;
          if (d < min && d > 0.0001) { nx = o.x + ((nx - o.x) / d) * min; nz = o.z + ((nz - o.z) / d) * min; }
        } else {
          const cx = limiter(nx, o.x1, o.x2), cz = limiter(nz, o.z1, o.z2);
          const d = distance(nx, nz, cx, cz);
          if (d < r) {
            if (d > 0.0001) { nx = cx + ((nx - cx) / d) * r; nz = cz + ((nz - cz) / d) * r; }
            else { // à l'intérieur du mur : on sort par le côté le plus proche
              const sorties = [[o.x1 - r, nz, nx - o.x1], [o.x2 + r, nz, o.x2 - nx], [nx, o.z1 - r, nz - o.z1], [nx, o.z2 + r, o.z2 - nz]];
              sorties.sort((a, b) => a[2] - b[2]);
              [nx, nz] = sorties[0];
            }
          }
        }
      }
      // On ne peut pas aller dans l'eau profonde
      const a = Math.atan2(nz, nx), rMax = this.rayonIle(a) + 3, dist = Math.hypot(nx, nz);
      if (dist > rMax) { nx = Math.cos(a) * rMax; nz = Math.sin(a) * rMax; }
    }
    return { x: nx, z: nz };
  },

  // ---------- Tirs : le segment touche-t-il un obstacle ? ----------
  // Renvoie la fraction t (0 → 1) du premier obstacle touché, ou null
  segmentTouche(x0, z0, x1, z1) {
    const dx = x1 - x0, dz = z1 - z0;
    const rayon = Math.hypot(dx, dz) / 2 + 1;
    let meilleur = null;
    for (const o of this.proches((x0 + x1) / 2, (z0 + z1) / 2, rayon)) {
      const t = o.r !== undefined ? tCercle(x0, z0, dx, dz, o.x, o.z, o.r) : tRectangle(x0, z0, dx, dz, o);
      if (t !== null && (meilleur === null || t < meilleur)) meilleur = t;
    }
    return meilleur;
  },
  ligneDeVue(ax, az, bx, bz) { return this.segmentTouche(ax, az, bx, bz) === null; },

  // ---------- Construction de l'île en 3D ----------
  generer(scene) {
    this.formeIle = [Math.random() * 6, Math.random() * 6, Math.random() * 6];
    this.obstacles = []; this.murs = []; this.maisons = []; this.grille = new Map();

    // Mer
    const mer = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshStandardMaterial({ color: 0x1c7fd6, roughness: 0.25, metalness: 0.1 }));
    mer.rotation.x = -Math.PI / 2; mer.position.y = -0.6;
    scene.add(mer);
    this.mer = mer;
    // Eau peu profonde, plage, herbe : trois contours de plus en plus petits
    const contour = (marge, y, materiau) => {
      const s = new THREE.Shape();
      for (let i = 0; i <= 160; i++) {
        const a = (i / 160) * Math.PI * 2, r = this.rayonIle(a) + marge;
        const px = Math.cos(a) * r, pz = Math.sin(a) * r;
        i === 0 ? s.moveTo(px, -pz) : s.lineTo(px, -pz); // -z : la forme est tournée vers le sol ensuite
      }
      const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 4), materiau);
      m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true;
      scene.add(m);
      return m;
    };
    contour(16, -0.45, new THREE.MeshStandardMaterial({ color: 0x3fc8d8, roughness: 0.3, transparent: true, opacity: 0.85 }));
    contour(5, -0.15, new THREE.MeshStandardMaterial({ color: 0xe9d39a, roughness: 1 }));
    const herbe = contour(0, 0, new THREE.MeshStandardMaterial({ map: textureHerbe(), roughness: 1 }));
    herbe.geometry.attributes.uv.array.forEach((v, i, t) => (t[i] = v / 12)); // répète la texture
    herbe.geometry.attributes.uv.needsUpdate = true;

    // Maisons
    for (let essai = 0; essai < 400 && this.maisons.length < 13; essai++) {
      const a = Math.random() * Math.PI * 2, r = 12 + Math.sqrt(Math.random()) * 55;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!this.dansIle(x, z, 14)) continue;
      if (this.maisons.some((m) => distance(x, z, m.x, m.z) < 20)) continue;
      this.construireMaison(scene, x, z, choisir([[11, 9], [9, 9], [13, 8]]));
    }

    // Arbres et rochers (InstancedMesh = on dessine des centaines d'objets d'un coup)
    const nbArbres = 170, nbRochers = 70;
    const troncs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.4, 2.2, 6), new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 1 }), nbArbres);
    const feuilles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.9, 0), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), nbArbres);
    const rochers = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: 0.95, flatShading: true }), nbRochers);
    const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), coul = new THREE.Color();
    const verts = [0x3f8f3a, 0x2f7a35, 0x56a83c, 0x6b9e2f, 0x2e6b4a];
    let nA = 0, nR = 0;
    for (let essai = 0; essai < 3000 && (nA < nbArbres || nR < nbRochers); essai++) {
      const rocher = nR < nbRochers && (nA >= nbArbres || Math.random() < 0.3);
      const echelle = rocher ? hasard(0.8, 1.7) : hasard(0.8, 1.35);
      const p = this.pointLibre(4, rocher ? echelle + 1.5 : 2.5);
      if (!this.estLibre(p.x, p.z, rocher ? echelle + 1.5 : 2.5)) continue;
      if (rocher) {
        e.set(Math.random(), Math.random() * 6, Math.random()); q.setFromEuler(e);
        mat.compose(new THREE.Vector3(p.x, echelle * 0.45, p.z), q, new THREE.Vector3(echelle, echelle * 0.75, echelle));
        rochers.setMatrixAt(nR++, mat);
        this.ajouterCercle(p.x, p.z, echelle * 0.95);
      } else {
        q.identity();
        mat.compose(new THREE.Vector3(p.x, 1.1 * echelle, p.z), q, new THREE.Vector3(echelle, echelle, echelle));
        troncs.setMatrixAt(nA, mat);
        e.set(0, Math.random() * 6, 0); q.setFromEuler(e);
        mat.compose(new THREE.Vector3(p.x, 3.2 * echelle, p.z), q, new THREE.Vector3(echelle, echelle * hasard(1.0, 1.4), echelle));
        feuilles.setMatrixAt(nA, mat);
        feuilles.setColorAt(nA, coul.setHex(choisir(verts)));
        nA++;
        this.ajouterCercle(p.x, p.z, 0.55 * echelle);
      }
    }
    troncs.count = feuilles.count = nA; rochers.count = nR;
    for (const m of [troncs, feuilles, rochers]) { m.castShadow = true; m.receiveShadow = true; scene.add(m); }
    this.feuilles = feuilles;
  },

  construireMaison(scene, x, z, [w, d]) {
    const ep = 0.45, h = 3.2, porte = 2.8;
    const couleurMur = choisir([0xf2e6d0, 0xe8d4b8, 0xd9e6f2, 0xf2d9d9, 0xe0f2d9]);
    const matMur = new THREE.MeshStandardMaterial({ color: couleurMur, roughness: 0.9 });
    const cotePorte = entier(0, 3); // 0 nord, 1 sud, 2 ouest, 3 est
    const deuxiemePorte = (cotePorte + 2) % 4; // une porte de chaque côté, pour ne pas être piégé
    const groupe = new THREE.Group();
    const mur = (x1, z1, x2, z2) => {
      this.ajouterMur(x1, z1, x2, z2);
      const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x2 - x1), h, Math.abs(z2 - z1)), matMur);
      m.position.set((x1 + x2) / 2, h / 2, (z1 + z2) / 2);
      m.castShadow = m.receiveShadow = true;
      groupe.add(m);
    };
    const x1 = x - w / 2, x2 = x + w / 2, z1 = z - d / 2, z2 = z + d / 2;
    // Chaque côté : un mur plein, ou deux morceaux autour d'une porte
    const cote = (i, ax, az, bx, bz, horizontal) => {
      if (i !== cotePorte && i !== deuxiemePorte) { mur(ax, az, bx, bz); return; }
      if (horizontal) { const m = (ax + bx) / 2; mur(ax, az, m - porte / 2, bz); mur(m + porte / 2, az, bx, bz); }
      else { const m = (az + bz) / 2; mur(ax, az, bx, m - porte / 2); mur(ax, m + porte / 2, bx, bz); }
    };
    cote(0, x1, z1 - ep / 2, x2, z1 + ep / 2, true);
    cote(1, x1, z2 - ep / 2, x2, z2 + ep / 2, true);
    cote(2, x1 - ep / 2, z1, x1 + ep / 2, z2, false);
    cote(3, x2 - ep / 2, z1, x2 + ep / 2, z2, false);
    // Plancher
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: 0xa0723f, roughness: 0.8 }));
    sol.rotation.x = -Math.PI / 2; sol.position.set(x, 0.02, z); sol.receiveShadow = true;
    groupe.add(sol);
    // Toit (il devient transparent quand tu entres)
    const toit = new THREE.Mesh(new THREE.BoxGeometry(w + 1, 0.5, d + 1),
      new THREE.MeshStandardMaterial({ color: choisir([0xb5452f, 0x3f6fb5, 0x4a8a4a, 0x8a5a3f, 0x5a4a6a]), roughness: 0.8, transparent: true }));
    toit.position.set(x, h + 0.25, z); toit.castShadow = true;
    groupe.add(toit);
    scene.add(groupe);
    this.maisons.push({ x, z, w, d, toit });
  },

  // Les toits deviennent transparents quand le joueur est dedans
  majToits(px, pz) {
    for (const m of this.maisons) {
      const dedans = Math.abs(px - m.x) < m.w / 2 + 0.5 && Math.abs(pz - m.z) < m.d / 2 + 0.5;
      const cible = dedans ? 0.08 : 1;
      m.toit.material.opacity += (cible - m.toit.material.opacity) * 0.15;
      m.toit.visible = m.toit.material.opacity > 0.1;
    }
  },

  // Points où l'on pose du butin au début : 3 par maison (plus rare) + plein dehors
  pointsDeButin() {
    const points = [];
    for (const m of this.maisons)
      for (let i = 0; i < 3; i++) points.push({ x: m.x + hasard(-m.w / 2 + 1.5, m.w / 2 - 1.5), z: m.z + hasard(-m.d / 2 + 1.5, m.d / 2 - 1.5), bonus: 1.2 });
    for (let i = 0; i < 55; i++) { const p = this.pointLibre(6, 1.2); points.push({ ...p, bonus: 0 }); }
    return points;
  },
};

// Intersection segment / cercle : renvoie t entre 0 et 1, ou null
function tCercle(x0, z0, dx, dz, cx, cz, r) {
  const fx = x0 - cx, fz = z0 - cz;
  const a = dx * dx + dz * dz, b = 2 * (fx * dx + fz * dz), c = fx * fx + fz * fz - r * r;
  if (c < 0) return 0; // on part de l'intérieur
  const disc = b * b - 4 * a * c;
  if (disc < 0 || a === 0) return null;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  return t >= 0 && t <= 1 ? t : null;
}
// Intersection segment / rectangle (méthode des "dalles")
function tRectangle(x0, z0, dx, dz, o) {
  let tmin = 0, tmax = 1;
  for (const [p, d, a, b] of [[x0, dx, o.x1, o.x2], [z0, dz, o.z1, o.z2]]) {
    if (Math.abs(d) < 1e-9) { if (p < a || p > b) return null; continue; }
    let t1 = (a - p) / d, t2 = (b - p) / d;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }
  return tmin;
}

function textureHerbe() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#5fa83f"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = choisir(["#4f9a35", "#6db84a", "#58a23a", "#79c255", "#4a8f30"]);
    g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 4 + Math.random() * 6);
  }
  for (let i = 0; i < 30; i++) { // petites fleurs
    g.fillStyle = choisir(["#fff6a8", "#ffffff", "#ff9ecf"]);
    g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, 2, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.encoding = THREE.sRGBEncoding;
  return t;
}

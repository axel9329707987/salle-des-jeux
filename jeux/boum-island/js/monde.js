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
    this.nuages = [];

    scene.add(Style3D.ciel());

    // Sol : une grande grille colorée point par point (herbe variée, plage, fond marin)
    const sol = new THREE.PlaneGeometry(250, 250, 170, 170);
    sol.rotateX(-Math.PI / 2);
    const pos = sol.attributes.position, couleurs = new Float32Array(pos.count * 3);
    const c = new THREE.Color(), herbeClair = new THREE.Color(0x7ccf4f), herbeFonce = new THREE.Color(0x3f9a3c),
      herbeJaune = new THREE.Color(0xa8cf55), sable = new THREE.Color(0xf2dca2), sableMouille = new THREE.Color(0xd6b97c), fond = new THREE.Color(0xc9b27a);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const d = Math.hypot(x, z) - this.rayonIle(Math.atan2(z, x)); // distance à la côte
      let y = 0;
      if (d > -1) y = -Math.min(1, (d + 1) / 5) * 0.25;          // la plage descend doucement
      if (d > 4) y = -0.25 - Math.min(3.5, (d - 4) * 0.28);        // puis le fond marin
      pos.setY(i, y);
      const n = bruit2D(x * 0.05, z * 0.05), n2 = bruit2D(x * 0.18 + 40, z * 0.18);
      c.copy(herbeFonce).lerp(herbeClair, n * 0.85 + n2 * 0.15);
      if (n2 > 0.72) c.lerp(herbeJaune, (n2 - 0.72) * 2.2);
      if (d > -3.5) c.lerp(sable, Math.min(1, (d + 3.5) / 2));      // bord d'herbe → sable
      if (d > 2.5) c.copy(sable).lerp(sableMouille, Math.min(1, (d - 2.5) / 2));
      if (d > 5) c.copy(sableMouille).lerp(fond, Math.min(1, (d - 5) / 6));
      couleurs.set([c.r, c.g, c.b], i * 3);
    }
    sol.setAttribute("color", new THREE.BufferAttribute(couleurs, 3));
    sol.computeVertexNormals();
    const solMesh = new THREE.Mesh(sol, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    solMesh.receiveShadow = true;
    scene.add(solMesh);

    // Mer (shader : couleur selon la profondeur + écume)
    const mer = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), Style3D.eau(this.formeIle));
    mer.rotation.x = -Math.PI / 2; mer.position.y = -0.18;
    mer.renderOrder = 1;
    scene.add(mer);
    this.mer = mer;

    // Maisons
    for (let essai = 0; essai < 400 && this.maisons.length < 13; essai++) {
      const a = Math.random() * Math.PI * 2, r = 12 + Math.sqrt(Math.random()) * 55;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!this.dansIle(x, z, 14)) continue;
      if (this.maisons.some((m) => distance(x, z, m.x, m.z) < 20)) continue;
      this.construireMaison(scene, x, z, choisir([[11, 9], [9, 9], [13, 8]]));
    }

    this.genererVegetation(scene);
    this.genererNuages(scene);
  },

  // Arbres (3 espèces), rochers, touffes d'herbe et fleurs
  genererVegetation(scene) {
    const N = { feuillu: 95, sapin: 55, palmier: 28, rocher: 60 };
    const inst = (geo, mat, n, ombre = true) => {
      const m = new THREE.InstancedMesh(geo, mat, n);
      m.count = 0; m.castShadow = ombre; m.receiveShadow = true;
      scene.add(m);
      return m;
    };
    const trav = (couleur, extra) => Style3D.traversable(Style3D.toon(couleur, extra));
    const tronc = inst(new THREE.CylinderGeometry(0.22, 0.34, 1, 7), trav(0x7a4a26), N.feuillu + N.sapin);
    const boule = inst(new THREE.IcosahedronGeometry(1.6, 1), trav(0xffffff, { flatShading: true }), N.feuillu * 2);
    const cone = inst(new THREE.ConeGeometry(1.5, 2.2, 7), trav(0xffffff, { flatShading: true }), N.sapin * 3);
    const troncPalmier = inst(new THREE.CylinderGeometry(0.16, 0.26, 1, 6), trav(0x9a6a3a), N.palmier);
    const palme = inst(new THREE.BoxGeometry(2.4, 0.06, 0.55), trav(0xffffff, { side: THREE.DoubleSide }), N.palmier * 6);
    const rochers = inst(new THREE.DodecahedronGeometry(1, 0), Style3D.toon(0xffffff, { flatShading: true }), N.rocher);

    const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), coul = new THREE.Color();
    const poser = (im, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, couleur = null) => {
      e.set(rx, ry, rz, "YXZ"); q.setFromEuler(e);
      mat.compose(v.set(x, y, z), q, s.set(sx, sy, sz));
      im.setMatrixAt(im.count, mat);
      if (couleur !== null) im.setColorAt(im.count, coul.setHex(couleur));
      im.count++;
    };
    const vertsFeuillu = [0x4caf3e, 0x3d9a3a, 0x5fbf45, 0x7cbf3a, 0x2f8a4a];
    const vertsSapin = [0x2f7a4a, 0x2a6e45, 0x3a8a52];
    const vertsPalme = [0x5fbf45, 0x4caf3e, 0x7ccf4f];
    const gris = [0x9aa0a8, 0x8a9096, 0xa8a39a, 0x7f868e];

    let restant = { ...N };
    for (let essai = 0; essai < 4000 && (restant.feuillu + restant.sapin + restant.palmier + restant.rocher) > 0; essai++) {
      // Palmiers près de la plage, le reste à l'intérieur
      const surPlage = restant.palmier > 0 && Math.random() < 0.25;
      const p = surPlage ? this.pointPlage() : this.pointLibre(5, 2.5);
      if (!p) continue;
      const bordD = this.rayonIle(Math.atan2(p.z, p.x)) - Math.hypot(p.x, p.z);
      let espece;
      if (surPlage) espece = "palmier";
      else if (restant.rocher > 0 && Math.random() < 0.28) espece = "rocher";
      else espece = restant.sapin > 0 && (restant.feuillu === 0 || Math.random() < 0.35) ? "sapin" : restant.feuillu > 0 ? "feuillu" : restant.rocher > 0 ? "rocher" : null;
      if (!espece || restant[espece] <= 0) continue;
      if (espece !== "palmier" && bordD < 6) continue;
      const k = espece === "rocher" ? hasard(0.7, 1.6) : hasard(0.85, 1.3);
      const place = espece === "rocher" ? k + 1.2 : 2.2;
      if (!this.estLibre(p.x, p.z, place)) continue;
      restant[espece]--;
      const ry = Math.random() * 6;
      if (espece === "rocher") {
        poser(rochers, p.x, k * 0.4, p.z, k, k * hasard(0.55, 0.85), k * hasard(0.9, 1.2), Math.random(), ry, Math.random(), choisir(gris));
        this.ajouterCercle(p.x, p.z, k * 0.95);
      } else if (espece === "feuillu") {
        poser(tronc, p.x, 1.2 * k, p.z, k, 2.4 * k, k);
        const vert = choisir(vertsFeuillu);
        poser(boule, p.x, 3.4 * k, p.z, k * 1.15, k, k * 1.15, 0, ry, 0, vert);
        poser(boule, p.x + Math.cos(ry) * 0.7 * k, 4.3 * k, p.z + Math.sin(ry) * 0.7 * k, k * 0.7, k * 0.65, k * 0.7, 0, ry, 0, new THREE.Color(vert).offsetHSL(0, 0, 0.06).getHex());
        this.ajouterCercle(p.x, p.z, 0.5 * k);
      } else if (espece === "sapin") {
        poser(tronc, p.x, 0.8 * k, p.z, k, 1.6 * k, k);
        const vert = choisir(vertsSapin);
        [[2.2, 1.0], [3.4, 0.78], [4.5, 0.55]].forEach(([y, t]) => poser(cone, p.x, y * k, p.z, t * k, t * k * 1.05, t * k, 0, ry, 0, vert));
        this.ajouterCercle(p.x, p.z, 0.45 * k);
      } else {
        // Palmier : un tronc penché vers la mer + 6 palmes qui retombent
        const vers = Math.atan2(p.z, p.x), pente = hasard(0.15, 0.32), h = 4.6 * k;
        poser(troncPalmier, p.x + Math.cos(vers) * Math.sin(pente) * h / 2, h / 2, p.z + Math.sin(vers) * Math.sin(pente) * h / 2,
          1, h, 1, 0, -vers, -pente);
        const hx = p.x + Math.cos(vers) * Math.sin(pente) * h, hz = p.z + Math.sin(vers) * Math.sin(pente) * h;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + ry;
          poser(palme, hx + Math.cos(a) * 1.1, h * Math.cos(pente) - 0.25, hz + Math.sin(a) * 1.1, k, 1, k, 0, -a, -0.45, choisir(vertsPalme));
        }
        this.ajouterCercle(p.x, p.z, 0.35);
      }
    }
    for (const m of [tronc, boule, cone, troncPalmier, palme, rochers]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    this.feuilles = boule;

    // Touffes d'herbe et fleurs (décor, sans collision)
    const touffes = inst(new THREE.ConeGeometry(0.09, 0.55, 3), Style3D.toon(0xffffff), 900, false);
    const fleurs = inst(new THREE.IcosahedronGeometry(0.11, 0), Style3D.toon(0xffffff), 260, false);
    for (let i = 0; i < 900; i++) {
      const p = this.pointLibre(4, 0.3);
      const vert = choisir([0x3f9a3c, 0x56b545, 0x6cc24f]);
      for (let j = 0; j < 3 && touffes.count < 900; j++)
        poser(touffes, p.x + hasard(-0.2, 0.2), 0.22, p.z + hasard(-0.2, 0.2), 1, hasard(0.7, 1.3), 1, hasard(-0.4, 0.4), 0, hasard(-0.4, 0.4), vert);
      if (touffes.count >= 900) break;
    }
    for (let i = 0; i < 260; i++) {
      const p = this.pointLibre(5, 0.3);
      poser(fleurs, p.x, 0.12, p.z, 1, 1, 1, 0, 0, 0, choisir([0xffffff, 0xfff27a, 0xff8ac4, 0xb98aff]));
    }
    for (const m of [touffes, fleurs]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  },

  // Un point libre sur la plage (pour les palmiers)
  pointPlage() {
    for (let essai = 0; essai < 30; essai++) {
      const a = Math.random() * Math.PI * 2, r = this.rayonIle(a) - hasard(1, 5);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (this.estLibre(x, z, 2)) return { x, z };
    }
    return null;
  },

  // Nuages tout ronds qui flottent (on les voit depuis l'avion et en parachute)
  genererNuages(scene) {
    const mat = Style3D.toon(0xffffff, { transparent: true, opacity: 0.92 });
    const geo = new THREE.IcosahedronGeometry(1, 1);
    for (let i = 0; i < 16; i++) {
      const g = new THREE.Group();
      const n = entier(3, 6);
      for (let j = 0; j < n; j++) {
        const b = new THREE.Mesh(geo, mat);
        const t = hasard(2.5, 5);
        b.position.set(j * 3.2 - n * 1.6 + hasard(-1, 1), hasard(-0.5, 1.2), hasard(-1.5, 1.5));
        b.scale.set(t, t * 0.7, t);
        g.add(b);
      }
      g.position.set(hasard(-150, 150), hasard(55, 75), hasard(-150, 150));
      scene.add(g);
      this.nuages.push(g);
    }
  },

  // Chaque image : nuages qui avancent
  maj(dt) {
    for (const n of this.nuages) {
      n.position.x += dt * 2.5;
      if (n.position.x > 170) n.position.x = -170;
    }
  },

  construireMaison(scene, x, z, [w, d]) {
    const ep = 0.45, h = 3.2, porte = 2.8;
    const couleurMur = choisir([0xfff0d6, 0xffe0c2, 0xd9ecff, 0xffd6dc, 0xe0f7d4, 0xfff6b8]);
    const matMur = Style3D.toon(couleurMur);
    const matBord = Style3D.toon(0xffffff);
    const matVitre = Style3D.toon(0x6fb8ff, { emissive: 0x1a4a7a, emissiveIntensity: 0.3 });
    const cotePorte = entier(0, 3); // 0 nord, 1 sud, 2 ouest, 3 est
    const deuxiemePorte = (cotePorte + 2) % 4; // une porte de chaque côté, pour ne pas être piégé
    const groupe = new THREE.Group();
    const mur = (x1, z1, x2, z2) => {
      this.ajouterMur(x1, z1, x2, z2);
      const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x2 - x1), h, Math.abs(z2 - z1)), matMur);
      m.position.set((x1 + x2) / 2, h / 2, (z1 + z2) / 2);
      m.castShadow = m.receiveShadow = true;
      groupe.add(m);
      // Plinthe colorée en bas du mur
      const p = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x2 - x1) + 0.06, 0.45, Math.abs(z2 - z1) + 0.06), Style3D.toon(0x8a6a4a));
      p.position.set((x1 + x2) / 2, 0.22, (z1 + z2) / 2);
      groupe.add(p);
    };
    // Une fenêtre au milieu d'un mur plein (horizontal = mur le long de x)
    const fenetre = (cx, cz, horizontal, dehors) => {
      const f = new THREE.Group();
      const cadre = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 0.12), matBord);
      const vitre = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 0.14), matVitre);
      const barre = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.16), matBord);
      f.add(cadre, vitre, barre);
      f.position.set(cx, 1.8, cz);
      if (!horizontal) f.rotation.y = Math.PI / 2;
      f.translateZ(dehors * (ep / 2 + 0.02));
      groupe.add(f);
    };
    const x1 = x - w / 2, x2 = x + w / 2, z1 = z - d / 2, z2 = z + d / 2;
    // Chaque côté : un mur plein (avec fenêtre), ou deux morceaux autour d'une porte
    const cote = (i, ax, az, bx, bz, horizontal, dehors) => {
      if (i !== cotePorte && i !== deuxiemePorte) {
        mur(ax, az, bx, bz);
        fenetre((ax + bx) / 2, (az + bz) / 2, horizontal, dehors);
        return;
      }
      if (horizontal) { const m = (ax + bx) / 2; mur(ax, az, m - porte / 2, bz); mur(m + porte / 2, az, bx, bz); }
      else { const m = (az + bz) / 2; mur(ax, az, bx, m - porte / 2); mur(ax, m + porte / 2, bx, bz); }
    };
    cote(0, x1, z1 - ep / 2, x2, z1 + ep / 2, true, -1);
    cote(1, x1, z2 - ep / 2, x2, z2 + ep / 2, true, 1);
    cote(2, x1 - ep / 2, z1, x1 + ep / 2, z2, false, 1);
    cote(3, x2 - ep / 2, z1, x2 + ep / 2, z2, false, -1);
    // Plancher en bois
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(w, d), Style3D.toon(0xb07a45));
    sol.rotation.x = -Math.PI / 2; sol.position.set(x, 0.03, z); sol.receiveShadow = true;
    groupe.add(sol);
    // Toit en pyramide (il devient transparent quand tu entres, et troué quand il te cache)
    const toit = new THREE.Group();
    const matToit = Style3D.traversable(Style3D.toon(choisir([0xe0523a, 0x3f7fd9, 0x4aa85a, 0x9a5a3f, 0x8a5ad0, 0xf0a030]), { transparent: true, flatShading: true }));
    const R = 1;
    const pyramide = new THREE.Mesh(new THREE.ConeGeometry(R, 1, 4), matToit);
    pyramide.rotation.y = Math.PI / 4;
    pyramide.scale.set((w + 1.4) / Math.SQRT2, 2.4, (d + 1.4) / Math.SQRT2);
    pyramide.position.y = h + 1.2;
    pyramide.castShadow = true;
    const cheminee = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.6, 0.8), Style3D.traversable(Style3D.toon(0x9a8a80, { transparent: true })));
    cheminee.position.set(w * 0.22, h + 1.9, d * 0.15);
    cheminee.castShadow = true;
    toit.add(pyramide, cheminee);
    toit.position.set(x, 0, z);
    groupe.add(toit);
    scene.add(groupe);
    this.maisons.push({ x, z, w, d, toit, materiaux: [matToit, cheminee.material] });
  },

  // Les toits deviennent transparents quand le joueur est dedans
  majToits(px, pz) {
    for (const m of this.maisons) {
      const dedans = Math.abs(px - m.x) < m.w / 2 + 0.5 && Math.abs(pz - m.z) < m.d / 2 + 0.5;
      const cible = dedans ? 0.0 : 1;
      for (const mat of m.materiaux) mat.opacity += (cible - mat.opacity) * 0.15;
      m.toit.visible = m.materiaux[0].opacity > 0.08;
    }
  },

  // Points où l'on pose du butin au début : 3 par maison (plus rare) + plein dehors
  pointsDeButin() {
    const points = [];
    // Chaque maison a toujours au moins une arme (arme: true)
    for (const m of this.maisons)
      for (let i = 0; i < 3; i++) points.push({ x: m.x + hasard(-m.w / 2 + 1.5, m.w / 2 - 1.5), z: m.z + hasard(-m.d / 2 + 1.5, m.d / 2 - 1.5), bonus: 1.2, arme: i === 0 });
    for (let i = 0; i < 70; i++) { const p = this.pointLibre(6, 1.2); points.push({ ...p, bonus: 0 }); }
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

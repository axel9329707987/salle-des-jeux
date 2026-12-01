// =====================================================================
//  AVATARS — persos 3D cartoon (Three.js) des têtes d'affiche, pour la scène des Boîtes
//  Un perso = une liste de « traits » (peau, coiffure, haut, accessoires…). Pas de fichier 3D :
//  tout est construit avec des formes simples + un rendu « toon » avec contour noir.
//  Pour ajouter un artiste : une ligne dans LOOKS (le nom doit être celui du catalogue).
// =====================================================================

const PEAUX = { claire: 0xf2c6a0, mate: 0xc98e63, foncee: 0x8d5a3b, "tres-foncee": 0x5a3826 };

// coiffure : rase, court, afro, dreads, tresses, twists, long, bol, mi-rase, aucune
// tete : casquette, bonnet, bandana, durag, chapeau, casque-robot, guimauve
// haut : tshirt, debardeur, hoodie, doudoune, veste, costume, survet, gilet
// barbe : aucune, courte, pleine, moustache
// lunettes : aucune, soleil, rondes ; chaine : or, argent ; noeud : true ; corpulence : 1 (normal), 1.25 (costaud)
const LOOKS = {
  "Playboi Carti":   { peau: "foncee", coiffure: "dreads", cheveux: 0x111111, haut: "veste", couleur: 0x111111, bas: 0x1a1a1a, chaine: "argent", lunettes: "soleil" },
  "Ken Carson":      { peau: "foncee", coiffure: "dreads", cheveux: 0x1a1a1a, haut: "hoodie", couleur: 0x0c0c0c, bas: 0x222222, chaine: "argent" },
  "Destroy Lonely":  { peau: "foncee", coiffure: "dreads", cheveux: 0x161616, haut: "veste", couleur: 0x2b2b2b, bas: 0x111111, lunettes: "soleil", chaine: "argent" },
  "Travis Scott":    { peau: "foncee", coiffure: "tresses", cheveux: 0x1c120c, haut: "veste", couleur: 0x6b4a2b, bas: 0x3d3a34, barbe: "moustache", chaine: "or" },
  "Drake":           { peau: "mate", coiffure: "rase", cheveux: 0x1a1410, haut: "hoodie", couleur: 0xe8dcc4, bas: 0x2b2b2b, barbe: "pleine", chaine: "or" },
  "Kendrick Lamar":  { peau: "foncee", coiffure: "twists", cheveux: 0x15100c, haut: "tshirt", couleur: 0xf2f2f2, bas: 0x3a4f7a, barbe: "courte" },
  "Kanye West":      { peau: "foncee", coiffure: "rase", cheveux: 0x15100c, haut: "hoodie", couleur: 0x1a1a1a, bas: 0x1a1a1a, barbe: "courte" },
  "Eminem":          { peau: "claire", coiffure: "rase", cheveux: 0xf3e3a0, haut: "debardeur", couleur: 0xffffff, bas: 0x4a5d7e, chaine: "argent" },
  "Snoop Dogg":      { peau: "foncee", coiffure: "tresses", cheveux: 0x15100c, tete: "bandana", teteCouleur: 0x1f4fbf, haut: "tshirt", couleur: 0x1f4fbf, bas: 0x8a6e45, lunettes: "soleil", barbe: "moustache" },
  "2Pac":            { peau: "foncee", coiffure: "aucune", tete: "bandana", teteCouleur: 0x1e3a8a, haut: "debardeur", couleur: 0xffffff, bas: 0x2f4f86, barbe: "moustache", chaine: "or" },
  "The Notorious B.I.G.": { peau: "tres-foncee", coiffure: "court", cheveux: 0x111111, tete: "chapeau", teteCouleur: 0x8a1c1c, haut: "costume", couleur: 0x8a1c1c, bas: 0x222222, lunettes: "soleil", chaine: "or", corpulence: 1.35 },
  "50 Cent":         { peau: "foncee", coiffure: "aucune", haut: "debardeur", couleur: 0xffffff, bas: 0x2b4a7a, barbe: "courte", chaine: "or", corpulence: 1.2 },
  "Lil Uzi Vert":    { peau: "foncee", coiffure: "dreads", cheveux: 0xff4fb8, haut: "veste", couleur: 0x7a2cff, bas: 0x111111, chaine: "argent" },
  "Future":          { peau: "tres-foncee", coiffure: "dreads", cheveux: 0x111111, haut: "veste", couleur: 0x3a2b1c, bas: 0x111111, lunettes: "soleil", chaine: "or" },
  "21 Savage":       { peau: "tres-foncee", coiffure: "dreads", cheveux: 0x111111, haut: "hoodie", couleur: 0x2a2a2a, bas: 0x1a1a1a, barbe: "courte", chaine: "or" },
  "XXXTENTACION":    { peau: "foncee", coiffure: "twists", cheveux: 0x111111, cheveux2: 0xf2e28a, haut: "tshirt", couleur: 0x111111, bas: 0x1a1a1a },
  "Juice WRLD":      { peau: "foncee", coiffure: "dreads", cheveux: 0x1a1410, haut: "tshirt", couleur: 0xff4f9a, bas: 0x2f4f86, chaine: "or" },
  "Tyler, The Creator": { peau: "foncee", coiffure: "bol", cheveux: 0xf2e28a, haut: "costume", couleur: 0x9ad4ff, bas: 0x9ad4ff, lunettes: "soleil" },
  "Lil Wayne":       { peau: "foncee", coiffure: "dreads", cheveux: 0x111111, haut: "tshirt", couleur: 0xb3122d, bas: 0x111111, lunettes: "soleil", chaine: "or" },
  "Ice Spice":       { peau: "mate", coiffure: "afro", cheveux: 0xe8692a, haut: "doudoune", couleur: 0xffffff, bas: 0x7aa6d9 },
  "Jul":             { peau: "claire", coiffure: "court", cheveux: 0x2b1d12, tete: "casquette", teteCouleur: 0x111111, haut: "survet", couleur: 0x1a1a1a, bas: 0x1a1a1a, barbe: "courte", geste: "peace" },
  "Booba":           { peau: "foncee", coiffure: "aucune", haut: "debardeur", couleur: 0x111111, bas: 0x111111, barbe: "pleine", lunettes: "soleil", chaine: "or", corpulence: 1.25 },
  "Central Cee":     { peau: "mate", coiffure: "rase", cheveux: 0x1a1410, haut: "doudoune", couleur: 0x1a1a1a, bas: 0x1a1a1a, barbe: "moustache", chaine: "argent" },
  "Stromae":         { peau: "mate", coiffure: "court", cheveux: 0x1a1410, haut: "gilet", couleur: 0xcfa05a, bas: 0x3a3a3a, noeud: true },
  "Orelsan":         { peau: "claire", coiffure: "court", cheveux: 0x4a3322, haut: "survet", couleur: 0x2a4fbf, bas: 0x2a2a2a, barbe: "courte" },
  "Nekfeu":          { peau: "claire", coiffure: "court", cheveux: 0x3a2618, tete: "casquette", teteCouleur: 0x223355, haut: "veste", couleur: 0x2f3b2a, bas: 0x2a2a2a, barbe: "courte" },
  "Daft Punk":       { peau: "claire", coiffure: "aucune", tete: "casque-robot", teteCouleur: 0xd4af37, haut: "veste", couleur: 0x111111, bas: 0x111111 },
  "Marshmello":      { peau: "claire", coiffure: "aucune", tete: "guimauve", haut: "hoodie", couleur: 0x111111, bas: 0x1a1a1a },
  "Skrillex":        { peau: "mate", coiffure: "mi-rase", cheveux: 0x0d0d0d, haut: "tshirt", couleur: 0x111111, bas: 0x111111, lunettes: "rondes" },
  "Billie Eilish":   { peau: "claire", coiffure: "long", cheveux: 0x111111, cheveux2: 0x4cff2e, haut: "hoodie", couleur: 0x9dff2e, bas: 0x222222 },
};

const Avatars = (() => {
  let degrade = null;
  function materiau(couleur, extra = {}) {
    if (!degrade) {
      // 3 paliers de lumière : c'est ce qui donne l'effet « dessin animé »
      degrade = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]), 3, 1);
      degrade.minFilter = degrade.magFilter = THREE.NearestFilter;
      degrade.needsUpdate = true;
    }
    return new THREE.MeshToonMaterial({ color: couleur, gradientMap: degrade, ...extra });
  }
  // (créé au premier perso : Three.js n'est chargé qu'à l'ouverture des Boîtes)
  let contourMat = null;

  // Ajoute un objet + son contour noir (une copie un peu plus grosse, vue de l'intérieur)
  function piece(parent, geo, mat, pos = [0, 0, 0], echelle = [1, 1, 1], contour = 0.04) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.scale.set(...echelle);
    m.castShadow = true;
    if (contour) {
      if (!contourMat) contourMat = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide });
      const c = new THREE.Mesh(geo, contourMat);
      c.scale.setScalar(1 + contour);
      m.add(c);
    }
    parent.add(m);
    return m;
  }

  // Un membre (bras ou jambe) qui pivote depuis son attache
  function membre(parent, longueur, rayon, mat, pos) {
    const pivot = new THREE.Group();
    pivot.position.set(...pos);
    parent.add(pivot);
    piece(pivot, new THREE.CapsuleGeometry(rayon, longueur, 6, 12), mat, [0, -longueur / 2 - rayon * 0.4, 0]);
    return pivot;
  }

  function creer(look) {
    const L = { peau: "mate", coiffure: "court", cheveux: 0x1a1410, haut: "tshirt", couleur: 0x333333, bas: 0x222222, barbe: "aucune", lunettes: "aucune", corpulence: 1, ...look };
    const racine = new THREE.Group();
    const corps = new THREE.Group();
    racine.add(corps);
    const peau = materiau(PEAUX[L.peau] || PEAUX.mate);
    const haut = materiau(L.couleur);
    const bas = materiau(L.bas);
    const k = L.corpulence;

    // --- Jambes et baskets ---
    const jambes = [];
    for (const x of [-0.17, 0.17]) {
      const j = membre(corps, 0.42, 0.13 * Math.sqrt(k), bas, [x * k, 0.78, 0]);
      piece(j, new THREE.BoxGeometry(0.26, 0.15, 0.4), materiau(0xf4f4f4), [0, -0.66, 0.06]);
      piece(j, new THREE.BoxGeometry(0.27, 0.05, 0.42), materiau(0x222222), [0, -0.73, 0.06], [1, 1, 1], 0);
      jambes.push(j);
    }

    // --- Buste ---
    const buste = new THREE.Group();
    buste.position.y = 0.86;
    corps.add(buste);
    const largeur = L.haut === "doudoune" ? 1.25 : 1;
    piece(buste, new THREE.CapsuleGeometry(0.33, 0.42, 8, 16), haut, [0, 0.36, 0], [k * largeur, 1, 0.8 * k * largeur]);
    if (L.haut === "doudoune") {
      for (const y of [0.2, 0.4, 0.6]) piece(buste, new THREE.TorusGeometry(0.4 * k, 0.04, 8, 24), materiau(L.couleur), [0, y, 0], [1, 1, 0.82], 0).rotation.x = Math.PI / 2;
    }
    if (L.haut === "hoodie") {
      const capuche = piece(buste, new THREE.TorusGeometry(0.2, 0.09, 10, 20), haut, [0, 0.78, -0.12], [1.1 * k, 1, 1]);
      capuche.rotation.x = Math.PI / 2.4;
      piece(buste, new THREE.BoxGeometry(0.34 * k, 0.16, 0.05), materiau(new THREE.Color(L.couleur).multiplyScalar(0.8)), [0, 0.18, 0.27 * k], [1, 1, 1], 0.03);
    }
    if (L.haut === "debardeur") {
      // bras nus : on recouvre les épaules de peau
      for (const x of [-0.3, 0.3]) piece(buste, new THREE.SphereGeometry(0.13 * Math.sqrt(k), 12, 12), peau, [x * k, 0.7, 0]);
    }
    if (L.haut === "costume" || L.haut === "gilet") {
      piece(buste, new THREE.BoxGeometry(0.14, 0.42, 0.04), materiau(0xffffff), [0, 0.55, 0.26 * k], [1, 1, 1], 0.02);
    }
    if (L.haut === "survet") {
      for (const x of [-0.06, 0.06]) piece(buste, new THREE.BoxGeometry(0.02, 0.6, 0.02), materiau(0xffffff), [x, 0.4, 0.27 * k], [1, 1, 1], 0);
    }
    if (L.noeud) {
      for (const x of [-0.07, 0.07]) piece(buste, new THREE.ConeGeometry(0.07, 0.12, 4), materiau(0x6b1a8a), [x, 0.78, 0.25], [1, 1, 0.5], 0.05).rotation.z = x > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    if (L.chaine) {
      const or = L.chaine === "or";
      const metal = new THREE.MeshStandardMaterial({ color: or ? 0xffc83d : 0xe6e6e6, metalness: 1, roughness: 0.25, emissive: or ? 0x3a2600 : 0x222222 });
      const c = new THREE.Mesh(new THREE.TorusGeometry(0.2 * k, 0.025, 8, 32), metal);
      c.position.set(0, 0.72, 0.08);
      c.rotation.x = Math.PI / 2.6;
      buste.add(c);
      const pendentif = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), metal);
      pendentif.position.set(0, 0.5, 0.29 * k);
      buste.add(pendentif);
    }

    // --- Bras (le droit tient le micro) ---
    const manche = L.haut === "debardeur" ? peau : haut;
    const brasG = membre(buste, 0.36, 0.1 * Math.sqrt(k), manche, [-0.42 * k, 0.68, 0]);
    const brasD = membre(buste, 0.36, 0.1 * Math.sqrt(k), manche, [0.42 * k, 0.68, 0]);
    for (const b of [brasG, brasD]) piece(b, new THREE.SphereGeometry(0.11, 12, 12), peau, [0, -0.58, 0]);
    const micro = new THREE.Group();
    micro.position.set(0, -0.6, 0.08);
    brasD.add(micro);
    piece(micro, new THREE.CylinderGeometry(0.035, 0.025, 0.3, 10), materiau(0x1a1a1a), [0, 0.12, 0.05], [1, 1, 1], 0.08).rotation.x = -0.4;
    const grille = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), new THREE.MeshStandardMaterial({ color: 0xbbbbbb, metalness: 0.9, roughness: 0.4 }));
    grille.position.set(0, 0.3, 0.12);
    micro.add(grille);
    if (L.geste === "peace") {
      for (const a of [-0.25, 0.25]) piece(brasG, new THREE.CapsuleGeometry(0.025, 0.12, 4, 6), peau, [a * 0.2, -0.72, 0.02], [1, 1, 1], 0.08).rotation.z = a;
    }

    // --- Tête (grosse, style chibi) ---
    const tete = new THREE.Group();
    tete.position.y = 0.86;
    buste.add(tete);
    const crane = piece(tete, new THREE.SphereGeometry(0.42, 24, 20), peau, [0, 0.42, 0], [1, 1.02, 0.95]);
    for (const x of [-0.42, 0.42]) piece(tete, new THREE.SphereGeometry(0.08, 10, 10), peau, [x, 0.4, 0], [0.6, 1, 0.8]);

    // Yeux
    const yeux = new THREE.Group();
    tete.add(yeux);
    for (const x of [-0.15, 0.15]) {
      piece(yeux, new THREE.SphereGeometry(0.075, 12, 12), materiau(0xffffff), [x, 0.48, 0.36], [1, 1.2, 0.6], 0.15);
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), new THREE.MeshBasicMaterial({ color: 0x111111 }));
      p.position.set(x, 0.48, 0.405);
      yeux.add(p);
      piece(tete, new THREE.BoxGeometry(0.15, 0.03, 0.03), materiau(L.cheveux || 0x111111), [x, 0.6, 0.37], [1, 1, 1], 0).rotation.z = x > 0 ? -0.15 : 0.15;
    }
    if (L.lunettes === "soleil") {
      const verre = new THREE.MeshStandardMaterial({ color: 0x050505, metalness: 0.6, roughness: 0.1 });
      for (const x of [-0.15, 0.15]) piece(tete, new THREE.BoxGeometry(0.22, 0.12, 0.04), verre, [x, 0.49, 0.4], [1, 1, 1], 0.08);
      piece(tete, new THREE.BoxGeometry(0.62, 0.03, 0.03), verre, [0, 0.53, 0.39], [1, 1, 1], 0);
    }
    if (L.lunettes === "rondes") {
      for (const x of [-0.15, 0.15]) { const r = piece(tete, new THREE.TorusGeometry(0.09, 0.015, 6, 20), materiau(0x111111), [x, 0.48, 0.41], [1, 1, 1], 0); }
    }

    // Bouche : elle s'ouvre avec la musique
    const bouche = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), new THREE.MeshBasicMaterial({ color: 0x3a0d0d }));
    bouche.position.set(0, 0.26, 0.38);
    bouche.scale.set(1, 0.25, 0.4);
    tete.add(bouche);

    // Barbe
    const cheveuxMat = materiau(L.cheveux || 0x111111);
    if (L.barbe === "courte" || L.barbe === "pleine") {
      const b = piece(tete, new THREE.SphereGeometry(0.43, 20, 14, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.35), cheveuxMat, [0, 0.42, 0.01], [1.01, 1.03, 0.97], 0.02);
      if (L.barbe === "pleine") b.scale.set(1.04, 1.12, 1.02);
    }
    if (L.barbe === "moustache" || L.barbe === "courte") piece(tete, new THREE.BoxGeometry(0.2, 0.035, 0.04), cheveuxMat, [0, 0.31, 0.39], [1, 1, 1], 0);

    // Coiffures
    const C = L.coiffure;
    const calotte = (couleur, hauteur = 0.5) => piece(tete, new THREE.SphereGeometry(0.44, 24, 16, 0, Math.PI * 2, 0, Math.PI * hauteur), materiau(couleur), [0, 0.43, -0.01], [1, 1.02, 0.97], 0.03);
    if (C === "rase") calotte(L.cheveux, 0.42);
    if (C === "court") { calotte(L.cheveux, 0.45); piece(tete, new THREE.SphereGeometry(0.3, 16, 12), cheveuxMat, [0, 0.78, 0.05], [1.2, 0.45, 1.1]); }
    if (C === "mi-rase") { calotte(L.cheveux, 0.38); piece(tete, new THREE.BoxGeometry(0.5, 0.6, 0.5), cheveuxMat, [-0.25, 0.6, 0.05], [1, 1, 1]).rotation.z = 0.35; }
    if (C === "afro") piece(tete, new THREE.IcosahedronGeometry(0.55, 2), cheveuxMat, [0, 0.72, -0.08], [1.1, 0.95, 1]);
    if (C === "bol") piece(tete, new THREE.SphereGeometry(0.47, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.48), cheveuxMat, [0, 0.45, 0], [1.02, 1, 1.02]);
    if (C === "long") {
      calotte(L.cheveux, 0.5);
      piece(tete, new THREE.CapsuleGeometry(0.4, 0.5, 6, 16), materiau(L.cheveux2 || L.cheveux), [0, 0.15, -0.18], [1.05, 1, 0.5]);
    }
    if (C === "dreads" || C === "tresses" || C === "twists") {
      calotte(L.cheveux, 0.48);
      const nb = C === "twists" ? 26 : 22;
      for (let i = 0; i < nb; i++) {
        const a = (i / nb) * Math.PI * 2;
        const devant = Math.cos(a) > 0.55; // pas de mèche devant les yeux
        if (devant && C !== "twists") continue;
        const longueur = C === "twists" ? 0.18 : C === "tresses" ? 0.55 : 0.42;
        const couleur = L.cheveux2 && (Math.sin(a) > 0) ? L.cheveux2 : L.cheveux;
        const m = piece(tete, new THREE.CapsuleGeometry(0.045, longueur, 4, 8), materiau(couleur),
          C === "twists" ? [Math.sin(a) * 0.3, 0.86, Math.cos(a) * 0.28] : [Math.sin(a) * 0.4, 0.55, Math.cos(a) * 0.38], [1, 1, 1], 0.12);
        if (C === "twists") m.rotation.set(Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5);
        else { m.position.y -= longueur / 2 - 0.15; m.rotation.set(Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25); }
      }
    }

    // Couvre-chefs
    const T = L.tete, tc = materiau(L.teteCouleur || 0x111111);
    if (T === "casquette") {
      piece(tete, new THREE.SphereGeometry(0.46, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), tc, [0, 0.47, 0]);
      piece(tete, new THREE.CylinderGeometry(0.32, 0.32, 0.03, 20, 1, false, -Math.PI / 2, Math.PI), tc, [0, 0.66, 0.3], [1, 1, 1.1]).rotation.x = 0.12;
    }
    if (T === "bonnet") piece(tete, new THREE.SphereGeometry(0.47, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), tc, [0, 0.5, 0], [1, 1.15, 1]);
    if (T === "bandana") {
      piece(tete, new THREE.SphereGeometry(0.45, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), tc, [0, 0.46, 0]);
      piece(tete, new THREE.ConeGeometry(0.08, 0.2, 6), tc, [0, 0.5, -0.45]).rotation.x = -1.2;
    }
    if (T === "chapeau") {
      piece(tete, new THREE.CylinderGeometry(0.4, 0.44, 0.3, 24), tc, [0, 0.88, 0]);
      piece(tete, new THREE.CylinderGeometry(0.62, 0.62, 0.04, 24), tc, [0, 0.74, 0]);
    }
    if (T === "casque-robot") {
      crane.visible = false;
      yeux.visible = false;
      bouche.visible = false;
      const chrome = new THREE.MeshStandardMaterial({ color: L.teteCouleur || 0xd4af37, metalness: 1, roughness: 0.15 });
      piece(tete, new THREE.SphereGeometry(0.46, 28, 22), chrome, [0, 0.44, 0], [1, 1.08, 1], 0.03);
      const visiere = new THREE.MeshStandardMaterial({ color: 0x050505, metalness: 0.9, roughness: 0.05, emissive: 0x0a2200 });
      piece(tete, new THREE.BoxGeometry(0.62, 0.16, 0.3), visiere, [0, 0.44, 0.3], [1, 1, 1], 0);
    }
    if (T === "guimauve") {
      crane.visible = false;
      yeux.visible = false;
      bouche.visible = false;
      piece(tete, new THREE.CylinderGeometry(0.48, 0.48, 0.78, 32), materiau(0xffffff), [0, 0.45, 0], [1, 1, 1], 0.03);
      const noir = new THREE.MeshBasicMaterial({ color: 0x111111 });
      for (const x of [-0.17, 0.17]) { const o = new THREE.Mesh(new THREE.CircleGeometry(0.08, 16), noir); o.position.set(x, 0.55, 0.481); tete.add(o); }
      const sourire = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 20, Math.PI), noir);
      sourire.position.set(0, 0.36, 0.485); sourire.rotation.z = Math.PI; tete.add(sourire);
    }

    racine.scale.setScalar(1.1);

    // --- Animation : il danse sur la musique, chante dans le micro ---
    let t = 0;
    function animer(dt, energie = 0, voix = 0) {
      t += dt;
      const tempo = t * (4 + energie * 3);
      corps.position.y = Math.abs(Math.sin(tempo)) * (0.04 + energie * 0.1);
      buste.rotation.z = Math.sin(tempo * 0.5) * (0.05 + energie * 0.06);
      buste.rotation.y = Math.sin(t * 0.7) * 0.25;
      tete.rotation.x = Math.sin(tempo) * (0.06 + energie * 0.12) - 0.04;
      tete.rotation.z = Math.sin(tempo * 0.5) * 0.06;
      // micro devant la bouche
      brasD.rotation.set(-1.95 + Math.sin(tempo) * 0.05, 0, 0.55);
      // l'autre bras s'agite (ou fait le ✌)
      if (L.geste === "peace") brasG.rotation.set(-2.6, 0, -0.35 + Math.sin(tempo * 0.5) * 0.15);
      else brasG.rotation.set(-0.6 - Math.max(0, Math.sin(tempo * 0.5)) * (0.8 + energie * 1.4), 0, -0.35 - energie * 0.3);
      jambes[0].rotation.x = Math.sin(tempo * 0.5) * 0.08;
      jambes[1].rotation.x = -Math.sin(tempo * 0.5) * 0.08;
      const ouvert = 0.2 + Math.min(1, voix * 2.2) * 1.4;
      bouche.scale.y += (ouvert * 0.6 - bouche.scale.y) * 0.5;
    }

    return { objet: racine, animer };
  }

  // Le look d'un artiste (ou null : pas de perso 3D, on montre sa photo)
  const cle = (n) => String(n).toLowerCase().replace(/[^a-z0-9]/g, "");
  const parCle = Object.fromEntries(Object.entries(LOOKS).map(([n, l]) => [cle(n), l]));
  function look(nom) { return parCle[cle(nom)] || null; }

  return { creer, look, noms: Object.keys(LOOKS) };
})();

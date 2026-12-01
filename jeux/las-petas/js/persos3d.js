// =====================================================================
//  PERSONNAGES 3D — les habitants de Lost Vegas en vraie 3D (Three.js)
//  Chaque personnage est construit dans le code avec des formes simples
//  (sphères, cylindres, cônes…) à partir de sa fiche dans personnages.js.
//
//  Un seul moteur WebGL pour tout le monde : à chaque image, il dessine
//  chaque personnage visible puis recopie l'image dans le petit canvas
//  de son portrait. Ça évite d'ouvrir un contexte WebGL par personnage.
// =====================================================================
//  Persos3D.dessiner(conteneur, id)  → met le personnage 3D dans le conteneur (.perso)
//  Persos3D.reagir(conteneur, type)  → petite animation :
//      "parle", "pet", "joie", "rage", "triste", "choc", "distribue", "lance", "bisou"
//  Persos3D.parle(conteneur, duree)  → fait bouger la bouche pendant `duree` ms
//  Le conteneur peut aussi être dans un parent .danse ou .encourage (les Jumelles).
// =====================================================================

const Persos3D = (() => {
  const TAILLE = 256;              // taille en pixels de l'image d'un portrait
  let renderer = null, scene, camera;
  let disponible = true;           // passe à false si le navigateur n'a pas WebGL
  let boucleLancee = false;
  const portraits = new Set();     // les portraits affichés : { el, canvas, ctx, id, modele, ... }
  const reserve = {};              // modèles déjà construits qu'on peut réutiliser (par id)
  const G = {};                    // géométries partagées
  const matCache = {};

  // ---------- Démarrage du moteur ----------
  function init() {
    if (renderer || !disponible) return !!renderer;
    if (typeof THREE === "undefined") { disponible = false; return false; }
    try {
      const c = document.createElement("canvas");
      c.width = c.height = TAILLE;
      renderer = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
    } catch (e) {
      disponible = false;
      return false;
    }
    renderer.setPixelRatio(1);
    renderer.setSize(TAILLE, TAILLE, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x000000, 0);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 1.85, 4.15);
    camera.lookAt(0, 1.62, 0);

    // Lumières de casino : une lumière chaude de face, un contre-jour néon rose et un bleu
    scene.add(new THREE.HemisphereLight(0xfff1e0, 0x2a1a3a, 0.85));
    const face = new THREE.DirectionalLight(0xfff4e6, 1.7);
    face.position.set(2.2, 3.5, 5);
    scene.add(face);
    const neonRose = new THREE.DirectionalLight(0xff4fd8, 1.3);
    neonRose.position.set(-4, 2.5, -3);
    scene.add(neonRose);
    const neonBleu = new THREE.DirectionalLight(0x4fc8ff, 0.8);
    neonBleu.position.set(4, 1.5, -2.5);
    scene.add(neonBleu);

    // Géométries partagées par tous les personnages
    G.sphere = new THREE.SphereGeometry(1, 28, 20);
    G.petite = new THREE.SphereGeometry(1, 12, 8);
    G.cyl = new THREE.CylinderGeometry(1, 1, 1, 18);
    G.box = new THREE.BoxGeometry(1, 1, 1);
    G.cone = new THREE.ConeGeometry(1, 1, 16);
    G.tri = new THREE.ConeGeometry(1, 1, 3);
    G.anneau = new THREE.TorusGeometry(1, 0.12, 8, 32);
    G.arc = new THREE.TorusGeometry(1, 0.17, 8, 20, Math.PI);
    G.calotte = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.45);
    G.demi = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    G.tronc = new THREE.CylinderGeometry(0.5, 0.62, 1.1, 28);
    G.couronne = new THREE.CylinderGeometry(0.42, 0.5, 0.34, 24);
    G.disque = new THREE.CylinderGeometry(1, 1, 1, 32);
    G.visiere = new THREE.CylinderGeometry(1, 1, 1, 24, 1, false, -Math.PI / 2, Math.PI);
    G.pompon = new THREE.IcosahedronGeometry(1, 1);
    G.eclat = new THREE.OctahedronGeometry(1);
    return true;
  }

  // Matériaux (gardés en mémoire, un par couleur + réglages)
  function mat(couleur, o = {}) {
    const cle = [couleur, o.rugo, o.metal, o.opacite, o.emissif, o.plat].join("|");
    if (!matCache[cle]) {
      const m = new THREE.MeshStandardMaterial({
        color: new THREE.Color(couleur).convertSRGBToLinear(),
        roughness: o.rugo ?? 0.6,
        metalness: o.metal ?? 0,
        flatShading: !!o.plat,
      });
      if (o.opacite !== undefined) { m.transparent = true; m.opacity = o.opacite; m.depthWrite = false; }
      if (o.emissif) { m.emissive = new THREE.Color(o.emissif).convertSRGBToLinear(); m.emissiveIntensity = 0.8; }
      matCache[cle] = m;
    }
    return matCache[cle];
  }
  const OR = { rugo: 0.25, metal: 0.9 };

  // Ajoute une forme à un groupe : piece(parent, géométrie, matériau, [x,y,z], [sx,sy,sz], [rx,ry,rz])
  function piece(parent, geo, materiau, pos = [0, 0, 0], ech = [1, 1, 1], rot = [0, 0, 0]) {
    const m = new THREE.Mesh(geo, materiau);
    m.position.set(...pos);
    if (typeof ech === "number") m.scale.setScalar(ech); else m.scale.set(...ech);
    m.rotation.set(...rot);
    parent.add(m);
    return m;
  }
  function groupe(parent, pos = [0, 0, 0]) {
    const g = new THREE.Group();
    g.position.set(...pos);
    parent.add(g);
    return g;
  }

  // ---------- Le caractère de chacun (sa façon de bouger) ----------
  const CARACTERES = {
    gerard:  { sourire: 0.25, vitesse: 1.0, sueur: true },                        // croupier qui transpire, sourire en coin
    tony:    { sourire: 0.45, colere: 0.6, menton: -0.08, coin: 0.18, machouille: true }, // frimeur, mâchonne son cure-dent
    josette: { sourire: 0.65, vitesse: 0.65, penche: 0.08 },                      // mamie lente et douce… en apparence
    kevin:   { sourire: 0.55, colere: 0.3, coin: -0.2, nerveux: true },           // ne tient pas en place
    baronne: { sourire: 0.45, menton: -0.13, vitesse: 0.8 },                      // regarde tout le monde de haut
    rocco:   { sourire: 0.05, colere: 0.7, calme: true },                         // ne bouge presque pas
    sandra:  { sourire: 0.15, compte: true },                                     // ses yeux comptent tout ce qui bouge
    brenda:  { sourire: 0.85, pep: true },
    brandy:  { sourire: 0.85, pep: true, decale: 1.7 },
    jeanmi:  { sourire: 0.5, ivre: true, paupieres: 0.6 },                        // tangue depuis 2009
    momo:    { sourire: 0.75, colere: 0.25, cuillere: true },                      // tapote sa cuillère en souriant
  };

  // ---------- Construction d'un personnage ----------
  function construire(id) {
    const o = (typeof PERSOS !== "undefined" && PERSOS[id] && PERSOS[id].dessin) || {};
    const peau = mat(o.peau || "#f1c6a0", { rugo: o.coiffure === "chauve" ? 0.35 : 0.65 });
    const peauOmbre = mat(o.ombre || "#d9a47c", { rugo: 0.7 });
    const habit = mat(o.vetement || "#333", { rugo: o.paillettes ? 0.3 : 0.75, metal: o.paillettes ? 0.45 : 0 });
    const cheveux = mat(o.cheveux || "#3a2414", { rugo: o.coiffure === "plaque" ? 0.2 : 0.8 });
    const P = {};                 // les pièces qu'on anime

    const racine = new THREE.Group();
    const corps = groupe(racine);
    P.corps = corps;

    // --- Le buste ---
    piece(corps, G.tronc, habit, [0, 0.6, 0], [1, 1, 0.72]);
    piece(corps, G.sphere, habit, [0, 1.1, 0], [0.62, 0.2, 0.38]);         // épaules arrondies
    piece(corps, G.cyl, peauOmbre, [0, 1.25, 0], [0.15, 0.3, 0.15]);       // cou
    if (o.chemise) {
      piece(corps, G.tri, mat(o.chemise), [0, 0.98, 0.34], [0.17, 0.42, 0.03], [0, 0, Math.PI]);
      if (o.vetement) { // revers de veste
        piece(corps, G.tri, mat(o.vetement, { rugo: 0.5 }), [-0.17, 0.92, 0.37], [0.08, 0.4, 0.02], [0, 0, Math.PI + 0.25]);
        piece(corps, G.tri, mat(o.vetement, { rugo: 0.5 }), [0.17, 0.92, 0.37], [0.08, 0.4, 0.02], [0, 0, Math.PI - 0.25]);
      }
    }
    if (o.noeud) {
      const n = mat(o.noeud, { rugo: 0.4 });
      piece(corps, G.cone, n, [-0.09, 1.12, 0.38], [0.07, 0.14, 0.04], [0, 0, -Math.PI / 2]);
      piece(corps, G.cone, n, [0.09, 1.12, 0.38], [0.07, 0.14, 0.04], [0, 0, Math.PI / 2]);
      piece(corps, G.petite, n, [0, 1.12, 0.39], 0.045);
    }
    if (o.chaine) {
      piece(corps, G.anneau, mat("#ffd36b", OR), [0, 1.0, 0.12], [0.3, 0.3, 0.3], [1.15, 0, 0]);
      piece(corps, G.disque, mat("#ffd36b", OR), [0, 0.74, 0.37], [0.08, 0.02, 0.08], [Math.PI / 2, 0, 0]);
    }
    if (o.perles) {
      const blanc = mat("#fffaf0", { rugo: 0.15, metal: 0.1 });
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * Math.PI;
        piece(corps, G.petite, blanc, [Math.cos(a) * 0.26, 1.04 - Math.sin(a) * 0.17, 0.34 + Math.sin(a) * 0.04], 0.035);
      }
    }
    if (o.collier) { // collier de fleurs (enterrement de vie de garçon)
      const couleurs = ["#ff4fd8", "#ffe14d", "#39ff88", "#ff7a3a"];
      for (let i = 0; i <= 10; i++) {
        const a = (i / 10) * Math.PI;
        piece(corps, G.pompon, mat(couleurs[i % 4], { plat: true }), [Math.cos(a) * 0.3, 1.06 - Math.sin(a) * 0.2, 0.33 + Math.sin(a) * 0.05], 0.06);
      }
    }
    P.eclats = [];
    if (o.paillettes) {
      const brillant = mat("#ffffff", { emissif: "#ffffff", rugo: 0.2 });
      for (let i = 0; i < 16; i++) {
        const a = -1.1 + ((i * 0.618) % 1) * 2.2, h = 0.25 + ((i * 0.37) % 1) * 0.8;
        const r = 0.5 + 0.1 * (1 - h);
        P.eclats.push(piece(corps, G.eclat, brillant, [Math.sin(a) * r, h, Math.cos(a) * r * 0.72 + 0.01], 0.025));
      }
    }
    if (o.tablier) { // le tablier de boucher de Momo (avec des taches… de ketchup, promis)
      const toile = mat("#ece6d6", { rugo: 0.9 });
      piece(corps, G.box, toile, [0, 0.55, 0.39], [0.7, 0.95, 0.03]);
      piece(corps, G.box, toile, [-0.2, 1.08, 0.33], [0.06, 0.32, 0.02], [0.3, 0, 0]);
      piece(corps, G.box, toile, [0.2, 1.08, 0.33], [0.06, 0.32, 0.02], [0.3, 0, 0]);
      const tache = mat("#8a1a1a", { rugo: 0.9 });
      piece(corps, G.petite, tache, [0.15, 0.7, 0.41], [0.08, 0.06, 0.01]);
      piece(corps, G.petite, tache, [-0.12, 0.4, 0.41], [0.05, 0.07, 0.01]);
      piece(corps, G.petite, tache, [0.05, 0.25, 0.41], [0.03, 0.03, 0.01]);
    }

    // --- La tête ---
    const tete = groupe(corps, [0, 1.3, 0]);
    P.tete = tete;
    piece(tete, G.sphere, peau, [0, 0.45, 0], [0.46, 0.52, 0.45]);
    piece(tete, G.sphere, peauOmbre, [-0.46, 0.45, 0], [0.07, 0.11, 0.06]);  // oreilles
    piece(tete, G.sphere, peauOmbre, [0.46, 0.45, 0], [0.07, 0.11, 0.06]);
    if (o.barbe) piece(tete, G.sphere, mat("#2a1e18", { opacite: 0.2 }), [0, 0.25, 0.07], [0.43, 0.24, 0.4]); // barbe de trois jours
    if (o.joues) {
      const rose = mat("#ff7a7a", { opacite: 0.45 });
      piece(tete, G.sphere, rose, [-0.25, 0.33, 0.37], [0.08, 0.05, 0.02], [0, -0.5, 0]);
      piece(tete, G.sphere, rose, [0.25, 0.33, 0.37], [0.08, 0.05, 0.02], [0, 0.5, 0]);
    }
    if (o.grainDeBeaute) piece(tete, G.petite, mat("#5a2a1a"), [0.17, 0.27, 0.41], 0.014);

    // Les yeux : chaque œil est un groupe qu'on écrase pour cligner
    P.yeux = []; P.pupilles = [];
    const grands = !!o.maquillage;
    for (const cote of [-1, 1]) {
      const oeil = groupe(tete, [cote * 0.16, 0.5, 0.39]);
      const r = grands ? 0.095 : 0.075;
      if (grands) piece(oeil, G.sphere, mat(o.maquillage, { opacite: 0.6 }), [0, 0.04, -0.02], [0.13, 0.09, 0.05]); // fard
      piece(oeil, G.sphere, mat("#ffffff", { rugo: 0.2 }), [0, 0, 0], [r, r, r * 0.6]);
      const pup = groupe(oeil, [o.louche ? -cote * 0.025 : 0, -0.005, r * 0.5]);
      if (grands) piece(pup, G.sphere, mat(o.iris || "#3a8fd8", { rugo: 0.2 }), [0, 0, 0], [0.055, 0.055, 0.02]);
      piece(pup, G.sphere, mat("#141414", { rugo: 0.1 }), [0, 0, 0.01], grands ? [0.028, 0.028, 0.015] : [0.038, 0.038, 0.02]);
      piece(pup, G.petite, mat("#ffffff", { emissif: "#ffffff" }), [0.015, 0.018, 0.025], 0.011);
      if (grands) for (let k = 0; k < 3; k++) // cils
        piece(oeil, G.box, mat("#141414"), [cote * (0.05 + k * 0.03), 0.075 - k * 0.012, 0.03], [0.012, 0.05, 0.01], [0, 0, cote * (-0.6 - k * 0.3)]);
      P.yeux.push(oeil);
      P.pupilles.push({ g: pup, x: pup.position.x, y: pup.position.y });
    }
    // Lunettes
    if (o.lunettes === "soleil") {
      const verre = mat(o.verres || "#111111", { rugo: 0.1, metal: 0.4 });
      piece(tete, G.box, verre, [-0.16, 0.5, 0.45], [0.21, 0.12, 0.03]);
      piece(tete, G.box, verre, [0.16, 0.5, 0.45], [0.21, 0.12, 0.03]);
      piece(tete, G.box, mat("#111111"), [0, 0.53, 0.45], [0.12, 0.02, 0.02]);
      piece(tete, G.box, mat("#111111"), [-0.33, 0.52, 0.25], [0.02, 0.02, 0.4], [0, -0.5, 0]);
      piece(tete, G.box, mat("#111111"), [0.33, 0.52, 0.25], [0.02, 0.02, 0.4], [0, 0.5, 0]);
      piece(tete, G.box, mat("#ffffff", { opacite: 0.5 }), [-0.2, 0.53, 0.467], [0.06, 0.015, 0.005], [0, 0, 0.4]);
    } else if (o.lunettes === "rondes") {
      const orM = mat("#c9a24a", OR);
      piece(tete, G.anneau, orM, [-0.16, 0.5, 0.45], 0.11);
      piece(tete, G.anneau, orM, [0.16, 0.5, 0.45], 0.11);
      piece(tete, G.box, orM, [0, 0.5, 0.46], [0.1, 0.015, 0.015]);
    } else if (o.lunettes === "monocle") {
      const orM = mat("#ffd36b", OR);
      piece(tete, G.anneau, orM, [0.16, 0.5, 0.46], 0.115);
      piece(tete, G.sphere, mat("#ffffff", { opacite: 0.18, rugo: 0.05 }), [0.16, 0.5, 0.455], [0.11, 0.11, 0.01]);
      piece(tete, G.cyl, orM, [0.26, 0.2, 0.38], [0.006, 0.6, 0.006], [0.2, 0, 0.25]);
    }
    // Sourcils
    const coulSourcils = mat(o.sourcils || o.cheveux || "#3a2414", { rugo: 0.9 });
    P.sourcils = [];
    if (o.monosourcil) {
      P.sourcils.push(piece(tete, G.box, coulSourcils, [0, 0.63, 0.43], [0.38, 0.045, 0.04]));
    } else {
      for (const cote of [-1, 1]) P.sourcils.push(piece(tete, G.box, coulSourcils, [cote * 0.16, 0.63, 0.43], [0.17, 0.035, 0.03]));
    }
    // Nez
    piece(tete, G.sphere, o.nezRouge ? mat("#e0475b", { rugo: 0.3 }) : peauOmbre, [0, 0.38, 0.47], o.groNez || o.nezRouge ? [0.1, 0.09, 0.08] : [0.06, 0.07, 0.06]);
    // Moustache
    if (o.moustache) {
      const mm = mat(o.moustache, { rugo: 0.9 });
      piece(tete, G.sphere, mm, [-0.1, 0.3, 0.45], [0.12, 0.04, 0.04], [0, 0.35, -0.25]);
      piece(tete, G.sphere, mm, [0.1, 0.3, 0.45], [0.12, 0.04, 0.04], [0, -0.35, 0.25]);
    }
    // Bouche : un intérieur sombre qui s'ouvre + des lèvres en arc (sourire ou grimace)
    const bouche = groupe(tete, [0, 0.22, 0.41]);
    P.bouche = bouche;
    P.interieur = piece(bouche, G.sphere, mat("#3a0d0d", { rugo: 0.9 }), [0, 0, 0], [0.1, 0.015, 0.04]);
    P.levres = piece(bouche, G.arc, mat(o.bouche === "rouge" ? "#d4142f" : "#9a4040", { rugo: 0.4 }), [0, 0, 0.025], [0.1, 0.1, 0.1], [0, 0, Math.PI]);
    P.dents = groupe(bouche, [0, 0, 0.02]);
    if (o.bouche === "dent-or") {
      piece(P.dents, G.box, mat("#ffd36b", OR), [-0.02, 0, 0], [0.035, 0.035, 0.02]);
      piece(P.dents, G.box, mat("#ffffff"), [0.025, 0, 0], [0.035, 0.035, 0.02]);
    } else if (o.bouche === "dents") {
      piece(P.dents, G.box, mat("#f5edc8"), [-0.03, 0, 0], [0.03, 0.035, 0.02]);
      piece(P.dents, G.box, mat("#e8dca0"), [0.03, -0.005, 0], [0.03, 0.045, 0.02]);
    }
    if (o.cureDent) P.cureDent = piece(bouche, G.cyl, mat("#d9b36b"), [0.13, 0.01, 0.05], [0.008, 0.2, 0.008], [0, 0, 1.25]);
    if (o.piercing) piece(bouche, G.anneau, mat("#cccccc", OR), [0.07, -0.03, 0.03], 0.025, [0, 0.4, 0]);
    // Goutte de sueur (Gérard transpire, toujours)
    if (o.sueur) P.goutte = piece(tete, G.sphere, mat("#8fd0ff", { opacite: 0.85, rugo: 0.05 }), [0.3, 0.75, 0.33], [0.03, 0.045, 0.03]);

    // --- Coiffures et chapeaux ---
    const c = o.coiffure;
    if (c === "chauve") {
      piece(tete, G.sphere, cheveux, [-0.44, 0.45, -0.05], [0.07, 0.14, 0.2]);
      piece(tete, G.sphere, cheveux, [0.44, 0.45, -0.05], [0.07, 0.14, 0.2]);
    } else if (c === "crete") {
      piece(tete, G.calotte, mat("#222222", { rugo: 0.95 }), [0, 0.45, 0], [0.475, 0.535, 0.465], [-0.35, 0, 0]);
      for (let i = -2; i <= 3; i++) {
        const a = i * 0.36 - 0.15;
        piece(tete, G.cone, cheveux, [0, 0.45 + Math.cos(a) * 0.68, -Math.sin(a) * 0.62], [0.08, 0.5, 0.06], [-a, 0, 0]);
      }
    } else if (c === "permanente") {
      for (const phi of [0.15, 0.62, 1.08, 1.5]) {
        const n = phi < 0.3 ? 3 : 11;
        for (let k = 0; k < n; k++) {
          const th = (k / n) * Math.PI * 2 + phi;
          const x = Math.sin(phi) * Math.sin(th), y = Math.cos(phi), z = Math.sin(phi) * Math.cos(th);
          if (z > 0.35 && phi > 0.5) continue;        // on laisse le visage libre
          piece(tete, G.sphere, cheveux, [x * 0.5, 0.47 + y * 0.52, z * 0.48 - 0.03], 0.17);
        }
      }
    } else if (c === "plaque") {
      piece(tete, G.calotte, cheveux, [0, 0.45, -0.02], [0.49, 0.56, 0.49], [-0.45, 0, 0]);
      piece(tete, G.sphere, cheveux, [0, 0.55, -0.22], [0.42, 0.4, 0.3]);
    } else if (c === "casquette") {
      const cas = groupe(tete, [0, 0.45, 0]);
      cas.rotation.y = 1.0;                      // casquette de travers, évidemment
      piece(cas, G.demi, cheveux, [0, 0.12, 0], [0.5, 0.48, 0.5]);
      piece(cas, G.disque, cheveux, [0, 0.14, 0.52], [0.26, 0.025, 0.24]);
      piece(cas, G.disque, mat("#ffd36b", OR), [0, 0.4, 0.38], [0.07, 0.015, 0.07], [1.0, 0, 0]);
    } else if (c === "bob") {
      const bob = groupe(tete, [0, 0.8, 0]);
      bob.rotation.z = -0.12;
      piece(bob, G.couronne, cheveux, [0, 0.08, 0], [1.05, 1, 1.05]);
      piece(bob, G.disque, cheveux, [0, -0.08, 0], [0.7, 0.03, 0.7]);
      piece(bob, G.cyl, mat("#d4c070"), [0, -0.02, 0], [0.5, 0.06, 0.5]);
    } else if (c === "plumes") {
      const ch = groupe(tete, [0, 0.86, 0]);
      ch.rotation.z = 0.15;
      const violet = mat("#7a1f8f", { rugo: 0.5 });
      piece(ch, G.disque, violet, [0, 0, 0], [0.78, 0.04, 0.78]);
      piece(ch, G.couronne, violet, [0, 0.17, 0], [0.95, 1, 0.95]);
      piece(ch, G.sphere, mat("#ffe14d", { rugo: 0.2, metal: 0.5 }), [0.25, 0.2, 0.36], 0.06);
      P.plumes = [
        piece(ch, G.sphere, mat("#ff4fd8"), [-0.15, 0.6, -0.05], [0.07, 0.5, 0.03], [0, 0, 0.45]),
        piece(ch, G.sphere, mat("#ffe14d"), [0.12, 0.65, -0.1], [0.07, 0.52, 0.03], [0, 0, -0.35]),
        piece(ch, G.sphere, mat("#4fc8ff"), [0, 0.7, -0.15], [0.06, 0.55, 0.03], [0, 0, 0.05]),
      ];
    } else if (c === "brushing") {
      piece(tete, G.sphere, cheveux, [0, 0.52, -0.12], [0.64, 0.66, 0.52]);                 // le volume
      piece(tete, G.calotte, cheveux, [0, 0.48, 0.02], [0.5, 0.56, 0.5], [-0.2, 0, 0]);     // la frange
      piece(tete, G.sphere, cheveux, [-0.5, 0.05, -0.02], [0.2, 0.45, 0.22], [0, 0, -0.15]); // boucles sur les épaules
      piece(tete, G.sphere, cheveux, [0.5, 0.05, -0.02], [0.2, 0.45, 0.22], [0, 0, 0.15]);
      piece(tete, G.sphere, mat("#fff4b0", { rugo: 0.4 }), [-0.18, 0.96, 0.22], [0.14, 0.05, 0.08], [0, 0, 0.4]);
      piece(tete, G.anneau, mat(o.pompons || "#ff4fd8"), [0.3, 0.92, 0.05], 0.09, [0.4, 0, 0.6]); // chouchou
    } else if (c === "visiere") {
      piece(tete, G.calotte, cheveux, [0, 0.45, -0.02], [0.49, 0.55, 0.48], [-0.3, 0, 0]);
      piece(tete, G.sphere, cheveux, [0, 0.62, -0.5], [0.14, 0.16, 0.14]);                  // chignon
      piece(tete, G.sphere, cheveux, [0, 0.38, -0.6], [0.1, 0.25, 0.1], [-0.3, 0, 0]);      // queue de cheval
      piece(tete, G.anneau, mat("#0a8a45"), [0, 0.74, 0], [0.47, 0.46, 0.5], [Math.PI / 2 - 0.25, 0, 0]);
      piece(tete, G.visiere, mat("#18c46a", { opacite: 0.6, rugo: 0.1 }), [0, 0.74, 0.08], [0.48, 0.02, 0.62], [-0.25, 0, 0]);
    } else if (c === "bandana") {
      piece(tete, G.calotte, cheveux, [0, 0.45, 0], [0.49, 0.55, 0.48], [-0.25, 0, 0]);
      const blanc = mat("#ffffff");
      for (let i = 0; i < 6; i++) piece(tete, G.petite, blanc, [Math.sin(i * 1.1) * 0.35, 0.85 + (i % 2) * 0.05, Math.cos(i * 1.1) * 0.25 + 0.05], 0.025);
      piece(tete, G.sphere, cheveux, [0, 0.62, -0.5], [0.09, 0.08, 0.08]);
      piece(tete, G.sphere, cheveux, [0.06, 0.48, -0.52], [0.05, 0.16, 0.03], [0, 0, 0.3]);
      piece(tete, G.sphere, cheveux, [-0.06, 0.47, -0.52], [0.05, 0.16, 0.03], [0, 0, -0.3]);
    }

    // --- Les bras (épaule → coude → main) ---
    const manche = o.brasPeau ? peau : o.gants ? mat("#141414", { rugo: 0.4 }) : habit;
    P.bras = [];
    for (const cote of [-1, 1]) {
      const epaule = groupe(corps, [cote * 0.6, 1.05, 0]);
      piece(epaule, G.sphere, o.brasPeau ? habit : manche, [0, 0, 0], 0.16);
      piece(epaule, G.cyl, manche, [0, -0.28, 0], [0.13, 0.56, 0.13]);
      const coude = groupe(epaule, [0, -0.55, 0]);
      piece(coude, G.sphere, manche, [0, 0, 0], 0.125);
      piece(coude, G.cyl, manche, [0, -0.25, 0], [0.11, 0.5, 0.11]);
      const main = groupe(coude, [0, -0.55, 0]);
      if (o.pompons) {
        piece(main, G.pompon, mat(o.pompons, { plat: true, rugo: 0.5 }), [0, -0.08, 0], 0.26);
      } else {
        piece(main, G.sphere, o.gants ? manche : peau, [0, 0, 0], [0.12, 0.13, 0.1]);
        piece(main, G.sphere, o.gants ? manche : peau, [-cote * 0.06, 0.04, 0.07], [0.04, 0.06, 0.04]); // pouce
      }
      if (o.cuillere && cote === 1) { // la grande cuillère de Momo (« pour les reins »)
        const metal = mat("#d8dde3", { rugo: 0.2, metal: 0.9 });
        piece(main, G.cyl, metal, [0, -0.02, 0.2], [0.025, 0.4, 0.025], [Math.PI / 2, 0, 0]);
        piece(main, G.sphere, metal, [0, 0.0, 0.48], [0.09, 0.03, 0.13]);
      }
      P.bras.push({ epaule, coude, cote });
    }

    racine.userData = { P, caractere: CARACTERES[id] || {}, id };
    scene.add(racine);
    return racine;
  }

  // ---------- Les animations ----------
  const lerp = (a, b, t) => a + (b - a) * t;
  // enveloppe : monte vite, tient, redescend (0 → 1 → 0)
  const enveloppe = (u, entree = 0.15, sortie = 0.3) => Math.max(0, Math.min(1, u / entree, (1 - u) / sortie));
  const DUREES = { parle: 0.9, pet: 1.4, joie: 1.9, rage: 1.8, triste: 2.2, choc: 1.5, distribue: 0.5, lance: 1.0, bisou: 1.7 };

  function animer(p, t) {
    const { P, caractere: C } = p.modele.userData;
    const v = C.vitesse || 1, s = p.graine;
    const ampl = C.calme ? 0.35 : 1;

    // Pose de repos
    const pose = {
      y: 0, rx: 0, ry: 0, rz: 0, respire: 0,
      hx: C.menton || 0, hy: 0, hz: C.penche || 0,
      ouvert: 0.015, sourire: C.sourire ?? 0.3, colere: C.colere || 0, sourcilsY: 0,
      yeux: C.paupieres || 1, tailleYeux: 1, pupX: 0, pupY: 0, clinG: 1, coin: C.coin || 0,
      bras: [{ x: -0.3, z: -0.18, c: -1.3 }, { x: -0.3, z: 0.18, c: -1.3 }],
    };
    const [bG, bD] = pose.bras;

    // Respiration + regard qui se promène
    pose.respire = Math.sin(t * 1.7 * v + s) * 0.018;
    pose.y += Math.sin(t * 1.7 * v + s) * 0.012;
    pose.hy += Math.sin(t * 0.45 * v + s * 2) * 0.16 * ampl;
    pose.hx += Math.sin(t * 0.6 * v + s) * 0.04 * ampl;
    pose.pupX = Math.sin(t * 0.45 * v + s * 2) * 0.015;
    // Clignement des yeux (toutes les 2 à 5 secondes, plus vite pour Rain Woman qui compte)
    const periode = C.compte ? 1.6 : 3.2 + (s % 1.5);
    if ((t + s) % periode < 0.13) pose.yeux = 0.08;

    // Le caractère de chacun
    if (C.nerveux) { pose.hy += Math.sin(t * 13 + s) * 0.05; pose.y += Math.abs(Math.sin(t * 6)) * 0.025; bD.c += Math.sin(t * 9) * 0.15; }
    if (C.compte) pose.pupX = (Math.floor(t * 3.3 + s) % 3 - 1) * 0.022;   // les yeux sautent : 1, 2, 3…
    if (C.ivre) { pose.rz += Math.sin(t * 0.9 + s) * 0.07; pose.hz += Math.sin(t * 0.9 + s + 1) * 0.12; pose.ry += Math.sin(t * 0.5) * 0.1; }
    if (C.pep) { pose.y += Math.abs(Math.sin(t * 3.2 + (C.decale || 0))) * 0.03; pose.hz += Math.sin(t * 3.2 + (C.decale || 0)) * 0.06; }
    if (C.cuillere) { bD.x = -0.55; bD.c = -1.5 + Math.max(0, Math.sin(t * 4)) * 0.4; }  // tapote sa cuillère
    if (C.machouille && P.cureDent) P.cureDent.rotation.z = 1.25 + Math.sin(t * 5) * 0.2;
    if (P.goutte) { // la goutte de sueur glisse le long du front
      const g = (t * (p.stress ? 1.3 : 0.45) + s) % 1;
      P.goutte.position.set(0.3 + g * 0.03, 0.78 - g * 0.32, 0.33 + g * 0.06);
      P.goutte.visible = g < 0.92;
    }
    P.eclats.forEach((e, i) => { e.scale.setScalar(0.012 + 0.022 * Math.abs(Math.sin(t * 3 + i * 1.7))); e.rotation.y = t * 2 + i; });
    if (P.plumes) P.plumes.forEach((pl, i) => (pl.rotation.x = Math.sin(t * 2 + i) * 0.08));

    // Ambiance de groupe (les Jumelles)
    if (p.el.closest(".danse")) {
      const w = t * 7.85 + (C.decale || 0);
      pose.y += Math.abs(Math.sin(w)) * 0.07; pose.rz += Math.sin(w) * 0.12; pose.sourire = 1;
      bD.z = 1.7 + Math.sin(w) * 0.9; bD.c = -0.4; bD.x = 0;
      bG.z = -(1.7 + Math.sin(w + Math.PI) * 0.9); bG.c = -0.4; bG.x = 0;
    } else if (p.el.closest(".encourage")) {
      const w = t * 6.3 + (C.decale || 0);
      pose.y += Math.abs(Math.sin(w)) * 0.05;
      bD.z = 1.1 + Math.sin(w) * 0.6; bD.c = -0.5; bD.x = -0.1;
      bG.z = -(1.1 + Math.sin(w + 1) * 0.6); bG.c = -0.5; bG.x = -0.1;
    }

    // Réaction en cours
    const r = p.reaction;
    if (r) {
      const u = (t - r.t0) / r.duree;
      if (u >= 1) p.reaction = null;
      else reaction(r.type, u, t, pose);
    }

    // La bouche qui parle
    if (t < p.parleJusqua) {
      const e = Math.min(1, (p.parleJusqua - t) / 0.2);
      pose.ouvert += (0.02 + 0.035 * Math.abs(Math.sin(t * 17 + Math.sin(t * 5)))) * e;
      pose.hx += Math.sin(t * 7) * 0.035 * e;
    }

    appliquer(P, pose);
  }

  function reaction(type, u, t, pose) {
    const e = enveloppe(u);
    const [bG, bD] = pose.bras;
    switch (type) {
      case "joie": {          // bras en l'air, petits sauts, grand sourire
        pose.y += Math.abs(Math.sin(u * Math.PI * 5)) * 0.12 * e;
        pose.sourire = lerp(pose.sourire, 1, e); pose.ouvert += 0.06 * e; pose.yeux = lerp(pose.yeux, 0.45, e);
        pose.colere = lerp(pose.colere, 0, e); pose.sourcilsY += 0.03 * e;
        bD.z = lerp(bD.z, 2.6 + Math.sin(t * 14) * 0.15, e); bD.c = lerp(bD.c, -0.35, e); bD.x = lerp(bD.x, 0, e);
        bG.z = lerp(bG.z, -2.6 - Math.sin(t * 14 + 1) * 0.15, e); bG.c = lerp(bG.c, -0.35, e); bG.x = lerp(bG.x, 0, e);
        break;
      }
      case "rage": {          // secoue la tête, fronce les sourcils, tape du poing
        pose.hy += Math.sin(u * Math.PI * 7) * 0.3 * e;
        pose.colere = lerp(pose.colere, 1.2, e); pose.sourire = lerp(pose.sourire, -1, e); pose.sourcilsY -= 0.03 * e;
        pose.rz += Math.sin(t * 30) * 0.015 * e;
        const poing = Math.max(0, Math.sin(u * Math.PI * 4));
        bD.x = lerp(bD.x, -1.0 + poing * 0.5, e); bD.c = lerp(bD.c, -1.4, e);
        bG.x = lerp(bG.x, -0.6, e); bG.c = lerp(bG.c, -1.7, e);
        break;
      }
      case "triste": {        // tête basse, épaules qui tombent
        pose.hx += 0.32 * e; pose.y -= 0.05 * e; pose.rx += 0.06 * e;
        pose.sourire = lerp(pose.sourire, -0.9, e); pose.colere = lerp(pose.colere, -0.8, e); pose.yeux = lerp(pose.yeux, 0.6, e);
        bD.x = lerp(bD.x, 0, e); bD.c = lerp(bD.c, -0.3, e); bD.z = lerp(bD.z, 0.08, e);
        bG.x = lerp(bG.x, 0, e); bG.c = lerp(bG.c, -0.3, e); bG.z = lerp(bG.z, -0.08, e);
        break;
      }
      case "choc": {          // gros yeux, bouche en O, mains sur les joues
        pose.tailleYeux = lerp(1, 1.4, e); pose.ouvert = lerp(pose.ouvert, 0.085, e); pose.sourire = lerp(pose.sourire, 0, e);
        pose.sourcilsY += 0.07 * e; pose.colere = lerp(pose.colere, -0.4, e); pose.rx -= 0.1 * e;
        bD.x = lerp(bD.x, -1.5, e); bD.z = lerp(bD.z, -0.35, e); bD.c = lerp(bD.c, -1.75, e);
        bG.x = lerp(bG.x, -1.5, e); bG.z = lerp(bG.z, 0.35, e); bG.c = lerp(bG.c, -1.75, e);
        break;
      }
      case "pet": {           // se soulève, se tortille, ferme les yeux… très gêné
        pose.y += 0.07 * e; pose.rz += Math.sin(u * Math.PI * 8) * 0.07 * e;
        pose.yeux = lerp(pose.yeux, 0.12, e); pose.sourire = lerp(pose.sourire, 0.4, e); pose.sourcilsY += 0.05 * e;
        bD.x = lerp(bD.x, 0.3, e); bD.c = lerp(bD.c, -0.6, e);
        break;
      }
      case "distribue": {     // envoie une carte d'un geste du poignet
        const g = Math.sin(u * Math.PI);
        bD.x = lerp(bD.x, -1.05, g); bD.z = lerp(bD.z, -0.3, g); bD.c = lerp(bD.c, -0.35, g);
        pose.ry -= 0.15 * g; pose.hy -= 0.1 * g;
        break;
      }
      case "lance": {         // lance la bille de la roulette
        const g = Math.sin(u * Math.PI);
        bD.x = lerp(bD.x, -1.3, g); bD.c = lerp(bD.c, -0.5, g); bD.z = bD.z + Math.sin(u * Math.PI * 2) * 0.35 * g;
        pose.ry += 0.2 * g; pose.hy += 0.25 * g;
        break;
      }
      case "bisou": {         // main sur la bouche, puis on souffle le bisou
        const a = u < 0.5 ? enveloppe(u * 2, 0.4, 0.01) : 1, b = u < 0.5 ? 0 : Math.sin((u - 0.5) * 2 * Math.PI / 2);
        const fin = enveloppe(u, 0.1, 0.2);
        bD.x = lerp(bD.x, lerp(-1.6, -1.2, b), fin * a); bD.z = lerp(bD.z, lerp(-0.25, 0.3, b), fin); bD.c = lerp(bD.c, lerp(-2.1, -0.4, b), fin);
        pose.ouvert = lerp(pose.ouvert, 0.035, fin); pose.sourire = lerp(pose.sourire, 0.1, fin);
        pose.clinG = lerp(1, 0.1, fin); pose.hz -= 0.12 * fin;
        break;
      }
    }
  }

  function appliquer(P, pose) {
    P.corps.position.y = pose.y;
    P.corps.rotation.set(pose.rx, pose.ry, pose.rz);
    P.corps.scale.set(1 + pose.respire * 0.5, 1 + pose.respire, 1 + pose.respire * 0.5);
    P.tete.rotation.set(pose.hx, pose.hy, pose.hz);
    P.yeux.forEach((oeil, i) => {
      const ouv = i === 0 ? Math.min(pose.yeux, pose.clinG) : pose.yeux;
      oeil.scale.set(pose.tailleYeux, Math.max(0.05, ouv) * pose.tailleYeux, 1);
    });
    P.pupilles.forEach((pp) => { pp.g.position.x = pp.x + pose.pupX; pp.g.position.y = pp.y + pose.pupY; });
    P.sourcils.forEach((sc, i) => {
      sc.position.y = 0.63 + pose.sourcilsY - Math.abs(pose.colere) * 0.015;
      if (P.sourcils.length === 2) sc.rotation.z = (i === 0 ? -1 : 1) * pose.colere * 0.35;
    });
    const ouvert = Math.max(0.012, pose.ouvert);
    P.interieur.scale.y = ouvert;
    P.dents.position.y = ouvert * 0.55;
    P.dents.visible = ouvert > 0.03;
    const sr = Math.max(-1, Math.min(1, pose.sourire));
    P.levres.scale.y = 0.1 * (Math.abs(sr) < 0.08 ? 0.08 * Math.sign(sr || 1) : sr);
    P.levres.position.y = sr * 0.035 - ouvert * 0.6;
    P.bouche.rotation.z = pose.coin;
    pose.bras.forEach((b, i) => {
      const bras = P.bras[i];
      bras.epaule.rotation.set(b.x, 0, b.z);
      bras.coude.rotation.x = b.c;
    });
  }

  // ---------- La boucle d'affichage ----------
  function boucle(ms) {
    const t = ms / 1000;
    const vue = { h: window.innerHeight, w: window.innerWidth };
    for (const p of portraits) {
      if (!p.canvas.isConnected) { liberer(p); continue; }
      if (!p.canvas.offsetParent) continue;                 // écran caché
      const r = p.canvas.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vue.h || r.right < 0 || r.left > vue.w) continue;
      for (const q of portraits) q.modele.visible = q === p;
      animer(p, t);
      renderer.render(scene, camera);
      p.ctx.clearRect(0, 0, TAILLE, TAILLE);
      p.ctx.drawImage(renderer.domElement, 0, 0);
    }
    if (portraits.size) requestAnimationFrame(boucle);
    else boucleLancee = false;
  }

  function liberer(p) {
    portraits.delete(p);
    p.modele.visible = false;
    (reserve[p.id] = reserve[p.id] || []).push(p.modele);
    if (p.el._perso3d === p) p.el._perso3d = null;
  }

  // ---------- Ce que le reste du jeu utilise ----------
  function dessiner(conteneur, id) {
    if (!conteneur || !init()) return false;
    const deja = conteneur._perso3d;
    if (deja && deja.id === id && deja.canvas.isConnected && conteneur.contains(deja.canvas)) return true; // déjà là
    if (deja) liberer(deja);
    conteneur.innerHTML = "";
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = TAILLE;
    canvas.className = "perso-3d";
    conteneur.appendChild(canvas);
    const modele = (reserve[id] && reserve[id].pop()) || construire(id);
    const p = { el: conteneur, canvas, ctx: canvas.getContext("2d"), id, modele, graine: Math.random() * 10, reaction: null, parleJusqua: 0, stress: false };
    conteneur._perso3d = p;
    portraits.add(p);
    if (!boucleLancee) { boucleLancee = true; requestAnimationFrame(boucle); }
    return true;
  }

  function reagir(conteneur, type) {
    const p = conteneur && conteneur._perso3d;
    if (!p || !DUREES[type]) return;
    if (type === "parle") { parle(conteneur, 1600); return; }
    // une petite réaction (distribuer) n'interrompt pas une grosse émotion
    const t = performance.now() / 1000;
    if ((type === "distribue" || type === "lance") && p.reaction && p.reaction.type !== type && t - p.reaction.t0 < p.reaction.duree) return;
    p.reaction = { type, t0: t, duree: DUREES[type] };
    if (p.modele.userData.P.goutte) p.stress = type === "rage" || type === "choc";
  }

  function parle(conteneur, duree = 1600) {
    const p = conteneur && conteneur._perso3d;
    if (p) p.parleJusqua = performance.now() / 1000 + Math.min(duree, 3000) / 1000;
  }

  return { dessiner, reagir, parle, ok: () => init() };
})();

// =====================================================================
//  JEU — la boucle principale : avion → saut → combat → dernier debout
// =====================================================================

// Couleurs justes (sinon Three.js r149 les éclaircit toutes → image délavée)
THREE.ColorManagement.legacyMode = false;

// Dernière étape des effets d'image (qualité haute) : la même « pellicule » ACES que la qualité
// basse, puis un peu plus de saturation et de contraste, une ambiance chaude et un léger vignettage.
const EFFET_FINAL = {
  uniforms: {
    tDiffuse: { value: null },
    exposition: { value: 0.85 },   // comme renderer.toneMappingExposure
    saturation: { value: 1.07 },
    contraste: { value: 1.06 },
    chaleur: { value: new THREE.Vector3(1.03, 1.0, 0.95) },
    vignette: { value: 0.32 },
  },
  vertexShader: `varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float exposition, saturation, contraste, vignette; uniform vec3 chaleur;
    varying vec2 vUv;
    vec3 fitACES(vec3 v) { vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
    vec3 pelliculeACES(vec3 c) {
      const mat3 entree = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
      const mat3 sortie = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
      return clamp(sortie * fitACES(entree * (c * exposition / 0.6)), 0.0, 1.0);
    }
    vec3 versEcran(vec3 c) { return mix(c * 12.92, pow(c, vec3(1.0 / 2.4)) * 1.055 - 0.055, step(0.0031308, c)); }
    void main() {
      vec3 c = versEcran(pelliculeACES(texture2D(tDiffuse, vUv).rgb));
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, saturation);                 // couleurs plus franches
      c = (c - 0.5) * contraste + 0.5;                 // un peu plus de contraste
      c *= chaleur;                                    // ambiance chaude
      float d = length(vUv - 0.5) * 1.35;
      c *= 1.0 - vignette * smoothstep(0.45, 1.0, d);  // bords légèrement assombris
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

const Jeu = {
  etat: "menu",            // "menu" → "jeu" → "fin"   (+ "pause")
  temps: 0,
  combattants: [], moi: null,
  zone: null, avion: null,
  secousse: 0,
  difficulte: DIFFICULTES.normal,

  vivants() { return this.combattants.filter((c) => c.vivant); },

  // ---------- Démarrage ----------
  demarrer() {
    Son.init();
    Son.ambiance();
    Son.moteurAvion(true);
    $("#ecran-titre").classList.add("cache");
    const canvas = $("#jeu3d");
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true }));
    r.outputEncoding = THREE.sRGBEncoding;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.85;
    const Q = this.qualite;
    r.shadowMap.enabled = true;
    r.shadowMap.type = Q.effets ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    r.setPixelRatio(Math.min(devicePixelRatio, Q.pixels));
    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(0x9fd4ff);
    scene.fog = new THREE.Fog(0xa9dcff, 70, 160);
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.5, 800);

    // Lumière : un ciel doux + un soleil chaud de fin d'après-midi qui suit le joueur
    // (pour que les ombres restent nettes). Le sol renvoie un peu de vert chaud.
    scene.add(new THREE.HemisphereLight(0xd6ecff, 0x6a7a3a, 0.7));
    const soleil = (this.soleil = new THREE.DirectionalLight(0xffdcb0, 1.75));
    soleil.castShadow = true;
    soleil.shadow.mapSize.set(Q.ombres, Q.ombres);
    const sc = soleil.shadow.camera; sc.left = -40; sc.right = 40; sc.top = 40; sc.bottom = -40; sc.near = 1; sc.far = 120;
    soleil.shadow.bias = -0.0005;
    soleil.shadow.normalBias = 0.03;
    scene.add(soleil, soleil.target);

    Monde.generer(scene);
    Combat.init(scene);
    Combat.genererButinInitial();
    this.creerZoneVisuelle();
    this.creerViseur();

    // Les combattants : toi + les bots
    const noms = [...NOMS_BOTS].sort(() => Math.random() - 0.5);
    this.combattants = [];
    this.moi = new Combattant(scene, { nom: "Toi", joueur: true, couleur: 0xffe14d, costume: choixCostume });
    this.combattants.push(this.moi);
    for (let i = 0; i < NB_JOUEURS - 1; i++) {
      // Les costumes tournent pour qu'il y ait de tout sur l'île
      const costume = COSTUMES[(i + entier(0, COSTUMES.length - 1)) % COSTUMES.length].id;
      const c = new Combattant(scene, { nom: noms[i % noms.length], couleur: COULEURS_PERSOS[i % COULEURS_PERSOS.length], costume });
      Bots.equiper(c);
      this.combattants.push(c);
    }
    this.preparerAvion();
    this.preparerZone();
    Evenements.preparer(scene);
    Controles.init();
    Hud.init();
    this.etat = "jeu";
    bandeau("BOUM ISLAND", "Saute de l'avion quand tu veux ! (Espace ou clic)", 3500);
    this.dernier = performance.now();
    requestAnimationFrame((t) => this.boucle(t));
  },

  // ---------- L'avion ----------
  preparerAvion() {
    const a = Math.random() * Math.PI * 2;
    const av = (this.avion = { ax: Math.cos(a) * 125, az: Math.sin(a) * 125, bx: -Math.cos(a) * 125, bz: -Math.sin(a) * 125, t: 0, duree: 12, actif: true });
    av.angle = angleVers(av.ax, av.az, av.bx, av.bz);
    // Le modèle 3D de l'avion : le vrai (Blender) s'il est chargé, sinon l'ancien en formes de base
    const modele = Modeles.cloner("avion");
    if (modele) {
      av.helices = [Modeles.noeud(modele, "Helice_1"), Modeles.noeud(modele, "Helice_2")].filter(Boolean);
      modele.rotation.y = -av.angle;
      this.scene.add(modele);
      av.mesh = modele;
    } else this.construireAncienAvion(av);
    // Chaque bot choisit quand sauter et où atterrir
    for (const c of this.combattants) {
      if (c.joueur) continue;
      c.ia.sautA = hasard(0.12, 0.85);
    }
  },

  construireAncienAvion(av) {
    const g = new THREE.Group(), mat = (c) => Style3D.toon(c);
    const corps = new THREE.Mesh(new THREE.CapsuleGeometry(1.25, 10, 6, 16), mat(0xf7f3ea)); corps.rotation.z = Math.PI / 2;
    const contour = Style3D.contour(corps.geometry, 0.08); contour.rotation.z = Math.PI / 2;
    const bande = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.28, 2, 16), mat(0xff4d4d)); bande.rotation.z = Math.PI / 2; bande.position.x = 1;
    const ailes = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 17), mat(0xff4d4d)); ailes.position.y = -0.3;
    const aileron = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 6), mat(0xff4d4d)); aileron.position.set(-5.6, 0.6, 0);
    const queue = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3, 0.3), mat(0xffd23f)); queue.position.set(-5.6, 1.9, 0);
    const vitre = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), mat(0x3a6ad8)); vitre.position.set(5.6, 0.6, 0); vitre.scale.set(1, 0.6, 1);
    g.add(corps, contour, bande, ailes, aileron, queue, vitre);
    // Moteurs + hélices qui tournent
    av.helices = [];
    for (const cote of [-1, 1]) {
      const moteur = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 1.8, 12), mat(0x5a6070)); moteur.rotation.z = Math.PI / 2; moteur.position.set(1.4, -0.4, cote * 4.5);
      const helice = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.2, 0.3), mat(0x222222)); helice.position.set(2.4, -0.4, cote * 4.5);
      g.add(moteur, helice);
      av.helices.push(helice);
    }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.rotation.y = -av.angle;
    this.scene.add(g);
    av.mesh = g;
  },

  majAvion(dt) {
    const av = this.avion;
    if (!av.actif) return;
    av.t += dt;
    const k = av.t / av.duree;
    const x = av.ax + (av.bx - av.ax) * k, z = av.az + (av.bz - av.az) * k;
    av.mesh.position.set(x, 45, z);
    for (const h of av.helices) h.rotation.x += dt * 40;
    for (const c of this.combattants) {
      if (c.etat !== "avion") continue;
      c.x = x; c.z = z; c.y = 45;
      if (!c.joueur && k >= c.ia.sautA) this.faireSauter(c);
      if (c.joueur && k >= 0.93) { this.faireSauter(c); bandeau("Saut automatique !", "Tu as trop traîné…", 1800); }
    }
    if (k >= 1) { av.actif = false; this.scene.remove(av.mesh); }
  },

  sauter() { if (this.moi && this.moi.etat === "avion") { this.faireSauter(this.moi); Son.vent(); } },

  faireSauter(c) {
    c.etat = "chute"; c.y = 44;
    if (c.joueur) Son.moteurAvion(false);
    if (!c.joueur) {
      // Atterrissage visé : souvent une maison (il y a du butin), sinon un coin au hasard
      const maison = Math.random() < 0.55 ? choisir(Monde.maisons) : null;
      const p = maison ? { x: maison.x + hasard(-3, 3), z: maison.z + hasard(-3, 3) } : Monde.pointLibre(8, 1, 70);
      c.ia.atterrissage = p;
    }
  },

  majChute(c, dt) {
    let dx = 0, dz = 0;
    if (c.joueur) { const d = Controles.direction(); dx = d.x; dz = d.z; }
    else {
      const p = c.ia.atterrissage, d = distance(c.x, c.z, p.x, p.z);
      if (d > 1) { dx = (p.x - c.x) / d; dz = (p.z - c.z) / d; }
    }
    c.x += dx * 13 * dt; c.z += dz * 13 * dt;
    if (dx || dz) c.angle = Math.atan2(dz, dx);
    c.y -= 6.5 * dt;
    if (c.y <= 0) {
      c.y = 0; c.etat = "sol";
      const p = Monde.deplacer(c.x, c.z, 0, 0);
      c.x = p.x; c.z = p.z;
      if (!Monde.dansIle(c.x, c.z, 1)) { const a = Math.atan2(c.z, c.x), r = Monde.rayonIle(a) - 2; c.x = Math.cos(a) * r; c.z = Math.sin(a) * r; }
    }
  },

  // ---------- La zone ----------
  preparerZone() {
    const z = (this.zone = { cx: 0, cz: 0, r: 140, phase: "attente", indice: 0, finie: false });
    const p = PHASES_ZONE[0];
    const a = Math.random() * Math.PI * 2, d = Math.random() * 25;
    z.px = Math.cos(a) * d; z.pz = Math.sin(a) * d; z.pr = p.rayon;
    z.reste = p.attente; z.degats = 1;
  },

  majZone(dt) {
    const z = this.zone;
    if (!z.finie) this.rapprocherZone(dt);
    this.brulerHorsZone(dt);
  },

  rapprocherZone(dt) {
    const z = this.zone;
    z.reste -= dt;
    const p = PHASES_ZONE[z.indice];
    if (z.phase === "attente") {
      if (z.reste <= 0) {
        z.phase = "retrecit"; z.reste = p.retrecit;
        z.depart = { cx: z.cx, cz: z.cz, r: z.r };
        z.degats = p.degats;
        Son.zone();
        bandeau("La zone se referme !", "Cours vers le cercle blanc", 2200);
      } else if (z.reste < 10 && z.reste + dt >= 10) Son.zone();
    } else {
      const k = 1 - Math.max(0, z.reste) / p.retrecit;
      z.cx = z.depart.cx + (z.px - z.depart.cx) * k;
      z.cz = z.depart.cz + (z.pz - z.depart.cz) * k;
      z.r = z.depart.r + (z.pr - z.depart.r) * k;
      if (z.reste <= 0) {
        z.indice++;
        if (z.indice >= PHASES_ZONE.length) { z.finie = true; z.degats = PHASES_ZONE[PHASES_ZONE.length - 1].degats; return; }
        const n = PHASES_ZONE[z.indice];
        // Le prochain cercle est entièrement à l'intérieur de l'actuel
        const a = Math.random() * Math.PI * 2, d = Math.random() * Math.max(0, z.r - n.rayon);
        z.px = z.cx + Math.cos(a) * d; z.pz = z.cz + Math.sin(a) * d; z.pr = n.rayon;
        z.phase = "attente"; z.reste = n.attente;
      }
    }
  },

  // Ceux qui sont dehors perdent de la vie (à la fin, la zone est partout)
  brulerHorsZone(dt) {
    const z = this.zone;
    this.tickZone = (this.tickZone || 0) + dt;
    if (this.tickZone >= 1) {
      this.tickZone = 0;
      // Les plus faibles d'abord : le dernier debout gagne, même si la zone touche tout le monde
      for (const c of [...this.combattants].sort((a, b) => a.pv - b.pv)) {
        if (z.finie && this.vivants().length <= 1) break;
        if (c.vivant && c.etat === "sol" && distance(c.x, c.z, z.cx, z.cz) > z.r) {
          const surBouclier = c.bouclier; c.bouclier = 0; // la zone ignore le bouclier
          c.recevoirDegats(z.degats, null, "zone");
          if (c.vivant) c.bouclier = surBouclier;
        }
      }
    }
  },

  creerZoneVisuelle() {
    // Un grand mur violet transparent autour du cercle + un cercle blanc au sol pour la prochaine zone
    const mur = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 50, 128, 1, true),
      new THREE.ShaderMaterial({
        transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { uTemps: Style3D.uniforms.uTemps },
        vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `uniform float uTemps; varying vec2 vUv; void main() {
          float bandes = smoothstep(0.35, 0.5, fract(vUv.x * 160.0 + vUv.y * 6.0 - uTemps * 0.8)) * 0.5;
          float bas = 1.0 - smoothstep(0.0, 0.55, vUv.y);
          float a = (0.16 + bandes * 0.18) * (0.35 + bas) + smoothstep(0.03, 0.0, vUv.y) * 0.5;
          gl_FragColor = vec4(mix(vec3(0.55, 0.2, 1.0), vec3(1.0, 0.45, 0.95), bandes), a); }`,
      }));
    mur.position.y = 20;
    this.scene.add(mur);
    const pts = [];
    for (let i = 0; i <= 96; i++) { const a = (i / 96) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a))); }
    const cercle = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
    cercle.position.y = 0.15;
    this.scene.add(cercle);
    this.zoneVisuelle = { mur, cercle };
  },
  majZoneVisuelle() {
    const z = this.zone, v = this.zoneVisuelle;
    v.mur.position.set(z.cx, 20, z.cz); v.mur.scale.set(Math.max(0.1, z.r), 1, Math.max(0.1, z.r));
    v.cercle.visible = !z.finie;
    v.cercle.position.set(z.px, 0.15, z.pz); v.cercle.scale.set(Math.max(0.1, z.pr), 1, Math.max(0.1, z.pr));
  },

  // ---------- Viseur : un rond au sol là où tu vises + une ligne fine ----------
  creerViseur() {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthTest: false });
    const rond = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.46, 24), mat);
    rond.rotation.x = -Math.PI / 2; rond.renderOrder = 5;
    const point = new THREE.Mesh(new THREE.CircleGeometry(0.08, 10), mat); point.rotation.x = -Math.PI / 2; point.renderOrder = 5;
    const ligne = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(1, 0, 0)]),
      new THREE.LineDashedMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, dashSize: 0.5, gapSize: 0.35, depthTest: false }));
    ligne.renderOrder = 5;
    this.scene.add(rond, point, ligne);
    this.viseur = { rond, point, ligne };
  },
  majViseur() {
    const v = this.viseur, moi = this.moi;
    const montre = moi.vivant && moi.etat === "sol" && !Controles.tactile && this.etat === "jeu";
    v.rond.visible = v.point.visible = v.ligne.visible = montre;
    if (!montre) return;
    const portee = moi.def.melee ? 2.5 : moi.def.portee;
    const d = Math.min(portee, distance(moi.x, moi.z, Controles.viseeX, Controles.viseeZ));
    const x = moi.x + Math.cos(moi.angle) * d, z = moi.z + Math.sin(moi.angle) * d;
    v.rond.position.set(x, 0.12, z); v.point.position.set(x, 0.12, z);
    v.rond.scale.setScalar(1 + Math.sin(this.temps * 6) * 0.06);
    v.rond.material.color.setHex(Combat.cibleSous(x, z) ? 0xff4d4d : 0xffffff);
    const p = v.ligne.geometry.attributes.position;
    p.setXYZ(0, moi.x + Math.cos(moi.angle) * 1.2, 1.1, moi.z + Math.sin(moi.angle) * 1.2);
    p.setXYZ(1, x, 0.15, z); p.needsUpdate = true;
    v.ligne.computeLineDistances();
  },

  // ---------- Toi ----------
  majJoueur(dt) {
    const moi = this.moi;
    if (!moi.vivant || moi.etat !== "sol") return;
    Combat.finirRecharge(moi);
    moi.soigner();
    const d = Controles.direction();
    const vitesse = VITESSE * (moi.soin ? 0.35 : 1);
    const p = Monde.deplacer(moi.x, moi.z, d.x * vitesse * dt, d.z * vitesse * dt);
    moi.vx = (p.x - moi.x) / Math.max(dt, 1e-3); moi.vz = (p.z - moi.z) / Math.max(dt, 1e-3);
    moi.x = p.x; moi.z = p.z;
    Controles.majVisee(this.camera, moi);
    if (Controles.tactile && !Controles.joyVise.actif) { if (d.x || d.z) moi.angle = Math.atan2(d.z, d.x); }
    else moi.angle = angleVers(moi.x, moi.z, Controles.viseeX, Controles.viseeZ);
    if (Controles.veutTirer()) {
      const auto = moi.def.auto || moi.def.melee || Controles.tactile;
      if (auto || !this.dejaTire) Combat.tirer(moi);
      this.dejaTire = true;
    } else this.dejaTire = false;
    // On ramasse tout seul les soins, grenades et munitions (pas les armes : touche E)
    const b = Combat.butinProche(moi, 1.3);
    if (b && !b.arme) { const t = Combat.ramasser(moi, b); if (t) annonceKill(`<span class="ramasse">+ ${t}</span>`); }
  },

  ramasserProche() {
    if (!this.moi.vivant) return;
    const k = Combat.coffreProche(this.moi);
    if (k) { this.moi.aJoue = true; Combat.ouvrirCoffre(this.moi, k); return; }
    const b = Combat.butinProche(this.moi, 2.2);
    if (!b) return;
    const t = Combat.ramasser(this.moi, b);
    if (t) this.moi.aJoue = true;
    if (t) annonceKill(`<span class="ramasse">+ ${t}</span>`);
  },

  // ---------- Éliminations et fin ----------
  elimination(victime, tueur, cause) {
    const phrase = choisir(PHRASES_KILL[cause] || PHRASES_KILL.pistolet);
    const v = `<b>${victime.nom}</b>`;
    let texte;
    if (tueur && tueur !== victime) {
      // "Tony a aplati Kévin" / pour toi : "Tu as aplati Kévin"
      texte = tueur.joueur ? `<b>Tu</b> ${phrase.replace(/^a /, "as ").replace("{v}", v)}` : `<b>${tueur.nom}</b> ${phrase.replace("{v}", v)}`;
    } else if (cause === "zone") texte = phrase.replace("{v}", v);
    else texte = `${v} s'est éliminé tout seul 🤦`;
    annonceKill(texte, victime.joueur || (tueur && tueur.joueur));
    if (tueur && tueur.joueur && victime !== tueur) { Son.elimine(); bandeau(`💀 ${victime.nom}`, `Éliminé ! (${tueur.kills} kill${tueur.kills > 1 ? "s" : ""})`, 1500); }
    // L'écran de fin arrive un peu après (en temps de jeu : la pause l'arrête aussi)
    if (victime.joueur) this.finPrevue = { a: this.temps + 1.8, victoire: false };
    else if (this.vivants().length === 1 && this.moi.vivant) {
      this.gagne = true; // dernier debout : plus rien ne peut te tuer
      this.finPrevue = { a: this.temps + 1.2, victoire: true };
    }
    Evenements.elimination(victime, tueur);
  },

  fin(victoire) {
    if (this.etat === "fin") return;
    this.etat = "fin";
    const moi = this.moi;
    const place = victoire ? 1 : moi.place;
    const primes = Evenements.primesGagnees * REGLAGES_EVENEMENTS.primeJetons;
    // Rester sans rien faire ne rapporte rien (voir aJoue : arme, coffre ou coup porté)
    const credits = !moi.aJoue ? 0 : Math.round(((place === 1 ? 100 : place <= 3 ? 55 : place <= 10 ? 25 : 8) + Math.min(50, moi.kills * 5)) * this.difficulte.credits) + primes;
    $("#bandeau").classList.remove("visible"); // pas de gros message par-dessus l'écran de fin
    if (moi.aJoue) {
      Plateforme.ajouterCredits(credits);
      Plateforme.enregistrerPartie(victoire);
      // Défis de la Salle des jeux
      if (moi.kills) Plateforme.signaler("boum-kill", moi.kills);
      if (place <= 10) Plateforme.signaler("boum-top10");
      if (place === 1) Plateforme.signaler("boum-top1");
    }
    victoire ? Son.victoire() : Son.defaite();
    $("#fin-titre").textContent = victoire ? "🏆 TOP 1 ! Champion de Boum Island" : place <= 3 ? `${place === 2 ? "🥈" : "🥉"} Top ${place} ! Si près…` : `💀 Éliminé — ${place}e sur ${NB_JOUEURS}`;
    const survie = moi.vivant ? this.temps : moi.mortA;
    $("#fin-stats").innerHTML = `
      <div><b>${place}</b><span>Classement</span></div>
      <div><b>${moi.kills}</b><span>Éliminations</span></div>
      <div><b>${Math.floor(survie / 60)}:${String(Math.floor(survie % 60)).padStart(2, "0")}</b><span>Survie</span></div>`;
    $("#fin-credits").textContent = moi.aJoue ? `+${jetons(credits)} pour la Salle des jeux${primes ? ` (dont ${primes} de prime)` : ""}` : "Pas de jetons : ramasse une arme, ouvre un coffre ou touche un ennemi.";
    $("#ecran-fin").classList.remove("cache");
  },

  pause() {
    if (this.etat === "jeu") {
      this.etat = "pause";
      $("#ecran-pause").classList.remove("cache");
      Controles.relacher();
      Son.suspendre(true);
    } else if (this.etat === "pause") {
      this.etat = "jeu";
      $("#ecran-pause").classList.add("cache");
      this.dernier = performance.now();
      Son.suspendre(false);
    }
  },

  secouer(force) { this.secousse = Math.max(this.secousse, force); },

  // ---------- La caméra ----------
  majCamera(dt) {
    const moi = this.moi;
    let cx = moi.x, cz = moi.z, haut = 22, recul = 14;
    if (moi.etat === "avion") { haut = 55; recul = 30; }
    else if (moi.etat === "chute") { haut = 22 + moi.y * 0.6; recul = 14 + moi.y * 0.3; }
    else if (moi.arme.type === "sniper") { haut = 32; recul = 20; }
    if (!moi.vivant) { haut = 26; recul = 16; }
    // Écran en hauteur (téléphone) : on recule la caméra pour voir aussi loin sur les côtés
    const aspect = this.camera.aspect;
    if (aspect < 1) { const f = Math.pow(1 / aspect, 0.75); haut *= f; recul *= f; }
    const cam = this.camera;
    const vise = new THREE.Vector3(cx, moi.etat === "avion" ? 40 : moi.y, cz);
    const voulu = new THREE.Vector3(cx, vise.y + haut, cz + recul);
    cam.position.lerp(voulu, Math.min(1, dt * 6));
    if (this.secousse > 0) {
      cam.position.x += (Math.random() - 0.5) * this.secousse; cam.position.z += (Math.random() - 0.5) * this.secousse;
      this.secousse = Math.max(0, this.secousse - dt * 2);
    }
    cam.lookAt(cam.position.x, vise.y, cam.position.z - recul);
    // Le brouillard commence après le sol visible (sinon tout est délavé vu de haut)
    this.scene.fog.near = cam.position.y + 30;
    this.scene.fog.far = cam.position.y + 140;
    // Le soleil (et ses ombres) suit la zone autour du joueur
    this.soleil.position.set(cx + 38, 40, cz + 22); // soleil un peu bas : de belles ombres qui donnent du relief
    this.soleil.target.position.set(cx, 0, cz);
  },

  // ---------- La boucle ----------
  boucle(maintenant) {
    requestAnimationFrame((t) => this.boucle(t));
    const dt = limiter((maintenant - this.dernier) / 1000, 0, 0.05); // jamais négatif, jamais trop grand
    this.dernier = maintenant;
    this.redimensionner();
    if (this.etat === "jeu" || this.etat === "fin") {
      this.temps += dt;
      this.majAvion(dt);
      for (const c of this.combattants) if (c.vivant && c.etat === "chute") this.majChute(c, dt);
      this.majJoueur(dt);
      for (const c of this.combattants) if (!c.joueur) Bots.maj(c, dt);
      Combat.maj(dt);
      Evenements.maj(dt);
      this.majZone(dt);
      this.majZoneVisuelle();
      for (const c of this.combattants) c.majMesh(dt, this.temps);
      Monde.majToits(this.moi.x, this.moi.z);
      Monde.maj(dt);
      Style3D.uniforms.uTemps.value = this.temps;
      Style3D.uniforms.uJoueur.value.set(this.moi.x, this.moi.y, this.moi.z);
      this.majViseur();
      this.majCamera(dt);
      Evenements.majBrouillard(this.camera);
      Hud.maj(this.camera);
      if (this.finPrevue && this.temps >= this.finPrevue.a) { const f = this.finPrevue; this.finPrevue = null; this.fin(f.victoire); }
    }
    this.rendre(dt);
  },

  // Dessine l'image : avec les effets (qualité haute) ou directement (qualité basse)
  rendre(dt = 0) {
    if (this.etat !== "menu" && this.qualite.effets && !this.effets) this.creerEffets();
    if (this.effets) this.effets.render(dt);
    else this.renderer.render(this.scene, this.camera);
  },

  // ---------- Effets d'image (qualité haute) ----------
  // La scène est dessinée dans une image « HDR » (les lumières fortes peuvent dépasser le blanc),
  // puis : bloom (ce qui brille déborde en halo) → retouche des couleurs + vignettage.
  creerEffets() {
    const r = this.renderer, taille = r.getDrawingBufferSize(new THREE.Vector2());
    const cible = new THREE.WebGLRenderTarget(taille.x, taille.y, {
      type: THREE.HalfFloatType,
      samples: r.capabilities.isWebGL2 ? 4 : 0,      // garde l'anti-crénelage
    });
    const effets = new THREE.EffectComposer(r, cible);
    effets.setPixelRatio(r.getPixelRatio());
    effets.addPass(new THREE.RenderPass(this.scene, this.camera));
    // Bloom léger : seulement ce qui brille vraiment (yeux lumineux, armes rares, étincelles, explosions)
    this.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(taille.x, taille.y), 0.55, 0.45, 1.05);
    effets.addPass(this.bloom);
    const finale = new THREE.ShaderPass(EFFET_FINAL);
    finale.material.toneMapped = false;
    effets.addPass(finale);
    this.effets = effets;
  },

  redimensionner() {
    const c = this.renderer.domElement, w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * this.renderer.getPixelRatio()) || c.height !== Math.round(h * this.renderer.getPixelRatio())) {
      this.renderer.setSize(w, h, false);
      if (this.effets) this.effets.setSize(w, h);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
  },
};

// Choix de la difficulté (retenu pour la prochaine fois)
let choixDiff = localStorage.getItem("boum-difficulte");
if (!DIFFICULTES[choixDiff]) choixDiff = "normal";
function majDifficulte() {
  Jeu.difficulte = DIFFICULTES[choixDiff];
  document.querySelectorAll("#choix-diff button").forEach((b) => b.classList.toggle("actif", b.dataset.diff === choixDiff));
}
document.querySelectorAll("#choix-diff button").forEach((b) => {
  b.onclick = () => { choixDiff = b.dataset.diff; localStorage.setItem("boum-difficulte", choixDiff); majDifficulte(); };
});
majDifficulte();

// Choix de la qualité (retenu aussi). Par défaut : « Basse » sur téléphone et tablette, « Haute » sinon.
const QUALITES = {
  // effets = post-traitement (bloom, couleurs, vignettage) ; vegetation = part des arbres gardés
  haute: { effets: true, pixels: 1.75, ombres: 2048, vegetation: 1, herbe: 1 },
  basse: { effets: false, pixels: 1, ombres: 1024, vegetation: 0.65, herbe: 0.45 },
};
const surTelephone = matchMedia("(pointer: coarse)").matches || /Android|iPhone|iPad|Mobi/i.test(navigator.userAgent);
let choixQualite = localStorage.getItem("boum-qualite");
if (!QUALITES[choixQualite]) choixQualite = surTelephone ? "basse" : "haute";
function majQualite() {
  Jeu.qualite = QUALITES[choixQualite];
  document.querySelectorAll("#choix-qualite button").forEach((b) => b.classList.toggle("actif", b.dataset.qualite === choixQualite));
}
document.querySelectorAll("#choix-qualite button").forEach((b) => {
  b.onclick = () => { choixQualite = b.dataset.qualite; localStorage.setItem("boum-qualite", choixQualite); majQualite(); };
});
majQualite();

// Choix du costume (retenu aussi)
let choixCostume = localStorage.getItem("boum-costume");
if (!COSTUMES.some((c) => c.id === choixCostume)) choixCostume = "bonnet";
$("#choix-costume").innerHTML = COSTUMES.map((c) => `<button data-costume="${c.id}" title="${c.nom}"><span>${c.icone}</span><small>${c.nom}</small></button>`).join("");
function majCostume() {
  document.querySelectorAll("#choix-costume button").forEach((b) => b.classList.toggle("actif", b.dataset.costume === choixCostume));
}
document.querySelectorAll("#choix-costume button").forEach((b) => {
  b.onclick = () => { choixCostume = b.dataset.costume; localStorage.setItem("boum-costume", choixCostume); majCostume(); };
});
majCostume();

// Les skins achetés à la Salle des jeux (boutique) : rappelés sous le choix du perso
{
  const noms = ["boum-teinture", "boum-parachute", "boum-poele"].map((e) => Plateforme.equipe(e)).filter(Boolean);
  $("#skins-salle").textContent = `Tes skins : ${noms.map((o) => o.nom).join(" · ")} — change-les dans l'inventaire de la Salle des jeux.`;
}

// Chargement des modèles 3D pendant que le joueur choisit son perso.
// JOUER reste grisé jusqu'à la fin (le chargement ne rate jamais : au pire, ancien rendu).
const chargementModeles = Modeles.chargerTout((f) => {
  const barre = $("#chargement");
  barre.classList.toggle("cache", f >= 1);
  barre.querySelector(".rempli").style.width = Math.round(f * 100) + "%";
  $("#btn-jouer").disabled = f < 1;
});

// Boutons des écrans
$("#btn-jouer").onclick = () => chargementModeles.then(() => Jeu.demarrer());
$("#btn-rejouer").onclick = () => location.reload();
$("#btn-reprendre").onclick = () => Jeu.pause();
// blur() : sinon la barre d'espace rappuierait sur le bouton
$("#btn-pause").onclick = () => { $("#btn-pause").blur(); Jeu.pause(); };
// On change d'application ou d'onglet : pause
const pauseAuto = () => { if (Jeu.etat === "jeu") Jeu.pause(); };
addEventListener("blur", pauseAuto);
document.addEventListener("visibilitychange", () => { if (document.hidden) pauseAuto(); });
$("#btn-son").onclick = () => { $("#btn-son").blur();  $("#btn-son").textContent = Son.basculer() ? "🔇" : "🔊"; };
$("#btn-son").textContent = Son.muet ? "🔇" : "🔊";

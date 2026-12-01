// =====================================================================
//  JEU — la boucle principale : avion → saut → combat → dernier debout
// =====================================================================

// Couleurs justes (sinon Three.js r149 les éclaircit toutes → image délavée)
THREE.ColorManagement.legacyMode = false;

const Jeu = {
  etat: "menu",            // "menu" → "jeu" → "fin"   (+ "pause")
  temps: 0,
  combattants: [], moi: null,
  zone: null, avion: null,
  secousse: 0,

  vivants() { return this.combattants.filter((c) => c.vivant); },

  // ---------- Démarrage ----------
  demarrer() {
    Son.init();
    $("#ecran-titre").classList.add("cache");
    const canvas = $("#jeu3d");
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true }));
    r.outputEncoding = THREE.sRGBEncoding;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(0x8fd3ff);
    scene.fog = new THREE.Fog(0x8fd3ff, 70, 160);
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.5, 400);

    // Lumière : un soleil qui suit le joueur (pour que les ombres restent nettes)
    scene.add(new THREE.HemisphereLight(0xdff4ff, 0x4a6a2a, 0.9));
    const soleil = (this.soleil = new THREE.DirectionalLight(0xfff1d6, 2.2));
    soleil.castShadow = true;
    soleil.shadow.mapSize.set(2048, 2048);
    const sc = soleil.shadow.camera; sc.left = -40; sc.right = 40; sc.top = 40; sc.bottom = -40; sc.near = 1; sc.far = 120;
    soleil.shadow.bias = -0.0005;
    scene.add(soleil, soleil.target);

    Monde.generer(scene);
    Combat.init(scene);
    Combat.genererButinInitial();
    this.creerZoneVisuelle();

    // Les combattants : toi + les bots
    const noms = [...NOMS_BOTS].sort(() => Math.random() - 0.5);
    this.combattants = [];
    this.moi = new Combattant(scene, { nom: "Toi", joueur: true, couleur: 0xffe14d, chapeau: "casquette" });
    this.combattants.push(this.moi);
    for (let i = 0; i < NB_JOUEURS - 1; i++) {
      const c = new Combattant(scene, { nom: noms[i % noms.length], couleur: COULEURS_PERSOS[i % COULEURS_PERSOS.length], chapeau: choisir(CHAPEAUX) });
      Bots.equiper(c);
      this.combattants.push(c);
    }
    this.preparerAvion();
    this.preparerZone();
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
    // Le modèle 3D de l'avion
    const g = new THREE.Group(), mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 });
    const corps = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.8, 12, 12), mat(0xf2f2f2)); corps.rotation.z = Math.PI / 2;
    const ailes = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 16), mat(0xff4d4d));
    const queue = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3, 0.25), mat(0xff4d4d)); queue.position.set(-5.4, 1.4, 0);
    const nez = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 8), mat(0x3a6ad8)); nez.position.x = 6;
    g.add(corps, ailes, queue, nez);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.rotation.y = -av.angle;
    this.scene.add(g);
    av.mesh = g;
    // Chaque bot choisit quand sauter et où atterrir
    for (const c of this.combattants) {
      if (c.joueur) continue;
      c.ia.sautA = hasard(0.12, 0.85);
    }
  },

  majAvion(dt) {
    const av = this.avion;
    if (!av.actif) return;
    av.t += dt;
    const k = av.t / av.duree;
    const x = av.ax + (av.bx - av.ax) * k, z = av.az + (av.bz - av.az) * k;
    av.mesh.position.set(x, 45, z);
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
    if (z.finie) return;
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
    // Ceux qui sont dehors perdent de la vie
    this.tickZone = (this.tickZone || 0) + dt;
    if (this.tickZone >= 1) {
      this.tickZone = 0;
      for (const c of this.combattants) {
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
    const mur = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 50, 96, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x9b3dff, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
    mur.position.y = 20;
    this.scene.add(mur);
    const pts = [];
    for (let i = 0; i <= 96; i++) { const a = (i / 96) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a))); }
    const cercle = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffffff }));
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

  // ---------- Toi ----------
  majJoueur(dt) {
    const moi = this.moi;
    if (!moi.vivant || moi.etat !== "sol") return;
    Combat.finirRecharge(moi);
    moi.soigner();
    const d = Controles.direction();
    const vitesse = VITESSE * (moi.soin ? 0.35 : 1);
    const p = Monde.deplacer(moi.x, moi.z, d.x * vitesse * dt, d.z * vitesse * dt);
    moi.vx = (p.x - moi.x) / dt; moi.vz = (p.z - moi.z) / dt;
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
    const b = Combat.butinProche(this.moi, 2.2);
    if (!b) return;
    const t = Combat.ramasser(this.moi, b);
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
    if (victime.joueur) setTimeout(() => this.fin(false), 1800);
    else if (this.vivants().length === 1 && this.moi.vivant) setTimeout(() => this.fin(true), 1200);
  },

  fin(victoire) {
    if (this.etat === "fin") return;
    this.etat = "fin";
    const moi = this.moi;
    const place = victoire ? 1 : moi.place;
    const credits = (place === 1 ? 60 : place <= 3 ? 30 : place <= 10 ? 12 : 4) + Math.min(30, moi.kills * 3);
    Plateforme.ajouterCredits(credits);
    Plateforme.enregistrerPartie(victoire);
    // Défis de la Salle des jeux
    if (moi.kills) Plateforme.signaler("boum-kill", moi.kills);
    if (place <= 10) Plateforme.signaler("boum-top10");
    if (place === 1) Plateforme.signaler("boum-top1");
    victoire ? Son.victoire() : Son.defaite();
    $("#fin-titre").textContent = victoire ? "🏆 TOP 1 ! Champion de Boum Island" : place <= 3 ? `${place === 2 ? "🥈" : "🥉"} Top ${place} ! Si près…` : `💀 Éliminé — ${place}e sur ${NB_JOUEURS}`;
    const survie = moi.vivant ? this.temps : moi.mortA;
    $("#fin-stats").innerHTML = `
      <div><b>${place}</b><span>Classement</span></div>
      <div><b>${moi.kills}</b><span>Éliminations</span></div>
      <div><b>${Math.floor(survie / 60)}:${String(Math.floor(survie % 60)).padStart(2, "0")}</b><span>Survie</span></div>`;
    $("#fin-credits").textContent = `💰 +${credits} crédits pour la Salle des jeux`;
    $("#ecran-fin").classList.remove("cache");
  },

  pause() {
    if (this.etat === "jeu") { this.etat = "pause"; $("#ecran-pause").classList.remove("cache"); }
    else if (this.etat === "pause") { this.etat = "jeu"; $("#ecran-pause").classList.add("cache"); this.dernier = performance.now(); }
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
    this.soleil.position.set(cx + 25, 50, cz + 15);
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
      this.majZone(dt);
      this.majZoneVisuelle();
      for (const c of this.combattants) c.majMesh(dt, this.temps);
      Monde.majToits(this.moi.x, this.moi.z);
      this.majCamera(dt);
      Hud.maj(this.camera);
    }
    this.renderer.render(this.scene, this.camera);
  },

  redimensionner() {
    const c = this.renderer.domElement, w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * this.renderer.getPixelRatio()) || c.height !== Math.round(h * this.renderer.getPixelRatio())) {
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
  },
};

// Boutons des écrans
$("#btn-jouer").onclick = () => Jeu.demarrer();
$("#btn-rejouer").onclick = () => location.reload();
$("#btn-reprendre").onclick = () => Jeu.pause();
$("#btn-son").onclick = () => { $("#btn-son").textContent = Son.basculer() ? "🔇" : "🔊"; };
$("#btn-son").textContent = Son.muet ? "🔇" : "🔊";

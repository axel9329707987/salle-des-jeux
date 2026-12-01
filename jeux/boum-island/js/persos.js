// =====================================================================
//  PERSOS — un combattant (toi ou un bot) : son corps en 3D, sa vie, son sac
// =====================================================================

class Combattant {
  constructor(scene, { nom, joueur = false, couleur, chapeau }) {
    this.scene = scene;
    this.nom = nom;
    this.joueur = joueur;
    this.couleur = couleur;
    this.x = 0; this.z = 0; this.y = 30;     // y = hauteur (pendant la chute)
    this.angle = 0;                           // direction où il regarde
    this.vx = 0; this.vz = 0;                 // vitesse actuelle (pour l'animation)
    this.pv = PV_MAX; this.bouclier = 0;
    this.vivant = true; this.kills = 0; this.place = 0;
    this.etat = "avion";                      // "avion" → "chute" → "sol"
    // Sac : emplacement 0 = la poêle (toujours), 1 à 3 = armes à feu
    this.armes = [{ type: "poele", rarete: 0 }, null, null, null];
    this.choix = 0;
    this.grenades = 0; this.bandages = 0; this.trousses = 0; this.smoothies = 0;
    this.prochainTir = 0; this.recharge = null; this.soin = null;
    this.dernierCoup = 0;
    this.construire(chapeau);
  }

  get arme() { return this.armes[this.choix] || this.armes[0]; }
  get def() { return ARMES[this.arme.type]; }

  // ---------- Le corps en 3D ----------
  construire(chapeau) {
    const g = (this.mesh = new THREE.Group());
    const peau = Style3D.toon(choisir([0xf1c6a0, 0xd9a27a, 0x8d5a3c, 0xf5d7bd, 0xb87a55]));
    const habits = Style3D.toon(this.couleur);
    const pantalon = Style3D.toon(new THREE.Color(this.couleur).multiplyScalar(0.45));
    this.materiaux = [habits, peau];
    // Le corps (avec un contour sombre, style dessin animé)
    const geoCorps = new THREE.CapsuleGeometry(0.42, 0.42, 4, 14);
    const corps = new THREE.Mesh(geoCorps, habits);
    corps.position.y = 1.02;
    const cCorps = Style3D.contour(geoCorps); cCorps.position.y = 1.02;
    const geoTete = new THREE.SphereGeometry(0.38, 18, 14);
    const tete = new THREE.Mesh(geoTete, peau);
    tete.position.y = 1.86;
    const cTete = Style3D.contour(geoTete); cTete.position.y = 1.86;
    // Gros yeux blancs avec pupilles : on lit mieux où il regarde
    const blanc = Style3D.toon(0xffffff), noir = new THREE.MeshBasicMaterial({ color: 0x111111 });
    for (const s of [-1, 1]) {
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), blanc);
      o.position.set(0.31, 1.92, s * 0.14);
      const pu = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), noir);
      pu.position.set(0.39, 1.92, s * 0.14);
      g.add(o, pu);
    }
    g.add(corps, cCorps, tete, cTete);
    // Les jambes : elles balancent quand il marche
    this.jambes = [];
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(0, 0.62, s * 0.18);
      const j = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.3, 3, 8), pantalon);
      j.position.y = -0.3;
      const pied = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.2), Style3D.toon(0x2a2a2a));
      pied.position.set(0.06, -0.55, 0);
      pivot.add(j, pied);
      g.add(pivot);
      this.jambes.push(pivot);
    }
    const chapeaux = new THREE.Group();
    chapeaux.position.y = 0.14; // la tête est un peu plus haute qu'avant
    g.add(chapeaux);
    this.ajouterChapeau(chapeaux, chapeau);
    // Les mains + l'arme
    this.porteArme = new THREE.Group();
    this.porteArme.position.set(0.38, 1.12, 0.24);
    g.add(this.porteArme);
    const main = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), peau);
    main.position.set(0.36, 1.08, 0.27);
    g.add(main);
    this.pas = 0;
    // Anneau jaune sous tes pieds pour te repérer
    if (this.joueur) {
      const anneau = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 32), new THREE.MeshBasicMaterial({ color: 0xffe14d, transparent: true, opacity: 0.85 }));
      anneau.rotation.x = -Math.PI / 2; anneau.position.y = 0.05;
      g.add(anneau);
    }
    // Parachute (visible seulement pendant la chute)
    const para = (this.parachute = new THREE.Group());
    const voile = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.4),
      Style3D.toon(this.couleur, { side: THREE.DoubleSide }));
    voile.position.y = 3.2; voile.scale.y = 0.6;
    para.add(voile);
    const fil = new THREE.LineBasicMaterial({ color: 0x333333 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      para.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1.4, 0), new THREE.Vector3(Math.cos(a) * 1.9, 3.6, Math.sin(a) * 1.9)]), fil));
    }
    para.visible = false;
    g.add(para);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.visible = false;
    g.scale.setScalar(1.2); // un peu plus grands que nature : on les lit mieux vu de haut
    this.scene.add(g);
    this.majArme3D();
  }

  ajouterChapeau(g, type) {
    const m = (geo, couleur, y, extra = {}) => {
      const o = new THREE.Mesh(geo, Style3D.toon(couleur, extra));
      o.position.y = y; g.add(o); return o;
    };
    switch (type) {
      case "casquette": m(new THREE.SphereGeometry(0.37, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), this.couleur, 1.78); { const v = m(new THREE.BoxGeometry(0.4, 0.04, 0.5), this.couleur, 1.8); v.position.x = 0.35; } break;
      case "cone": m(new THREE.ConeGeometry(0.25, 0.6, 12), choisir([0xff4fd8, 0x39ff88, 0xffe14d]), 2.25); break;
      case "haut-de-forme": m(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 16), 0x111111, 1.98); m(new THREE.CylinderGeometry(0.27, 0.27, 0.5, 16), 0x111111, 2.25); break;
      case "bandeau": { const b = m(new THREE.TorusGeometry(0.35, 0.06, 6, 16), 0xd4142f, 1.85); b.rotation.x = Math.PI / 2; } break;
      case "couronne": m(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10, 1, true), 0xffd34d, 2.1, { metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide }); break;
    }
  }

  // Dessine l'arme tenue en main
  majArme3D() {
    const p = this.porteArme;
    while (p.children.length) p.remove(p.children[0]);
    const t = this.arme.type, d = ARMES[t];
    const mat = (c) => Style3D.toon(c);
    if (t === "poele") {
      const poele = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.08, 16), mat(0x2a2a2a));
      poele.position.set(0.55, 0.2, 0); poele.rotation.z = Math.PI / 2.2;
      const manche = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.06), mat(0x5a3a1a));
      manche.position.set(0.15, 0, 0);
      p.add(poele, manche);
    } else {
      const longueur = { pistolet: 0.45, pompe: 0.95, assaut: 1.0, sniper: 1.35, bazooka: 1.2 }[t];
      const epaisseur = t === "bazooka" ? 0.22 : t === "pistolet" ? 0.1 : 0.13;
      const canon = new THREE.Mesh(t === "bazooka" ? new THREE.CylinderGeometry(epaisseur, epaisseur, longueur, 12) : new THREE.BoxGeometry(longueur, epaisseur, epaisseur), mat(d.couleur));
      if (t === "bazooka") canon.rotation.z = Math.PI / 2;
      canon.position.x = longueur / 2 - 0.1;
      p.add(canon);
      // Petite bande de la couleur de la rareté
      const bande = new THREE.Mesh(new THREE.BoxGeometry(0.12, epaisseur + 0.02, epaisseur + 0.02),
        Style3D.toon(RARETES_ARMES[this.arme.rarete].couleur, { emissive: RARETES_ARMES[this.arme.rarete].couleur, emissiveIntensity: 0.4 }));
      bande.position.x = longueur * 0.3;
      p.add(bande);
    }
    p.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  }

  // ---------- Chaque image ----------
  majMesh(dt, temps) {
    const g = this.mesh;
    if (!this.vivant) return;
    g.visible = this.etat !== "avion";
    g.position.set(this.x, this.y, this.z);
    g.rotation.y = -this.angle;
    this.parachute.visible = this.etat === "chute";
    // Marche : les jambes balancent, le corps sautille un peu
    const vitesse = Math.hypot(this.vx, this.vz) || 0; // (|| 0 : une image de durée nulle donnerait NaN)
    const k = this.etat === "sol" ? Math.min(1, vitesse / VITESSE) : 0;
    this.pas = (this.pas + dt * 12 * k) || 0;
    const balance = Math.sin(this.pas) * 0.75 * k;
    // On balance dans le sens de la marche (même en reculant ou en marchant de côté)
    const sens = k ? Math.cos(Math.atan2(this.vz, this.vx) - this.angle) : 1;
    this.jambes[0].rotation.z = balance * sens;
    this.jambes[1].rotation.z = -balance * sens;
    // En parachute : jambes qui pendouillent
    if (this.etat === "chute") { this.jambes[0].rotation.z = Math.sin(temps * 3) * 0.3; this.jambes[1].rotation.z = -Math.sin(temps * 3) * 0.3; }
    g.rotation.z = 0;
    g.position.y = this.y + Math.abs(Math.sin(this.pas)) * 0.09 * k;
    // Flash rouge quand il est touché
    const flash = Math.max(0, 1 - (temps - this.dernierCoup) * 6);
    this.materiaux[0].emissive.setRGB(flash, 0, 0);
  }

  // ---------- Dégâts ----------
  recevoirDegats(n, source, cause) {
    if (!this.vivant || n <= 0) return;
    // Un bot qui tape : moins fort contre toi (difficulté) et contre les autres bots
    if (source && !source.joueur && source !== this) n *= this.joueur ? Jeu.difficulte.degats : DEGATS_ENTRE_BOTS;
    this.dernierCoup = Jeu.temps;
    this.soin = null; // être touché interrompt le soin
    const surBouclier = Math.min(this.bouclier, n);
    this.bouclier -= surBouclier;
    this.pv -= n - surBouclier;
    Hud.degats(this, Math.round(n), surBouclier > 0, source && source.joueur);
    if (source && source.joueur && source !== this) Son.touche();
    if (this.joueur) { Son.aie(); Hud.flashDegats(); }
    if (this.pv <= 0) this.mourir(source, cause);
  }

  soigner() {
    // Applique le soin en cours quand son temps est écoulé
    const s = this.soin;
    if (!s || Jeu.temps < s.fin) return;
    const o = OBJETS[s.type];
    if (s.type === "smoothie") { this.bouclier = Math.min(BOUCLIER_MAX, this.bouclier + o.bouclier); this.smoothies--; }
    else { this.pv = Math.min(o.maxSoin, Math.max(this.pv, Math.min(o.maxSoin, this.pv + o.soin))); s.type === "bandage" ? this.bandages-- : this.trousses--; }
    this.soin = null;
    if (this.joueur) Son.soin();
  }

  commencerSoin(type) {
    if (this.soin || this.etat !== "sol") return false;
    const o = OBJETS[type];
    const stock = { bandage: this.bandages, trousse: this.trousses, smoothie: this.smoothies }[type];
    if (!stock) return false;
    if (type === "smoothie" ? this.bouclier >= BOUCLIER_MAX : this.pv >= o.maxSoin) return false;
    this.recharge = null;
    this.soin = { type, debut: Jeu.temps, fin: Jeu.temps + o.duree };
    return true;
  }

  mourir(source, cause) {
    this.vivant = false;
    this.pv = 0;
    this.mortA = Jeu.temps;
    this.place = Jeu.vivants().length + 1;
    if (source && source !== this) source.kills++;
    // Il tombe à la renverse puis disparaît
    const g = this.mesh;
    g.rotation.z = Math.PI / 2;
    g.position.y = 0.4;
    setTimeout(() => this.scene.remove(g), 2500);
    Combat.lacherSac(this);
    Jeu.elimination(this, source, cause);
  }
}

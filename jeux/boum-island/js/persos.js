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
    const peau = new THREE.MeshStandardMaterial({ color: choisir([0xf1c6a0, 0xd9a27a, 0x8d5a3c, 0xf5d7bd, 0xb87a55]), roughness: 0.7 });
    const habits = new THREE.MeshStandardMaterial({ color: this.couleur, roughness: 0.6 });
    this.materiaux = [habits, peau];
    const corps = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.55, 4, 12), habits);
    corps.position.y = 0.85;
    const tete = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), peau);
    tete.position.y = 1.72;
    const oeil = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3 });
    for (const s of [-1, 1]) {
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), oeil);
      o.position.set(0.3, 1.78, s * 0.13);
      g.add(o);
    }
    g.add(corps, tete);
    this.ajouterChapeau(g, chapeau);
    // Les mains + l'arme
    this.porteArme = new THREE.Group();
    this.porteArme.position.set(0.35, 1.05, 0.22);
    g.add(this.porteArme);
    const main = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), peau);
    main.position.set(0.32, 1.0, 0.25);
    g.add(main);
    // Anneau jaune sous tes pieds pour te repérer
    if (this.joueur) {
      const anneau = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 32), new THREE.MeshBasicMaterial({ color: 0xffe14d, transparent: true, opacity: 0.85 }));
      anneau.rotation.x = -Math.PI / 2; anneau.position.y = 0.05;
      g.add(anneau);
    }
    // Parachute (visible seulement pendant la chute)
    const para = (this.parachute = new THREE.Group());
    const voile = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.4),
      new THREE.MeshStandardMaterial({ color: this.couleur, side: THREE.DoubleSide, roughness: 0.7 }));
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
    this.scene.add(g);
    this.majArme3D();
  }

  ajouterChapeau(g, type) {
    const m = (geo, couleur, y, extra = {}) => {
      const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.6, ...extra }));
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
    const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.4 });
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
        new THREE.MeshStandardMaterial({ color: RARETES_ARMES[this.arme.rarete].couleur, emissive: RARETES_ARMES[this.arme.rarete].couleur, emissiveIntensity: 0.4 }));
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
    // Petit dandinement quand il marche
    const vitesse = Math.hypot(this.vx, this.vz);
    g.rotation.z = this.etat === "sol" ? Math.sin(temps * 14) * 0.06 * Math.min(1, vitesse / VITESSE) : 0;
    g.position.y = this.y + (this.etat === "sol" ? Math.abs(Math.sin(temps * 14)) * 0.08 * Math.min(1, vitesse / VITESSE) : 0);
    // Flash rouge quand il est touché
    const flash = Math.max(0, 1 - (temps - this.dernierCoup) * 6);
    this.materiaux[0].emissive.setRGB(flash, 0, 0);
  }

  // ---------- Dégâts ----------
  recevoirDegats(n, source, cause) {
    if (!this.vivant || n <= 0) return;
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

// =====================================================================
//  PERSOS — un combattant (toi ou un bot) : son corps en 3D, sa vie, son sac
// =====================================================================

class Combattant {
  constructor(scene, { nom, joueur = false, couleur, costume }) {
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
    this.dernierCoup = -10; // (sinon tout le monde « clignote » rouge au début)
    this.construire(costume);
  }

  get arme() { return this.armes[this.choix] || this.armes[0]; }
  get def() { return ARMES[this.arme.type]; }

  // ---------- Le corps en 3D (style « chibi » : grosse tête, petit corps) ----------
  construire(idCostume) {
    const g = (this.mesh = new THREE.Group());
    const cos = (this.costume = COSTUMES.find((c) => c.id === idCostume) || choisir(COSTUMES));
    const peauCouleur = cos.peau !== undefined ? cos.peau : choisir(PEAUX);
    const peau = Style3D.toon(peauCouleur);
    const haut = Style3D.toon(cos.haut), bas = Style3D.toon(cos.bas), chaussures = Style3D.toon(cos.chaussures);
    this.materiaux = [haut, peau];

    // Torse + ceinture
    const geoTorse = new THREE.CapsuleGeometry(0.3, 0.22, 4, 14);
    const torse = forme(g, geoTorse, haut, [0, 0.86, 0]); torse.scale.set(1, 1, 1.15);
    const cTorse = Style3D.contour(geoTorse, 0.04); cTorse.position.y = 0.86; cTorse.scale.set(1, 1, 1.15); g.add(cTorse);
    forme(g, new THREE.CylinderGeometry(0.33, 0.33, 0.12, 16), bas, [0, 0.56, 0]).scale.z = 1.15;
    if (cos.epaulettes) for (const s of [-1, 1]) forme(g, new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), cos.epaulettes, [0, 1.12, s * 0.36]);

    // Tête (avec contour) + costume
    const geoTete = new THREE.SphereGeometry(TETE_R, 24, 18);
    forme(g, geoTete, peau, [0, TETE_Y, 0]);
    const cTete = Style3D.contour(geoTete, 0.045); cTete.position.y = TETE_Y; g.add(cTete);
    cos.tete(g, peau);

    // Jambes (elles balancent quand il marche)
    this.jambes = [];
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(0, 0.52, s * 0.15);
      forme(pivot, new THREE.CapsuleGeometry(0.11, 0.18, 3, 8), bas, [0, -0.2, 0]);
      forme(pivot, new THREE.BoxGeometry(0.3, 0.15, 0.21), chaussures, [0.05, -0.41, 0]);
      g.add(pivot);
      this.jambes.push(pivot);
    }

    // Bras tendus vers l'avant : les deux mains tiennent l'arme
    this.bras = [];
    for (const [s, rx, rz] of [[1, 0.35, 1.2], [-1, -1.0, 1.32]]) {
      const pivot = new THREE.Group();
      pivot.position.set(0.02, 1.12, s * 0.36);
      pivot.rotation.set(rx, 0, rz);
      forme(pivot, new THREE.CapsuleGeometry(0.095, 0.18, 3, 8), haut, [0, -0.17, 0]);
      forme(pivot, new THREE.SphereGeometry(0.11, 10, 8), peau, [0, -0.36, 0]);
      g.add(pivot);
      this.bras.push(pivot);
    }
    this.porteArme = new THREE.Group();
    this.porteArme.position.set(0.36, 0.98, 0.12);
    g.add(this.porteArme);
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
    voile.position.y = 3.6; voile.scale.y = 0.6;
    para.add(voile);
    const fil = new THREE.LineBasicMaterial({ color: 0x333333 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      para.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1.2, 0), new THREE.Vector3(Math.cos(a) * 1.9, 4.0, Math.sin(a) * 1.9)]), fil));
    }
    para.visible = false;
    g.add(para);
    g.traverse((o) => { if (o.isMesh && o.material.side !== THREE.BackSide) o.castShadow = true; });
    g.visible = false;
    g.scale.setScalar(1.1);
    this.scene.add(g);
    this.majArme3D();
  }

  // Dessine l'arme tenue en main
  majArme3D() {
    const p = this.porteArme;
    while (p.children.length) p.remove(p.children[0]);
    p.add(ModelesArmes.creer(this.arme.type, this.arme.rarete));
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
    // Bruit de pas (seulement les tiens), un peu différent dans le sable
    const numeroPas = Math.floor(this.pas / Math.PI);
    if (this.joueur && k > 0.3 && numeroPas !== this.dernierPas) Son.pas(!Monde.dansIle(this.x, this.z, 3));
    this.dernierPas = numeroPas;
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
    if (source && source.joueur && source !== this) Son.touche(surBouclier > 0);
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

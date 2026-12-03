// =====================================================================
//  ÉVÉNEMENTS — ce qui arrive en cours de partie
//  2 largages (caisse en parachute), 1 tempête, 1 prime sur un joueur.
//  Tout est compté en temps de jeu : la pause arrête tout.
// =====================================================================

const REGLAGES_EVENEMENTS = {
  largageChute: 9,       // secondes de descente
  tempeteDuree: 25,
  primeDuree: 40,
  primeJetons: 15,
  dernierDepart: 200,    // après, plus rien ne démarre (le duel final reste tranquille)
};

const Evenements = {
  programme: [], largages: [], tempete: null, prime: null,
  force: 0,              // 0 = beau temps, 1 = pleine tempête
  primesGagnees: 0,

  preparer(scene) {
    this.scene = scene;
    this.largages = []; this.tempete = null; this.prime = null; this.force = 0; this.primesGagnees = 0;
    // La tempête et la prime échangent parfois leur place
    const milieu = Math.random() < 0.5 ? ["tempete", "prime"] : ["prime", "tempete"];
    this.programme = [
      { quoi: "largage", a: hasard(54, 66) },
      { quoi: milieu[0], a: hasard(97, 106) },
      { quoi: milieu[1], a: hasard(135, 146) },
      { quoi: "largage", a: hasard(160, 171) },
    ];
    this.lumiere = scene.children.find((o) => o.isHemisphereLight);
    this.clair = { brouillard: scene.fog.color.clone(), fond: scene.background.clone(), soleil: Jeu.soleil.intensity, ciel: this.lumiere.intensity };
    this.gris = new THREE.Color(0x5f6f80);
    this.creerPluie();
    this.creerCouronne();
  },

  maj(dt) {
    if (Jeu.etat === "jeu" && !Jeu.gagne) {
      while (this.programme.length && Jeu.temps >= this.programme[0].a) {
        const e = this.programme.shift();
        // Pas d'événement pendant le duel final
        if (Jeu.temps < REGLAGES_EVENEMENTS.dernierDepart && Jeu.vivants().length > 2) this[e.quoi === "largage" ? "lancerLargage" : e.quoi === "tempete" ? "lancerTempete" : "lancerPrime"]();
      }
      if (this.prime && Jeu.temps >= this.prime.fin) this.finirPrime();
    }
    this.majLargages(dt);
    this.majTempete(dt);
    this.majCouronne();
  },

  // ---------- Le largage ----------
  lancerLargage() {
    const z = Jeu.zone;
    // Un point libre dans le prochain cercle, sinon dans le cercle actuel
    let p = null;
    for (const [cx, cz, r] of [[z.px, z.pz, z.pr * 0.85], [z.cx, z.cz, z.r * 0.85]]) {
      for (let i = 0; i < 80 && !p; i++) {
        const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r;
        const x = cx + Math.cos(a) * d, zz = cz + Math.sin(a) * d;
        if (Monde.dansIle(x, zz, 8) && Monde.estLibre(x, zz, 2)) p = { x, z: zz };
      }
    }
    if (!p) return;
    const g = new THREE.Group();
    const bois = Style3D.toon(0x9a5a2a), violet = Style3D.toon(0x9b3dff), blanc = Style3D.toon(0xf7f3ea);
    const caisse = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 1.2), bois); caisse.position.y = 0.55;
    const bande = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.25, 1.24), violet); bande.position.y = 0.55;
    const toile = new THREE.Mesh(new THREE.SphereGeometry(2.4, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), violet); toile.position.y = 3.4; toile.scale.y = 0.65;
    const rond = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 5, 0, Math.PI * 2, 0, Math.PI / 2.6), blanc); rond.position.y = 4.3; rond.scale.y = 0.65;
    g.add(caisse, bande, toile, rond);
    const haut = new THREE.Vector3(), bas = new THREE.Vector3(), points = [];
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2;
      haut.set(Math.cos(a) * 2.2, 3.5, Math.sin(a) * 2.2); bas.set(Math.cos(a) * 0.7, 1.1, Math.sin(a) * 0.7);
      points.push(haut.clone(), bas.clone());
    }
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: 0xffffff })));
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.position.set(p.x, 45, p.z);
    // Le rayon de lumière qui se voit de loin (jusqu'à l'ouverture)
    const rayon = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1, 40, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xb45cff, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
    rayon.position.set(p.x, 20, p.z);
    this.scene.add(g, rayon);
    this.largages.push({ x: p.x, z: p.z, mesh: g, rayon, depart: Jeu.temps, coffre: null, fini: false });
    Son.largage();
    bandeau("📦 Largage !", "Une caisse rare tombe : suis le point violet sur la carte", 2600);
    annonceKill("📦 <b>Largage</b> en approche");
  },

  majLargages() {
    for (const l of this.largages) {
      if (l.fini) continue;
      l.rayon.material.opacity = 0.22 + 0.08 * Math.sin(Jeu.temps * 4);
      if (!l.coffre) {
        const k = limiter((Jeu.temps - l.depart) / REGLAGES_EVENEMENTS.largageChute, 0, 1);
        l.mesh.position.y = 45 * (1 - k);
        l.mesh.rotation.z = Math.sin(Jeu.temps * 2) * 0.08 * (1 - k);
        if (k >= 1) {
          this.enlever(l.mesh);
          l.coffre = Combat.creerCoffre(l.x, l.z);
          l.coffre.largage = true;
          l.coffre.mesh.scale.setScalar(1.35);
          Son.coffre(l.x, l.z);
          annonceKill("📦 La caisse est <b>au sol</b>");
        }
      } else if (l.coffre.ouvert) { l.fini = true; this.enlever(l.rayon); }
    }
  },

  enlever(o) {
    this.scene.remove(o);
    o.traverse((m) => { if (m.geometry) m.geometry.dispose(); });
  },

  // Le contenu de la caisse : une arme épique ou légendaire, des munitions, une trousse
  contenuLargage() {
    const rarete = Math.random() < 0.4 ? 3 : 2;
    let type = choisir(["pompe", "assaut", "assaut", "sniper"]);
    if (rarete === 3 && Math.random() < 0.35) type = "bazooka";
    return [{ arme: Combat.nouvelleArme(type, rarete) }, { objet: "munitions", quantite: 1 }, { objet: "trousse", quantite: 1 }];
  },

  // ---------- La tempête ----------
  lancerTempete() {
    this.tempete = { fin: Jeu.temps + REGLAGES_EVENEMENTS.tempeteDuree };
    Son.tempete(true);
    bandeau("⛈️ Tempête !", "On voit moins loin… tes ennemis aussi", 2600);
  },

  creerPluie() {
    const n = (this.nbGouttes = Jeu.qualite.effets ? 450 : 150);
    this.gouttes = Array.from({ length: n }, () => ({ x: hasard(-32, 32), y: hasard(0, 20), z: hasard(-28, 28), v: hasard(26, 36) }));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    this.pluie = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    this.pluie.frustumCulled = false;
    this.pluie.visible = false;
    this.scene.add(this.pluie);
  },

  majTempete(dt) {
    if (this.tempete && (Jeu.temps >= this.tempete.fin || Jeu.etat === "fin")) { this.tempete = null; Son.tempete(false); }
    if (!this.tempete && this.force === 0) return;
    // Le temps se couvre (et s'éclaircit) en 3 secondes
    this.force = limiter(this.force + (this.tempete ? dt : -dt) / 3, 0, 1);
    const f = this.force, c = this.clair;
    this.scene.fog.color.copy(c.brouillard).lerp(this.gris, f);
    this.scene.background.copy(c.fond).lerp(this.gris, f);
    Jeu.soleil.intensity = c.soleil * (1 - 0.65 * f);
    this.lumiere.intensity = c.ciel * (1 - 0.25 * f);
    $("#brume").style.opacity = f;
    this.pluie.visible = f > 0.02;
    this.pluie.material.opacity = 0.45 * f;
    if (!this.pluie.visible) return;
    const t = this.pluie.geometry.attributes.position, p = t.array;
    this.gouttes.forEach((g, i) => {
      g.y -= g.v * dt; g.x += 7 * dt;
      if (g.y < 0) { g.y += 20; g.x = hasard(-34, 30); }
      const o = i * 6;
      p[o] = g.x; p[o + 1] = g.y; p[o + 2] = g.z;
      p[o + 3] = g.x - 0.25; p[o + 4] = g.y + 1.1; p[o + 5] = g.z;
    });
    t.needsUpdate = true;
    this.pluie.position.set(Jeu.moi.x, 0, Jeu.moi.z);
  },

  // Le brouillard se rapproche : à appeler après la caméra, qui règle le brouillard normal
  majBrouillard(cam) {
    if (!this.force) return;
    const b = this.scene.fog, y = cam.position.y;
    b.near += (y * 1.1 - b.near) * this.force;
    b.far += (y * 2.7 - b.far) * this.force;
  },

  // Combien on voit loin (1 = normal) : pour les bots et les étiquettes
  visibilite() { return 1 - 0.5 * this.force; },

  // ---------- La prime ----------
  lancerPrime() {
    const c = Jeu.vivants().filter((o) => o.etat === "sol");
    if (!c.length) return;
    const max = Math.max(...c.map((o) => o.kills));
    const cible = choisir(c.filter((o) => o.kills === max));
    this.prime = { cible, fin: Jeu.temps + REGLAGES_EVENEMENTS.primeDuree };
    Son.prime();
    if (cible.joueur) bandeau("👑 Prime sur toi !", `Tiens ${REGLAGES_EVENEMENTS.primeDuree} secondes : +${REGLAGES_EVENEMENTS.primeJetons} jetons`, 2600);
    else bandeau("👑 Prime !", `Élimine ${cible.nom} : +${REGLAGES_EVENEMENTS.primeJetons} jetons`, 2600);
  },

  estPrime(c) { return !!this.prime && this.prime.cible === c; },

  gagnerPrime(sous) {
    this.primesGagnees++;
    Son.prime();
    bandeau("👑 Prime gagnée !", `${sous} : +${REGLAGES_EVENEMENTS.primeJetons} jetons`, 2400);
  },

  // Les 40 secondes sont passées
  finirPrime() {
    const c = this.prime.cible;
    this.prime = null;
    if (c.joueur && c.vivant) this.gagnerPrime("Tu as tenu bon");
    else annonceKill(`👑 <b>${c.nom}</b> garde sa couronne`);
  },

  // Appelé à chaque élimination
  elimination(victime, tueur) {
    if (this.estPrime(victime)) {
      this.prime = null;
      if (tueur && tueur.joueur && tueur !== victime) this.gagnerPrime(`${victime.nom} est éliminé`);
      else annonceKill("👑 La prime est terminée");
    }
    // Dernier debout avec la couronne : elle est gagnée aussi
    if (this.prime && this.prime.cible.joueur && Jeu.gagne) { this.prime = null; this.gagnerPrime("Dernier debout"); }
  },

  creerCouronne() {
    const g = (this.couronne = new THREE.Group());
    const or = new THREE.MeshBasicMaterial({ color: 0xffb21f, toneMapped: false, depthTest: false, fog: false });
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.5, 0.3, 10, 1, true), or));
    or.side = THREE.DoubleSide;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2, p = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 4), or);
      p.position.set(Math.cos(a) * 0.5, 0.35, Math.sin(a) * 0.5);
      g.add(p);
    }
    g.traverse((o) => { o.renderOrder = 5; });
    g.scale.setScalar(1.5);
    g.visible = false;
    this.scene.add(g);
  },

  majCouronne() {
    const p = this.prime;
    this.couronne.visible = !!p;
    if (!p) return;
    this.couronne.position.set(p.cible.x, p.cible.y + 5 + Math.sin(Jeu.temps * 3) * 0.1, p.cible.z);
    this.couronne.rotation.y = Jeu.temps * 1.5;
  },

  // ---------- Affichage ----------
  // Petites lignes sous l'information de zone
  lignes() {
    const s = (fin) => `${Math.max(0, Math.ceil(fin - Jeu.temps))} s`;
    const t = [];
    if (this.prime) t.push(`👑 ${this.prime.cible.joueur ? "Prime sur toi" : `Prime : ${this.prime.cible.nom}`} <b>${s(this.prime.fin)}</b>`);
    if (this.tempete) t.push(`⛈️ Tempête <b>${s(this.tempete.fin)}</b>`);
    return t.map((l) => `<br>${l}`).join("");
  },

  dessinerCarte(g, X, Z) {
    const gros = 4.5 + Math.sin(Jeu.temps * 5);
    const point = (x, z, couleur) => {
      g.fillStyle = couleur; g.strokeStyle = "#fff"; g.lineWidth = 1.5;
      g.beginPath(); g.arc(X(x), Z(z), gros, 0, Math.PI * 2); g.fill(); g.stroke();
    };
    for (const l of this.largages) if (!l.fini) point(l.x, l.z, "#b45cff");
    if (this.prime && !this.prime.cible.joueur) point(this.prime.cible.x, this.prime.cible.z, "#ff9f1a");
  },
};

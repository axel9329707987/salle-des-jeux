// =====================================================================
//  COMBAT — tirs, coups de poêle, grenades, explosions, et butin au sol
// =====================================================================

const Combat = {
  projectiles: [], grenades: [], butins: [], effets: [], coffres: [],

  init(scene) {
    this.scene = scene;
    this.projectiles = []; this.grenades = []; this.butins = []; this.effets = []; this.coffres = [];
    this.geoBalle = new THREE.BoxGeometry(1.3, 0.09, 0.09);
    this.matBalle = new THREE.MeshBasicMaterial({ color: 0xfff0a0, toneMapped: false });
    this.matRoquette = new THREE.MeshBasicMaterial({ color: 0xff4fd8 });
    this.geoBoule = new THREE.SphereGeometry(1, 12, 8);
  },

  nouvelleArme(type, rarete) {
    const d = ARMES[type];
    return { type, rarete, chargeur: d.chargeur || 0, reserve: (d.chargeur || 0) * 2 };
  },
  degatsArme(a) { return ARMES[a.type].degats * RARETES_ARMES[a.rarete].bonus; },

  // ---------- Tirer ----------
  // Renvoie true si un coup est parti
  tirer(c) {
    if (!c.vivant || c.etat !== "sol" || Jeu.temps < c.prochainTir || c.recharge) return false;
    const a = c.arme, d = ARMES[a.type];
    c.soin = null;
    if (d.melee) return this.coupDePoele(c);
    if (a.chargeur <= 0) { if (a.reserve > 0) this.recharger(c); else if (c.joueur) Son.vide(); c.prochainTir = Jeu.temps + 0.25; return false; }
    a.chargeur--;
    c.prochainTir = Jeu.temps + 1 / d.cadence;
    // La balle part du bout du canon, mais jamais de l'autre côté d'un mur
    const cos = Math.cos(c.angle), sin = Math.sin(c.angle);
    const mur = Monde.segmentTouche(c.x, c.z, c.x + cos * 1.2, c.z + sin * 1.2);
    const canon = mur === null ? 1.2 : mur * 1.2 * 0.9;
    const departX = c.x + cos * canon, departZ = c.z + sin * canon;
    const plombs = d.plombs || 1;
    for (let i = 0; i < plombs; i++) {
      const ang = c.angle + (Math.random() - 0.5) * 2 * d.dispersion * (c.precisionBot || 1);
      const mesh = new THREE.Mesh(this.geoBalle, d.explosif ? this.matRoquette : this.matBalle);
      if (d.explosif) mesh.scale.set(1.2, 3, 3);
      mesh.position.set(departX, 1.1, departZ);
      mesh.rotation.y = -ang;
      this.scene.add(mesh);
      this.projectiles.push({
        x: departX, z: departZ, dx: Math.cos(ang), dz: Math.sin(ang), vitesse: d.vitesse, reste: d.portee,
        degats: this.degatsArme(a) / 1, source: c, type: a.type, explosif: d.explosif, mesh,
      });
    }
    this.flashCanon(departX, departZ, c.angle);
    c.geste("tir");
    Son.tir(a.type, c.x, c.z);
    if (a.chargeur === 0 && a.reserve > 0) setTimeout(() => this.recharger(c), 250);
    return true;
  },

  coupDePoele(c) {
    c.prochainTir = Jeu.temps + 1 / ARMES.poele.cadence;
    Son.tir("poele", c.x, c.z);
    // Le perso donne un coup (vraie animation si c'est un modèle animé, sinon petit mouvement de l'arme)
    if (!c.geste("coup")) {
      c.porteArme.rotation.y = -1.2;
      setTimeout(() => (c.porteArme.rotation.y = 0), 150);
    }
    let cible = null, meilleure = Infinity;
    for (const o of Jeu.combattants) {
      if (o === c || !o.vivant || o.etat !== "sol") continue;
      const d = distance(c.x, c.z, o.x, o.z);
      if (d > ARMES.poele.portee + RAYON_PERSO) continue;
      if (Math.abs(angleNormal(angleVers(c.x, c.z, o.x, o.z) - c.angle)) > 1.0) continue;
      if (!Monde.ligneDeVue(c.x, c.z, o.x, o.z)) continue; // pas à travers un mur
      if (d < meilleure) { meilleure = d; cible = o; }
    }
    if (cible) cible.recevoirDegats(ARMES.poele.degats, c, "poele");
    return true;
  },

  recharger(c) {
    const a = c.arme, d = ARMES[a.type];
    if (d.melee || c.recharge || a.chargeur >= d.chargeur || a.reserve <= 0) return;
    c.soin = null;
    c.recharge = { fin: Jeu.temps + d.rechargement, arme: a };
    if (c.joueur) Son.recharge(d.rechargement);
  },
  finirRecharge(c) {
    const r = c.recharge;
    if (!r || Jeu.temps < r.fin) return;
    const a = r.arme, d = ARMES[a.type];
    const besoin = d.chargeur - a.chargeur, pris = Math.min(besoin, a.reserve);
    a.chargeur += pris; a.reserve -= pris;
    c.recharge = null;
  },

  // ---------- Grenades ----------
  lancerGrenade(c, tx, tz) {
    if (!c.vivant || c.grenades <= 0 || c.etat !== "sol" || Jeu.temps < c.prochainTir) return false;
    c.grenades--;
    c.prochainTir = Jeu.temps + 0.6;
    c.geste("lancer");
    const dist = Math.min(18, distance(c.x, c.z, tx, tz));
    const ang = angleVers(c.x, c.z, tx, tz);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3a5a2a, roughness: 0.6 }));
    mesh.castShadow = true;
    this.scene.add(mesh);
    this.grenades.push({ x0: c.x, z0: c.z, x1: c.x + Math.cos(ang) * dist, z1: c.z + Math.sin(ang) * dist, t: 0, vol: 0.85, boum: 1.9, source: c, mesh });
    Son.note(400, 200, 0.2, "triangle", 0.1 * Son.volume(c.x, c.z));
    return true;
  },

  explosion(x, z, rayon, degats, source, cause) {
    Son.explosion(x, z);
    // Boule de feu + fumée
    for (const [couleur, taille, duree] of [[0xffd34d, rayon * 0.9, 0.35], [0xff6a1f, rayon * 1.15, 0.55], [0x555555, rayon * 1.3, 1.4]]) {
      const m = new THREE.Mesh(this.geoBoule, new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0.9 }));
      m.position.set(x, 0.8, z); m.scale.setScalar(0.2);
      this.scene.add(m);
      this.effets.push({ mesh: m, t: 0, duree, taille });
    }
    if (cause === "bazooka") this.confettis(x, z);
    if (Jeu.moi && distance(x, z, Jeu.moi.x, Jeu.moi.z) < 25) Jeu.secouer(0.6 * (1 - distance(x, z, Jeu.moi.x, Jeu.moi.z) / 25));
    for (const o of Jeu.combattants) {
      if (!o.vivant || o.etat !== "sol") continue;
      const d = distance(x, z, o.x, o.z);
      if (d > rayon + RAYON_PERSO) continue;
      let dmg = degats * (1 - 0.6 * (d / (rayon + RAYON_PERSO)));
      if (!Monde.ligneDeVue(x, z, o.x, o.z)) dmg *= 0.3; // un mur protège un peu
      o.recevoirDegats(dmg, source, cause);
    }
  },

  confettis(x, z, couleurs = [0xff4fd8, 0xffe14d, 0x39ff88, 0x5ab4ff, 0xffffff]) {
    for (let i = 0; i < 40; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.15), new THREE.MeshBasicMaterial({ color: choisir(couleurs), side: THREE.DoubleSide }));
      m.position.set(x, 1, z);
      this.scene.add(m);
      this.effets.push({ mesh: m, t: 0, duree: 1.6, confetti: true, vx: hasard(-6, 6), vy: hasard(4, 10), vz: hasard(-6, 6) });
    }
  },

  flashCanon(x, z, angle) {
    const m = new THREE.Mesh(this.geoBoule, new THREE.MeshBasicMaterial({ color: 0xffe28a, transparent: true, opacity: 0.95 }));
    m.position.set(x + Math.cos(angle) * 0.2, 1.1, z + Math.sin(angle) * 0.2);
    this.scene.add(m);
    this.effets.push({ mesh: m, t: 0, duree: 0.06, taille: 0.25 });
  },
  impact(x, z) {
    const m = new THREE.Mesh(this.geoBoule, new THREE.MeshBasicMaterial({ color: 0xdddddd, transparent: true, opacity: 0.7 }));
    m.position.set(x, 1.0, z);
    this.scene.add(m);
    this.effets.push({ mesh: m, t: 0, duree: 0.25, taille: 0.35 });
  },

  // ---------- Chaque image ----------
  maj(dt) {
    // Balles
    for (const p of this.projectiles) {
      const pas = Math.min(p.reste, p.vitesse * dt);
      const x1 = p.x + p.dx * pas, z1 = p.z + p.dz * pas;
      let tMin = Monde.segmentTouche(p.x, p.z, x1, z1), cible = null;
      for (const o of Jeu.combattants) {
        if (o === p.source || !o.vivant || o.etat !== "sol") continue;
        const t = tCercle(p.x, p.z, x1 - p.x, z1 - p.z, o.x, o.z, RAYON_PERSO + 0.15);
        if (t !== null && (tMin === null || t < tMin)) { tMin = t; cible = o; }
      }
      if (tMin !== null) {
        const hx = p.x + (x1 - p.x) * tMin, hz = p.z + (z1 - p.z) * tMin;
        if (p.explosif) this.explosion(hx, hz, ARMES.bazooka.explosif, p.degats, p.source, p.type);
        else if (cible) cible.recevoirDegats(p.degats, p.source, p.type);
        else { this.impact(hx, hz); Son.impact(hx, hz); }
        p.fini = true;
      } else {
        p.x = x1; p.z = z1; p.reste -= pas;
        if (p.reste <= 0) { p.fini = true; if (p.explosif) this.explosion(p.x, p.z, ARMES.bazooka.explosif, p.degats, p.source, p.type); }
      }
      p.mesh.position.set(p.x, 1.1, p.z);
    }
    for (const p of this.projectiles) if (p.fini) this.scene.remove(p.mesh);
    this.projectiles = this.projectiles.filter((p) => !p.fini);

    // Grenades : vol en cloche, puis elles attendent au sol avant d'exploser
    for (const g of this.grenades) {
      g.t += dt;
      const k = Math.min(1, g.t / g.vol);
      let x = g.x0 + (g.x1 - g.x0) * k, z = g.z0 + (g.z1 - g.z0) * k;
      // Si elle tape un mur ou un arbre en vol, elle s'arrête là et tombe
      if (g.bloquee) { x = g.bloquee.x; z = g.bloquee.z; }
      else if (g.px !== undefined) {
        const t = Monde.segmentTouche(g.px, g.pz, x, z);
        if (t !== null) { x = g.px + (x - g.px) * t * 0.8; z = g.pz + (z - g.pz) * t * 0.8; g.bloquee = { x, z }; }
      }
      g.px = x; g.pz = z;
      const hauteur = g.bloquee ? Math.max(0.25, g.mesh.position.y - dt * 8) : 0.25 + Math.sin(Math.PI * k) * 4;
      g.mesh.position.set(x, hauteur, z);
      if (g.t >= g.boum) { this.explosion(x, z, 5, 62, g.source, "grenade"); this.scene.remove(g.mesh); g.fini = true; }
    }
    this.grenades = this.grenades.filter((g) => !g.fini);

    // Effets visuels
    for (const e of this.effets) {
      e.t += dt;
      const k = e.t / e.duree;
      if (e.confetti) {
        e.vy -= 18 * dt;
        e.mesh.position.x += e.vx * dt; e.mesh.position.y = Math.max(0.05, e.mesh.position.y + e.vy * dt); e.mesh.position.z += e.vz * dt;
        e.mesh.rotation.x += dt * 8; e.mesh.rotation.y += dt * 5;
      } else {
        e.mesh.scale.setScalar(Math.max(0.01, e.taille * (0.3 + 0.7 * Math.min(1, k * 2))));
        e.mesh.material.opacity = Math.max(0, 0.9 * (1 - k));
      }
      if (k >= 1) { this.scene.remove(e.mesh); e.fini = true; }
    }
    this.effets = this.effets.filter((e) => !e.fini);

    // Coffres : couvercle qui s'ouvre, étincelles, et un tintement quand tu es près d'un coffre fermé
    for (const k of this.coffres) {
      if (k.ouvert) {
        k.t += dt;
        k.charniere.rotation.x = -Math.min(1, k.t / 0.35) * 1.9;
        k.halo.material.opacity = Math.max(0, 0.5 - k.t);
        k.etincelles.visible = k.t < 0.6;
        continue;
      }
      k.etincelles.rotation.y += dt * 1.6;
      k.halo.material.opacity = 0.35 + Math.sin(Jeu.temps * 3 + k.x) * 0.15;
      k.prochainSon -= dt;
      if (k.prochainSon <= 0) {
        k.prochainSon = 1.6;
        if (Jeu.moi && distance(k.x, k.z, Jeu.moi.x, Jeu.moi.z) < 22) Son.coffreProche(k.x, k.z);
      }
    }

    // Butin qui tourne et flotte
    for (const b of this.butins) {
      b.mesh.rotation.y += dt * 1.5;
      b.mesh.position.y = 0.55 + Math.sin(Jeu.temps * 3 + b.x) * 0.12;
    }
  },

  // ---------- Butin ----------
  creerButin(x, z, contenu) {
    const g = new THREE.Group();
    const couleur = contenu.arme ? RARETES_ARMES[contenu.arme.rarete].couleur : OBJETS[contenu.objet].couleur;
    // Anneau lumineux au sol (couleur de rareté)
    const anneau = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 24), new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    anneau.rotation.x = -Math.PI / 2; anneau.position.y = -0.5;
    const objet = new THREE.Group();
    if (contenu.arme) {
      const m = ModelesArmes.creer(contenu.arme.type, contenu.arme.rarete);
      const L = { pistolet: 0.4, pompe: 1.0, assaut: 1.1, sniper: 1.5, bazooka: 1.2 }[contenu.arme.type] || 1;
      m.position.x = -L * 0.35; m.scale.setScalar(1.35);
      objet.add(m);
    } else {
      objet.add(this.modeleObjet(contenu.objet));
    }
    g.add(anneau, objet);
    if (contenu.arme && contenu.arme.rarete >= 1) {
      const rayon = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.5, 6, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      rayon.position.y = 2.5;
      g.add(rayon);
    }
    g.position.set(x, 0.55, z);
    g.traverse((o) => { if (o.isMesh && o !== anneau) o.castShadow = true; });
    this.scene.add(g);
    const b = { x, z, ...contenu, mesh: g };
    this.butins.push(b);
    return b;
  },
  // Petits modèles des objets à ramasser
  modeleObjet(type) {
    const modele = Modeles.cloner("objet_" + type);   // vrai modèle (Blender) si chargé
    if (modele) return modele;
    const g = new THREE.Group(), t = (c, e) => Style3D.toon(c, e);
    const m = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
    switch (type) {
      case "bandage":
        m(new THREE.CylinderGeometry(0.14, 0.14, 0.26, 16), t(0xf5f0e6), 0, 0, 0, Math.PI / 2);
        m(new THREE.CylinderGeometry(0.05, 0.05, 0.27, 10), t(0xd8cfc0), 0, 0, 0, Math.PI / 2);
        m(new THREE.BoxGeometry(0.2, 0.01, 0.2), t(0xf5f0e6), 0.12, -0.13, 0);
        break;
      case "trousse":
        m(new THREE.BoxGeometry(0.55, 0.36, 0.38), t(0xe8323a));
        m(new THREE.BoxGeometry(0.06, 0.2, 0.39), t(0xffffff), 0, 0.02, 0);
        m(new THREE.BoxGeometry(0.2, 0.06, 0.39), t(0xffffff), 0, 0.02, 0);
        m(new THREE.TorusGeometry(0.09, 0.025, 6, 12, Math.PI), t(0x333333), 0, 0.18, 0);
        break;
      case "smoothie":
        m(new THREE.CylinderGeometry(0.15, 0.11, 0.42, 14), t(0x4dc3ff, { emissive: 0x1a6aa0, emissiveIntensity: 0.4 }));
        m(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 14), t(0xffffff), 0, 0.23, 0);
        m(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), t(0xff5fa8), 0.04, 0.36, 0, 0, 0, -0.3);
        break;
      case "grenade":
        m(new THREE.SphereGeometry(0.17, 12, 10), t(0x4a7a32, { flatShading: true }));
        m(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 10), t(0x777777), 0, 0.18, 0);
        m(new THREE.TorusGeometry(0.06, 0.015, 6, 12), t(0xcccccc), 0.08, 0.22, 0, 0, Math.PI / 2);
        break;
      case "munitions":
        m(new THREE.BoxGeometry(0.5, 0.26, 0.32), t(0x5a6a3a));
        m(new THREE.BoxGeometry(0.52, 0.05, 0.34), t(0x3a4a28), 0, 0.12, 0);
        for (let i = 0; i < 4; i++) {
          m(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8), t(0xe8b830), -0.15 + i * 0.1, 0.22, 0);
          m(new THREE.ConeGeometry(0.03, 0.06, 8), t(0xc07a2a), -0.15 + i * 0.1, 0.32, 0);
        }
        break;
    }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return g;
  },

  // ---------- Coffres de butin ----------
  creerCoffre(x, z) {
    const g = new THREE.Group();
    let charniere;
    const modele = Modeles.cloner("coffre");
    if (modele) {
      // Vrai coffre (Blender) : le couvercle a déjà son pivot sur la charnière arrière
      g.add(modele);
      charniere = Modeles.noeud(modele, "Couvercle");
    } else {
      const bois = Style3D.toon(0x9a5a2a), or = Style3D.toon(0xffc53a, { emissive: 0xb07a10, emissiveIntensity: 0.35 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.7), bois); base.position.y = 0.28;
      g.add(base);
      for (const bx of [-0.42, 0.42]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.57, 0.72), or); b.position.set(bx, 0.28, 0); g.add(b); }
      // Couvercle arrondi, articulé à l'arrière
      charniere = new THREE.Group(); charniere.position.set(0, 0.55, -0.35);
      const couvercle = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.1, 16, 1, false, 0, Math.PI), bois);
      couvercle.rotation.z = Math.PI / 2; couvercle.rotation.y = 0; couvercle.position.z = 0.35;
      charniere.add(couvercle);
      for (const bx of [-0.42, 0.42]) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.1, 16, 1, false, 0, Math.PI), or);
        b.rotation.z = Math.PI / 2; b.position.set(bx, 0, 0.35); charniere.add(b);
      }
      const serrure = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.06), or); serrure.position.set(0, 0.0, 0.72); charniere.add(serrure);
      g.add(charniere);
    }
    // Lueur dorée au sol + petites étincelles qui tournent
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.15, 32), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false }));
    halo.rotation.x = -Math.PI / 2; halo.position.y = 0.06; g.add(halo);
    const etincelles = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), new THREE.MeshBasicMaterial({ color: 0xfff2a0, toneMapped: false }));
      e.position.set(Math.cos(i * 1.57) * 0.8, 0.5 + (i % 2) * 0.4, Math.sin(i * 1.57) * 0.8);
      etincelles.add(e);
    }
    g.add(etincelles);
    g.traverse((o) => { if (o.isMesh && o.material.toneMapped !== false) { o.castShadow = true; o.receiveShadow = true; } });
    g.position.set(x, 0, z);
    g.rotation.y = Math.random() * Math.PI * 2;
    this.scene.add(g);
    Monde.ajouterCercle(x, z, 0.55);
    const c = { x, z, ouvert: false, t: 0, mesh: g, charniere, halo, etincelles, prochainSon: Math.random() * 1.5 };
    this.coffres.push(c);
    return c;
  },

  coffreProche(c, rayon = 2.4) {
    let meilleur = null, dmin = rayon;
    for (const k of this.coffres) { if (k.ouvert) continue; const d = distance(c.x, c.z, k.x, k.z); if (d < dmin) { dmin = d; meilleur = k; } }
    return meilleur;
  },

  // Ouvre un coffre : une arme (rare au minimum) + munitions + un objet utile, éparpillés devant
  ouvrirCoffre(qui, k) {
    if (k.ouvert) return;
    k.ouvert = true; k.t = 0;
    let rarete = Math.max(1, tirerRarete(1.5));
    let type = choisir(["pistolet", "pompe", "pompe", "assaut", "assaut", "assaut", "sniper"]);
    if (rarete === 3 && Math.random() < 0.4) type = "bazooka";
    const contenus = [
      { arme: this.nouvelleArme(type, rarete) },
      { objet: "munitions", quantite: 1 },
      choisir([{ objet: "smoothie", quantite: 1 }, { objet: "bandage", quantite: 3 }, { objet: "grenade", quantite: 2 }, { objet: "trousse", quantite: 1 }]),
    ];
    if (k.largage) contenus.splice(0, contenus.length, ...Evenements.contenuLargage());
    const face = angleVers(k.x, k.z, qui.x, qui.z);
    contenus.forEach((ct, i) => {
      const a = face + (i - 1) * 0.7;
      const p = Monde.deplacer(k.x, k.z, Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0.3);
      this.creerButin(p.x, p.z, ct);
    });
    this.confettis(k.x, k.z, [0xffd23f, 0xfff2a0, 0xffffff, 0xffb21f]);
    Son.coffre(k.x, k.z);
  },

  retirerButin(b) { this.scene.remove(b.mesh); this.butins = this.butins.filter((x) => x !== b); },

  genererButinInitial() {
    // Un coffre dans chaque maison + une douzaine dehors
    for (const m of Monde.maisons) this.creerCoffre(m.x + hasard(-m.w / 4, m.w / 4), m.z + hasard(-m.d / 4, m.d / 4));
    for (let i = 0; i < 12; i++) { const p = Monde.pointLibre(8, 1.8); this.creerCoffre(p.x, p.z); }
    for (const p of Monde.pointsDeButin()) {
      if (p.arme || Math.random() < 0.55) {
        let rarete = tirerRarete(p.bonus);
        let type = choisir(["pistolet", "pistolet", "pistolet", "pompe", "pompe", "assaut", "assaut", "assaut", "sniper"]);
        if (rarete === 3 && Math.random() < 0.35) type = "bazooka";
        this.creerButin(p.x, p.z, { arme: this.nouvelleArme(type, rarete) });
        // une boîte de munitions à côté
        if (Math.random() < 0.6) this.creerButin(p.x + hasard(-1.2, 1.2), p.z + hasard(-1.2, 1.2), { objet: "munitions", quantite: 1 });
      } else {
        const objet = choisir(["bandage", "bandage", "bandage", "munitions", "munitions", "smoothie", "smoothie", "grenade", "grenade", "trousse"]);
        const quantite = { bandage: 3, munitions: 1, smoothie: 1, grenade: 2, trousse: 1 }[objet];
        this.creerButin(p.x, p.z, { objet, quantite });
      }
    }
  },

  // Y a-t-il un adversaire sous ce point ? (le viseur devient rouge)
  cibleSous(x, z) {
    return Jeu.combattants.some((o) => !o.joueur && o.vivant && o.etat === "sol" && distance(x, z, o.x, o.z) < 1.3);
  },

  butinProche(c, rayon = 1.6) {
    let meilleur = null, dmin = rayon;
    for (const b of this.butins) { const d = distance(c.x, c.z, b.x, b.z); if (d < dmin) { dmin = d; meilleur = b; } }
    return meilleur;
  },

  // Valeur d'une arme (pour que les bots gardent la meilleure)
  valeurArme(a) {
    if (!a) return 0;
    return { poele: 1, pistolet: 10, pompe: 18, assaut: 22, sniper: 20, bazooka: 30 }[a.type] * RARETES_ARMES[a.rarete].bonus;
  },

  // Ramasser un objet. Renvoie un texte (pour le joueur) ou null
  ramasser(c, b) {
    if (b.arme) {
      let place = c.armes.findIndex((a, i) => i > 0 && !a);
      if (place === -1) {
        // sac plein : on échange avec l'arme en main (ou la moins bonne pour un bot)
        if (c.joueur) place = c.choix > 0 ? c.choix : 1;
        else {
          place = [1, 2, 3].reduce((m, i) => (this.valeurArme(c.armes[i]) < this.valeurArme(c.armes[m]) ? i : m), 1);
          if (this.valeurArme(c.armes[place]) >= this.valeurArme(b.arme)) return null;
        }
        this.creerButin(c.x + hasard(-0.8, 0.8), c.z + hasard(-0.8, 0.8), { arme: c.armes[place] });
      }
      c.armes[place] = b.arme;
      if (c.joueur || c.choix === 0) { c.choix = place; c.recharge = null; }
      c.majArme3D();
      this.retirerButin(b);
      if (c.joueur) Son.ramasse();
      return `${ARMES[b.arme.type].nom} ${RARETES_ARMES[b.arme.rarete].nom}`;
    }
    const q = b.quantite || 1;
    switch (b.objet) {
      case "bandage": c.bandages += q; break;
      case "trousse": c.trousses += q; break;
      case "smoothie": c.smoothies += q; break;
      case "grenade": c.grenades += q; break;
      case "munitions": for (const a of c.armes) if (a && ARMES[a.type].chargeur) a.reserve += ARMES[a.type].chargeur * 2; break;
    }
    this.retirerButin(b);
    if (c.joueur) Son.ramasse();
    return `${OBJETS[b.objet].nom}${q > 1 ? " ×" + q : ""}`;
  },

  // Quand quelqu'un meurt, tout son sac tombe par terre en cercle
  lacherSac(c) {
    const contenus = [];
    for (let i = 1; i < 4; i++) if (c.armes[i]) contenus.push({ arme: c.armes[i] });
    if (c.bandages) contenus.push({ objet: "bandage", quantite: c.bandages });
    if (c.trousses) contenus.push({ objet: "trousse", quantite: c.trousses });
    if (c.smoothies) contenus.push({ objet: "smoothie", quantite: c.smoothies });
    if (c.grenades) contenus.push({ objet: "grenade", quantite: c.grenades });
    contenus.push({ objet: "munitions", quantite: 1 });
    contenus.forEach((ct, i) => {
      const a = (i / contenus.length) * Math.PI * 2;
      const p = Monde.deplacer(c.x, c.z, Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0.3);
      this.creerButin(p.x, p.z, ct);
    });
  },
};

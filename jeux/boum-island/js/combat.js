// =====================================================================
//  COMBAT — tirs, coups de poêle, grenades, explosions, et butin au sol
// =====================================================================

const Combat = {
  projectiles: [], grenades: [], butins: [], effets: [],

  init(scene) {
    this.scene = scene;
    this.projectiles = []; this.grenades = []; this.butins = []; this.effets = [];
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
    const departX = c.x + Math.cos(c.angle) * 1.2, departZ = c.z + Math.sin(c.angle) * 1.2;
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
    Son.tir(a.type, c.x, c.z);
    if (a.chargeur === 0 && a.reserve > 0) setTimeout(() => this.recharger(c), 250);
    return true;
  },

  coupDePoele(c) {
    c.prochainTir = Jeu.temps + 1 / ARMES.poele.cadence;
    Son.tir("poele", c.x, c.z);
    // Petit mouvement de l'arme
    c.porteArme.rotation.y = -1.2;
    setTimeout(() => (c.porteArme.rotation.y = 0), 150);
    let cible = null, meilleure = Infinity;
    for (const o of Jeu.combattants) {
      if (o === c || !o.vivant || o.etat !== "sol") continue;
      const d = distance(c.x, c.z, o.x, o.z);
      if (d > ARMES.poele.portee + RAYON_PERSO) continue;
      if (Math.abs(angleNormal(angleVers(c.x, c.z, o.x, o.z) - c.angle)) > 1.0) continue;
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
    if (c.joueur) Son.recharge();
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
    if (c.grenades <= 0 || c.etat !== "sol" || Jeu.temps < c.prochainTir) return false;
    c.grenades--;
    c.prochainTir = Jeu.temps + 0.6;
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

  confettis(x, z) {
    for (let i = 0; i < 40; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.15), new THREE.MeshBasicMaterial({ color: choisir([0xff4fd8, 0xffe14d, 0x39ff88, 0x5ab4ff, 0xffffff]), side: THREE.DoubleSide }));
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
      const d = ARMES[contenu.arme.type];
      const L = { pistolet: 0.5, pompe: 0.9, assaut: 1.0, sniper: 1.3, bazooka: 1.1 }[contenu.arme.type];
      const m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.16, 0.14), Style3D.toon(d.couleur));
      const bande = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.19, 0.17), new THREE.MeshStandardMaterial({ color: couleur, emissive: couleur, emissiveIntensity: 0.6 }));
      objet.add(m, bande);
    } else {
      const forme = { bandage: new THREE.BoxGeometry(0.4, 0.2, 0.3), trousse: new THREE.BoxGeometry(0.5, 0.35, 0.35), smoothie: new THREE.CylinderGeometry(0.15, 0.12, 0.5, 12), grenade: new THREE.SphereGeometry(0.22, 10, 8), munitions: new THREE.BoxGeometry(0.5, 0.3, 0.35) }[contenu.objet];
      objet.add(new THREE.Mesh(forme, Style3D.toon(couleur, { emissive: couleur, emissiveIntensity: 0.2 })));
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
  retirerButin(b) { this.scene.remove(b.mesh); this.butins = this.butins.filter((x) => x !== b); },

  genererButinInitial() {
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

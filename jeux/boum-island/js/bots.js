// =====================================================================
//  BOTS — l'intelligence des 19 adversaires
//  Toutes les 0,25 s, chaque bot regarde autour de lui et choisit quoi faire.
// =====================================================================

const Bots = {
  // Prépare la "personnalité" d'un bot
  equiper(c) {
    c.ia = {
      precision: hasard(0.05, 0.2),     // erreur de visée (radians) : plus petit = meilleur
      reaction: hasard(0.25, 0.8),      // temps avant de tirer quand il voit quelqu'un
      courage: hasard(0.3, 1),          // à quel point il fonce
      prochaineDecision: Math.random() * 0.3,
      but: null, cible: null, vuDepuis: 0, sens: Math.random() < 0.5 ? 1 : -1, changeSens: 0,
      bloque: 0, detour: null, dernierePos: { x: 0, z: 0, t: 0 },
    };
    c.precisionBot = hasard(1.0, 1.8); // ils dispersent un peu plus que toi
    const diff = Jeu.difficulte;
    c.ia.precision *= diff.precision;
    c.ia.reaction *= diff.reaction;
  },

  maj(c, dt) {
    if (!c.vivant || c.etat !== "sol") return;
    const ia = c.ia;
    Combat.finirRecharge(c);
    c.soigner();

    // Ramasse ce qui traîne à ses pieds
    const b = Combat.butinProche(c, 1.3);
    if (b) Combat.ramasser(c, b);
    const k = Combat.coffreProche(c, 1.9);
    if (k) Combat.ouvrirCoffre(c, k);

    if (Jeu.temps >= ia.prochaineDecision) { this.decider(c); ia.prochaineDecision = Jeu.temps + 0.25; }

    // ----- Se déplacer -----
    let dx = 0, dz = 0;
    if (ia.detour && Jeu.temps < ia.detour.fin) { dx = Math.cos(ia.detour.a); dz = Math.sin(ia.detour.a); }
    else if (ia.mode === "combat" && ia.cible) {
      const d = distance(c.x, c.z, ia.cible.x, ia.cible.z);
      const ideale = this.distanceIdeale(c);
      const a = angleVers(c.x, c.z, ia.cible.x, ia.cible.z);
      let avance = d > ideale + 3 ? 1 : d < ideale - 3 ? -0.8 : 0;
      if (c.arme.type === "poele") avance = 1;
      if (Jeu.temps > ia.changeSens) { ia.sens *= -1; ia.changeSens = Jeu.temps + hasard(0.6, 1.8); }
      dx = Math.cos(a) * avance + Math.cos(a + Math.PI / 2) * ia.sens * 0.8;
      dz = Math.sin(a) * avance + Math.sin(a + Math.PI / 2) * ia.sens * 0.8;
    } else if (ia.but && !c.soin) {
      const d = distance(c.x, c.z, ia.but.x, ia.but.z);
      if (d > 0.8) { dx = (ia.but.x - c.x) / d; dz = (ia.but.z - c.z) / d; }
    }
    const n = Math.hypot(dx, dz);
    const vitesse = VITESSE * (c.soin ? 0.35 : 0.92);
    if (n > 0.01) {
      const p = Monde.deplacer(c.x, c.z, (dx / n) * vitesse * dt, (dz / n) * vitesse * dt);
      c.vx = (p.x - c.x) / Math.max(dt, 1e-3); c.vz = (p.z - c.z) / Math.max(dt, 1e-3);
      c.x = p.x; c.z = p.z;
      if (ia.mode !== "combat") c.angle = Math.atan2(dz, dx);
    } else { c.vx = c.vz = 0; }

    // Coincé contre un obstacle ? On fait un petit détour
    if (Jeu.temps - ia.dernierePos.t > 1) {
      if (n > 0.01 && distance(c.x, c.z, ia.dernierePos.x, ia.dernierePos.z) < 1.2) ia.detour = { a: Math.random() * Math.PI * 2, fin: Jeu.temps + 0.9 };
      ia.dernierePos = { x: c.x, z: c.z, t: Jeu.temps };
    }

    // ----- Viser et tirer -----
    if (ia.mode === "combat" && ia.cible && ia.cible.vivant) {
      const visee = angleVers(c.x, c.z, ia.cible.x, ia.cible.z) + ia.erreur;
      const diff = angleNormal(visee - c.angle);
      c.angle += limiter(diff, -8 * dt, 8 * dt); // il tourne vite, mais pas instantanément
      const d = distance(c.x, c.z, ia.cible.x, ia.cible.z);
      const portee = c.def.melee ? c.def.portee + 0.6 : c.def.portee * 0.9;
      if (Math.abs(diff) < 0.2 && d < portee && Jeu.temps - ia.vuDepuis > ia.reaction) Combat.tirer(c);
    }
  },

  distanceIdeale(c) {
    return { poele: 1.5, pistolet: 14, pompe: 6, assaut: 18, sniper: 40, bazooka: 22 }[c.arme.type];
  },

  // Choisit la meilleure arme selon la distance (et qui a encore des balles)
  choisirArme(c, d) {
    let meilleur = 0, score = -1;
    c.armes.forEach((a, i) => {
      if (!a || i === 0) return;
      if (a.chargeur + a.reserve <= 0) return;
      const t = a.type;
      let s = Combat.valeurArme(a);
      if (t === "pompe") s *= d < 10 ? 2 : 0.4;
      if (t === "sniper") s *= d > 28 ? 2 : 0.5;
      if (t === "bazooka") s *= d > 6 ? 1.5 : 0.2; // pas à bout portant !
      if (s > score) { score = s; meilleur = i; }
    });
    if (meilleur !== c.choix) { c.choix = meilleur; c.recharge = null; c.majArme3D(); }
  },

  decider(c) {
    const ia = c.ia;
    const zone = Jeu.zone;
    // 1) Un ennemi en vue ?
    let ennemi = null, dmin = Infinity, priorite = Infinity;
    const vision = (c.armes.some((a) => a && a.type === "sniper") ? 60 : 34) * Evenements.visibilite();
    for (const o of Jeu.combattants) {
      if (o === c || !o.vivant || o.etat !== "sol") continue;
      const d = distance(c.x, c.z, o.x, o.z);
      const p = Evenements.estPrime(o) ? d * 0.4 : d; // la prime attire les tirs
      if (d < vision && p < priorite && Monde.ligneDeVue(c.x, c.z, o.x, o.z)) { priorite = p; dmin = d; ennemi = o; }
    }
    const aUneArme = c.armes.some((a, i) => i > 0 && a && a.chargeur + a.reserve > 0);
    const vie = c.pv + c.bouclier;

    // 2) Se soigner si c'est calme
    if (!c.soin && (!ennemi || dmin > 16)) {
      if (c.pv < 60 && c.trousses > 0 && c.commencerSoin("trousse")) return;
      if (c.pv < 70 && c.bandages > 0 && c.commencerSoin("bandage")) return;
      if (c.bouclier < 50 && c.smoothies > 0 && c.commencerSoin("smoothie")) return;
    }
    // 3) Hors de la zone (ou bientôt) → on fonce dedans, même en combat si ça brûle
    const dZone = distance(c.x, c.z, zone.cx, zone.cz);
    const horsZone = dZone > zone.r - 3;
    const horsProchaine = distance(c.x, c.z, zone.px, zone.pz) > zone.pr - 2 && zone.phase === "attente" && zone.reste < 20;
    if (horsZone && (!ennemi || vie < 60 || dZone > zone.r + 8)) {
      ia.mode = "zone"; ia.cible = null;
      ia.but = { x: zone.px + hasard(-zone.pr * 0.4, zone.pr * 0.4), z: zone.pz + hasard(-zone.pr * 0.4, zone.pr * 0.4) };
      return;
    }
    // 4) Combat
    // Sans arme à feu, on ne se bat que si l'autre est vraiment collé (sinon on cherche une arme)
    if (ennemi && (aUneArme || dmin < 3.5 * ia.courage + 1.5)) {
      if (ia.cible !== ennemi) { ia.vuDepuis = Jeu.temps; ia.cible = ennemi; }
      ia.mode = "combat";
      const bouge = Math.hypot(ennemi.vx || 0, ennemi.vz || 0) > 1 ? 1.6 : 1; // une cible qui bouge est plus dure à toucher
      ia.erreur = (Math.random() - 0.5) * 2 * ia.precision * bouge * (1 + dmin / 40);
      this.choisirArme(c, dmin);
      // Fuir quand on est presque mort et que l'autre est en pleine forme
      if (vie < 25 && ennemi.pv + ennemi.bouclier > 70 && Math.random() > ia.courage) {
        ia.mode = "fuite";
        const a = angleVers(ennemi.x, ennemi.z, c.x, c.z);
        ia.but = { x: c.x + Math.cos(a) * 20, z: c.z + Math.sin(a) * 20 };
      }
      return;
    }
    ia.cible = null;
    // 5) Aller chercher du butin intéressant
    if (!ia.but || distance(c.x, c.z, ia.but.x, ia.but.z) < 1.5 || ia.mode !== "butin" || Math.random() < 0.05) {
      let meilleur = null, score = 0;
      for (const b of Combat.butins) {
        const d = distance(c.x, c.z, b.x, b.z);
        if (d > 30) continue;
        let s = 0;
        if (b.arme) s = aUneArme ? Math.max(0, Combat.valeurArme(b.arme) - Math.min(...[1, 2, 3].map((i) => Combat.valeurArme(c.armes[i])))) : 40;
        else if (b.objet === "munitions") s = aUneArme ? 8 : 0;
        else if (b.objet === "smoothie") s = c.bouclier < 80 ? 12 : 2;
        else s = 6;
        s /= 1 + d / 8;
        if (!Monde.dansIle(b.x, b.z, 0) || distance(b.x, b.z, zone.cx, zone.cz) > zone.r) s = 0;
        if (s > score) { score = s; meilleur = b; }
      }
      for (const k of Combat.coffres) {
        if (k.ouvert) continue;
        const d = distance(c.x, c.z, k.x, k.z);
        if (d > (k.largage ? 60 : 30) || distance(k.x, k.z, zone.cx, zone.cz) > zone.r) continue;
        const s = (aUneArme ? 18 : 35) * (k.largage ? 4 : 1) / (1 + d / 8);
        if (s > score) { score = s; meilleur = k; }
      }
      if (meilleur && score > 0.4) { ia.mode = "butin"; ia.but = { x: meilleur.x, z: meilleur.z }; return; }
      // 6) Rien à faire : se balader vers l'intérieur de la prochaine zone
      ia.mode = "balade";
      const a = Math.random() * Math.PI * 2, r = Math.random() * zone.pr * 0.8;
      ia.but = { x: zone.px + Math.cos(a) * r, z: zone.pz + Math.sin(a) * r };
    }
  },
};

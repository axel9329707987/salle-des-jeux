// =====================================================================
//  ARMES 3D — de vrais petits modèles (crosse, chargeur, lunette…)
//  Chaque arme est tournée vers +x, la poignée est à l'origine.
//  Utilisé pour l'arme en main ET pour l'arme posée au sol.
// =====================================================================

const ModelesArmes = {
  _mats: new Map(),
  mat(couleur, extra) {
    const cle = couleur + JSON.stringify(extra || {});
    if (!this._mats.has(cle)) this._mats.set(cle, Style3D.toon(couleur, extra));
    return this._mats.get(cle);
  },

  // Petites briques : une boîte / un cylindre couché le long de x
  boite(g, [lx, ly, lz], [x, y, z], couleur, rz = 0, extra) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(lx, ly, lz), this.mat(couleur, extra));
    m.position.set(x, y, z); m.rotation.z = rz;
    g.add(m); return m;
  },
  tube(g, r1, r2, long, [x, y, z], couleur, extra, cotes = 12) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, long, cotes), this.mat(couleur, extra));
    m.rotation.z = -Math.PI / 2; m.position.set(x, y, z);
    g.add(m); return m;
  },

  // Le matériau de la bande de rareté, un par rareté, partagé par toutes les armes
  _rarete: [],
  matRarete(modele, rarete) {
    if (!this._rarete[rarete]) {
      const m = modele.clone();
      const c = RARETES_ARMES[rarete] ? RARETES_ARMES[rarete].couleur : "#b8c0c8";
      m.color.set(c);
      m.emissive.set(c);
      m.emissiveIntensity = rarete >= 2 ? 0.7 : 0.45;   // violet et doré brillent plus
      this._rarete[rarete] = m;
    }
    return this._rarete[rarete];
  },

  creer(type, rarete = 0) {
    // Vrai modèle (fait dans Blender) s'il est chargé ; sinon l'ancienne arme en formes de base
    const modele = Modeles.cloner("arme_" + type);
    if (modele) {
      modele.traverse((o) => {
        if (o.isMesh && o.material.name === "Rarete") o.material = this.matRarete(o.material, rarete);
      });
      return modele;
    }
    const g = new THREE.Group();
    const rar = RARETES_ARMES[rarete] ? RARETES_ARMES[rarete].couleur : "#b8c0c8";
    const brille = { emissive: rar, emissiveIntensity: 0.55 };
    const NOIR = 0x26282e, GRIS = 0x4a4f5a, METAL = 0x7d8590, BOIS = 0x8a5228, BOIS2 = 0x6b3d1c;
    switch (type) {
      case "poele": {
        const fond = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.25, 0.06, 20), this.mat(0x2c2c30));
        const bord = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.035, 6, 20), this.mat(0x3c3c42));
        bord.rotation.x = Math.PI / 2; bord.position.y = 0.03;
        const oeuf = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 14), this.mat(0xffffff));
        oeuf.position.y = 0.035;
        const jaune = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 6), this.mat(0xffc21a));
        jaune.position.y = 0.05; jaune.scale.y = 0.6;
        const tete = new THREE.Group(); tete.add(fond, bord, oeuf, jaune);
        tete.position.set(0.58, 0.16, 0); tete.rotation.z = Math.PI / 2.4;
        g.add(tete);
        this.boite(g, [0.42, 0.06, 0.06], [0.17, 0, 0], 0x5a3a1a);
        this.boite(g, [0.1, 0.07, 0.07], [-0.04, 0, 0], 0x2c2c30);
        break;
      }
      case "pistolet":
        this.boite(g, [0.4, 0.1, 0.08], [0.15, 0.07, 0], NOIR);            // culasse
        this.boite(g, [0.3, 0.06, 0.07], [0.12, 0.0, 0], GRIS);            // carcasse
        this.boite(g, [0.1, 0.22, 0.075], [-0.01, -0.1, 0], NOIR, 0.25);   // poignée
        this.boite(g, [0.1, 0.02, 0.03], [0.08, -0.06, 0], GRIS);          // pontet
        this.boite(g, [0.14, 0.025, 0.085], [0.2, 0.1, 0], rar, 0, brille); // bande de rareté
        this.tube(g, 0.022, 0.022, 0.06, [0.37, 0.07, 0], METAL);
        break;
      case "pompe":
        this.tube(g, 0.045, 0.045, 0.75, [0.4, 0.07, 0], NOIR);            // canon
        this.tube(g, 0.035, 0.035, 0.55, [0.33, -0.01, 0], GRIS);          // magasin
        this.boite(g, [0.24, 0.085, 0.1], [0.36, -0.01, 0], BOIS);         // pompe en bois
        this.boite(g, [0.26, 0.13, 0.1], [0.0, 0.04, 0], GRIS);            // boîtier
        this.boite(g, [0.08, 0.16, 0.07], [-0.08, -0.08, 0], BOIS2, 0.35); // poignée
        this.boite(g, [0.38, 0.11, 0.08], [-0.32, -0.03, 0], BOIS, 0.14);  // crosse
        this.boite(g, [0.05, 0.16, 0.085], [-0.5, -0.06, 0], 0x2a1a10, 0.14);
        this.boite(g, [0.12, 0.02, 0.105], [0.0, 0.115, 0], rar, 0, brille);
        break;
      case "assaut":
        this.boite(g, [0.44, 0.14, 0.09], [0.04, 0.04, 0], 0x3c4a34);      // boîtier
        this.boite(g, [0.28, 0.1, 0.095], [0.38, 0.04, 0], NOIR);          // garde-main
        this.tube(g, 0.024, 0.024, 0.3, [0.66, 0.05, 0], METAL);           // canon
        this.tube(g, 0.035, 0.03, 0.05, [0.82, 0.05, 0], NOIR);            // cache-flamme
        this.boite(g, [0.09, 0.24, 0.06], [0.14, -0.13, 0], NOIR, -0.25);  // chargeur
        this.boite(g, [0.07, 0.16, 0.065], [-0.06, -0.09, 0], NOIR, 0.35); // poignée
        this.boite(g, [0.3, 0.12, 0.065], [-0.3, 0.01, 0], 0x3c4a34, 0.05); // crosse
        this.boite(g, [0.3, 0.025, 0.04], [0.1, 0.125, 0], NOIR);          // rail
        this.boite(g, [0.07, 0.06, 0.05], [0.08, 0.16, 0], GRIS);          // viseur
        this.boite(g, [0.16, 0.03, 0.1], [0.02, 0.06, 0], rar, 0, brille);
        break;
      case "sniper": {
        this.tube(g, 0.026, 0.022, 0.85, [0.68, 0.05, 0], NOIR);           // long canon
        this.tube(g, 0.04, 0.03, 0.08, [1.1, 0.05, 0], NOIR);              // frein de bouche
        this.boite(g, [0.5, 0.12, 0.09], [0.06, 0.03, 0], 0x3a3f4a);       // boîtier
        this.boite(g, [0.42, 0.13, 0.075], [-0.4, 0.0, 0], 0x5a4632, 0.06); // crosse
        this.boite(g, [0.06, 0.15, 0.065], [-0.08, -0.09, 0], NOIR, 0.35);
        this.tube(g, 0.048, 0.048, 0.36, [0.06, 0.16, 0], NOIR);           // lunette
        this.tube(g, 0.06, 0.05, 0.06, [0.26, 0.16, 0], NOIR);
        const verre = this.mat(0x5fd0ff, { emissive: 0x3aa8ff, emissiveIntensity: 0.9 });
        const lentille = new THREE.Mesh(new THREE.CircleGeometry(0.045, 14), verre);
        lentille.rotation.y = Math.PI / 2; lentille.position.set(0.295, 0.16, 0); g.add(lentille);
        this.boite(g, [0.03, 0.06, 0.03], [0.0, 0.11, 0], NOIR);
        const levier = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), this.mat(METAL));
        levier.position.set(0.0, 0.06, 0.07); g.add(levier);
        this.boite(g, [0.18, 0.03, 0.1], [0.12, -0.04, 0], rar, 0, brille);
        break;
      }
      case "bazooka":
        this.tube(g, 0.12, 0.12, 1.05, [0.25, 0.12, 0], 0xff4fd8, null, 16);  // tube
        this.tube(g, 0.12, 0.17, 0.14, [0.84, 0.12, 0], 0xffd23f, null, 16);  // pavillon avant
        this.tube(g, 0.15, 0.12, 0.1, [-0.32, 0.12, 0], 0xffd23f, null, 16);  // arrière
        this.tube(g, 0.125, 0.125, 0.06, [0.15, 0.12, 0], 0x39ff88, null, 16);
        this.tube(g, 0.125, 0.125, 0.06, [0.45, 0.12, 0], 0x5ab4ff, null, 16);
        this.boite(g, [0.07, 0.16, 0.07], [0.0, -0.04, 0], NOIR, 0.3);
        this.boite(g, [0.07, 0.14, 0.07], [0.3, -0.03, 0], NOIR, 0.3);
        this.boite(g, [0.08, 0.09, 0.04], [0.2, 0.26, 0], NOIR);
        this.boite(g, [0.2, 0.03, 0.26], [0.6, 0.12, 0], rar, 0, brille);
        break;
    }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return g;
  },
};

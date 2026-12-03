// =====================================================================
//  PERSOS — un combattant (toi ou un bot) : son corps en 3D, sa vie, son sac
// =====================================================================

const ECHELLE_MODELE_PERSO = 0.95;  // taille des modèles KayKit (le groupe entier est encore ×1,1)
const ECHELLE_ARME_EN_MAIN = 1.15;  // nos armes un peu agrandies pour bien se lire vu de haut
const ARMES_DEUX_MAINS = new Set(["pompe", "assaut", "sniper", "bazooka"]);
// Comment nos armes (canon vers +x, dessus vers +y) sont tournées dans l'os de la main.
// Dans les poses « viser » de KayKit, l'axe y de l'os pointe vers le haut ; la direction de tir
// (vers l'avant du perso) a été mesurée dans le jeu pour chaque pose.
function prise(avantX, avantZ) {
  const avant = new THREE.Vector3(avantX, 0, avantZ).normalize(), dessus = new THREE.Vector3(0, 1, 0);
  const cote = avant.clone().cross(dessus);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(avant, dessus, cote));
}
const PRISES_ARMES = {
  deuxMains: prise(0.69, 0.72),   // pose Ranged_2H_Aiming
  uneMain: prise(0.88, -0.48),    // pose Ranged_1H_Aiming
  // La poêle se tient comme une épée : le manche suit l'axe y de l'os
  poele: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))),
};
// Os du bas du corps : les jambes ont leur propre animation, le reste (buste, bras, tête) la sienne
const OS_BAS = new Set(["root", "hips", "upperlegl", "lowerlegl", "footl", "toesl", "upperlegr", "lowerlegr", "footr", "toesr"]);

// Les animations partagées par tous les persos, coupées une fois pour toutes en « haut » et « bas »
const AnimsPersos = {
  _clips: null,
  clips() {
    if (this._clips) return this._clips;
    this._clips = {};
    for (const clip of Modeles.animations("anims")) {
      const estBas = (piste) => OS_BAS.has(piste.name.split(".")[0]);
      this._clips[clip.name] = {
        haut: new THREE.AnimationClip(clip.name + "_haut", clip.duration, clip.tracks.filter((p) => !estBas(p))),
        bas: new THREE.AnimationClip(clip.name + "_bas", clip.duration, clip.tracks.filter(estBas)),
      };
    }
    return this._clips;
  },
};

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

  // ---------- Le corps en 3D ----------
  construire(idCostume) {
    const g = (this.mesh = new THREE.Group());
    const cos = (this.costume = COSTUMES.find((c) => c.id === idCostume) || choisir(COSTUMES));
    // Vrai modèle animé (KayKit) s'il est chargé, sinon l'ancien perso en formes de base
    if (Modeles.a("perso_" + cos.id) && Modeles.a("anims")) this.construireModele(cos);
    else this.construireFormes(cos);

    // Anneau jaune sous tes pieds pour te repérer
    if (this.joueur) {
      const anneau = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 32), new THREE.MeshBasicMaterial({ color: 0xffe14d, transparent: true, opacity: 0.85 }));
      anneau.rotation.x = -Math.PI / 2; anneau.position.y = 0.05;
      g.add(anneau);
    }
    // Parachute (visible seulement pendant la chute)
    const para = (this.parachute = new THREE.Group());
    const voile = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.4),
      (this.joueur && SkinsBoum.materiauVoile()) || Style3D.toon(this.couleur, { side: THREE.DoubleSide }));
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

  // Le perso animé : modèle KayKit + squelette + animations partagées
  construireModele(cos) {
    const corps = Modeles.cloner("perso_" + cos.id);
    corps.rotation.y = Math.PI / 2;          // les modèles KayKit regardent vers +z, nos persos vers +x
    corps.scale.setScalar(ECHELLE_MODELE_PERSO);
    // Le matériau principal (celui qui a la texture) est copié pour ce perso, pour le flash rouge
    // quand il est touché ; la texture reste partagée. Les parties lumineuses (yeux, visière)
    // gardent leur matériau commun.
    let mat = null;
    const os = {};
    corps.traverse((o) => {
      if (o.isMesh && o.material.map) { mat = mat || o.material.clone(); o.material = mat; }
      if (o.isBone) os[o.name] = o;
    });
    this.materiaux = [mat];
    if (this.joueur && mat) SkinsBoum.teindreModele(mat);
    this.mesh.add(corps);

    // L'arme est accrochée à l'os prévu pour ça dans la main droite (elle suit donc la main).
    // Son orientation dans la main dépend de la façon de la tenir : voir PRISES_ARMES.
    const support = (this.supportArme = new THREE.Group());
    support.scale.setScalar(ECHELLE_ARME_EN_MAIN / ECHELLE_MODELE_PERSO);
    os.handslotr.add(support);
    this.porteArme = new THREE.Group();
    support.add(this.porteArme);

    // Les animations : une couche « bas » (bassin + jambes) et une couche « haut » (buste, bras, tête),
    // pour pouvoir courir ET viser en même temps.
    this.mixer = new THREE.AnimationMixer(corps);
    this.actions = {};
    this.anim = { haut: null, bas: null };
    this.finGeste = 0;
    this.dtAnim = 0;
  }

  // L'ancien perso « chibi » en formes de base (secours si le modèle n'a pas chargé)
  construireFormes(cos) {
    const g = this.mesh;
    const peauCouleur = cos.peau !== undefined ? cos.peau : choisir(PEAUX);
    const t = this.joueur ? SkinsBoum.teinte() : null; // teinture achetée à la Salle des jeux
    const peau = Style3D.toon(peauCouleur);
    const haut = Style3D.toon(Skins.teindreCouleur(cos.haut, t)), bas = Style3D.toon(Skins.teindreCouleur(cos.bas, t)), chaussures = Style3D.toon(cos.chaussures);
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
  }

  // ---------- Animations du perso animé ----------
  // Joue l'animation `nom` sur une couche ("haut" ou "bas"), avec un fondu depuis la précédente.
  jouer(couche, nom, { uneFois = false, vitesse = 1, fondu = 0.2 } = {}) {
    const clips = AnimsPersos.clips()[nom];
    if (!clips) return 0;
    const cle = nom + "_" + couche;
    const action = this.actions[cle] || (this.actions[cle] = this.mixer.clipAction(clips[couche]));
    const ancienne = this.anim[couche];
    if (ancienne === action && !uneFois) { action.timeScale = vitesse; return 0; }
    action.reset();
    action.setLoop(uneFois ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    action.clampWhenFinished = uneFois;
    action.timeScale = vitesse;
    action.fadeIn(fondu).play();
    // Même animation en haut et en bas (ex. : courir les mains vides) : on les garde synchronisées
    const autre = this.anim[couche === "haut" ? "bas" : "haut"];
    if (autre && autre.getClip().name.startsWith(nom + "_")) action.time = autre.time;
    if (ancienne && ancienne !== action) ancienne.fadeOut(fondu);
    this.anim[couche] = action;
    return clips[couche].duration / vitesse;
  }

  // Un geste ponctuel du haut du corps (coup de poêle, tir, lancer). Renvoie false si pas de perso animé.
  geste(type) {
    if (!this.mixer) return false;
    if (type === "tir" && Jeu.temps < this.finGeste) return true; // tir rapide : on ne relance pas le geste
    const deuxMains = ARMES_DEUX_MAINS.has(this.arme.type);
    const [nom, vitesse] = {
      coup: ["Melee_1H_Attack_Chop", 2.2],
      tir: [deuxMains ? "Ranged_2H_Shoot" : "Ranged_1H_Shoot", 3],
      lancer: ["Throw", 1.8],
    }[type];
    this.finGeste = Jeu.temps + this.jouer("haut", nom, { uneFois: true, vitesse, fondu: 0.06 }) * 0.85;
    return true;
  }

  // Choisit les animations selon ce que fait le perso, puis fait avancer le squelette
  majAnimations(dt, temps) {
    const vitesse = Math.hypot(this.vx, this.vz) || 0;
    const type = this.arme.type, deuxMains = ARMES_DEUX_MAINS.has(type);
    let bas, haut, rythme = 1;
    if (this.etat === "chute") bas = haut = "Jump_Idle";
    else {
      const k = vitesse / VITESSE;
      bas = k > 0.55 ? "Running_A" : k > 0.08 ? "Walking_A" : "Idle_A";
      if (bas !== "Idle_A") rythme = Math.max(0.6, Math.min(1.3, k * (bas === "Running_A" ? 1.1 : 2.5)));
      if (this.soin) haut = "Use_Item";
      else if (this.recharge) haut = deuxMains ? "Ranged_2H_Reload" : "Ranged_1H_Reload";
      else if (type === "poele") haut = bas;                       // mains libres : les bras suivent la course
      else haut = deuxMains ? "Ranged_2H_Aiming" : "Ranged_1H_Aiming";
    }
    this.jouer("bas", bas, { vitesse: rythme });
    if (temps >= this.finGeste) this.jouer("haut", haut, { vitesse: haut === bas ? rythme : 1 });

    // Les bots lointains s'animent moins souvent (économie sur téléphone)
    this.dtAnim += dt;
    let attente = 0;
    if (!this.joueur && Jeu.moi) {
      const d = distance(this.x, this.z, Jeu.moi.x, Jeu.moi.z);
      attente = d > 45 ? 0.12 : d > 25 ? 0.05 : 0;
    }
    if (this.dtAnim >= attente) { this.mixer.update(this.dtAnim); this.dtAnim = 0; }
  }

  // Dessine l'arme tenue en main
  majArme3D() {
    if (this.supportArme) {
      const prise = this.arme.type === "poele" ? "poele" : ARMES_DEUX_MAINS.has(this.arme.type) ? "deuxMains" : "uneMain";
      this.supportArme.quaternion.copy(PRISES_ARMES[prise]);
    }
    const p = this.porteArme;
    while (p.children.length) p.remove(p.children[0]);
    const arme = ModelesArmes.creer(this.arme.type, this.arme.rarete);
    if (this.joueur && this.arme.type === "poele") SkinsBoum.peindrePoele(arme);
    p.add(arme);
  }

  // ---------- Chaque image ----------
  majMesh(dt, temps) {
    const g = this.mesh;
    if (!this.vivant) { if (this.mixer && g.parent) this.mixer.update(dt); return; } // l'animation de mort continue
    g.visible = this.etat !== "avion";
    g.position.set(this.x, this.y, this.z);
    g.rotation.y = -this.angle;
    this.parachute.visible = this.etat === "chute";
    // Flash rouge quand il est touché
    const flash = Math.max(0, 1 - (temps - this.dernierCoup) * 6);
    const lueur = this.joueur ? SkinsBoum.lueur(temps) : null;
    if (lueur) this.materiaux[0].emissive.setRGB(Math.max(flash, lueur.r), lueur.g * (1 - flash), lueur.b * (1 - flash));
    else this.materiaux[0].emissive.setRGB(flash, 0, 0);
    const vitesse = Math.hypot(this.vx, this.vz) || 0; // (|| 0 : une image de durée nulle donnerait NaN)
    const k = this.etat === "sol" ? Math.min(1, vitesse / VITESSE) : 0;
    // Bruit de pas (seulement les tiens), un peu différent dans le sable
    this.pas = ((this.pas || 0) + dt * 12 * k) || 0;
    const numeroPas = Math.floor(this.pas / Math.PI);
    if (this.joueur && k > 0.3 && numeroPas !== this.dernierPas) Son.pas(!Monde.dansIle(this.x, this.z, 3));
    this.dernierPas = numeroPas;
    if (this.mixer) { if (g.visible) this.majAnimations(dt, temps); return; }

    // Ancien perso : les jambes balancent, le corps sautille un peu
    const balance = Math.sin(this.pas) * 0.75 * k;
    // On balance dans le sens de la marche (même en reculant ou en marchant de côté)
    const sens = k ? Math.cos(Math.atan2(this.vz, this.vx) - this.angle) : 1;
    this.jambes[0].rotation.z = balance * sens;
    this.jambes[1].rotation.z = -balance * sens;
    // En parachute : jambes qui pendouillent
    if (this.etat === "chute") { this.jambes[0].rotation.z = Math.sin(temps * 3) * 0.3; this.jambes[1].rotation.z = -Math.sin(temps * 3) * 0.3; }
    g.rotation.z = 0;
    g.position.y = this.y + Math.abs(Math.sin(this.pas)) * 0.09 * k;
  }

  // ---------- Dégâts ----------
  recevoirDegats(n, source, cause) {
    if (!this.vivant || n <= 0 || (this.joueur && Jeu.gagne)) return;
    if (source && source.joueur && source !== this) source.aJoue = true;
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
    if (!this.vivant || this.soin || this.etat !== "sol") return false;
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
    // Il tombe (vraie animation, ou à la renverse pour l'ancien perso) puis disparaît
    const g = this.mesh;
    if (this.mixer) {
      this.materiaux[0].emissive.setRGB(0, 0, 0);
      this.jouer("bas", "Death_A", { uneFois: true, fondu: 0.1 });
      this.jouer("haut", "Death_A", { uneFois: true, fondu: 0.1 });
    } else {
      g.rotation.z = Math.PI / 2;
      g.position.y = 0.4;
    }
    setTimeout(() => this.scene.remove(g), 2500);
    Combat.lacherSac(this);
    Jeu.elimination(this, source, cause);
  }
}

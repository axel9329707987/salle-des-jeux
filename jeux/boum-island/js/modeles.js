// =====================================================================
//  MODÈLES — chargeur central des modèles 3D (.glb)
//  Tout est chargé UNE fois, sur l'écran titre, avant la partie.
//  Si un modèle manque ou ne charge pas, Modeles.cloner() renvoie null
//  et le jeu garde l'ancien rendu en formes de base : il ne plante jamais.
// =====================================================================

const Modeles = {
  // nom court → fichier (dans jeux/boum-island/modeles/). On en ajoute au fil des étapes.
  LISTE: {
    // Personnages KayKit (Kay Lousberg, CC0), préparés par outils/blender/persos.py
    anims: "persos/anims.glb",          // squelette + animations partagées par tous les persos
    perso_bonnet: "persos/bonnet.glb",  // Bûcheron
    perso_ninja: "persos/ninja.glb",    // Ombre
    perso_parka: "persos/parka.glb",    // Exploratrice
    perso_robot: "persos/robot.glb",    // Robo-Doré
    perso_clown: "persos/clown.glb",    // Rigolo
    perso_singe: "persos/singe.glb",    // Cap'taine Banane
    perso_pirate: "persos/pirate.glb",  // Barbe-Grise
    perso_soldat: "persos/soldat.glb",  // Sergent Patate
    // Modèles faits maison par les scripts de outils/blender/
    arme_poele: "armes/poele.glb", arme_pistolet: "armes/pistolet.glb", arme_pompe: "armes/pompe.glb",
    arme_assaut: "armes/assaut.glb", arme_sniper: "armes/sniper.glb", arme_bazooka: "armes/bazooka.glb",
    objet_bandage: "objets/bandage.glb", objet_trousse: "objets/trousse.glb", objet_smoothie: "objets/smoothie.glb",
    objet_grenade: "objets/grenade.glb", objet_munitions: "objets/munitions.glb",
    coffre: "coffre.glb",
    avion: "avion.glb",
    maison_9x9: "maisons/maison_9x9.glb", maison_11x9: "maisons/maison_11x9.glb", maison_13x8: "maisons/maison_13x8.glb",
    feuillu_1: "vegetation/feuillu_1.glb", feuillu_2: "vegetation/feuillu_2.glb", feuillu_3: "vegetation/feuillu_3.glb",
    sapin_1: "vegetation/sapin_1.glb", sapin_2: "vegetation/sapin_2.glb",
    palmier_1: "vegetation/palmier_1.glb", palmier_2: "vegetation/palmier_2.glb",
    rocher_1: "vegetation/rocher_1.glb", rocher_2: "vegetation/rocher_2.glb", rocher_3: "vegetation/rocher_3.glb",
    herbe: "vegetation/herbe.glb", fleur: "vegetation/fleur.glb",
  },

  charges: {},      // nom → { scene, animations } d'origine (jamais ajoutés à la scène 3D)
  echecs: [],       // noms des modèles qui n'ont pas pu être chargés
  pret: false,

  // Charge toute la liste. `progression(fraction)` est appelé de 0 à 1.
  // La promesse ne rate jamais : un échec est juste noté dans `echecs`.
  chargerTout(progression = () => {}) {
    const noms = Object.keys(this.LISTE);
    if (this.pret || !noms.length || typeof THREE.GLTFLoader !== "function") {
      if (noms.length && typeof THREE.GLTFLoader !== "function") this.echecs.push(...noms);
      this.pret = true;
      progression(1);
      return Promise.resolve();
    }
    // Ouvert par double-clic (file://) : le navigateur interdit de lire les .glb.
    // Inutile d'essayer, on passe directement à l'ancien rendu.
    if (location.protocol === "file:") {
      console.info("Boum Island : ouvert en fichier local, modèles 3D remplacés par les formes de base.");
      this.echecs.push(...noms);
      this.pret = true;
      progression(1);
      return Promise.resolve();
    }
    const chargeur = new THREE.GLTFLoader();
    let finis = 0;
    progression(0);
    return Promise.all(noms.map((nom) =>
      chargeur.loadAsync("modeles/" + this.LISTE[nom])
        .then((gltf) => {
          this.preparer(gltf.scene);
          this.charges[nom] = { scene: gltf.scene, animations: gltf.animations };
        })
        .catch((err) => {
          console.warn(`Modèle « ${nom} » non chargé, ancien rendu utilisé.`, err);
          this.echecs.push(nom);
        })
        .finally(() => progression(++finis / noms.length))
    )).then(() => { this.pret = true; });
  },

  // Réglages communs à tous les modèles, faits une seule fois au chargement :
  // ombres, et matériaux convertis au style « toon » du jeu (ombres en aplats).
  preparer(racine) {
    const convertis = new Map();
    racine.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      if (!convertis.has(o.material)) convertis.set(o.material, this.versToon(o.material));
      o.material = convertis.get(o.material);
    });
  },

  // Un matériau glTF (PBR) → le même en matériau « toon » : mêmes couleurs, texture,
  // couleurs de sommets et lueur ; seule la façon d'ombrer change (comme le reste de l'île).
  versToon(m) {
    if (!m.isMeshStandardMaterial) return m;
    const t = new THREE.MeshToonMaterial({
      name: m.name, color: m.color, map: m.map, vertexColors: m.vertexColors,
      emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity,
      transparent: m.transparent, opacity: m.opacity, side: m.side, alphaTest: m.alphaTest,
      gradientMap: Style3D.gradient(),
    });
    m.dispose();
    return t;
  },

  // Le modèle est-il disponible ?
  a(nom) { return !!this.charges[nom]; },

  // Tous les modèles de cette liste sont-ils disponibles ?
  tous(...noms) { return noms.every((n) => this.a(n)); },

  // Un nœud d'un modèle par son nom (ex. le couvercle du coffre)
  noeud(racine, nom) { return racine.getObjectByName(nom); },

  // Une copie prête à ajouter à la scène, ou null si le modèle n'est pas là.
  // Les géométries et matériaux sont PARTAGÉS avec l'original (économie de mémoire) :
  // pour changer la couleur d'une seule copie, cloner son matériau d'abord.
  // Les persos animés (avec squelette) passent par SkeletonUtils, sinon leurs os seraient partagés.
  cloner(nom) {
    const m = this.charges[nom];
    if (!m) return null;
    let anime = false;
    m.scene.traverse((o) => { if (o.isSkinnedMesh) anime = true; });
    return anime ? THREE.SkeletonUtils.clone(m.scene) : m.scene.clone(true);
  },

  // Les animations d'un modèle (pour un AnimationMixer), partagées entre toutes les copies
  animations(nom) { return this.charges[nom] ? this.charges[nom].animations : []; },

  // La première géométrie + le matériau d'un modèle simple (pour les InstancedMesh de la végétation)
  geometrie(nom) {
    const m = this.charges[nom];
    if (!m) return null;
    let trouve = null;
    m.scene.traverse((o) => { if (!trouve && o.isMesh) trouve = o; });
    return trouve ? { geometrie: trouve.geometry, materiau: trouve.material } : null;
  },
};

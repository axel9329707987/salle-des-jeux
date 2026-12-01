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

  // Réglages communs à tous les modèles, faits une seule fois au chargement
  preparer(racine) {
    racine.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
    });
  },

  // Le modèle est-il disponible ?
  a(nom) { return !!this.charges[nom]; },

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

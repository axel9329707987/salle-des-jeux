// =====================================================================
//  COSTUMES — les persos « chibi » : grosse tête, petit corps, une tenue chacun
//  Le perso regarde vers +x. Tête : centre (0, 1.72, 0), rayon 0.5.
//  Pour ajouter un costume : une entrée ici avec ses couleurs et sa fonction tete().
// =====================================================================

const TETE_Y = 1.72, TETE_R = 0.5;
const PEAUX = [0xf6d2b4, 0xe8b48c, 0xc98a5e, 0x8d5a3c, 0xf1c6a0];

// Raccourci : ajoute une forme au groupe g
function forme(g, geo, couleur, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], extra) {
  const m = new THREE.Mesh(geo, typeof couleur === "object" ? couleur : Style3D.toon(couleur, extra));
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  g.add(m);
  return m;
}
// Un matériau qui brille (yeux lumineux, visières…)
const lumineux = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });

// Le visage normal : yeux, sourcils, nez, bouche
function visage(g, peau, { sourcils = 0x3a2416, bouche = 0x5a2020, sansYeux = [] } = {}) {
  for (const s of [-1, 1]) {
    if (sansYeux.includes(s)) continue;
    const blanc = forme(g, new THREE.SphereGeometry(0.1, 12, 10), 0xffffff, [0.44, TETE_Y + 0.05, s * 0.17]);
    blanc.scale.set(0.5, 1.25, 1);
    forme(g, new THREE.SphereGeometry(0.055, 10, 8), lumineux(0x1a1a22), [0.49, TETE_Y + 0.04, s * 0.17]);
    forme(g, new THREE.BoxGeometry(0.05, 0.05, 0.17), sourcils, [0.45, TETE_Y + 0.2, s * 0.17], [s * 0.2, 0, 0]);
  }
  forme(g, new THREE.SphereGeometry(0.065, 10, 8), peau, [0.51, TETE_Y - 0.06, 0]);
  forme(g, new THREE.BoxGeometry(0.04, 0.035, 0.15), bouche, [0.46, TETE_Y - 0.2, 0], [0, 0, -0.2]);
}

// Une capuche : une sphère ouverte vers l'avant (ouverture = demi-angle en radians)
function capuche(g, couleur, rayon = 0.6, ouverture = 0.95) {
  const geo = new THREE.SphereGeometry(rayon, 22, 14, Math.PI + ouverture, Math.PI * 2 - ouverture * 2, 0, Math.PI * 0.78);
  return forme(g, geo, Style3D.toon(couleur, { side: THREE.DoubleSide }), [0, TETE_Y, 0]);
}

const COSTUMES = [
  {
    id: "bonnet", nom: "Bûcheron", icone: "🌲",
    haut: 0x1f3f8a, bas: 0x6a6f7a, chaussures: 0xe8e8e8,
    tete(g, peau) {
      visage(g, peau);
      // Barbe de trois jours
      forme(g, new THREE.SphereGeometry(0.42, 16, 10, Math.PI - 1, 2, Math.PI * 0.55, Math.PI * 0.3), 0x6a4426, [0.03, TETE_Y, 0]);
      forme(g, new THREE.SphereGeometry(0.535, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), 0x1f3f8a, [0, TETE_Y, 0]);
      forme(g, new THREE.CylinderGeometry(0.535, 0.54, 0.16, 22), 0xf2f2f2, [0, TETE_Y + 0.16, 0]);
      forme(g, new THREE.CylinderGeometry(0.54, 0.54, 0.05, 22), 0xd94040, [0, TETE_Y + 0.16, 0]);
      forme(g, new THREE.IcosahedronGeometry(0.13, 1), 0xf2f2f2, [0, TETE_Y + 0.6, 0]);
    },
  },
  {
    id: "ninja", nom: "Ombre", icone: "🌑",
    haut: 0x3a2366, bas: 0x1c1430, chaussures: 0x2a2a30, peau: 0x1a1226, epaulettes: 0x5a5a66,
    tete(g) {
      // Visage noir, deux yeux jaunes qui brillent
      for (const s of [-1, 1]) {
        const oeil = forme(g, new THREE.SphereGeometry(0.1, 12, 8), lumineux(0xffc53a), [0.45, TETE_Y + 0.04, s * 0.17], [s * -0.35, 0, 0]);
        oeil.scale.set(0.35, 0.55, 1.25);
      }
      capuche(g, 0x4a2c86, 0.6, 0.85);
      forme(g, new THREE.ConeGeometry(0.22, 0.5, 12), 0x4a2c86, [-0.2, TETE_Y + 0.5, 0], [0, 0, 0.6]);
    },
  },
  {
    id: "parka", nom: "Exploratrice", icone: "❄️",
    haut: 0xc4682a, bas: 0xeae2d2, chaussures: 0x7a4a2a,
    tete(g, peau) {
      visage(g, peau, { sourcils: 0x7a3a1a, bouche: 0xc0504a });
      capuche(g, 0xa85a26, 0.62, 1.0);
      const fourrure = forme(g, new THREE.TorusGeometry(0.46, 0.11, 8, 22), 0xfaf6ee, [0.32, TETE_Y, 0], [0, Math.PI / 2, 0]);
      fourrure.scale.set(1, 1.1, 1);
      // Lunettes d'aviateur sur le front
      for (const s of [-1, 1]) {
        forme(g, new THREE.CylinderGeometry(0.11, 0.11, 0.1, 14), 0x6a6f7a, [0.4, TETE_Y + 0.3, s * 0.15], [0, 0, Math.PI / 2 - 0.5]);
        forme(g, new THREE.CircleGeometry(0.08, 14), lumineux(0x7fd8ff), [0.455, TETE_Y + 0.33, s * 0.15], [0, Math.PI / 2, 0.5]);
      }
    },
  },
  {
    id: "robot", nom: "Robo-Doré", icone: "🤖",
    haut: 0xe0a92a, bas: 0x8a6a2a, chaussures: 0x3a3a44, peau: 0xe8b230, epaulettes: 0xf2d066,
    tete(g) {
      // Visière noire + un V bleu lumineux
      forme(g, new THREE.SphereGeometry(0.51, 22, 12, Math.PI - 0.95, 1.9, Math.PI * 0.32, Math.PI * 0.32), 0x15151e, [0, TETE_Y, 0]);
      for (const s of [-1, 1]) forme(g, new THREE.BoxGeometry(0.03, 0.05, 0.3), lumineux(0x46c8ff), [0.5, TETE_Y + 0.02, s * 0.12], [s * -0.45, 0, 0]);
      for (const s of [-1, 1]) forme(g, new THREE.CylinderGeometry(0.13, 0.13, 0.08, 14), 0x8a6a2a, [0, TETE_Y, s * 0.5], [Math.PI / 2, 0, 0]);
      forme(g, new THREE.BoxGeometry(0.5, 0.08, 0.06), 0xf2d066, [0.1, TETE_Y + 0.48, 0], [0, 0, -0.25]);
    },
  },
  {
    id: "clown", nom: "Rigolo", icone: "🤡",
    haut: 0x3fa84a, bas: 0x7a3ac0, chaussures: 0xd92a2a, peau: 0xfafafa,
    tete(g, peau) {
      visage(g, peau, { sourcils: 0x1a1a1a, bouche: 0xd92a2a });
      forme(g, new THREE.TorusGeometry(0.16, 0.035, 6, 14, Math.PI), 0xd92a2a, [0.43, TETE_Y - 0.15, 0], [0, Math.PI / 2, Math.PI]);
      forme(g, new THREE.SphereGeometry(0.1, 12, 10), 0xff2a2a, [0.54, TETE_Y - 0.04, 0]);
      for (const [y, z] of [[0.12, 0.42], [0.12, -0.42], [0.32, 0.3], [0.32, -0.3], [0.2, 0]]) {
        forme(g, new THREE.IcosahedronGeometry(0.22, 1), 0x9a3ad9, [-0.12 - (z === 0 ? 0.25 : 0), TETE_Y + y, z]);
      }
    },
  },
  {
    id: "singe", nom: "Cap'taine Banane", icone: "🐵",
    haut: 0x22242c, bas: 0x22242c, chaussures: 0x111111, peau: 0x6a4024,
    tete(g, peau) {
      forme(g, new THREE.SphereGeometry(0.3, 16, 12), 0xe8c49a, [0.3, TETE_Y - 0.08, 0]).scale.set(0.9, 0.8, 1.15);
      for (const s of [-1, 1]) {
        forme(g, new THREE.SphereGeometry(0.17, 12, 10), peau, [0, TETE_Y + 0.08, s * 0.5]);
        forme(g, new THREE.SphereGeometry(0.11, 10, 8), 0xe8c49a, [0.05, TETE_Y + 0.08, s * 0.53]);
        const blanc = forme(g, new THREE.SphereGeometry(0.09, 10, 8), 0xffffff, [0.42, TETE_Y + 0.14, s * 0.15]); blanc.scale.set(0.5, 1.1, 1);
        forme(g, new THREE.SphereGeometry(0.05, 8, 6), lumineux(0x1a1a22), [0.46, TETE_Y + 0.13, s * 0.15]);
      }
      forme(g, new THREE.BoxGeometry(0.06, 0.06, 0.55), 0x4a2a14, [0.4, TETE_Y + 0.26, 0]); // gros sourcil
      forme(g, new THREE.BoxGeometry(0.04, 0.03, 0.2), 0x4a2a14, [0.55, TETE_Y - 0.15, 0]);
    },
  },
  {
    id: "pirate", nom: "Barbe-Grise", icone: "☠️",
    haut: 0xf2ece0, bas: 0x8a2a2a, chaussures: 0x3a2416,
    tete(g, peau) {
      visage(g, peau, { sansYeux: [1] });
      forme(g, new THREE.CircleGeometry(0.1, 14), 0x111111, [0.49, TETE_Y + 0.05, 0.17], [0, Math.PI / 2, 0]);
      forme(g, new THREE.TorusGeometry(0.505, 0.015, 4, 30), 0x111111, [0, TETE_Y + 0.05, 0], [0.35, 0, 0]);
      forme(g, new THREE.SphereGeometry(0.535, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.4), 0xd92a2a, [0, TETE_Y, 0]);
      forme(g, new THREE.SphereGeometry(0.12, 10, 8), 0xd92a2a, [-0.5, TETE_Y + 0.15, 0]);
      forme(g, new THREE.SphereGeometry(0.44, 16, 10, Math.PI - 1.1, 2.2, Math.PI * 0.55, Math.PI * 0.4), 0x8a8a8a, [0.04, TETE_Y, 0]);
    },
  },
  {
    id: "soldat", nom: "Sergent Patate", icone: "🎖️",
    haut: 0x5a6e3a, bas: 0x4a5a30, chaussures: 0x2a2a20,
    tete(g, peau) {
      visage(g, peau);
      forme(g, new THREE.SphereGeometry(0.56, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), 0x5a6e3a, [0, TETE_Y + 0.02, 0]);
      forme(g, new THREE.CylinderGeometry(0.62, 0.62, 0.05, 22), 0x4a5a30, [0, TETE_Y + 0.1, 0]);
      forme(g, new THREE.BoxGeometry(0.05, 0.05, 0.5), 0x2a2a20, [0.52, TETE_Y + 0.17, 0]);
      for (const z of [-0.18, 0.18]) forme(g, new THREE.BoxGeometry(0.02, 0.04, 0.1), 0x2a3a1a, [0.48, TETE_Y - 0.06, z]); // peintures de guerre
    },
  },
];

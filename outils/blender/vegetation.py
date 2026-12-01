# -*- coding: utf-8 -*-
"""
Végétation et rochers : un .glb par modèle dans <sortie>/vegetation/.

Chaque modèle est UN seul maillage avec UN seul matériau (couleurs dans les sommets) :
le jeu en fait des InstancedMesh (des centaines d'arbres en un seul dessin).
Origine au pied de l'arbre, au niveau du sol. Taille « 1 » = arbre moyen (le jeu
l'agrandit de 0,85 à 1,3). Les collisions du jeu (cercles) correspondent au tronc :
feuillu 0,5 m, sapin 0,45 m, palmier 0,35 m, rocher ≈ 0,95 × sa taille.

Lancement :
  blender --background --factory-startup --python outils/blender/vegetation.py -- --sortie jeux/boum-island/modeles/
"""
import sys
import math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import bpy
import commun
from commun import piece, fusionner, degrader, deformer
from mathutils import Vector, Matrix

ECORCE, ECORCE_FONCE = 0x8a5530, 0x5e3618


def tronc(hauteur, rayon_bas, rayon_haut, penche=(0, 0)):
    t = piece("cone", (0, 0, hauteur / 2), (rayon_bas, rayon_bas, hauteur / 2), ECORCE, segments=9, profil=rayon_haut / rayon_bas)
    degrader(t, ECORCE_FONCE, ECORCE)
    # Petites racines qui s'évasent au pied
    racines = [piece("cone", (math.cos(a) * rayon_bas * 0.8, math.sin(a) * rayon_bas * 0.8, 0.12),
                     (0.12, 0.12, 0.14), ECORCE_FONCE, rot=(math.sin(a) * 0.6, -math.cos(a) * 0.6, 0), segments=6, profil=0.3)
               for a in (0.3, 2.4, 4.4)]
    return [t] + racines


def feuillu_1():
    """Feuillu rond : tronc avec deux branches et un gros feuillage en boules."""
    p = tronc(2.7, 0.3, 0.17)
    for a, h in ((0.8, 2.0), (3.6, 2.3)):            # deux branches qui partent du tronc
        p.append(piece("cone", (math.cos(a) * 0.35, math.sin(a) * 0.35, h + 0.25), (0.09, 0.09, 0.42), ECORCE,
                       rot=(math.sin(a) * 0.9, -math.cos(a) * 0.9, 0), segments=6, profil=0.5))
    boules = [((0, 0, 3.6), 1.85, 3), ((1.2, 0.4, 3.2), 1.1, 2), ((-1.05, -0.65, 3.3), 1.1, 2),
              ((0.25, -1.15, 3.1), 1.0, 2), ((-0.3, 0.7, 4.6), 1.1, 2)]
    for i, (pos, r, subdiv) in enumerate(boules):
        b = piece("ico", pos, (r, r, r * 0.88), 0x4caf3e, segments=subdiv)
        deformer(b, 0.07, graine=i)
        degrader(b, 0x2f7a32, 0x8ad45a, zmin=2.0, zmax=5.8)     # plus clair au sommet
        p.append(b)
    arbre = fusionner(p, "feuillu_1")
    commun.cuire_ombrage([arbre], force=0.55, distance=1.2)
    return arbre


def feuillu_2():
    """Feuillu haut et ovale (genre peuplier joufflu), vert plus sombre."""
    p = tronc(2.2, 0.27, 0.16)
    boules = [((0, 0, 3.4), (1.35, 1.35, 1.6), 3), ((0, 0.1, 5.0), (1.05, 1.05, 1.2), 2), ((0.7, -0.4, 2.9), (0.9, 0.9, 0.85), 2),
              ((-0.75, 0.35, 3.0), (0.9, 0.9, 0.85), 2)]
    for i, (pos, r, subdiv) in enumerate(boules):
        b = piece("ico", pos, r, 0x3d9a3a, segments=subdiv)
        deformer(b, 0.06, graine=10 + i)
        degrader(b, 0x245e2c, 0x6cc24f, zmin=2.0, zmax=6.2)
        p.append(b)
    arbre = fusionner(p, "feuillu_2")
    commun.cuire_ombrage([arbre], force=0.55, distance=1.2)
    return arbre


def feuillu_3():
    """Arbre fruitier : large couronne aplatie, vert clair, avec des fruits orange."""
    p = tronc(2.3, 0.3, 0.2)
    for a in (0.5, 2.6, 4.6):
        p.append(piece("cone", (math.cos(a) * 0.4, math.sin(a) * 0.4, 2.45), (0.1, 0.1, 0.45), ECORCE,
                       rot=(math.sin(a) * 1.0, -math.cos(a) * 1.0, 0), segments=6, profil=0.5))
    boules = [((0, 0, 3.4), (1.9, 1.9, 1.25), 3), ((1.25, 0.5, 3.1), (1.0, 1.0, 0.8), 2), ((-1.2, -0.6, 3.15), (1.05, 1.05, 0.8), 2),
              ((0.1, 1.2, 3.05), (0.95, 0.95, 0.75), 2)]
    for i, (pos, r, subdiv) in enumerate(boules):
        b = piece("ico", pos, r, 0x7cbf3a, segments=subdiv)
        deformer(b, 0.06, graine=20 + i)
        degrader(b, 0x4a8a2a, 0xa8e060, zmin=2.2, zmax=4.8)
        p.append(b)
    for i, (x, y, z) in enumerate(((1.1, -1.3, 3.2), (-1.5, 0.6, 3.4), (0.4, 1.6, 3.6), (1.7, 0.9, 3.0), (-0.6, -1.7, 3.0), (-0.2, 0.4, 4.55))):
        p.append(piece("sphere", (x, y, z), (0.17, 0.17, 0.17), 0xff8a2a, segments=8))
    arbre = fusionner(p, "feuillu_3")
    commun.cuire_ombrage([arbre], force=0.5, distance=1.2)
    return arbre


def sapin(nom, etages, couleurs, graine):
    """Sapin en étages de cônes un peu tordus, plus clairs vers le haut."""
    p = tronc(1.6, 0.24, 0.16)
    for i, (z, r, h) in enumerate(etages):
        c = piece("cone", (0, 0, z), (r, r, h), couleurs[0], segments=9, profil=0.12)
        deformer(c, 0.05, graine=graine + i)
        degrader(c, couleurs[0], couleurs[1], zmin=z - h, zmax=z + h)
        p.append(c)
    arbre = fusionner(p, nom)
    commun.cuire_ombrage([arbre], force=0.55, distance=1.0)
    return arbre


def sapin_1():
    return sapin("sapin_1", [(2.0, 1.6, 0.95), (3.2, 1.25, 0.85), (4.3, 0.9, 0.75), (5.25, 0.55, 0.55)], (0x1f5e38, 0x3f9a5a), 30)


def sapin_2():
    return sapin("sapin_2", [(2.2, 1.35, 1.1), (3.6, 1.0, 1.0), (4.9, 0.65, 0.85)], (0x2a6e45, 0x58b06a), 40)


def palme(base, angle, longueur, couleur):
    """Une palme : 4 segments de plus en plus fins qui retombent."""
    p = []
    x, z, pente = 0.0, 0.0, 0.3
    seg = longueur / 4
    for k in range(4):
        largeur = 0.32 - k * 0.06
        dx, dz = math.cos(pente) * seg, math.sin(pente) * seg
        cx, cz = x + dx / 2, z + dz / 2
        f = piece("cube", (cx, 0, cz), (seg / 2 + 0.03, largeur, 0.025), couleur, rot=(0, -pente, 0), lisse=False)
        p.append(f)
        x, z = x + dx, z + dz
        pente -= 0.42                       # la palme se courbe vers le bas
    feuille = fusionner(p, "palme")
    degrader(feuille, 0x3a8a2a, 0x8ad45a)
    feuille.rotation_euler = (0, 0, angle)
    feuille.location = base
    bpy.ops.object.transform_apply(location=True, rotation=True)
    return feuille


def palmier(nom, hauteur, penche, n_palmes, graine):
    """Palmier penché vers +x (le jeu le tourne vers la mer) : tronc à anneaux, palmes, noix de coco."""
    p = []
    n = 8
    sommet = (0, 0, 0)
    for k in range(n):                       # le tronc : des tronçons qui se courbent de plus en plus
        t0, t1 = k / n, (k + 1) / n
        a0 = (math.sin(penche * t0 * 1.4) * hauteur * t0 * 0.7, 0, hauteur * t0)
        a1 = (math.sin(penche * t1 * 1.4) * hauteur * t1 * 0.7, 0, hauteur * t1)
        r = 0.26 - 0.1 * t0
        # un tronçon de cylindre, orienté de a0 vers a1, une couleur sur deux (anneaux du tronc)
        seg = piece("cylindre", (0, 0, 0), (r, r, (hauteur / n) / 2 * 1.02), (0x9a6a3a, 0x7a5028)[k % 2], segments=8)
        va, vb = Vector(a0), Vector(a1)
        seg.data.transform((vb - va).to_track_quat("Z", "Y").to_matrix().to_4x4())
        seg.data.transform(Matrix.Translation((va + vb) / 2))
        p.append(seg)
        sommet = a1
    for i in range(n_palmes):
        a = i * 2 * math.pi / n_palmes + graine * 0.3
        p.append(palme(sommet, a, 2.6, 0x5fbf45))
    for i in range(3):                       # noix de coco
        a = i * 2.1 + 0.4
        p.append(piece("sphere", (sommet[0] + math.cos(a) * 0.22, math.sin(a) * 0.22, sommet[2] - 0.2), (0.15, 0.15, 0.15), 0x6a4020, segments=10))
    arbre = fusionner(p, nom)
    commun.cuire_ombrage([arbre], force=0.45, distance=1.0)
    return arbre


def palmier_1():
    return palmier("palmier_1", 4.8, 0.32, 7, 1)


def palmier_2():
    return palmier("palmier_2", 4.2, 0.18, 6, 2)


def rocher(nom, taille, graine, mousse=True):
    """Rocher à facettes, gris, avec un peu de mousse sur le dessus. Taille 1 ≈ 1 m de rayon."""
    import random
    r = random.Random(graine)
    p = []
    b = piece("ico", (0, 0, taille[2] * 0.75), taille, 0x9aa0a8, segments=2, lisse=False)
    deformer(b, 0.22, graine=graine)
    degrader(b, 0x70767e, 0xb4b8bc)
    if mousse:
        me = b.data
        attr = me.color_attributes[commun.ATTRIBUT]
        vert = (*commun.srgb_vers_lineaire(commun.hexa(0x6a9a3a)), 1.0)
        for poly in me.polygons:
            if poly.normal.z > 0.75:            # les faces bien à plat sur le dessus : mousse
                for i in poly.loop_indices:
                    attr.data[i].color = vert
    p.append(b)
    for k in range(2):                          # petits cailloux au pied
        a = r.random() * 6.28
        c = piece("ico", (math.cos(a) * taille[0] * 1.05, math.sin(a) * taille[1] * 1.05, 0.12), (0.22, 0.2, 0.16), 0x8a9096, segments=1, lisse=False)
        deformer(c, 0.2, graine=graine + 7 + k)
        p.append(c)
    o = fusionner(p, nom)
    # Le dessous est enterré un peu (pas de rocher qui flotte)
    for v in o.data.vertices:
        v.co.z -= taille[2] * 0.25
    commun.cuire_ombrage([o], force=0.5, distance=0.8)
    return o


def rocher_1():
    return rocher("rocher_1", (1.0, 0.9, 0.75), 3)


def rocher_2():
    return rocher("rocher_2", (1.0, 0.75, 0.55), 5)


def rocher_3():
    return rocher("rocher_3", (0.85, 0.85, 0.95), 8, mousse=False)


def herbe():
    """Touffe d'herbe : 5 brins pointus (blancs-verts : le jeu choisit la teinte)."""
    p = []
    for i in range(5):
        a = i * 1.26
        p.append(piece("cone", (math.cos(a) * 0.08, math.sin(a) * 0.08, 0.25), (0.06, 0.03, 0.25), 0x6cc24f,
                       rot=(math.sin(a) * 0.35, -math.cos(a) * 0.35, a), segments=4, lisse=False))
    o = fusionner(p, "herbe")
    degrader(o, 0x3a7a2a, 0xffffff)
    return o


def fleur():
    """Fleur : tige, 5 pétales blancs (le jeu les teinte), cœur jaune clair."""
    p = [piece("cylindre", (0, 0, 0.12), (0.012, 0.012, 0.12), 0x3f9a3c, segments=5)]
    for i in range(5):
        a = i * 2 * math.pi / 5
        p.append(piece("sphere", (math.cos(a) * 0.065, math.sin(a) * 0.065, 0.25), (0.055, 0.035, 0.018), 0xffffff,
                       rot=(0, 0, a), segments=6))
    p.append(piece("sphere", (0, 0, 0.26), (0.035, 0.035, 0.025), 0xfff0a0, segments=8))
    return fusionner(p, "fleur")


VEGETATION = {
    "feuillu_1": feuillu_1,
    "feuillu_2": feuillu_2,
    "feuillu_3": feuillu_3,
    "sapin_1": sapin_1,
    "sapin_2": sapin_2,
    "palmier_1": palmier_1,
    "palmier_2": palmier_2,
    "rocher_1": rocher_1,
    "rocher_2": rocher_2,
    "rocher_3": rocher_3,
    "herbe": herbe,
    "fleur": fleur,
}

if __name__ == "__main__":
    sortie = commun.dossier_sortie() / "vegetation"
    sortie.mkdir(exist_ok=True)
    for nom, fabrication in VEGETATION.items():
        commun.scene_vide()
        commun.exporter_glb(sortie / f"{nom}.glb", [fabrication()])

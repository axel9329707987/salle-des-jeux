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


VEGETATION = {
    "feuillu_1": feuillu_1,
}

if __name__ == "__main__":
    sortie = commun.dossier_sortie() / "vegetation"
    sortie.mkdir(exist_ok=True)
    for nom, fabrication in VEGETATION.items():
        commun.scene_vide()
        commun.exporter_glb(sortie / f"{nom}.glb", [fabrication()])

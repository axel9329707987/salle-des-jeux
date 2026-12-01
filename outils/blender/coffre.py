# -*- coding: utf-8 -*-
"""
Coffre de butin doré : <sortie>/coffre.glb avec deux objets :
  - « Coffre »    : la caisse (origine au sol, au centre) ;
  - « Couvercle » : le couvercle, avec son PIVOT sur la charnière arrière
                    (le jeu le fait tourner autour de son axe x pour l'ouvrir).

Dimensions reprises de l'ancien coffre (combat.js) : 1,1 m de large, 0,7 m de profondeur,
caisse de 0,55 m de haut, charnière à l'arrière (jeu : z = -0,35 → Blender : y = +0,35).

Lancement :
  blender --background --factory-startup --python outils/blender/coffre.py -- --sortie jeux/boum-island/modeles/
"""
import sys
import math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import bpy
import commun
from commun import piece, fusionner

BOIS, BOIS_CLAIR, BOIS_FONCE = 0xa0602c, 0xb8743a, 0x6e3c1a
OR = 0xffc53a


def or_brillant():
    return commun.materiau_special("Or", 0xffd45a, rugosite=0.25, metal=0.6, lueur=0.25)


def coffre():
    # ----- La caisse -----
    p = []
    for i, z in enumerate((0.1, 0.27, 0.44)):                       # 3 planches par face
        teinte = (BOIS, BOIS_CLAIR, BOIS)[i]
        p.append(piece("cube", (0, 0, z), (0.53, 0.33, 0.085), teinte, biseau=0.03))
    p.append(piece("cube", (0, 0, 0.03), (0.56, 0.36, 0.03), BOIS_FONCE, biseau=0.015))   # socle
    or_ = or_brillant()
    for x in (-0.42, 0.42):                                         # cerclages dorés
        p.append(piece("cube", (x, 0, 0.28), (0.05, 0.355, 0.285), OR, biseau=0.02, materiau=or_))
    for x in (-0.53, 0.53):                                         # coins renforcés
        for y in (-0.33, 0.33):
            p.append(piece("cube", (x, y, 0.28), (0.04, 0.04, 0.29), OR, biseau=0.02, materiau=or_))
    caisse = fusionner(p, "Coffre")

    # ----- Le couvercle bombé (demi-cylindre couché le long de x) -----
    c = []
    c.append(piece("cylindre", (0, 0, 0.55), (0.35, 0.35, 0.55), BOIS_CLAIR, rot=(0, math.pi / 2, 0), segments=20, biseau=0.03))
    for x in (-0.42, 0.42):
        c.append(piece("cylindre", (x, 0, 0.55), (0.37, 0.37, 0.05), OR, rot=(0, math.pi / 2, 0), segments=20, biseau=0.015, materiau=or_))
    c.append(piece("cube", (0, -0.37, 0.52), (0.1, 0.035, 0.13), OR, biseau=0.025, materiau=or_))        # serrure
    c.append(piece("cylindre", (0, -0.405, 0.5), (0.03, 0.03, 0.01), 0x3a2410, rot=(math.pi / 2, 0, 0), segments=10))  # trou de serrure
    c.append(piece("sphere", (0, -0.37, 0.69), (0.05, 0.05, 0.05), 0xff4060, segments=12,
                   materiau=commun.materiau_special("Rubis", 0xff3a5a, rugosite=0.15, lueur=0.9, couleurs_sommets=False)))
    couvercle = fusionner(c, "Couvercle")
    # Le couvercle ne garde que sa moitié du haut (un demi-cylindre) : on coupe sous la caisse
    import bmesh
    bm = bmesh.new(); bm.from_mesh(couvercle.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0.535),
                           plane_no=(0, 0, -1), clear_outer=True)
    bm.to_mesh(couvercle.data); bm.free()
    commun.cuire_ombrage([caisse, couvercle], force=0.55, distance=0.35)
    commun.origine(couvercle, (0, 0.35, 0.55))                      # pivot sur la charnière arrière
    return [caisse, couvercle]


if __name__ == "__main__":
    sortie = commun.dossier_sortie()
    commun.scene_vide()
    commun.exporter_glb(sortie / "coffre.glb", coffre())

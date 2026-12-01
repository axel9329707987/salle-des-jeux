# -*- coding: utf-8 -*-
"""
Objets à ramasser : un .glb par objet dans <sortie>/objets/
(bandage, trousse, smoothie, grenade, munitions). Origine au centre de l'objet :
le jeu le fait tourner et flotter au-dessus du sol.

Lancement :
  blender --background --factory-startup --python outils/blender/objets.py -- --sortie jeux/boum-island/modeles/
"""
import sys
import math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import bpy
import commun
from commun import piece, fusionner


def trousse():
    """Trousse de soin : mallette rouge bombée, grande croix blanche, poignée et fermoirs."""
    p = []
    p.append(piece("cube", (0, 0, 0), (0.29, 0.2, 0.18), 0xe8323a, biseau=0.06, segments=3))
    p.append(piece("cube", (0, 0, 0.0), (0.295, 0.205, 0.02), 0xb81e28, biseau=0.01))         # jointure
    for (sx, sz) in ((0.04, 0.12), (0.12, 0.04)):                                              # croix sur les deux faces
        for y in (-0.205, 0.205):
            p.append(piece("cube", (0, y, 0.0), (sx, 0.015, sz), 0xffffff, biseau=0.012))
    p.append(piece("tore", (0, 0, 0.2), (0.09, 0.09, 0.09), 0x30343c, rot=(math.pi / 2, 0, 0), segments=14, profil=0.28))
    for x in (-0.17, 0.17):
        p.append(piece("cube", (x, -0.2, 0.07), (0.035, 0.015, 0.03), 0xd8dde6, biseau=0.008))
    o = fusionner(p, "trousse")
    commun.cuire_ombrage([o], force=0.45, distance=0.12, sol=False)
    return o


X = (0, math.pi / 2, 0)


def finir(nom, p):
    o = fusionner(p, nom)
    commun.cuire_ombrage([o], force=0.45, distance=0.12, sol=False)
    return o


def bandage():
    """Rouleau de bandage avec un bout qui pend et une petite croix rouge."""
    p = [piece("cylindre", (0, 0, 0), (0.15, 0.15, 0.13), 0xf5f0e6, rot=X, segments=18, biseau=0.025)]
    for x in (-0.07, 0.07):                                                  # plis du tissu
        p.append(piece("cylindre", (x, 0, 0), (0.153, 0.153, 0.008), 0xe6dccb, rot=X, segments=18))
    p.append(piece("cylindre", (0, 0, 0), (0.055, 0.055, 0.135), 0xc8bca8, rot=X, segments=12))   # trou du rouleau
    p.append(piece("cube", (0, -0.16, -0.12), (0.12, 0.012, 0.1), 0xf5f0e6, rot=(0.25, 0, 0), biseau=0.006))  # bout qui pend
    p.append(piece("cube", (0, -0.158, 0.03), (0.035, 0.006, 0.012), 0xe8323a))
    p.append(piece("cube", (0, -0.158, 0.03), (0.012, 0.006, 0.035), 0xe8323a))
    return finir("bandage", p)


def smoothie():
    """Smoothie bouclier : gobelet bleu lumineux, couvercle, paille rose, rondelle de citron."""
    boisson = commun.materiau_special("Boisson", 0x4dc3ff, rugosite=0.2, lueur=0.7, couleurs_sommets=False)
    p = [piece("cone", (0, 0, 0), (0.15, 0.15, 0.21), 0x4dc3ff, segments=18, profil=0.72, materiau=boisson)]
    p[0].rotation_euler = (math.pi, 0, 0); bpy.ops.object.transform_apply(rotation=True)  # plus large en haut
    p.append(piece("cylindre", (0, 0, 0.215), (0.165, 0.165, 0.025), 0xffffff, segments=18, biseau=0.01))
    p.append(piece("cylindre", (0, 0, 0.0), (0.135, 0.135, 0.02), 0xffffff, segments=18))          # bande blanche
    p.append(piece("cylindre", (0.04, 0, 0.36), (0.018, 0.018, 0.15), 0xff5fa8, rot=(0, 0.3, 0), segments=8))
    p.append(piece("cylindre", (-0.13, 0, 0.2), (0.07, 0.07, 0.012), 0xffe14d, rot=(math.pi / 2, 0, 0.3), segments=14))
    return finir("smoothie", p)


def grenade():
    """Grenade cartoon : corps vert à facettes, rainures, levier et goupille."""
    p = [piece("ico", (0, 0, 0), (0.17, 0.17, 0.19), 0x4a7a32, segments=2, lisse=False)]
    for z in (-0.06, 0.06):
        p.append(piece("cylindre", (0, 0, z), (0.172, 0.172, 0.01), 0x35591f, segments=16))
    p.append(piece("cylindre", (0, 0, 0.19), (0.065, 0.065, 0.05), 0x777b84, segments=12, biseau=0.01))
    p.append(piece("cube", (0.06, 0, 0.12), (0.025, 0.03, 0.11), 0x9aa0aa, rot=(0, 0.35, 0), biseau=0.01))   # levier
    p.append(piece("tore", (-0.06, 0, 0.24), (0.06, 0.06, 0.06), 0xd8dde6, rot=(math.pi / 2, 0, 0), segments=14, profil=0.2))  # goupille
    return finir("grenade", p)


def munitions():
    """Caisse de munitions kaki, couvercle entrouvert et cartouches dorées."""
    p = [piece("cube", (0, 0, 0), (0.25, 0.16, 0.13), 0x5a6a3a, biseau=0.025)]
    p.append(piece("cube", (0, 0, 0.12), (0.26, 0.17, 0.02), 0x3a4a28, biseau=0.01))
    p.append(piece("cube", (0, -0.162, 0.0), (0.09, 0.004, 0.04), 0xffd23f))               # étiquette jaune
    for x in (-0.19, 0.19):
        p.append(piece("cube", (x, 0, 0.0), (0.012, 0.17, 0.135), 0x3a4a28))
    for i in range(4):
        x = -0.15 + i * 0.1
        p.append(piece("cylindre", (x, 0, 0.2), (0.03, 0.03, 0.07), 0xe8b830, segments=10))
        p.append(piece("cone", (x, 0, 0.3), (0.03, 0.03, 0.035), 0xc07a2a, segments=10, profil=0.2))
    return finir("munitions", p)


OBJETS = {
    "bandage": bandage,
    "trousse": trousse,
    "smoothie": smoothie,
    "grenade": grenade,
    "munitions": munitions,
}

if __name__ == "__main__":
    sortie = commun.dossier_sortie() / "objets"
    sortie.mkdir(exist_ok=True)
    for nom, fabrication in OBJETS.items():
        commun.scene_vide()
        commun.exporter_glb(sortie / f"{nom}.glb", [fabrication()])

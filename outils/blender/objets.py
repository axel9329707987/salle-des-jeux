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


OBJETS = {
    "trousse": trousse,
}

if __name__ == "__main__":
    sortie = commun.dossier_sortie() / "objets"
    sortie.mkdir(exist_ok=True)
    for nom, fabrication in OBJETS.items():
        commun.scene_vide()
        commun.exporter_glb(sortie / f"{nom}.glb", [fabrication()])

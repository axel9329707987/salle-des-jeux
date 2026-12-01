# -*- coding: utf-8 -*-
"""
Avion de largage cartoon : <sortie>/avion.glb avec trois objets :
  - « Avion »    : le fuselage, les ailes, la queue, les moteurs ;
  - « Helice_1 », « Helice_2 » : les hélices, avec leur pivot au centre du moyeu
    (le jeu les fait tourner autour de leur axe x).

Mêmes dimensions que l'ancien avion (jeu.js) : nez vers +x, environ 13 m de long,
17 m d'envergure, hélices en (2,4 ; -0,4 ; ±4,5) dans le repère du jeu.

Lancement :
  blender --background --factory-startup --python outils/blender/avion.py -- --sortie jeux/boum-island/modeles/
"""
import sys
import math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import bpy
import commun
from commun import piece, fusionner

BLANC, ROUGE, JAUNE, GRIS = 0xf7f3ea, 0xff4d4d, 0xffd23f, 0x5a6070
Y = math.pi / 2


def avion():
    p = []
    verre = commun.materiau_special("Hublots", 0x5aa8ff, rugosite=0.1, lueur=0.3, couleurs_sommets=False)
    # Fuselage : un gros cylindre aux bouts arrondis, le nez un peu plus rond, la queue qui remonte
    p.append(piece("cylindre", (0.3, 0, 0), (1.25, 1.25, 4.6), BLANC, rot=(0, Y, 0), segments=20))
    p.append(piece("sphere", (4.9, 0, 0), (1.5, 1.25, 1.25), BLANC, segments=20))
    p.append(piece("cone", (-5.4, 0, 0.35), (1.25, 1.25, 1.2), BLANC, rot=(0, -Y + 0.12, 0), segments=20, profil=0.35))
    p.append(piece("cylindre", (1.0, 0, 0), (1.29, 1.29, 1.0), ROUGE, rot=(0, Y, 0), segments=20))       # bande rouge
    # Cockpit et hublots
    p.append(piece("sphere", (5.3, 0, 0.55), (0.75, 0.95, 0.45), 0x3a6ad8, segments=16, materiau=verre))
    for i in range(4):
        for s in (-1, 1):
            p.append(piece("cylindre", (-2.4 + i * 1.3, s * 1.2, 0.35), (0.28, 0.28, 0.08), 0x5aa8ff,
                           rot=(Y, 0, 0), segments=12, materiau=verre))
    # Ailes (légèrement relevées) et bouts d'ailes jaunes
    for s in (-1, 1):
        p.append(piece("cube", (0.9, s * 4.6, -0.35), (1.3, 3.8, 0.16), ROUGE, rot=(s * -0.05, 0, 0), biseau=0.12))
        p.append(piece("cube", (0.85, s * 8.45, -0.15), (1.15, 0.2, 0.18), JAUNE, biseau=0.1))
        # Moteurs
        p.append(piece("cylindre", (1.4, s * 4.5, -0.4), (0.62, 0.62, 0.95), GRIS, rot=(0, Y, 0), segments=16, biseau=0.06))
        p.append(piece("cylindre", (2.2, s * 4.5, -0.4), (0.66, 0.66, 0.12), ROUGE, rot=(0, Y, 0), segments=16))
    # Empennage : dérive jaune et stabilisateurs
    p.append(piece("cube", (-5.6, 0, 1.9), (0.9, 0.14, 1.5), JAUNE, rot=(0, -0.3, 0), biseau=0.1))
    p.append(piece("cube", (-5.6, 0, 0.6), (0.75, 3.0, 0.1), ROUGE, biseau=0.08))
    corps = fusionner(p, "Avion")
    commun.cuire_ombrage([corps], force=0.45, distance=1.5, sol=False)

    # Hélices : moyeu jaune pointu + 3 pales, pivot au centre du moyeu
    helices = []
    for i, s in enumerate((-1, 1)):
        cy = s * 4.5
        h = [piece("cone", (2.55, cy, -0.4), (0.3, 0.3, 0.3), JAUNE, rot=(0, Y, 0), segments=12)]
        for k in range(3):
            a = k * 2 * math.pi / 3
            h.append(piece("cube", (2.45, cy + math.cos(a) * 0.85, -0.4 + math.sin(a) * 0.85),
                           (0.05, 0.13, 0.8), 0x26282e, rot=(a - Y, 0.25, 0), biseau=0.04))
        helice = fusionner(h, f"Helice_{i + 1}")
        commun.origine(helice, (2.45, cy, -0.4))
        helices.append(helice)
    return [corps] + helices


if __name__ == "__main__":
    sortie = commun.dossier_sortie()
    commun.scene_vide()
    commun.exporter_glb(sortie / "avion.glb", avion())

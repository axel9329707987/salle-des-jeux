# -*- coding: utf-8 -*-
"""
Armes de Boum Island : un .glb par arme dans <sortie>/armes/.

Règles (les mêmes que l'ancien armes3d.js, pour que tout reste aligné dans le jeu) :
  - le canon pointe vers +x, le dessus vers le haut ;
  - la POIGNÉE est à l'origine (c'est là que la main la tient) ;
  - la bande de couleur de rareté utilise le matériau « Rarete » (blanc) : le jeu le
    recolore en gris, bleu, violet ou doré.

Lancement :
  blender --background --factory-startup --python outils/blender/armes.py -- --sortie jeux/boum-island/modeles/
"""
import sys
import math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import bpy
import commun
from commun import piece, fusionner

NOIR, GRIS, METAL = 0x2c2f36, 0x4e5461, 0x8a929e
KAKI, KAKI2 = 0x4f6a3e, 0x3c5230
BOIS, BOIS2 = 0x9a5a2a, 0x6e3c1a


def rarete():
    """Le matériau de la bande de rareté (le jeu change sa couleur et la fait briller)."""
    return commun.materiau_special("Rarete", 0xffffff, rugosite=0.35, lueur=0.6)


def assaut():
    """Fusil d'assaut cartoon : gros boîtier kaki, garde-main, chargeur courbé, crosse."""
    p = []
    p.append(piece("cube", (0.06, 0, 0.05), (0.24, 0.055, 0.075), KAKI, biseau=0.025))          # boîtier
    p.append(piece("cube", (0.43, 0, 0.055), (0.15, 0.05, 0.055), NOIR, biseau=0.02))           # garde-main
    for i in range(3):                                                                         # aérations du garde-main
        p.append(piece("cube", (0.36 + i * 0.07, 0, 0.11), (0.018, 0.052, 0.008), GRIS, biseau=0.004))
    p.append(piece("cylindre", (0.7, 0, 0.065), (0.022, 0.022, 0.14), METAL, rot=(0, math.pi / 2, 0), segments=10))   # canon
    p.append(piece("cylindre", (0.85, 0, 0.065), (0.036, 0.036, 0.035), NOIR, rot=(0, math.pi / 2, 0), segments=10, biseau=0.008))  # cache-flamme
    p.append(piece("cube", (0.16, 0, -0.1), (0.05, 0.035, 0.11), NOIR, rot=(0, -0.3, 0), biseau=0.015))   # chargeur
    p.append(piece("cube", (-0.04, 0, -0.07), (0.035, 0.032, 0.08), NOIR, rot=(0, 0.35, 0), biseau=0.015))  # poignée
    p.append(piece("cube", (0.035, 0, -0.035), (0.04, 0.012, 0.006), GRIS, biseau=0.003))       # pontet
    p.append(piece("cube", (-0.3, 0, 0.02), (0.15, 0.035, 0.055), KAKI2, rot=(0, 0.06, 0), biseau=0.02))  # crosse
    p.append(piece("cube", (-0.45, 0, 0.0), (0.02, 0.042, 0.08), NOIR, rot=(0, 0.06, 0), biseau=0.012))   # talon de crosse
    p.append(piece("cube", (0.1, 0, 0.14), (0.16, 0.022, 0.012), NOIR, biseau=0.005))           # rail
    p.append(piece("cube", (0.08, 0, 0.175), (0.035, 0.03, 0.028), GRIS, biseau=0.008))         # viseur
    p.append(piece("cylindre", (0.08, 0, 0.175), (0.016, 0.016, 0.036), 0x6fd0ff, rot=(0, math.pi / 2, 0), segments=10,
                   materiau=commun.materiau_special("Verre", 0x8fe0ff, rugosite=0.1, lueur=0.8, couleurs_sommets=False)))
    corps = fusionner(p, "Arme")
    commun.cuire_ombrage([corps], force=0.5, distance=0.15, sol=False)
    bande = piece("cube", (0.02, 0, 0.065), (0.085, 0.058, 0.02), 0xffffff, biseau=0.006, materiau=rarete(), nom="Rarete")
    return fusionner([corps, bande], "assaut")


ARMES = {
    "assaut": assaut,
}

if __name__ == "__main__":
    sortie = commun.dossier_sortie() / "armes"
    sortie.mkdir(exist_ok=True)
    for nom, fabrication in ARMES.items():
        commun.scene_vide()
        obj = fabrication()
        commun.exporter_glb(sortie / f"{nom}.glb", [obj])

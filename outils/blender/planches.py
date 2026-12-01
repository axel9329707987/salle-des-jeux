# -*- coding: utf-8 -*-
"""
Planches d'aperçu des modèles faits maison (à regarder avant de les mettre dans le jeu),
dans outils/blender/apercus/ : armes.png, objets.png, vegetation.png, maisons.png

À lancer APRÈS les scripts de fabrication :
  blender --background --factory-startup --python outils/blender/planches.py -- --sortie jeux/boum-island/modeles/
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import commun

APERCUS = Path(__file__).parent / "apercus"

if __name__ == "__main__":
    m = commun.dossier_sortie()
    ordre_armes = ["poele", "pistolet", "pompe", "assaut", "sniper", "bazooka"]
    ordre_objets = ["bandage", "trousse", "smoothie", "grenade", "munitions"]
    planches = {
        "armes": ([m / "armes" / f"{n}.glb" for n in ordre_armes], 0.35),
        "objets": ([m / "objets" / f"{n}.glb" for n in ordre_objets] + [m / "coffre.glb"], 0.35),
        "vegetation": (sorted((m / "vegetation").glob("*.glb")), 1.2),
        "maisons": (sorted((m / "maisons").glob("*.glb")) + [m / "avion.glb"], 3.0),
    }
    for nom, (fichiers, ecart) in planches.items():
        commun.planche([f for f in fichiers if f.exists()], APERCUS / f"{nom}.png", ecart=ecart, resolution=(2000, 620))
    for vieux in ("petits.png", "grands.png"):     # anciennes planches (premier lot)
        (APERCUS / vieux).unlink(missing_ok=True)

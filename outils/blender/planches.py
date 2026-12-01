# -*- coding: utf-8 -*-
"""
Planches d'aperçu des modèles faits maison (à regarder avant de les mettre dans le jeu) :
  outils/blender/apercus/petits.png : armes, objets, coffre
  outils/blender/apercus/grands.png : végétation, maisons, avion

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
    petits = sorted((m / "armes").glob("*.glb")) + sorted((m / "objets").glob("*.glb")) + [m / "coffre.glb"]
    grands = sorted((m / "vegetation").glob("*.glb")) + sorted((m / "maisons").glob("*.glb")) + [m / "avion.glb"]
    commun.planche([f for f in petits if f.exists()], APERCUS / "petits.png", ecart=0.5, resolution=(1800, 700))
    commun.planche([f for f in grands if f.exists()], APERCUS / "grands.png", ecart=3.0, resolution=(2000, 800))

# -*- coding: utf-8 -*-
"""
Modèle d'ESSAI : une petite caisse biseautée, juste pour vérifier toute la chaîne
Blender → .glb → chargement dans le jeu. Sera supprimé quand les vrais modèles arriveront.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))  # pour trouver commun.py
import bpy
import commun

sortie = commun.dossier_sortie()
commun.scene_vide()

bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.5))
caisse = bpy.context.active_object
caisse.name = "Caisse"
caisse.data.materials.append(commun.materiau("Bois", (0.78, 0.5, 0.25), rugosite=0.8))
commun.biseauter(caisse, largeur=0.08, segments=3)

commun.exporter_glb(sortie / "essai.glb")

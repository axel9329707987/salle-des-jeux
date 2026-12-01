# -*- coding: utf-8 -*-
"""
Fonctions partagées par tous les scripts Blender de Boum Island.

Chaque script de famille (armes.py, coffre.py…) fait :
    import commun
    sortie = commun.dossier_sortie()
    commun.scene_vide()
    ... construit les objets ...
    commun.exporter_glb(sortie / "nom.glb")

Lancement (depuis C:\\Gros projet jeu) :
    blender --background --factory-startup --python outils/blender/essai.py -- --sortie jeux/boum-island/modeles/

Repère : Blender a z vers le haut, le jeu a y vers le haut. L'export glTF
convertit tout seul (z Blender → y jeu, -y Blender → +z jeu, x reste x).
Donc « vers +x » dans le jeu = « vers +x » dans Blender. 1 unité = 1 mètre.
"""
import sys
import argparse
from pathlib import Path

import bpy


def arguments():
    """Lit ce qui vient après « -- » sur la ligne de commande."""
    reste = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--sortie", default="jeux/boum-island/modeles/")
    return p.parse_known_args(reste)[0]   # les autres mots sont pour le script lui-même


def dossier_sortie():
    d = Path(arguments().sortie).resolve()
    d.mkdir(parents=True, exist_ok=True)
    return d


def scene_vide():
    """Repart d'une scène totalement vide (relancer le script = même résultat)."""
    bpy.ops.wm.read_factory_settings(use_empty=True)


def materiau(nom, couleur, rugosite=0.6, metal=0.0, emission=None):
    """Un matériau PBR simple (exporté tel quel en glTF).
    couleur = (r, g, b) entre 0 et 1, en sRGB comme dans un logiciel de dessin."""
    if nom in bpy.data.materials:
        return bpy.data.materials[nom]
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*srgb_vers_lineaire(couleur), 1.0)
    bsdf.inputs["Roughness"].default_value = rugosite
    bsdf.inputs["Metallic"].default_value = metal
    if emission:
        bsdf.inputs["Emission Color"].default_value = (*srgb_vers_lineaire(emission), 1.0)
        bsdf.inputs["Emission Strength"].default_value = 1.0
    return m


def srgb_vers_lineaire(c):
    """Blender travaille en couleurs « linéaires » : on convertit pour retrouver la couleur choisie."""
    def un(x):
        return x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4
    return tuple(un(x) for x in c)


def biseauter(obj, largeur=0.03, segments=2):
    """Arrondit les arêtes (look « jouet ») puis lisse l'ombrage."""
    mod = obj.modifiers.new("Biseau", "BEVEL")
    mod.width = largeur
    mod.segments = segments
    mod.limit_method = "ANGLE"
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_auto_smooth() if hasattr(bpy.ops.object, "shade_auto_smooth") else bpy.ops.object.shade_smooth()
    return obj


def exporter_glb(chemin):
    """Exporte toute la scène en .glb (modificateurs appliqués, pas de caméra ni lumière)."""
    bpy.ops.export_scene.gltf(
        filepath=str(chemin),
        export_format="GLB",
        export_apply=True,
        export_yup=True,
        export_cameras=False,
        export_lights=False,
    )
    print(f"Exporté : {chemin} ({Path(chemin).stat().st_size // 1024} Ko)")

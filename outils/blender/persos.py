# -*- coding: utf-8 -*-
"""
Personnages de Boum Island, à partir des packs KayKit (Kay Lousberg, CC0).

Produit dans <sortie>/persos/ :
  - anims.glb       : le squelette seul + les animations choisies (partagées par tous les persos)
  - <costume>.glb   : un perso (maillage + squelette, sans animation)

Tous les persos KayKit « Medium » ont le MÊME squelette (Rig_Medium, mêmes noms d'os) :
les animations d'anims.glb marchent donc sur chacun d'eux.

Prérequis : les zips KayKit décompressés dans sources-3d/ (voir LISEZMOI) :
  sources-3d/kaykit-adventurers/KayKit_Adventurers_2.0_FREE/
  sources-3d/kaykit-animations/KayKit_Character_Animations_1.1/

Lancement :
  blender --background --factory-startup --python outils/blender/persos.py -- --sortie jeux/boum-island/modeles/
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import bpy
import commun

RACINE = Path(__file__).resolve().parents[2]
PERSOS_KAYKIT = RACINE / "sources-3d/kaykit-adventurers/KayKit_Adventurers_2.0_FREE/Characters/gltf"
ANIMS_KAYKIT = RACINE / "sources-3d/kaykit-animations/KayKit_Character_Animations_1.1/Animations/gltf/Rig_Medium"

# Les animations gardées (fichier KayKit → noms). Le jeu les appelle par ces noms.
ANIMATIONS = {
    "Rig_Medium_General.glb": ["Idle_A", "Hit_A", "Death_A", "Throw", "Use_Item", "PickUp"],
    "Rig_Medium_MovementBasic.glb": ["Walking_A", "Running_A", "Jump_Idle", "Jump_Land"],
    "Rig_Medium_MovementAdvanced.glb": ["Running_HoldingRifle"],
    "Rig_Medium_CombatRanged.glb": ["Ranged_1H_Aiming", "Ranged_1H_Shoot", "Ranged_1H_Reload",
                                    "Ranged_2H_Aiming", "Ranged_2H_Shoot", "Ranged_2H_Reload"],
    "Rig_Medium_CombatMelee.glb": ["Melee_1H_Attack_Chop"],
    "Rig_Medium_Simulation.glb": ["Cheering"],
}

# Costumes : perso KayKit de départ (les retouches viendront ensuite)
COSTUMES = {
    "bonnet": "Barbarian.glb",
}


def importer(chemin):
    """Importe un .glb et renvoie les objets créés."""
    avant = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(chemin))
    return [o for o in bpy.data.objects if o not in avant]


def supprimer(objets):
    for o in objets:
        bpy.data.objects.remove(o, do_unlink=True)


def fabriquer_animations(sortie):
    """Un squelette + toutes les animations choisies, rangées en pistes NLA (une par animation)."""
    commun.scene_vide()
    squelette = None
    for fichier, noms in ANIMATIONS.items():
        objets = importer(ANIMS_KAYKIT / fichier)
        arm = next(o for o in objets if o.type == "ARMATURE")
        if squelette is None:
            squelette = arm
            squelette.name = "Rig_Medium"
            supprimer([o for o in objets if o is not arm])   # on ne garde pas le mannequin
        else:
            supprimer(objets)
        for nom in noms:
            action = bpy.data.actions.get(nom)
            if action is None:
                raise SystemExit(f"Animation introuvable : {nom} dans {fichier}")
            action.use_fake_user = True  # pour qu'elle survive à la suppression du squelette importé
            # on la renomme pour qu'un import suivant ne crée pas « Idle_A.001 »
            action.name = "garde_" + nom
    # Vider l'animation active et les pistes existantes, puis une piste par animation gardée
    squelette.animation_data_create()
    squelette.animation_data.action = None
    for piste in list(squelette.animation_data.nla_tracks):
        squelette.animation_data.nla_tracks.remove(piste)
    gardees = sorted((a for a in bpy.data.actions if a.name.startswith("garde_")), key=lambda a: a.name)
    for action in gardees:
        action.name = action.name[len("garde_"):]
        piste = squelette.animation_data.nla_tracks.new()
        piste.name = action.name
        bande = piste.strips.new(action.name, int(action.frame_range[0]), action)
        if hasattr(bande, "action_slot") and bande.action_slot is None and len(action.slots):
            bande.action_slot = action.slots[0]
        piste.mute = True
    # Les autres actions (non gardées) ne doivent pas partir dans le fichier
    for a in list(bpy.data.actions):
        if a not in gardees:
            bpy.data.actions.remove(a)
    bpy.ops.export_scene.gltf(
        filepath=str(sortie / "anims.glb"),
        export_format="GLB",
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_force_sampling=True,
        export_optimize_animation_size=True,
        export_def_bones=False,
        export_cameras=False, export_lights=False,
    )
    print(f"Exporté : anims.glb ({(sortie / 'anims.glb').stat().st_size // 1024} Ko, {len(gardees)} animations)")


def fabriquer_perso(sortie, id_costume, fichier_kaykit):
    commun.scene_vide()
    objets = importer(PERSOS_KAYKIT / fichier_kaykit)
    # Le pack contient une sphère d'aide inutile : on l'enlève
    supprimer([o for o in objets if o.type == "MESH" and o.name.startswith("Icosphere")])
    for a in list(bpy.data.actions):
        bpy.data.actions.remove(a)
    chemin = sortie / f"{id_costume}.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(chemin),
        export_format="GLB",
        export_animations=False,
        export_skins=True,
        export_cameras=False, export_lights=False,
    )
    print(f"Exporté : {chemin.name} ({chemin.stat().st_size // 1024} Ko)")


if __name__ == "__main__":
    sortie = commun.dossier_sortie() / "persos"
    sortie.mkdir(exist_ok=True)
    fabriquer_animations(sortie)
    for id_costume, fichier in COSTUMES.items():
        fabriquer_perso(sortie, id_costume, fichier)

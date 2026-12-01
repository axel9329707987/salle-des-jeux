# -*- coding: utf-8 -*-
"""
Personnages de Boum Island, à partir des packs KayKit (Kay Lousberg, CC0).

Produit dans <sortie>/persos/ :
  - anims.glb       : le squelette seul + les animations choisies (partagées par tous les persos)
  - <costume>.glb   : un perso costumé (un seul maillage + squelette, sans animation)
Et une planche d'aperçu : outils/blender/apercus/persos.png

Tous les persos KayKit « Medium » ont le MÊME squelette (Rig_Medium, mêmes noms d'os) :
les animations d'anims.glb marchent donc sur chacun d'eux.

Comment on fabrique un costume à partir d'un perso KayKit :
  1. on enlève des morceaux (chapeau, cape…) ;
  2. on repeint des « cases » de sa texture : chaque perso KayKit est colorié avec une
     petite image découpée en 8 colonnes × 4 lignes de dégradés ; chaque face du modèle
     pioche sa couleur dans une case. Repeindre une case = changer la couleur de toutes les
     faces qui l'utilisent. Pour ne changer qu'un morceau, on déplace ses faces vers une
     case libre qu'on peint à part ;
  3. on ajoute des accessoires (bonnet, nez, oreilles…) en formes simples, accrochés à un os ;
  4. on fusionne tout en un seul maillage (= un seul dessin par perso dans le jeu : rapide).

Repère Blender ici : z vers le haut, le perso regarde vers -y, sa gauche est en +x.
Tête : centre ≈ (0, -0.03, 1.66), demi-largeur ≈ 0.54, visage en y ≈ -0.53.

Prérequis : les zips KayKit décompressés dans sources-3d/ (voir LISEZMOI) :
  sources-3d/kaykit-adventurers/KayKit_Adventurers_2.0_FREE/
  sources-3d/kaykit-animations/KayKit_Character_Animations_1.1/

Lancement :
  blender --background --factory-startup --python outils/blender/persos.py -- --sortie jeux/boum-island/modeles/
"""
import sys
import math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import bpy
import bmesh
import numpy as np
import commun

RACINE = Path(__file__).resolve().parents[2]
PERSOS_KAYKIT = RACINE / "sources-3d/kaykit-adventurers/KayKit_Adventurers_2.0_FREE/Characters/gltf"
ANIMS_KAYKIT = RACINE / "sources-3d/kaykit-animations/KayKit_Character_Animations_1.1/Animations/gltf/Rig_Medium"
APERCUS = Path(__file__).parent / "apercus"

TAILLE_TEXTURE = 256            # la texture d'origine fait 1024 px : 256 suffit pour des dégradés
COLONNES, LIGNES = 8, 4         # découpage de la texture en cases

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


def hexa(h):
    """0xRRGGBB → (r, g, b) entre 0 et 1 (sRGB, comme dans un logiciel de dessin)."""
    return ((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255


# =====================================================================
#  L'atelier : tout ce qu'il faut pour transformer un perso KayKit
# =====================================================================
class Atelier:
    def __init__(self, fichier_kaykit, id_costume):
        commun.scene_vide()
        avant = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=str(PERSOS_KAYKIT / fichier_kaykit))
        objets = [o for o in bpy.data.objects if o not in avant]
        self.squelette = next(o for o in objets if o.type == "ARMATURE")
        # Les morceaux du perso, par nom court : "Body", "Head", "ArmLeft"…
        self.morceaux = {}
        for o in objets:
            if o.type != "MESH":
                continue
            if o.name.startswith("Icosphere"):          # sphère d'aide inutile du pack
                bpy.data.objects.remove(o, do_unlink=True)
                continue
            self.morceaux[o.name.split("_", 1)[1]] = o
        for a in list(bpy.data.actions):
            bpy.data.actions.remove(a)
        # Le matériau unique du perso, copié pour ce costume, avec sa texture réduite
        ancien = next(iter(self.morceaux.values())).data.materials[0]
        self.materiau = ancien.copy()
        self.materiau.name = "perso_" + id_costume
        noeud = next(n for n in self.materiau.node_tree.nodes if n.type == "TEX_IMAGE")
        image = noeud.image.copy()
        image.name = "texture_" + id_costume
        image.scale(TAILLE_TEXTURE, TAILLE_TEXTURE)
        noeud.image = image
        self.image = image
        for o in self.morceaux.values():
            o.data.materials[0] = self.materiau
        self.pixels = np.array(image.pixels[:], dtype=np.float32).reshape(TAILLE_TEXTURE, TAILLE_TEXTURE, 4)
        self.lueurs = {}
        self.accessoires = []

    # ---------- La texture ----------
    def _zone(self, case):
        """Les pixels d'une case (colonne, ligne), ligne 0 = en haut de l'image."""
        c, l = case
        lc, hc = TAILLE_TEXTURE // COLONNES, TAILLE_TEXTURE // LIGNES
        bas = TAILLE_TEXTURE - (l + 1) * hc            # Blender range les lignes de pixels du bas vers le haut
        return self.pixels[bas:bas + hc, c * lc:(c + 1) * lc]

    def teindre(self, case, couleur, contraste=1.0):
        """Change la couleur d'une case en gardant son dégradé (clair en haut, foncé en bas)."""
        z = self._zone(case)
        lum = z[..., :3] @ np.array([0.3, 0.59, 0.11], dtype=np.float32)
        moyenne = max(float(lum.mean()), 1e-3)
        facteur = 1 + (lum / moyenne - 1) * contraste
        z[..., :3] = np.clip(np.array(hexa(couleur), dtype=np.float32) * facteur[..., None], 0, 1)

    def peindre(self, case, haut, bas=None):
        """Peint une case d'un dégradé vertical (de la couleur `haut` à la couleur `bas`)."""
        z = self._zone(case)
        bas = haut if bas is None else bas
        h = z.shape[0]
        t = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]   # 0 = bas de la case, 1 = haut
        z[..., :3] = np.array(hexa(bas), dtype=np.float32) * (1 - t) + np.array(hexa(haut), dtype=np.float32) * t
        z[..., 3] = 1

    def deplacer(self, morceau, depuis, vers):
        """Les faces d'un morceau qui utilisent la case `depuis` utiliseront la case `vers`."""
        me = self.morceaux[morceau].data
        uv = me.uv_layers.active.data
        du, dv = (vers[0] - depuis[0]) / COLONNES, -(vers[1] - depuis[1]) / LIGNES
        for poly in me.polygons:
            u = sum(uv[i].uv[0] for i in poly.loop_indices) / poly.loop_total
            v = sum(uv[i].uv[1] for i in poly.loop_indices) / poly.loop_total
            if (int(u * COLONNES), int((1 - v) * LIGNES)) == tuple(depuis):
                for i in poly.loop_indices:
                    uv[i].uv[0] += du
                    uv[i].uv[1] += dv

    def enlever(self, *noms):
        for n in noms:
            o = self.morceaux.pop(n)
            bpy.data.objects.remove(o, do_unlink=True)

    # ---------- Les accessoires ----------
    def forme(self, type_forme, pos, taille, case=None, rot=(0, 0, 0), os="head", segments=16,
              lueur=None, lisse=True, biseau=0.0, couper_sous=None, epaisseur=0.3):
        """Ajoute une forme simple, accrochée à un os, coloriée par une case de la texture
        (ou lumineuse si `lueur` est une couleur). Renvoie l'objet."""
        if type_forme == "sphere":
            bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=max(6, segments // 2), radius=1, location=pos)
        elif type_forme == "ico":
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1, location=pos)
        elif type_forme == "cube":
            bpy.ops.mesh.primitive_cube_add(size=2, location=pos)
        elif type_forme == "cylindre":
            bpy.ops.mesh.primitive_cylinder_add(vertices=segments, radius=1, depth=2, location=pos)
        elif type_forme == "cone":
            bpy.ops.mesh.primitive_cone_add(vertices=segments, radius1=1, radius2=0, depth=2, location=pos)
        elif type_forme == "tore":
            bpy.ops.mesh.primitive_torus_add(major_segments=segments, minor_segments=8, major_radius=1,
                                             minor_radius=epaisseur, location=pos)
        o = bpy.context.active_object
        o.rotation_euler = rot
        o.scale = taille
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        if couper_sous is not None:        # garde seulement ce qui est au-dessus de cette hauteur
            bm = bmesh.new(); bm.from_mesh(o.data)
            bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < couper_sous], context="VERTS")
            bm.to_mesh(o.data); bm.free()
        if biseau:
            mod = o.modifiers.new("Biseau", "BEVEL"); mod.width = biseau; mod.segments = 2
            bpy.ops.object.modifier_apply(modifier="Biseau")
        if lisse:
            bpy.ops.object.shade_smooth()
        # Couleur : soit une case de la texture (dégradé selon la hauteur), soit un matériau lumineux
        if lueur is not None:
            o.data.materials.append(self._materiau_lueur(lueur))
            o.data.uv_layers.new(name="UVMap")
        else:
            o.data.materials.append(self.materiau)
            self._uv_case(o, case)
        # Accroché à un os : tous ses sommets suivent cet os à 100 %
        groupe = o.vertex_groups.new(name=os)
        groupe.add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
        self.accessoires.append(o)
        return o

    def _uv_case(self, o, case):
        """Place toutes les UV de l'objet dans la case : le haut de l'objet prend le haut (clair) du dégradé."""
        me = o.data
        if not me.uv_layers:
            me.uv_layers.new(name="UVMap")
        uv = me.uv_layers.active.data
        zs = [v.co.z for v in me.vertices]
        zmin, zmax = min(zs), max(zs)
        u = (case[0] + 0.5) / COLONNES
        haut, bas = 1 - case[1] / LIGNES - 0.03, 1 - (case[1] + 1) / LIGNES + 0.03
        for poly in me.polygons:
            for i in poly.loop_indices:
                z = me.vertices[me.loops[i].vertex_index].co.z
                t = (z - zmin) / (zmax - zmin) if zmax > zmin else 0.5
                uv[i].uv = (u, bas + (haut - bas) * (0.35 + 0.65 * t))

    def _materiau_lueur(self, couleur):
        if couleur not in self.lueurs:
            m = bpy.data.materials.new(f"lueur_{couleur:06x}")
            m.use_nodes = True
            bsdf = m.node_tree.nodes["Principled BSDF"]
            c = (*commun.srgb_vers_lineaire(hexa(couleur)), 1)
            bsdf.inputs["Base Color"].default_value = c
            bsdf.inputs["Emission Color"].default_value = c
            bsdf.inputs["Emission Strength"].default_value = 2.5
            self.lueurs[couleur] = m
        return self.lueurs[couleur]

    # ---------- Fin : un seul maillage, puis export ----------
    def exporter(self, chemin):
        self.image.pixels[:] = self.pixels.ravel()
        self.image.pack()
        corps = self.morceaux.get("Body") or next(iter(self.morceaux.values()))
        bpy.ops.object.select_all(action="DESELECT")
        for o in list(self.morceaux.values()) + self.accessoires:
            o.select_set(True)
        bpy.context.view_layer.objects.active = corps
        bpy.ops.object.join()
        corps.name = "Corps"
        bpy.ops.export_scene.gltf(
            filepath=str(chemin), export_format="GLB",
            export_animations=False, export_skins=True,
            export_image_format="AUTO",
            export_cameras=False, export_lights=False,
        )
        tris = sum(len(p.vertices) - 2 for p in corps.data.polygons)
        print(f"Exporté : {chemin.name} ({chemin.stat().st_size // 1024} Ko, {tris} triangles)")


# Repères de la tête (voir en haut du fichier)
TY, TZ = -0.03, 1.66          # centre de la tête (y, z)
FACE = -0.53                  # y du visage


# =====================================================================
#  Les 8 costumes
# =====================================================================
def bucheron(a):
    """Bûcheron : barbe rousse, chemise rouge, bonnet bleu à pompon."""
    a.enlever("BearHat")
    a.teindre((1, 0), 0xb0582a)                          # barbe et sourcils roux
    a.deplacer("Body", (0, 0), (4, 0))                   # le torse nu devient une chemise…
    a.peindre((4, 0), 0xe0403a, 0x9a1c1c)                # … rouge
    a.teindre((7, 2), 0x6a3a1a)                          # brassards en cuir
    a.peindre((4, 1), 0x2f5fc0, 0x1a3478)                # bleu du bonnet
    a.peindre((5, 2), 0xffffff, 0xd8dde6)                # blanc du revers et du pompon
    a.forme("sphere", (0, TY, 1.80), (0.6, 0.6, 0.55), (4, 1), couper_sous=1.86)
    a.forme("cylindre", (0, TY, 1.89), (0.61, 0.61, 0.08), (5, 2), segments=20)
    a.forme("sphere", (0, TY + 0.05, 2.42), (0.15, 0.15, 0.15), (5, 2), segments=10)


def ninja(a):
    """Ombre : tout en noir, capuche et masque, yeux qui brillent."""
    a.teindre((1, 1), 0x2a2a36)                          # capuche et cape
    a.teindre((0, 1), 0x1a1a22)                          # tunique et masque
    a.teindre((5, 0), 0x4a2c86)                          # ceinture et lanières violettes
    a.teindre((6, 0), 0x3a2468)
    a.teindre((3, 2), 0x22222c)                          # pantalon
    a.teindre((7, 2), 0x2a2a36)
    a.deplacer("Head", (0, 0), (4, 2))                   # visage dans l'ombre (les mains gardent leur peau)
    a.peindre((4, 2), 0x34303e, 0x1c1a24)
    a.teindre((1, 0), 0x1a1a22)                          # mèches de cheveux
    for x in (-0.17, 0.17):
        a.forme("sphere", (x, FACE - 0.02, 1.6), (0.085, 0.04, 0.045), lueur=0xffc53a, segments=10)


def exploratrice(a):
    """Exploratrice : parka orange à capuche fourrée, lunettes de neige."""
    for case in ((0, 1), (1, 1), (1, 2)):
        a.teindre(case, 0xff7a1a)                        # tunique, cape → parka orange
    a.teindre((2, 2), 0xffb000)
    a.peindre((5, 2), 0xffffff, 0xe8e2d6)                # fourrure blanche
    a.peindre((6, 2), 0x5a6270, 0x30343c)                # monture des lunettes
    a.forme("tore", (0, TY - 0.05, TZ), (0.58, 0.58, 0.62), (5, 2), rot=(math.pi / 2 - 0.25, 0, 0), segments=20)
    a.forme("cylindre", (0, TY, 1.98), (0.56, 0.56, 0.05), (6, 2), segments=20)
    for x in (-0.18, 0.18):
        a.forme("cylindre", (x, FACE + 0.05, 1.99), (0.11, 0.11, 0.06), (6, 2), rot=(math.pi / 2 - 0.3, 0, 0), segments=12)
        a.forme("cylindre", (x, FACE + 0.015, 2.0), (0.08, 0.08, 0.02), lueur=0x7fd8ff, rot=(math.pi / 2 - 0.3, 0, 0), segments=12)


def robot(a):
    """Robo-Doré : armure dorée, visière lumineuse, antenne."""
    a.enlever("Cape")
    for case in ((3, 0), (2, 1), (3, 1), (7, 0)):
        a.teindre(case, 0xf0c040)                        # tout le métal devient doré
    a.teindre((7, 1), 0x8a6a2a)
    a.teindre((6, 0), 0x6a4a1a)
    a.enlever("HelmetVisor")
    a.peindre((4, 2), 0x3a3f4a, 0x15181e)                # masque sombre devant le visage…
    a.forme("sphere", (0, FACE + 0.06, 1.64), (0.47, 0.16, 0.36), (4, 2), segments=20)
    for x in (-0.17, 0.17):                              # … avec deux yeux qui brillent
        a.forme("cube", (x, FACE - 0.1, 1.68), (0.11, 0.02, 0.05), lueur=0x46c8ff, biseau=0.015)
    a.forme("cylindre", (0, TY, 2.5), (0.03, 0.03, 0.12), (7, 1), segments=8)
    a.forme("sphere", (0, TY, 2.65), (0.08, 0.08, 0.08), lueur=0xff4040, segments=10)


def clown(a):
    """Rigolo : perruque violette en boules, nez rouge, tenue jaune à pois… façon clown."""
    a.enlever("Hat", "Cape")
    a.teindre((1, 0), 0x9a3ad9)                          # cheveux → perruque violette
    a.teindre((0, 1), 0xffd23f)                          # robe jaune
    a.teindre((1, 1), 0xffd23f)
    a.teindre((2, 1), 0x39c0ff)                          # col et détails bleus
    a.teindre((3, 2), 0xff4fa0)                          # pantalon rose
    a.peindre((4, 2), 0xff3030, 0xc01010)                # nez rouge
    a.peindre((5, 2), 0xb85cff, 0x7a2ab8)                # boules de la perruque
    a.forme("sphere", (0, FACE - 0.04, 1.58), (0.11, 0.11, 0.11), (4, 2), segments=12)
    for x, z in ((-0.5, 1.85), (0.5, 1.85), (-0.38, 2.12), (0.38, 2.12), (0, 2.22)):
        a.forme("ico", (x, TY + 0.08, z), (0.22, 0.22, 0.22), (5, 2), lisse=True)


def singe(a):
    """Cap'taine Banane : un singe en foulard jaune, museau, oreilles et queue."""
    a.teindre((0, 0), 0x8a5a32)                          # peau → fourrure brune
    a.teindre((1, 0), 0x6a3e1e)                          # cheveux et moustache
    a.teindre((0, 1), 0xffd21f)                          # foulard jaune banane
    a.teindre((1, 2), 0xffd21f)
    a.peindre((4, 2), 0xf0d0a0, 0xc89a68)                # museau et intérieur des oreilles
    a.peindre((5, 2), 0x8a5a32, 0x5a3418)                # oreilles et queue
    a.forme("sphere", (0, FACE - 0.02, 1.52), (0.32, 0.18, 0.2), (4, 2))
    for s in (-1, 1):
        a.forme("sphere", (s * 0.6, TY + 0.05, 1.74), (0.07, 0.2, 0.2), (5, 2))
        a.forme("sphere", (s * 0.64, TY + 0.03, 1.74), (0.03, 0.13, 0.13), (4, 2))
    for i in range(4):                                   # queue en arc, accrochée au bassin
        t = i / 3
        a.forme("sphere", (0, 0.35 + 0.2 * t, 0.55 + 0.35 * math.sin(t * 2.4)), (0.07, 0.07, 0.07), (5, 2), os="hips", segments=10)


def pirate(a):
    """Barbe-Grise : barbe grise, bandana rouge noué, cache-œil, marinière."""
    a.enlever("BearHat")
    a.teindre((1, 0), 0x9a9a9a)                          # barbe grise
    a.deplacer("Body", (0, 0), (4, 0))                   # torse → chemise blanche
    a.peindre((4, 0), 0xf4f1e8, 0xb8b0a0)
    a.peindre((4, 1), 0xd92a2a, 0x8a1010)                # bandana rouge
    a.peindre((5, 2), 0x1a1a1a, 0x0a0a0a)                # cache-œil
    a.forme("sphere", (0, TY, 1.78), (0.58, 0.58, 0.55), (4, 1), couper_sous=1.84)
    a.forme("sphere", (0, TY + 0.55, 1.9), (0.13, 0.1, 0.1), (4, 1), segments=10)
    a.forme("cone", (0.12, TY + 0.66, 1.78), (0.08, 0.05, 0.14), (4, 1), rot=(0.4, 0, 0), segments=8)
    a.forme("cylindre", (-0.19, FACE - 0.005, 1.64), (0.11, 0.11, 0.02), (5, 2), rot=(math.pi / 2, 0, 0), segments=12)
    a.forme("tore", (0, TY, 1.72), (0.555, 0.555, 0.555), (5, 2), rot=(0, 0.35, 0), segments=28, epaisseur=0.03)


def soldat(a):
    """Sergent Patate : uniforme kaki, casque militaire, peintures de guerre."""
    a.enlever("Helmet", "HelmetVisor", "Cape")
    for case in ((3, 0), (2, 1), (3, 1)):
        a.teindre(case, 0x6a7a42)                        # armure → uniforme kaki
    a.teindre((7, 0), 0x4a5a30)
    a.teindre((0, 1), 0x3a4a24)
    a.teindre((7, 1), 0x3a3020)
    a.peindre((4, 2), 0x6a7e44, 0x3e4a26)                # casque
    a.peindre((5, 2), 0x2a3a1a, 0x1a2410)                # peintures de guerre
    a.forme("sphere", (0, TY, 1.82), (0.62, 0.62, 0.56), (4, 2), couper_sous=1.86)
    a.forme("cylindre", (0, TY, 1.87), (0.68, 0.68, 0.03), (4, 2), segments=24)
    for x in (-0.19, 0.19):
        a.forme("cube", (x, FACE - 0.005, 1.55), (0.07, 0.01, 0.018), (5, 2), lisse=False)


# id du costume (le même que dans costumes.js) → (perso KayKit de départ, fonction de costume)
COSTUMES = {
    "bonnet": ("Barbarian.glb", bucheron),
    "ninja": ("Rogue_Hooded.glb", ninja),
    "parka": ("Rogue.glb", exploratrice),
    "robot": ("Knight.glb", robot),
    "clown": ("Mage.glb", clown),
    "singe": ("Ranger.glb", singe),
    "pirate": ("Barbarian.glb", pirate),
    "soldat": ("Knight.glb", soldat),
}


# =====================================================================
#  Les animations (partagées)
# =====================================================================
def importer(chemin):
    avant = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(chemin))
    return [o for o in bpy.data.objects if o not in avant]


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
            for o in objets:
                if o is not arm:
                    bpy.data.objects.remove(o, do_unlink=True)   # on ne garde pas le mannequin
        else:
            for o in objets:
                bpy.data.objects.remove(o, do_unlink=True)
        for nom in noms:
            action = bpy.data.actions.get(nom)
            if action is None:
                raise SystemExit(f"Animation introuvable : {nom} dans {fichier}")
            action.use_fake_user = True   # pour qu'elle survive à la suppression du squelette importé
            action.name = "garde_" + nom  # pour qu'un import suivant ne crée pas « Idle_A.001 »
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
    for a in list(bpy.data.actions):
        if a not in gardees:
            bpy.data.actions.remove(a)
    bpy.ops.export_scene.gltf(
        filepath=str(sortie / "anims.glb"), export_format="GLB",
        export_animations=True, export_animation_mode="NLA_TRACKS",
        export_force_sampling=True, export_optimize_animation_size=True,
        export_def_bones=False, export_cameras=False, export_lights=False,
    )
    print(f"Exporté : anims.glb ({(sortie / 'anims.glb').stat().st_size // 1024} Ko, {len(gardees)} animations)")


# =====================================================================
#  Planche d'aperçu : tous les costumes côte à côte, en pose « immobile »
# =====================================================================
def planche(sortie, ids):
    commun.scene_vide()
    scene = bpy.context.scene
    importer(sortie / "anims.glb")
    pose = bpy.data.actions.get("Idle_A")
    for i, id_costume in enumerate(ids):
        objets = importer(sortie / f"{id_costume}.glb")
        arm = next(o for o in objets if o.type == "ARMATURE")
        arm.location.x = (i - (len(ids) - 1) / 2) * 1.6
        if pose:
            arm.animation_data_create()
            arm.animation_data.action = pose
            if hasattr(arm.animation_data, "action_slot") and len(pose.slots):
                arm.animation_data.action_slot = pose.slots[0]
    scene.frame_set(6)
    # Sol, lumière, caméra (vue de 3/4 avant, un peu en hauteur)
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
    sol = bpy.context.active_object
    sol.data.materials.append(commun.materiau("sol", (0.55, 0.8, 0.45), rugosite=1))
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(50), math.radians(10), math.radians(-30)))
    bpy.context.active_object.data.energy = 3.5
    monde = bpy.data.worlds.new("ciel"); scene.world = monde
    monde.use_nodes = True
    monde.node_tree.nodes["Background"].inputs["Color"].default_value = (0.55, 0.75, 1.0, 1)
    monde.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.8
    bpy.ops.object.camera_add(location=(0, -17, 5.2), rotation=(math.radians(79), 0, 0))
    cam = bpy.context.active_object
    cam.data.lens = 50
    scene.camera = cam
    scene.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE_NEXT"
    scene.render.resolution_x, scene.render.resolution_y = 2000, 620
    scene.view_settings.view_transform = "Standard"
    APERCUS.mkdir(exist_ok=True)
    scene.render.filepath = str(APERCUS / "persos.png")
    bpy.ops.render.render(write_still=True)
    print("Planche :", scene.render.filepath)


if __name__ == "__main__":
    sortie = commun.dossier_sortie() / "persos"
    sortie.mkdir(exist_ok=True)
    seulement = [a for a in sys.argv[sys.argv.index("--") + 1:] if not a.startswith("-") and a in COSTUMES] if "--" in sys.argv else []
    if not seulement:
        fabriquer_animations(sortie)
    for id_costume, (fichier, fabrication) in COSTUMES.items():
        if seulement and id_costume not in seulement:
            continue
        atelier = Atelier(fichier, id_costume)
        fabrication(atelier)
        atelier.exporter(sortie / f"{id_costume}.glb")
    planche(sortie, list(COSTUMES))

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


def exporter_glb(chemin, objets=None):
    """Exporte la scène (ou seulement `objets`) en .glb : modificateurs appliqués,
    couleurs de sommets incluses, pas de caméra ni lumière."""
    if objets is not None:
        bpy.ops.object.select_all(action="DESELECT")
        for o in objets:
            o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(chemin),
        export_format="GLB",
        export_apply=True,
        export_yup=True,
        use_selection=objets is not None,
        export_vertex_color="MATERIAL",
        export_cameras=False,
        export_lights=False,
    )
    tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons)
               for o in (objets or bpy.context.scene.objects) if o.type == "MESH")
    print(f"Exporté : {Path(chemin).name} ({Path(chemin).stat().st_size // 1024} Ko, {tris} triangles)")


# =====================================================================
#  Boîte à outils de modelage « cartoon soigné »
#  Chaque pièce est une forme simple, biseautée, coloriée par ses SOMMETS
#  (attribut « Couleur »). Toutes les pièces d'un modèle partagent donc UN
#  matériau (« Couleurs ») : un seul dessin dans le jeu. Seules les parties
#  spéciales (rareté, verre, or brillant, murs/toit recolorés par le jeu) ont
#  leur propre matériau.
# =====================================================================
import math
import bmesh

ATTRIBUT = "Couleur"


def hexa(h):
    """0xRRGGBB → (r, g, b) entre 0 et 1 (sRGB)."""
    return ((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255


def materiau_couleurs():
    """Le matériau commun : sa couleur vient des sommets (et donc de l'ombrage cuit)."""
    nom = "Couleurs"
    if nom in bpy.data.materials:
        return bpy.data.materials[nom]
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    arbre = m.node_tree
    bsdf = arbre.nodes["Principled BSDF"]
    attr = arbre.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = ATTRIBUT
    arbre.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.65
    return m


def materiau_special(nom, couleur=0xffffff, rugosite=0.5, metal=0.0, lueur=0.0, couleurs_sommets=True):
    """Un matériau à part (que le jeu peut recolorer). Il garde les couleurs de sommets
    (donc l'ombrage cuit) si `couleurs_sommets`, multipliées par `couleur`."""
    if nom in bpy.data.materials:
        return bpy.data.materials[nom]
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    arbre = m.node_tree
    bsdf = arbre.nodes["Principled BSDF"]
    c = (*srgb_vers_lineaire(hexa(couleur)), 1.0)
    if couleurs_sommets:
        attr = arbre.nodes.new("ShaderNodeVertexColor")
        attr.layer_name = ATTRIBUT
        mix = arbre.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs["Factor"].default_value = 1.0
        arbre.links.new(attr.outputs["Color"], mix.inputs["A"])
        mix.inputs["B"].default_value = c
        arbre.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = c
    bsdf.inputs["Roughness"].default_value = rugosite
    bsdf.inputs["Metallic"].default_value = metal
    if lueur:
        bsdf.inputs["Emission Color"].default_value = c
        bsdf.inputs["Emission Strength"].default_value = lueur
    return m


def piece(forme, pos=(0, 0, 0), taille=(1, 1, 1), couleur=0xffffff, rot=(0, 0, 0),
          biseau=0.0, segments=16, lisse=None, materiau=None, nom=None, profil=None):
    """Ajoute une forme simple et la renvoie.
    - taille = demi-dimensions (un cube de taille (1,1,1) fait 2 m de côté) ;
    - biseau = largeur des arêtes arrondies (en mètres) ;
    - lisse = ombrage lisse (par défaut : oui pour les formes rondes) ;
    - profil = pour un « cone », rayon du haut (0 = pointu, 0.5 = tronc de cône)."""
    if forme == "cube":
        bpy.ops.mesh.primitive_cube_add(size=2, location=pos)
    elif forme == "cylindre":
        bpy.ops.mesh.primitive_cylinder_add(vertices=segments, radius=1, depth=2, location=pos)
    elif forme == "cone":
        bpy.ops.mesh.primitive_cone_add(vertices=segments, radius1=1, radius2=profil or 0, depth=2, location=pos)
    elif forme == "sphere":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=max(4, segments // 2), radius=1, location=pos)
    elif forme == "ico":
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=segments, radius=1, location=pos)
    elif forme == "tore":
        bpy.ops.mesh.primitive_torus_add(major_segments=segments, minor_segments=8, major_radius=1,
                                         minor_radius=profil or 0.25, location=pos)
    o = bpy.context.active_object
    if nom:
        o.name = nom
    o.rotation_euler = rot
    o.scale = taille
    # Tout est « appliqué » : les sommets sont en coordonnées du monde, l'origine reste en (0, 0, 0)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if biseau:
        mod = o.modifiers.new("Biseau", "BEVEL")
        mod.width = biseau
        mod.segments = 2
        mod.limit_method = "ANGLE"
        mod.harden_normals = False
        bpy.ops.object.modifier_apply(modifier="Biseau")
    if lisse is None:
        lisse = forme in ("sphere", "ico", "tore", "cylindre", "cone") or biseau > 0
    if lisse:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    else:
        bpy.ops.object.shade_flat()
    colorier(o, couleur)
    o.data.materials.append(materiau or materiau_couleurs())
    return o


def colorier(o, couleur):
    """Donne la même couleur à tous les sommets de l'objet."""
    me = o.data
    attr = me.color_attributes.get(ATTRIBUT) or me.color_attributes.new(ATTRIBUT, "FLOAT_COLOR", "CORNER")
    c = (*srgb_vers_lineaire(hexa(couleur)), 1.0)
    for d in attr.data:
        d.color = c
    me.color_attributes.active_color = attr
    me.color_attributes.render_color_index = list(me.color_attributes).index(attr)


def degrader(o, bas, haut, zmin=None, zmax=None):
    """Colorie les sommets d'un dégradé vertical : `bas` en bas, `haut` en haut
    (ex. feuillage plus clair au sommet, comme éclairé par le soleil)."""
    me = o.data
    attr = me.color_attributes[ATTRIBUT]
    zs = [v.co.z for v in me.vertices]
    zmin = min(zs) if zmin is None else zmin
    zmax = max(zs) if zmax is None else zmax
    cb, ch = srgb_vers_lineaire(hexa(bas)), srgb_vers_lineaire(hexa(haut))
    for boucle, d in zip(me.loops, attr.data):
        t = (me.vertices[boucle.vertex_index].co.z - zmin) / max(1e-6, zmax - zmin)
        t = min(1, max(0, t))
        d.color = (*(cb[i] + (ch[i] - cb[i]) * t for i in range(3)), 1.0)


def poutre(a, b, epaisseur, couleur, materiau=None, biseau=0.02):
    """Une poutre (boîte allongée) qui va du point a au point b."""
    from mathutils import Vector
    a, b = Vector(a), Vector(b)
    milieu, axe = (a + b) / 2, (b - a)
    o = piece("cube", (0, 0, 0), (epaisseur, epaisseur, axe.length / 2), couleur, biseau=biseau, materiau=materiau)
    rot = axe.to_track_quat("Z", "Y").to_matrix().to_4x4()
    o.data.transform(rot)
    o.data.transform(__import__("mathutils").Matrix.Translation(milieu))
    o.data.update()
    return o


def bandes(o, z0, hauteur, n, claire, foncee):
    """Découpe l'objet en `n` bandes horizontales de couleurs alternées (tuiles, planches…)."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for k in range(1, n):
        z = z0 + k * hauteur / n
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1))
    bm.to_mesh(o.data)
    bm.free()
    me = o.data
    attr = me.color_attributes[ATTRIBUT]
    cc, cf = (*srgb_vers_lineaire(hexa(claire)), 1.0), (*srgb_vers_lineaire(hexa(foncee)), 1.0)
    for poly in me.polygons:
        k = int((poly.center.z - z0) / (hauteur / n))
        for i in poly.loop_indices:
            attr.data[i].color = cc if k % 2 == 0 else cf


def deformer(o, force=0.08, graine=1):
    """Bosselle un peu une forme (rochers, feuillages) pour qu'elle ait l'air faite à la main."""
    import random
    r = random.Random(graine)
    for v in o.data.vertices:
        n = v.normal
        k = 1 + (r.random() - 0.5) * 2 * force
        v.co = v.co * k
    o.data.update()


def fusionner(objets, nom):
    """Fusionne plusieurs pièces en un seul objet (un seul maillage)."""
    bpy.ops.object.select_all(action="DESELECT")
    for o in objets:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objets[0]
    bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = nom
    return o


def origine(o, point):
    """Déplace l'origine (le pivot) de l'objet au point donné, sans bouger la forme."""
    bpy.context.scene.cursor.location = point
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    bpy.context.scene.cursor.location = (0, 0, 0)


def cuire_ombrage(objets, force=0.6, distance=0.6, sol=True, echantillons=24):
    """« Cuit » l'occlusion ambiante dans les couleurs des sommets : les creux et le bas
    des objets deviennent plus sombres, ce qui donne du volume même sous une lumière plate.
    Calculé par Cycles une fois pour toutes (rien à calculer dans le jeu)."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = echantillons
    scene.cycles.device = "CPU"
    scene.world = scene.world or bpy.data.worlds.new("monde")
    scene.world.light_settings.distance = distance
    plan = None
    if sol:   # un sol provisoire, pour assombrir ce qui touche le sol
        bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -0.001))
        plan = bpy.context.active_object
    for o in objets:
        me = o.data
        couleur = me.color_attributes[ATTRIBUT]
        ao = me.color_attributes.new("AO", "FLOAT_COLOR", "CORNER")
        me.color_attributes.active_color = ao
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
        for c, a in zip(couleur.data, ao.data):
            k = 1 - force + force * a.color[0]
            c.color = (c.color[0] * k, c.color[1] * k, c.color[2] * k, 1.0)
        me.color_attributes.remove(me.color_attributes["AO"])
        me.color_attributes.active_color = me.color_attributes[ATTRIBUT]
    if plan:
        bpy.data.objects.remove(plan, do_unlink=True)


def planche(fichiers, chemin_png, colonnes=None, ecart=2.6, hauteur_cam=None, resolution=(2000, 800)):
    """Rend une image avec tous les .glb donnés côte à côte (vue de 3/4, lumière chaude)."""
    scene_vide()
    scene = bpy.context.scene
    objets_par_modele = []
    for f in fichiers:
        avant = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=str(f))
        nouveaux = [o for o in bpy.data.objects if o not in avant]
        racines = [o for o in nouveaux if o.parent is None]
        objets_par_modele.append((nouveaux, racines))
    # Disposition en grille, chaque modèle centré dans sa case selon sa taille
    n = len(fichiers)
    colonnes = colonnes or n
    largeurs = []
    for nouveaux, racines in objets_par_modele:
        xs = [ (o.matrix_world @ v.co).x for o in nouveaux if o.type == "MESH" for v in o.data.vertices ]
        largeurs.append((min(xs), max(xs)) if xs else (0, 0))
    # Chaque modèle est posé sur le sol (l'avion, par exemple, est centré à hauteur 0)
    for nouveaux, racines in objets_par_modele:
        zs = [(o.matrix_world @ v.co).z for o in nouveaux if o.type == "MESH" for v in o.data.vertices]
        if zs and min(zs) < 0:
            for r in racines:
                r.location.z -= min(zs)
    x = 0.0
    centres = []
    for i, ((nouveaux, racines), (mn, mx)) in enumerate(zip(objets_par_modele, largeurs)):
        dx = x - mn
        for r in racines:
            r.location.x += dx
        centres.append(x + (mx - mn) / 2)
        x += (mx - mn) + ecart
    total = x - ecart
    for nouveaux, racines in objets_par_modele:
        for r in racines:
            r.location.x -= total / 2
    bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, 0))
    sol = bpy.context.active_object
    sol.data.materials.append(materiau("sol_planche", (0.56, 0.78, 0.45), rugosite=1))
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(48), math.radians(12), math.radians(-35)))
    soleil = bpy.context.active_object.data
    soleil.energy = 3.2
    soleil.color = (1.0, 0.92, 0.8)
    monde = bpy.data.worlds.new("ciel")
    scene.world = monde
    monde.use_nodes = True
    monde.node_tree.nodes["Background"].inputs["Color"].default_value = (0.6, 0.78, 1.0, 1)
    monde.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.9
    # Couleurs d'exemple pour les matériaux que le jeu recolore (murs, toits, rareté)
    exemples = {"Murs": 0xfff0d6, "Toit": 0xe0523a, "Rarete": 0xffb21f}
    for mat in bpy.data.materials:
        base = mat.name.split(".")[0]
        if base in exemples and mat.use_nodes:
            c = (*srgb_vers_lineaire(hexa(exemples[base])), 1.0)
            arbre = mat.node_tree
            bsdf = next(n for n in arbre.nodes if n.type == "BSDF_PRINCIPLED")
            entree = bsdf.inputs["Base Color"]
            mix = arbre.nodes.new("ShaderNodeMix")          # couleurs des sommets × couleur d'exemple
            mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
            mix.inputs["Factor"].default_value = 1.0
            mix.inputs["B"].default_value = c
            if entree.is_linked:
                arbre.links.new(entree.links[0].from_socket, mix.inputs["A"])
            else:
                mix.inputs["A"].default_value = entree.default_value
            arbre.links.new(mix.outputs["Result"], entree)
            if base == "Rarete":
                bsdf.inputs["Emission Color"].default_value = c
    # Caméra : vue de 3/4 avant, un peu en hauteur, qui vise le centre de tous les modèles
    pts = [o.matrix_world @ v.co for o in bpy.data.objects if o.type == "MESH" and o is not sol for v in o.data.vertices]
    mn = [min(p[i] for p in pts) for i in range(3)]
    mx = [max(p[i] for p in pts) for i in range(3)]
    centre = [(mn[i] + mx[i]) / 2 for i in range(3)]
    largeur, hauteur = mx[0] - mn[0], mx[2] - mn[2]
    elevation = math.radians(22)
    rapport = resolution[0] / resolution[1]
    demi_champ = math.atan(18 / 40)                         # objectif 40 mm, capteur 36 mm
    dist = max(largeur / 2 / math.tan(demi_champ), hauteur * rapport / 2 / math.tan(demi_champ)) * 1.12 + (mx[1] - mn[1]) / 2
    bpy.ops.object.camera_add(location=(centre[0], centre[1] - dist * math.cos(elevation), centre[2] + dist * math.sin(elevation)),
                              rotation=(math.pi / 2 - elevation, 0, 0))
    cam = bpy.context.active_object
    cam.data.lens = 40
    cam.data.clip_end = 1000
    scene.camera = cam
    moteurs = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
    scene.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in moteurs else "BLENDER_EEVEE_NEXT"
    scene.render.resolution_x, scene.render.resolution_y = resolution
    scene.view_settings.view_transform = "Standard"
    Path(chemin_png).parent.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(chemin_png)
    bpy.ops.render.render(write_still=True)
    print("Planche :", chemin_png)

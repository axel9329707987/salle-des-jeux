# -*- coding: utf-8 -*-
"""
Maisons : un .glb par taille dans <sortie>/maisons/ (maison_9x9, maison_11x9, maison_13x8).

Chaque fichier contient deux objets :
  - « Maison » : murs, portes, fenêtres, plancher, porches, décor (tonneaux, caisses) ;
  - « Toit »   : le toit et la cheminée (le jeu le rend transparent quand on entre).

Tout est aligné EXACTEMENT sur les collisions de monde.js (construireMaison) :
  - largeur w le long de x, profondeur d le long de y Blender (= z du jeu) ;
  - murs de 0,45 m d'épaisseur centrés sur le bord, 3,2 m de haut ;
  - deux portes de 2,8 m, au milieu des deux murs le long de x (côtés -y et +y) ;
    le jeu tourne la maison d'un quart de tour pour mettre les portes sur les autres côtés ;
  - une fenêtre au milieu de chacun des deux autres murs, à 1,8 m de haut.
Matériaux « Murs » et « Toit » blancs : le jeu leur donne une couleur différente par maison.

Lancement :
  blender --background --factory-startup --python outils/blender/maisons.py -- --sortie jeux/boum-island/modeles/
"""
import sys
import math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import bpy
import commun
from commun import piece, fusionner, degrader, poutre, bandes

EP, H, PORTE = 0.45, 3.2, 2.8
BOIS, BOIS_FONCE, PIERRE = 0x8a5a32, 0x5e3a1e, 0x8a8178
ENDUIT = 0xfdf8ee


def murs_mat():
    return commun.materiau_special("Murs", 0xffffff, rugosite=0.85)


def toit_mat():
    return commun.materiau_special("Toit", 0xffffff, rugosite=0.7)


def verre():
    return commun.materiau_special("Vitre", 0x7cc4ff, rugosite=0.1, lueur=0.35, couleurs_sommets=False)


def tonneau(x, y):
    p = [piece("cylindre", (x, y, 0.45), (0.33, 0.33, 0.45), 0x9a6232, segments=12, biseau=0.04)]
    for z in (0.18, 0.72):
        p.append(piece("cylindre", (x, y, z), (0.345, 0.345, 0.04), 0x4a4e58, segments=12))
    p.append(piece("cylindre", (x, y, 0.91), (0.27, 0.27, 0.02), 0x7a4a22, segments=12))
    return p


def caisse(x, y, taille=0.35, angle=0.0):
    p = [piece("cube", (x, y, taille), (taille, taille, taille), 0xb8834a, rot=(0, 0, angle), biseau=0.04)]
    p.append(piece("cube", (x, y, taille), (taille * 1.02, taille * 0.18, taille * 1.02), 0x8a5a2a, rot=(0, 0, angle), biseau=0.02))
    return p


def maison(w, d, nom):
    murs, deco = [], []
    mm = murs_mat()
    x1, x2, y1, y2 = -w / 2, w / 2, -d / 2, d / 2

    def mur(ax, ay, bx, by):
        cx, cy = (ax + bx) / 2, (ay + by) / 2
        lx, ly = abs(bx - ax) / 2, abs(by - ay) / 2
        murs.append(piece("cube", (cx, cy, H / 2), (lx, ly, H / 2), ENDUIT, biseau=0.05, materiau=mm))
        deco.append(piece("cube", (cx, cy, 0.25), (lx + 0.04, ly + 0.04, 0.25), PIERRE, biseau=0.04))   # soubassement en pierre
        deco.append(piece("cube", (cx, cy, H - 0.1), (lx + 0.05, ly + 0.05, 0.12), BOIS_FONCE, biseau=0.03))  # poutre du haut

    # Murs avec porte (le long de x, côtés -y et +y) : deux morceaux autour de l'ouverture
    for y in (y1, y2):
        mur(x1 - EP / 2, y - EP / 2, -PORTE / 2, y + EP / 2)
        mur(PORTE / 2, y - EP / 2, x2 + EP / 2, y + EP / 2)
        # Linteau au-dessus de la porte (au-dessus de 2,8 m : on passe dessous)
        deco.append(piece("cube", (0, y, 3.0), (PORTE / 2 + 0.1, EP / 2 + 0.06, 0.2), BOIS_FONCE, biseau=0.03))
        for sx in (-1, 1):   # montants de la porte
            deco.append(piece("cube", (sx * (PORTE / 2 + 0.06), y, 1.45), (0.1, EP / 2 + 0.06, 1.45), BOIS, biseau=0.025))
        # Porche : une marche et un petit auvent
        dehors = -1 if y < 0 else 1
        deco.append(piece("cube", (0, y + dehors * 0.65, 0.06), (1.7, 0.45, 0.06), PIERRE, biseau=0.03))
        deco.append(piece("cube", (0, y + dehors * 0.6, 3.35), (1.9, 0.7, 0.05), 0xc0392b, rot=(dehors * 0.25, 0, 0), biseau=0.03))
        for sx in (-1, 1):
            deco.append(piece("cylindre", (sx * 1.75, y + dehors * 1.05, 1.62), (0.07, 0.07, 1.62), BOIS, segments=8))
    # Murs pleins (le long de y, côtés -x et +x), avec une fenêtre au milieu
    for x in (x1, x2):
        mur(x - EP / 2, y1, x + EP / 2, y2)
        dehors = -1 if x < 0 else 1
        fx = x + dehors * (EP / 2 + 0.03)
        deco.append(piece("cube", (fx, 0, 1.8), (0.06, 0.8, 0.62), 0xffffff, biseau=0.03))                 # cadre
        deco.append(piece("cube", (fx + dehors * 0.03, 0, 1.8), (0.04, 0.66, 0.48), 0x7cc4ff, materiau=verre()))
        deco.append(piece("cube", (fx + dehors * 0.07, 0, 1.8), (0.03, 0.04, 0.48), 0xffffff))             # croisillon
        deco.append(piece("cube", (fx + dehors * 0.07, 0, 1.8), (0.03, 0.66, 0.035), 0xffffff))
        for sy in (-1, 1):   # volets
            deco.append(piece("cube", (fx + dehors * 0.02, sy * 1.05, 1.8), (0.04, 0.28, 0.62), 0x2f7fc0, biseau=0.025))
        deco.append(piece("cube", (fx + dehors * 0.18, 0, 1.12), (0.16, 0.72, 0.1), BOIS, biseau=0.025))   # jardinière
        for i in range(5):
            deco.append(piece("ico", (fx + dehors * 0.2, -0.55 + i * 0.275, 1.27), (0.13, 0.13, 0.11),
                              (0xff6fa8, 0xffd23f, 0xff6fa8, 0xffffff, 0xffd23f)[i], segments=1))
    # Poteaux d'angle en bois
    for x in (x1, x2):
        for y in (y1, y2):
            deco.append(piece("cube", (x, y, H / 2), (EP / 2 + 0.08, EP / 2 + 0.08, H / 2 + 0.02), BOIS_FONCE, biseau=0.04))
    # Plancher en lattes
    n = int(w / 0.7)
    for i in range(n):
        x = x1 + (i + 0.5) * w / n
        deco.append(piece("cube", (x, 0, 0.03), (w / n / 2 - 0.01, d / 2 - 0.05, 0.03), (0xb07a45, 0xa36e3c)[i % 2]))
    # Décor dehors, collé aux murs pleins : tonneaux et caisses
    deco += tonneau(x2 + 0.75, d / 2 - 0.9)
    deco += caisse(x1 - 0.7, -d / 2 + 1.0, 0.35, 0.2) + caisse(x1 - 0.65, -d / 2 + 1.9, 0.27, -0.3)
    corps = fusionner(murs + deco, "Maison")

    # ----- Le toit (pyramide qui déborde de 0,7 m) + bordure + cheminée -----
    tm = toit_mat()
    t = []
    rx, ry = (w + 1.4) / math.sqrt(2), (d + 1.4) / math.sqrt(2)
    pyr = piece("cone", (0, 0, H + 1.2), (1, 1, 1.2), 0xffffff, rot=(0, 0, math.pi / 4), segments=4, materiau=tm, lisse=False)
    pyr.scale = (rx, ry, 1); bpy.ops.object.transform_apply(scale=True)
    bandes(pyr, H, 2.4, 8, 0xffffff, 0xd0d0d0)          # rangées de tuiles (le jeu donne la couleur)
    t.append(pyr)
    # Arêtes du toit en bois foncé, du coin jusqu'au sommet
    for sx in (-1, 1):
        for sy in (-1, 1):
            t.append(poutre((sx * (w + 1.4) / 2, sy * (d + 1.4) / 2, H + 0.08), (0, 0, H + 2.45), 0.11, 0x6a4a3a))
    t.append(piece("cube", (0, 0, H + 0.05), ((w + 1.5) / 2, (d + 1.5) / 2, 0.08), 0x9a9a9a, biseau=0.03, materiau=tm))  # bordure
    t.append(piece("cube", (w * 0.22, d * 0.15, H + 1.9), (0.42, 0.42, 0.85), PIERRE, biseau=0.05))           # cheminée
    t.append(piece("cube", (w * 0.22, d * 0.15, H + 2.78), (0.5, 0.5, 0.08), 0x6a625a, biseau=0.03))
    toit = fusionner(t, "Toit")
    commun.cuire_ombrage([corps, toit], force=0.5, distance=1.0)
    return [corps, toit]


MAISONS = {
    "maison_9x9": (9, 9),
    "maison_11x9": (11, 9),
    "maison_13x8": (13, 8),
}

if __name__ == "__main__":
    sortie = commun.dossier_sortie() / "maisons"
    sortie.mkdir(exist_ok=True)
    for nom, (w, d) in MAISONS.items():
        commun.scene_vide()
        commun.exporter_glb(sortie / f"{nom}.glb", maison(w, d, nom))

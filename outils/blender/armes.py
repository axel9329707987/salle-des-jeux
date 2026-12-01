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


X = (0, math.pi / 2, 0)          # rotation qui couche un cylindre le long de x


def finir(nom, p, bande=None):
    """Fusionne les pièces, cuit l'ombrage, puis ajoute la bande de rareté (pos, demi-tailles)."""
    corps = fusionner(p, "Arme")
    commun.cuire_ombrage([corps], force=0.5, distance=0.15, sol=False)
    if not bande:
        corps.name = nom
        return corps
    b = piece("cube", bande[0], bande[1], 0xffffff, biseau=0.006, materiau=rarete(), nom="Rarete")
    return fusionner([corps, b], nom)


def poele():
    """La poêle à frire (arme de départ) : manche en bois, poêle en fonte, un œuf au plat dedans.
    Comme l'ancienne : le fond de la poêle est tourné vers l'avant (c'est lui qui tape)."""
    p = []
    p.append(piece("cylindre", (0.17, 0, 0), (0.035, 0.035, 0.22), 0x6e3c1a, rot=X, segments=10, biseau=0.01))   # manche
    p.append(piece("cylindre", (-0.04, 0, 0), (0.042, 0.042, 0.05), 0x2c2c30, rot=X, segments=10, biseau=0.01))  # embout
    p.append(piece("cylindre", (0.41, 0, 0.02), (0.03, 0.03, 0.05), 0x3c3c42, rot=X, segments=8))                # attache
    angle = -math.radians(75)                       # disque presque debout, fond vers +x
    n = (math.sin(angle), 0, math.cos(angle))       # axe du disque (vers l'intérieur de la poêle)
    c = (0.6, 0, 0.16)
    p.append(piece("cylindre", c, (0.3, 0.3, 0.035), 0x2c2c30, rot=(0, angle, 0), segments=24, biseau=0.015))
    p.append(piece("tore", tuple(c[i] + n[i] * 0.03 for i in range(3)), (0.29, 0.29, 0.29), 0x3c3c42, rot=(0, angle, 0), segments=24, profil=0.13))
    p.append(piece("cylindre", tuple(c[i] + n[i] * 0.045 for i in range(3)), (0.15, 0.13, 0.012), 0xffffff, rot=(0, angle, 0), segments=16))   # blanc d'œuf
    p.append(piece("sphere", tuple(c[i] + n[i] * 0.06 for i in range(3)), (0.055, 0.055, 0.03), 0xffc21a, rot=(0, angle, 0), segments=12))  # jaune
    return finir("poele", p)


def pistolet():
    """Pistolet trapu : culasse noire, carcasse grise, poignée inclinée."""
    p = []
    p.append(piece("cube", (0.16, 0, 0.075), (0.2, 0.045, 0.05), NOIR, biseau=0.02))            # culasse
    for i in range(4):                                                                        # stries de la culasse
        p.append(piece("cube", (0.0 + i * 0.03, 0, 0.12), (0.008, 0.047, 0.01), GRIS))
    p.append(piece("cube", (0.13, 0, 0.0), (0.16, 0.04, 0.035), GRIS, biseau=0.015))            # carcasse
    p.append(piece("cube", (-0.01, 0, -0.1), (0.05, 0.038, 0.11), NOIR, rot=(0, 0.25, 0), biseau=0.02))  # poignée
    p.append(piece("cube", (0.08, 0, -0.05), (0.05, 0.012, 0.006), GRIS, biseau=0.003))         # pontet
    p.append(piece("cylindre", (0.38, 0, 0.075), (0.022, 0.022, 0.03), METAL, rot=X, segments=10))
    p.append(piece("cube", (0.33, 0, 0.13), (0.012, 0.012, 0.01), 0xff4040))                    # guidon rouge
    return finir("pistolet", p, ((0.2, 0, 0.035), (0.07, 0.048, 0.014)))


def pompe():
    """Fusil à pompe : long canon, pompe en bois, crosse en bois."""
    p = []
    p.append(piece("cylindre", (0.4, 0, 0.07), (0.045, 0.045, 0.38), NOIR, rot=X, segments=12))   # canon
    p.append(piece("cylindre", (0.33, 0, -0.01), (0.035, 0.035, 0.28), GRIS, rot=X, segments=10)) # magasin
    p.append(piece("cube", (0.38, 0, -0.01), (0.13, 0.05, 0.05), BOIS, biseau=0.02))             # pompe
    for i in range(3):
        p.append(piece("cube", (0.3 + i * 0.07, 0, 0.04), (0.012, 0.052, 0.01), BOIS2))
    p.append(piece("cube", (0.0, 0, 0.04), (0.14, 0.05, 0.07), GRIS, biseau=0.02))              # boîtier
    p.append(piece("cube", (-0.07, 0, -0.08), (0.04, 0.035, 0.08), BOIS2, rot=(0, 0.35, 0), biseau=0.015))   # poignée
    p.append(piece("cube", (-0.33, 0, -0.03), (0.2, 0.042, 0.06), BOIS, rot=(0, 0.14, 0), biseau=0.02))      # crosse
    p.append(piece("cube", (-0.52, 0, -0.06), (0.025, 0.045, 0.085), 0x2a1a10, rot=(0, 0.14, 0), biseau=0.012))
    p.append(piece("sphere", (0.76, 0, 0.12), (0.015, 0.015, 0.015), 0xffd23f, segments=8))      # guidon
    return finir("pompe", p, ((0.0, 0, 0.115), (0.065, 0.053, 0.012)))


def sniper():
    """Sniper : très long canon, grosse lunette à verre lumineux, bipied replié."""
    verre = commun.materiau_special("Verre", 0x8fe0ff, rugosite=0.1, lueur=0.8, couleurs_sommets=False)
    p = []
    p.append(piece("cylindre", (0.68, 0, 0.05), (0.026, 0.022, 0.43), NOIR, rot=X, segments=12))  # canon
    p.append(piece("cylindre", (1.12, 0, 0.05), (0.04, 0.04, 0.045), NOIR, rot=X, segments=12, biseau=0.01))  # frein de bouche
    p.append(piece("cube", (0.06, 0, 0.03), (0.26, 0.048, 0.06), 0x3a3f4a, biseau=0.02))          # boîtier
    p.append(piece("cube", (-0.4, 0, 0.0), (0.22, 0.04, 0.065), 0x5a4632, rot=(0, 0.06, 0), biseau=0.02))  # crosse
    p.append(piece("cube", (-0.42, 0, 0.07), (0.12, 0.042, 0.02), 0x4a3828, biseau=0.01))         # appui-joue
    p.append(piece("cube", (-0.08, 0, -0.09), (0.032, 0.034, 0.075), NOIR, rot=(0, 0.35, 0), biseau=0.012))
    p.append(piece("cylindre", (0.06, 0, 0.16), (0.048, 0.048, 0.18), NOIR, rot=X, segments=14, biseau=0.01))  # lunette
    p.append(piece("cylindre", (0.26, 0, 0.16), (0.062, 0.062, 0.035), NOIR, rot=X, segments=14, biseau=0.01))
    p.append(piece("cylindre", (0.297, 0, 0.16), (0.048, 0.048, 0.004), 0x5fd0ff, rot=X, segments=14, materiau=verre))
    for x in (0.0, 0.12):
        p.append(piece("cube", (x, 0, 0.11), (0.015, 0.03, 0.03), GRIS))
    p.append(piece("sphere", (0.0, 0.065, 0.06), (0.028, 0.028, 0.028), METAL, segments=10))      # levier
    for s in (-1, 1):                                                                          # bipied replié
        p.append(piece("cylindre", (0.6, s * 0.03, 0.0), (0.009, 0.009, 0.14), GRIS, rot=X, segments=6))
    return finir("sniper", p, ((0.12, 0, -0.035), (0.09, 0.05, 0.012)))


def bazooka():
    """Bazooka à confettis : gros tube rose, anneaux colorés, pavillon jaune, roquette-bonbon."""
    p = []
    p.append(piece("cylindre", (0.25, 0, 0.12), (0.12, 0.12, 0.52), 0xff4fd8, rot=X, segments=18))  # tube
    p.append(piece("cone", (0.84, 0, 0.12), (0.17, 0.17, 0.08), 0xffd23f, rot=(0, -math.pi / 2, 0), segments=18, profil=0.72))  # pavillon avant
    p.append(piece("cone", (-0.32, 0, 0.12), (0.15, 0.15, 0.06), 0xffd23f, rot=X, segments=18, profil=0.8))
    for x, c in ((0.08, 0x39ff88), (0.32, 0x5ab4ff), (0.56, 0xff8a3a)):
        p.append(piece("cylindre", (x, 0, 0.12), (0.127, 0.127, 0.03), c, rot=X, segments=18))
    p.append(piece("sphere", (0.9, 0, 0.12), (0.06, 0.09, 0.09), 0xff3a6a, segments=12))         # bout de la roquette
    for x in (0.0, 0.3):
        p.append(piece("cube", (x, 0, -0.04), (0.035, 0.035, 0.08), NOIR, rot=(0, 0.3, 0), biseau=0.012))  # poignées
    p.append(piece("cube", (0.2, 0, 0.27), (0.04, 0.02, 0.045), NOIR, biseau=0.01))              # viseur
    for i, c in enumerate((0xffd23f, 0x39ff88, 0x5ab4ff, 0xff8a3a)):                            # petits confettis collés
        a = i * 1.7
        p.append(piece("cube", (0.1 + i * 0.13, math.cos(a) * 0.12, 0.12 + math.sin(a) * 0.12), (0.018, 0.018, 0.006), c, rot=(a, 0.4, a)))
    return finir("bazooka", p, ((0.44, 0, 0.12), (0.03, 0.135, 0.135)))


ARMES = {
    "poele": poele,
    "pistolet": pistolet,
    "pompe": pompe,
    "assaut": assaut,
    "sniper": sniper,
    "bazooka": bazooka,
}

if __name__ == "__main__":
    sortie = commun.dossier_sortie() / "armes"
    sortie.mkdir(exist_ok=True)
    for nom, fabrication in ARMES.items():
        commun.scene_vide()
        obj = fabrication()
        commun.exporter_glb(sortie / f"{nom}.glb", [obj])

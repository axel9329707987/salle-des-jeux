"""
Prépare les données du jeu « Plein Ciel » (jeux/plein-ciel/donnees.js).

Ce script tourne UNE fois sur ton PC (pas sur le site) :
  1. il télécharge le début de la base de vecteurs de mots fastText (Meta, licence CC BY-SA 3.0),
     où chaque mot est représenté par 300 nombres qui décrivent son "sens" ;
  2. il garde les vrais mots français (vérifiés avec le dictionnaire Lexique 3.83, lexique.org,
     à télécharger dans donnees-brutes/lexique/) + les mots absents du dictionnaire mais très
     courants (youtube, wifi…) ;
  3. pour chaque mot secret, il calcule les mots les plus proches (classement) ;
  4. il écrit tout dans un petit fichier JavaScript utilisé par le jeu.

Lancer (depuis le dossier du projet) :  py -P outils/preparer_mots.py
(il faut numpy :  py -m pip install --user numpy)
"""

import base64
import gzip
import io
import json
import re
import sys
import urllib.request
from pathlib import Path

import numpy as np

URL = "https://dl.fbaipublicfiles.com/fasttext/vectors-crawl/cc.fr.300.vec.gz"
LIGNES_A_LIRE = 300000     # la base est triée par fréquence : on lit seulement le début
NB_MOTS = 60000            # mots gardés au maximum (doit rester < 65 535)
TRES_COURANT = 40000       # un mot absent du dictionnaire est gardé seulement s'il est dans les 40 000 premiers
NB_VOISINS = 2000          # pour chaque mot secret, les N mots les plus proches font vraiment décoller l'avion
NB_REDUITS = 20000         # mots courants dont on garde un "sens compressé" (petits décollages)
DIMS_REDUITES = 64         # taille du sens compressé (64 nombres au lieu de 300)
SEUIL_VAGUE = 80           # un mot plus proche que 80 % des mots fait un petit décollage

RACINE = Path(__file__).resolve().parent.parent
BRUT = RACINE / "donnees-brutes"           # fichiers téléchargés (jamais publiés, voir .gitignore)
LEXIQUE = BRUT / "lexique" / "Lexique383" / "Lexique383.tsv"  # dictionnaire Lexique 3.83 (lexique.org, CC BY-SA)
SORTIE = RACINE / "jeux" / "plein-ciel" / "donnees.js"

# Mots à deviner : des noms communs assez connus et variés.
SECRETS = """
chat chien cheval oiseau poisson lion tigre loup renard ours lapin souris serpent requin baleine dauphin
abeille papillon araignée tortue grenouille vache cochon mouton poule canard éléphant girafe singe
pomme banane fraise orange citron cerise tomate carotte pain fromage chocolat gâteau pizza soupe café
thé lait vin sucre sel riz miel beurre œuf glace bonbon
maison château école hôpital église cuisine jardin forêt montagne plage désert île rivière lac océan
mer ville village pont route tunnel gare aéroport port prison musée bibliothèque magasin marché
voiture avion bateau train vélo moto camion fusée hélicoptère métro bus
soleil lune étoile planète nuage pluie neige orage vent tempête arc-en-ciel volcan
feu eau terre glace fleur arbre herbe feuille rose
livre stylo crayon cahier ordinateur téléphone télévision radio musique guitare piano tambour
chanson danse film photo peinture théâtre cirque
football tennis basket natation course ski boxe sport
médecin professeur pompier policier soldat roi reine prince princesse pirate sorcier fantôme dragon
robot magicien chevalier ninja astronaute clown boulanger
amour peur colère joie tristesse rêve cauchemar secret mensonge vérité guerre paix liberté
argent trésor or diamant couronne épée bouclier clé porte fenêtre miroir lampe bougie horloge
chaussure chapeau manteau robe pantalon lunettes sac parapluie
lit table chaise canapé baignoire douche
noël anniversaire vacances voyage fête cadeau hiver été printemps automne nuit matin
cœur main tête œil bouche nez dent cheveu sang squelette
école examen devoir récréation
""".split()


def nettoyer(mot):
    return mot.strip().lower()


MOT_VALIDE = re.compile(r"^[a-zàâäçéèêëîïôöùûüÿœæ]+(-[a-zàâäçéèêëîïôöùûüÿœæ]+)*$")


def charger_dictionnaire():
    """Tous les mots du dictionnaire Lexique (en minuscules)."""
    mots = set()
    with LEXIQUE.open(encoding="utf-8") as f:
        f.readline()  # en-tête
        for ligne in f:
            mots.add(ligne.split("\t", 1)[0].lower())
    return mots


def charger_vecteurs():
    BRUT.mkdir(exist_ok=True)
    cache_mots, cache_vec = BRUT / "mots_v2.json", BRUT / "vecteurs_v2.npy"
    if cache_mots.exists() and cache_vec.exists():
        print("Vecteurs déjà téléchargés, on les réutilise.")
        return json.loads(cache_mots.read_text("utf-8")), np.load(cache_vec)

    dictionnaire = charger_dictionnaire()
    print(f"Dictionnaire : {len(dictionnaire)} mots")
    print(f"Téléchargement du début de {URL} (peut prendre plusieurs minutes) …")
    mots, vecteurs, deja = [], [], set()
    with urllib.request.urlopen(URL) as reponse:
        texte = io.TextIOWrapper(gzip.GzipFile(fileobj=reponse), encoding="utf-8", errors="ignore")
        texte.readline()  # 1re ligne = "nombre_de_mots dimension"
        for i, ligne in enumerate(texte):
            if i >= LIGNES_A_LIRE or len(mots) >= NB_MOTS:
                break
            if i % 25000 == 0:
                print(f"  {i} lignes lues, {len(mots)} mots gardés")
            espace = ligne.find(" ")
            mot = ligne[:espace].lower()  # "Satan" → "satan" ; la forme la plus fréquente arrive en premier
            if mot in deja or not MOT_VALIDE.match(mot) or len(mot) < 2 or len(mot) > 22:
                continue
            # Vrai mot français, OU mot absent du dictionnaire mais très courant (youtube, wifi…)
            if mot not in dictionnaire and i >= TRES_COURANT:
                continue
            morceaux = ligne.rstrip().split(" ")
            if len(morceaux) != 301:
                continue
            deja.add(mot)
            mots.append(mot)
            vecteurs.append(np.asarray(morceaux[1:], dtype=np.float32))
    v = np.vstack(vecteurs)
    json.dump(mots, cache_mots.open("w", encoding="utf-8"), ensure_ascii=False)
    np.save(cache_vec, v)
    return mots, v


def main():
    sys.stdout.reconfigure(encoding="utf-8")  # pour afficher les accents dans la console Windows
    mots, v = charger_vecteurs()
    print(f"{len(mots)} mots valides disponibles")
    mots, v = mots[:NB_MOTS], v[:NB_MOTS]
    v = v / np.linalg.norm(v, axis=1, keepdims=True)  # pour que produit scalaire = similarité
    index = {m: i for i, m in enumerate(mots)}

    secrets, absents = [], []
    for s in dict.fromkeys(nettoyer(m) for m in SECRETS):  # sans doublons, dans l'ordre
        (secrets if s in index else absents).append(s)
    if absents:
        print("Mots secrets absents du dictionnaire (ignorés) :", ", ".join(absents))

    voisins = np.zeros((len(secrets), NB_VOISINS), dtype=np.uint16)
    for k, s in enumerate(secrets):
        sims = v @ v[index[s]]
        sims[index[s]] = -2  # on exclut le mot lui-même
        top = np.argpartition(-sims, NB_VOISINS)[:NB_VOISINS]
        voisins[k] = top[np.argsort(-sims[top])]
        if k < 3:
            print(f"  {s} → " + ", ".join(mots[j] for j in voisins[k][:12]))

    # ----- "Sens" compressé des mots les plus courants -----
    # Pour les mots hors des 2 000 plus proches (ex. "nature" pour "chat"), le jeu calcule lui-même
    # une proximité approximative. On réduit chaque mot de 300 à 64 nombres (méthode "ACP"),
    # puis on arrondit chaque nombre entre -127 et 127 (1 octet) pour que le fichier reste léger.
    base = v[:8000]
    _, _, axes = np.linalg.svd(base - base.mean(0), full_matrices=False)
    axes = axes[:DIMS_REDUITES]

    def reduire(m):
        r = m @ axes.T
        r = r / np.linalg.norm(r, axis=-1, keepdims=True)
        return np.round(r * 127).astype(np.int8)

    reduits = reduire(v[:NB_REDUITS])
    approx = reduits.astype(np.float32) / 127
    seuils = []  # par secret : [proximité "vaguement lié" (80e centile), proximité du 2000e voisin]
    for k, s in enumerate(secrets):
        vs = reduire(v[index[s]]).astype(np.float32) / 127
        sims = approx @ vs
        dernier = reduire(v[voisins[k][-1]]).astype(np.float32) / 127
        # haut de l'échelle des petits décollages : le 2000e voisin, ou le 97e centile s'il est plus haut
        haut = max(float(dernier @ vs), float(np.percentile(sims, 97)))
        seuils.append([round(float(np.percentile(sims, SEUIL_VAGUE)), 4), round(haut, 4)])
    print(f"Sens compressé : {NB_REDUITS} mots × {DIMS_REDUITES} nombres")

    donnees = {
        "source": "fastText cc.fr.300 (Meta) — CC BY-SA 3.0 ; filtrage avec Lexique 3.83 (lexique.org) — CC BY-SA 4.0",
        "mots": "\n".join(mots),
        "secrets": [index[s] for s in secrets],
        "nbVoisins": NB_VOISINS,
        "voisins": base64.b64encode(voisins.astype("<u2").tobytes()).decode("ascii"),
        "nbReduits": NB_REDUITS,
        "dims": DIMS_REDUITES,
        "reduits": base64.b64encode(reduits.tobytes()).decode("ascii"),
        "seuils": seuils,
    }
    SORTIE.parent.mkdir(parents=True, exist_ok=True)
    SORTIE.write_text(
        "// Fichier GÉNÉRÉ par outils/preparer_mots.py — ne pas modifier à la main.\n"
        "// Données de mots : fastText cc.fr.300 par Meta (CC BY-SA 3.0),\n"
        "// filtrées avec le dictionnaire Lexique 3.83 de lexique.org (CC BY-SA 4.0).\n"
        "const DONNEES_MOTS = " + json.dumps(donnees, ensure_ascii=False) + ";\n",
        encoding="utf-8",
    )
    print(f"OK : {len(mots)} mots, {len(secrets)} mots secrets → {SORTIE} "
          f"({SORTIE.stat().st_size / 1e6:.1f} Mo)")


if __name__ == "__main__":
    main()

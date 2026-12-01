# -*- coding: utf-8 -*-
"""
Convertit les « addons » de Three.js (fichiers modules ES de examples/jsm)
en UN seul script classique qui range tout dans la variable globale THREE.

Pourquoi : depuis Three.js r148, le chargeur de modèles (GLTFLoader), le
clonage des persos animés (SkeletonUtils) et les effets d'image n'existent
plus qu'en modules. Nos jeux chargent Three.js en script classique
(three.min.js, variable THREE) et n'ont pas d'outil de build. Ce script fait
donc ce que Three.js faisait lui-même avant : il remplace
  « import { A, B } from 'three' »   par   « const { A, B } = THREE; »
  « export { X } »                    par   « THREE.X = X; »
et entoure chaque fichier d'une fonction pour que ses variables internes
ne débordent pas.

Les utilitaires (BufferGeometryUtils, SkeletonUtils) sont rangés dans un
sous-objet (THREE.SkeletonUtils.clone…) pour ne pas écraser des noms de THREE.

Utilisation (relançable) :
  py -I outils/convertir-addons-three.py <dossier jsm téléchargé> plateforme/lib/three-addons.js

Le dossier source doit contenir les fichiers de
https://cdn.jsdelivr.net/npm/three@0.149.0/examples/jsm/ (MÊME version que three.min.js).
"""
import re
import sys
from pathlib import Path

# Ordre d'inclusion : un fichier doit venir APRÈS ceux dont il dépend.
FICHIERS = [
    "utils/BufferGeometryUtils.js",
    "utils/SkeletonUtils.js",
    "loaders/GLTFLoader.js",
    "math/SimplexNoise.js",
    "shaders/CopyShader.js",
    "shaders/GammaCorrectionShader.js",
    "shaders/LuminosityHighPassShader.js",
    "shaders/SSAOShader.js",
    "postprocessing/Pass.js",
    "postprocessing/MaskPass.js",
    "postprocessing/ShaderPass.js",
    "postprocessing/EffectComposer.js",
    "postprocessing/RenderPass.js",
    "postprocessing/UnrealBloomPass.js",
    "postprocessing/SSAOPass.js",
]

# Fichiers dont les exports vont dans un sous-objet de THREE.
ESPACES = {
    "utils/BufferGeometryUtils.js": "BufferGeometryUtils",
    "utils/SkeletonUtils.js": "SkeletonUtils",
}

RE_IMPORT = re.compile(r"import\s*\{([^}]*)\}\s*from\s*'([^']+)';", re.S)
RE_EXPORT_BLOC = re.compile(r"export\s*\{([^}]*)\};?", re.S)
RE_EXPORT_FN = re.compile(r"^export\s+(function|class|const)\s+(\w+)", re.M)


def noms(liste):
    """'A, B,\n C,' -> ['A', 'B', 'C']"""
    return [n.strip() for n in liste.split(",") if n.strip()]


def cible(chemin_import, fichier):
    """Où trouver un import : dans THREE ou dans un sous-objet de THREE."""
    if chemin_import == "three":
        return "THREE"
    # chemin relatif vers un autre addon : on le résout
    complet = (Path(fichier).parent / chemin_import).as_posix()
    parties = []
    for p in complet.split("/"):
        if p == "..":
            parties.pop()
        elif p != ".":
            parties.append(p)
    complet = "/".join(parties)
    if complet not in FICHIERS:
        raise SystemExit(f"Import inconnu dans {fichier} : {chemin_import}")
    return "THREE." + ESPACES[complet] if complet in ESPACES else "THREE"


def convertir(fichier, texte):
    texte = texte.replace("\r\n", "\n")

    # 1) les imports deviennent des lectures dans THREE
    def remplacer_import(m):
        return f"const {{ {', '.join(noms(m.group(1)))} }} = {cible(m.group(2), fichier)};"
    texte = RE_IMPORT.sub(remplacer_import, texte)
    if "import " in texte and re.search(r"^import\b", texte, re.M):
        raise SystemExit(f"Import non reconnu dans {fichier}")

    # 2) on retient tous les noms exportés, puis on enlève les mots « export »
    exportes = []
    for m in RE_EXPORT_BLOC.finditer(texte):
        exportes += noms(m.group(1))
    texte = RE_EXPORT_BLOC.sub("", texte)
    for m in RE_EXPORT_FN.finditer(texte):
        exportes.append(m.group(2))
    texte = RE_EXPORT_FN.sub(lambda m: f"{m.group(1)} {m.group(2)}", texte)
    if re.search(r"^export\b", texte, re.M):
        raise SystemExit(f"Export non reconnu dans {fichier}")
    exportes = list(dict.fromkeys(exportes))  # sans doublons, ordre gardé

    # 3) on range les exports dans THREE (ou un sous-objet)
    if fichier in ESPACES:
        dest = "THREE." + ESPACES[fichier]
        fin = f"{dest} = {{ {', '.join(exportes)} }};"
    else:
        fin = "\n".join(f"THREE.{n} = {n};" for n in exportes)

    return f"// ---- {fichier} ----\n( function () {{\n\n{texte.strip()}\n\n{fin}\n\n}} )();\n"


def main():
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    source, sortie = Path(sys.argv[1]), Path(sys.argv[2])
    morceaux = [
        "/**\n"
        " * Addons de Three.js r149 (examples/jsm) convertis en script classique.\n"
        " * FICHIER GÉNÉRÉ par outils/convertir-addons-three.py : ne pas modifier à la main.\n"
        " * Licence MIT, Copyright 2010-2023 Three.js Authors (voir THREE-LICENSE.txt).\n"
        " * À charger APRÈS three.min.js.\n"
        " */\n"
        "if ( typeof THREE === 'undefined' ) throw new Error( 'three-addons.js : charger three.min.js avant' );\n"
        "if ( THREE.REVISION !== '149' ) console.warn( 'three-addons.js prévu pour r149, trouvé r' + THREE.REVISION );\n"
    ]
    for f in FICHIERS:
        morceaux.append(convertir(f, (source / f).read_text(encoding="utf-8")))
    sortie.write_text("\n".join(morceaux), encoding="utf-8", newline="\n")
    print(f"OK : {sortie} ({sortie.stat().st_size // 1024} Ko, {len(FICHIERS)} fichiers)")


if __name__ == "__main__":
    main()

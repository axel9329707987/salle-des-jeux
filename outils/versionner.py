"""Met à jour les numéros ?v=… de toutes les pages (à lancer avant d'envoyer en ligne).

Le numéro est calculé à partir du contenu du fichier : il ne change que si le fichier a changé,
et un fichier commun a donc toujours le même numéro dans tous les jeux.

Utilisation, depuis le dossier du projet :   py outils/versionner.py
"""
import hashlib
import re
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
LIEN = re.compile(r'((?:src|href)=")([^"?:]+\.(?:js|css))\?v=[^"]*(")')


def numero(fichier):
    contenu = fichier.read_bytes().replace(b"\r\n", b"\n")  # même numéro sur Windows et ailleurs
    return hashlib.sha256(contenu).hexdigest()[:8]


def main():
    pages = [RACINE / "index.html", *sorted((RACINE / "jeux").glob("*/index.html"))]
    for page in pages:
        brut = page.read_bytes().decode("utf-8")

        def remplacer(m):
            fichier = page.parent / m.group(2)
            if not fichier.exists():
                print(f"  /!\\ introuvable : {m.group(2)} dans {page.relative_to(RACINE)}")
                return m.group(0)
            return f"{m.group(1)}{m.group(2)}?v={numero(fichier)}{m.group(3)}"

        neuf = LIEN.sub(remplacer, brut)
        if neuf != brut:
            page.write_bytes(neuf.encode("utf-8"))
            print(f"mise à jour : {page.relative_to(RACINE)}")
    print("Versions à jour.")


main()

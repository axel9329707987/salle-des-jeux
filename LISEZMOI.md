# La Salle des Jeux

Une petite plateforme de jeux : on gagne des crédits en jouant, puis on les dépense
dans la boutique ou dans des coffres pour débloquer des objets cosmétiques.

## Lancer

Double-clique sur `index.html` (à la racine). Utilise **Edge ou Chrome** : avec Firefox,
les crédits risquent de ne pas passer de l'accueil au jeu quand on ouvre les fichiers directement.
Une fois le site mis en ligne, ça marche partout.

## Organisation des fichiers

```
index.html                  ← page d'accueil (jeux, boutique, coffres, inventaire)
plateforme/
  plateforme.js             ← crédits, catalogue d'objets, coffres, sauvegarde  ⭐
  cosmetiques.css           ← l'apparence des objets (couleurs, effets légendaires)
  avions.js                 ← les formes des avions et les effets des traînées de Plein Ciel
  accueil.js / accueil.css  ← le fonctionnement et le style de l'accueil
jeux/
  derniere-maree/           ← le 1er jeu (duel au tromblon)
    index.html, style.css, game.js
  plein-ciel/               ← le 2e jeu (devine le mot, l'avion monte)
    index.html, style.css, game.js
    donnees.js              ← GÉNÉRÉ par outils/preparer_mots.py (ne pas modifier à la main)
  las-petas/                ← le 3e jeu : Lost Vegas (casino + ville, humour noir et refs de films)
    index.html, style.css
    js/etat.js              ← argent du jeu, biens, succès (et leurs crédits)
    js/cartes.js            ← paquet, évaluation des mains de poker
    js/personnages.js       ← portraits et répliques (Gérard, Tony Montagne, Mamie Corleone, Kévin Bellefortune…)
    js/blackjack.js, roulette.js, poker.js, bar.js, boutiques.js, ville.js
outils/
  preparer_mots.py          ← recalcule les mots de Plein Ciel (liste des mots secrets dedans)
```

Pour changer les mots secrets de Plein Ciel : modifie la liste `SECRETS` dans
`outils/preparer_mots.py`, puis lance `py -P outils/preparer_mots.py`.

## Modifier facilement

- **Prix, raretés, chances des coffres, crédits de départ** : en haut de `plateforme/plateforme.js`.
- **Nouvel objet** : ajoute une ligne **à la fin** de `CATALOGUE` (plateforme.js). Il apparaît tout seul
  dans la boutique et les coffres.
- **Nouvel avion** : une ligne dans `CATALOGUE` avec `modele` (helice, planeur, biplan, jet, raie)
  et ses couleurs. Pour une forme toute neuve, ajoute un modèle dans `MODELES` (avions.js).
- **Nouvelle traînée** : une ligne dans `CATALOGUE` avec `style`, et l'effet dans `TRAINEES` (avions.js).
- **Crédits gagnés dans La Dernière Marée** : `GAINS_MAREE` et `BONUS_VICTOIRE` en haut de `game.js`.

## Cadeau du jour, défis et événements

Tout se règle en haut de `plateforme/plateforme.js` :

- **Cadeau quotidien** : `CADEAUX_SERIE` (crédits des jours 1 à 7 de la série, le 7e = coffre offert).
  Rater un jour remet la série à 1.
- **Défis** : `DEFIS_JOUR` et `DEFIS_SEMAINE`. Chaque jour, 3 défis sont tirés au hasard selon la date
  (tout le monde a les mêmes), et 3 chaque semaine (le lundi). Les crédits arrivent tout seuls.
  Un jeu fait avancer un défi avec `Plateforme.signaler("nom", quantite)`.
- **Événements** : `EVENEMENTS` (dates de début et de fin). Les objets avec `evenement: "noel"` ne sont
  ni en boutique ni dans les coffres normaux : seulement dans le Coffre de Noël, pendant l'événement.
  Pendant Noël, l'accueil a de la neige et le cadeau du jour est doublé.

## Ajouter un nouveau jeu

1. Crée un dossier `jeux/mon-jeu/` avec son `index.html`.
2. Dans ce `index.html`, avant ton script, ajoute :
   `<script src="../../plateforme/plateforme.js"></script>`
3. Quand le joueur gagne : `Plateforme.ajouterCredits(20);`
   À la fin d'une partie : `Plateforme.enregistrerPartie(true ou false);`
4. Dans `index.html` (accueil), copie la carte de La Dernière Marée et change le lien.

## Mettre le site à jour

Le site en ligne : https://axel9329707987.github.io/salle-des-jeux/

Après avoir modifié des fichiers, ouvre un terminal dans ce dossier et tape :

```
git add .
git commit -m "ce que j'ai changé"
git push
```

Le site se met à jour tout seul en 1 à 2 minutes.

⚠️ Si tu as modifié un fichier `.js` ou `.css`, augmente d'abord le numéro `?v=3` → `?v=4`
dans `index.html` ET dans `jeux/derniere-maree/index.html`. Sinon, les joueurs déjà venus
gardent l'ancienne version en mémoire pendant quelques minutes et le site peut bugger.

## Bon à savoir

- Les crédits sont sauvegardés **dans le navigateur** de chaque ordinateur (localStorage).
  Changer d'ordi ou vider l'historique = repartir de zéro.
- Pas d'argent réel : les crédits ne s'achètent pas, ils se gagnent seulement en jouant.
- Déboguer : **F12** → onglet **Console**.

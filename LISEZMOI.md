# La BR (BoringRoom)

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
  liens.js                  ← fabrique et lit les liens de défi, partage, pseudo
  club.js                   ← réputation, rangs et succès communs (réglages en haut)
  accueil-club.js           ← la page Club de l'accueil
  programme.js              ← le programme du jour, en haut de l'accueil
  sauvegarde.js             ← le code de sauvegarde complet (Salle + jeux) : ajoute-y la clé d'un nouveau jeu
  plateforme.js             ← crédits, catalogue d'objets, coffres, sauvegarde  ⭐
  cosmetiques.css           ← l'apparence des objets (couleurs, effets légendaires)
  avions.js                 ← les formes des avions et les effets des traînées de Plein Ciel
  accueil.js / accueil.css  ← le fonctionnement et le style de l'accueil
jeux/
  derniere-maree/           ← le 1er jeu (duel au tromblon)
    index.html, style.css, game.js, defi.js (défis par lien)
  plein-ciel/               ← le 2e jeu (devine le mot, l'avion monte)
    index.html, style.css, game.js
    ciels.js                ← les 5 ciels (aube, jour, orage…), les nuages et l'espace
    musique.js              ← la musique calme, qui change avec l'altitude
    questions.js            ← les questions du mode Ascension (une par ligne, faciles à ajouter)
    defi.js                 ← le défi par lien (un ami rejoue les mêmes questions)
    vol-du-jour.js          ← le vol du jour (mêmes questions pour tous, série de jours, partage)
    ascension.js            ← le mode Ascension (questions, altitude, record)
    soiree.js               ← Ascension à plusieurs : chacun son tour, 2 vies (réglages en haut)
    donnees.js              ← GÉNÉRÉ par outils/preparer_mots.py (ne pas modifier à la main)
  las-petas/                ← le 3e jeu : Lost Vegas (casino + ville, humour noir et refs de films)
    index.html, style.css
    js/etat.js              ← argent du jeu, biens, succès (et leurs crédits)
    js/cartes.js            ← paquet, évaluation des mains de poker
    js/personnages.js       ← portraits et répliques (Gérard, Tony Montagne, Mamie Corleone, Kévin Bellefortune…)
    js/blackjack.js, roulette.js, poker.js, bar.js, boutiques.js, ville.js
  aquarium/                 ← le 6e : un petit monde vivant (pas de score)
    index.html, style.css
    vie.js                  ← gènes, faim, petits, chasse, sauvegarde ; réglages tout en haut
    ame.js                  ← humeurs, lien avec le joueur, amies, rivales, journal
    plantes.js              ← les dix plantes : effets, croisements, dessin
    legendes.js             ← les douze espèces légendaires : recettes, indices, dessin
    labo.js                 ← le laboratoire (choisir deux parents)
    rendu.js                ← tout le dessin (à remplacer si on passe en 3D)
    son.js, game.js         ← les sons, puis l'écran (gestes, fiche, carnet)
  match/                    ← le 7e : un faux Tinder (swipe, messages, dates, red flags)
    index.html, style.css
    personnes.js            ← les seize profils : goûts, red flags, tolérance, rythme, sorties
    textes.js               ← les mots compris, les réponses, les questions, les gestes ; à enrichir
    visage.js               ← les visages et les lieux, dessinés en SVG
    jeu.js                  ← le moteur : swipe, messages, dates, jours ; réglages tout en haut
  boum-island/              ← le 4e jeu : battle royale 3D (Three.js), toi contre 19 bots
    index.html, style.css, js/…
    js/evenements.js        ← largages, tempête et prime ; réglages tout en haut
    modeles/                ← modèles 3D .glb (+ CREDITS.md)
  blind-test/               ← le 5e jeu : blind test avec de vrais extraits Deezer (30 s)
    index.html, style.css
    js/catalogue.js         ← les genres précis (rage FR, techno uptempo…) = listes d'artistes avec leur numéro Deezer
    js/deezer.js            ← va chercher les musiques sur l'API publique de Deezer (sans compte)
    js/reponses.js          ← vérifie les réponses tapées (fautes, accents, « feat. » tolérés)
    js/raretes.js           ← rareté de chaque artiste (Bronze, Argent, Or, Platine, Diamant, Icône), listes à la main
    accueil.css             ← l'accueil (liste des thèmes), dans le style des parties
    js/bruits.js            ← tous les bruitages, fabriqués par le code (minuteur, boîtes, Icônes)
    js/themes.js            ← choix du thème : favoris, récents, mélange ; réglages tout en haut
    js/planant.js           ← les voiles de lumière derrière l'accueil
    js/musique-boites.js    ← la musique des ouvertures de boîtes
    js/ambiance.js          ← les couleurs du jeu suivent la waveform équipée, et le fond
    js/soiree.js            ← le mode soirée (2 à 6 joueurs, buzzers) ; réglages tout en haut
    js/game.js              ← le jeu ; THEMES et réglages (durées, points, crédits) tout en haut
    js/boites.js            ← les Boîtes d'artistes : raretés, prix et chances des boîtes en haut
    js/avatars.js           ← les persos 3D cartoon des têtes d'affiche (LOOKS : une ligne par artiste)
    js/scene-boites.js      ← la scène 3D (Three.js) : ouverture des boîtes et mini-concert
outils/
  versionner.py             ← met à jour les ?v=… avant d'envoyer en ligne
  preparer_mots.py          ← recalcule les mots de Plein Ciel (liste des mots secrets dedans)
  blender/                  ← scripts Blender qui fabriquent les modèles de Boum Island
  convertir-addons-three.py ← prépare plateforme/lib/three-addons.js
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

## Boum Island : les modèles 3D

Les modèles 3D de Boum Island sont dans `jeux/boum-island/modeles/` (fichiers `.glb`).
Les **crédits et licences** sont notés dans `jeux/boum-island/modeles/CREDITS.md`
(personnages : packs KayKit de Kay Lousberg, licence CC0 ; le reste est fait maison).

⚠️ Boum Island doit être ouvert **par le serveur local ou le site en ligne** pour charger les
modèles. En double-cliquant sur le fichier, le jeu marche quand même, mais avec l'ancien rendu
en formes simples (le navigateur interdit de lire les `.glb` depuis un fichier).
Serveur local : `py -m http.server 8766`, puis http://localhost:8766/jeux/boum-island/index.html

**Régénérer les modèles** (il faut [Blender](https://www.blender.org/), version 5 ou plus).
Depuis ce dossier, chaque script refait sa famille de modèles à l'identique :

```
blender --background --factory-startup --python outils/blender/armes.py -- --sortie jeux/boum-island/modeles/
```

| Script | Ce qu'il fabrique |
|---|---|
| `outils/blender/armes.py` | les 6 armes (bande de rareté recolorée par le jeu) |
| `outils/blender/objets.py` | bandage, trousse, smoothie, grenade, munitions |
| `outils/blender/coffre.py` | le coffre doré (couvercle séparé) |
| `outils/blender/vegetation.py` | feuillus, sapins, palmiers, rochers, herbe, fleurs |
| `outils/blender/maisons.py` | les 3 maisons (toit séparé, alignées sur les collisions) |
| `outils/blender/avion.py` | l'avion de largage (hélices séparées) |
| `outils/blender/persos.py` | les 8 costumes + les animations (à partir des packs KayKit, voir ci-dessous) |
| `outils/blender/planches.py` | les images d'aperçu dans `outils/blender/apercus/` |

`persos.py` a besoin des packs KayKit d'origine, décompressés dans `sources-3d/` (ce dossier n'est
pas envoyé sur GitHub) :
- https://kaylousberg.itch.io/kaykit-adventurers → `sources-3d/kaykit-adventurers/`
- https://kaylousberg.itch.io/kaykit-character-animations → `sources-3d/kaykit-animations/`

Les outils de Three.js pour charger les modèles et faire les effets d'image sont dans
`plateforme/lib/three-addons.js`, fabriqué par `outils/convertir-addons-three.py` (voir son en-tête).

Le jeu propose un réglage **Qualité** sur l'écran titre : « Haute » (effets lumineux, plus d'arbres)
ou « Basse » (plus fluide, choisi d'office sur téléphone).

## Mettre le site à jour

Le site en ligne : https://axel9329707987.github.io/salle-des-jeux/

Après avoir modifié des fichiers, ouvre un terminal dans ce dossier et tape :

```
git add .
git commit -m "ce que j'ai changé"
git push
```

Le site se met à jour tout seul en 1 à 2 minutes.

⚠️ Si tu as modifié un fichier `.js` ou `.css`, lance d'abord cette commande.
Elle met à jour tous les numéros `?v=…` de toutes les pages :

```
py outils/versionner.py
```

Sinon, les joueurs déjà venus
gardent l'ancienne version en mémoire pendant quelques minutes et le site peut bugger.

## Bon à savoir

- Les crédits sont sauvegardés **dans le navigateur** de chaque ordinateur (localStorage).
  Changer d'ordi ou vider l'historique = repartir de zéro.
- Pas d'argent réel : les crédits ne s'achètent pas, ils se gagnent seulement en jouant.
- Déboguer : **F12** → onglet **Console**.

# Aquarium profond — plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** Faire passer l'Aquarium d'un écran à un monde de trois étages (surface, récif, abysses), avec une caméra verticale, et habiter ces étages avec les créatures actuelles.

**Architecture :**
- Le monde fait 3000 unités de haut au lieu de 1000. La vue en montre toujours 1000.
- `Rendu.cam` est le haut de la vue, en unités monde. Tout le dessin « monde » se fait sous `ctx.translate(0, -cam·ech)`, donc les formules actuelles (`x*ech`, `y*ech`) ne changent pas. Seuls le fond dégradé, la poussière et la vignette restent en coordonnées écran.
- `vie.js` gagne des aides de géométrie : sol, plafond, faille, étage. Le mouvement, la nourriture et les œufs s'en servent à la place de `REGLAGES.fond` utilisé seul.

**Tech Stack :** HTML/CSS/JS pur, canvas 2D, sans paquet. Hébergé sur GitHub Pages.

**Spec :** `docs/superpowers/specs/2026-12-04-aquarium-profondeur-design.md`

## Global Constraints
- Fichiers en CRLF : les éditer en gardant le CRLF.
- Après toute modification de JS ou de CSS, lancer `py -X utf8 outils/versionner.py` depuis la racine.
- Pas de nouvelle clé de sauvegarde : on reste sur `aquarium-v1`. On ajoute `d.version = 2`. La copie de secours se fait sous `aquarium-v1-avant-profondeur`.
- 40 créatures au maximum, 24 si `Vie.largeur < 800`. Toujours 12 plantes au maximum.
- Textes en français simple. Pas d'humour (beauté et rejouabilité).
- Il n'y a pas de suite de tests dans le projet. Chaque « test » est un script lancé avec `javascript_tool` dans un onglet d'aperçu à moi (serveur `salle-des-jeux`, port 8766). Avant de modifier quoi que ce soit, stubber `Vie.sauver = () => {}`. Ne jamais toucher à l'onglet du joueur. À la fin, effacer les clés `aquarium-*` créées par les tests.

## Constantes et aides (décidées ici, utilisées partout)
- Dans `REGLAGES` (vie.js) : `fond: 1890` (sable du récif), `abysses: 2890` (fond des abysses), `hauteur: 3000`, `plafondAbysses: 2060` (dessous du plateau), `faille: [0.40, 0.60]` (fractions de la largeur), `maxCreatures: 40`.
- Les étages sont 0 (surface), 1 (récif) et 2 (abysses). Leurs plages de promenade `ZONES` :
  - 0 → `[120, 880]` ;
  - 1 → `[1130, 1830]` ;
  - 2 → `[2150, 2830]`.
- `Vie.dansFaille(x) → boolean` : vrai si `x / largeur` est dans `REGLAGES.faille`.
- `Vie.sol(x, y) → number` : renvoie `REGLAGES.abysses` si `y > REGLAGES.fond + 5` ou si `dansFaille(x)`. Sinon, renvoie `REGLAGES.fond`.
- `Vie.plafond(x, y) → number` : renvoie `REGLAGES.plafondAbysses` si `y > REGLAGES.fond + 5` et si l'on n'est pas dans la faille. Sinon, renvoie `40`.
- `Vie.etage(c) → 0|1|2` :
  - si légendaire, renvoie `LEGENDES[id].etage` ;
  - sinon, si `g.lueur > 0.72`, renvoie 2 ;
  - sinon, si `g.vif > 1.05` et `g.courage > 0.5`, renvoie 0 ;
  - sinon, renvoie 1.
  - La valeur est gardée en cache dans `c._etage`.
- `Vie.etageDe(y) → 0|1|2` : renvoie 0 si `y < 1000`, 1 si `y < 2000`, 2 sinon.

## Review Focus
1. **Ancienne sauvegarde chargée** : les créatures arrivent au récif, la copie de secours existe, et un second chargement ne redécale pas tout.
2. **Plante dans la faille, ou cloche du labo au bord de la faille** : planter dans la faille est refusé. La cloche ne chevauche jamais la faille.
3. **Petit écran (largeur < 800)** : la jauge reste utilisable au doigt, les caresses marchent toujours au bord droit de l'eau, et la limite est de 24 créatures.
4. **Œuf ou grain au-dessus de la faille** : il tombe jusqu'au fond des abysses, et non sur un sable invisible.
5. **Rattrapage hors ligne** (`Vie.rattraper` après une longue absence) : les créatures restent dans le monde, sans y négatif ni passage à travers le plateau.

---

### Task 1 : Le monde à trois étages (vie.js, ame.js, labo.js, legendes.js, game.js)

**Files :**
- Modifier `jeux/aquarium/vie.js` :
  - REGLAGES (l. 9-20) et l'en-tête (l. 3) ;
  - `charger` (l. 129-148), `maximum` (l. 182), `nourrir` (l. 272), `planter` (l. 285) ;
  - `maj` : plancton, grains et nouvelle neige marine (l. 303-330) ;
  - `bouger` (l. 343-440) ;
  - la naissance des deux premiers œufs (l. 97).
- Modifier `jeux/aquarium/ame.js:117` : la cible de `_bonjour`.
- Modifier `jeux/aquarium/labo.js` : les candidats de `cloche()`.
- Modifier `jeux/aquarium/legendes.js` : un champ `etage` sur chacune des 12 entrées.
- Modifier `jeux/aquarium/game.js:236` : le plafond du point où tombent les grains.

**Interfaces :**
- Produit les constantes et aides ci-dessus, plus `ZONES` (const globale dans vie.js).

- [ ] **Étape 1 : écrire le script de vérification.** Il tourne dans l'onglet de test, avec `Vie.sauver` stubbé.
  - Il fabrique une fausse ancienne sauvegarde : `{...Vie.d, version: undefined}`, avec une créature à `y = 500` et un œuf à `y = 882`.
  - Il l'écrit dans `aquarium-v1`, puis appelle `Vie.charger()`.
  - Il affirme :
    - la créature est à `y === 1500` et l'œuf à `y === 1882` ;
    - `localStorage['aquarium-v1-avant-profondeur']` existe ;
    - `Vie.d.version === 2`.
  - Il rappelle `charger()` (sauvegarde v2) et affirme que les y n'ont pas bougé.
  - Il affirme aussi :
    - `Vie.sol(Vie.largeur * 0.5, 1500) === 2890` et `Vie.sol(Vie.largeur * 0.2, 1500) === 1890` ;
    - `Vie.planter(0.5 * Vie.largeur, 0)` renvoie un refus (une chaîne) ;
    - `Vie.maximum()` vaut 40 ;
    - sur 400 génomes `Genes.nouveau()`, la part d'étage 2 est entre 0.18 et 0.35, et celle d'étage 0 entre 0.15 et 0.35.
- [ ] **Étape 2 : lancer le script et vérifier qu'il échoue** (`Vie.sol` n'existe pas encore).
- [ ] **Étape 3 : coder les constantes, les aides et la migration dans `charger`.**
  - Si `d.version !== 2` : copier le brut dans `aquarium-v1-avant-profondeur` (dans un try), faire `y += 1000` pour toutes les créatures, pousser hors de la faille les plantes qui y sont (`x = 0.38` ou `0.62`, du côté le plus proche), puis mettre `d.version = 2`.
  - Une nouvelle partie démarre en `version: 2`. Les deux premiers œufs (l. 97) sont pondus à `REGLAGES.fond - 10`, ce qui reste correct.
- [ ] **Étape 4 : adapter le mouvement dans `bouger`.**
  - L'œuf tombe jusqu'à `Vie.sol(c.x, c.y) - 8`.
  - Les bords haut et bas utilisent `Vie.plafond` et `Vie.sol` à la place de `110` et `fond`. Les bornes dures deviennent `[plafond + 10, sol - 10]`, y compris dans la poussée de contact.
  - Le but de promenade est tiré dans `ZONES[etage]`. Si le but actuel est hors de la zone, il est retiré, sauf quand `presse !== 1`, au labo, ou avec une amie ou le doigt (ces cas passent déjà par `presse` ou `envie`).
  - Le sommeil :
    - étage 1 : sur le sable du récif, comme aujourd'hui, hors de la faille ;
    - étage 2 : `y` dans `[2790, 2860]` ;
    - étage 0 : le but devient sa position actuelle (elle flotte).
  - La recherche de nourriture a une portée de 380, ou de 600 si `ventre < 0.35`.
- [ ] **Étape 5 : adapter la nourriture et les petits points restants.**
  - Les grains se posent à `Vie.sol(n.x, n.y)`.
  - La neige marine :
    - un minuteur `tNeige` toutes les `alea(2.5, 4)` s ;
    - on pousse `{x: alea(0.05, 0.95) * largeur, y: 2080, z: alea(0.2, 0.8), vy: alea(6, 10), force: 0.07, plancton: true, neige: true, p}` ;
    - au plus 25 flocons en même temps.
  - `game.js:236` : le grain tombe depuis `Math.min(p.y, Vie.sol(p.x, p.y) - 60)`.
  - `ame.js:117` : la cible de bonjour prend `y = Rendu.cam + 330 + …`, donc elle suit la vue.
  - `labo.js` : les candidats deviennent `[0.85, 0.15, 0.72, 0.28]`.
  - `legendes.js` : ajouter `etage` à chaque entrée, d'après son thème (par exemple « Lanterne royale », dont l'indice parle des abysses → 2).
  - `planter` : refuser dans la faille avec « Pas de sable ici : c'est la faille. »
- [ ] **Étape 6 : relancer le script de l'étape 1.** Résultat attendu : toutes les affirmations passent, et la console ne montre aucune erreur.

### Task 2 : Caméra et dessin des étages (rendu.js)

**Files :**
- Modifier `jeux/aquarium/rendu.js` : `taille` (l. 17-28), `monde` (l. 29), `dessiner` (l. 58-80), `rayons`, `rochers` et `sable` (l. 100-135), `grain` (l. 148), `particules` (l. 153-172).

**Interfaces :**
- Consomme `REGLAGES.fond / abysses / hauteur / plafondAbysses / faille`, ainsi que `Vie.dansFaille`.
- Produit :
  - `Rendu.cam` (number, haut de la vue en unités monde, de 0 à 2000) ;
  - `Rendu.camBut` (number, la cible) ;
  - `Rendu.allerA(etage: 0|1|2)`, qui met `camBut` à `etage * 1000`, borné ;
  - `Rendu.etageVu() → 0|1|2`, l'étage au centre de la vue ;
  - `Rendu.monde(x, y)`, qui renvoie `{x: x/ech, y: y/ech + cam}`.
  - Au démarrage, `cam = camBut = 1000`.

- [ ] **Étape 1 : écrire le script de vérification.**
  - `Rendu.allerA(2)` ; attendre 2 s ; affirmer `Math.abs(Rendu.cam - 2000) < 5` et `Rendu.etageVu() === 2`.
  - Affirmer `Rendu.monde(0, 0).y === Rendu.cam`.
  - Faire une capture d'écran à chaque étage.
- [ ] **Étape 2 : lancer le script et vérifier qu'il échoue** (`allerA` n'existe pas encore).
- [ ] **Étape 3 : coder la caméra.**
  - `cam += (camBut - cam) * min(1, dt * 3)` dans `dessiner`.
  - Le monde est dessiné sous `translate(0, -cam*ech)`. On ne dessine pas les créatures, plantes et grains dont `y` est hors de `[cam - 250, cam + 1250]`.
  - Les bulles et les éclats sont dessinés dans le repère monde : leurs coordonnées sont déjà en `monde*ech`.
  - La poussière et la vignette restent en coordonnées écran.
  - Les bulles naissent au sol visible : `Vie.sol` sous un x au hasard, si ce sol est dans la vue.
- [ ] **Étape 4 : coder le décor des étages.**
  - Le dégradé de fond est calculé selon `cam`. Une fonction `couleurA(y)` interpole :
    - 0 → la surface, plus claire que `pal.haut` ;
    - 1000 → `pal.haut` ;
    - 1900 → `pal.bas` ;
    - 2300 et plus → presque noir.
  - Les rayons s'estompent avec la profondeur : opacité × `max(0, 1 - cam/1500)`.
  - La ligne d'eau, en haut du monde (y de 0 à 30) : un reflet clair ondulant.
  - Le sable et les rochers du récif sont dessinés à `fond`, avec une ouverture dans la faille. Sous le sable, une épaisseur de roche jusqu'à `plafondAbysses`, avec des bords de faille irréguliers.
  - Le fond des abysses à `abysses` : roche sombre avec quelques pierres de décor.
  - La neige marine (`n.neige`) : un petit point blanc bleuté avec une faible lueur.
- [ ] **Étape 5 : relancer le script de l'étape 1.** Résultat attendu :
  - les affirmations passent ;
  - les trois captures montrent la ligne d'eau, le récif avec sa faille, et les abysses sombres avec la neige ;
  - aucune erreur dans la console.

### Task 3 : Jauge de profondeur, molette et nom d'étage (index.html, style.css, game.js, labo.js)

**Files :**
- Modifier `jeux/aquarium/index.html` : ajouter `<nav id="jauge" aria-label="Profondeur">` avec trois boutons `data-etage="0|1|2"` (Surface, Récif, Abysses) et un curseur `#jauge-curseur`, plus `<p id="etage-nom"></p>`.
- Modifier `jeux/aquarium/style.css` :
  - la jauge est fixée sur le bord droit, centrée verticalement, avec une zone tactile de 44 px de large ;
  - `#etage-nom` est centré en haut, apparaît en fondu pendant 1,8 s, avec la classe `.vu`.
- Modifier `jeux/aquarium/game.js` :
  - le branchement des événements, près de la l. 268 ;
  - la boucle (l. 26-40) : mettre à jour la position du curseur et le nom d'étage ;
  - `labo.js croiser()` : appeler `Rendu.allerA(1)`.

**Interfaces :**
- Consomme `Rendu.allerA`, `Rendu.etageVu`, `Rendu.cam` et `Rendu.camBut`.

- [ ] **Étape 1 : écrire le script de vérification.**
  - Cliquer sur `#jauge [data-etage="2"]` ; attendre 2 s ; affirmer `Rendu.etageVu() === 2` et que `#etage-nom` contient « Les abysses ».
  - Envoyer un `WheelEvent` de `deltaY: -600` sur le canvas ; affirmer que `Rendu.camBut` a diminué.
  - Faire un `pointerdown` puis un `pointermove` sur l'eau à 60 px du bord droit ; affirmer que `Vie.doigt` n'est pas null, ce qui prouve que la caresse marche encore.
  - Lancer `Labo.croiser()` depuis les abysses avec deux parents prêts ; affirmer que `Rendu.camBut === 1000`.
  - Refaire le test en largeur mobile avec `resize_window`, preset `mobile`.
- [ ] **Étape 2 : lancer le script et vérifier qu'il échoue** (`#jauge` n'existe pas encore).
- [ ] **Étape 3 : coder la jauge.**
  - Un clic sur un repère appelle `allerA`.
  - Glisser sur la jauge met `camBut` en proportion. Ses `pointerdown`, `pointermove` et `pointerup` appellent `stopPropagation`.
  - La molette sur `#bac` fait `camBut += deltaY * 1.2`, borné entre 0 et 2000, avec `preventDefault`.
  - Le curseur suit `cam / 2000`.
  - Quand `etageVu()` change, `#etage-nom` reçoit « La surface », « Le récif » ou « Les abysses » avec la classe `.vu` pendant 1,8 s. Pas d'affichage au premier rendu.
- [ ] **Étape 4 : relancer le script de l'étape 1.** Résultat attendu : tout passe, aussi en largeur mobile, sans erreur dans la console.
- [ ] **Étape 5 : versionner et faire une vérification d'ensemble.**
  - Lancer `py -X utf8 outils/versionner.py`.
  - Faire une partie de 2 minutes : nourrir à chaque étage, passer à la nuit avec `Vie.estNuit = true` et regarder les dormeurs, lancer un croisement.
  - Effacer les clés de test, fermer l'onglet.
  - Présenter le résultat au joueur pour « Oui, valide et fusionne ». Ensuite :
    - créer une branche, commiter `jeux docs`, faire un fast-forward de main, supprimer la branche ;
    - lancer `git push`.

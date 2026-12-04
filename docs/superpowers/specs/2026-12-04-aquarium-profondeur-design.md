# Aquarium profond — design (étape 1 sur 2)

## Pourquoi
L'aquarium tient aujourd'hui en un seul écran. Le joueur veut un aquarium « beaucoup plus grand », puis d'autres créatures que des poissons (crabes, tortues, pieuvres…). On l'agrandit **vers le bas**, en trois étages, pour que descendre soit une découverte et que chaque étage ait ses habitants. Rappel : viser la beauté et la rejouabilité, pas l'humour.

Étape 1 (ce document) : l'aquarium profond, peuplé avec les créatures actuelles.
Étape 2 (plus tard, design à part) : les nouvelles créatures (sur le sable, gros rares, abysses).

## Objectifs
- Trois étages empilés, chacun de la hauteur d'un écran :
  1. **La surface** (en haut) : la ligne d'eau visible en haut, beaucoup de lumière, des rayons, des reflets qui ondulent. Pas de sol.
  2. **Le récif** (au milieu) : l'aquarium d'aujourd'hui, avec son sable, ses plantes et la cloche du labo. Son sol est un plateau de sable et de roche qui traverse toute la largeur, **sauf une faille** (environ 20 % de la largeur, au milieu) par où l'on voit et l'on descend vers le bas.
  3. **Les abysses** (en bas) : presque noir. Fond de roche sombre, de la « neige marine » qui tombe doucement. Les créatures qui brillent y sont vraiment belles.
- **Se déplacer** : une jauge de profondeur fine sur le bord droit, avec trois repères (Surface, Récif, Abysses). On touche un repère pour y glisser en douceur, ou on fait glisser la jauge. La molette de la souris marche aussi. Glisser le doigt dans l'eau reste la caresse et l'attirance, comme aujourd'hui.
- **Au lancement**, on arrive au récif, comme aujourd'hui.
- **Chaque créature a son étage préféré**, déduit de ses gènes, donc héréditaire :
  - beaucoup de lueur (`lueur` élevée) → les abysses ;
  - rapide et courageuse (`vif` et `courage` élevés) → la surface ;
  - les autres → le récif.
  - Elle se promène surtout dans son étage. Elle peut en sortir pour manger, suivre le doigt, aller au labo ou rejoindre une amie, puis elle revient.
  - Les légendaires gardent leur comportement, avec un étage choisi pour chacune.
- **Nourriture** : les grains tombent depuis l'endroit touché, dans n'importe quel étage. Ils coulent jusqu'au sol du récif ou, dans la faille, jusqu'au fond des abysses. Les abysses ont leur propre nourriture : la neige marine, comme le plancton du récif.
- **La nuit** : les dormeurs du récif s'étalent sur le sable du récif, ceux des abysses sur leur fond. Ceux de la surface dorment en flottant, presque immobiles.
- **Plus de place** : 40 créatures au maximum (24 sur petit écran), au lieu de 26 et 15.
- **Petit repère d'étage** : en arrivant dans un étage, son nom s'affiche un instant, en fondu.

## Non-objectifs
- Pas de nouvelles espèces ni de nouvelles formes (c'est l'étape 2).
- Pas de défilement horizontal.
- Pas de nouveau système de missions ou de déblocage : les trois étages sont ouverts dès le départ.

## Anti-objectifs (ce qui serait raté même si « ça marche »)
- Perdre ou abîmer une sauvegarde existante.
- Un aquarium qui rame sur téléphone.
- Ne plus pouvoir caresser ou attirer les poissons parce que le doigt sert à défiler.
- Des abysses vides et tristes, ou une surface sans intérêt : chaque étage doit être beau même avec peu de monde.

## Contraintes
- HTML/CSS/JS pur, aucun paquet, hébergé sur GitHub Pages. Fichiers en CRLF. Lancer `py -X utf8 outils/versionner.py` après chaque modification de JS ou CSS.
- Monde actuel : 1000 unités de haut, `ech = H / 1000`, `REGLAGES.fond = 890` utilisé partout. Le nouveau monde fait 3000 de haut. La vue montre toujours 1000 unités de haut et se décale verticalement (une caméra `cam`).
- **Migration de sauvegarde** (`aquarium-v1`) : une sauvegarde sans étages passe d'un coup au nouveau monde. Les créatures, les œufs et les plantes sont décalés dans le récif (y + 1000). On note une version dans la sauvegarde pour ne pas le refaire.
- Le dessin ne doit rien faire de coûteux pour ce qui est hors de l'écran (les créatures hors vue continuent de vivre, mais on ne les dessine pas).

## Approches envisagées
1. **Plus profond, trois étages (choisie par le joueur)** : c'est une découverte en descendant, chaque étage a son ambiance et ses habitants, et ça prépare l'étape 2.
2. Plus large, défilement sur le côté : simple à comprendre, mais on voit surtout « plus de la même eau ».
3. Plusieurs bassins séparés : pratique pour ranger, mais ça découpe l'aquarium au lieu de l'agrandir.

## Décisions prises par Claude (à vérifier)
- La forme du récif : un plateau avec une faille au milieu, plutôt qu'un sol qui couvrirait toute la largeur.
- La jauge de profondeur sur le bord droit, plutôt que glisser le doigt dans l'eau.
- Les règles d'étage préféré (lueur → abysses, vif et courage → surface).
- 40 créatures au maximum (24 sur petit écran).
- La cloche du labo reste dans le récif.

## Précisions (après relecture, décidées par Claude)
- **Neige marine** : vraie nourriture, comme le plancton (même valeur nourrissante). Elle apparaît dans les abysses à un rythme réglé pour qu'une population d'abysses ne meure pas de faim sans qu'on la nourrisse.
- **Repérer la nourriture** : même portée qu'aujourd'hui (environ 380 autour d'elle), quel que soit l'étage. Une créature très affamée voit plus loin (environ 600) et peut quitter son étage pour manger. Les grains qui tombent dans la faille descendent jusqu'aux abysses.
- **Retour à son étage** : ses buts de promenade sont toujours tirés dans son étage. Si elle se retrouve loin de son étage sans raison (pas de faim, pas de doigt, pas de labo, pas d'amie), son but est aussitôt remis dans son étage.
- **Étage préféré** : la priorité va aux abysses, puis à la surface, puis au récif. Les seuils sont réglés pour qu'avec des gènes au hasard, on ait environ un quart des créatures aux abysses, un quart à la surface et la moitié au récif. Chaque légendaire reçoit un étage selon son thème.
- **Plantes** : seulement sur le plateau du récif, faille exclue. Limite de 12 inchangée. Le fond des abysses a des roches de décor, mais on ne peut pas y planter.
- **Œufs et petits** : un œuf tombe jusqu'au sol sous lui (le sable du récif, ou le fond des abysses s'il est au-dessus de la faille ou déjà en bas). Le petit naît là où était l'œuf. Pour la migration, tout est décalé de +1000.
- **Labo** : le bouton marche depuis n'importe quel étage. Au lancement d'un croisement, la vue glisse jusqu'au récif pour montrer la cloche. Les parents y nagent d'où ils sont.
- **Jauge** : c'est un élément à part sur le bord droit (environ 44 px de large pour le doigt), hors de l'eau. Elle ne gêne donc pas les caresses. La molette ne marche que sur l'aquarium.
- **Performance** : on ne dessine que ce qui est à l'écran. La neige, les rayons et les bulles restent en nombre limité. Il faut que ce soit fluide sur téléphone avec 24 créatures.
- **Sauvegarde** : avant la migration, une copie de l'ancienne sauvegarde est gardée sous la clé `aquarium-v1-avant-profondeur`.
- **Caméra** : sa position n'est pas sauvegardée. On arrive toujours au récif.

## Laissé au constructeur
- Les valeurs exactes des seuils de gènes, des couleurs par étage et des vitesses de défilement.
- Le dessin exact de la ligne d'eau, du plateau, de la faille et du fond des abysses.
- Comment adapter les formules de rendu et de mouvement qui utilisent `fond`.

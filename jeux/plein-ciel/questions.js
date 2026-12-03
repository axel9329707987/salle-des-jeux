// =====================================================================
//  QUESTIONS du mode Ascension (culture générale)
//  Une ligne = "question | BONNE réponse | fausse | fausse | fausse"
//  La bonne réponse est toujours écrite en premier : le jeu mélange tout seul.
//  Quatre niveaux, du plus facile (près du sol) au plus dur (tout là-haut).
// =====================================================================

const QUESTIONS_TEXTE = [

// ----- Niveau 1 : facile -----
`
Quelle est la capitale de l'Italie ? | Rome | Milan | Venise | Naples
Quelle planète est la plus proche du Soleil ? | Mercure | Vénus | Mars | Jupiter
Combien de côtés a un hexagone ? | 6 | 5 | 7 | 8
Quel est le plus grand océan du monde ? | Le Pacifique | L'Atlantique | L'océan Indien | L'Arctique
Qui a peint la Joconde ? | Léonard de Vinci | Michel-Ange | Raphaël | Picasso
Dans quel pays se trouve la tour de Pise ? | Italie | Espagne | Grèce | Portugal
Quel animal est le plus rapide sur terre ? | Le guépard | Le lion | La gazelle | Le cheval
Combien de joueurs une équipe de football aligne-t-elle sur le terrain ? | 11 | 10 | 12 | 9
Quelle est la formule chimique de l'eau ? | H2O | CO2 | O2 | NaCl
Quelle langue parle-t-on au Brésil ? | Le portugais | L'espagnol | Le français | L'italien
En quelle année a eu lieu la prise de la Bastille ? | 1789 | 1799 | 1815 | 1715
Quel est le plus grand animal du monde ? | La baleine bleue | L'éléphant d'Afrique | Le requin-baleine | La girafe
Combien y a-t-il de minutes dans deux heures ? | 120 | 100 | 140 | 160
Quelle est la capitale de l'Espagne ? | Madrid | Barcelone | Séville | Valence
Qui a écrit « Les Misérables » ? | Victor Hugo | Émile Zola | Molière | Jules Verne
Quel gaz les humains doivent-ils respirer pour vivre ? | L'oxygène | L'hélium | Le méthane | L'hydrogène
Sur quel continent se trouve l'Égypte ? | Afrique | Europe | Océanie | Amérique
Quel est l'organe qui pompe le sang ? | Le cœur | Le foie | Le poumon | L'estomac
Combien de jours compte une année bissextile ? | 366 | 365 | 364 | 367
Quelle couleur obtient-on en mélangeant du bleu et du jaune en peinture ? | Vert | Violet | Orange | Marron
Dans quelle ville se trouve la statue de la Liberté ? | New York | Los Angeles | Chicago | Washington
Comment s'appelle le petit de la vache ? | Le veau | Le poulain | L'agneau | Le faon
Quel pays a pour capitale Tokyo ? | Japon | Chine | Corée du Sud | Thaïlande
Combien de cordes a un violon ? | 4 | 5 | 6 | 8
Quel est le plus haut sommet du monde au-dessus de la mer ? | L'Everest | Le K2 | Le mont Blanc | Le Kilimandjaro
Qui est l'auteur des fables « Le Corbeau et le Renard » et « La Cigale et la Fourmi » ? | Jean de La Fontaine | Charles Perrault | Voltaire | Jean Racine
Combien de continents les anneaux olympiques représentent-ils ? | 5 | 4 | 6 | 7
Quelle est la monnaie du Royaume-Uni ? | La livre sterling | L'euro | Le dollar | Le franc
Quel insecte fabrique le miel ? | L'abeille | La guêpe | La fourmi | Le papillon
Quel est le satellite naturel de la Terre ? | La Lune | Le Soleil | Mars | Titan
Dans quel sport utilise-t-on une raquette et un volant ? | Le badminton | Le tennis | Le squash | Le padel
Quel fleuve traverse Paris ? | La Seine | La Loire | Le Rhône | La Garonne
Quel est le résultat de 9 × 8 ? | 72 | 64 | 81 | 70
Quelle héroïne de conte perd une pantoufle de verre ? | Cendrillon | Blanche-Neige | La Belle au bois dormant | Raiponce
Dans quel pays se trouvent les pyramides de Gizeh ? | Égypte | Mexique | Maroc | Pérou
Quelle est la planète surnommée « la planète rouge » ? | Mars | Vénus | Saturne | Jupiter
Combien de pattes a une araignée ? | 8 | 6 | 10 | 12
Quel métal est attiré par un aimant ? | Le fer | L'or | L'aluminium | Le cuivre
Qui est le créateur d'Astérix avec Albert Uderzo ? | René Goscinny | Hergé | Franquin | Morris
Quelle est la capitale de l'Allemagne ? | Berlin | Munich | Francfort | Hambourg
Quel mois ne compte que 28 ou 29 jours ? | Février | Janvier | Avril | Novembre
Quel empereur français a été vaincu à Waterloo ? | Napoléon Ier | Napoléon III | Charlemagne | Louis XIV
Quel pays a la forme d'une botte ? | Italie | Grèce | Portugal | Croatie
Comment appelle-t-on un animal qui ne mange que des végétaux ? | Un herbivore | Un carnivore | Un omnivore | Un insectivore
De quel pays vient la pizza ? | Italie | France | Grèce | États-Unis
Quelle est la capitale du Portugal ? | Lisbonne | Porto | Faro | Coimbra
Combien de pattes a un insecte ? | 6 | 8 | 4 | 10
Quel animal est surnommé le roi de la savane ? | Le lion | L'éléphant | Le léopard | Le rhinocéros
Quelle est la couleur de l'émeraude ? | Vert | Rouge | Bleu | Jaune
Combien y a-t-il de lettres dans l'alphabet français ? | 26 | 24 | 25 | 28
Dans quelle ville se trouve le Colisée ? | Rome | Athènes | Naples | Florence
Quel est le contraire de « concave » ? | Convexe | Plat | Creux | Droit
Quel pays a pour capitale Athènes ? | Grèce | Turquie | Chypre | Bulgarie
Combien de secondes y a-t-il dans une minute ? | 60 | 100 | 30 | 90
Quel fruit séché appelle-t-on un pruneau ? | La prune | Le raisin | L'abricot | La figue
Dans quel sport marque-t-on des essais ? | Le rugby | Le handball | Le basket | Le hockey sur glace
Quelle est la capitale de la Belgique ? | Bruxelles | Anvers | Liège | Bruges
Comment s'appelle le petit du cheval ? | Le poulain | Le veau | L'ânon | Le faon
Quelle saison vient après l'été ? | L'automne | L'hiver | Le printemps | La mousson
Quel célèbre monument parisien a été construit pour l'Exposition universelle de 1889 ? | La tour Eiffel | L'Arc de triomphe | Le Panthéon | Le Sacré-Cœur
Combien font 12 × 12 ? | 144 | 124 | 132 | 156
Dans quel pays vivent les kangourous à l'état sauvage ? | Australie | Afrique du Sud | Argentine | Inde
Quel instrument à clavier a des touches noires et blanches ? | Le piano | La trompette | La guitare | La batterie
Quel est le nom du sorcier à lunettes inventé par J. K. Rowling ? | Harry Potter | Ron Weasley | Merlin | Gandalf
Quel sens utilise-t-on avec le nez ? | L'odorat | Le goût | Le toucher | L'ouïe
Combien de côtés a un triangle ? | 3 | 4 | 5 | 6
Quel est l'ingrédient principal du pain ? | La farine | Le sucre | Le riz | Le maïs
Quelle est la capitale du Royaume-Uni ? | Londres | Manchester | Liverpool | Dublin
Quel animal fabrique des toiles pour attraper ses proies ? | L'araignée | La fourmi | Le scorpion | Le mille-pattes
Combien de mois compte une année ? | 12 | 10 | 11 | 13
Quel pays est célèbre pour ses tulipes et ses moulins ? | Pays-Bas | Suisse | Norvège | Irlande
Combien de cordes a une guitare classique ? | 6 | 4 | 5 | 8
Dans quel océan se trouve l'archipel d'Hawaï ? | Le Pacifique | L'Atlantique | L'océan Indien | L'Arctique
Quel chien de bande dessinée accompagne Tintin ? | Milou | Idéfix | Rantanplan | Snoopy
Combien de roues a un tricycle ? | 3 | 2 | 4 | 1
Quelle langue parle-t-on majoritairement en Argentine ? | L'espagnol | Le portugais | L'italien | L'anglais
À quelle température l'eau pure gèle-t-elle au niveau de la mer ? | 0 °C | 10 °C | -10 °C | 4 °C
Quel est le plus grand félin du monde ? | Le tigre | Le lion | Le jaguar | Le léopard
Quel oiseau nocturne est aussi appelé « dame blanche » ? | La chouette effraie | Le hibou grand-duc | La chauve-souris | Le corbeau
Comment s'appelle la maison de glace des Inuits ? | Un igloo | Une yourte | Un tipi | Une isba
Quel jour fête-t-on Noël en France ? | Le 25 décembre | Le 31 décembre | Le 1er janvier | Le 6 décembre
Qui est le frère jumeau de Romulus dans la légende ? | Rémus | Brutus | César | Énée
Quelle ville est surnommée « la Ville Lumière » ? | Paris | Lyon | New York | Las Vegas
Quel légume fait pleurer quand on l'épluche ? | L'oignon | La carotte | Le navet | Le poireau
Combien de zéros y a-t-il dans un million ? | 6 | 5 | 7 | 9
Quel pays a inventé les sushis tels qu'on les connaît aujourd'hui ? | Japon | Chine | Vietnam | Thaïlande
Quelle partie de la plante se trouve le plus souvent sous la terre ? | La racine | La feuille | La fleur | Le pistil
Sur quel continent se trouve l'Inde ? | Asie | Afrique | Europe | Océanie
Quel est le symbole de la paix le plus connu parmi ces oiseaux ? | La colombe | L'aigle | Le corbeau | Le faucon
Quel continent est entouré par l'océan Austral ? | L'Antarctique | L'Europe | L'Asie | L'Amérique
Quel animal dort parfois debout et a une crinière ? | Le cheval | La vache | Le mouton | Le cochon
Comment appelle-t-on un bébé grenouille ? | Un têtard | Un alevin | Une larve | Un axolotl
Quelle machine Gutenberg a-t-il perfectionnée en Europe ? | L'imprimerie | La machine à vapeur | Le télescope | Le moulin à vent
Quelle figure géométrique n'a ni côté ni angle ? | Le cercle | Le carré | Le losange | Le rectangle
Quel plat italien se prépare avec des feuilles de pâte superposées ? | Les lasagnes | Le risotto | La polenta | Les gnocchis
Quelle est la capitale de la Russie ? | Moscou | Saint-Pétersbourg | Kazan | Kiev
Où vivent les abeilles domestiques élevées par un apiculteur ? | Une ruche | Une fourmilière | Un terrier | Une volière
Quel héros vole aux riches pour donner aux pauvres ? | Robin des Bois | Zorro | Ivanhoé | D'Artagnan
Quel est le plus grand pays d'Amérique du Sud ? | Brésil | Argentine | Pérou | Colombie
Quel appareil sert à regarder les étoiles de plus près ? | Le télescope | Le microscope | Le périscope | Le stéthoscope
`,

// ----- Niveau 2 : moyen -----
`
Quelle est la capitale de l'Australie ? | Canberra | Sydney | Melbourne | Perth
En quelle année l'homme a-t-il marché sur la Lune pour la première fois ? | 1969 | 1959 | 1972 | 1965
Quel est le symbole chimique de l'or ? | Au | Or | Ag | Go
Qui a peint « La Nuit étoilée » ? | Vincent van Gogh | Claude Monet | Paul Cézanne | Paul Gauguin
Combien d'os compte environ le squelette d'un adulte ? | 206 | 156 | 256 | 306
Quelle est la capitale du Canada ? | Ottawa | Toronto | Montréal | Vancouver
Quel physicien est l'auteur de la théorie de la relativité ? | Albert Einstein | Isaac Newton | Niels Bohr | Galilée
Dans quel pays se trouve le Machu Picchu ? | Pérou | Chili | Bolivie | Mexique
Quelle est la plus grande planète du système solaire ? | Jupiter | Saturne | Neptune | Uranus
Qui a écrit « Le Petit Prince » ? | Antoine de Saint-Exupéry | Albert Camus | Marcel Pagnol | Jules Verne
En quelle année le mur de Berlin est-il tombé ? | 1989 | 1985 | 1991 | 1979
Quel est le plus grand désert chaud du monde ? | Le Sahara | Le Gobi | Le Kalahari | L'Atacama
Qui a composé la « Lettre à Élise » ? | Beethoven | Mozart | Bach | Chopin
Quel pays a gagné la Coupe du monde de football 2018 ? | France | Croatie | Brésil | Allemagne
Quelle est la capitale de la Turquie ? | Ankara | Istanbul | Izmir | Antalya
Quel savant a mis au point le vaccin contre la rage ? | Louis Pasteur | Marie Curie | Alexander Fleming | Robert Koch
Quel est le plus petit État du monde ? | Le Vatican | Monaco | Saint-Marin | Malte
Combien de cases compte un échiquier ? | 64 | 81 | 100 | 49
Dans quelle ville se trouve le musée du Prado ? | Madrid | Barcelone | Lisbonne | Rome
Quel navigateur a atteint l'Amérique en 1492 ? | Christophe Colomb | Vasco de Gama | Magellan | Jacques Cartier
Quel gaz est le plus abondant dans l'air ? | L'azote | L'oxygène | Le dioxyde de carbone | L'argon
Quel dieu grec est le maître de la mer ? | Poséidon | Zeus | Hadès | Arès
Qui a écrit « Roméo et Juliette » ? | William Shakespeare | Charles Dickens | Oscar Wilde | Lord Byron
Quel est le plus long fleuve de France ? | La Loire | La Seine | Le Rhône | La Garonne
À quelle température l'eau bout-elle au niveau de la mer ? | 100 °C | 90 °C | 110 °C | 120 °C
Quelle ville a accueilli les Jeux olympiques d'été de 2016 ? | Rio de Janeiro | Londres | Pékin | Tokyo
Quel roi de France était surnommé le Roi-Soleil ? | Louis XIV | Louis XIII | Louis XVI | François Ier
Quel mammifère est capable de voler ? | La chauve-souris | L'écureuil roux | Le lémurien | La loutre
Après le Soleil, quelle est l'étoile la plus proche de la Terre ? | Proxima du Centaure | Sirius | Bételgeuse | L'étoile polaire
Dans quel pays est née la marque de voitures Toyota ? | Japon | Corée du Sud | Chine | États-Unis
Quel instrument sert à mesurer les tremblements de terre ? | Le sismographe | Le baromètre | L'hygromètre | L'anémomètre
Qui a réalisé le film « Titanic » sorti en 1997 ? | James Cameron | Steven Spielberg | Ridley Scott | George Lucas
Quelle est la capitale du Maroc ? | Rabat | Casablanca | Marrakech | Fès
Quel nombre vient juste après 13 dans la liste des nombres premiers ? | 17 | 15 | 14 | 19
Quel parfum célèbre Coco Chanel a-t-elle lancé en 1921 ? | N° 5 | Shalimar | J'adore | Opium
Qui a été le premier président de la Cinquième République française ? | Charles de Gaulle | Georges Pompidou | François Mitterrand | René Coty
Quel est le plus grand pays du monde par la superficie ? | Russie | Canada | Chine | États-Unis
De quelle couleur est le maillot du leader du Tour de France ? | Jaune | Vert | Blanc à pois rouges | Rose
Quel mathématicien grec a donné son nom à un théorème sur le triangle rectangle ? | Pythagore | Euclide | Archimède | Platon
Quel pays a offert la statue de la Liberté aux États-Unis ? | France | Royaume-Uni | Italie | Espagne
Comment s'appelle la couche de gaz qui entoure la Terre ? | L'atmosphère | La lithosphère | Le manteau | L'hydrosphère
Dans quelle mer se jette le Rhône ? | La Méditerranée | La mer du Nord | La mer Noire | La Baltique
Quel peintre espagnol a peint « Guernica » ? | Pablo Picasso | Salvador Dalí | Joan Miró | Francisco de Goya
Quelle vitamine le corps fabrique-t-il grâce au soleil ? | La vitamine D | La vitamine C | La vitamine A | La vitamine B12
Quel sorcier est le directeur de Poudlard au début de « Harry Potter » ? | Albus Dumbledore | Severus Rogue | Sirius Black | Rubeus Hagrid
Quelle est la capitale de la Suisse ? | Berne | Genève | Zurich | Lausanne
Qui a écrit « Le Tour du monde en quatre-vingts jours » ? | Jules Verne | Alexandre Dumas | Victor Hugo | Guy de Maupassant
Quel est le symbole chimique du fer ? | Fe | Fr | F | Ir
Combien de dents compte la dentition complète d'un adulte ? | 32 | 28 | 30 | 36
Quel pays a remporté la Coupe du monde de football 2022 ? | Argentine | France | Maroc | Croatie
Quelle est la plus haute montagne de France ? | Le mont Blanc | Le Vignemale | La Meije | Le mont Ventoux
Qui a écrit « Le Malade imaginaire » ? | Molière | Racine | Corneille | Beaumarchais
Dans quel pays se trouve le Taj Mahal ? | Inde | Pakistan | Iran | Bangladesh
Quelle planète est connue pour ses grands anneaux visibles ? | Saturne | Mars | Vénus | Mercure
Quel est le plus grand pays d'Afrique par la superficie ? | Algérie | Égypte | Nigeria | Afrique du Sud
Qui a été le premier homme à voyager dans l'espace ? | Youri Gagarine | Neil Armstrong | Buzz Aldrin | John Glenn
En quelle année a commencé la Première Guerre mondiale ? | 1914 | 1912 | 1918 | 1939
Quel fleuve traverse Londres ? | La Tamise | La Severn | Le Rhin | La Clyde
Quel peintre a réalisé la série des « Nymphéas » ? | Claude Monet | Auguste Renoir | Édouard Manet | Edgar Degas
Quelle est la capitale de l'Argentine ? | Buenos Aires | Santiago | Montevideo | Lima
Combien de points vaut un panier marqué derrière la grande ligne au basket ? | 3 | 2 | 1 | 4
Quel organe filtre le sang pour produire l'urine ? | Le rein | Le foie | Le cœur | La rate
Quel est le plus petit nombre premier ? | 2 | 1 | 3 | 0
Qui est le dieu suprême de la mythologie grecque ? | Zeus | Apollon | Hermès | Héphaïstos
Dans quel pays a été inventée la poudre à canon ? | Chine | Italie | Allemagne | Égypte
Quel détective vit au 221B Baker Street ? | Sherlock Holmes | Hercule Poirot | Arsène Lupin | Jules Maigret
Quelle est la monnaie du Japon ? | Le yen | Le yuan | Le won | Le baht
Quelle mer se trouve entre l'Europe et l'Afrique ? | La Méditerranée | La mer Noire | La mer Rouge | La mer Baltique
Qui a réalisé « E.T., l'extraterrestre » ? | Steven Spielberg | George Lucas | James Cameron | Tim Burton
Quelle est la capitale de la Pologne ? | Varsovie | Cracovie | Gdansk | Poznan
Quel roi de France a été guillotiné en 1793 ? | Louis XVI | Louis XV | Charles X | Louis-Philippe
Comment appelle-t-on un angle qui mesure exactement 90 degrés ? | Un angle droit | Un angle aigu | Un angle obtus | Un angle plat
Quel animal est le plus grand primate vivant ? | Le gorille | Le chimpanzé | L'orang-outan | Le babouin
Dans quelle ville se trouve le Parthénon antique ? | Athènes | Rome | Sparte | Istanbul
Quel héros grec a pour point faible son talon ? | Achille | Hercule | Ulysse | Thésée
Qui a écrit « Germinal » ? | Émile Zola | Gustave Flaubert | Honoré de Balzac | Stendhal
Quel vaisseau sanguin ramène le sang vers le cœur ? | La veine | L'artère | Le nerf | Le tendon
Quel pays a pour capitale Nairobi ? | Kenya | Tanzanie | Ouganda | Éthiopie
Quel sport a rendu célèbre Rafael Nadal ? | Le tennis | Le golf | Le football | Le cyclisme
Quel groupe anglais a chanté « Yesterday » et « Let It Be » ? | The Beatles | The Rolling Stones | Queen | Pink Floyd
Combien d'étoiles compte le drapeau des États-Unis ? | 50 | 48 | 52 | 13
Qui a peint « Les Tournesols » ? | Vincent van Gogh | Claude Monet | Henri Matisse | Paul Klee
Quel est le plus haut sommet d'Afrique ? | Le Kilimandjaro | Le mont Kenya | L'Atlas | Le Ruwenzori
Quel scientifique anglais est associé à la théorie de l'évolution ? | Charles Darwin | Isaac Newton | Stephen Hawking | Michael Faraday
Dans quelle ville se trouve la Maison-Blanche ? | Washington | New York | Boston | Philadelphie
Combien de temps la Terre met-elle pour faire le tour du Soleil ? | Environ 365 jours | Environ 30 jours | Environ 24 heures | Environ 100 jours
De quel pays le flamenco est-il originaire ? | Espagne | Italie | Argentine | Brésil
Quel peuple nordique est célèbre pour ses drakkars ? | Les Vikings | Les Romains | Les Huns | Les Francs
Quelle est la capitale de la Suède ? | Stockholm | Oslo | Copenhague | Helsinki
Quel métal a pour symbole chimique Ag ? | L'argent | L'or | L'aluminium | Le cuivre
Qui a écrit « Les Trois Mousquetaires » ? | Alexandre Dumas | Victor Hugo | Jules Verne | Théophile Gautier
Quel est l'océan qui borde la côte ouest de la France ? | L'Atlantique | Le Pacifique | L'Arctique | L'océan Indien
Quelle femme a guidé les Français contre les Anglais à Orléans en 1429 ? | Jeanne d'Arc | Aliénor d'Aquitaine | Catherine de Médicis | Anne de Bretagne
Quel est le plus long mur de défense du monde ? | La Grande Muraille de Chine | Le mur d'Hadrien | La ligne Maginot | Le mur de Berlin
Combien de planètes compte le système solaire ? | 8 | 7 | 9 | 10
Dans quel pays se trouve la ville de Marrakech ? | Maroc | Tunisie | Algérie | Égypte
Soleil exclu, quelle est l'étoile la plus brillante du ciel nocturne ? | Sirius | L'étoile polaire | Bételgeuse | Véga
Quelle actrice a joué le rôle d'Amélie Poulain dans le film de 2001 ? | Audrey Tautou | Marion Cotillard | Juliette Binoche | Isabelle Adjani
Quel arbre produit des glands ? | Le chêne | Le hêtre | Le sapin | Le bouleau
Quel mot désigne un mot qui se lit dans les deux sens, comme « kayak » ? | Un palindrome | Une anagramme | Un synonyme | Un acronyme
`,

// ----- Niveau 3 : difficile -----
`
Quelle est la capitale de la Nouvelle-Zélande ? | Wellington | Auckland | Christchurch | Hamilton
Quel est le symbole chimique du sodium ? | Na | So | S | Sn
En quelle année l'Empire romain d'Occident est-il tombé ? | 476 | 410 | 800 | 1453
Qui a découvert la pénicilline ? | Alexander Fleming | Louis Pasteur | Edward Jenner | Joseph Lister
Quel est le lac le plus profond du monde ? | Le lac Baïkal | Le lac Tanganyika | Le lac Supérieur | Le lac Victoria
Qui a écrit « Crime et Châtiment » ? | Fiodor Dostoïevski | Léon Tolstoï | Anton Tchekhov | Nicolas Gogol
Quel organe produit l'insuline ? | Le pancréas | Le foie | La rate | Le rein
Dans quelle ville Mozart est-il né ? | Salzbourg | Vienne | Munich | Prague
Combien de temps environ la lumière du Soleil met-elle pour atteindre la Terre ? | 8 minutes | 8 secondes | 40 minutes | 2 heures
Quelle est la capitale du Kazakhstan ? | Astana | Almaty | Bichkek | Tachkent
Quel traité a mis fin officiellement à la guerre entre l'Allemagne et les Alliés en 1919 ? | Le traité de Versailles | Le traité de Rome | Le traité de Vienne | Le traité de Verdun
Qui a sculpté « Le Penseur » ? | Auguste Rodin | Camille Claudel | Michel-Ange | Antoine Bourdelle
Dans quel pays se trouve le lac Titicaca, avec le Pérou ? | Bolivie | Chili | Équateur | Colombie
Quelle planète tourne sur elle-même presque couchée sur le côté ? | Uranus | Neptune | Saturne | Mars
Qui a composé « Les Quatre Saisons » ? | Antonio Vivaldi | Johann Sebastian Bach | Giuseppe Verdi | Joseph Haydn
Dans quel pays se trouve le temple d'Angkor Vat ? | Cambodge | Thaïlande | Vietnam | Laos
Quel est l'élément chimique le plus abondant de l'Univers ? | L'hydrogène | L'hélium | Le carbone | L'oxygène
Qui a été la première femme à recevoir un prix Nobel ? | Marie Curie | Rosa Parks | Simone Veil | Ada Lovelace
Quelle bataille Guillaume le Conquérant a-t-il remportée en 1066 ? | Hastings | Azincourt | Bouvines | Poitiers
Quel est le plus grand organe du corps humain ? | La peau | Le foie | Le poumon | L'intestin
Quelle est la capitale du Brésil ? | Brasilia | Rio de Janeiro | São Paulo | Salvador
Quel philosophe a écrit « Je pense, donc je suis » ? | René Descartes | Blaise Pascal | Jean-Jacques Rousseau | Voltaire
Combien de symphonies Beethoven a-t-il achevées ? | 9 | 7 | 12 | 41
Quel détroit sépare l'Espagne du Maroc ? | Gibraltar | Le Bosphore | Magellan | Ormuz
Quel astronome a placé le Soleil au centre du système solaire au XVIe siècle ? | Nicolas Copernic | Ptolémée | Isaac Newton | Edmond Halley
Quel réalisateur a tourné « 2001, l'Odyssée de l'espace » ? | Stanley Kubrick | Ridley Scott | Alfred Hitchcock | Andreï Tarkovski
Quel mot désigne un triangle dont les trois côtés sont différents ? | Scalène | Isocèle | Équilatéral | Trapèze
Dans quelle ville se trouve la basilique Sainte-Sophie ? | Istanbul | Athènes | Rome | Jérusalem
Quelle guerre a opposé le Nord et le Sud des États-Unis à partir de 1861 ? | La guerre de Sécession | La guerre d'Indépendance | La guerre de Corée | La guerre de Sept Ans
Quel oiseau est le plus grand du monde ? | L'autruche | L'albatros | Le condor | L'émeu
Quelle est la grande galaxie spirale la plus proche de la nôtre ? | Andromède | Le Sombrero | Le Tourbillon | Le Cigare
Qui a peint le plafond de la chapelle Sixtine ? | Michel-Ange | Raphaël | Botticelli | Le Caravage
Quelle est la langue la plus parlée en Autriche ? | L'allemand | Le hongrois | L'autrichien | L'italien
Dans quelle mythologie trouve-t-on le dieu Anubis ? | Égyptienne | Grecque | Nordique | Inca
Quelle est la valeur de la racine carrée de 196 ? | 14 | 13 | 16 | 12
Quelle ville est la capitale de l'Écosse ? | Édimbourg | Glasgow | Aberdeen | Inverness
Quel chimiste russe a publié en 1869 un tableau périodique des éléments ? | Dmitri Mendeleïev | Antoine Lavoisier | John Dalton | Niels Bohr
Qui a écrit « 1984 » ? | George Orwell | Aldous Huxley | Ray Bradbury | H. G. Wells
Sur quelle île se trouve la ville de Palerme ? | La Sicile | La Sardaigne | La Corse | La Crète
En quelle année la Révolution russe d'Octobre a-t-elle eu lieu ? | 1917 | 1905 | 1922 | 1914
Quel fleuve traverse Vienne, Budapest et Belgrade ? | Le Danube | Le Rhin | L'Elbe | La Vistule
Quel peintre est connu pour ses montres molles ? | Salvador Dalí | René Magritte | Joan Miró | Max Ernst
Combien de temps dure officiellement un match de rugby à XV ? | 80 minutes | 90 minutes | 70 minutes | 60 minutes
Quel scientifique a formulé la loi de la gravitation universelle ? | Isaac Newton | Albert Einstein | Galilée | Johannes Kepler
Quel pays est surnommé « le pays du Matin calme » ? | Corée | Japon | Chine | Mongolie
Quelle est la capitale du Vietnam ? | Hanoï | Hô Chi Minh-Ville | Hué | Da Nang
Qui a écrit « Madame Bovary » ? | Gustave Flaubert | Stendhal | Honoré de Balzac | Émile Zola
En quelle année l'expédition de Magellan est-elle partie pour le premier tour du monde ? | 1519 | 1492 | 1588 | 1610
Quel est le symbole chimique du potassium ? | K | P | Po | Pt
Quelle est la capitale du Pérou ? | Lima | Cuzco | Quito | Arequipa
Quel compositeur français est l'auteur du « Boléro » ? | Maurice Ravel | Claude Debussy | Erik Satie | Camille Saint-Saëns
Dans quel pays se trouve le mont Fuji ? | Japon | Chine | Corée du Sud | Philippines
Quel empereur romain a légalisé le christianisme avec l'édit de Milan en 313 ? | Constantin | Néron | Auguste | Trajan
Sur quelle île est né Napoléon Bonaparte ? | La Corse | La Sardaigne | L'île d'Elbe | Malte
Qui a peint « Le Cri » ? | Edvard Munch | Gustav Klimt | Vincent van Gogh | Egon Schiele
Quel vaisseau de la mission Apollo a été victime d'une explosion en route vers la Lune en 1970 ? | Apollo 13 | Apollo 11 | Apollo 8 | Apollo 17
Quel est le plus grand pays d'Amérique centrale par la superficie ? | Nicaragua | Costa Rica | Panama | Guatemala
Qui a écrit « Les Fleurs du mal » ? | Charles Baudelaire | Arthur Rimbaud | Paul Verlaine | Stéphane Mallarmé
Quel muscle sépare la poitrine de l'abdomen ? | Le diaphragme | Le deltoïde | Le biceps | Le trapèze
Quelle est la capitale de la Hongrie ? | Budapest | Bucarest | Belgrade | Prague
En quelle année les États-Unis ont-ils déclaré leur indépendance ? | 1776 | 1789 | 1763 | 1812
Quelle est l'unité de mesure de la résistance électrique ? | L'ohm | Le volt | Le watt | L'ampère
Quel dieu nordique manie le marteau Mjöllnir ? | Thor | Odin | Loki | Freyr
Quel pays a pour capitale Reykjavik ? | Islande | Norvège | Finlande | Estonie
Qui a réalisé « Psychose » en 1960 ? | Alfred Hitchcock | Orson Welles | Billy Wilder | Stanley Kubrick
Quelle partie de l'œil donne sa couleur ? | L'iris | La rétine | La cornée | Le cristallin
Quelle reine d'Égypte a eu une relation avec Jules César et Marc Antoine ? | Cléopâtre VII | Néfertiti | Hatchepsout | Néfertari
Dans quelle ville se trouve le musée de l'Ermitage ? | Saint-Pétersbourg | Moscou | Vienne | Berlin
Quel est le plus long fleuve d'Europe ? | La Volga | Le Danube | Le Rhin | Le Dniepr
Qui a écrit « L'Étranger » ? | Albert Camus | Jean-Paul Sartre | André Gide | André Malraux
Quelle chercheuse britannique dirigeait le travail du « cliché 51 » sur l'ADN, en 1952 ? | Rosalind Franklin | Marie Curie | Ada Lovelace | Jane Goodall
Quelle est la somme des angles d'un triangle ? | 180 degrés | 90 degrés | 270 degrés | 360 degrés
Quel pays a pour capitale Addis-Abeba ? | Éthiopie | Somalie | Soudan | Kenya
Quel navire réputé insubmersible a coulé en avril 1912 ? | Le Titanic | Le Lusitania | Le Bismarck | L'Olympic
Qui a composé « Le Lac des cygnes » ? | Piotr Tchaïkovski | Igor Stravinsky | Franz Liszt | Antonín Dvořák
Quel gaz les plantes absorbent-elles pour la photosynthèse ? | Le dioxyde de carbone | L'azote | L'hélium | L'ozone
Sur quelle île se trouve la ville de Jakarta ? | Java | Sumatra | Bornéo | Bali
Quel mur, construit en Grande-Bretagne, marquait la frontière nord de l'Empire romain ? | Le mur d'Hadrien | Le mur d'Aurélien | Le mur de Servius | Le limes de Trajan
Quel philosophe grec a été condamné à boire la ciguë ? | Socrate | Platon | Aristote | Diogène
Quel est le sport national traditionnel du Japon, opposant deux lutteurs ? | Le sumo | Le judo | Le karaté | Le kendo
Quelle mer borde la ville d'Odessa ? | La mer Noire | La mer Caspienne | La mer d'Azov | La mer Égée
Qui a été assassiné aux ides de mars en 44 avant J.-C. ? | Jules César | Auguste | Pompée | Marc Antoine
Quelle roche naît de la transformation du calcaire sous l'effet de la chaleur et de la pression ? | Le marbre | Le basalte | Le granite | L'ardoise
Qui a écrit « Les Liaisons dangereuses » ? | Pierre Choderlos de Laclos | Denis Diderot | Marivaux | Stendhal
Dans quelle ville a été assassiné l'archiduc François-Ferdinand en 1914 ? | Sarajevo | Vienne | Belgrade | Budapest
Quel chiffre romain représente 500 ? | D | C | L | M
Quelle est la planète la plus chaude du système solaire ? | Vénus | Mercure | Mars | Jupiter
Quel pays a pour capitale Bogota ? | Colombie | Venezuela | Équateur | Bolivie
Qui a peint « La Naissance de Vénus », vers 1485 ? | Sandro Botticelli | Raphaël | Titien | Léonard de Vinci
Dans quel pays coule principalement le fleuve Gange ? | Inde | Pakistan | Chine | Népal
Quel nom porte la peur des araignées ? | L'arachnophobie | L'acrophobie | La claustrophobie | L'ophiophobie
Quel président américain a été assassiné dans un théâtre en 1865 ? | Abraham Lincoln | John F. Kennedy | James Garfield | Andrew Jackson
Combien de cœurs possède une pieuvre ? | 3 | 1 | 2 | 8
Quelle est la capitale de la Roumanie ? | Bucarest | Budapest | Sofia | Chisinau
Quel Italien a observé les quatre grandes lunes de Jupiter en 1610 ? | Galilée | Léonard de Vinci | Giordano Bruno | Cassini
Quelle chaîne de montagnes sépare traditionnellement l'Europe de l'Asie en Russie ? | L'Oural | Le Caucase | L'Altaï | Les Carpates
Dans quel roman trouve-t-on le capitaine Achab ? | Moby Dick | L'Île au trésor | Robinson Crusoé | Vingt mille lieues sous les mers
Quel pays d'Amérique latine a été dirigé par Fidel Castro ? | Cuba | Venezuela | Chili | Nicaragua
Quelle est la principale matière première du verre ? | Le sable | L'argile | Le calcaire | Le charbon
Quel architecte a conçu la pyramide du Louvre ? | Ieoh Ming Pei | Jean Nouvel | Le Corbusier | Renzo Piano
`,

// ----- Niveau 4 : expert -----
`
Quelle est la capitale du Bhoutan ? | Thimphou | Katmandou | Dacca | Paro
En quelle année Constantinople a-t-elle été prise par les Ottomans ? | 1453 | 1492 | 1389 | 1204
Quel est le symbole chimique du tungstène ? | W | Tu | T | Tg
Quel est l'os le plus petit du corps humain ? | L'étrier | Le marteau | L'enclume | La rotule
Qui a écrit « Don Quichotte » ? | Miguel de Cervantès | Lope de Vega | Federico García Lorca | Dante
Quelle est la plus grande lune de Saturne ? | Titan | Ganymède | Europe | Triton
Quelle est la capitale du Burkina Faso ? | Ouagadougou | Bamako | Niamey | Lomé
Quel peintre a réalisé « La Jeune Fille à la perle » ? | Johannes Vermeer | Rembrandt | Frans Hals | Jan van Eyck
Quel traité a partagé l'empire de Charlemagne en 843 ? | Le traité de Verdun | Le traité de Troyes | Le traité de Tordesillas | Le traité de Westphalie
Quelle est la profondeur approximative de la fosse des Mariannes ? | 11 000 m | 5 000 m | 8 000 m | 15 000 m
Qui a composé l'opéra « Carmen » ? | Georges Bizet | Giuseppe Verdi | Jules Massenet | Charles Gounod
Quel mathématicien a démontré le dernier théorème de Fermat ? | Andrew Wiles | Grigori Perelman | Henri Poincaré | Leonhard Euler
Dans quel pays se trouve la ville antique de Pétra ? | Jordanie | Syrie | Liban | Iran
Quel élément chimique a pour numéro atomique 6 ? | Le carbone | L'azote | L'oxygène | Le bore
Qui a écrit « Cent ans de solitude » ? | Gabriel García Márquez | Pablo Neruda | Jorge Luis Borges | Mario Vargas Llosa
Quelle est la capitale de la Mongolie ? | Oulan-Bator | Astana | Oulan-Oude | Lhassa
Quel pharaon est associé à la grande pyramide de Gizeh ? | Khéops | Khéphren | Ramsès II | Toutânkhamon
Quelle est la capitale de l'Érythrée ? | Asmara | Djibouti | Addis-Abeba | Khartoum
Qui a réalisé « Les Sept Samouraïs » ? | Akira Kurosawa | Yasujiro Ozu | Hayao Miyazaki | Takeshi Kitano
Quel est le plus long fleuve d'Asie ? | Le Yangzi Jiang | Le Mékong | Le Gange | Le fleuve Jaune
Quel physicien a énoncé le principe d'incertitude en 1927 ? | Werner Heisenberg | Erwin Schrödinger | Max Planck | Paul Dirac
Quelle ville est la capitale législative du Sri Lanka ? | Sri Jayawardenepura Kotte | Kandy | Galle | Jaffna
Quel roi de France a signé l'édit de Nantes en 1598 ? | Henri IV | Henri III | Charles IX | Louis XIII
Quel peintre espagnol a réalisé « Les Ménines » ? | Diego Vélasquez | Francisco de Goya | Le Greco | Murillo
Dans quel pays le fleuve Mékong se jette-t-il dans la mer ? | Vietnam | Cambodge | Thaïlande | Birmanie
Qui a découvert la radioactivité naturelle en 1896 ? | Henri Becquerel | Pierre Curie | Wilhelm Röntgen | Ernest Rutherford
Quelle est la plus grande île du monde (l'Australie est un continent) ? | Le Groenland | La Nouvelle-Guinée | Bornéo | Madagascar
Quel écrivain a créé le détective Hercule Poirot ? | Agatha Christie | Arthur Conan Doyle | Georges Simenon | Gaston Leroux
À quelle dynastie appartenait Henri VIII d'Angleterre ? | Tudor | Stuart | Windsor | Plantagenêt
Quelle est la vitesse approximative du son dans l'air à 20 °C ? | 343 m/s | 150 m/s | 1 000 m/s | 3 000 m/s
Quel compositeur a écrit « Le Sacre du printemps » ? | Igor Stravinsky | Claude Debussy | Maurice Ravel | Piotr Tchaïkovski
Lequel de ces pays n'a jamais été membre de l'Union européenne ? | Norvège | Finlande | Suède | Autriche
Quel est le nom du navire de Charles Darwin ? | Beagle | Endeavour | Victoria | Santa María
Quel philosophe grec a été le maître d'Alexandre le Grand ? | Aristote | Platon | Socrate | Épicure
Quelle roche se forme quand la lave refroidit rapidement à la surface ? | Le basalte | Le granite | Le marbre | Le calcaire
Quel architecte a conçu la Sagrada Família telle qu'on la connaît ? | Antoni Gaudí | Le Corbusier | Oscar Niemeyer | Frank Gehry
Qui a écrit « Le Nom de la rose » ? | Umberto Eco | Italo Calvino | Primo Levi | Dino Buzzati
Quelle ville a donné son nom au traité de 1992 qui a créé l'Union européenne ? | Maastricht | Rome | Lisbonne | Schengen
Quel est le seul métal liquide à température ambiante parmi ceux-ci ? | Le mercure | Le plomb | L'étain | Le zinc
Quelle est la capitale du Suriname ? | Paramaribo | Georgetown | Cayenne | Port-d'Espagne
Quel explorateur norvégien a atteint le pôle Sud le premier ? | Roald Amundsen | Robert Scott | Ernest Shackleton | Fridtjof Nansen
Quelle ville était la capitale principale de l'Empire inca ? | Cuzco | Machu Picchu | Tenochtitlan | Quito
Quel gaz donne à Neptune sa couleur bleue ? | Le méthane | L'ammoniac | L'azote | L'hélium
Quelle est la capitale de la Slovénie ? | Ljubljana | Bratislava | Zagreb | Sarajevo
Qui a écrit « Ulysse », publié en 1922 ? | James Joyce | Samuel Beckett | Virginia Woolf | W. B. Yeats
Quelle est la capitale du Kirghizistan ? | Bichkek | Douchanbé | Tachkent | Achgabat
Qui a écrit « Le Maître et Marguerite » ? | Mikhaïl Boulgakov | Boris Pasternak | Ivan Tourgueniev | Alexandre Soljenitsyne
Quel est le symbole chimique de l'antimoine ? | Sb | An | Sn | At
En quelle année la paix de Westphalie a-t-elle été signée ? | 1648 | 1618 | 1713 | 1598
Quelle est la capitale des Fidji ? | Suva | Apia | Port-Vila | Honiara
Qui a peint « Le Jardin des délices » ? | Jérôme Bosch | Pieter Bruegel l'Ancien | Albrecht Dürer | Jan van Eyck
Quel mathématicien a donné son nom à une hypothèse célèbre sur la fonction zêta ? | Bernhard Riemann | Carl Friedrich Gauss | David Hilbert | Georg Cantor
Quelle bataille de 1571 a opposé la Sainte Ligue à la flotte ottomane ? | Lépante | Trafalgar | Aboukir | Salamine
Quel élément a pour numéro atomique 79 ? | L'or | L'argent | Le platine | Le mercure
Quelle est la capitale du Bénin selon sa Constitution ? | Porto-Novo | Cotonou | Lomé | Abomey
Qui a composé « La Flûte enchantée » ? | Mozart | Rossini | Haydn | Haendel
Quel écrivain japonais a écrit « Le Pavillon d'or » ? | Yukio Mishima | Haruki Murakami | Yasunari Kawabata | Kenzaburo Oe
Quelle lune de Jupiter est connue pour son intense activité volcanique ? | Io | Europe | Callisto | Ganymède
Quel empereur byzantin a fait construire l'actuelle Sainte-Sophie au VIe siècle ? | Justinien | Constantin | Théodose | Héraclius
Quel fleuve forme les chutes Victoria ? | Le Zambèze | Le Congo | Le Nil | Le Limpopo
Qui a réalisé « Le Septième Sceau » ? | Ingmar Bergman | Federico Fellini | Carl Dreyer | Andreï Tarkovski
Quelle hormone est surtout produite par la glande pinéale ? | La mélatonine | L'adrénaline | L'insuline | Le cortisol
Quel pays a pour capitale Windhoek ? | Namibie | Botswana | Zimbabwe | Zambie
Quel philosophe a écrit « Critique de la raison pure » ? | Emmanuel Kant | Friedrich Hegel | Friedrich Nietzsche | Arthur Schopenhauer
Quel traité de 1494 a partagé le Nouveau Monde entre l'Espagne et le Portugal ? | Tordesillas | Utrecht | Cateau-Cambrésis | Madrid
Quelle est l'unité de mesure de l'induction magnétique dans le système international ? | Le tesla | Le henry | Le farad | Le siemens
Quel sommet est le plus haut d'Amérique ? | L'Aconcagua | Le Denali | Le Chimborazo | Le Huascarán
Qui a écrit « La Montagne magique » ? | Thomas Mann | Hermann Hesse | Franz Kafka | Stefan Zweig
Quel scientifique a découvert l'électron en 1897 ? | J. J. Thomson | Ernest Rutherford | James Chadwick | Niels Bohr
Quelle ville antique était la grande rivale de Rome pendant les guerres puniques ? | Carthage | Corinthe | Alexandrie | Syracuse
Quelle est la capitale du Laos ? | Vientiane | Luang Prabang | Phnom Penh | Naypyidaw
Qui a sculpté « L'Extase de sainte Thérèse » ? | Le Bernin | Donatello | Antonio Canova | Benvenuto Cellini
Quel compositeur hongrois a écrit les « Rhapsodies hongroises » ? | Franz Liszt | Béla Bartók | Zoltán Kodály | Johannes Brahms
Dans quel pays se trouve le site de Göbekli Tepe ? | Turquie | Irak | Iran | Syrie
Quel roi de France est mort après un tournoi en 1559 ? | Henri II | François II | Charles IX | Louis XII
Quelle particule, prédite en 1964, a été annoncée découverte au CERN en 2012 ? | Le boson de Higgs | Le neutrino | Le quark top | Le muon
Quelle femme a dirigé Israël comme Première ministre de 1969 à 1974 ? | Golda Meir | Tzipi Livni | Indira Gandhi | Shulamit Aloni
Quel lac est reconnu comme le plus haut lac commercialement navigable du monde ? | Le lac Titicaca | Le lac Baïkal | Le lac Victoria | Le lac Supérieur
Qui a écrit « Les Contes de Canterbury » ? | Geoffrey Chaucer | John Milton | Thomas More | Edmund Spenser
Quelle est la capitale du Turkménistan ? | Achgabat | Douchanbé | Bakou | Samarcande
Quel peintre néerlandais est connu pour ses grilles de rouge, jaune et bleu ? | Piet Mondrian | Theo van Doesburg | Karel Appel | Vincent van Gogh
Quel gaz noble a pour symbole Xe ? | Le xénon | Le krypton | Le néon | Le radon
Quelle bataille de 1805 est une victoire de Napoléon contre les Russes et les Autrichiens ? | Austerlitz | Iéna | Wagram | Friedland
Dans quelle ville se trouve la galerie des Offices ? | Florence | Venise | Milan | Turin
Quel dramaturge norvégien a écrit « Une maison de poupée » ? | Henrik Ibsen | August Strindberg | Knut Hamsun | Bjørnstjerne Bjørnson
Quel détroit sépare l'Asie de l'Amérique ? | Béring | Malacca | Magellan | Cook
Quelle dynastie chinoise a construit l'essentiel de la Grande Muraille visible aujourd'hui ? | Les Ming | Les Han | Les Qing | Les Tang
Qui a découvert la planète Uranus en 1781 ? | William Herschel | Johann Galle | Percival Lowell | Charles Messier
Quel est le plus petit pays d'Afrique continentale par la superficie ? | Gambie | Togo | Rwanda | Eswatini
Quel physicien a proposé un célèbre paradoxe avec un chat dans une boîte ? | Erwin Schrödinger | Werner Heisenberg | Max Born | Wolfgang Pauli
Quel auteur italien a écrit « Le Prince » ? | Nicolas Machiavel | Dante | Pétrarque | Boccace
Quelle mission a déposé le premier engin à se poser en douceur sur la Lune, en 1966 ? | Luna 9 | Surveyor 1 | Apollo 8 | Ranger 7
Quelle est la langue officielle du Suriname ? | Le néerlandais | L'anglais | L'espagnol | Le portugais
Quel roi macédonien était le père d'Alexandre le Grand ? | Philippe II | Antigone | Ptolémée | Cassandre
Quel élément chimique doit son nom au mot grec signifiant « Soleil » ? | L'hélium | Le sélénium | Le lithium | L'hydrogène
Quel romancier a écrit « Voyage au bout de la nuit » ? | Louis-Ferdinand Céline | André Malraux | Marcel Proust | François Mauriac
Quelle île grecque abrite le palais de Cnossos ? | La Crète | Rhodes | Santorin | Corfou
Quelle partie de la cellule produit l'essentiel de son énergie ? | La mitochondrie | Le noyau | Le ribosome | L'appareil de Golgi
Qui a inventé le World Wide Web au CERN en 1989 ? | Tim Berners-Lee | Vint Cerf | Alan Turing | Bill Gates
Quel État américain a été acheté à la Russie en 1867 ? | Alaska | Hawaï | Oregon | Montana
`,
];

// Transforme le texte en liste : QUESTIONS[niveau] = [{ q, choix: [bonne, fausse, fausse, fausse] }]
const QUESTIONS = QUESTIONS_TEXTE.map((bloc) => bloc.trim().split("\n").map((ligne) => {
  const [q, ...choix] = ligne.split("|").map((s) => s.trim());
  return { q, choix };
}));

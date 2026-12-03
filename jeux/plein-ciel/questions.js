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
Quel scientifique a établi le premier tableau périodique des éléments en 1869 ? | Dmitri Mendeleïev | Antoine Lavoisier | John Dalton | Niels Bohr
Qui a écrit « 1984 » ? | George Orwell | Aldous Huxley | Ray Bradbury | H. G. Wells
Sur quelle île se trouve la ville de Palerme ? | La Sicile | La Sardaigne | La Corse | La Crète
En quelle année la Révolution russe d'Octobre a-t-elle eu lieu ? | 1917 | 1905 | 1922 | 1914
Quel fleuve traverse Vienne, Budapest et Belgrade ? | Le Danube | Le Rhin | L'Elbe | La Vistule
Quel peintre est connu pour ses montres molles ? | Salvador Dalí | René Magritte | Joan Miró | Max Ernst
Combien de temps dure officiellement un match de rugby à XV ? | 80 minutes | 90 minutes | 70 minutes | 60 minutes
Quel scientifique a formulé la loi de la gravitation universelle ? | Isaac Newton | Albert Einstein | Galilée | Johannes Kepler
Quel pays est surnommé « le pays du Matin calme » ? | Corée | Japon | Chine | Mongolie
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
Quelle ville était la capitale de l'Empire inca ? | Cuzco | Machu Picchu | Tenochtitlan | Quito
Quel gaz donne à Neptune sa couleur bleue ? | Le méthane | L'ammoniac | L'azote | L'hélium
Quelle est la capitale de la Slovénie ? | Ljubljana | Bratislava | Zagreb | Sarajevo
Qui a écrit « Ulysse », publié en 1922 ? | James Joyce | Samuel Beckett | Virginia Woolf | W. B. Yeats
`,
];

// Transforme le texte en liste : QUESTIONS[niveau] = [{ q, choix: [bonne, fausse, fausse, fausse] }]
const QUESTIONS = QUESTIONS_TEXTE.map((bloc) => bloc.trim().split("\n").map((ligne) => {
  const [q, ...choix] = ligne.split("|").map((s) => s.trim());
  return { q, choix };
}));

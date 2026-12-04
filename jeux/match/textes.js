// =====================================================================
//  LES TEXTES — ce que le jeu comprend, et ce que les gens répondent.
//  Jetons : {il} {Il} elle/il · {e} accord de la personne · {le} la/le · {nom}
//           {te} accord du joueur · {s} la sortie
// =====================================================================

// ----- Comprendre un message écrit : des mots qui font penser à un thème -----
// (texte en minuscules, sans accents ; un mot attrape aussi ses suites : "chat" → "chats")
const MOTS = {
  insulte: ["conn?asse", "con\\b", "conne\\b", "pute", "salope", "debile", "idiot", "ta gueule", "ftg", "abruti", "bouffon", "moche", "grosse vache", "cassos", "ferme la", "nulle?\\b", "pauvre (fille|mec|type)", "batard", "enfoire"],
  lourd: ["t es bonne", "tu es bonne", "t es chaude?", "sexy", "nude", "photo de toi", "dans (mon|ton) lit", "coucher avec", "on baise", "baiser", "seins", "fesses", "ton cul", "sexe", "chez moi ce soir", "viens chez moi", "a poil", "en sous.?vetements", "bebe viens"],
  cru: ["cuni", "cunni", "cunnilingus", "fellation", "tailler une pipe", "faire une pipe", "sucer", "branler", "branlette", "levrette", "sodomi", "gorge profonde", "partouze", "plan a trois", "plan cul", "plan q", "niquer", "nique ", "porno", "porn ", "masturb", "ejacul", "orgasme", "faire jouir", "bander", "ma bite", "ta bite", "une bite", "bite ", "ta chatte", "ton minou", "tes tetons", "en string", "en levrette", "capote", "preservatif", "kamasutra", "faire l amour", "te prendre sauvagement", "te lecher", "je te leche", "te doigter", "doigter"],
  controle: ["tu parles a qui", "t etais ou", "pourquoi tu (reponds|repond) pas", "ton code", "ton mot de passe", "tu sors pas sans", "je t interdis", "t as pas le droit", "tu es a moi", "t es a moi", "jaloux", "jalouse", "tes potes? (mecs|gars)", "je veux savoir ou"],
  ex: ["mon ex", "mon ancienne", "mon ancien", "ex copine", "ex copain", "rupture", "elle m a quitte", "il m a quitte", "m a largue", "on s est separes", "\\bex\\b"],
  argent: ["argent", "thunes?", "riche", "salaire", "euros", "€", "rolex", "lambo", "ferrari", "fric", "crypto", "bitcoin", "invest", "millions?", "porsche", "gagne bien"],
  vantard: ["je suis le meilleur", "je suis la meilleure", "je suis trop beau", "je suis trop belle", "muscles?", "abonnes", "followers", "influenceur", "je suis parfait", "les filles m", "les mecs m", "tout le monde me", "je suis un dieu", "je suis une reine", "on me dit souvent que je suis"],
  compliment: ["belle", "beau\\b", "jolie?", "mignonn?e?", "canon", "magnifique", "sublime", "charmante?", "craquante?", "ton sourire", "tes yeux", "\\bbg\\b", "charme", "adorable", "ravissante?", "trop stylee?"],
  humour: ["mdr", "ptdr", "lol\\b", "haha", "hihi", "xd\\b", "blague", "😂", "🤣", "rigol", "drole", "marrant"],
  sport: ["sport", "foot", "salle", "muscu", "course", "courir", "running", "velo", "basket", "tennis", "natation", "nager", "boxe", "escalade", "yoga", "crossfit", "marathon", "fitness"],
  fete: ["soiree", "fete", "boite", "club\\b", "alcool", "bieres?", "vodka", "shots?", "flash", "cuite", "bourre", "teuf", "apero", "mojito", "cocktails?", "danser", "festival"],
  voyage: ["voyage", "vacances", "partir", "japon", "italie", "espagne", "plage", "avion", "backpack", "road.?trip", "pays", "tokyo", "new york", "bali", "maroc", "portugal", "grece", "londres", "barcelone", "rome\\b", "berlin", "amsterdam", "thailande", "mexique", "\\busa\\b", "etats unis", "canada", "australie", "bresil", "vietnam", "croatie", "istanbul", "lisbonne", "dubai", "senegal", "algerie", "tunisie", "corse", "mauritanie", "mali\\b", "cote d ivoire", "cameroun", "egypte", "turquie", "\\binde\\b", "chine", "coree", "perou", "argentine", "colombie", "cuba", "islande", "norvege", "suede", "irlande", "ecosse", "pologne", "maldives", "madagascar", "la reunion", "guadeloupe", "martinique", "afrique", "asie", "amerique", "europe", "a l etranger"],
  animaux: ["chat", "chien", "animal", "animaux", "chaton", "chiot", "rats?\\b", "souris", "oiseau", "cheval", "lapin", "hamster", "patate"],
  musique: ["musique", "concert", "rap\\b", "rock", "chanson", "chante", "artiste", "playlist", "guitare", "piano", "jazz", "techno", "spotify", "album", "son\\b"],
  cinema: ["film", "cinema", "series?\\b", "netflix", "anime", "manga", "marvel", "acteur", "actrice", "disney", "ghibli", "miyazaki"],
  bouffe: ["manger", "resto", "cuisine", "pizza", "burger", "sushi", "kebab", "pates", "chocolat", "gateau", "faim", "bouffe", "tacos", "ramen", "fromage", "raclette", "croissant", "cuisiner", "recette"],
  famille: ["famille", "ma mere", "mon pere", "maman", "papa", "frere", "soeur", "enfants?", "bebe\\b", "mariage", "marier", "grand.?mere", "neveu", "niece"],
  gaming: ["jeux? video", "\\bjeux?\\b", "play\\b", "playstation", "ps5", "switch", "fortnite", "league", "valorant", "gamer", "console", "minecraft", "zelda", "mario", "fifa", "twitch"],
  nature: ["nature", "rando", "montagne", "foret", "\\bmer\\b", "camping", "jardin", "plantes?", "fleurs?", "lac\\b", "campagne"],
  art: ["\\bart\\b", "musee", "expo", "peinture", "dessin", "photos?\\b", "livres?", "lire\\b", "lecture", "poesie", "poeme", "theatre", "roman", "galerie"],
  mode: ["mode\\b", "fringues", "vetements", "shopping", "sneakers", "sacs?\\b", "\\blook\\b", "maquillage", "marques?", "zara", "gucci", "chaussures"],
  travail: ["travail", "boulot", "taf\\b", "\\bjob", "etudes", "\\bfac\\b", "cours\\b", "ecole", "stage", "bureau", "patron", "metier", "bosse", "infirmi", "etudiant", "\\bprof\\b", "professeu", "developpeu", "\\bdev\\b", "serveu", "vendeu", "ingenieur", "medecin", "comptable", "commercial", "alternance", "master\\b", "licence\\b", "\\bbts\\b", "prepa\\b", "caissi", "livreur", "chauffeur", "coiffeu", "policier", "pompier", "kine\\b", "architecte", "graphiste", "mecanicien", "electricien", "plombier", "boulang"],
  romantique: ["coeur", "❤", "♥", "amour", "romantique", "ame soeur", "destin", "pour toujours", "coup de foudre", "papillons", "tomber amoureu", "se marier", "on se mari", "mariage", "epouser", "ma femme", "mon mari"],
};
// Thèmes dont on peut demander des nouvelles ("et toi, le sport ?")
const SUJETS = ["sport", "fete", "voyage", "animaux", "musique", "cinema", "bouffe", "famille", "gaming", "nature", "art", "mode", "travail", "argent", "romantique"];
const NOMS_THEMES = { sport: "le sport", fete: "la fête", voyage: "les voyages", animaux: "les animaux", musique: "la musique", cinema: "les films et séries", bouffe: "la bouffe", famille: "la famille", gaming: "les jeux vidéo", nature: "la nature", art: "l'art", mode: "la mode", travail: "les études et le travail", argent: "l'argent", romantique: "les histoires d'amour", humour: "l'humour" };

// ----- Ce qu'on répond quand un thème plaît -----
const AIME = {
  sport: ["Attends, tu fais du sport ? Ok, tu montes dans mon estime 💪", "{Un sportif|Une sportive}... j'aime bien 😏"],
  fete: ["Ahh enfin quelqu'un qui sait vivre 🎉", "Toi et moi on va faire des dégâts en soirée."],
  voyage: ["J'ai déjà envie de partir avec toi. C'est grave ?", "Les voyages, mon point faible. Raconte-moi tout."],
  animaux: ["Ok tu viens de gagner 100 points 🐾", "Quelqu'un qui aime les animaux ne peut pas être une mauvaise personne."],
  musique: ["Tu me fais une playlist ? Je juge, attention 🎶", "La musique, c'est toute ma vie. On va bien s'entendre."],
  cinema: ["On est obligé de se faire une soirée film, tu le sais ?", "Tu as bon goût, je note 🎬"],
  bouffe: ["Tu viens de dire les mots magiques 🤤", "Manger, c'est le plus beau moment de la journée. Tu as tout compris."],
  famille: ["C'est beau quelqu'un qui aime sa famille.", "J'aime beaucoup ça. Vraiment."],
  gaming: ["Attends... t'es {gamer|gameuse} ? On peut se marier ?", "Enfin quelqu'un de cultivé 🎮"],
  nature: ["Une rando ensemble, je signe tout de suite 🌿", "La nature, c'est le meilleur endroit du monde."],
  art: ["Tu es quelqu'un de sensible, je le sentais.", "On ira au musée ensemble. C'est une promesse."],
  mode: ["Toi tu as du goût, ça se voit ✨", "Enfin quelqu'un qui comprend l'importance d'une belle paire de chaussures."],
  travail: ["J'aime les gens passionnés par ce qu'ils font.", "C'est trop bien, tu as l'air de savoir où tu vas."],
  argent: ["J'aime les gens ambitieux 😌", "{Ambitieux|Ambitieuse}... ça me plaît."],
  romantique: ["Oh... tu es {un romantique|une romantique}. Mon cœur fond 🥹", "Arrête, tu vas me faire rougir."],
  humour: ["Ahahah ok t'es drôle, c'est validé 😂", "Je ris [tout seul|toute seule] devant mon téléphone, merci."],
};
// ----- … et quand il fait fuir (c'est un red flag) -----
const DETESTE = {
  sport: ["Le sport... très peu pour moi. Mon seul sport, c'est le canapé.", "Ok donc tu vas me parler de protéines toute la soirée ? 😬"],
  fete: ["Les soirées jusqu'à 6h, c'est pas trop moi... 😕", "Hmm. J'ai pas envie de sortir avec quelqu'un qui finit toutes ses soirées dans le caniveau."],
  voyage: ["Moi les voyages, ça me stresse. Je suis bien chez moi."],
  animaux: ["Désolé{e}, les animaux c'est vraiment pas mon truc."],
  musique: ["Ouais... la musique, ça m'intéresse moyen."],
  cinema: ["Les films, je m'endors toujours devant. Désolé{e}."],
  bouffe: ["Je fais attention à ce que je mange, moi..."],
  famille: ["Ouh là, tu me parles déjà de famille ? On se calme 😅"],
  gaming: ["Les jeux vidéo... sérieux ? On a quel âge ? 🙄", "Ah, t'es du genre à passer la nuit sur ta console. Super."],
  nature: ["La nature, les moustiques, la boue... non merci."],
  art: ["Les musées, je trouve ça un peu prise de tête."],
  mode: ["Les marques, le look... c'est tellement superficiel 🙄"],
  travail: ["On peut parler d'autre chose que du boulot ?"],
  argent: ["Ok tu me parles d'argent. Red flag. 🚩", "L'argent, l'argent... c'est tout ce qui compte pour toi ?"],
  romantique: ["Wow, doucement. On s'est même pas vu{te}s 😬", "C'est un peu trop pour moi, là. On se calme."],
  humour: ["Hmm. C'était censé être drôle ?"],
  ex: ["Tu me parles de ton ex ? Déjà ? 🚩", "Je préfère qu'on ne parle pas de nos ex, si ça te va."],
  vantard: ["Wow. Tu t'aimes beaucoup, toi 🙄", "Tu t'es vu{te} ? Modeste, surtout."],
  ennui: ["... C'est tout ? 😐", "Super conversation, vraiment."],
  lourd: ["Euh. Non. On se calme tout de suite. 🚩", "Sérieux ? On se connaît même pas."],
  controle: ["Pardon ?? Tu te prends pour qui ? 🚩", "Ok, ça c'est flippant."],
  insulte: ["Pardon ?! Tu me parles pas comme ça. 🚩🚩"],
};

// ----- Les réponses de tous les jours, selon le caractère -----
const TONS = {
  doux: {
    top: ["Oh, j'adore 😊", "Tu me fais sourire, tu sais ?", "Ça me plaît beaucoup, ça.", "Ahh c'est mignon 🥰"],
    ok: ["D'accord, je vois 🙂", "Ah oui ? Intéressant.", "Je note, je note.", "C'est chouette."],
    ennui: ["Tu n'es pas très bavard{te}... 😕", "Hmm, d'accord."],
    compliment: ["Oh... merci, c'est gentil 🙈", "Tu vas me faire rougir."],
    bloque: ["Je crois qu'on n'est pas faits pour s'entendre. Bonne continuation.", "Désolé{e}, je préfère arrêter là."],
    fin: ["Je dois y aller, on se reparle demain ? 😊", "Je vais dormir. Bonne nuit 🌙"],
  },
  cash: {
    top: ["Ok là tu marques des points 😏", "J'aime bien ta façon de penser.", "T'es pas si {nul|nulle} en fait 😂", "Validé."],
    ok: ["Ok.", "Pas mal.", "Ah ouais ?", "Je vois le genre."],
    ennui: ["Tu m'ennuies, là. Réveille-toi.", "C'est tout ce que t'as ? 😴"],
    compliment: ["Je sais 😌 Mais merci.", "Continue, j'aime bien."],
    bloque: ["Bon. Next. 👋", "Non, vraiment pas. Bye."],
    fin: ["Je sors, je te réponds demain. Peut-être 😏", "J'ai une soirée. Bisous."],
  },
  drole: {
    top: ["MDRRR t'es trop fort{te} 😂", "Ok je t'aime bien toi.", "Mon dieu je ris [tout seul|toute seule].", "Validé par le comité 🏆"],
    ok: ["Haha d'accord", "Je vois, je vois 👀", "Fascinant. Non vraiment.", "Ok noté dans mon carnet secret."],
    ennui: ["Allô ? Y a quelqu'un ? 👻", "Tu parles toujours autant ? 😂"],
    compliment: ["Arrête je vais croire que tu m'aimes bien 😳", "C'est noté. Je l'imprime et je l'encadre."],
    bloque: ["Bon, je crois que l'aventure s'arrête ici. Ciao 👋", "Non mais là c'est non. Bisous quand même."],
    fin: ["Je vais manger, à demain 🍕", "Mon téléphone va mourir. Comme moi. À demain."],
  },
  chic: {
    top: ["Voilà qui est charmant.", "Je dois dire que ça me plaît.", "Tu as du goût, c'est rare.", "Tu m'intrigues."],
    ok: ["Je vois.", "Intéressant.", "D'accord.", "Hm, pourquoi pas."],
    ennui: ["Tu pourrais faire un petit effort, non ?", "C'est un peu court."],
    compliment: ["Merci. On me le dit souvent, mais ça fait plaisir.", "{Flatteur|Flatteuse}."],
    bloque: ["Je crois que nous n'avons rien à nous dire. Au revoir.", "Ce sera sans moi."],
    fin: ["Je dois te laisser. À demain.", "J'ai un dîner. On se reparle demain."],
  },
};

// ----- Les questions qu'on te pose par message -----
// [texte, thèmes]
const QUESTIONS = [
  { id: "we", q: "Tu fais quoi ce week-end ?", r: [["Soirée jusqu'à 6h du mat 🍾", ["fete"]], ["Rando, puis dodo tôt", ["nature", "sport"]], ["Je finis mon jeu vidéo, j'ai 40 heures dessus", ["gaming"]]] },
  { id: "dimanche", q: "Ton dimanche parfait, c'est quoi ?", r: [["Repas en famille, puis sieste", ["famille"]], ["Musée puis petit verre en terrasse", ["art"]], ["Série toute la journée sous la couette", ["cinema"]]] },
  { id: "plat", q: "Si tu devais manger un seul plat toute ta vie ?", r: [["Des pâtes. Sans hésiter.", ["bouffe"]], ["Des sushis, mais les chers", ["bouffe", "argent"]], ["Ce que tu cuisines pour moi 😏", ["compliment"]]] },
  { id: "voyage", q: "Le dernier endroit où tu es parti{te} ?", r: [["Le Japon, c'était fou", ["voyage"]], ["Chez ma grand-mère en Bretagne", ["famille", "nature"]], ["Le canapé de mon salon, voyage intérieur", ["humour"]]] },
  { id: "animal", q: "Chat ou chien ?", r: [["Chat, évidemment 🐱", ["animaux"]], ["Chien, pour toujours 🐶", ["animaux"]], ["Aucun, ça pue et ça coûte cher", ["argent"]]] },
  { id: "musique", q: "Tu écoutes quoi en ce moment ?", r: [["Du rap, beaucoup de rap", ["musique"]], ["Du jazz, je suis vieux dans ma tête", ["musique", "art"]], ["Rien, la musique ça me saoule", ["ennui"]]] },
  { id: "talent", q: "Ton talent caché ?", r: [["Je cuisine trop bien", ["bouffe"]], ["Je suis {le meilleur|la meilleure} en tout, honnêtement", ["vantard"]], ["Je peux dormir n'importe où, même debout", ["humour"]]] },
  { id: "boulot", q: "Tu fais quoi dans la vie ?", r: [["Je bosse dur, je veux réussir", ["travail", "argent"]], ["Je suis étudiant{te}, je me cherche", ["travail"]], ["Je fais le minimum, la vie est courte", ["humour"]]] },
  { id: "ex", q: "Pourquoi t'es encore célibataire ? 👀", r: [["Mon ex m'a brisé le cœur, je m'en remets pas", ["ex"]], ["J'attendais quelqu'un comme toi", ["romantique", "compliment"]], ["Trop de choix, trop exigeant{te} 😏", ["vantard", "humour"]]] },
  { id: "soiree", q: "Ta pire soirée ?", r: [["J'ai fini endormi{te} dans un taxi", ["fete", "humour"]], ["Une soirée sans musique, l'horreur", ["musique"]], ["J'en ai pas, je sors jamais", ["ennui"]]] },
  { id: "film", q: "Le film que tu pourrais revoir mille fois ?", r: [["Le Voyage de Chihiro", ["cinema", "art"]], ["Fast and Furious, tous", ["cinema"]], ["Je regarde pas de films, je lis", ["art"]]] },
  { id: "reve", q: "Ton rêve, c'est quoi ?", r: [["Faire le tour du monde", ["voyage"]], ["Une grande maison, une famille", ["famille", "romantique"]], ["Être riche et ne plus jamais travailler", ["argent"]]] },
  { id: "sport", q: "Tu fais du sport ?", r: [["Salle cinq fois par semaine 💪", ["sport", "vantard"]], ["Un peu de course, pour la tête", ["sport"]], ["Mon seul sport, c'est monter les escaliers", ["humour"]]] },
  { id: "jaloux", q: "T'es {jaloux|jalouse} en couple ?", r: [["Un peu, je veux savoir où tu es tout le temps", ["controle"]], ["Non, la confiance c'est la base", ["romantique"]], ["Ça dépend si tu me donnes des raisons 😏", ["humour"]]] },
  { id: "ami", q: "Tes potes diraient quoi de toi ?", r: [["Que je suis drôle et toujours en retard", ["humour"]], ["Que je suis fidèle et loyal{te}", ["romantique"]], ["Que je suis {le plus beau|la plus belle} de la bande", ["vantard"]]] },
  { id: "matin", q: "Plutôt du matin ou du soir ?", r: [["Du matin, debout à 6h pour le sport", ["sport"]], ["Du soir, la nuit m'appartient 🌙", ["fete"]], ["Ni l'un ni l'autre, je dors", ["humour"]]] },
  { id: "nul", q: "Un truc qui te rend {fou|folle} chez les gens ?", r: [["Ceux qui parlent mal aux serveurs", ["romantique"]], ["Ceux qui sont pas sur leur téléphone quand je leur écris", ["controle"]], ["Les gens qui aiment pas les animaux", ["animaux"]]] },
  { id: "ananas", q: "Pizza ananas, oui ou non ?", r: [["Oui, et j'assume 🍍", ["bouffe", "humour"]], ["Non, c'est un crime", ["bouffe"]], ["Je mange que des salades", ["sport"]]] },
  { id: "plage", q: "Mer ou montagne ?", r: [["Montagne, le silence et les sommets", ["nature"]], ["Mer, avec un cocktail à la main", ["voyage", "fete"]], ["Mon lit, c'est mieux que les deux", ["humour"]]] },
  { id: "kdo", q: "Le plus beau cadeau qu'on t'ait fait ?", r: [["Une lettre écrite à la main", ["romantique"]], ["Une montre de luxe", ["argent", "mode"]], ["Un chiot ❤️", ["animaux"]]] },
];

// ----- Les questions pendant le date -----
const QUESTIONS_DATE = [
  { id: "d1", q: "Alors, je suis comme sur mes photos ?", r: [["En vrai, t'es encore mieux", ["compliment"]], ["Un peu plus [petit|petite] que prévu, non ?", ["insulte"]], ["Tes photos ne te rendent pas justice", ["compliment", "romantique"]]] },
  { id: "d2", q: "C'est quoi ton plus gros défaut ?", r: [["Je suis trop parfait{te}, c'est fatigant", ["vantard"]], ["Je suis toujours en retard", ["humour"]], ["Je suis un peu {jaloux|jalouse}… beaucoup même", ["controle"]]] },
  { id: "d3", q: "Ta dernière relation, ça s'est fini comment ?", r: [["Mal. Mon ex était [folle|fou], je te raconte ?", ["ex"]], ["On s'est quittés bons amis", ["romantique"]], ["Je préfère parler de toi", ["compliment"]]] },
  { id: "d4", q: "Tu crois au coup de foudre ?", r: [["Je commence à y croire, là", ["romantique", "compliment"]], ["Non, c'est pour les films", ["cinema"]], ["Je crois surtout au coup d'un soir", ["lourd"]]] },
  { id: "d5", q: "Tu te vois où dans cinq ans ?", r: [["Riche, avec une grosse voiture", ["argent"]], ["Quelque part au soleil, avec quelqu'un", ["voyage", "romantique"]], ["Aucune idée, je vis au jour le jour", ["fete"]]] },
  { id: "d6", q: "Raconte-moi un truc que personne ne sait sur toi.", r: [["J'ai pleuré devant Le Roi Lion la semaine dernière", ["cinema", "humour"]], ["Je dors avec une peluche", ["humour"]], ["J'ai 30 000 abonnés sur TikTok", ["vantard"]]] },
  { id: "d7", q: "Tu cuisines un peu ?", r: [["Mes pâtes carbonara sont légendaires", ["bouffe"]], ["Non, je commande tout le temps", ["ennui"]], ["Je te ferai à manger un jour 😉", ["bouffe", "romantique"]]] },
  { id: "d8", q: "C'est quoi le plus fou que t'aies fait ?", r: [["Partir en Thaïlande sur un coup de tête", ["voyage"]], ["Une nuit entière en boîte à Ibiza", ["fete"]], ["Un saut en parachute", ["sport"]]] },
  { id: "d9", q: "T'as des frères et sœurs ?", r: [["Oui, on est super proches", ["famille"]], ["Oui mais on se parle plus, c'est des boulets", ["insulte"]], ["{Fils|Fille} unique, et {pourri gâté|pourrie gâtée}", ["humour"]]] },
  { id: "d10", q: "Qu'est-ce qui te fait vraiment rire ?", r: [["Les vidéos de chats qui tombent", ["animaux", "humour"]], ["Toi, en ce moment", ["compliment", "humour"]], ["Rien, j'ai pas d'humour", ["ennui"]]] },
  { id: "d11", q: "Tu regardes souvent ton téléphone en date ?", r: [["Jamais, je suis avec toi", ["romantique"]], ["Attends, je réponds juste à un message…", ["ennui"]], ["Seulement pour vérifier que tu as pas d'autres matchs", ["controle"]]] },
  { id: "d12", q: "Ta chanson préférée, là, maintenant ?", r: [["Celle qui passait quand je t'ai vu{e} arriver", ["romantique", "musique"]], ["Un vieux son de rap français", ["musique"]], ["J'écoute que des podcasts sur la crypto", ["argent"]]] },
  { id: "d13", q: "Qu'est-ce que tu cherches ici, vraiment ?", r: [["Quelqu'un avec qui rire", ["humour"]], ["Une vraie histoire", ["romantique"]], ["Rien de sérieux, on verra bien", ["fete"]]] },
  { id: "d14", ou: ["resto", "bar"], q: "On partage l'addition ?", r: [["Bien sûr, c'est normal", ["romantique"]], ["C'est moi qui invite, j'insiste", ["compliment"]], ["Moi j'ai pris qu'une eau, je paye pas", ["argent"]]] },
];

// ----- Les sorties : ce que la personne dit quand tu proposes -----
const REPONSE_SORTIE = {
  "-2": ["{s} ? Sérieusement ? Non. Je crois qu'on va s'arrêter là. 🚩", "Tu me proposes {s}... Ciao."],
  "-1": ["Hmm, {s}, c'est pas trop mon truc. Tu as une autre idée ?", "Bof, {s}... propose autre chose ?"],
  "0": ["{s}... Bon, pourquoi pas. On verra bien.", "Mouais. Ok pour {s}, mais tu as intérêt à assurer."],
  "1": ["Ok pour {s} ! Ce soir ? 😊", "{s}, carrément. Ce soir, ça te va ?"],
  "2": ["OUI ! {s}, c'est exactement ce que j'adore 😍 Ce soir !", "Attends, {s} ?? Tu lis dans mes pensées. Ce soir, sans faute !"],
  tot: ["On se connaît à peine, laisse-moi le temps 😅", "Doucement ! Parle-moi un peu avant."],
  froid: ["Je sais pas trop… je préfère qu'on parle encore un peu.", "Pas tout de suite, je te sens pas encore."],
};
// Ce que la personne dit en arrivant, selon son envie
const ARRIVEE = {
  "2": ["Je suis trop [content|contente] d'être là !", "J'attendais ça toute la journée 😍"],
  "1": ["Salut ! Pile à l'heure.", "Hey ! Ça me fait plaisir de te voir."],
  "0": ["Bon. Me voilà.", "Salut… alors, c'est ici ?"],
};
const LIEUX = {
  rats: "Les quais de Seine, la nuit. Ça sent l'eau et l'aventure.",
  flash: "Un banc dans un petit parc. La lune, un lampadaire, deux gobelets.",
  cine: "La salle est sombre. Les pubs commencent.",
  resto: "Une petite table au fond, une bougie, des nappes à carreaux.",
  bar: "Lumières tamisées, musique un peu trop forte, cocktails colorés.",
  shopping: "Les grands magasins. Des vitrines partout, et des sacs à porter.",
  cuisine: "Une petite cuisine, des légumes partout, de la farine dans l'air.",
  netflix: "Un canapé, une couverture, un film que personne ne regardera vraiment.",
  maison: "Chez toi. La lumière est douce. Le silence aussi.",
};
// Un moment propre à chaque sortie
const MOMENTS = {
  rats: { libre: ["Haha ok, on garde nos distances avec lui 😂", "Il nous a regardés de travers, non ?"], q: "Un rat énorme passe juste à côté !", r: [["Je l'attrape à mains nues 🐀", ["animaux", "humour"]], ["Je crie et je me cache derrière toi", ["humour"]], ["Je te protège", ["romantique"]]] },
  flash: { libre: ["Ok, à ça alors 🥂", "Tchin ! 🥂"], q: "On trinque à quoi ?", r: [["À nous 🥂", ["romantique"]], ["À ce banc, le meilleur bar de Paris", ["humour"]], ["Au prochain flash, et au suivant", ["fete"]]] },
  cine: { libre: ["Chut, ça commence 🤫", "Ok ok 😄 Regarde, ça commence."], q: "Le film commence. Tu fais quoi de l'accoudoir ?", r: [["Je te le laisse, galant{te}", ["compliment"]], ["Je le partage, nos bras se touchent", ["romantique"]], ["Je mange tout le pop-corn", ["humour"]]] },
  resto: { libre: ["Merci… c'est gentil de le prendre comme ça 😅", "Bon, au moins c'était de l'eau 😂"], q: "Le serveur renverse un verre sur toi.", r: [["Pas grave, ça arrive", ["romantique"]], ["Je lui fais une scène, c'est inadmissible", ["insulte"]], ["Je rigole, au moins on s'en souviendra", ["humour"]]] },
  bar: { libre: ["Haha ok 😄 Elle est trop bien cette chanson.", "Tu me fais rire 😄"], q: "Ta chanson préférée passe.", r: [["Je t'entraîne sur la piste", ["fete", "musique"]], ["Je chante à fond, faux", ["humour", "musique"]], ["Je reste assis{te}, j'ai pas envie", ["ennui"]]] },
  shopping: { libre: ["Hmm, je vais réfléchir 😄", "Merci pour l'avis !"], q: "Je sors de la cabine. Alors ?", r: [["Ça te va trop bien", ["compliment", "mode"]], ["Ça te grossit un peu, non ?", ["insulte"]], ["Je te l'offre", ["argent", "romantique"]]] },
  cuisine: { libre: ["Ouf, merci 😅 Tu m'as sauvé le dîner.", "Bien vu ! Ça sent déjà moins le brûlé 😂"], q: "Oups, la sauce brûle !", r: [["Je sauve la sauce comme un chef", ["bouffe"]], ["On commande une pizza, tant pis", ["humour", "bouffe"]], ["C'est ta faute, t'as pas surveillé", ["insulte"]]] },
  netflix: { libre: ["Ok, va pour ça 😊", "Bon choix. Pop-corn ?"], q: "On regarde quoi ?", r: [["Un film d'horreur, pour se faire peur", ["cinema"]], ["Une comédie romantique", ["romantique", "cinema"]], ["Peu importe, on ne va pas regarder 😏", ["lourd"]]] },
  maison: { libre: ["C'est mignon chez toi 😊", "J'aime bien l'ambiance ici."], q: "Tu me fais visiter ?", r: [["Voici ma collection de plantes", ["nature"]], ["Et voici… ma chambre 😏", ["lourd"]], ["Je te prépare un thé d'abord", ["romantique"]]] },
};

// ----- Les gestes -----
const GESTES = {
  regarder: { nom: "Tourner la tête vers [lui|elle]", oui: ["{Il} soutient ton regard et sourit.", "{Il} te regarde aussi. Un petit silence, agréable."], non: ["{Il} détourne les yeux, gêné{e}.", "{Il} regarde ailleurs. Raté."] },
  main: { nom: "Lui prendre la main", oui: ["{Il} serre ta main. Ses doigts sont chauds.", "{Il} sourit et garde ta main dans la sienne."], non: ["{Il} retire sa main. « Pas encore. »", "{Il} recule un peu sa main. Le message est clair."] },
  bisou: { nom: "Essayer de l'embrasser", oui: ["{Il} t'embrasse. Le monde s'arrête deux secondes.", "Vos lèvres se touchent. {Il} rit doucement après."], non: ["{Il} tourne la tête. « Euh… non. »", "{Il} recule. « Doucement. »"] },
  chez: { nom: "Proposer de finir chez toi", oui: ["{Il} sourit. « Montre-moi le chemin. »", "« J'attendais que tu le proposes. »"], non: ["« Pas ce soir. Je préfère qu'on prenne notre temps. »", "« Non, je vais rentrer seul{e} ce soir. »"] },
};
const INSISTE = ["{Il} se lève. « J'ai dit non. Je m'en vais. » Et {il} t'a bloqué{te}.", "« Tu comprends pas quand on dit non ? » {Il} part et te bloque."];
const FIN_DATE = {
  invite: ["On finit chez moi ? 😏", "Tu viens boire un dernier verre à la maison ?"],
  super: ["J'ai passé une super soirée. On se refait ça ?", "C'était trop bien. Écris-moi vite."],
  bof: ["C'était… sympa. Bon, je rentre.", "Bon. Merci pour la soirée."],
  nul: ["Je crois qu'on n'a pas grand-chose en commun. Bonne soirée.", "Bon… salut."],
};
const MATIN = ["Le soleil passe à travers les rideaux.", "Une odeur de café. Des rires sous la couette.", "Le lendemain matin, il fait doux."];

// ----- Quand {il} apprend que tu vois son ami·e -----
const DECOUVERTE = {
  cool: ["Paraît que tu vois aussi {ami}. Petit monde 😂 Pas de souci, on n'est pas mariés.", "{ami} m'a parlé de toi. En bien, t'inquiète 😉"],
  vexe: ["Donc tu sors aussi avec {ami} ? Super. Merci de me prévenir. 😒", "J'ai appris pour {ami}. Je suis un peu déçu{e}, je te cache pas."],
  furieux: ["Tu te fous de moi ? {ami}, c'est mon ami{a} ! Ne m'écris plus. 🚩", "{ami} et moi, on s'est tout raconté. Bravo. Bloqué{te}."],
};
const RELANCE = ["Tu m'as oublié{te} ? 🥲", "Coucou toi, tu fais quoi ?", "Je pensais à toi. Bizarre, non ?", "Alors, ce date, on le fait quand ? 👀"];
const APRES_NUIT = ["C'était une soirée parfaite 🥰", "Je souris encore bêtement. Merci pour hier.", "Hier soir… à refaire 😏"];

// ----- Le bilan -----
const TITRES = [
  { si: (s) => s.nuits >= 4, t: "Casanova des quais", d: "Personne ne t'a résisté. Ou presque." },
  { si: (s) => s.grilles >= 2, t: "Grillé{te} de partout", d: "Tout Paris parle de toi. Et pas en bien." },
  { si: (s) => s.nuits >= 2, t: "Cœur d'artichaut", d: "Une feuille pour chacun." },
  { si: (s) => s.nuits === 1, t: "Âme sœur trouvée", d: "Une seule, mais la bonne." },
  { si: (s) => s.blocages >= 4, t: "{Collectionneur|Collectionneuse} de red flags", d: "🚩🚩🚩🚩" },
  { si: (s) => s.dates >= 3, t: "Romantique patient{te}", d: "Beaucoup de dates, pas de lendemain. Pour l'instant." },
  { si: () => true, t: "Moine bouddhiste", d: "Le célibat te va si bien." },
];

// ----- Les petites questions de tous les jours -----
// re : lu sur le texte sans accents ni majuscules. r(p, ton) : sa réponse.
// Pour les goûts sans info sur le profil, on tire au sort une fois pour toutes (même réponse à chaque partie).
const fixe = (p, liste, sel = "") => { let h = 7; for (const c of p.id + sel) h = (h * 31 + c.charCodeAt(0)) % 9973; return liste[h % liste.length]; };
const parTon = (p, l) => l[["doux", "cash", "drole", "chic"].indexOf(p.ton)] || l[0];
const PETITES = [
  { id: "rentre", re: /(bien rentre|t es (bien )?rentre|tu es (bien )?rentre|bien arrive|t es arrive|tu es arrive|rentre(e)? chez toi|arrive(e)? chez toi)/, r: (p, r) => {
    const recent = r && r.dateJour && S.jour - r.dateJour <= 1;
    if (!recent) return parTon(p, ["Rentré[|e] d'où ? 😄 Je suis chez moi, tranquille.", "Rentré[|e] de quoi ? Je bouge pas de chez moi.", "Euh… je suis pas sorti[|e], moi 😂", "Je n'étais pas sorti[|e]. Mais merci de t'en soucier."]);
    if (r.dateFin === "super" || r.dateFin === "invite") return parTon(p, ["Oui, bien rentré[|e] 😊 J'ai souri tout le trajet.", "Oui. Et j'ai pensé à toi dans le métro. Voilà, c'est dit.", "Oui ! Sans me perdre, exploit 😂 C'était trop bien hier.", "Oui, merci. C'était une très belle soirée."]);
    return parTon(p, ["Oui, bien rentré[|e], merci.", "Oui. Merci.", "Oui, sans encombre.", "Oui, merci de demander."]);
  } },
  { id: "cava", re: /(ca va|comment tu vas|comment vas|la forme|bien ou quoi|tu vas bien|quoi de neuf)/, r: (p) => parTon(p, ["Ça va bien, merci 😊 Et toi ?", "Ça va. Ça ira mieux si t'es intéressant{te}.", "Ça va, j'ai mangé, donc tout va bien 😄 Et toi ?", "Très bien, merci. Et toi ?"]) },
  { id: "prenom", re: /(ton (vrai )?prenom|tu t appelles|comment tu t appel)/, r: (p) => parTon(p, ["{nom}. C'est écrit juste au-dessus 😊", "{nom}. Faut suivre 😏", "{nom}. Enchanté{e}, moi c'est aussi {nom}. Attends.", "{nom}. Et je préfère qu'on ne l'écorche pas."]) },
  { id: "age", re: /(quel age|t as quel age|ton age|tu as quel age|t as combien|tu as combien)/, r: (p) => `${p.age} ans. ` + parTon(p, ["Et toi ?", "Pourquoi, ça compte ?", "Mais dans ma tête j'en ai 12.", "Un bel âge, non ?"]) },
  { id: "metier", re: /(dans la vie|ton (taf|travail|metier|boulot|job)|tu (bosses|travailles|taffes)|t es etudiant|tu fais des etudes)/, r: (p) => p.infos.travail || `${p.metier}.` },
  { id: "ou", re: /(tu (viens|habites|vis|es) d ou|t es d ou|quel quartier|ou (est ce que )?tu (habites|vis)|tu habites ou|tu vis ou|t habites ou)/, r: (p) => `Mon coin, c'est ${p.quartier}. ` + parTon(p, ["Tu connais ?", "Le meilleur, évidemment.", "Y a des pigeons très sympas.", "C'est charmant, tu verrais."]) },
  { id: "couleur", re: /couleur/, r: (p) => fixe(p, ["Le vert. Comme les plantes, comme la forêt 🌿", "Le noir. Ça va avec tout, comme moi.", "Le jaune ! Impossible d'être triste en jaune.", "Le bleu nuit.", "Le rouge, évidemment 🔴", "Le rose pâle. Assumé.", "L'orange. Personne dit orange, c'est pour ça.", "Le violet. Depuis toujours 💜"], "c") + " " + parTon(p, ["Et toi ?", "Et toi, si c'est beige je pars.", "Et toi ? Attention, je juge.", "Et la tienne ?"]) },
  { id: "plat", re: /(plat prefere|ton plat|tu manges quoi|ta bouffe|tu aimes manger|cuisine preferee|ton repas)/, r: (p) => p.infos.bouffe || fixe(p, ["Les pâtes carbo. Les vraies, sans crème.", "Un bon burger, je suis simple.", "Les sushis. Je pourrais en manger tous les jours.", "La raclette. En toute saison.", "Le couscous de ma mère, rien ne le bat.", "Les tacos. Je sais. Je sais."], "p") },
  { id: "film", re: /(film|\bseries?\b|netflix prefere|tu regardes quoi)/, r: (p) => p.infos.cinema || fixe(p, ["Je regarde surtout des séries. En ce moment je suis sur une série coréenne, j'en dors plus.", "Les comédies françaises du dimanche soir. Pas de honte.", "Les films d'horreur, mais je regarde à travers mes doigts.", "Le Seigneur des anneaux. Version longue. Trois fois par an.", "Les docs sur les tueurs en série. C'est normal, je crois ?"], "f") },
  { id: "musique", re: /(musique|tu ecoutes quoi|ton (son|artiste|chanteur|chanteuse)|tu ecoutes)/, r: (p) => p.infos.musique || fixe(p, ["Un peu de tout. Beaucoup de pop, je l'avoue.", "Du rap français, surtout.", "Des vieux tubes des années 80. Mes parents m'ont eu{e}.", "Des playlists lo-fi pour bosser. Je suis passionnant{e}.", "De la variété. Je chante faux mais fort."], "m") },
  { id: "animal", re: /(animal|chien ou chat|chat ou chien|t as un chat|t as un chien|des animaux)/, r: (p) => p.infos.animaux || fixe(p, ["Team chat. Indépendant, comme moi.", "Team chien, sans hésiter 🐶", "J'ai pas d'animal, mais je dis bonjour à tous les chiens dans la rue.", "Les loutres. C'est pas une réponse sérieuse mais c'est la vérité 🦦"], "a") },
  { id: "signe", re: /(signe|astro|horoscope|ascendant)/, r: (p) => fixe(p, ["Lion ♌", "Scorpion ♏", "Balance ♎", "Gémeaux ♊", "Bélier ♈", "Poissons ♓", "Vierge ♍", "Capricorne ♑"], "s") + ". " + parTon(p, ["Tu y crois, toi ?", "Et non, je ne suis pas compatible avec tout le monde.", "Ascendant chaos.", "Mais je n'y crois pas vraiment."]) },
  { id: "sport", re: /(tu fais du sport|t es sporti|tu es sporti|ton sport|tu cours|salle de sport)/, r: (p) => p.infos.sport || fixe(p, ["Un peu de course, quand j'ai le courage.", "La marche jusqu'au frigo. Tous les jours.", "Du yoga, pour rester zen.", "J'ai une carte de salle. Je l'utilise… parfois."], "sp") },
  { id: "voyage", re: /(voyage|quel pays|tes vacances|tu pars ou|partir ou)/, r: (p) => p.infos.voyage || fixe(p, ["Je rêve du Japon. Un jour.", "Chaque été en Bretagne, et je l'assume.", "J'aimerais faire un road trip aux États-Unis.", "Le Portugal. J'y retourne dès que je peux."], "v") },
  { id: "celib", re: /(celibataire|t es seul|pourquoi seul|en couple|ton ex\b|ta derniere relation|un copain|une copine)/, r: (p) => parTon(p, ["Je cherche quelqu'un de gentil. C'est plus rare qu'on croit.", "Parce que personne ne tient le rythme. Pour l'instant.", "Je suis trop bien pour ce monde 😂 Non, j'ai juste pas trouvé.", "Je suis exigeant{e}. Je préfère attendre la bonne personne."]) },
  { id: "cherche", re: /(tu cherches quoi|t es la pour quoi|tu es la pour quoi|du serieux|un truc serieux|histoire d un soir|tu veux quoi ici)/, r: (p) => p.aime.includes("romantique") ? "Une vraie histoire. Le reste, ça m'intéresse pas trop." : parTon(p, ["Je vois où ça va, sans me presser 😊", "Je verrai bien. Ça dépendra de toi 😏", "Quelqu'un qui rit à mes blagues. Le reste, on verra.", "Quelqu'un d'intéressant. Pour le reste, on verra."]) },
  { id: "cesoir", re: /(tu fais quoi (ce soir|la|maintenant|de beau)|t es ou la|tu fais quoi\W*$)/, r: (p) => fixe(p, ["Je suis sous un plaid avec un thé.", "Je viens de rentrer, je suis crevé{e}.", "Je regarde une série en mangeant des chips.", "Je réponds à quelqu'un sur Match, apparemment 😄"], "s" + new Date().getDate()) },
  { id: "reseau", re: /(\binsta\b|snap|numero|ton 06|ton 07|ton tel|whatsapp|tiktok)/, r: (p) => parTon(p, ["Doucement 😊 On apprend d'abord à se connaître ici.", "Gagne-le d'abord 😏", "Mon numéro ? Faut d'abord passer l'entretien 😂", "Chaque chose en son temps."]) },
  { id: "passion", re: /(passion|hobby|loisir|tu aimes quoi|tu kiffes quoi|t aimes quoi|tu fais quoi de ton temps)/, r: (p) => p.infos[p.aime.find((t) => p.infos[t])] || p.infos.defaut },
  { id: "toi", re: /(parle moi de toi|presente toi|decris toi|raconte moi|qui es tu|t es qui)/, r: (p) => p.infos.defaut },
  // « Tu viens quand ? » / « On se voit à quelle heure ? »
  { id: "quand", re: /(tu vien\w* (a )?quand|t arrive\w* (a )?quand|tu arrive\w* (a )?quand|on se (voit|retrouve|rejoint) (a )?quand|(a )?quelle heure|c est (pour )?quand|tu passes quand|on se voit ce soir|t es en route|tu es en route|t es ou\b)/, r: (p) => {
    const soir = S && S.ceSoir && S.ceSoir.id === p.id ? S.ceSoir.sortie : null;
    if (soir) return parTon(p, ["Ce soir, comme prévu 😊 Je suis en train de me préparer !", "Ce soir. Sois à l'heure 😏", "Ce soir ! Je finis de me préparer et j'arrive 😄", "Ce soir, " + sortie(soir).court + ". J'ai hâte."]);
    return parTon(p, ["Venir où ? 😄 Tu ne m'as encore rien proposé.", "Quand tu m'auras invité[|e] quelque part 😏", "Propose-moi une sortie d'abord 😂", "Il faudrait d'abord une invitation."]);
  } },
  // « On va chez moi ? » : ça dépend de ce qui est prévu ce soir
  { id: "chez", re: /(chez moi|chez toi|a la maison|chez nous)/, r: (p, r, n = "") => {
    const soir = S && S.ceSoir && S.ceSoir.id === p.id ? S.ceSoir.sortie : null;
    if ((soir === "cuisine" || soir === "netflix" || soir === "maison") && /chez toi/.test(n) && !/chez moi/.test(n)) return parTon(p, ["Ok, chez moi 😊 Je t'envoie l'adresse.", "Chez moi, ça marche. Ramène à boire.", "Ok, chez moi ! Mais je préviens, c'est le bazar 😂", "Volontiers. Je t'attends à la maison."]);
    if (soir === "cuisine" || soir === "netflix" || soir === "maison") return parTon(p, ["Ok pour chez toi 😊 Tu t'occupes des courses ?", "Chez toi, ça marche. Envoie l'adresse.", "Ok ! Je ramène le dessert, toi tu ranges ton appart 😂", "Volontiers. J'apporte une bouteille."]);
    if (soir) return parTon(p, ["On a dit " + sortie(soir).court + " ce soir 😊 Le reste, on verra.", "Doucement. Ce soir c'est " + sortie(soir).court + ".", "Haha, on a dit " + sortie(soir).court + " 😂 Une étape à la fois.", "Ce soir, c'est " + sortie(soir).court + ". Ne brûlons pas les étapes."]);
    if (r && r.dates >= 1) return parTon(p, ["Propose-moi d'abord une vraie sortie 😊", "Hmm. Invite-moi d'abord quelque part.", "Pas si vite 😂 Propose un date d'abord.", "Commençons par une sortie, tu veux ?"]);
    return parTon(p, ["Doucement 😅 On se connaît à peine.", "Wow. On se calme. On vient de se parler.", "Euh… on n'en est pas là 😂", "Un peu tôt pour ça, tu ne crois pas ?"]);
  } },
];
// Quand elle ne comprend pas la question
// Quand le message est cru : selon la personne, ça l'amuse… ou pas du tout
const CRU_AMUSE = {
  doux: ["Oh… 😳 Bon, on verra ça plus tard.", "Hihi, t'es pas timide toi 🙈"],
  cash: ["Ah, pas mal 😏", "T'es direct, j'aime bien. Mais calme-toi un peu 😏", "Haha, on verra si tu tiens tes promesses 😏", "Note pour plus tard 😏"],
  drole: ["Wow 😂 Direct le menu dégustation", "Haha, tu ne perds pas de temps toi 😂", "Ok j'ai rougi. Un peu. 😂", "Pas mal la technique d'approche 😂"],
  chic: ["Audacieux. On en reparlera.", "Hm. Joli culot."],
};
const CRU_CHOQUE = {
  doux: ["Euh… 😳 On peut parler d'autre chose ?", "Wow. Là tu me mets mal à l'aise.", "Je… je ne m'attendais pas à ça. Pas cool."],
  cash: ["Non mais t'es sérieux{te} ?", "Calme-toi. Vraiment."],
  drole: ["Euh. Gênance niveau 1000 😬", "Ok, on va faire comme si j'avais rien lu."],
  chic: ["Je te demande pardon ?", "Je préfère faire comme si je n'avais rien lu.", "Ce n'est pas le genre de conversation que j'apprécie."],
};
// Ce qu'elle dit juste après un geste, quand tu lui parles
const APRES_GESTE = {
  regard: ["Quoi ? 😊 Tu me regardes bizarrement.", "Arrête, tu vas me faire rougir 🙈", "Hmm. Tu as de beaux yeux, toi aussi."],
  tendre: ["Pas du tout fâché[|e], non 😊", "Chut… profite 😊", "Tu vois, je ne mords pas 😏", "J'avoue, j'en avais envie aussi.", "On recommence quand tu veux 😏"],
  refus: ["C'est rien. On continue tranquillement ?", "T'inquiète. Je préfère juste prendre mon temps.", "Pas de souci. Parle-moi encore un peu."],
};
// Quand elle doit y aller alors que vous vous voyez ce soir
const FIN_SOIR = ["Bon, je file me préparer. À tout à l'heure 😊", "Je vais me préparer ! À ce soir 😘", "Allez, je te laisse. À tout à l'heure 😄", "À ce soir. Sois à l'heure."];
const ESQUIVE = {
  doux: ["Hmm, bonne question… je sais pas trop 😅", "Oh, je n'y ai jamais vraiment réfléchi.", "Haha, aucune idée 😅"],
  cash: ["Question bizarre.", "Joker. Pose une meilleure question 😏", "Euh. Passe."],
  drole: ["Euh… je vais demander au public 😂", "Question piège ? Je réponds pas sans mon avocat 😂", "Je sais pas, mais j'adore la question 😂"],
  chic: ["Je garde un peu de mystère.", "Hm. Joker.", "Question étonnante. Je n'ai pas de réponse."],
};
const ET_TOI = /(^| )(et toi|et vous|toi aussi|et de ton cote|toi alors)\W*$/;

// ----- Pour que ça vive : réagir à ce que tu dis, et donner son avis -----
const REAGIT = {
  doux: {
    rire: ["Hihi, t'es bête 😄", "Ahah, tu m'as eu[|e] avec celle-là.", "Tu me fais rire, c'est malin 😊"],
    taquin: ["Oh… 🙈 T'es {taquin|taquine}, toi.", "Hmm, je vois le genre 😳", "Je fais semblant de pas avoir compris 🙈"],
    refus: ["Ah, t'es difficile toi 😅 Tu aimes quoi, alors ?", "Aucun ? D'accord… tu me surprends.", "Hmm, je note : pas facile à convaincre."],
    curieux: ["Ah oui ? Raconte un peu.", "Hihi, d'accord 😊", "Hmm, je note 😊", "Ah oui ? Dis-m'en plus."],
  },
  cash: {
    rire: ["Ok, celle-là elle est drôle. Je l'admets.", "Mdr. T'as un point.", "Pas mal. Tu remontes dans mon estime 😏"],
    taquin: ["Oh, on joue à ça ? 😏 J'aime bien.", "Fais attention, je réponds toujours aux défis.", "Tu crois que tu me fais peur ? 😏"],
    refus: ["Aucun ? T'es pénible, toi. J'aime bien.", "Réponse de quelqu'un qui veut faire son intéressant{te}.", "Non mais choisis, on n'est pas en démocratie."],
    curieux: ["Ah ouais ?", "Ok. Je note. Je juge en silence.", "Hm. Ça passe.", "Développe, je t'écoute."],
  },
  drole: {
    rire: ["MDR j'ai ri fort, mon voisin a tapé au mur 😂", "Ok t'es drôle, c'est officiel 🏆", "Ahahah je l'avais pas vue venir"],
    taquin: ["Ohlala 😳 je rougis derrière mon écran", "Attention, tu flirtes là. Je le note dans le dossier 📁", "Mais c'est qu'{il|elle} me drague 😂"],
    refus: ["« Aucun » c'est pas une réponse, c'est une philosophie 😂", "Toi t'aimes rien, t'es un chat en fait 🐱", "Ok {monsieur|madame} Pas-Content 😂"],
    curieux: ["Ok noté dans mon carnet 📝", "Je vois, je vois 👀", "Ok ça c'est une info capitale.", "Hmm. Intéressant. Je réfléchis 🤔"],
  },
  chic: {
    rire: ["C'est drôle. Vraiment.", "Tu as de l'esprit, c'est rare.", "J'ai souri. Ne le répète pas."],
    taquin: ["Tu joues avec le feu, tu sais ?", "Hm. Intéressant. Continue.", "Tu as de l'audace. Ça me plaît."],
    refus: ["Ni l'un ni l'autre ? Quelle exigence. J'aime ça.", "Tu sais ce que tu ne veux pas. C'est un début.", "Aucun ? Tu me fais languir."],
    curieux: ["Je vois.", "Hm. Dis-m'en plus.", "Tu m'intrigues un peu plus.", "Intéressant."],
  },
};
// Ce dont parle chaque question, pour qu'elle réponde avec ses propres mots
const THEME_Q = { plat: "bouffe", voyage: "voyage", animal: "animaux", musique: "musique", boulot: "travail", soiree: "fete", film: "cinema", sport: "sport", d7: "bouffe", d9: "famille", d12: "musique" };
const PAREIL = ["Pareil ! On est faits pour s'entendre 😄", "Comme moi ! Bon point pour toi.", "Pareil, je te jure.", "Moi aussi ! Ça commence bien."];
const MOI = ["Moi ? ", "Moi : ", "Perso : "];
const ANECDOTE = ["Truc au hasard sur moi :", "Tiens, un truc sur moi :", "Je te raconte un truc ?", "Tu sais quoi ?"];

// ----- Mémoire : quand tu reposes une question -----
const DEJA = {
  doux: ["Tu m'as déjà posé la question 😅 ", "Je te l'ai déjà dit, tête en l'air 😊 ", "Hihi, tu as oublié ? "],
  cash: ["Je te l'ai déjà dit. Suis un peu. ", "Tu m'écoutes ou pas ? ", "Deuxième fois que tu demandes. "],
  drole: ["Déjà-vu 👀 ", "Tu as la mémoire d'un poisson rouge ? 🐟 ", "Je te l'ai déjà dit mais je suis sympa : "],
  chic: ["Tu me l'as déjà demandé. ", "Je l'ai déjà dit, mais soit. ", "Tu ne m'écoutais pas ? "],
};
const AGACE = {
  doux: ["Tu m'as déjà demandé ça deux fois… Tu m'écoutes vraiment ? 😕", "Je t'ai déjà répondu. Ça me vexe un peu, tu sais."],
  cash: ["Encore ?? T'écoutes rien de ce que je dis 🙄", "Troisième fois. Tu fais exprès ?"],
  drole: ["On est dans une boucle temporelle ou quoi 😂 Je t'ai DÉJÀ répondu.", "Allô ? C'est la troisième fois 📞"],
  chic: ["Je ne vais pas me répéter une troisième fois.", "Tu ne retiens rien de ce que je dis. C'est dommage."],
};
const DEJA_FLOU = { doux: "Tu ne m'as pas déjà demandé ça ? 😊", cash: "Tu m'as déjà demandé ça. Suis un peu.", drole: "Attends, tu m'as pas déjà demandé ça ? 👀", chic: "Il me semble que tu me l'as déjà demandé." };
// Son avis sur un sujet quand son profil n'en dit rien
const AVIS_AIME = ["{S}, carrément ! J'adore ça.", "{S} ? Oh oui. Grave.", "{S}, ça me parle beaucoup, oui."];
const AVIS_BOF = ["{S} ? Bof, pas trop mon truc, honnêtement.", "{S}… un peu, sans plus.", "{S} ? Pas vraiment, non. Mais raconte, toi ?"];

// ----- Elle relance sur ce que tu viens de dire -----
const RELANCES = {
  sport: ["Tu en fais depuis longtemps ?", "C'est quoi ton meilleur souvenir de sport ?", "Tu fais ça pour le plaisir ou t'es {compétiteur|compétitrice} ?"],
  fete: ["Ta dernière grosse soirée, c'était quand ?", "T'es plutôt bar tranquille ou boîte jusqu'à 6h ?"],
  voyage: ["T'as goûté quoi de bon là-bas ?", "Tu y retournerais ?", "C'est quoi le prochain voyage ?"],
  animaux: ["Il s'appelle comment ?", "Tu as une photo ? 🥺", "Il dort avec toi ?"],
  musique: ["Tu me conseilles un son ?", "Ton dernier concert, c'était quoi ?"],
  cinema: ["Le dernier que t'as vu, c'était quoi ?", "Tu regardes plutôt seul{te} ou à plusieurs ?"],
  bouffe: ["Tu cuisines, toi ?", "Ton resto préféré à Paris, c'est quoi ?"],
  famille: ["Vous êtes proches ?", "T'as des frères et sœurs ?"],
  gaming: ["Tu joues à quoi en ce moment ?", "T'es {bon|bonne} ou tu ragequit ? 😄"],
  nature: ["C'est quoi le plus bel endroit que t'as vu ?", "Tu pars souvent te mettre au vert ?"],
  art: ["Tu dessines, toi ?", "Ta dernière expo, c'était quoi ?"],
  mode: ["Ton style, tu le décrirais comment ?", "Ta pièce préférée dans ton armoire ?"],
  travail: ["Ça te plaît ?", "Tu fais ça depuis longtemps ?", "Tu te vois faire ça toute ta vie ?"],
  romantique: ["T'as déjà eu un vrai coup de foudre ?", "C'est quoi le truc le plus romantique qu'on t'ait fait ?"],
};
// ----- Elle se souvient de ce que tu lui as raconté -----
const RAPPELS = {
  animal: ["Au fait, ton {x}, il s'appelle comment ?", "J'ai vu un {x} dans la rue, j'ai pensé à toi 😄 Il va bien, le tien ?"],
  metier: ["Alors, ta journée {dx}, ça a été ?", "Ça se passe bien, la vie {dx} ?"],
  ville: ["T'es toujours à {x} ? C'est comment là-bas ?", "Faudra que tu me fasses visiter {x} 😏"],
  sport: ["Tu as fait un peu {dx} aujourd'hui ?", "Tu m'avais parlé {dx}… tu en fais depuis longtemps ?"],
  aime: ["Tu m'as dit que t'aimais {x}… c'est quoi qui te plaît là-dedans ?", "Je repensais à un truc : t'aimes vraiment {x} ? 😄"],
  jeu: ["Alors, {x}, t'as avancé ?", "Tu m'apprendras à jouer à {x} ?"],
};
// ----- Quand tu dis que tu n'aimes pas un truc -----
const NEG_AIME = ["Ah… dommage, moi j'adore {S} 😕", "Ah bon ? Moi {S}, c'est ma vie. On va devoir en parler.", "Aïe. Pourtant {S}, c'est un peu mon truc."];
const NEG_DETESTE = ["Enfin quelqu'un qui pense comme moi ! {S}, très peu pour moi aussi.", "Ah merci ! {S}, je supporte pas non plus 😄", "On est d'accord. {S}, non merci."];
// ----- Son humeur du jour (premier message de la journée) -----
const HUMEUR_JOUR = {
  fatiguee: ["Journée épuisante… je suis mort[|e] 😴", "Désolé[|e] si je réponds lentement, je suis crevé[|e]."],
  joyeuse: ["Je suis de super bonne humeur aujourd'hui ☀️", "Journée parfaite aujourd'hui, j'ai la pêche !"],
  conquise: ["Je repense encore à hier soir 😊", "Hier c'était vraiment bien. Je voulais te le dire."],
  froide: ["Hier c'était… sympa.", "Bon. Hier, c'était pas fou, hein."],
};

// ----- La drague douce (« pour toi », « tu me manques »…) -----
// ok : elle t'apprécie déjà · tot : c'est un peu tôt
// Quand tu dis juste bonjour
const SALUT = {
  doux: ["Coucou toi 😊", "Hey ! Ça me fait plaisir 😊", "Coucou ! J'attendais ton message 🙈"],
  cash: ["Hey.", "Salut. Tu commences fort, dis donc 😏", "Yo."],
  drole: ["Hey hey hey 👋", "Salut l'artiste 😄", "Coucou ! Tu tombes bien, je m'ennuyais 😂"],
  chic: ["Bonsoir.", "Hello. Ravi[|e] de te lire.", "Salut. Je t'écoute."],
};
// Quand tu l'appelles « babygirl », « bébé », « ma belle »…
const SURNOM = {
  doux: { ok: ["Hihi, j'aime bien quand tu m'appelles comme ça 🙈", "Oh… t'es mignon{te} 😊"], tot: ["Euh… on se connaît à peine 😅", "Ça fait un peu vite, non ? 😅"] },
  cash: { ok: ["Ça passe. Pour cette fois 😏", "Continue comme ça 😏"], tot: ["Pas de surnom, on n'en est pas là 😂", "Calme-toi avec les surnoms."] },
  drole: { ok: ["J'adore, je garde 😂", "Ok j'ai souri bêtement 😄"], tot: ["Wow, déjà les surnoms ? 😂", "On se calme avec les petits noms 😂"] },
  chic: { ok: ["Hm. Ça me plaît, je l'avoue.", "Charmant."], tot: ["Je préfère mon prénom, merci.", "Un peu familier, non ?"] },
};
const DOUCEUR = {
  doux: { ok: ["Oh… c'est trop mignon 🙈", "Arrête, tu vas me faire fondre 🥹", "Tu sais parler, toi 😊"], tot: ["Oh… euh, c'est gentil 😳", "Doucement, on se connaît à peine 🙈"] },
  cash: { ok: ["Ah ouais ? Prouve-le 😏", "Ok, celle-là elle marche. Un peu.", "Tu sais que je vais te prendre au mot ?"], tot: ["Wow, tu t'emballes vite toi 😂", "Calme-toi, on s'est même pas vu{te}s."] },
  drole: { ok: ["Oh là là, je rougis derrière mon écran 😳", "Note pour plus tard : {il|elle} est trop mignon{|ne} 📝", "Ok là t'as gagné un point bonus 💘"], tot: ["Hop hop hop, on ralentit 😂", "C'est mignon mais on en est au premier rencard virtuel 😂"] },
  chic: { ok: ["Voilà qui est délicat. J'apprécie.", "Tu sais trouver les mots. C'est rare.", "Hm. Tu me plais un peu plus, là."], tot: ["C'est flatteur. Un peu rapide, peut-être.", "Tu vas vite en besogne."] },
};

// ----- Quand tu esquives sa question (« à toi de me dire », « devine ») -----
const ESQUIVE_JOUEUR = {
  doux: ["Oh, tu me renvoies la balle 😊 D'accord, je commence.", "Tu esquives, hein ? Bon, je me lance."],
  cash: ["Tu esquives. Classique 😏 Bon, moi d'abord.", "Ah, on joue à ça ? Ok, je commence."],
  drole: ["Esquive de niveau olympique 🥇 Bon, je me lance.", "Tu me retournes la question, c'est de la triche 😂 Bon…"],
  chic: ["Habile. Tu me laisses parler [le premier|la première].", "Tu préfères écouter. Soit."],
};

// ----- Quand tu rebondis sur ce qu'elle vient de raconter -----
const SUITE = {
  general: ["Haha, plus ou moins 😂", "Disons qu'on s'arrange 😄", "Haha, bonne question… on fait avec 😅", "Je te raconterai en vrai 😏"],
  animaux: ["Haha, plus ou moins 😂 C'est lui le chef à la maison.", "On s'arrange 😄 C'est mon bébé, je lui pardonne tout.", "Haha, il me laisse un petit coin quand il est de bonne humeur 😂"],
  travail: ["Haha, c'est intense, mais j'aime ça.", "Plus ou moins 😅 Mais je me plains pas.", "Tous les jours une nouvelle histoire, je te raconterai."],
  voyage: ["Haha, j'y repense tout le temps.", "Je te montrerai les photos 😄", "Franchement, je repartirais demain."],
  musique: ["Haha, faudra que je te fasse écouter.", "Je te ferai une playlist 😏"],
  bouffe: ["Haha, je te ferai goûter un jour 😏", "Je suis sérieu[x|se], c'est sacré la bouffe 😂"],
  sport: ["Haha, j'ai des courbatures rien que d'y penser 😂", "On se motive comme on peut 💪"],
  fete: ["Haha, je me souviens pas de tout 😂", "Disons que les lendemains piquent un peu 😅"],
  famille: ["Haha, c'est le bazar mais je les aime.", "On est bruyants, mais soudés."],
  art: ["Haha, je te montrerai un jour. Peut-être 😏", "C'est mon petit monde à moi."],
  cinema: ["Haha, je pourrais en parler des heures.", "Je te ferai une liste, prépare-toi 😄"],
  gaming: ["Haha, je dors peu, c'est vrai 😂", "Faudra qu'on fasse une partie 😏"],
};

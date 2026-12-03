// =====================================================================
//  RARETÉS DES CARTES — le classement des artistes
//  Les trois raretés du haut (Platine, Diamant, Icône) sont choisies À LA MAIN : carrière, influence,
//  place dans leur genre, dans le monde entier. Pour changer un artiste de rareté : déplace son nom.
//  Un artiste absent de ces listes est classé par ses fans Deezer, mais jamais plus haut que Or.
//  Se charge juste avant boites.js.
// =====================================================================

const CLASSEMENT_ARTISTES = (() => {
  const l = (texte) => texte.split("|").map((x) => x.trim()).filter(Boolean);
  return {
    // Les légendes et les plus grandes stars de la planète
    icone: l(`Eminem|Drake|Rihanna|Beyoncé|Bruno Mars|The Weeknd|Taylor Swift|Lady Gaga|Ed Sheeran|Mariah Carey|Shakira|Bad Bunny|BTS
      |Queen|The Beatles|The Rolling Stones|Pink Floyd|Led Zeppelin|Nirvana|AC/DC|Metallica|Jimi Hendrix|Bob Marley & The Wailers
      |2Pac|The Notorious B.I.G.|Snoop Dogg|Dr. Dre|JAY Z|Kanye West|Kendrick Lamar|Travis Scott|50 Cent|Lil Wayne|Nas
      |Daft Punk|David Guetta|Avicii|Booba|Jul|IAM|Suprême NTM|Johnny Hallyday`),
    // Les superstars et les piliers de leur genre
    diamant: l(`Ariana Grande|Justin Bieber|Katy Perry|Billie Eilish|Dua Lipa|Chris Brown|Usher|Alicia Keys|Nicki Minaj|Miley Cyrus|Lana Del Rey|Sia|Post Malone|Harry Styles
      |Calvin Harris|Skrillex|Tiësto|DJ Snake|Martin Garrix|The Prodigy|The Chemical Brothers|Justice|Aphex Twin|Swedish House Mafia|Armin van Buuren|Fatboy Slim|Laurent Garnier
      |Linkin Park|Guns N' Roses|Red Hot Chili Peppers|Aerosmith|Bon Jovi|Green Day|System of a Down|Muse|Arctic Monkeys|Oasis|Radiohead|The Doors|Black Sabbath|Iron Maiden|Pearl Jam|Foo Fighters|Slipknot|Rage Against the Machine|The Who|Rammstein|Fleetwood Mac|Deep Purple|KISS|Gojira|Téléphone|Noir Désir|Indochine|Alain Bashung
      |J. Cole|Future|Tyler, The Creator|A$AP Rocky|Wu-Tang Clan|N.W.A|Ice Cube|Outkast|XXXTentacion|Young Thug|Migos|Cardi B|Playboi Carti|21 Savage|Juice Wrld|Lil Uzi Vert|MF DOOM|A Tribe Called Quest|Run-DMC|Public Enemy|Missy Elliott|Frank Ocean|SZA|Childish Gambino|MAC MILLER|Pop Smoke|Central Cee|Skepta|Three 6 Mafia
      |J Balvin|Daddy Yankee|KAROL G|Rauw Alejandro|ROSALÍA|Peso Pluma|Sean Paul|Burna Boy|Wizkid|Damian Marley|Khaled|Cheb Hasni|Kassav'|Vybz Kartel|BLACKPINK|BIGBANG|Psy|Destiny's Child|Aaliyah|TLC
      |Ninho|PNL|Damso|SCH|Nekfeu|Orelsan|Rohff|MC Solaar|Diam's|Sexion d'Assaut|GIMS|Aya Nakamura|Stromae|Angèle|Kery James|Lunatic|Gazo`),
    // Les grands noms
    platine: l(`Olivia Rodrigo|Sabrina Carpenter|Doja Cat|Charli xcx|Avril Lavigne|Pitbull|Chappell Roan|Lil Nas X|Tame Impala|Florence + The Machine
      |The Chainsmokers|Major Lazer|Alan Walker|Marshmello|Kygo|Bob Sinclar|Disclosure|Fred again..|Kavinsky|Air|Pendulum|Andy C|Goldie|Headhunterz|Angerfist|Charlotte de Witte|Amelie Lens|Paul Kalkbrenner|Adam Beyer|Black Coffee|Paul van Dyk|KAYTRANADA|Nujabes|J Dilla
      |Evanescence|Paramore|Scorpions|KoЯn|blink-182|Dire Straits|Limp Bizkit|The Offspring|The Smashing Pumpkins|My Chemical Romance|Fall Out Boy|The Strokes|Panic! At the Disco|Pantera|Eagles|Creedence Clearwater Revival|Blur|Soundgarden|Judas Priest|Slayer|Bring Me the Horizon|Lynyrd Skynyrd|Placebo|Louise Attaque|Kyo
      |Busta Rhymes|DMX|Cypress Hill|T.I.|Ludacris|Nelly|Mobb Deep|Beastie Boys|Rakim|Big L|Nipsey Hussle|Gucci Mane|Chief Keef|Lil Durk|Lil Baby|Gunna|Quavo|Metro Boomin|Don Toliver|Yeat|Ken Carson|Trippie Redd|Lil Peep|$uicideboy$|Megan Thee Stallion|Timbaland|Ice Spice|Yung Lean|Stormzy|Dave
      |Maluma|Ozuna|Don Omar|Anuel AA|Wisin & Yandel|Bizarrap|Natanael Cano|DaVido|Rema|Tems|Tyla|Shaggy|Alpha Blondy|Tiken Jah Fakoly|Cheb Mami|Rachid Taha|TWICE|Stray Kids|SEVENTEEN|Jungkook|JENNIE|LISA|NewJeans
      |Niska|Kaaris|Lacrim|La Fouine|Soprano|Dadju|MHD|Werenoi|Tiakola|Laylow|Freeze Corleone|Hamza|Vald|Lomepal|Alpha Wann|Youssoupha|113|Psy 4 de la Rime|Fonky Family|Sniper|Oxmo Puccino|Népal|PLK|Maes|Zola|SDM|Djadja & Dinaz|Alonzo|La Fève|Indila|Clara Luciani|Julien Doré|Slimane|Vianney`),
    // Très connus ou cultes, mal servis par leur nombre de fans
    or: l(`Lil Yachty|Joji|Mitski|Clairo|Lil Tecca|Fivio Foreign|Headie One|Digga D|Kano|Ghetts|Little Simz|AJ Tracey|Bones|Young Dolph|Key Glock|Project Pat|GloRilla|Pooh Shiesty|Kurupt|DJ Quik|Tha Dogg Pound|Coolio|Eve|Fat Joe
      |Khali|So La Lune|Ziak|Kekra|Zamdane|Luv Resval|Jolagreen23|winnterzuko|BEN plg|Deen Burbigo|Jazzy Bazz|Caballero & JeanJass|Roméo Elvis|Shay|ISHA|Lino|Passi|Assassin|Tunisiano|Kerchak|Favé|La Rvfleuze|Nono La Grinta|Yseult|L'Impératrice|Polo & Pan|Juliette Armanet
      |Breakbot|Etienne de Crécy|Leftfield|Bonobo|Perturbator|The Midnight|Noisecontrollers|Wildstylez|Brennan Heart|Coone|Dr. Peacock|Billx|Tale Of Us|Adam Port|Chris Lake|Vintage Culture|Wilkinson|Netsky|High Contrast|Flux Pavilion|Zeds dead|Nero|Datsik|ATB|Ferry Corsten|Paul Oakenfold|Above & Beyond|Darude|Vini Vici|Kordhell|Tom Misch|Khruangbin
      |Kabza De Small|DJ Maphorisa|CKay|Omah lay|Fireboy Dml|Tiwa Savage|Admiral T|Meryl|Spice|Shenseea|Chronixx|Protoje|Faudel|Cheb Bilal|Reda Taliani|Souad Massi|Morad|Quevedo|Eslabon Armado|Grupo Frontera|Xavi|Aimer|LiSA|Kenshi Yonezu|Fujii Kaze|Creepy Nuts|Hiroyuki Sawano|FLOW|LE SSERAFIM|IVE|ENHYPEN|Jimin|ROSÉ
      |Lamb of God|Mastodon|Trivium|Architects|Lorna Shore|Stone Temple Pilots|Vampire Weekend|Wallows|beabadoobee|Les Wampas|Luke
      |Shawn Mendes|Akon|Ne-Yo|Hozier|T-Pain|H.E.R.|Bryson Tiller|Summer Walker|PARTYNEXTDOOR|Brent Faiyaz|Daniel Caesar|Jhené Aiko|Alesso|Hardwell|Steve Aoki|ZEDD|Cassius|Phoenix|Mr. Oizo|SebastiAn|Stardust|Modjo|Chase & Status|Noisia|Sub Focus|Boris Brejcha|Anyma|Infected Mushroom|Excision|Rusko|Purple Disco Machine|Fisher|Carpenter Brut|Megadeth|Alice in Chains|Motörhead|Deftones|Avenged Sevenfold|Papa Roach|Sum 41|Sleep Token|Ghost|Sabaton|The Neighbourhood|Les Rita Mitsouko|TRUST|Saez|Feu! Chatterton|Matmatah|The Game|Nate Dogg|Eazy-E|Method Man|Gang Starr|KRS-One|Mos Def|Offset|Destroy Lonely|Juicy J|6IX9INE|POLO G|Schoolboy Q|Big Sean|2 Chainz|Jeezy|King Von|Pi'erre Bourne|Bladee|J Hus|Warren G|Too Short|E-40|Mac Dre|Prodigy|Nicky Jam|Arcangel|Feid|Fuerza Regida|Junior H|Asake|Ayra Starr|Beenie Man|Popcaan|Busy Signal|EXO|aespa|Ado|YOASOBI|Sinik|Rim'K|Mafia K'1 Fry|Ministère A.M.E.R.|Saïan Supa Crew|disiz|Koba LaD|Naps|Josman|Dinos|Luther|Pomme|Vitaa|Kendji Girac|Mister you|Médine|Hugo TSR`),
    // Les cultes d'un petit milieu, et ceux qui ont beaucoup de fans mais un cran en dessous des Or
    argent: l(`Lartiste|Keen' V|RK|Hornet La Frappe|L'Algérino|Timal|Leto|KeBlack|Naza|Gradur|Franglish|Zaho|Amel Bent|Showtek|Nicky Romero|Martin Solveig|W&W|Imen Es|4Keus|Marwa Loud|Three Days Grace|Foster the People|Simple Plan|Lil Jon|Sech|Grupo Firme|Moha La Squale
      |Lancey Foux|Homixide Gang|OsamaSon|Nettspend|DJ Paul|Lord Infamous|Gangsta Boo|Tommy Wright III|8ruki|Jwles|Jeune Morty|Lala &Ce|Ideal J|Alan Braxe|Squarepusher|Gunship|Sefa|Radium|Neophyte|Le Bask|Spiral Tribe|I Hate Models|Sara Landry|Klangkuenstler|Trym|Nico Moreno|999999999|Indira Paganotto|Reinier Zonneveld|Keinemusik|John Summit|Dom Dolla|Mau P|Dimension|Hybrid Minds|Shy FX|Nia Archives|Subtronics|DVRST|Interworld|Kelvin Momo|Uncle Waffles|Black Sherif|Zouk Machine|Jacob Desvarieux|King Gnu|(G)I-DLE`),
  };
})();
// Nombre de fans demandé aux artistes absents des listes
const FANS_OR = 900000, FANS_ARGENT = 80000;

const rareteArtiste = (() => {
  const parNom = new Map();
  for (const [rarete, noms] of Object.entries(CLASSEMENT_ARTISTES)) for (const n of noms) if (!parNom.has(n)) parNom.set(n, rarete);
  return (nom, fans) => parNom.get(nom) || (fans >= FANS_OR ? "or" : fans >= FANS_ARGENT ? "argent" : "bronze");
})();

// =====================================================================
//  POKER — Texas Hold'em contre Tony Montagne, Mamie Corleone et Kévin Bellefortune
//  Chacun reçoit 2 cartes, 5 cartes communes au milieu (flop, turn, river),
//  4 tours d'enchères. La meilleure main de 5 cartes gagne.
// =====================================================================

const TABLES_POKER = [
  { id: "radins", nom: "Table des Radins", icone: "🪙", blindes: [5, 10], cave: 500, desc: "Pour les fauchés, les lâches, et ceux qui ont déjà vendu un rein." },
  { id: "flambeurs", nom: "Table des Flambeurs", icone: "💸", blindes: [50, 100], cave: 5000, desc: "Ça sent la sueur, la peur et le divorce." },
  { id: "nababs", nom: "Table des Nababs", icone: "💎", blindes: [500, 1000], cave: 50000, desc: "Ici on mise des villas. Et parfois des membres de la famille." },
];

// Caractère des adversaires : agressivité, bluff, prudence, folie (tapis au hasard)
const STYLES_POKER = {
  tony:    { agress: 0.7, bluff: 0.35, prudence: 0.2, folie: 0.02 },
  josette: { agress: 0.25, bluff: 0.05, prudence: 0.7, folie: 0 },
  kevin:   { agress: 0.9, bluff: 0.3, prudence: 0.05, folie: 0.09 },
};

const REPLIQUES_POKER = {
  tony: {
    relance: ["DIS BONJOUR À MON P'TIT JETON !", "Je relance. Le monde est à moi. Enfin, le pot.", "Tu veux jouer au dur ? OK. Relance."],
    suit: ["Je suis. Je fais jamais confiance à personne, même pas à moi.", "Je paie. Pour voir ta tête quand tu perdras."],
    couche: ["Je me couche. Mais tu sais ce qui arrive aux gens qui me volent ?", "Ok. Tu gagnes celle-là. Profite, c'est peut-être ta dernière."],
    tapis: ["TAPIS ! Le monde est à moi !", "Tout. Je mets tout. Comme en 1983."],
    parole: ["Parole. *te fixe sans cligner des yeux*", "Check. Je t'ai à l'œil, cucaracha."],
    gagne: ["Tu vois ? Tony gagne toujours. Les autres finissent dans la piscine.", "Ça, c'est le business."],
    elimine: ["Je reviens. Avec mes amis. Et leurs amis."],
    revient: ["Me revoilà. J'ai « emprunté » de l'argent. Pose pas de questions."],
  },
  josette: {
    relance: ["Je relance. C'est une offre que tu ne peux pas refuser, mon chéri.", "Mamie relance. Laisse le flingue, prends les cannolis."],
    suit: ["Je suis. À mon âge, on a tout le temps… enfin, non, justement.", "Je paie. Avec la pension de feu mon mari. Paix à son âme. Ou pas."],
    couche: ["Je me couche. Mais je n'oublie jamais un visage.", "Pas cette fois. Mais un jour, peut-être, je te demanderai un service."],
    tapis: ["Tapis. De toute façon, mon testament est déjà écrit. Et tu n'es pas dedans."],
    parole: ["Parole, mon petit. Va dormir avec les poissons… je plaisante. Peut-être.", "Check. Mes petits-fils sont dans la salle. Tous les douze."],
    gagne: ["Merci mon chéri. C'est rien de personnel, c'est juste les affaires.", "On ne trahit jamais la famille. Ni Mamie."],
    elimine: ["Je reviens. Ma famille va… discuter avec toi."],
    revient: ["Coucou ! J'ai vendu le cheval. Enfin, sa tête."],
  },
  kevin: {
    relance: ["VENDS-MOI CE STYLO ! …Pardon. RELANCE !", "Je relance. Je ne quitterai PAS cette table !", "J'augmente. Le fric ne dort jamais."],
    suit: ["Je paie. C'est l'argent de mes clients de toute façon.", "Je suis. Easy money."],
    couche: ["Je me couche ?! Mon coach de vie va me tuer.", "Ok, retraite stratégique. Mais je reviens plus fort, genre Rocky 4."],
    tapis: ["TAAAAPIS !!! TO THE MOON !", "Tapis. Évidemment. J'ai investi tout l'argent de ma mère.", "TAPIS. Je sais pas ce que j'ai, mais j'ai la foi."],
    parole: ["Parole. Je check comme on check son portefeuille crypto : en pleurant.", "Check. Je prépare un coup de génie."],
    gagne: ["EZ. Je suis le Loup de la rue de la Gare !", "Et ça, c'est du talent. Ou une erreur de la banque."],
    elimine: ["Attends, j'appelle ma daronne, elle a une carte bleue."],
    revient: ["C'est bon, j'ai hypothéqué l'appart de ma mère. ON REPART !"],
  },
};
const PK = {
  table: null, joueurs: [], board: [], paquet: [], pot: 0,
  donneur: 0, miseActuelle: 0, relanceMin: 0, tour: -1, relancesDuTour: 0,
  enCours: false, attente: null, finMain: false, quitterDemande: false,
};

// ----- Choix de la table -----
function ouvrirPoker() {
  if (!PK.t3d) PK.t3d = new Table3D($("#pk-3d"), "poker");
  PK.t3d.demarrer();
  if (PK.table) { $("#pk-choix").classList.add("cache"); $("#pk-table").classList.remove("cache"); majPK(); return; }
  $("#pk-table").classList.add("cache");
  const zone = $("#pk-choix");
  zone.classList.remove("cache");
  zone.innerHTML = TABLES_POKER.map((t) => `
    <div class="carte-lieu" style="--c1:${t.id === "radins" ? "#0a8a45" : t.id === "flambeurs" ? "#c8102e" : "#8e24aa"}">
      <div class="icone">${t.icone}</div><h3>${t.nom}</h3>
      <p>Blindes ${dollars(t.blindes[0])} / ${dollars(t.blindes[1])}</p>
      <p>Cave : <strong>${dollars(t.cave)}</strong></p><p>${t.desc}</p>
      <button class="btn" data-table="${t.id}" ${Etat.argent() < t.cave ? "disabled" : ""}>S'asseoir</button>
    </div>`).join("") + `<p class="astuce" style="grid-column:1/-1">Tes adversaires : Tony Montagne (bluffeur), Mamie Corleone (prudente, rancunière) et Kévin Bellefortune (devine).</p>`;
  zone.querySelectorAll("[data-table]").forEach((b) => (b.onclick = () => sAsseoir(TABLES_POKER.find((t) => t.id === b.dataset.table))));
}

function sAsseoir(table) {
  if (!Etat.payer(table.cave)) return;
  Son.init();
  PK.table = table;
  const tapisBot = () => Math.round(table.cave * (0.8 + Math.random() * 0.8) / table.blindes[1]) * table.blindes[1];
  PK.joueurs = [
    { id: "toi", nom: "Toi", tapis: table.cave },
    { id: "tony", nom: "Tony Montagne", tapis: tapisBot() },
    { id: "josette", nom: "Mamie Corleone", tapis: tapisBot() },
    { id: "kevin", nom: "Kévin Bellefortune", tapis: tapisBot() },
  ];
  PK.donneur = Math.floor(Math.random() * 4);
  sauverJetonsPoker();
  $("#pk-choix").classList.add("cache");
  $("#pk-table").classList.remove("cache");
  boucleDuPoker();
}

async function quitterPoker() {
  if (!PK.table) { allerA("casino"); return; }
  if (PK.enCours) {
    PK.quitterDemande = true;
    toast("Tu quitteras la table à la fin de cette main.");
    if (PK.attente) PK.attente({ type: "couche" });
    return;
  }
  encaisserEtPartir();
}

// Les jetons posés sur la table sont notés dans la sauvegarde après chaque main :
// si on ferme la page en pleine partie, on les récupère au prochain lancement.
function sauverJetonsPoker() {
  Etat.charger().jetonsPoker = PK.table ? PK.joueurs[0].tapis : 0;
  Etat.sauver();
}
function rendreJetonsOublies() {
  // Page rechargée en pleine main de blackjack avec un bien en jeu : il est perdu, comme la mise
  const bien = Etat.charger().bienEnJeu;
  if (bien) {
    delete Etat.charger().bienEnJeu;
    Etat.retirerBien(bien);
    toast(`Tu t'es enfui en pleine main : Gérard garde ${BIENS[bien].nom}.`, "mauvais");
  }
  const j = Etat.charger().jetonsPoker;
  if (j > 0) {
    Etat.charger().jetonsPoker = 0;
    Etat.modifier(j);
    toast(`Tu avais quitté la table de poker : Gérard te rend tes ${dollars(j)} de jetons.`);
  }
}

function encaisserEtPartir() {
  const moi = PK.joueurs[0];
  if (moi.tapis > 0) { Etat.modifier(moi.tapis); toast(`Tu repars avec ${dollars(moi.tapis)}.`); }
  Etat.charger().jetonsPoker = 0;
  Etat.sauver();
  PK.table = null;
  PK.quitterDemande = false;
  allerA("casino");
}

// ----- La boucle : une main après l'autre -----
async function boucleDuPoker() {
  while (PK.table) {
    const avant = PK.joueurs[0].tapis;
    await jouerUneMain();
    if (!PK.table) return;
    Plateforme.signaler("vegas-manche"); // défis de la Salle des jeux
    Etat.compterManche(PK.joueurs[0].tapis - avant);
    sauverJetonsPoker();
    if (PK.joueurs[0].tapis <= 0) {
      Gerard.memoire().plume = true;
      PK.table = null;
      sauverJetonsPoker();
      fenetre("💀 Plus de jetons", "<p>Tu t'es fait plumer. Kévin crie « TO THE MOON » et Mamie Corleone te fait un petit signe… de la main qui tient le couteau à gâteau.</p>", [{ texte: "Retour au casino", action: () => allerA("casino") }]);
      return;
    }
    if (PK.quitterDemande) { encaisserEtPartir(); return; }
    await attendreBouton("Main suivante");
  }
}

function attendreBouton(texte) {
  return new Promise((ok) => {
    const zone = $("#pk-actions");
    zone.innerHTML = "";
    const b = document.createElement("button");
    b.className = "btn"; b.textContent = texte;
    b.onclick = () => ok();
    zone.appendChild(b);
  });
}

const suivant = (i) => (i + 1) % PK.joueurs.length;

async function jouerUneMain() {
  const [pb, gb] = PK.table.blindes;
  // Les adversaires ruinés reviennent avec de l'argent frais
  for (const p of PK.joueurs) {
    if (p.id !== "toi" && p.tapis <= 0) {
      p.tapis = Math.round(PK.table.cave * (0.8 + Math.random() * 0.8) / gb) * gb;
      direPK(p, "revient", 100);
    }
  }
  PK.enCours = true;
  PK.board = [];
  PK.paquet = nouveauPaquet(1);
  PK.pot = 0;
  PK.relanceMin = gb;
  for (const p of PK.joueurs) Object.assign(p, { cartes: [], mise: 0, totale: 0, couche: false, toutDedans: false, aAgi: false, action: "", mainNom: "", gagnant: false, montre: false, lynx: -1 });
  PK.donneur = suivant(PK.donneur);
  PK.versGagnant = undefined;
  info("");

  // Blindes
  const ipb = suivant(PK.donneur), igb = suivant(ipb);
  miserPK(PK.joueurs[ipb], Math.min(pb, PK.joueurs[ipb].tapis)); PK.joueurs[ipb].action = "P. blinde";
  miserPK(PK.joueurs[igb], Math.min(gb, PK.joueurs[igb].tapis)); PK.joueurs[igb].action = "G. blinde";
  PK.miseActuelle = gb;

  // Distribution
  for (let tour = 0; tour < 2; tour++) {
    for (let k = 1; k <= 4; k++) {
      PK.joueurs[(PK.donneur + k) % 4].cartes.push(PK.paquet.pop());
      Son.carte(); majPK(); await attendre(110);
    }
  }
  // Bonus du bar : l'œil de lynx de Rain Woman montre une carte d'un adversaire
  if (Etat.utiliserBonus("lynx")) {
    const cible = PK.joueurs[hasard(1, 3)];
    cible.lynx = hasard(0, 1);
    toast(`👁️ Œil de lynx : tu aperçois une carte de ${cible.nom}.`);
  }
  majPK();

  // 4 tours d'enchères
  await tourDEncheres(suivant(igb));
  for (const nb of [3, 1, 1]) {
    if (PK.joueurs.filter((p) => !p.couche).length < 2) break;
    for (const p of PK.joueurs) { p.mise = 0; p.aAgi = false; if (!p.toutDedans && !p.couche) p.action = ""; }
    PK.miseActuelle = 0; PK.relanceMin = gb;
    PK.paquet.pop(); // carte "brûlée"
    if (nb === 1) await Tension.suspense(600); // la carte suivante se fait attendre
    for (let i = 0; i < nb; i++) { PK.board.push(PK.paquet.pop()); Son.carte(); majPK(); await attendre(250); }
    await attendre(300);
    const peuventMiser = PK.joueurs.filter((p) => !p.couche && !p.toutDedans).length;
    if (peuventMiser >= 2) await tourDEncheres(suivant(PK.donneur));
    else await attendre(700); // tout le monde est à tapis : on déroule les cartes
  }
  await abattage();
  PK.enCours = false;
  PK.tour = -1;
  majPK();
}

// ----- Un tour d'enchères -----
async function tourDEncheres(debut) {
  let i = debut;
  PK.relancesDuTour = 0;
  for (let securite = 0; securite < 60; securite++) {
    const enJeu = PK.joueurs.filter((p) => !p.couche);
    if (enJeu.length === 1) return;
    const peuvent = enJeu.filter((p) => !p.toutDedans);
    if (peuvent.every((p) => p.aAgi && p.mise === PK.miseActuelle)) return;
    if (peuvent.length === 1 && peuvent[0].mise >= PK.miseActuelle && enJeu.length > 1 && peuvent[0].aAgi) return;
    if (peuvent.length === 0) return;

    const p = PK.joueurs[i];
    if (!p.couche && !p.toutDedans && !(p.aAgi && p.mise === PK.miseActuelle)) {
      PK.tour = i;
      majPK();
      const action = p.id === "toi" ? await actionDuJoueur(p) : await actionAdversaire(p);
      appliquerAction(p, action);
      majPK();
      await attendre(p.id === "toi" ? 150 : 350);
    }
    i = suivant(i);
  }
}

function miserPK(p, montant) {
  montant = Math.min(montant, p.tapis);
  p.tapis -= montant; p.mise += montant; p.totale += montant;
  PK.pot += montant;
  if (p.tapis === 0) p.toutDedans = true;
  if (p.id === "toi") sauverJetonsPoker(); // noté tout de suite : recharger la page n'annule pas une mise
  if (montant > 0) Son.jeton();
}

function appliquerAction(p, a) {
  const aSuivre = PK.miseActuelle - p.mise;
  if (a.type === "couche") { p.couche = true; p.action = "Couché"; direPK(p, "couche"); }
  else if (a.type === "parole" && aSuivre === 0) { p.action = "Parole"; direPK(p, "parole", 0.35); }
  else if (a.type === "suit" || (a.type === "parole" && aSuivre > 0)) {
    miserPK(p, aSuivre);
    p.action = p.toutDedans ? "TAPIS" : `Suit ${dollars(aSuivre)}`;
    direPK(p, "suit", 0.3);
  } else { // relance ou tapis
    const cible = a.type === "tapis" ? p.mise + p.tapis : Math.min(a.montant, p.mise + p.tapis);
    if (cible <= PK.miseActuelle) { miserPK(p, aSuivre); p.action = p.toutDedans ? "TAPIS" : "Suit"; }
    else {
      const ecart = cible - PK.miseActuelle;
      if (ecart >= PK.relanceMin) PK.relanceMin = ecart;
      PK.miseActuelle = cible;
      miserPK(p, cible - p.mise);
      PK.relancesDuTour++;
      for (const q of PK.joueurs) if (q !== p) q.aAgi = false; // les autres doivent répondre
      p.action = p.toutDedans ? "TAPIS !" : `Relance à ${dollars(cible)}`;
      direPK(p, p.toutDedans ? "tapis" : "relance", p.toutDedans ? 1 : 0.6);
    }
  }
  p.aAgi = true;
  majTensionPK();
}

// La tension dépend de la part de tes jetons déjà dans le pot
function majTensionPK() {
  const moi = PK.joueurs[0];
  const n = moi.couche ? 0 : Tension.calculer(moi.totale, moi.totale + moi.tapis);
  Tension.regler("#ecran-poker", n);
  PK.t3d?.zoomer(n);
}

// ----- Les décisions des adversaires -----
async function actionAdversaire(p) {
  // Si tu es couché, les autres jouent vite : on ne te fait pas attendre
  await attendre((500 + Math.random() * 700) * (PK.joueurs[0].couche ? 0.4 : 1));
  const st = STYLES_POKER[p.id];
  const aSuivre = PK.miseActuelle - p.mise;
  const adversaires = PK.joueurs.filter((q) => !q.couche && q !== p).length;
  let chances = chancesDeGagner(p.cartes, PK.board, adversaires, 160) + (Math.random() - 0.5) * 0.1;
  const cote = aSuivre / (PK.pot + aSuivre);
  const peutRelancer = PK.relancesDuTour < 4;

  if (Math.random() < st.folie && peutRelancer) return { type: "tapis" };
  if (aSuivre === 0) {
    if (peutRelancer && (chances > 0.62 - st.agress * 0.15 || Math.random() < st.bluff * 0.3)) return relanceAdversaire(p, chances);
    return { type: "parole" };
  }
  const exigence = cote + st.prudence * 0.12 - st.agress * 0.05 + (aSuivre >= p.tapis ? 0.08 : 0);
  if (chances < exigence) {
    if (peutRelancer && Math.random() < st.bluff * 0.12) return relanceAdversaire(p, chances);
    return { type: "couche" };
  }
  if (peutRelancer && chances > 0.7 - st.agress * 0.12 && Math.random() < 0.35 + st.agress * 0.4) return relanceAdversaire(p, chances);
  return { type: "suit" };
}

function relanceAdversaire(p, chances) {
  const gb = PK.table.blindes[1];
  const taille = PK.pot * (0.5 + Math.random() * 0.6 + (chances > 0.8 ? 0.6 : 0));
  let cible = PK.miseActuelle + Math.max(PK.relanceMin, Math.round(taille / gb) * gb);
  if (cible >= p.mise + p.tapis * 0.85) return { type: "tapis" };
  return { type: "relance", montant: cible };
}

// ----- L'action du joueur : on attend un clic -----
function actionDuJoueur(p) {
  if (PK.quitterDemande) return Promise.resolve({ type: "couche" }); // il a demandé à partir : il se couche
  return new Promise((ok) => {
    PK.attente = (a) => { PK.attente = null; ok(a); };
    const aSuivre = PK.miseActuelle - p.mise;
    const max = p.mise + p.tapis;
    const min = Math.min(max, PK.miseActuelle + PK.relanceMin);
    const zone = $("#pk-actions");
    zone.innerHTML = `
      <button class="btn rouge" data-a="couche">Se coucher</button>
      <button class="btn vert" data-a="suit">${aSuivre === 0 ? "Parole" : aSuivre >= p.tapis ? `Suivre (TAPIS ${dollars(p.tapis)})` : `Suivre ${dollars(aSuivre)}`}</button>
      ${max > PK.miseActuelle && aSuivre < p.tapis ? `
        <span class="relance">
          <input type="range" id="pk-relance-val" min="${min}" max="${max}" step="${PK.table.blindes[1]}" value="${min}">
          <button class="btn" data-a="relance">Relancer à <span id="pk-relance-txt">${dollars(min)}</span></button>
        </span>
        <button class="btn sombre petit" data-pot="0.5">½ pot</button>
        <button class="btn sombre petit" data-pot="1">Pot</button>
        <button class="btn rouge" data-a="tapis">TAPIS (${dollars(p.tapis)})</button>` : ""}`;
    const curseur = $("#pk-relance-val");
    const majTexte = () => ($("#pk-relance-txt").textContent = dollars(+curseur.value));
    if (curseur) curseur.oninput = majTexte;
    zone.querySelectorAll("[data-pot]").forEach((b) => (b.onclick = () => {
      curseur.value = Math.max(min, Math.min(max, PK.miseActuelle + Math.round(PK.pot * +b.dataset.pot)));
      majTexte();
    }));
    zone.querySelectorAll("[data-a]").forEach((b) => (b.onclick = () => {
      if (!PK.attente) return; // ce n'est plus ton tour
      const t = b.dataset.a;
      if (t === "suit") PK.attente({ type: aSuivre === 0 ? "parole" : "suit" });
      else if (t === "relance") PK.attente({ type: "relance", montant: +curseur.value });
      else PK.attente({ type: t });
    }));
  });
}

// ----- Abattage : qui gagne quoi -----
async function abattage() {
  // Les dernières mises rejoignent le pot (animation), puis on désigne le gagnant
  for (const p of PK.joueurs) p.mise = 0;
  majPK();
  await attendre(500);
  const enJeu = PK.joueurs.filter((p) => !p.couche);
  const moi = PK.joueurs[0];
  const niveau = Tension.niveau; // pour la mise en scène de la fin
  PK.t3d?.zoomer(0);

  if (enJeu.length === 1) {
    Tension.arreter();
    const g = enJeu[0];
    g.tapis += PK.pot;
    g.gagnant = true;
    PK.versGagnant = PK.joueurs.indexOf(g);
    info(`${g.nom} ramasse ${dollars(PK.pot)}`);
    if (g === moi) {
      debloquer("pk-pot");
      if (PK.board.length >= 3 && categorie(meilleureMain(moi.cartes.concat(PK.board)).score) === 0) debloquer("pk-bluff");
      Son.gain();
    } else direPK(g, "gagne", 0.7);
    PK.pot = 0;
    majPK();
    return;
  }

  // On retourne les cartes
  await Tension.suspense(600);
  for (const p of enJeu) {
    p.montre = true;
    p.score = meilleureMain(p.cartes.concat(PK.board)).score;
    p.mainNom = nomMain(p.score);
  }
  majPK();
  await attendre(900);

  // Pots annexes : chaque niveau de mise forme un pot, que seuls ceux qui ont mis assez peuvent gagner
  const niveaux = [...new Set(enJeu.map((p) => p.totale))].sort((a, b) => a - b);
  let precedent = 0;
  const gains = new Map();
  niveaux.forEach((niveau, idx) => {
    let montant = 0;
    for (const p of PK.joueurs) montant += Math.max(0, Math.min(p.totale, niveau) - precedent);
    if (idx === niveaux.length - 1) for (const p of PK.joueurs) montant += Math.max(0, p.totale - niveau); // reste éventuel
    const eligibles = enJeu.filter((p) => p.totale >= niveau);
    const meilleur = Math.max(...eligibles.map((p) => p.score));
    const gagnants = eligibles.filter((p) => p.score === meilleur);
    const part = Math.floor(montant / gagnants.length);
    gagnants.forEach((g, k) => gains.set(g, (gains.get(g) || 0) + part + (k === 0 ? montant - part * gagnants.length : 0)));
    precedent = niveau;
  });

  const textes = [];
  for (const [g, montant] of gains) {
    if (montant <= 0) continue;
    g.tapis += montant;
    g.gagnant = true;
    if (PK.versGagnant === undefined) PK.versGagnant = PK.joueurs.indexOf(g);
    textes.push(`${g.nom} gagne ${dollars(montant)} (${g.mainNom})`);
    if (g === moi) {
      debloquer("pk-pot");
      if (categorie(g.score) >= 5) debloquer("pk-couleur");
    } else direPK(g, "gagne", 0.8);
  }
  PK.pot = 0;
  info(textes.join(" · "));
  // Les adversaires qui ont perdu le coup enragent
  PK.joueurs.forEach((p, i) => { if (p.id !== "toi" && !p.couche && !p.gagnant) reagirPerso($(`#pk-siege-${i} .perso`), "rage"); });
  const gainNet = (gains.get(moi) || 0) - moi.totale;
  if (moi.couche || gainNet === 0) Tension.arreter(); else Tension.final("#ecran-poker", niveau, gainNet > 0);
  if (moi.gagnant) Son.gros(); else if (!moi.couche) Son.perte();

  // Éliminations
  for (const p of PK.joueurs) {
    if (p.id !== "toi" && p.tapis <= 0) {
      setTimeout(() => direPK(p, "elimine", 1), 600);
      if (moi.gagnant) debloquer("pk-elimine");
    }
  }
  majPK();
}

// ----- Affichage -----
function info(texte) { $("#pk-info").textContent = texte; }

// Ce que fait le personnage 3D selon son action (même s'il ne dit rien)
const GESTES_POKER = { couche: "triste", relance: "joie", tapis: "choc", gagne: "joie", elimine: "triste" };

function direPK(p, type, chance = 1) {
  if (p.id === "toi") return;
  const el = $(`#pk-siege-${PK.joueurs.indexOf(p)} .perso`);
  if (!el) return;
  if (GESTES_POKER[type]) reagirPerso(el, GESTES_POKER[type]);
  if (Math.random() > chance) return;
  const idx = PK.joueurs.indexOf(p);
  parler(el, choisir(REPLIQUES_POKER[p.id][type]), idx === 3 ? "gauche" : "");
  if (p.id === "josette" && type === "parole") peter(el);
}

function majPK() {
  if (!PK.table) return;
  majPK3D();
  $("#pk-pot").textContent = `Pot : ${dollars(PK.pot)}`;
  const finie = !PK.enCours;
  PK.joueurs.forEach((p, i) => {
    const siege = $(`#pk-siege-${i}`);
    // On garde le portrait (et sa bulle) s'il existe déjà
    if (!siege.querySelector(".pk-joueur")) {
      siege.innerHTML = `<div class="pk-joueur">${p.id !== "toi" ? `<div class="perso"></div>` : ""}
        <div class="pk-plaque"><div class="nom"></div><div class="tapis-joueur"></div></div>
        <div class="pk-main-nom"></div><div class="pk-mise-pose"></div></div>`;
      if (p.id !== "toi") dessinerPerso(siege.querySelector(".perso"), p.id);
    }
    const bloc = siege.querySelector(".pk-joueur");
    bloc.className = "pk-joueur" + (PK.tour === i && PK.enCours ? " actif" : "") + (p.couche ? " couche" : "") + (p.gagnant && finie ? " gagnant" : "");
    bloc.querySelector(".nom").innerHTML = `${p.nom}${i === PK.donneur ? '<span class="bouton-donneur">D</span>' : ""}`;
    bloc.querySelector(".tapis-joueur").textContent = dollars(p.tapis);
    bloc.querySelector(".pk-main-nom").textContent = p.mainNom || "";
    bloc.querySelector(".pk-mise-pose").innerHTML = p.action ? `<span class="pk-action">${p.action}</span> ${p.mise ? dollars(p.mise) : ""}` : (p.mise ? dollars(p.mise) : "");
  });
  if (PK.tour !== 0 || finie) {
    if (PK.enCours) $("#pk-actions").innerHTML = `<span style="color:var(--gris)">${PK.joueurs[PK.tour] ? PK.joueurs[PK.tour].nom + " réfléchit…" : ""}</span>`;
  }
}

// ----- La table en 3D (voir table3d.js) -----
// Places autour de la table ovale : 0 = toi (en bas), 1 = gauche, 2 = en haut, 3 = droite.
// carte(k) = position de ta k-ième carte, mise = où tu poses tes jetons, bouton = bouton du donneur
const SIEGES_3D = [
  { carte: (k) => ({ x: -0.5 + k * 1.0, z: 2.4, rot: 0 }), mise: { x: 0, z: 1.45 }, bouton: { x: 1.55, z: 2.3 } },
  { carte: (k) => ({ x: -3.65, z: -0.5 + k * 1.0, rot: Math.PI / 2 }), mise: { x: -2.7, z: 1.05 }, bouton: { x: -3.9, z: 1.45 } },
  { carte: (k) => ({ x: -0.5 + k * 1.0, z: -2.4, rot: Math.PI }), mise: { x: 0, z: -1.45 }, bouton: { x: -1.55, z: -2.3 } },
  { carte: (k) => ({ x: 3.65, z: -0.5 + k * 1.0, rot: -Math.PI / 2 }), mise: { x: 2.7, z: 1.05 }, bouton: { x: 3.9, z: -1.45 } },
];
const POT_3D = { x: -1.6, z: 0.85 };
const boardPos = (i) => ({ x: -2.0 + i * 1.0, z: -0.2 });

function majPK3D() {
  const t = PK.t3d;
  if (!t) return;
  const toutes = [];
  PK.board.forEach((c, i) => { t.placerCarte(c, { ...boardPos(i), face: true }); toutes.push(c); });
  PK.joueurs.forEach((p, i) => {
    if (p.couche || !p.cartes) return; // cartes couchées : ramassées
    p.cartes.forEach((c, k) => {
      const visible = p.id === "toi" || p.montre || p.lynx === k;
      t.placerCarte(c, { ...SIEGES_3D[i].carte(k), face: visible, y: 0.012 + k * 0.004 });
      toutes.push(c);
    });
  });
  t.garderCartes(toutes);
  // Mises de chacun devant soi ; quand le tour se termine, elles glissent vers le pot
  PK.joueurs.forEach((p, i) => t.pile("mise" + i, p.mise || 0, SIEGES_3D[i].mise, POT_3D));
  // Le pot : ce qui a déjà été ramassé. À la fin, il glisse vers le gagnant.
  const ramasse = PK.pot - PK.joueurs.reduce((s, p) => s + (p.mise || 0), 0);
  const versGagnant = PK.versGagnant !== undefined ? SIEGES_3D[PK.versGagnant].mise : null;
  t.pile("pot", Math.max(0, ramasse), POT_3D, versGagnant);
  t.placerBouton(SIEGES_3D[PK.donneur].bouton);
}

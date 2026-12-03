// =====================================================================
//  BLACKJACK — contre Gérard
//  Règles : 6 paquets, Gérard reste à 17, le blackjack paie 3 contre 2,
//  on peut doubler et séparer (une fois). On peut aussi miser une maison ou une voiture.
// =====================================================================

const BJ = {
  sabot: [],
  phase: "mise",        // "mise" → "jeu" → "fin"
  mains: [],            // les mains du joueur : { cartes, mise, bien, finie, resultat }
  croupier: [],
  active: 0,            // numéro de la main en cours
  cacheRetournee: false,
  mise: null,
  derniereMise: 50,
};

function valeurBJ(cartes) {
  let total = 0, as = 0;
  for (const c of cartes) {
    if (c.r === 14) { total += 11; as++; }
    else total += Math.min(10, c.r);
  }
  while (total > 21 && as > 0) { total -= 10; as--; } // un As vaut 1 si 11 fait sauter
  return total;
}
const estBlackjack = (cartes) => cartes.length === 2 && valeurBJ(cartes) === 21;

function tirerCarteBJ() {
  if (BJ.sabot.length < 60) { BJ.sabot = nouveauPaquet(6); toast("Gérard mélange le sabot… avec ses doigts sales."); }
  Son.carte();
  reagirPerso($("#bj-gerard"), "distribue"); // Gérard envoie la carte d'un coup de poignet
  return BJ.sabot.pop();
}

function ouvrirBlackjack() {
  dessinerPerso($("#bj-gerard"), "gerard");
  if (!BJ.t3d) BJ.t3d = new Table3D($("#bj-3d"), "blackjack");
  BJ.t3d.demarrer();
  if (!BJ.mise) BJ.mise = creerMise($("#bj-mise"), { surChangement: majBJ });
  if (BJ.phase === "fin") BJ.phase = "mise";
  if (BJ.phase !== "mise") Tension.regler("#ecran-blackjack", BJ.niveau); // main laissée en cours : l'ambiance revient
  if (BJ.phase === "mise") { BJ.mise.bloquer(false); BJ.mise.redessiner(); }
  parler($("#bj-gerard"), Gerard.accueil());
  majBJ();
}

// ----- Distribution -----
async function distribuerBJ() {
  const m = BJ.mise;
  if (!m.valide()) { toast(`Mise minimum : 10 $. Et pas plus que ce que t'as.`, "mauvais"); Son.erreur(); return; }
  BJ.derniereMise = m.cash;
  BJ.avant = Etat.argent();
  if (m.bien) Etat.charger().bienEnJeu = m.bien; // noté : recharger la page ne sauve pas le bien
  if (m.cash > 0) Etat.modifier(-m.cash);
  Etat.sauver();
  BJ.mains = [{ cartes: [], mise: m.cash, bien: m.bien, finie: false, resultat: "" }];
  BJ.croupier = [];
  BJ.active = 0;
  BJ.cacheRetournee = false;
  BJ.phase = "distribution";
  BJ.niveau = Tension.calculer(m.cash, BJ.avant, !!m.bien);
  Tension.regler("#ecran-blackjack", BJ.niveau);
  BJ.t3d?.zoomer(BJ.niveau);
  const pique = Gerard.surMise(m.cash, BJ.niveau, m.bien ? BIENS[m.bien].nom : "");
  if (pique) parler($("#bj-gerard"), pique);
  m.bloquer(true);
  message("");
  Etat.charger().stats.mains++;

  const main = BJ.mains[0];
  for (const cible of ["joueur", "croupier", "joueur", "croupier"]) {
    (cible === "joueur" ? main.cartes : BJ.croupier).push(tirerCarteBJ());
    majBJ();
    await Tension.pause(380);
  }
  if (Math.random() < 0.07) { peter($("#bj-gerard")); parler($("#bj-gerard"), choisir(GERARD.pet)); }

  const croupierBJ = estBlackjack(BJ.croupier);
  if (estBlackjack(main.cartes)) debloquer("bj-naturel");
  // Gérard regarde sa carte cachée s'il montre un As ou un 10
  if (croupierBJ || estBlackjack(main.cartes)) {
    main.finie = true;
    await finDeMainBJ();
    return;
  }
  BJ.phase = "jeu";
  majBJ();
}

// ----- Actions du joueur -----
function mainActive() { return BJ.mains[BJ.active]; }

async function tirerBJ() {
  const main = mainActive();
  main.cartes.push(tirerCarteBJ());
  const v = valeurBJ(main.cartes);
  if (v > 21) { main.finie = true; main.resultat = "SAUTÉ"; parler($("#bj-gerard"), Gerard.phrase(GERARD.bust)); setTimeout(() => reagirPerso($("#bj-gerard"), "joie"), 500); }
  else if (v === 21) main.finie = true;
  majBJ();
  if (main.finie) await mainSuivanteBJ();
}

async function resterBJ() {
  mainActive().finie = true;
  await mainSuivanteBJ();
}

// Tu as remis de l'argent en jeu (doubler, séparer) : la tension peut monter
function monterTensionBJ() {
  const total = BJ.mains.reduce((s, m) => s + m.mise, 0);
  BJ.niveau = Math.max(BJ.niveau, Tension.calculer(total, BJ.avant));
  Tension.regler("#ecran-blackjack", BJ.niveau);
  BJ.t3d?.zoomer(BJ.niveau);
}

async function doublerBJ() {
  const main = mainActive();
  if (!Etat.payer(main.mise)) return;
  main.mise *= 2;
  main.double = true;
  Son.jeton();
  monterTensionBJ();
  BJ.phase = "attente"; // pas de bouton pendant le suspense
  majBJ();
  await Tension.suspense(600);
  BJ.phase = "jeu";
  await tirerBJ();
  if (!main.finie) { main.finie = true; await mainSuivanteBJ(); }
}

async function separerBJ() {
  const main = mainActive();
  if (!Etat.payer(main.mise)) return;
  const seconde = { cartes: [main.cartes.pop()], mise: main.mise, bien: null, finie: false, resultat: "" };
  BJ.mains.push(seconde);
  monterTensionBJ();
  const asSepares = main.cartes[0].r === 14;
  main.cartes.push(tirerCarteBJ()); majBJ(); await attendre(300);
  seconde.cartes.push(tirerCarteBJ()); majBJ();
  if (asSepares) { main.finie = true; seconde.finie = true; await mainSuivanteBJ(); } // As séparés : une seule carte chacun
  else if (valeurBJ(main.cartes) === 21) { main.finie = true; await mainSuivanteBJ(); }
}

async function mainSuivanteBJ() {
  while (BJ.active < BJ.mains.length && BJ.mains[BJ.active].finie) BJ.active++;
  if (BJ.active < BJ.mains.length) {
    const m = mainActive();
    if (valeurBJ(m.cartes) === 21) { m.finie = true; return mainSuivanteBJ(); }
    majBJ();
    return;
  }
  await finDeMainBJ();
}

// ----- Gérard joue, puis on paie -----
async function finDeMainBJ() {
  Plateforme.signaler("vegas-manche"); // défis de la Salle des jeux
  BJ.phase = "croupier";
  if (BJ.niveau) { majBJ(); message("Gérard retourne sa carte…"); await Tension.suspense(700); message(""); }
  BJ.cacheRetournee = true;
  BJ.croupier[1]._retourner = true;
  majBJ();
  await Tension.pause(600);
  const toutesSautees = BJ.mains.every((m) => valeurBJ(m.cartes) > 21);
  const naturel = BJ.mains.length === 1 && estBlackjack(BJ.mains[0].cartes);
  if (!toutesSautees && !naturel && !estBlackjack(BJ.croupier)) {
    while (valeurBJ(BJ.croupier) < 17) {
      await Tension.suspense(450); // la carte suivante se fait attendre
      BJ.croupier.push(tirerCarteBJ());
      majBJ();
      await Tension.pause(650);
    }
  }
  const vc = valeurBJ(BJ.croupier);
  const croupierBJ = estBlackjack(BJ.croupier);
  if (vc > 21) {
    parler($("#bj-gerard"), choisir(GERARD.croupierBust));
    reagirPerso($("#bj-gerard"), "choc");
    if (Math.random() < 0.4) setTimeout(() => peter($("#bj-gerard")), 900);
  }

  // Porte-bonheur de M. Loup : il sert pour cette main, gagnée ou perdue
  const bonusLoup = Etat.utiliserBonus("portebonheur");
  let chance = bonusLoup === true ? 300 : bonusLoup || 0; // (true = anciennes sauvegardes)
  let bilan = 0, bienPerdu = false;
  const bienMise = BJ.mains[0].bien;
  for (const main of BJ.mains) {
    const v = valeurBJ(main.cartes);
    const bj = estBlackjack(main.cartes) && BJ.mains.length === 1;
    let resultat; // "gagne", "perd", "egal", "bj"
    if (v > 21) resultat = "perd";
    else if (croupierBJ && !bj) resultat = "perd";
    else if (bj && !croupierBJ) resultat = "bj";
    else if (bj && croupierBJ) resultat = "egal";
    else if (vc > 21 || v > vc) resultat = "gagne";
    else if (v === vc) resultat = "egal";
    else resultat = "perd";

    let gain = 0;
    const valeurBien = main.bien ? BIENS[main.bien].prix : 0;
    if (resultat === "bj") gain = main.mise * 2.5 + valeurBien * 1.5;
    if (resultat === "gagne") gain = main.mise * 2 + valeurBien;
    if (resultat === "egal") gain = main.mise;
    if ((resultat === "gagne" || resultat === "bj") && chance > 0) {
      const plus = Math.min(main.mise, chance);
      chance = 0;
      gain += plus;
      toast(`🍀 M. Loup a réglé le problème : +${dollars(plus)} !`);
    }
    if (gain) Etat.modifier(gain);
    bilan += gain - main.mise;

    if (main.bien) {
      const b = BIENS[main.bien];
      if (resultat === "perd") {
        Etat.retirerBien(main.bien);
        toast(`💀 Gérard empoche les clés de ton bien : ${b.nom}.`, "mauvais");
        debloquer("pari-perdu");
        bilan -= valeurBien;
        bienPerdu = true;
      } else if (resultat !== "egal") {
        toast(`🎉 Tu gardes ${b.nom} ET tu touches ${dollars(gain - main.mise * 2)} !`);
        debloquer("pari-gagne");
        bilan += valeurBien;
      }
    }
    if ((resultat === "gagne" || resultat === "bj") && main.cartes.length >= 5) debloquer("bj-5cartes");
    if (resultat === "gagne" || resultat === "bj") Plateforme.signaler("vegas-bj"); // défis de la Salle des jeux
    main.resultat = { bj: "BLACKJACK !", gagne: "GAGNÉ", egal: "ÉGALITÉ", perd: v > 21 ? "SAUTÉ" : "PERDU" }[resultat];
    payerBJ3D(main, BJ.mains.indexOf(main), resultat, gain);
  }

  Etat.compterManche(bilan);
  const coup = { bilan, niveau: BJ.niveau, bien: bienMise ? BIENS[bienMise].nom : "", bienPerdu };
  BJ.t3d?.zoomer(0);
  if (bilan === 0) Tension.arreter(); else Tension.final("#ecran-blackjack", BJ.niveau, bilan > 0);

  if (bilan > 0) {
    message(`+${dollars(bilan)}`, "gagne");
    const bjNaturel = BJ.mains.some((m) => m.resultat === "BLACKJACK !");
    parler($("#bj-gerard"), Gerard.resultat(coup, bjNaturel ? GERARD.blackjack : GERARD.gagne));
    // Tu gagnes : Gérard enrage (ou tombe de sa chaise sur un blackjack)
    setTimeout(() => reagirPerso($("#bj-gerard"), bjNaturel || bilan > 5000 ? "choc" : "rage"), vc > 21 ? 1500 : 0);
    bilan > 5000 || BJ.niveau ? Son.gros() : Son.gain();
  } else if (bilan < 0) {
    message(`−${dollars(-bilan)}`, "perdu");
    parler($("#bj-gerard"), Gerard.resultat(coup, GERARD.perd));
    reagirPerso($("#bj-gerard"), "joie"); // tu perds : Gérard jubile
    Son.perte();
  } else {
    message("Égalité", "");
    parler($("#bj-gerard"), Gerard.resultat(coup, GERARD.egalite));
  }

  delete Etat.charger().bienEnJeu;
  Etat.sauver();
  BJ.phase = "fin";
  BJ.tFin = performance.now();
  setTimeout(() => { if (BJ.phase === "fin") majBJ(); }, 2000);
  BJ.mise.cash = Math.min(BJ.derniereMise, Etat.argent());
  BJ.mise.bien = null;
  BJ.mise.bloquer(false);
  majBJ();
}

function message(texte, classe = "") {
  const el = $("#bj-message");
  el.className = "message-table " + classe;
  el.textContent = texte;
}

// ----- Affichage -----
function majBJ() {
  // Cartes de Gérard
  const cache = !BJ.cacheRetournee;
  $("#bj-total-croupier").textContent = BJ.croupier.length
    ? `· ${cache ? valeurBJ([BJ.croupier[0]]) + " + ?" : valeurBJ(BJ.croupier)}` : "";
  majBJ3D(cache);

  // Étiquettes des mains du joueur (les cartes elles-mêmes sont en 3D)
  $("#bj-mains-joueur").innerHTML = BJ.mains.map((m, i) => `
    <div class="main-joueur ${BJ.phase === "jeu" && i === BJ.active ? "active" : ""}">
      <div class="info"><span>${BJ.mains.length > 1 ? `Main ${i + 1} · ` : "Toi · "}${valeurBJ(m.cartes)}</span>
        <span>${dollars(m.mise)}${m.bien ? ` + ${BIENS[m.bien].emoji}` : ""}</span></div>
      <div class="resultat">${m.resultat || ""}</div>
    </div>`).join("");

  // Boutons
  const zone = $("#bj-actions");
  zone.innerHTML = "";
  const bouton = (texte, classe, action, actif = true) => {
    const b = document.createElement("button");
    b.className = "btn " + classe;
    b.textContent = texte;
    b.disabled = !actif;
    b.onclick = () => { Son.init(); action(); };
    zone.appendChild(b);
  };
  if (BJ.phase === "mise" || BJ.phase === "fin") {
    bouton(BJ.phase === "fin" ? "Nouvelle main" : "Distribuer", "", distribuerBJ, BJ.mise && BJ.mise.valide());
    ajouterBoutonPitie(zone, () => { BJ.mise.redessiner(); majBJ(); });
  } else if (BJ.phase === "jeu") {
    const m = mainActive();
    const peutDoubler = m.cartes.length === 2 && !m.bien && Etat.argent() >= m.mise && m.mise > 0;
    const valeurCarte = (c) => (c.r === 14 ? 11 : Math.min(10, c.r)); // As = 11, figures = 10
    const peutSeparer = BJ.mains.length === 1 && m.cartes.length === 2 && valeurCarte(m.cartes[0]) === valeurCarte(m.cartes[1])
      && !m.bien && Etat.argent() >= m.mise && m.mise > 0;
    bouton("Tirer", "vert", tirerBJ);
    bouton("Rester", "rouge", resterBJ);
    bouton("Doubler", "", doublerBJ, peutDoubler);
    bouton("Séparer", "sombre", separerBJ, peutSeparer);
  }
}

// Quand on est fauché : Gérard file un peu d'argent (toutes les 3 minutes max)
function ajouterBoutonPitie(zone, apres) {
  if (Etat.argent() >= 10 || Etat.biens().length > 0) return;
  const b = document.createElement("button");
  b.className = "btn sombre";
  b.textContent = "🥺 Supplier Gérard";
  b.onclick = () => {
    const d = Etat.charger();
    const attente = 3 * 60 * 1000 - (Date.now() - d.dernierePitie);
    if (attente > 0) { toast(`Gérard : « Reviens dans ${Math.ceil(attente / 60000)} min, j'ai pas que ça à faire. »`, "mauvais"); return; }
    d.dernierePitie = Date.now();
    Gerard.memoire().suppliques++;
    Etat.modifier(300);
    const g = $(".ecran.actif .perso");
    if (g) { parler(g, choisir(GERARD.pitie)); peter(g); setTimeout(() => reagirPerso(g, "triste"), 1500); }
    apres();
  };
  zone.appendChild(b);
}

// ----- La table en 3D (voir table3d.js) -----
// Positions sur la table (en unités 3D) : Gérard en haut (z négatif), toi en bas (z positif)
const BJ_POS = {
  croupier: (i) => ({ x: -1.0 + i * 0.98, z: -1.25 }),
  centreMain: (h, nb) => (nb === 1 ? 0 : h === 0 ? -2.2 : 2.2),
  carte: (xMain, i) => ({ x: xMain - 0.3 + i * 0.34, z: 0.95 - i * 0.2, y: 0.012 + i * 0.004 }),
  mise: (xMain) => ({ x: xMain, z: 1.95 }),
  chezGerard: { x: 0, z: -2.1 },
  chezToi: (xMain) => ({ x: xMain, z: 4.2 }),
};

function majBJ3D(cache) {
  const t = BJ.t3d;
  if (!t) return;
  const toutes = [];
  BJ.croupier.forEach((c, i) => {
    t.placerCarte(c, { ...BJ_POS.croupier(i), face: !(i === 1 && cache) });
    toutes.push(c);
  });
  BJ.mains.forEach((m, h) => {
    const xm = BJ_POS.centreMain(h, BJ.mains.length);
    m.cartes.forEach((c, i) => { t.placerCarte(c, { ...BJ_POS.carte(xm, i), face: true }); toutes.push(c); });
  });
  t.garderCartes(toutes);
  // Jetons : pendant la mise, la pile suit ta mise ; pendant la main, une pile par main
  if (BJ.phase === "mise" || BJ.phase === "fin") {
    // après une main, on attend que les jetons aient fini de glisser avant de montrer la mise suivante
    const jetonsPartis = BJ.phase === "mise" || performance.now() - (BJ.tFin || 0) > 1900;
    t.pile("mise", jetonsPartis && BJ.mise ? BJ.mise.cash : 0, BJ_POS.mise(0));
  } else {
    t.pile("mise", 0);
    BJ.mains.forEach((m, h) => t.pile("main" + h, m.mise, BJ_POS.mise(BJ_POS.centreMain(h, BJ.mains.length))));
  }
}

// Fin de main : les jetons partent chez Gérard (perdu) ou reviennent vers toi avec le gain
function payerBJ3D(main, h, resultat, gain) {
  const t = BJ.t3d;
  if (!t) return;
  const xm = BJ_POS.centreMain(h, BJ.mains.length);
  if (resultat === "perd") { t.envoyerPile("main" + h, BJ_POS.chezGerard, 500); return; }
  const benef = gain - main.mise;
  if (benef > 0) t.pile("gain" + h, Math.round(benef), { x: xm + 0.65, z: 1.95 });
  t.envoyerPile("main" + h, BJ_POS.chezToi(xm), 1300);
  t.envoyerPile("gain" + h, BJ_POS.chezToi(xm + 0.4), 1300);
}

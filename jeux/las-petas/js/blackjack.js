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
  return BJ.sabot.pop();
}

function ouvrirBlackjack() {
  dessinerPerso($("#bj-gerard"), "gerard");
  if (!BJ.mise) BJ.mise = creerMise($("#bj-mise"), { surChangement: majBJ });
  if (BJ.phase === "fin") BJ.phase = "mise";
  if (BJ.phase === "mise") { BJ.mise.bloquer(false); BJ.mise.redessiner(); }
  parler($("#bj-gerard"), choisir(GERARD.accueil));
  majBJ();
}

// ----- Distribution -----
async function distribuerBJ() {
  const m = BJ.mise;
  if (!m.valide()) { toast(`Mise minimum : 10 $. Et pas plus que ce que t'as.`, "mauvais"); Son.erreur(); return; }
  BJ.derniereMise = m.cash;
  if (m.cash > 0) Etat.modifier(-m.cash);
  BJ.mains = [{ cartes: [], mise: m.cash, bien: m.bien, finie: false, resultat: "" }];
  BJ.croupier = [];
  BJ.active = 0;
  BJ.cacheRetournee = false;
  BJ.phase = "distribution";
  m.bloquer(true);
  message("");
  Etat.charger().stats.mains++;

  const main = BJ.mains[0];
  for (const cible of ["joueur", "croupier", "joueur", "croupier"]) {
    (cible === "joueur" ? main.cartes : BJ.croupier).push(tirerCarteBJ());
    majBJ();
    await attendre(380);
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
  if (v > 21) { main.finie = true; main.resultat = "SAUTÉ"; parler($("#bj-gerard"), choisir(GERARD.bust)); }
  else if (v === 21) main.finie = true;
  majBJ();
  if (main.finie) await mainSuivanteBJ();
}

async function resterBJ() {
  mainActive().finie = true;
  await mainSuivanteBJ();
}

async function doublerBJ() {
  const main = mainActive();
  if (!Etat.payer(main.mise)) return;
  main.mise *= 2;
  main.double = true;
  Son.jeton();
  await tirerBJ();
  if (!main.finie) { main.finie = true; await mainSuivanteBJ(); }
}

async function separerBJ() {
  const main = mainActive();
  if (!Etat.payer(main.mise)) return;
  const seconde = { cartes: [main.cartes.pop()], mise: main.mise, bien: null, finie: false, resultat: "" };
  BJ.mains.push(seconde);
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
  BJ.phase = "croupier";
  BJ.cacheRetournee = true;
  BJ.croupier[1]._retourner = true;
  majBJ();
  await attendre(600);
  const toutesSautees = BJ.mains.every((m) => valeurBJ(m.cartes) > 21);
  const naturel = BJ.mains.length === 1 && estBlackjack(BJ.mains[0].cartes);
  if (!toutesSautees && !naturel && !estBlackjack(BJ.croupier)) {
    while (valeurBJ(BJ.croupier) < 17) {
      BJ.croupier.push(tirerCarteBJ());
      majBJ();
      await attendre(650);
    }
  }
  const vc = valeurBJ(BJ.croupier);
  const croupierBJ = estBlackjack(BJ.croupier);
  if (vc > 21) {
    parler($("#bj-gerard"), choisir(GERARD.croupierBust));
    if (Math.random() < 0.4) setTimeout(() => peter($("#bj-gerard")), 900);
  }

  let bilan = 0;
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
    if ((resultat === "gagne" || resultat === "bj") && Etat.bonus("portebonheur")) {
      Etat.utiliserBonus("portebonheur");
      gain += main.mise;
      toast("🍀 M. Loup a réglé le problème : ton gain est doublé !");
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
      } else if (resultat !== "egal") {
        toast(`🎉 Tu gardes ${b.nom} ET tu touches ${dollars(gain - main.mise * 2)} !`);
        debloquer("pari-gagne");
        bilan += valeurBien;
      }
    }
    if ((resultat === "gagne" || resultat === "bj") && main.cartes.length >= 5) debloquer("bj-5cartes");
    main.resultat = { bj: "BLACKJACK !", gagne: "GAGNÉ", egal: "ÉGALITÉ", perd: v > 21 ? "SAUTÉ" : "PERDU" }[resultat];
  }

  if (bilan > 0) {
    message(`+${dollars(bilan)}`, "gagne");
    parler($("#bj-gerard"), choisir(BJ.mains.some((m) => m.resultat === "BLACKJACK !") ? GERARD.blackjack : GERARD.gagne));
    bilan > 5000 ? Son.gros() : Son.gain();
  } else if (bilan < 0) {
    message(`−${dollars(-bilan)}`, "perdu");
    if (vc <= 21) parler($("#bj-gerard"), choisir(GERARD.perd));
    Son.perte();
  } else {
    message("Égalité", "");
    parler($("#bj-gerard"), choisir(GERARD.egalite));
  }

  BJ.phase = "fin";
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
  $("#bj-cartes-croupier").innerHTML = BJ.croupier.map((c, i) => carteHTML(c, i === 1 && cache)).join("");
  $("#bj-total-croupier").textContent = BJ.croupier.length
    ? `· ${cache ? valeurBJ([BJ.croupier[0]]) + " + ?" : valeurBJ(BJ.croupier)}` : "";

  // Mains du joueur
  $("#bj-mains-joueur").innerHTML = BJ.mains.map((m, i) => `
    <div class="main-joueur ${BJ.phase === "jeu" && i === BJ.active ? "active" : ""}">
      <div class="info"><span>${BJ.mains.length > 1 ? `Main ${i + 1} · ` : "Toi · "}${valeurBJ(m.cartes)}</span>
        <span>${dollars(m.mise)}${m.bien ? ` + ${BIENS[m.bien].emoji}` : ""}</span></div>
      <div class="cartes">${m.cartes.map((c) => carteHTML(c)).join("")}</div>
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
    Etat.modifier(300);
    const g = $(".ecran.actif .perso");
    if (g) { parler(g, choisir(GERARD.pitie)); peter(g); }
    apres();
  };
  zone.appendChild(b);
}

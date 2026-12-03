// =====================================================================
//  ROULETTE — roulette européenne (un seul zéro)
//  Gains (mise comprise) : numéro plein ×36, douzaine/colonne ×3, chances simples ×2.
//  Le 0 fait perdre les chances simples.
// =====================================================================

const ORDRE_ROUE = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const ROUGES = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const couleurNumero = (n) => (n === 0 ? "vert" : ROUGES.has(n) ? "rouge" : "noir");

const RL = { mises: {}, derniereMises: {}, angle: 0, tourne: false, historique: [], selecteur: null, init: false };

// ===================== LES JUMELLES PAILLETTE =====================
// Elles arrivent parfois, t'encouragent, et si tu gagnes elles lancent une "série chaude" :
// au tour suivant, si tu devais perdre, Brandy a 35 % de chances de souffler un bisou sur la bille (on relance).
const CHANCE_ARRIVEE = 0.35;   // chance qu'elles débarquent à chaque lancer
const CHANCE_SOUFFLE = 0.35;   // chance que Brandy sauve un tour perdant pendant une série chaude
const JUM = { presentes: false, toursRestants: 0, serie: false };

const REPLIQUES_JUMELLES = {
  arrivee: ["Viens jouer avec nous… pour toujours… et à jamais… sur le ROUGE !", "Les Jumelles Paillette sont dans la place !!!", "Coucou ! On a pris l'ascenseur. Il y avait un peu de sang dedans, c'est normal ?"],
  pendant: ["ALLEZ LE ROUGE ! …Redrum ! REDRUM ! …ah non, ça c'est autre chose.", "Tourne, petite bille, tourne !", "On a misé notre héritage sur toi ! Enfin, celui de notre ex.", "Brenda, arrête de crier. — C'EST TOI QUI CRIES !"],
  gagne: ["OUIIIII ! On t'avait dit !", "C'EST NOUS QUI PORTONS CHANCE !", "Série chaude ! Brandy, prépare ton souffle !"],
  perd: ["Oh non… c'est la faute à Gérard. Il a un regard de tueur. Littéralement.", "Pas grave ! L'important c'est les paillettes.", "On t'aime quand même. Un peu moins, mais quand même."],
  souffle: ["💋 *mwah* Un bisou porte-bonheur sur la bille !", "Petit bisou à la vanille… et hop, la bille repart !"],
  depart: ["On doit y aller, on a un mariage à gâcher. Bisous !", "On revient… on revient toujours. Chambre 237. Bisous !"],
};

function parleJumelle(type) {
  const qui = Math.random() < 0.5 ? "brenda" : "brandy";
  parler($(`#jumelle-${type === "souffle" ? "brandy" : qui}`), choisir(REPLIQUES_JUMELLES[type]), "", 3200);
}

function arriveeJumelles() {
  JUM.presentes = true;
  JUM.toursRestants = hasard(3, 5);
  dessinerPerso($("#jumelle-brenda"), "brenda");
  dessinerPerso($("#jumelle-brandy"), "brandy");
  const z = $("#rl-jumelles");
  z.className = "";
  void z.offsetWidth;
  z.classList.add("encourage");
  [523, 659, 784, 659, 784, 1047].forEach((f, i) => Son.note(f, f, 0.15, "square", 0.05, i * 0.09));
  setTimeout(() => parleJumelle("arrivee"), 500);
  setTimeout(() => { parler($("#rl-gerard"), choisir(GERARD.jumelles)); reagirPerso($("#rl-gerard"), "choc"); }, 1600);
}

function departJumelles() {
  JUM.presentes = false;
  JUM.serie = false;
  parleJumelle("depart");
  majSerie();
  const z = $("#rl-jumelles");
  setTimeout(() => { z.classList.add("depart"); }, 1500);
  setTimeout(() => { z.className = "cache"; }, 2400);
}

function majSerie() { $("#rl-serie").classList.toggle("cache", !JUM.serie); }

function confettis(n = 24) {
  const z = $("#rl-jumelles");
  for (let i = 0; i < n; i++) {
    const c = document.createElement("div");
    c.className = "confetti";
    c.textContent = choisir(["✨", "💖", "⭐", "🎉", "💅"]);
    c.style.left = `${hasard(20, 160)}px`;
    c.style.top = `${hasard(10, 60)}px`;
    c.style.setProperty("--dx", `${hasard(-260, 120)}px`);
    c.style.setProperty("--dy", `${hasard(-160, 200)}px`);
    z.appendChild(c);
    setTimeout(() => c.remove(), 1500);
  }
}

// Gain total si le numéro n sort, avec les mises actuelles
function gainPour(n) {
  return Object.entries(RL.mises).reduce((s, [cle, mise]) => s + mise * multiplicateur(cle, n), 0);
}

// Une mise gagne-t-elle avec le numéro n ? Renvoie le multiplicateur (0 si perdu)
function multiplicateur(cle, n) {
  if (cle.startsWith("n:")) return +cle.slice(2) === n ? 36 : 0;
  if (n === 0) return 0;
  switch (cle) {
    case "rouge": return ROUGES.has(n) ? 2 : 0;
    case "noir": return !ROUGES.has(n) ? 2 : 0;
    case "pair": return n % 2 === 0 ? 2 : 0;
    case "impair": return n % 2 === 1 ? 2 : 0;
    case "1-18": return n <= 18 ? 2 : 0;
    case "19-36": return n >= 19 ? 2 : 0;
    case "d1": return n <= 12 ? 3 : 0;
    case "d2": return n >= 13 && n <= 24 ? 3 : 0;
    case "d3": return n >= 25 ? 3 : 0;
    case "c1": return n % 3 === 1 ? 3 : 0;
    case "c2": return n % 3 === 2 ? 3 : 0;
    case "c3": return n % 3 === 0 ? 3 : 0;
  }
  return 0;
}

function ouvrirRoulette() {
  dessinerPerso($("#rl-gerard"), "gerard");
  Roue3D.demarrer($("#rl-3d"));
  if (!RL.init) {
    construirePlateau();
    RL.init = true;
  }
  parler($("#rl-gerard"), Gerard.accueil());
  majRoulette();
}

// ----- Le plateau de mises (comme sur un vrai tapis de casino) -----
function construirePlateau() {
  const p = $("#rl-plateau");
  const num = (n) => `<span class="num">${n}</span>`;
  let html = `<div class="case zero vert" data-cle="n:0" style="grid-row:1/4;grid-column:1">${num(0)}</div>`;
  for (let col = 0; col < 12; col++) {
    for (let ligne = 0; ligne < 3; ligne++) {
      const n = col * 3 + (3 - ligne);
      html += `<div class="case ${couleurNumero(n)}" data-cle="n:${n}" style="grid-row:${ligne + 1};grid-column:${col + 2}">${num(n)}</div>`;
    }
  }
  ["c3", "c2", "c1"].forEach((c, ligne) => (html += `<div class="case exterieur" data-cle="${c}" style="grid-row:${ligne + 1};grid-column:14">2 : 1</div>`));
  ["1re douzaine", "2e douzaine", "3e douzaine"].forEach((t, i) =>
    (html += `<div class="case exterieur" data-cle="d${i + 1}" style="grid-row:4;grid-column:${2 + i * 4}/span 4">${t}</div>`));
  [["1-18", "1 à 18"], ["pair", "Pair"], ["rouge", `<span class="losange rouge"></span>`], ["noir", `<span class="losange noir"></span>`], ["impair", "Impair"], ["19-36", "19 à 36"]].forEach(([cle, t], i) =>
    (html += `<div class="case exterieur" data-cle="${cle}" style="grid-row:5;grid-column:${2 + i * 2}/span 2">${t}</div>`));
  p.innerHTML = html;
  p.querySelectorAll(".case").forEach((c) => {
    c.onclick = () => miserRoulette(c.dataset.cle);
    c.oncontextmenu = (e) => { e.preventDefault(); retirerMiseRoulette(c.dataset.cle); };
    // Survol d'une mise extérieure : on allume tous les numéros qu'elle couvre
    if (!c.dataset.cle.startsWith("n:")) {
      c.onmouseenter = () => p.querySelectorAll('.case[data-cle^="n:"]').forEach((x) => x.classList.toggle("survol", multiplicateur(c.dataset.cle, +x.dataset.cle.slice(2)) > 0));
      c.onmouseleave = () => p.querySelectorAll(".case.survol").forEach((x) => x.classList.remove("survol"));
    }
  });
}

const totalMisesRL = () => Object.values(RL.mises).reduce((s, v) => s + v, 0);

function miserRoulette(cle) {
  if (RL.tourne) return;
  Son.init();
  const v = RL.selecteur.valeur();
  if (totalMisesRL() + v > Etat.argent()) { toast("T'as pas assez de cash pour ça.", "mauvais"); Son.erreur(); return; }
  RL.mises[cle] = (RL.mises[cle] || 0) + v;
  Son.jeton();
  majRoulette();
}
function retirerMiseRoulette(cle) {
  if (RL.tourne) return;
  delete RL.mises[cle];
  majRoulette();
}

async function lancerRoulette() {
  const total = totalMisesRL();
  if (RL.tourne || total === 0) return;
  if (total > Etat.argent()) { toast("Pas assez de cash.", "mauvais"); return; }
  Son.init();
  RL.tourne = true;
  RL.derniereMises = { ...RL.mises };
  RL.niveau = Tension.calculer(total, Etat.argent());
  Etat.modifier(-total);
  Tension.regler("#ecran-roulette", RL.niveau);
  $$("#rl-plateau .case").forEach((c) => c.classList.remove("gagnante"));
  $("#rl-message").className = "message-table rl-annonce";
  $("#rl-message").textContent = "Rien ne va plus !";
  parler($("#rl-gerard"), Gerard.surMise(total, RL.niveau) || Gerard.phrase(GERARD.roulette));
  reagirPerso($("#rl-gerard"), "lance"); // Gérard lance la bille
  if (Math.random() < 0.12) setTimeout(() => { peter($("#rl-gerard")); parler($("#rl-gerard"), choisir(GERARD.pet)); }, 1800);
  // Les Jumelles débarquent (parfois), ou encouragent si elles sont déjà là
  if (!JUM.presentes && Math.random() < CHANCE_ARRIVEE) arriveeJumelles();
  else if (JUM.presentes) { $("#rl-jumelles").className = "encourage"; setTimeout(() => parleJumelle("pendant"), 900); }
  majRoulette();

  // Tirage du numéro
  let n = ORDRE_ROUE[Math.floor(Math.random() * 37)];
  // Série chaude : si ce numéro te fait perdre, Brandy peut souffler un bisou sur la bille (nouveau tirage)
  RL.souffle = false;
  if (JUM.presentes && JUM.serie && gainPour(n) < total && Math.random() < CHANCE_SOUFFLE) {
    n = ORDRE_ROUE[Math.floor(Math.random() * 37)];
    RL.souffle = true;
  }
  // La roue 3D lance la bille, qui finira dans la case n
  await Roue3D.lancer(n, RL.niveau);
  resultatRoulette(n);
}

function resultatRoulette(n) {
  RL.tourne = false;
  Plateforme.signaler("vegas-manche"); // défis de la Salle des jeux
  RL.historique.unshift(n);
  RL.historique = RL.historique.slice(0, 12);
  const res = $("#rl-resultat");
  res.textContent = n;
  res.className = "rl-resultat tombe " + couleurNumero(n);

  let gain = 0;
  for (const [cle, mise] of Object.entries(RL.mises)) {
    const mult = multiplicateur(cle, n);
    if (mult) gain += mise * mult;
    if (mult && cle.startsWith("n:")) debloquer(n === 0 ? "rl-zero" : "rl-plein");
  }
  // On allume les cases gagnantes
  $$("#rl-plateau .case").forEach((c) => { if (multiplicateur(c.dataset.cle, n)) c.classList.add("gagnante"); });

  const mise = totalMisesRL();
  const msg = $("#rl-message");
  Etat.compterManche(gain - mise);
  const coup = { bilan: gain - mise, niveau: RL.niveau };
  if (gain === mise) Tension.arreter(); else Tension.final("#ecran-roulette", RL.niveau, gain > mise);
  if (gain > 0) Etat.modifier(gain);
  if (gain > mise) {
    msg.className = "message-table rl-annonce gagne";
    msg.textContent = `${n} ${couleurNumero(n).toUpperCase()} · +${dollars(gain - mise)}`;
    parler($("#rl-gerard"), Gerard.resultat(coup, GERARD.gagne));
    reagirPerso($("#rl-gerard"), gain - mise > 10000 ? "choc" : "rage");
    gain - mise > 10000 || RL.niveau ? Son.gros() : Son.gain();
  } else if (gain === mise) {
    msg.className = "message-table rl-annonce";
    msg.textContent = `${n} · Tu récupères ta mise`;
  } else {
    msg.className = "message-table rl-annonce perdu";
    msg.textContent = `${n} ${couleurNumero(n).toUpperCase()} · −${dollars(mise - gain)}`;
    parler($("#rl-gerard"), Gerard.resultat(coup, GERARD.perd));
    reagirPerso($("#rl-gerard"), "joie");
    Son.perte();
  }
  // Réaction des Jumelles
  if (JUM.presentes) {
    const z = $("#rl-jumelles");
    if (RL.souffle) {
      parleJumelle("souffle");
      reagirPerso($("#jumelle-brandy"), "bisou");
      [1568, 1976, 2349, 3136].forEach((f, i) => Son.note(f, f, 0.3, "sine", 0.08, i * 0.07)); // petit carillon magique
      toast("💋 Brandy a soufflé un bisou sur la bille ! Nouveau tirage.");
    }
    if (gain > mise) {
      JUM.serie = true;
      z.className = "danse";
      confettis();
      if (!RL.souffle) setTimeout(() => parleJumelle("gagne"), 300);
    } else {
      JUM.serie = false;
      z.className = "";
      reagirPerso($("#jumelle-brenda"), "triste");
      setTimeout(() => reagirPerso($("#jumelle-brandy"), "triste"), 150);
      if (!RL.souffle) setTimeout(() => parleJumelle("perd"), 300);
    }
    majSerie();
    JUM.toursRestants--;
    if (JUM.toursRestants <= 0 && !JUM.serie) setTimeout(departJumelles, 2500);
  }
  RL.mises = {};
  majRoulette();
}

function majRoulette() {
  // Jetons posés sur les cases
  $$("#rl-plateau .case").forEach((c) => {
    c.querySelector(".pile")?.remove();
    const v = RL.mises[c.dataset.cle];
    // couleur du jeton = le plus gros jeton qui rentre dans la mise
    const j = [...JETONS].reverse().find((x) => x.v <= v) || JETONS[0];
    if (v) c.insertAdjacentHTML("beforeend", `<span class="pile" style="--jc:${j.c}">${texteJeton(v)}</span>`);
  });
  const fond = { rouge: "#b80f26", noir: "#16141c", vert: "#0b8a46" };
  $("#rl-historique").innerHTML = RL.historique.map((n) => `<span style="background:${fond[couleurNumero(n)]}">${n}</span>`).join("");

  const zone = $("#rl-commandes");
  const total = totalMisesRL();
  zone.innerHTML = `
    <div class="mise-ligne"><span class="mise-affichage">Mises : ${dollars(total)}</span>
      <span style="color:var(--gris);font-size:.85rem">Clic = poser un jeton · clic droit = retirer</span></div>
    <div class="jetons" id="rl-jetons"></div>
    <div class="actions"></div>`;
  const ancien = RL.selecteur ? RL.selecteur.valeur() : 10;
  RL.selecteur = creerSelecteurJetons($("#rl-jetons"), () => {}, ancien);
  const actions = zone.querySelector(".actions");
  const bouton = (texte, classe, action, actif) => {
    const b = document.createElement("button");
    b.className = "btn " + classe; b.textContent = texte; b.disabled = !actif; b.onclick = action;
    actions.appendChild(b);
  };
  bouton("🎡 Lancer", "", lancerRoulette, total > 0 && !RL.tourne);
  bouton("Effacer", "sombre", () => { RL.mises = {}; majRoulette(); }, total > 0 && !RL.tourne);
  const derniere = Object.values(RL.derniereMises).reduce((s, v) => s + v, 0);
  bouton(`Même mise (${dollars(derniere)})`, "sombre", () => { RL.mises = { ...RL.derniereMises }; majRoulette(); },
    derniere > 0 && derniere <= Etat.argent() && !RL.tourne && total === 0);
  if (!RL.tourne) ajouterBoutonPitie(actions, majRoulette);
}

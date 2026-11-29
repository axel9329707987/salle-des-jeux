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
  setTimeout(() => parler($("#rl-gerard"), choisir(GERARD.jumelles)), 1600);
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
  if (!RL.init) {
    dessinerRoue();
    construirePlateau();
    RL.init = true;
  }
  parler($("#rl-gerard"), choisir(GERARD.accueil));
  majRoulette();
}

// ----- La roue (SVG généré) -----
function dessinerRoue() {
  const a = 360 / 37;
  let s = `<circle r="108" fill="#3a1d0c"/><circle r="104" fill="#5a2d14"/>`;
  ORDRE_ROUE.forEach((n, i) => {
    const debut = (i * a - a / 2 - 90) * Math.PI / 180, fin = (i * a + a / 2 - 90) * Math.PI / 180;
    const p = (r, ang) => `${(Math.cos(ang) * r).toFixed(2)},${(Math.sin(ang) * r).toFixed(2)}`;
    const coul = { vert: "#0a8a45", rouge: "#c8102e", noir: "#16141c" }[couleurNumero(n)];
    s += `<path d="M${p(100, debut)} A100,100 0 0,1 ${p(100, fin)} L${p(68, fin)} A68,68 0 0,0 ${p(68, debut)} Z" fill="${coul}" stroke="#d9b36b" stroke-width="0.6"/>`;
    s += `<text transform="rotate(${i * a}) translate(0,-86)" text-anchor="middle" dominant-baseline="middle" fill="#fff" font-size="8.5" font-family="Impact" font-weight="bold">${n}</text>`;
  });
  s += `<circle r="68" fill="#7a3f1c" stroke="#d9b36b" stroke-width="1.5"/><circle r="50" fill="#5a2d14"/>`;
  for (let i = 0; i < 8; i++) s += `<rect x="-2" y="-48" width="4" height="40" fill="#d9b36b" transform="rotate(${i * 45})"/>`;
  s += `<circle r="12" fill="#d9b36b"/><text text-anchor="middle" dominant-baseline="middle" font-size="12">💨</text>`;
  $("#roue").innerHTML = s;
}

// ----- Le plateau de mises -----
function construirePlateau() {
  const p = $("#rl-plateau");
  let html = `<div class="case vert" data-cle="n:0" style="grid-row:1/4;grid-column:1">0</div>`;
  for (let col = 0; col < 12; col++) {
    for (let ligne = 0; ligne < 3; ligne++) {
      const n = col * 3 + (3 - ligne);
      html += `<div class="case ${couleurNumero(n)}" data-cle="n:${n}" style="grid-row:${ligne + 1};grid-column:${col + 2}">${n}</div>`;
    }
  }
  ["c3", "c2", "c1"].forEach((c, ligne) => (html += `<div class="case exterieur" data-cle="${c}" style="grid-row:${ligne + 1};grid-column:14">2:1</div>`));
  ["1<sup>re</sup> 12", "2<sup>e</sup> 12", "3<sup>e</sup> 12"].forEach((t, i) =>
    (html += `<div class="case exterieur" data-cle="d${i + 1}" style="grid-row:4;grid-column:${2 + i * 4}/span 4">${t}</div>`));
  [["1-18", "1-18"], ["pair", "PAIR"], ["rouge", "♦ ROUGE"], ["noir", "♠ NOIR"], ["impair", "IMPAIR"], ["19-36", "19-36"]].forEach(([cle, t], i) =>
    (html += `<div class="case exterieur ${cle === "rouge" ? "rouge" : cle === "noir" ? "noir" : ""}" data-cle="${cle}" style="grid-row:5;grid-column:${2 + i * 2}/span 2">${t}</div>`));
  p.innerHTML = html;
  p.querySelectorAll(".case").forEach((c) => {
    c.onclick = () => miserRoulette(c.dataset.cle);
    c.oncontextmenu = (e) => { e.preventDefault(); retirerMiseRoulette(c.dataset.cle); };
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
  Etat.modifier(-total);
  $$("#rl-plateau .case").forEach((c) => c.classList.remove("gagnante"));
  $("#bille").classList.remove("tombe");
  $("#rl-message").className = "message-table";
  $("#rl-message").textContent = "Rien ne va plus !";
  parler($("#rl-gerard"), choisir(GERARD.roulette));
  if (Math.random() < 0.12) setTimeout(() => { peter($("#rl-gerard")); parler($("#rl-gerard"), choisir(GERARD.pet)); }, 1800);
  // Les Jumelles débarquent (parfois), ou encouragent si elles sont déjà là
  if (!JUM.presentes && Math.random() < CHANCE_ARRIVEE) arriveeJumelles();
  else if (JUM.presentes) { $("#rl-jumelles").className = "encourage"; setTimeout(() => parleJumelle("pendant"), 900); }
  majRoulette();

  // Tirage du numéro, puis on fait tourner la roue pour qu'il s'arrête sous le pointeur
  let n = ORDRE_ROUE[Math.floor(Math.random() * 37)];
  // Série chaude : si ce numéro te fait perdre, Brandy peut souffler sur la bille (nouveau tirage)
  RL.souffle = false;
  if (JUM.presentes && JUM.serie && gainPour(n) < total && Math.random() < CHANCE_SOUFFLE) {
    n = ORDRE_ROUE[Math.floor(Math.random() * 37)];
    RL.souffle = true;
  }
  const k = ORDRE_ROUE.indexOf(n);
  const a = 360 / 37;
  const cible = ((-k * a) % 360 + 360) % 360;
  const actuel = ((RL.angle % 360) + 360) % 360;
  RL.angle += 360 * 6 + ((cible - actuel + 360) % 360);
  $("#roue").style.transform = `rotate(${RL.angle}deg)`;
  // Tic-tic-tic qui ralentit
  let t = 0, intervalle = 40;
  while (t < 5200) { setTimeout(() => Son.tic(), t); t += intervalle; intervalle *= 1.07; }
  await attendre(5600);
  $("#bille").classList.add("tombe");
  Son.carte();
  await attendre(400);
  resultatRoulette(n);
}

function resultatRoulette(n) {
  RL.tourne = false;
  RL.historique.unshift(n);
  RL.historique = RL.historique.slice(0, 12);
  const res = $("#rl-resultat");
  res.textContent = n;
  res.className = "rl-resultat " + couleurNumero(n);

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
  if (gain > 0) Etat.modifier(gain);
  if (gain > mise) {
    msg.className = "message-table gagne";
    msg.textContent = `${n} ${couleurNumero(n).toUpperCase()} · +${dollars(gain - mise)}`;
    parler($("#rl-gerard"), choisir(GERARD.gagne));
    gain - mise > 10000 ? Son.gros() : Son.gain();
  } else if (gain === mise) {
    msg.className = "message-table";
    msg.textContent = `${n} · Tu récupères ta mise`;
  } else {
    msg.className = "message-table perdu";
    msg.textContent = `${n} ${couleurNumero(n).toUpperCase()} · −${dollars(mise - gain)}`;
    parler($("#rl-gerard"), choisir(GERARD.perd));
    Son.perte();
  }
  // Réaction des Jumelles
  if (JUM.presentes) {
    const z = $("#rl-jumelles");
    if (RL.souffle) {
      parleJumelle("souffle");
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
    if (v) c.insertAdjacentHTML("beforeend", `<span class="pile">${texteJeton(v)}</span>`);
  });
  $("#rl-historique").innerHTML = RL.historique.map((n) => `<span class="rl-resultat ${couleurNumero(n)}" style="font-size:.8rem;border-width:1px;margin:0">${n}</span>`).join("");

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
  ajouterBoutonPitie(actions, majRoulette);
}

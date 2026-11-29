// =====================================================================
//  VILLE — la rue de Las Pétas, le hall du casino et la navigation
// =====================================================================

const ECRANS = {
  ville: ouvrirVille,
  casino: ouvrirCasino,
  blackjack: ouvrirBlackjack,
  roulette: ouvrirRoulette,
  poker: ouvrirPoker,
  bar: ouvrirBar,
  concession: ouvrirConcession,
  immo: ouvrirImmo,
  "chez-toi": ouvrirChezToi,
  gages: ouvrirGages,
};
let ecranActuel = "ville";

function allerA(nom) {
  if (ecranActuel === "poker" && nom !== "poker" && PK.table) { quitterPoker(); return; }
  if (ecranActuel === "roulette" && RL.tourne) { toast("Attends que la bille s'arrête !"); return; }
  $$(".ecran").forEach((e) => e.classList.remove("actif"));
  $(`#ecran-${nom}`).classList.add("actif");
  ecranActuel = nom;
  ECRANS[nom]();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function afficherEcranActuel() { ECRANS[ecranActuel](); majHUD(); }

// ----- La rue -----
const BATIMENTS = [
  { id: "casino", nom: "GAZ PALACE", neon: "neon-rouge", c1: "#3a0d18", c2: "#12060a", desc: "Blackjack, roulette, poker, et un bar très louche." },
  { id: "concession", nom: "BAGNOLES & CO", neon: "neon-vert", c1: "#0b3320", c2: "#06140c", desc: "Des voitures. Certaines roulent." },
  { id: "immo", nom: "IMMO LOUCHE", neon: "neon-jaune", c1: "#3a300a", c2: "#141004", desc: "De la caravane à l'île en forme de fesse." },
  { id: "chez-toi", nom: "CHEZ TOI", neon: "neon-vert", c1: "#1d1b3a", c2: "#0b0a16", desc: "" },
  { id: "gages", nom: "MOMO GAGES", neon: "neon-rouge", c1: "#2a1a10", c2: "#100a06", desc: "Besoin de cash ? Momo rachète tout." },
];

const ASTUCES = [
  "Astuce : au bar, Rocco te file un porte-bonheur si tu lui payes un vrai verre.",
  "Astuce : Sandra Full-House connaît tous les tics des joueurs de poker.",
  "Astuce : tu peux miser ta maison au blackjack. C'est une très mauvaise idée. Fais-le.",
  "Astuce : si t'es ruiné, supplie Gérard. Il a un cœur (quelque part sous la moustache).",
  "Astuce : chaque succès te rapporte des crédits pour la boutique de la Salle des jeux.",
  "Info trafic : une odeur suspecte stationne au-dessus du Gaz Palace. Rien d'inhabituel.",
];

function ouvrirVille() {
  const maison = Etat.biens().filter((id) => BIENS[id].type === "maison").sort((a, b) => BIENS[b].prix - BIENS[a].prix)[0];
  const rue = $("#rue");
  rue.innerHTML = "";
  BATIMENTS.forEach((b, i) => {
    const el = document.createElement("div");
    el.className = "batiment";
    el.style.setProperty("--c1", b.c1);
    el.style.setProperty("--c2", b.c2);
    el.style.setProperty("--grs", `${5 + i * 1.7}s`);
    el.style.height = `${[300, 230, 260, 210, 190][i]}px`;
    const fenetres = Array.from({ length: [12, 8, 8, 4, 4][i] }, () => `<span class="${Math.random() < 0.55 ? "allumee" : ""}"></span>`).join("");
    const desc = b.id === "chez-toi" ? (maison ? `${BIENS[maison].emoji} ${BIENS[maison].nom}` : "Un banc public. Pour l'instant.") : b.desc;
    el.innerHTML = `<div class="enseigne ${b.neon}">${b.nom}</div><div class="fenetres">${fenetres}</div><div class="desc">${desc}</div><div class="porte ${b.neon}"></div>`;
    el.onclick = () => { Son.init(); allerA(b.id); };
    rue.appendChild(el);
  });
  $("#astuce-ville").textContent = choisir(ASTUCES);
}

// ----- Le hall du casino -----
const LIEUX_CASINO = [
  { id: "blackjack", nom: "Blackjack", icone: "🃏", c1: "#0a8a45", desc: "Contre Gérard. Mise min 10 $. Tu peux même miser ta maison." },
  { id: "roulette", nom: "Roulette", icone: "🎡", c1: "#c8102e", desc: "Rouge, noir, ou le 0 si t'es fou." },
  { id: "poker", nom: "Poker", icone: "♠️", c1: "#8e24aa", desc: "Texas Hold'em contre Tony, Mamie Josette et Kévin." },
  { id: "bar", nom: "Le Rot Royal", icone: "🍸", c1: "#ff6d00", desc: "Paie des verres aux habitués. Ils ont des tuyaux." },
];

function ouvrirCasino() {
  $("#hall").innerHTML = LIEUX_CASINO.map((l) => `
    <div class="carte-lieu" style="--c1:${l.c1}" data-lieu="${l.id}">
      <div class="icone">${l.icone}</div><h3>${l.nom}</h3><p>${l.desc}</p>
    </div>`).join("");
  $$("#hall [data-lieu]").forEach((c) => (c.onclick = () => { Son.init(); allerA(c.dataset.lieu); }));
}

// ----- Démarrage -----
$$("[data-aller]").forEach((b) => (b.onclick = () => allerA(b.dataset.aller)));
$("#pk-quitter").onclick = quitterPoker;
$("#btn-son").textContent = Son.muet ? "🔇" : "🔊";
$("#btn-son").onclick = () => { $("#btn-son").textContent = Son.basculer() ? "🔇" : "🔊"; };
$("#logo").onclick = () => { Son.init(); Son.prout(); };
document.addEventListener("click", () => Son.init(), { once: true });

Etat.charger();
rendreJetonsOublies();
majHUD();
allerA("ville");

if (!localStorage.getItem("las-petas-bienvenue")) {
  localStorage.setItem("las-petas-bienvenue", "1");
  fenetre("Bienvenue à LAS PÉTAS 💨", `
    <p>Tu débarques avec <strong>1 000 $</strong> en poche et des rêves plein la tête.</p>
    <p>Joue au <strong>Gaz Palace</strong>, achète des bagnoles absurdes, des maisons douteuses…
      et mise-les si t'as du cran.</p>
    <p style="color:var(--gris)">Tout est faux : les dollars n'existent que dans le jeu. Les <strong>succès</strong> te rapportent
      des crédits pour la boutique de la Salle des jeux.</p>`, [{ texte: "Allons perdre de l'argent" }]);
}

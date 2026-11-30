// =====================================================================
//  VILLE — la rue de Lost Vegas, le hall du casino et la navigation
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
  // la 3D ne tourne que quand on la regarde
  if (nom !== "roulette") Roue3D.arreter();
  if (nom !== "blackjack" && BJ.t3d) BJ.t3d.arreter();
  if (nom !== "poker" && PK.t3d) PK.t3d.arreter();
  ECRANS[nom]();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function afficherEcranActuel() { ECRANS[ecranActuel](); majHUD(); }

// ----- La rue -----
const BATIMENTS = [
  { id: "casino", nom: "ROYALE WITH CHEESE", neon: "neon-rouge", c1: "#3a0d18", c2: "#12060a", desc: "Blackjack, roulette, poker, et le bar du Dude." },
  { id: "concession", nom: "GARAGE MCFLY", neon: "neon-vert", c1: "#0b3320", c2: "#06140c", desc: "Voitures de cinéma. Certaines roulent." },
  { id: "immo", nom: "IMMO LOUCHE", neon: "neon-jaune", c1: "#3a300a", c2: "#141004", desc: "De la caravane de Breaking Bad à l'île de Jurassic Park." },
  { id: "chez-toi", nom: "CHEZ TOI", neon: "neon-vert", c1: "#1d1b3a", c2: "#0b0a16", desc: "" },
  { id: "gages", nom: "MOMO GAGES", neon: "neon-rouge", c1: "#2a1a10", c2: "#100a06", desc: "Momo rachète tout. Même tes reins." },
];

const ASTUCES = [
  "Astuce : chez le Dude, M. Loup règle tes problèmes si tu lui payes un vrai verre.",
  "Astuce : Rain Woman compte les cartes. Et les tics de tous les joueurs de poker.",
  "Astuce : tu peux miser ta maison au blackjack. C'est une très mauvaise idée. Fais-le.",
  "Astuce : si t'es ruiné, supplie Gérard. Ou vends un rein. Tu en as deux, non ?",
  "Astuce : chaque succès te rapporte des crédits pour la boutique de la Salle des jeux.",
  "Info : un homme a été retrouvé dans le désert avec un as dans la manche. Il ne trichera plus.", "Info : les jumelles cherchent quelqu'un pour jouer avec elles. Pour toujours. Et à jamais."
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
  { id: "blackjack", nom: "Blackjack", icone: "🃏", c1: "#0a8a45", desc: "Contre Gérard « Ace » Rotin. Tu peux même miser ta maison. Ou ta Batmobile." },
  { id: "roulette", nom: "Roulette", icone: "🎡", c1: "#c8102e", desc: "Rouge, noir, ou le 0 si t'es fou. Les jumelles passent parfois." },
  { id: "poker", nom: "Poker", icone: "♠️", c1: "#8e24aa", desc: "Texas Hold'em contre Tony Montagne, Mamie Corleone et le Loup de la rue de la Gare." },
  { id: "bar", nom: "Chez le Dude", icone: "🎳", c1: "#ff6d00", desc: "White Russians et habitués louches. Ils ont des tuyaux." },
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
  fenetre("Bienvenue à LOST VEGAS 🎰", `
    <p>Tu débarques avec <strong>1 000 $</strong> en poche et des rêves plein la tête.</p>
    <p>Joue au <strong>Royale with Cheese</strong>, achète la Batmobile, l'hôtel de Shining…
      et mise-les si t'as du cran.</p>
    <p style="color:var(--gris)">Tout est faux : les dollars n'existent que dans le jeu. Les <strong>succès</strong> te rapportent
      des crédits pour la boutique de la Salle des jeux.</p>`, [{ texte: "Ce qui se passe à Lost Vegas…" }]);
}

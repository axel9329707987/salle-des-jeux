// =====================================================================
//  BAR « LE ROT ROYAL » — paie un verre aux habitués, ils te le rendent (parfois)
// =====================================================================

const BOISSONS = [
  { id: "biere",  nom: "Bière tiède (le fût date de 1987)", prix: 20, niveau: 1 },
  { id: "kraken", nom: "Kraken Pétillant (ça mord la langue)", prix: 150, niveau: 2 },
  { id: "mojito", nom: "Mojito Radioactif (brille dans le noir)", prix: 800, niveau: 3 },
  { id: "champ",  nom: "Champagne servi dans une botte", prix: 5000, niveau: 4 },
];

// Chaque habitué : niveau de boisson minimum pour qu'il te rende service, et ce qu'il fait
const HABITUES = {
  baronne: {
    minimum: 3,
    refus: ["Une boisson à ce prix-là ? Je ne suis pas une poubelle, darling.", "Hmm. Mon chien boit mieux que ça."],
    effet() {
      Etat.donnerBonus("remise");
      return "Délicieux. Dis à Immo Louche que tu viens de ma part : −20 % sur ta prochaine maison. 🦚";
    },
  },
  rocco: {
    minimum: 2,
    refus: ["Tu me prends pour un clochard ? Reviens avec un vrai verre.", "Ça, c'est pas un verre. C'est une insulte."],
    effet() {
      Etat.donnerBonus("portebonheur");
      return "T'es réglo, toi. Tiens, ce trèfle porte-bonheur : ta prochaine main gagnée au blackjack paiera double. Pose pas de questions. 🍀";
    },
  },
  sandra: {
    minimum: 2,
    refus: ["Merci, mais à ce prix-là je préfère l'eau du robinet des toilettes.", "Sérieux ? Même Kévin paie mieux que ça."],
    effet() {
      Etat.donnerBonus("lynx");
      return choisir([
        "Petit tuyau : Kévin fait tapis avec n'importe quoi. Et à la prochaine main, je te souffle une carte d'un adversaire. 👁️",
        "Mamie Josette ne relance QUE quand elle a du lourd. Et à ta prochaine main de poker, je te montre une carte adverse. 👁️",
        "Tony bluffe une fois sur trois. Prochaine main : je t'indique une de ses cartes, ou celle d'un autre. 👁️",
      ]);
    },
  },
  jeanmi: {
    minimum: 1,
    refus: [],
    effet(boisson) {
      if (Math.random() < 0.3) {
        const gain = hasard(2, 10) * 100 * boisson.niveau * boisson.niveau;
        Etat.modifier(gain);
        Son.gros();
        return `J'ai trouvé un ticket à gratter dans ma chaussette ! Tiens, il est gagnant : ${dollars(gain)}. Je sais pas lire de toute façon. 🎟️`;
      }
      setTimeout(() => peter($("#client-jeanmi .perso")), 400);
      return choisir([
        "Merci. Tu savais que les pigeons peuvent pas vomir ? Moi si.",
        "*rot monumental* Pardon. C'était de l'amour.",
        "J'ai un plan pour devenir riche : vendre de l'air. Déjà en bouteille. Tu investis ?",
        "Je suis ici depuis 1994. Je sais plus où est la sortie.",
      ]);
    },
  },
};

function ouvrirBar() {
  $("#bar-carte").innerHTML = `<h3>🍸 La carte du Rot Royal</h3>` +
    BOISSONS.map((b) => `<div class="boisson"><span>${b.nom}</span><span class="p">${dollars(b.prix)}</span></div>`).join("") +
    `<div class="actions"><button class="btn vert petit" id="btn-tournee">🍻 Tournée générale (4 Krakens : ${dollars(600)})</button></div>`;
  $("#btn-tournee").onclick = tourneeGenerale;

  const zone = $("#bar-clients");
  zone.innerHTML = "";
  for (const id of Object.keys(HABITUES)) {
    const p = PERSOS[id];
    const div = document.createElement("div");
    div.className = "client";
    div.id = "client-" + id;
    div.innerHTML = `<div class="perso"></div><h3>${p.nom}</h3><div class="role">${p.role}</div>
      <div class="reponse">« ${phraseAccueil(id)} »</div><div class="boutons"></div>`;
    dessinerPerso(div.querySelector(".perso"), id);
    const boutons = div.querySelector(".boutons");
    for (const b of BOISSONS) {
      const btn = document.createElement("button");
      btn.className = "btn sombre petit";
      btn.textContent = `${["🍺", "🐙", "☢️", "🥂"][b.niveau - 1]} ${dollars(b.prix)}`;
      btn.title = `Offrir : ${b.nom}`;
      btn.disabled = Etat.argent() < b.prix;
      btn.onclick = () => offrirVerre(id, b);
      boutons.appendChild(btn);
    }
    zone.appendChild(div);
  }
}

function phraseAccueil(id) {
  return {
    baronne: "Tu as une tête de pauvre, mais je suis d'humeur généreuse ce soir.",
    rocco: "Tu veux un conseil ? Paie d'abord.",
    sandra: "J'ai gagné trois championnats. Puis j'ai tout perdu ici. Un verre ?",
    jeanmi: "Salut. T'as pas vu mes chaussures ?",
  }[id];
}

function offrirVerre(id, boisson, silencieux = false) {
  Son.init();
  if (!silencieux && !Etat.payer(boisson.prix)) return;
  Etat.charger().stats.verres++;
  Etat.sauver();
  Son.verre();
  const h = HABITUES[id];
  const texte = boisson.niveau >= h.minimum ? h.effet(boisson) : choisir(h.refus);
  const carte = $(`#client-${id}`);
  carte.querySelector(".reponse").textContent = `« ${texte} »`;
  rejouer(carte.querySelector(".perso"), "parle");
  if (boisson.niveau >= 3 && Math.random() < 0.5) setTimeout(() => Son.rot(), 700);
  if (!silencieux) majBoutonsBar();
}

function tourneeGenerale() {
  if (!Etat.payer(600)) return;
  const kraken = BOISSONS[1];
  Object.keys(HABITUES).forEach((id, i) => setTimeout(() => offrirVerre(id, kraken, true), i * 500));
  debloquer("tournee");
  toast("🍻 Tournée générale ! Tout le bar t'aime (pendant 5 minutes).");
  setTimeout(majBoutonsBar, 2200);
}

function majBoutonsBar() {
  $$("#bar-clients .boutons button").forEach((b, i) => (b.disabled = Etat.argent() < BOISSONS[i % 4].prix));
}

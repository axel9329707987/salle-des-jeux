// =====================================================================
//  BAR « CHEZ LE DUDE » — paie un verre aux habitués, ils te le rendent (parfois)
// =====================================================================

const BOISSONS = [
  { id: "biere",  nom: "Bière tiède retrouvée sur le toit (Very Bad Trip)", prix: 20, niveau: 1 },
  { id: "kraken", nom: "White Russian du Dude (le tapis est offert)", prix: 150, niveau: 2 },
  { id: "mojito", nom: "Martini au shaker, pas à la cuillère", prix: 800, niveau: 3 },
  { id: "champ",  nom: "Milkshake à 5 000 $ (dans le film il coûtait 5 $ : inflation)", prix: 5000, niveau: 4 },
];

// Chaque habitué : niveau de boisson minimum pour qu'il te rende service, et ce qu'il fait
const HABITUES = {
  baronne: {
    minimum: 3,
    refus: ["Une boisson à ce prix-là ? Old sport, je ne suis pas une poubelle.", "Hmm. Même le jardinier qui s'est noyé dans ma piscine buvait mieux que ça."],
    effet() {
      Etat.donnerBonus("remise");
      return "Délicieux, old sport. Dis à Immo Louche que tu viens de ma part : −20 % sur ta prochaine maison. Les cadavres dans la cave sont offerts. 🥂";
    },
  },
  rocco: {
    minimum: 2,
    refus: ["C'est quoi ça ? Je suis le Nettoyeur, pas une poubelle.", "Avec ce verre-là, je nettoie rien. Même pas tes taches."],
    effet(boisson) {
      // Le bonus est limité à 2 fois le prix du verre (sinon : argent infini)
      const max = Math.max(boisson.prix * 2, +Etat.bonus("portebonheur") || 0);
      Etat.donnerBonus("portebonheur", max);
      return `Je suis M. Loup. Je règle les problèmes. Si tu gagnes ta prochaine main de blackjack, elle paie double (${dollars(max)} de bonus maximum). Si tu perds, tu ne m'as jamais vu. 🍀`;
    },
  },
  sandra: {
    minimum: 2,
    refus: ["Un verre à 20 $. Définitivement nul. Définitivement nul.", "J'ai compté : ce verre vaut 0,003 % de ce que tu me dois. Non."],
    effet() {
      Etat.donnerBonus("lynx");
      return choisir([
        "Kévin fait tapis avec n'importe quoi. Définitivement. Et à la prochaine main, je te souffle une carte d'un adversaire. 👁️",
        "Mamie Corleone ne relance QUE quand elle a du lourd. Et quand elle t'embrasse, c'est que tu vas mourir. Prochaine main : je te montre une carte adverse. 👁️",
        "Tony Montagne bluffe une fois sur trois. Exactement 33,3 %. Prochaine main : je t'indique une carte adverse. 👁️",
      ]);
    },
  },
  jeanmi: {
    minimum: 1,
    refus: [],
    effet(boisson) {
      if (Math.random() < 0.3) {
        const gain = boisson.prix * hasard(1, 4); // en moyenne, tu perds : pas de machine à sous gratuite
        Etat.modifier(gain);
        Son.gros();
        return `J'ai trouvé ça dans la poche du marié. Le marié, on l'a perdu en 2009. Tiens, ${dollars(gain)}. 🎟️`;
      }
      setTimeout(() => peter($("#client-jeanmi .perso")), 400);
      return choisir([
        "Merci. Tu sais s'il y a un tigre dans les toilettes ? Parce que je crois qu'il y a un tigre dans les toilettes.",
        "Je me suis réveillé avec une dent en moins et un bébé. C'est pas le mien. Enfin je crois.",
        "J'ai un plan pour devenir riche : compter les cartes. Le dernier qui a essayé, on l'a retrouvé dans un coffre de voiture.",
        "Je suis ici depuis 2009. Ma femme croit que je suis mort. Je la laisse y croire.",
      ]);
    },
  },
};

function ouvrirBar() {
  $("#bar-carte").innerHTML = `<h3>🎳 La carte de Chez le Dude</h3>` +
    BOISSONS.map((b) => `<div class="boisson"><span>${b.nom}</span><span class="p">${dollars(b.prix)}</span></div>`).join("") +
    `<div class="actions"><button class="btn vert petit" id="btn-tournee">🍻 Tournée générale (4 White Russians : ${dollars(600)})</button></div>`;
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
      btn.textContent = `${["🍺", "🥛", "🍸", "🥤"][b.niveau - 1]} ${dollars(b.prix)}`;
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
    baronne: "Old sport ! Tu as une tête de pauvre, mais ce soir je fais la fête. Comme tous les soirs. Seule.",
    rocco: "Je suis M. Loup. Je règle les problèmes. Toi, t'as l'air d'en être un.",
    sandra: "Il y a 312 cure-dents par terre. Et 7 personnes ici qui veulent te tuer. Un verre ?",
    jeanmi: "Salut. T'as pas vu le marié ? Grand, brun, disparu depuis 2009 ?",
  }[id];
}

function offrirVerre(id, boisson, silencieux = false) {
  Son.init();
  if (!silencieux && !Etat.payer(boisson.prix)) return;
  Etat.charger().stats.verres++;
  Etat.sauver();
  Son.verre();
  const h = HABITUES[id];
  const accepte = boisson.niveau >= h.minimum;
  const texte = accepte ? h.effet(boisson) : choisir(h.refus);
  const carte = $(`#client-${id}`);
  const perso = carte.querySelector(".perso");
  carte.querySelector(".reponse").textContent = `« ${texte} »`;
  rejouer(perso, "parle");
  // Le verre lui plaît : il trinque. Sinon : il est vexé.
  reagirPerso(perso, accepte ? (id === "jeanmi" ? choisir(["joie", "choc"]) : "joie") : "rage");
  reagirPerso(perso, "parle", 2400);
  if (boisson.niveau >= 3 && Math.random() < 0.5) setTimeout(() => Son.rot(), 700);
  if (!silencieux) majBoutonsBar();
}

function tourneeGenerale() {
  if (!Etat.payer(600)) return;
  const kraken = BOISSONS[1];
  Object.keys(HABITUES).forEach((id, i) => setTimeout(() => offrirVerre(id, kraken, true), i * 500));
  debloquer("tournee");
  toast("🍻 Tournée générale ! Le Dude approuve. Le tapis aussi.");
  setTimeout(majBoutonsBar, 2200);
}

function majBoutonsBar() {
  $$("#bar-clients .boutons button").forEach((b, i) => (b.disabled = Etat.argent() < BOISSONS[i % 4].prix));
}

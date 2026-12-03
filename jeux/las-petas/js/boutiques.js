// =====================================================================
//  BOUTIQUES — voitures, maisons, chez toi, prêteur sur gages
// =====================================================================

const BIENS = {
  // ----- Voitures -----
  twingo:   { type: "voiture", nom: "Twingo Rouillée", prix: 1500, emoji: "🚗", couleur: "#b8a06a", forme: "petite", desc: "A joué dans Fast & Furious. Dans la casse, en arrière-plan. Démarre une fois sur deux." },
  tuning:   { type: "voiture", nom: "DeLorean du Pauvre", prix: 12000, emoji: "🏎️", couleur: "#39ff88", forme: "tuning", desc: "Atteint 88 km/h. Ne remonte pas le temps, mais remonte les odeurs d'essence. Doc n'est pas inclus." },
  limo:     { type: "voiture", nom: "Limousine de Very Bad Trip", prix: 75000, emoji: "🚙", couleur: "#ff4fd8", forme: "limo", desc: "Vendue avec un tigre dans le coffre et un marié disparu. Le jacuzzi sent bizarre." },
  moutarde: { type: "voiture", nom: "Batmobile d'Occasion", prix: 240000, emoji: "🦇", couleur: "#ffd000", forme: "sport", desc: "L'ancien proprio était riche, orphelin et dormait la tête en bas. Repeinte en jaune pour la discrétion." },
  char:     { type: "voiture", nom: "Char d'Assaut Doré", prix: 1200000, emoji: "🛡️", couleur: "#d4af37", forme: "char", desc: "Comme dans un vieux James Bond : pour se garer où on veut. Sur qui on veut." },
  // ----- Maisons -----
  caravane: { type: "maison", nom: "Caravane de Breaking Bad", prix: 4000, emoji: "🚐", couleur: "#d9d0b8", forme: "caravane", desc: "Ancien « labo de chimie ». Odeur bizarre. Ne pose pas de questions, ne touche pas aux cristaux bleus." },
  studio:   { type: "maison", nom: "Studio au-dessus du Kebab", prix: 30000, emoji: "🥙", couleur: "#c26b3c", forme: "studio", desc: "9 m². Le précédent locataire a disparu. La sauce blanche, elle, est restée." },
  villa:    { type: "maison", nom: "Villa de Scarface", prix: 180000, emoji: "🦩", couleur: "#ff8fc8", forme: "villa", desc: "Grand escalier parfait pour une sortie dramatique. Quelques impacts de balles dans les murs (déco d'origine)." },
  manoir:   { type: "maison", nom: "Hôtel Overlook (Shining)", prix: 700000, emoji: "🏨", couleur: "#7a5ccf", forme: "manoir", desc: "Isolé, calme, idéal pour écrire un roman. Ne va pas dans la chambre 237. Évite les jumelles." },
  ile:      { type: "maison", nom: "Île de Jurassic Park (soldée)", prix: 3000000, emoji: "🦖", couleur: "#ffb38a", forme: "ile", desc: "Les dinosaures sont presque tous partis. Presque. Le parc a coûté 3 milliards, toi tu l'as à 3 millions." },
};

// ----- Dessins (SVG) -----
function dessinBien(id) {
  const b = BIENS[id];
  return b.type === "voiture" ? dessinVoiture(b) : dessinMaison(b);
}

function roue(x, y, r = 13) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#111"/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#bbb"/>`;
}

function dessinVoiture(b) {
  const c = b.couleur;
  let s = `<svg viewBox="0 0 240 120"><ellipse cx="120" cy="104" rx="100" ry="8" fill="rgba(0,0,0,0.4)"/>`;
  switch (b.forme) {
    case "petite":
      s += `<path d="M60 90 L60 62 Q64 40 96 38 L140 38 Q164 40 176 62 L186 70 L186 90 Z" fill="${c}"/>`;
      s += `<path d="M84 60 L96 44 L120 44 L120 60 Z M126 60 L126 44 L142 44 L160 60 Z" fill="#9fd0ff"/>`;
      s += `<circle cx="150" cy="78" r="5" fill="#8a4a1a"/><circle cx="80" cy="82" r="4" fill="#8a4a1a"/><circle cx="110" cy="72" r="3" fill="#8a4a1a"/>`;
      s += `<text x="42" y="86" font-size="20">💨</text>` + roue(90, 92) + roue(160, 92);
      break;
    case "tuning":
      s += `<ellipse cx="120" cy="100" rx="90" ry="6" fill="${c}" opacity="0.7"/>`;
      s += `<path d="M30 88 L36 66 Q60 50 100 46 L150 46 Q180 50 205 68 L212 88 Z" fill="#222"/>`;
      s += `<path d="M30 76 L212 76" stroke="${c}" stroke-width="4"/><path d="M90 64 L104 50 L150 50 L166 64 Z" fill="#9fd0ff"/>`;
      s += `<path d="M20 50 L20 36 L60 36 L60 44 L34 44 L34 66" stroke="#ccc" stroke-width="4" fill="#ff2e4d"/>`;
      s += `<text x="120" y="88" font-size="10" fill="${c}" text-anchor="middle" font-family="Impact">TURBO SPORT</text>` + roue(70, 92, 15) + roue(176, 92, 15);
      break;
    case "limo":
      s += `<path d="M10 90 L12 66 Q20 52 46 50 L196 50 Q220 52 230 68 L232 90 Z" fill="${c}"/>`;
      for (let i = 0; i < 5; i++) s += `<rect x="${44 + i * 34}" y="56" width="28" height="14" rx="3" fill="#2a1040"/>`;
      for (let i = 0; i < 12; i++) s += `<circle cx="${20 + i * 18}" cy="${80 + (i % 3) * 3}" r="1.6" fill="#fff"/>`;
      s += roue(44, 92) + roue(200, 92);
      break;
    case "sport":
      s += `<path d="M24 92 L30 74 Q90 54 140 50 Q190 54 216 74 L220 92 Z" fill="${c}"/>`;
      s += `<path d="M100 60 Q120 48 150 52 L170 64 Z" fill="#222"/><path d="M40 82 L80 76" stroke="#222" stroke-width="3"/>`;
      s += `<path d="M196 84 L218 84" stroke="#ff2e4d" stroke-width="4"/>` + roue(70, 94, 14) + roue(180, 94, 14);
      break;
    case "char":
      s += `<rect x="30" y="74" width="180" height="26" rx="13" fill="#3a3a2a"/>`;
      for (let i = 0; i < 7; i++) s += `<circle cx="${46 + i * 25}" cy="87" r="9" fill="#555"/>`;
      s += `<path d="M44 74 L56 54 L184 54 L196 74 Z" fill="${c}"/><rect x="90" y="34" width="60" height="22" rx="8" fill="${c}"/>`;
      s += `<rect x="146" y="40" width="80" height="8" rx="3" fill="#a88a2a"/><text x="112" y="50" font-size="12">💎</text>`;
      break;
  }
  return s + `</svg>`;
}

function dessinMaison(b) {
  const c = b.couleur;
  let s = `<svg viewBox="0 0 240 120">`;
  switch (b.forme) {
    case "caravane":
      s += `<rect x="40" y="40" width="140" height="56" rx="24" fill="${c}"/><rect x="56" y="54" width="34" height="20" rx="4" fill="#9fd0ff"/>`;
      s += `<rect x="120" y="54" width="22" height="36" rx="3" fill="#8a7a5a"/>` + roue(150, 100, 10);
      s += `<path d="M86 96 Q88 108 84 112 Q80 108 86 96 Z" fill="#8fd0ff"/><ellipse cx="90" cy="114" rx="20" ry="3" fill="#8fd0ff" opacity="0.6"/>`;
      s += `<text x="190" y="60" font-size="18">☔</text>`;
      break;
    case "studio":
      s += `<rect x="70" y="10" width="100" height="100" fill="#5a3a2a"/><rect x="108" y="22" width="24" height="22" fill="#ffd970"/>`;
      s += `<rect x="70" y="62" width="100" height="48" fill="${c}"/><rect x="76" y="66" width="88" height="16" rx="3" fill="#111"/>`;
      s += `<text x="120" y="78" font-size="12" fill="#ffe14d" text-anchor="middle" font-family="Impact">KEBAB 24/24</text>`;
      s += `<path d="M110 20 Q100 8 112 0 M130 20 Q140 8 128 0" stroke="#bbb" stroke-width="2" fill="none" opacity="0.6"/>`;
      break;
    case "villa":
      s += `<rect x="40" y="40" width="120" height="56" fill="#fff"/><rect x="40" y="34" width="130" height="8" fill="${c}"/>`;
      s += `<rect x="54" y="52" width="40" height="30" fill="#9fd0ff"/><rect x="110" y="56" width="20" height="40" fill="${c}"/>`;
      s += `<path d="M160 100 Q200 80 230 100 Q200 114 160 100 Z" fill="#4fc3f7"/><text x="186" y="98" font-size="22">🦩</text>`;
      break;
    case "manoir":
      s += `<rect x="40" y="36" width="130" height="64" fill="${c}"/><path d="M34 38 L105 6 L176 38 Z" fill="#3a2a5a"/>`;
      for (let i = 0; i < 4; i++) s += `<rect x="${50 + i * 30}" y="48" width="16" height="20" fill="#ffd970"/>`;
      s += `<path d="M168 44 Q220 50 200 80 Q186 100 230 108" stroke="#ff2e4d" stroke-width="8" fill="none" stroke-linecap="round"/>`;
      s += `<ellipse cx="214" cy="110" rx="24" ry="6" fill="#4fc3f7"/>`;
      break;
    case "ile":
      s += `<rect x="0" y="70" width="240" height="50" fill="#1e88e5"/>`;
      s += `<ellipse cx="120" cy="84" rx="96" ry="22" fill="#e8c98a"/><path d="M40 84 Q60 50 90 60 Q110 30 130 58 Q160 44 196 84 Z" fill="#3f8f3a"/>`;
      s += `<path d="M100 60 L118 20 L136 60 Z" fill="#6b4a3a"/><path d="M112 22 Q118 6 126 20" stroke="#ff6d00" stroke-width="4" fill="none"/><text x="56" y="80" font-size="22">🦕</text>`;
      s += `<path d="M150 66 L154 30" stroke="#6b3f1f" stroke-width="5"/><path d="M154 30 Q170 24 182 34 M154 30 Q140 20 128 30 M154 30 Q160 14 172 14" stroke="#2e9a4a" stroke-width="5" fill="none"/>`;
      s += `<path d="M20 112 L220 112" stroke="#fff" stroke-width="2" stroke-dasharray="6 10" opacity="0.5"/>`;
      break;
  }
  return s + `</svg>`;
}

// ----- Écrans magasins -----
function vitrine(conteneur, type) {
  const remise = type === "maison" && Etat.bonus("remise") ? 0.8 : 1;
  conteneur.innerHTML = "";
  if (remise < 1) conteneur.insertAdjacentHTML("beforeend", `<p class="astuce" style="grid-column:1/-1">🥂 Recommandation de Lady Gatsby : −20 % sur ton prochain achat ici !</p>`);
  for (const [id, b] of Object.entries(BIENS)) {
    if (b.type !== type) continue;
    const prix = Math.round(b.prix * remise);
    const a = document.createElement("div");
    a.className = "article" + (Etat.possede(id) ? " possede" : "");
    a.innerHTML = `${dessinBien(id)}<h3>${b.nom}</h3><div class="prix">${remise < 1 ? `<s>${dollars(b.prix)}</s> ` : ""}${dollars(prix)}</div><p>${b.desc}</p>`;
    if (Etat.possede(id)) a.insertAdjacentHTML("beforeend", `<div class="possede-badge">✔ À toi</div>`);
    else {
      const btn = document.createElement("button");
      btn.className = "btn";
      btn.textContent = "Acheter";
      btn.disabled = Etat.argent() < prix;
      btn.onclick = () => acheterBien(id, prix);
      a.appendChild(btn);
    }
    conteneur.appendChild(a);
  }
}

function acheterBien(id, prix) {
  Son.init();
  if (!Etat.payer(prix)) return;
  const b = BIENS[id];
  if (b.type === "maison" && Etat.bonus("remise")) Etat.utiliserBonus("remise");
  Etat.ajouterBien(id);
  Son.caisse();
  debloquer(b.type === "voiture" ? "voiture" : "maison");
  if (id === "ile") debloquer("ile");
  fenetre(`${b.emoji} Félicitations !`, `${dessinBien(id)}<p>Tu es l'heureux propriétaire de : <strong>${b.nom}</strong>.</p>
    <p style="color:var(--gris)">${choisir(["Le vendeur pleure de joie. Ou de honte.", "Aucun remboursement possible, bisous.", "Ta mère serait fière. Enfin… peut-être pas."])}</p>`);
  afficherEcranActuel();
}

function ouvrirConcession() { vitrine($("#vitrine-voitures"), "voiture"); }
function ouvrirImmo() { vitrine($("#vitrine-maisons"), "maison"); }

function ouvrirChezToi() {
  const biens = Etat.biens();
  const voitures = biens.filter((id) => BIENS[id].type === "voiture");
  const maisons = biens.filter((id) => BIENS[id].type === "maison");
  const d = Etat.charger();
  const carte = (id) => `<div class="article possede">${dessinBien(id)}<h3>${BIENS[id].nom}</h3><div class="prix">${dollars(BIENS[id].prix)}</div></div>`;
  $("#chez-toi").innerHTML = `
    <div class="resume"><div>Ton patrimoine</div><div class="gros">${dollars(Etat.patrimoine())}</div><div>${statut()}</div></div>
    <h3>🏠 Tes maisons</h3>
    ${maisons.length ? `<div class="vitrine">${maisons.map(carte).join("")}</div>` : `<div class="vide">Tu dors où ? Dans le hall du casino ?</div>`}
    <h3>🚗 Ton garage</h3>
    ${voitures.length ? `<div class="vitrine">${voitures.map(carte).join("")}</div>` : `<div class="vide">Garage vide. Même pas un vélo.</div>`}
    <h3>🏆 Succès (jetons pour la Salle des jeux)</h3>
    <div class="succes-liste">${SUCCES.map((s) => `<div class="succes ${d.succes[s.id] ? "fait" : ""}">
      <div class="t">${d.succes[s.id] ? "✔" : "🔒"} ${s.nom}</div><div>${s.desc}</div><div class="c">+${s.credits} jetons</div></div>`).join("")}</div>
    <p class="astuce">Record de cash : ${dollars(d.stats.argentMax)} · Mains de blackjack jouées : ${d.stats.mains} · Verres payés : ${d.stats.verres}</p>
    <div class="actions"><button class="btn sombre petit" id="btn-recommencer">Tout recommencer à zéro</button></div>`;
  $("#btn-recommencer").onclick = () => fenetre("Recommencer ?", "<p>Tu repars avec 1 000 $, sans maison ni voiture. Les succès déjà gagnés restent gagnés.</p>", [
    { texte: "Oui, tout effacer", classe: "rouge", action: () => { const s = Etat.charger().succes; localStorage.removeItem(CLE_LAS_PETAS); Etat.d = null; Etat.charger().succes = s; Etat.sauver(); majHUD(); ouvrirChezToi(); } },
    { texte: "Non", classe: "sombre" },
  ]);
}

// ----- Le rayon organes de Momo (humour noir, c'est un jeu !) -----
const PRIX_REIN = 15000;
const REPLIQUES_REIN = [
  "Momo : « Un rein ? Parfait. Allonge-toi sur la table de pique-nique. Je reviens avec ma cuillère. »",
  "Momo : « T'inquiète, j'ai fait médecine. Enfin, j'ai regardé Grey's Anatomy. Deux saisons. »",
];

function ouvrirRayonOrganes(zone) {
  const d = Etat.charger();
  const reins = d.reins ?? 2;
  const bloc = document.createElement("div");
  bloc.className = "article";
  bloc.style.maxWidth = "520px";
  bloc.style.margin = "0 auto 22px";
  bloc.innerHTML = `<div style="font-size:2.6rem">🔪 ${reins === 0 ? "💀" : ""}</div>
    <div style="font-family:Impact,sans-serif;letter-spacing:1px;color:var(--rouge)">REINS : ${"● ".repeat(reins)}${"○ ".repeat(2 - reins)}</div>
    <h3>Le rayon organes</h3>
    <p>${reins === 2 ? "Tu as deux reins. Franchement, qui a besoin de deux reins ?"
      : reins === 1 ? "Plus qu'un rein. Momo te regarde comme un boucher regarde un jambon."
      : "Tu n'as plus de reins. Momo : « Techniquement, t'es déjà mort. Mais riche. »"}</p>
    <div class="prix">${dollars(PRIX_REIN)} le rein · cash, sans questions</div>`;
  const btn = document.createElement("button");
  btn.className = "btn rouge";
  btn.textContent = reins > 0 ? "🔪 Vendre un rein" : "Plus rien à vendre (à part ton âme)";
  btn.disabled = reins === 0;
  btn.onclick = () => fenetre("🔪 Vendre un rein ?", `<p>${choisir(REPLIQUES_REIN)}</p><p style="color:var(--gris)">Ce n'est pas remboursable. Littéralement.</p>`, [
    { texte: "Oui, coupe", classe: "rouge", action: () => {
      d.reins = reins - 1;
      Etat.sauver();
      Etat.modifier(PRIX_REIN);
      Son.caisse();
      debloquer("rein");
      if (d.reins === 0) debloquer("deux-reins");
      toast(d.reins === 0 ? "Tu as vendu tes deux reins. Tu fais pipi dans un sac maintenant. Mais quel sac." : `+${dollars(PRIX_REIN)}. Ça pique un peu.`);
      ouvrirGages();
      reagirPerso($("#momo"), "joie"); // Momo est ravi. Trop ravi.
    } },
    { texte: "Non, j'y tiens", classe: "sombre" },
  ]);
  bloc.appendChild(btn);
  zone.appendChild(bloc);
}

function ouvrirGages() {
  const biens = Etat.biens();
  const zone = $("#gages");
  zone.innerHTML = `<div class="momo-comptoir"><div class="perso" id="momo"></div>
    <p class="astuce">Momo rachète tes biens à 60 % de leur prix. « C'est une affaire. Pour moi. »</p></div>`;
  dessinerPerso($("#momo"), "momo");
  ouvrirRayonOrganes(zone);
  if (!biens.length) { zone.insertAdjacentHTML("beforeend", `<div class="vide">Tu n'as rien à vendre. À part tes organes, bien sûr.</div>`); return; }
  const v = document.createElement("div");
  v.className = "vitrine";
  for (const id of biens) {
    const b = BIENS[id], prix = Math.round(b.prix * 0.6);
    const a = document.createElement("div");
    a.className = "article";
    a.innerHTML = `${dessinBien(id)}<h3>${b.nom}</h3><div class="prix">Momo t'en donne ${dollars(prix)}</div>`;
    const btn = document.createElement("button");
    btn.className = "btn rouge"; btn.textContent = "Vendre à Momo";
    btn.onclick = () => {
      if (Etat.charger().bienEnJeu === id) { toast("Momo : « Il est sur la table de blackjack, ton truc. Finis ta main. »", "mauvais"); return; }
      Etat.retirerBien(id); Etat.modifier(prix); Son.caisse(); toast(`Momo : « ${b.nom} ? Pfff… ok, ${dollars(prix)}. »`); ouvrirGages(); reagirPerso($("#momo"), "rage"); };
    a.appendChild(btn);
    v.appendChild(a);
  }
  zone.appendChild(v);
}

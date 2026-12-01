// =====================================================================
//  ACCUEIL — onglets Jeux / Boutique / Coffres / Inventaire
// =====================================================================

const $ = (id) => document.getElementById(id);
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));

// ----- Petits sons (fabriqués par le code) -----
let audio = null;
function note(freq, duree, delai = 0, type = "triangle", vol = 0.2) {
  if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
  const t = audio.currentTime + delai;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + duree);
  o.connect(g).connect(audio.destination);
  o.start(t); o.stop(t + duree + 0.05);
}
const SONS_RARETE = {
  commun:     [523],
  rare:       [523, 659],
  epique:     [523, 659, 784],
  legendaire: [523, 659, 784, 1047, 1319],
};

// ----- Messages rapides -----
let minuteurToast = null;
function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("visible");
  clearTimeout(minuteurToast);
  minuteurToast = setTimeout(() => $("toast").classList.remove("visible"), 2200);
}

// ----- En-tête -----
function majEntete(anim = false) {
  $("nb-credits").textContent = Plateforme.credits();
  $("titre-joueur").textContent = Plateforme.titre();
  if (anim) { $("credits").classList.remove("bump"); void $("credits").offsetWidth; $("credits").classList.add("bump"); }
  Plateforme.appliquerCosmetiques(); // le fond de la page suit ton fond équipé
}

// ----- Onglets -----
document.querySelectorAll(".onglet").forEach((bouton) => {
  bouton.onclick = () => {
    document.querySelectorAll(".onglet").forEach((b) => b.classList.remove("actif"));
    bouton.classList.add("actif");
    document.querySelectorAll(".page").forEach((p) => p.classList.add("cache"));
    $("page-" + bouton.dataset.page).classList.remove("cache");
    afficherTout();
  };
});

// ----- Aperçus animés (avions / traînées) -----
let APERCUS = [];
let tempsApercu = performance.now();
function animerApercus(maintenant) {
  const dt = Math.min(0.05, (maintenant - tempsApercu) / 1000);
  tempsApercu = maintenant;
  APERCUS = APERCUS.filter((a) => a.canvas.isConnected); // on oublie les cartes retirées de la page
  for (const a of APERCUS) if (a.canvas.offsetParent !== null) a.avancer(dt); // seulement celles visibles
  requestAnimationFrame(animerApercus);
}
requestAnimationFrame(animerApercus);

// ----- Rangement par jeu : [nom du jeu, [emplacements]] -----
function groupesParJeu() {
  const groupes = new Map();
  for (const [emplacement, jeu] of Object.entries(JEU_DE_L_EMPLACEMENT)) {
    if (!groupes.has(jeu)) groupes.set(jeu, []);
    groupes.get(jeu).push(emplacement);
  }
  // Plein Ciel d'abord (le plus récent), "Partout" à la fin
  const ordre = ["Plein Ciel", "La Dernière Marée", "Partout"];
  return [...groupes.entries()].sort((a, b) => ordre.indexOf(a[0]) - ordre.indexOf(b[0]));
}

// ----- Carte d'un objet (utilisée partout) -----
const SVG_TROMBLON = `
  <svg class="tromblon" viewBox="0 0 300 80">
    <path class="bois" d="M5 30 Q10 22 60 30 L100 32 L100 50 L60 52 Q15 62 5 55 Z" stroke="#3a210f" stroke-width="3"/>
    <rect class="canon" x="95" y="33" width="160" height="15" rx="3" stroke="#3b4248" stroke-width="3"/>
    <path class="canon" d="M250 32 L292 18 L292 64 L250 49 Z" stroke="#3b4248" stroke-width="3"/>
    <rect class="anneau" x="140" y="30" width="8" height="21"/>
    <rect class="anneau" x="200" y="30" width="8" height="21"/>
  </svg>`;

function carteObjet(o) {
  const carte = document.createElement("div");
  carte.className = "carte-objet";
  carte.style.setProperty("--couleur-rarete", RARETES[o.rarete].couleur);

  const apercu = document.createElement("div");
  apercu.className = "apercu apercu-" + o.emplacement;
  if (o.emplacement === "tromblon") apercu.innerHTML = SVG_TROMBLON;
  if (o.emplacement === "lanterne") apercu.innerHTML = '<div class="lanterne allumee"></div>'.repeat(4);
  if (o.emplacement === "titre") apercu.textContent = `« ${o.nom} »`;
  if (o.emplacement === "avion" || o.emplacement === "trainee") {
    // Petit film animé : un avion vole avec sa traînée.
    // Pour une traînée, on la montre derrière TON avion équipé.
    const canvas = document.createElement("canvas");
    apercu.appendChild(canvas);
    const avion = o.emplacement === "avion" ? o : Plateforme.equipe("avion");
    const trainee = o.emplacement === "trainee" ? o : CATALOGUE.find((x) => x.id === "trainee-rose");
    APERCUS.push(AvionsCiel.creerApercu(canvas, avion, trainee));
    if (o.emplacement === "avion") {
      const ecoute = document.createElement("button");
      ecoute.className = "btn-ecouter";
      ecoute.textContent = "🔊";
      ecoute.title = "Écouter le moteur";
      ecoute.onclick = () => {
        if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
        AvionsCiel.ecouter(audio, o);
        ecoute.classList.add("joue");
        setTimeout(() => ecoute.classList.remove("joue"), 2600);
      };
      apercu.appendChild(ecoute);
    }
  }
  appliquerObjetSur(o, apercu); // couleurs de l'objet sur l'aperçu seulement

  carte.appendChild(apercu);
  carte.insertAdjacentHTML("beforeend", `
    <h4>${o.nom}</h4>
    <div class="rarete">${RARETES[o.rarete].nom} · ${EMPLACEMENTS[o.emplacement]}</div>`);
  return carte;
}

// ----- Page JEUX -----
function afficherStats() {
  const s = Plateforme.charger().stats;
  const total = CATALOGUE.length;
  const possedes = Plateforme.charger().inventaire.length;
  // Barre de collection
  $("collection-rempli").style.width = `${Math.round((possedes / total) * 100)}%`;
  $("collection-txt").textContent = `Collection ${possedes}/${total}`;
  // Petites tuiles de stats
  const tuile = (valeur, nom) => `<div class="tuile"><b>${valeur}</b><span>${nom}</span></div>`;
  $("stats").innerHTML = tuile(s.parties, "Parties") + tuile(s.victoires, "Victoires") +
    tuile(s.creditsGagnes, "Crédits gagnés") + tuile(s.coffresOuverts, "Coffres ouverts");
}

// ----- Relief 3D des cartes de jeux quand la souris passe dessus -----
document.querySelectorAll(".jeu-carte:not(.bientot)").forEach((carte) => {
  carte.addEventListener("mousemove", (e) => {
    const r = carte.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    carte.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-6px)`;
    carte.style.setProperty("--lx", `${(x + 0.5) * 100}%`);
    carte.style.setProperty("--ly", `${(y + 0.5) * 100}%`);
  });
  carte.addEventListener("mouseleave", () => { carte.style.transform = ""; });
});

// ----- Installer l'appli (voir plateforme/pwa.js) -----
function majBoutonInstaller() {
  $("btn-installer").classList.toggle("cache", !(window.PWA && PWA.peutInstaller()));
}
document.addEventListener("pwa-installable", majBoutonInstaller);
document.addEventListener("pwa-installee", () => { majBoutonInstaller(); toast("Appli installée ! Elle est sur ton écran d'accueil 🎉"); });
$("btn-installer").onclick = async () => {
  const r = await PWA.installer();
  if (r === "ios") $("fenetre-ios").classList.remove("cache");
  majBoutonInstaller();
};
$("btn-fermer-ios").onclick = () => $("fenetre-ios").classList.add("cache");
majBoutonInstaller();

// ----- Page BOUTIQUE -----
function afficherBoutique() {
  const zone = $("grille-boutique");
  zone.innerHTML = "";
  for (const [jeu, emplacements] of groupesParJeu()) {
    zone.insertAdjacentHTML("beforeend", `<h2 class="titre-jeu">${jeu}</h2>`);
    for (const emplacement of emplacements) {
      const enVente = CATALOGUE.filter((o) => o.emplacement === emplacement && !o.defaut && RARETES[o.rarete].prix !== null);
      if (!enVente.length) continue;
      zone.insertAdjacentHTML("beforeend", `<h3 class="emplacement">${EMPLACEMENTS[emplacement]}</h3>`);
      const grille = document.createElement("div");
      grille.className = "grille-objets";
      zone.appendChild(grille);
      for (const o of enVente) ajouterCarteBoutique(grille, o);
    }
  }
}

function ajouterCarteBoutique(grille, o) {
  const carte = carteObjet(o);
  const prix = RARETES[o.rarete].prix;
  const b = document.createElement("button");
  b.className = "action";
  if (Plateforme.possede(o.id)) {
    b.textContent = "Déjà possédé";
    b.disabled = true;
  } else {
    b.textContent = `Acheter · 💰 ${prix}`;
    b.disabled = Plateforme.credits() < prix;
    b.onclick = () => {
      const r = Plateforme.acheter(o.id);
      toast(r.message);
      if (r.ok) { note(784, 0.2); note(1047, 0.3, 0.1); }
      majEntete(true);
      afficherBoutique();
    };
  }
  carte.appendChild(b);
  grille.appendChild(carte);
}

// ----- Page COFFRES -----
function afficherCoffres() {
  const grille = $("grille-coffres");
  grille.innerHTML = "";
  for (const c of COFFRES) {
    const div = document.createElement("div");
    div.className = "carte-coffre";
    const lignes = Object.entries(c.chances)
      .filter(([, p]) => p > 0)
      .map(([r, p]) => `<li><span style="color:${RARETES[r].couleur}">${RARETES[r].nom}</span><span>${p} %</span></li>`)
      .join("");
    div.innerHTML = `
      <div class="icone">${c.icone}</div>
      <h3>${c.nom}</h3>
      <ul class="chances">${lignes}</ul>`;
    const b = document.createElement("button");
    b.className = "action";
    b.textContent = `Ouvrir · 💰 ${c.prix}`;
    b.disabled = Plateforme.credits() < c.prix;
    b.onclick = () => ouvrirCoffre(c);
    div.appendChild(b);
    grille.appendChild(div);
  }
}

async function ouvrirCoffre(coffre) {
  const r = Plateforme.ouvrirCoffre(coffre.id);
  if (!r.ok) { toast(r.message); return; }
  majEntete(true);

  // 1) Le coffre tremble
  const zone = $("ouverture-contenu");
  $("ouverture").classList.remove("cache");
  zone.innerHTML = `<div class="coffre-anim">${coffre.icone}</div>`;
  for (let i = 0; i < 6; i++) note(200 + i * 40, 0.08, i * 0.22, "square", 0.08);
  await attendre(1500);

  // 2) Révélation
  const o = r.objet;
  const couleur = RARETES[o.rarete].couleur;
  zone.innerHTML = "";
  const rev = document.createElement("div");
  rev.className = "revelation";
  rev.style.setProperty("--couleur-rarete", couleur);
  rev.innerHTML = `<div class="rayons"></div><div class="grosse-rarete">${RARETES[o.rarete].nom} !</div>`;
  rev.appendChild(carteObjet(o));
  rev.insertAdjacentHTML("beforeend", `<div class="note">${
    r.doublon ? `Doublon ! Tu récupères 💰 ${r.rembourse} crédits.` : "Nouvel objet ajouté à ton inventaire !"
  }</div>`);
  SONS_RARETE[o.rarete].forEach((f, i) => note(f, 0.35, i * 0.12));

  const boutons = document.createElement("div");
  if (!r.doublon) {
    const eq = document.createElement("button");
    eq.className = "action";
    eq.textContent = "Équiper";
    eq.onclick = () => { Plateforme.equiper(o.id); fermerOuverture(); toast(`${o.nom} équipé !`); };
    boutons.appendChild(eq);
    boutons.append(" ");
  }
  const fermer = document.createElement("button");
  fermer.className = "action secondaire";
  fermer.textContent = "Fermer";
  fermer.onclick = fermerOuverture;
  boutons.appendChild(fermer);
  rev.appendChild(boutons);
  zone.appendChild(rev);
}

function fermerOuverture() {
  $("ouverture").classList.add("cache");
  afficherTout();
}

// ----- Page INVENTAIRE -----
function afficherInventaire() {
  const zone = $("inventaire");
  zone.innerHTML = "";
  for (const [jeu, emplacements] of groupesParJeu()) {
    zone.insertAdjacentHTML("beforeend", `<h2 class="titre-jeu">${jeu}</h2>`);
    for (const emplacement of emplacements) afficherEmplacementInventaire(zone, emplacement);
  }
}

function afficherEmplacementInventaire(zone, emplacement) {
  const objets = CATALOGUE.filter((o) => o.emplacement === emplacement && Plateforme.possede(o.id));
  const total = CATALOGUE.filter((o) => o.emplacement === emplacement).length;
  zone.insertAdjacentHTML("beforeend", `<h3 class="emplacement">${EMPLACEMENTS[emplacement]} (${objets.length}/${total})</h3>`);
  const grille = document.createElement("div");
  grille.className = "grille-objets";
  for (const o of objets) {
    const carte = carteObjet(o);
    if (Plateforme.equipe(emplacement).id === o.id) {
      carte.insertAdjacentHTML("beforeend", `<div class="equipe">✔ Équipé</div>`);
    } else {
      const b = document.createElement("button");
      b.className = "action secondaire";
      b.textContent = "Équiper";
      b.onclick = () => { Plateforme.equiper(o.id); note(660, 0.15); afficherTout(); };
      carte.appendChild(b);
    }
    grille.appendChild(carte);
  }
  zone.appendChild(grille);
}

// ----- Tout redessiner -----
function afficherTout() {
  majEntete();
  afficherStats();
  afficherBoutique();
  afficherCoffres();
  afficherInventaire();
}

$("btn-reset").onclick = () => {
  if (confirm("Effacer tes crédits et tous tes objets ? C'est définitif.")) {
    Plateforme.reinitialiser();
    afficherTout();
    toast("Progression remise à zéro.");
  }
};

// ----- Fenêtre Sauvegarde -----
$("btn-sauvegarde").onclick = () => {
  $("mon-code").value = Plateforme.exporterCode();
  $("code-a-importer").value = "";
  $("fenetre-sauvegarde").classList.remove("cache");
};
$("btn-fermer-sauvegarde").onclick = () => $("fenetre-sauvegarde").classList.add("cache");

$("btn-copier").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("mon-code").value);
  } catch (e) {
    $("mon-code").select(); // si la copie auto est bloquée, on sélectionne le texte (Ctrl+C)
    document.execCommand("copy");
  }
  toast("Code copié ! Garde-le précieusement.");
};

$("btn-importer").onclick = () => {
  const code = $("code-a-importer").value;
  if (!code.trim()) { toast("Colle d'abord ton code."); return; }
  if (!confirm("Remplacer ta progression actuelle par celle de ce code ?")) return;
  const r = Plateforme.importerCode(code);
  toast(r.message);
  if (r.ok) {
    $("fenetre-sauvegarde").classList.add("cache");
    note(784, 0.2); note(1047, 0.3, 0.1);
    afficherTout();
  }
};

// Si on revient sur l'accueil (bouton "précédent"), on recharge les crédits à jour
window.addEventListener("pageshow", () => { Plateforme.donnees = null; afficherTout(); });

afficherTout();

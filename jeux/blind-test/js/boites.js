// =====================================================================
//  BOÎTES D'ARTISTES — on ouvre des boîtes (avec les jetons de la Salle) qui contiennent des
//  cartes d'artistes du catalogue. La meilleure carte a droit à son entrée en scène façon FIFA :
//  indices (genre, fans, note), puis l'artiste apparaît sur une mini-scène 3D et chante.
// =====================================================================

// ----- Raretés (selon le nombre de fans Deezer) -----
const RARETES_CARTES = {
  bronze: { nom: "Bronze", couleur: "#d0874a", sombre: "#3a1f0c", fansMin: 0,       doublon: 8,   ordre: 0 },
  argent: { nom: "Argent", couleur: "#dfe8ee", sombre: "#2a3238", fansMin: 150000,  doublon: 25,  ordre: 1 },
  or:     { nom: "Or",     couleur: "#ffd23f", sombre: "#3d2e00", fansMin: 1000000, doublon: 70,  ordre: 2 },
  icone:  { nom: "Icône",  couleur: "#9dff2e", sombre: "#0f2a06", fansMin: 4000000, doublon: 220, ordre: 3 },
};

// ----- Les boîtes en vente -----
// chances : probabilité de chaque rareté pour CHAQUE carte ; garantie : au moins une carte de ce niveau
const BOITES = [
  { id: "bronze", nom: "Bronze", prix: 60,  cartes: 3, chances: { bronze: 0.72, argent: 0.24, or: 0.035, icone: 0.005 } },
  { id: "argent", nom: "Argent", prix: 150, cartes: 3, chances: { bronze: 0.3, argent: 0.55, or: 0.13, icone: 0.02 }, garantie: "argent" },
  { id: "or",     nom: "Or",     prix: 350, cartes: 3, chances: { argent: 0.45, or: 0.47, icone: 0.08 }, garantie: "or" },
  { id: "icone",  nom: "Icône",  prix: 900, cartes: 3, chances: { or: 0.6, icone: 0.4 }, garantie: "icone" },
];
const CLE_COLLECTION = "blind-test-collection-v1";

// ----- Toutes les cartes (un artiste du catalogue = une carte) -----
const CARTES = (() => {
  const parId = new Map();
  for (const t of CATALOGUE_THEMES) {
    for (const [id, nom, fans = 0, photo = ""] of t.artistes) {
      if (!parId.has(id)) parId.set(id, { id, nom, fans, photo, genres: [], categorie: t.categorie, categories: [] });
      parId.get(id).genres.push(t.nom);
      if (!parId.get(id).categories.includes(t.categorie)) parId.get(id).categories.push(t.categorie);
    }
  }
  const rareteDe = (f) => (f >= RARETES_CARTES.icone.fansMin ? "icone" : f >= RARETES_CARTES.or.fansMin ? "or" : f >= RARETES_CARTES.argent.fansMin ? "argent" : "bronze");
  return [...parId.values()].map((c) => {
    const r = rareteDe(c.fans);
    // Note sur 99 (comme FIFA) : grandit avec le nombre de fans
    const note = Math.max(50, Math.min(99, Math.round(40 + 7.8 * Math.log10(Math.max(10, c.fans)))));
    return { ...c, idRarete: r, rarete: RARETES_CARTES[r], note, perso: !!Avatars.look(c.nom) };
  }).sort((a, b) => b.fans - a.fans);
})();

const Collection = (() => {
  function lire() {
    const vide = { cartes: {}, gratuites: {}, ouvertes: 0 };
    try { return { ...vide, ...JSON.parse(localStorage.getItem(CLE_COLLECTION)) }; }
    catch (e) { return vide; }
  }
  let d = lire();
  // Changée dans un autre onglet (ou par un code importé) : on relit
  addEventListener("storage", (e) => { if (e.key === CLE_COLLECTION || e.key === null) d = lire(); });
  const sauver = () => localStorage.setItem(CLE_COLLECTION, JSON.stringify(d));
  return {
    possede: (id) => !!d.cartes[id],
    nombre: () => Object.keys(d.cartes).length,
    ajouter(id) { const nouveau = !d.cartes[id]; d.cartes[id] = (d.cartes[id] || 0) + 1; sauver(); return nouveau; },
    gratuites: (boite) => d.gratuites[boite] || 0,
    offrir(boite, n = 1) { d.gratuites[boite] = (d.gratuites[boite] || 0) + n; sauver(); },
    utiliserGratuite(boite) { if (!d.gratuites[boite]) return false; d.gratuites[boite]--; sauver(); return true; },
    compterOuverture() { d.ouvertes++; sauver(); },
  };
})();

// ----- Tirage d'une boîte -----
function tirerRareteCarte(chances) {
  let x = Math.random();
  for (const [r, p] of Object.entries(chances)) { if ((x -= p) < 0) return r; }
  return Object.keys(chances)[0];
}
function tirerCarte(idRarete, categorie, dejaPris) {
  // Si aucun artiste de cette rareté dans la catégorie, on descend d'un cran
  const ordre = ["icone", "or", "argent", "bronze"];
  for (let i = ordre.indexOf(idRarete); i < ordre.length; i++) {
    const pool = CARTES.filter((c) => c.idRarete === ordre[i] && (categorie === "Tout" || c.categories.includes(categorie)) && !dejaPris.has(c.id));
    if (pool.length) return pool[Math.floor(Math.random() * pool.length)];
  }
  return CARTES[Math.floor(Math.random() * CARTES.length)];
}
function ouvrirContenu(boite, categorie) {
  const pris = new Set(), cartes = [];
  for (let i = 0; i < boite.cartes; i++) {
    const c = tirerCarte(tirerRareteCarte(boite.chances), categorie, pris);
    pris.add(c.id);
    cartes.push(c);
  }
  // Garantie : si aucune carte n'atteint le niveau promis, la dernière est remplacée
  if (boite.garantie && !cartes.some((c) => c.rarete.ordre >= RARETES_CARTES[boite.garantie].ordre)) {
    cartes[cartes.length - 1] = tirerCarte(boite.garantie, categorie, pris);
  }
  return cartes.sort((a, b) => b.rarete.ordre - a.rarete.ordre || b.fans - a.fans);
}

// =====================================================================
//  Chargement de Three.js (seulement quand on va dans les Boîtes : c'est lourd)
// =====================================================================
let promesse3D = null;
function charger3D() {
  if (promesse3D) return promesse3D;
  const scripts = ["../../plateforme/lib/three.min.js?v=149", "../../plateforme/lib/three-addons.js?v=1", "js/scene-boites.js?v=4"];
  promesse3D = scripts.reduce((p, src) => p.then(() => new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = src; s.onload = ok; s.onerror = () => ko(new Error("Impossible de charger " + src));
    document.head.appendChild(s);
  })), Promise.resolve()).then(() => {
    SceneBoites.init($("canvas-boites"));
  });
  return promesse3D;
}

// =====================================================================
//  Interface : boutique de boîtes + collection
// =====================================================================
let categorieBoites = "Tout";
let filtreCollection = "tout";

function carteHTML(c, { cachee = false, badge = "" } = {}) {
  const R = c.rarete;
  if (cachee) {
    return `<div class="carte-fifa cachee" style="--r:${R.couleur};--rs:${R.sombre}"><div class="cf-note">?</div><div class="cf-photo"></div><div class="cf-nom">${echapper(c.nom)}</div><div class="cf-genre">${R.nom}</div></div>`;
  }
  return `<div class="carte-fifa r-${c.idRarete}" data-id="${c.id}" style="--r:${R.couleur};--rs:${R.sombre}">
    ${badge}
    <div class="cf-note">${c.note}<small>${R.nom}</small></div>
    ${c.perso ? `<div class="cf-perso" title="Perso 3D">3D</div>` : ""}
    <img class="cf-photo" loading="lazy" src="${Deezer.photoArtiste(c.id, "medium", c.photo)}" alt="">
    <div class="cf-nom">${echapper(c.nom)}</div>
    <div class="cf-genre">${echapper(c.genres[0])}</div>
    <div class="cf-fans">${c.fans.toLocaleString("fr-FR")} fans</div>
  </div>`;
}

function afficherBoites() {
  majCredits();
  $("categories-boites").innerHTML = ["Tout", ...CATEGORIES.filter((c) => CARTES.some((x) => x.categorie === c))].map((c) =>
    `<button data-c="${echapper(c)}" class="${c === categorieBoites ? "actif" : ""}">${echapper(c)}</button>`).join("");
  $("categories-boites").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { categorieBoites = b.dataset.c; afficherBoites(); }));

  $("rayon-boites").innerHTML = BOITES.map((b) => {
    const R = RARETES_CARTES[b.id];
    const gratuites = Collection.gratuites(b.id);
    const chances = Object.entries(b.chances).map(([r, p]) => `<span style="color:${RARETES_CARTES[r].couleur}">${RARETES_CARTES[r].nom} ${p * 100 < 1 ? (p * 100).toFixed(1) : Math.round(p * 100)} %</span>`).join(" · ");
    return `<div class="boite-vente" style="--r:${R.couleur};--rs:${R.sombre}">
      <div class="bv-visuel"><div class="bv-boite"><i></i><b>BLIND<br>TEST</b><span>${b.nom}</span></div></div>
      <h3>Boîte ${b.nom}</h3>
      <p class="bv-info">${b.cartes} cartes${b.garantie ? ` · au moins 1 ${RARETES_CARTES[b.garantie].nom}` : ""}</p>
      <p class="bv-chances">${chances}</p>
      ${gratuites ? `<button class="btn" data-boite="${b.id}" data-gratuit="1">🎁 Ouvrir (offerte × ${gratuites})</button>` : ""}
      <button class="btn ${gratuites ? "secondaire" : ""}" data-boite="${b.id}" ${Plateforme.credits() < b.prix ? "disabled" : ""}>💰 ${b.prix} jetons</button>
    </div>`;
  }).join("");
  $("rayon-boites").querySelectorAll("button[data-boite]").forEach((b) => b.addEventListener("click", () => acheterBoite(b.dataset.boite, !!b.dataset.gratuit)));
  afficherCollection();
}

function afficherCollection() {
  const total = CARTES.length, eues = CARTES.filter((c) => Collection.possede(c.id)).length;
  $("collection-progres").innerHTML = `<b>${eues}</b> / ${total} cartes` +
    Object.entries(RARETES_CARTES).map(([id, R]) => {
      const tout = CARTES.filter((c) => c.idRarete === id);
      return `<span style="color:${R.couleur}">${R.nom} ${tout.filter((c) => Collection.possede(c.id)).length}/${tout.length}</span>`;
    }).join("");
  const filtres = [["tout", "Toutes"], ["possedees", "Mes cartes"], ...Object.entries(RARETES_CARTES).map(([id, R]) => [id, R.nom])];
  $("filtres-collection").innerHTML = filtres.map(([v, n]) => `<button data-f="${v}" class="${v === filtreCollection ? "actif" : ""}">${n}</button>`).join("");
  $("filtres-collection").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { filtreCollection = b.dataset.f; afficherCollection(); }));

  const liste = CARTES.filter((c) =>
    (categorieBoites === "Tout" || c.categories.includes(categorieBoites)) &&
    (filtreCollection === "tout" || (filtreCollection === "possedees" ? Collection.possede(c.id) : c.idRarete === filtreCollection)));
  // Les cartes possédées d'abord, puis les meilleures
  liste.sort((a, b) => Collection.possede(b.id) - Collection.possede(a.id) || b.fans - a.fans);
  $("grille-collection").innerHTML = liste.slice(0, 240).map((c) => carteHTML(c, { cachee: !Collection.possede(c.id) })).join("") +
    (liste.length > 240 ? `<p class="petit">… et ${liste.length - 240} autres.</p>` : "");
  $("grille-collection").querySelectorAll(".carte-fifa[data-id]").forEach((el) => el.addEventListener("click", () => {
    const c = CARTES.find((x) => String(x.id) === el.dataset.id);
    voirSurScene(c, false);
  }));
}

// =====================================================================
//  Ouverture d'une boîte
// =====================================================================
let ouverture = null;

async function acheterBoite(idBoite, gratuit) {
  const boite = BOITES.find((b) => b.id === idBoite);
  if (gratuit ? !Collection.utiliserGratuite(idBoite) : !Plateforme.depenser(boite.prix)) { toast("😕 Pas assez de jetons."); return; }
  majCredits(true);
  Son.demarrerContexte();
  const cartes = ouvrirContenu(boite, categorieBoites);
  Collection.compterOuverture();
  const resultats = cartes.map((c) => ({ carte: c, nouveau: Collection.ajouter(c.id) }));
  // Doublons : on rend des jetons
  const rendu = resultats.filter((r) => !r.nouveau).reduce((s, r) => s + r.carte.rarete.doublon, 0);
  if (rendu) { Plateforme.ajouterCredits(rendu); }
  ouverture = { boite, resultats, rendu };

  montrerEcranBoites();
  etatOverlay("chargement");
  try { await charger3D(); } catch (e) { toast("😕 " + e.message); fermerBoites(); return; }
  SceneBoites.demarrer();
  SceneBoites.montrerBoite(RARETES_CARTES[boite.id]);
  // On prépare la meilleure carte pendant que le joueur regarde la boîte
  ouverture.prep = preparerArtiste(resultats[0].carte);
  etatOverlay("boite");
}

// Photo + titre de l'artiste (en parallèle de l'animation)
async function preparerArtiste(carte) {
  // Photo : directement avec le code du catalogue (sinon on la demande à Deezer)
  const [infos, titres] = await Promise.all([
    carte.photo ? { photo: Deezer.photoArtiste(carte.id, "big", carte.photo) } : Deezer.infosArtiste(carte.id).catch(() => null),
    Deezer.titresArtiste(carte.id).catch(() => []),
  ]);
  const titre = titres.find((t) => t.artiste === carte.nom) || titres[0] || null;
  if (titre) Son.precharger(titre.extrait);
  return { photo: infos && infos.photo, titre };
}

async function lancerOuverture() {
  const o = ouverture; // si on ferme l'écran en route, on arrête tout
  if (!o) return;
  const meilleure = o.resultats[0].carte;
  etatOverlay("vide");
  Son.bruits.tic();
  // petit roulement qui monte pendant que la boîte tremble
  for (let i = 0; i < 14; i++) setTimeout(() => Son.bruits.tic(), i * (140 - i * 6));
  await SceneBoites.ouvrirBoite(meilleure.rarete.couleur);
  if (ouverture !== o) return;
  Son.bruits.go();
  // Indices façon FIFA, un par un
  const p = o.prep;
  const indices = [
    ["Genre", `${EMOJIS_DE_GENRE(meilleure.genres[0])} ${meilleure.genres[0]}`],
    ["Fans Deezer", meilleure.fans.toLocaleString("fr-FR")],
    ["Note", `${meilleure.note} · ${meilleure.rarete.nom}`],
  ];
  for (const [etiquette, valeur] of indices) {
    if (ouverture !== o || o.passer) break;
    $("ob-indice").innerHTML = `<small>${etiquette}</small><b>${echapper(valeur)}</b>`;
    $("ob-indice").classList.remove("cache", "pop"); void $("ob-indice").offsetWidth; $("ob-indice").classList.add("pop");
    Son.bruits.demi();
    await attendre(1500);
  }
  $("ob-indice").classList.add("cache");
  const prep = await p;
  if (ouverture !== o) return;
  await revelerArtiste(meilleure, prep, true);
  etatOverlay("revele");
}
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
function EMOJIS_DE_GENRE(nomGenre) {
  const t = CATALOGUE_THEMES.find((x) => x.nom === nomGenre);
  return (t && EMOJIS[t.id]) || "🎵";
}

async function revelerArtiste(carte, prep, apparition) {
  await SceneBoites.montrerArtiste(carte, prep.photo, apparition);
  Son.bruits.bon();
  if (prep.titre) Son.jouer(prep.titre.extrait).catch(() => {});
  $("ob-artiste").innerHTML = `
    <div class="ob-rarete" style="color:${carte.rarete.couleur}">${carte.rarete.nom.toUpperCase()} · ${carte.note}</div>
    <div class="ob-nom">${echapper(carte.nom)}</div>
    <div class="ob-titre">${prep.titre ? `♪ ${echapper(Reponses.simplifierTitre(prep.titre.titre))}` : "Aucun extrait disponible"}</div>`;
  $("ob-artiste").classList.remove("cache");
}

async function voirSurScene(carte, depuisOuverture = true) {
  montrerEcranBoites();
  etatOverlay("chargement");
  await charger3D();
  SceneBoites.demarrer();
  const prep = await preparerArtiste(carte);
  await revelerArtiste(carte, prep, true);
  etatOverlay(depuisOuverture ? "scene-ouverture" : "scene-collection");
}

function afficherResume() {
  Son.fondu();
  const { resultats, rendu } = ouverture;
  $("ob-resume-cartes").innerHTML = resultats.map((r, i) => `<div class="resume-carte" style="animation-delay:${i * 0.25}s">
      ${carteHTML(r.carte, { badge: r.nouveau ? `<em class="badge-nouveau">NOUVEAU</em>` : `<em class="badge-doublon">DOUBLON +${r.carte.rarete.doublon} 💰</em>` })}
      <button class="btn secondaire" data-i="${i}">▶ Sur scène</button>
    </div>`).join("");
  $("ob-resume-texte").textContent = rendu ? `Doublons : +${rendu} jetons rendus.` : "Que des nouvelles cartes !";
  $("ob-resume-cartes").querySelectorAll("button[data-i]").forEach((b) => b.addEventListener("click", () => voirSurScene(resultats[b.dataset.i].carte, true)));
  etatOverlay("resume");
}

// Les différents états de l'écran par-dessus la scène 3D
function etatOverlay(etat) {
  const vis = {
    chargement: ["ob-chargement"],
    boite: ["ob-ouvrir"],
    vide: ["ob-passer"],
    revele: ["ob-artiste", "ob-suite"],
    resume: ["ob-resume"],
    "scene-ouverture": ["ob-artiste", "ob-retour-resume"],
    "scene-collection": ["ob-artiste", "ob-fermer"],
  }[etat] || [];
  for (const id of ["ob-chargement", "ob-ouvrir", "ob-passer", "ob-artiste", "ob-suite", "ob-resume", "ob-retour-resume", "ob-fermer", "ob-indice"]) {
    $(id).classList.toggle("cache", !vis.includes(id));
  }
}

function montrerEcranBoites() {
  $("ecran-boites").classList.remove("cache");
  document.body.classList.add("sans-defilement");
  setTimeout(() => window.SceneBoites && SceneBoites.taille(), 30);
}
function fermerBoites() {
  Son.fondu();
  $("ecran-boites").classList.add("cache");
  document.body.classList.remove("sans-defilement");
  window.SceneBoites && SceneBoites.arreter();
  ouverture = null;
  afficherBoites();
}

$("ob-ouvrir").addEventListener("click", lancerOuverture);
$("ob-passer").addEventListener("click", () => { if (ouverture) ouverture.passer = true; });
$("ob-suite").addEventListener("click", afficherResume);
$("ob-retour-resume").addEventListener("click", afficherResume);
$("ob-fermer").addEventListener("click", fermerBoites);
$("ob-quitter").addEventListener("click", fermerBoites);
$("ob-encore").addEventListener("click", () => { fermerBoites(); });

// Récompense du Blind Test : une boîte offerte quand on gagne une partie (appelé par game.js)
function recompenseBoite(victoire, sansFaute) {
  if (sansFaute) { Collection.offrir("argent"); return "📦 Boîte Argent offerte (sans-faute) !"; }
  if (victoire) { Collection.offrir("bronze"); return "📦 Boîte Bronze offerte !"; }
  return "";
}

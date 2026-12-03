// =====================================================================
//  BOÎTES D'ARTISTES — on ouvre des boîtes (avec les jetons de la Salle) qui contiennent des
//  cartes d'artistes du catalogue. La meilleure carte a droit à son entrée en scène façon FIFA :
//  indices (genre, fans, note), puis l'artiste apparaît sur une mini-scène 3D et chante.
// =====================================================================

// ----- Raretés (selon le nombre de fans Deezer) -----
const RARETES_CARTES = {
  bronze:  { nom: "Bronze",  couleur: "#d0874a", sombre: "#3a1f0c", doublon: 8,   ordre: 0, notes: [60, 71] },
  argent:  { nom: "Argent",  couleur: "#dfe8ee", sombre: "#2a3238", doublon: 25,  ordre: 1, notes: [72, 79] },
  or:      { nom: "Or",      couleur: "#ffd23f", sombre: "#3d2e00", doublon: 60,  ordre: 2, notes: [80, 85] },
  platine: { nom: "Platine", couleur: "#4fe0c4", sombre: "#06332b", doublon: 110, ordre: 3, notes: [86, 89] },
  diamant: { nom: "Diamant", couleur: "#4aa8ff", sombre: "#06234a", doublon: 200, ordre: 4, notes: [90, 94] },
  icone:   { nom: "Icône",   couleur: "#c9b8ff", sombre: "#1e1538", doublon: 400, ordre: 5, notes: [95, 99] },
};

// ----- Les boîtes en vente -----
// chances : probabilité de chaque rareté pour CHAQUE carte ; garantie : au moins une carte de ce niveau
const BOITES = [
  { id: "bronze",  nom: "Bronze",  prix: 60,  cartes: 3, chances: { bronze: 0.7, argent: 0.235, or: 0.05, platine: 0.012, diamant: 0.0025, icone: 0.0005 } },
  { id: "argent",  nom: "Argent",  prix: 150, cartes: 3, chances: { bronze: 0.28, argent: 0.5, or: 0.16, platine: 0.045, diamant: 0.012, icone: 0.003 }, garantie: "argent" },
  { id: "or",      nom: "Or",      prix: 350, cartes: 3, chances: { argent: 0.36, or: 0.44, platine: 0.145, diamant: 0.045, icone: 0.01 }, garantie: "or" },
  { id: "platine", nom: "Platine", prix: 600, cartes: 3, chances: { or: 0.5, platine: 0.38, diamant: 0.09, icone: 0.03 }, garantie: "platine" },
  { id: "diamant", nom: "Diamant", prix: 900, cartes: 3, chances: { platine: 0.6, diamant: 0.32, icone: 0.08 }, garantie: "diamant" },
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
  const cartes = [...parId.values()].map((c) => {
    const idRarete = rareteArtiste(c.nom, c.fans); // voir raretes.js
    return { ...c, idRarete, rarete: RARETES_CARTES[idRarete], perso: !!Avatars.look(c.nom) };
  }).sort((a, b) => b.rarete.ordre - a.rarete.ordre || b.fans - a.fans);
  // Note sur 99 : dépend de la rareté, puis de la place parmi les cartes de cette rareté
  for (const R of Object.values(RARETES_CARTES)) {
    const groupe = cartes.filter((c) => c.rarete === R), [min, max] = R.notes;
    groupe.forEach((c, i) => { c.note = Math.round(max - (max - min) * i / Math.max(1, groupe.length - 1)); });
  }
  return cartes;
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
  const ordre = Object.keys(RARETES_CARTES).reverse();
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
  const scripts = ["../../plateforme/lib/three.min.js?v=149", "../../plateforme/lib/three-addons.js?v=1", "js/scene-boites.js?v=9"];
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
  const R = c.rarete, style = `style="--r:${R.couleur};--rs:${R.sombre}"`;
  if (cachee) {
    return `<div class="carte-artiste cachee" ${style}><div class="ca-dedans"><b class="ca-mystere">?</b>
      <div class="ca-bas"><div class="ca-nom">${echapper(c.nom)}</div><div class="ca-ligne">${R.nom}</div></div></div></div>`;
  }
  return `<div class="carte-artiste r-${c.idRarete}" data-id="${c.id}" ${style}><div class="ca-dedans">
    <b class="ca-initiale">${echapper(c.nom.slice(0, 1))}</b>
    <img class="ca-photo" loading="lazy" src="${Deezer.photoArtiste(c.id, "medium", c.photo)}" alt="" onerror="this.remove()">
    <div class="ca-note"><b>${c.note}</b><small>${R.nom}</small></div>
    ${c.perso ? `<div class="ca-perso" title="Perso 3D">3D</div>` : ""}
    <div class="ca-bas"><div class="ca-nom">${echapper(c.nom)}</div>
      <div class="ca-ligne">${echapper(c.genres[0])}</div><div class="ca-fans">${c.fans.toLocaleString("fr-FR")} fans</div></div>
    <i class="ca-reflet"></i></div>${badge}</div>`;
}

// La carte s'incline et brille sous la souris
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  let penchee = null;
  const redresser = () => { if (penchee) { for (const v of ["--ix", "--iy", "--mx", "--my"]) penchee.style.removeProperty(v); penchee = null; } };
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const carte = e.target.closest && e.target.closest(".carte-artiste:not(.cachee)");
    if (carte !== penchee) redresser();
    if (!carte) return;
    penchee = carte;
    const b = carte.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
    carte.style.setProperty("--ix", `${((0.5 - y) * 16).toFixed(1)}deg`);
    carte.style.setProperty("--iy", `${((x - 0.5) * 16).toFixed(1)}deg`);
    carte.style.setProperty("--mx", `${(x * 100).toFixed(0)}%`);
    carte.style.setProperty("--my", `${(y * 100).toFixed(0)}%`);
  });
}

function afficherBoites() {
  majCredits();
  $("categories-boites").innerHTML = ["Tout", ...CATEGORIES.filter((c) => CARTES.some((x) => x.categorie === c))].map((c) =>
    `<button data-c="${echapper(c)}" class="${c === categorieBoites ? "actif" : ""}">${echapper(c)}</button>`).join("");
  $("categories-boites").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { categorieBoites = b.dataset.c; afficherBoites(); }));

  $("rayon-boites").innerHTML = BOITES.map((b) => {
    const R = RARETES_CARTES[b.id];
    const gratuites = Collection.gratuites(b.id);
    const chances = Object.entries(b.chances).map(([r, p]) => `<span style="color:${RARETES_CARTES[r].couleur}">${RARETES_CARTES[r].nom} ${(p * 100).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} %</span>`).join(" · ");
    return `<div class="boite-vente" style="--r:${R.couleur};--rs:${R.sombre}">
      <div class="bv-visuel"><div class="bv-boite"><i></i><b>Blind Test</b><span>${b.nom}</span></div></div>
      <h3>Boîte ${b.nom}</h3>
      <p class="bv-info">${b.cartes} cartes${b.garantie ? ` · au moins 1 ${RARETES_CARTES[b.garantie].nom}` : ""}</p>
      <p class="bv-chances">${chances}</p>
      ${gratuites ? `<button class="btn" data-boite="${b.id}" data-gratuit="1">Ouvrir (offerte × ${gratuites})</button>` : ""}
      <button class="btn ${gratuites ? "secondaire" : ""}" data-boite="${b.id}" ${Plateforme.credits() < b.prix ? "disabled" : ""}>${b.prix} jetons</button>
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
  liste.sort((a, b) => Collection.possede(b.id) - Collection.possede(a.id) || b.rarete.ordre - a.rarete.ordre || b.fans - a.fans);
  $("grille-collection").innerHTML = liste.slice(0, 240).map((c) => carteHTML(c, { cachee: !Collection.possede(c.id) })).join("") +
    (liste.length > 240 ? `<p class="petit">… et ${liste.length - 240} autres.</p>` : "");
  $("grille-collection").querySelectorAll(".carte-artiste[data-id]").forEach((el) => el.addEventListener("click", () => {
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
  if (gratuit ? !Collection.utiliserGratuite(idBoite) : !Plateforme.depenser(boite.prix)) { toast("Pas assez de jetons."); return; }
  majCredits(true);
  Son.demarrerContexte();
  const cartes = ouvrirContenu(boite, categorieBoites);
  Collection.compterOuverture();
  const resultats = cartes.map((c) => ({ carte: c, nouveau: Collection.ajouter(c.id) }));
  // Doublons : on rend des jetons
  const rendu = resultats.filter((r) => !r.nouveau).reduce((s, r) => s + r.carte.rarete.doublon, 0);
  if (rendu) { Plateforme.ajouterCredits(rendu); }
  ouverture = { boite, resultats, rendu };

  const ici = ouverture;
  montrerEcranBoites();
  etatOverlay("chargement");
  try { await charger3D(); } catch (e) { toast("" + e.message); fermerBoites(); return; }
  if (ouverture !== ici) return;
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
  const o = ouverture; // si on ferme l'écran ou si on passe, on arrête tout
  if (!o || o.lancee) return;
  o.lancee = true;
  const stop = () => ouverture !== o || o.passer;
  const meilleure = o.resultats[0].carte;
  etatOverlay("vide");
  // La lumière change de couleur en montant les raretés, jusqu'à celle de la meilleure carte
  const raretes = Object.values(RARETES_CARTES).filter((R) => R.ordre <= meilleure.rarete.ordre);
  const couper = Son.musiqueBoites.boite(SceneBoites.dureeOuverture(raretes.length), raretes.length, SceneBoites.PALIER);
  o.couper = couper;
  await SceneBoites.ouvrirBoite(raretes, (n) => { if (!stop()) Son.bruits.palier(n); }, stop);
  couper();
  if (stop()) return;
  o.couper = Son.musiqueBoites.drop(0);
  Son.bruits.eclate();
  await attendre(700);
  if (stop()) return;
  distribuerCartes(o);
}

// Les cartes face cachée : on les retourne une par une, la meilleure en dernier
function distribuerCartes(o) {
  const stop = () => ouverture !== o || o.passer;
  const ordre = [...o.resultats].reverse();
  let i = 0, occupe = false;
  $("ob-cartes-aide").textContent = "Touche une carte pour la retourner";
  $("ob-cartes-liste").innerHTML = ordre.map((r, k) => `<button type="button" class="carte-double" aria-label="Carte ${k + 1}" style="--r:${r.carte.rarete.couleur};--d:${k * 0.12}s">
      <span class="cd-tourne"><span class="cd-dos"><i></i><b>Blind Test</b></span><span class="cd-face">${carteHTML(r.carte, { badge: badgeCarte(r) })}</span></span></button>`).join("");
  const boutons = [...$("ob-cartes-liste").children];
  boutons[0].classList.add("prochaine");
  etatOverlay("cartes");
  Son.bruits.distribue(ordre.length);
  const suivante = async () => {
    if (occupe || i >= ordre.length || stop()) return;
    occupe = true;
    const carte = ordre[i].carte, derniere = i === ordre.length - 1, b = boutons[i];
    if (derniere && !CALME) { await entreeCarte(o, carte, stop); return; }
    if (derniere) { // animations réduites : juste un peu de suspense avant la meilleure
      b.classList.add("suspense");
      for (const [nom, valeur] of [["Genre", carte.genres[0]], ["Fans Deezer", carte.fans.toLocaleString("fr-FR")]]) {
        $("ob-cartes-aide").innerHTML = `${nom} : <b>${echapper(valeur)}</b>`;
        Son.bruits.coeur();
        await attendre(1000);
        if (stop()) return;
      }
    }
    b.classList.remove("prochaine", "suspense");
    b.classList.add("retournee", "r-" + carte.idRarete);
    b.setAttribute("aria-label", `${carte.nom}, ${carte.rarete.nom}`);
    Son.bruits.carte(carte.rarete.ordre);
    if (carte.rarete.ordre >= 2) SceneBoites.feter(carte.rarete);
    i++;
    if (!derniere) {
      boutons[i].classList.add("prochaine");
      await attendre(500);
      occupe = false;
      return;
    }
    $("ob-cartes-aide").textContent = `${carte.nom} arrive sur scène…`;
    const [prep] = await Promise.all([o.prep, attendre(1900)]);
    if (stop()) return;
    etatOverlay("vide");
    await revelerArtiste(carte, prep, () => !stop());
    if (!stop()) etatOverlay("revele");
  };
  boutons.forEach((b) => b.addEventListener("click", suivante));
}
// L'entrée de la meilleure carte : ses stats une par une, puis la révélation (sequenceCarte dans scene-boites.js)
const CALME = matchMedia("(prefers-reduced-motion: reduce)").matches;
function statsEntree(c) {
  const stats = [["Genre", c.genres[0]], ["Fans Deezer", c.fans.toLocaleString("fr-FR")]];
  if (c.rarete.ordre >= 1) stats.push(["Note", String(c.note)]);
  if (c.rarete.ordre >= 2) stats.unshift(["Famille", c.categorie]);
  return stats;
}
async function entreeCarte(o, carte, stop) {
  const prep = await o.prep;
  if (stop()) return;
  const R = carte.rarete, stats = statsEntree(carte), T = SceneBoites.tempsEntree(R.ordre, stats.length);
  const zone = $("ob-stats"), flash = $("ob-flash");
  zone.style.setProperty("--r", R.couleur);
  zone.style.setProperty("--pas", `${T.pas}s`);
  flash.style.setProperty("--r", R.couleur);
  zone.innerHTML = "";
  etatOverlay("stats");
  await SceneBoites.sequenceCarte(carte, prep.photo, stats.length, (etape, i) => {
    if (etape === "debut") {
      o.couper = Son.musiqueBoites.carte(T, stats.length, R.ordre);
    }
    if (etape === "stat") {
      const [nom, valeur] = stats[i];
      zone.innerHTML = `<div class="ob-stat${nom === "Note" ? " note" : ""}"><small>${nom}</small><b>${echapper(valeur)}</b></div>`;
    }
    if (etape === "ombre") zone.innerHTML = "";
    if (etape === "eclat") {
      o.couper();
      o.couper = Son.musiqueBoites.drop(R.ordre);
      if (R.ordre >= 2) { flash.classList.remove("actif"); void flash.offsetWidth; flash.classList.add("actif"); }
    }
  }, stop);
  if (stop()) return;
  // Avec un perso 3D, il prend la place de la carte ; sinon la carte reste
  await revelerArtiste(carte, prep, () => !stop(), !carte.perso);
  if (!stop()) etatOverlay("revele");
}
const badgeCarte = (r) => (r.nouveau ? `<em class="badge-nouveau">Nouveau</em>` : `<em class="badge-doublon">Doublon +${r.carte.rarete.doublon}</em>`);
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function revelerArtiste(carte, prep, encore, dejaLa = false) {
  if (!dejaLa) await SceneBoites.montrerArtiste(carte, prep.photo, true, encore);
  if (!encore()) return;
  if (!dejaLa) Son.bruits.entree();
  if (prep.titre) Son.jouer(prep.titre.extrait).catch(() => {});
  // Sans perso 3D, la carte sur scène montre déjà le nom : on n'affiche que le titre
  $("ob-artiste").innerHTML = `${carte.perso ? `
    <div class="ob-rarete" style="color:${carte.rarete.couleur}">${carte.rarete.nom} · ${carte.note}</div>
    <div class="ob-nom">${echapper(carte.nom)}</div>` : ""}
    <div class="ob-titre">${prep.titre ? `♪ ${echapper(Reponses.simplifierTitre(prep.titre.titre))}` : "Aucun extrait disponible"}</div>`;
  $("ob-artiste").classList.remove("cache");
}

let vueScene = 0; // change quand on quitte la scène : ce qui chargeait encore s'arrête
async function voirSurScene(carte, depuisOuverture = true) {
  const ici = ++vueScene;
  Son.demarrerContexte();
  montrerEcranBoites();
  etatOverlay("chargement");
  try { await charger3D(); } catch (e) { toast("" + e.message); fermerBoites(); return; }
  if (ici !== vueScene) return;
  SceneBoites.demarrer();
  const prep = await preparerArtiste(carte);
  if (ici !== vueScene) return;
  etatOverlay("rien");
  await revelerArtiste(carte, prep, () => ici === vueScene);
  if (ici === vueScene) etatOverlay(depuisOuverture ? "scene-ouverture" : "scene-collection");
}

function afficherResume() {
  vueScene++;
  Son.fondu();
  const { resultats, rendu } = ouverture;
  $("ob-resume-cartes").innerHTML = resultats.map((r, i) => `<div class="resume-carte" style="animation-delay:${i * 0.25}s">
      ${carteHTML(r.carte, { badge: badgeCarte(r) })}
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
    cartes: ["ob-cartes", "ob-passer"],
    stats: ["ob-stats", "ob-passer"],
    revele: ["ob-artiste", "ob-suite"],
    resume: ["ob-resume"],
    "scene-ouverture": ["ob-artiste", "ob-retour-resume"],
    "scene-collection": ["ob-artiste", "ob-fermer"],
  }[etat] || [];
  for (const id of ["ob-chargement", "ob-ouvrir", "ob-passer", "ob-artiste", "ob-suite", "ob-resume", "ob-retour-resume", "ob-fermer", "ob-cartes", "ob-stats"]) {
    $(id).classList.toggle("cache", !vis.includes(id));
  }
}

function montrerEcranBoites() {
  $("ecran-boites").classList.remove("cache");
  document.body.classList.add("sans-defilement");
  setTimeout(() => window.SceneBoites && SceneBoites.taille(), 30);
}
function fermerBoites() {
  vueScene++;
  Son.arreter();
  $("ecran-boites").classList.add("cache");
  document.body.classList.remove("sans-defilement");
  window.SceneBoites && SceneBoites.arreter();
  if (ouverture && ouverture.couper) ouverture.couper();
  ouverture = null;
  afficherBoites();
}

$("ob-ouvrir").addEventListener("click", lancerOuverture);
$("ob-passer").addEventListener("click", () => {
  if (!ouverture) return;
  if (ouverture.couper) ouverture.couper();
  ouverture.passer = true; // tout s'arrête et on va droit aux cartes
  Son.arreter();
  SceneBoites.nettoyer();
  afficherResume();
});
$("ob-suite").addEventListener("click", afficherResume);
$("ob-retour-resume").addEventListener("click", afficherResume);
$("ob-fermer").addEventListener("click", fermerBoites);
$("ob-quitter").addEventListener("click", fermerBoites);
$("ob-encore").addEventListener("click", () => { fermerBoites(); });

// Récompense du Blind Test : une boîte offerte quand on gagne une partie (appelé par game.js)
function recompenseBoite(victoire, sansFaute) {
  if (sansFaute) { Collection.offrir("argent"); return "Boîte Argent offerte (sans-faute) !"; }
  if (victoire) { Collection.offrir("bronze"); return "Boîte Bronze offerte !"; }
  return "";
}

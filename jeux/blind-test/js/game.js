// =====================================================================
//  BLIND TEST — le jeu
//  On choisit un thème → on charge des musiques sur Deezer → manches de 20-30 s →
//  le joueur devine (4 propositions, ou au clavier) → révélation avec la pochette → fin.
// =====================================================================

// ----- Réglages faciles -----
const DUREE_QCM = 20;              // secondes pour répondre avec 4 propositions
const DUREE_CLAVIER = 30;          // secondes au clavier (l'extrait Deezer dure 30 s)
const PIXELS_DEBUT = 4, PIXELS_FIN = 44; // mode sans son : carrés par côté, au début et à la fin
const POINTS_QCM = { base: 50, vitesse: 150 };       // bonne réponse : 50 + jusqu'à 150 si très rapide
const POINTS_CLAVIER = { base: 50, vitesse: 100 };   // pour l'artiste ET pour le titre
const CREDITS_QCM = 10;            // jetons par musique trouvée (4 propositions)
const CREDITS_CLAVIER = 10;        // jetons pour l'artiste + autant pour le titre (au clavier)
const BONUS_SANS_FAUTE = 50;       // jetons en plus si tout est trouvé (moitié moins sous 10 manches)
const VICTOIRE_SI = 0.6;           // partie « gagnée » si 60 % des musiques sont trouvées
const CLE_RECORDS = "blind-test-records-v1";
const CLE_VOLUME = "blind-test-volume";
const CLE_DEJA_JOUES = "blind-test-deja-joues-v1"; // derniers morceaux entendus, par thème
const MAX_DEJA_JOUES = 300;        // on retient au plus 300 morceaux par thème
const BONUS_RARETE = 0.5;          // un morceau peu connu (pour le thème) rapporte jusqu'à +50 % de points
// Niveau : quelle part du thème on garde, rangé du plus connu au moins connu (0 = le plus gros tube)
const NIVEAUX = { hits: [0, 0.4], tout: [0, 1], pointu: [0.5, 1] };

// Combo : à partir de N bonnes réponses d'affilée, les points sont multipliés
const COMBOS = [{ serie: 5, mult: 2 }, { serie: 3, mult: 1.5 }];

// ----- Les thèmes -----
// 1) Des thèmes « genre précis » faits d'une liste d'artistes : ils sont dans catalogue.js
//    (CATALOGUE_THEMES, généré avec les numéros Deezer des artistes). Pour ajouter un genre : une ligne là-bas.
// 2) Des thèmes faits à partir de classements Deezer (genre = numéro de genre Deezer)
//    ou de recherches de playlists (recherches = mots-clés ; on mélange les meilleures, on garde les tubes).
const CATEGORIES = ["Grands thèmes", "Du moment", "Rap FR", "Rap US & UK", "Électro", "Pop, R&B & monde", "Rock & métal", "Époques & ambiances"];

const THEMES_DEEZER = [
  { categorie: "Du moment", id: "hits",       nom: "Hits", genre: 0 },
  { categorie: "Du moment", id: "top-rap",    nom: "Top rap", genre: 116 },
  { categorie: "Du moment", id: "top-electro", nom: "Top électro", genre: 106 },
  { categorie: "Du moment", id: "top-pop",    nom: "Top pop", genre: 132 },
  { categorie: "Époques & ambiances", id: "80",      nom: "Années 80", recherches: ["annees 80", "tubes annees 80", "hits 80s"] },
  { categorie: "Époques & ambiances", id: "90",      nom: "Années 90", recherches: ["annees 90", "tubes annees 90", "hits 90s"] },
  { categorie: "Époques & ambiances", id: "2000",    nom: "Années 2000", recherches: ["annees 2000", "tubes annees 2000", "hits 2000s"] },
  { categorie: "Époques & ambiances", id: "2010",    nom: "Années 2010", recherches: ["annees 2010", "tubes annees 2010", "hits 2010s"] },
  { categorie: "Époques & ambiances", id: "variete", nom: "Variété française", recherches: ["variete francaise", "chanson francaise", "tubes francais"] },
  { categorie: "Époques & ambiances", id: "ete",     nom: "Été", recherches: ["tubes ete", "hits ete", "tubes de l ete"] },
  { categorie: "Époques & ambiances", id: "disney",  nom: "Disney", recherches: ["disney", "chansons disney", "disney francais"] },
  { categorie: "Époques & ambiances", id: "films",   nom: "Films", recherches: ["musiques de films", "bandes originales films", "film soundtrack"] },
  { categorie: "Époques & ambiances", id: "dessins", nom: "Dessins animés", recherches: ["generiques dessins animes", "generiques tv enfance", "generique dessin anime"] },
  { categorie: "Époques & ambiances", id: "jeux-video", nom: "Jeux vidéo", recherches: ["musique jeux video", "video game music", "ost jeux video"] },
  { categorie: "Époques & ambiances", id: "tiktok",  nom: "TikTok", recherches: ["tiktok hits", "sons tiktok", "tiktok viral"] },
  { categorie: "Époques & ambiances", id: "karaoke", nom: "Karaoké", recherches: ["karaoke", "chansons a chanter en soiree", "soiree tubes"] },
  { categorie: "Électro", id: "eurodance", nom: "Eurodance", recherches: ["eurodance", "eurodance 90", "dance 90"] },
  { categorie: "Pop, R&B & monde", id: "disco", nom: "Disco", recherches: ["disco", "disco 70s", "disco classics"] },
  { categorie: "Pop, R&B & monde", id: "soul-funk", nom: "Soul & funk", recherches: ["soul funk", "funk classics", "soul classics"] },
  { categorie: "Pop, R&B & monde", id: "motown", nom: "Motown", recherches: ["motown", "motown classics", "motown hits"] },
  { categorie: "Pop, R&B & monde", id: "jazz", nom: "Jazz", recherches: ["jazz classics", "jazz standards", "vocal jazz"] },
  { categorie: "Pop, R&B & monde", id: "baile-funk", nom: "Baile funk", recherches: ["baile funk", "funk brasil", "funk carioca"] },
  { categorie: "Pop, R&B & monde", id: "bossa", nom: "Bossa nova", recherches: ["bossa nova", "bossa nova classics", "bossa nova brasil"] },
  { categorie: "Pop, R&B & monde", id: "city-pop", nom: "City pop", recherches: ["city pop", "japanese city pop", "city pop 80s"] },
  { categorie: "Époques & ambiances", id: "chanson", nom: "Chanson française", recherches: ["chanson francaise classique", "grands classiques chanson francaise", "chanson francaise 60 70"] },
  { categorie: "Époques & ambiances", id: "samples", nom: "Samples", recherches: ["samples rap originaux", "sampled songs hip hop", "original samples hip hop"] },
];

const THEMES = [
  ...GRANDS_THEMES,
  ...THEMES_DEEZER.filter((t) => t.categorie === "Du moment"),
  ...CATALOGUE_THEMES,
  ...THEMES_DEEZER.filter((t) => t.categorie !== "Du moment"),
];

const $ = (id) => document.getElementById(id);
const hasard = (n) => Math.floor(Math.random() * n);
const melanger = (t) => { const a = [...t]; for (let i = a.length - 1; i > 0; i--) { const j = hasard(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const echapper = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ----- État -----
const reglages = { mode: "qcm", manches: 10, niveau: "tout" };
const cachePools = {};      // morceaux déjà chargés par thème (pour « Rejouer » sans tout recharger)
let themeActuel = null;     // { id, nom, parArtiste, charger() }
let pool = [];              // toutes les musiques du thème
let rarete = new Map();     // morceau → 0 (le plus connu du thème) … 1 (le moins connu)
let partie = null;
let manche = null;

// =====================================================================
//  Son : 1 lecteur unique débloqué au clic + extraits préchargés en mémoire + visualiseur + bruitages
// =====================================================================
const Son = (() => {
  const lecteur = $("audio-a");
  const SILENCE_WAV = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
  const DELAI_CHARGEMENT_MS = 4000;

  let ctx = null, analyseur = null, gainMusique = null, gainBruits = null, donnees = null;
  let volume = parseFloat(localStorage.getItem(CLE_VOLUME) ?? "0.8");
  let debloque = false;
  let minuteurFondu = null;
  let annulerChargement = null;

  function demarrerContexte() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        analyseur = ctx.createAnalyser();
        analyseur.fftSize = 256;
        analyseur.smoothingTimeConstant = 0.78;
        donnees = new Uint8Array(analyseur.frequencyBinCount);
        gainMusique = ctx.createGain();
        gainBruits = ctx.createGain();
        gainBruits.connect(ctx.destination);
        analyseur.connect(gainMusique).connect(ctx.destination);
        ctx.createMediaElementSource(lecteur).connect(analyseur);
        appliquerVolume();
      } catch (e) {
        ctx = null; // pas de Web Audio : la musique marche quand même, le visualiseur fera semblant
      }
    } else if (ctx.state === "suspended") {
      ctx.resume();
    }

    // Débloque l'instance Audio unique dès le premier geste utilisateur (mobile/Chrome)
    if (!debloque) {
      debloque = true;
      if (!lecteur.getAttribute("src")) {
        lecteur.src = SILENCE_WAV;
        const p = lecteur.play();
        if (p && p.then) {
          p.then(() => {
            if (lecteur.src === SILENCE_WAV) lecteur.pause();
          }).catch(() => { debloque = false; });
        }
      }
    }
  }

  function appliquerVolume() {
    if (gainMusique) {
      gainMusique.gain.cancelScheduledValues(ctx.currentTime); // annule un fondu en cours
      gainMusique.gain.setValueAtTime(volume, ctx.currentTime);
      gainBruits.gain.value = volume * 0.6;
      lecteur.volume = 1;
    } else {
      lecteur.volume = volume;
    }
  }
  function regler(v) { volume = v; localStorage.setItem(CLE_VOLUME, v); appliquerVolume(); }

  // Précharge un extrait EN ENTIER en mémoire (fichier ~500 Ko). La lecture part alors d'un
  // fichier local (blob:) : démarrage immédiat et plus aucune coupure réseau pendant l'extrait.
  // (Avant, on préchargeait sur un 2e lecteur… mais on jouait sur le 1er, qui retéléchargeait tout.)
  const memoire = new Map(); // url → { promesse (adresse blob: ou null), blob }
  const MAX_MEMOIRE = 6;
  function precharger(url) {
    if (!url || typeof url !== "string" || !url.trim()) return null;
    let e = memoire.get(url);
    if (e) { memoire.delete(url); memoire.set(url, e); return e.promesse; } // le plus récent à la fin
    e = { blob: null, promesse: null };
    e.promesse = fetch(url, { mode: "cors", credentials: "omit" })
      .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.blob(); })
      .then((b) => (e.blob = URL.createObjectURL(b)))
      .catch(() => { memoire.delete(url); return null; }); // échec : on streamera l'adresse directement
    memoire.set(url, e);
    // On oublie les plus anciens (sauf celui en cours de lecture)
    for (const [u, x] of memoire) {
      if (memoire.size <= MAX_MEMOIRE) break;
      if (x.blob && lecteur.src === x.blob) continue;
      memoire.delete(u);
      if (x.blob) URL.revokeObjectURL(x.blob);
      else x.promesse.then((b) => b && URL.revokeObjectURL(b));
    }
    return e.promesse;
  }
  // Adresse à donner au lecteur : le fichier en mémoire s'il arrive à temps, sinon l'adresse réseau
  async function source(url) {
    const p = precharger(url);
    if (!p) return url;
    const b = await Promise.race([p, new Promise((r) => setTimeout(() => r(null), DELAI_CHARGEMENT_MS - 500))]);
    return b || url;
  }

  // Lance une musique sur l'instance Audio unique. Ne résout la promesse que lorsque
  // l'événement `playing` se déclenche (avec garde-fou 4 s, error et stalled).
  function jouer(url) {
    arreter();
    if (!url || typeof url !== "string" || !url.trim()) {
      return Promise.reject(new Error("extrait manquant"));
    }
    appliquerVolume();
    return new Promise(async (ok, ko) => {
      let termine = false;
      const nettoyer = () => {
        lecteur.removeEventListener("playing", surJoue);
        lecteur.removeEventListener("error", surErreur);
        lecteur.removeEventListener("stalled", surBloque);
        clearTimeout(minuteur);
        if (annulerChargement === stopper) annulerChargement = null;
      };
      const finir = (fn, arg) => {
        if (termine) return;
        termine = true;
        nettoyer();
        fn(arg);
      };
      const stopper = () => finir(ko, new Error("chargement annulé"));
      annulerChargement = stopper;
      const surJoue = () => finir(ok);
      const surErreur = () => finir(ko, new Error("extrait illisible"));
      const surBloque = () => finir(ko, new Error("extrait bloqué"));
      let minuteur = setTimeout(() => finir(ko, new Error("extrait trop long à charger")), DELAI_CHARGEMENT_MS);
      const src = await source(url);
      if (termine) return; // annulé (ou trop long) pendant le téléchargement
      if (lecteur.dataset.url !== url || lecteur.dataset.src !== src || lecteur.error) {
        lecteur.dataset.url = url;
        lecteur.dataset.src = src;
        lecteur.src = src;
        lecteur.load();
      } else {
        lecteur.currentTime = 0;
      }
      // Fichier prêt : on redonne un délai complet pour décoder (ou streamer si pas en mémoire)
      clearTimeout(minuteur);
      minuteur = setTimeout(() => finir(ko, new Error("extrait trop long à charger")), DELAI_CHARGEMENT_MS);
      lecteur.addEventListener("playing", surJoue);
      lecteur.addEventListener("error", surErreur);
      lecteur.addEventListener("stalled", surBloque);
      const promesse = lecteur.play();
      if (promesse && promesse.catch) promesse.catch((e) => finir(ko, e));
    });
  }

  function arreter() {
    clearTimeout(minuteurFondu);
    if (annulerChargement) annulerChargement();
    lecteur.pause();
    appliquerVolume();
  }
  // Pause au milieu d'un extrait (mode soirée)
  function pause() { clearTimeout(minuteurFondu); lecteur.pause(); }
  function reprendre() {
    if (lecteur.ended) return;
    const p = lecteur.play();
    if (p && p.catch) p.catch(() => {});
  }
  function enLecture() { return !lecteur.paused; }

  // Fondu puis pause (entre deux manches)
  function fondu() {
    clearTimeout(minuteurFondu);
    if (lecteur.paused) return;
    if (!gainMusique) { lecteur.pause(); return; }
    const t = ctx.currentTime;
    gainMusique.gain.cancelScheduledValues(t);
    gainMusique.gain.setValueAtTime(gainMusique.gain.value, t);
    gainMusique.gain.linearRampToValueAtTime(0, t + 0.6);
    minuteurFondu = setTimeout(() => { lecteur.pause(); appliquerVolume(); }, 650);
  }

  // Spectre (0-255) pour le visualiseur, ou null s'il n'y a pas de Web Audio
  function spectre() {
    if (!analyseur) return null;
    analyseur.getByteFrequencyData(donnees);
    return donnees;
  }

  let muet = false; // mode « Sans son » : aucun bruitage
  const bruits = creerBruits(() => (muet ? null : ctx), () => gainBruits); // voir bruits.js
  const musiqueBoites = creerMusiqueBoites(() => ctx, () => gainBruits); // voir musique-boites.js

  return { demarrerContexte, regler, precharger, jouer, arreter, pause, reprendre, fondu, spectre, enLecture, bruits, musiqueBoites, rendreMuet(oui) { muet = oui; }, get volume() { return volume; } };
})();

// =====================================================================
//  Visualiseur : des barres en cercle autour du vinyle, qui dansent sur la musique
// =====================================================================
const Visu = (() => {
  const canvas = $("visu");
  const g = canvas.getContext("2d");
  // Couleurs : celles de la waveform équipée (données par ambiance.js)
  let couleurs = Skins.couleursVisu(null, 0);
  const lisse = new Float32Array(64);
  let t = 0;

  function taille() {
    const r = canvas.getBoundingClientRect();
    const d = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * d);
    canvas.height = Math.round(r.height * d);
  }
  addEventListener("resize", taille);

  function dessiner() {
    requestAnimationFrame(dessiner);
    if (!canvas.offsetParent) return;
    t += 1 / 60;
    const W = canvas.width, H = canvas.height;
    g.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2;
    const rayon = Math.min(W, H) * 0.31;
    const spectre = Son.spectre();
    const joue = Son.enLecture();
    const N = lisse.length;
    for (let i = 0; i < N; i++) {
      let v;
      if (spectre) v = spectre[Math.floor(3 + (i / N) * 70)] / 255;
      else v = joue ? 0.35 + 0.3 * Math.sin(t * 7 + i * 0.7) * Math.sin(t * 3.1 + i * 0.3) : 0;
      lisse[i] += (v - lisse[i]) * 0.35;
    }
    // Barres en cercle, symétriques (gauche/droite)
    const grad = g.createLinearGradient(0, cy - rayon * 1.6, 0, cy + rayon * 1.6);
    grad.addColorStop(0, couleurs[0]);
    grad.addColorStop(1, couleurs[1]);
    g.strokeStyle = grad;
    g.lineCap = "round";
    g.lineWidth = Math.max(2, rayon * 0.045);
    g.shadowColor = couleurs[0];
    g.shadowBlur = 18;
    for (let k = 0; k < N * 2; k++) {
      const i = k < N ? k : 2 * N - 1 - k;
      const a = (k / (N * 2)) * Math.PI * 2 - Math.PI / 2;
      const long = rayon * 0.06 + lisse[i] * rayon * 0.62;
      const r1 = rayon * 1.04, r2 = r1 + long;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      g.stroke();
    }
    g.shadowBlur = 0;
    // Le disque « respire » avec les basses
    const basses = (lisse[0] + lisse[1] + lisse[2]) / 3;
    $("disque").style.setProperty("--pulse", (1 + basses * 0.06).toFixed(3));
  }

  return {
    demarrer() { taille(); requestAnimationFrame(dessiner); },
    couleurs(c1, c2) { couleurs = [c1, c2]; },
    taille,
  };
})();

// =====================================================================
//  Écrans
// =====================================================================
function montrer(ecran) {
  for (const e of document.querySelectorAll(".ecran-jeu")) e.classList.toggle("cache", e.id !== ecran);
  $("retour").classList.toggle("invisible", ecran === "ecran-partie" || ecran === "ecran-chargement");
  if (ecran === "ecran-partie") Visu.taille();
  if (ecran === "ecran-menu") Son.rendreMuet(false);
  scrollTo({ top: 0 });
}

function majCredits(bump) {
  const el = $("credits");
  el.textContent = `${Plateforme.credits()} jetons`;
  if (bump) { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }
}

// ----- Menu : options + thèmes -----
function brancherChoix(id, cle, conv = (x) => x) {
  for (const b of $(id).querySelectorAll("button")) {
    b.addEventListener("click", () => {
      $(id).querySelectorAll("button").forEach((x) => x.classList.toggle("actif", x === b));
      reglages[cle] = conv(b.dataset.v);
    });
  }
}
brancherChoix("choix-mode", "mode");
$("choix-mode").addEventListener("click", () => Soiree.menu());
brancherChoix("choix-manches", "manches", Number);
brancherChoix("choix-niveau", "niveau");

function records() { try { return JSON.parse(localStorage.getItem(CLE_RECORDS)) || {}; } catch (e) { return {}; } }
// (le niveau « Mélangé » garde l'ancienne clé, pour ne pas perdre les records déjà faits)
const cleRecord = (themeId) => `${themeId}|${reglages.mode}|${reglages.manches}` + (reglages.niveau === "tout" ? "" : `|${reglages.niveau}`);

// ----- Onglets du menu -----
for (const b of $("onglets").querySelectorAll("button")) {
  b.addEventListener("click", () => {
    $("onglets").querySelectorAll("button").forEach((x) => x.classList.toggle("actif", x === b));
    for (const o of document.querySelectorAll(".onglet")) o.classList.toggle("cache", o.id !== "onglet-" + b.dataset.onglet);
    if (b.dataset.onglet === "artistes") { afficherCatalogue(); $("saisie-artiste").focus(); }
    if (b.dataset.onglet === "boites") afficherBoites();
  });
}

// ----- Onglet « Thèmes » : recherche (le reste est dans themes.js) -----
const sansAccents = (t) => Reponses.nettoyer(t);
const motsDuTheme = (t) => sansAccents([t.nom, t.alias || "", t.categorie, t.id, ...(t.large ? [] : t.artistes || []).map((a) => a[1])].join(" "));

const afficherThemes = () => Themes.afficher();
// Les records dépendent du mode et du nombre de manches : on réaffiche quand ils changent
for (const id of ["choix-mode", "choix-manches", "choix-niveau"]) $(id).addEventListener("click", () => setTimeout(afficherThemes));

// ----- Onglet « Un artiste » : catalogue rangé par genre + recherche dans tout Deezer -----
function portrait(id, nom, info = "", photo = "") {
  return `<button type="button" class="portrait" data-id="${id}" data-nom="${echapper(nom)}">
    <img loading="lazy" src="${echapper(photo || Deezer.photoArtiste(id))}" alt="">
    <span>${echapper(nom)}</span>${info ? `<small>${echapper(info)}</small>` : ""}</button>`;
}
function brancherPortraits(zone) {
  zone.querySelectorAll(".portrait").forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.id, nom = b.dataset.nom;
    lancerTheme({ id: "artiste-" + id, nom, parArtiste: true, charger: () => Deezer.titresArtiste(id) });
  }));
}

let catalogueAffiche = false;
function afficherCatalogue() {
  if (catalogueAffiche) return;
  catalogueAffiche = true;
  $("catalogue-artistes").innerHTML = CATALOGUE_THEMES.map((t) => `
    <h4>${echapper(t.nom)}</h4>
    <div class="rangee">${t.artistes.map((a) => portrait(a[0], a[1], "", Deezer.photoArtiste(a[0], "medium", a[3]))).join("")}</div>`).join("");
  brancherPortraits($("catalogue-artistes"));
}

// Tous les artistes du catalogue (sans doublons), pour la recherche instantanée
const TOUS_ARTISTES = [...new Map(CATALOGUE_THEMES.flatMap((t) => t.artistes).map((a) => [a[0], a])).values()];

let rechercheEnCours = 0, minuteurRecherche = null;
function rechercherArtiste() {
  const texte = $("saisie-artiste").value.trim();
  const zone = $("resultats-artistes");
  $("catalogue-artistes").classList.toggle("cache", !!texte);
  if (!texte) { zone.innerHTML = ""; return; }
  const q = sansAccents(texte);
  // Ceux dont le nom commence par la recherche d'abord (« ken » → Ken Carson avant Kendrick)
  const rang = (a) => { const n = sansAccents(a[1]); return n === q ? 0 : n.startsWith(q + " ") || n.startsWith(q) ? 1 : n.includes(" " + q) ? 2 : 3; };
  const locaux = TOUS_ARTISTES.filter((a) => sansAccents(a[1]).includes(q)).sort((a, b) => rang(a) - rang(b)).slice(0, 12);
  const n = ++rechercheEnCours;
  const dessiner = (deezer, attente) => {
    zone.innerHTML =
      (locaux.length ? `<h4>Dans le catalogue</h4><div class="rangee">${locaux.map((a) => portrait(a[0], a[1], "", Deezer.photoArtiste(a[0], "medium", a[3]))).join("")}</div>` : "") +
      `<h4>Sur Deezer</h4>` +
      (attente ? `<p class="petit">Recherche…</p>`
        : deezer.length ? `<div class="rangee">${deezer.map((a) => portrait(a.id, a.nom, `${(a.fans || 0).toLocaleString("fr-FR")} fans`, a.image)).join("")}</div>`
        : `<p class="petit">Aucun artiste trouvé.</p>`);
    brancherPortraits(zone);
  };
  dessiner([], true);
  clearTimeout(minuteurRecherche);
  minuteurRecherche = setTimeout(async () => {
    try {
      const r = await Deezer.chercherArtistes(texte);
      if (n === rechercheEnCours) dessiner(r, false);
    } catch (err) {
      if (n === rechercheEnCours) zone.innerHTML = `<p class="erreur">${echapper(err.message)}</p>`;
    }
  }, 350);
}
$("saisie-artiste").addEventListener("input", rechercherArtiste);
$("form-artiste").addEventListener("submit", (e) => { e.preventDefault(); rechercherArtiste(); });

// ----- Thème « ta playlist » -----
$("form-playlist").addEventListener("submit", (e) => {
  e.preventDefault();
  const texte = $("saisie-playlist").value;
  const id = Deezer.numeroPlaylist(texte);
  if (!id) {
    $("erreur-playlist").textContent = /link\.deezer|deezer\.page\.link/.test(texte)
      ? "Ce lien court ne marche pas ici : ouvre-le, puis copie le lien de la page (deezer.com/…/playlist/123…)."
      : "Ce n'est pas un lien de playlist Deezer.";
    return;
  }
  $("erreur-playlist").textContent = "";
  let nom = "Ta playlist";
  lancerTheme({
    id: "playlist-" + id, get nom() { return nom; },
    charger: async () => { const p = await Deezer.playlist(id); nom = p.nom; return p.morceaux; },
  });
});

// =====================================================================
//  Lancer une partie
// =====================================================================
let chargementEnCours = 0; // change si on annule ou si on lance autre chose
async function lancerTheme(theme) {
  const ici = ++chargementEnCours;
  Son.demarrerContexte(); // le navigateur n'autorise le son qu'après un clic : on en profite
  themeActuel = theme;
  montrer("ecran-chargement");
  const phrases = ["On fouille dans les bacs à vinyles…", "On dépoussière les platines…", "On accorde les guitares…", "On réveille le DJ…"];
  $("chargement-texte").textContent = phrases[hasard(phrases.length)];
  try {
    if (!cachePools[theme.id]) {
      const morceaux = await theme.charger();
      if (ici !== chargementEnCours) return;
      cachePools[theme.id] = morceaux;
    }
    pool = cachePools[theme.id];
    rarete = calculerRarete(pool);
    const minimum = Math.min(reglages.manches, 5) + 3;
    if (pool.length < minimum) {
      delete cachePools[theme.id];
      throw new Error(pool.length ? `Pas assez de musiques avec un extrait (${pool.length}). Essaie un autre thème.` : "Aucune musique avec un extrait n'a été trouvée.");
    }
    Themes.noterJoue(theme.id);
    nouvellePartie();
  } catch (err) {
    if (ici !== chargementEnCours) return;
    afficherThemes();
    montrer("ecran-menu");
    toast("" + err.message);
  }
}

// Classe les morceaux du thème du plus écouté (0) au moins écouté (1), d'après le « rank » Deezer.
// On compare à l'intérieur du thème : un « petit » titre de pop reste plus connu qu'un gros titre de drain.
function calculerRarete(liste) {
  const r = new Map();
  const tries = [...liste].sort((a, b) => b.popularite - a.popularite);
  const pareil = !tries.length || tries[0].popularite === tries[tries.length - 1].popularite;
  tries.forEach((m, i) => r.set(m, pareil ? 0 : i / Math.max(1, tries.length - 1)));
  return r;
}

// ----- Morceaux déjà entendus (pour ne pas réentendre toujours les mêmes) -----
function dejaJoues() { try { return JSON.parse(localStorage.getItem(CLE_DEJA_JOUES)) || {}; } catch (e) { return {}; } }
function noterJoue(m) {
  const tout = dejaJoues();
  const liste = (tout[themeActuel.id] || []).filter((id) => id !== m.id);
  liste.push(m.id); // le plus récent à la fin
  tout[themeActuel.id] = liste.slice(-MAX_DEJA_JOUES);
  try { localStorage.setItem(CLE_DEJA_JOUES, JSON.stringify(tout)); } catch (e) { /* stockage plein : tant pis */ }
}

// Morceaux du niveau choisi (Hits / Mélangé / Pointu), en élargissant s'il n'y en a pas assez
function poolDuNiveau(n) {
  const [de, a] = NIVEAUX[reglages.niveau] || NIVEAUX.tout;
  const besoin = n + 3;
  for (let marge = 0; marge <= 1; marge += 0.1) {
    const l = pool.filter((m) => { const r = rarete.get(m) ?? 0.5; return r >= de - marge && r <= a + marge; });
    if (l.length >= besoin) return l;
  }
  return pool;
}

function choisirMorceaux(n) {
  // Ordre de préférence : jamais entendus (au hasard), puis ceux entendus il y a le plus longtemps
  const age = new Map((dejaJoues()[themeActuel.id] || []).map((id, i) => [id, i]));
  const candidats = melanger(poolDuNiveau(n))
    .map((m, i) => ({ m, cle: age.has(m.id) ? age.get(m.id) : -1, i }))
    .sort((x, y) => x.cle - y.cle || x.i - y.i)
    .map((x) => x.m);
  // On évite d'avoir deux fois le même artiste (sauf dans le thème « un artiste », évidemment)
  const choisis = [], artistes = new Set();
  for (const m of candidats) {
    if (choisis.length >= n) break;
    if (!themeActuel.parArtiste && artistes.has(m.artiste.toLowerCase())) continue;
    if (reglages.mode === "muet" && choisis.some((x) => x.pochette === m.pochette)) continue;
    choisis.push(m);
    artistes.add(m.artiste.toLowerCase());
  }
  // Pas assez d'artistes différents : on complète quand même
  for (const m of candidats) { if (choisis.length >= n) break; if (!choisis.includes(m)) choisis.push(m); }
  return melanger(choisis);
}

// 4 propositions, avec ou sans musique
const enQcm = () => partie.mode === "qcm" || partie.mode === "muet";

function nouvellePartie() {
  const nb = Math.min(reglages.manches, pool.length - 3);
  partie = {
    mode: reglages.mode,
    morceaux: choisirMorceaux(nb),
    i: -1, score: 0, serie: 0, meilleureSerie: 0, trouves: 0,
    creditsArtiste: 0, creditsTitre: 0, creditsQcm: 0,
    resultats: [], jokerDispo: true,
    ignores: new Set(), sautsConsecutifs: 0,
  };
  $("theme-nom").textContent = themeActuel.nom;
  $("score").textContent = "0 pts";
  const soiree = partie.mode === "soiree", muet = partie.mode === "muet";
  Son.rendreMuet(muet);
  $("scene").classList.toggle("muet", muet);
  for (const el of document.querySelectorAll(".pour-soiree")) el.classList.toggle("cache", !soiree);
  for (const el of document.querySelectorAll(".sans-soiree")) el.classList.toggle("cache", soiree);
  if (soiree) Soiree.commencer();
  $("btn-passer").textContent = soiree ? "Personne ne sait" : "Je passe";
  afficherCombo();
  $("zone-qcm").classList.toggle("cache", !enQcm());
  $("zone-clavier").classList.toggle("cache", partie.mode !== "clavier");
  $("btn-joker").textContent = enQcm() ? "50 / 50" : "Indice";
  montrer("ecran-partie");
  mancheSuivante();
}

// =====================================================================
//  Une manche
// =====================================================================
function mancheSuivante(sansDecompte = false) {
  Son.fondu();
  partie.i++;
  if (partie.i >= partie.morceaux.length) { manche.attente = setTimeout(finPartie, 300); return; }
  const m = partie.morceaux[partie.i];
  manche = {
    morceau: m, fini: false, debut: 0, duree: { qcm: DUREE_QCM, muet: DUREE_QCM, clavier: DUREE_CLAVIER, soiree: SOIREE.duree }[partie.mode],
    buzzeur: null, gagnant: null,
    artiste: false, titre: false, essais: 0, joker: false, minuteur: null, choix: null,
  };
  $("manche").textContent = `Manche ${partie.i + 1} / ${partie.morceaux.length}`;
  $("revelation").classList.add("cache");
  $("disque").classList.remove("revele");
  $("pochette").removeAttribute("src");
  $("fond-pochette").style.backgroundImage = "";
  $("minuteur-barre").style.transform = "scaleX(1)";
  $("minuteur-texte").textContent = "";
  $("essais").innerHTML = "";
  majCases();
  majJoker();
  $("btn-passer").disabled = true;
  $("disque").classList.remove("devine");
  if (partie.mode === "muet") Pochettes.charger(m).catch(() => {});
  else if (!sansDecompte) Son.precharger(m.extrait);
  if (partie.mode === "soiree") { preparerPropositions(m); Soiree.preparer(); }
  else if (enQcm()) preparerPropositions(m);
  else { $("saisie-reponse").value = ""; $("saisie-reponse").disabled = true; }
  if (sansDecompte) demarrerEcoute();
  else decompte(3);
}

function decompte(n) {
  const el = $("decompte");
  el.classList.remove("cache");
  el.textContent = n;
  el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop");
  Son.bruits.tic();
  if (n > 1) { manche.attente = setTimeout(() => decompte(n - 1), 700); return; }
  manche.attente = setTimeout(demarrerEcoute, 700);
}

async function demarrerEcoute() {
  const m = manche.morceau, ici = manche;
  $("decompte").classList.remove("cache");
  const muet = partie.mode === "muet";
  $("decompte").textContent = muet ? "" : "♪";
  $("minuteur-texte").textContent = "Chargement...";
  try {
    if (muet) ici.image = await Pochettes.charger(m); else await Son.jouer(m.extrait);
  } catch (e) {
    // Extrait vide, illisible, bloqué ou expiré (> 4 s) : on passe à une autre piste sans pénaliser le joueur
    if (ici !== manche || manche.fini) { Son.arreter(); return; }
    partie.ignores.add(m.id);
    const autre = melanger(pool).find((x) => x.extrait && !partie.ignores.has(x.id) && !partie.morceaux.includes(x));
    if (autre && partie.sautsConsecutifs < 5) {
      partie.sautsConsecutifs++;
      toast(muet ? "Pochette indisponible, morceau suivant…" : "Extrait indisponible, piste suivante…");
      partie.morceaux[partie.i] = autre;
      partie.i--;
      mancheSuivante(true);
      return;
    }
    if (partie.sautsConsecutifs >= 5) {
      Son.arreter();
      manche = null;
      montrer("ecran-menu");
      toast(muet ? "Impossible de charger les pochettes." : "Impossible de charger les extraits audio.");
      return;
    }
    toast(muet ? "Pochette introuvable, on passe." : "Extrait illisible, on passe.");
    partie.morceaux.splice(partie.i, 1);
    partie.i--;
    mancheSuivante(true);
    return;
  }
  if (ici !== manche || manche.fini) { Son.arreter(); return; }
  partie.sautsConsecutifs = 0;
  noterJoue(m);
  $("decompte").classList.add("cache");
  Son.bruits.go();
  manche.debut = performance.now();
  $("btn-passer").disabled = false;
  if (partie.mode === "soiree") Soiree.ouvrir();
  else if (enQcm()) $("propositions").querySelectorAll("button").forEach((b) => (b.disabled = false));
  else { $("saisie-reponse").disabled = false; $("saisie-reponse").focus(); }
  // Précharge la musique suivante en arrière-plan pendant la manche en cours
  const suivante = partie.morceaux[partie.i + 1];
  if (muet) { if (suivante) Pochettes.charger(suivante).catch(() => {}); }
  else if (suivante && suivante.extrait) setTimeout(() => { if (ici === manche && !manche.fini) Son.precharger(suivante.extrait); }, 1000);
  tic();
}

function tempsRestant() { return Math.max(0, manche.duree - (performance.now() - manche.debut) / 1000); }

function tic() {
  if (manche.fini) return;
  const r = tempsRestant();
  $("minuteur-barre").style.transform = `scaleX(${r / manche.duree})`;
  if (manche.image) Pochettes.dessiner(manche.image, 1 - r / manche.duree);
  $("minuteur-texte").textContent = Math.ceil(r) + " s";
  $("minuteur").classList.toggle("urgent", r < 5);
  if (r <= 0) { finManche(); return; }
  manche.minuteur = requestAnimationFrame(tic);
}

function multiplicateur() {
  for (const c of COMBOS) if (partie.serie >= c.serie) return c.mult;
  return 1;
}

function gagnerPoints(regle) {
  const bonusRarete = 1 + BONUS_RARETE * (rarete.get(manche.morceau) ?? 0);
  const p = Math.round((regle.base + regle.vitesse * (tempsRestant() / manche.duree)) * multiplicateur() * bonusRarete);
  partie.score += p;
  manche.points = (manche.points || 0) + p;
  $("score").textContent = `${partie.score} pts`;
  flotter(`+${p}`);
  return p;
}

// ----- Mode sans son : la pochette en gros carrés, de plus en plus fins -----
const Pochettes = (() => {
  const canvas = $("pixels"), g = canvas.getContext("2d"), petit = document.createElement("canvas"), p = petit.getContext("2d");
  const images = new Map();
  function charger(m) {
    if (!images.has(m.id)) images.set(m.id, new Promise((ok, ko) => {
      if (!m.pochette) { ko(new Error("pas de pochette")); return; }
      const i = new Image(), minuteur = setTimeout(() => ko(new Error("pochette trop longue à charger")), 6000);
      i.onload = () => { clearTimeout(minuteur); ok(i); };
      i.onerror = () => { clearTimeout(minuteur); images.delete(m.id); ko(new Error("pochette illisible")); };
      i.src = m.pochette;
    }));
    return images.get(m.id);
  }
  // avance : 0 au début de la manche, 1 à la fin
  function dessiner(image, avance) {
    const n = Math.round(PIXELS_DEBUT * Math.pow(PIXELS_FIN / PIXELS_DEBUT, avance));
    if (petit.width !== n || canvas.image !== image) {
      canvas.image = image;
      petit.width = petit.height = n;
      p.drawImage(image, 0, 0, n, n);
      g.imageSmoothingEnabled = false;
      g.drawImage(petit, 0, 0, canvas.width, canvas.height);
    }
    $("disque").classList.add("devine");
  }
  return { charger, dessiner };
})();

// ----- Mode 4 propositions -----
function preparerPropositions(m) {
  const parTitre = themeActuel.parArtiste, muet = partie.mode === "muet", pochettes = new Set([m.pochette]);
  const faux = [], vus = new Set([parTitre ? Reponses.nettoyer(m.titre) : m.artiste.toLowerCase()]);
  // Des leurres crédibles : à peu près aussi connus que la bonne réponse (sinon on devine le tube
  // juste en lisant les noms), avec un peu de hasard pour varier. Même album = encore plus piégeux.
  const r = rarete.get(m) ?? 0.5;
  const proximite = (x) => Math.abs((rarete.get(x) ?? 0.5) - r) + Math.random() * 0.3
    - (parTitre && x.album && x.album === m.album ? 0.1 : 0);
  const candidats = melanger(pool).map((x) => [x, proximite(x)]).sort((a, b) => a[1] - b[1]).map((a) => a[0]);
  for (const x of candidats) {
    if (faux.length >= 3) break;
    const cle = parTitre ? Reponses.nettoyer(x.titre) : x.artiste.toLowerCase();
    if (x === m || vus.has(cle)) continue;
    // Sans son, deux morceaux de la même pochette seraient impossibles à départager
    if (muet && pochettes.has(x.pochette)) continue;
    pochettes.add(x.pochette);
    vus.add(cle);
    faux.push(x);
  }
  const options = melanger([m, ...faux]);
  manche.options = options;
  $("propositions").innerHTML = options.map((o, i) => `<button data-i="${i}" disabled>
      <kbd>${i + 1}</kbd>
      <span><b>${echapper(Reponses.simplifierTitre(o.titre))}</b>${parTitre ? (muet && o.album ? `<small>${echapper(o.album)}</small>` : "") : `<small>${echapper(o.artiste)}</small>`}</span>
    </button>`).join("");
  $("propositions").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => repondreQcm(Number(b.dataset.i))));
}

function repondreQcm(i) {
  if (manche.fini || !manche.debut) return;
  if (partie.mode === "soiree") { Soiree.repondre(i); return; }
  const o = manche.options[i];
  manche.choix = o;
  if (o === manche.morceau) {
    partie.serie++;
    manche.titre = manche.artiste = true;
    gagnerPoints(POINTS_QCM);
    partie.creditsQcm += CREDITS_QCM;
  }
  finManche();
}

// ----- Mode clavier -----
$("form-reponse").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!manche || manche.fini || !manche.debut) {
    if (manche && manche.fini) mancheSuivante(); // Entrée sur la révélation = suivant
    return;
  }
  const saisie = $("saisie-reponse").value.trim();
  if (!saisie) return;
  $("saisie-reponse").value = "";
  manche.essais++;
  const r = Reponses.verifier(saisie, manche.morceau);
  const nouveau = [];
  // Thème « un artiste » : l'artiste est déjà connu, seul le titre compte
  if (r.artiste && !manche.artiste && !themeActuel.parArtiste) { manche.artiste = true; nouveau.push("artiste"); }
  if (r.titre && !manche.titre) { manche.titre = true; nouveau.push("titre"); }
  if (nouveau.length) {
    if (!manche.compteSerie) { partie.serie++; manche.compteSerie = true; }
    for (const quoi of nouveau) {
      gagnerPoints(POINTS_CLAVIER);
      if (quoi === "artiste") partie.creditsArtiste += CREDITS_CLAVIER;
      else partie.creditsTitre += CREDITS_CLAVIER;
    }
    Son.bruits.demi();
    majCases(nouveau);
    ajouterEssai(saisie, "bon");
    if (manche.titre && (manche.artiste || themeActuel.parArtiste)) finManche();
  } else {
    ajouterEssai(saisie, "faux");
    $("saisie-reponse").classList.remove("secoue"); void $("saisie-reponse").offsetWidth; $("saisie-reponse").classList.add("secoue");
  }
});

function ajouterEssai(texte, classe) {
  const s = document.createElement("span");
  s.className = "essai " + classe;
  s.textContent = texte;
  $("essais").prepend(s);
  while ($("essais").children.length > 6) $("essais").lastChild.remove();
}

function majCases(nouveau = []) {
  if (!manche) return;
  const m = manche.morceau;
  const parArtiste = themeActuel && themeActuel.parArtiste;
  const caseA = $("case-artiste"), caseT = $("case-titre");
  caseA.classList.toggle("cache", !!parArtiste);
  caseA.classList.toggle("ok", manche.artiste);
  caseT.classList.toggle("ok", manche.titre);
  caseA.querySelector("b").textContent = manche.artiste ? m.artiste : manche.joker ? Reponses.indice(m.artiste) : "?";
  caseT.querySelector("b").textContent = manche.titre ? Reponses.simplifierTitre(m.titre) : manche.joker ? Reponses.indice(m.titre) : "?";
  for (const q of nouveau) {
    const el = q === "artiste" ? caseA : caseT;
    el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop");
  }
}

// ----- Joker (une fois par partie) -----
function majJoker() {
  $("btn-joker").disabled = !partie.jokerDispo;
  $("btn-joker").classList.toggle("utilise", !partie.jokerDispo);
}
$("btn-joker").addEventListener("click", () => {
  if (!partie || !partie.jokerDispo || !manche || manche.fini || !manche.debut) return;
  partie.jokerDispo = false;
  manche.joker = true;
  majJoker();
  if (enQcm()) {
    // 50/50 : on enlève deux mauvaises réponses
    let enleves = 0;
    manche.options.forEach((o, i) => {
      if (o !== manche.morceau && enleves < 2) {
        const b = $("propositions").querySelector(`[data-i="${i}"]`);
        b.disabled = true; b.classList.add("barre");
        enleves++;
      }
    });
  } else {
    majCases();
    $("saisie-reponse").focus();
  }
});

$("btn-passer").addEventListener("click", () => { if (manche && !manche.fini && manche.debut) finManche(); });

// ----- Fin de manche : révélation -----
function finManche() {
  if (manche.fini) return;
  manche.fini = true;
  cancelAnimationFrame(manche.minuteur);
  $("btn-passer").disabled = true;
  $("minuteur").classList.remove("urgent");
  const m = manche.morceau;
  const parArtiste = themeActuel.parArtiste;
  const complet = manche.titre && (manche.artiste || parArtiste);
  const partiel = !complet && (manche.titre || manche.artiste);
  const trouve = partie.mode === "clavier" ? manche.titre : complet;
  if (trouve) partie.trouves++;
  if (!complet && !partiel) partie.serie = 0;
  else if (partiel) partie.serie = 0; // la série ne continue que si tout est trouvé
  partie.meilleureSerie = Math.max(partie.meilleureSerie, partie.serie);
  partie.resultats.push({ morceau: m, complet, partiel, points: manche.points || 0 });

  if (complet) Son.bruits.bon(); else if (!partiel) Son.bruits.faux();
  flash(complet ? "bon" : partiel ? "demi" : "faux");
  afficherCombo();

  // QCM : on colore les boutons
  if (partie.mode !== "clavier") {
    $("propositions").querySelectorAll("button").forEach((b) => {
      const o = manche.options[b.dataset.i];
      b.disabled = true;
      if (o === m) b.classList.add("juste");
      else if (o === manche.choix) b.classList.add("rate");
    });
  } else {
    $("saisie-reponse").disabled = true;
    // On montre la réponse dans les cases
    $("case-artiste").querySelector("b").textContent = m.artiste;
    $("case-titre").querySelector("b").textContent = Reponses.simplifierTitre(m.titre);
  }

  // La pochette apparaît sur le disque
  $("pochette").src = m.pochette;
  $("disque").classList.remove("devine");
  $("disque").classList.add("revele");
  $("fond-pochette").style.backgroundImage = `url("${m.pochette}")`;

  const verdicts = complet
    ? ["Bien joué !", "Exact !", "Trop fort !", partie.mode === "muet" ? "Bien vu !" : "Oreille absolue !", "Imbattable !"]
    : partiel ? ["Presque !", "À moitié !"]
    : manche.choix ? ["Raté !", "Eh non…", "Perdu !"] : ["Trop tard !", "Le temps est écoulé…", "Dommage !"];
  $("rev-verdict").textContent = verdicts[hasard(verdicts.length)];
  $("rev-verdict").className = complet ? "bon" : partiel ? "demi" : "faux";
  $("rev-titre").textContent = Reponses.simplifierTitre(m.titre);
  $("rev-artiste").textContent = m.artiste + (m.album && m.album !== m.titre ? ` · ${m.album}` : "");
  const rare = (rarete.get(m) ?? 0) >= 0.66;
  $("rev-points").textContent = (manche.points ? `+${manche.points} points` : "") + (rare ? `${manche.points ? " · " : ""}titre pointu` : "");
  $("rev-lien").href = m.lien;
  if (partie.mode === "soiree") Soiree.finDeManche();
  $("btn-suivant").textContent = partie.i + 1 >= partie.morceaux.length ? "Voir le résultat" : "Suivant ▶";
  $("revelation").classList.remove("cache");
  // En soirée, un buzz tardif (Espace, Entrée) ne doit pas faire sauter la révélation
  if (partie.mode !== "soiree") $("btn-suivant").focus();
}

$("btn-suivant").addEventListener("click", () => { if (manche && manche.fini && partie.i < partie.morceaux.length) mancheSuivante(); });

// Raccourcis : 1-4 pour répondre, Entrée/espace pour passer à la suite
addEventListener("keydown", (e) => {
  if ($("ecran-partie").classList.contains("cache") || !manche || $("dialogue-quitter").open) return;
  // (e.code : marche aussi sur les claviers français, où les chiffres demandent Maj)
  const chiffre = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
  if (partie.mode !== "clavier" && !manche.fini && chiffre) {
    const k = Number(chiffre[1]) - 1;
    const b = $("propositions").querySelector(`[data-i="${k}"]`);
    if (b && !b.disabled) repondreQcm(k);
  } else Soiree.touche(e);
});

function afficherCombo() {
  const el = $("combo");
  const mult = multiplicateur();
  if (partie.serie >= 2) {
    el.textContent = `${partie.serie} d'affilée${mult > 1 ? ` · points ×${mult}` : ""}`;
    el.classList.remove("cache", "pop"); void el.offsetWidth; el.classList.add("pop");
  } else el.classList.add("cache");
}

function flash(classe) {
  const el = $("flash");
  el.className = ""; void el.offsetWidth; el.className = classe;
}

function flotter(texte) {
  const s = document.createElement("div");
  s.className = "flotte";
  s.textContent = texte;
  $("scene").appendChild(s);
  setTimeout(() => s.remove(), 1200);
}

// =====================================================================
//  Fin de partie
// =====================================================================
function finPartie() {
  $("dialogue-quitter").close();
  Son.fondu();
  const n = partie.morceaux.length;
  if (!n) { montrer("ecran-menu"); return; }
  const soiree = partie.mode === "soiree";
  if (soiree) Soiree.fin(); else finSolo(n);
  $("fin-liste").innerHTML = partie.resultats.map((r) => `
    <a class="ligne-res ${r.complet ? "bon" : r.partiel ? "demi" : "faux"}" href="${echapper(r.morceau.lien)}" target="_blank" rel="noopener">
      <img src="${echapper(r.morceau.pochettePetite)}" alt="">
      <span><b>${echapper(Reponses.simplifierTitre(r.morceau.titre))}</b><small>${echapper(r.morceau.artiste)}</small></span>
      <em>${r.complet ? "✔" : r.partiel ? "½" : "✘"}${r.points ? ` +${r.points}` : ""}</em>
    </a>`).join("");
  Son.bruits.fin();
  montrer("ecran-fin");
}

// Jetons, défis et records d'une partie en solo
function finSolo(n) {
  const sansFaute = partie.resultats.every((r) => r.complet);
  const victoire = partie.trouves / n >= VICTOIRE_SI;
  const bonusParfait = !sansFaute ? 0 : n >= 10 ? BONUS_SANS_FAUTE : BONUS_SANS_FAUTE / 2;
  const credits = partie.creditsQcm + partie.creditsArtiste + partie.creditsTitre + bonusParfait;

  // Jetons, défis, statistiques de la Salle des jeux
  if (credits > 0) Plateforme.ajouterCredits(credits);
  if (partie.trouves) Plateforme.signaler("bt-trouve", partie.trouves);
  if (sansFaute && n >= 10) Plateforme.signaler("bt-sans-faute");
  Plateforme.enregistrerPartie(victoire);
  const cadeauBoite = recompenseBoite(victoire, sansFaute && n >= 10);
  majCredits(credits > 0);

  // Record du thème (même mode, même nombre de manches)
  const rec = records(), cle = cleRecord(themeActuel.id);
  const ancien = rec[cle] || 0;
  if (partie.score > ancien) { rec[cle] = partie.score; localStorage.setItem(CLE_RECORDS, JSON.stringify(rec)); }

  const ratio = partie.trouves / n;
  $("fin-titre").textContent = sansFaute ? "Sans-faute !" : ratio >= 0.8 ? (partie.mode === "muet" ? "Œil de lynx !" : "Oreille d'or !") : ratio >= VICTOIRE_SI ? "Bien joué !" : ratio >= 0.3 ? "Pas mal…" : (partie.mode === "muet" ? "Aïe…" : "Aïe, les oreilles…");
  $("fin-score").textContent = partie.score;
  $("fin-trouves").textContent = `${partie.trouves}/${n}`;
  $("fin-serie").textContent = partie.meilleureSerie;
  $("fin-record").textContent = partie.score > ancien
    ? (ancien ? `Nouveau record pour « ${themeActuel.nom} » ! (avant : ${ancien} pts)` : `Premier record pour « ${themeActuel.nom} » !`)
    : `Record pour « ${themeActuel.nom} » : ${ancien} pts`;
  $("fin-credits").textContent = credits > 0 ? `+${jetons(credits)}${sansFaute ? ` (dont ${bonusParfait} de bonus sans-faute)` : ""}` : "Aucun jeton cette fois.";
  if (cadeauBoite) $("fin-credits").textContent += " · " + cadeauBoite;
}

$("btn-rejouer").addEventListener("click", () => { Son.demarrerContexte(); nouvellePartie(); });

// Retour au menu : on coupe tout (compte à rebours, minuteur, musique, chargement)
function retourMenu() {
  chargementEnCours++;
  if (manche) { clearTimeout(manche.attente); cancelAnimationFrame(manche.minuteur); manche.fini = true; manche = null; }
  Son.arreter();
  $("fond-pochette").style.backgroundImage = "";
  $("minuteur").classList.remove("urgent");
  afficherThemes();
  montrer("ecran-menu");
}
$("btn-menu").addEventListener("click", retourMenu);
$("btn-annuler").addEventListener("click", retourMenu);
// Quitter en pleine partie : on demande d'abord
$("btn-quitter").addEventListener("click", () => $("dialogue-quitter").showModal());
$("quitter-non").addEventListener("click", () => $("dialogue-quitter").close());
$("quitter-oui").addEventListener("click", () => {
  $("dialogue-quitter").close();
  if (!$("ecran-partie").classList.contains("cache")) retourMenu();
});

// =====================================================================
//  Petits utilitaires
// =====================================================================
function toast(texte) {
  let t = $("toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; document.body.appendChild(t); }
  t.textContent = texte;
  t.classList.remove("visible"); void t.offsetWidth; t.classList.add("visible");
  clearTimeout(toast.minuteur);
  toast.minuteur = setTimeout(() => t.classList.remove("visible"), 4000);
}

$("volume").value = Son.volume;
$("volume").addEventListener("input", (e) => Son.regler(parseFloat(e.target.value)));

// ----- Démarrage -----
majCredits();
Themes.brancher();
afficherThemes();
Visu.demarrer();

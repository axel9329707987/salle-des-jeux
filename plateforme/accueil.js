// =====================================================================
//  ACCUEIL — onglets Jeux / Boutique / Coffres / Inventaire
// =====================================================================

const $ = (id) => document.getElementById(id);
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));

// ----- Icônes (dessinées dans index.html, réutilisées ici) -----
const ic = (nom, classe = "ic") => `<svg class="${classe}"><use href="#i-${nom}"/></svg>`;
const JETON = ic("jeton", "jeton-mini");
const prixObjet = (o) => (o.prix !== undefined ? o.prix : RARETES[o.rarete].prix);
const prixHTML = (n) => `<span class="prix">${JETON}${n}</span>`;
// Les coffres : thème CSS + couleur signature (rendus en 3D CSS)
const ICONES_COFFRES = {
  "coffre-bois": { icone: "coffre-bois", couleur: "#c08a4e" },
  "coffre-capitaine": { icone: "coffre-capitaine", couleur: "#F59E0B" },
  "coffre-noel": { icone: "coffre-noel", couleur: "#EF4444" },
};
function coffre3DHTML(c) {
  const id = ICONES_COFFRES[c.id] ? c.id : "coffre-bois";
  return `
    <div class="coffre-3d-scene" data-coffre="${id}" aria-hidden="true">
      <div class="coffre-3d">
        <div class="coffre-ombre"></div>
        <div class="coffre-base">
          <i class="face face-avant"><span class="bande g"></span><span class="bande d"></span></i>
          <i class="face face-arriere"></i>
          <i class="face face-gauche"><span class="renfort"></span></i>
          <i class="face face-droite"><span class="renfort"></span></i>
          <i class="face face-dessous"></i>
          <i class="face face-interieur"></i>
          <div class="coffre-lueur-fente"></div>
          <div class="coffre-serrure"><span class="coeur-serrure"></span></div>
        </div>
        <div class="coffre-couvercle-axe">
          <div class="coffre-couvercle">
            <i class="face lid-avant"><span class="bande g"></span><span class="bande d"></span></i>
            <i class="face lid-arriere"></i>
            <i class="face lid-gauche"></i>
            <i class="face lid-droite"></i>
            <i class="face lid-dessus"><span class="bande g"></span><span class="bande d"></span></i>
            <i class="face lid-dessous"></i>
          </div>
        </div>
      </div>
    </div>`;
}
function particulesHTML(nb = 26) {
  return Array.from({ length: nb }, (_, i) => {
    const angle = (-155 + (i / Math.max(1, nb - 1)) * 130) + (Math.random() * 14 - 7);
    const rad = (angle * Math.PI) / 180;
    const dist = 95 + Math.random() * 145;
    const tx = Math.round(Math.cos(rad) * dist);
    const ty = Math.round(Math.sin(rad) * dist - 20);
    const taille = (4 + Math.random() * 6).toFixed(1);
    const delai = (Math.random() * 0.14).toFixed(2);
    return `<i style="--tx:${tx}px;--ty:${ty}px;--taille:${taille}px;--delai:${delai}s"></i>`;
  }).join("");
}
// La couleur signature de chaque jeu (titres de la boutique et de l'inventaire)
const COULEURS_JEUX = {
  "Boum Island": "#10B981", "Blind Test": "#D946EF", "Lost Vegas": "#F59E0B",
  "Plein Ciel": "#06B6D4", "La Dernière Marée": "#EF4444", "Partout": "#e7e7ea",
};
const COULEURS_RARETE = {
  commun: "#94A3B8", rare: "#06B6D4", epique: "#D946EF", legendaire: "#F59E0B",
};
const couleurRarete = (r) => COULEURS_RARETE[r] || RARETES[r].couleur;
const jouerSonEquipement = () => {
  SonsUI.ton(520, 0.12, { type: "triangle", vol: 0.045 });
  note(660, 0.14);
  note(880, 0.22, 0.07);
};

// =====================================================================
//  SONS D'INTERFACE — tout est fabriqué par le code (Web Audio), aucun fichier.
//  Très discrets. Le bouton haut-parleur les coupe (retenu dans le navigateur).
// =====================================================================
const CLE_SONS = "sdj-sons-interface";
let audio = null;
const SonsUI = {
  muet: localStorage.getItem(CLE_SONS) === "0",
  _bruit: null,

  // L'AudioContext ne peut démarrer qu'après un geste du joueur
  contexte() {
    if (!audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audio = new AC();
    }
    if (audio.state === "suspended") audio.resume();
    return audio;
  },

  basculer() {
    this.muet = !this.muet;
    localStorage.setItem(CLE_SONS, this.muet ? "0" : "1");
    return this.muet;
  },

  // Un petit morceau de bruit blanc (réutilisé pour les clics)
  bruit(ctx) {
    if (!this._bruit) {
      const n = Math.floor(ctx.sampleRate * 0.25);
      this._bruit = ctx.createBuffer(1, n, ctx.sampleRate);
      const d = this._bruit.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    return this._bruit;
  },

  // Impulsion de bruit filtrée : la base des clics mécaniques
  impulsion({ freq = 800, q = 1, duree = 0.03, vol = 0.05, type = "bandpass", delai = 0 } = {}) {
    if (this.muet) return;
    const ctx = this.contexte(); if (!ctx) return;
    const t = ctx.currentTime + delai;
    const src = ctx.createBufferSource(); src.buffer = this.bruit(ctx);
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(t); src.stop(t + duree + 0.02);
  },

  ton(freq, duree, { delai = 0, type = "sine", vol = 0.05, glisse = null, attaque = 0.005 } = {}) {
    if (this.muet) return;
    const ctx = this.contexte(); if (!ctx) return;
    const t = ctx.currentTime + delai;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glisse) o.frequency.exponentialRampToValueAtTime(glisse, t + duree);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attaque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + duree + 0.05);
  },

  // Survol d'une carte de jeu : micro-clic grave, très doux
  survol() { this.impulsion({ freq: 380, q: 2.5, duree: 0.025, vol: 0.03, type: "lowpass" }); },
  // Clic sur un onglet / bouton : switch feutré (deux petites impulsions)
  clic() {
    this.impulsion({ freq: 1800, q: 1.2, duree: 0.018, vol: 0.05 });
    this.impulsion({ freq: 520, q: 1.5, duree: 0.04, vol: 0.05, type: "lowpass", delai: 0.012 });
  },
  // Lancement d'un jeu : accord grave + souffle ascendant
  lancer() {
    this.ton(110, 0.5, { vol: 0.05, type: "triangle" });
    this.ton(164.8, 0.5, { vol: 0.035, type: "triangle", delai: 0.02 });
    this.ton(220, 0.35, { vol: 0.03, glisse: 880, delai: 0.04 });
    this.impulsion({ freq: 900, q: 0.7, duree: 0.3, vol: 0.025, type: "highpass", delai: 0.03 });
  },
  // Gain / coffre : tintement de jetons métalliques
  tintement(nb = 3) {
    for (let i = 0; i < nb; i++) {
      const d = i * 0.075 + Math.random() * 0.02;
      const f = 2300 + Math.random() * 900;
      this.ton(f, 0.22, { delai: d, type: "sine", vol: 0.035 });
      this.ton(f * 1.51, 0.14, { delai: d, type: "sine", vol: 0.015 });
      this.impulsion({ freq: 5200, q: 3, duree: 0.02, vol: 0.03, delai: d });
    }
  },
};
// On réveille l'audio dès la première interaction (règle des navigateurs)
addEventListener("pointerdown", () => SonsUI.contexte(), { once: true });
addEventListener("keydown", () => SonsUI.contexte(), { once: true });

// ----- Petits sons de mélodie (ouverture de coffre, achats…) -----
function note(freq, duree, delai = 0, type = "triangle", vol = 0.2) {
  if (SonsUI.muet) return;
  const ctx = SonsUI.contexte(); if (!ctx) return;
  const t = ctx.currentTime + delai;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol * 0.6, t); // un peu plus doux que l'ancienne version
  g.gain.exponentialRampToValueAtTime(0.001, t + duree);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + duree + 0.05);
}
const SONS_RARETE = {
  commun:     [523],
  rare:       [523, 659],
  epique:     [523, 659, 784],
  legendaire: [523, 659, 784, 1047, 1319],
};

// Bouton haut-parleur
function majBoutonSon() {
  $("btn-son").innerHTML = ic(SonsUI.muet ? "muet" : "son");
  $("btn-son").classList.toggle("muet", SonsUI.muet);
  $("btn-son").title = SonsUI.muet ? "Activer les sons de l'interface" : "Couper les sons de l'interface";
}
$("btn-son").onclick = () => { SonsUI.basculer(); majBoutonSon(); SonsUI.clic(); };
majBoutonSon();

// Clic sur n'importe quel bouton ou onglet : le petit « switch »
document.addEventListener("click", (e) => {
  if (e.target.closest("button:not(:disabled):not(#btn-son)")) SonsUI.clic();
}, true);

// ----- Messages rapides -----
let minuteurToast = null;
function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("visible");
  clearTimeout(minuteurToast);
  minuteurToast = setTimeout(() => $("toast").classList.remove("visible"), 2200);
}

// ----- En-tête : carte de membre -----
function majEntete(anim = false) {
  $("nb-credits").textContent = Plateforme.credits().toLocaleString("fr-FR");
  $("titre-joueur").textContent = Plateforme.titre();
  majRang(); // rang du club (accueil-club.js)
  if (anim) {
    $("credits").classList.remove("bump"); void $("credits").offsetWidth; $("credits").classList.add("bump");
    SonsUI.tintement(2);
  }
  Plateforme.appliquerCosmetiques(); // (variables des skins : utilisées par les aperçus)
}

// ----- Onglets (dock) -----
function placerIndicateur() {
  const actif = document.querySelector(".onglet.actif"), ind = document.querySelector(".onglets .indicateur");
  if (!actif || !ind) return;
  ind.style.left = actif.offsetLeft + "px";
  ind.style.width = actif.offsetWidth + "px";
}
document.querySelectorAll(".onglet").forEach((bouton) => {
  bouton.onclick = () => {
    document.querySelectorAll(".onglet").forEach((b) => b.classList.remove("actif"));
    bouton.classList.add("actif");
    placerIndicateur();
    document.querySelectorAll(".page").forEach((p) => p.classList.add("cache"));
    $("page-" + bouton.dataset.page).classList.remove("cache");
    afficherTout();
  };
});
addEventListener("resize", placerIndicateur);
if (document.fonts) document.fonts.ready.then(placerIndicateur);
addEventListener("load", placerIndicateur); // les polices changent la largeur des onglets

// ----- Aperçus animés (avions / traînées / visualiseurs) -----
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
  // Boum Island d'abord (le plus de skins), "Partout" à la fin
  const ordre = ["Boum Island", "Blind Test", "Lost Vegas", "Plein Ciel", "La Dernière Marée", "Partout"];
  return [...groupes.entries()].sort((a, b) => ordre.indexOf(a[0]) - ordre.indexOf(b[0]));
}
const titreJeu = (jeu) => `<h2 class="titre-jeu" style="--c-jeu:${COULEURS_JEUX[jeu] || "#F59E0B"}">${jeu}</h2>`;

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
  carte.dataset.rarete = o.rarete;
  carte.style.setProperty("--couleur-rarete", couleurRarete(o.rarete));

  const apercu = document.createElement("div");
  apercu.className = "apercu apercu-" + o.emplacement;
  if (o.emplacement === "tromblon") apercu.innerHTML = SVG_TROMBLON;
  if (o.emplacement === "lanterne") apercu.innerHTML = '<div class="lanterne allumee"></div>'.repeat(4);
  if (o.emplacement === "titre") apercu.innerHTML = `<span class="titre-texte">« ${o.nom} »</span>`;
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
      ecoute.innerHTML = ic("ecouter");
      ecoute.title = "Écouter le moteur";
      ecoute.onclick = () => {
        AvionsCiel.ecouter(SonsUI.contexte(), o);
        ecoute.classList.add("joue");
        setTimeout(() => ecoute.classList.remove("joue"), 2600);
      };
      apercu.appendChild(ecoute);
    }
  }
  // Nouveaux skins : dessinés par plateforme/skins.js (le même dessin que dans le jeu)
  const toile = () => { const c = document.createElement("canvas"); apercu.appendChild(c); return c; };
  if (o.emplacement === "boum-teinture") Skins.apercuTeinture(toile(), o);
  if (o.emplacement === "boum-parachute") Skins.apercuParachute(apercu, o);
  if (o.emplacement === "boum-poele") Skins.apercuPoele(apercu, o);
  if (o.emplacement === "bt-visu") APERCUS.push(Skins.apercuVisu(toile(), o));
  if (o.emplacement === "vegas-dos") Skins.apercuDosCarte(toile(), o);
  if (o.emplacement === "vegas-tapis") Skins.apercuTapis(apercu, o);
  appliquerObjetSur(o, apercu); // couleurs de l'objet sur l'aperçu seulement

  carte.appendChild(apercu);
  carte.insertAdjacentHTML("beforeend", `
    <h4>${o.nom}</h4>
    <div class="rarete"><b>${RARETES[o.rarete].nom}</b> · ${EMPLACEMENTS[o.emplacement]}</div>`);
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
    tuile(s.creditsGagnes, "Jetons gagnés") + tuile(s.coffresOuverts, "Coffres ouverts");
}

// ----- Cartes de jeux : relief au survol, sons, lancement -----
document.querySelectorAll("a.jeu-carte").forEach((carte) => {
  carte.addEventListener("mousemove", (e) => {
    const r = carte.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    carte.style.transform = `perspective(1100px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg) translateY(-3px)`;
    carte.style.setProperty("--lx", `${(x + 0.5) * 100}%`);
    carte.style.setProperty("--ly", `${(y + 0.5) * 100}%`);
  });
  carte.addEventListener("mouseleave", () => { carte.style.transform = ""; });
  carte.addEventListener("mouseenter", () => SonsUI.survol());
  // JOUER : le petit accord, puis on part vers le jeu (clic normal seulement : Ctrl+clic ouvre un onglet)
  carte.addEventListener("click", (e) => {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    SonsUI.lancer();
    setTimeout(() => { location.href = carte.href; }, SonsUI.muet ? 0 : 240);
  });
});

// ----- Installer l'appli (voir plateforme/pwa.js) -----
function majBoutonInstaller() {
  $("btn-installer").classList.toggle("cache", !(window.PWA && PWA.peutInstaller()));
}
document.addEventListener("pwa-installable", majBoutonInstaller);
document.addEventListener("pwa-installee", () => { majBoutonInstaller(); toast("Appli installée ! Elle est sur ton écran d'accueil."); });
$("btn-installer").onclick = async () => {
  const r = await PWA.installer();
  if (r === "ios") $("fenetre-ios").classList.remove("cache");
  majBoutonInstaller();
};
$("btn-fermer-ios").onclick = () => $("fenetre-ios").classList.add("cache");
majBoutonInstaller();

// ----- Page BOUTIQUE -----
let filtreBoutique = "Tout";

function afficherBoutique() {
  const filtres = $("filtres-boutique");
  const zone = $("grille-boutique");
  const groupes = groupesParJeu().map(([jeu, emplacements]) => ({
    jeu,
    sections: emplacements
      .map((emplacement) => ({
        emplacement,
        enVente: CATALOGUE.filter((o) => o.emplacement === emplacement && !o.defaut && !o.evenement && prixObjet(o) !== null),
      }))
      .filter((s) => s.enVente.length),
  })).filter((g) => g.sections.length);

  if (filtreBoutique !== "Tout" && !groupes.some((g) => g.jeu === filtreBoutique)) filtreBoutique = "Tout";

  if (filtres) {
    filtres.innerHTML = "";
    const noms = ["Tout", ...groupes.map((g) => g.jeu)];
    for (const nom of noms) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filtre-boutique" + (filtreBoutique === nom ? " actif" : "");
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(filtreBoutique === nom));
      btn.style.setProperty("--c-filtre", COULEURS_JEUX[nom] || "#F59E0B");
      btn.innerHTML = `${nom !== "Tout" ? '<i aria-hidden="true"></i>' : ""}<span>${nom}</span>`;
      btn.onclick = () => { filtreBoutique = nom; afficherBoutique(); };
      filtres.appendChild(btn);
    }
  }

  zone.innerHTML = "";
  for (const { jeu, sections } of groupes) {
    if (filtreBoutique !== "Tout" && jeu !== filtreBoutique) continue;
    zone.insertAdjacentHTML("beforeend", titreJeu(jeu));
    for (const { emplacement, enVente } of sections) {
      zone.insertAdjacentHTML("beforeend", `<h3 class="emplacement"><span>${EMPLACEMENTS[emplacement]}</span></h3>`);
      const grille = document.createElement("div");
      grille.className = "grille-objets";
      zone.appendChild(grille);
      for (const o of enVente) ajouterCarteBoutique(grille, o);
    }
  }
}

function ajouterCarteBoutique(grille, o) {
  const carte = carteObjet(o);
  const prix = prixObjet(o);
  if (Plateforme.possede(o.id)) {
    carte.classList.add("possedee");
    carte.insertAdjacentHTML("beforeend", `<div class="badge-possede">${ic("check")}<span>Possédé</span></div>`);
  } else {
    const b = document.createElement("button");
    b.className = "action";
    b.innerHTML = `<span>Acheter</span>${prixHTML(prix)}`;
    b.disabled = Plateforme.credits() < prix;
    b.onclick = () => {
      const r = Plateforme.acheter(o.id);
      toast(r.message);
      if (r.ok) { note(784, 0.16); note(1047, 0.26, 0.09); }
      else SonsUI.ton(180, 0.16, { type: "sawtooth", vol: 0.03 });
      majEntete(r.ok);
      afficherBoutique();
    };
    carte.appendChild(b);
  }
  grille.appendChild(carte);
}

// ----- Page COFFRES -----
function afficherCoffres() {
  const grille = $("grille-coffres");
  grille.innerHTML = "";
  for (const c of Plateforme.coffresDisponibles()) {
    const div = document.createElement("div");
    div.className = "carte-coffre" + (c.evenement ? " coffre-evenement" : "");
    div.style.setProperty("--c", (ICONES_COFFRES[c.id] || ICONES_COFFRES["coffre-bois"]).couleur);
    const chances = Object.entries(c.chances).filter(([, p]) => p > 0);
    const jauge = chances
      .map(([r, p]) => `<span style="width:${p}%;background:${couleurRarete(r)}" title="${RARETES[r].nom} : ${p} %"></span>`)
      .join("");
    const legende = chances
      .map(([r, p]) => `<li style="--c-r:${couleurRarete(r)}"><i aria-hidden="true"></i><span>${RARETES[r].nom}</span><b>${p}%</b></li>`)
      .join("");
    div.innerHTML = `
      <div class="icone">${coffre3DHTML(c)}</div>
      <h3>${c.nom}</h3>
      <div class="coffre-chances">
        <div class="jauge-raretes" aria-hidden="true">${jauge}</div>
        <ul class="legende-raretes">${legende}</ul>
      </div>`;
    if (c.evenement) {
      const ev = EVENEMENTS[c.evenement];
      const objets = CATALOGUE.filter((o) => o.evenement === c.evenement);
      const possedes = objets.filter((o) => Plateforme.possede(o.id)).length;
      div.insertAdjacentHTML("afterbegin", `<div class="ruban-evenement">${ic("sapin")}<span>Objets limités · jusqu'au ${ev.finTexte}</span></div>`);
      div.insertAdjacentHTML("beforeend", `<p class="contenu-evenement">${objets.map((o) =>
        `<span style="color:${couleurRarete(o.rarete)}" class="${Plateforme.possede(o.id) ? "possede" : ""}">${o.nom}</span>`).join(" · ")}</p>
        <p class="contenu-evenement compteur-evenement">Collection événement · ${possedes}/${objets.length}</p>`);
    }
    const b = document.createElement("button");
    b.className = "action";
    b.innerHTML = `<span>Ouvrir</span>${prixHTML(c.prix)}`;
    b.disabled = Plateforme.credits() < c.prix;
    b.onclick = () => ouvrirCoffre(c);
    div.appendChild(b);
    grille.appendChild(div);
  }
}

async function ouvrirCoffre(coffre) {
  const r = Plateforme.ouvrirCoffre(coffre.id);
  if (!r.ok) { toast(r.message); return; }
  await animerCoffre(coffre, r);
}

// Animation d'ouverture (aussi utilisée pour le coffre offert au 7e jour du cadeau)
async function animerCoffre(coffre, r) {
  majEntete();

  const o = r.objet;
  const couleur = couleurRarete(o.rarete);
  const zone = $("ouverture-contenu");
  $("ouverture").classList.remove("cache");
  const couleurCoffre = (ICONES_COFFRES[coffre.id] || ICONES_COFFRES["coffre-bois"]).couleur;

  // 1) Secousse croissante + lueur qui s'échappe par la fente
  zone.innerHTML = `
    <div class="coffre-anim phase-secousse" style="--c-coffre:${couleurCoffre};--c-rarete:${couleur}">
      <div class="coffre-aura" aria-hidden="true"></div>
      <div class="coffre-faisceau" aria-hidden="true"></div>
      <div class="coffre-particules" aria-hidden="true">${particulesHTML(26)}</div>
      ${coffre3DHTML(coffre)}
      <span class="coffre-statut">Ouverture en cours…</span>
    </div>`;
  SonsUI.impulsion({ freq: 420, q: 1.5, duree: 0.12, vol: 0.04, type: "lowpass" });
  for (let i = 0; i < 6; i++) note(210 + i * 48, 0.08, i * 0.17, "square", 0.075);
  await attendre(1050);

  // 2) Ouverture du couvercle en 3D (rotateX(-115deg)) + faisceau & particules de rareté
  const anim = zone.querySelector(".coffre-anim");
  if (anim) {
    anim.classList.remove("phase-secousse");
    anim.classList.add("phase-ouverture");
    const statut = anim.querySelector(".coffre-statut");
    if (statut) statut.textContent = RARETES[o.rarete].nom + " !";
  }
  SonsUI.impulsion({ freq: 1200, q: 0.9, duree: 0.25, vol: 0.06, type: "bandpass" });
  SONS_RARETE[o.rarete].forEach((f, i) => note(f, 0.35, i * 0.09));
  await attendre(700);

  // 3) Révélation avec faisceau, particules et halo de rareté
  zone.innerHTML = "";
  const rev = document.createElement("div");
  rev.className = "revelation";
  rev.style.setProperty("--couleur-rarete", couleur);
  rev.innerHTML = `
    <div class="rayons"></div>
    <div class="faisceau-revelation" aria-hidden="true"></div>
    <div class="coffre-particules particules-revelation" aria-hidden="true">${particulesHTML(22)}</div>
    <div class="grosse-rarete">${RARETES[o.rarete].nom}</div>`;
  rev.appendChild(carteObjet(o));
  rev.insertAdjacentHTML("beforeend", r.doublon
    ? `<div class="note doublon">${ic("jeton", "jeton-mini")}<span>Doublon · remboursement</span><b>+${r.rembourse}</b></div>`
    : `<div class="note nouveau">${ic("check")}<span>Nouvel objet ajouté à l'inventaire</span></div>`);
  SonsUI.tintement(r.doublon ? 4 : 3);

  const boutons = document.createElement("div");
  boutons.className = "revelation-actions";
  if (!r.doublon) {
    const eq = document.createElement("button");
    eq.className = "action";
    eq.innerHTML = `${ic("check")}<span>Équiper</span>`;
    eq.onclick = () => {
      Plateforme.equiper(o.id);
      jouerSonEquipement();
      fermerOuverture();
      toast(`${o.nom} équipé !`);
    };
    boutons.appendChild(eq);
  }
  const fermer = document.createElement("button");
  fermer.className = r.doublon ? "action" : "action secondaire";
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
    const totalJeu = CATALOGUE.filter((o) => emplacements.includes(o.emplacement)).length;
    const possedesJeu = CATALOGUE.filter((o) => emplacements.includes(o.emplacement) && Plateforme.possede(o.id)).length;
    zone.insertAdjacentHTML("beforeend", `<h2 class="titre-jeu" style="--c-jeu:${COULEURS_JEUX[jeu] || "#F59E0B"}"><span>${jeu}</span><span class="compteur-jeu">${possedesJeu}/${totalJeu}</span></h2>`);
    for (const emplacement of emplacements) afficherEmplacementInventaire(zone, emplacement);
  }
}

function afficherEmplacementInventaire(zone, emplacement) {
  const objets = CATALOGUE.filter((o) => o.emplacement === emplacement && Plateforme.possede(o.id));
  const total = CATALOGUE.filter((o) => o.emplacement === emplacement).length;
  zone.insertAdjacentHTML("beforeend", `<h3 class="emplacement"><span>${EMPLACEMENTS[emplacement]}</span><span class="compteur-section">${objets.length}/${total}</span></h3>`);
  const grille = document.createElement("div");
  grille.className = "grille-objets";
  for (const o of objets) {
    const carte = carteObjet(o);
    if (Plateforme.equipe(emplacement).id === o.id) {
      carte.classList.add("equipee");
      carte.insertAdjacentHTML("beforeend", `<div class="equipe">${ic("check")}<span>Équipé</span></div>`);
    } else {
      const b = document.createElement("button");
      b.className = "action secondaire";
      b.textContent = "Équiper";
      b.onclick = () => {
        Plateforme.equiper(o.id);
        jouerSonEquipement();
        afficherTout();
      };
      carte.appendChild(b);
    }
    grille.appendChild(carte);
  }
  zone.appendChild(grille);
}

// ----- AUJOURD'HUI : cadeau quotidien + défis -----
function duree(ms) {
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
  if (h >= 24) return `${Math.floor(h / 24)} j ${h % 24} h`;
  return h ? `${h} h ${String(m).padStart(2, "0")}` : `${m} min`;
}

function afficherCadeau() {
  const e = Plateforme.etatCadeau();
  const noel = Plateforme.evenementActif() === "noel";
  let cases = "";
  for (let j = 1; j <= 7; j++) {
    const v = Plateforme.valeurCadeau(j);
    const fait = e.disponible ? j < e.jour : j <= e.jour;
    const classe = (fait ? " fait" : "") + (j === e.jour ? " aujourdhui" : "") + (v === "coffre" ? " gros" : "");
    cases += `<div class="case-cadeau${classe}">${fait ? ic("check", "ic coche") : ""}<small>Jour ${j}</small>${v === "coffre" ? ic("coffre") : ic("jeton", "jeton-mini")}<span>${v === "coffre" ? "Coffre" : v}</span></div>`;
  }
  const serie = e.disponible ? e.serie - 1 : e.serie;
  const minuit = new Date(Plateforme.maintenant()); minuit.setHours(24, 0, 0, 0);
  $("bloc-cadeau").innerHTML = `
    <div class="bloc-titre">
      <h2>${ic("cadeau")}Cadeau du jour</h2>
      ${noel ? `<span class="pastille-noel">${ic("sapin")}jetons ×2</span>` : ""}
      <span class="serie">${ic("flamme")}Série <b>${serie}</b> jour${serie > 1 ? "s" : ""}</span>
    </div>
    <div class="cases-cadeau">${cases}</div>
    <p class="aide-cadeau">${e.serieCassee ? "Ta série s'est arrêtée… elle repart du jour 1. " : ""}Reviens chaque jour : au 7e jour, un Coffre du Capitaine offert !</p>`;
  const b = document.createElement("button");
  b.className = "action" + (e.disponible ? " brille" : "");
  b.disabled = !e.disponible;
  b.textContent = e.disponible ? "Récupérer mon cadeau" : `Déjà récupéré · prochain dans ${duree(minuit - Plateforme.maintenant())}`;
  b.onclick = reclamerCadeau;
  $("bloc-cadeau").appendChild(b);
}

async function reclamerCadeau() {
  const r = Plateforme.reclamerCadeau();
  if (!r.ok) return;
  if (r.coffre) {
    await animerCoffre(COFFRES.find((c) => c.id === "coffre-capitaine"), r.coffre);
  } else {
    [659, 784, 1047].forEach((f, i) => note(f, 0.25, i * 0.1));
    toast(`+${jetons(r.credits)} ! Série de ${r.serie} jour${r.serie > 1 ? "s" : ""}`);
    majEntete(true);
  }
  afficherCadeau();
  afficherDefis();
  afficherProgramme();
}

function ligneDefi(x) {
  const pct = Math.round((x.p / x.but) * 100);
  const jouer = x.jeu && !x.fini ? `<a class="defi-jouer" href="jeux/${x.jeu}/index.html">Jouer${ic("fleche")}</a>` : "";
  return `<li class="defi${x.fini ? " fini" : ""}">
    <div class="defi-haut"><span>${ic(x.fini ? "check" : "rond")}${x.texte}</span><b>+${x.gain}${JETON}</b></div>
    <div class="defi-bas"><div class="defi-barre"><div style="width:${pct}%"></div></div><small>${x.p}/${x.but}</small>${jouer}</div>
  </li>`;
}

function afficherDefis() {
  const e = Plateforme.etatDefis();
  const nbFaits = e.jour.filter((x) => x.fini).length;
  $("bloc-defis").innerHTML = `
    <div class="bloc-titre"><h2>${ic("cible")}Défis du jour</h2><span class="reste">nouveaux dans ${duree(e.resteJour)}</span></div>
    <ul class="liste-defis">${e.jour.map(ligneDefi).join("")}</ul>
    <p class="bonus-defis${e.bonus ? " fini" : ""}">${ic("etoile")}${e.bonus ? "Bonus des défis du jour récupéré !" : `Fais les ${e.jour.length} défis (${nbFaits}/${e.jour.length}) : bonus <b>+${e.bonusGain}</b>`}</p>
    <div class="bloc-titre"><h2>${ic("calendrier")}Défis de la semaine</h2><span class="reste">nouveaux dans ${duree(e.resteSemaine)}</span></div>
    <ul class="liste-defis">${e.semaine.map(ligneDefi).join("")}</ul>
    <p class="aide-cadeau">Les jetons arrivent tout seuls dès qu'un défi est réussi.</p>`;
}

// ----- Événement saisonnier (bandeau + neige) -----
function afficherEvenement() {
  const id = Plateforme.evenementActif();
  document.body.classList.toggle("evenement-noel", id === "noel");
  const bandeau = $("bandeau-evenement");
  if (!id) { bandeau.classList.add("cache"); return; }
  const ev = EVENEMENTS[id];
  bandeau.classList.remove("cache");
  bandeau.innerHTML = `<b>${ic("sapin")}${ev.nom}</b><span>Coffre de Noël, 7 objets limités et cadeau du jour doublé · jusqu'au ${ev.finTexte}</span>`;
  bandeau.onclick = () => document.querySelector('.onglet[data-page="coffres"]').click();
}

function lancerNeige() {
  if (Plateforme.evenementActif() !== "noel") return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = $("neige"), ctx = c.getContext("2d");
  let flocons = [];
  const taille = () => {
    c.width = innerWidth; c.height = innerHeight;
    const n = Math.round(Math.min(70, innerWidth / 18));
    flocons = Array.from({ length: n }, () => ({ x: Math.random() * c.width, y: Math.random() * c.height, r: 0.8 + Math.random() * 2, v: 18 + Math.random() * 36, o: Math.random() * 6 }));
  };
  taille();
  addEventListener("resize", taille);
  let avant = performance.now();
  (function boucle(t) {
    const dt = Math.min(0.05, Math.max(0, t - avant) / 1000); avant = t;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    for (const f of flocons) {
      f.y += f.v * dt; f.x += Math.sin(t / 1000 + f.o) * 12 * dt;
      if (f.y > c.height + 5) { f.y = -5; f.x = Math.random() * c.width; }
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    }
    requestAnimationFrame(boucle);
  })(avant);
}

// ----- Tout redessiner -----
function afficherTout() {
  if (Club.verifier()) Plateforme.sauver(); // ex. un succès de collection
  afficherClub();
  majEntete();
  afficherEvenement();
  afficherCadeau();
  afficherDefis();
  afficherProgramme();
  afficherStats();
  afficherBoutique();
  afficherCoffres();
  afficherInventaire();
  placerIndicateur();
}

$("btn-reset").onclick = () => {
  if (confirm("Effacer tes jetons et tous tes objets ? C'est définitif.")) {
    Plateforme.reinitialiser();
    afficherTout();
    toast("Progression remise à zéro.");
  }
};

// ----- Fenêtre Sauvegarde -----
$("btn-sauvegarde").onclick = async () => {
  $("mon-code").value = await Sauvegarde.exporter();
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

$("btn-importer").onclick = async () => {
  const code = $("code-a-importer").value;
  if (!code.trim()) { toast("Colle d'abord ton code."); return; }
  if (!confirm("Remplacer ta progression actuelle par celle de ce code ?")) return;
  const r = await Sauvegarde.importer(code);
  toast(r.message);
  if (r.ok) {
    $("fenetre-sauvegarde").classList.add("cache");
    note(784, 0.2); note(1047, 0.3, 0.1);
    afficherTout();
  }
};

// Si on revient sur l'accueil (bouton "précédent"), on recharge les jetons à jour
window.addEventListener("pageshow", () => afficherTout());
// Un jeu ouvert dans un autre onglet vient d'enregistrer : on met l'accueil à jour
window.addEventListener("storage", (e) => { if (e.key === CLE_SAUVEGARDE || e.key === "plein-ciel-vol-du-jour" || e.key === null) afficherTout(); });
// La page reste ouverte après minuit : nouveau programme au retour
document.addEventListener("visibilitychange", () => { if (!document.hidden) afficherTout(); });

afficherTout();
lancerNeige();

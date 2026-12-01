// =====================================================================
//  OUTILS — petites fonctions utilisées partout dans Lost Vegas
// =====================================================================

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
const hasard = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min; // entier entre min et max
const choisir = (tableau) => tableau[Math.floor(Math.random() * tableau.length)];
const dollars = (n) => `${Math.round(n).toLocaleString("fr-FR")} $`;

function melanger(t) {
  for (let i = t.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [t[i], t[j]] = [t[j], t[i]];
  }
  return t;
}

// Petit message en bas à droite
function toast(message, type = "") {
  const t = document.createElement("div");
  t.className = "toast " + type;
  t.textContent = message;
  $("#toasts").appendChild(t);
  setTimeout(() => { t.style.transition = "opacity 0.4s"; t.style.opacity = "0"; }, 3600);
  setTimeout(() => t.remove(), 4100);
}

// Fenêtre au milieu de l'écran. boutons = [{ texte, classe, action }]
function fenetre(titre, html, boutons = [{ texte: "OK" }]) {
  const c = $("#fenetre-contenu");
  c.innerHTML = `<h2>${titre}</h2><div>${html}</div><div class="actions"></div>`;
  const zone = c.querySelector(".actions");
  for (const b of boutons) {
    const el = document.createElement("button");
    el.className = "btn " + (b.classe || "");
    el.textContent = b.texte;
    el.onclick = () => { fermerFenetre(); if (b.action) b.action(); };
    zone.appendChild(el);
  }
  $("#fenetre").classList.remove("cache");
}
function fermerFenetre() { $("#fenetre").classList.add("cache"); }

// Rejoue une animation CSS
function rejouer(el, classe) {
  el.classList.remove(classe);
  void el.offsetWidth;
  el.classList.add(classe);
}

// Fait parler un personnage : bulle au-dessus de son portrait
// cote = "" (à droite), "gauche" ou "dessous"
function parler(conteneur, texte, cote = "", duree = 3800) {
  if (!conteneur) return;
  conteneur.querySelectorAll(".bulle").forEach((b) => b.remove());
  const b = document.createElement("div");
  b.className = "bulle " + cote;
  b.textContent = texte;
  conteneur.appendChild(b);
  rejouer(conteneur, "parle");
  reagirPerso(conteneur, "parle", Math.min(duree, 900 + texte.length * 45)); // la bouche bouge le temps de la phrase
  clearTimeout(conteneur._minuteur);
  conteneur._minuteur = setTimeout(() => b.remove(), duree);
}

// Un personnage pète : petit nuage + bruit
function peter(conteneur) {
  if (!conteneur) return;
  const n = document.createElement("div");
  n.className = "nuage-pet";
  n.textContent = "💨";
  conteneur.appendChild(n);
  setTimeout(() => n.remove(), 1700);
  rejouer(conteneur, "secoue");
  reagirPerso(conteneur, "pet");
  Son.prout();
}

// Fait réagir un personnage 3D (voir persos3d.js) : "joie", "rage", "triste", "choc", "distribue", "lance", "bisou", "pet", "parle"
function reagirPerso(conteneur, type, duree) {
  if (!conteneur || typeof Persos3D === "undefined") return;
  if (type === "parle") Persos3D.parle(conteneur, duree);
  else Persos3D.reagir(conteneur, type);
}

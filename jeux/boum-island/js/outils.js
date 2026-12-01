// =====================================================================
//  OUTILS — petites fonctions utiles partout
// =====================================================================

const $ = (s) => document.querySelector(s);
const limiter = (v, a, b) => Math.max(a, Math.min(b, v));
const hasard = (a, b) => a + Math.random() * (b - a);
const entier = (a, b) => Math.floor(hasard(a, b + 1));
const choisir = (t) => t[Math.floor(Math.random() * t.length)];
const distance = (ax, az, bx, bz) => Math.hypot(bx - ax, bz - az);
const angleVers = (ax, az, bx, bz) => Math.atan2(bz - az, bx - ax);
// Ramène un angle entre -π et π (pour comparer deux directions)
const angleNormal = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function tirerRarete(bonusChance = 0) {
  // bonusChance > 0 → les objets rares sortent plus souvent (dans les maisons)
  const poids = RARETES_ARMES.map((r, i) => r.chance * (i === 0 ? 1 : 1 + bonusChance));
  let x = Math.random() * poids.reduce((s, p) => s + p, 0);
  for (let i = 0; i < RARETES_ARMES.length; i++) { if ((x -= poids[i]) < 0) return i; }
  return 0;
}

// Fil des éliminations (en haut à droite)
function annonceKill(texte, moi = false) {
  const el = document.createElement("div");
  el.className = "kill" + (moi ? " moi" : "");
  el.innerHTML = texte;
  const fil = $("#killfeed");
  fil.prepend(el);
  while (fil.children.length > 4) fil.lastChild.remove(); // pas plus de 4 lignes à l'écran
  setTimeout(() => el.classList.add("part"), 5000);
  setTimeout(() => el.remove(), 5600);
}

// Gros message au milieu de l'écran
function bandeau(texte, sousTexte = "", duree = 2600) {
  const b = $("#bandeau");
  b.innerHTML = `<div>${texte}</div>${sousTexte ? `<small>${sousTexte}</small>` : ""}`;
  b.classList.remove("visible"); void b.offsetWidth; b.classList.add("visible");
  clearTimeout(b._t);
  b._t = setTimeout(() => b.classList.remove("visible"), duree);
}

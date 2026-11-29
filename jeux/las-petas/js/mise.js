// =====================================================================
//  MISE — les jetons et la zone de mise (partagée par les jeux du casino)
// =====================================================================

const JETONS = [
  { v: 10, c: "#1e88e5" }, { v: 50, c: "#e53935" }, { v: 100, c: "#222" }, { v: 500, c: "#8e24aa" },
  { v: 1000, c: "#f9a825" }, { v: 5000, c: "#00897b" }, { v: 25000, c: "#ff6d00" }, { v: 100000, c: "#c2185b" },
];
const texteJeton = (v) => (v >= 1000 ? `${v / 1000}k` : String(v));

function jetonHTML(j, extra = "") {
  return `<button class="jeton ${extra}" style="--jc:${j.c}" data-v="${j.v}">${texteJeton(j.v)}</button>`;
}

// Zone de mise "classique" (blackjack) : on empile des jetons, on peut aussi miser un bien
function creerMise(conteneur, { min = 10, surChangement = () => {}, biens = true } = {}) {
  const m = {
    cash: 0,
    bien: null, // id d'une maison/voiture mise en jeu
    bloque: false,
    total() { return this.cash + (this.bien ? BIENS[this.bien].prix : 0); },
    valide() { return this.total() >= min && this.cash <= Etat.argent(); },
    vider() { this.cash = 0; this.bien = null; dessiner(); },
    bloquer(b) { this.bloque = b; dessiner(); },
  };

  function dessiner() {
    const argent = Etat.argent();
    conteneur.innerHTML = `
      <div class="mise-ligne"><span class="mise-affichage">Mise : ${dollars(m.total())}</span>
        ${m.bien ? `<span class="badge-propriete">${BIENS[m.bien].emoji} ${BIENS[m.bien].nom} en jeu <a href="#" data-retirer>✕</a></span>` : ""}</div>
      <div class="jetons">${JETONS.map((j) => jetonHTML(j)).join("")}</div>
      <div class="mise-ligne">
        <button class="btn sombre petit" data-effacer>Effacer</button>
        <button class="btn sombre petit" data-tapis>Tapis (tout le cash)</button>
        ${biens ? `<button class="btn rouge petit" data-bien>🏠 Miser un bien</button>` : ""}
      </div>`;
    conteneur.querySelectorAll(".jeton").forEach((b) => {
      const v = +b.dataset.v;
      b.disabled = m.bloque || m.cash + v > argent;
      b.onclick = () => { m.cash += v; Son.jeton(); dessiner(); surChangement(); };
    });
    conteneur.querySelectorAll("button:not(.jeton)").forEach((b) => (b.disabled = m.bloque));
    const q = (s) => conteneur.querySelector(s);
    q("[data-effacer]").onclick = () => { m.vider(); surChangement(); };
    q("[data-tapis]").onclick = () => { m.cash = argent; Son.jeton(); dessiner(); surChangement(); };
    if (q("[data-retirer]")) q("[data-retirer]").onclick = (e) => { e.preventDefault(); if (!m.bloque) { m.bien = null; dessiner(); surChangement(); } };
    if (q("[data-bien]")) {
      q("[data-bien]").disabled = m.bloque || Etat.biens().length === 0;
      q("[data-bien]").onclick = () => choisirBien((id) => { m.bien = id; dessiner(); surChangement(); });
    }
    conteneur.style.opacity = m.bloque ? 0.5 : 1;
  }
  m.redessiner = dessiner;
  dessiner();
  return m;
}

// Fenêtre pour choisir quel bien mettre en jeu
function choisirBien(surChoix) {
  const biens = Etat.biens();
  if (!biens.length) { toast("Tu n'as rien à miser. Même pas une Twingo.", "mauvais"); return; }
  const html = `<p>Si tu perds, Gérard garde les clés. Si tu gagnes, tu touches la valeur du bien en cash <strong>et</strong> tu le gardes.</p>
    <div class="choix-liste">${biens.map((id) => `<button class="btn sombre" data-id="${id}">${BIENS[id].emoji} ${BIENS[id].nom} — ${dollars(BIENS[id].prix)}</button>`).join("")}</div>`;
  fenetre("🏠 Miser un bien", html, [{ texte: "Annuler", classe: "sombre" }]);
  $$("#fenetre-contenu [data-id]").forEach((b) => (b.onclick = () => { fermerFenetre(); surChoix(b.dataset.id); }));
}

// Simple sélecteur de jeton (roulette) : on choisit la valeur, puis on clique sur les cases
function creerSelecteurJetons(conteneur, surChoix, initial = 10) {
  let choisi = initial;
  function dessiner() {
    conteneur.innerHTML = JETONS.map((j) => jetonHTML(j, j.v === choisi ? "choisi" : "")).join("");
    conteneur.querySelectorAll(".jeton").forEach((b) => (b.onclick = () => { choisi = +b.dataset.v; Son.jeton(); dessiner(); surChoix(choisi); }));
  }
  dessiner();
  return { valeur: () => choisi };
}

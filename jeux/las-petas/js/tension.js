// =====================================================================
//  TENSION — la mise en scène des gros paris
//  Niveau 0 = petite mise (le jeu va vite), 1 = gros pari, 2 = pari de fou.
//  Le niveau dépend de la part de ton argent que tu risques.
// =====================================================================

const TENSION_REGLAGES = {
  seuils: [0.25, 0.6],        // part du cash à risquer pour passer au niveau 1, puis 2
  miseMini: 50,               // en dessous, jamais de mise en scène
  vitesse: [0.6, 1.25, 1.7],  // les pauses sont multipliées par ça selon le niveau
  battement: [0, 900, 620],   // temps entre deux battements de cœur (ms)
};

const Tension = {
  niveau: 0,
  ecran: null,
  minuteur: null,

  // Quelle part de ton argent est en jeu ? (avant = ton cash avant de miser)
  calculer(mise, avant, bien = false) {
    if (bien) return 2; // miser sa maison, c'est toujours un pari de fou
    if (mise < TENSION_REGLAGES.miseMini || avant <= 0) return 0;
    const part = mise / avant;
    return part >= TENSION_REGLAGES.seuils[1] ? 2 : part >= TENSION_REGLAGES.seuils[0] ? 1 : 0;
  },

  // Allume l'ambiance sur un écran (ex. "#ecran-blackjack")
  regler(ecran, niveau) {
    if (ecran === this.ecran && niveau === this.niveau) return;
    this.arreter();
    this.ecran = ecran;
    this.niveau = niveau;
    if (!niveau) return;
    $(ecran).classList.add("tension-" + niveau);
    const battre = () => { if ($(ecran).classList.contains("actif") && !document.hidden) Son.coeur(niveau); };
    battre();
    this.minuteur = setInterval(battre, TENSION_REGLAGES.battement[niveau]);
  },

  arreter() {
    clearInterval(this.minuteur);
    if (this.ecran) $(this.ecran).classList.remove("tension-1", "tension-2");
    this.niveau = 0;
    this.ecran = null;
  },

  // Une pause : courte pour une petite mise, longue pour une grosse
  pause(ms) { return attendre(ms * TENSION_REGLAGES.vitesse[this.niveau]); },
  // Une pause qui n'existe QUE pour les gros paris
  suspense(ms) { return this.niveau ? attendre(ms * this.niveau) : Promise.resolve(); },

  // La fin d'un gros pari : pluie de billets (gagné) ou écran qui tremble (perdu)
  final(ecran, niveau, gagne) {
    this.arreter();
    const zone = $(ecran);
    if (!niveau || !zone.classList.contains("actif")) return;
    rejouer(zone, gagne ? "gros-gagne" : "gros-perdu");
    setTimeout(() => zone.classList.remove("gros-gagne", "gros-perdu"), 900);
    if (!gagne) { Son.boum(); return; }
    for (let i = 0; i < niveau * 18; i++) {
      const b = document.createElement("div");
      b.className = "billet-qui-tombe";
      b.textContent = choisir(["💵", "💵", "💰", "🪙"]);
      b.style.left = `${hasard(0, 97)}vw`;
      b.style.animationDelay = `${Math.random() * 0.8}s`;
      document.body.appendChild(b);
      setTimeout(() => b.remove(), 3200);
    }
  },
};

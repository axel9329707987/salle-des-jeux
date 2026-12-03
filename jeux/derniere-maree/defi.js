// =====================================================================
//  DÉFI PAR LIEN — un ami joue exactement la même partie que toi
//  Le lien contient : la graine (charges, objets, pile ou face), ton score, l'essai, ton pseudo.
// =====================================================================

const CLE_DEFIS_MAREE = "derniere-maree-defis"; // graine → { score, essais }
const NB_DEFIS_GARDES = 60;

// Le score d'une partie
const SCORE = {
  maree: 1000,        // par marée gagnée
  lanterne: 100,      // par lanterne qui te reste à la fin d'une marée gagnée
  rapidite: 200,      // bonus d'une marée gagnée…
  parTir: 10,         // …moins ceci à chaque fois que tu tires
  lanternePrise: 50,  // marée perdue : par lanterne enlevée au Capitaine
};

const Defi = {
  recu: null, // le défi du lien ouvert : { graine, score, marees, essai, nom }

  nouvelleGraine() { return Math.random().toString(36).slice(2, 10).padEnd(8, "0"); },
  fmt(n) { return n.toLocaleString("fr-FR"); },

  scoreMaree(s, gagnee) {
    if (!gagnee) return (s.pvMax - s.pv.capitaine) * SCORE.lanternePrise;
    return SCORE.maree + s.pv.joueur * SCORE.lanterne + Math.max(0, SCORE.rapidite - s.tirs * SCORE.parTir);
  },

  // ----- Les défis déjà joués (ou envoyés) sur cet appareil -----
  joues() {
    try {
      const d = JSON.parse(localStorage.getItem(CLE_DEFIS_MAREE));
      return d && typeof d === "object" && !Array.isArray(d) ? d : {};
    } catch (e) { return {}; }
  },
  deja(graine) { const d = this.joues(); return Object.hasOwn(d, graine) ? d[graine] : null; },
  noter(graine, score, essais) {
    const d = this.joues();
    const meilleur = Math.max(score, Object.hasOwn(d, graine) ? d[graine].score : 0);
    delete d[graine]; // pour le remettre à la fin (le plus récent)
    d[graine] = { score: meilleur, essais };
    try { localStorage.setItem(CLE_DEFIS_MAREE, JSON.stringify(Object.fromEntries(Object.entries(d).slice(-NB_DEFIS_GARDES)))); } catch (e) { /* stockage bloqué */ }
  },

  // ----- Lire le lien -----
  ouvrirLien() {
    const m = Liens.lire();
    if (m === null) return;
    const d = m && this.verifier(m);
    if (!d) {
      Liens.effacer();
      $("defi-erreur").classList.remove("cache");
      return;
    }
    this.recu = d;
    this.montrer();
  },
  verifier([version, graine, score, marees, essai, nom]) {
    score = Number(score); marees = Number(marees); essai = Number(essai);
    const entier = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
    if (version !== "1" || !/^[a-z0-9]{8}$/.test(graine) || !entier(score, 9999) || !entier(marees, MAREES.length) || !entier(essai, 99)) return null;
    return { graine, score, marees, essai: Math.max(1, essai), nom: Liens.nettoyer(nom || "") || "Ton ami" };
  },
  resume(d) {
    return `${d.marees} marée${d.marees > 1 ? "s" : ""} gagnée${d.marees > 1 ? "s" : ""} sur ${MAREES.length}${d.essai > 1 ? ` · ${d.essai}e essai` : ""}`;
  },
  montrer() {
    const d = this.recu, mien = this.deja(d.graine);
    const ecart = mien ? mien.score - d.score : 0;
    $("defi-titre").textContent = `${d.nom} te défie`;
    $("defi-score").textContent = `${this.fmt(d.score)} points`;
    $("defi-details").textContent = this.resume(d);
    $("defi-mien").textContent = !mien ? "Les mêmes charges et les mêmes objets. Seul ton premier essai rapporte des jetons."
      : ecart > 0 ? `Ton score : ${this.fmt(mien.score)}. Tu as ${this.fmt(ecart)} points d'avance.`
      : ecart < 0 ? `Ton score : ${this.fmt(mien.score)}. Il te manque ${this.fmt(-ecart)} points.`
      : `Égalité à ${this.fmt(mien.score)} points.`;
    $("btn-defi-jouer").textContent = mien ? "Réessayer" : "Relever le défi";
    $("ecran-titre").classList.add("cache");
    $("ecran-fin").classList.add("cache");
    $("ecran-defi").classList.remove("cache");
  },

  // Prépare une partie : libre, ou celle du lien reçu
  preparer(defi) {
    if (!defi) return { graine: this.nouvelleGraine(), rival: null, essai: 1, compte: true };
    const r = this.recu, deja = this.deja(r.graine);
    const essai = (deja ? deja.essais : 0) + 1;
    this.noter(r.graine, 0, essai); // dès le départ : recharger la page compte comme un essai
    Liens.effacer();
    return { graine: r.graine, rival: r, essai, compte: !deja };
  },

  // ----- Fin de partie -----
  finir() {
    const r = S.rival;
    if (r) {
      this.noter(S.graine, S.score, S.essai);
      if (S.compte && S.score > r.score) Plateforme.signaler("defi-gagne");
      const ecart = S.score - r.score;
      $("fin-defi").textContent = ecart > 0 ? `Défi gagné : tu bats ${r.nom} de ${this.fmt(ecart)} points.`
        : ecart < 0 ? `Défi perdu : ${r.nom} a ${this.fmt(-ecart)} points de plus.`
        : `Égalité avec ${r.nom}.`;
    }
    $("fin-defi").classList.toggle("cache", !r);
    $("fin-score").textContent = `${this.fmt(S.score)} points`;
    $("btn-reessayer").classList.toggle("cache", !r);
    $("envoi-defi").classList.toggle("cache", !S.score);
    const b = $("btn-defier");
    b.dataset.texte = b.textContent = r ? "Renvoyer le défi" : "Défier un ami";
  },

  async envoyer(bouton) {
    const nom = Liens.nettoyer($("defi-pseudo").value);
    Liens.garderPseudo(nom);
    const lien = Liens.creer([1, S.graine, S.score, S.maree, S.essai, nom]);
    const r = await Liens.partager(`${nom || "Un voyageur"} a fait ${this.fmt(S.score)} points dans La Dernière Marée. Même partie : fais mieux.`, lien);
    if (r === "annule") return;
    // Son propre défi compte comme déjà joué : le rouvrir ne rapporte rien
    if (!S.rival && r !== "echec") this.noter(S.graine, S.score, 1);
    bouton.textContent = { partage: "Envoyé", copie: "Lien copié", echec: "Copie impossible" }[r];
    clearTimeout(this.minuteur);
    this.minuteur = setTimeout(() => { bouton.textContent = bouton.dataset.texte; }, 2000);
  },
};

const lancerDefi = () => {
  Son.init();
  $("ecran-defi").classList.add("cache");
  $("ecran-fin").classList.add("cache");
  nouvellePartie(true);
};
$("btn-defi-jouer").onclick = lancerDefi;
$("btn-reessayer").onclick = lancerDefi;
$("btn-defi-plus-tard").onclick = () => {
  Liens.effacer();
  $("ecran-defi").classList.add("cache");
  $("ecran-titre").classList.remove("cache");
};
$("btn-defier").onclick = () => Defi.envoyer($("btn-defier"));
$("defi-pseudo").value = Liens.pseudo();
// Un lien ouvert pendant une partie : on recharge pour arrêter proprement la partie en cours
addEventListener("hashchange", () => { if (Liens.lire() !== null) location.reload(); });
Defi.ouvrirLien();

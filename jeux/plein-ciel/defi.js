// =====================================================================
//  DÉFI PAR LIEN — un ami rejoue exactement ton vol d'Ascension
//  Le lien contient : la graine, l'altitude, les bonnes réponses, l'essai, le pseudo
//  et les questions que tu as eues. Après elles, la graine choisit la suite (même suite pour tous).
// =====================================================================

const CLE_DEFIS = "plein-ciel-defis"; // graine → { alt, essais }
const NB_DEFIS_GARDES = 60;

// Numéro d'une question : dépend de son texte, donc ajouter des questions ne casse pas les liens
function numeroQuestion(q) {
  let h = 2166136261;
  for (const c of q) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  return h.toString(36).padStart(7, "0");
}
const QUESTION_PAR_NUMERO = new Map(QUESTIONS.flat().map((x) => [numeroQuestion(x.q), x]));

const Defi = {
  recu: null,    // le défi du lien ouvert : { graine, alt, nb, essai, nom, ids }
  suite: null,   // les questions d'après, une liste par niveau

  nouvelleGraine() { return Math.random().toString(36).slice(2, 10).padEnd(8, "0"); },

  // ----- Les défis déjà joués (ou envoyés) sur cet appareil -----
  joues() { const d = lireStockage(CLE_DEFIS, {}); return d && typeof d === "object" && !Array.isArray(d) ? d : {}; },
  deja(graine) { return Object.hasOwn(this.joues(), graine) ? this.joues()[graine] : null; },
  noter(graine, alt, essais) {
    const d = this.joues();
    const meilleur = Math.max(alt, Object.hasOwn(d, graine) ? d[graine].alt : 0);
    delete d[graine]; // pour le remettre à la fin (le plus récent)
    d[graine] = { alt: meilleur, essais };
    ecrireStockage(CLE_DEFIS, Object.fromEntries(Object.entries(d).slice(-NB_DEFIS_GARDES)));
  },

  // ----- Lire le lien -----
  ouvrirLien() {
    const m = Liens.lire();
    if (m === null) return;
    const d = m && this.verifier(m);
    if (!d) {
      Liens.effacer();
      radio("Ce lien de défi est incomplet. Demande à ton ami de le renvoyer.");
      $("defi-erreur").classList.remove("cache");
      return;
    }
    if (MODE === "ascension") { Ascension.quitter(); nouvellePartie(); } // un vol était en cours
    this.recu = d;
    this.montrer();
  },

  verifier([version, graine, alt, nb, essai, nom, ids]) {
    alt = Number(alt); nb = Number(nb); essai = Number(essai);
    const entier = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
    if (version !== "1" || !/^[a-z0-9]{8}$/.test(graine) || !entier(alt, 1e6) || !entier(nb, 500) || !entier(essai, 99)) return null;
    if (!/^([a-z0-9]{7}){0,200}$/.test(ids || "")) return null;
    return { graine, alt, nb, essai: Math.max(1, essai), nom: Liens.nettoyer(nom) || "Ton ami", ids: ids.match(/.{7}/g) || [] };
  },

  montrer() {
    const d = this.recu, mien = this.deja(d.graine);
    $("defi-titre").textContent = `${d.nom} te défie`;
    $("defi-altitude").textContent = `${fmt(d.alt)} m`;
    $("defi-details").textContent = `${d.nb} bonne${d.nb > 1 ? "s" : ""} réponse${d.nb > 1 ? "s" : ""}${d.essai > 1 ? ` · ${d.essai}e essai` : ""}`;
    const ecart = mien ? mien.alt - d.alt : 0;
    $("defi-mien").textContent = !mien ? "Les mêmes questions, dans le même ordre. Seul ton premier essai rapporte des jetons."
      : ecart > 0 ? `Tu as déjà fait ${fmt(mien.alt)} m : tu es devant de ${fmt(ecart)} m.`
      : ecart < 0 ? `Tu as déjà fait ${fmt(mien.alt)} m : il te manque ${fmt(-ecart)} m.`
      : `Égalité parfaite à ${fmt(mien.alt)} m.`;
    $("btn-defi-jouer").textContent = mien ? "Réessayer" : "Relever le défi";
    for (const id of ["ecran-titre", "ecran-fin", "ecran-fin-ascension"]) $(id).classList.add("cache");
    $("ecran-defi").classList.remove("cache");
  },

  // ----- Pendant le vol -----
  preparer() {
    const alea = hasardAGraine(this.recu.graine);
    const prises = new Set(this.recu.ids);
    this.suite = QUESTIONS.map((niveau) => VolDuJour.melange(niveau.filter((x) => !prises.has(numeroQuestion(x.q))), alea));
  },
  question(i) {
    const prevue = QUESTION_PAR_NUMERO.get(this.recu.ids[i]);
    if (prevue) return prevue;
    const n = VJ.paliers.filter((p) => i >= p).length;
    return this.suite[n][i % this.suite[n].length];
  },

  // ----- Envoyer son vol -----
  async envoyer(bouton) {
    const nom = Liens.nettoyer($("defi-pseudo").value);
    Liens.garderPseudo(nom);
    const v = Ascension;
    const recu = v.defi ? this.recu : null;
    // On garde la liste la plus longue : celui qui ira plus loin aura les mêmes questions
    const ids = recu && recu.ids.length > v.ids.length ? recu.ids : v.ids;
    const lien = Liens.creer([1, v.graine, v.alt, v.nb, v.essai, nom, ids.slice(0, 200).join("")]);
    const texte = `${nom || "Un pilote"} a atteint ${fmt(v.alt)} m dans Plein Ciel. Mêmes questions : fais mieux.`;
    const r = await Liens.partager(texte, lien);
    if (r === "annule") return;
    // Son propre défi compte comme déjà joué : le rouvrir ne rapporte rien
    if (!recu && r !== "echec") this.noter(v.graine, v.alt, 1);
    const avant = bouton.dataset.texte;
    bouton.textContent = { partage: "Envoyé", copie: "Lien copié", echec: "Copie impossible" }[r];
    clearTimeout(this.minuteur);
    this.minuteur = setTimeout(() => { bouton.textContent = avant; }, 2000);
  },
};

$("btn-defi-jouer").onclick = () => { Son.init(); Ascension.commencer("defi"); };
$("btn-defi-plus-tard").onclick = () => {
  Liens.effacer();
  $("ecran-defi").classList.add("cache");
  $("ecran-titre").classList.remove("cache");
};
$("btn-asc-defier").onclick = () => Defi.envoyer($("btn-asc-defier"));
$("btn-asc-reessayer").onclick = () => Ascension.commencer("defi");
$("defi-pseudo").value = Liens.pseudo();
addEventListener("hashchange", () => Defi.ouvrirLien());
Defi.ouvrirLien();

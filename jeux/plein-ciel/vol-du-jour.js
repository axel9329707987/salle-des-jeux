// =====================================================================
//  VOL DU JOUR — les mêmes questions pour tout le monde, un seul essai par jour
//  Tout est tiré à partir de la date : pas besoin de serveur.
//  Le vol lui-même est celui d'ascension.js (Ascension.duJour = true).
// =====================================================================

const VJ = {
  premierJour: [2026, 12, 1],  // le vol n° 1
  paliers: [5, 11, 18],        // à partir de ces questions, le niveau augmente
  bonus: 20,                   // jetons en plus (avec au moins une bonne réponse)
};
const CLE_VOL_JOUR = "plein-ciel-vol-du-jour";

const VolDuJour = {
  jour: 0,        // numéro du vol en cours
  tirages: null,  // questions du jour, par niveau

  // Numéro du vol d'aujourd'hui (la date du joueur, change à minuit chez lui)
  numero() {
    const d = new Date(), [a, m, j] = VJ.premierJour;
    return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(a, m - 1, j)) / 86400000) + 1;
  },

  // { jour, fini, alt, nb, carres, serie } du dernier vol joué
  etat() {
    const e = lireStockage(CLE_VOL_JOUR, null);
    return e && typeof e === "object" ? e : { jour: -1, fini: true, alt: 0, nb: 0, carres: "", serie: 0 };
  },

  faitAujourdhui() { return this.etat().jour === this.numero(); },

  // La série de jours tient encore si le dernier vol date d'aujourd'hui ou d'hier
  serie() { const e = this.etat(); return this.numero() - e.jour <= 1 ? e.serie : 0; },

  // Hasard à graine : le même numéro donne toujours la même suite de nombres (mulberry32)
  aleatoire(graine) {
    let a = Math.imul(graine, 2654435761) >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },

  melange(liste, alea) {
    const l = [...liste];
    for (let i = l.length - 1; i > 0; i--) {
      const j = Math.floor(alea() * (i + 1));
      [l[i], l[j]] = [l[j], l[i]];
    }
    return l;
  },

  // L'essai est marqué dès le départ : recharger la page n'en donne pas un deuxième
  demarrer() {
    if (this.faitAujourdhui()) return false;
    const serie = this.serie() + 1;
    this.jour = this.numero();
    ecrireStockage(CLE_VOL_JOUR, { jour: this.jour, date: dateTexte(Plateforme.maintenant()), fini: false, alt: 0, nb: 0, carres: "", serie });
    const alea = this.aleatoire(this.jour);
    this.tirages = QUESTIONS.map((niveau) => this.melange(niveau, alea).map((x) => ({ ...x, ordre: this.melange(x.choix, alea) })));
    return true;
  },

  // La question n° i (0 = la première) : elle ne dépend que du jour, pas de l'altitude
  question(i) {
    const n = VJ.paliers.filter((p) => i >= p).length;
    const debut = n ? VJ.paliers[n - 1] : 0;
    return this.tirages[n][(i - debut) % this.tirages[n].length];
  },

  noter(alt, nb, carres, fini) {
    const e = this.etat();
    if (e.jour === this.jour) ecrireStockage(CLE_VOL_JOUR, { ...e, alt, nb, carres, fini });
  },

  // ----- Texte à envoyer aux amis (sans dévoiler les questions) -----
  texte() {
    const e = this.etat();
    const lien = location.protocol === "https:" ? "\n" + location.href.split(/[?#]/)[0] : "";
    return `Plein Ciel · Vol du jour n° ${e.jour}\n✈ ${fmt(e.alt)} m · ${e.nb} bonne${e.nb > 1 ? "s" : ""} réponse${e.nb > 1 ? "s" : ""}\n` +
      `${this.carresEnLignes(e.carres)}${lien}`;
  },
  carresEnLignes(carres) {
    return [...carres].map((c, i) => (c === "1" ? "🟩" : "🟥") + (i % 10 === 9 ? "\n" : "")).join("").trim();
  },

  async copier(bouton) {
    const texte = this.texte();
    let ok = false;
    try { await navigator.clipboard.writeText(texte); ok = true; } catch (e) {
      const z = document.createElement("textarea");
      z.value = texte;
      document.body.appendChild(z);
      z.select();
      try { ok = document.execCommand("copy"); } catch (e2) { /* copie impossible */ }
      z.remove();
    }
    const avant = "Copier mon score";
    bouton.textContent = ok ? "Copié" : "Copie impossible";
    setTimeout(() => { bouton.textContent = avant; }, 1800);
  },

  // ----- Écran titre -----
  majTitre() {
    const e = this.etat(), fait = this.faitAujourdhui(), serie = this.serie();
    const textSerie = serie > 1 ? ` · ${serie} jours de suite` : "";
    $("vj-titre").textContent = `Vol du jour n° ${this.numero()}`;
    $("vj-etat").textContent = fait
      ? `Aujourd'hui : ${fmt(e.alt)} m${e.fini ? "" : " (vol interrompu)"}${textSerie}. Prochain vol demain.`
      : `Les mêmes questions pour tous, un seul essai${textSerie}`;
    $("btn-vol-jour").classList.toggle("cache", fait);
    $("btn-vj-copier").classList.toggle("cache", !fait);
  },
};

$("btn-vol-jour").onclick = () => { Son.init(); Ascension.commencer("jour"); };
for (const id of ["btn-vj-copier", "btn-asc-copier"]) $(id).onclick = () => VolDuJour.copier($(id));
// Si la page reste ouverte après minuit, le nouveau vol apparaît au retour sur la page
document.addEventListener("visibilitychange", () => { if (!document.hidden) VolDuJour.majTitre(); });
VolDuJour.majTitre();
// Depuis le programme du jour de l'accueil (#vol-du-jour) : on montre directement le bouton
if (location.hash === "#vol-du-jour") {
  const b = $(VolDuJour.faitAujourdhui() ? "btn-vj-copier" : "btn-vol-jour");
  b.scrollIntoView({ block: "center" });
  b.focus();
}

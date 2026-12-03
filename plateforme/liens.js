// =====================================================================
//  LIENS DE DÉFI — un texte court et vérifié dans l'adresse (#defi=…), sans serveur
//  Réutilisable par tous les jeux : Liens.creer([...morceaux]) et Liens.lire().
//  (La vérification repère un lien coupé. Elle n'empêche pas un tricheur de fabriquer un score.)
// =====================================================================

const CLE_PSEUDO = "salle-pseudo";

const Liens = {
  // Les morceaux ne doivent pas contenir de point
  creer(morceaux) {
    const corps = morceaux.map((m) => encodeURIComponent(String(m))).join(".");
    return `${location.href.split(/[?#]/)[0]}#defi=${corps}.${empreinte(corps)}`;
  },

  // Renvoie les morceaux, null s'il n'y a pas de défi, ou false si le lien est abîmé
  lire() {
    const m = /^#defi=(.+)$/.exec(location.hash);
    if (!m) return null;
    const i = m[1].lastIndexOf(".");
    const corps = m[1].slice(0, i);
    if (i < 0 || empreinte(corps) !== m[1].slice(i + 1)) return false;
    try { return corps.split(".").map(decodeURIComponent); } catch (e) { return false; }
  },

  effacer() { history.replaceState(null, "", location.pathname + location.search); },

  // ----- Le pseudo du joueur (montré dans le lien) -----
  nettoyer(nom) { return String(nom).replace(/[^\p{L}\p{N} _-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 16); },
  pseudo() { try { return this.nettoyer(localStorage.getItem(CLE_PSEUDO) || ""); } catch (e) { return ""; } },
  garderPseudo(nom) { try { localStorage.setItem(CLE_PSEUDO, this.nettoyer(nom)); } catch (e) { /* bloqué */ } },

  // Menu de partage du téléphone, sinon copie. Renvoie "partage", "copie", "annule" ou "echec".
  async partager(texte, lien) {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ text: texte, url: lien }); return "partage"; }
      catch (e) { if (e.name === "AbortError") return "annule"; }
    }
    return (await this.copier(`${texte}\n${lien}`)) ? "copie" : "echec";
  },
  async copier(texte) {
    try { await navigator.clipboard.writeText(texte); return true; } catch (e) { /* ancienne méthode */ }
    const z = document.createElement("textarea");
    z.value = texte;
    document.body.appendChild(z);
    z.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { /* copie impossible */ }
    z.remove();
    return ok;
  },
};

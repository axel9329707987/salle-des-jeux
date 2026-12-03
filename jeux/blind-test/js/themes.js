// =====================================================================
//  CHOIX DU THÈME — thème choisi, favoris, récents et « Mon mélange »
//  Se charge avant game.js : ses fonctions ne sont appelées qu'une fois le jeu lancé.
// =====================================================================

const REGLAGES_THEMES = {
  cle: "blind-test-themes-v1",
  recents: 4,
  melangeMin: 2, melangeMax: 5,
  artistesMelange: 40,  // artistes chargés en tout pour un mélange
};

const Themes = {
  d: { favoris: [], recents: [] },
  famille: null,        // la famille affichée (« Tes thèmes » ou une des CATEGORIES)
  melange: null,        // null, ou la liste des thèmes cochés

  lire() {
    try {
      const x = JSON.parse(localStorage.getItem(REGLAGES_THEMES.cle)) || {};
      for (const k of ["favoris", "recents"]) if (Array.isArray(x[k])) this.d[k] = x[k].filter((id) => typeof id === "string" && this.parId(id));
    } catch (e) { /* illisible : on repart de zéro */ }
  },
  sauver() { try { localStorage.setItem(REGLAGES_THEMES.cle, JSON.stringify(this.d)); } catch (e) { /* stockage plein */ } },

  // Un thème normal, ou un mélange (« mix-id+id+id »)
  parId(id) {
    if (!id.startsWith("mix-")) return THEMES.find((t) => t.id === id) || null;
    const sources = id.slice(4).split("+").map((x) => THEMES.find((t) => t.id === x));
    if (sources.length < REGLAGES_THEMES.melangeMin || sources.length > REGLAGES_THEMES.melangeMax || sources.some((t) => !t || !t.artistes)) return null;
    const vus = new Map();
    // Un artiste de chaque genre d'abord
    for (let i = 0; i < Math.max(...sources.map((t) => t.artistes.length)); i++) for (const t of sources) { const a = t.artistes[i]; if (a) vus.set(a[0], a); }
    return { id, nom: sources.map((t) => t.nom).join(" + "), categorie: "Mon mélange", artistes: [...vus.values()], sources, mix: true };
  },

  async charger(t) {
    if (!t.mix) return t.artistes ? Deezer.parArtistes(artistesAJouer(t), titreRefuse(t)) : t.genre !== undefined ? Deezer.classement(t.genre) : Deezer.parRecherche(t.recherches);
    // Mélange : autant d'artistes pour chaque genre
    const part = Math.floor(REGLAGES_THEMES.artistesMelange / t.sources.length), morceaux = new Map();
    for (const s of t.sources) {
      for (const m of await Deezer.parArtistes(melanger(artistesAJouer(s)).slice(0, part), titreRefuse(s))) morceaux.set(m.id, m);
    }
    return [...morceaux.values()];
  },
  jouer(t) {
    if (!t) return;
    lancerTheme({ id: t.id, nom: t.nom, charger: () => this.charger(t) });
  },
  noterJoue(id) {
    if (!this.parId(id)) return;
    this.d.recents = [id, ...this.d.recents.filter((x) => x !== id)].slice(0, REGLAGES_THEMES.recents);
    this.sauver();
  },
  basculerFavori(id) {
    this.d.favoris = this.d.favoris.includes(id) ? this.d.favoris.filter((x) => x !== id) : [id, ...this.d.favoris];
    this.sauver();
    this.afficher();
  },

  // ----- Affichage -----
  sousTitre(t) {
    if (t.mix) return `Mélange de ${t.sources.length} thèmes`;
    if (!t.artistes) return t.genre !== undefined ? "Classement Deezer" : "Playlists Deezer";
    return t.artistes.slice(0, 3).map((a) => a[1]).join(", ");
  },
  // Quatre barres de waveform, différentes pour chaque thème
  barres(id) {
    let n = 7;
    for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0;
    return `<i class="barres" aria-hidden="true">${[0, 1, 2, 3].map((k) => `<u style="height:${30 + ((n >>> (k * 5)) % 8) * 10}%"></u>`).join("")}</i>`;
  },
  // Une case, comme les réponses pendant une partie
  carte(t, rec, i) {
    const r = rec[cleRecord(t.id)], coche = !!this.melange && this.melange.includes(t.id), favori = this.d.favoris.includes(t.id);
    const impossible = !!this.melange && (!t.artistes || t.mix);
    return `<div class="theme-case${coche ? " coche" : ""}" style="--i:${Math.min(i, 20)}">
      <button class="theme" data-id="${echapper(t.id)}" ${this.melange ? `aria-pressed="${coche}"` : ""} ${impossible ? "disabled" : ""}>${this.barres(t.id)}<span><b>${echapper(t.nom)}</b><small>${r ? `<em>Record ${r}</em> · ` : ""}${echapper(this.sousTitre(t))}</small></span></button>
      ${this.melange ? "" : `<button class="etoile${favori ? " active" : ""}" data-favori="${echapper(t.id)}" aria-pressed="${favori}" aria-label="${favori ? "Retirer des favoris" : "Ajouter aux favoris"}">${favori ? "★" : "☆"}</button>`}
    </div>`;
  },
  // Favoris puis récents
  miens() { return [...new Set([...this.d.favoris, ...this.d.recents])].map((id) => this.parId(id)).filter(Boolean); },

  afficher() {
    const rec = records(), filtre = sansAccents($("filtre-themes").value);
    const miens = this.melange ? [] : this.miens();
    const familles = [...(miens.length ? ["Tes thèmes"] : []), ...CATEGORIES];
    if (!familles.includes(this.famille)) this.famille = familles[0];
    $("familles").innerHTML = familles.map((c) => `<button data-famille="${echapper(c)}" class="${!filtre && c === this.famille ? "actif" : ""}">${echapper(c)}</button>`).join("");
    const liste = filtre ? THEMES.filter((t) => motsDuTheme(t).includes(filtre)) : this.famille === "Tes thèmes" ? miens : THEMES.filter((t) => t.categorie === this.famille);
    // Les cases arrivent en douceur quand on change de famille
    $("grille-themes").classList.toggle("entre", this.montree !== this.famille);
    this.montree = this.famille;
    $("grille-themes").innerHTML = liste.length ? liste.map((t, i) => this.carte(t, rec, i)).join("")
      : `<p class="petit">Aucun thème pour « ${echapper($("filtre-themes").value)} ». Essaie l'onglet « Un artiste » : tu peux y chercher n'importe qui.</p>`;
    this.afficherMelange();
  },

  afficherMelange() {
    const l = this.melange;
    $("barre-melange").classList.toggle("cache", !l);
    $("btn-melange").classList.toggle("actif", !!l);
    if (!l) return;
    $("melange-texte").textContent = l.length ? l.map((id) => THEMES.find((t) => t.id === id).nom).join(" + ") : `Coche de ${REGLAGES_THEMES.melangeMin} à ${REGLAGES_THEMES.melangeMax} genres.`;
    $("melange-jouer").disabled = l.length < REGLAGES_THEMES.melangeMin;
  },
  cocher(id) {
    const l = this.melange;
    if (l.includes(id)) l.splice(l.indexOf(id), 1);
    else if (l.length >= REGLAGES_THEMES.melangeMax) { toast(`${REGLAGES_THEMES.melangeMax} genres au maximum.`); return; }
    else l.push(id);
    this.afficher();
  },

  brancher() {
    this.lire();
    $("filtre-themes").addEventListener("input", () => this.afficher());
    $("familles").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      this.famille = b.dataset.famille;
      $("filtre-themes").value = "";
      this.afficher();
    });
    $("grille-themes").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.favori) this.basculerFavori(b.dataset.favori);
      else if (this.melange) this.cocher(b.dataset.id);
      else this.jouer(this.parId(b.dataset.id));
    });
    $("btn-surprise").addEventListener("click", () => this.jouer(THEMES[hasard(THEMES.length)]));
    $("btn-melange").addEventListener("click", () => { this.melange = this.melange ? null : []; this.afficher(); });
    $("melange-annuler").addEventListener("click", () => { this.melange = null; this.afficher(); });
    $("melange-jouer").addEventListener("click", () => {
      const t = this.parId("mix-" + [...this.melange].sort().join("+"));
      this.melange = null;
      this.jouer(t);
    });
  },
};

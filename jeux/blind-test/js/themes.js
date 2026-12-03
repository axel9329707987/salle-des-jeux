// =====================================================================
//  CHOIX DU THÈME — favoris, joués récemment, tri, surprise et « Mon mélange »
//  Se charge avant game.js : ses fonctions ne sont appelées qu'une fois le jeu lancé.
// =====================================================================

const REGLAGES_THEMES = {
  cle: "blind-test-themes-v1",
  parFamille: 8,        // tuiles montrées par famille avant « Voir tout »
  recents: 4,
  melangeMin: 2, melangeMax: 5,
  artistesMelange: 40,  // artistes chargés en tout pour un mélange
  // Photo des thèmes sans liste d'artistes : empruntée à un genre proche
  photoDe: { hits: "pop-us", "top-rap": "rapus-hits", "top-electro": "edm", "top-pop": "kpop", variete: "pop-fr", tiktok: "shatta", karaoke: "pop-us", ete: "latino", 2000: "rnb-us", 2010: "house" },
  // Les autres ont un vinyle, avec ce texte au centre
  vinyle: { 80: "80", 90: "90" },
  // Visages imposés (sinon : l'artiste le plus écouté encore libre)
  visage: { "g-rap": "Eminem", "g-rapfr": "Ninho", "g-rapus": "Kendrick Lamar", "g-rapfr-actuel": "PNL", "g-pop": "Dua Lipa" },
};

const Themes = {
  d: { favoris: [], recents: [] },
  tri: "famille",
  ouvertes: new Set(),  // familles montrées en entier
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
    // Pour les photos de la tuile : un artiste de chaque genre d'abord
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
  // Une affiche par thème : l'artiste le plus écouté qui n'est pas déjà sur une autre affiche
  visages: null,
  visage(t) {
    if (!this.visages) {
      this.visages = new Map();
      const pris = new Set();
      const fans = (l) => [...l].sort((a, b) => b[2] - a[2]);
      // Les petits genres choisissent d'abord : les grands ont plus de choix
      const avec = THEMES.map((x) => [x, x.artistes || (THEMES.find((y) => y.id === REGLAGES_THEMES.photoDe[x.id]) || {}).artistes]).filter((x) => x[1]);
      for (const [x, artistes] of avec.sort((a, b) => (b[0].id in REGLAGES_THEMES.visage) - (a[0].id in REGLAGES_THEMES.visage) || a[1].length - b[1].length)) {
        const a = artistes.find((y) => y[1] === REGLAGES_THEMES.visage[x.id]) || fans(artistes).find((y) => !pris.has(y[0])) || fans(artistes)[0];
        pris.add(a[0]);
        this.visages.set(x.id, a);
      }
    }
    return this.visages.get(t.id) || null;
  },
  photo: (a) => `<img loading="lazy" src="${Deezer.photoArtiste(a[0], "big", a[3])}" alt="">`,
  tuile(t, rec) {
    const r = rec[cleRecord(t.id)], favori = this.d.favoris.includes(t.id);
    const coche = !!this.melange && this.melange.includes(t.id);
    const impossible = !!this.melange && (!t.artistes || t.mix);
    const photos = (t.mix ? t.sources.slice(0, 3) : [t]).map((x) => this.visage(x)).filter(Boolean);
    const visuel = photos.length ? photos.map((a) => this.photo(a)).join("") : `<i class="theme-vinyle"><b>${REGLAGES_THEMES.vinyle[t.id] || ""}</b></i>`;
    return `<div class="theme-case${coche ? " coche" : ""}">
      <button class="theme" data-id="${echapper(t.id)}" ${impossible ? "disabled" : ""} ${this.melange ? `aria-pressed="${coche}"` : ""}>
        <span class="theme-image">${visuel}</span>
        <span class="theme-nom">${echapper(t.nom)}</span>
        ${r ? `<span class="theme-record">Record ${r}</span>` : ""}
      </button>
      ${this.melange ? "" : `<button class="etoile${favori ? " active" : ""}" data-fav="${echapper(t.id)}" aria-pressed="${favori}" aria-label="Favori : ${echapper(t.nom)}">${favori ? "★" : "☆"}</button>`}
    </div>`;
  },

  afficher() {
    const rec = records(), filtre = sansAccents($("filtre-themes").value);
    const visibles = THEMES.filter((t) => (filtre ? motsDuTheme(t).includes(filtre) : categorieActive === "Tout" || t.categorie === categorieActive));
    const section = (nom, liste, { limite = 0 } = {}) => {
      const montres = limite && !this.ouvertes.has(nom) ? liste.slice(0, limite) : liste;
      return `<h3 class="sous-titre">${echapper(nom)} <small>${liste.length}</small></h3>
        <div class="grille">${montres.map((t) => this.tuile(t, rec)).join("")}</div>
        ${limite && liste.length > limite ? `<button class="voir-tout" data-famille="${echapper(nom)}">${this.ouvertes.has(nom) ? "Réduire" : `Voir tout (${liste.length})`}</button>` : ""}`;
    };
    let html = "";
    // Tes thèmes d'abord (sauf si tu cherches ou filtres)
    if (!filtre && categorieActive === "Tout" && !this.melange) {
      const f = this.d.favoris.map((id) => this.parId(id)), r = this.d.recents.filter((id) => !this.d.favoris.includes(id)).map((id) => this.parId(id));
      if (f.length) html += section("Favoris", f);
      if (r.length) html += section("Joués récemment", r);
    }
    if (this.tri === "famille") {
      const limite = !filtre && categorieActive === "Tout" ? REGLAGES_THEMES.parFamille : 0;
      for (const c of CATEGORIES) {
        const l = visibles.filter((t) => t.categorie === c);
        if (l.length) html += section(c, l, { limite });
      }
    } else if (visibles.length) {
      const record = (t) => rec[cleRecord(t.id)] || 0, nb = (t) => (t.artistes ? t.artistes.length : 0);
      const l = [...visibles].sort({ nom: (a, b) => a.nom.localeCompare(b.nom, "fr"), artistes: (a, b) => nb(b) - nb(a), record: (a, b) => record(b) - record(a) }[this.tri]);
      html += section("Tous les thèmes", l);
    }
    $("grille-themes").innerHTML = visibles.length ? html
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
    $("tri-themes").addEventListener("change", (e) => { this.tri = e.target.value; this.afficher(); });
    $("grille-themes").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.fav) this.basculerFavori(b.dataset.fav);
      else if (b.dataset.famille) { const n = b.dataset.famille; this.ouvertes.has(n) ? this.ouvertes.delete(n) : this.ouvertes.add(n); this.afficher(); }
      else if (b.dataset.id) this.melange ? this.cocher(b.dataset.id) : this.jouer(this.parId(b.dataset.id));
    });
    $("btn-surprise").addEventListener("click", () => {
      const l = THEMES.filter((t) => categorieActive === "Tout" || t.categorie === categorieActive);
      this.jouer(l[hasard(l.length)]);
    });
    $("btn-melange").addEventListener("click", () => { this.melange = this.melange ? null : []; this.afficher(); });
    $("melange-annuler").addEventListener("click", () => { this.melange = null; this.afficher(); });
    $("melange-jouer").addEventListener("click", () => {
      const t = this.parId("mix-" + [...this.melange].sort().join("+"));
      this.melange = null;
      this.jouer(t);
    });
  },
};

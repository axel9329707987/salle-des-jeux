// =====================================================================
//  LE LABORATOIRE — choisir deux parents, une graine, et voir ce qui peut naître
// =====================================================================

const Labo = {
  a: null, b: null, graine: null, attente: 45, pret: 0,

  ouvrir() {
    const la = (c) => c && Vie.d.creatures.includes(c);
    if (!la(this.a)) this.a = null;
    if (!la(this.b)) this.b = null;
    $("labo-resultat").textContent = "";
    $("panneau-labo").classList.remove("cache");
    this.afficher();
  },
  milieu() { return { eau: Vie.d.eau, nuit: Vie.nuit() > 0.5, plante: this.graine }; },
  // Pourquoi une créature ne peut pas être choisie ("" = elle peut)
  empeche(c) { return !Vie.adulte(c) ? "trop jeune" : c.sante < 0.5 ? "faible" : c.ventre < 0.35 ? "a faim" : c.ponte > 0 ? `repos ${Math.ceil(c.ponte / 60)} min` : ""; },

  afficher() {
    const liste = Vie.d.creatures.filter((c) => !c.oeuf);
    for (const k of ["a", "b"]) {
      const s = $(`labo-${k}`), c = this[k];
      s.innerHTML = c ? `<canvas></canvas><span>${echapper(Vie.nom(c))}</span>` : "<em>Choisis une créature</em>";
      s.classList.toggle("plein", !!c);
      if (c) Rendu.portrait(s.firstChild, c.g);
    }
    $("labo-liste").innerHTML = liste.length ? liste.map((c) => { const e = this.empeche(c), pris = c === this.a || c === this.b; return `<button data-id="${c.id}" class="${pris ? "actif" : ""}" ${e && !pris ? "disabled" : ""}><canvas></canvas><span>${echapper(Vie.nom(c))}</span><small>${e || (c.garde ? "♥ gardée" : `génération ${c.gen}`)}</small></button>`; }).join("") : "<p>Aucune créature pour l'instant.</p>";
    for (const b of $("labo-liste").children) { const c = liste.find((x) => x.id === +b.dataset.id); if (c) Rendu.portrait(b.firstChild, c.g); }
    const gr = Object.entries(Vie.d.graines).filter(([, n]) => n > 0);
    $("labo-graines").innerHTML = `<button data-graine="" class="${this.graine === null ? "actif" : ""}">Aucune</button>` + gr.map(([t, n]) => `<button data-graine="${t}" class="${this.graine === +t ? "actif" : ""}">${PLANTES[t].nom} <small>×${n}</small></button>`).join("");
    if (this.graine !== null && !Vie.d.graines[this.graine]) this.graine = null;
    $("labo-graine-effet").textContent = this.graine === null ? "Une graine change un gène du petit. Elle est utilisée." : PLANTES[this.graine].labo;
    $("labo-milieu").textContent = `Eau ${EAUX[Vie.d.eau].nom.toLowerCase()} · ${Vie.nuit() > 0.5 ? "nuit" : "jour"}`;
    this.chances();
    this.bouton();
  },
  chances() {
    const el = $("labo-chances"), { a, b } = this;
    if (!a || !b) { el.innerHTML = ""; return; }
    const noms = { corps: ["Forme", GENRES], queue: ["Queue", ["simple", ...QUEUES.slice(1)]], motif: ["Motif", ["uni", ...MOTIFS.slice(1)]], antenne: ["Antennes", ["aucune", "fanal", "cornes", "filaments"]] };
    const M = REGLAGES.mutation, lignes = Object.entries(noms).map(([k, [titre, l]]) => {
      const x = a.g[k], y = b.g[k], autre = Math.round(M * 100 * (CHOIX[k] - (x === y ? 1 : 2)) / CHOIX[k]), part = Math.round((100 - autre) / (x === y ? 1 : 2));
      return `<li><b>${titre}</b><span>${x === y ? `${l[x]} ${part} %` : `${l[x]} ${part} % · ${l[y]} ${part} %`} · surprise ${autre} %</span></li>`;
    });
    const e = ((b.g.t - a.g.t + 540) % 360) - 180, deg = [0, 0.25, 0.5, 0.75, 1].map((u) => `hsl(${a.g.t + e * u},72%,60%)`).join(",");
    el.innerHTML = `${lignes.join("")}<li><b>Couleur</b><i style="background:linear-gradient(90deg,${deg})"></i></li>`;
  },
  raison() {
    if (!this.a || !this.b) return "Choisis deux parents";
    if (this.empeche(this.a) || this.empeche(this.b)) return "Un parent doit se reposer";
    if (Vie.d.creatures.length >= Vie.maximum()) return "L'aquarium est plein";
    const s = Math.ceil(this.pret - Vie.t);
    return s > 0 ? `Labo prêt dans ${s} s` : "";
  },
  bouton() { const r = this.raison(); $("labo-croiser").disabled = !!r; $("labo-croiser").textContent = r || "Croiser"; },

  croiser() {
    if (this.raison()) return;
    const { a, b } = this, m = this.milieu(), d = Vie.d, id = Legendes.trouver(a.g, b.g, m);
    let g = Genes.petit(a.g, b.g, d.eau), phrase = "Un œuf est né au laboratoire.";
    if (this.graine !== null) { if (Math.random() < 0.8) Plantes.influer(g, this.graine, 120); d.graines[this.graine]--; }
    if (id) {
      // Bonne recette : une chance, puis la certitude après plusieurs essais
      d.essais[id] = (d.essais[id] || 0) + 1;
      if (Math.random() < LEGENDE.chance || d.essais[id] >= LEGENDE.essaisSurs) { g = Legendes.gene(id, g); d.essais[id] = 0; phrase = "L'œuf brille d'une lumière inconnue…"; }
      else phrase = "L'œuf a frémi : la recette est bonne, mais la légende n'est pas venue. Recommence.";
    }
    a.ponte = b.ponte = REGLAGES.ponte * 0.8;
    a.ventre -= 0.15; b.ventre -= 0.15;
    const o = Vie.pondre(g, alea(0.4, 0.6) * Vie.largeur, REGLAGES.fond - 160, Math.max(a.gen, b.gen) + 1, 0, Vie.parents(a, b));
    o.mere = a.id;
    Ame.noter(a, `A eu un œuf au labo avec ${Vie.nom(b)}.`); Ame.noter(b, `A eu un œuf au labo avec ${Vie.nom(a)}.`);
    Rendu.eclat(o, g.legende ? 46 : 20);
    if (id) Son.decouverte(); else Son.naissance();
    this.pret = Vie.t + this.attente;
    $("labo-resultat").textContent = phrase;
    Vie.sauver();
    this.afficher();
  },

  brancher() {
    $("labo-liste").onclick = (e) => {
      const x = e.target.closest("[data-id]");
      if (!x) return;
      const c = Vie.d.creatures.find((y) => y.id === +x.dataset.id);
      if (this.a === c) this.a = null; else if (this.b === c) this.b = null;
      else if (!this.a) this.a = c; else this.b = c;
      $("labo-resultat").textContent = "";
      this.afficher();
    };
    for (const k of ["a", "b"]) $(`labo-${k}`).onclick = () => { this[k] = null; this.afficher(); };
    $("labo-graines").onclick = (e) => { const x = e.target.closest("[data-graine]"); if (x) { this.graine = x.dataset.graine === "" ? null : +x.dataset.graine; this.afficher(); } };
    $("labo-croiser").onclick = () => this.croiser();
  },
};

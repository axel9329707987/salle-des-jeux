// =====================================================================
//  L'ÉCRAN DE L'AQUARIUM — les gestes, la fiche, le carnet, les messages
// =====================================================================

const $ = (id) => document.getElementById(id);
const echapper = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

const Ecran = {
  outil: "regarder", choisie: null, dernier: 0, tSauve: 0, tFiche: 0, file: [], tMessage: 0,

  demarrer() {
    Son.lire();
    const retour = Vie.charger();
    Rendu.init($("bac"));
    this.brancher();
    this.majBoutons();
    if (retour) this.resume(retour);
    else if (!Object.keys(Vie.d.especes).length) this.message("Deux œufs reposent sur le sable. Ils vont bientôt éclore.", 9);
    this.dernier = performance.now();
    requestAnimationFrame((t) => this.boucle(t));
  },

  boucle(t) {
    const brut = (t - this.dernier) / 1000, dt = Math.min(0.05, Math.max(0, brut));
    this.dernier = t;
    Vie.maj(dt);
    if (this.choisie && !Vie.d.creatures.includes(this.choisie)) this.choisir(null);
    Rendu.dessiner(dt, this.choisie);
    this.lireEvenements();
    this.tMessage -= dt;
    if (this.tMessage <= 0) this.suivant();
    this.tSauve += dt;
    if (this.tSauve > 5) { this.tSauve = 0; Vie.sauver(); }
    this.tFiche += dt;
    if (this.tFiche > 0.5) { this.tFiche = 0; this.majFiche(); this.majBoutons(); }
    requestAnimationFrame((x) => this.boucle(x));
  },

  // ----- Ce qui se passe dans l'eau -----
  lireEvenements() {
    for (const e of Vie.evenements.splice(0)) {
      const c = e.c, nom = Vie.nom(c);
      if (e.type === "decouverte") {
        Rendu.eclat(c, 34); Son.decouverte();
        this.message(`Nouvelle espèce : ${Genes.nom(e.info)}.${this.recompense(1)}`, 6);
      } else if (e.type === "naissance") { Rendu.eclat(c, 14); Son.naissance(); this.message(`Une ${nom} est née.`, 3.5); }
      else if (e.type === "oeuf") { Rendu.eclat(c, 10); Son.naissance(); this.message(`Un œuf ! Parents : ${c.parents.join(" et ")}.`, 4); }
      else if (e.type === "visite") this.message("Un œuf inconnu tombe dans ton aquarium.", 4.5);
      else if (e.type === "miam") Rendu.bulle(c.x * Rendu.ech, c.y * Rendu.ech, 2.5);
      else if (e.type === "mort") { Rendu.eclat(c, 8); Son.mort(); this.message(`${nom} ${e.info === "faim" ? "est morte de faim" : e.info === "mangée" ? "a été mangée" : "est morte de vieillesse"}.`, 4); }
    }
  },
  // Jetons pour une nouvelle espèce (limités par jour)
  recompense(n) {
    const d = Vie.d, jour = new Date().toDateString();
    if (d.jour !== jour) { d.jour = jour; d.gagnes = 0; }
    n = Math.min(n, REGLAGES.jetonsParJour - d.gagnes);
    if (n <= 0) return "";
    d.gagnes += n;
    Plateforme.ajouterCredits(n * REGLAGES.jetons);
    Vie.sauver();
    return ` +${n * REGLAGES.jetons} jetons.`;
  },
  message(texte, duree = 4) { if (this.file.length > 3) this.file.shift(); this.file.push({ texte, duree }); },
  suivant() {
    const m = this.file.shift(), b = $("message");
    b.classList.toggle("visible", !!m);
    if (m) { b.textContent = m.texte; this.tMessage = m.duree; } else this.tMessage = 0.2;
  },

  resume(r) {
    const h = Math.floor(r.secondes / 3600), min = Math.floor(r.secondes / 60) % 60;
    const l = [];
    if (r.nes) l.push(`${pluriel(r.nes, "naissance")}.`);
    if (r.decouvertes.length) l.push(`${r.decouvertes.length > 1 ? "Nouvelles espèces" : "Nouvelle espèce"} : ${r.decouvertes.map((e) => echapper(Genes.nom(e.info))).join(", ")}.${this.recompense(r.decouvertes.length)}`);
    if (r.oeufs) l.push(`${pluriel(r.oeufs, "œuf")} à éclore.`);
    const causes = (c) => r.morts.filter((e) => e.info === c).length;
    for (const [c, t] of [["faim", "de faim"], ["vieillesse", "de vieillesse"]]) if (causes(c)) l.push(`${causes(c)} ${causes(c) > 1 ? "mortes" : "morte"} ${t}.`);
    if (causes("mangée")) l.push(`${causes("mangée")} ${causes("mangée") > 1 ? "mangées" : "mangée"}.`);
    if (r.faim) l.push(`${r.faim} ${r.faim > 1 ? "créatures ont" : "créature a"} faim.`);
    if (!l.length) l.push("Tout est resté calme.");
    $("retour-duree").textContent = `Pendant ton absence (${h > 47 ? `${Math.floor(h / 24)} jours` : h ? `${h} h ${min} min` : `${min} min`})`;
    $("retour-liste").innerHTML = l.map((x) => `<li>${x}</li>`).join("");
    $("panneau-retour").classList.remove("cache");
  },

  // ----- La fiche -----
  choisir(c) {
    this.choisie = c;
    this.sur = false;
    $("btn-relacher").textContent = "Relâcher";
    $("fiche").classList.toggle("cache", !c);
    if (!c) return;
    $("fiche-nom").value = Vie.nom(c);
    if (!c.oeuf) Rendu.portrait($("fiche-image"), c.g);
    this.ficheOeuf = null;
    this.majFiche();
  },
  majFiche() {
    const c = this.choisie;
    if (!c) return;
    if (this.ficheOeuf !== c.oeuf) {
      this.ficheOeuf = c.oeuf;
      $("fiche").classList.toggle("oeuf", c.oeuf);
      if (document.activeElement !== $("fiche-nom")) $("fiche-nom").value = c.oeuf ? c.nom || "Œuf" : Vie.nom(c);
      if (!c.oeuf) Rendu.portrait($("fiche-image"), c.g);
    }
    const min = Math.floor(c.age / 60);
    $("fiche-espece").textContent = c.oeuf ? (c.parents ? `Parents : ${c.parents.join(" et ")}` : "Parents inconnus") : Genes.nom(Genes.espece(c.g));
    $("fiche-infos").textContent = c.oeuf ? "Bientôt éclos." : `Génération ${c.gen} · ${Vie.adulte(c) ? "adulte" : "jeune"} · ${min < 1 ? "vient de naître" : `${min} min`} · ${Genes.caractere(c.g)}`;
    $("fiche-ventre").style.width = `${c.ventre * 100}%`;
    $("fiche-sante").style.width = `${Math.max(0, c.sante) * 100}%`;
    $("btn-garder").classList.toggle("actif", c.garde);
    $("btn-garder").setAttribute("aria-pressed", c.garde);
    $("btn-garder").textContent = c.garde ? "♥ Gardée" : "♡ Garder";
    $("fiche-gardes").textContent = `${Vie.gardes()} sur ${Vie.gardesMax()}`;
  },

  majBoutons() {
    const d = Vie.d, n = Object.keys(d.especes).length;
    $("reserve").textContent = Math.floor(d.reserve);
    $("nb-plantes").textContent = `${d.plantes.length}/${REGLAGES.maxPlantes}`;
    $("nb-especes").textContent = n;
    $("nb-creatures").textContent = pluriel(d.creatures.filter((c) => !c.oeuf).length, "créature");
    $("nom-eau").textContent = EAUX[d.eau].nom;
    for (const b of document.querySelectorAll("[data-outil]")) { b.classList.toggle("actif", b.dataset.outil === this.outil); b.setAttribute("aria-pressed", b.dataset.outil === this.outil); }
    $("btn-son").textContent = Son.muet ? "🔇" : "🔊";
    document.body.dataset.outil = this.outil;
  },

  // ----- Le carnet -----
  carnet() {
    const e = Object.entries(Vie.d.especes).sort((a, b) => b[1].quand - a[1].quand), total = CHOIX.corps * CHOIX.queue * CHOIX.motif * CHOIX.antenne;
    const prochaine = REGLAGES.especesParGarde - (e.length % REGLAGES.especesParGarde);
    $("carnet-compte").textContent = `${pluriel(e.length, "espèce")} sur ${total}.` + (Vie.gardesMax() < REGLAGES.gardesMax ? ` Encore ${prochaine} pour garder une créature de plus.` : "");
    $("carnet-liste").innerHTML = e.length ? e.map(([cle, x]) => `<figure><canvas data-cle="${cle}"></canvas><figcaption>${Genes.nom(cle)}<small>${x.n} née${x.n > 1 ? "s" : ""}</small></figcaption></figure>`).join("") : "<p>Rien encore. Attends que le premier œuf s'ouvre.</p>";
    $("panneau-carnet").classList.remove("cache");
    for (const cv of $("carnet-liste").querySelectorAll("canvas")) Rendu.portrait(cv, Vie.d.especes[cv.dataset.cle].g);
  },
  eau() {
    $("eau-liste").innerHTML = Object.entries(EAUX).map(([id, x]) => `<button data-eau="${id}" class="${Vie.d.eau === id ? "actif" : ""}"><b>${x.nom}</b><span>${x.texte}</span></button>`).join("");
    $("panneau-eau").classList.remove("cache");
  },

  // ----- Les gestes -----
  toucher(x, y) {
    const p = Rendu.monde(x, y);
    if (this.outil === "nourrir") {
      if (Vie.nourrir(p.x, Math.min(p.y, REGLAGES.fond - 60))) Son.bulle(); else this.message("Plus de nourriture. Elle revient toute seule.", 2.5);
      this.majBoutons();
      return;
    }
    if (this.outil === "planter") {
      const refus = Vie.planter(p.x);
      if (refus) this.message(refus, 3); else { Son.naissance(); Vie.sauver(); }
      this.outil = "regarder";
      this.majBoutons();
      return;
    }
    let c = null, best = 1e9;
    for (const b of Vie.d.creatures) {
      const q = Math.hypot(b.x - p.x, b.y - p.y), r = (b.oeuf ? 34 : 34 + 34 * Vie.taille(b)) * Rendu.prof(b.z) + 12 / Rendu.ech;
      if (q < r && q < best) { best = q; c = b; }
    }
    this.choisir(c);
    if (c) Son.bulle();
  },

  brancher() {
    const bac = $("bac"), ici = (e) => Rendu.monde(e.clientX, e.clientY);
    bac.addEventListener("pointerdown", (e) => { Son.init(); Vie.doigt = ici(e); this.toucher(e.clientX, e.clientY); });
    bac.addEventListener("pointermove", (e) => { Vie.doigt = ici(e); });
    const partir = (e) => { if (e.type === "pointerleave" || e.pointerType !== "mouse") Vie.doigt = null; };
    for (const n of ["pointerup", "pointercancel", "pointerleave"]) bac.addEventListener(n, partir);
    for (const b of document.querySelectorAll("[data-outil]")) b.addEventListener("click", () => {
      Son.init();
      this.outil = this.outil === b.dataset.outil ? "regarder" : b.dataset.outil;
      if (this.outil !== "regarder") this.choisir(null);
      this.message(this.outil === "nourrir" ? "Touche l'eau pour donner à manger." : this.outil === "planter" ? "Touche l'endroit où planter." : "", 2.5);
      this.file = this.file.filter((m) => m.texte);
      this.majBoutons();
    });
    $("btn-carnet").onclick = () => { Son.init(); this.carnet(); };
    $("btn-eau").onclick = () => { Son.init(); this.eau(); };
    $("btn-son").onclick = () => { Son.basculer(); this.majBoutons(); };
    $("btn-aide").onclick = () => $("panneau-aide").classList.remove("cache");
    $("eau-liste").onclick = (e) => {
      const b = e.target.closest("[data-eau]");
      if (!b) return;
      Vie.d.eau = b.dataset.eau;
      $("panneau-eau").classList.add("cache");
      this.message(`Eau ${EAUX[Vie.d.eau].nom.toLowerCase()}. Les prochains œufs vont changer.`, 3.5);
      this.majBoutons(); Vie.sauver();
    };
    $("fiche-fermer").onclick = () => this.choisir(null);
    $("btn-garder").onclick = () => {
      const c = this.choisie;
      if (!c) return;
      if (!Vie.garder(c)) this.message(`Tu gardes déjà ${Vie.gardesMax()} créatures. Découvre des espèces pour en garder plus.`, 4);
      else if (c.garde) { Son.marque(); Rendu.eclat(c, 12); }
      this.majFiche(); Vie.sauver();
    };
    // Relâcher : deux touches, pour ne pas le faire sans le vouloir
    $("btn-relacher").onclick = () => {
      const c = this.choisie;
      if (!c) return;
      if (!this.sur) { this.sur = true; $("btn-relacher").textContent = "Sûr ?"; return; }
      Rendu.eclat(c, 16); Vie.relacher(c); Son.marque();
      this.message(`${c.oeuf ? "L'œuf" : Vie.nom(c)} repart en mer.`, 3.5);
      this.choisir(null); this.majBoutons(); Vie.sauver();
    };
    $("fiche-nom").onchange = () => {
      const c = this.choisie;
      if (!c) return;
      const n = $("fiche-nom").value.trim().slice(0, 24);
      c.nom = n === Genes.nom(Genes.espece(c.g)) || (c.oeuf && n === "Œuf") ? "" : n;
      $("fiche-nom").value = c.oeuf ? c.nom || "Œuf" : Vie.nom(c);
      Vie.sauver();
    };
    $("fiche-nom").onkeydown = (e) => { if (e.key === "Enter") e.target.blur(); };
    for (const p of document.querySelectorAll(".panneau")) p.addEventListener("click", (e) => { if (e.target === p || e.target.closest(".fermer")) p.classList.add("cache"); });
    addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const ouvert = [...document.querySelectorAll(".panneau:not(.cache)")].pop();
      if (ouvert) ouvert.classList.add("cache"); else { this.choisir(null); this.outil = "regarder"; this.majBoutons(); }
    });
    addEventListener("resize", () => Rendu.taille());
    // On quitte la page : on note l'heure. On revient : la vie a continué.
    let parti = 0;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { parti = Date.now(); Vie.sauver(); }
      else if (parti) { const r = Vie.rattraper((Date.now() - parti) / 1000); parti = 0; this.dernier = performance.now(); if (r && r.secondes > 900) this.resume(r); }
    });
    addEventListener("pagehide", () => Vie.sauver());
  },
};
Ecran.demarrer();

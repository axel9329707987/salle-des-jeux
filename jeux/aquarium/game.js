// =====================================================================
//  L'ÉCRAN DE L'AQUARIUM — les gestes, la fiche, le carnet, les messages
// =====================================================================

const $ = (id) => document.getElementById(id);
const echapper = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

const Ecran = {
  outil: "regarder", choisie: null, plante: null, graine: null, onglet: "creatures", dernier: 0, tSauve: 0, tFiche: 0, file: [], tMessage: 0,

  demarrer() {
    Son.lire();
    const retour = Vie.charger();
    Rendu.init($("bac"), $("bac3d"));
    this.brancher();
    this.majBoutons();
    const amis = Ame.bonjour();
    if (amis.length) this.message(`${Vie.nom(amis[0])} vient te dire bonjour.`, 5);
    if (retour) this.resume(retour);
    else if (!Object.keys(Vie.d.especes).length) this.message("Deux œufs reposent sur le sable. Ils vont bientôt éclore.", 9);
    this.dernier = performance.now();
    requestAnimationFrame((t) => this.boucle(t));
  },

  boucle(t) {
    const brut = (t - this.dernier) / 1000, dt = Math.min(0.05, Math.max(0, brut));
    this.dernier = t;
    Vie.maj(dt);
    Labo.maj();
    if (this.choisie && !Vie.d.creatures.includes(this.choisie)) this.choisir(null);
    Rendu.dessiner(dt, this.choisie);
    this.majJauge();
    this.majDoigt();
    this.lireEvenements();
    this.tMessage -= dt;
    if (this.tMessage <= 0) this.suivant();
    this.tSauve += dt;
    if (this.tSauve > 5) { this.tSauve = 0; Vie.sauver(); }
    this.tFiche += dt;
    if (this.tFiche > 0.5) { this.tFiche = 0; this.majFiche(); this.majPlante(); this.majBoutons(); if (!$("panneau-labo").classList.contains("cache")) Labo.bouton(); }
    requestAnimationFrame((x) => this.boucle(x));
  },

  // ----- Ce qui se passe dans l'eau -----
  lireEvenements() {
    for (const e of Vie.evenements.splice(0)) {
      if (e.type === "graine") { if (!this.graineDite) { this.graineDite = true; this.message("Une graine flotte. Touche-la pour la prendre.", 5); } continue; }
      const c = e.c, nom = Vie.nom(c);
      if (e.type === "decouverte") {
        Rendu.eclat(c, c.g.legende ? 90 : 34); Son.decouverte();
        this.message(`${c.g.legende ? "Espèce légendaire" : "Nouvelle espèce"} : ${Genes.nom(e.info)} !${this.recompenses([e])}`, c.g.legende ? 9 : 6);
      } else if (e.type === "naissance") { Rendu.eclat(c, 14); Son.naissance(); this.message(c.g.legende || c.nom ? `Naissance : ${nom}.` : `Une ${nom} est née.`, 3.5); }
      else if (e.type === "oeuf") { Rendu.eclat(c, 10); Son.naissance(); this.message(`Un œuf ! Parents : ${c.parents.map(Vie.nomParent).join(" et ")}.`, 4); }
      else if (e.type === "lien") { Rendu.eclat(c, 26); Son.decouverte(); this.message(`${nom} : ${e.info.toLowerCase()}.`, 4.5); }
      else if (e.type === "amies") { Rendu.eclat(c, 12); Rendu.eclat(e.info, 12); Son.marque(); this.message(`${nom} et ${Vie.nom(e.info)} sont amies.`, 4.5); }
      else if (e.type === "rivales") this.message(`${nom} et ${Vie.nom(e.info)} ne se supportent plus.`, 4.5);
      else if (e.type === "visite") this.message("Un œuf inconnu tombe dans ton aquarium.", 4.5);
      else if (e.type === "miam") { Rendu.bulle(c.x * Rendu.ech, c.y * Rendu.ech, 2.5); if (e.info && !e.info.plancton) Rendu.miettes(e.info.x * Rendu.ech, e.info.y * Rendu.ech, e.info.faim); }
      else if (e.type === "mort") { Rendu.eclat(c, 8); Son.mort(); this.message(`${nom} ${e.info === "faim" ? "est morte de faim" : e.info === "mangée" ? "a été mangée" : "est morte de vieillesse"}.`, 4); }
    }
  },
  // Une légendaire rapporte plus, et ne compte pas dans la limite du jour
  recompenses(l) {
    const leg = l.filter((e) => e.info[0] === "L").length, autres = this.recompense(l.length - leg);
    if (!leg) return autres;
    Plateforme.ajouterCredits(leg * LEGENDE.jetons);
    Vie.sauver();
    return ` +${leg * LEGENDE.jetons} jetons.${autres}`;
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
  // Le curseur de la jauge suit la vue ; le nom de l'étage apparaît quand on change d'étage
  // Quand la vue glisse, le doigt immobile vise un autre endroit de l'eau
  majDoigt() { if (Vie.doigt && this.pointeur) Vie.doigt = Rendu.monde(this.pointeur.x, this.pointeur.y); },
  majJauge() {
    const j = $("jauge"), et = Rendu.etageVu();
    $("jauge-curseur").style.top = `${8 + (j.clientHeight - 16) * Rendu.cam / (REGLAGES.hauteur - 1000)}px`;
    if (this.etage !== undefined && et !== this.etage) {
      const n = $("etage-nom");
      n.textContent = ["La surface", "Le récif", "Les abysses"][et]; n.classList.add("vu");
      clearTimeout(this.tEtage); this.tEtage = setTimeout(() => n.classList.remove("vu"), 1800);
    }
    this.etage = et;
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
    if (r.decouvertes.length) l.push(`${r.decouvertes.length > 1 ? "Nouvelles espèces" : "Nouvelle espèce"} : ${r.decouvertes.map((e) => echapper(Genes.nom(e.info))).join(", ")}.${this.recompenses(r.decouvertes)}`);
    if (r.graines) l.push(`${pluriel(r.graines, "graine")} à planter.`);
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
    if (c) this.choisirPlante(null);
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
    $("fiche-espece").textContent = c.oeuf ? (c.parents && c.parents.length ? `Parents : ${c.parents.map(Vie.nomParent).join(" et ")}` : "Parents inconnus") : Genes.nom(Genes.espece(c.g));
    $("fiche-infos").textContent = c.oeuf ? "Bientôt éclos." : `${c.g.legende ? "Légendaire : ne meurt jamais · " : ""}Génération ${c.gen} · ${Vie.adulte(c) ? "adulte" : "jeune"} · ${min < 1 ? "vient de naître" : `${min} min`} · ${Genes.caractere(c.g)}`;
    $("btn-famille").classList.toggle("cache", c.oeuf && !(c.parents && c.parents.length));
    $("fiche-humeur").textContent = c.oeuf ? "" : HUMEURS[c._humeur] || "Calme";
    $("fiche-lien").style.width = `${c.lien * 100}%`;
    $("fiche-niveau").textContent = c.oeuf ? "" : LIENS[Ame.niveau(c)][1];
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
    $("nb-plantes").textContent = pluriel(Object.values(d.graines).reduce((s, v) => s + v, 0), "graine");
    $("nb-especes").textContent = n;
    $("nb-creatures").textContent = `${pluriel(d.creatures.filter((c) => !c.oeuf).length, "créature")} · ${Vie.nuit() > 0.5 ? "nuit" : "jour"}`;
    $("nom-eau").textContent = EAUX[d.eau].nom;
    for (const b of document.querySelectorAll("[data-outil]")) { b.classList.toggle("actif", b.dataset.outil === this.outil); b.setAttribute("aria-pressed", b.dataset.outil === this.outil); }
    $("btn-son").textContent = Son.muet ? "🔇" : "🔊";
    document.body.dataset.outil = this.outil;
  },

  // ----- Le carnet -----
  // ----- Les plantes -----
  choisirPlante(p) {
    this.plante = p;
    $("fiche-plante").classList.toggle("cache", !p);
    if (!p) return;
    $("plante-nom").textContent = PLANTES[p.type].nom;
    $("plante-effet").textContent = PLANTES[p.type].effet;
    Plantes.portrait($("plante-image"), p.type, p.t);
    this.majPlante();
  },
  majPlante() { const p = this.plante; if (p) $("plante-etat").textContent = p.h >= 1 ? "Adulte" : `Pousse : ${Math.round(p.h * 100)} %`; },
  graines() {
    const l = Object.entries(Vie.d.graines).filter(([, n]) => n > 0);
    $("graines-compte").textContent = `${pluriel(Vie.d.plantes.length, "plante")} sur ${REGLAGES.maxPlantes}. Choisis une graine, puis touche le sable.`;
    $("graines-liste").innerHTML = l.length ? l.map(([t, n]) => `<button data-graine="${t}"><canvas></canvas><b>${PLANTES[t].nom} <small>×${n}</small></b><span>${PLANTES[t].effet}</span></button>`).join("") : "<p>Aucune graine. Les plantes adultes en lâchent de temps en temps.</p>";
    $("panneau-graines").classList.remove("cache");
    for (const b of $("graines-liste").querySelectorAll("button")) Plantes.portrait(b.firstChild, +b.dataset.graine, 130 + b.dataset.graine * 67);
  },
  famille() {
    const c = this.choisie;
    if (!c) return;
    const parents = c.parents || [], amie = Ame.trouver(c.amie), rivale = Ame.trouver(c.rivale), petits = Vie.d.creatures.filter((x) => x.mere === c.id);
    const carte = (nom, i, sous = "") => `<figure><canvas data-p="${i}"></canvas><figcaption>${echapper(nom)}${sous}</figcaption></figure>`;
    $("famille-arbre").innerHTML = `${parents.length ? `<div class="rang">${parents.map((p, i) => carte(Vie.nomParent(p), i, p.p && p.p.length ? `<small>né de ${echapper(p.p.join(" et "))}</small>` : "<small>parents inconnus</small>")).join("")}</div><i></i>` : ""}<div class="rang">${carte(c.oeuf ? c.nom || "Œuf" : Vie.nom(c), "moi", `<small>génération ${c.gen}</small>`)}</div>`;
    const ligne = (titre, x) => (x ? `<button data-aller="${x.id}"><b>${titre}</b> ${echapper(x.oeuf ? x.nom || "Œuf" : Vie.nom(x))}</button>` : "");
    $("famille-liens").innerHTML = ligne("Amie", amie) + ligne("Rivale", rivale) + petits.map((x) => ligne("Petit", x)).join("");
    $("famille-journal").innerHTML = [...c.journal].reverse().map((l) => `<li><small>${new Date(l.q).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</small> ${echapper(l.t)}</li>`).join("");
    $("famille-titre").classList.toggle("cache", !c.journal.length);
    $("panneau-famille").classList.remove("cache");
    for (const cv of $("famille-arbre").querySelectorAll("canvas")) { const g = cv.dataset.p === "moi" ? (c.oeuf ? null : c.g) : parents[cv.dataset.p].g; if (g) Rendu.portrait(cv, g); else cv.remove(); }
  },

  // ----- Le contenu du carnet -----
  carnet() {
    for (const b of document.querySelectorAll("[data-onglet]")) { b.classList.toggle("actif", b.dataset.onglet === this.onglet); b.setAttribute("aria-pressed", b.dataset.onglet === this.onglet); }
    $("panneau-carnet").classList.remove("cache");
    if (this.onglet === "legendes") return this.carnetLegendes();
    if (this.onglet === "plantes") return this.carnetPlantes();
    this.carnetCreatures();
  },
  carnetLegendes() {
    const d = Vie.d, vu = (i) => d.especes[`L${i}`], l = LEGENDES.slice(1);
    $("carnet-compte").textContent = `${l.filter((x, i) => vu(i + 1)).length} sur ${l.length}. Elles naissent au labo, avec la bonne recette.`;
    $("carnet-liste").innerHTML = l.map((x, j) => { const i = j + 1; return `<figure class="${vu(i) ? "legende" : "ombre"}"><canvas data-l="${i}"></canvas><figcaption>${vu(i) ? x.nom : "???"}<small>${x.indice}${!vu(i) && d.essais[i] ? " <b>Recette trouvée : recommence !</b>" : ""}</small></figcaption></figure>`; }).join("");
    const base = { corps: 0, queue: 0, motif: 0, antenne: 0, taille: 1.2, chasse: 0, courage: 1 };
    for (const cv of $("carnet-liste").querySelectorAll("canvas")) { const i = +cv.dataset.l; Rendu.portrait(cv, vu(i) ? vu(i).g : Legendes.gene(i, base), !vu(i)); }
  },
  carnetPlantes() {
    const vues = Vie.d.plantesVues;
    $("carnet-compte").textContent = `${Object.keys(vues).length} sur ${PLANTES.length}. Deux plantes adultes côte à côte peuvent se croiser.`;
    // Pas encore trouvée : on montre seulement l'un des deux parents
    const piste = (t) => { const k = Object.keys(CROISEMENTS).find((x) => CROISEMENTS[x] === t); return k ? `${PLANTES[k.split("-")[1]].nom} + ?` : ""; };
    $("carnet-liste").innerHTML = PLANTES.map((x, t) => `<figure class="${vues[t] ? "" : "ombre"}"><canvas data-t="${t}"></canvas><figcaption>${vues[t] ? x.nom : "???"}<small>${vues[t] ? x.effet : piste(t)}</small></figcaption></figure>`).join("");
    for (const cv of $("carnet-liste").querySelectorAll("canvas")) { const t = +cv.dataset.t; Rendu._ombre = !vues[t]; Plantes.portrait(cv, t, 130 + t * 67); Rendu._ombre = false; }
  },
  carnetCreatures() {
    const e = Object.entries(Vie.d.especes).filter(([k]) => k[0] !== "L").sort((a, b) => b[1].quand - a[1].quand), tout = Object.keys(Vie.d.especes).length, total = CHOIX.corps * CHOIX.queue * CHOIX.motif * CHOIX.antenne;
    const prochaine = REGLAGES.especesParGarde - (tout % REGLAGES.especesParGarde);
    $("carnet-compte").textContent = `${pluriel(e.length, "espèce")} sur ${total}.` + (Vie.gardesMax() < REGLAGES.gardesMax ? ` Encore ${prochaine} pour garder une créature de plus.` : "");
    $("carnet-liste").innerHTML = e.length ? e.map(([cle, x]) => `<figure><canvas data-cle="${cle}"></canvas><figcaption>${Genes.nom(cle)}<small>${x.n} née${x.n > 1 ? "s" : ""}</small></figcaption></figure>`).join("") : "<p>Rien encore. Attends que le premier œuf s'ouvre.</p>";
    for (const cv of $("carnet-liste").querySelectorAll("canvas")) Rendu.portrait(cv, Vie.d.especes[cv.dataset.cle].g);
  },
  eau() {
    $("eau-liste").innerHTML = Object.entries(EAUX).map(([id, x]) => `<button data-eau="${id}" class="${Vie.d.eau === id ? "actif" : ""}"><b>${x.nom}</b><span>${x.texte}</span></button>`).join("");
    $("panneau-eau").classList.remove("cache");
  },

  // ----- Les gestes -----
  toucher(x, y) {
    const p = Rendu.monde(x, y);
    // Une graine qui flotte se prend avec n'importe quel outil
    const s = Vie.graines.find((q) => Math.hypot(q.x - p.x, q.y - p.y) < Math.max(40, 26 / Rendu.ech));
    if (s) {
      Vie.graines = Vie.graines.filter((q) => q !== s);
      const neuve = Vie.ramasser(s.type);
      Rendu.eclat({ x: s.x, y: s.y, g: { t: 84, t2: 130 } }, 18);
      if (neuve) Son.decouverte(); else Son.marque();
      this.message(`${neuve ? "Nouvelle plante" : "Graine"} : ${PLANTES[s.type].nom}.`, neuve ? 5 : 3);
      this.majBoutons(); Vie.sauver();
      return;
    }
    if (this.outil === "nourrir") {
      let y = p.y;
      if (y > REGLAGES.fond - 60 && y < REGLAGES.plafondAbysses + 20 && !Vie.dansFaille(p.x)) y = y < (REGLAGES.fond + REGLAGES.plafondAbysses) / 2 ? REGLAGES.fond - 60 : REGLAGES.plafondAbysses + 20; // pas dans la roche
      if (Vie.nourrir(p.x, Math.min(y, Vie.sol(p.x, y) - 60))) Son.bulle(); else this.message("Plus de nourriture. Elle revient toute seule.", 2.5);
      this.majBoutons();
      return;
    }
    if (this.outil === "planter") {
      if (Rendu.etageVu() !== 1) { this.message("Les plantes poussent sur le sable du récif.", 3); Rendu.allerA(1); return; }
      const refus = Vie.planter(p.x, this.graine);
      if (refus) this.message(refus, 3); else { Son.naissance(); Vie.sauver(); }
      this.outil = "regarder";
      this.majBoutons();
      return;
    }
    // On cherche à l'écran : en 3D, la plus proche de nous gagne quand deux se cachent
    let c = null, best = 1e9;
    for (const b of Vie.d.creatures) {
      const s = Rendu.versEcran(b.x, b.y, b.z), q = Math.hypot(s.x - x, s.y - y), r = (b.oeuf ? 34 : 34 + 34 * Vie.taille(b)) * s.k + 12;
      if (q < r && q / r + b.z * 0.3 < best) { best = q / r + b.z * 0.3; c = b; }
    }
    this.choisir(c);
    let pl = null;
    if (!c) { best = 42 + 8 / Rendu.ech; for (const q of Vie.d.plantes) { const dx = Math.abs(q.x * Vie.largeur - p.x), haut = REGLAGES.fond - 150 * q.h * (q.type === 4 ? 2.5 : 1) - 20; if (dx < best && p.y > haut && p.y < REGLAGES.fond + 50) { best = dx; pl = q; } } }
    this.choisirPlante(pl);
    if (c || pl) Son.bulle();
  },

  // Le doigt glisse sur une créature : une caresse
  glisser(x, y) {
    if (this.outil !== "regarder") return;
    const c = Vie.d.creatures.find((b) => { if (b.oeuf) return false; const s = Rendu.versEcran(b.x, b.y, b.z); return Math.hypot(s.x - x, s.y - y) < (30 + 30 * Vie.taille(b)) * s.k + 8; });
    if (c && Ame.caresser(c)) { Rendu.eclat({ x: c.x, y: c.y, g: { t: 335, t2: 345 } }, 10); Son.caresse(); this.majFiche(); }
  },

  brancher() {
    const bac = $("bac"), ici = (e) => Rendu.monde(e.clientX, e.clientY);
    // La vue penche un peu vers le doigt, comme quand on se décale devant la vitre
    const pencher = (e) => { if (typeof Trois !== "undefined") Trois.vise = { x: borne(e.clientX / innerWidth * 2 - 1, -1, 1), y: borne(e.clientY / innerHeight * 2 - 1, -1, 1) }; };
    bac.addEventListener("pointerdown", (e) => { Son.init(); this.pointeur = { x: e.clientX, y: e.clientY }; Vie.doigt = ici(e); pencher(e); this.toucher(e.clientX, e.clientY); });
    bac.addEventListener("pointermove", (e) => { this.pointeur = { x: e.clientX, y: e.clientY }; Vie.doigt = ici(e); pencher(e); if (e.buttons || e.pointerType === "touch") this.glisser(e.clientX, e.clientY); });
    const partir = (e) => { if (e.type === "pointerleave" || e.pointerType !== "mouse") { Vie.doigt = null; if (typeof Trois !== "undefined") Trois.vise = { x: 0, y: 0 }; } };
    for (const n of ["pointerup", "pointercancel", "pointerleave"]) bac.addEventListener(n, partir);
    // La jauge de profondeur et la molette : le doigt dans l'eau reste pour les caresses
    const jauge = $("jauge"), bas = REGLAGES.hauteur - 1000;
    const viser = (e) => { const r = jauge.getBoundingClientRect(); Rendu.camBut = borne((e.clientY - r.top - 8) / (r.height - 16), 0, 1) * bas; };
    jauge.addEventListener("pointerdown", (e) => {
      e.stopPropagation(); Son.init();
      try { jauge.setPointerCapture(e.pointerId); } catch (x) { /* pointeur déjà parti */ }
      this.glisseJauge = { y: e.clientY, bouge: false, repere: e.target.closest("[data-etage]") };
      jauge.classList.add("actif");
    });
    jauge.addEventListener("pointermove", (e) => {
      e.stopPropagation();
      const g = this.glisseJauge;
      if (!g) return;
      if (Math.abs(e.clientY - g.y) > 6) g.bouge = true;
      if (g.bouge) viser(e);
    });
    for (const n of ["pointerup", "pointercancel"]) jauge.addEventListener(n, (e) => {
      e.stopPropagation();
      const g = this.glisseJauge;
      this.glisseJauge = null; jauge.classList.remove("actif");
      if (g && !g.bouge && n === "pointerup") { if (g.repere) Rendu.allerA(+g.repere.dataset.etage); else viser(e); } // un simple toucher
    });
    jauge.addEventListener("click", (e) => { const b = e.target.closest("[data-etage]"); if (b && e.detail === 0) Rendu.allerA(+b.dataset.etage); }); // au clavier
    bac.addEventListener("wheel", (e) => { e.preventDefault(); Rendu.camBut = borne(Rendu.camBut + (e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY) * 1.2, 0, bas); }, { passive: false });
    for (const b of document.querySelectorAll("[data-outil]")) b.addEventListener("click", () => {
      Son.init();
      if (b.dataset.outil === "planter" && this.outil !== "planter") return this.graines();
      this.outil = this.outil === b.dataset.outil ? "regarder" : b.dataset.outil;
      if (this.outil !== "regarder") { this.choisir(null); this.choisirPlante(null); }
      this.message(this.outil === "nourrir" ? "Touche l'eau pour donner à manger." : "", 2.5);
      this.file = this.file.filter((m) => m.texte);
      this.majBoutons();
    });
    $("graines-liste").onclick = (e) => {
      const b = e.target.closest("[data-graine]");
      if (!b) return;
      this.graine = +b.dataset.graine; this.outil = "planter";
      $("panneau-graines").classList.add("cache");
      this.choisir(null); this.choisirPlante(null);
      this.message("Touche l'endroit où planter.", 2.5);
      this.majBoutons();
    };
    $("btn-labo").onclick = () => { Son.init(); Labo.ouvrir(); };
    Labo.brancher();
    $("famille-liens").onclick = (e) => { const b = e.target.closest("[data-aller]"), c = b && Ame.trouver(+b.dataset.aller); if (c) { $("panneau-famille").classList.add("cache"); this.choisir(c); } };
    $("btn-famille").onclick = () => this.famille();
    $("plante-fermer").onclick = () => this.choisirPlante(null);
    $("btn-deterrer").onclick = () => { if (!this.plante) return; Vie.deterrer(this.plante); Son.marque(); this.message("La graine revient dans ta réserve.", 3); this.choisirPlante(null); this.majBoutons(); Vie.sauver(); };
    for (const b of document.querySelectorAll("[data-onglet]")) b.onclick = () => { this.onglet = b.dataset.onglet; this.carnet(); };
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
      if (ouvert) ouvert.classList.add("cache"); else { this.choisir(null); this.choisirPlante(null); this.outil = "regarder"; this.majBoutons(); }
    });
    addEventListener("resize", () => Rendu.taille());
    // On quitte la page : on note l'heure. On revient : la vie a continué.
    let parti = 0;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { parti = Date.now(); Vie.sauver(); }
      else if (parti) { const r = Vie.rattraper((Date.now() - parti) / 1000); parti = 0; this.dernier = performance.now(); if (r && r.secondes > 900) this.resume(r); Ame.bonjour(); }
    });
    addEventListener("pagehide", () => Vie.sauver());
  },
};
Ecran.demarrer();

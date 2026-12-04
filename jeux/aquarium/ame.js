// =====================================================================
//  L'ÂME DES CRÉATURES — humeurs, lien avec le joueur, amies, rivales, journal. Aucun dessin ici.
//  Sauvegardé sur la créature : lien (0 à 1), amie, rivale, mere (numéros), journal [{q, t}]
// =====================================================================

const AME = {
  repas: 0.012, caresse: 0.03, attente: 15,  // ce que gagne le lien ; secondes entre deux caresses qui comptent
  rencontre: 120,                            // secondes côte à côte pour devenir amies ou rivales
  journal: 16, deuil: 120,
};
const LIENS = [[0.85, "T'adore"], [0.55, "Te fait confiance"], [0.2, "S'habitue à toi"], [0, "Ne te connaît pas"]];
const HUMEURS = {
  dort: "Dort", effrayee: "Effrayée", faim: "Affamée", triste: "Triste", faible: "Fatiguée", aise: "Ravie", fachee: "Fâchée",
  joueuse: "Joueuse", curieuse: "Curieuse", seule: "Se sent seule", contente: "Contente", calme: "Calme",
};

const Ame = {
  completer(c, tous) {
    c.lien = Number.isFinite(c.lien) ? borne(c.lien, 0, 1) : 0;
    c.journal = Array.isArray(c.journal) ? c.journal.filter((l) => l && typeof l.t === "string" && Number.isFinite(l.q)).slice(-AME.journal) : [];
    for (const k of ["amie", "rivale", "mere"]) if (!tous.some((x) => x.id === c[k] && x !== c)) c[k] = 0;
  },
  trouver: (id) => (id ? Vie.d.creatures.find((x) => x.id === id) : undefined),
  noter(c, t) {
    c.journal.push({ q: Date.now(), t });
    if (c.journal.length > AME.journal) c.journal.splice(1, 1); // on garde toujours la naissance
  },
  niveau: (c) => LIENS.findIndex(([v]) => c.lien >= v),
  // Le lien monte, jamais ne baisse
  attacher(c, v) {
    const avant = this.niveau(c);
    c.lien = Math.min(1, c.lien + v);
    const n = this.niveau(c);
    if (n < avant) { this.noter(c, ["T'adore.", "Te fait confiance.", "Commence à te connaître."][n]); Vie.dire("lien", c, LIENS[n][1]); }
  },
  // Le doigt glisse sur elle
  caresser(c) {
    if (c.oeuf) return false;
    c._reveil = 20;
    if (c._caresse > 0) { c._aise = 2.5; return false; }
    // Une timide qui ne te connaît pas se laisse approcher peu à peu
    c._caresse = AME.attente; c._aise = 3.5;
    this.attacher(c, AME.caresse);
    return true;
  },
  // Elle s'en va (mort ou retour en mer) : les autres le sentent
  partir(c, mort) {
    for (const x of Vie.d.creatures) {
      if (x === c) continue;
      if (x.amie === c.id) { x.amie = 0; x._triste = AME.deuil; this.noter(x, `A perdu son amie ${Vie.nom(c)}.`); }
      if (x.rivale === c.id) x.rivale = 0;
      if (x.mere === c.id) x.mere = 0;
    }
    if (mort) c.amie = c.rivale = 0;
  },
  // L'entente entre deux créatures, toujours la même : 1 amies, -1 rivales, 0 rien
  entente(a, b) {
    const k = ((Math.min(a.id, b.id) * 7919 + Math.max(a.id, b.id) * 10473) % 100) / 100, s = a.g.social + b.g.social;
    return k < 0.09 - s * 0.03 ? -1 : k > 0.75 - s * 0.22 ? 1 : 0;
  },
  rencontrer(a, b, dt) {
    const e = this.entente(a, b);
    if (!e || (e > 0 ? a.amie || b.amie : a.rivale || b.rivale) || a.oeuf || b.oeuf || !Vie.adulte(a) || !Vie.adulte(b)) return;
    a._vus = a._vus || {};
    a._vus[b.id] = (a._vus[b.id] || 0) + dt;
    if (a._vus[b.id] < AME.rencontre) return;
    if (e > 0) { a.amie = b.id; b.amie = a.id; } else { a.rivale = b.id; b.rivale = a.id; }
    for (const [x, y] of [[a, b], [b, a]]) this.noter(x, e > 0 ? `Est devenue amie avec ${Vie.nom(y)}.` : `Ne supporte plus ${Vie.nom(y)}.`);
    Vie.dire(e > 0 ? "amies" : "rivales", a, b);
  },

  // Les envies de la créature : une force, et une allure. Appelé à chaque image.
  envies(c, dt, presse) {
    const g = c.g, r = { x: 0, y: 0, allure: 1 };
    const vers = (cible, f) => { const p = Vie.chemin(c, cible), dx = p.x - c.x, dy = p.y - c.y, q = Math.hypot(dx, dy) || 1; r.x += dx / q * f; r.y += dy / q * f; return q; };
    for (const k of ["_aise", "_triste", "_caresse", "_bonjour", "_effroi", "_bulle", "_jeu"]) c[k] = Math.max(0, (c[k] || 0) - dt);
    c._grogne = Math.max(0, (c._grogne || 0) - dt);

    // Poursuivie : si elle s'en sort, elle s'en souvient
    if (presse === 2.1) { c._effroi = 4; c._chassee = true; }
    else if (c._chassee && !c._effroi) { c._chassee = false; this.noter(c, "A échappé à une chasseuse."); }

    let proche = 1e9;
    for (const b of Vie.d.creatures) {
      if (b === c || b.oeuf) continue;
      const q = Math.hypot(b.x - c.x, b.y - c.y);
      proche = Math.min(proche, q);
      if (q < 130 && b.id > c.id) this.rencontrer(c, b, dt);
    }
    c._seule = proche > 320 ? (c._seule || 0) + dt : Math.max(0, (c._seule || 0) - dt * 3);

    if (!c._dort && presse === 1) {
      const amie = this.trouver(c.amie), rivale = this.trouver(c.rivale), mere = !Vie.adulte(c) && this.trouver(c.mere);
      if (mere && !mere.oeuf) { const q = Math.hypot(mere.x - c.x, mere.y - c.y); if (q > 80) vers(mere, 1.1); if (q > 260) r.allure = 1.3; }
      if (amie) {
        const q = Math.hypot(amie.x - c.x, amie.y - c.y);
        if (q > 90) vers(amie, 0.7);
        // Le jeu : elles tournent l'une autour de l'autre
        if (!c._jeu && q < 170 && c.ventre > 0.5 && Math.random() < dt * 0.04) c._jeu = amie._jeu = 6;
        if (c._jeu) { const dx = amie.x - c.x, dy = amie.y - c.y, l = Math.hypot(dx, dy) || 1; r.x += -dy / l * 2.4 + dx / l * (l > 100 ? 1.2 : -0.4); r.y += dx / l * 2.4 + dy / l * (l > 100 ? 1.2 : -0.4); r.allure = 1.7; }
      } else c._jeu = 0;
      if (rivale) {
        const q = Math.hypot(rivale.x - c.x, rivale.y - c.y);
        if (q < 160) {
          if (!c._grogne && !rivale._grogne && !c._repit) { c._grogne = 3; c._repit = 14; }
          if (c._grogne && g.courage >= rivale.g.courage) { vers(rivale, 2.2); r.allure = 1.8; if (q < 60) c._grogne = 0.1; } // elle charge, sans blesser
          else { vers(rivale, -1.8); r.allure = 1.5; }
        }
      }
      c._repit = Math.max(0, (c._repit || 0) - dt);
      // Le lien : elle vient à ton doigt, puis te suit partout
      const d = Vie.doigt;
      if (d && c.lien >= 0.55) {
        const q = Math.hypot(d.x - c.x, d.y - c.y), loin = c.lien >= 0.85 ? 900 : 480;
        if (q < loin && q > 75) { vers(d, c.lien >= 0.85 ? 2.4 : 1.7); r.allure = 1.4; }
      }
      if (c._bonjour) { const q = vers({ x: Vie.largeur * (0.2 + ((c.id * 0.618) % 1) * 0.6), y: (Rendu.cam ?? 1000) + 330 + ((c.id * 0.37) % 1) * 200 }, 2); r.allure = q > 150 ? 1.6 : 0.8; c.z += (0.05 - c.z) * Math.min(1, dt); }
      if (c._seule > 25 && g.social > 0.5) r.allure *= 0.7;
      if (c._triste) { r.allure *= 0.6; r.y += 0.5; }
      if (c._aise) r.allure *= 0.35;
    }
    const h = this.humeur(c);
    if (h !== c._humeur) { c._humeur = h; if (h !== "calme" && h !== "dort" && h !== "curieuse") c._bulle = 3.5; }
    else if (!c._bulle && Math.random() < dt * 0.03 && ["triste", "seule", "contente", "joueuse"].includes(h)) c._bulle = 3;
    return r;
  },
  humeur(c) {
    if (c._dort) return "dort";
    if (c._effroi) return "effrayee";
    if (c._aise) return "aise";
    if (c.ventre < 0.22) return "faim";
    if (c._triste) return "triste";
    if (c.sante < 0.55) return "faible";
    if (c._grogne) return "fachee";
    if (c._jeu) return "joueuse";
    if (Vie.doigt && (c.g.courage > 0.6 || c.lien >= 0.55) && Math.hypot(Vie.doigt.x - c.x, Vie.doigt.y - c.y) < 300) return "curieuse";
    if (c._seule > 25 && c.g.social > 0.5) return "seule";
    return c.ventre > 0.62 ? "contente" : "calme";
  },
  // Celles qui t'aiment viennent te saluer quand tu arrives
  bonjour() {
    const l = Vie.d.creatures.filter((c) => !c.oeuf && c.lien >= 0.55).sort((a, b) => b.lien - a.lien);
    for (const c of l.filter((x) => Vie.etageDe(x.y) === Rendu.etageVu()).slice(0, 5)) { c._bonjour = 9; c._reveil = 25; } // celles de l'étage que tu regardes
    return l;
  },
};

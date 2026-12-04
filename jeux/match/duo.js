// =====================================================================
//  LE MODE À DEUX — un ami joue le personnage, en vrai, depuis son téléphone.
//  Une personne drague (« toi »), l'autre incarne un profil du jeu.
//  Connexion directe entre les deux navigateurs avec PeerJS (https://peerjs.com),
//  chargé seulement quand on ouvre ce mode. Rien n'est sauvegardé.
// =====================================================================
const Duo = (() => {
  const LIB = "https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js";
  const PREFIXE = "salledesjeux-match-";
  const LETTRES = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const MAX = 160, TOLERANCE = 3;
  const REACS = ["❤️", "😂", "😳", "🙄"];
  const VISAGE_REAC = { "❤️": "amour", "😂": "rire", "😳": "gene", "🙄": "neutre", "🚩": "choc" };
  const NOMS_GESTES = { regarder: "👀 Regarder", main: "🤝 Sa main", bisou: "💋 Embrasser", chez: "🏠 Chez toi ?" };
  const DEMANDES = { regarder: "te regarde dans les yeux, longtemps.", main: "voudrait te prendre la main.", bisou: "voudrait t'embrasser.", chez: "te propose de finir la soirée ensemble." };

  let peer = null, conn = null, minuteurEcrit = 0, dernierEcrit = 0, n = 0;
  let D = null; // l'état de la partie à deux

  function neuf() {
    return {
      ecran: "menu", role: null, code: "", statut: "", erreur: "",
      perso: null, dragueur: "h", cherche: "f",
      msgs: [], flags: 0, visage: "sourire", ecritAutre: false,
      sortiesOuvertes: false, sortie: null, demandeDate: null,
      geste: null, refuses: {}, faits: {}, fin: null, fiche: true,
    };
  }

  // ----- Petits outils -----
  const moi = () => (D.role === "dragueur" ? "d" : "p");
  const P2 = () => (D.perso ? P(D.perso) : null);
  const sys = (t) => D.msgs.push({ id: "s" + n++, de: "s", t });
  const code5 = () => Array.from({ length: 5 }, () => LETTRES[Math.floor(Math.random() * LETTRES.length)]).join("");

  // Garder ce que l'on est en train d'écrire quand l'écran se redessine
  function maj() {
    if (vue.ecran !== "duo") return;
    const i = $("duo-texte"), v = i ? i.value : "", f = i && document.activeElement === i;
    rendre();
    const j = $("duo-texte");
    if (j) { j.value = v; if (f) { j.focus(); j.setSelectionRange(v.length, v.length); } }
  }

  // ----- La connexion -----
  function chargerLib() {
    if (window.Peer) return Promise.resolve();
    return new Promise((oui, non) => {
      const s = document.createElement("script");
      s.src = LIB; s.onload = () => oui(); s.onerror = () => non(new Error("lib"));
      document.head.appendChild(s);
    });
  }
  function couper() {
    try { if (conn) conn.close(); } catch (e) { /* rien */ }
    try { if (peer) peer.destroy(); } catch (e) { /* rien */ }
    conn = null; peer = null;
  }
  function erreur(t) { D.erreur = t; D.statut = ""; D.ecran = D.role === "dragueur" ? "menu" : "rejoindre"; couper(); maj(); }

  async function creer() {
    const g = (localStorage.getItem("match-moi") || "h,f").split(",");
    D.role = "dragueur"; D.dragueur = g[0]; D.cherche = g[1] || "f";
    D.ecran = "salle"; D.statut = "Ouverture de la salle…"; D.erreur = ""; maj();
    try { await chargerLib(); } catch (e) { return erreur("Impossible de charger la connexion. Vérifie ton internet."); }
    const essai = (reste) => {
      D.code = code5();
      peer = new window.Peer(PREFIXE + D.code);
      peer.on("open", () => { D.statut = "En attente de ton ami…"; maj(); });
      peer.on("connection", (c) => {
        if (conn) { c.on("open", () => c.close()); return; } // une seule personne à la fois
        conn = c; brancher();
      });
      peer.on("error", (e) => {
        if (e.type === "unavailable-id" && reste > 0) { try { peer.destroy(); } catch (x) { /* rien */ } essai(reste - 1); }
        else if (!conn) erreur("La connexion a échoué. Réessaie dans un moment.");
      });
    };
    essai(3);
  }

  async function rejoindre(code) {
    code = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);
    if (code.length !== 5) { D.erreur = "Le code a 5 caractères."; return maj(); }
    D.role = "perso"; D.code = code; D.statut = "Connexion…"; D.erreur = ""; maj();
    try { await chargerLib(); } catch (e) { return erreur("Impossible de charger la connexion. Vérifie ton internet."); }
    peer = new window.Peer();
    peer.on("open", () => { conn = peer.connect(PREFIXE + code, { reliable: true }); brancher(); });
    peer.on("error", (e) => erreur(e.type === "peer-unavailable" ? "Aucune salle avec ce code." : "La connexion a échoué. Réessaie."));
  }

  function brancher() {
    conn.on("open", () => {
      D.statut = "";
      if (D.role === "dragueur") { envoyer({ k: "hello", g: D.dragueur, c: D.cherche }); D.ecran = "attente-perso"; }
      maj();
    });
    conn.on("data", recevoir);
    conn.on("close", () => {
      if (D && !D.fin && D.ecran !== "menu") { D.fin = "parti"; D.ecran = "fin"; maj(); }
      conn = null;
    });
  }
  function envoyer(o) { try { if (conn && conn.open) conn.send(o); } catch (e) { /* rien */ } }

  // ----- Ce qui arrive de l'autre (on vérifie tout : ça vient d'ailleurs) -----
  function recevoir(o) {
    if (!D || !o || typeof o !== "object" || typeof o.k !== "string" || D.fin) return;
    const texte = (t) => (typeof t === "string" ? t.slice(0, MAX) : "");
    if (o.k === "hello" && D.role === "perso") {
      D.dragueur = o.g === "f" ? "f" : "h";
      D.cherche = ["f", "h", "fh"].includes(o.c) ? o.c : "fh";
      D.ecran = "choix";
    } else if (o.k === "perso" && D.role === "dragueur") {
      const p = P(o.id);
      if (!p) return;
      D.perso = p.id; D.ecran = "chat";
      sys(`Ton ami incarne ${p.nom}. Dis-lui bonjour 👋`);
    } else if (o.k === "msg") {
      const t = texte(o.t).trim();
      if (!t) return;
      const de = D.role === "dragueur" ? "p" : "d";
      const f = de === "d" ? Math.min(2, Math.max(0, o.f | 0)) : 0;
      D.msgs.push({ id: texte(o.id) || "x" + n++, de, t, f });
      D.ecritAutre = false;
      if (f) ajouterFlags(f);
    } else if (o.k === "reac") {
      const m = D.msgs.find((x) => x.id === o.id);
      if (!m || ![...REACS, "🚩"].includes(o.e)) return;
      m.r = o.e; m.rt = Date.now();
      if (D.role === "dragueur") D.visage = VISAGE_REAC[o.e] || D.visage;
      if (o.e === "🚩") ajouterFlags(1);
    } else if (o.k === "ecrit") {
      D.ecritAutre = true;
      clearTimeout(minuteurEcrit); minuteurEcrit = setTimeout(() => { D.ecritAutre = false; maj(); }, 3500);
    } else if (o.k === "date" && D.role === "perso") {
      if (!sortie(o.s) || D.ecran !== "chat") return;
      D.demandeDate = o.s;
    } else if (o.k === "date-rep" && D.role === "dragueur") {
      const s = D.demandeDate;
      D.demandeDate = null;
      if (o.oui && s) commencerDate(s);
      else sys(`${P2().nom} refuse la sortie.`);
    } else if (o.k === "geste" && D.role === "perso") {
      if (!NOMS_GESTES[o.g] || D.ecran !== "date") return;
      D.geste = o.g;
    } else if (o.k === "geste-rep" && D.role === "dragueur") {
      repGeste(D.geste, !!o.oui);
    } else if (o.k === "insiste") {
      finir("insiste");
    } else if (o.k === "fin-date") {
      finDate();
    } else if (o.k === "bloque") {
      finir("bloque");
    } else if (o.k === "fin") {
      finir("parti");
    }
    maj();
  }

  // ----- Les règles -----
  function ajouterFlags(k) {
    D.flags += k;
    if (D.flags >= TOLERANCE) finir("bloque");
  }
  function finir(pourquoi) {
    if (D.fin) return;
    D.fin = pourquoi; D.ecran = pourquoi === "nuit" ? "nuit" : "fin";
    setTimeout(couper, 1500);
  }
  function commencerDate(s) {
    D.sortie = s; D.ecran = "date"; D.faits = {}; D.refuses = {}; D.geste = null;
    D.visage = "sourire"; D.sortiesOuvertes = false;
    sys(`Ce soir : ${sortie(s).emoji} ${sortie(s).nom}.`);
  }
  function finDate() {
    if (D.ecran !== "date") return;
    D.ecran = "chat"; D.geste = null;
    sys("Fin du date. Vous pouvez continuer à discuter.");
  }
  function repGeste(g, oui) {
    if (!g) return;
    D.geste = null;
    const p = P2();
    if (oui) {
      D.faits[g] = true;
      sys({ regarder: `${p.nom} soutient ton regard 😊`, main: `${p.nom} prend ta main 🤝`, bisou: `${p.nom} t'embrasse 💋`, chez: `${p.nom} dit oui 🌙` }[g]);
      D.visage = g === "regarder" ? "sourire" : "amour";
      if (g === "chez") setTimeout(() => { finir("nuit"); maj(); }, 1600);
    } else {
      D.refuses[g] = true;
      sys(`${p.nom} dit non. N'insiste pas.`);
      D.visage = "gene";
    }
  }

  // ----- Les actions du joueur -----
  function ecrire(t) {
    t = String(t || "").trim().slice(0, MAX);
    if (!t || !conn || D.fin) return;
    // Les red flags évidents comptent tout seuls (insultes, lourdeur, jalousie)
    let f = 0;
    if (D.role === "dragueur") {
      const th = lire(t);
      if (th.includes("insulte")) f = 2;
      else if (th.includes("lourd") || th.includes("controle")) f = 1;
    }
    const id = moi() + Date.now().toString(36) + n++;
    D.msgs.push({ id, de: moi(), t, f });
    envoyer({ k: "msg", id, t, f });
    if (f) ajouterFlags(f);
    maj();
  }
  function ecritEnCours() {
    const t = Date.now();
    if (t - dernierEcrit > 1500) { dernierEcrit = t; envoyer({ k: "ecrit" }); }
  }
  function reagir(e) {
    const autre = D.role === "dragueur" ? "p" : "d";
    const m = [...D.msgs].reverse().find((x) => x.de === autre);
    if (!m) return;
    m.r = e; m.rt = Date.now();
    envoyer({ k: "reac", id: m.id, e });
    if (e === "🚩") ajouterFlags(1);
    maj();
  }

  // ----- Les écrans -----
  function bulles() {
    const m = moi();
    return D.msgs.map((x) => x.de === "s"
      ? `<p class="bulle sys">${echapper(x.t)}</p>`
      : `<p class="bulle ${x.de === m ? "moi" : "lui"}">${echapper(x.t)}${x.f ? ` <span class="flag">${"🚩".repeat(x.f)}</span>` : ""}${x.r ? `<span class="reac${x.rt && Date.now() - x.rt < 600 ? " pop" : ""}">${x.r}</span>` : ""}</p>`).join("")
      + `<p class="bulle lui ecrit ${D.ecritAutre ? "" : "cache"}"><i></i><i></i><i></i></p>`;
  }
  const saisie = (ph) => `<form class="saisie" data-a="duo-form"><input id="duo-texte" autocomplete="off" maxlength="${MAX}" placeholder="${ph}"><button aria-label="Envoyer">➤</button></form>`;
  const barreReac = () => `<div class="duo-reacs">${[...REACS, ...(D.role === "perso" ? ["🚩"] : [])].map((e) => `<button data-a="duo-reac" data-e="${e}" aria-label="Réagir ${e}">${e}</button>`).join("")}</div>`;

  function ecranMenu() {
    return `<div class="accueil duo">
      <h2 class="duo-titre">👥 Avec un ami</h2>
      <p class="doux">Ton ami joue un personnage du jeu, depuis son téléphone. Toi, tu dragues. C'est une vraie personne qui répond.</p>
      ${D.erreur ? `<p class="duo-erreur">${echapper(D.erreur)}</p>` : ""}
      <button class="principal" data-a="duo-creer">Je drague · créer une salle</button>
      <button data-a="duo-rejoindre">Je joue le perso · rejoindre</button>
      <ul class="regles">
        <li>Celui qui drague crée la salle et donne le code à son ami.</li>
        <li>L'ami choisit qui il incarne et lit sa fiche : ses goûts, ce qu'il déteste.</li>
        <li>L'ami réagit, accepte ou refuse les sorties et les gestes. Un non est un non : insister, c'est perdu.</li>
        <li>${TOLERANCE} 🚩 et c'est bloqué. Tout le monde est adulte, rien d'explicite.</li>
      </ul>
      <button class="duo-retour" data-a="duo-quitter">‹ Retour</button>
    </div>`;
  }
  function ecranSalle() {
    return `<div class="accueil duo">
      <h2 class="duo-titre">Ta salle</h2>
      ${D.code && peer && peer.open ? `<p class="doux">Donne ce code à ton ami :</p><p class="duo-code">${D.code}</p>` : ""}
      <p class="info">${echapper(D.statut)}</p>
      <button class="duo-retour" data-a="duo-quitter">Annuler</button>
    </div>`;
  }
  function ecranRejoindre() {
    return `<div class="accueil duo">
      <h2 class="duo-titre">Rejoindre</h2>
      <p class="doux">Tape le code que ton ami voit sur son écran.</p>
      ${D.erreur ? `<p class="duo-erreur">${echapper(D.erreur)}</p>` : ""}
      <form class="saisie" data-a="duo-code"><input id="duo-texte" autocomplete="off" maxlength="5" placeholder="CODE" class="duo-champ-code"><button aria-label="Rejoindre">➤</button></form>
      ${D.statut ? `<p class="info">${echapper(D.statut)}</p>` : ""}
      <button class="duo-retour" data-a="duo-quitter">‹ Retour</button>
    </div>`;
  }
  function ecranAttente(t) {
    return `<div class="vide"><p class="lune">⏳</p><p>${t}</p><button data-a="duo-quitter">Quitter</button></div>`;
  }
  function ecranChoix() {
    const l = PERSONNES.filter((p) => D.cherche.includes(p.g));
    return `<div class="duo-choix"><h2 class="titre">Qui veux-tu incarner ?</h2>
      <p class="doux duo-marge">Ton ami ${D.dragueur === "f" ? "est une fille" : "est un garçon"}. Choisis un profil, tu verras sa fiche.</p>
      <div class="liste">${l.map((p) => `<button class="ligne" data-a="duo-perso" data-id="${p.id}">${avatar(p, "sourire")}<span><b>${p.nom}, ${p.age}</b><small>${echapper(p.metier)}</small></span></button>`).join("")}</div></div>`;
  }
  function fiche(p) {
    const s = (v) => SORTIES.filter((x) => p.sorties[x.id] === v).map((x) => x.emoji + " " + x.court).join(", ") || "—";
    return `<div class="duo-fiche"><p><b>${p.nom}, ${p.age} ans</b> · ${echapper(p.metier)} · ${echapper(p.quartier)}</p>
      <p>${echapper(p.bio)}</p>
      <p>❤️ Aime : ${p.aime.map((t) => NOMS_THEMES[t] || t).join(", ")}</p>
      <p>💢 Déteste : ${p.deteste.map((t) => NOMS_THEMES[t] || ({ lourd: "les gens lourds", ennui: "les gens ennuyeux", controle: "les jaloux", argent: "ceux qui parlent d'argent", vantard: "les vantards" }[t] || t)).join(", ")}</p>
      <p>😍 Sorties préférées : ${s(2)} · 🙅 Jamais : ${[s(-2), s(-1)].filter((x) => x !== "—").join(", ") || "—"}</p>
      <p class="doux">Joue-${p.g === "f" ? "la" : "le"} comme tu veux. Tu peux réagir, mettre un 🚩 ou bloquer.</p></div>`;
  }
  function ecranChat() {
    const p = P2(), dr = D.role === "dragueur";
    const tete = `<header class="haut-conv"><button data-a="duo-quitter" aria-label="Quitter">‹</button><span class="qui">${avatar(p, dr ? D.visage : "sourire")}<b>${dr ? p.nom : `Tu es ${p.nom}`}</b></span>${D.flags ? `<span class="flags">${"🚩".repeat(D.flags)}</span>` : ""}${dr ? "" : `<button class="duo-petit" data-a="duo-fiche">${D.fiche ? "Masquer" : "Ma fiche"}</button>`}</header>`;
    let bas = "";
    if (dr) {
      bas = `${barreReac()}${saisie("Écris ton message…")}
        <button class="proposer" data-a="duo-sorties" ${D.demandeDate ? "disabled" : ""}>${D.demandeDate ? `En attente de sa réponse…` : "📅 Proposer un date"}</button>`;
    } else if (D.demandeDate) {
      const so = sortie(D.demandeDate);
      bas = `<p class="info">On te propose : ${so.emoji} ${so.nom}</p><div class="suggestions"><button class="principal" data-a="duo-date-oui">Accepter</button><button data-a="duo-date-non">Refuser</button></div>`;
    } else {
      bas = `${barreReac()}${saisie(`Réponds en tant que ${p.nom}…`)}<button class="proposer duo-bloquer" data-a="duo-bloquer">⛔ Bloquer</button>`;
    }
    const grille = D.sortiesOuvertes ? `<div class="sorties"><p>Ce soir, on fait quoi ?</p>${SORTIES.map((s) => `<button data-a="duo-sortie" data-s="${s.id}"><span>${s.emoji}</span>${s.nom}</button>`).join("")}<button class="annuler" data-a="duo-sorties">Annuler</button></div>` : "";
    return `<div class="conv">${tete}${!dr && D.fiche ? fiche(p) : ""}<div class="fil">${bulles()}</div><div class="bas">${bas}</div>${grille}</div>`;
  }
  function ecranDateDuo() {
    const p = P2(), dr = D.role === "dragueur", so = sortie(D.sortie);
    let haut = "", bas;
    if (dr) {
      haut = `<div class="gestes">${Object.keys(NOMS_GESTES).map((k) => `<button data-a="duo-geste" data-k="${k}" ${D.faits[k] || D.geste ? "disabled" : ""} class="${D.refuses[k] ? "refuse" : ""}">${k === "chez" && (D.sortie === "maison" || D.sortie === "netflix") ? "🌙 Rester" : NOMS_GESTES[k]}</button>`).join("")}</div>`;
      bas = `${barreReac()}${saisie("Dis quelque chose…")}<button class="proposer" data-a="duo-fin-date">Rentrer</button>`;
    } else if (D.geste) {
      bas = `<p class="info">Ton date ${DEMANDES[D.geste]}</p><div class="suggestions"><button class="principal" data-a="duo-geste-oui">D'accord</button><button data-a="duo-geste-non">Non</button></div>`;
    } else {
      bas = `${barreReac()}${saisie(`Réponds en tant que ${p.nom}…`)}<div class="suggestions"><button data-a="duo-fin-date">Rentrer</button><button class="duo-bloquer" data-a="duo-bloquer">⛔ Bloquer</button></div>`;
    }
    return `<div class="date"><div class="scene">${Visage.decor(D.sortie)}<div class="perso">${Visage.svg(p.visage, dr ? D.visage : "sourire", "grand")}</div><p class="lieu">${so.emoji} ${so.nom} · ${p.nom} ${D.flags ? "🚩".repeat(D.flags) : ""}</p></div>
      <div class="fil">${bulles()}</div>${haut}<div class="bas">${bas}</div></div>`;
  }
  function ecranNuitDuo() {
    const p = P2();
    return `<div class="nuit"><p class="trois">…</p><p class="matin">Fondu au noir.</p><p>${D.role === "dragueur" ? `La nuit avec ${p.nom} reste entre vous.` : "La nuit reste entre vous."}</p><button class="principal" data-a="duo-quitter">Terminer</button></div>`;
  }
  function ecranFin() {
    const p = P2(), dr = D.role === "dragueur", nom = p ? p.nom : "ton ami";
    const t = {
      bloque: dr ? [`${nom} t'a bloqué·e.`, "Trop de 🚩. La prochaine fois, un peu plus de délicatesse."] : ["La conversation est bloquée.", "Trop de 🚩, ou tu as bloqué. Personne n'est obligé de rester."],
      insiste: dr ? ["Tu as insisté.", `${nom} a dit non. Insister, c'est perdu. Toujours.`] : ["Ton date a insisté.", "La partie s'arrête là. Non, c'est non."],
      parti: ["La partie est finie.", "Ton ami a quitté la salle."],
    }[D.fin] || ["Fin.", ""];
    return `<div class="bilan"><h2>${t[0]}</h2><p>${t[1]}</p><button class="principal" data-a="duo-quitter">Retour</button></div>`;
  }

  function ecran() {
    if (!D) D = neuf();
    switch (D.ecran) {
      case "menu": return ecranMenu();
      case "salle": return ecranSalle();
      case "rejoindre": return ecranRejoindre();
      case "attente-perso": return ecranAttente("Ton ami choisit qui il va incarner…");
      case "choix": return ecranChoix();
      case "chat": return ecranChat();
      case "date": return ecranDateDuo();
      case "nuit": return ecranNuitDuo();
      default: return ecranFin();
    }
  }

  // ----- Les clics et les envois -----
  function clic(a, b) {
    if (a === "duo-ouvrir") { couper(); D = neuf(); vue = { ecran: "duo" }; return rendre(); }
    if (!D) return;
    if (a === "duo-quitter") {
      if (conn && !D.fin) envoyer({ k: "fin" });
      setTimeout(couper, 300); D = null; vue = { ecran: "accueil" }; return rendre();
    }
    if (a === "duo-creer") creer();
    else if (a === "duo-rejoindre") { D.ecran = "rejoindre"; D.role = "perso"; D.erreur = ""; maj(); }
    else if (a === "duo-perso" && D.role === "perso") {
      const p = P(b.dataset.id);
      if (!p) return;
      D.perso = p.id; D.ecran = "chat";
      sys(`Tu incarnes ${p.nom}. Attends son premier message, ou lance-toi.`);
      envoyer({ k: "perso", id: p.id }); maj();
    } else if (a === "duo-reac") reagir(b.dataset.e);
    else if (a === "duo-fiche") { D.fiche = !D.fiche; maj(); }
    else if (a === "duo-sorties") { D.sortiesOuvertes = !D.sortiesOuvertes; maj(); }
    else if (a === "duo-sortie" && sortie(b.dataset.s)) {
      D.sortiesOuvertes = false; D.demandeDate = b.dataset.s;
      sys(`Tu proposes : ${sortie(b.dataset.s).emoji} ${sortie(b.dataset.s).nom}`);
      envoyer({ k: "date", s: b.dataset.s }); maj();
    } else if (a === "duo-date-oui" || a === "duo-date-non") {
      const s = D.demandeDate, oui = a === "duo-date-oui";
      D.demandeDate = null;
      envoyer({ k: "date-rep", oui });
      if (oui && s) commencerDate(s); else sys("Tu as refusé la sortie.");
      maj();
    } else if (a === "duo-geste") {
      const g = b.dataset.k;
      if (!NOMS_GESTES[g] || D.geste || D.faits[g]) return;
      if (D.refuses[g]) { envoyer({ k: "insiste" }); finir("insiste"); return maj(); }
      D.geste = g;
      sys(`Tu tentes : ${NOMS_GESTES[g]}…`);
      envoyer({ k: "geste", g }); maj();
    } else if (a === "duo-geste-oui" || a === "duo-geste-non") {
      const g = D.geste, oui = a === "duo-geste-oui";
      if (!g) return;
      D.geste = null;
      envoyer({ k: "geste-rep", oui });
      sys(oui ? `Tu acceptes : ${NOMS_GESTES[g]}` : `Tu refuses : ${NOMS_GESTES[g]}`);
      if (oui && g === "chez") setTimeout(() => { finir("nuit"); maj(); }, 1600);
      maj();
    } else if (a === "duo-fin-date") { envoyer({ k: "fin-date" }); finDate(); maj(); }
    else if (a === "duo-bloquer") { envoyer({ k: "bloque" }); finir("bloque"); maj(); }
  }
  function soumettre(f) {
    const i = $("duo-texte"), t = i ? i.value : "";
    if (f.dataset.a === "duo-code") return rejoindre(t);
    if (i) i.value = "";
    ecrire(t);
  }

  // Bouton de l'accueil
  const bouton = () => `<button data-a="duo-ouvrir">👥 Jouer avec un ami <small>(bêta)</small></button>`;

  // Prévenir l'autre si on ferme la page
  window.addEventListener("pagehide", () => { if (conn && D && !D.fin) envoyer({ k: "fin" }); });
  document.addEventListener("input", (e) => { if (e.target && e.target.id === "duo-texte" && D && conn && (D.ecran === "chat" || D.ecran === "date")) ecritEnCours(); });

  return { ecran, clic, soumettre, bouton };
})();

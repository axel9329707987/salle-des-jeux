// =====================================================================
//  MATCH — le moteur : swipe, messages, sorties, dates, gestes, jours.
//  Les personnes sont dans personnes.js, tout ce qu'on dit dans textes.js.
// =====================================================================

const REGLES = {
  cle: "match-v1", cleRecords: "match-records",
  jours: 14, messagesParJour: 5, cartesDepart: 4, cartesParJour: 2,
  toursDate: 5, decouverte: 0.35, decouverteNuit: 0.6,
  seuils: { regarder: 35, main: 55, bisou: 70, chez: 82 },
  jetonsDate: 5, jetonsNuit: 20,
};

const $ = (id) => document.getElementById(id);
const echapper = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const hasard = (l) => l[Math.floor(Math.random() * l.length)];
const melanger = (l) => { const t = [...l]; for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return t; };
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const P = (id) => PERSONNES.find((p) => p.id === id);
const sortie = (id) => SORTIES.find((s) => s.id === id);

let S = null;          // la partie (sauvegardée)
let vue = { ecran: "accueil", id: null, sorties: false };
let occupe = false;    // quelqu'un écrit : on attend

// ----- Les mots : accorder selon qui parle -----
// {a|b} : selon le joueur (a garçon, b fille) · [a|b] : selon la personne · {il} {e} {le} {nom} {te}…
function T(s, p, x = {}) {
  const fille = S && S.moi.g === "f", elle = p && p.g === "f";
  s = s.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (m, a, b) => (fille ? b : a)).replace(/\[([^[\]|]*)\|([^[\]|]*)\]/g, (m, a, b) => (elle ? b : a));
  const v = { il: elle ? "elle" : "il", Il: elle ? "Elle" : "Il", e: elle ? "e" : "", le: elle ? "la" : "le", nom: p ? p.nom : "", te: fille ? "e" : "", ...x };
  return s.replace(/\{(\w+)\}/g, (m, k) => (v[k] === undefined ? m : v[k]));
}

// ----- Comprendre un message écrit -----
const ARGOT = [[/\b(jsuis|jsui|chui|chuis|jsuis)\b/g, "je suis"], [/\bjai\b/g, "j ai"], [/\bjaime\b/g, "j aime"], [/\bjadore\b/g, "j adore"], [/\bslt\b/g, "salut"], [/\bcv\b/g, "ca va"], [/\b(pk|pq|pkoi|pourkoi)\b/g, "pourquoi"], [/\bkoi\b/g, "quoi"], [/\bke\b/g, "que"], [/\b(tfk|tfq)\b/g, "tu fais quoi"], [/\bc\b(?! est)/g, "c est"], [/\bjsp\b/g, "je sais pas"], [/\bmtn\b/g, "maintenant"], [/\bbcp\b/g, "beaucoup"], [/\bqqn\b/g, "quelqu un"], [/\b(ajd|auj)\b/g, "aujourd hui"], [/\b(qaund|qand|quan|kan|quanf)\b/g, "quand"], [/\bdsl\b/g, "desole"], [/\bbjr\b/g, "bonjour"], [/\b(tjr|tjrs)\b/g, "toujours"], [/\b(vrm|vrmt)\b/g, "vraiment"], [/\bqd\b/g, "quand"], [/\bpr\b/g, "pour"], [/\bya\b/g, "il y a"], [/\bstp\b/g, "s il te plait"]];
const normaliser = (s) => ARGOT.reduce((x, [re, v]) => x.replace(re, v), s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’'`]/g, " ").replace(/\s+/g, " "));
const RE = Object.fromEntries(Object.entries(MOTS).map(([k, l]) => [k, new RegExp(`(?:^|[^a-z0-9])(?:${l.join("|")})`)]));
function lire(texte) {
  const n = ` ${normaliser(texte)} `, t = new Set();
  for (const k in RE) if (RE[k].test(n)) t.add(k);
  if (t.has("insulte")) t.delete("compliment");
  const neg = n.match(/(j aime pas|j aime vraiment pas|j aime pas trop|je deteste|je supporte pas|pas fan d|j ai horreur d|ca me saoule|je kiffe pas|j adore pas|pas trop mon truc) ?(du |de la |des |de l |d |le |la |les |l |de )?(\S+( \S+)?)/);
  if (neg) for (const k in RE) if (SUJETS.includes(k) && RE[k].test(" " + neg[3] + " ")) { t.delete(k); t.add("neg_" + k); }
  if (n.trim().length > 5 && /^ ?(aucun|aucune|rien|ni l un|ni l une|ni |pas vraiment|pas trop|jamais|personne)( |$)/.test(n)) t.add("refus");
  if (/(pour toi|avec toi|j ai hate de te (voir|revoir|parler)|tu me manques|je pense (beaucoup |souvent )?a toi|t es (vraiment |trop )?(different|speciale?)|je ferais (n importe quoi|tout)|grace a toi|j (adore|aime bien|aime trop) (te parler|parler avec toi|nos (conv|discussions))|ca me fait (trop |vraiment )?plaisir de te parler|pour tes beaux yeux|tu illumines|tu me fais sourire|tu me rends (fou|folle|dingue)|t es (la|le) (seule?|plus belle|plus beau))/.test(n)) t.add("douceur");
  if (/^ ?(salut|hey|coucou|bonjour|bonsoir|yo|hello|hi|cc|wesh|re|slt)( |$)/.test(n)) t.add("salut");
  if (/(babygirl|baby|bebe|ma belle|mon beau|ma puce|mon chou|mon ange|cherie|cheri|princesse|ma reine|mon roi|beau gosse|ma jolie|ma chere)( |$)/.test(n) && !t.has("lourd")) t.add("surnom");
  if (/j ai reve (de toi|de nous|qu on|que tu|que toi|que nous)/.test(n)) t.add("douceur");
  if (/(😏|😉|😘|😜|tu me donnes des raisons|tu verras|qui sait|tu aimerais bien|ca depend de toi|si tu es sage)/.test(n)) t.add("taquin");
  if (t.has("controle") && /\?/.test(texte) && /(t es|tu es|es tu|tu serais) (un peu )?jalou/.test(n) && !/(tu parles a qui|t etais ou|je veux savoir)/.test(n)) t.delete("controle");
  if (/(a toi de (me )?(dire|voir|deviner)|dis moi toi|toi dis moi|je te laisse deviner|devine|c est toi qui vois|je te retourne la question|toi d abord|c est un secret|mystere|tu le sauras|a ton avis)/.test(n)) t.add("esquive");
  // « tu me manques », « t'es belle » : une phrase qui commence par « tu » n'est pas forcément une question
  const affirme = ["salut", "surnom", "esquive", "douceur", "compliment", "insulte", "lourd", "cru", "taquin", "humour"].some((x) => t.has(x));
  if (/\?/.test(texte) || /^ ?(et toi|est ce|comment|pourquoi|quel|c est quoi)/.test(n) || (!affirme && /^ ?(tu |t |qu|ou )/.test(n))) t.add("question");
  if (!t.size && /^ ?(ok|oui|non|ouais|ouai|bof|cool|ah|dac|d accord|k|mh|hm|ouep|grave|trop|ah bon)\W* ?$/.test(n)) t.add("ennui");
  if (n.trim().length <= 3 && !t.has("humour")) t.add("ennui");
  return [...t];
}

// ----- Ce que la personne en pense -----
function juger(p, r, themes) {
  let delta = 0, flags = 0, cle = "ok", th = null;
  for (const t of themes) {
    if (t === "question" || t === "ennui" || t === "salut") continue;
    if (t === "surnom") { const chaud = r.inter >= 60 || r.dates >= 1; delta += chaud ? 4 : -2; if (cle === "ok") cle = chaud ? "surnom" : "surnomTot"; continue; }
    if (t === "insulte") { flags += 2; cle = "insulte"; th = t; }
    else if (t === "lourd") {
      if (p.ton === "cash" && (r.dates >= 1 || r.inter >= 70)) delta += 4; // certaines aiment qu'on soit direct… au bon moment
      else { flags++; if (cle !== "insulte") { cle = "flag"; th = t; } }
    } else if (t === "cru") {
      // Un message cru : ça dépend de qui le reçoit (et du nombre de fois)
      const deja = r.vus.cru || 0, chaud = r.dates >= 1 || r.inter >= 65;
      const amusee = (p.ton === "cash" || p.ton === "drole") && !p.deteste.includes("lourd");
      if (p.deteste.includes("lourd") || deja >= (amusee ? 3 : 1)) { flags++; if (cle !== "insulte") { cle = "flag"; th = "lourd"; } } // elle s'énerve
      else if (amusee) { delta += chaud ? 3 : -1; if (cle === "ok") cle = "cru"; } // « ah, pas mal »
      else { delta -= 6; if (cle === "ok") cle = "choque"; } // elle s'offusque
    } else if (t === "controle") { flags++; if (cle !== "insulte") { cle = "flag"; th = t; } }
    else if (p.deteste.includes(t)) { flags++; if (cle !== "insulte") { cle = "flag"; th = t; } }
    else if (p.aime.includes(t)) {
      const deja = r.vus[t] || 0;
      delta += deja >= 2 ? 4 : 12;
      if (cle === "ok" || cle === "compliment") { cle = "aime"; th = t; }
    } else if (t === "compliment") { delta += r.inter > 45 ? 8 : 3; if (cle === "ok") cle = "compliment"; }
    else if (t === "humour") delta += p.ton === "drole" ? 7 : 3;
    else if (t === "ex" || t === "vantard") delta -= 5;
    else if (t === "refus") delta += 1;
    else if (t === "esquive") delta += p.ton === "cash" || p.ton === "drole" ? 4 : 2;
    else if (t === "douceur") {
      const pret = r.inter >= 50 || r.dates >= 1;
      delta += pret ? 10 : r.inter >= 30 ? 3 : -2;
      if (cle === "ok" || cle === "compliment") { cle = pret ? "douceur" : "douceurTot"; th = t; }
    }
    else if (t.startsWith("neg_")) {
      const x = t.slice(4);
      if (p.aime.includes(x)) { delta -= 3; if (cle === "ok") { cle = "negAime"; th = x; } }
      else if (p.deteste.includes(x)) { delta += 8; if (cle === "ok") { cle = "negDeteste"; th = x; } }
      else delta += 1;
    }
    else if (t === "taquin") delta += p.ton === "doux" ? (r.inter >= 50 ? 4 : 1) : 6;
    else delta += 3;
  }
  if (themes.includes("question")) delta += 5;
  if (themes.includes("ennui") && themes.length === 1) {
    if (p.deteste.includes("ennui")) { flags++; cle = "flag"; th = "ennui"; } else { delta -= 4; cle = "ennui"; }
  }
  if (!themes.length) delta += 1;
  flags = Math.min(2, flags);
  if (flags) delta = -14 * flags;
  return { delta, flags, cle, th };
}
function appliquer(r, res, themes) {
  r.inter = borne(r.inter + res.delta, 0, 100);
  r.flags += res.flags;
  for (const t of themes) { r.vus[t] = (r.vus[t] || 0) + 1; if (t.startsWith("neg_")) r.vus[t.slice(4)] = (r.vus[t.slice(4)] || 0) + 1; }
}
// Les mots qu'elle répond
// Sa propre réponse à la question qu'elle vient de poser (quand on lui dit « et toi ? »)
function sienne(p, q, r, themes = [], texte = "") {
  const th = THEME_Q[q.id];
  if (q.id === "ex") return PETITES.find((x) => x.id === "celib").r(p);
  if (th && p.infos[th] && !r.dits.includes(th)) { r.dits.push(th); parle(r, th); return pioche(r, MOI) + p.infos[th]; }
  const o = q.r.find(([, x]) => x.some((y) => p.aime.includes(y))) || q.r.find(([, x]) => !x.some((y) => p.deteste.includes(y) || y === "controle" || y === "insulte" || y === "vantard" || y === "ennui")) || q.r[0];
  const s = o[0].replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (m, a, b) => (p.g === "f" ? b : a)).replace(/\{te\}/g, p.g === "f" ? "e" : "");
  const mots = normaliser(s).split(/[^a-z0-9]+/).filter((m) => m.length > 2), dit = ` ${normaliser(texte)} `;
  if (mots[0] && dit.includes(` ${mots[0]}`)) return pioche(r, PAREIL);
  return "Moi ? " + s;
}
// « J'habite à Nice, et toi ? » : elle répond sur le même sujet que toi
const MIROIR = [[/(j habite|je vis (a|en|au|dans)|je viens de|je suis de)/, "ou"], [/(je travaille|je bosse|je taffe|je suis etudiant|je suis en (fac|master|licence|bts))/, "metier"], [/j ai (un|une|des|deux) (chien|chat|lapin|animal|hamster|chiot)/, "animal"], [/j ecoute/, "musique"], [/(je fais du|je fais de la|je pratique|je joue au)/, "sport"], [/(je regarde|mon film|ma serie)/, "film"], [/(mon plat|je mange|j adore manger)/, "plat"], [/(je suis celib|je suis seul)/, "celib"], [/j ai [0-9]+ ans/, "age"], [/(ma couleur|je prefere le (bleu|rouge|vert|noir|jaune|rose|violet))/, "couleur"]];
const miroir = (n) => { const m = MIROIR.find(([re]) => re.test(n)); return m && PETITES.find((x) => x.id === m[1]); };
// Ce qui parle de la même chose
const PETITE_TH = { plat: "bouffe", film: "cinema", musique: "musique", animal: "animaux", sport: "sport", voyage: "voyage", metier: "travail" };
const Q_PETITE = { plat: "plat", voyage: "voyage", animal: "animal", musique: "musique", boulot: "metier", ex: "celib", film: "film", sport: "sport" };
const Q_RE = { we: /week ?end/, dimanche: /dimanche/, talent: /talent/, reve: /(ton|tes) reves?( |$)/, jaloux: /jalou/, ami: /(tes potes|tes amis|tes copines|tes copains).*(diraient|disent|pensent)/, matin: /matin ou (du )?soir|soir ou (du )?matin/, plage: /mer ou (la )?montagne|montagne ou (la )?mer/, ananas: /ananas/, kdo: /cadeau/, soiree: /pire soiree/, nul: /(rend|rendent) (fou|folle|ouf)|t enerve/ };
// Est-ce qu'on a déjà parlé de cette question ? (posée par elle, par toi, ou le sujet déjà abordé)
function dejaParle(r, q) {
  const th = THEME_Q[q.id], pe = Q_PETITE[q.id];
  return r.dits.includes("q:" + q.id) || (pe && r.dits.includes("p:" + pe)) || (th && (r.vus[th] || r.dits.includes(th)));
}
// Une question écrite par toi, déjà posée avec d'autres mots ?
function dejaDemande(r, n) {
  const mots = [...new Set(n.split(/[^a-z0-9]+/).filter((m) => m.length > 2))];
  r.demandes = r.demandes || [];
  const deja = mots.length >= 2 && r.demandes.some((d) => { const m2 = d.split(" "), com = m2.filter((x) => mots.includes(x)).length; return com >= Math.max(2, Math.ceil(0.7 * Math.max(mots.length, m2.length))); });
  if (mots.length >= 2) r.demandes.push(mots.join(" "));
  if (r.demandes.length > 30) r.demandes.shift();
  return deja;
}
// Répondre, en se souvenant de ce qu'on a déjà dit
function redire(p, r, cles, reponse) {
  const n = Math.max(0, ...cles.map((c) => r.dits.filter((x) => x === c).length));
  cles.forEach((c) => r.dits.push(c));
  if (n >= 2) { r.inter = borne(r.inter - 6, 0, 100); return pioche(r, AGACE[p.ton]); }
  const txt = reponse();
  return n === 1 ? pioche(r, DEJA[p.ton]) + txt : txt;
}
const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function avis(p, r, t) {
  return pioche(r, p.aime.includes(t) ? AVIS_AIME : AVIS_BOF).replace("{S}", majuscule(NOMS_THEMES[t] || t));
}
// Ce que tu racontes sur toi : elle le retient
const MOT = "[a-zàâäéèêëîïôöûüçœ'-]";
function noter(r, texte) {
  const s = (" " + texte.toLowerCase().replace(/[’`]/g, "'") + " ").replace(/\b(jsuis|jsui|chui|chuis)\b/g, "je suis").replace(/\bjai\b/g, "j'ai").replace(/\bjaime\b/g, "j'aime").replace(/\bjadore\b/g, "j'adore").replace(/\bjhabite\b/g, "j'habite"), f = (r.faits = r.faits || {}), nouveaux = [];
  const garde = (k, v) => { v = (v || "").trim().replace(/[.,!?;:]+$/, ""); if (v && v.length < 30 && (!f[k] || f[k].v !== v)) { f[k] = { v, n: r.n, jour: S.jour }; nouveaux.push(k); } };
  let m;
  if ((m = s.match(/j'?ai (?:un|une|deux|trois|des) (chien|chienne|chat|chatte|chaton|chiot|lapin|hamster|perroquet|rat|serpent|cheval|poisson|tortue|furet|cochon d'inde)s?\b/))) garde("animal", m[1]);
  if ((m = s.match(/je (?:suis|bosse comme|travaille comme|taffe comme|fais) (?:un |une )?(infirmi[eè]re?|étudiante?|prof|professeure?|développeuse|développeur|dev|serveuse|serveur|vendeuse|vendeur|ingénieure?|avocate?|cuisinière?|cuisinier|coiffeuse|coiffeur|policière?|policier|pompier|comptable|commerciale?|médecin|kiné|chauffeur|livreur|livreuse|architecte|graphiste|photographe|caissière?|caissier|plombier|électricien|mécanicien|boulangère?|boulanger|barman|barmaid|militaire|stagiaire|alternante?|vétérinaire|pharmacienne?|pharmacien|journaliste|youtubeu[rs]e?|streameu[rs]e?)\b/))) garde("metier", m[1]);
  if ((m = s.match(/je suis en (fac|master|licence|bts|prépa|alternance|médecine|droit|école d'\S+)/))) garde("metier", "étudiant");
  if ((m = s.match(/(?:j'?habite|je vis) (?:à |a |au |aux |en |sur |dans le |dans la |dans )([a-zàâäéèêëîïôöûüç][a-zàâäéèêëîïôöûüç'-]+(?: [a-zàâäéèêëîïôöûüç'-]+){0,2}?)(?= depuis| et | mais | avec | pour | chez | c'est| c est| y a| il y|[,.!?]| $)/))) garde("ville", m[1].replace(/\b\w/g, (c) => c.toUpperCase()));
  if ((m = s.match(/je (?:fais|pratique) (?:du |de la |de l'|de l |le |la )?(foot|basket|tennis|rugby|judo|karaté|vélo|yoga|muscu|boxe|hand|volley|ski|surf|skate|natation|running|crossfit|escalade|danse|équitation|badminton|ping-pong|pilates)\b/)) || (m = s.match(/je joue au (foot|basket|tennis|rugby|hand|volley|badminton|ping-pong|golf)\b/))) garde("sport", m[1]);
  else if ((m = s.match(/je joue (?:à|a) ([a-z0-9àâäéèêëîïôöûüç' :-]{2,24}?)(?= en ce moment| depuis| tous| et |[,.!?]| $)/))) garde("jeu", m[1].replace(/^(la |le |les |l')/, "").replace(/\b\w/g, (c) => c.toUpperCase()));
  if ((m = s.match(/je m'?appelle ([a-zàâäéèêëîïôöûüç-]{2,20})/))) garde("prenom", m[1].charAt(0).toUpperCase() + m[1].slice(1));
  if ((m = s.match(/j'?(?:aime|adore|kiffe) (?:trop |grave |beaucoup |bien |vraiment )?((?:le |la |les |l')?[a-zàâäéèêëîïôöûüç]{4,20})/)) && !/j'?(?:aime|adore|kiffe) (?:pas|trop pas|bien pas)/.test(s) && !/^(bien|quand|trop|quoi|comme|cette|vraiment|beaucoup|tellement|parler|discuter)$/.test(m[1])) garde("aime", m[1]);
  if (nouveaux.includes("metier")) r.vus.travail = (r.vus.travail || 0) + 1;
  if (nouveaux.includes("animal")) r.vus.animaux = (r.vus.animaux || 0) + 1;
  if (nouveaux.includes("sport")) r.vus.sport = (r.vus.sport || 0) + 1;
  return nouveaux;
}
// Un souvenir qu'elle peut ressortir (pas tout de suite)
function rappel(r) {
  const f = r.faits || {}; r.rappels = r.rappels || [];
  const k = Object.keys(RAPPELS).find((x) => f[x] && !r.rappels.includes(x) && (S.jour > f[x].jour || r.n - f[x].n >= 3));
  if (!k) return null;
  r.rappels.push(k);
  const v = f[k].v, dx = (/^[aeiouyéèêâîôh]/i.test(v) ? "d'" : "de ") + v;
  return pioche(r, RAPPELS[k]).replace(/\{dx\}/g, dx).replace(/\{x\}/g, v);
}
// Sa réaction sur ta bulle, comme sur les vraies applis
function reaction(res, themes) {
  if (res.flags) return "";
  if (res.cle === "douceur") return "❤️";
  if (res.cle === "douceurTot") return "😳";
  if (res.cle === "aime") return res.delta >= 10 ? "❤️" : "👍";
  if (res.cle === "compliment") return res.delta >= 8 ? "😍" : "😳";
  if (res.cle === "negDeteste") return "🙌";
  if (res.cle === "negAime") return "😕";
  if (res.cle === "ennui") return "🙄";
  if (res.cle === "cru") return "😏";
  if (res.cle === "surnom") return "😊";
  if (res.cle === "surnomTot") return "😅";
  if (res.cle === "choque") return "😳";
  if (themes.includes("humour")) return "😂";
  if (themes.includes("taquin") || themes.includes("esquive")) return "😏";
  if (res.delta >= 8) return "❤️";
  if (res.delta < 0) return "🙄";
  return "";
}
// De quoi elle vient de parler (pour comprendre quand tu rebondis dessus)
function parle(r, th) { r.sujetRecent = { th, n: r.n }; }
// Tirer une phrase sans répéter les dernières
function pioche(r, liste) {
  r.recents = r.recents || [];
  const l = liste.filter((x) => !r.recents.includes(x)), x = hasard(l.length ? l : liste);
  r.recents.push(x); if (r.recents.length > 12) r.recents.shift();
  return x;
}
function repondre(p, r, res, themes, texte = "", avant = null) {
  const ton = TONS[p.ton], R = REAGIT[p.ton], L = [], n = ` ${normaliser(texte)} `;
  // Si tu changes de sujet avec ta propre question, elle laisse tomber la sienne
  const q = avant && !(themes.includes("question") && !ET_TOI.test(n) && !themes.includes("esquive")) && [...QUESTIONS, ...QUESTIONS_DATE].find((x) => x.id === avant);
  if (res.cle === "insulte") L.push(pioche(r, DETESTE.insulte));
  else if (res.cle === "flag") L.push(pioche(r, DETESTE[res.th] || DETESTE.lourd));
  else if (res.cle === "aime") L.push(pioche(r, AIME[res.th] || ton.top));
  else if (res.cle === "compliment") L.push(pioche(r, ton.compliment));
  else if (res.cle === "ennui") L.push(pioche(r, ton.ennui));
  else if (res.cle === "cru") L.push(pioche(r, CRU_AMUSE[p.ton]));
  else if (res.cle === "surnom") L.push(pioche(r, SURNOM[p.ton].ok));
  else if (res.cle === "surnomTot") L.push(pioche(r, SURNOM[p.ton].tot));
  else if (res.cle === "choque") L.push(pioche(r, CRU_CHOQUE[p.ton]));
  else if (res.cle === "douceur") L.push(pioche(r, DOUCEUR[p.ton].ok));
  else if (res.cle === "douceurTot") L.push(pioche(r, DOUCEUR[p.ton].tot));
  else if (res.cle === "negAime") L.push(pioche(r, NEG_AIME).replace("{S}", NOMS_THEMES[res.th]));
  else if (res.cle === "negDeteste") L.push(pioche(r, NEG_DETESTE).replace("{S}", majuscule(NOMS_THEMES[res.th])));
  else if (themes.includes("esquive") && q) L.push(pioche(r, ESQUIVE_JOUEUR[p.ton]));
  else if (themes.includes("taquin") || themes.includes("esquive")) L.push(pioche(r, R.taquin));
  else if (themes.includes("humour")) L.push(pioche(r, R.rire));
  else if (themes.includes("refus")) L.push(pioche(r, R.refus));
  else if (themes.includes("salut") && !q) L.push(pioche(r, SALUT[p.ton]));
  else if (q && !ET_TOI.test(n)) L.push(pioche(r, R.curieux));
  else if (!themes.includes("question")) L.push(pioche(r, res.delta >= 6 ? ton.top : [...ton.ok, ...R.curieux]));
  // Elle donne aussi sa réponse à sa propre question : c'est une conversation, pas un interrogatoire
  if (q && !res.flags && !themes.includes("refus")) { L.push(sienne(p, q, r, themes, texte)); r.dits.push("q:" + q.id); if (q.id === "ex") r.dits.push("p:celib"); }
  if (themes.includes("question") && !res.flags && !(themes.includes("esquive") && q)) {
    const pe = PETITES.find((x) => x.re.test(n)), qq = !pe && QUESTIONS.find((x) => Q_RE[x.id] && Q_RE[x.id].test(n));
    const sujet = themes.find((x) => SUJETS.includes(x) || p.infos[x]), flou = dejaDemande(r, n);
    if (pe) {
      const th = PETITE_TH[pe.id], cles = ["p:" + pe.id];
      if (th && p.infos[th]) cles.push(th);
      if (pe.id === "celib") cles.push("q:ex");
      if (th) parle(r, th);
      L.push(redire(p, r, cles, () => pe.r(p, r, n)));
    } else if (ET_TOI.test(n) && q) { if (themes.includes("refus")) L.push(sienne(p, q, r, themes, texte)); }
    else if (qq) {
      const deja = r.qs.includes(qq.id) && !r.dits.includes("q:" + qq.id) ? "Tu me reposes ma question ? 😄 " : "";
      if (!r.qs.includes(qq.id)) r.qs.push(qq.id);
      L.push(deja + redire(p, r, ["q:" + qq.id], () => sienne(p, qq, r, [], "")));
    } else if (sujet) { L.push(redire(p, r, [sujet], () => p.infos[sujet] || avis(p, r, sujet))); parle(r, sujet); }
    else if (ET_TOI.test(n) && miroir(n)) { const pm = miroir(n); L.push(redire(p, r, ["p:" + pm.id], () => pm.r(p, r, n))); }
    else if (ET_TOI.test(n)) L.push(redire(p, r, ["defaut"], () => p.infos.defaut));
    else {
      // Tu rebondis sur ce qu'elle vient de raconter
      const sr = r.sujetRecent, suite = sr && r.n - sr.n <= 1 && (SUITE[sr.th] || SUITE.general);
      L.push(flou ? DEJA_FLOU[p.ton] : suite ? pioche(r, suite) : pioche(r, ESQUIVE[p.ton]));
    }
  }
  return L.map((x) => T(x, p));
}
const tolerance = (p) => p.tolerance;
const humeur = (r) => (r.inter >= 80 ? "amour" : r.inter >= 55 ? "sourire" : r.inter >= 30 ? "neutre" : "triste");
const emoji = (r) => (r.bloque ? "🚫" : r.inter >= 80 ? "😍" : r.inter >= 55 ? "🙂" : r.inter >= 30 ? "😐" : "🥶");

// =====================================================================
//  MODE IA : l'IA écrit, le jeu garde les règles
// =====================================================================
const TON_IA = {
  doux: "doux, gentil, attentionné, un peu timide",
  cash: "direct, piquant, sûr de toi, tu taquines facilement",
  drole: "drôle, spontané, tu fais des blagues tout le temps",
  chic: "élégant, posé, un peu distant, tu choisis tes mots",
};
// Le jeu sait-il déjà répondre à ce message ? Alors pas besoin de l'IA (plus fiable)
function compris(r, texte, themes) {
  const n = ` ${normaliser(texte)} `;
  if (themes.some((t) => t !== "question" && t !== "ennui")) return true;
  if (PETITES.some((x) => x.re.test(n)) || QUESTIONS.some((x) => Q_RE[x.id] && Q_RE[x.id].test(n))) return true;
  return ET_TOI.test(n) && (!!r.attente || !!miroir(n));
}
function ressentiIA(r) {
  return r.inter >= 80 ? "tu es sous le charme, tu as très envie de le/la revoir" : r.inter >= 55 ? "tu l'aimes bien, tu es attiré(e)" : r.inter >= 30 ? "tu es curieux(se), sans plus pour l'instant" : "tu n'es pas très emballé(e), tu réponds un peu froidement";
}
function messagesIA(p, r) {
  const elle = p.g === "f", fille = S.moi.g === "f", f = r.faits || {};
  const noms = (l) => l.filter((x) => NOMS_THEMES[x]).map((x) => NOMS_THEMES[x]).join(", ");
  const sait = Object.entries(f).map(([k, v]) => ({ prenom: "prénom", metier: "métier", animal: "animal", ville: "habite à", sport: "sport", jeu: "joue à", aime: "aime" }[k] + " : " + v.v)).join(" ; ");
  const humeurs = { fatiguee: "Aujourd'hui tu es fatigué(e).", joyeuse: "Aujourd'hui tu es de très bonne humeur.", conquise: "Hier, votre rendez-vous t'a beaucoup plu.", froide: "Hier, votre rendez-vous était moyen." };
  const systeme = [
    `Tu es ${p.nom}, ${p.age} ans, ${elle ? "une femme" : "un homme"}. Métier : ${p.metier}. Tu vis à Paris, quartier ${p.quartier}.`,
    `Ta bio sur l'appli : « ${p.bio} »`,
    `Ton caractère : ${TON_IA[p.ton]}.`,
    `Tu adores : ${noms(p.aime)}. Tu détestes : ${noms(p.deteste) || "les gens lourds"}${p.deteste.includes("lourd") ? ", les gens lourds" : ""}${p.deteste.includes("ennui") ? ", les gens ennuyeux" : ""}.`,
    `Ce que tu peux raconter sur toi : ${Object.values(p.infos).join(" ")}`,
    `Tu discutes sur une appli de rencontre avec ${fille ? "une fille" : "un garçon"}${f.prenom ? " qui s'appelle " + f.prenom.v : ""}.${sait ? " Ce que tu sais de " + (fille ? "elle" : "lui") + " : " + sait + "." : ""}`,
    `En ce moment, ${ressentiIA(r)}. ${humeurs[r.humeurJ] || ""} ${r.dates ? `Vous êtes déjà sortis ensemble ${r.dates} fois.` : "Vous ne vous êtes jamais vus en vrai."}${r.dateJour && S.jour - r.dateJour <= 1 && r.dateSortie ? ` ${S.jour === r.dateJour ? "Ce soir" : "Hier soir"}, vous étiez ensemble (${sortie(r.dateSortie).nom}) et tu es rentré(e) chez toi ; c'était ${r.dateFin === "super" || r.dateFin === "invite" ? "une très bonne soirée" : "une soirée moyenne"}.` : ""}`,
    "Règles :",
    "- Écris comme par SMS, en français courant, 1 ou 2 phrases courtes (25 mots maximum). Quelques emojis si ça te ressemble.",
    `- Tu es ${p.nom}, une vraie personne. Ne dis jamais que tu es une IA, un robot ou un personnage.`,
    "- Réponds vraiment à ce qu'on vient de te dire, en restant logique avec la conversation. Si tu ne comprends pas, demande ce que ça veut dire.",
    "- Tu peux poser une question pour relancer, mais pas à chaque message.",
    "- Ne propose pas toi-même de rendez-vous et ne donne pas ton numéro.",
    "- Vous êtes tous les deux adultes. Rien de sexuel ni d'explicite : si le message est lourd ou déplacé, tu recadres sèchement.",
    "Réponds seulement avec ton message, sans guillemets ni explication.",
  ].join("\n");
  const hist = r.msgs.filter((x) => x.de === "moi" || x.de === "lui").slice(-14).map((x) => ({ role: x.de === "moi" ? "user" : "assistant", content: x.t }));
  // Les messages d'affilée du même côté sont réunis (certains modèles l'exigent)
  const fusion = [];
  for (const x of hist) { const d = fusion[fusion.length - 1]; if (d && d.role === x.role) d.content += "\n" + x.content; else fusion.push({ ...x }); }
  if (fusion[0] && fusion[0].role === "assistant") fusion.unshift({ role: "user", content: "(Vous venez de matcher sur l'appli.)" });
  return [{ role: "system", content: systeme }, ...fusion];
}
// Lire la sortie de l'IA ; null si elle est inutilisable
function lireIA(txt) {
  if (!txt) return null;
  let rep = String(txt).trim();
  // Au cas où il répond quand même en JSON
  const m = rep.match(/"(?:reponse|response)"\s*:\s*"([^"]+)"/);
  if (m) rep = m[1];
  rep = rep.replace(/^[A-ZÉ][a-zéèëï]+\s*:\s*/, "").replace(/^["«\s]+|["»\s]+$/g, "")
    .replace(/(en tant qu'(IA|intelligence artificielle)|je suis une IA)/gi, "").trim();
  if (!rep || rep.length > 400) return null;
  // L'IA répond en anglais : on ne garde pas
  if ((rep.match(/(^|[^a-z'])(how|are|you|what|the|is|i'm|i am|my|your|and|do|have|it|that|this|with|for|nice|great|good|thanks|sure)(?=[^a-z']|$)/gi) || []).length >= 2) return null;
  // L'IA sort de son personnage (refus d'assistant, vouvoiement…) : on ne garde pas
  if (/(je ne peux pas (vous|t')?\s*aider|je ne peux pas (répondre|continuer)|en tant qu|assistant|intelligence artificielle|mod[eè]le de langage|\bvous\b|\bIA\b)/i.test(rep)) return null;
  return { lignes: rep.split(/\n+/).map((x) => x.trim()).filter(Boolean).slice(0, 2) };
}
// Envoyer un message quand l'IA est prête (les red flags repérés par mots-clés ne passent pas par ici)
async function envoyerIA(id, texte, themes, res) {
  const r = rel(id), p = P(id);
  noter(r, texte);
  const avant = r.attente;
  r.n++; r.jourMsg++; r.attente = null;
  dire(id, "moi", texte, 0);
  const bulle = r.msgs[r.msgs.length - 1];
  rendre();
  await pause(450);
  ecrit(true);
  let lu = null;
  try { lu = lireIA(await IA.parler(messagesIA(p, r))); } catch (e) { console.warn("Mode IA :", e); }
  ecrit(false);
  // Les points viennent toujours des règles du jeu ; l'IA écrit seulement la réponse
  appliquer(r, res, themes);
  const reac = reaction(res, themes);
  // Si l'IA n'a pas répondu correctement, on retombe sur les réponses du jeu
  const lignes = lu ? lu.lignes : repondre(p, r, res, themes, texte, avant);
  if (reac) { bulle.r = reac; bulle.rt = Date.now(); rendre(); await pause(300); }
  for (const l of lignes) { dire(id, "lui", l); rendre(); await pause(450); }
  if (r.flags >= tolerance(p)) bloquer(id, T(hasard(TONS[p.ton].bloque), p));
  else if (r.inter <= 3) bloquer(id, T(hasard(TONS[p.ton].bloque), p));
  else if (r.jourMsg >= REGLES.messagesParJour) dire(id, "lui", T(S.ceSoir && S.ceSoir.id === id ? parTon(p, FIN_SOIR) : hasard(TONS[p.ton].fin), p));
  else if (!/\?/.test(lignes[lignes.length - 1] || "") && Math.random() < 0.3) { await pause(400); poser(id); }
  occupe = false;
  sauver(); rendre();
}
function blocIA() {
  const e = IA.etat, M = IA.MODELES;
  let corps;
  if (e.gpu === false) corps = `<p>Ton navigateur ne peut pas faire tourner l'IA. Il faut Chrome ou Edge récent, sur ordinateur.</p>`;
  else if (e.statut === "charge") corps = `<p>Chargement de l'IA ${M[e.modele].nom.toLowerCase()}… <b>${Math.round(e.progres * 100)} %</b></p><div class="jauge"><i style="width:${Math.round(e.progres * 100)}%"></i></div><p class="petit">${echapper(e.texte.slice(0, 90))}</p>`;
  else if (e.statut === "pret") corps = `<p>✅ IA ${M[e.modele].nom.toLowerCase()} active : les personnes comprennent tout ce que tu écris.</p><button data-a="ia-off">Désactiver</button>`;
  else corps = `${e.erreur ? `<p class="petit">${echapper(e.erreur)}</p>` : ""}<p>Les personnes comprennent vraiment tes messages. Gratuit, tout tourne sur ton ordinateur. Le modèle se télécharge une seule fois.</p>
    <div class="ia-choix"><button data-a="ia-on" data-m="leger">Léger <small>${M.leger.taille}</small></button><button data-a="ia-on" data-m="fort">Meilleur <small>${M.fort.taille}</small></button></div>`;
  return `<div class="ia"><b>🧠 Mode IA <small>bêta</small></b>${corps}</div>`;
}

// ----- La partie -----
function nouvelle(g, cherche) {
  const ids = melanger(PERSONNES.filter((p) => cherche.includes(p.g)).map((p) => p.id));
  // Des groupes d'amis, différents à chaque partie
  const amis = {}, tous = melanger(PERSONNES.map((p) => p.id));
  for (let i = 0; i < tous.length;) {
    const n = Math.random() < 0.5 ? 2 : 3, groupe = tous.slice(i, i + n);
    for (const a of groupe) amis[a] = groupe.filter((b) => b !== a);
    i += n;
  }
  S = { v: 1, moi: { g, cherche }, jour: 1, pile: ids.slice(0, REGLES.cartesDepart), reserve: ids.slice(REGLES.cartesDepart), rel: {}, ceSoir: null, date: null, amis, alertes: [], nuits: [], stats: { dates: 0, nuits: 0, blocages: 0, grilles: 0, matchs: 0 }, fini: false };
  sauver();
}
function sauver() { try { localStorage.setItem(REGLES.cle, JSON.stringify(S)); } catch (e) { /* plein */ } }
function charger() {
  try {
    const d = JSON.parse(localStorage.getItem(REGLES.cle));
    if (d && d.v === 1 && d.rel && Array.isArray(d.pile) && Object.keys(d.rel).every((id) => P(id))) return d;
  } catch (e) { /* illisible */ }
  return null;
}
function records() { try { return JSON.parse(localStorage.getItem(REGLES.cleRecords)) || { parties: 0, nuits: 0 }; } catch (e) { return { parties: 0, nuits: 0 }; } }
function gagner(n) { if (typeof Plateforme !== "undefined") Plateforme.ajouterCredits(n); }

function rel(id) { return S.rel[id]; }
function dire(id, de, t, f = 0) {
  const r = rel(id);
  r.msgs.push({ de, t, f });
  if (de === "lui" && !(vue.ecran === "conv" && vue.id === id)) r.nonLu++;
  r.dernier = S.jour;
}
function bloquer(id, texte) {
  const r = rel(id), p = P(id);
  if (r.bloque) return;
  r.bloque = true; r.attente = null;
  if (texte) dire(id, "lui", texte);
  dire(id, "sys", T("{nom} t'a bloqué{te}.", p));
  S.stats.blocages++;
  if (S.ceSoir && S.ceSoir.id === id) S.ceSoir = null;
}

// ----- Swipe -----
function swiper(oui) {
  const id = S.pile.shift(), p = P(id);
  if (!oui) { sauver(); return rendre(); }
  if (Math.random() < p.match) {
    S.stats.matchs++;
    S.rel[id] = { inter: 30, flags: 0, msgs: [], n: 0, jourMsg: 0, attente: null, qs: [], dits: [], vus: {}, dates: 0, nuit: false, bloque: false, bisou: false, nonLu: 0, dernier: S.jour, sait: {} };
    if (Math.random() < 0.6) { dire(id, "lui", T(p.salut, p)); poser(id); }
    sauver();
    return montrerMatch(p);
  }
  sauver();
  toast(T("Pas de match avec {nom}. Ça arrive.", p));
  rendre();
}
function poser(id, date = false) {
  const r = rel(id), p = P(id), l = (date ? QUESTIONS_DATE : QUESTIONS).filter((q) => !r.qs.includes(q.id) && (date || !dejaParle(r, q)) && (!q.ou || (S.date && q.ou.includes(S.date.sortie))));
  if (!l.length) return null;
  const q = hasard(l);
  r.qs.push(q.id);
  if (!date) { r.attente = q.id; dire(id, "lui", T(q.q, p)); }
  return q;
}
const question = (id) => [...QUESTIONS, ...QUESTIONS_DATE].find((q) => q.id === id);

// ----- Messages -----
async function envoyer(id, texte, themes) {
  const r = rel(id), p = P(id);
  if (occupe || r.bloque || r.jourMsg >= REGLES.messagesParJour || !texte.trim()) return;
  occupe = true;
  themes = themes || lire(texte);
  const res = juger(p, r, themes), premier = r.jourMsg === 0 && S.jour > 1, h = r.humeurJ;
  if (!res.flags) res.delta += { fatiguee: -2, joyeuse: 2, conquise: 3, froide: -2 }[h] || 0;
  if (typeof IA !== "undefined" && IA.pret() && !res.flags && !compris(r, texte, themes)) return envoyerIA(id, texte, themes, res);
  appliquer(r, res, themes);
  const nouveaux = noter(r, texte);
  const avant = r.attente;
  r.n++; r.jourMsg++; r.attente = null;
  dire(id, "moi", texte, res.flags);
  const bulle = r.msgs[r.msgs.length - 1], reac = reaction(res, themes);
  rendre();
  await pause(600);
  ecrit(true); await pause(700 + Math.random() * 700); ecrit(false);
  if (reac) { bulle.r = reac; bulle.rt = Date.now(); rendre(); await pause(350); }
  const lignes = repondre(p, r, res, themes, texte, avant);
  if (nouveaux.includes("prenom") && !res.flags) lignes.unshift(T("Enchanté[|e], " + r.faits.prenom.v + " 😊", p));
  if (premier && HUMEUR_JOUR[h] && !res.flags) lignes.unshift(T(pioche(r, HUMEUR_JOUR[h]), p));
  for (const l of lignes) { dire(id, "lui", l); rendre(); await pause(500); }
  if (r.flags >= tolerance(p)) bloquer(id, T(hasard(TONS[p.ton].bloque), p));
  else if (r.inter <= 3) bloquer(id, T(hasard(TONS[p.ton].bloque), p));
  else if (r.jourMsg >= REGLES.messagesParJour) dire(id, "lui", T(S.ceSoir && S.ceSoir.id === id ? parTon(p, FIN_SOIR) : hasard(TONS[p.ton].fin), p));
  else if (!res.flags && !/\?\s*\S{0,3}$|et toi/i.test(lignes[lignes.length - 1] || "")) {
    const info = Object.keys(p.infos).find((k) => k !== "defaut" && !r.dits.includes(k));
    r.relances = r.relances || [];
    const th = themes.find((x) => RELANCES[x] && !r.relances.includes(x) && !p.deteste.includes(x)), souvenir = Math.random() < 0.35 && rappel(r);
    if (th && Math.random() < 0.6) { r.relances.push(th); await pause(400); dire(id, "lui", T(pioche(r, RELANCES[th]), p)); }
    else if (souvenir) { await pause(400); dire(id, "lui", T(souvenir, p)); }
    else if (!avant && info && Math.random() < 0.35) {
      await pause(600); r.dits.push(info); parle(r, info);
      dire(id, "lui", pioche(r, ANECDOTE)); rendre(); await pause(700); dire(id, "lui", T(p.infos[info], p));
    } else if (Math.random() < (h === "fatiguee" ? 0.35 : 0.7)) { await pause(400); poser(id); }
  }
  occupe = false;
  sauver(); rendre();
}
// Proposer une sortie
async function proposer(id, s) {
  const r = rel(id), p = P(id), so = sortie(s);
  if (occupe || r.bloque || S.ceSoir) return;
  occupe = true; vue.sorties = false;
  dire(id, "moi", `${so.emoji} On se fait ${so.nom.toLowerCase()} ce soir ?`);
  r.attente = null;
  rendre();
  ecrit(true); await pause(1200); ecrit(false);
  const base = p.sorties[s];
  let v = base + (r.inter >= 70 ? 1 : 0) - (r.inter < 40 ? 1 : 0);
  if (base === -2 && !r.nuit) v = -2;
  if ((s === "maison" || s === "netflix") && r.dates + 1 < p.rythme) v = Math.min(v, base - 1);
  v = borne(v, -2, 2);
  const nom = so.court;
  if (r.n < 3) { dire(id, "lui", T(hasard(REPONSE_SORTIE.tot), p)); r.inter -= 2; }
  else if (r.inter < 25) dire(id, "lui", T(hasard(REPONSE_SORTIE.froid), p));
  else if (v === -2) { r.flags++; bloquer(id, T(hasard(REPONSE_SORTIE["-2"]), p, { s: nom })); }
  else if (v === -1) { dire(id, "lui", T(hasard(REPONSE_SORTIE["-1"]), p, { s: nom })); r.inter -= 5; }
  else {
    dire(id, "lui", T(hasard(REPONSE_SORTIE[v]), p, { s: nom[0].toUpperCase() + nom.slice(1) }).replace(/^(.)/, (c) => c.toUpperCase()));
    r.inter = borne(r.inter + v * 4, 0, 100);
    S.ceSoir = { id, sortie: s, envie: v };
    dire(id, "sys", `Date ce soir : ${so.emoji} ${so.nom}.`);
  }
  occupe = false;
  sauver(); rendre();
}

// ----- Le date -----
function commencerDate() {
  const { id, sortie: s, envie } = S.ceSoir, p = P(id);
  S.date = { id, sortie: s, envie, tour: 0, refus: false, faits: {}, log: [], q: null, visage: envie >= 1 ? "sourire" : "neutre", fini: false, fin: null };
  const d = S.date;
  d.log.push({ de: "sys", t: LIEUX[s] }, { de: "lui", t: T(hasard(ARRIVEE[envie] || ARRIVEE["0"]), p) });
  questionDate();
  vue = { ecran: "date" };
  sauver(); rendre();
}
function questionDate() {
  const d = S.date, p = P(d.id);
  const q = d.tour === 2 ? { id: "moment", ...MOMENTS[d.sortie] } : poser(d.id, true);
  if (!q) return finDate();
  d.q = q.id === "moment" ? "moment" : q.id;
  d.log.push({ de: "lui", t: T(q.q, p) });
}
const questionCourante = (d) => (d.q === "moment" ? MOMENTS[d.sortie] : question(d.q));
async function repondreDate(texte, themes) {
  const d = S.date, r = rel(d.id), p = P(d.id);
  if (occupe || d.fini || !texte.trim()) return;
  occupe = true;
  const tape = !themes, g = d.geste;
  d.geste = null;
  themes = themes || lire(texte);
  const res = juger(p, r, themes);
  appliquer(r, res, themes);
  d.log.push({ de: "moi", t: texte, f: res.flags });
  // Juste après un geste, ce que tu dis parle du geste, pas de sa question d'avant
  const bulle = d.log[d.log.length - 1], reac = reaction(res, themes), avant = g && tape ? null : d.q;
  d.q = null;
  d.visage = res.cle === "insulte" ? "fache" : res.flags ? "choc" : res.cle === "aime" ? "rire" : res.cle === "compliment" ? (r.inter >= 60 ? "amour" : "gene") : res.cle === "ennui" ? "triste" : res.cle === "cru" ? "rire" : res.cle === "choque" ? "choc" : humeur(r);
  rendre();
  await pause(900);
  if (reac) { bulle.r = reac; bulle.rt = Date.now(); rendre(); await pause(350); }
  // Une réponse libre au moment du date (la sauce brûle…) : elle réagit à la situation
  const libre = tape && avant === "moment" && !res.flags && res.cle === "ok" && !themes.includes("question") && MOMENTS[d.sortie].libre;
  const apres = g && tape && !res.flags && ["ok", "compliment", "douceur", "douceurTot"].includes(res.cle) && !themes.includes("question") && APRES_GESTE[g.ok ? (g.k === "regarder" ? "regard" : "tendre") : "refus"];
  for (const l of apres ? [T(pioche(r, apres), p)] : libre ? [pioche(r, libre)] : repondre(p, r, res, themes, texte, avant)) { d.log.push({ de: "lui", t: l }); rendre(); await pause(600); }
  d.tour++;
  if (r.flags >= tolerance(p)) {
    d.visage = "fache";
    d.log.push({ de: "sys", t: T("{Il} se lève, prend sa veste et s'en va.", p) });
    bloquer(d.id, T(hasard(TONS[p.ton].bloque), p));
    d.fini = true; d.fin = "parti";
  } else if (d.tour >= REGLES.toursDate) finDate();
  else { await pause(500); d.visage = humeur(r); questionDate(); }
  occupe = false;
  sauver(); rendre();
}
async function geste(k) {
  const d = S.date, r = rel(d.id), p = P(d.id), G = GESTES[k];
  if (occupe || d.fini || d.faits[k]) return;
  occupe = true;
  d.log.push({ de: "moi-geste", t: T(G.nom, p) });
  if (d.refus && k !== "regarder") {
    // Après un non, on n'insiste pas.
    d.visage = "fache";
    d.log.push({ de: "sys", t: T(hasard(INSISTE), p) });
    bloquer(d.id);
    d.fini = true; d.fin = "parti";
    occupe = false; sauver(); return rendre();
  }
  rendre(); await pause(800);
  const chez = d.sortie === "maison" || d.sortie === "netflix" ? 10 : 0;
  const envie = r.inter + d.envie * 4 + (r.dates ? 5 : 0) + (k === "chez" ? chez : 0) + Math.random() * 12 - 6;
  let ok = envie >= REGLES.seuils[k];
  if (k === "bisou" && r.dates + 1 < p.rythme - 1) ok = false;
  if (k === "chez" && (r.dates + 1 < p.rythme || !r.bisou)) ok = false;
  d.log.push({ de: "sys", t: T(hasard(ok ? G.oui : G.non), p) });
  if (k !== "regarder" || ok) d.faits[k] = true;
  d.geste = { k, ok }; // pour qu'elle réagisse au geste si tu lui parles juste après
  if (ok) {
    r.inter = borne(r.inter + { regarder: 4, main: 7, bisou: 10, chez: 0 }[k], 0, 100);
    d.visage = k === "regarder" ? "sourire" : "amour";
    if (k === "bisou") r.bisou = true;
    if (k === "chez") { occupe = false; sauver(); return nuit(); }
  } else {
    d.visage = "gene";
    if (k === "regarder") { r.inter = borne(r.inter - 2, 0, 100); d.faits.regarder = true; }
    else { d.refus = true; r.inter = borne(r.inter - 7, 0, 100); d.log.push({ de: "sys", t: T("{Il} a dit non. N'insiste pas.", p), alerte: true }); }
  }
  occupe = false;
  sauver(); rendre();
}
function finDate() {
  const d = S.date, r = rel(d.id), p = P(d.id);
  r.dates++; S.stats.dates++; gagner(REGLES.jetonsDate); r.dateJour = S.jour; r.dateSortie = d.sortie;
  d.q = null; d.fini = true;
  if (r.inter >= 84 && r.dates >= p.rythme && r.bisou && !d.refus && !r.nuit) { d.log.push({ de: "lui", t: T(hasard(FIN_DATE.invite), p) }); d.fin = "invite"; d.visage = "amour"; }
  else if (r.inter >= 55) { d.log.push({ de: "lui", t: T(hasard(FIN_DATE.super), p) }); d.fin = "super"; d.visage = "sourire"; }
  else if (r.inter >= 25) { d.log.push({ de: "lui", t: T(hasard(FIN_DATE.bof), p) }); d.fin = "bof"; d.visage = "neutre"; }
  else { d.log.push({ de: "lui", t: T(hasard(FIN_DATE.nul), p) }); d.fin = "nul"; d.visage = "triste"; bloquer(d.id); }
  r.dateFin = d.fin;
  // Ses amis l'apprendront peut-être
  for (const f of S.amis[d.id] || []) {
    const rf = rel(f);
    if (rf && !rf.bloque && (rf.dates || rf.nuit) && !rf.sait[d.id] && Math.random() < (r.nuit ? REGLES.decouverteNuit : REGLES.decouverte)) S.alertes.push({ qui: f, ami: d.id });
  }
}
function nuit() {
  const d = S.date, r = rel(d.id), p = P(d.id);
  if (!d.fini) finDate();
  r.nuit = true; r.nuitJour = S.jour;
  S.stats.nuits++; S.nuits.push(p.nom); gagner(REGLES.jetonsNuit);
  d.fini = true; d.fin = "nuit";
  for (const f of S.amis[d.id] || []) { const rf = rel(f); if (rf && !rf.bloque && (rf.dates || rf.nuit) && !rf.sait[d.id] && !S.alertes.some((a) => a.qui === f && a.ami === d.id) && Math.random() < REGLES.decouverteNuit) S.alertes.push({ qui: f, ami: d.id }); }
  sauver();
  vue = { ecran: "nuit", id: d.id };
  rendre();
}

// ----- Le lendemain -----
function lendemain() {
  S.date = null; S.ceSoir = null;
  S.jour++;
  if (S.jour > REGLES.jours) return finir();
  for (const id in S.rel) {
    const r = S.rel[id], p = P(id);
    r.jourMsg = 0;
    if (r.bloque) continue;
    const x = Math.random();
    r.humeurJ = r.dateJour === S.jour - 1 && !r.nuit ? (r.dateFin === "bof" ? "froide" : "conquise") : x < 0.2 ? "fatiguee" : x < 0.4 ? "joyeuse" : null;
    if (r.nuitJour === S.jour - 1) { dire(id, "lui", T(hasard(APRES_NUIT), p)); continue; }
    if (r.dernier < S.jour - 1) {
      r.inter = borne(r.inter - 5, 0, 100);
      if (r.inter <= 8) { dire(id, "sys", T("{nom} ne répond plus. Tu t'es fait ghoster.", p)); r.bloque = true; continue; }
      if (r.inter >= 45 && Math.random() < 0.5) dire(id, "lui", T(hasard(RELANCE), p));
    }
  }
  // Les amis se parlent…
  for (const a of S.alertes.splice(0)) {
    const r = rel(a.qui), p = P(a.qui), ami = P(a.ami);
    if (!r || r.bloque) continue;
    r.sait[a.ami] = 1; S.stats.grilles++;
    dire(a.qui, "lui", T(hasard(DECOUVERTE[p.jaloux]), p, { ami: ami.nom, a: ami.g === "f" ? "e" : "" }));
    if (p.jaloux === "vexe") r.inter = borne(r.inter - 25, 0, 100);
    if (p.jaloux === "furieux") {
      bloquer(a.qui);
      const r2 = rel(a.ami);
      if (r2 && !r2.bloque) {
        r2.sait[a.qui] = 1;
        dire(a.ami, "lui", T(hasard(DECOUVERTE[ami.jaloux]), ami, { ami: p.nom, a: p.g === "f" ? "e" : "" }));
        if (ami.jaloux === "furieux") bloquer(a.ami); else if (ami.jaloux === "vexe") r2.inter = borne(r2.inter - 25, 0, 100);
      }
    }
  }
  S.pile.push(...S.reserve.splice(0, REGLES.cartesParJour));
  sauver();
  vue = { ecran: Object.values(S.rel).some((r) => r.nonLu) ? "liste" : "swipe" };
  rendre();
  toast(`Jour ${S.jour} sur ${REGLES.jours}`);
}
function finir() {
  S.fini = true;
  const rec = records();
  rec.parties++; rec.nuits = Math.max(rec.nuits, S.stats.nuits);
  try { localStorage.setItem(REGLES.cleRecords, JSON.stringify(rec)); } catch (e) { /* plein */ }
  if (typeof Plateforme !== "undefined") Plateforme.enregistrerPartie(S.stats.nuits > 0);
  sauver();
  vue = { ecran: "bilan" };
  rendre();
}

// =====================================================================
//  L'ÉCRAN
// =====================================================================
const avatar = (p, h = "neutre", c = "") => `<span class="avatar ${c}">${Visage.svg(p.visage, h)}</span>`;
function toast(t) { const b = $("toast"); b.textContent = t; b.classList.add("visible"); clearTimeout(toast.t); toast.t = setTimeout(() => b.classList.remove("visible"), 2600); }
function ecrit(oui) { const b = document.querySelector(".ecrit"); if (b) b.classList.toggle("cache", !oui); }
function montrerMatch(p) {
  $("couche").innerHTML = `<div class="match-pop"><p class="titre-match">C'est un match !</p>${avatar(p, "sourire", "grand")}<p>${T("Toi et {nom}, vous vous plaisez.", p)}</p><button class="principal" data-a="ecrire" data-id="${p.id}">Lui écrire</button><button data-a="fermer">Continuer à swiper</button></div>`;
  $("couche").classList.remove("cache");
}

function rendre() {
  const e = $("ecran"), barre = $("barre-jour"), nav = $("onglets");
  if (vue.ecran === "conv") rel(vue.id).nonLu = 0;
  document.body.dataset.ecran = vue.ecran;
  const enJeu = S && !S.fini && ["swipe", "liste", "conv", "profil", "soir"].includes(vue.ecran);
  nav.classList.toggle("cache", !enJeu);
  barre.textContent = S && !S.fini && vue.ecran !== "accueil" ? `Jour ${Math.min(S.jour, REGLES.jours)}/${REGLES.jours}` : "";
  if (enJeu) {
    const nonLus = Object.values(S.rel).reduce((s, r) => s + r.nonLu, 0);
    nav.innerHTML = `<button data-a="aller" data-e="swipe" class="${vue.ecran === "swipe" ? "actif" : ""}">🔥<span>Profils</span></button><button data-a="aller" data-e="liste" class="${["liste", "conv", "profil"].includes(vue.ecran) ? "actif" : ""}">💬<span>Messages</span>${nonLus ? `<i>${nonLus}</i>` : ""}</button><button data-a="aller" data-e="soir" class="${vue.ecran === "soir" ? "actif" : ""}">🌙<span>Ce soir</span>${S.ceSoir ? "<i>1</i>" : ""}</button>`;
  }
  document.body.dataset.ecran = vue.ecran;
  const html = ({ accueil: ecranAccueil, swipe: ecranSwipe, liste: ecranListe, conv: ecranConv, profil: ecranProfil, soir: ecranSoir, date: ecranDate, nuit: ecranNuit, bilan: ecranBilan, duo: () => Duo.ecran() }[vue.ecran])();
  e.innerHTML = html;
  // Seules les nouvelles bulles apparaissent en douceur
  const fil = e.querySelector(".fil"), cle = vue.ecran + vue.id;
  if (fil) {
    const b = fil.querySelectorAll(".bulle:not(.ecrit)");
    if (rendre.cle === cle) for (let i = rendre.n; i < b.length; i++) b[i].classList.add("neuf");
    rendre.cle = cle; rendre.n = b.length;
    fil.scrollTop = fil.scrollHeight;
  } else rendre.cle = null;
  if (vue.ecran === "swipe") brancherCarte();
}

function ecranAccueil() {
  const ancien = charger(), rec = records(), g = (localStorage.getItem("match-moi") || "h,f").split(",");
  return `<div class="accueil">
    <h1>Match<span>♥</span></h1>
    <p class="accroche">Un faux Tinder, des vrais red flags.</p>
    <div class="reglage"><b>Tu es</b><div class="choix" data-choix="g"><button data-v="h" class="${g[0] === "h" ? "actif" : ""}">Un garçon</button><button data-v="f" class="${g[0] === "f" ? "actif" : ""}">Une fille</button></div></div>
    <div class="reglage"><b>Tu cherches</b><div class="choix" data-choix="c"><button data-v="f" class="${g[1] === "f" ? "actif" : ""}">Des filles</button><button data-v="h" class="${g[1] === "h" ? "actif" : ""}">Des garçons</button><button data-v="fh" class="${g[1] === "fh" ? "actif" : ""}">Les deux</button></div></div>
    <button class="principal" data-a="nouvelle">Nouvelle partie</button>
    ${ancien && !ancien.fini ? `<button data-a="continuer">Continuer · jour ${ancien.jour}</button>` : ""}
    ${typeof Duo !== "undefined" ? Duo.bouton() : ""}
    ${typeof IA !== "undefined" ? blocIA() : ""}
    <ul class="regles">
      <li>Swipe, matche, écris. Avec des réponses toutes faites ou tes propres mots.</li>
      <li>Propose une sortie quand tu sens que c'est le moment. Chacun a ses goûts.</li>
      <li>Pendant le date, tente un regard, la main, un baiser… Si on te dit non, n'insiste jamais.</li>
      <li>Trop de 🚩 et tu es bloqué{te}. Et attention : ils se connaissent entre eux.</li>
      <li>Tu as ${REGLES.jours} jours.</li>
    </ul>
    ${rec.parties ? `<p class="record">${rec.parties} partie${rec.parties > 1 ? "s" : ""} · record : ${rec.nuits} nuit${rec.nuits > 1 ? "s" : ""}</p>` : ""}
  </div>`.replace("bloqué{te}", "bloqué·e");
}
function ecranSwipe() {
  const id = S.pile[0];
  if (!id) return `<div class="vide"><p>Plus de profils pour aujourd'hui.</p><p class="doux">De nouvelles personnes arrivent chaque jour.</p><button data-a="aller" data-e="liste">Voir mes messages</button></div>`;
  const p = P(id);
  return `<div class="pile"><article class="carte" id="carte">${avatar(p, "sourire", "photo")}<div class="carte-texte"><h2>${p.nom} <span>${p.age}</span></h2><p class="metier">${p.metier} · ${p.quartier}</p><p>${echapper(p.bio)}</p><p class="tags">${p.aime.slice(0, 3).map((t) => `<span>${NOMS_THEMES[t]}</span>`).join("")}</p></div><b class="tampon non">NON</b><b class="tampon oui">OUI</b></article></div>
  <div class="boutons-swipe"><button class="rond non" data-a="swipe" data-v="0" aria-label="Passer">✕</button><button class="rond oui" data-a="swipe" data-v="1" aria-label="J'aime">♥</button></div>`;
}
function ecranListe() {
  const l = Object.entries(S.rel).sort((a, b) => (b[1].nonLu - a[1].nonLu) || (b[1].dernier - a[1].dernier));
  if (!l.length) return `<div class="vide"><p>Aucun match pour l'instant.</p><button data-a="aller" data-e="swipe">Swiper</button></div>`;
  return `<h2 class="titre">Messages</h2><div class="liste">${l.map(([id, r]) => { const p = P(id), m = r.msgs[r.msgs.length - 1]; return `<button class="ligne ${r.bloque ? "bloque" : ""}" data-a="conv" data-id="${id}">${avatar(p, humeur(r))}<span><b>${p.nom} ${r.nuit ? "♥" : ""}</b><small>${m ? echapper((m.de === "moi" ? "Toi : " : "") + m.t) : "Dis-lui bonjour 👋"}</small></span>${r.nonLu ? `<i>${r.nonLu}</i>` : `<em>${emoji(r)}</em>`}</button>`; }).join("")}</div>`;
}
// Les réponses toutes faites affichées : tirées une fois, gardées jusqu'au message suivant
// (sinon le bouton cliqué ne correspond plus à ce qui part)
function chips(id) {
  const r = rel(id), cle = `${id}|${r.n}|${r.jourMsg}|${S.jour}|${r.attente}`;
  if (chips.cle !== cle) { chips.cle = cle; chips.l = suggestions(id); }
  return chips.l;
}
function suggestions(id) {
  const r = rel(id), p = P(id);
  if (r.attente) return question(r.attente).r.map(([t, th]) => ({ t: T(t, p), th }));
  if (!r.n && !r.msgs.some((m) => m.de === "lui")) return [{ t: "Salut ! Ça va ?", th: ["question"] }, { t: "Ton profil m'a fait rire 😄", th: ["compliment", "humour"] }, { t: "Wesh, t'es bonne toi", th: ["lourd"] }];
  const sujets = melanger(SUJETS.filter((s) => !r.dits.includes(s) && !r.vus[s])).slice(0, 2);
  return [...sujets.map((s) => ({ t: `Et toi, ${NOMS_THEMES[s]}, ça te parle ?`, th: [s, "question"] })), hasard([{ t: "T'as un sourire magnifique", th: ["compliment"] }, { t: "Tu m'as fait rire, j'avoue 😂", th: ["humour"] }, { t: "Et sinon, mon ex…", th: ["ex"] }])];
}
function ecranConv() {
  const id = vue.id, r = rel(id), p = P(id);
  r.nonLu = 0;
  const flags = r.flags ? `<span class="flags">${"🚩".repeat(r.flags)}</span>` : "";
  let bas;
  if (r.bloque) bas = `<p class="info">${T("Tu ne peux plus écrire à {nom}.", p)}</p>`;
  else if (r.jourMsg >= REGLES.messagesParJour) bas = `<p class="info">${T(S.ceSoir && S.ceSoir.id === id ? "{nom} se prépare pour ce soir." : "{nom} est hors ligne. Reviens demain.", p)}</p>${S.ceSoir ? "" : `<button class="proposer" data-a="sorties">📅 Proposer un date</button>`}`;
  else bas = `<div class="suggestions">${chips(id).map((s, i) => `<button data-a="chip" data-i="${i}">${echapper(s.t)}</button>`).join("")}</div>
    <form class="saisie" data-a="ecrire-form"><input id="message" autocomplete="off" maxlength="160" placeholder="Écris ton message…"><button aria-label="Envoyer">➤</button></form>
    <button class="proposer" data-a="sorties" ${S.ceSoir ? "disabled" : ""}>${S.ceSoir ? `Ce soir, tu vois déjà ${P(S.ceSoir.id).nom}` : "📅 Proposer un date"}</button>`;
  const grille = vue.sorties ? `<div class="sorties"><p>Ce soir, on fait quoi ?</p>${SORTIES.map((s) => `<button data-a="sortie" data-s="${s.id}"><span>${s.emoji}</span>${s.nom}</button>`).join("")}<button class="annuler" data-a="sorties">Annuler</button></div>` : "";
  return `<div class="conv"><header class="haut-conv"><button data-a="aller" data-e="liste" aria-label="Retour">‹</button><button class="qui" data-a="profil" data-id="${id}">${avatar(p, humeur(r))}<b>${p.nom}</b></button>${flags}<em>${emoji(r)}</em></header>
    <div class="fil">${r.msgs.map((m) => `<p class="bulle ${m.de}">${echapper(m.t)}${m.f ? ` <span class="flag">${"🚩".repeat(m.f)}</span>` : ""}${m.r ? `<span class="reac${m.rt && Date.now() - m.rt < 600 ? " pop" : ""}">${m.r}</span>` : ""}</p>`).join("")}<p class="bulle lui ecrit cache"><i></i><i></i><i></i></p></div>
    <div class="bas">${bas}</div>${grille}</div>`;
}
function ecranProfil() {
  const p = P(vue.id), r = rel(vue.id);
  return `<div class="profil"><button class="retour" data-a="conv" data-id="${p.id}">‹ Retour</button>${avatar(p, r ? humeur(r) : "sourire", "photo")}<h2>${p.nom} <span>${p.age}</span></h2><p class="metier">${p.metier} · ${p.quartier}</p><p>${echapper(p.bio)}</p><p class="tags">${p.aime.map((t) => `<span>${NOMS_THEMES[t]}</span>`).join("")}</p>${r ? `<p class="doux">${r.dates ? `${r.dates} date${r.dates > 1 ? "s" : ""} ensemble` : "Pas encore de date"}${r.flags ? ` · ${"🚩".repeat(r.flags)}` : ""}</p>` : ""}</div>`;
}
function ecranSoir() {
  if (S.ceSoir) {
    const p = P(S.ceSoir.id), so = sortie(S.ceSoir.sortie);
    return `<div class="soir">${avatar(p, "sourire", "grand")}<h2>Ce soir : ${p.nom}</h2><p>${so.emoji} ${so.nom}</p><button class="principal" data-a="date">Y aller</button></div>`;
  }
  return `<div class="soir"><p class="lune">🌙</p><h2>Personne ce soir</h2><p class="doux">Propose une sortie dans tes messages, ou passe à demain.</p><button class="principal" data-a="lendemain">Passer au lendemain</button></div>`;
}
function ecranDate() {
  const d = S.date, p = P(d.id), r = rel(d.id), so = sortie(d.sortie), q = d.q && questionCourante(d);
  const gestes = Object.keys(GESTES).map((k) => `<button data-a="geste" data-k="${k}" ${d.fini || d.faits[k] ? "disabled" : ""}>${{ regarder: "👀 Regarder", main: "🤝 Sa main", bisou: "💋 Embrasser", chez: d.sortie === "maison" || d.sortie === "netflix" ? "🌙 Rester" : "🏠 Chez toi ?" }[k]}</button>`).join("");
  let bas;
  if (d.fini) {
    bas = d.fin === "invite" ? `<div class="suggestions"><button class="principal" data-a="accepter">Avec plaisir</button><button data-a="rentrer">Pas ce soir</button></div>` : `<button class="principal large" data-a="rentrer">Rentrer</button>`;
  } else if (q) {
    bas = `<p class="rappel">« ${echapper(T(q.q, p))} »</p><div class="suggestions">${q.r.map(([t], i) => `<button data-a="rep" data-i="${i}">${echapper(T(t, p))}</button>`).join("")}</div><form class="saisie" data-a="date-form"><input id="message" autocomplete="off" maxlength="160" placeholder="Ou réponds avec tes mots…"><button aria-label="Envoyer">➤</button></form>`;
  } else bas = `<p class="info">…</p>`;
  return `<div class="date"><div class="scene">${Visage.decor(d.sortie)}<div class="perso">${Visage.svg(p.visage, d.visage, "grand")}</div><p class="lieu">${so.emoji} ${so.nom} · ${p.nom} ${r.flags ? "🚩".repeat(r.flags) : ""} <em>${emoji(r)}</em></p></div>
    <div class="fil">${d.log.map((m) => `<p class="bulle ${m.de} ${m.alerte ? "alerte" : ""}">${echapper(m.t)}${m.f ? ` <span class="flag">${"🚩".repeat(m.f)}</span>` : ""}${m.r ? `<span class="reac${m.rt && Date.now() - m.rt < 600 ? " pop" : ""}">${m.r}</span>` : ""}</p>`).join("")}</div>
    <div class="gestes">${gestes}</div><div class="bas">${bas}</div></div>`;
}
function ecranNuit() {
  const p = P(vue.id);
  return `<div class="nuit"><p class="trois">…</p><p class="matin">${hasard(MATIN)}</p><p>${T("Tu te réveilles à côté de {nom}.", p)}</p><p class="gain">+${REGLES.jetonsNuit} jetons</p><button class="principal" data-a="lendemain">Continuer</button></div>`;
}
function ecranBilan() {
  const s = S.stats, titre = TITRES.find((x) => x.si(s));
  return `<div class="bilan"><p class="doux">${REGLES.jours} jours plus tard…</p><h2>${T(titre.t, null)}</h2><p>${titre.d}</p>
    <ul class="chiffres"><li><b>${s.matchs}</b>matchs</li><li><b>${s.dates}</b>dates</li><li><b>${s.nuits}</b>nuits</li><li><b>${s.blocages}</b>blocages</li><li><b>${s.grilles}</b>fois grillé·e</li></ul>
    ${S.nuits.length ? `<p>Tes nuits : ${S.nuits.map(echapper).join(", ")}.</p>` : ""}
    <button class="principal" data-a="accueil">Nouvelle partie</button></div>`;
}

// ----- Le swipe au doigt -----
function brancherCarte() {
  const c = $("carte");
  if (!c) return;
  let x0 = null, dx = 0;
  c.onpointerdown = (e) => { x0 = e.clientX; c.setPointerCapture(e.pointerId); c.style.transition = "none"; };
  c.onpointermove = (e) => { if (x0 === null) return; dx = e.clientX - x0; c.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; c.classList.toggle("vers-oui", dx > 50); c.classList.toggle("vers-non", dx < -50); };
  c.onpointerup = () => {
    if (x0 === null) return;
    x0 = null; c.style.transition = "";
    if (Math.abs(dx) > 100) { c.style.transform = `translateX(${Math.sign(dx) * 600}px) rotate(${dx / 8}deg)`; const oui = dx > 0; setTimeout(() => swiper(oui), 220); }
    else { c.style.transform = ""; c.classList.remove("vers-oui", "vers-non"); }
    dx = 0;
  };
}

// ----- Les clics -----
document.addEventListener("click", (e) => {
  const ch = e.target.closest("[data-choix] button");
  if (ch) { for (const x of ch.parentElement.children) x.classList.toggle("actif", x === ch); return; }
  const b = e.target.closest("[data-a]");
  if (!b || b.tagName === "FORM") return;
  const a = b.dataset.a, id = b.dataset.id;
  if (a.startsWith("duo-")) return Duo.clic(a, b);
  if (a === "nouvelle") {
    const g = document.querySelector('[data-choix="g"] .actif').dataset.v, c = document.querySelector('[data-choix="c"] .actif').dataset.v;
    try { localStorage.setItem("match-moi", `${g},${c}`); } catch (x) { /* rien */ }
    nouvelle(g, c.split("")); vue = { ecran: "swipe" }; rendre(); toast(`Jour 1 sur ${REGLES.jours}`);
  } else if (a === "continuer") { S = charger(); vue = { ecran: S.date ? "date" : "swipe" }; rendre(); }
  else if (a === "accueil") { vue = { ecran: "accueil" }; rendre(); }
  else if (a === "aller") { vue = { ecran: b.dataset.e }; rendre(); }
  else if (a === "swipe") {
    const c = $("carte");
    if (c) { c.style.transform = `translateX(${b.dataset.v === "1" ? 600 : -600}px) rotate(${b.dataset.v === "1" ? 20 : -20}deg)`; setTimeout(() => swiper(b.dataset.v === "1"), 220); }
  } else if (a === "fermer") { $("couche").classList.add("cache"); }
  else if (a === "ecrire") { $("couche").classList.add("cache"); vue = { ecran: "conv", id }; rendre(); }
  else if (a === "conv") { vue = { ecran: "conv", id }; rendre(); }
  else if (a === "profil") { vue = { ecran: "profil", id }; rendre(); }
  else if (a === "chip") { const s = chips(vue.id)[b.dataset.i]; if (s) envoyer(vue.id, s.t, s.th); }
  else if (a === "sorties") { vue.sorties = !vue.sorties; rendre(); }
  else if (a === "sortie") proposer(vue.id, b.dataset.s);
  else if (a === "date") commencerDate();
  else if (a === "rep") { const q = questionCourante(S.date), [t, th] = q.r[b.dataset.i]; repondreDate(T(t, P(S.date.id)), th); }
  else if (a === "geste") geste(b.dataset.k);
  else if (a === "accepter") nuit();
  else if (a === "rentrer") { if (S.date && S.date.fin === "invite") rel(S.date.id).inter += 3; lendemain(); }
  else if (a === "lendemain") lendemain();
  else if (a === "ia-on") IA.activer(b.dataset.m);
  else if (a === "ia-off") IA.desactiver();
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  if ((e.target.dataset.a || "").startsWith("duo-")) return Duo.soumettre(e.target);
  const f = e.target, t = $("message") && $("message").value.trim().slice(0, 160);
  if (!t) return;
  if (f.dataset.a === "ecrire-form") envoyer(vue.id, t);
  else if (f.dataset.a === "date-form") repondreDate(t);
});

// Au démarrage
if (typeof Plateforme !== "undefined") Plateforme.appliquerCosmetiques();
if (typeof IA !== "undefined") { IA.surChange(() => { if (vue.ecran === "accueil") rendre(); }); IA.possible(); }
rendre();

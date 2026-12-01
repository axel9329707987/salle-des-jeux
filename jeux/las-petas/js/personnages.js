// =====================================================================
//  PERSONNAGES — fiches des personnages + leurs répliques
//  Les personnages sont affichés en 3D par persos3d.js (à partir de la fiche « dessin »).
//  Le portrait SVG ci-dessous ne sert que si le navigateur n'a pas WebGL.
// =====================================================================

// Fabrique un visage à partir d'options (peau, coiffure, lunettes, bouche, accessoires…)
function portrait(o) {
  const peau = o.peau || "#f1c6a0";
  const ombre = o.ombre || "#d9a47c";
  let s = `<svg viewBox="0 0 120 120">`;
  // Vêtements + cou
  s += `<path d="M14 120 Q18 92 60 88 Q102 92 106 120 Z" fill="${o.vetement || "#333"}"/>`;
  if (o.chemise) s += `<path d="M48 90 L60 108 L72 90 Z" fill="${o.chemise}"/>`;
  s += `<rect x="50" y="78" width="20" height="14" fill="${ombre}"/>`;
  // Chapeau à plumes (derrière la tête)
  if (o.coiffure === "plumes") {
    s += `<path d="M60 18 Q40 -6 30 10" stroke="#ff4fd8" stroke-width="5" fill="none"/><path d="M64 16 Q86 -8 96 8" stroke="#ffe14d" stroke-width="5" fill="none"/>`;
  }
  // Brushing XXL (derrière la tête)
  if (o.coiffure === "brushing") {
    const ch0 = o.cheveux || "#ffd75e";
    s += `<ellipse cx="60" cy="50" rx="46" ry="42" fill="${ch0}"/>`;
    s += `<path d="M16 56 Q8 90 24 104 Q30 84 30 66 Z M104 56 Q112 90 96 104 Q90 84 90 66 Z" fill="${ch0}"/>`;
    s += `<path d="M30 30 Q44 18 54 26 M66 22 Q82 16 92 32" stroke="#fff4b0" stroke-width="3" fill="none" opacity="0.8"/>`;
  }
  // Oreilles + tête
  s += `<circle cx="30" cy="58" r="7" fill="${ombre}"/><circle cx="90" cy="58" r="7" fill="${ombre}"/>`;
  s += `<ellipse cx="60" cy="56" rx="30" ry="34" fill="${peau}"/>`;
  if (o.joues) s += `<circle cx="42" cy="66" r="6" fill="#ff7a7a" opacity="0.5"/><circle cx="78" cy="66" r="6" fill="#ff7a7a" opacity="0.5"/>`;
  if (o.barbe) for (let i = 0; i < 28; i++) s += `<circle cx="${40 + (i * 37) % 40}" cy="${70 + (i * 13) % 16}" r="0.9" fill="#3a2a20" opacity="0.7"/>`;

  // Coiffures
  const ch = o.cheveux || "#3a2414";
  switch (o.coiffure) {
    case "chauve": s += `<ellipse cx="50" cy="32" rx="9" ry="5" fill="#fff" opacity="0.55"/><path d="M30 52 Q30 40 34 44 M90 52 Q90 40 86 44" stroke="${ch}" stroke-width="4" fill="none"/>`; break;
    case "crete": s += `<path d="M44 26 L50 0 L56 24 L62 -2 L68 24 L74 2 L76 28 Z" fill="${ch}"/><path d="M32 46 Q34 30 44 26 L76 28 Q86 30 88 46 Q80 36 60 36 Q40 36 32 46 Z" fill="#222"/>`; break;
    case "permanente": for (let i = 0; i < 9; i++) s += `<circle cx="${30 + i * 7.5}" cy="${30 - Math.sin(i / 8 * Math.PI) * 10}" r="9" fill="${ch}"/>`; s += `<circle cx="28" cy="46" r="8" fill="${ch}"/><circle cx="92" cy="46" r="8" fill="${ch}"/>`; break;
    case "plaque": s += `<path d="M30 50 Q28 22 60 20 Q94 20 90 50 Q86 34 60 32 Q40 32 30 50 Z" fill="${ch}"/><path d="M44 26 Q60 22 78 30" stroke="#fff" stroke-width="2" opacity="0.4" fill="none"/>`; break;
    case "casquette": s += `<path d="M28 42 Q30 16 60 16 Q90 16 92 42 Z" fill="${ch}"/><path d="M80 38 Q104 36 110 44 L84 46 Z" fill="${ch}"/><text x="60" y="36" font-size="11" font-weight="bold" text-anchor="middle" fill="#fff">$$</text>`; break;
    case "bob": s += `<path d="M30 40 Q32 14 60 14 Q88 14 90 40 Z" fill="${ch}"/><ellipse cx="60" cy="40" rx="40" ry="7" fill="${ch}"/>`; break;
    case "plumes": s += `<ellipse cx="60" cy="30" rx="44" ry="9" fill="#7a1f8f"/><path d="M36 30 Q38 6 60 6 Q82 6 84 30 Z" fill="#7a1f8f"/><circle cx="74" cy="22" r="5" fill="#ffe14d"/>`; break;
    case "brushing": s += `<path d="M28 46 Q30 18 60 18 Q92 18 92 46 Q84 30 70 36 Q66 26 56 34 Q44 28 28 46 Z" fill="${ch}"/>`; break;
    case "visiere": s +=`<path d="M32 46 Q32 24 60 22 Q88 24 88 46 Q80 32 60 32 Q40 32 32 46 Z" fill="${ch}"/><path d="M28 36 Q60 26 92 36 L96 42 Q60 32 24 42 Z" fill="#0a8a45"/>`; break;
  }

  // Sourcils
  const sc = o.sourcils || ch;
  s += o.mechant
    ? `<path d="M40 40 L52 44 M80 40 L68 44" stroke="${sc}" stroke-width="3.5" stroke-linecap="round"/>`
    : `<path d="M40 42 Q46 38 52 42 M68 42 Q74 38 80 42" stroke="${sc}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  // Yeux / lunettes
  if (o.lunettes === "soleil") {
    s += `<rect x="36" y="46" width="20" height="11" rx="4" fill="${o.verres || "#111"}"/><rect x="64" y="46" width="20" height="11" rx="4" fill="${o.verres || "#111"}"/><path d="M56 50 L64 50" stroke="#111" stroke-width="2"/>`;
    s += `<path d="M39 48 L44 48" stroke="#fff" stroke-width="2" opacity="0.6"/>`;
  } else if (o.maquillage) {
    // Grands yeux maquillés : fard, iris colorés, reflets, cils
    s += `<ellipse cx="46" cy="49" rx="9" ry="6" fill="${o.maquillage}" opacity="0.55"/><ellipse cx="74" cy="49" rx="9" ry="6" fill="${o.maquillage}" opacity="0.55"/>`;
    s += `<ellipse cx="46" cy="52" rx="6" ry="5" fill="#fff"/><ellipse cx="74" cy="52" rx="6" ry="5" fill="#fff"/>`;
    s += `<circle cx="47" cy="52.5" r="3.4" fill="${o.iris || "#3a8fd8"}"/><circle cx="75" cy="52.5" r="3.4" fill="${o.iris || "#3a8fd8"}"/>`;
    s += `<circle cx="47" cy="52.5" r="1.6" fill="#111"/><circle cx="75" cy="52.5" r="1.6" fill="#111"/>`;
    s += `<circle cx="48.3" cy="51.2" r="1" fill="#fff"/><circle cx="76.3" cy="51.2" r="1" fill="#fff"/>`;
    s += `<path d="M39 50 Q46 44 53 49 M67 49 Q74 44 81 50" stroke="#111" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    s += `<path d="M39 50 L36 47 M41 48 L39 44.5 M79 48 L81 44.5 M81 50 L84 47" stroke="#111" stroke-width="1.4" stroke-linecap="round"/>`;
    if (o.grainDeBeaute) s += `<circle cx="70" cy="70" r="1.3" fill="#5a2a1a"/>`;
  } else {
    s += `<circle cx="46" cy="51" r="4.5" fill="#fff"/><circle cx="74" cy="51" r="4.5" fill="#fff"/>`;
    s += `<circle cx="${o.louche ? 48 : 47}" cy="52" r="2.4" fill="#1a1a1a"/><circle cx="${o.louche ? 72 : 75}" cy="52" r="2.4" fill="#1a1a1a"/>`;
    if (o.lunettes === "rondes") s += `<circle cx="46" cy="51" r="9" fill="none" stroke="#c9a24a" stroke-width="2.5"/><circle cx="74" cy="51" r="9" fill="none" stroke="#c9a24a" stroke-width="2.5"/><path d="M55 51 L65 51" stroke="#c9a24a" stroke-width="2"/>`;
    if (o.lunettes === "monocle") s += `<circle cx="74" cy="51" r="9" fill="rgba(255,255,255,0.15)" stroke="#ffd36b" stroke-width="2.5"/><path d="M82 56 Q88 76 80 92" stroke="#ffd36b" stroke-width="1.2" fill="none"/>`;
  }
  // Nez
  s += `<path d="M60 52 Q${o.groNez ? 70 : 65} ${o.groNez ? 68 : 64} 58 66" stroke="${ombre}" stroke-width="3" fill="${o.groNez ? ombre : "none"}" stroke-linecap="round"/>`;
  if (o.nezRouge) s += `<circle cx="62" cy="63" r="6" fill="#e0475b"/>`;
  // Bouche
  if (o.moustache) s += `<path d="M38 72 Q48 64 60 70 Q72 64 82 72 Q78 78 70 74 Q60 72 50 74 Q42 78 38 72 Z" fill="${o.moustache}"/>`;
  switch (o.bouche) {
    case "rouge": s += `<path d="M50 76 Q60 84 70 76 Q60 79 50 76 Z" fill="#d4142f" stroke="#d4142f" stroke-width="2"/>`; break;
    case "dent-or": s += `<path d="M48 75 Q60 86 72 75 Z" fill="#3a0d0d"/><rect x="56" y="75" width="6" height="5" fill="#ffd36b"/><rect x="63" y="75" width="5" height="4" fill="#fff"/>`; break;
    case "dents": s += `<path d="M48 75 Q60 86 72 75 Z" fill="#3a0d0d"/><rect x="52" y="75" width="5" height="5" fill="#f5edc8"/><rect x="61" y="75" width="5" height="6" fill="#e8dca0"/>`; break;
    case "ricane": s += `<path d="M48 76 Q62 82 74 72" stroke="#5a1f1f" stroke-width="3" fill="none" stroke-linecap="round"/>`; break;
    default: s += `<path d="M50 76 Q60 82 70 76" stroke="#5a1f1f" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  }
  if (o.cureDent) s += `<path d="M70 76 L86 70" stroke="#d9b36b" stroke-width="2"/>`;
  if (o.piercing) s += `<circle cx="73" cy="78" r="2.2" fill="none" stroke="#ccc" stroke-width="1.5"/>`;
  // Accessoires
  if (o.noeud) s += `<path d="M48 92 L60 98 L48 104 Z M72 92 L60 98 L72 104 Z" fill="${o.noeud}"/><circle cx="60" cy="98" r="3" fill="${o.noeud}"/>`;
  if (o.chaine) s += `<path d="M42 92 Q60 110 78 92" stroke="#ffd36b" stroke-width="3" fill="none" stroke-dasharray="3 2"/><circle cx="60" cy="104" r="4" fill="#ffd36b"/>`;
  if (o.perles) for (let i = 0; i < 9; i++) s += `<circle cx="${44 + i * 4}" cy="${94 + Math.sin(i / 8 * Math.PI) * 8}" r="2.6" fill="#fff"/>`;
  if (o.paillettes) for (let i = 0; i < 22; i++) s += `<circle cx="${20 + (i * 41) % 82}" cy="${96 + (i * 17) % 22}" r="1.4" fill="#fff" opacity="0.9"/>`;
  if (o.pompons) s += `<g opacity="0.95"><circle cx="10" cy="104" r="12" fill="${o.pompons}"/><circle cx="110" cy="104" r="12" fill="${o.pompons}"/>
    <path d="M2 100 L18 108 M4 112 L16 96 M102 96 L118 112 M100 108 L120 100" stroke="#fff" stroke-width="1.5" opacity="0.7"/></g>`;
  if (o.sueur) s +=`<path d="M86 36 Q90 44 86 46 Q82 44 86 36 Z" fill="#8fd0ff"/><path d="M32 30 Q35 36 32 38 Q29 36 32 30 Z" fill="#8fd0ff"/>`;
  s += `</svg>`;
  return s;
}

// ----- Les personnages -----
const PERSOS = {
  gerard: {
    nom: "Gérard « Ace » Rotin", role: "Croupier. A enterré trois tricheurs. Dans le désert. Vivants.",
    dessin: { coiffure: "chauve", cheveux: "#3a2414", moustache: "#2a1a10", vetement: "#0d5a36", chemise: "#fff", noeud: "#d4142f", sueur: true, joues: true, groNez: true },
  },
  tony: {
    nom: "Tony Montagne", role: "« Dis bonjour à mon p'tit jeton ! » — bluffeur compulsif",
    dessin: { coiffure: "casquette", cheveux: "#c8102e", bouche: "dent-or", chaine: true, barbe: true, vetement: "#1d1d1d", cureDent: true, mechant: true },
  },
  josette: {
    nom: "Mamie Corleone", role: "Te fera une offre que tu ne pourras pas refuser",
    dessin: { coiffure: "permanente", cheveux: "#b48cff", lunettes: "rondes", bouche: "rouge", perles: true, vetement: "#6b2d5c", peau: "#f5d3b8", joues: true },
  },
  kevin: {
    nom: "Kévin Bellefortune", role: "Le Loup de la rue de la Gare. Fait tapis. Toujours.",
    dessin: { coiffure: "crete", cheveux: "#39ff88", lunettes: "soleil", verres: "#ff2e4d", bouche: "ricane", piercing: true, vetement: "#ffe14d" },
  },
  baronne: {
    nom: "Lady Gatsby", role: "Organise des fêtes géantes pour un mec qui ne vient jamais",
    dessin: { coiffure: "plumes", lunettes: "monocle", bouche: "rouge", perles: true, vetement: "#2b0f3a", peau: "#f7dcc8", nezRouge: false, gants: true },
  },
  rocco: {
    nom: "M. Loup, le Nettoyeur", role: "« Je règle les problèmes. » Ne demande pas lesquels.",
    dessin: { coiffure: "plaque", cheveux: "#111", lunettes: "soleil", bouche: "dent-or", chaine: true, vetement: "#26263a", chemise: "#c8102e", mechant: true },
  },
  sandra: {
    nom: "Rain Woman", role: "Compte les cartes. Et les grains de riz. Et tes dettes.",
    dessin: { coiffure: "visiere", cheveux: "#e8b04a", bouche: "ricane", vetement: "#0a8a45", chemise: "#fff", peau: "#e8b48f", ombre: "#c98d68" },
  },
  brenda: {
    nom: "Brenda Paillette", role: "Jumelle n°1 · « Viens jouer avec nous… pour toujours… »",
    dessin: { coiffure: "brushing", cheveux: "#ffd75e", maquillage: "#ff7ad9", iris: "#2f9be0", bouche: "rouge", vetement: "#ff4fd8", paillettes: true, pompons: "#ffe14d", joues: true, peau: "#f8d7bf", ombre: "#e8b89a", sourcils: "#b8862a", brasPeau: true },
  },
  brandy: {
    nom: "Brandy Paillette", role: "Jumelle n°2 · souffle des bisous porte-bonheur (parfum vanille)",
    dessin: { coiffure: "brushing", cheveux: "#ffe58a", maquillage: "#b07aff", iris: "#3cbf7a", bouche: "rouge", vetement: "#ffd000", paillettes: true, pompons: "#ff4fd8", joues: true, grainDeBeaute: true, peau: "#f6d0b4", ombre: "#e2b190", sourcils: "#b8862a", brasPeau: true },
  },
  jeanmi: {
    nom: "Jean-Mi", role: "S'est réveillé ici après un enterrement de vie de garçon. En 2009.",
    dessin: { coiffure: "bob", cheveux: "#8a7a3a", bouche: "dents", louche: true, nezRouge: true, vetement: "#6a5acd", barbe: true, collier: true },
  },
  momo: {
    nom: "Momo", role: "Prêteur sur gages. Chirurgien du dimanche. Sa cuillère n'est pas pour le dessert.",
    dessin: { coiffure: "bandana", cheveux: "#c8102e", monosourcil: true, sourcils: "#1a1410", barbe: true, bouche: "dent-or", tablier: true, cuillere: true, vetement: "#5a4a3a", peau: "#d9a27a", ombre: "#b8835c", groNez: true },
  },
};

function dessinerPerso(conteneur, id) {
  // En 3D si possible (persos3d.js), sinon le vieux portrait SVG
  if (!(typeof Persos3D !== "undefined" && Persos3D.dessiner(conteneur, id))) conteneur.innerHTML = portrait(PERSOS[id].dessin);
  conteneur.title = `${PERSOS[id].nom} — ${PERSOS[id].role}`;
}

// ----- Répliques de Gérard le croupier -----
const GERARD = {
  accueil: [
    "Bienvenue au Royale with Cheese. Ici, la maison gagne toujours. La maison, c'est moi.",
    "Assieds-toi. Le dernier qui a triché, on l'a retrouvé dans le désert. Enfin… une partie.",
    "Ce qui se passe à Lost Vegas reste à Lost Vegas. Surtout ton argent.",
    "Ah, un nouveau pigeon. Pardon. Un nouveau client. C'est pareil, mais avec des plumes en moins à la fin.",
  ],
  gagne: [
    "Profite. Le dernier qui a gagné autant a « glissé » dans l'escalier. Six fois.",
    "Bien joué. Tu viens d'entrer sur la liste de M. Loup.",
    "La chance du débutant. Comme dans Titanic : ça commence bien, et après…",
    "Tiens, ton fric. Compte-le vite, avant qu'on te le reprenne.",
  ],
  perd: [
    "Merci pour ton don. Ma troisième ex-femme te remercie.",
    "C'est pas grave. Momo rachète les reins. Tu en as deux, non ?",
    "Houston, on a un problème. Ton compte en banque.",
    "L'argent ne fait pas le bonheur. Le tien fait le mien.",
    "Ton argent ? Il est parti rejoindre les tricheurs. Dans le désert.",
  ],
  blackjack: ["Blackjack. Félicitations : tu viens de gagner le droit de vérifier sous ta voiture en sortant.", "BLACKJACK ?! … Je vais devoir passer un coup de fil."],
  bust: ["22. Le nombre d'années que tu vas passer à rembourser.", "T'as sauté. Comme le dernier qui m'a regardé de travers. Du 12e étage."],
  croupierBust: ["J'ai sauté. Si tu le racontes à quelqu'un, je te retrouverai.", "Hmm. C'est le sabot qui est maudit. Comme ton avenir."],
  egalite: ["Égalité. Personne ne meurt aujourd'hui. Profites-en.", "Match nul. Comme ta vie sentimentale."],
  pet: ["Pardon. Le chili de midi.", "C'était pas moi, c'était le tapis vert.", "Ne respire pas trop fort. Conseil d'ami."],
  roulette: [
    "Les jeux sont faits, rien ne va plus… comme ton mariage.",
    "Ça tourne… comme le dernier type qu'on a jeté dans la bétonnière.",
    "Faites vos jeux ! Et priez, si vous croyez à quelque chose.",
  ],
  jumelles: ["Oh non. Les jumelles. Pourquoi elles me rappellent un hôtel dans la neige ?", "Qui a laissé entrer les jumelles ?! La dernière fois, il y a eu du sang dans l'ascenseur."],
  pitie: ["Tiens, 300 balles. C'est un prêt. Avec des intérêts. En doigts.", "T'es tellement pauvre que ça me met mal à l'aise. Prends ça et ne dis rien à M. Loup."],
};
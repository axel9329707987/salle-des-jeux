// =====================================================================
//  GÉRARD SE SOUVIENT — il réagit à ta mise, à tes séries et à tes hontes
//  Ses phrases de base sont dans personnages.js (GERARD). Ici : celles qui dépendent de toi.
//  m = sa mémoire (sauvegardée), c = le coup qui vient d'être joué.
// =====================================================================

const GERARD_MEMOIRE = {
  // Quand tu poses une grosse mise
  miseGrosse: [
    (c) => `${dollars(c.mise)} ? Tu sais qu'avec ça tu pouvais payer un psy ?`,
    () => "Ah. On joue avec l'argent du loyer, ce soir.",
    (c) => `${dollars(c.mise)}. Respire. Non, pas trop fort : l'air est payant.`,
    () => "J'aime ce regard. C'est celui de ma deuxième femme avant le procès.",
  ],
  miseFolle: [
    () => "Presque tout ton argent ? Attends, j'appelle les copains. Ils vont adorer.",
    () => "Très bien. Je préviens Momo qu'il prépare la glacière.",
    () => "Ne tremble pas comme ça, tu fais bouger la table.",
    (c) => `${dollars(c.mise)}. J'ai vu des gens se marier avec moins de conviction.`,
  ],
  miseBien: [
    (c) => `Tu mises ${c.bien} ? Ta mère est au courant ?`,
    (c) => `${c.bien}… Je me demandais justement où passer mes vacances.`,
    () => "Pose les clés là. Doucement. Dis-leur au revoir.",
  ],
  // Quand tu perds
  serieNoire: [
    (c, m) => `${-m.serie} défaites de suite. À ce stade, c'est plus du jeu, c'est un abonnement.`,
    (c, m) => `${-m.serie} d'affilée. Même un chat qui marche sur la table ferait mieux.`,
    (c, m) => `Défaite numéro ${-m.serie}. J'ai commencé à faire un album photo.`,
    (c, m) => `${-m.serie} fois de suite. Je te fais une carte de fidélité ?`,
  ],
  grossePerte: [
    (c) => `${dollars(-c.bilan)}. Envolés. Tu veux un mouchoir ? C'est 20 $.`,
    (c) => `Merci pour les ${dollars(-c.bilan)}. Je vais appeler mon yacht comme toi : « Le Pigeon ».`,
    () => "Ce bruit ? C'est ton banquier. Il pleure.",
    () => "On va se souvenir de toi. Surtout au repas de Noël, pour rire.",
  ],
  record: [
    (c) => `Ta pire perte de tous les temps : ${dollars(-c.bilan)} ! Je l'encadre dans les toilettes.`,
    (c) => `Nouveau record ! ${dollars(-c.bilan)} en un coup. Applaudissez, il est fragile.`,
  ],
  ruine: [
    () => "Zéro dollar. Même la Twingo de Momo a plus de valeur que toi.",
    () => "Plus rien. Tu peux rester, mais debout. Les chaises sont pour les clients.",
  ],
  bienPerdu: [
    (c) => `${c.bien} est à moi. J'y mets un jacuzzi dès demain.`,
    (c) => `Les clés, merci. ${c.bien} va enfin connaître quelqu'un de bien.`,
  ],
  // Quand tu gagnes
  serieChaude: [
    (c, m) => `${m.serie} victoires de suite. Retrousse tes manches. Lentement.`,
    (c, m) => `${m.serie} d'affilée ? M. Loup aimerait te parler. Sans témoin.`,
    (c, m) => `Encore ! ${m.serie} fois ! Je vais devoir vendre un de mes enfants.`,
  ],
  grosGain: [
    (c) => `${dollars(c.bilan)} ?! J'ai… j'ai une poussière dans l'œil.`,
    (c) => `${dollars(c.bilan)}. Profite bien. Tu dors où, ce soir ? Simple curiosité.`,
    () => "C'est MON bonus de Noël que tu tiens, là.",
  ],
  finDeSerie: [
    () => "Enfin une victoire. J'allais appeler une association.",
    () => "Tu gagnes ? Toi ? Je dois changer de lunettes.",
  ],
  bienSauve: [
    (c) => `Tu gardes ${c.bien}. J'avais déjà choisi les rideaux…`,
    (c) => `${c.bien} t'échappe pas cette fois. Mais je sais où ça se trouve.`,
  ],
  // Quand tu reviens à la table
  retourBien: [
    (m) => `Te revoilà ! ${m.bienPerdu} va bien. Mieux qu'avec toi.`,
    (m) => `J'ai dormi dans ${m.bienPerdu}. Le coussin sent encore tes larmes.`,
  ],
  retourPitie: [
    (m) => `Tiens, celui qui m'a supplié ${m.suppliques} fois. J'ai gardé les vidéos.`,
    () => "Tu viens jouer, ou tu viens pleurer sur mes chaussures ?",
  ],
  retourRecord: [
    (m) => `Ah, M. « j'ai perdu ${dollars(m.pire)} d'un coup » ! Ta place est toujours chaude.`,
    (m) => `${dollars(m.pire)} en un coup… On en parle encore en cuisine.`,
  ],
  retourPlume: [
    () => "Kévin t'a plumé au poker. KÉVIN. Je n'ai plus aucun respect pour toi.",
    () => "Il paraît que Mamie Corleone t'a vidé les poches. Elle t'a gardé une part de gâteau.",
  ],
  retourSerie: [
    (m) => `${-m.serie} défaites de suite, et tu reviens. Les médecins ont un mot pour ça.`,
  ],
};

const Gerard = {
  dernieres: [], // dernières phrases dites, pour ne pas se répéter

  memoire() {
    const d = Etat.charger();
    if (!d.gerard) d.gerard = { serie: 0, pire: 0, bienPerdu: "", suppliques: 0, plume: false };
    return d.gerard;
  },

  // Choisit une phrase qu'il n'a pas dite récemment
  phrase(liste, ...infos) {
    const textes = liste.map((p) => (typeof p === "function" ? p(...infos) : p));
    const neuves = textes.filter((t) => !this.dernieres.includes(t));
    const t = choisir(neuves.length ? neuves : textes);
    this.dernieres = [t, ...this.dernieres].slice(0, 12);
    return t;
  },

  accueil() {
    const m = this.memoire(), L = GERARD_MEMOIRE, choix = [];
    if (m.bienPerdu) choix.push(L.retourBien);
    if (m.suppliques) choix.push(L.retourPitie);
    if (m.pire >= 500) choix.push(L.retourRecord);
    if (m.plume) choix.push(L.retourPlume);
    if (m.serie <= -3) choix.push(L.retourSerie);
    if (choix.length && Math.random() < 0.7) return this.phrase(choisir(choix), m);
    return this.phrase(GERARD.accueil);
  },

  // Tu viens de poser ta mise : une phrase si elle est grosse, sinon ""
  surMise(mise, niveau, bien = "") {
    const L = GERARD_MEMOIRE, c = { mise, bien };
    if (bien) return this.phrase(L.miseBien, c);
    if (niveau === 2) return this.phrase(L.miseFolle, c);
    if (niveau === 1) return this.phrase(L.miseGrosse, c);
    return "";
  },

  // Le coup est fini : il retient le résultat et trouve quoi dire.
  // c = { bilan, niveau, bien, bienPerdu } ; base = phrases normales si rien de spécial
  resultat(c, base) {
    const m = this.memoire(), L = GERARD_MEMOIRE;
    const avant = m.serie;
    if (c.bilan > 0) m.serie = Math.max(0, m.serie) + 1;
    if (c.bilan < 0) m.serie = Math.min(0, m.serie) - 1;
    const record = -c.bilan > m.pire && m.pire >= 500;
    if (-c.bilan > m.pire) m.pire = -c.bilan;
    if (c.bienPerdu) m.bienPerdu = c.bien;
    Etat.sauver();

    if (c.bien && c.bilan !== 0) return this.phrase(c.bienPerdu ? L.bienPerdu : L.bienSauve, c, m);
    if (c.bilan < 0) {
      if (Etat.argent() < 10 && !Etat.biens().length) return this.phrase(L.ruine, c, m);
      if (record && c.niveau) return this.phrase(L.record, c, m);
      if (c.niveau) return this.phrase(L.grossePerte, c, m);
      if (m.serie <= -3 && Math.random() < 0.6) return this.phrase(L.serieNoire, c, m);
    } else if (c.bilan > 0) {
      if (c.niveau) return this.phrase(L.grosGain, c, m);
      if (avant <= -3) return this.phrase(L.finDeSerie, c, m);
      if (m.serie >= 3 && Math.random() < 0.6) return this.phrase(L.serieChaude, c, m);
    }
    return this.phrase(base);
  },
};

// =====================================================================
//  BRUITAGES — tout est fabriqué ici, sans fichier à charger : petites touches de bois,
//  cloches douces et souffles d'air, avec un peu d'écho. Utilisé par Son (game.js).
// =====================================================================

function creerBruits(contexte, sortie) {
  let bus = null, blanc = null;

  // Bus commun : tout est adouci dans les aigus, avec un léger écho de salle
  function preparer() {
    const ctx = contexte();
    if (!ctx) return null;
    if (bus) return ctx;
    blanc = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = blanc.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const salle = ctx.createBuffer(2, ctx.sampleRate * 1.8, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const s = salle.getChannelData(c);
      for (let i = 0; i < s.length; i++) s[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / s.length, 3.2);
    }
    bus = ctx.createGain();
    const doux = ctx.createBiquadFilter(), echo = ctx.createConvolver(), dose = ctx.createGain(), limite = ctx.createDynamicsCompressor();
    doux.type = "lowpass"; doux.frequency.value = 5200;
    echo.buffer = salle;
    dose.gain.value = 0.22;
    bus.connect(doux);
    doux.connect(limite);
    doux.connect(echo).connect(dose).connect(limite);
    limite.connect(sortie());
    return ctx;
  }

  function enveloppe(ctx, t, attaque, duree, fort) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(fort, t + attaque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attaque + duree);
    g.connect(bus);
    return g;
  }
  // Une note ronde ; vers : la hauteur glisse
  function note(freq, { duree = 0.3, fort = 0.2, delai = 0, attaque = 0.006, vers = 0 } = {}) {
    const ctx = preparer();
    if (!ctx) return;
    const t = ctx.currentTime + delai, o = ctx.createOscillator();
    o.frequency.setValueAtTime(freq, t);
    if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + duree);
    o.connect(enveloppe(ctx, t, attaque, duree, fort));
    o.start(t); o.stop(t + attaque + duree + 0.05);
  }
  // Touche de bois (marimba) : la note et une harmonique très courte
  function bois(freq, delai = 0, fort = 0.22, duree = 0.28) {
    note(freq, { duree, fort, delai, attaque: 0.003 });
    note(freq * 3.93, { duree: 0.06, fort: fort * 0.16, delai, attaque: 0.002 });
  }
  // Cloche douce : des harmoniques qui s'éteignent à des vitesses différentes
  function cloche(freq, delai = 0, fort = 0.12, duree = 1.4) {
    [[1, 1, 1], [2, 0.35, 0.6], [3.01, 0.14, 0.4], [4.2, 0.06, 0.25]].forEach(([m, f, d]) => note(freq * m, { duree: duree * d, fort: fort * f, delai, attaque: 0.008 }));
  }
  // Souffle d'air : bruit filtré qui glisse d'une hauteur à l'autre
  function souffle(duree, de, a, fort, delai = 0, attaque = 0.05) {
    const ctx = preparer();
    if (!ctx) return;
    const t = ctx.currentTime + delai, s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = blanc; s.loop = true;
    f.type = "bandpass"; f.Q.value = 0.8;
    f.frequency.setValueAtTime(de, t);
    f.frequency.exponentialRampToValueAtTime(a, t + attaque + duree);
    s.connect(f).connect(enveloppe(ctx, t, attaque, duree, fort));
    s.start(t, Math.random()); s.stop(t + attaque + duree + 0.05);
  }
  const impact = (fort, delai = 0) => { note(120, { duree: 0.7, fort, delai, vers: 38 }); souffle(0.9, 900, 160, fort * 0.45, delai, 0.005); };

  // Montée : un accord grave et de l'air qui gonflent. Renvoie de quoi la couper en douceur.
  function montee(duree, notes = [110, 165, 220], fort = 0.07) {
    const ctx = preparer();
    if (!ctx) return () => {};
    const t = ctx.currentTime, g = ctx.createGain(), f = ctx.createBiquadFilter(), sources = [];
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(fort, t + duree);
    f.type = "lowpass";
    f.frequency.setValueAtTime(260, t);
    f.frequency.exponentialRampToValueAtTime(2600, t + duree);
    for (const n of notes) for (const ecart of [-5, 5]) {
      const o = ctx.createOscillator();
      o.type = "triangle"; o.frequency.value = n; o.detune.value = ecart;
      o.connect(f); sources.push(o);
    }
    const air = ctx.createBufferSource(), dose = ctx.createGain();
    air.buffer = blanc; air.loop = true; dose.gain.value = 0.5;
    air.connect(dose).connect(f); sources.push(air);
    f.connect(g).connect(bus);
    for (const s of sources) { s.start(t); s.stop(t + duree + 3); }
    let coupe = false;
    return () => {
      if (coupe) return;
      coupe = true;
      const x = ctx.currentTime;
      g.gain.cancelScheduledValues(x);
      g.gain.setTargetAtTime(0.0001, x, 0.05);
      for (const s of sources) s.stop(x + 0.4);
    };
  }

  const GAMME = [392, 494, 587, 740];
  return {
    // ----- La partie -----
    tic: () => bois(440, 0, 0.2, 0.16),
    go: () => { bois(659, 0, 0.18); bois(880, 0.07, 0.16, 0.4); },
    bon: () => [659, 880, 1109].forEach((f, i) => bois(f, i * 0.085, 0.2, 0.4)),
    demi: () => [587, 740].forEach((f, i) => bois(f, i * 0.09, 0.18, 0.35)),
    faux: () => { note(233, { duree: 0.28, fort: 0.17, vers: 208 }); note(185, { duree: 0.42, fort: 0.17, delai: 0.13, vers: 165 }); },
    fin: () => [523, 659, 784, 988, 1047].forEach((f, i) => cloche(f, i * 0.11, 0.1, 1.2)),
    // ----- Les boîtes -----
    montee,
    palier: (n) => cloche(GAMME[Math.min(n, 3)], 0, 0.11, 1),
    eclate: () => { impact(0.34); [392, 587, 784].forEach((f, i) => cloche(f, 0.03 + i * 0.04, 0.06, 1.6)); },
    distribue: (nombre) => { for (let i = 0; i < nombre; i++) souffle(0.16, 1400, 500, 0.12, i * 0.12, 0.03); },
    coeur: () => { note(62, { duree: 0.2, fort: 0.4, vers: 44 }); note(56, { duree: 0.26, fort: 0.28, delai: 0.2, vers: 40 }); },
    // Une carte se retourne : un souffle, puis plus elle est rare, plus l'accord est riche
    carte: (ordre) => { souffle(0.22, 700, 2200, 0.14, 0, 0.06); [[294], [392, 494], [392, 494, 587, 784]][Math.min(ordre, 2)].forEach((f, i) => cloche(f, 0.16 + i * 0.07, 0.09, 1 + ordre * 0.3)); },
    entree: () => { souffle(0.9, 250, 1800, 0.1, 0, 0.35); [294, 440, 587].forEach((f, i) => cloche(f, 0.3 + i * 0.06, 0.06, 1.8)); },
    iconeNoir: () => { note(98, { duree: 1.1, fort: 0.34, vers: 32, attaque: 0.02 }); souffle(0.9, 1600, 120, 0.12, 0, 0.02); },
    iconeEclat: () => {
      impact(0.5);
      [196, 294].forEach((f) => note(f, { duree: 3, fort: 0.07, attaque: 0.05 }));
      [392, 494, 587, 740, 880, 1175].forEach((f, i) => cloche(f, 0.05 + i * 0.075, 0.085, 2.6));
      [1480, 1760, 2349, 1976, 2637].forEach((f, i) => cloche(f, 0.7 + i * 0.16, 0.022, 1.2));
    },
  };
}

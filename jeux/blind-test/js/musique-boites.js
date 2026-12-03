// =====================================================================
//  MUSIQUE DES BOÎTES — la montée (kick, charley, basse, caisse claire qui accélère) puis le « drop »
//  au moment de la révélation. Tout est fabriqué ici, calé sur les moments de l'animation.
//  Plus la carte est rare (ordre 0 à 5), plus il y a d'instruments.
// =====================================================================

function creerMusiqueBoites(contexte, sortie) {
  let bus = null, blanc = null;
  const BASSES = [43.65, 51.91, 58.27, 65.41]; // fa, la bémol, si bémol, do : ça monte à chaque stat
  const MINEUR = [1, 1.1892, 1.4983, 2], MAJEUR = [1, 1.2599, 1.4983, 2];

  function preparer() {
    const ctx = contexte();
    if (!ctx || bus) return ctx;
    blanc = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = blanc.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const salle = ctx.createBuffer(2, ctx.sampleRate * 2.2, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const s = salle.getChannelData(c);
      for (let i = 0; i < s.length; i++) s[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / s.length, 2.6);
    }
    bus = ctx.createGain(); bus.gain.value = 0.41;
    const limite = ctx.createDynamicsCompressor(), echo = ctx.createConvolver(), dose = ctx.createGain();
    limite.threshold.value = -14; limite.ratio.value = 8; limite.attack.value = 0.003; limite.release.value = 0.16;
    echo.buffer = salle; dose.gain.value = 0.16;
    bus.connect(limite);
    bus.connect(echo).connect(dose).connect(limite);
    limite.connect(sortie());
    return ctx;
  }

  // Un morceau : tout ce qu'il joue passe par un seul volume, pour pouvoir le couper
  function morceau() {
    const ctx = preparer();
    if (!ctx) return null;
    const t0 = ctx.currentTime + 0.02, g = ctx.createGain(), sources = [];
    g.connect(bus);
    const env = (t, fort, duree, attaque = 0.004, tenue = false) => {
      const e = ctx.createGain();
      e.gain.setValueAtTime(0.0001, t);
      e.gain.exponentialRampToValueAtTime(fort, t + attaque);
      if (tenue) e.gain.exponentialRampToValueAtTime(fort * 0.45, t + attaque + duree * 0.6); // reste fort avant de s'éteindre
      e.gain.exponentialRampToValueAtTime(0.0001, t + attaque + duree);
      e.connect(g);
      return e;
    };
    const lancer = (s, t, duree, decalage) => { if (decalage !== undefined) s.start(t, decalage); else s.start(t); s.stop(t + duree + 0.1); sources.push(s); };
    const osc = (type, f, t, dest, duree, vers, temps) => {
      const o = ctx.createOscillator();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + temps);
      o.connect(dest); lancer(o, t, duree);
      return o;
    };
    const filtre = (type, f, dest, q = 0.7) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; x.connect(dest); return x; };
    const bruit = (t, duree, dest) => { const s = ctx.createBufferSource(); s.buffer = blanc; s.loop = true; s.connect(dest); lancer(s, t, duree, Math.random()); };
    return {
      ctx,
      kick(d, fort = 0.9) { const t = t0 + d; osc("sine", 170, t, env(t, fort, 0.34), 0.4, 44, 0.09); bruit(t, 0.02, filtre("highpass", 2500, env(t, fort * 0.18, 0.02, 0.001))); },
      charley(d, fort = 0.1) { const t = t0 + d; bruit(t, 0.05, filtre("highpass", 7500, env(t, fort, 0.045, 0.001))); },
      claire(d, fort = 0.35) { const t = t0 + d; bruit(t, 0.16, filtre("bandpass", 2100, env(t, fort, 0.15, 0.002), 0.5)); osc("triangle", 230, t, env(t, fort * 0.6, 0.09), 0.1, 150, 0.08); },
      basse(d, f, duree, fort = 0.55) { const t = t0 + d, e = env(t, fort, duree, 0.01, true); osc("sine", f, t, e, duree); osc("triangle", f * 2, t, filtre("lowpass", 420, env(t, fort * 0.35, duree, 0.01)), duree); },
      // Accord large : plusieurs scies légèrement désaccordées
      accord(d, f, notes, duree, fort = 0.06, brillant = 5200) {
        const t = t0 + d, x = filtre("lowpass", brillant, env(t, fort, duree, 0.006, true));
        x.frequency.setValueAtTime(brillant, t); x.frequency.exponentialRampToValueAtTime(Math.max(300, brillant * 0.16), t + duree);
        for (const n of notes) for (const ecart of [-14, -5, 5, 14]) osc("sawtooth", f * n, t, x, duree).detune.value = ecart;
      },
      pince(d, f, fort = 0.06) { const t = t0 + d; osc("square", f, t, filtre("lowpass", 2600, env(t, fort, 0.14)), 0.2); },
      cymbale(d, duree = 1.8, fort = 0.26) { const t = t0 + d; bruit(t, duree, filtre("highpass", 4200, env(t, fort, duree, 0.002))); },
      boum(d, fort = 1) { const t = t0 + d; osc("sine", 120, t, env(t, fort, 1.5), 1.6, 34, 0.5); },
      // Le souffle et la note qui grimpent jusqu'à la fin
      grimpe(d, duree, fort) {
        const t = t0 + d, fin = t + duree, e = ctx.createGain(), x = filtre("bandpass", 400, e, 1.2);
        e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(fort, fin); e.gain.linearRampToValueAtTime(0.0001, fin + 0.02); e.connect(g);
        x.frequency.setValueAtTime(400, t); x.frequency.exponentialRampToValueAtTime(8000, fin);
        bruit(t, duree, x);
        const e2 = ctx.createGain(), x2 = filtre("lowpass", 500, e2);
        e2.gain.setValueAtTime(0.0001, t); e2.gain.exponentialRampToValueAtTime(fort * 0.28, fin); e2.gain.linearRampToValueAtTime(0.0001, fin + 0.02); e2.connect(g);
        x2.frequency.setValueAtTime(500, t); x2.frequency.exponentialRampToValueAtTime(5000, fin);
        for (const ecart of [-10, 10]) osc("sawtooth", 174.6, t, x2, duree, 698.5, duree).detune.value = ecart;
      },
      couper() {
        const x = ctx.currentTime;
        g.gain.cancelScheduledValues(x); g.gain.setTargetAtTime(0.0001, x, 0.03);
        for (const s of sources) { try { s.stop(x + 0.25); } catch (e) { /* déjà fini */ } }
      },
    };
  }

  // Caisse claire qui accélère entre deux moments
  function roulement(m, debut, fin, fort) {
    let t = debut, pas = Math.min(0.24, (fin - debut) / 4);
    while (t < fin - 0.02) {
      const p = (t - debut) / (fin - debut);
      m.claire(t, fort * (0.35 + 0.65 * p));
      t += Math.max(0.05, pas * (1 - 0.78 * p));
    }
  }

  return {
    // La boîte : un coup à chaque palier de couleur, et tout accélère
    boite(duree, paliers, pas) {
      const m = morceau();
      if (!m) return () => {};
      m.grimpe(0, duree - 0.08, 0.16);
      for (let i = 0; i < paliers; i++) { const t = 0.5 + i * pas; m.kick(t, 0.75); m.basse(t, BASSES[Math.min(i, 3)], pas * 0.9, 0.4); m.accord(t, BASSES[Math.min(i, 3)] * 4, MINEUR, 0.28, 0.03 + i * 0.006, 1800 + i * 700); }
      for (let t = 0.2; t < duree - 0.5; t += 0.125) m.charley(t, 0.03 + 0.07 * t / duree);
      roulement(m, duree - 0.6, duree - 0.08, 0.24);
      return m.couper;
    },
    // La carte : un temps fort par stat, puis la montée jusqu'au noir juste avant la révélation
    carte(T, nbStats, ordre) {
      const m = morceau();
      if (!m) return () => {};
      const fin = T.eclat - 0.14, temps = T.pas / 2;
      m.grimpe(0, fin, 0.1 + ordre * 0.022);
      if (ordre >= 2) m.boum(0, 0.6);
      for (let i = 0; i < nbStats; i++) {
        const t = T.debut + i * T.pas, f = BASSES[Math.min(i, 3)];
        m.kick(t, 1); m.kick(t + temps * 1.5, 0.6);
        m.claire(t + temps, 0.28);
        m.basse(t, f, T.pas * 0.85);
        m.accord(t, f * 4, MINEUR, 0.4, 0.04 + ordre * 0.004, 2200 + i * 900);
        if (ordre >= 3) m.cymbale(t, 0.6, 0.08);
        for (let k = 0; k < 8; k++) m.charley(t + k * temps / 4, k % 2 ? 0.045 : 0.085);
        if (ordre >= 2) for (let k = 0; k < 8; k++) m.pince(t + k * temps / 4, f * 8 * MINEUR[[0, 2, 3, 1][k % 4]], 0.022 + i * 0.006);
      }
      roulement(m, T.ombre, fin, 0.26 + ordre * 0.03);
      for (let t = T.ombre; t < fin - 0.1; t += temps / 2) m.kick(t, 0.6);
      return m.couper;
    },
    // Le drop : la grosse basse et les accords
    drop(ordre) {
      const m = morceau();
      if (!m) return () => {};
      const f = 174.6, fort = 0.055 + ordre * 0.006;
      m.kick(0, 1); m.boum(0, 0.75 + ordre * 0.05); m.cymbale(0, 1.2 + ordre * 0.25, 0.16 + ordre * 0.025);
      if (ordre < 1) { m.accord(0, f, MINEUR, 1, fort, 4200); return m.couper; }
      // ré bémol, mi bémol, fa : trois accords qui montent
      m.accord(0, 138.6, MAJEUR, 0.34, fort, 5200); m.basse(0, 34.65 * 2, 0.3);
      m.accord(0.32, 155.6, MAJEUR, 0.34, fort, 5600); m.basse(0.32, 38.9 * 2, 0.3); m.kick(0.32, 0.8); m.claire(0.32, 0.3);
      m.accord(0.64, f, MAJEUR, 1 + ordre * 0.25, fort * 1.15, 7000); m.basse(0.64, 43.65, 1.2, 0.7); m.kick(0.64, 1); m.claire(0.64, 0.34);
      if (ordre >= 2) { m.accord(0.64, f * 2, MAJEUR, 0.9 + ordre * 0.2, fort * 0.5, 8000); for (let k = 0; k < 12; k++) m.charley(k * 0.08, 0.07); }
      if (ordre >= 3) for (let k = 0; k < 12; k++) m.pince(0.64 + k * 0.08, f * 2 * [1, 1.26, 1.498, 2, 2.52, 2.997][k % 6], 0.05 * (1 - k / 14));
      if (ordre >= 4) { m.cymbale(0.64, 2.4, 0.24); m.boum(0.64, 0.8); roulement(m, 0.4, 0.64, 0.3); }
      if (ordre === 5) m.accord(0.64, f / 2, [1, 1.498, 2, 2.52, 2.997], 2.8, 0.05, 6500);
      return m.couper;
    },
  };
}

// =====================================================================
//  L'ACCUEIL PLANANT — de longs voiles de lumière et de la poussière qui flottent derrière le menu.
//  Les couleurs sont celles de la waveform. S'efface pendant les parties. Se charge après ambiance.js.
// =====================================================================

(() => {
  const canvas = $("ciel"), g = canvas.getContext("2d"), menu = $("ecran-menu");
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const VOILES = [
    { y: 0.3, haut: 0.3, ampl: 0.1, lent: 0.07, force: 0.26, c: 0 },
    { y: 0.52, haut: 0.36, ampl: 0.13, lent: -0.05, force: 0.24, c: 1 },
    { y: 0.74, haut: 0.28, ampl: 0.09, lent: 0.09, force: 0.22, c: 0 },
  ];
  const grains = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), r: 0.5 + Math.random() * 1.3, v: 0.004 + Math.random() * 0.01, p: Math.random() * 6.28 }));
  let dernier = 0;

  // Les voiles sont peints en tout petit puis agrandis : ça les rend très doux, et c'est léger
  const petit = document.createElement("canvas"), v2 = petit.getContext("2d");
  petit.width = 96; petit.height = 60;
  function taille() {
    canvas.width = innerWidth; canvas.height = innerHeight;
    dessiner(performance.now());
  }
  function dessiner(t) {
    const W = petit.width, H = petit.height, s = t / 1000, couleurs = Ambiance.couleurs();
    v2.globalCompositeOperation = "source-over";
    v2.clearRect(0, 0, W, H);
    v2.globalCompositeOperation = "lighter";
    for (const v of VOILES) {
      const y = (u) => H * (v.y + v.ampl * (Math.sin(u * 3.1 + s * v.lent * 6) * 0.65 + Math.sin(u * 6.7 - s * v.lent * 4 + v.y * 9) * 0.35));
      const pas = 1;
      for (let x = 0; x < W; x += pas) {
        const u = x / W, y0 = y(u), h = H * v.haut * (0.6 + 0.4 * Math.sin(u * 4.3 + s * v.lent * 5 + v.y * 20));
        const d = v2.createLinearGradient(0, y0 - h, 0, y0 + h * 0.25);
        d.addColorStop(0, "transparent"); d.addColorStop(0.78, couleurs[v.c]); d.addColorStop(1, "transparent");
        v2.globalAlpha = v.force * (0.55 + 0.45 * Math.sin(u * 7 - s * v.lent * 7 + v.y * 5));
        v2.fillStyle = d;
        v2.fillRect(x, y0 - h, pas, h * 1.25);
      }
    }
    const L = canvas.width, M = canvas.height;
    g.globalAlpha = 1; g.clearRect(0, 0, L, M);
    g.imageSmoothingQuality = "high";
    g.drawImage(petit, 0, 0, L, M);
    g.fillStyle = "#fff";
    for (const p of grains) {
      const y = (((p.y - s * p.v) % 1) + 1) % 1, x = p.x + Math.sin(s * 0.18 + p.p) * 0.015;
      g.globalAlpha = 0.4 * Math.sin(Math.PI * y) * (0.6 + 0.4 * Math.sin(s * 0.9 + p.p));
      g.beginPath(); g.arc(x * L, y * M, p.r, 0, 7); g.fill();
    }
    g.globalAlpha = 1; v2.globalAlpha = 1;
  }
  function boucle(t) {
    requestAnimationFrame(boucle);
    if (t - dernier < 33 || document.hidden || menu.classList.contains("cache")) return;
    dernier = t;
    dessiner(t);
  }
  addEventListener("resize", taille);
  taille();
  if (!calme) requestAnimationFrame(boucle);
})();

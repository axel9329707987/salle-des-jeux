// =====================================================================
//  SCÈNE 3D DES BOÎTES (Three.js) — un studio sobre : fond dégradé, sol qui reflète une
//  lumière douce, poussière lumineuse. La boîte s'ouvre, puis l'artiste apparaît.
//  Chaque rareté a sa propre entrée (sequenceCarte).
// =====================================================================

const SceneBoites = (() => {
  const ACCENT = Ambiance.couleurs()[0]; // la couleur de ta waveform
  let renderer, scene, camera, composer, horloge, canvas;
  let pret = false, actif = false;
  let boite = null, artiste = null, carte3D = null;
  let fond, sol, rayons, anneaux = [], poussiere, eclats, contre = [], face;
  const teinte = new THREE.Color(ACCENT), teinteVoulue = new THREE.Color(ACCENT);
  const camCible = new THREE.Vector3(0, 1.4, 0), camPos = new THREE.Vector3(0, 1.8, 6.5), regard = new THREE.Vector3(0, 1.4, 0);
  let secousse = 0, eclat = 0, morceaux = [], irise = 0, iriseVoulu = 0, noir = 0, noirVoulu = 0, carteLibre = true;

  const BRUIT = "float alea(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }";
  // Couleurs nacrées des Icônes : bleu, violet, rose
  const NACRE = "vec3 nacre(float x){ float k = 0.5 + 0.5 * sin(6.2832 * x); return mix(mix(vec3(0.10, 0.28, 0.85), vec3(0.34, 0.16, 0.90), smoothstep(0.0, 0.6, k)), vec3(0.85, 0.20, 0.55), smoothstep(0.55, 1.0, k)); }";
  const ombreur = (uniforms, fragment, extra = {}) => new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, ...extra,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 vUv; uniform vec3 teinte; uniform float force, temps, irise; ${BRUIT} ${NACRE} ${fragment}`,
  });
  const uniformes = () => ({ teinte: { value: teinte }, force: { value: 0 }, temps: { value: 0 }, irise: { value: 0 } });

  function texturePoint() {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"), d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    d.addColorStop(0, "rgba(255,255,255,1)"); d.addColorStop(0.25, "rgba(255,255,255,0.55)"); d.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = d; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  function init(c) {
    if (pret) return;
    canvas = c;
    THREE.ColorManagement.legacyMode = false; // les hexadécimaux sont des couleurs d'écran (sRGB)
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050609);
    camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
    camera.position.copy(camPos);
    horloge = new THREE.Clock();
    composer = new THREE.EffectComposer(renderer);
    composer.addPass(new THREE.RenderPass(scene, camera));
    composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(512, 512), 0.35, 0.6, 0.95));
    composer.addPass(new THREE.ShaderPass(THREE.GammaCorrectionShader));

    scene.add(new THREE.HemisphereLight(0xdfe3ea, 0x15161b, 0.65));
    face = new THREE.DirectionalLight(0xffffff, 0.8);
    face.position.set(2, 5, 6);
    scene.add(face);
    // Deux lumières colorées par derrière : elles détachent l'artiste du fond
    for (const x of [-4, 4]) { const l = new THREE.PointLight(ACCENT, 1.1, 14); l.position.set(x, 3.2, -2.4); scene.add(l); contre.push(l); }

    // Fond : un seul halo, derrière le sujet (le grain évite les bandes)
    fond = new THREE.Mesh(new THREE.PlaneGeometry(46, 30), ombreur(uniformes(), `
      void main(){
        vec2 p = (vUv - 0.5) * vec2(1.55, 1.0);
        float d = length(p * vec2(1.0, 1.25));
        float h = exp(-d * d * 55.0) * 0.075 + exp(-d * 7.0) * 0.010;
        vec3 c = mix(teinte, nacre(d * 1.4 - temps * 0.06 + p.x), irise);
        vec3 base = mix(vec3(0.0015, 0.0017, 0.0026), vec3(0.004, 0.0045, 0.0065), smoothstep(0.0, 0.5, vUv.y));
        gl_FragColor = vec4(base + c * h * force + (alea(gl_FragCoord.xy) - 0.5) * 0.0035, 1.0);
      }`, { transparent: false }));
    fond.position.set(0, 2.2, -7);
    scene.add(fond);
    // Sol : une flaque de lumière qui s'éteint sur les bords
    sol = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), ombreur(uniformes(), `
      void main(){
        float d = length(vUv - 0.5) * 2.0;
        float h = exp(-d * d * 22.0) * 0.13 + exp(-d * d * 140.0) * 0.12;
        vec3 c = mix(teinte, nacre(d * 2.0 - temps * 0.08), irise);
        gl_FragColor = vec4(c, h * force + (alea(gl_FragCoord.xy) - 0.5) * 0.006);
      }`, { blending: THREE.AdditiveBlending }));
    sol.rotation.x = -Math.PI / 2;
    scene.add(sol);
    // Rayons très doux derrière la boîte ou la carte
    rayons = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), ombreur(uniformes(), `
      void main(){
        vec2 p = vUv - 0.5; float d = length(p) * 2.0, a = atan(p.y, p.x);
        float r = sin(a * 7.0 + temps * 0.35) * 0.5 + sin(a * 13.0 - temps * 0.5) * 0.3 + sin(a * 4.0 + temps * 0.2) * 0.4;
        float h = smoothstep(-0.1, 1.1, r) * exp(-d * 3.2) * smoothstep(1.0, 0.6, d) * 0.55 + exp(-d * d * 26.0) * 0.4;
        vec3 c = mix(teinte, nacre(a / 6.2832 + d * 0.5 - temps * 0.05), irise);
        gl_FragColor = vec4(c, h * force);
      }`, { blending: THREE.AdditiveBlending }));
    rayons.position.set(0, 1.55, -0.9);
    scene.add(rayons);
    // Ondes de lumière (au moment des révélations)
    for (let i = 0; i < 3; i++) {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ombreur(uniformes(), `
        void main(){
          vec2 p = vUv - 0.5; float d = length(p) * 2.0;
          float h = smoothstep(0.82, 0.93, d) * smoothstep(1.0, 0.94, d);
          vec3 c = mix(teinte, nacre(atan(p.y, p.x) / 6.2832 + temps * 0.1), irise);
          gl_FragColor = vec4(c, h * force);
        }`, { blending: THREE.AdditiveBlending }));
      o.position.set(0, 1.6, -0.5);
      o.visible = false;
      o.userData.t = -1;
      scene.add(o);
      anneaux.push(o);
    }

    // Poussière lumineuse qui monte lentement (et se fait aspirer avant une Icône)
    const point = texturePoint(), nb = 90, pos = new Float32Array(nb * 3);
    for (let i = 0; i < nb; i++) pos.set([(Math.random() - 0.5) * 11, Math.random() * 5.5, (Math.random() - 0.5) * 6 - 1], i * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    poussiere = new THREE.Points(geo, new THREE.PointsMaterial({ map: point, color: 0xffffff, size: 0.055, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
    poussiere.userData.aspire = 0;
    scene.add(poussiere);

    // Éclats : des grains de lumière qui partent du centre et s'éteignent
    const ne = 320;
    const ge = new THREE.BufferGeometry();
    ge.setAttribute("position", new THREE.BufferAttribute(new Float32Array(ne * 3).fill(-50), 3));
    ge.setAttribute("color", new THREE.BufferAttribute(new Float32Array(ne * 3), 3));
    eclats = new THREE.Points(ge, new THREE.PointsMaterial({ map: point, size: 0.12, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    eclats.frustumCulled = false;
    eclats.userData.p = Array.from({ length: ne }, () => ({ pos: new THREE.Vector3(0, -50, 0), v: new THREE.Vector3(), vie: 0, duree: 1, c: new THREE.Color() }));
    scene.add(eclats);

    addEventListener("resize", taille);
    taille();
    pret = true;
    boucle();
  }

  function taille() {
    if (!renderer) return;
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    renderer.setSize(r.width, r.height, false);
    composer.setSize(r.width, r.height);
    camera.aspect = r.width / r.height;
    camera.fov = camera.aspect < 0.8 ? 62 : 42; // sur téléphone, on voit plus large
    camera.updateProjectionMatrix();
  }

  function couleurs(hex, nacree = false) {
    teinteVoulue.set(hex);
    iriseVoulu = nacree ? 1 : 0;
  }
  const estNacree = (rarete) => rarete.ordre === 5;

  function lancerEclats(depuis, hex, nombre = 160, nacree = false, vitesse = 5) {
    const base = new THREE.Color(hex);
    let n = 0;
    for (const p of eclats.userData.p) {
      if (n >= nombre) break;
      if (p.vie > 0) continue;
      n++;
      p.pos.copy(depuis);
      p.v.set(Math.random() - 0.5, Math.random() - 0.4, Math.random() - 0.5).normalize().multiplyScalar(vitesse * (0.25 + Math.random()));
      p.vie = p.duree = 1 + Math.random() * 1.4;
      if (nacree) p.c.setHSL(Math.random(), 0.65, 0.72); else p.c.copy(base).lerp(new THREE.Color(0xffffff), Math.random() * 0.7);
    }
  }
  function lancerOndes(n = 1) { anneaux.slice(0, n).forEach((o, i) => { o.userData.t = -i * 0.16; }); }

  // ---------- La boîte ----------
  function dessinerFaceBoite(rarete) {
    const c = document.createElement("canvas"); c.width = 540; c.height = 768;
    const g = c.getContext("2d"), P = "'Segoe UI', system-ui, sans-serif";
    const f = g.createLinearGradient(0, 0, 540, 768);
    f.addColorStop(0, "#1d2028"); f.addColorStop(0.5, "#101218"); f.addColorStop(1, "#0a0b0f");
    g.fillStyle = f; g.fillRect(0, 0, 540, 768);
    g.strokeStyle = rarete.couleur; g.globalAlpha = 0.7; g.lineWidth = 3; g.strokeRect(34, 34, 472, 700); g.globalAlpha = 1;
    g.beginPath(); g.arc(270, 310, 150, 0, Math.PI * 2); g.fillStyle = "#07080b"; g.fill();
    for (let r = 62; r < 150; r += 9) { g.beginPath(); g.arc(270, 310, r, 0, Math.PI * 2); g.strokeStyle = "rgba(255,255,255,0.08)"; g.lineWidth = 2; g.stroke(); }
    g.beginPath(); g.arc(270, 310, 50, 0, Math.PI * 2); g.fillStyle = rarete.couleur; g.fill();
    g.beginPath(); g.arc(270, 310, 7, 0, Math.PI * 2); g.fillStyle = "#07080b"; g.fill();
    g.textAlign = "center"; g.fillStyle = "#f1f3f5"; g.font = `800 62px ${P}`; g.fillText("Blind Test", 270, 570);
    g.fillStyle = rarete.couleur; g.font = `600 36px ${P}`; g.fillText(rarete.nom, 270, 632);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    return t;
  }

  function montrerBoite(rarete) {
    nettoyer();
    couleurs(rarete.couleur, estNacree(rarete));
    const dessin = dessinerFaceBoite(rarete);
    const cote = new THREE.MeshStandardMaterial({ color: 0x14161c, metalness: 0.4, roughness: 0.45 });
    const faceMat = new THREE.MeshStandardMaterial({ map: dessin, roughness: 0.5, emissive: 0xffffff, emissiveMap: dessin, emissiveIntensity: 0.12 });
    boite = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.92, 0.32), [cote, cote, cote, cote, faceMat, faceMat]);
    boite.position.set(0, 1.55, 0);
    scene.add(boite);
    camPos.set(0, 1.9, 5.2); camCible.set(0, 1.45, 0);
  }

  // Des fissures de lumière, fines, qui s'allongent depuis le centre
  function creerFissures() {
    const c = document.createElement("canvas"); c.width = 540; c.height = 768;
    const tex = new THREE.CanvasTexture(c);
    const lignes = Array.from({ length: 11 }, (_, i) => {
      let a = (i / 11) * Math.PI * 2 + Math.random() * 0.4, x = 270, y = 310;
      const pts = [[x, y]];
      for (let k = 0; k < 14; k++) { a += (Math.random() - 0.5) * 1.2; const l = 22 + Math.random() * 34; x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]); }
      return pts;
    });
    const plan = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.92), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    plan.position.z = 0.166;
    return {
      plan,
      dessiner(k, hex) {
        const g = c.getContext("2d");
        g.clearRect(0, 0, 540, 768);
        g.lineJoin = g.lineCap = "round";
        for (const [largeur, coul, flou] of [[4, hex, 26], [1.8, "#ffffff", 0]]) {
          g.strokeStyle = coul; g.lineWidth = largeur; g.shadowColor = hex; g.shadowBlur = flou;
          for (const pts of lignes) {
            const n = k * (pts.length - 1), e = Math.floor(n);
            g.beginPath(); g.moveTo(...pts[0]);
            for (let i = 1; i <= e; i++) g.lineTo(...pts[i]);
            if (e < pts.length - 1) { const f = n - e, p = pts[e], q = pts[e + 1]; g.lineTo(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f); }
            g.stroke();
          }
        }
        tex.needsUpdate = true;
      },
    };
  }

  const PALIER = 0.5; // secondes par rareté
  const dureeOuverture = (paliers) => 1.1 + paliers * PALIER;

  // Ouvre la boîte : fissures, la lumière passe de rareté en rareté, puis elle éclate.
  // raretes : de la plus commune à celle de la meilleure carte ; stop() : on arrête tout.
  function ouvrirBoite(raretes, surPalier, stop) {
    return new Promise((ok) => {
      if (!boite) { ok(); return; }
      const maBoite = boite, debut = performance.now(), duree = dureeOuverture(raretes.length);
      const fissures = creerFissures();
      maBoite.add(fissures.plan);
      let n = -1;
      const etape = () => {
        if (stop() || boite !== maBoite) { secousse = 0; ok(); return; }
        const t = (performance.now() - debut) / 1000, k = Math.min(1, t / duree);
        const voulu = Math.min(raretes.length - 1, Math.floor(Math.max(0, t - 0.5) / PALIER));
        if (voulu !== n) {
          n = voulu;
          couleurs(raretes[n].couleur, estNacree(raretes[n]));
          if (n) { eclat = Math.max(eclat, 0.5); lancerOndes(1); surPalier(n); }
        }
        secousse = k * k;
        maBoite.rotation.y = Math.sin(t * 3) * 0.1 * (1 - k) + Math.sin(t * 30) * 0.02 * k;
        maBoite.scale.setScalar(1 + k * 0.06);
        fissures.dessiner(Math.pow(k, 1.6), raretes[n].couleur);
        rayons.userData.force = k * 0.75;
        camPos.set(0, 1.75, 5.2 - k * 1.3);
        if (k < 1) { requestAnimationFrame(etape); return; }
        secousse = 0;
        eclat = 1.3;
        const R = raretes[raretes.length - 1];
        eclater(maBoite);
        lancerEclats(maBoite.position, R.couleur, 220, estNacree(R), 6);
        lancerOndes(2);
        scene.remove(maBoite); boite = null;
        rayons.userData.force = 0.12;
        camPos.set(0, 1.9, 5.8);
        ok();
      };
      etape();
    });
  }

  function eclater(b) {
    const geo = new THREE.BoxGeometry(0.2, 0.24, 0.1);
    const mat = new THREE.MeshStandardMaterial({ color: 0x1a1d24, metalness: 0.4, roughness: 0.45 });
    for (let x = 0; x < 6; x++) for (let y = 0; y < 7; y++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(b.position.x - 0.55 + x * 0.22, b.position.y - 0.8 + y * 0.27, 0);
      scene.add(m);
      morceaux.push({ m, v: new THREE.Vector3((x - 2.5) * 1.5 + Math.random() - 0.5, (y - 2.4) * 1.0 + Math.random() * 1.4, (Math.random() - 0.5) * 4), vie: 0.9 + Math.random() * 0.4 });
    }
  }

  // ---------- La carte ----------
  function chargerImage(url) {
    return new Promise((ok) => {
      if (!url) { ok(null); return; }
      const i = new Image();
      i.crossOrigin = "anonymous";
      i.onload = () => ok(i);
      i.onerror = () => ok(null);
      i.src = url;
    });
  }

  const W = 640, H = 900;
  function contourRond(g, m, r) { g.beginPath(); g.moveTo(m + r, m); g.arcTo(W - m, m, W - m, H - m, r); g.arcTo(W - m, H - m, m, H - m, r); g.arcTo(m, H - m, m, m, r); g.arcTo(m, m, W - m, m, r); g.closePath(); }
  function dessinerCarte(carte, img, cachee = false) {
    const R = carte.rarete, P = "'Segoe UI', system-ui, sans-serif";
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d");
    let cadre;
    if (estNacree(R) && g.createConicGradient) {
      cadre = g.createConicGradient(0.3, W / 2, H / 2);
      ["#8fe8ff", "#b9a0ff", "#ff9ede", "#ffe0a0", "#a0ffd0", "#8fe8ff"].forEach((x, i, l) => cadre.addColorStop(i / (l.length - 1), x));
    } else {
      cadre = g.createLinearGradient(0, 0, W, H);
      [[0, R.couleur], [0.35, "#ffffff"], [0.5, R.couleur], [0.75, R.sombre], [1, R.couleur]].forEach(([k, x]) => cadre.addColorStop(k, x));
    }
    contourRond(g, 2, 46); g.fillStyle = cadre; g.fill();
    g.save(); contourRond(g, 13, 37); g.clip();
    g.fillStyle = "#0b0c10"; g.fillRect(0, 0, W, H);
    if (!cachee) {
      if (img) { const t = H * 0.82; g.drawImage(img, (W - t) / 2, 0, t, t); }
      const voile = g.createLinearGradient(0, H * 0.4, 0, H * 0.8);
      voile.addColorStop(0, "rgba(6,7,10,0)"); voile.addColorStop(1, "rgba(6,7,10,0.97)");
      g.fillStyle = voile; g.fillRect(0, H * 0.4, W, H);
    }
    if (cachee) for (let x = 90; x < 250; x += 8) { g.beginPath(); g.arc(W / 2, H / 2, x, 0, Math.PI * 2); g.strokeStyle = "rgba(255,255,255,0.07)"; g.lineWidth = 2; g.stroke(); }
    if (cachee) { g.beginPath(); g.arc(W / 2, H / 2, 78, 0, Math.PI * 2); g.fillStyle = cadre; g.fill(); }
    g.restore();
    if (!cachee) {
      g.fillStyle = "rgba(6,7,10,0.78)"; g.fillRect(42, 42, 136, 126);
      g.textAlign = "center"; g.fillStyle = "#fff"; g.font = `800 78px ${P}`; g.fillText(String(carte.note), 110, 116);
      g.fillStyle = R.couleur; g.font = `600 27px ${P}`; g.fillText(R.nom, 110, 152);
      let t = 72;
      do { g.font = `800 ${t}px ${P}`; t -= 2; } while (g.measureText(carte.nom).width > W - 90 && t > 26);
      g.fillStyle = "#fff"; g.fillText(carte.nom, W / 2, 742);
      g.fillStyle = R.couleur; g.font = `600 33px ${P}`; g.fillText(carte.genres[0] || "", W / 2, 796);
      g.fillStyle = "#b9bec7"; g.font = `27px ${P}`; g.fillText(`${carte.fans.toLocaleString("fr-FR")} fans`, W / 2, 842);
    }
    const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
    return tex;
  }
  function creerCarte3D(carte, img) {
    const g = new THREE.Group(), geo = new THREE.PlaneGeometry(1.6, 2.25);
    const avant = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: dessinerCarte(carte, img), color: 0xd8d8d8, transparent: true }));
    const dos = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: dessinerCarte(carte, null, true), color: 0xd8d8d8, transparent: true }));
    avant.position.z = 0.012; dos.position.z = -0.012; dos.rotation.y = Math.PI;
    g.add(avant, dos);
    return g;
  }

  // ---------- L'artiste apparaît ----------
  async function montrerArtiste(carte, photoUrl, apparition = true, encore = () => true) {
    nettoyer();
    couleurs(carte.rarete.couleur, estNacree(carte.rarete));
    const photo = await chargerImage(photoUrl);
    if (!encore()) return;
    const look = Avatars.look(carte.nom);
    let obj, arrivee;
    if (look) {
      artiste = Avatars.creer(look);
      obj = artiste.objet; arrivee = 0;
      scene.add(obj);
      camPos.set(0, 1.6, 6.3); camCible.set(0, 0.95, 0);
    } else {
      obj = carte3D = creerCarte3D(carte, photo); arrivee = 1.75;
      scene.add(obj);
      camPos.set(0, 1.75, 4.7); camCible.set(0, 1.55, 0);
    }
    rayons.userData.force = 0.12;
    if (!apparition) { obj.position.y = arrivee; return; }
    carteLibre = false;
    const debut = performance.now(), depart = arrivee - 2.6;
    obj.position.y = depart;
    const monter = () => {
      if (obj !== carte3D && (!artiste || obj !== artiste.objet)) return;
      const t = Math.min(1, (performance.now() - debut) / 1100), e = 1 - Math.pow(1 - t, 3);
      obj.position.y = depart + (arrivee - depart) * e;
      if (!artiste) obj.rotation.y = (1 - e) * Math.PI * 2;
      if (t < 1) requestAnimationFrame(monter); else carteLibre = true;
    };
    monter();
    eclat = 0.9;
    lancerOndes(1);
    lancerEclats(new THREE.Vector3(0, 1.4, 0), carte.rarete.couleur, 130, estNacree(carte.rarete), 3.5);
  }

  // ---------- L'entrée de la meilleure carte ----------
  // Les stats d'abord, une par une ; puis la carte en ombre, qui tourne et se révèle.
  // Plus la carte est rare, plus c'est long, sombre et spectaculaire (une ligne par rareté) :
  const ENTREES = [
    { noir: 0.15, debut: 0.4, pas: 0.95, pause: 0.3, tour: 0.55, tours: 1, rayons: 0.25, ondes: 1, eclats: 70,  vitesse: 3,   eclat: 0.6, pluie: 0 },   // Bronze : simple et rapide
    { noir: 0.4,  debut: 0.5, pas: 1.05, pause: 0.4, tour: 0.65, tours: 2, rayons: 0.35, ondes: 1, eclats: 110, vitesse: 4,   eclat: 0.8, pluie: 0 },   // Argent : une onde, deux tours
    { noir: 0.65, debut: 0.7, pas: 1.15, pause: 0.7, tour: 0.8,  tours: 2, rayons: 0.6,  ondes: 2, eclats: 160, vitesse: 5,   eclat: 1.1, pluie: 2 },   // Or : pluie d'or
    { noir: 0.8,  debut: 0.8, pas: 1.2,  pause: 0.9, tour: 0.85, tours: 3, rayons: 0.75, ondes: 2, eclats: 200, vitesse: 6,   eclat: 1.3, pluie: 2.5 }, // Platine : la lumière est aspirée
    { noir: 0.95, debut: 1,   pas: 1.3,  pause: 1.2, tour: 0.9,  tours: 4, rayons: 0.9,  ondes: 3, eclats: 230, vitesse: 6.5, eclat: 1.5, pluie: 3.2 }, // Diamant : plongée dans le noir
    { noir: 1,    debut: 1.1, pas: 1.4,  pause: 1.5, tour: 0.95, tours: 5, rayons: 1,    ondes: 3, eclats: 260, vitesse: 7,   eclat: 1.8, pluie: 4 },   // Icône : le grand jeu, en nacré
  ];
  let pluie = null;
  // Les moments (en secondes) d'une entrée avec tant de stats
  function tempsEntree(ordre, nbStats) {
    const E = ENTREES[ordre], ombre = E.debut + nbStats * E.pas, tour = ombre + E.pause, fin = tour + E.tour;
    return { debut: E.debut, pas: E.pas, ombre, tour, eclat: fin, fin: fin + 1.2 };
  }
  // etapes(nom, i) est appelé aux moments forts : "debut", "stat" (i = laquelle), "ombre", "eclat"
  async function sequenceCarte(carte, photoUrl, nbStats, etapes, stop) {
    nettoyer();
    const photo = await chargerImage(photoUrl);
    if (stop()) return;
    const R = carte.rarete, nacree = estNacree(R), E = ENTREES[R.ordre], T = tempsEntree(R.ordre, nbStats);
    couleurs(R.couleur, nacree);
    noirVoulu = E.noir;
    rayons.userData.force = 0;
    camPos.set(0, 1.6, 6.6); camCible.set(0, 1.6, 0);
    const obj = carte3D = creerCarte3D(carte, photo), mats = obj.children.map((m) => m.material);
    carteLibre = false;
    obj.position.set(0, 1.75, 0);
    obj.visible = false;
    scene.add(obj);
    const debut = performance.now(), faits = new Set();
    const une = (nom, f) => { if (!faits.has(nom)) { faits.add(nom); f(); } };
    const lisse = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
    une("debut", () => etapes("debut"));
    await new Promise((ok) => {
      const image = () => {
        if (stop() || carte3D !== obj) { poussiere.userData.aspire = 0; noirVoulu = 0; secousse = 0; ok(); return; }
        const t = (performance.now() - debut) / 1000;
        // Les stats : à chacune, une onde et les rayons grandissent
        const n = Math.min(nbStats - 1, Math.floor((t - T.debut) / T.pas));
        if (n >= 0) une("stat" + n, () => {
          rayons.userData.force = E.rayons * 0.45 * (n + 1) / nbStats;
          if (R.ordre) { lancerOndes(1); eclat = Math.max(eclat, 0.07 * R.ordre); }
          etapes("stat", n);
        });
        poussiere.userData.aspire = R.ordre >= 3 && t > T.debut && t < T.eclat ? lisse(T.debut, T.ombre, t) * (R.ordre - 2) * 0.5 : 0;
        if (t > T.ombre) une("ombre", () => { obj.visible = true; etapes("ombre"); });
        if (t > T.ombre && t < T.eclat) {
          // En ombre, de dos, à contre-jour, puis elle tourne de plus en plus vite
          const k = lisse(T.ombre, T.tour, t), tour = Math.pow(lisse(T.tour, T.eclat, t), 2);
          for (const m of mats) m.color.setScalar(0.12 + k * 0.6);
          obj.rotation.y = Math.PI + tour * Math.PI * (2 * E.tours - 1);
          obj.scale.setScalar(0.7 + 0.3 * k);
          rayons.userData.force = E.rayons * (0.45 + k * 0.2 + tour * 0.35);
          camPos.z = 6.6 - k * 1.5 - tour * 0.4;
          secousse = tour * 0.12 * R.ordre;
        }
        if (t >= T.eclat) {
          une("eclat", () => {
            secousse = 0; noirVoulu = 0; eclat = E.eclat;
            for (const m of mats) m.color.setScalar(0.85);
            lancerOndes(E.ondes);
            lancerEclats(new THREE.Vector3(0, 1.75, 0.2), R.couleur, E.eclats, nacree, E.vitesse);
            if (E.pluie) pluie = { reste: E.pluie, hex: R.couleur, nacree };
            rayons.userData.force = 0.12 + R.ordre * 0.05;
            camPos.set(0, 1.75, 4.9); camCible.set(0, 1.5, 0);
            etapes("eclat");
          });
          const k = Math.min(1, t - T.eclat);
          obj.rotation.y = Math.pow(1 - k, 3) * Math.PI * (R.ordre ? 2 : 0);
          obj.scale.setScalar(1 + (0.06 + 0.025 * R.ordre) * Math.sin(Math.min(1, k * 1.2) * Math.PI) * (1 - k));
        }
        if (t < T.fin) { requestAnimationFrame(image); return; }
        carteLibre = true;
        ok();
      };
      image();
    });
  }
  // Pluie de lumière après une carte Or ou une Icône
  function pleuvoir(dt) {
    if (!pluie) return;
    pluie.reste -= dt;
    if (pluie.reste <= 0) { pluie = null; return; }
    let n = 2;
    for (const p of eclats.userData.p) {
      if (!n) break;
      if (p.vie > 0) continue;
      n--;
      p.pos.set((Math.random() - 0.5) * 8, 4.6, (Math.random() - 0.5) * 3 - 0.5);
      p.v.set((Math.random() - 0.5) * 0.6, -1.2 - Math.random(), 0);
      p.vie = p.duree = 2 + Math.random();
      if (pluie.nacree) p.c.setHSL(0.55 + Math.random() * 0.38, 0.7, 0.72); else p.c.set(pluie.hex).lerp(new THREE.Color(0xffffff), Math.random() * 0.5);
    }
  }

  function nettoyer() {
    for (const o of [boite, artiste && artiste.objet, carte3D]) if (o) scene.remove(o);
    for (const x of morceaux) scene.remove(x.m);
    boite = null; artiste = null; carte3D = null; morceaux = []; secousse = 0; carteLibre = true; noirVoulu = 0; pluie = null;
    if (rayons) { rayons.userData.force = 0.1; poussiere.userData.aspire = 0; }
  }

  // ---------- Boucle d'animation ----------
  function boucle() {
    requestAnimationFrame(boucle);
    if (!actif) return;
    const dt = Math.min(0.05, horloge.getDelta()), t = horloge.elapsedTime;
    const spectre = Son.enLecture() ? Son.spectre() : null;
    let energie = 0, voix = 0;
    if (spectre) {
      for (let i = 1; i < 6; i++) energie += spectre[i];
      for (let i = 10; i < 40; i++) voix += spectre[i];
      energie = energie / 5 / 255; voix = voix / 30 / 255;
    }
    const doux = 1 - Math.exp(-dt * 3.2);
    camera.position.lerp(camPos, doux);
    regard.lerp(camCible, doux);
    if (secousse) camera.position.add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, 0).multiplyScalar(secousse * 0.03));
    camera.lookAt(regard);

    // Couleur et lumière changent en douceur
    teinte.lerp(teinteVoulue, 1 - Math.exp(-dt * 5));
    irise += (iriseVoulu - irise) * doux;
    noir += (noirVoulu - noir) * doux;
    const jour = 1 - noir;
    for (const [o, force] of [[fond, (0.85 + energie * 0.3 + eclat * 0.7) * jour], [sol, (0.8 + energie * 0.3 + eclat * 0.5) * jour]]) o.material.uniforms.force.value = force;
    const fr = rayons.material.uniforms.force;
    fr.value += ((rayons.userData.force || 0) + energie * 0.03 + eclat * 0.15 - fr.value) * (1 - Math.exp(-dt * 6));
    rayons.lookAt(camera.position);
    for (const o of [fond, sol, rayons, ...anneaux]) { o.material.uniforms.temps.value = t; o.material.uniforms.irise.value = irise; }
    for (const l of contre) { l.color.copy(teinte); l.intensity = (0.9 + energie * 0.6 + eclat) * jour; }
    for (const o of anneaux) {
      if (o.userData.t === -1) continue;
      o.userData.t += dt / 1.1;
      const k = o.userData.t;
      o.visible = k > 0 && k < 1;
      if (k >= 1) { o.userData.t = -1; continue; }
      if (k > 0) { o.scale.setScalar(1 + (1 - Math.pow(1 - k, 3)) * 8); o.material.uniforms.force.value = 0.22 * Math.pow(1 - k, 2); }
      o.lookAt(camera.position);
    }

    if (boite) {
      boite.position.y = 1.55 + Math.sin(t * 1.6) * 0.05;
      if (!secousse) boite.rotation.y = Math.sin(t * 0.7) * 0.35;
      else boite.position.x = (Math.random() - 0.5) * secousse * 0.04;
    }
    for (const x of morceaux) {
      x.v.y -= 5 * dt; x.m.position.addScaledVector(x.v, dt);
      x.m.rotation.x += dt * 4; x.m.rotation.y += dt * 3;
      x.vie -= dt; x.m.scale.setScalar(Math.max(0.01, Math.min(1, x.vie)));
      if (x.vie <= 0) scene.remove(x.m);
    }
    morceaux = morceaux.filter((x) => x.vie > 0);
    if (artiste) artiste.animer(dt, energie, voix);
    if (carte3D && carteLibre) {
      carte3D.rotation.y += (Math.sin(t * 0.7) * 0.22 - carte3D.rotation.y) * doux;
      carte3D.position.y = 1.75 + Math.sin(t * 1.4) * 0.03 + energie * 0.03;
    }

    // Poussière
    const a = poussiere.geometry.attributes.position, aspire = poussiere.userData.aspire;
    for (let i = 0; i < a.count; i++) {
      let x = a.getX(i), y = a.getY(i), z = a.getZ(i);
      if (aspire) {
        const f = dt * aspire * 1.5;
        x -= x * f; y += (1.75 - y) * f; z -= z * f;
        if (Math.hypot(x, y - 1.75) < 0.5) { const b = Math.random() * 6.28, r = 3.5 + Math.random() * 3; x = Math.cos(b) * r; y = 1.75 + Math.sin(b) * r * 0.6; z = (Math.random() - 0.5) * 3; }
      } else {
        y += dt * (0.08 + (i % 5) * 0.02); x += Math.sin(t * 0.4 + i) * dt * 0.05;
        if (y > 5.5) y = 0;
      }
      a.setXYZ(i, x, y, z);
    }
    a.needsUpdate = true;
    poussiere.material.opacity = 0.35 + energie * 0.2 + aspire * 0.4;
    poussiere.material.color.copy(teinte).lerp(new THREE.Color(0xffffff), 0.55);

    // Éclats
    pleuvoir(dt);
    const ep = eclats.geometry.attributes.position, ec = eclats.geometry.attributes.color;
    eclats.userData.p.forEach((p, i) => {
      if (p.vie > 0) {
        p.vie -= dt;
        p.v.multiplyScalar(Math.exp(-dt * (p.v.y < -0.9 ? 0.3 : 1.9))); p.v.y -= 0.5 * dt;
        p.pos.addScaledVector(p.v, dt);
        if (p.vie <= 0) p.pos.set(0, -50, 0);
      }
      const k = Math.max(0, p.vie / p.duree);
      ep.setXYZ(i, p.pos.x, p.pos.y, p.pos.z);
      ec.setXYZ(i, p.c.r * k, p.c.g * k, p.c.b * k);
    });
    ep.needsUpdate = ec.needsUpdate = true;

    eclat = Math.max(0, eclat - dt * 1.3);
    composer.render();
  }

  return {
    init, taille, montrerBoite, ouvrirBoite, dureeOuverture, PALIER, montrerArtiste, sequenceCarte, tempsEntree, nettoyer,
    feter(rarete) { couleurs(rarete.couleur, estNacree(rarete)); eclat = 0.7; lancerOndes(1); lancerEclats(new THREE.Vector3(0, 1.6, 0), rarete.couleur, 110, estNacree(rarete), 5); },
    demarrer() { actif = true; horloge && horloge.getDelta(); taille(); },
    arreter() { actif = false; },
  };
})();

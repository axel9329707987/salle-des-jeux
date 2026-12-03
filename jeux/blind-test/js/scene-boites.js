// =====================================================================
//  SCÈNE 3D DES BOÎTES (Three.js) — la boîte sur son socle, l'ouverture façon « pack FIFA »,
//  puis la mini-scène de concert où l'artiste apparaît (perso cartoon ou carte avec sa photo).
//  Tout réagit à la musique grâce au visualiseur du jeu (Son.spectre()).
// =====================================================================

const SceneBoites = (() => {
  const ACCENT = Ambiance.couleurs()[0]; // la couleur de ta waveform
  let renderer, scene, camera, composer, horloge, canvas;
  let pret = false, actif = false;
  let boite = null, artiste = null, carte3D = null;
  const projecteurs = [], fumees = [];
  let confettis = null, ecranLed = null, anneau = null, couleurRarete = new THREE.Color(ACCENT);
  let camCible = new THREE.Vector3(0, 1.4, 0), camPos = new THREE.Vector3(0, 1.8, 6.5);
  let secousse = 0, eclat = 0, morceaux = [];

  // --- Petites textures dessinées à la main (canvas) ---
  function texteFumee() {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d");
    const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    d.addColorStop(0, "rgba(255,255,255,0.35)"); d.addColorStop(0.5, "rgba(255,255,255,0.12)"); d.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = d; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function init(c) {
    if (pret) return;
    canvas = c;
    // Les couleurs écrites en hexadécimal sont des couleurs « d'écran » (sRGB) :
    // sans ça, les noirs ressortent gris et tout paraît délavé.
    THREE.ColorManagement.legacyMode = false;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x06070a);
    scene.fog = new THREE.Fog(0x06070a, 9, 22);
    camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
    camera.position.copy(camPos);
    horloge = new THREE.Clock();

    // Post-traitement : le « bloom » qui fait briller le vert radium
    composer = new THREE.EffectComposer(renderer);
    composer.addPass(new THREE.RenderPass(scene, camera));
    composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(512, 512), 0.55, 0.5, 0.85));
    composer.addPass(new THREE.ShaderPass(THREE.GammaCorrectionShader));

    // Lumières de base
    scene.add(new THREE.HemisphereLight(0xc4c8d0, 0x0c0d12, 0.5));
    const face = new THREE.DirectionalLight(0xffffff, 0.75);
    face.position.set(2, 5, 6);
    face.castShadow = true;
    face.shadow.mapSize.set(1024, 1024);
    scene.add(face);

    // Sol + scène ronde
    const sol = new THREE.Mesh(new THREE.CircleGeometry(20, 48), new THREE.MeshStandardMaterial({ color: 0x07080a, roughness: 0.35, metalness: 0.6 }));
    sol.rotation.x = -Math.PI / 2;
    sol.receiveShadow = true;
    scene.add(sol);
    const grille = new THREE.GridHelper(30, 60, 0x26282e, 0x14161a);
    grille.position.y = 0.002;
    scene.add(grille);
    const plateau = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.05, 0.32, 48), new THREE.MeshStandardMaterial({ color: 0x101218, roughness: 0.4, metalness: 0.8 }));
    plateau.position.y = 0.16;
    plateau.receiveShadow = true;
    scene.add(plateau);
    anneau = new THREE.Mesh(new THREE.TorusGeometry(1.98, 0.035, 8, 96), new THREE.MeshBasicMaterial({ color: ACCENT }));
    anneau.rotation.x = Math.PI / 2;
    anneau.position.y = 0.3;
    scene.add(anneau);

    // Enceintes de chaque côté
    for (const x of [-3.1, 3.1]) {
      const enceinte = new THREE.Group();
      enceinte.position.set(x, 0, -0.6);
      const caisse = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 0.8), new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.6 }));
      caisse.position.y = 1.1;
      enceinte.add(caisse);
      for (const [y, r] of [[1.55, 0.28], [0.75, 0.36]]) {
        const hp = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 }));
        hp.position.set(0, y, 0.401);
        hp.userData.hp = true;
        enceinte.add(hp);
        const bord = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.03, 32), new THREE.MeshBasicMaterial({ color: ACCENT }));
        bord.position.set(0, y, 0.402);
        enceinte.add(bord);
      }
      scene.add(enceinte);
    }

    // Écran LED derrière la scène (on y dessine un égaliseur)
    const c2 = document.createElement("canvas"); c2.width = 512; c2.height = 256;
    ecranLed = { canvas: c2, g: c2.getContext("2d"), texture: new THREE.CanvasTexture(c2), titre: "" };
    ecranLed.texture.encoding = THREE.sRGBEncoding;
    const ecran = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 3.6), new THREE.MeshBasicMaterial({ map: ecranLed.texture, color: 0x8a8a8a }));
    ecran.position.set(0, 2.6, -3.2);
    scene.add(ecran);

    // Projecteurs (lumière + cône visible)
    const coneMat = () => new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    for (let i = 0; i < 4; i++) {
      const x = [-3.4, -1.2, 1.2, 3.4][i];
      const spot = new THREE.SpotLight(ACCENT, 2.2, 16, 0.32, 0.6, 1.2);
      spot.position.set(x, 6.5, 1.5);
      spot.target.position.set(0, 0.5, 0);
      scene.add(spot, spot.target);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.85, 7, 24, 1, true), coneMat());
      cone.geometry.translate(0, -3.5, 0);
      cone.position.copy(spot.position);
      scene.add(cone);
      projecteurs.push({ spot, cone, phase: i * 1.7 });
    }

    // Fumée au ras du sol
    const tf = texteFumee();
    for (let i = 0; i < 16; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tf, color: ACCENT, transparent: true, opacity: 0.06, depthWrite: false }));
      s.scale.setScalar(2.4 + Math.random() * 2);
      s.position.set((Math.random() - 0.5) * 8, 0.4 + Math.random() * 0.5, (Math.random() - 0.5) * 3);
      s.userData.v = (Math.random() - 0.5) * 0.25;
      scene.add(s);
      fumees.push(s);
    }

    // Confettis (une seule géométrie « instanciée » : 400 petits carrés)
    const nb = 400;
    confettis = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.06, 0.1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), nb);
    confettis.userData.p = Array.from({ length: nb }, () => ({ pos: new THREE.Vector3(0, -50, 0), v: new THREE.Vector3(), rot: new THREE.Euler(), vr: Math.random() * 6 }));
    const loin = new THREE.Matrix4().makeTranslation(0, -50, 0); // rangés sous le sol en attendant
    for (let i = 0; i < nb; i++) { confettis.setColorAt(i, new THREE.Color(0xffffff)); confettis.setMatrixAt(i, loin); }
    scene.add(confettis);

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
    // sur téléphone (écran haut), on recule la caméra pour tout voir
    camera.fov = camera.aspect < 0.8 ? 62 : 42;
    camera.updateProjectionMatrix();
  }

  function couleurs(hex) {
    couleurRarete = new THREE.Color(hex);
    anneau.material.color.copy(couleurRarete);
    for (const p of projecteurs) { p.spot.color.copy(couleurRarete); p.cone.material.color.copy(couleurRarete); }
    for (const f of fumees) f.material.color.copy(couleurRarete).lerp(new THREE.Color(ACCENT), 0.4);
  }

  // --- La boîte (un gros « booster » avec le logo) ---
  function dessinerFaceBoite(rarete) {
    const c = document.createElement("canvas"); c.width = 360; c.height = 512;
    const g = c.getContext("2d");
    const fond = g.createLinearGradient(0, 0, 0, 512);
    fond.addColorStop(0, "#14161c"); fond.addColorStop(1, "#06070a");
    g.fillStyle = fond; g.fillRect(0, 0, 360, 512);
    g.strokeStyle = rarete.couleur; g.lineWidth = 10; g.strokeRect(14, 14, 332, 484);
    for (let i = 0; i < 9; i++) { g.globalAlpha = 0.08; g.fillStyle = rarete.couleur; g.fillRect(0, 40 + i * 52, 360, 18); }
    g.globalAlpha = 1;
    // vinyle
    g.beginPath(); g.arc(180, 210, 105, 0, Math.PI * 2); g.fillStyle = "#050505"; g.fill();
    for (let r = 30; r < 105; r += 7) { g.beginPath(); g.arc(180, 210, r, 0, Math.PI * 2); g.strokeStyle = "rgba(255,255,255,0.10)"; g.lineWidth = 2; g.stroke(); }
    g.beginPath(); g.arc(180, 210, 34, 0, Math.PI * 2); g.fillStyle = rarete.couleur; g.fill();
    g.fillStyle = "#050505"; g.font = "bold 30px Consolas, monospace"; g.textAlign = "center"; g.fillText("?", 180, 221);
    g.fillStyle = ACCENT; g.font = "900 44px Consolas, monospace"; g.fillText("BLIND", 180, 375); g.fillText("TEST", 180, 420);
    g.fillStyle = rarete.couleur; g.font = "bold 26px Consolas, monospace"; g.fillText("BOÎTE " + rarete.nom.toUpperCase(), 180, 470);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function montrerBoite(rarete) {
    nettoyer();
    couleurs(rarete.couleur);
    const face = dessinerFaceBoite(rarete);
    const cote = new THREE.MeshStandardMaterial({ color: 0x0f1116, metalness: 0.7, roughness: 0.35, emissive: new THREE.Color(rarete.couleur), emissiveIntensity: 0.25 });
    const faceMat = new THREE.MeshStandardMaterial({ map: face, metalness: 0.3, roughness: 0.4, emissive: 0xffffff, emissiveMap: face, emissiveIntensity: 0.35 });
    boite = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.92, 0.3), [cote, cote, cote, cote, faceMat, faceMat]);
    boite.position.set(0, 1.55, 0);
    boite.castShadow = true;
    const bords = new THREE.LineSegments(new THREE.EdgesGeometry(boite.geometry), new THREE.LineBasicMaterial({ color: new THREE.Color(rarete.couleur) }));
    boite.add(bords);
    scene.add(boite);
    ecranLed.titre = "BOÎTE " + rarete.nom.toUpperCase();
    camPos.set(0, 1.9, 5.2); camCible.set(0, 1.45, 0);
  }

  // Les fissures de lumière : des lignes brisées qui partent du centre et s'allongent
  function creerFissures() {
    const c = document.createElement("canvas"); c.width = 270; c.height = 384;
    const tex = new THREE.CanvasTexture(c);
    const lignes = Array.from({ length: 9 }, (_, i) => {
      let a = (i / 9) * Math.PI * 2 + Math.random() * 0.4, x = 135, y = 192;
      const pts = [[x, y]];
      for (let k = 0; k < 9; k++) { a += (Math.random() - 0.5) * 1.1; x += Math.cos(a) * 28; y += Math.sin(a) * 28; pts.push([x, y]); }
      return pts;
    });
    const plan = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.92), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
    plan.position.z = 0.156;
    const dos = plan.clone(); dos.position.z = -0.156; dos.rotation.y = Math.PI;
    return {
      plans: [plan, dos],
      dessiner(k, hex) {
        const g = c.getContext("2d");
        g.clearRect(0, 0, 270, 384);
        g.lineJoin = "round";
        for (const [largeur, coul, flou] of [[7, hex, 16], [2.5, "#ffffff", 0]]) {
          g.strokeStyle = coul; g.lineWidth = largeur * Math.min(1, 0.4 + k); g.shadowColor = hex; g.shadowBlur = flou;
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

  // Ouvre la boîte : elle se fissure, la lumière passe de rareté en rareté, puis elle éclate.
  // teintes : de la plus commune à celle de la meilleure carte ; stop() : on arrête tout.
  function ouvrirBoite(teintes, surTeinte, stop) {
    return new Promise((ok) => {
      if (!boite) { ok(); return; }
      const maBoite = boite, debut = performance.now(), duree = 1.1 + teintes.length * 0.55;
      const fissures = creerFissures();
      maBoite.add(...fissures.plans);
      const rayons = new THREE.Group();
      for (let i = 0; i < 10; i++) {
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.14, 7, 8, 1, true),
          new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
        r.geometry.translate(0, 3.5, 0);
        r.rotation.z = (i / 10) * Math.PI * 2;
        rayons.add(r);
      }
      rayons.position.copy(maBoite.position);
      scene.add(rayons);
      let n = -1;
      const etape = () => {
        if (stop() || boite !== maBoite) { secousse = 0; scene.remove(rayons); ok(); return; }
        const t = (performance.now() - debut) / 1000, k = Math.min(1, t / duree);
        const voulu = Math.min(teintes.length - 1, Math.floor(Math.max(0, t - 0.5) / 0.55));
        if (voulu !== n) {
          n = voulu;
          couleurs(teintes[n]);
          for (const r of rayons.children) r.material.color.set(teintes[n]);
          eclat = Math.max(eclat, 0.45);
          if (n) surTeinte(n);
        }
        secousse = k;
        maBoite.rotation.y = Math.sin(t * (5 + t * 4)) * 0.22 * k;
        fissures.dessiner(k, teintes[n]);
        rayons.rotation.z += 0.004 + k * 0.02;
        rayons.children.forEach((r, i) => { r.material.opacity = Math.min(0.55, Math.max(0, k - 0.25 - i * 0.04) * 0.8); });
        camPos.set(0, 1.8, 5.2 - k * 1.2);
        if (k < 1) { requestAnimationFrame(etape); return; }
        secousse = 0;
        eclat = 1.4;
        const teinte = teintes[teintes.length - 1];
        eclater(maBoite, teinte);
        lancerConfettis(maBoite.position, teinte, 260);
        scene.remove(maBoite); boite = null;
        camPos.set(0, 1.9, 5.6);
        setTimeout(() => scene.remove(rayons), 350);
        ok();
      };
      etape();
    });
  }

  // La boîte éclate en petits blocs
  function eclater(b, hex) {
    const geo = new THREE.BoxGeometry(0.32, 0.36, 0.22);
    const mat = new THREE.MeshStandardMaterial({ color: 0x15171d, metalness: 0.6, roughness: 0.4, emissive: new THREE.Color(hex), emissiveIntensity: 0.5 });
    for (let x = 0; x < 4; x++) for (let y = 0; y < 5; y++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(b.position.x - 0.5 + x * 0.33, b.position.y - 0.76 + y * 0.38, 0);
      const v = new THREE.Vector3((x - 1.5) * 2.2 + (Math.random() - 0.5), (y - 1.2) * 1.3 + Math.random() * 2, (Math.random() - 0.35) * 6);
      scene.add(m);
      morceaux.push({ m, v, vie: 1.6 });
    }
  }

  function lancerConfettis(depuis, hex, nombre = 200) {
    const coul = [new THREE.Color(hex), new THREE.Color(ACCENT), new THREE.Color(0xffffff)];
    const ps = confettis.userData.p;
    for (let i = 0; i < Math.min(nombre, ps.length); i++) {
      const p = ps[i];
      p.pos.copy(depuis);
      p.v.set((Math.random() - 0.5) * 7, 3 + Math.random() * 6, (Math.random() - 0.5) * 5);
      confettis.setColorAt(i, coul[i % 3]);
    }
    confettis.instanceColor.needsUpdate = true;
  }

  // --- La carte 3D avec la photo (pour les artistes sans perso) ---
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

  function dessinerCarte(carte, img) {
    const W = 512, H = 720, R = carte.rarete, P = "'Segoe UI', sans-serif";
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d");
    const rond = (m, r) => { g.beginPath(); g.moveTo(m + r, m); g.arcTo(W - m, m, W - m, H - m, r); g.arcTo(W - m, H - m, m, H - m, r); g.arcTo(m, H - m, m, m, r); g.arcTo(m, m, W - m, m, r); g.closePath(); };
    // Cadre de métal
    const cadre = g.createLinearGradient(0, 0, W, H);
    cadre.addColorStop(0, R.couleur); cadre.addColorStop(0.35, "#ffffff"); cadre.addColorStop(0.5, R.couleur); cadre.addColorStop(0.75, R.sombre); cadre.addColorStop(1, R.couleur);
    rond(2, 38); g.fillStyle = cadre; g.fill();
    // Photo en grand
    g.save(); rond(16, 28); g.clip();
    g.fillStyle = R.sombre; g.fillRect(0, 0, W, H);
    if (img) { const t = H * 0.82; g.drawImage(img, (W - t) / 2, 0, t, t); }
    const voile = g.createLinearGradient(0, H * 0.4, 0, H * 0.8);
    voile.addColorStop(0, "rgba(6,7,10,0)"); voile.addColorStop(1, "rgba(6,7,10,0.97)");
    g.fillStyle = voile; g.fillRect(0, H * 0.4, W, H);
    g.restore();
    // Note
    g.fillStyle = "rgba(6,7,10,0.78)"; g.fillRect(36, 36, 112, 104);
    g.textAlign = "center"; g.fillStyle = "#fff"; g.font = `900 64px ${P}`; g.fillText(String(carte.note), 92, 96);
    g.fillStyle = R.couleur; g.font = `bold 21px ${P}`; g.fillText(R.nom.toUpperCase(), 92, 126);
    let taillePolice = 58;
    const nom = carte.nom.toUpperCase();
    do { g.font = `900 ${taillePolice}px ${P}`; taillePolice -= 2; } while (g.measureText(nom).width > W - 80 && taillePolice > 22);
    g.fillStyle = "#fff"; g.fillText(nom, W / 2, 590);
    g.fillStyle = R.couleur; g.font = `bold 26px ${P}`; g.fillText(carte.genres[0] || "", W / 2, 632);
    g.fillStyle = "#b9bec7"; g.font = `22px ${P}`; g.fillText(`${carte.fans.toLocaleString("fr-FR")} fans`, W / 2, 668);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    return t;
  }

  // --- Montrer un artiste sur scène ---
  // apparition = true : il sort du sol avec de la fumée et des confettis (révélation du pack)
  async function montrerArtiste(carte, photoUrl, apparition = true, encore = () => true) {
    nettoyer();
    couleurs(carte.rarete.couleur);
    ecranLed.titre = carte.nom.toUpperCase();
    const photo = await chargerImage(photoUrl);
    if (!encore()) return;
    ecranLed.photo = photo;
    const look = Avatars.look(carte.nom);
    if (look) {
      artiste = Avatars.creer(look);
      artiste.objet.position.set(0, apparition ? -3 : 0.32, 0);
      scene.add(artiste.objet);
      camPos.set(0, 1.9, 5.4); camCible.set(0, 1.55, 0);
    } else {
      const tex = dessinerCarte(carte, photo);
      const dos = new THREE.MeshStandardMaterial({ color: 0x0f1116, metalness: 0.8, roughness: 0.3, emissive: new THREE.Color(carte.rarete.couleur), emissiveIntensity: 0.2 });
      const avant = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false });
      carte3D = new THREE.Group();
      const plan = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.25), avant);
      plan.position.z = 0.02;
      const arriere = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.25), dos);
      arriere.rotation.y = Math.PI;
      carte3D.add(plan, arriere);
      carte3D.position.set(0, apparition ? -2 : 1.65, 0);
      scene.add(carte3D);
      camPos.set(0, 1.7, 4.6); camCible.set(0, 1.6, 0);
    }
    if (apparition) {
      const debut = performance.now();
      const obj = artiste ? artiste.objet : carte3D;
      const arrivee = artiste ? 0.32 : 1.65;
      const depart = obj.position.y;
      const monter = () => {
        const t = Math.min(1, (performance.now() - debut) / 1100);
        const e = 1 - Math.pow(1 - t, 3);
        obj.position.y = depart + (arrivee - depart) * e;
        if (!artiste) obj.rotation.y = (1 - e) * Math.PI * 4;
        if (t < 1) requestAnimationFrame(monter);
      };
      monter();
      eclat = 1;
      lancerConfettis(new THREE.Vector3(0, 0.5, 0), carte.rarete.couleur, 400);
      for (const f of fumees) f.material.opacity = 0.12;
    }
  }

  function nettoyer() {
    for (const o of [boite, artiste && artiste.objet, carte3D]) if (o) scene.remove(o);
    for (const x of morceaux) scene.remove(x.m);
    boite = null; artiste = null; carte3D = null; morceaux = []; secousse = 0;
    if (ecranLed) ecranLed.photo = null;
  }

  // --- Boucle d'animation ---
  function dessinerLed(spectre, t) {
    const { g, canvas: c } = ecranLed;
    g.fillStyle = "#030406"; g.fillRect(0, 0, c.width, c.height);
    const hex = "#" + couleurRarete.getHexString();
    if (ecranLed.photo) {
      g.globalAlpha = 0.35;
      g.drawImage(ecranLed.photo, c.width / 2 - 128, 0, 256, 256);
      g.globalAlpha = 1;
    }
    const n = 48;
    for (let i = 0; i < n; i++) {
      const v = spectre ? spectre[Math.floor(2 + i * 1.4)] / 255 : 0.15 + 0.1 * Math.sin(t * 3 + i * 0.4);
      const h = v * 200;
      g.fillStyle = i % 2 ? hex : ACCENT;
      g.globalAlpha = 0.85;
      g.fillRect(i * (c.width / n) + 2, c.height - h, c.width / n - 4, h);
    }
    g.globalAlpha = 1;
    // grille de « LED »
    g.fillStyle = "rgba(0,0,0,0.45)";
    for (let x = 0; x < c.width; x += 4) g.fillRect(x, 0, 1, c.height);
    for (let y = 0; y < c.height; y += 4) g.fillRect(0, y, c.width, 1);
    // texte qui défile
    g.font = "900 34px Consolas, monospace"; g.fillStyle = "#f2f4f6";
    const txt = (ecranLed.titre || "BLIND TEST") + "   ★   ";
    const w = g.measureText(txt).width;
    const x0 = -((t * 120) % w);
    for (let x = x0; x < c.width; x += w) g.fillText(txt, x, 44);
    ecranLed.texture.needsUpdate = true;
  }

  function boucle() {
    requestAnimationFrame(boucle);
    if (!actif) return;
    const dt = Math.min(0.05, horloge.getDelta());
    const t = horloge.elapsedTime;
    const spectre = typeof Son !== "undefined" ? Son.spectre() : null;
    let energie = 0, voix = 0;
    if (spectre && Son.enLecture()) {
      for (let i = 1; i < 6; i++) energie += spectre[i];
      for (let i = 10; i < 40; i++) voix += spectre[i];
      energie = energie / 5 / 255; voix = voix / 30 / 255;
    }

    // caméra : glisse doucement vers sa cible, avec tremblement pendant l'ouverture
    camera.position.lerp(camPos, 0.05);
    camera.position.x += Math.sin(t * 0.4) * 0.002;
    if (secousse) camera.position.add(new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5), 0).multiplyScalar(secousse * 0.05));
    camera.lookAt(camCible);

    if (boite) {
      boite.position.y = 1.55 + Math.sin(t * 2) * 0.06;
      if (!secousse) boite.rotation.y = Math.sin(t * 0.8) * 0.5;
      else boite.position.x = (Math.random() - 0.5) * secousse * 0.12;
    }
    for (const x of morceaux) {
      x.v.y -= 7 * dt; x.m.position.addScaledVector(x.v, dt);
      x.m.rotation.x += dt * 5; x.m.rotation.y += dt * 4;
      x.vie -= dt; x.m.scale.setScalar(Math.max(0.01, Math.min(1, x.vie)));
      if (x.vie <= 0) scene.remove(x.m);
    }
    morceaux = morceaux.filter((x) => x.vie > 0);
    if (artiste) artiste.animer(dt, energie, voix);
    if (carte3D && carte3D.position.y > 1.5) {
      carte3D.rotation.y = Math.sin(t * 0.7) * 0.35;
      carte3D.position.y = 1.65 + Math.sin(t * 1.6) * 0.05 + energie * 0.08;
    }

    for (const p of projecteurs) {
      const a = t * 0.6 + p.phase;
      p.spot.target.position.set(Math.sin(a) * 1.4, 0.4, Math.cos(a * 0.7) * 0.8);
      p.cone.lookAt(p.spot.target.position);
      p.cone.rotateX(-Math.PI / 2);
      p.spot.intensity = 0.45 + energie * 1.1 + eclat * 1.2;
      p.cone.material.opacity = 0.012 + energie * 0.03 + eclat * 0.04;
    }
    anneau.scale.setScalar(1 + energie * 0.04);
    for (const f of fumees) {
      f.position.x += f.userData.v * dt;
      if (Math.abs(f.position.x) > 5) f.userData.v *= -1;
      f.material.opacity += (0.06 + energie * 0.05 - f.material.opacity) * 0.01;
    }
    scene.traverse((o) => { if (o.userData.hp) o.scale.setScalar(1 + energie * 0.12); });

    // confettis
    const ps = confettis.userData.p, m = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (p.pos.y < -10) continue;
      p.v.y -= 6 * dt; p.v.multiplyScalar(0.985);
      p.pos.addScaledVector(p.v, dt);
      if (p.pos.y < 0.02) { p.pos.y = 0.02; p.v.set(0, 0, 0); }
      p.rot.x += p.vr * dt; p.rot.y += p.vr * 0.7 * dt;
      q.setFromEuler(p.rot);
      m.compose(p.pos, q, new THREE.Vector3(1, 1, 1));
      confettis.setMatrixAt(i, m);
    }
    confettis.instanceMatrix.needsUpdate = true;

    eclat = Math.max(0, eclat - dt * 1.5);
    dessinerLed(spectre && Son.enLecture() ? spectre : null, t);
    composer.render();
  }

  return {
    init, taille, montrerBoite, ouvrirBoite, montrerArtiste, nettoyer,
    feter(hex) { couleurs(hex); eclat = 1; lancerConfettis(new THREE.Vector3(0, 1, 0), hex, 240); },
    demarrer() { actif = true; horloge && horloge.getDelta(); taille(); },
    arreter() { actif = false; },
  };
})();

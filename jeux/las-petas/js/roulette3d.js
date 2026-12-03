// =====================================================================
//  ROULETTE 3D — la roue, la bille, la caméra et les lumières (Three.js)
// =====================================================================
//  Three.js (plateforme/lib/three.min.js, licence MIT) dessine de la vraie 3D avec la carte graphique.
//  Ce fichier ne s'occupe QUE de l'image. Les règles et les gains sont dans roulette.js.
//
//  Utilisation :
//    Roue3D.demarrer(canvas)   → affiche la roue (elle tourne doucement)
//    await Roue3D.lancer(n)    → lance la bille, qui finit dans la case du numéro n
//    Roue3D.arreter()          → met l'animation en pause (quand on quitte l'écran)
// =====================================================================

const Roue3D = (() => {
  const PAS = (Math.PI * 2) / 37;          // angle d'une case
  const R_PISTE = 2.86;                    // rayon où la bille tourne au début
  const R_POCHE = 1.80;                    // rayon des cases
  const Y_ROTOR = 0.36;                    // hauteur du plateau tournant
  const R_BILLE = 0.075;
  const Y_POCHE = Y_ROTOR + R_BILLE + 0.005;
  const VITESSE_REPOS = 0.32;              // la roue tourne toujours un peu (rad/s)

  let renderer = null, scene, camera, rotor, bille, canvasEl;
  let pret = false, actif = false, dernier = 0;
  let angleRotor = 0;
  let billeAuRepos = null;                 // { phi } : la bille est dans une case (angle dans le repère de la roue)
  let anim = null;                         // le lancer en cours
  const cam = { pos: new Float32Array([0, 6.3, 6.6]), regard: new Float32Array([0, 0.3, 0.2]) };

  // ---------- Textures dessinées par le code ----------
  function textureBois(teinte = [92, 40, 18], taille = 512) {
    const c = document.createElement("canvas"); c.width = c.height = taille;
    const g = c.getContext("2d");
    g.fillStyle = `rgb(${teinte})`; g.fillRect(0, 0, taille, taille);
    for (let i = 0; i < 220; i++) { // veines du bois
      const y = Math.random() * taille, a = 0.04 + Math.random() * 0.12;
      g.strokeStyle = Math.random() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,200,150,${a * 0.6})`;
      g.lineWidth = 1 + Math.random() * 3;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= taille; x += 16) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 6 + Math.sin(x * 0.005 + i * 3) * 10);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function textureFeutre() {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#0e5c38"; g.fillRect(0, 0, 256, 256);
    const img = g.getImageData(0, 0, 256, 256);
    for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - 0.5) * 18; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 12);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  // Le dessus de la roue : cases colorées + anneau des numéros + bois du centre
  function textureRotor() {
    const S = 2048, c = document.createElement("canvas"); c.width = c.height = S;
    const g = c.getContext("2d");
    const m = S / 2, k = m / 2.22; // 2.22 = rayon du plateau
    const couleur = (n) => (n === 0 ? "#0b8a46" : ROUGES.has(n) ? "#b80f26" : "#121014");
    const anneau = (r1, r2, a1, a2, fill) => {
      g.beginPath(); g.arc(m, m, r2 * k, a1, a2); g.arc(m, m, r1 * k, a2, a1, true); g.closePath();
      g.fillStyle = fill; g.fill();
    };
    // bois sous tout
    const bois = textureBois([80, 34, 14], 1024).image;
    g.drawImage(bois, 0, 0, S, S);
    ORDRE_ROUE.forEach((n, i) => {
      const a1 = i * PAS - PAS / 2, a2 = i * PAS + PAS / 2;
      // fond de case (plus sombre vers l'intérieur → effet de profondeur)
      const grad = g.createRadialGradient(m, m, 1.5 * k, m, m, 2.0 * k);
      grad.addColorStop(0, "#050304"); grad.addColorStop(0.35, couleur(n)); grad.addColorStop(1, couleur(n));
      anneau(1.52, 2.02, a1, a2, grad);
      // anneau des numéros
      anneau(2.02, 2.22, a1, a2, couleur(n));
      // numéro, écrit "debout" vers l'extérieur
      g.save();
      g.translate(m + Math.cos(i * PAS) * 2.12 * k, m + Math.sin(i * PAS) * 2.12 * k);
      g.rotate(i * PAS + Math.PI / 2);
      g.fillStyle = "#fffaf0";
      g.font = `bold ${Math.round(0.13 * k)}px Georgia, serif`;
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(String(n), 0, 0);
      g.restore();
    });
    // filets dorés
    g.strokeStyle = "#e8c46a"; g.lineWidth = 6;
    for (const r of [1.52, 2.02, 2.22]) { g.beginPath(); g.arc(m, m, r * k, 0, Math.PI * 2); g.stroke(); }
    const t = new THREE.CanvasTexture(g.canvas);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  }

  // Un "décor" flou pour les reflets du métal et du vernis (lampes du casino)
  function environnement() {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256;
    const g = c.getContext("2d");
    const fond = g.createLinearGradient(0, 0, 0, 256);
    fond.addColorStop(0, "#3a2a20"); fond.addColorStop(0.5, "#120c0a"); fond.addColorStop(1, "#0a2a18");
    g.fillStyle = fond; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 14; i++) {
      const x = Math.random() * 512, y = 20 + Math.random() * 90, r = 10 + Math.random() * 30;
      const l = g.createRadialGradient(x, y, 0, x, y, r);
      l.addColorStop(0, i % 4 === 0 ? "rgba(255,80,100,0.9)" : "rgba(255,230,180,1)"); l.addColorStop(1, "rgba(255,230,180,0)");
      g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  // ---------- Construction de la scène ----------
  function construire() {
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x08060a, 14, 30);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromEquirectangular(environnement()).texture;

    // Matériaux
    const bois = new THREE.MeshPhysicalMaterial({ map: textureBois(), roughness: 0.45, clearcoat: 1, clearcoatRoughness: 0.15, side: THREE.DoubleSide });
    const boisClair = new THREE.MeshPhysicalMaterial({ map: textureBois([150, 92, 48]), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
    const laiton = new THREE.MeshStandardMaterial({ color: 0xd9b25c, metalness: 1, roughness: 0.22 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xeeeef4, metalness: 1, roughness: 0.08 });

    // Table en feutre
    const table = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: textureFeutre(), roughness: 1 }));
    table.rotation.x = -Math.PI / 2;
    table.receiveShadow = true;
    scene.add(table);

    // Cuvette (fixe) : un profil qu'on fait tourner autour de l'axe (LatheGeometry)
    const v = (x, y) => new THREE.Vector2(x, y);
    const cuve = new THREE.Mesh(new THREE.LatheGeometry([v(3.55, 0), v(3.55, 0.7), v(3.46, 0.82), v(3.2, 0.86), v(3.08, 0.8), v(3.02, 0.68)], 128), bois);
    const piste = new THREE.Mesh(new THREE.LatheGeometry([v(3.02, 0.68), v(2.94, 0.62), v(2.3, 0.44), v(2.24, 0.37), v(2.23, 0.2)], 128), boisClair);
    for (const m of [cuve, piste]) { m.castShadow = m.receiveShadow = true; scene.add(m); }

    // Losanges dorés sur la pente (ils font rebondir la bille)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const l = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), laiton);
      l.scale.set(1.8, 0.55, 0.7);
      l.position.set(Math.cos(a) * 2.62, 0.54, Math.sin(a) * 2.62);
      l.rotation.y = -a + Math.PI / 2;
      l.castShadow = true;
      scene.add(l);
    }

    // ----- Le cylindre qui tourne (rotor) -----
    rotor = new THREE.Group();
    scene.add(rotor);
    const dessus = new THREE.Mesh(new THREE.CircleGeometry(2.22, 128), new THREE.MeshPhysicalMaterial({ map: textureRotor(), roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 }));
    dessus.rotation.x = -Math.PI / 2;
    dessus.position.y = Y_ROTOR;
    dessus.receiveShadow = true;
    rotor.add(dessus);
    const bord = new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.03, 12, 128), laiton);
    bord.rotation.x = Math.PI / 2; bord.position.y = Y_ROTOR + 0.01;
    rotor.add(bord);
    // Séparations dorées entre les cases (les "frettes")
    const fretteGeo = new THREE.BoxGeometry(0.5, 0.09, 0.018);
    for (let i = 0; i < 37; i++) {
      const b = i * PAS + PAS / 2;
      const f = new THREE.Mesh(fretteGeo, laiton);
      f.position.set(Math.cos(b) * 1.77, Y_ROTOR + 0.045, Math.sin(b) * 1.77);
      f.rotation.y = -b;
      f.castShadow = true;
      rotor.add(f);
    }
    // Cône central en bois + croisillon chromé
    const cone = new THREE.Mesh(new THREE.LatheGeometry([v(1.53, Y_ROTOR), v(1.45, 0.42), v(1.0, 0.6), v(0.5, 0.73), v(0.22, 0.78), v(0, 0.8)], 96), bois);
    cone.castShadow = cone.receiveShadow = true;
    rotor.add(cone);
    const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.36, 32), chrome);
    pied.position.y = 0.95; rotor.add(pied);
    const boule = new THREE.Mesh(new THREE.SphereGeometry(0.12, 32, 16), chrome);
    boule.position.y = 1.16; rotor.add(boule);
    for (let i = 0; i < 2; i++) {
      const bras = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.0, 16), chrome);
      bras.rotation.z = Math.PI / 2; bras.rotation.y = i * Math.PI / 2; bras.position.y = 1.0;
      rotor.add(bras);
      for (const s of [-1, 1]) {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.055, 24, 12), chrome);
        p.position.set(i ? 0 : s * 0.5, 1.0, i ? s * 0.5 : 0);
        rotor.add(p);
      }
    }
    rotor.traverse((o) => { if (o.isMesh) o.castShadow = true; });

    // La bille
    bille = new THREE.Mesh(new THREE.SphereGeometry(R_BILLE, 32, 16), new THREE.MeshPhysicalMaterial({ color: 0xf7f3ea, roughness: 0.18, clearcoat: 1 }));
    bille.castShadow = true;
    scene.add(bille);
    billeAuRepos = { phi: 0 };

    // Lumières : une lampe au-dessus de la table + des néons colorés
    scene.add(new THREE.HemisphereLight(0xffe8cc, 0x10160f, 0.55));
    const lampe = new THREE.SpotLight(0xfff0d8, 2.4, 30, 0.55, 0.6, 1);
    lampe.position.set(1.5, 9, 3.5);
    lampe.castShadow = true;
    lampe.shadow.mapSize.set(2048, 2048);
    lampe.shadow.bias = -0.0004;
    scene.add(lampe);
    const neonRouge = new THREE.PointLight(0xff2e4d, 1.1, 18); neonRouge.position.set(-6, 3, -4); scene.add(neonRouge);
    const neonJaune = new THREE.PointLight(0xffe14d, 0.7, 18); neonJaune.position.set(6, 2.5, -3); scene.add(neonJaune);

    camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  }

  // ---------- Animation ----------
  const lisse = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
  const PROCHE = (a, ref) => a + Math.round((ref - a) / (Math.PI * 2)) * Math.PI * 2; // même angle, le plus près de ref

  function placerBille(angle, r, y) {
    bille.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    bille.rotation.z -= 0.2; // elle roule
  }

  // Hauteur de la pente de la cuvette selon le rayon
  function hauteurPente(r) {
    if (r >= 2.94) return 0.62 + R_BILLE;
    if (r >= 2.3) return 0.44 + ((r - 2.3) / 0.64) * 0.18 + R_BILLE;
    return Y_POCHE + ((r - R_POCHE) / (2.3 - R_POCHE)) * (0.44 + R_BILLE - Y_POCHE);
  }

  function lancer(numero, niveau = 1) { // niveau de tension : 0 = lancer rapide, 2 = suspense
    if (!pret) return attendre(1200);
    return new Promise((fini) => {
      const [T_LIBRE, T_DESCENTE, T_REBONDS] = [[2.2, 0.8, 1.1], [4.4, 1.0, 1.6], [5.4, 1.2, 2.2]][niveau];
      const TL = T_LIBRE + T_DESCENTE, TE = TL + T_REBONDS;
      const phi = ORDRE_ROUE.indexOf(numero) * PAS;
      // La roue : elle accélère d'un coup puis ralentit (formule exacte → on sait où elle sera)
      const A0 = angleRotor, W = 2.0, TAU_R = 3.2;
      const angleRoue = (t) => A0 + VITESSE_REPOS * t + W * TAU_R * (1 - Math.exp(-t / TAU_R));
      // La bille tourne en sens inverse et ralentit ; on choisit sa vitesse pour qu'elle finisse pile dans la bonne case
      const TAU_B = 2.4, K = TAU_B * (1 - Math.exp(-TE / TAU_B));
      const theta0 = angleRoue(0) + (billeAuRepos ? billeAuRepos.phi : 0) + 1.3;
      const cibleFin = angleRoue(TE) + phi;
      let delta = ((theta0 - cibleFin) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      let tours = Math.round((12 * K - delta) / (Math.PI * 2));
      const V = (delta + tours * Math.PI * 2) / K;
      const angleLibre = (t) => theta0 - V * TAU_B * (1 - Math.exp(-t / TAU_B));
      const deviation = (Math.random() - 0.5) * 0.12;
      billeAuRepos = null;
      let rebondsJoues = 0;
      anim = {
        t: 0,
        maj(dt) {
          this.t += dt;
          const t = this.t;
          angleRotor = angleRoue(t);
          let angle = angleLibre(t), r, y;
          if (t < T_LIBRE) {
            r = R_PISTE + Math.sin(t * 9) * 0.01;
            y = hauteurPente(r);
          } else if (t < TL) {
            const u = (t - T_LIBRE) / T_DESCENTE;
            r = R_PISTE + (R_POCHE + 0.06 - R_PISTE) * (u * u);
            y = hauteurPente(r) + Math.sin(Math.min(1, Math.max(0, (u - 0.35) / 0.3)) * Math.PI) * 0.14; // rebond sur un losange
            if (u > 0.45 && rebondsJoues === 0) { rebondsJoues = 1; Son.tic(); }
          } else {
            const w = lisse(TL, TE, t);
            const fixe = PROCHE(angleRoue(t) + phi, angle);
            angle = angle + (fixe - angle) * w + deviation * Math.sin((t - TL) * 9) * (1 - w);
            const sauts = Math.abs(Math.sin((t - TL) * Math.PI * 3.2)) * 0.1 * Math.pow(1 - w, 1.4);
            r = R_POCHE + 0.06 * (1 - w) + Math.sin((t - TL) * 14) * 0.03 * (1 - w);
            y = Y_POCHE + sauts;
            const n = Math.floor((t - TL) * 3.2);
            if (n + 2 > rebondsJoues && w < 0.85) { rebondsJoues = n + 2; Son.tic(); }
          }
          placerBille(angle, r, y);
          // Caméra : vue d'ensemble, puis gros plan sur la bille quand elle ralentit
          const zoom = lisse(T_LIBRE - 0.8, T_LIBRE + 0.4, t) * (1 - lisse(TE + 0.6, TE + 1.8, t));
          viserCamera(zoom, bille.position);
          if (t >= TE && !this.annonce) {
            // La bille est posée : on annonce le résultat (la caméra recule ensuite tranquillement)
            this.annonce = true;
            billeAuRepos = { phi };
            fini();
          }
          if (t >= TE + 1.8) anim = null;
        },
      };
    });
  }

  function viserCamera(zoom, cible) {
    const loinPos = [0, 6.3, 6.6], loinRegard = [0, 0.3, 0.2];
    const prochePos = [cible.x * 0.25, 3.5, 4.3], procheRegard = [cible.x, cible.y, cible.z]; // devant la roue, on suit la bille du regard
    for (let i = 0; i < 3; i++) {
      cam.pos[i] += ((loinPos[i] + (prochePos[i] - loinPos[i]) * zoom) - cam.pos[i]) * 0.08;
      cam.regard[i] += ((loinRegard[i] + (procheRegard[i] - loinRegard[i]) * zoom) - cam.regard[i]) * 0.1;
    }
  }

  function boucle(maintenant) {
    if (!actif) return;
    const dt = Math.min(0.05, (maintenant - dernier) / 1000);
    dernier = maintenant;
    redimensionner();
    if (anim) anim.maj(dt);
    else {
      angleRotor += VITESSE_REPOS * dt;
      if (billeAuRepos) placerBille(angleRotor + billeAuRepos.phi, R_POCHE, Y_POCHE);
      viserCamera(0, bille.position);
    }
    rotor.rotation.y = -angleRotor;
    camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
    camera.lookAt(cam.regard[0], cam.regard[1], cam.regard[2]);
    renderer.render(scene, camera);
    requestAnimationFrame(boucle);
  }

  function redimensionner() {
    const w = canvasEl.clientWidth, h = canvasEl.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvasEl.width !== Math.round(w * dpr) || canvasEl.height !== Math.round(h * dpr)) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  }

  return {
    // Prépare la scène (une seule fois) et lance l'animation
    demarrer(canvas) {
      if (!renderer) {
        canvasEl = canvas;
        try {
          renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
        } catch (e) {
          canvas.insertAdjacentHTML("afterend", `<p class="astuce">Ton navigateur ne sait pas afficher la 3D (WebGL). La roulette marche quand même !</p>`);
          return;
        }
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        construire();
        pret = true;
      }
      if (!pret || actif) return;
      actif = true;
      dernier = performance.now();
      requestAnimationFrame(boucle);
    },
    arreter() { actif = false; },
    lancer,
    // Dans quel sens est tournée la roue (pour le test) : numéro sous la bille
    numeroSousLaBille() {
      if (!billeAuRepos) return null;
      return ORDRE_ROUE[Math.round(((billeAuRepos.phi % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / PAS) % 37];
    },
  };
})();

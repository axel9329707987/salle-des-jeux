// =====================================================================
//  TABLE 3D — table de casino, cartes et jetons en vraie 3D (Three.js)
//  Partagé par le blackjack et le poker. Ce fichier ne s'occupe QUE de l'image :
//  les règles restent dans blackjack.js et poker.js.
// =====================================================================
//  const t = new Table3D(canvas, "blackjack" ou "poker")
//  t.placerCarte(carte, { x, z, rot, face })  → la carte vole jusqu'à sa place (et se retourne si besoin)
//  t.garderCartes([cartes])                   → les autres cartes sont ramassées
//  t.pile(id, montant, { x, z })              → une pile de jetons (créée, mise à jour, ou supprimée si 0)
//  t.envoyerPile(id, { x, z })                → la pile glisse ailleurs puis disparaît
//  t.demarrer() / t.arreter()
// =====================================================================

// ---------- Textures (partagées entre les tables, gardées en mémoire) ----------
const Textures3D = (() => {
  const cache = {};
  const enTexture = (canvas) => {
    const t = new THREE.CanvasTexture(canvas);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  };

  function rectArrondi(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  // Positions des symboles sur les cartes de 2 à 10 (comme les vraies cartes)
  const PIPS = {
    2: [[0.5, 0.2], [0.5, 0.8]],
    3: [[0.5, 0.2], [0.5, 0.5], [0.5, 0.8]],
    4: [[0.3, 0.2], [0.7, 0.2], [0.3, 0.8], [0.7, 0.8]],
    5: [[0.3, 0.2], [0.7, 0.2], [0.5, 0.5], [0.3, 0.8], [0.7, 0.8]],
    6: [[0.3, 0.2], [0.7, 0.2], [0.3, 0.5], [0.7, 0.5], [0.3, 0.8], [0.7, 0.8]],
    7: [[0.3, 0.2], [0.7, 0.2], [0.5, 0.35], [0.3, 0.5], [0.7, 0.5], [0.3, 0.8], [0.7, 0.8]],
    8: [[0.3, 0.2], [0.7, 0.2], [0.5, 0.35], [0.3, 0.5], [0.7, 0.5], [0.5, 0.65], [0.3, 0.8], [0.7, 0.8]],
    9: [[0.3, 0.2], [0.7, 0.2], [0.3, 0.4], [0.7, 0.4], [0.5, 0.5], [0.3, 0.6], [0.7, 0.6], [0.3, 0.8], [0.7, 0.8]],
    10: [[0.3, 0.2], [0.7, 0.2], [0.5, 0.3], [0.3, 0.4], [0.7, 0.4], [0.3, 0.6], [0.7, 0.6], [0.5, 0.7], [0.3, 0.8], [0.7, 0.8]],
  };
  const W = 256, H = 360;

  function faceCarte(carte) {
    const cle = carte.r + carte.c;
    if (cache[cle]) return cache[cle];
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d");
    const rouge = carte.c === "♥" || carte.c === "♦";
    const encre = rouge ? "#c8102e" : "#15121c";
    rectArrondi(g, 2, 2, W - 4, H - 4, 22);
    const fond = g.createLinearGradient(0, 0, W, H);
    fond.addColorStop(0, "#fffef9"); fond.addColorStop(1, "#f1ead9");
    g.fillStyle = fond; g.fill();
    g.strokeStyle = "#cfc4a8"; g.lineWidth = 3; g.stroke();

    const texte = rangTexte(carte.r);
    const coin = () => {
      g.fillStyle = encre; g.textAlign = "center";
      g.font = "bold 50px Georgia, serif"; g.fillText(texte, 34, 58);
      g.font = "40px Georgia, serif"; g.fillText(carte.c, 34, 98);
    };
    coin();
    g.save(); g.translate(W, H); g.rotate(Math.PI); coin(); g.restore();

    g.textAlign = "center"; g.textBaseline = "middle";
    if (carte.r <= 10) {
      g.font = "62px Georgia, serif";
      for (const [px, py] of PIPS[carte.r]) {
        const x = 40 + px * (W - 80), y = 30 + py * (H - 60);
        g.save(); g.translate(x, y); if (py > 0.55) g.rotate(Math.PI); g.fillStyle = encre; g.fillText(carte.c, 0, 0); g.restore();
      }
    } else if (carte.r === 14) {
      g.fillStyle = encre; g.font = "170px Georgia, serif"; g.fillText(carte.c, W / 2, H / 2 + 6);
    } else {
      // Figures : cadre doré, grande lettre, petits symboles
      rectArrondi(g, 62, 70, W - 124, H - 140, 10);
      const cadre = g.createLinearGradient(0, 70, 0, H - 70);
      cadre.addColorStop(0, rouge ? "#ffe3e6" : "#e3e8ff"); cadre.addColorStop(1, "#fff4d6");
      g.fillStyle = cadre; g.fill();
      g.strokeStyle = "#c9a24a"; g.lineWidth = 5; g.stroke();
      g.fillStyle = encre; g.font = "bold 120px Georgia, serif"; g.fillText(texte, W / 2, H / 2 - 6);
      g.font = "34px Georgia, serif"; g.fillText(carte.c, W / 2, 104); g.fillText(carte.c, W / 2, H - 104);
      g.fillStyle = "#c9a24a"; g.font = "30px Georgia, serif"; g.fillText({ 11: "♞", 12: "♛", 13: "♚" }[carte.r], W / 2, H / 2 + 58);
    }
    return (cache[cle] = enTexture(c));
  }

  function dosCarte() {
    if (cache.dos) return cache.dos;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d");
    rectArrondi(g, 2, 2, W - 4, H - 4, 22);
    g.fillStyle = "#fffaf0"; g.fill();
    rectArrondi(g, 14, 14, W - 28, H - 28, 14);
    g.fillStyle = "#9e0f24"; g.fill();
    g.save(); g.clip();
    g.strokeStyle = "rgba(255, 215, 120, 0.35)"; g.lineWidth = 2;
    for (let i = -H; i < W + H; i += 18) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + H, H); g.stroke(); g.beginPath(); g.moveTo(i + H, 0); g.lineTo(i, H); g.stroke(); }
    g.restore();
    g.strokeStyle = "#e8c46a"; g.lineWidth = 4; rectArrondi(g, 24, 24, W - 48, H - 48, 10); g.stroke();
    g.beginPath(); g.arc(W / 2, H / 2, 48, 0, Math.PI * 2); g.fillStyle = "#7a0a1b"; g.fill(); g.stroke();
    g.fillStyle = "#e8c46a"; g.font = "bold 44px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("LV", W / 2, H / 2 + 2);
    return (cache.dos = enTexture(c));
  }

  // Jetons : dessus (cercle avec la valeur) et tranche (rayures)
  function dessusJeton(j) {
    const cle = "j" + j.v;
    if (cache[cle]) return cache[cle];
    const S = 256, c = document.createElement("canvas"); c.width = c.height = S;
    const g = c.getContext("2d"), m = S / 2;
    g.fillStyle = j.c; g.beginPath(); g.arc(m, m, m, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 8; i++) { // encoches blanches du bord
      g.save(); g.translate(m, m); g.rotate((i / 8) * Math.PI * 2);
      g.fillStyle = "#fffaf0"; g.fillRect(-14, -m, 28, 34); g.restore();
    }
    g.strokeStyle = "rgba(255,250,240,0.85)"; g.lineWidth = 6; g.setLineDash([10, 8]);
    g.beginPath(); g.arc(m, m, m * 0.68, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    g.fillStyle = "rgba(0,0,0,0.18)"; g.beginPath(); g.arc(m, m, m * 0.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fffaf0"; g.font = "bold 72px Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(texteJeton(j.v), m, m + 4);
    return (cache[cle] = enTexture(c));
  }
  function trancheJeton(j) {
    const cle = "t" + j.v;
    if (cache[cle]) return cache[cle];
    const c = document.createElement("canvas"); c.width = 256; c.height = 16;
    const g = c.getContext("2d");
    g.fillStyle = j.c; g.fillRect(0, 0, 256, 16);
    g.fillStyle = "#fffaf0";
    for (let i = 0; i < 8; i++) g.fillRect(i * 32 + 4, 0, 12, 16);
    return (cache[cle] = enTexture(c));
  }

  // Feutre imprimé (textes et cercles, comme sur une vraie table)
  function feutre(type) {
    if (cache["feutre-" + type]) return cache["feutre-" + type];
    const S = 2048, c = document.createElement("canvas"); c.width = c.height = S;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(S / 2, S * 0.45, 80, S / 2, S / 2, S * 0.7);
    grad.addColorStop(0, "#14804c"); grad.addColorStop(1, "#08442a");
    g.fillStyle = grad; g.fillRect(0, 0, S, S);
    const img = g.getImageData(0, 0, S, S); // grain du tissu
    for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - 0.5) * 14; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
    g.putImageData(img, 0, 0);
    g.strokeStyle = "rgba(255, 240, 200, 0.6)"; g.fillStyle = "rgba(255, 225, 140, 0.75)";
    g.textAlign = "center"; g.textBaseline = "middle";
    // Coordonnées : la table fait 12 unités de large → 1 unité = S/12 pixels, centre au milieu
    const u = S / 12, X = (x) => S / 2 + x * u, Z = (z) => S / 2 + z * u;
    const texteArc = (texte, rayon, cy, taille, debut, fin) => {
      g.font = `bold ${taille}px Georgia, serif`;
      const n = texte.length;
      for (let i = 0; i < n; i++) {
        const a = debut + (fin - debut) * (i / (n - 1));
        g.save(); g.translate(X(0) + Math.cos(a) * rayon * u, Z(cy) + Math.sin(a) * rayon * u); g.rotate(a - Math.PI / 2);
        g.fillText(texte[i], 0, 0); g.restore();
      }
    };
    if (type === "blackjack") {
      texteArc("LE BLACKJACK PAIE 3 CONTRE 2", 2.5, -2.3, 44, Math.PI * 0.82, Math.PI * 0.18);
      g.fillStyle = "rgba(255, 240, 200, 0.45)";
      texteArc("GÉRARD RESTE À 17 · LES TRICHEURS FINISSENT DANS LE DÉSERT", 4.95, -2.3, 30, Math.PI * 0.84, Math.PI * 0.16);
      g.lineWidth = 6;
      for (const x of [-2.2, 0, 2.2]) { g.beginPath(); g.ellipse(X(x), Z(1.95), 0.5 * u, 0.5 * u, 0, 0, Math.PI * 2); g.stroke(); }
      g.font = "bold 42px Georgia, serif"; g.fillStyle = "rgba(255, 225, 140, 0.55)";
      g.fillText("ROYALE WITH CHEESE", X(0), Z(-2.05));
    } else {
      g.lineWidth = 6;
      g.beginPath(); g.ellipse(X(0), Z(0), 3.7 * u, 2.0 * u, 0, 0, Math.PI * 2); g.stroke();
      g.font = "bold 70px Georgia, serif"; g.fillStyle = "rgba(255, 225, 140, 0.35)";
      g.fillText("ROYALE WITH CHEESE", X(0), Z(-1.2));
      g.font = "italic 38px Georgia, serif"; g.fillText("Texas Hold'em · on ne pleure pas à table", X(0), Z(1.35));
    }
    const t = enTexture(c);
    return (cache["feutre-" + type] = t);
  }

  function bois(teinte = [70, 30, 12]) {
    const cle = "bois" + teinte;
    if (cache[cle]) return cache[cle];
    const c = document.createElement("canvas"); c.width = c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = `rgb(${teinte})`; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 200; i++) {
      const y = Math.random() * 512, a = 0.04 + Math.random() * 0.12;
      g.strokeStyle = Math.random() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,200,150,${a * 0.6})`;
      g.lineWidth = 1 + Math.random() * 3;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 6);
      g.stroke();
    }
    const t = enTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return (cache[cle] = t);
  }

  function environnement() {
    if (cache.env) return cache.env;
    const c = document.createElement("canvas"); c.width = 512; c.height = 256;
    const g = c.getContext("2d");
    const f = g.createLinearGradient(0, 0, 0, 256);
    f.addColorStop(0, "#3a2a20"); f.addColorStop(0.5, "#120c0a"); f.addColorStop(1, "#0a2a18");
    g.fillStyle = f; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 14; i++) {
      const x = Math.random() * 512, y = 20 + Math.random() * 90, r = 10 + Math.random() * 30;
      const l = g.createRadialGradient(x, y, 0, x, y, r);
      l.addColorStop(0, i % 4 === 0 ? "rgba(255,80,100,0.9)" : "rgba(255,230,180,1)"); l.addColorStop(1, "rgba(255,230,180,0)");
      g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.encoding = THREE.sRGBEncoding;
    return (cache.env = t);
  }

  return { faceCarte, dosCarte, dessusJeton, trancheJeton, feutre, bois, environnement };
})();

// ---------- La table ----------
const LARGEUR_CARTE = 0.9, HAUTEUR_CARTE = 1.26;
const ease = (t) => 1 - Math.pow(1 - t, 3); // départ rapide, arrivée douce

class Table3D {
  constructor(canvas, type) {
    this.canvas = canvas;
    this.type = type;
    this.actif = false;
    this.cartes = new Map();   // carte → mesh
    this.piles = new Map();    // id → groupe de jetons
    this.tweens = [];
    this.pret = false;
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch (e) {
      canvas.insertAdjacentHTML("afterend", `<p class="astuce">Ton navigateur ne sait pas afficher la 3D (WebGL).</p>`);
      return;
    }
    const r = this.renderer;
    r.outputEncoding = THREE.sRGBEncoding;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.1;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.construire();
    this.pret = true;
  }

  construire() {
    const scene = (this.scene = new THREE.Scene());
    scene.fog = new THREE.Fog(0x08060a, 16, 34);
    scene.environment = new THREE.PMREMGenerator(this.renderer).fromEquirectangular(Textures3D.environnement()).texture;
    const bj = this.type === "blackjack";

    // Sol sombre
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x120a0c, roughness: 0.9 }));
    sol.rotation.x = -Math.PI / 2; sol.position.y = -1.2; sol.receiveShadow = true;
    scene.add(sol);

    // Forme de la table (vue de dessus) : demi-lune au blackjack, ovale au poker
    const forme = new THREE.Shape();
    if (bj) { forme.moveTo(-5.4, 2.3); forme.lineTo(5.4, 2.3); forme.absarc(0, 2.3, 5.4, 0, Math.PI, true); }
    else forme.absellipse(0, 0, 5.6, 3.3, 0, Math.PI * 2, false);

    // Le plateau en bois (sous le feutre, avec de l'épaisseur)
    const plateau = new THREE.Mesh(new THREE.ExtrudeGeometry(forme, { depth: 0.5, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.12, bevelSegments: 6, curveSegments: 96 }),
      new THREE.MeshPhysicalMaterial({ map: Textures3D.bois(), roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.15 }));
    plateau.rotation.x = -Math.PI / 2; plateau.position.y = -0.64; // le dessus arrive juste sous le feutre
    plateau.castShadow = plateau.receiveShadow = true;
    scene.add(plateau);

    // Le feutre (avec ses inscriptions)
    const geoFeutre = new THREE.ShapeGeometry(forme, 96);
    // UV : on projette la texture du feutre (12 x 12 unités, centrée)
    const pos = geoFeutre.attributes.position, uv = geoFeutre.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 12 + 0.5, pos.getY(i) / 12 + 0.5);
    const feutre = new THREE.Mesh(geoFeutre, new THREE.MeshStandardMaterial({ map: Textures3D.feutre(this.type), roughness: 0.95 }));
    feutre.rotation.x = -Math.PI / 2; feutre.position.y = 0.005;
    feutre.receiveShadow = true;
    scene.add(feutre);

    // Le boudin en cuir rembourré tout autour
    const points = [];
    if (bj) { for (let i = 0; i <= 80; i++) { const a = Math.PI * (i / 80); points.push(new THREE.Vector3(Math.cos(a) * 5.55, 0.12, -2.3 + Math.sin(a) * 5.55)); } }
    else { for (let i = 0; i < 120; i++) { const a = (i / 120) * Math.PI * 2; points.push(new THREE.Vector3(Math.cos(a) * 5.75, 0.12, Math.sin(a) * 3.45)); } }
    const courbe = new THREE.CatmullRomCurve3(points, !bj);
    const boudin = new THREE.Mesh(new THREE.TubeGeometry(courbe, 240, 0.26, 20, !bj),
      new THREE.MeshPhysicalMaterial({ color: 0x2a120a, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.35 }));
    boudin.castShadow = boudin.receiveShadow = true;
    scene.add(boudin);

    // Le sabot (blackjack) ou le paquet (poker) d'où partent les cartes
    this.source = bj ? new THREE.Vector3(3.6, 0.35, -1.6) : new THREE.Vector3(0, 0.1, -2.3);
    this.defausse = bj ? new THREE.Vector3(-3.7, 0.05, -1.7) : new THREE.Vector3(-1.4, 0.05, -2.5);
    if (bj) {
      const sabot = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 1.3), new THREE.MeshPhysicalMaterial({ color: 0x1a1016, roughness: 0.3, clearcoat: 1 }));
      sabot.position.set(3.7, 0.25, -1.75); sabot.rotation.y = 0.4; sabot.castShadow = true;
      scene.add(sabot);
      const dos = new THREE.Mesh(new THREE.PlaneGeometry(LARGEUR_CARTE * 0.95, HAUTEUR_CARTE * 0.6), new THREE.MeshStandardMaterial({ map: Textures3D.dosCarte(), roughness: 0.6 }));
      dos.position.set(3.55, 0.36, -1.15); dos.rotation.set(-1.2, 0.4, 0, "YXZ");
      scene.add(dos);
    }

    // Lumières
    scene.add(new THREE.HemisphereLight(0xffe8cc, 0x10160f, 0.5));
    const lampe = new THREE.SpotLight(0xfff0d8, 2.3, 40, 0.75, 0.55, 1);
    lampe.position.set(0.5, 10, 2.5); lampe.castShadow = true;
    lampe.shadow.mapSize.set(2048, 2048); lampe.shadow.bias = -0.0003;
    scene.add(lampe);
    const n1 = new THREE.PointLight(0xff2e4d, 0.9, 20); n1.position.set(-7, 3, -4); scene.add(n1);
    const n2 = new THREE.PointLight(0xffe14d, 0.6, 20); n2.position.set(7, 2.5, -3); scene.add(n2);

    this.camera = new THREE.PerspectiveCamera(bj ? 40 : 42, 1, 0.1, 100);
    if (bj) { this.camera.position.set(0, 6.1, 6.3); this.regard = new THREE.Vector3(0, 0, 0.35); }
    else { this.camera.position.set(0, 8.9, 6.6); this.regard = new THREE.Vector3(0, 0, 0.3); }

    // Bouton du donneur (poker)
    if (!bj) {
      this.bouton = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 32),
        [new THREE.MeshStandardMaterial({ color: 0xdddddd }), new THREE.MeshStandardMaterial({ map: this.texteDisque("D"), roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: 0xdddddd })]);
      this.bouton.castShadow = true;
      this.bouton.position.set(0, -1, 0);
      scene.add(this.bouton);
    }
  }

  texteDisque(lettre) {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#fbfbf7"; g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#111"; g.font = "bold 80px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(lettre, 64, 68);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }

  // ---------- Cartes ----------
  creerCarte(carte) {
    const groupe = new THREE.Group();
    const geo = new THREE.PlaneGeometry(LARGEUR_CARTE, HAUTEUR_CARTE);
    const face = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: Textures3D.faceCarte(carte), roughness: 0.55, transparent: true, alphaTest: 0.5 }));
    face.rotation.x = -Math.PI / 2; face.position.y = 0.002;
    const dos = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: Textures3D.dosCarte(), roughness: 0.55, transparent: true, alphaTest: 0.5 }));
    dos.rotation.x = Math.PI / 2;
    face.castShadow = dos.castShadow = true;
    face.receiveShadow = true;
    groupe.add(face, dos);
    this.scene.add(groupe);
    return groupe;
  }

  // Place (ou déplace) une carte. face = true → visible
  placerCarte(carte, { x, z, rot = 0, face = true, y = 0.012 }) {
    if (!this.pret) return;
    let m = this.cartes.get(carte);
    const flipCible = face ? 0 : Math.PI;
    if (!m) {
      m = this.creerCarte(carte);
      m.position.copy(this.source);
      m.rotation.set(0, rot + 0.6, Math.PI);
      this.cartes.set(carte, m);
      m.userData = { x, z, rot, face };
      this.animer(m, { x, y, z, ry: rot, rz: flipCible, saut: 0.6, duree: 0.45 });
      if (typeof Son !== "undefined") Son.carte();
      return;
    }
    const d = m.userData;
    if (d.x !== x || d.z !== z || d.rot !== rot || d.face !== face) {
      const retourne = d.face !== face;
      m.userData = { x, z, rot, face };
      this.animer(m, { x, y, z, ry: rot, rz: flipCible, saut: retourne ? 0.45 : 0.1, duree: retourne ? 0.5 : 0.35 });
    }
  }

  // Toutes les cartes qui ne sont pas dans la liste sont ramassées par le croupier
  garderCartes(liste) {
    const garder = new Set(liste);
    for (const [carte, m] of this.cartes) {
      if (garder.has(carte)) continue;
      this.cartes.delete(carte);
      this.animer(m, { x: this.defausse.x, y: 0.05, z: this.defausse.z, ry: 0.3, rz: Math.PI, saut: 0.3, duree: 0.45, puis: () => this.scene.remove(m) });
    }
  }

  // ---------- Jetons ----------
  creerJeton(j) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.055, 40), [
      new THREE.MeshStandardMaterial({ map: Textures3D.trancheJeton(j), roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ map: Textures3D.dessusJeton(j), roughness: 0.35 }),
      new THREE.MeshStandardMaterial({ color: j.c, roughness: 0.5 }),
    ]);
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  // Découpe un montant en jetons (les plus gros d'abord), 18 jetons maximum à l'écran
  jetonsPour(montant) {
    const res = [];
    for (const j of [...JETONS].reverse()) {
      while (montant >= j.v && res.length < 18) { res.push(j); montant -= j.v; }
    }
    if (!res.length && montant > 0) res.push(JETONS[0]);
    return res.reverse();
  }

  // vers = si le montant tombe à 0, la pile glisse là-bas avant de disparaître (ex. vers le pot)
  pile(id, montant, pos, vers = null) {
    if (!this.pret) return;
    let p = this.piles.get(id);
    if (!montant) {
      if (p && vers) this.envoyerPile(id, vers);
      else if (p) { this.scene.remove(p); this.piles.delete(id); }
      return;
    }
    if (p && p.userData.montant === montant) {
      if (p.userData.x !== pos.x || p.userData.z !== pos.z) { p.userData.x = pos.x; p.userData.z = pos.z; this.animer(p, { x: pos.x, y: 0, z: pos.z, duree: 0.35 }); }
      return;
    }
    const ancien = p;
    p = new THREE.Group();
    // Plusieurs petites piles côte à côte si beaucoup de jetons, comme au casino
    this.jetonsPour(montant).forEach((j, i) => {
      const jeton = this.creerJeton(j);
      const col = Math.floor(i / 9);
      jeton.position.set(col * 0.54 + (Math.random() - 0.5) * 0.02, 0.03 + (i % 9) * 0.057, (Math.random() - 0.5) * 0.02);
      jeton.rotation.y = Math.random() * Math.PI;
      p.add(jeton);
    });
    p.position.set(pos.x, ancien ? 0 : 0.6, pos.z);
    p.userData = { montant, x: pos.x, z: pos.z };
    if (ancien) this.scene.remove(ancien);
    else { this.animer(p, { x: pos.x, y: 0, z: pos.z, duree: 0.3 }); if (typeof Son !== "undefined") Son.jeton(); }
    this.scene.add(p);
    this.piles.set(id, p);
  }

  // La pile glisse vers un endroit (le joueur, le croupier, le pot…) puis disparaît
  envoyerPile(id, pos, delai = 0) {
    const p = this.piles.get(id);
    if (!p) return;
    this.piles.delete(id);
    setTimeout(() => this.animer(p, { x: pos.x, y: 0, z: pos.z, saut: 0.25, duree: 0.6, puis: () => this.scene.remove(p) }), delai);
  }

  // Place le bouton du donneur (poker)
  placerBouton(pos) {
    if (this.bouton) this.animer(this.bouton, { x: pos.x, y: 0.03, z: pos.z, duree: 0.5 });
  }

  // ---------- Animations ----------
  animer(obj, { x, y, z, ry, rz, saut = 0, duree = 0.4, puis }) {
    this.tweens = this.tweens.filter((t) => t.obj !== obj);
    this.tweens.push({
      obj, t: 0, duree, saut, puis,
      de: { x: obj.position.x, y: obj.position.y, z: obj.position.z, ry: obj.rotation.y, rz: obj.rotation.z },
      a: { x, y, z, ry: ry ?? obj.rotation.y, rz: rz ?? obj.rotation.z },
    });
  }

  majTweens(dt) {
    for (const tw of this.tweens) {
      tw.t = Math.min(1, tw.t + dt / tw.duree);
      const k = ease(tw.t), o = tw.obj, de = tw.de, a = tw.a;
      o.position.set(de.x + (a.x - de.x) * k, de.y + (a.y - de.y) * k + Math.sin(Math.PI * tw.t) * tw.saut, de.z + (a.z - de.z) * k);
      o.rotation.y = de.ry + (a.ry - de.ry) * k;
      o.rotation.z = de.rz + (a.rz - de.rz) * k;
    }
    const finis = this.tweens.filter((t) => t.t >= 1);
    this.tweens = this.tweens.filter((t) => t.t < 1);
    finis.forEach((t) => t.puis && t.puis());
  }

  // ---------- Boucle ----------
  demarrer() {
    if (!this.pret || this.actif) return;
    this.actif = true;
    this.dernier = performance.now();
    const boucle = (maintenant) => {
      if (!this.actif) return;
      const dt = Math.min(0.05, (maintenant - this.dernier) / 1000);
      this.dernier = maintenant;
      this.redimensionner();
      this.majTweens(dt);
      this.camera.lookAt(this.regard);
      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(boucle);
    };
    requestAnimationFrame(boucle);
  }
  arreter() { this.actif = false; }

  redimensionner() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
  }
}

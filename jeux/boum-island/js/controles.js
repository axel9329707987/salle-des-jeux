// =====================================================================
//  CONTRÔLES — clavier + souris (PC) et deux joysticks (téléphone)
// =====================================================================
//  PC :  ZQSD / WASD / flèches = bouger · souris = viser · clic = tirer
//        R = recharger · E = ramasser · 1 à 4 / molette = changer d'arme
//        G = grenade · X = bandage · C = trousse · V = smoothie · Espace = sauter de l'avion
//        Échap = pause
// =====================================================================

const Controles = {
  touches: new Set(),
  sourisX: 0, sourisY: 0, clic: false,
  tactile: false,
  joyMove: { x: 0, z: 0 }, joyVise: { x: 0, z: 0, actif: false },
  viseeX: 0, viseeZ: 0,
  raycaster: null, plan: null,

  init() {
    this.raycaster = new THREE.Raycaster();
    this.plan = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.1); // plan horizontal à hauteur des armes
    this.tactile = "ontouchstart" in window || navigator.maxTouchPoints > 0 && matchMedia("(pointer: coarse)").matches;
    document.body.classList.toggle("tactile", this.tactile);

    addEventListener("keydown", (e) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      this.touches.add(k);
      if (k === "escape") { Jeu.pause(); return; } // met en pause ET reprend
      if (Jeu.etat !== "jeu") return;
      const moi = Jeu.moi;
      if (k === " " || k === "spacebar") { e.preventDefault(); Jeu.sauter(); }
      if (k === "r") Combat.recharger(moi);
      if (k === "e") Jeu.ramasserProche();
      if (["1", "2", "3", "4", "&", "é", "\"", "'"].includes(k)) this.choisirArme({ "&": 1, "é": 2, "\"": 3, "'": 4 }[k] || +k);
      if (k === "g") Combat.lancerGrenade(moi, this.viseeX, this.viseeZ);
      if (k === "x") moi.commencerSoin("bandage");
      if (k === "c") moi.commencerSoin("trousse");
      if (k === "v") moi.commencerSoin("smoothie");
    });
    addEventListener("keyup", (e) => this.touches.delete(e.key.toLowerCase()));
    addEventListener("blur", () => this.relacher());

    const zone = $("#jeu3d");
    zone.addEventListener("mousemove", (e) => { this.sourisX = e.clientX; this.sourisY = e.clientY; });
    zone.addEventListener("mousedown", (e) => { if (e.button === 0) { this.clic = true; Son.init(); if (Jeu.moi && Jeu.moi.etat === "avion") Jeu.sauter(); } });
    addEventListener("mouseup", (e) => { if (e.button === 0) this.clic = false; });
    zone.addEventListener("contextmenu", (e) => e.preventDefault());
    zone.addEventListener("wheel", (e) => {
      if (!Jeu.moi) return;
      const armes = Jeu.moi.armes.map((a, i) => (a ? i : -1)).filter((i) => i >= 0);
      const pos = armes.indexOf(Jeu.moi.choix);
      this.choisirArme(armes[(pos + (e.deltaY > 0 ? 1 : -1) + armes.length) % armes.length] + 1);
    }, { passive: true });

    if (this.tactile) this.initJoysticks();
  },

  relacher() { this.touches.clear(); this.clic = false; },

  // n = 1 à 4 (1 = la poêle)
  choisirArme(n) {
    const moi = Jeu.moi, i = n - 1;
    if (!moi || !moi.armes[i] || moi.choix === i) return;
    moi.choix = i; moi.recharge = null; moi.majArme3D();
    Hud.majSac();
  },

  // Direction de déplacement voulue (x, z), longueur 0 à 1
  direction() {
    if (this.tactile) return this.joyMove;
    const t = this.touches;
    let x = 0, z = 0;
    if (t.has("z") || t.has("w") || t.has("arrowup")) z -= 1;
    if (t.has("s") || t.has("arrowdown")) z += 1;
    if (t.has("q") || t.has("a") || t.has("arrowleft")) x -= 1;
    if (t.has("d") || t.has("arrowright")) x += 1;
    const n = Math.hypot(x, z);
    return n ? { x: x / n, z: z / n } : { x: 0, z: 0 };
  },

  // Met à jour le point visé (là où la souris montre le sol)
  majVisee(camera, moi) {
    if (this.tactile) {
      if (this.joyVise.actif) { this.viseeX = moi.x + this.joyVise.x * 12; this.viseeZ = moi.z + this.joyVise.z * 12; }
      return;
    }
    const souris = new THREE.Vector2((this.sourisX / innerWidth) * 2 - 1, -(this.sourisY / innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(souris, camera);
    const p = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.plan, p)) { this.viseeX = p.x; this.viseeZ = p.z; }
  },

  veutTirer() { return this.tactile ? this.joyVise.actif && Math.hypot(this.joyVise.x, this.joyVise.z) > 0.55 : this.clic; },

  // ---------- Joysticks tactiles ----------
  initJoysticks() {
    const joystick = (id, cible) => {
      const base = $(id), bouton = base.querySelector(".bouton-joy");
      let doigt = null, cx = 0, cy = 0;
      const R = 55;
      base.addEventListener("touchstart", (e) => {
        e.preventDefault(); Son.init();
        const t = e.changedTouches[0]; doigt = t.identifier;
        const r = base.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
        bouger(t);
      }, { passive: false });
      const bouger = (t) => {
        let dx = t.clientX - cx, dy = t.clientY - cy;
        const n = Math.hypot(dx, dy);
        if (n > R) { dx = (dx / n) * R; dy = (dy / n) * R; }
        bouton.style.transform = `translate(${dx}px, ${dy}px)`;
        cible.x = dx / R; cible.z = dy / R; cible.actif = true;
      };
      base.addEventListener("touchmove", (e) => {
        e.preventDefault();
        for (const t of e.changedTouches) if (t.identifier === doigt) bouger(t);
      }, { passive: false });
      const fin = (e) => {
        for (const t of e.changedTouches) if (t.identifier === doigt) {
          doigt = null; cible.x = 0; cible.z = 0; cible.actif = false; bouton.style.transform = "";
        }
      };
      base.addEventListener("touchend", fin); base.addEventListener("touchcancel", fin);
    };
    joystick("#joy-gauche", this.joyMove);
    joystick("#joy-droite", this.joyVise);
    const btn = (id, action) => $(id).addEventListener("touchstart", (e) => { e.preventDefault(); Son.init(); action(); }, { passive: false });
    btn("#t-sauter", () => Jeu.sauter());
    btn("#t-ramasser", () => Jeu.ramasserProche());
    btn("#t-recharger", () => Combat.recharger(Jeu.moi));
    btn("#t-grenade", () => { const m = Jeu.moi; Combat.lancerGrenade(m, m.x + Math.cos(m.angle) * 12, m.z + Math.sin(m.angle) * 12); });
    btn("#t-soin", () => { const m = Jeu.moi; m.commencerSoin(m.bouclier < 50 && m.smoothies ? "smoothie" : m.pv < 60 && m.trousses ? "trousse" : "bandage"); });
  },
};

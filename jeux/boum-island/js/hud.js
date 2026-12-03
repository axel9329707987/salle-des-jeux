// =====================================================================
//  HUD — tout ce qui s'affiche par-dessus la 3D
//  (vie, bouclier, armes, minimap, étiquettes des adversaires, dégâts…)
// =====================================================================

const Hud = {
  etiquettes: new Map(), // combattant → élément HTML (nom + barre de vie)
  dernierSac: "",

  init() {
    this.mini = $("#minimap").getContext("2d");
    this.etiquettes.clear();
    $("#etiquettes").innerHTML = "";
    for (const c of Jeu.combattants) {
      if (c.joueur) continue;
      const el = document.createElement("div");
      el.className = "etiquette";
      el.innerHTML = `<div class="nom">${c.nom}</div><div class="barre"><div class="b"></div><div class="v"></div></div>`;
      $("#etiquettes").appendChild(el);
      this.etiquettes.set(c, el);
    }
    // Clic sur les cases du sac (pratique sur téléphone)
    $("#sac").onclick = (e) => { const s = e.target.closest("[data-slot]"); if (s) Controles.choisirArme(+s.dataset.slot + 1); };
    $("#conso").onclick = (e) => { const s = e.target.closest("[data-objet]"); if (!s) return; const o = s.dataset.objet; if (o === "grenade") Combat.lancerGrenade(Jeu.moi, Controles.viseeX, Controles.viseeZ); else Jeu.moi.commencerSoin(o); };
  },

  // ---------- Chaque image ----------
  maj(camera) {
    const moi = Jeu.moi;
    // Vie + bouclier
    $("#vie .rempli").style.width = `${moi.pv}%`;
    $("#bouclier .rempli").style.width = `${moi.bouclier}%`;
    $("#vie .txt").textContent = Math.ceil(moi.pv);
    $("#bouclier .txt").textContent = Math.ceil(moi.bouclier);
    $("#vivants").textContent = Jeu.vivants().length;
    $("#kills").textContent = moi.kills;
    this.majSac();
    this.majZone();
    this.majAction();
    this.majInvite();
    this.majEtiquettes(camera);
    $("#hors-zone").classList.toggle("visible", moi.vivant && moi.etat === "sol" && distance(moi.x, moi.z, Jeu.zone.cx, Jeu.zone.cz) > Jeu.zone.r);
    if (Math.floor(Jeu.temps * 5) !== this._miniT) { this._miniT = Math.floor(Jeu.temps * 5); this.majMinimap(); }
  },

  majSac() {
    const moi = Jeu.moi;
    const cle = JSON.stringify([moi.choix, moi.armes, moi.grenades, moi.bandages, moi.trousses, moi.smoothies]);
    if (cle === this.dernierSac) return;
    this.dernierSac = cle;
    $("#sac").innerHTML = moi.armes.map((a, i) => {
      if (!a) return `<div class="slot vide" data-slot="${i}"><span class="touche">${i + 1}</span></div>`;
      const d = ARMES[a.type], r = RARETES_ARMES[a.rarete];
      return `<div class="slot ${i === moi.choix ? "choisi" : ""}" data-slot="${i}" style="--rar:${r.couleur}">
        <span class="touche">${i + 1}</span><span class="ic">${d.icone}</span><span class="nm">${d.nom}</span>
        <span class="mun">${d.melee ? "∞" : `${a.chargeur}<small>/${a.reserve}</small>`}</span></div>`;
    }).join("");
    const conso = [["grenade", moi.grenades, "G"], ["bandage", moi.bandages, "X"], ["trousse", moi.trousses, "C"], ["smoothie", moi.smoothies, "V"]];
    $("#conso").innerHTML = conso.map(([o, n, t]) => `<div class="obj ${n ? "" : "vide"}" data-objet="${o}" title="${OBJETS[o].nom} (${t})">
      <span class="ic">${OBJETS[o].icone}</span><span class="n">${n}</span><span class="touche">${t}</span></div>`).join("");
  },

  majZone() {
    const z = Jeu.zone, el = $("#zone-info");
    const s = Math.max(0, Math.ceil(z.reste));
    const temps = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    const plus = Evenements.lignes();
    if (z.finie) el.innerHTML = "Zone finale !" + plus;
    else el.innerHTML = (z.phase === "attente" ? `🌀 La zone rétrécit dans <b>${temps}</b>` : `🌀 <b>La zone se referme !</b> ${temps}`) + plus;
    el.classList.toggle("urgent", z.phase === "retrecit");
  },

  // Barre de progression (rechargement / soin)
  majAction() {
    const moi = Jeu.moi, el = $("#action");
    let texte = "", k = 0;
    if (moi.recharge) { const d = ARMES[moi.recharge.arme.type].rechargement; k = 1 - (moi.recharge.fin - Jeu.temps) / d; texte = "Rechargement…"; }
    else if (moi.soin) { k = (Jeu.temps - moi.soin.debut) / (moi.soin.fin - moi.soin.debut); texte = `${OBJETS[moi.soin.type].nom}…`; }
    el.classList.toggle("visible", !!texte);
    if (texte) { el.querySelector(".txt").textContent = texte; el.querySelector(".rempli").style.width = `${limiter(k, 0, 1) * 100}%`; }
  },

  majInvite() {
    const moi = Jeu.moi, el = $("#invite");
    let texte = "";
    if (moi.etat === "avion") texte = Controles.tactile ? "Appuie sur SAUTER !" : "ESPACE ou clic pour sauter de l'avion !";
    else if (moi.etat === "chute") texte = "Dirige ton parachute !";
    else {
      const b = Combat.butinProche(moi, 2.2);
      const coffre = Combat.coffreProche(moi);
      if (coffre) texte = `${Controles.tactile ? "✋" : "E"} — <span style="color:#ffd23f">Ouvrir ${coffre.largage ? "le largage" : "le coffre"}</span>`;
      else if (b && b.arme) texte = `${Controles.tactile ? "✋" : "E"} — Ramasser <span style="color:${RARETES_ARMES[b.arme.rarete].couleur}">${ARMES[b.arme.type].nom} ${RARETES_ARMES[b.arme.rarete].nom}</span>`;
    }
    el.innerHTML = texte;
    el.classList.toggle("visible", !!texte);
    $("#t-sauter").classList.toggle("cache", moi.etat !== "avion");
  },

  majEtiquettes(camera) {
    const v = new THREE.Vector3(), moi = Jeu.moi;
    for (const [c, el] of this.etiquettes) {
      const visible = c.vivant && c.etat === "sol" && moi.etat === "sol" && distance(c.x, c.z, moi.x, moi.z) < 26 * Evenements.visibilite();
      if (!visible) { el.style.display = "none"; continue; }
      v.set(c.x, c.y + 3.0, c.z).project(camera);
      if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) { el.style.display = "none"; continue; }
      el.style.display = "";
      el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -100%)`;
      el.querySelector(".v").style.width = `${c.pv}%`;
      el.querySelector(".b").style.width = `${c.bouclier}%`;
    }
  },

  // Chiffre de dégâts qui s'envole
  degats(c, n, surBouclier, parMoi) {
    if (!parMoi && !c.joueur) return;
    const v = new THREE.Vector3(c.x, 2.2, c.z).project(Jeu.camera);
    const el = document.createElement("div");
    el.className = "degat" + (surBouclier ? " bouclier" : "") + (c.joueur ? " moi" : "") + (n >= 60 ? " gros" : "");
    el.textContent = n;
    el.style.left = `${(v.x * 0.5 + 0.5) * innerWidth + hasard(-20, 20)}px`;
    el.style.top = `${(-v.y * 0.5 + 0.5) * innerHeight}px`;
    $("#effets-hud").appendChild(el);
    setTimeout(() => el.remove(), 900);
  },
  flashDegats() { const f = $("#flash"); f.classList.remove("actif"); void f.offsetWidth; f.classList.add("actif"); },

  // ---------- Minimap ----------
  majMinimap() {
    const g = this.mini, S = g.canvas.width, k = S / 200; // 200 m de large
    const X = (x) => S / 2 + x * k, Z = (z) => S / 2 + z * k;
    g.clearRect(0, 0, S, S);
    g.fillStyle = "#1c7fd6"; g.fillRect(0, 0, S, S);
    g.beginPath();
    for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2, r = Monde.rayonIle(a); g.lineTo(X(Math.cos(a) * r), Z(Math.sin(a) * r)); }
    g.fillStyle = "#e9d39a"; g.fill();
    g.beginPath();
    for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2, r = Monde.rayonIle(a) - 3; g.lineTo(X(Math.cos(a) * r), Z(Math.sin(a) * r)); }
    g.fillStyle = "#5fa83f"; g.fill();
    g.fillStyle = "#a0723f";
    for (const m of Monde.maisons) g.fillRect(X(m.x - m.w / 2), Z(m.z - m.d / 2), m.w * k, m.d * k);
    // Coffres pas encore ouverts : petits points dorés
    g.fillStyle = "#ffd23f";
    for (const c of Combat.coffres) if (!c.ouvert) { g.beginPath(); g.arc(X(c.x), Z(c.z), 2.2, 0, Math.PI * 2); g.fill(); }
    // Zone actuelle (blanche) et prochaine (pointillés)
    const z = Jeu.zone;
    g.fillStyle = "rgba(120, 40, 200, 0.35)";
    g.beginPath(); g.rect(0, 0, S, S); g.arc(X(z.cx), Z(z.cz), z.r * k, 0, Math.PI * 2, true); g.fill();
    g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(X(z.cx), Z(z.cz), z.r * k, 0, Math.PI * 2); g.stroke();
    if (!z.finie) { g.setLineDash([4, 4]); g.beginPath(); g.arc(X(z.px), Z(z.pz), z.pr * k, 0, Math.PI * 2); g.stroke(); g.setLineDash([]); }
    // Trajet de l'avion
    if (Jeu.avion && Jeu.avion.actif) {
      const a = Jeu.avion;
      g.strokeStyle = "rgba(255,255,255,0.6)"; g.setLineDash([3, 5]);
      g.beginPath(); g.moveTo(X(a.ax), Z(a.az)); g.lineTo(X(a.bx), Z(a.bz)); g.stroke(); g.setLineDash([]);
    }
    Evenements.dessinerCarte(g, X, Z);
    // Toi : une flèche jaune
    const moi = Jeu.moi;
    g.save(); g.translate(X(moi.x), Z(moi.z)); g.rotate(moi.angle);
    g.fillStyle = "#ffe14d"; g.strokeStyle = "#000"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(7, 0); g.lineTo(-5, -5); g.lineTo(-2, 0); g.lineTo(-5, 5); g.closePath(); g.fill(); g.stroke();
    g.restore();
  },
};

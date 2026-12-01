// =====================================================================
//  SKINS DE BOUM ISLAND — les objets achetés à la Salle des jeux, appliqués à TON perso
//  (teinture de la tenue, voile du parachute, poêle). Les bots gardent leur look.
//  Les dessins/couleurs viennent de plateforme/skins.js (les mêmes que dans la boutique).
// =====================================================================

const SkinsBoum = {
  _equipe(emplacement) {
    try { return Plateforme.equipe(emplacement) || null; } catch (e) { return null; }
  },

  // ----- Teinture du perso -----
  teinte() { const o = this._equipe("boum-teinture"); return o ? o.teinte : null; },

  _texturesTeintes: new Map(), // texture d'origine → texture teinte (une seule fois par costume)
  teindreModele(mat) {
    const t = this.teinte();
    if (!t || !mat.map || !mat.map.image) return;
    let tex = this._texturesTeintes.get(mat.map);
    if (!tex) {
      const img = mat.map.image, w = img.width, h = img.height;
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(img, 0, 0);
      Skins.teindreCanvas(g, w, h, t);
      tex = mat.map.clone();          // garde l'orientation, l'encodage et la répétition
      tex.image = c;
      tex.needsUpdate = true;
      this._texturesTeintes.set(mat.map, tex);
    }
    mat.map = tex;
    mat.needsUpdate = true;
  },

  // Lueur du perso (teintures épiques et légendaires) : { r, g, b } en 0..1, ou null
  lueur(temps) {
    const o = this._equipe("boum-teinture");
    if (!o || !o.brille || !o.teinte || !o.teinte.mix) return null;
    const [r, g, b] = Skins.rgb(o.teinte.mix);
    const k = o.brille * (o.rarete === "legendaire" ? 0.7 + 0.3 * Math.sin(temps * 3) : 1) / 255;
    return { r: r * k, g: g * k, b: b * k };
  },

  // ----- Voile du parachute -----
  materiauVoile() {
    const o = this._equipe("boum-parachute");
    if (!o || o.defaut) return null; // la voile de départ = l'ancienne (couleur du joueur)
    const c = document.createElement("canvas"); c.width = 512; c.height = 128;
    Skins.dessinerVoile(c.getContext("2d"), 512, 128, o);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    // La voile n'est que le haut d'une sphère (v de 0,583 à 1) : on étire la texture dessus
    tex.repeat.set(1, 2.4); tex.offset.set(0, -1.4);
    const mat = Style3D.toon(0xffffff, { side: THREE.DoubleSide });
    mat.map = tex;
    if (o.brille) { mat.emissive = new THREE.Color(0xffffff); mat.emissiveMap = tex; mat.emissiveIntensity = o.brille; }
    mat.needsUpdate = true;
    return mat;
  },

  // ----- Poêle -----
  // Le modèle de la poêle a ses couleurs dans ses sommets : on repeint seulement le métal
  // (les sommets gris foncé), le manche en bois et l'œuf ne changent pas.
  peindrePoele(arme) {
    const o = this._equipe("boum-poele");
    if (!o || o.defaut) return;
    const metal = new THREE.Color(o.metal); // (converti en couleur « linéaire », comme les sommets)
    arme.traverse((m) => {
      if (!m.isMesh) return;
      const col = m.geometry.getAttribute("color");
      if (col) {
        m.geometry = m.geometry.clone();
        const c = m.geometry.getAttribute("color");
        for (let i = 0; i < c.count; i++) {
          const r = c.getX(i), g = c.getY(i), b = c.getZ(i);
          const lum = 0.3 * r + 0.59 * g + 0.11 * b;
          if (lum > 0.07 || Math.max(r, g, b) - Math.min(r, g, b) > 0.012) continue; // pas du métal
          const k = Math.min(1.6, lum / 0.03);
          c.setXYZ(i, metal.r * k, metal.g * k, metal.b * k);
        }
        c.needsUpdate = true;
      } else if (m.material && m.material.color) {
        // Ancienne poêle en formes de base : on repeint les pièces sombres
        const hsl = {}; m.material.color.getHSL(hsl);
        if (hsl.l < 0.12 && hsl.s < 0.2) { m.material = m.material.clone(); m.material.color.copy(metal); }
      }
      if (o.brille && m.material && m.material.emissive) {
        m.material = m.material.clone();
        m.material.emissive.copy(metal);
        m.material.emissiveIntensity = o.brille * 0.5;
      }
    });
  },
};

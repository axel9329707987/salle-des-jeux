// =====================================================================
//  STYLE 3D — le look « cartoon » du jeu
//   - matériaux « toon » (ombres en aplats, comme un dessin animé)
//   - contours noirs autour des persos
//   - les arbres et les toits deviennent transparents quand ils te cachent
// =====================================================================

const Style3D = {
  // Valeurs partagées avec les shaders (mises à jour à chaque image par Jeu)
  uniforms: {
    uJoueur: { value: new THREE.Vector3() },
    uTemps: { value: 0 },
  },

  // Dégradé en 4 marches : c'est lui qui donne les ombres « en aplats »
  gradient() {
    if (!this._degrade) {
      const t = new THREE.DataTexture(new Uint8Array([110, 170, 225, 255]), 4, 1, THREE.RedFormat);
      t.minFilter = t.magFilter = THREE.NearestFilter;
      t.needsUpdate = true;
      this._degrade = t;
    }
    return this._degrade;
  },

  toon(couleur, extra = {}) {
    return new THREE.MeshToonMaterial({ color: couleur, gradientMap: this.gradient(), ...extra });
  },

  // Contour : une copie un peu gonflée, dessinée à l'envers en couleur sombre
  contour(geometrie, epaisseur = 0.045, couleur = 0x1b1230) {
    const mat = new THREE.MeshBasicMaterial({ color: couleur, side: THREE.BackSide });
    mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <begin_vertex>",
        `#include <begin_vertex>\n transformed += normalize(normal) * ${epaisseur.toFixed(3)};`);
    };
    const m = new THREE.Mesh(geometrie, mat);
    m.castShadow = false;
    return m;
  },

  // Rend un matériau « transparent quand il te cache » (arbres, toits).
  // Les morceaux situés entre la caméra et toi, au-dessus de 1,6 m, sont troués en damier.
  traversable(materiau) {
    materiau.customProgramCacheKey = () => "traversable";
    materiau.onBeforeCompile = (s) => {
      s.uniforms.uJoueur = this.uniforms.uJoueur;
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vMonde;")
        .replace("#include <project_vertex>", `#include <project_vertex>
          vec4 mpMonde = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            mpMonde = instanceMatrix * mpMonde;
          #endif
          vMonde = (modelMatrix * mpMonde).xyz;`);
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vMonde;\nuniform vec3 uJoueur;")
        .replace("void main() {", `void main() {
          vec3 aJ = uJoueur + vec3(0.0, 1.2, 0.0);
          vec3 ab = cameraPosition - aJ;
          float tJ = clamp(dot(vMonde - aJ, ab) / dot(ab, ab), 0.0, 1.0);
          float dJ = length(vMonde - (aJ + ab * tJ));
          float force = (1.0 - smoothstep(2.4, 4.2, dJ)) * step(0.02, tJ) * step(1.6, vMonde.y);
          vec2 fJ = mod(floor(gl_FragCoord.xy), 2.0);
          float seuil = (fJ.x * 2.0 + fJ.y * 3.0 - fJ.x * fJ.y * 4.0) / 4.0 + 0.125; // damier de Bayer 2x2
          if (force * 0.8 > seuil) discard;`);
    };
    return materiau;
  },

  // L'eau : couleur selon la profondeur + écume animée le long de la plage
  eau(formeIle) {
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, metalness: 0.05, transparent: true });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uTemps = this.uniforms.uTemps;
      s.uniforms.uForme = { value: new THREE.Vector3(...formeIle) };
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vMonde;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvMonde = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vMonde;\nuniform float uTemps;\nuniform vec3 uForme;")
        .replace("#include <color_fragment>", `#include <color_fragment>
          float a = atan(vMonde.z, vMonde.x);
          float bord = 82.0 + 7.0 * sin(3.0 * a + uForme.x) + 4.0 * sin(5.0 * a + uForme.y) + 2.5 * sin(9.0 * a + uForme.z);
          float d = length(vMonde.xz) - bord; // distance à la côte (négatif = sur l'île)
          vec3 clair = vec3(0.36, 0.88, 0.86), profond = vec3(0.06, 0.38, 0.78), large = vec3(0.04, 0.24, 0.58);
          vec3 c = mix(clair, profond, smoothstep(3.0, 22.0, d));
          c = mix(c, large, smoothstep(30.0, 90.0, d));
          // reflets qui bougent
          float vague = sin(vMonde.x * 0.21 + vMonde.z * 0.07 + uTemps * 1.2) + sin(vMonde.z * 0.17 - vMonde.x * 0.05 - uTemps * 0.9);
          c *= 0.97 + vague * 0.025;
          // écume : une bande blanche qui va et vient sur la plage
          float va = 3.2 + sin(uTemps * 1.4 + a * 6.0) * 0.8;
          float ecume = smoothstep(0.7, 0.0, abs(d - va)) * (0.6 + 0.4 * sin(a * 90.0 + uTemps * 3.0));
          c = mix(c, vec3(1.0), clamp(ecume, 0.0, 1.0) * 0.85);
          diffuseColor.rgb = c;
          diffuseColor.a = mix(0.55, 0.92, smoothstep(1.0, 8.0, d)) + ecume * 0.3;`);
    };
    return mat;
  },

  // Le ciel : un dégradé bleu (sphère vue de l'intérieur)
  ciel() {
    return new THREE.Mesh(
      new THREE.SphereGeometry(380, 24, 12),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `varying vec3 vP; void main() {
          float h = normalize(vP).y;
          vec3 c = mix(vec3(0.74, 0.89, 1.0), vec3(0.25, 0.58, 0.98), smoothstep(0.0, 0.6, h));
          c = mix(vec3(0.62, 0.82, 0.95), c, smoothstep(-0.2, 0.05, h));
          gl_FragColor = vec4(c, 1.0); }`,
      }));
  },
};

// Petit bruit « doux » (pour varier l'herbe) : renvoie 0 → 1
function bruit2D(x, z) {
  const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return h(i, j) * (1 - u) * (1 - v) + h(i + 1, j) * u * (1 - v) + h(i, j + 1) * (1 - u) * v + h(i + 1, j + 1) * u * v;
}

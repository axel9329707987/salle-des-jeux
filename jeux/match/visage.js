// =====================================================================
//  LES VISAGES ET LES LIEUX — dessinés en SVG, jamais de vraies photos.
//  Visage.svg(v, humeur) : neutre, sourire, rire, gene, fache, amour, triste, choc
// =====================================================================

const PEAUX = [["#f6d6c0", "#e4b89c"], ["#efc7a4", "#d9a982"], ["#d9a27a", "#c08660"], ["#b67a52", "#9a6240"], ["#8a5634", "#6e4126"]];

const Visage = {
  svg(v, h = "neutre", classe = "") {
    const [peau, ombre] = PEAUX[v.peau], c = v.couleur, cv = v.cheveux;
    const fond = `<defs><radialGradient id="f${v.fond}" cx="50%" cy="35%" r="75%"><stop offset="0" stop-color="hsl(${v.fond},70%,78%)"/><stop offset="1" stop-color="hsl(${v.fond + 30},55%,52%)"/></radialGradient></defs><rect width="200" height="230" fill="url(#f${v.fond})"/>`;
    // Cheveux derrière la tête
    const derriere = {
      long: `<path d="M52 98Q46 160 58 205L142 205Q154 160 148 98Q144 38 100 38Q56 38 52 98Z" fill="${c}"/>`,
      carre: `<path d="M50 98Q46 140 56 152L144 152Q154 140 150 98Q146 38 100 38Q54 38 50 98Z" fill="${c}"/>`,
      boucles: [[60, 80], [140, 80], [56, 110], [144, 110], [60, 140], [140, 140], [68, 165], [132, 165], [100, 46], [74, 52], [126, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="20" fill="${c}"/>`).join(""),
      afro: `<circle cx="100" cy="84" r="66" fill="${c}"/>`,
      tresses: `<path d="M64 100Q56 150 62 200" stroke="${c}" stroke-width="16" fill="none" stroke-linecap="round" stroke-dasharray="12 3"/><path d="M136 100Q144 150 138 200" stroke="${c}" stroke-width="16" fill="none" stroke-linecap="round" stroke-dasharray="12 3"/>`,
      chignon: `<circle cx="100" cy="38" r="20" fill="${c}"/>`,
      longH: `<path d="M56 96Q52 130 62 150L138 150Q148 130 144 96Q140 42 100 42Q60 42 56 96Z" fill="${c}"/>`,
    }[cv] || "";
    // Cheveux devant
    const devant = {
      long: `<path d="M56 104Q50 46 100 42Q150 46 144 104Q138 70 112 60Q92 78 58 86Z" fill="${c}"/>`,
      carre: `<path d="M54 104Q48 44 100 40Q152 44 146 104Q142 76 130 66Q100 74 70 66Q58 78 54 104Z" fill="${c}"/>`,
      boucles: `<path d="M58 96Q54 50 100 46Q146 50 142 96Q132 66 100 64Q70 66 58 96Z" fill="${c}"/>` + [[70, 62], [88, 54], [108, 54], [128, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="${c}"/>`).join(""),
      afro: `<path d="M58 94Q58 56 100 52Q142 56 142 94Q130 72 100 70Q70 72 58 94Z" fill="${c}"/>`,
      tresses: `<path d="M58 98Q54 48 100 44Q146 48 142 98Q132 64 100 62Q68 64 58 98Z" fill="${c}"/><path d="M80 52L84 64M100 48V62M120 52L116 64" stroke="rgba(0,0,0,.25)" stroke-width="2"/>`,
      chignon: `<path d="M58 98Q54 48 100 46Q146 48 142 98Q136 66 100 62Q64 66 58 98Z" fill="${c}"/>`,
      court: `<path d="M58 96Q54 48 100 44Q146 48 142 96Q140 70 126 64Q100 70 74 64Q60 70 58 96Z" fill="${c}"/>`,
      rase: `<path d="M60 90Q58 52 100 48Q142 52 140 90Q132 66 100 64Q68 66 60 90Z" fill="${c}" opacity=".85"/>`,
      meche: `<path d="M58 98Q52 46 100 42Q148 46 142 98Q140 70 128 62Q104 60 78 74Q66 62 58 98Z" fill="${c}"/><path d="M78 74Q100 50 132 58Q112 54 86 70Z" fill="rgba(255,255,255,.12)"/>`,
      boucleH: [[68, 70], [82, 56], [100, 52], [118, 56], [132, 70], [74, 86], [126, 86], [92, 62], [110, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="${c}"/>`).join(""),
      longH: `<path d="M58 98Q52 46 100 44Q148 46 142 98Q136 66 110 60Q90 64 72 70Q62 80 58 98Z" fill="${c}"/>`,
    }[cv] || "";
    // Les yeux et la bouche disent l'humeur
    const regard = h === "gene" ? 3 : 0, Y = 104;
    const oeil = (x) => h === "rire" ? `<path d="M${x - 7} ${Y + 1}Q${x} ${Y - 7} ${x + 7} ${Y + 1}" stroke="#2a1a14" stroke-width="3" fill="none" stroke-linecap="round"/>`
      : h === "amour" ? `<path d="M${x} ${Y + 6}C${x - 12} ${Y - 2} ${x - 5} ${Y - 10} ${x} ${Y - 4}C${x + 5} ${Y - 10} ${x + 12} ${Y - 2} ${x} ${Y + 6}Z" fill="#ff4f7a"/>`
      : `<g class="oeil"><ellipse cx="${x}" cy="${Y}" rx="${h === "choc" ? 8 : 7}" ry="${h === "choc" ? 8 : h === "fache" ? 4.5 : 6}" fill="#fff"/><circle cx="${x + regard}" cy="${Y + (h === "triste" ? 1.5 : 0)}" r="${h === "choc" ? 3.4 : 4.2}" fill="${v.yeux}"/><circle cx="${x + regard}" cy="${Y}" r="2" fill="#140c0a"/><circle cx="${x + regard + 1.6}" cy="${Y - 1.8}" r="1.2" fill="#fff"/></g>`;
    const sourcil = { fache: [[-10, -10, 2, -5], [10, -10, -2, -5]], triste: [[-10, -9, 2, -13], [10, -9, -2, -13]], choc: [[-10, -16, 2, -17], [10, -16, -2, -17]], gene: [[-10, -12, 2, -14], [10, -12, -2, -14]] }[h] || [[-10, -12, 2, -13], [10, -12, -2, -13]];
    const sourcils = [82, 118].map((x, i) => { const [a, b, c2, d] = sourcil[i]; return `<path d="M${x + a} ${Y + b}L${x + c2} ${Y + d}" stroke="${c}" stroke-width="3.6" stroke-linecap="round"/>`; }).join("");
    const bouche = {
      neutre: `<path d="M90 134Q100 138 110 134" stroke="#8a3b3b" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      sourire: `<path d="M86 131Q100 144 114 131" stroke="#8a3b3b" stroke-width="3.2" fill="none" stroke-linecap="round"/>`,
      rire: `<path d="M84 129Q100 129 116 129Q114 148 100 148Q86 148 84 129Z" fill="#7a2630"/><path d="M88 130H112V134H88Z" fill="#fff"/>`,
      amour: `<path d="M86 131Q100 146 114 131" stroke="#8a3b3b" stroke-width="3.2" fill="none" stroke-linecap="round"/>`,
      gene: `<path d="M90 136Q95 132 100 136Q105 140 110 136" stroke="#8a3b3b" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      fache: `<path d="M88 140Q100 130 112 140" stroke="#8a3b3b" stroke-width="3.2" fill="none" stroke-linecap="round"/>`,
      triste: `<path d="M90 140Q100 134 110 140" stroke="#8a3b3b" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      choc: `<ellipse cx="100" cy="138" rx="6" ry="8" fill="#7a2630"/>`,
    }[h];
    const joues = ["gene", "amour", "rire"].includes(h) ? 0.55 : 0.18;
    const barbe = v.barbe === 2 ? `<path d="M62 116Q64 168 100 170Q136 168 138 116Q132 150 116 148Q100 142 84 148Q68 150 62 116Z" fill="${c}" opacity=".9"/>` : v.barbe === 1 ? `<path d="M64 120Q68 166 100 168Q132 166 136 120Q130 154 100 156Q70 154 64 120Z" fill="${c}" opacity=".35"/>` : "";
    const lunettes = v.lunettes ? `<g fill="rgba(255,255,255,.12)" stroke="#2a2a32" stroke-width="3"><circle cx="82" cy="104" r="13"/><circle cx="118" cy="104" r="13"/><path d="M95 104H105M69 102L58 98M131 102L142 98" fill="none"/></g>` : "";
    const oreilles = v.boucles ? `<circle cx="58" cy="122" r="3.5" fill="#f4c64a"/><circle cx="142" cy="122" r="3.5" fill="#f4c64a"/>` : "";
    return `<svg class="visage ${classe}" viewBox="0 0 200 230" aria-hidden="true">${fond}${derriere}
      <path d="M26 230Q34 176 100 168Q166 176 174 230Z" fill="${v.haut}"/><path d="M84 150H116V176Q100 186 84 176Z" fill="${ombre}"/>
      <ellipse cx="58" cy="110" rx="8" ry="12" fill="${ombre}"/><ellipse cx="142" cy="110" rx="8" ry="12" fill="${ombre}"/>
      <ellipse cx="100" cy="106" rx="43" ry="54" fill="${peau}"/>
      <ellipse cx="74" cy="124" rx="9" ry="6" fill="#ff7a8a" opacity="${joues}"/><ellipse cx="126" cy="124" rx="9" ry="6" fill="#ff7a8a" opacity="${joues}"/>
      ${barbe}${sourcils}${oeil(82)}${oeil(118)}<path d="M100 108Q96 120 100 122Q103 123 105 121" stroke="${ombre}" stroke-width="2.6" fill="none" stroke-linecap="round"/>${bouche}${devant}${lunettes}${oreilles}</svg>`;
  },

  // Les lieux des dates : un décor simple, derrière le visage
  decor(id) {
    const d = {
      rats: `<rect width="400" height="300" fill="#0d1a33"/><circle cx="330" cy="60" r="26" fill="#f4f0d8"/><path d="M0 150H400V190H0Z" fill="#1d2b48"/><path d="M40 190Q120 120 200 190M200 190Q280 120 360 190" stroke="#3a4a6a" stroke-width="14" fill="none"/><path d="M0 190H400V300H0Z" fill="#0b2340"/><path d="M0 214Q100 206 200 214T400 214M0 244Q100 236 200 244T400 244" stroke="#2d5a86" stroke-width="2" fill="none"/>`,
      flash: `<rect width="400" height="300" fill="#141c3a"/><circle cx="70" cy="50" r="18" fill="#f4f0d8"/><path d="M300 300V80" stroke="#3a3a48" stroke-width="8"/><circle cx="300" cy="78" r="12" fill="#ffe08a"/><circle cx="300" cy="78" r="70" fill="#ffe08a" opacity=".12"/><path d="M0 240Q200 220 400 240V300H0Z" fill="#1e3a2a"/><path d="M60 230H230M70 214H220" stroke="#7a4a2a" stroke-width="8"/>`,
      cine: `<rect width="400" height="300" fill="#12080e"/><path d="M40 30H360V150H40Z" fill="#b8d4ff" opacity=".85"/><path d="M40 150L360 150L400 190H0Z" fill="#b8d4ff" opacity=".1"/>` + [0, 1, 2].map((r) => Array.from({ length: 8 }, (_, i) => `<rect x="${i * 52 - 6}" y="${220 + r * 30}" width="46" height="40" rx="10" fill="#6a1424"/>`).join("")).join(""),
      resto: `<rect width="400" height="300" fill="#3a1e14"/><path d="M0 0H400V180H0Z" fill="#5a2e1c"/><rect x="60" y="40" width="70" height="90" rx="6" fill="#ffd79a" opacity=".4"/><rect x="270" y="40" width="70" height="90" rx="6" fill="#ffd79a" opacity=".4"/><path d="M0 230H400V300H0Z" fill="#f2efe6"/><g fill="#c43a3a" opacity=".55">${Array.from({ length: 10 }, (_, i) => `<rect x="${i * 40}" y="${230 + (i % 2) * 18}" width="20" height="18"/><rect x="${i * 40 + 20}" y="${248 - (i % 2) * 18}" width="20" height="18"/>`).join("")}</g><rect x="190" y="196" width="10" height="34" fill="#fff8e0"/><ellipse cx="195" cy="190" rx="5" ry="9" fill="#ffb84a"/><circle cx="195" cy="190" r="40" fill="#ffb84a" opacity=".15"/>`,
      bar: `<rect width="400" height="300" fill="#140a24"/><text x="40" y="80" font-size="44" font-family="cursive" fill="#ff4fb8" opacity=".9">Bar</text><path d="M260 40H360M260 60H340" stroke="#4fe0ff" stroke-width="5" stroke-linecap="round"/><path d="M0 220H400V300H0Z" fill="#3a1e40"/><path d="M0 220H400" stroke="#ff4fb8" stroke-width="3" opacity=".6"/>` + [60, 120, 300, 350].map((x, i) => `<path d="M${x - 10} 190L${x + 10} 190L${x} 206Z" fill="${["#ff9ad5", "#9af0ff", "#ffe08a", "#b7ff9a"][i]}" opacity=".8"/><path d="M${x} 206V220" stroke="#ddd" stroke-width="2"/>`).join(""),
      shopping: `<rect width="400" height="300" fill="#f4ece4"/>` + [0, 1, 2].map((i) => `<rect x="${20 + i * 130}" y="40" width="110" height="150" fill="#fff" stroke="#d9c4b0" stroke-width="4"/><path d="M${40 + i * 130} 160Q${75 + i * 130} 90 ${110 + i * 130} 160Z" fill="hsl(${i * 110 + 300},55%,70%)"/>`).join("") + `<path d="M0 230H400V300H0Z" fill="#d9c4b0"/>`,
      cuisine: `<rect width="400" height="300" fill="#f6f0e2"/>` + Array.from({ length: 30 }, (_, i) => `<rect x="${(i % 10) * 40}" y="${20 + Math.floor(i / 10) * 40}" width="38" height="38" fill="#dfeae6"/>`).join("") + `<path d="M0 200H400V300H0Z" fill="#c69a6a"/><path d="M0 200H400V214H0Z" fill="#a87a4a"/><circle cx="90" cy="188" r="14" fill="#e84a3a"/><circle cx="120" cy="190" r="11" fill="#f2b23a"/><path d="M300 150H360V200H300Z" fill="#5a5a66"/>`,
      netflix: `<rect width="400" height="300" fill="#120c16"/><rect x="110" y="30" width="180" height="100" rx="6" fill="#2a2a34"/><rect x="118" y="38" width="164" height="84" fill="#7a2030"/><circle cx="200" cy="80" r="70" fill="#ff3a4a" opacity=".08"/><path d="M20 300V210Q20 180 60 180H340Q380 180 380 210V300Z" fill="#4a3460"/><path d="M40 210H360V240H40Z" fill="#5a4274"/>`,
      maison: `<rect width="400" height="300" fill="#2a1e1a"/><rect x="40" y="40" width="100" height="120" fill="#1a2a48"/><path d="M90 40V160M40 100H140" stroke="#5a4030" stroke-width="5"/><circle cx="110" cy="70" r="10" fill="#f4f0d8"/><path d="M300 300V120" stroke="#6a4a30" stroke-width="6"/><path d="M270 120H330L316 90H284Z" fill="#ffd79a"/><circle cx="300" cy="110" r="80" fill="#ffd79a" opacity=".12"/><path d="M0 250H400V300H0Z" fill="#4a3026"/>`,
    }[id];
    return `<svg class="decor" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${d}</svg>`;
  },
};

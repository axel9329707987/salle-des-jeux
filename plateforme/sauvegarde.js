// =====================================================================
//  CODE DE SAUVEGARDE COMPLET (version 3) — chargé seulement par l'accueil
//  Contient la sauvegarde de la Salle ET la progression de chaque jeu.
//  Les anciens codes (SDJ-…) marchent toujours : voir Plateforme.importerCode.
// =====================================================================

// Ce qu'on emporte d'un appareil à l'autre (les réglages de son ou de qualité restent sur place).
// Un nouveau jeu garde sa progression dans une clé ? Ajoute-la ici.
const CLES_DES_JEUX = [
  "las-petas-v1",                  // Lost Vegas : argent, biens, succès
  "blind-test-collection-v1",      // cartes d'artistes et boîtes
  "blind-test-records-v1",
  "plein-ciel-ascension-record",
  "plein-ciel-vol-du-jour",
  "aquarium-v1",                   // L'Aquarium : créatures, espèces, plantes
  "match-v1",                      // Match : la partie en cours
  "match-records",
  "boum-costume",
  "boum-difficulte",
];
// Ces clés-là ne sont pas du JSON (juste un mot)
const CLES_SIMPLES = ["boum-costume", "boum-difficulte"];

const Sauvegarde = {
  async exporter() {
    const jeux = {};
    for (const cle of CLES_DES_JEUX) {
      const v = lireCle(cle);
      if (v !== null) jeux[cle] = v;
    }
    const octets = new TextEncoder().encode(JSON.stringify({ v: 3, salle: Plateforme.charger(), jeux }));
    let corps;
    if (typeof CompressionStream !== "undefined") corps = "Z" + versBase64(await passer(octets, new CompressionStream("deflate")));
    else corps = "N" + versBase64(octets); // vieux navigateur : sans compression
    return `SDJ3-${corps}-${empreinte(corps)}`;
  },

  async importer(texte) {
    const code = texte.replace(/\s+/g, ""); // les messageries coupent parfois les longs codes
    if (!code.startsWith("SDJ3-")) return Plateforme.importerCode(code);
    const [, corps, somme] = code.split("-");
    if (!corps || empreinte(corps) !== somme) return { ok: false, message: "Code abîmé ou incomplet : copie-le en entier." };
    let contenu;
    try {
      let octets = depuisBase64(corps.slice(1));
      if (corps[0] === "Z") octets = await passer(octets, new DecompressionStream("deflate"));
      contenu = JSON.parse(new TextDecoder().decode(octets));
    } catch (e) { return { ok: false, message: "Ce navigateur n'arrive pas à lire ce code." }; }
    const salle = contenu && contenu.v === 3 ? normaliserSauvegarde(contenu.salle) : null;
    if (!salle) return { ok: false, message: "Code d'une version inconnue." };

    // On écrit d'abord les jeux, puis la Salle. Si la place manque, on remet tout comme avant.
    const avant = {};
    try {
      for (const cle of CLES_DES_JEUX) {
        const v = contenu.jeux && contenu.jeux[cle];
        if (typeof v !== "string" || !valeurValide(cle, v)) continue;
        if (cle === "plein-ciel-vol-du-jour" && !volPlusRecent(v, lireCle(cle))) continue;
        avant[cle] = lireCle(cle);
        localStorage.setItem(cle, v);
      }
      Plateforme.remplacer(salle);
    } catch (e) {
      for (const [cle, v] of Object.entries(avant)) {
        try { v === null ? localStorage.removeItem(cle) : localStorage.setItem(cle, v); } catch (e2) { /* stockage bloqué : rien n'a été écrit */ }
      }
      return { ok: false, message: "Impossible d'enregistrer : le navigateur manque de place." };
    }
    return { ok: true, message: "Sauvegarde complète récupérée !" };
  },
};

function lireCle(cle) {
  try { return localStorage.getItem(cle); } catch (e) { return null; }
}
function valeurValide(cle, v) {
  if (CLES_SIMPLES.includes(cle)) return v.length < 40;
  try {
    const x = JSON.parse(v);
    if (cle === "plein-ciel-ascension-record") return Number.isFinite(x) && x >= 0;
    if (cle === "las-petas-v1") return !!x && Number.isFinite(x.argent) && Array.isArray(x.biens);
    return !!x && typeof x === "object";
  } catch (e) { return false; }
}
// Un code ne doit pas redonner un essai au vol du jour déjà joué ici
function volPlusRecent(code, ici) {
  if (ici === null) return true;
  try { return JSON.parse(code).jour > JSON.parse(ici).jour; } catch (e) { return true; }
}
async function passer(octets, transformation) {
  const flux = new Blob([octets]).stream().pipeThrough(transformation);
  return new Uint8Array(await new Response(flux).arrayBuffer());
}
function versBase64(octets) {
  let s = "";
  for (const o of octets) s += String.fromCharCode(o);
  return btoa(s);
}
function depuisBase64(texte) {
  return Uint8Array.from(atob(texte), (c) => c.charCodeAt(0));
}

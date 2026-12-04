// =====================================================================
//  LE MODE IA (bêta) — une vraie IA qui tourne dans le navigateur, gratuite.
//  Bibliothèque : WebLLM (https://github.com/mlc-ai/web-llm), chargée à la demande.
//  Le modèle se télécharge une fois puis reste dans le cache du navigateur.
//  L'IA écrit les réponses ; les règles (points, red flags, blocages) restent dans le jeu.
// =====================================================================
const IA = (() => {
  const CDN = "https://esm.run/@mlc-ai/web-llm@0.2.89";
  const MODELES = {
    leger: { id: "Qwen2.5-1.5B-Instruct-q4f16_1-MLC", nom: "Léger", taille: "≈ 1 Go" },
    fort: { id: "Qwen2.5-3B-Instruct-q4f16_1-MLC", nom: "Meilleur", taille: "≈ 2 Go" },
  };
  const CLE = "match-ia";
  const etat = { statut: "off", progres: 0, texte: "", modele: "", erreur: "", gpu: null };
  let lib = null, moteur = null, ecoute = () => {};
  const signal = () => { try { ecoute(); } catch (e) { /* rien */ } };

  // L'ordinateur peut-il faire tourner l'IA ? (il faut WebGPU)
  async function possible() {
    if (etat.gpu !== null) return etat.gpu;
    try { etat.gpu = !!(navigator.gpu && (await navigator.gpu.requestAdapter())); } catch (e) { etat.gpu = false; }
    signal();
    return etat.gpu;
  }

  async function activer(cle) {
    const m = MODELES[cle];
    if (!m || etat.statut === "charge") return;
    if (!(await possible())) { etat.statut = "erreur"; etat.erreur = "Ton navigateur ne peut pas faire tourner l'IA (il faut Chrome ou Edge récent, sur ordinateur)."; return signal(); }
    etat.statut = "charge"; etat.modele = cle; etat.progres = 0; etat.texte = "Préparation…"; etat.erreur = ""; signal();
    // Demander au navigateur de ne pas effacer le modèle quand il manque de place
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* rien */ }
    try {
      lib = lib || (await import(CDN));
      if (moteur) { try { await moteur.unload(); } catch (e) { /* rien */ } }
      moteur = await lib.CreateMLCEngine(m.id, { initProgressCallback: (r) => { etat.progres = r.progress || 0; etat.texte = r.text || ""; signal(); } });
      etat.statut = "pret"; etat.progres = 1;
      localStorage.setItem(CLE, cle);
    } catch (e) {
      console.warn("Mode IA :", e);
      moteur = null; etat.statut = "erreur";
      etat.erreur = "Le chargement de l'IA a échoué. Le jeu continue sans IA.";
    }
    signal();
  }

  async function desactiver() {
    localStorage.removeItem(CLE);
    if (moteur) { try { await moteur.unload(); } catch (e) { /* rien */ } }
    moteur = null; etat.statut = "off"; etat.modele = ""; etat.progres = 0; etat.erreur = "";
    signal();
  }

  // Une réponse de l'IA (texte brut). Abandonne après `ms`.
  async function parler(messages, ms = 30000) {
    if (!moteur || etat.statut !== "pret") throw new Error("IA pas prête");
    const delai = new Promise((_, non) => setTimeout(() => non(new Error("IA trop lente")), ms));
    const rep = await Promise.race([moteur.chat.completions.create({ messages, temperature: 0.7, max_tokens: 120 }), delai]);
    return rep && rep.choices && rep.choices[0] && rep.choices[0].message ? rep.choices[0].message.content : "";
  }

  // Si le joueur l'avait activée, on la recharge (depuis le cache) au lancement
  const choisi = localStorage.getItem(CLE);
  if (choisi && MODELES[choisi] && !/sansia/.test(location.search)) setTimeout(() => activer(choisi), 400);

  return { etat, MODELES, possible, activer, desactiver, parler, pret: () => etat.statut === "pret", surChange: (f) => { ecoute = f; } };
})();

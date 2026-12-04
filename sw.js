// =====================================================================
//  SERVICE WORKER — ce qui permet à la BR de marcher comme une appli
//  Stratégie « réseau d'abord » : on prend toujours la dernière version en ligne,
//  et on garde une copie. Sans internet, on sert la copie (les jeux déjà ouverts marchent).
//  ⚠️ Si tu changes beaucoup de choses, augmente le numéro de CACHE pour repartir propre.
// =====================================================================

const CACHE = "salle-des-jeux-v7";
const ESSENTIELS = [
  "./", "./index.html", "./manifest.webmanifest",
  "./plateforme/icones/icone-192.png", "./plateforme/icones/icone-512.png", "./plateforme/icones/favicon-64.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ESSENTIELS)));
  self.skipWaiting(); // la nouvelle version prend la main tout de suite
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      // On ne jette que NOS anciennes copies : les autres caches (ex. le modèle de l'IA de Match) restent
      .then((noms) => Promise.all(noms.filter((n) => n.startsWith("salle-des-jeux-") && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// Garde une copie et jette les anciennes versions du même fichier (autre ?v=…),
// pour que le cache ne grossisse pas à chaque mise à jour.
async function ranger(req, copie) {
  const c = await caches.open(CACHE);
  await c.put(req, copie);
  for (const ancienne of await c.keys(req, { ignoreSearch: true })) {
    if (ancienne.url !== req.url) await c.delete(ancienne);
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  // Les pages (HTML) sont toujours revérifiées auprès du serveur : GitHub Pages autorise le
  // navigateur à les garder 10 minutes, et on verrait alors l'ancienne version d'un jeu après
  // une mise à jour. Les scripts, eux, changent de nom (?v=…) à chaque modification.
  const page = req.mode === "navigate";
  const demande = page
    ? fetch(req.url, { cache: "no-cache", credentials: "same-origin" })
        .then((rep) => (rep.redirected ? Response.redirect(rep.url, 302) : rep))
    : fetch(req);
  e.respondWith(
    demande
      .then((rep) => {
        if (rep.status === 200) e.waitUntil(ranger(req, rep.clone()).catch(() => {})); // 200 seulement : une réponse partielle (206) ne se garde pas
        return rep;
      })
      .catch(async () => {
        const enCache = await caches.match(req);
        if (enCache) return enCache;
        if (req.mode === "navigate") return caches.match("./index.html");
        return Response.error();
      })
  );
});

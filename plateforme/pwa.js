// =====================================================================
//  APPLI (PWA) — enregistre le service worker et gère le bouton « Installer »
//  Ce fichier est inclus dans toutes les pages (accueil + jeux).
// =====================================================================

(() => {
  const script = document.currentScript;
  const racine = new URL("../", script.src); // le dossier du site (au-dessus de plateforme/)

  // Le service worker ne marche qu'en ligne (https) ou en local (localhost), pas en double-cliquant le fichier
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register(new URL("sw.js", racine), { scope: racine.pathname }).catch(() => {});
  }

  let invite = null;
  const estApp = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const estIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  // Chrome / Edge / Android : le navigateur nous prévient qu'on peut proposer l'installation
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    invite = e;
    document.dispatchEvent(new Event("pwa-installable"));
  });
  addEventListener("appinstalled", () => { invite = null; document.dispatchEvent(new Event("pwa-installee")); });

  window.PWA = {
    estApp,
    estIOS,
    // true si on peut afficher le bouton « Installer »
    peutInstaller: () => !estApp && (invite !== null || estIOS),
    // Lance l'installation. Renvoie "ok", "refus" ou "ios" (sur iPhone il faut le faire à la main)
    async installer() {
      if (invite) {
        invite.prompt();
        const choix = await invite.userChoice;
        invite = null;
        return choix.outcome === "accepted" ? "ok" : "refus";
      }
      return estIOS ? "ios" : "refus";
    },
  };
})();

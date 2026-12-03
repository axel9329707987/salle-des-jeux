// =====================================================================
//  DEEZER — va chercher les musiques (extraits de 30 secondes) sur l'API publique de Deezer
//  Pas besoin de compte. L'API ne répond pas aux fetch() d'un autre site (pas de CORS),
//  alors on passe par JSONP : on ajoute une balise <script> qui appelle notre fonction.
//  Ça marche aussi en ouvrant le fichier en double-cliquant.
// =====================================================================

const Deezer = (() => {
  const API = "https://api.deezer.com";
  let compteur = 0;

  // Appelle l'API et renvoie le JSON (promesse). Ex : appeler("/chart/0/tracks", { limit: 100 })
  // Deezer limite à ~50 appels toutes les 5 secondes : si on dépasse, on attend et on réessaie.
  async function appeler(chemin, params = {}, essai = 0) {
    try {
      return await appelerUneFois(chemin, params);
    } catch (e) {
      if (e.quota && essai < 3) {
        await new Promise((r) => setTimeout(r, 1500 * (essai + 1)));
        return appeler(chemin, params, essai + 1);
      }
      throw e;
    }
  }

  function appelerUneFois(chemin, params) {
    return new Promise((ok, ko) => {
      const nom = "__deezer_" + Date.now() + "_" + compteur++;
      const url = new URL(API + chemin);
      for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
      url.searchParams.set("output", "jsonp");
      url.searchParams.set("callback", nom);
      const s = document.createElement("script");
      const fin = () => { delete window[nom]; s.remove(); clearTimeout(minuteur); };
      const minuteur = setTimeout(() => { fin(); ko(new Error("Deezer ne répond pas")); }, 12000);
      window[nom] = (json) => {
        fin();
        if (json && json.error) {
          const err = new Error(json.error.message || "Erreur Deezer");
          err.quota = json.error.code === 4; // « Quota limit exceeded »
          ko(err);
        }
        else ok(json);
      };
      s.onerror = () => { fin(); ko(new Error("Impossible de joindre Deezer")); };
      s.src = url.toString();
      document.head.appendChild(s);
    });
  }

  // Une musique de Deezer → notre format à nous (on garde ce qui sert au jeu)
  function versMorceau(t) {
    if (!t || typeof t.preview !== "string" || !t.preview.trim() || t.readable === false || !t.artist) return null;
    return {
      id: t.id,
      titre: t.title_short || t.title,
      artiste: t.artist.name,
      album: t.album ? t.album.title : "",
      pochette: t.album ? (t.album.cover_xl || t.album.cover_big || t.album.cover_medium) : "",
      pochettePetite: t.album ? (t.album.cover_medium || t.album.cover_small) : "",
      extrait: t.preview,
      lien: t.link || `https://www.deezer.com/track/${t.id}`,
      popularite: t.rank || 0,
    };
  }

  // Enlève les doublons (même titre + même artiste, ex. version single et version album)
  function sansDoublons(morceaux) {
    const vus = new Set();
    return morceaux.filter((m) => {
      if (!m) return false;
      const cle = (m.titre + "|" + m.artiste).toLowerCase();
      if (vus.has(cle)) return false;
      vus.add(cle);
      return true;
    });
  }

  async function titresPlaylist(id, limite = 300) {
    const j = await appeler(`/playlist/${id}/tracks`, { limit: limite });
    return (j.data || []).map(versMorceau);
  }

  // Un thème = plusieurs recherches de playlists. On mélange les meilleures playlists trouvées,
  // puis on garde surtout les titres les plus populaires (pour que ce soit des tubes qu'on connaît).
  async function parRecherche(recherches) {
    const playlists = [];
    await Promise.all(recherches.map(async (q) => {
      try {
        const j = await appeler("/search/playlist", { q, limit: 8 });
        const bonnes = (j.data || []).filter((p) => p.nb_tracks >= 25 && p.nb_tracks <= 1500);
        playlists.push(...bonnes.slice(0, 2).map((p) => p.id));
      } catch (e) { /* une recherche ratée, ce n'est pas grave */ }
    }));
    const listes = await Promise.all([...new Set(playlists)].map((id) => titresPlaylist(id).catch(() => [])));
    // Un titre présent dans plusieurs playlists du thème est vraiment « dans le thème »
    // (sinon les tubes du moment, très populaires, envahiraient « Années 2000 »…)
    const presences = new Map();
    for (const liste of listes) {
      for (const cle of new Set(liste.filter(Boolean).map((m) => (m.titre + "|" + m.artiste).toLowerCase()))) {
        presences.set(cle, (presences.get(cle) || 0) + 1);
      }
    }
    const tout = sansDoublons(listes.flat());
    const nb = (m) => presences.get((m.titre + "|" + m.artiste).toLowerCase()) || 0;
    // Les plus « consensuels » puis les plus connus d'abord ; on garde la meilleure moitié (au moins 40 titres)
    tout.sort((a, b) => nb(b) - nb(a) || b.popularite - a.popularite);
    return tout.slice(0, Math.max(40, Math.ceil(tout.length / 2)));
  }

  // Un thème « genre précis » = une liste d'artistes : on prend les titres les plus écoutés de chacun.
  // (par paquets de 8 pour rester sous la limite d'appels de Deezer)
  // Seuls comptent les morceaux dont l'artiste PRINCIPAL est dans la liste : un duo sorti par quelqu'un
  // d'un autre style est refusé. refuser(morceau) : voir TITRES_EXCLUS (grands-themes.js).
  async function parArtistes(ids, refuser = () => false, parArtiste = 12) {
    const voulus = new Set(ids);
    const listes = [];
    for (let i = 0; i < ids.length; i += 8) {
      listes.push(...await Promise.all(ids.slice(i, i + 8).map((id) =>
        appeler(`/artist/${id}/top`, { limit: 30 })
          .then((j) => (j.data || []).filter((t) => t.artist && voulus.has(t.artist.id)).map(versMorceau)
            .filter((m) => m && !refuser(m)).slice(0, parArtiste))
          .catch(() => []))));
    }
    return sansDoublons(listes.flat());
  }

  // Image d'un artiste à partir de son numéro (Deezer redirige vers la photo)
  // Avec le « code photo » du catalogue, on va directement sur le serveur d'images de Deezer :
  // plus rapide, et ça ne compte pas dans la limite d'appels de l'API.
  const TAILLES = { small: 56, medium: 250, big: 500, xl: 1000 };
  const photoArtiste = (id, taille = "medium", code = "") => code
    ? `https://cdn-images.dzcdn.net/images/artist/${code}/${TAILLES[taille]}x${TAILLES[taille]}-000000-80-0-0.jpg`
    : `${API}/artist/${id}/image?size=${taille}`;

  async function classement(genre = 0) {
    const j = await appeler(`/chart/${genre}/tracks`, { limit: 100 });
    return sansDoublons((j.data || []).map(versMorceau));
  }

  // Cherche des artistes (pour le thème « Mon artiste »)
  async function chercherArtistes(nom) {
    const j = await appeler("/search/artist", { q: nom, limit: 6 });
    return (j.data || []).map((a) => ({ id: a.id, nom: a.name, image: a.picture_medium, fans: a.nb_fan }));
  }

  // Infos d'un artiste : nom, fans et vraie adresse de sa photo (utilisable en 3D, contrairement à /image)
  async function infosArtiste(id) {
    const a = await appeler(`/artist/${id}`);
    return { id: a.id, nom: a.name, fans: a.nb_fan || 0, photo: a.picture_xl || a.picture_big || a.picture_medium };
  }

  async function titresArtiste(id) {
    const j = await appeler(`/artist/${id}/top`, { limit: 50 });
    return sansDoublons((j.data || []).map(versMorceau));
  }

  // Lit un lien de playlist Deezer (ou juste son numéro) → numéro de la playlist, ou null
  function numeroPlaylist(texte) {
    const t = (texte || "").trim();
    if (/^\d{4,}$/.test(t)) return t;
    const m = t.match(/deezer\.com\/(?:[a-z]{2}\/)?playlist\/(\d+)/i);
    return m ? m[1] : null;
  }

  async function playlist(id) {
    const infos = await appeler(`/playlist/${id}`);
    const morceaux = sansDoublons(await titresPlaylist(id, 1000));
    return { nom: infos.title, morceaux };
  }

  return { classement, parRecherche, parArtistes, photoArtiste, infosArtiste, chercherArtistes, titresArtiste, numeroPlaylist, playlist };
})();

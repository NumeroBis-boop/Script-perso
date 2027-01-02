/*
 * shim.js — version « script utilisateur » de Fzzz (Tampermonkey, Violentmonkey,
 * Userscripts sur Safari iOS).
 *
 * Premier fichier chargé par fzzz.user.js, avant les bibliothèques et les
 * scripts de l'extension. Il remplace les fonctions `chrome.*` dont ces
 * scripts ont besoin par leurs équivalents GM_* :
 *  - runtime.getURL : fichiers statiques (images, CSS) servis par jsDelivr,
 *    à la même version que les scripts (adresse lue dans la ressource fzzzBase) ;
 *  - storage.local : GM_getValue / GM_setValue (partagé entre les onglets),
 *    ou GM.getValue / GM.setValue asynchrones quand le gestionnaire n'a que
 *    ceux-là (Userscripts sur Safari iOS) ;
 *  - runtime.sendMessage : site de suivi des convois de l'alliance (ses
 *    réglages) par GM_xmlhttpRequest (@connect *, accès demandé par le
 *    gestionnaire au premier envoi), et
 *    script du Google Sheet de l'alliance (export des RC, @connect
 *    script.google.com) ;
 *  - horloge serveur : lecture passive de l'en-tête Date des requêtes déjà
 *    faites par Fzzz (aucune requête ajoutée), comme le fait l'extension.
 **********************************************************************/

var FZZZ_USERSCRIPT = true;
// nom affiché dans le jeu : celui du script installé (« Extension OUAF - TEST »
// pour la version d'essai), lu dans son en-tête
var FZZZ_NOM_EXTENSION = (function () {
  try {
    let m = /@name:fr\s+(.+)/.exec(GM_info.scriptMetaStr || "");
    return m ? m[1].trim() : null;
  } catch (e) {
    return null;
  }
})();

// Gestionnaire sans @resource (Userscripts sur Safari iOS) : feuilles de style
// liées dès maintenant depuis jsDelivr (adresses lues dans l'en-tête), avant que
// les scripts ne mesurent la page ; fzzz.user.js les reprend sinon.
(function () {
  if (typeof GM_getResourceText == "function") return;
  try {
    let entete = (typeof GM_info != "undefined" && GM_info.scriptMetaStr) || "";
    for (let m of entete.matchAll(/@resource\s+fzzzCss\d+\s+(\S+)/g)) {
      let lien = document.createElement("link");
      lien.rel = "stylesheet";
      lien.href = m[1];
      (document.head || document.documentElement).appendChild(lien);
    }
  } catch (e) {
    /* en-tête illisible : fzzz.user.js liera les feuilles de style */
  }
})();

// `var` : masque le `window.chrome` de la page dans la portée du script
var chrome = (function () {
  // origine d'un site de suivi des convois : http(s), nom d'hôte, port éventuel
  const ORIGINE_SITE = /^https?:\/\/[a-z0-9.-]+(?::\d+)?$/i;
  const ADRESSE_SHEET =
    /^https:\/\/script\.google\.com\/(?:a\/macros\/[^/\s]+|macros)\/s\/[\w-]+\/exec$/;
  // page où Google range la réponse d'un script après un POST
  const ADRESSE_REPONSE_SHEET = /^https:\/\/script\.googleusercontent\.com\/macros\/echo\?\S+$/;
  const MAX_ECHANTILLONS = 30;

  /** Dossier public/ de la version installée, d'après la ressource fzzzBase. */
  function base() {
    let url = "";
    try {
      let r = GM_info.script.resources;
      let liste = Array.isArray(r) ? r : Object.values(r || {});
      url = (liste.find((x) => x && x.name == "fzzzBase") || {}).url || "";
    } catch (e) {
      /* GM_info incomplet : on lit l'en-tête */
    }
    if (!url) {
      let m = /@resource\s+fzzzBase\s+(\S+)/.exec((GM_info && GM_info.scriptMetaStr) || "");
      url = m ? m[1] : "";
    }
    return url.replace(/[^/]*$/, "");
  }
  const BASE = base();

  // Tampermonkey, Violentmonkey : GM_* synchrones. Userscripts (Safari iOS),
  // Greasemonkey 4 : seulement GM.*, asynchrones. Sans l'un ni l'autre : en
  // mémoire, le temps de la page.
  const memoire = new Map();
  const valeurs =
    typeof GM_getValue == "function"
      ? {
          lire: (cle) => Promise.resolve(GM_getValue(cle)),
          ecrire: (cle, v) => Promise.resolve(GM_setValue(cle, v)),
          effacer: (cle) => Promise.resolve(GM_deleteValue(cle)),
          cles: () => Promise.resolve(GM_listValues()),
        }
      : typeof GM != "undefined" && GM && typeof GM.getValue == "function"
        ? {
            lire: (cle) => GM.getValue(cle),
            ecrire: (cle, v) => GM.setValue(cle, v),
            effacer: (cle) => GM.deleteValue(cle),
            cles: () => GM.listValues(),
          }
        : {
            lire: (cle) => Promise.resolve(memoire.get(cle)),
            ecrire: (cle, v) => Promise.resolve(memoire.set(cle, v)),
            effacer: (cle) => Promise.resolve(memoire.delete(cle)),
            cles: () => Promise.resolve([...memoire.keys()]),
          };

  const ecouteurs = [];
  const local = {
    get(cles) {
      return (cles == null ? valeurs.cles() : Promise.resolve([].concat(cles))).then((liste) =>
        Promise.all(liste.map((cle) => valeurs.lire(cle))).then((lus) => {
          let r = {};
          liste.forEach((cle, i) => {
            if (lus[i] !== undefined) r[cle] = lus[i];
          });
          return r;
        }),
      );
    },
    set(objet) {
      let entrees = Object.entries(objet);
      return Promise.all(entrees.map(([cle]) => valeurs.lire(cle)))
        .then((anciennes) => {
          let changements = {};
          entrees.forEach(([cle, v], i) => {
            changements[cle] = { oldValue: anciennes[i], newValue: v };
          });
          return Promise.all(entrees.map(([cle, v]) => valeurs.ecrire(cle, v))).then(
            () => changements,
          );
        })
        .then((changements) =>
          ecouteurs.forEach((f) => {
            try {
              f(changements, "local");
            } catch (e) {
              /* écouteur en erreur : les autres sont quand même prévenus */
            }
          }),
        );
    },
    remove(cles) {
      return Promise.all([].concat(cles).map((cle) => valeurs.effacer(cle))).then(() => {});
    },
  };

  /**
   * Requête au site de suivi des convois, mêmes limites que l'extension (API
   * seulement). GM.xmlHttpRequest quand le gestionnaire n'a que lui
   * (Userscripts sur Safari iOS). `cookie` : un seul « nom=valeur », pour un
   * navigateur qui ne garde pas celui du site ; Violentmonkey le prend dans
   * les en-têtes, Tampermonkey dans l'option `cookie`. `autorisation` :
   * « Bearer <mot de passe encodé> », vers un site en https seulement, en
   * en-tête Authorization (Safari retire l'en-tête Cookie, pas celui-là).
   */
  function requeteOuaf(m) {
    if (
      !ORIGINE_SITE.test(String(m.site || "")) ||
      !/^\/api\/[a-z/-]+$/.test(m.chemin) ||
      !["GET", "POST", "PUT"].includes(m.methode) ||
      (m.cookie !== undefined && !/^[\w-]+=[^;,\s]*$/.test(String(m.cookie))) ||
      (m.autorisation !== undefined &&
        (!/^https:\/\//.test(m.site) || !/^Bearer [\w.!~*'()%-]+$/.test(String(m.autorisation))))
    )
      return Promise.resolve({ erreur: "requete" });
    /** @type {Object<string, string>} */
    let entetes = m.corps === undefined ? {} : { "Content-Type": "application/json" };
    if (m.cookie !== undefined) entetes.Cookie = m.cookie;
    if (m.autorisation !== undefined) entetes.Authorization = m.autorisation;
    let xhr =
      typeof GM_xmlhttpRequest == "function"
        ? GM_xmlhttpRequest
        : typeof GM != "undefined" && GM && typeof GM.xmlHttpRequest == "function"
          ? GM.xmlHttpRequest
          : null;
    if (!xhr) return Promise.resolve({ erreur: "reseau" });
    return new Promise((resoudre) => {
      xhr({
        method: m.methode,
        url: m.site + m.chemin,
        headers: entetes,
        ...(m.cookie !== undefined ? { cookie: m.cookie } : {}),
        data: m.corps === undefined ? undefined : JSON.stringify(m.corps),
        timeout: 20000,
        onload: (r) => {
          let donnees = {};
          try {
            donnees = JSON.parse(r.responseText);
          } catch (e) {
            /* réponse vide ou non JSON */
          }
          // redirigée vers une autre origine (site passé en https) : dite à OuafSuivi
          let finale = /^https?:\/\/[^/?#]+/i.exec(String(r.finalUrl || "")),
            redirection = finale ? finale[0].toLowerCase() : "";
          resoudre({
            ok: r.status >= 200 && r.status < 300,
            statut: r.status,
            donnees,
            ...(redirection && redirection != m.site ? { redirection } : {}),
          });
        },
        // noté au journal : ce que le gestionnaire dit de l'échec
        onerror: (r) => resoudre({ erreur: "reseau", detail: detailEchec(r) }),
        ontimeout: () => resoudre({ erreur: "delai" }),
      });
    });
  }

  /**
   * Échec d'une requête selon le gestionnaire (statut, texte, erreur), pour le journal.
   *
   * @param {any} r réponse du gestionnaire à onerror, souvent sans contenu
   * @return {String}
   */
  function detailEchec(r) {
    return r
      ? [r.status != null ? "statut " + r.status : "", r.statusText, r.error]
          .filter(Boolean)
          .join(", ")
      : "";
  }

  /** @param {String} detail */
  function echecSheet(detail) {
    return detail ? { erreur: "reseau", detail } : { erreur: "reseau" };
  }

  /**
   * Script du Google Sheet de l'alliance (export des RC) : adresse de script
   * Google seulement, JSON en texte brut. GM.xmlHttpRequest quand le
   * gestionnaire n'a que lui (Userscripts sur Safari iOS).
   */
  function requeteSheet(m) {
    if (!ADRESSE_SHEET.test(String(m.url || "")) || !["GET", "POST"].includes(m.methode))
      return Promise.resolve({ erreur: "requete" });
    let xhr =
      typeof GM_xmlhttpRequest == "function"
        ? GM_xmlhttpRequest
        : typeof GM != "undefined" && GM && typeof GM.xmlHttpRequest == "function"
          ? GM.xmlHttpRequest
          : null;
    if (!xhr) return Promise.resolve({ erreur: "reseau" });
    let envoyer = (/** @type {String} */ methode, /** @type {String} */ url, corps) =>
      new Promise((resoudre) => {
        xhr({
          method: methode,
          url,
          headers: corps === undefined ? {} : { "Content-Type": "text/plain;charset=utf-8" },
          data: corps === undefined ? undefined : JSON.stringify(corps),
          timeout: 60000,
          onload: (r) => resoudre(r),
          // pour le journal : ce que le gestionnaire dit de l'échec
          onerror: (r) => resoudre(echecSheet(detailEchec(r))),
          // délai : pas un accès refusé (AccesSites ne le compte pas)
          ontimeout: () => resoudre({ ...echecSheet("sans réponse après 60 s"), delai: true }),
        });
      });
    return envoyer(m.methode, m.url, m.corps)
      .then((r) => {
        let reponse = r && !r.erreur && pageDeReponse(r);
        return reponse ? envoyer("GET", reponse) : r;
      })
      .then((r) => {
        if (!r) return { erreur: "reseau" };
        if (r.erreur) return r;
        let donnees = {},
          extrait = "";
        try {
          donnees = JSON.parse(r.responseText);
        } catch (e) {
          // page d'erreur de Google (exception du script…) : son texte, pour le journal
          extrait = String(r.responseText || "")
            .replace(/<(style|script)[\s\S]*?<\/\1>/gi, " ")
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 300);
        }
        return {
          ok: r.status >= 200 && r.status < 300,
          statut: r.status,
          donnees,
          ...(extrait ? { extrait } : {}),
        };
      });
  }

  /**
   * Le script répond à un POST par une redirection vers sa page de réponse
   * (script.googleusercontent.com), qui ne se lit qu'en GET : un gestionnaire
   * qui la suit en gardant POST reçoit 405 (signalé sous Opera le 20/11/2026),
   * un autre peut rendre la redirection telle quelle. Le script a déjà tourné :
   * relire cette page ne refait pas l'envoi.
   *
   * @param {any} r réponse du gestionnaire
   * @return {String} adresse de la page de réponse à relire en GET, ou ""
   */
  function pageDeReponse(r) {
    let redirection = r.status >= 300 && r.status < 400,
      adresse = redirection
        ? (/^location:\s*(\S+)/im.exec(String(r.responseHeaders || "")) || [])[1] || ""
        : r.status == 405
          ? String(r.finalUrl || "")
          : "";
    return ADRESSE_REPONSE_SHEET.test(adresse) ? adresse : "";
  }

  // origine du backend Supabase de la salle de guerre, et ses chemins auth/rest
  const ORIGINE_SUPABASE = /^https:\/\/[a-z0-9]+\.supabase\.co$/i;
  const CHEMIN_SUPABASE = /^\/(auth|rest)\/v1\//;

  /**
   * Requête au backend Supabase de la salle de guerre (URL et clé publishable
   * dans les réglages de l'alliance) : origine Supabase seulement, en-têtes
   * typés (apikey, Bearer, Content-Profile). GM.xmlHttpRequest quand le
   * gestionnaire n'a que lui (Userscripts sur Safari iOS) ; @connect * couvre
   * supabase.co (accès demandé par le gestionnaire au premier envoi).
   */
  function requeteGuerre(m) {
    let origine = "",
      chemin = "";
    try {
      let u = new URL(String(m.url));
      origine = u.origin;
      chemin = u.pathname;
    } catch (e) {
      return Promise.resolve({ erreur: "requete" });
    }
    if (
      !ORIGINE_SUPABASE.test(origine) ||
      !CHEMIN_SUPABASE.test(chemin) ||
      !["GET", "POST", "PATCH"].includes(m.methode) ||
      !/^[\w-]+$/.test(String(m.cle || "")) ||
      (m.jeton !== undefined && !/^[\w.-]+$/.test(String(m.jeton))) ||
      (m.profile !== undefined && !/^[a-z_]+$/.test(String(m.profile))) ||
      (m.prefer !== undefined && !/^[\w=-]+$/.test(String(m.prefer)))
    )
      return Promise.resolve({ erreur: "requete" });
    /** @type {Object<string, string>} */
    let entetes = { apikey: m.cle };
    if (m.jeton !== undefined) entetes.Authorization = "Bearer " + m.jeton;
    if (m.profile !== undefined) entetes["Content-Profile"] = m.profile;
    if (m.prefer !== undefined) entetes.Prefer = m.prefer;
    if (m.corps !== undefined) entetes["Content-Type"] = "application/json";
    let xhr =
      typeof GM_xmlhttpRequest == "function"
        ? GM_xmlhttpRequest
        : typeof GM != "undefined" && GM && typeof GM.xmlHttpRequest == "function"
          ? GM.xmlHttpRequest
          : null;
    if (!xhr) return Promise.resolve({ erreur: "reseau" });
    return new Promise((resoudre) => {
      xhr({
        method: m.methode,
        url: m.url,
        headers: entetes,
        data: m.corps === undefined ? undefined : JSON.stringify(m.corps),
        timeout: 20000,
        onload: (r) => {
          let donnees = {};
          try {
            donnees = JSON.parse(r.responseText);
          } catch (e) {
            /* réponse vide ou non JSON (204…) */
          }
          resoudre({ ok: r.status >= 200 && r.status < 300, statut: r.status, donnees });
        },
        onerror: (r) => resoudre({ erreur: "reseau", detail: detailEchec(r) }),
        ontimeout: () => resoudre({ erreur: "delai" }),
      });
    });
  }

  /**
   * Lit le config.js public du site de guerre (SUPABASE_URL, clé publishable,
   * domaine e-mail) : GET seulement, chemin .../config.js. @connect * couvre le
   * site ; GM.xmlHttpRequest sur Userscripts (iOS).
   */
  function requeteGuerreConfig(m) {
    let origine = "",
      chemin = "";
    try {
      let u = new URL(String(m.url));
      origine = u.origin;
      chemin = u.pathname;
    } catch (e) {
      return Promise.resolve({ erreur: "requete" });
    }
    if (!/^https:\/\//i.test(origine) || !/\/config\.js$/i.test(chemin))
      return Promise.resolve({ erreur: "requete" });
    let xhr =
      typeof GM_xmlhttpRequest == "function"
        ? GM_xmlhttpRequest
        : typeof GM != "undefined" && GM && typeof GM.xmlHttpRequest == "function"
          ? GM.xmlHttpRequest
          : null;
    if (!xhr) return Promise.resolve({ erreur: "reseau" });
    return new Promise((resoudre) => {
      xhr({
        method: "GET",
        url: m.url,
        timeout: 20000,
        onload: (r) =>
          resoudre({
            ok: r.status >= 200 && r.status < 300,
            statut: r.status,
            texte: r.responseText,
          }),
        onerror: (r) => resoudre({ erreur: "reseau", detail: detailEchec(r) }),
        ontimeout: () => resoudre({ erreur: "delai" }),
      });
    });
  }

  // Horloge : heure d'envoi et en-tête Date des requêtes vers le jeu (lecture seule)
  const cleHorloge = `fzzz_horloge_${location.hostname.split(".")[0]}`;
  function echantillon(envoi, entete) {
    let date = entete ? Date.parse(entete) : NaN;
    if (Number.isNaN(date)) return;
    let reception = Date.now();
    valeurs
      .lire(cleHorloge)
      .then((lu) => {
        let liste = Array.isArray(lu) ? lu : [];
        liste.push({ date, envoi, reception });
        return local.set({ [cleHorloge]: liste.slice(-MAX_ECHANTILLONS) });
      })
      .catch(() => {});
  }
  try {
    const XHR = window.XMLHttpRequest.prototype,
      envoyer = XHR.send;
    XHR.send = function () {
      let envoi = Date.now(),
        lu = false;
      this.addEventListener("readystatechange", () => {
        if (lu || this.readyState < 2) return;
        lu = true;
        try {
          if (new URL(this.responseURL).hostname === location.hostname)
            echantillon(envoi, this.getResponseHeader("Date"));
        } catch (e) {
          /* adresse illisible : pas d'échantillon */
        }
      });
      return envoyer.apply(this, arguments);
    };
  } catch (e) {
    /* XMLHttpRequest non modifiable : l'horloge reste sur l'heure du PC */
  }

  /** Adresse d'installation du script (version publiée ou TEST). */
  function adresseScript() {
    let url = "";
    try {
      url = GM_info.script.downloadURL || "";
    } catch (e) {
      /* GM_info incomplet */
    }
    if (url) return url;
    let m = /@downloadURL\s+(\S+)/.exec((GM_info && GM_info.scriptMetaStr) || "");
    return m ? m[1] : undefined;
  }

  return {
    runtime: {
      getURL: (chemin) => BASE + String(chemin).replace(/^\//, ""),
      getManifest: () => ({ version: GM_info.script.version }),
      sendMessage(message) {
        let type = message && message.type;
        if (type == "fzzz_ouaf") return requeteOuaf(message);
        if (type == "fzzz_sheet") return requeteSheet(message);
        if (type == "fzzz_guerre") return requeteGuerre(message);
        if (type == "fzzz_guerre_config") return requeteGuerreConfig(message);
        if (type == "fzzz_majVerifier")
          return Promise.resolve({ statut: "userscript", url: adresseScript() });
        return Promise.resolve(undefined);
      },
    },
    storage: {
      local,
      onChanged: { addListener: (f) => ecouteurs.push(f) },
    },
    // l'accès au site de suivi des convois et à script.google.com est géré
    // par le gestionnaire de scripts (@connect)
    permissions: {
      contains: () => Promise.resolve(true),
      request: () => Promise.resolve(true),
    },
  };
})();

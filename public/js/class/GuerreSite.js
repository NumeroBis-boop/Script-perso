/*
 * GuerreSite.js — connexion à la salle de guerre de l'alliance (backend
 * Supabase, schéma « fzz »). Réservé aux testeurs (Utils.estTesteur).
 *
 * L'URL du projet Supabase, sa clé publishable (publique par conception) et le
 * domaine des identifiants techniques sont dans les réglages de l'alliance
 * (lignes « Supabase », « Clé Supabase », « Domaine identifiants ») : rien en
 * dur, et le transport ne parle qu'à supabase.co. Les requêtes passent par le
 * message fzzz_guerre (background dans l'extension, shim dans le script
 * utilisateur, @connect *), comme le site de suivi des convois.
 *
 * Compte : identifiant technique fzz.<pseudo>@<domaine> (comme le site), créé
 * ou connecté depuis Fourmizzz (Préférences → Guerre). Le mot de passe et la
 * session sont gardés dans le stockage de l'extension, propres au serveur ;
 * jamais écrits dans le journal (Journal.masquer).
 *
 * Envoi sur clic seulement (bouton dans la Messagerie et la section Guerre),
 * jamais automatique : un clic envoie la VA (valeur du Laboratoire) puis les RC
 * des combats contre des joueurs hors alliance. Règles s5 : aucun minuteur,
 * aucune requête périodique, aucun envoi à l'ouverture d'une page.
 */

// mot de passe et session : stockage de l'extension, propres au serveur (Utils.cleServeur)
const CLE_GUERRE_CODE = "fzzz_guerreCode";
const CLE_GUERRE_SESSION = "fzzz_guerreSession";
// identifiant de connexion saisi (défaut : le pseudo in-game), par serveur
const CLE_GUERRE_IDENTIFIANT = "fzzz_guerreIdentifiant";
// dernier envoi (clic), pour Préférences → Guerre : localStorage du jeu, propre au serveur
const CLE_GUERRE_VA = "fzzz_guerreEnvoi";
// config Supabase lue dans le config.js public du site (secours des 3 lignes forum), par serveur
const CLE_GUERRE_CONFIG = "fzzz_guerreConfig";
// source déclarée au dépôt de RC (rc_deposer : p_source)
const SOURCE_RC = "extension";
// renouvelle le jeton un peu avant son expiration
const GUERRE_MARGE_JETON = 60 * 1000;

// config Supabase lue dans le site pour cette page ({site, url, cle, domaine}) :
// gardée en mémoire après assurerConfig(), pour que config() reste synchrone
let configSite = null;

class GuerreSite {
  /**
   * Config Supabase écrite à la main dans les réglages de l'alliance (lignes
   * « Supabase », « Clé Supabase », « Domaine identifiants ») ; null si une
   * valeur manque. Elle est prioritaire sur la lecture du config.js du site.
   *
   * @static
   * @method configLignes
   * @return {?{url: String, cle: String, domaine: String}}
   */
  static configLignes() {
    let g = ReglagesAlliance.garde(),
      r = g && g.reglages;
    if (!r) return null;
    let url = String(r.supabaseGuerre || "").replace(/\/+$/, ""),
      cle = String(r.cleGuerre || ""),
      domaine = String(r.domaineGuerre || "");
    if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/i.test(url) || !cle || !domaine) return null;
    return { url, cle, domaine };
  }

  /**
   * Adresse du site de guerre (ligne « Site de guerre » des réglages), d'où le
   * config.js est lu quand les 3 lignes Supabase ne sont pas renseignées.
   *
   * @static
   * @method siteGuerre
   * @return {String}
   */
  static siteGuerre() {
    let g = ReglagesAlliance.garde(),
      r = g && g.reglages;
    return r ? String(r.siteGuerre || "").trim() : "";
  }

  /**
   * Config Supabase courante (synchrone) : les 3 lignes du forum si présentes,
   * sinon ce que assurerConfig() a lu dans le config.js du site pour ce site.
   * null tant que rien n'est disponible.
   *
   * @static
   * @method config
   * @return {?{url: String, cle: String, domaine: String}}
   */
  static config() {
    let lignes = GuerreSite.configLignes();
    if (lignes) return lignes;
    if (configSite && configSite.site == GuerreSite.siteGuerre())
      return { url: configSite.url, cle: configSite.cle, domaine: configSite.domaine };
    return null;
  }

  /**
   * Le joueur connecté peut-il utiliser la salle de guerre ? (testeur, pas
   * « Sans config alliance », et soit les 3 lignes Supabase, soit un site de
   * guerre d'où lire le config.js au clic).
   *
   * @static
   * @method actif
   * @return {Boolean}
   */
  static actif() {
    return !!(
      typeof monProfil != "undefined" &&
      monProfil &&
      monProfil.pseudo &&
      Utils.estTesteur() &&
      !Utils.sansConfigAlliance() &&
      (GuerreSite.configLignes() || GuerreSite.siteGuerre())
    );
  }

  /**
   * Adresse du config.js public du site de guerre (…/js/config.js sous le
   * dossier de l'app). Fragment et query ignorés ; un dossier sans « / » final
   * est complété.
   *
   * @static
   * @method urlConfig
   * @param {String} site ligne « Site de guerre »
   * @return {?String}
   */
  static urlConfig(site) {
    let base = String(site || "").trim();
    if (!base) return null;
    try {
      let u = new URL(base);
      u.hash = "";
      u.search = "";
      if (!u.pathname.endsWith("/")) {
        let dernier = u.pathname.split("/").pop() || "";
        // un segment avec un point est un fichier (on remonte au dossier), sinon un dossier
        u.pathname = dernier.includes(".") ? u.pathname.replace(/[^/]*$/, "") : u.pathname + "/";
      }
      return new URL("js/config.js", u.href).href;
    } catch (e) {
      return null;
    }
  }

  /**
   * Lit le config.js public du site (au clic) et en extrait l'URL Supabase, la
   * clé publishable et le domaine e-mail. Passe par le transport (background ou
   * shim), comme les requêtes Supabase. Ne journalise jamais la clé.
   *
   * @static
   * @method lireConfigSite
   * @param {String} site
   * @return {Promise<?{url: String, cle: String, domaine: String}>}
   */
  static lireConfigSite(site) {
    let url = GuerreSite.urlConfig(site);
    if (!url) return Promise.resolve(null);
    let envoyer;
    try {
      envoyer = chrome.runtime.sendMessage({ type: "fzzz_guerre_config", url });
    } catch (e) {
      envoyer = Promise.resolve({ erreur: "reseau", detail: String((e && e.message) || e) });
    }
    return envoyer
      .then((/** @type {any} */ r) => r || { erreur: "reseau" })
      .catch((/** @type {any} */ e) => ({
        erreur: "reseau",
        detail: String((e && e.message) || e),
      }))
      .then((/** @type {any} */ r) => {
        if (!r || r.erreur || !r.texte) {
          let detail =
            r && r.erreur == "permission"
              ? "accès au site non accordé"
              : (r && r.detail) || (r && r.erreur) || "illisible";
          if (typeof Journal != "undefined")
            Journal.info("Guerre", `config du site illisible : ${detail}`);
          return null;
        }
        let lire = (/** @type {String} */ clef) => {
          let m = new RegExp(clef + "\\s*:\\s*['\"]([^'\"]+)['\"]").exec(r.texte);
          return m ? m[1] : "";
        };
        let urlSb = lire("SUPABASE_URL").replace(/\/+$/, ""),
          cle = lire("SUPABASE_ANON_KEY"),
          domaine = lire("EMAIL_DOMAIN");
        if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/i.test(urlSb) || !cle || !domaine) {
          if (typeof Journal != "undefined")
            Journal.info("Guerre", "config du site lue mais incomplète (URL, clé ou domaine)");
          return null;
        }
        return { url: urlSb, cle, domaine };
      });
  }

  /**
   * S'assure qu'une config Supabase est disponible avant une connexion/un envoi
   * (appelé au clic) : les 3 lignes du forum priment ; sinon la config gardée
   * pour ce site, sinon une lecture du config.js du site. Met configSite à jour.
   *
   * @static
   * @method assurerConfig
   * @return {Promise<?{url: String, cle: String, domaine: String}>}
   */
  static assurerConfig() {
    if (GuerreSite.configLignes()) return Promise.resolve(GuerreSite.configLignes());
    let site = GuerreSite.siteGuerre();
    if (!site) return Promise.resolve(null);
    if (configSite && configSite.site == site) return Promise.resolve(GuerreSite.config());
    return GuerreSite._lire(CLE_GUERRE_CONFIG, null).then((garde) => {
      if (garde && garde.site == site && garde.url && garde.cle && garde.domaine) {
        configSite = garde;
        return GuerreSite.config();
      }
      return GuerreSite.lireConfigSite(site).then((c) => {
        if (!c) return null;
        configSite = { site, url: c.url, cle: c.cle, domaine: c.domaine };
        if (typeof Journal != "undefined")
          Journal.info("Guerre", `config lue depuis le site (${new URL(site).host})`);
        return GuerreSite._garder(CLE_GUERRE_CONFIG, configSite).then(() => c);
      });
    });
  }

  /**
   * Identifiant technique fzz.<pseudo sans accents>@<domaine>, comme le site.
   *
   * @static
   * @method identifiant
   * @param {String} pseudo
   * @param {String} domaine
   * @return {String}
   */
  static identifiant(pseudo, domaine) {
    let slug = String(pseudo || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "");
    return `fzz.${slug}@${domaine}`;
  }

  /**
   * Lit une valeur du stockage de l'extension, propre au serveur.
   *
   * @private
   * @static
   * @param {String} cle
   * @param {any} [defaut]
   * @return {Promise<any>}
   */
  static _lire(cle, defaut = null) {
    let c = Utils.cleServeur(cle);
    try {
      return chrome.storage.local
        .get(c)
        .then((/** @type {any} */ r) => (r[c] === undefined ? defaut : r[c]))
        .catch(() => defaut);
    } catch (e) {
      return Promise.resolve(defaut);
    }
  }

  /**
   * Garde une valeur du stockage de l'extension (null pour effacer), propre au serveur.
   *
   * @private
   * @static
   * @param {String} cle
   * @param {any} valeur
   * @return {Promise}
   */
  static _garder(cle, valeur) {
    let c = Utils.cleServeur(cle);
    try {
      return (
        valeur == null ? chrome.storage.local.remove(c) : chrome.storage.local.set({ [c]: valeur })
      ).catch(() => {});
    } catch (e) {
      return Promise.resolve();
    }
  }

  /**
   * Mot de passe du compte de guerre (vide si non enregistré).
   *
   * @static
   * @method motDePasse
   * @return {Promise<String>}
   */
  static motDePasse() {
    return GuerreSite._lire(CLE_GUERRE_CODE, "").then((v) => String(v || ""));
  }

  /**
   * Identifiant de connexion au site, saisi par le joueur, par défaut son pseudo
   * in-game. Le site en fait l'e-mail technique fzz.<identifiant>@domaine (règle
   * du site confirmée dans son backend.js). Distinct du pseudo du jeu, qui sert
   * à lire les RC ; un joueur libre d'en mettre un autre.
   *
   * @static
   * @method identifiantSaisi
   * @return {Promise<String>}
   */
  static identifiantSaisi() {
    return GuerreSite._lire(CLE_GUERRE_IDENTIFIANT, "").then(
      (v) => String(v || "").trim() || String((monProfil && monProfil.pseudo) || "").trim(),
    );
  }

  /**
   * Garde l'identifiant de connexion ; vide ou égal au pseudo in-game → défaut
   * (on ne garde que s'il diffère, pour suivre un changement de pseudo).
   *
   * @static
   * @method choisirIdentifiant
   * @param {String} id
   * @return {Promise}
   */
  static choisirIdentifiant(id) {
    let v = String(id || "").trim(),
      pseudo = String((monProfil && monProfil.pseudo) || "").trim();
    return GuerreSite._garder(CLE_GUERRE_IDENTIFIANT, v && v != pseudo ? v : null);
  }

  /**
   * Dernier envoi (clic) : date, VA, nombre de RC envoyés (localStorage du jeu,
   * propre au serveur), pour le résumé de Préférences → Guerre.
   *
   * @static
   * @method etatVa
   * @return {{le?: String, va?: ?Number, vaOk?: Boolean, rc?: Number, rcOk?: Boolean}}
   */
  static etatVa() {
    return Utils.lireStockage(Utils.cleServeur(CLE_GUERRE_VA), {});
  }

  /**
   * @private
   * @static
   * @param {Object} etat
   */
  static _garderVa(etat) {
    try {
      localStorage.setItem(Utils.cleServeur(CLE_GUERRE_VA), JSON.stringify(etat));
    } catch (e) {
      /* stockage refusé : nouvel essai à la page suivante */
    }
  }

  /**
   * Requête au backend Supabase, via fzzz_guerre (background ou shim). La clé
   * publishable et le jeton de session sont mis en en-tête par le transport,
   * jamais dans l'URL.
   *
   * @static
   * @method requete
   * @param {String} chemin chemin auth/rest (avec sa query)
   * @param {{methode?: String, corps?: any, jeton?: String, profile?: String, prefer?: String}} [o]
   * @return {Promise<{ok?: Boolean, statut?: Number, donnees?: any, erreur?: String, detail?: String}>}
   */
  static requete(chemin, o = {}) {
    let c = GuerreSite.config();
    if (!c) return Promise.resolve({ erreur: "config" });
    /** @type {any} */
    let msg = { type: "fzzz_guerre", url: c.url + chemin, methode: o.methode || "GET", cle: c.cle };
    if (o.jeton !== undefined) msg.jeton = o.jeton;
    if (o.profile !== undefined) msg.profile = o.profile;
    if (o.prefer !== undefined) msg.prefer = o.prefer;
    if (o.corps !== undefined) msg.corps = o.corps;
    try {
      return chrome.runtime
        .sendMessage(msg)
        .then((/** @type {any} */ r) => r || { erreur: "reseau" })
        .catch((/** @type {any} */ e) => ({
          erreur: "reseau",
          detail: String((e && e.message) || e),
        }));
    } catch (e) {
      return Promise.resolve({ erreur: "reseau" });
    }
  }

  /**
   * Message lisible d'une erreur de transport.
   *
   * @private
   * @static
   * @param {any} r
   * @return {String}
   */
  static _messageReseau(r) {
    if (r.erreur == "config") return "salle de guerre non configurée";
    if (r.erreur == "permission") return "accès à Supabase non accordé";
    if (r.erreur == "delai") return "délai dépassé";
    return "réseau indisponible" + (r.detail ? ` (${r.detail})` : "");
  }

  /**
   * Message lisible d'une erreur d'authentification/données renvoyée par Supabase.
   *
   * @private
   * @static
   * @param {any} donnees
   * @return {String}
   */
  static _messageSupabase(donnees) {
    let d = donnees || {},
      m = String(d.error_description || d.msg || d.message || d.error_code || d.error || "");
    if (/Invalid login credentials/i.test(m)) return "pseudo ou mot de passe incorrect";
    if (/already registered|already been registered/i.test(m)) return "ce pseudo a déjà un compte";
    if (/Password should be at least/i.test(m))
      return "mot de passe trop court (6 caractères minimum)";
    if (/Email.*invalid/i.test(m)) return "domaine d'identifiant refusé par le site";
    return m || "échec";
  }

  /**
   * Range la session renvoyée par Supabase (jeton, expiration, identifiant).
   *
   * @private
   * @static
   * @param {any} donnees
   * @param {String} pseudo
   * @return {Promise<?Object>}
   */
  static _rangerSession(donnees, pseudo) {
    let d = donnees || {};
    if (!d.access_token) return Promise.resolve(null);
    let session = {
      jeton: d.access_token,
      rafraichir: d.refresh_token || "",
      expire: Date.now() + (Number(d.expires_in) || 3600) * 1000,
      userId: (d.user && d.user.id) || "",
      pseudo,
    };
    return GuerreSite._garder(CLE_GUERRE_SESSION, session).then(() => session);
  }

  /**
   * Connexion (GoTrue, grant_type=password).
   *
   * @static
   * @method seConnecter
   * @param {String} pseudo
   * @param {String} pwd
   * @return {Promise<{ok: Boolean, message?: String}>}
   */
  static seConnecter(pseudo, pwd) {
    let c = GuerreSite.config();
    if (!c) return Promise.resolve({ ok: false, message: "salle de guerre non configurée" });
    return GuerreSite.requete("/auth/v1/token?grant_type=password", {
      methode: "POST",
      corps: { email: GuerreSite.identifiant(pseudo, c.domaine), password: pwd },
    }).then((r) => {
      if (r.erreur) return { ok: false, message: GuerreSite._messageReseau(r) };
      if (r.ok && r.donnees && r.donnees.access_token)
        return GuerreSite._rangerSession(r.donnees, pseudo).then(() => ({ ok: true }));
      return { ok: false, message: GuerreSite._messageSupabase(r.donnees) };
    });
  }

  /**
   * Création du compte (GoTrue signup), puis connexion immédiate. La
   * confirmation e-mail doit être désactivée côté site (identifiants techniques).
   *
   * @static
   * @method creerCompte
   * @param {String} pseudo
   * @param {String} pwd
   * @return {Promise<{ok: Boolean, message?: String}>}
   */
  static creerCompte(pseudo, pwd) {
    let c = GuerreSite.config();
    if (!c) return Promise.resolve({ ok: false, message: "salle de guerre non configurée" });
    return GuerreSite.requete("/auth/v1/signup", {
      methode: "POST",
      corps: {
        email: GuerreSite.identifiant(pseudo, c.domaine),
        password: pwd,
        data: { pseudo: String(pseudo).trim(), jeu: "fzz" },
      },
    }).then((r) => {
      if (r.erreur) return { ok: false, message: GuerreSite._messageReseau(r) };
      if (r.ok && r.donnees && r.donnees.access_token)
        return GuerreSite._rangerSession(r.donnees, pseudo).then(() => ({ ok: true }));
      if (r.ok)
        return {
          ok: false,
          message:
            "compte créé mais non connecté : la confirmation e-mail doit être désactivée sur le site",
        };
      return { ok: false, message: GuerreSite._messageSupabase(r.donnees) };
    });
  }

  /**
   * Connecte (ou crée) le compte depuis les Préférences, et garde le mot de
   * passe pour les envois suivants.
   *
   * @static
   * @method connecter
   * @param {String} pwd
   * @param {Boolean} creer true pour créer le compte
   * @return {Promise<{ok: Boolean, message?: String}>}
   */
  static connecter(pwd, creer) {
    return GuerreSite.assurerConfig().then((c) => {
      if (!c)
        return {
          ok: false,
          message:
            "config du site introuvable : renseigne la salle de guerre dans les réglages de l'alliance",
        };
      return GuerreSite.identifiantSaisi().then((id) => {
        let action = creer ? GuerreSite.creerCompte(id, pwd) : GuerreSite.seConnecter(id, pwd);
        return action.then((r) => {
          if (typeof Journal != "undefined") {
            let quoi = creer ? "demande d'accès" : "connexion";
            r.ok
              ? Journal.info("Guerre", `${quoi} au site réussie (identifiant ${id})`)
              : Journal.erreur("Guerre", `${quoi} au site refusée : ${r.message || "?"}`);
          }
          return r.ok ? GuerreSite._garder(CLE_GUERRE_CODE, pwd).then(() => ({ ok: true })) : r;
        });
      });
    });
  }

  /**
   * Efface la session et le mot de passe de ce navigateur (ce serveur).
   *
   * @static
   * @method deconnecter
   * @return {Promise}
   */
  static deconnecter() {
    return Promise.all([
      GuerreSite._garder(CLE_GUERRE_CODE, null),
      GuerreSite._garder(CLE_GUERRE_SESSION, null),
    ]);
  }

  /**
   * Session valide (reconnexion avec le mot de passe enregistré si expirée).
   *
   * @static
   * @method session
   * @param {String} pseudo
   * @return {Promise<?Object>}
   */
  static session(pseudo) {
    return GuerreSite._lire(CLE_GUERRE_SESSION, null).then((s) => {
      if (
        s &&
        s.jeton &&
        s.userId &&
        s.pseudo == pseudo &&
        s.expire - GUERRE_MARGE_JETON > Date.now()
      )
        return s;
      return GuerreSite.motDePasse().then((pwd) => {
        if (!pwd) return null;
        return GuerreSite.seConnecter(pseudo, pwd).then((r) =>
          r.ok ? GuerreSite._lire(CLE_GUERRE_SESSION, null) : null,
        );
      });
    });
  }

  /**
   * Envoie la VA au profil du joueur (PATCH profiles.va, schéma fzz). Un jeton
   * refusé (401) fait une reconnexion et un nouvel essai.
   *
   * @static
   * @method envoyerVa
   * @param {Number} va
   * @param {String} pseudo
   * @param {Number} [essai]
   * @return {Promise<{ok: Boolean, message?: String}>}
   */
  static envoyerVa(va, pseudo, essai = 0) {
    return GuerreSite.session(pseudo).then((s) => {
      if (!s) return { ok: false, message: "non connecté" };
      return GuerreSite.requete(`/rest/v1/profiles?id=eq.${s.userId}&select=id`, {
        methode: "PATCH",
        jeton: s.jeton,
        profile: "fzz",
        prefer: "return=representation",
        corps: { va },
      }).then((r) => {
        if (!r.erreur && r.statut == 401 && essai == 0)
          return GuerreSite._garder(CLE_GUERRE_SESSION, null).then(() =>
            GuerreSite.envoyerVa(va, pseudo, 1),
          );
        if (r.erreur) return { ok: false, message: GuerreSite._messageReseau(r) };
        if (r.ok) return { ok: true };
        return { ok: false, message: GuerreSite._messageSupabase(r.donnees) };
      });
    });
  }

  /**
   * Dépôt de RC bruts (RPC rc_deposer, schéma fzz) : le site les analyse et les
   * importe. Prêt pour l'étape suivante (RC des combats hors alliance).
   *
   * @static
   * @method deposerRc
   * @param {Array<String>} textes
   * @param {String} source
   * @param {String} pseudo
   * @param {Number} [essai]
   * @return {Promise<{ok: Boolean, donnees?: any, message?: String}>}
   */
  static deposerRc(textes, source, pseudo, essai = 0) {
    return GuerreSite.session(pseudo).then((s) => {
      if (!s) return { ok: false, message: "non connecté" };
      return GuerreSite.requete("/rest/v1/rpc/rc_deposer", {
        methode: "POST",
        jeton: s.jeton,
        profile: "fzz",
        corps: { p_textes: textes, p_source: source || null },
      }).then((r) => {
        if (!r.erreur && r.statut == 401 && essai == 0)
          return GuerreSite._garder(CLE_GUERRE_SESSION, null).then(() =>
            GuerreSite.deposerRc(textes, source, pseudo, 1),
          );
        if (r.erreur) return { ok: false, message: GuerreSite._messageReseau(r) };
        if (r.ok) return { ok: true, donnees: r.donnees };
        return { ok: false, message: GuerreSite._messageSupabase(r.donnees) };
      });
    });
  }

  /**
   * Envoi sur clic (bouton Messagerie / section Guerre) : connecte, envoie ma
   * VA (si connue) puis mes RC de combats hors alliance. Aucun envoi
   * automatique (règles s5 : un clic = un envoi). Renvoie un résumé pour le
   * toast. Rien sans testeur, config, ni mot de passe enregistré.
   *
   * @static
   * @method envoyer
   * @return {Promise<{ok: Boolean, message: String, va?: Object, rc?: Object}>}
   */
  static envoyer() {
    if (!GuerreSite.actif())
      return Promise.resolve({
        ok: false,
        message: "Salle de guerre indisponible (config de l'alliance ou statut testeur).",
      });
    return GuerreSite.assurerConfig().then((c) => {
      if (!c)
        return {
          ok: false,
          message: "Config du site introuvable : renseigne la salle de guerre dans les réglages.",
        };
      return Promise.all([GuerreSite.identifiantSaisi(), GuerreSite.motDePasse()]).then(
        ([id, pwd]) => {
          if (!pwd)
            return {
              ok: false,
              message: "Connecte-toi d'abord à la salle de guerre dans Préférences → Guerre.",
            };
          // identifiant pour la connexion ; pseudo du jeu pour lire les RC
          let pseudoJeu = monProfil && monProfil.pseudo,
            va = monProfil.niveauRecherche && monProfil.niveauRecherche[6],
            pVa = Joueur.vaConnue(va)
              ? GuerreSite.envoyerVa(va, id).then((r) => ({ ...r, va }))
              : Promise.resolve({ ok: true, ignore: true }),
            pRc = GuerreSite.collecterRcs(pseudoJeu).then(
              (textes) =>
                textes.length
                  ? GuerreSite.deposerRc(textes, SOURCE_RC, id).then((r) => ({
                      ...r,
                      nb: textes.length,
                    }))
                  : { ok: true, nb: 0 },
              (e) => ({ ok: false, message: "lecture des RC : " + ((e && e.message) || e) }),
            );
          return Promise.all([pVa, pRc]).then(([rVa, rRc]) => {
            GuerreSite._garderVa({
              le: Horloge.serveur().format("YYYY-MM-DD HH:mm"),
              va: rVa.ignore ? null : rVa.va,
              vaOk: !!rVa.ok,
              rc: rRc.nb || 0,
              rcOk: !!rRc.ok,
            });
            let parts = [
              rVa.ignore
                ? "VA inconnue (ouvre le Laboratoire)"
                : rVa.ok
                  ? `VA ${rVa.va} envoyée`
                  : `VA en échec (${rVa.message || "?"})`,
              rRc.ok
                ? rRc.nb
                  ? `${rRc.nb} RC hors alliance envoyé(s)`
                  : "aucun RC hors alliance à envoyer"
                : `RC en échec (${rRc.message || "?"})`,
            ];
            let ok = !!(rVa.ok && rRc.ok),
              message = parts.join(" ; ");
            ok ? Journal.info("Guerre", message) : Journal.erreur("Guerre", message);
            return { ok, message, va: rVa, rc: rRc };
          });
        },
      );
    });
  }

  /**
   * RC bruts des combats contre des joueurs hors alliance, lus dans la boîte de
   * réception (réutilise ExportRapports). Un combat contre un membre de
   * l'alliance (ExportRapports.membres) est exclu. Sur un clic (règles s5), au
   * plus bas niveau de priorité (fond).
   *
   * @static
   * @method collecterRcs
   * @param {String} pseudo
   * @return {Promise<Array<String>>}
   */
  static collecterRcs(pseudo) {
    return Promise.all([
      ExportRapports.membres().catch(() => new Set()),
      ExportRapports.boiteDeReception("combat"),
    ]).then(([membres, listees]) =>
      listees.reduce(
        (suite, c) =>
          suite.then((textes) =>
            ExportRapports.messages(c.id, { fond: true }).then(
              (messages) => {
                messages.forEach((m) => {
                  let rc = ExportRapports.combat(m.texte, m.date, pseudo);
                  // hors alliance : adversaire connu et pas membre
                  if (rc && rc.adversaire && !membres.has(rc.adversaire.toLowerCase()))
                    textes.push(rc.valeurs[rc.valeurs.length - 1]);
                });
                return textes;
              },
              () => textes, // conversation illisible : on continue
            ),
          ),
        Promise.resolve(/** @type {Array<String>} */ ([])),
      ),
    );
  }

  /**
   * Résumé pour Préférences → Guerre (connexion, dernier envoi sur clic).
   *
   * @static
   * @method resume
   * @return {Promise<String>}
   */
  static resume() {
    if (!GuerreSite.config()) {
      if (GuerreSite.siteGuerre())
        return Promise.resolve(
          "Config du site lue à la connexion (ligne « Site de guerre » des réglages).",
        );
      return Promise.resolve("Salle de guerre non configurée dans l'alliance.");
    }
    return GuerreSite.motDePasse().then((pwd) => {
      if (!pwd) return "Pas connecté à la salle de guerre.";
      let etat = GuerreSite.etatVa(),
        dernier =
          etat && etat.le
            ? ` Dernier envoi le ${etat.le} : ${
                etat.vaOk ? (etat.va != null ? "VA " + etat.va : "VA") : "VA en échec"
              }, ${etat.rcOk ? (etat.rc || 0) + " RC hors alliance" : "RC en échec"}.`
            : "";
      return `Connecté à la salle de guerre en tant que ${monProfil.pseudo}.${dernier}`;
    });
  }

  /**
   * Bouton « Envoyer au site de guerre » (VA + RC hors alliance, sur clic),
   * seulement quand la salle de guerre est active (actif() : testeur + config).
   * Affiche un toast avec le résultat ; désactivé pendant l'envoi.
   *
   * @static
   * @method bouton
   * @return {?any} élément jQuery, ou null si inactif
   */
  static bouton() {
    if (!GuerreSite.actif()) return null;
    let $b = $(
      "<button type='button' class='o_button' title=\"Envoie ta VA et tes RC de combats hors alliance à la salle de guerre\">Envoyer au site de guerre</button>",
    );
    $b.on("click", () => {
      if ($b.prop("disabled")) return;
      $b.prop("disabled", true).text("Envoi…");
      Promise.resolve(GuerreSite.envoyer())
        .then(
          (r) =>
            $.toast({
              text: Utils.echapper(r.message || ""),
              icon: r.ok ? "success" : "error",
              hideAfter: r.ok ? 6000 : false,
            }),
          (e) => {
            Journal.erreur("Guerre", "envoi", e);
            $.toast({
              text: "Envoi à la salle de guerre : échec.",
              icon: "error",
              hideAfter: false,
            });
          },
        )
        .then(() => $b.prop("disabled", false).text("Envoyer au site de guerre"));
    });
    return $b;
  }
}

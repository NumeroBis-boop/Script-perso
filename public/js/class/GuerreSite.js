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
 * Envoi de la VA : une fois par jour serveur, et de nouveau quand la VA change
 * (valeur du Laboratoire). Règles s5 : déclenché à l'ouverture d'une page
 * (content.js), jamais par un minuteur, essais espacés. Le dépôt des RC
 * (deposerRc) est prêt pour l'étape suivante.
 */

// mot de passe et session : stockage de l'extension, propres au serveur (Utils.cleServeur)
const CLE_GUERRE_CODE = "fzzz_guerreCode";
const CLE_GUERRE_SESSION = "fzzz_guerreSession";
// état de l'envoi de la VA : localStorage du jeu, propre au serveur
const CLE_GUERRE_VA = "fzzz_guerreVa";
const GUERRE_ESSAIS_PAR_JOUR = 3;
const GUERRE_PAUSE_ESSAIS = 3600 * 1000;
// renouvelle le jeton un peu avant son expiration
const GUERRE_MARGE_JETON = 60 * 1000;

class GuerreSite {
  /**
   * Configuration de la salle de guerre, depuis la dernière lecture gardée des
   * réglages de l'alliance ; null si une valeur manque.
   *
   * @static
   * @method config
   * @return {?{url: String, cle: String, domaine: String}}
   */
  static config() {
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
   * Le joueur connecté peut-il utiliser la salle de guerre ? (testeur, config
   * présente, pas « Sans config alliance »).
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
      GuerreSite.config()
    );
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
   * État de l'envoi de la VA (localStorage du jeu, propre au serveur).
   *
   * @static
   * @method etatVa
   * @return {{jour?: String, fait?: Boolean, va?: Number, essais?: Number, essai?: Number, raison?: String}}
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
    let pseudo = monProfil.pseudo,
      action = creer ? GuerreSite.creerCompte(pseudo, pwd) : GuerreSite.seConnecter(pseudo, pwd);
    return action.then((r) => {
      if (!r.ok) return r;
      return GuerreSite._garder(CLE_GUERRE_CODE, pwd).then(() => ({ ok: true }));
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
   * Envoi de la VA à l'ouverture d'une page (content.js) : une fois par jour
   * serveur, de nouveau si la VA a changé. Rien sans testeur, config, mot de
   * passe enregistré, ni sur les pages Armée et d'attaque. Essais espacés
   * (GUERRE_ESSAIS_PAR_JOUR, GUERRE_PAUSE_ESSAIS).
   *
   * @static
   * @method lancer
   * @return {Promise}
   */
  static lancer() {
    if (!GuerreSite.actif() || !Utils.pageSansAlertePonte()) return Promise.resolve();
    let pseudo = monProfil.pseudo,
      va = monProfil.niveauRecherche[6];
    if (!Joueur.vaConnue(va)) return Promise.resolve();
    return GuerreSite.motDePasse().then((pwd) => {
      if (!pwd) return; // pas connecté : la connexion se fait en Préférences → Guerre
      let jour = Horloge.serveur().format("YYYY-MM-DD"),
        etat = GuerreSite.etatVa();
      if (etat.jour === jour && etat.fait && etat.va === va) return;
      // nouveau jour ou VA changée : on repart de zéro
      if (etat.jour !== jour || etat.va !== va)
        etat = { jour, fait: false, va, essais: 0, essai: 0 };
      if (
        etat.fait ||
        etat.essais >= GUERRE_ESSAIS_PAR_JOUR ||
        (etat.essai && Date.now() - etat.essai < GUERRE_PAUSE_ESSAIS)
      )
        return;
      etat.essais = (etat.essais || 0) + 1;
      etat.essai = Date.now();
      GuerreSite._garderVa(etat); // noté avant la requête
      return GuerreSite.envoyerVa(va, pseudo).then((r) => {
        if (r.ok) {
          etat.fait = true;
          etat.raison = "";
          Journal.info("Guerre", `VA ${va} envoyée à la salle de guerre`);
        } else {
          etat.raison = r.message || "";
          Journal.erreur("Guerre", `envoi de la VA : ${r.message}`);
        }
        GuerreSite._garderVa(etat);
      });
    });
  }

  /**
   * Résumé pour Préférences → Guerre (connexion, dernier envoi de VA).
   *
   * @static
   * @method resume
   * @return {Promise<String>}
   */
  static resume() {
    if (!GuerreSite.config())
      return Promise.resolve("Salle de guerre non configurée dans l'alliance.");
    return GuerreSite.motDePasse().then((pwd) => {
      if (!pwd) return "Pas connecté à la salle de guerre.";
      let etat = GuerreSite.etatVa(),
        va =
          etat.fait && etat.va != null
            ? ` VA ${etat.va} envoyée le ${etat.jour}.`
            : etat.raison
              ? ` Dernier envoi de VA en échec : ${etat.raison}.`
              : "";
      return `Connecté à la salle de guerre en tant que ${monProfil.pseudo}.${va}`;
    });
  }
}

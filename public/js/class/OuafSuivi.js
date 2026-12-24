// @ts-check
/*
 * OuafSuivi.js
 * Suivi des convois de l'alliance, sur le site donné par la ligne « Site de
 * suivi des convois » de ses réglages (ReglagesAlliance).
 **********************************************************************/

// code de connexion, dans le stockage de l'extension (illisible par le jeu)
const CLE_OUAF_CODE = "fzzz_ouafCode";
// site accepté par le joueur : le forum peut être modifié par un autre, son
// code ne part jamais vers un site qu'il n'a pas accepté
const CLE_SITE_CONVOIS_ACCEPTE = "fzzz_siteConvoisAccepte";
// numéros des convois vus avec leur lien Annuler : {numéro: {vers, montant, arrivee (ms)}}
const CLE_OUAF_NUMEROS = "fzzz_ouafNumeros";
// convois transmis dont le joueur a cliqué « Annuler », à retirer du suivi au
// chargement suivant : [{id, vers, montant, arrivee, prevu?, avance?, dansForum, siteFait, quand}]
const CLE_OUAF_ANNULES = "fzzz_ouafAnnules";
// au-delà, une annulation non reportée est abandonnée (à corriger à la main)
const OUAF_DUREE_ANNULATION = 86400000;
// écart d'arrivée toléré pour reconnaître un convoi sans son numéro (heure lue
// à la seconde près ici, à la minute dans le forum)
const OUAF_ECART_ARRIVEE = 2 * 60000;
// connexion au site, partagée par les lectures d'une même page (cookie de session)
/** @type {Promise<Object>|null} */
let connexionOuaf = null;
// envois au site l'un après l'autre : deux clics rapprochés liraient le même
// état du site (avance de l'un écrasée par l'autre, convoi prévu compté deux fois)
/** @type {Promise<any>} */
let fileEnvoisOuaf = Promise.resolve();
// site sans réponse : une lecture est abandonnée après ce délai (une écriture
// attend sa fin, elle a pu aboutir), puis les requêtes échouent tout de suite
// pendant la pause au lieu de faire attendre chaque clic
const OUAF_DELAI_LECTURE = 10000;
const OUAF_PAUSE_PANNE = 60000;
let ouafPanne = 0;
// connexion acceptée par le site sur cette page : un refus « mot de passe » qui
// suit vient d'une session perdue (site redémarré) ou non gardée par ce
// navigateur (Userscripts sur iPhone, journal du 20 au 22/11/2026 ; un
// téléphone Android, 02/12/2026)
let sessionOuaf = false;
const SESSION_NON_GARDEE =
  "Le site de suivi ne garde pas ta connexion dans ce navigateur : le Récapitulatif, la vérification des convois et ton profil du site n'y fonctionnent pas";
const CLE_SESSION_PREVENU = "fzzz_ouafSessionPrevenu";
// session non gardée : l'extension envoie elle-même le cookie de connexion du
// site, qui porte le mot de passe comme celui que pose la page du site ; une
// fois accepté, il part dès la première requête (origine du site, par serveur)
const COOKIE_OUAF = "ouaf_mdp";
// avec lui, le même mot de passe en en-tête Authorization, vers un site en https :
// Safari retire l'en-tête Cookie des requêtes de Userscripts (iPhone), pas
// celui-là ; un site qui ne le lit pas l'ignore
const SCHEMA_AUTORISATION_OUAF = "Bearer";
const CLE_COOKIE_OUAF = "fzzz_ouafCookieEnvoye";
// site qui répond depuis une autre adresse (redirection, http vers https) :
// les réglages de l'alliance ne donnent plus la bonne
let redirectionOuaf = "";

/**
 * Envoi des convois au site de suivi de l'alliance, au clic du joueur.
 *
 * Les requêtes passent par le script d'arrière-plan (le site est hors de
 * fourmizzz.fr, parfois en http). Pour un convoi « Vous allez livrer » :
 *  - destinataire inconnu du site : rien, « joueur introuvable » ;
 *  - sinon, la part qui manque au convoi prévu est notée dans « Mes convois »
 *    (« Nouvel envoi » + Enregistrer), et le surplus (ou tout le convoi s'il
 *    n'était pas prévu) est noté en avance vers ce joueur.
 * Savoir si un convoi a déjà été transmis ne dépend que du forum (ConvoisForum).
 *
 * @class OuafSuivi
 */
class OuafSuivi {
  /**
   * Avances du joueur après un convoi noté en avance : une ligne de plus, les
   * précédentes vers le même joueur restent telles quelles (comme une avance
   * saisie sur le site). Le site attend la liste complète.
   *
   * @static
   * @method ajouterAvance
   * @param {Array} lignes avances lues sur le site
   * @param {String} de
   * @param {String} vers
   * @param {Number} montant
   * @return {Array} {de, vers, montant}
   */
  static ajouterAvance(lignes, de, vers, montant) {
    return (lignes || [])
      .map((l) => ({ de: l.de, vers: l.vers, montant: Number(l.montant) || 0 }))
      .concat([{ de, vers, montant }]);
  }
  /**
   * Site de suivi des convois des réglages de l'alliance (dernière lecture).
   *
   * @static
   * @method site
   * @return {{url: String, origine: String, hote: String}|null}
   */
  static site() {
    let url = ReglagesAlliance.reglages().siteConvois;
    try {
      let u = new URL(url);
      return { url, origine: u.origin, hote: u.host };
    } catch (e) {
      return null;
    }
  }
  /**
   * @private
   * @static
   * @param {String} cle
   * @return {Promise<String>} valeur du stockage de l'extension, propre au serveur
   */
  static _lire(cle) {
    let c = Utils.cleServeur(cle);
    try {
      return chrome.storage.local
        .get(c)
        .then((/** @type {any} */ r) => r[c] || "")
        .catch(() => "");
    } catch (e) {
      return Promise.resolve("");
    }
  }
  /**
   * @private
   * @static
   * @param {String} cle
   * @param {String} valeur "" pour effacer
   * @return {Promise}
   */
  static _garder(cle, valeur) {
    let c = Utils.cleServeur(cle);
    try {
      return (
        valeur ? chrome.storage.local.set({ [c]: valeur }) : chrome.storage.local.remove(c)
      ).catch(() => {});
    } catch (e) {
      return Promise.resolve();
    }
  }
  /**
   * Même site passé de http à https (même nom d'hôte, ports par défaut) : le
   * joueur n'a pas à l'accepter de nouveau, son mot de passe n'y part plus en
   * clair. Jamais dans l'autre sens.
   *
   * @static
   * @method passeEnHttps
   * @param {String} avant origine acceptée
   * @param {String} apres origine des réglages
   * @return {Boolean}
   */
  static passeEnHttps(avant, apres) {
    try {
      let a = new URL(avant),
        b = new URL(apres);
      return (
        a.protocol == "http:" &&
        b.protocol == "https:" &&
        a.hostname == b.hostname &&
        a.port == "" &&
        b.port == "" &&
        a.origin == avant &&
        b.origin == apres
      );
    } catch (e) {
      return false;
    }
  }
  /**
   * Site des réglages accepté par le joueur. Le site accepté passé en https
   * le reste : l'accord et le cookie de connexion suivent la nouvelle adresse.
   *
   * @static
   * @method siteAccepte
   * @return {Promise<Boolean>}
   */
  static siteAccepte() {
    let s = OuafSuivi.site();
    if (!s) return Promise.resolve(false);
    return OuafSuivi._lire(CLE_SITE_CONVOIS_ACCEPTE).then((a) => {
      if (a == s.origine) return true;
      if (!OuafSuivi.passeEnHttps(a, s.origine)) return false;
      if (OuafSuivi.cookieEnvoye(a)) OuafSuivi._noterCookie(s.origine);
      Journal.info("Suivi des convois", `site accepté passé en https : ${s.hote}`);
      return OuafSuivi._garder(CLE_SITE_CONVOIS_ACCEPTE, s.origine).then(() => true);
    });
  }
  /**
   * Le joueur accepte le site des réglages. Un autre site accepté avant : son
   * mot de passe est effacé, il ne partira pas vers le nouveau (le même passé
   * en https n'est pas un autre site).
   *
   * @static
   * @method accepterSite
   * @return {Promise}
   */
  static accepterSite() {
    let s = OuafSuivi.site();
    if (!s) return Promise.resolve();
    return OuafSuivi._lire(CLE_SITE_CONVOIS_ACCEPTE).then((avant) =>
      (avant && avant != s.origine && !OuafSuivi.passeEnHttps(avant, s.origine)
        ? OuafSuivi.enregistrerCode("")
        : Promise.resolve()
      ).then(() => OuafSuivi._garder(CLE_SITE_CONVOIS_ACCEPTE, s.origine)),
    );
  }
  /**
   * @static
   * @method lireCode
   * @return {Promise<String>} code enregistré, ou "" (aussi tant que le site des réglages n'est pas accepté)
   */
  static lireCode() {
    return OuafSuivi.siteAccepte().then((ok) => (ok ? OuafSuivi._lire(CLE_OUAF_CODE) : ""));
  }
  /**
   * Mot de passe enregistré pour ce serveur, sans envoi (affichage des Préférences).
   *
   * @static
   * @method codeEnregistre
   * @return {Promise<String>}
   */
  static codeEnregistre() {
    return OuafSuivi._lire(CLE_OUAF_CODE);
  }
  /**
   * @static
   * @method enregistrerCode
   * @param {String} code "" pour effacer
   * @return {Promise}
   */
  static enregistrerCode(code) {
    return OuafSuivi._garder(CLE_OUAF_CODE, code);
  }
  /**
   * Requête au site, faite par le script d'arrière-plan. Site sans réponse ou
   * en panne (erreur 5xx) : erreur « reseau », et les requêtes suivantes
   * échouent tout de suite pendant OUAF_PAUSE_PANNE.
   *
   * @static
   * @method requete
   * @param {String} methode
   * @param {String} chemin
   * @param {Object} [corps]
   * @param {Number} [delai] attente maximale d'une lecture (ms)
   * @param {Number} [essai] 1 : après une reconnexion ; 2 : après une
   * reconnexion, avec le cookie de connexion envoyé par l'extension (et l'en-tête
   * Authorization vers un site en https)
   * @return {Promise<Object>} réponse JSON du site
   */
  static requete(methode, chemin, corps = undefined, delai = OUAF_DELAI_LECTURE, essai = 0) {
    // lectures en parallèle refusées ensemble : une seule reconnexion
    let connexionVue = connexionOuaf;
    let panne = (texte) => {
      let e = new Error(texte);
      e.name = "reseau";
      return e;
    };
    if (Date.now() - ouafPanne < OUAF_PAUSE_PANNE)
      return Promise.reject(panne("site de suivi sans réponse il y a moins d'une minute"));
    let s = OuafSuivi.site();
    if (!s) {
      let e = new Error("aucun site de suivi des convois dans les réglages de l'alliance");
      e.name = "site";
      return Promise.reject(e);
    }
    // lu une fois le site accepté : l'accord passé en https y emmène le cookie
    let avecCookie = false;
    let envoi = OuafSuivi.siteAccepte().then((ok) => {
      if (!ok) {
        let e = new Error(`site de suivi ${s.hote} pas encore accepté`);
        e.name = "site";
        throw e;
      }
      avecCookie = chemin != "/api/session" && (essai == 2 || OuafSuivi.cookieEnvoye(s.origine));
      return (avecCookie ? OuafSuivi._lire(CLE_OUAF_CODE) : Promise.resolve("")).then((code) =>
        chrome.runtime.sendMessage({
          type: "fzzz_ouaf",
          site: s.origine,
          methode,
          chemin,
          corps,
          ...(code ? { cookie: `${COOKIE_OUAF}=${encodeURIComponent(code)}` } : {}),
          ...(code && /^https:\/\//.test(s.origine)
            ? { autorisation: `${SCHEMA_AUTORISATION_OUAF} ${encodeURIComponent(code)}` }
            : {}),
        }),
      );
    });
    if (methode != "PUT")
      envoi = Promise.race([
        envoi,
        new Promise((r) => setTimeout(() => r({ erreur: "delai" }), delai)),
      ]);
    return envoi.then((r) => {
      if (r && r.erreur == "reseau") AccesSites.noter("site", false);
      else if (r && r.statut) AccesSites.noter("site", true);
      if (r && r.redirection && r.redirection != s.origine && r.redirection != redirectionOuaf) {
        redirectionOuaf = r.redirection;
        Journal.erreur(
          "Suivi des convois",
          `${methode} ${chemin} : le site répond depuis ${r.redirection}, les réglages de l'alliance donnent ${s.origine}`,
        );
      }
      let sessionPerdue = !!r && r.statut == 401 && chemin != "/api/session" && sessionOuaf;
      if (sessionPerdue && essai == 0) {
        Journal.info("Suivi des convois", `${methode} ${chemin} : erreur 401, reconnexion`);
        if (connexionOuaf === connexionVue) connexionOuaf = null;
        return OuafSuivi.connecter().then(() =>
          OuafSuivi.requete(methode, chemin, corps, delai, 1),
        );
      }
      if (sessionPerdue && !avecCookie) {
        Journal.info(
          "Suivi des convois",
          `${methode} ${chemin} : erreur 401 après reconnexion, nouvel essai avec la connexion envoyée par l'extension (cookie, et en-tête Authorization en https)`,
        );
        return OuafSuivi.requete(methode, chemin, corps, delai, 2);
      }
      if (sessionPerdue) OuafSuivi._noterCookie("");
      else if (essai == 2 && r && r.ok && !OuafSuivi.cookieEnvoye(s.origine)) {
        OuafSuivi._noterCookie(s.origine);
        Journal.info(
          "Suivi des convois",
          "session non gardée par ce navigateur : connexion envoyée par l'extension (cookie, et en-tête Authorization en https) acceptée, elle le sera dès la première requête",
        );
      }
      // session non gardée : cause connue, joueur prévenu, pas d'envoi du journal pour elle
      if (!r || r.erreur || !r.ok)
        Journal[sessionPerdue && r && !r.erreur ? "info" : "erreur"](
          "Suivi des convois",
          `${methode} ${chemin} : ${!r ? "pas de réponse du script d'arrière-plan" : r.erreur || `erreur ${r.statut}`}${sessionPerdue ? " après reconnexion, connexion envoyée par l'extension comprise : session non gardée par ce navigateur" : ""}`,
          r && (r.detail || r.donnees),
        );
      if (!r) throw new Error("le script d'arrière-plan n'a pas répondu");
      if (r.erreur == "permission") {
        let e = new Error(`accès à ${s.hote} non autorisé`);
        e.name = "permission";
        throw e;
      }
      if (r.erreur || r.statut >= 500) {
        ouafPanne = Date.now();
        throw panne(
          r.erreur == "delai"
            ? "site de suivi sans réponse"
            : r.erreur
              ? "site de suivi injoignable"
              : `site de suivi en panne (erreur ${r.statut})`,
        );
      }
      if (sessionPerdue) {
        OuafSuivi.prevenirSession();
        let e = new Error(SESSION_NON_GARDEE);
        e.name = "session";
        throw e;
      }
      if (!r.ok) throw new Error((r.donnees && r.donnees.detail) || `erreur ${r.statut}`);
      return r.donnees || {};
    });
  }
  /**
   * Cookie de connexion envoyé par l'extension, accepté par ce site dans ce navigateur.
   *
   * @static
   * @method cookieEnvoye
   * @param {String} origine origine du site
   * @return {Boolean}
   */
  static cookieEnvoye(origine) {
    try {
      return !!origine && localStorage.getItem(CLE_COOKIE_OUAF) == origine;
    } catch (e) {
      return false;
    }
  }
  /**
   * @private
   * @static
   * @method _noterCookie
   * @param {String} origine "" pour oublier
   */
  static _noterCookie(origine) {
    try {
      if (origine) localStorage.setItem(CLE_COOKIE_OUAF, origine);
      else localStorage.removeItem(CLE_COOKIE_OUAF);
    } catch (e) {
      /* stockage refusé : essai à chaque page */
    }
  }
  /**
   * Session du site non gardée par ce navigateur, même avec le cookie (et
   * l'en-tête Authorization) envoyés par l'extension : le joueur est prévenu une
   * fois, dans ce navigateur (un site qui lit l'en-tête Authorization l'évite).
   *
   * @static
   * @method prevenirSession
   */
  static prevenirSession() {
    try {
      if (localStorage.getItem(CLE_SESSION_PREVENU)) return;
      localStorage.setItem(CLE_SESSION_PREVENU, "1");
    } catch (e) {
      return;
    }
    if (document.documentElement.classList.contains("o_origineGenerale")) return;
    Journal.info("Suivi des convois", "joueur prévenu : session non gardée par ce navigateur");
    $.toast({
      ...TOAST_WARNING,
      heading: "Site de suivi des convois",
      text: `${Utils.echapper(SESSION_NON_GARDEE)}. Note tes convois directement sur le site, ou essaie un autre navigateur ou gestionnaire de scripts ; pour le signaler, copie ton journal de débug (Préférences → Général).`,
      hideAfter: false,
      allowToastClose: true,
    });
  }
  /**
   * Connexion avec le code enregistré.
   *
   * @static
   * @method connecter
   * @return {Promise<Object>} session {connecte, pseudo}
   */
  static connecter() {
    if (connexionOuaf) return connexionOuaf;
    connexionOuaf = OuafSuivi._connecter();
    // échec (code absent, refusé, accès) : la prochaine demande réessaie
    connexionOuaf.catch(() => (connexionOuaf = null));
    return connexionOuaf;
  }
  /**
   * @private
   * @static
   * @method _connecter
   */
  static _connecter() {
    return OuafSuivi.lireCode().then((code) => {
      if (!code) {
        let e = new Error("aucun mot de passe enregistré");
        e.name = "code";
        throw e;
      }
      return OuafSuivi.requete("POST", "/api/session", { mot_de_passe: code }).then((s) => {
        if (!s.connecte) {
          // redirigée (http vers https), la connexion part sans le mot de passe
          let e = redirectionOuaf
            ? new Error(OuafSuivi.texteRedirection(redirectionOuaf))
            : new Error("mot de passe refusé par le site de suivi");
          e.name = redirectionOuaf ? "site" : "refuse";
          throw e;
        }
        sessionOuaf = true;
        return s;
      });
    });
  }
  /**
   * @static
   * @method texteRedirection
   * @param {String} origine adresse depuis laquelle le site répond
   * @return {String}
   */
  static texteRedirection(origine) {
    return `le site de suivi répond depuis ${origine} : un chef doit écrire cette adresse sur la ligne « Site de suivi des convois » du sujet « Réglages de l'extension »`;
  }
  /**
   * Convois envoyés en cours, lus dans la page Convois.
   *
   * @static
   * @method convoisJeu
   * @return {Array} [{elt, id, vers, montant, arrivee (ms)}]
   */
  static convoisJeu() {
    let convois = CommerceFzzz.lignes()
      .get()
      .map((elt) => {
        let texte = CommerceFzzz.texte(elt),
          m = texte.match(
            /Vous allez livrer\s+([\d\s  ]+)\D+?et\s+([\d\s  ]+)\D+?à\s+(.+?)\s+dans\s+(.+?)(?:\s+-|$)/i,
          );
        if (!m) return null;
        let nombre = (t) => parseInt(String(t).replace(/\D/g, "")) || 0,
          vers = $(elt).find("a[href*='Pseudo=']").first().text().trim() || m[3].trim(),
          montant = nombre(m[1]) + nombre(m[2]),
          // compte à rebours écrit une fois par le jeu, à la production de la page
          arrivee = CommerceFzzz.ouverture() + Utils.timeToInt(m[4]) * 1000,
          annuler = OuafSuivi._lienAnnuler(elt);
        return {
          elt,
          // numéro du convoi dans le jeu (lien Annuler), noté dans le forum
          id: annuler ? parseInt(annuler) : null,
          vers,
          montant,
          arrivee,
        };
      })
      .filter(Boolean);
    OuafSuivi.numeroter(convois);
    return convois;
  }
  /**
   * Le lien Annuler d'un convoi peut disparaître avant son arrivée : son numéro,
   * retenu quand il était visible, lui est rendu (même destinataire, même
   * montant, même arrivée).
   *
   * @static
   * @method numeroter
   * @param {Array} convois voir convoisJeu
   */
  static numeroter(convois) {
    let maintenant = Horloge.maintenant(),
      retenus = Utils.lireStockage(CLE_OUAF_NUMEROS, {});
    for (let id in retenus) if (retenus[id].arrivee < maintenant) delete retenus[id];
    convois
      .filter((c) => c.id)
      .forEach(
        (c) =>
          (retenus[c.id] = { vers: c.vers.toLowerCase(), montant: c.montant, arrivee: c.arrivee }),
      );
    let liste = Object.keys(retenus).map((id) => ({ ...retenus[id], id: parseInt(id) })),
      pris = new Set(convois.map((c) => c.id).filter(Boolean));
    convois
      .filter((c) => !c.id)
      .forEach((c) => {
        let n = OuafSuivi.retrouver(liste, c, pris);
        if (n) pris.add((c.id = n.id));
      });
    try {
      localStorage.setItem(CLE_OUAF_NUMEROS, JSON.stringify(retenus));
    } catch (e) {}
  }
  /**
   * Convoi noté (forum ou ce navigateur) correspondant à un convoi de la page.
   *
   * @static
   * @method retrouver
   * @param {Array} notes [{id, vers, montant, arrivee (ms)}]
   * @param {Object} c {vers, montant, arrivee (ms)}
   * @param {Set<Number>} pris numéros déjà attribués, non réutilisés
   * @return {Object|undefined}
   */
  static retrouver(notes, c, pris) {
    return notes.find(
      (n) =>
        !pris.has(n.id) &&
        String(n.vers).toLowerCase() == c.vers.toLowerCase() &&
        n.montant == c.montant &&
        Math.abs(n.arrivee - c.arrivee) <= OUAF_ECART_ARRIVEE,
    );
  }
  /**
   * Temps de trajet (s) d'un convoi que j'envoie à un membre, à ma Vitesse
   * d'attaque, d'après ses coordonnées (cache de Alliance → Membres → Temps de
   * trajet) ; null si elles ou ma VA sont inconnues.
   *
   * @static
   * @method trajet
   */
  static trajet(pseudo) {
    let cache = Utils.lireStockage(`outiiil_carteAlliance_${Utils.serveur}_${Utils.alliance}`, {}),
      m = (cache.members || []).find((x) => x.pseudo == pseudo);
    return m ? monProfil.getTempsParcours2(m) : null;
  }
  /**
   * @private
   * @static
   */
  static _lienAnnuler(elt) {
    let lien = OuafSuivi.lienAnnuler(elt);
    return lien ? (lien.getAttribute("href") || "").match(/annuler=(\d+)/)[1] : null;
  }
  /**
   * Lien « Annuler » du jeu qui suit une ligne de convoi.
   *
   * @static
   * @method lienAnnuler
   * @param {Element} elt ligne du convoi (voir CommerceFzzz.lignes)
   * @return {Element|null}
   */
  static lienAnnuler(elt) {
    for (let n = elt.nextSibling; n && n.nodeName != "BR"; n = n.nextSibling)
      if (
        n.nodeName == "A" &&
        /annuler=\d+/.test(/** @type {Element} */ (n).getAttribute("href") || "")
      )
        return /** @type {Element} */ (n);
    return null;
  }
  /**
   * Répartition d'un convoi : part notée sur le convoi prévu (au plus ce
   * qu'il reste à livrer) et surplus noté en avance.
   *
   * @static
   * @method repartir
   * @return {Object} {ligne, convoi, avance}
   */
  static repartir(montant, lignes, vers) {
    let ligne = (lignes || []).find(
        (l) => String(l.vers || "").toLowerCase() == vers.toLowerCase(),
      ),
      reste = ligne ? Math.max(0, Number(ligne.demande || 0) - Number(ligne.envoye || 0)) : 0,
      convoi = Math.min(montant, Math.round(reste));
    return { ligne: ligne || null, convoi: convoi, avance: montant - convoi };
  }
  /**
   * Reste à livrer par destinataire (minuscules) d'après les lignes de
   * « Mes convois » : demandé − envoyé, jamais négatif, cumulé par joueur.
   *
   * @static
   * @method restants
   * @param {Array} lignes [{de, vers, demande, envoye}] (celles du joueur connecté)
   * @return {Map<string, number>}
   */
  static restants(lignes) {
    let restes = new Map();
    (lignes || []).forEach((l) => {
      if (!l || !l.vers) return;
      let cle = String(l.vers).toLowerCase(),
        reste = Math.max(0, (Number(l.demande) || 0) - (Number(l.envoye) || 0));
      restes.set(cle, (restes.get(cle) || 0) + reste);
    });
    return restes;
  }
  /**
   * « Mes convois » d'un joueur qui reçoit (le site n'a alors rien à lui faire
   * envoyer, `mode` « receptions ») : reste à recevoir de chaque expéditeur,
   * demande − envoyé, jamais négatif.
   *
   * @static
   * @method receptions
   * @param {Array} lignes champ `receptions` de /api/mes
   * @return {Map<string, number>} pseudo de l'expéditeur en minuscules → reste à recevoir
   */
  static receptions(lignes) {
    let restes = new Map();
    (lignes || []).forEach((l) => {
      if (!l || !l.de) return;
      let cle = String(l.de).toLowerCase(),
        reste = Math.max(0, (Number(l.demande) || 0) - (Number(l.envoye) || 0));
      restes.set(cle, (restes.get(cle) || 0) + reste);
    });
    return restes;
  }
  /**
   * Total de « Mes convois » tel que le site le donne (`totaux.restant`, tous
   * les membres) : ce qui reste à livrer, ou à recevoir en négatif ; sans ce
   * champ, la somme des lignes. Un joueur reçoit ou envoie, jamais les deux.
   *
   * @static
   * @method totalSite
   * @param {any} mes réponse de /api/mes
   * @return {number}
   */
  static totalSite(mes) {
    let recoit =
        mes.mode == "receptions" ||
        (!(mes.lignes || []).length && (mes.receptions || []).length > 0),
      t = mes.totaux && mes.totaux.restant != null ? Number(mes.totaux.restant) : NaN;
    if (!Number.isFinite(t)) {
      t = 0;
      (recoit ? OuafSuivi.receptions(mes.receptions) : OuafSuivi.restants(mes.lignes)).forEach(
        (r) => (t += r),
      );
    }
    return recoit && t ? -Math.abs(t) : t;
  }
  /**
   * Choix des destinataires de « Mes convois » : chaque ligne du site porte
   * `sans_reception`, la case « Je ne souhaite pas recevoir de convois » de
   * son destinataire. Un destinataire sans ligne n'y a pas de choix connu.
   * Ne sert plus qu'à défaut de la page Soldes (soldesSansReception).
   *
   * @static
   * @method sansReception
   * @param {Array} lignes lignes de « Mes convois » (site)
   * @return {Map<string, boolean>} pseudo en minuscules → ne veut pas de convois
   */
  static sansReception(lignes) {
    let choix = new Map();
    (lignes || []).forEach((l) => {
      if (!l || !l.vers || typeof l.sans_reception != "boolean") return;
      let cle = String(l.vers).toLowerCase();
      choix.set(cle, Boolean(choix.get(cle)) || l.sans_reception);
    });
    return choix;
  }
  /**
   * Choix de chaque membre d'après la page Soldes du site (/api/balance),
   * comme le site l'affiche (estSansReception de son app.js) : le
   * `sans_reception` booléen d'un membre, sinon sa présence dans
   * `refus_convois`. Lu dans les scripts de la page, enregistrés par le
   * mainteneur le 12/12/2026 ; la réponse elle-même n'a pas été vue.
   *
   * @static
   * @method soldesSansReception
   * @param {any} soldes réponse de /api/balance
   * @return {Map<string, boolean>} pseudo en minuscules → ne veut pas de convois
   */
  static soldesSansReception(soldes) {
    let choix = new Map(),
      refus = new Set(
        (Array.isArray(soldes && soldes.refus_convois) ? soldes.refus_convois : []).map((p) =>
          String(p).toLowerCase(),
        ),
      );
    (Array.isArray(soldes && soldes.membres) ? soldes.membres : []).forEach((m) => {
      if (!m || !m.pseudo) return;
      let cle = String(m.pseudo).toLowerCase();
      choix.set(cle, typeof m.sans_reception == "boolean" ? m.sans_reception : refus.has(cle));
    });
    refus.forEach((cle) => {
      if (cle && !choix.has(cle)) choix.set(cle, true);
    });
    return choix;
  }
  /**
   * @static
   * @method lireSoldes
   * @return {Promise<Map<string, boolean>>} voir soldesSansReception
   */
  static lireSoldes() {
    return OuafSuivi.connecter().then(() =>
      OuafSuivi.requete("GET", "/api/balance").then(OuafSuivi.soldesSansReception),
    );
  }
  /**
   * Demandes d'avance publiées sur le site (page Avances, « Demandes
   * d'avance ») : montant souhaité par joueur, pseudo en minuscules.
   *
   * @static
   * @method demandesAvance
   * @param {Array} [demandes] champ `demandes` de /api/avances
   * @return {Map<string, number>}
   */
  static demandesAvance(demandes) {
    let parJoueur = new Map();
    (Array.isArray(demandes) ? demandes : []).forEach((d) => {
      let montant = Number(d && d.montant);
      if (d && d.pseudo && montant > 0) parJoueur.set(String(d.pseudo).toLowerCase(), montant);
    });
    return parJoueur;
  }
  /**
   * Places libres en stock indiquées sur le site (page Avances, « Place en
   * stock », renseignées dans « Mon profil ») : montant par joueur, pseudo en
   * minuscules.
   *
   * @static
   * @method placesStock
   * @param {Array} [places] champ `places_stock` de /api/avances
   * @return {Map<string, number>}
   */
  static placesStock(places) {
    let parJoueur = new Map();
    (Array.isArray(places) ? places : []).forEach((d) => {
      let montant = Math.round(Number(d && d.place_stock));
      if (d && d.pseudo && montant > 0) parJoueur.set(String(d.pseudo).toLowerCase(), montant);
    });
    return parJoueur;
  }
  /**
   * Page Avances du site : les demandes d'avance de tous (demandesAvance), la
   * mienne (montant, 0 sans montant, null sans demande) et les places libres
   * en stock (placesStock).
   *
   * @static
   * @method avances
   * @param {any} av réponse de /api/avances (ou de /api/avances/demande)
   * @return {{demandes: Map<string, number>, maDemande: Number|null, places: Map<string, number>}}
   */
  static avances(av) {
    let m = av && av.ma_demande;
    return {
      demandes: OuafSuivi.demandesAvance(av && av.demandes),
      maDemande: m ? Number(m.montant) || 0 : null,
      places: OuafSuivi.placesStock(av && av.places_stock),
    };
  }
  /**
   * @static
   * @method lireAvances
   * @return {Promise<{demandes: Map<string, number>, maDemande: Number|null, places: Map<string, number>}>} voir avances
   */
  static lireAvances() {
    return OuafSuivi.connecter().then(() =>
      OuafSuivi.requete("GET", "/api/avances").then(OuafSuivi.avances),
    );
  }
  /**
   * Publie ou retire ma demande d'avance, comme « Publier ma demande » et
   * « Retirer ma demande » de la page Avances du site (même requête,
   * relevée par le mainteneur le 01/12/2026), puis vérifie que le site
   * l'a gardée : sa réponse est la page Avances.
   *
   * @static
   * @method demanderAvance
   * @param {Number|null} montant null : retirer la demande
   * @return {Promise<{demandes: Map<string, number>, maDemande: Number|null, places: Map<string, number>}>} rejetée si le site ne l'a pas gardée
   */
  static demanderAvance(montant) {
    let actif = montant != null;
    return OuafSuivi.connecter()
      .then(() =>
        OuafSuivi.requete("PUT", "/api/avances/demande", { actif, montant: actif ? montant : 0 }),
      )
      .then((/** @type {any} */ av) =>
        av && "ma_demande" in av ? av : OuafSuivi.requete("GET", "/api/avances"),
      )
      .then((/** @type {any} */ av) => {
        let lu = OuafSuivi.avances(av);
        if (actif ? lu.maDemande != montant : lu.maDemande != null)
          throw new Error(
            actif ? "le site n'a pas gardé la demande" : "le site n'a pas retiré la demande",
          );
        return lu;
      });
  }
  /**
   * Lecture de « Mes convois » sur le site : reste à livrer par destinataire,
   * reste à recevoir par expéditeur, total du site, membres connus du site et
   * destinataires qui ne veulent pas de convois.
   *
   * @static
   * @method mesConvois
   * @return {Promise<{restes: Map<string, number>, receptions: Map<string, number>, total: number, membres: Array<string>, sansReception: Map<string, boolean>}>}
   */
  static mesConvois() {
    return OuafSuivi.connecter().then(() =>
      OuafSuivi.requete("GET", "/api/mes").then((mes) => ({
        restes: OuafSuivi.restants(mes.lignes),
        receptions: OuafSuivi.receptions(mes.receptions),
        total: OuafSuivi.totalSite(mes),
        membres: mes.membres || [],
        sansReception: OuafSuivi.sansReception(mes.lignes),
      })),
    );
  }
  /**
   * Transmet des convois, l'un après l'autre et après les envois déjà en cours.
   *
   * @static
   * @method envoyer
   * @param {Array} convois voir convoisJeu
   * @param {Function} suivi (convoi, statut, detail) appelé pour chaque convoi
   * @return {Promise<Object>} {envoyes, introuvables, erreurs}
   */
  static envoyer(convois, suivi = () => {}) {
    let envoi = fileEnvoisOuaf.then(() => OuafSuivi._envoyer(convois, suivi));
    fileEnvoisOuaf = envoi.catch(() => {});
    return envoi;
  }
  /**
   * @private
   * @static
   */
  static _envoyer(convois, suivi) {
    let bilan = { envoyes: 0, introuvables: 0, erreurs: 0 };
    return OuafSuivi.connecter().then((session) =>
      OuafSuivi.requete("GET", "/api/mes").then((mes) => {
        let pseudo = mes.pseudo || session.pseudo,
          membres = mes.membres || [];
        return convois
          .reduce(
            (suite, c) =>
              suite.then(() => {
                let nom = membres.find((m) => m.toLowerCase() == c.vers.toLowerCase());
                if (!nom) {
                  bilan.introuvables++;
                  return suivi(c, "introuvable");
                }
                let r = OuafSuivi.repartir(c.montant, mes.lignes, nom),
                  etape = Promise.resolve();
                // part du convoi prévu : « Nouvel envoi » puis Enregistrer
                if (r.convoi > 0)
                  etape = etape
                    .then(() =>
                      OuafSuivi.requete("PUT", "/api/mes", {
                        lignes: [
                          {
                            de: pseudo,
                            vers: r.ligne.vers,
                            demande: r.ligne.demande,
                            ajout: r.convoi,
                          },
                        ],
                        creer_avance: false,
                      }),
                    )
                    .then((m) => (mes = { ...mes, ...m, pseudo, membres }));
                // surplus, ou convoi hors prévision : une avance de plus vers ce joueur
                if (r.avance > 0)
                  etape = etape
                    .then(() => OuafSuivi.requete("GET", "/api/avances"))
                    .then((av) =>
                      OuafSuivi.requete("PUT", "/api/avances", {
                        lignes: OuafSuivi.ajouterAvance(av.lignes, pseudo, nom, r.avance),
                      }),
                    );
                return etape.then(
                  () => {
                    c.prevu = r.convoi;
                    c.avance = r.avance;
                    bilan.envoyes++;
                    suivi(
                      c,
                      "envoye",
                      r.avance && r.convoi
                        ? `${numeral(r.convoi).format()} sur le convoi prévu, ${numeral(r.avance).format()} en avance`
                        : r.avance
                          ? "noté en avance (convoi non prévu ou déjà complet)"
                          : "noté sur le convoi prévu",
                    );
                  },
                  (e) => {
                    bilan.erreurs++;
                    suivi(c, "erreur", e.message);
                    // accès refusé : inutile de continuer
                    if (e.name == "permission") throw e;
                  },
                );
              }),
            Promise.resolve(),
          )
          .then(() => bilan);
      }),
    );
  }
  /**
   * Annulations à reporter, les plus anciennes abandonnées.
   *
   * @static
   * @method annulations
   * @return {Array} voir CLE_OUAF_ANNULES
   */
  static annulations() {
    let liste = Utils.lireStockage(CLE_OUAF_ANNULES, []);
    return Array.isArray(liste) ? liste : [];
  }
  /**
   * @static
   * @method enregistrerAnnulations
   * @param {Array} liste voir CLE_OUAF_ANNULES
   */
  static enregistrerAnnulations(liste) {
    try {
      if (liste.length) localStorage.setItem(CLE_OUAF_ANNULES, JSON.stringify(liste));
      else localStorage.removeItem(CLE_OUAF_ANNULES);
    } catch (e) {}
  }
  /**
   * Retire du site la part d'un convoi annulé, elle seule : sur le convoi
   * prévu, l'envoyé redescend de `prevu` (le site ne sait que le remettre à
   * zéro, comme son bouton « Annuler l'envoi » : le reste est noté de
   * nouveau) ; en avance, une seule ligne de ce montant vers ce joueur est
   * retirée, même s'il y en a d'identiques.
   *
   * Chaque étape faite est passée à `progres` avant la suivante, pour qu'un
   * nouvel essai après un échec reprenne là où il s'est arrêté : le reste à
   * noter après une remise à zéro n'est pas perdu, et une avance n'est pas
   * retirée deux fois.
   *
   * @static
   * @method retirer
   * @param {Object} a {vers, prevu, avance} et l'avancement d'un essai précédent
   * @param {Function} [progres] reçoit l'avancement à garder ({remise}, {prevuFait}…)
   * @return {Promise<Object>} {prevu, avance, manque: [textes]}
   */
  static retirer(a, progres = () => {}) {
    let retrait = fileEnvoisOuaf.then(() => OuafSuivi._retirer(a, progres));
    fileEnvoisOuaf = retrait.catch(() => {});
    return retrait;
  }
  /**
   * @private
   * @static
   */
  static _retirer(a, progres) {
    let bilan = { prevu: 0, avance: 0, manque: [] },
      meme = (x, y) => String(x || "").toLowerCase() == String(y || "").toLowerCase(),
      fait = (champs) => {
        Object.assign(a, champs);
        progres(champs);
      };
    return OuafSuivi.connecter().then((session) =>
      OuafSuivi.requete("GET", "/api/mes").then((mes) => {
        let pseudo = mes.pseudo || session.pseudo,
          /** @type {Promise<any>} */
          etape = Promise.resolve();
        if (a.prevuFait && a.remise) bilan.prevu = Math.min(a.remise.avant, a.prevu);
        if (a.avanceFait) bilan.avance = a.avance;
        if (a.prevu > 0 && !a.prevuFait) {
          let ligne = (mes.lignes || []).find((l) => meme(l.vers, a.vers));
          if (!ligne) bilan.manque.push(`convoi prévu vers ${a.vers} introuvable`);
          else {
            let envoye = Number(ligne.envoye) || 0,
              // remise à zéro déjà faite par un essai précédent : seul le reste est à noter
              remis = a.remise && envoye + 1 < a.remise.avant,
              reste = remis ? a.remise.reste : Math.max(0, Math.round(envoye - a.prevu));
            if (!remis) {
              if (envoye + 1 < a.prevu)
                bilan.manque.push(
                  `le site n'avait que ${numeral(envoye).format()} d'envoyé vers ${a.vers}`,
                );
              fait({ remise: { avant: envoye, reste } });
              etape = etape.then(() =>
                OuafSuivi.requete("PUT", "/api/mes", {
                  lignes: [{ de: pseudo, vers: ligne.vers, reprendre: true }],
                }),
              );
            }
            etape = etape
              .then(() =>
                reste > 0
                  ? OuafSuivi.requete("PUT", "/api/mes", {
                      lignes: [
                        { de: pseudo, vers: ligne.vers, demande: ligne.demande, ajout: reste },
                      ],
                      creer_avance: false,
                    })
                  : null,
              )
              .then(() => {
                fait({ prevuFait: true });
                bilan.prevu = Math.min(a.remise.avant, a.prevu);
              });
          }
        }
        if (a.avance > 0 && !a.avanceFait)
          etape = etape
            .then(() => OuafSuivi.requete("GET", "/api/avances"))
            .then((av) => {
              let lignes = (av.lignes || []).map((l) => ({
                  de: l.de,
                  vers: l.vers,
                  montant: Number(l.montant) || 0,
                })),
                pareilles = (l) =>
                  meme(l.de, pseudo) && meme(l.vers, a.vers) && Math.abs(l.montant - a.avance) <= 1,
                nombre = lignes.filter(pareilles).length;
              // retrait déjà fait par un essai précédent (réponse perdue) : pas un second
              if (a.avancesAvant != null && nombre < a.avancesAvant) {
                fait({ avanceFait: true });
                bilan.avance = a.avance;
                return;
              }
              if (!nombre) {
                bilan.manque.push(
                  `avance de ${numeral(a.avance).format()} vers ${a.vers} introuvable`,
                );
                return;
              }
              fait({ avancesAvant: nombre });
              lignes.splice(lignes.findIndex(pareilles), 1);
              return OuafSuivi.requete("PUT", "/api/avances", { lignes }).then(() => {
                fait({ avanceFait: true });
                bilan.avance = a.avance;
              });
            });
        return etape.then(() => bilan);
      }),
    );
  }

  /**
   * Ouvre la page de l'extension qui demande l'accès au site de suivi (le
   * navigateur ne le permet qu'au clic, depuis une page de l'extension).
   *
   * @static
   * @method demanderAcces
   */
  static demanderAcces() {
    let s = OuafSuivi.site();
    if (s)
      window.open(
        chrome.runtime.getURL("ouaf-autorisation.html") + "?site=" + encodeURIComponent(s.origine),
        "_blank",
      );
  }
}

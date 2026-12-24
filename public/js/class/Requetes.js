// @ts-check
/*
 * Requetes.js
 * File d'attente des requêtes de l'extension vers le jeu.
 **********************************************************************/

/**
 * Les serveurs récents (s5, derrière un proxy envoy) refusent une requête si
 * une autre est déjà en cours sur le compte : 503 « Une autre action est en
 * cours sur votre compte, réessayez dans un instant. » Le jeu, lui, n'en
 * envoie jamais deux à la fois, mais l'extension en lançait souvent plusieurs
 * en parallèle (actualisation de l'alliance, carte, radar, démarrage…) et la
 * plupart échouaient.
 *
 * On remplace donc $.ajax (que $.get et $.post appellent aussi) : les requêtes
 * vers le jeu partent une par une, et une requête refusée pour ce motif est
 * réessayée après un court délai. Les autres requêtes ne passent pas par la file.
 * L'objet renvoyé est une promesse jQuery, résolue avec les mêmes arguments que
 * $.ajax : les .then / .done / .fail / .always et Promise.all existants marchent
 * sans changement.
 */
/**
 * Requêtes qui exécutent une action du joueur (attaque, sonde, chasse,
 * déplacement d'armée, annulation) : elles passent devant les lectures
 * automatiques (forum, profils, Reine…). Après l'une d'elles, les lectures
 * attendent PAUSE_APRES_ACTION : les étapes suivantes d'un enchaînement
 * (flood, chasses espacées, replacement) passent sans attendre derrière elles.
 * Une lecture qui fait partie d'un tel enchaînement (relecture de la page Armée
 * pendant un replacement) le dit avec l'option `action: true` de $.ajax.
 */
const REQUETES_ACTION = [
  { url: /\/ennemie\.php\?(Attaquer|annuler)=/i },
  { url: /\/AcquerirTerrain\.php/i },
  { url: /\/Armee\.php\?(deplacement|Transferer|annuler)/i },
  { url: /\/Armee\.php/i, methode: "POST" },
  { url: /\/Ressources\.php\?annuler=/i },
];
const PAUSE_APRES_ACTION = 2500;
/**
 * Requêtes de fond (option `fond: true` de $.ajax) : l'export automatique des
 * chasses, la priorité la plus faible de toutes (règle du mainteneur). Elles ne
 * partent que quand aucune autre n'attend, et PAUSE_AVANT_FOND après la fin de
 * la dernière autre : la requête suivante d'un enchaînement (partage, lecture
 * d'une page), envoyée à la réponse de la précédente, passe avant elles.
 */
const PAUSE_AVANT_FOND = 1000;
/**
 * Refus 429 du jeu (« trop de requêtes »), vu pendant « Vérifier » sur la page
 * Convois (journal d'un joueur, 20/12/2026 : 63 conversations refusées en
 * 10 s). Une lecture refusée repart en tête de sa file après ces pauses (ms),
 * pendant lesquelles les autres lectures attendent aussi ; une action passe
 * toujours, mais n'est jamais renvoyée seule (règles du s5 : le clic du joueur
 * décide de l'envoi). Un en-tête Retry-After (en secondes) allonge la pause,
 * jusqu'à PAUSE_TROP_DE_REQUETES_MAX.
 */
const ESSAIS_TROP_DE_REQUETES = [5000, 15000, 30000];
const PAUSE_TROP_DE_REQUETES_MAX = 60000;
const SOURCE_TROP_DE_REQUETES = "Requêtes au jeu";
/**
 * Pause avant le nouvel essai d'une requête refusée en 429.
 *
 * @param {String|null} retryAfter en-tête de la réponse (une date HTTP n'est pas lue)
 * @param {Number} refus nombre de refus 429 de cette requête (1 au premier)
 * @return {Number} ms
 */
function pauseTropDeRequetes(retryAfter, refus) {
  let pauses = ESSAIS_TROP_DE_REQUETES,
    defaut = pauses[Math.min(Math.max(refus, 1), pauses.length) - 1],
    demandee = /^\s*\d+\s*$/.test(String(retryAfter || "")) ? Number(retryAfter) * 1000 : 0;
  return Math.min(PAUSE_TROP_DE_REQUETES_MAX, Math.max(defaut, demandee));
}
/**
 * Texte des notifications d'un refus 429 : nouvel essai prévu (`pause` en ms),
 * lecture abandonnée, ou action refusée et non renvoyée.
 *
 * @param {"essai"|"abandon"|"action"} cas
 * @param {Number} [pause]
 * @return {String}
 */
function texteTropDeRequetes(cas, pause = 0) {
  let debut = "Trop de requêtes envoyées au jeu";
  if (cas == "essai")
    return `${debut} : il en refuse pour l'instant. Une tentative est encore en cours, nouvel essai dans ${Math.ceil(pause / 1000)} s.`;
  if (cas == "abandon")
    return `${debut} : il refuse encore après ${ESSAIS_TROP_DE_REQUETES.length} nouveaux essais. Lecture abandonnée ; réessaie dans une minute.`;
  return `${debut} : il a refusé cette action, qui n'est pas renvoyée automatiquement. Réessaie dans un moment.`;
}
/**
 * Requêtes au jeu terminées depuis l'ouverture de la page, pour la mesure du
 * chargement des vues (Journal.mesurer) : nombre et durée de l'envoi à la
 * réponse (attente dans la file exclue), celles du forum à part, et lectures
 * évitées : faites il y a moins d'une minute (PartageChasses._enCache) ou
 * sujet inchangé (PartageChasses.sujetGarde).
 */
const COMPTE_REQUETES = { nombre: 0, duree: 0, forum: 0, dureeForum: 0, cache: 0 };
/**
 * Dernières requêtes au jeu de la page, pour le journal détaillé
 * (TraceRecolte) : adresse, file, instants (performance.now(), ms) de l'ajout,
 * de l'envoi et de la réponse, requêtes devant elle à l'ajout, statut.
 * Rien n'est gardé d'une page à l'autre.
 */
const REQUETES_GARDEES = 150;
/** @type {Array<{url: String, methode: String, appel: String, file: String, ajoutee: Number, devant: Number, envoyee: Number|null, finie: Number|null, essais: Number, statut: String|Number|null, taille: Number|null}>} */
const JOURNAL_REQUETES = [];

(function () {
  const ajaxOriginal = $.ajax,
    VERROU = "Une autre action est en cours sur votre compte",
    ESSAIS_MAX = 8,
    DELAI_ESSAI = 400, // ms, multiplié par le numéro de l'essai
    // sans délai max, une requête qui ne répond jamais bloquerait toute la file
    DELAI_MAX = 30000;
  let enCours = false,
    finAction = 0,
    // fin de la dernière requête qui n'est pas de fond
    finAutre = 0,
    // les lectures et le fond attendent jusque-là après un refus 429
    repriseLectures = 0,
    // notification d'un nouvel essai visible jusque-là ; dernière d'abandon
    essaiAffiche = 0,
    abandonAffiche = 0,
    attente = null,
    actions = [],
    lectures = [],
    fonds = [];

  let versLeJeu = (url) =>
    typeof url == "string" && (url.startsWith(location.origin) || url.startsWith("/"));

  let estAction = (requete) => {
    let d = requete.data,
      adresse = requete.url + (d ? "?" + (typeof d == "string" ? d : $.param(d)) : "");
    return REQUETES_ACTION.some(
      (r) =>
        r.url.test(adresse) &&
        (!r.methode || String(requete.method || requete.type || "GET").toUpperCase() == r.methode),
    );
  };

  // une requête à la fois : les actions d'abord, les lectures ensuite, les
  // requêtes de fond en dernier
  let suivante = () => {
    if (enCours) return;
    let envoi = actions.shift(),
      file = envoi ? "action" : "";
    if (!envoi && (lectures.length || fonds.length)) {
      let reste =
        Math.max(
          finAction + PAUSE_APRES_ACTION,
          repriseLectures,
          lectures.length ? 0 : finAutre + PAUSE_AVANT_FOND,
        ) - Date.now();
      if (reste > 0) {
        clearTimeout(attente);
        attente = setTimeout(suivante, reste);
        return;
      }
      file = lectures.length ? "lecture" : "fond";
      envoi = (lectures.length ? lectures : fonds).shift();
    }
    if (!envoi) return;
    enCours = true;
    envoi().then(() => {
      enCours = false;
      if (file != "fond") finAutre = Date.now();
      if (file == "action") finAction = finAutre;
      suivante();
    });
  };

  let notifier = (cas, pause) => {
    if (typeof $.toast != "function") return;
    // TOAST_WARNING et TOAST_ERROR sont déclarés plus loin (content.js)
    let essai = cas == "essai",
      modele = essai
        ? typeof TOAST_WARNING != "undefined" && TOAST_WARNING
        : typeof TOAST_ERROR != "undefined" && TOAST_ERROR;
    $.toast({
      ...(modele || {}),
      icon: essai ? "warning" : "error",
      text: texteTropDeRequetes(cas, pause),
      hideAfter: essai ? pause + 3000 : 8000,
    });
  };

  // un refus 429 : la pause des lectures, le journal et, sans en empiler, la
  // notification
  let refuseTropDeRequetes = (jqXHR, note, refus, cas) => {
    let entete =
        jqXHR && typeof jqXHR.getResponseHeader == "function"
          ? jqXHR.getResponseHeader("Retry-After")
          : null,
      pause = pauseTropDeRequetes(entete, refus),
      maintenant = Date.now();
    if (cas != "action") repriseLectures = Math.max(repriseLectures, maintenant + pause);
    if (cas == "essai" && maintenant >= essaiAffiche) {
      essaiAffiche = maintenant + pause + 3000;
      notifier(cas, pause);
    } else if (cas == "action" || (cas == "abandon" && maintenant - abandonAffiche > 60000)) {
      if (cas == "abandon") abandonAffiche = maintenant;
      notifier(cas, pause);
    }
    if (typeof Journal != "undefined")
      Journal.info(
        SOURCE_TROP_DE_REQUETES,
        cas == "essai"
          ? "refus 429 du jeu (trop de requêtes) : nouvel essai"
          : cas == "abandon"
            ? "refus 429 du jeu (trop de requêtes) : lecture abandonnée"
            : "refus 429 du jeu (trop de requêtes) : action non renvoyée",
        [
          `${note.methode} ${note.url}`,
          cas == "essai"
            ? `essai ${refus} sur ${ESSAIS_TROP_DE_REQUETES.length} dans ${Math.ceil(pause / 1000)} s`
            : "",
          `Retry-After : ${entete == null ? "absent" : entete}`,
          `réponse : ${String((jqXHR && jqXHR.responseText) || "")
            .replace(/<[^>]*>/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 200)}`,
        ]
          .filter(Boolean)
          .join(" · "),
      );
    return pause;
  };

  $.ajax = function (url, options) {
    if (typeof url == "object") {
      options = url;
      url = options.url;
    }
    options = { ...(options || {}), url };
    if (!versLeJeu(url)) return ajaxOriginal.call(this, options);
    // les callbacks sont appelés une seule fois, sur le résultat final, et pas à
    // chaque essai refusé
    let { success, error, complete, context, action, fond, ...requete } = options,
      differe = $.Deferred(),
      appeler = (f, args) => {
        if (f) [].concat(f).forEach((g) => g.apply(context || requete, args));
      };
    if (requete.timeout == null) requete.timeout = DELAI_MAX;
    let refus = 0,
      depart = 0,
      // du premier envoi au résultat final : ni l'attente d'avant, ni un refus
      // 429 suivi d'un nouvel essai ne comptent comme une requête de plus
      compter = () => {
        let duree = performance.now() - depart;
        note.finie = performance.now();
        COMPTE_REQUETES.nombre++;
        COMPTE_REQUETES.duree += duree;
        if (forum) {
          COMPTE_REQUETES.forum++;
          COMPTE_REQUETES.dureeForum += duree;
        }
      };
    let envoyer = (essai) =>
      new Promise((fin) => {
        note.essais = essai;
        ajaxOriginal(requete).then(
          (data, statut, jqXHR) => {
            note.statut = jqXHR ? jqXHR.status : statut;
            note.taille = typeof data == "string" ? data.length : null;
            appeler(success, [data, statut, jqXHR]);
            appeler(complete, [jqXHR, statut]);
            differe.resolve(data, statut, jqXHR);
            compter();
            fin();
          },
          (jqXHR, statut, erreur) => {
            let tropDeRequetes = jqXHR && jqXHR.status == 429;
            if (
              jqXHR.status == 503 &&
              String(jqXHR.responseText || "").indexOf(VERROU) != -1 &&
              essai < ESSAIS_MAX
            )
              setTimeout(() => envoyer(essai + 1).then(fin), DELAI_ESSAI * essai);
            else if (tropDeRequetes && !vraieAction && refus < ESSAIS_TROP_DE_REQUETES.length) {
              refus++;
              note.statut = 429;
              let pause = refuseTropDeRequetes(jqXHR, note, refus, "essai");
              // lecture d'un enchaînement (option action) : elle garde sa place,
              // l'enchaînement l'attend ; une autre lecture laisse passer les actions
              if (file == "action") setTimeout(() => envoyer(essai + 1).then(fin), pause);
              else {
                (file == "fond" ? fonds : lectures).unshift(() => envoyer(essai + 1));
                fin();
              }
            } else {
              if (tropDeRequetes)
                refuseTropDeRequetes(jqXHR, note, refus + 1, vraieAction ? "action" : "abandon");
              note.statut = (jqXHR && jqXHR.status) || statut || "échec";
              appeler(error, [jqXHR, statut, erreur]);
              appeler(complete, [jqXHR, statut]);
              differe.reject(jqXHR, statut, erreur);
              compter();
              fin();
            }
          },
        );
      });
    let forum = /\/alliance\.php\?forum_menu/i.test(String(url)),
      vraieAction = estAction(requete),
      file = action || vraieAction ? "action" : fond ? "fond" : "lecture",
      note = {
        url: String(url).replace(location.origin, ""),
        methode: String(requete.method || requete.type || "GET").toUpperCase(),
        // fonction xajax du forum (callGetTopic…), sans ses arguments
        appel:
          (/xajax=(\w+)/.exec(typeof requete.data == "string" ? requete.data : "") ||
            (requete.data && typeof requete.data == "object" && requete.data.xajax
              ? [null, String(requete.data.xajax)]
              : []))[1] || "",
        file,
        ajoutee: performance.now(),
        devant: actions.length + lectures.length + fonds.length + (enCours ? 1 : 0),
        envoyee: /** @type {Number|null} */ (null),
        finie: /** @type {Number|null} */ (null),
        essais: 0,
        statut: /** @type {String|Number|null} */ (null),
        taille: /** @type {Number|null} */ (null),
      },
      tache = () => {
        depart = performance.now();
        note.envoyee = depart;
        return envoyer(1);
      };
    JOURNAL_REQUETES.push(note);
    if (JOURNAL_REQUETES.length > REQUETES_GARDEES) JOURNAL_REQUETES.shift();
    (file == "action" ? actions : file == "fond" ? fonds : lectures).push(tache);
    suivante();
    return differe.promise();
  };
})();

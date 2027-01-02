// @ts-check
/*
 * Journal.js
 * Fzzz
 **********************************************************************/

// entrées gardées dans ce navigateur, toutes pages confondues
const JOURNAL_MAX = 200;
const CLE_JOURNAL = "fzzz_journal";
const JOURNAL_MESSAGE_MAX = 400;
const JOURNAL_DETAIL_MAX = 1200;
// même entrée revenue dans ce délai (ms) : comptée au lieu d'être recopiée
const JOURNAL_REPETITION = 60000;
const NIVEAUX_JOURNAL = { erreur: "ERREUR", alerte: "ALERTE", succes: "OK", info: "INFO" };
// en-têtes génériques des notifications (TOAST_*) : la source devient « Notification »
const TITRES_NOTIFICATION = ["Erreur", "Succès", "Attention", "Information"];
// installé au début de chaque page (content.js), pour tous les joueurs : avant, les notes sont ignorées
let journalInstalle = false;
// jour du dernier relevé du haut de page (Journal.noterHautDePage)
const CLE_RELEVE_HAUT_PAGE = "fzzz_releveHautPage";

/**
 * Journal de l'extension : ce qu'elle fait et ses erreurs, à copier pour les
 * signaler (Préférences → Général pour tous ; boîte « Journal » sous
 * l'encadré « Extension OUAF » pour la ligne « Journal » des réglages). Rempli par
 * les notifications affichées, les erreurs écrites dans la console par
 * l'extension, les erreurs JavaScript non rattrapées et les étapes notées par
 * les modules. Adresses de script Google et codes masqués : le texte copié
 * peut être envoyé tel quel.
 *
 * @class Journal
 */
class Journal {
  /**
   * @static
   * @method noter
   * @param {String} niveau "erreur", "alerte", "succes" ou "info"
   * @param {String} source module concerné (« Export Google Sheet »…)
   * @param {any} message
   * @param {any} [detail] texte, erreur ou objet
   */
  static noter(niveau, source, message, detail = "") {
    if (!journalInstalle) return;
    try {
      let entree = {
          t: Journal._maintenant(),
          n: NIVEAUX_JOURNAL[niveau] ? niveau : "info",
          s: Journal._court(String(source || ""), 60),
          m: Journal._court(Journal.masquer(Journal.texteDe(message)), JOURNAL_MESSAGE_MAX),
          d: Journal._court(Journal.masquer(Journal.texteDe(detail)), JOURNAL_DETAIL_MAX),
          p: location.pathname.replace(/^\//, ""),
          v: Journal._version(),
          x: 1,
        },
        entrees = Journal.entrees(),
        derniere = entrees[0];
      if (
        derniere &&
        derniere.n == entree.n &&
        derniere.s == entree.s &&
        derniere.m == entree.m &&
        entree.t - derniere.t < JOURNAL_REPETITION
      ) {
        derniere.x = (derniere.x || 1) + 1;
        derniere.t = entree.t;
        if (entree.d) derniere.d = entree.d;
      } else entrees.unshift(entree);
      // trop d'entrées : les plus anciennes partent, les erreurs en dernier
      while (entrees.length > JOURNAL_MAX) {
        let k = entrees.length - 1;
        while (k > 0 && entrees[k].n == "erreur") k--;
        entrees.splice(entrees[k].n == "erreur" ? entrees.length - 1 : k, 1);
      }
      Journal._garder(entrees);
      document.dispatchEvent(new CustomEvent("fzzz_journal"));
    } catch (e) {}
  }
  /**
   * @static
   * @method erreur
   * @param {String} source
   * @param {any} message
   * @param {any} [detail]
   */
  static erreur(source, message, detail) {
    Journal.noter("erreur", source, message, detail);
  }
  /**
   * Relevé du haut de page, une fois par jour et par navigateur : les
   * éléments placés avant le menu du jeu, avec leur taille, pour identifier la
   * bande vide au-dessus du menu sur téléphone (bandeau de pub bloqué, d'après
   * le mainteneur, 21/11/2026 ; son code HTML n'est pas connu). Rien n'est lu
   * ni envoyé au jeu ; le joueur copie son journal.
   *
   * @static
   * @method noterHautDePage
   */
  static noterHautDePage() {
    let jour = Horloge.serveur().format("YYYY-MM-DD"),
      menu = document.getElementById("menu");
    try {
      if (!menu || localStorage.getItem(CLE_RELEVE_HAUT_PAGE) == jour) return;
      localStorage.setItem(CLE_RELEVE_HAUT_PAGE, jour);
    } catch (e) {
      return;
    }
    let decrire = (/** @type {Element} */ e) => {
        let r = e.getBoundingClientRect(),
          cadres = [...e.querySelectorAll("iframe")].map((f) => {
            try {
              return new URL(f.getAttribute("src") || "", location.href).host || "(vide)";
            } catch (x) {
              return "?";
            }
          });
        return `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}${e.classList.length ? "." + [...e.classList].join(".") : ""} ${Math.round(r.width)}×${Math.round(r.height)} à ${Math.round(r.top + scrollY)} px, texte ${(e.textContent || "").trim().length} car.${cadres.length ? ", iframes " + cadres.join(" ") : ""}`;
      },
      avant = [...document.body.querySelectorAll("*")].filter((e) => {
        if (/^(SCRIPT|STYLE|LINK|META|NOSCRIPT|BR)$/.test(e.tagName)) return false;
        if (!(menu.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_PRECEDING)) return false;
        if (e.closest("#menuBoite, #gauche, [id^='o_'], [class^='o_']")) return false;
        let r = e.getBoundingClientRect();
        return r.height >= 8 && r.width >= 50;
      });
    Journal.info(
      "Haut de page",
      `${avant.length} élément(s) avant le menu, menu à ${Math.round(menu.getBoundingClientRect().top + scrollY)} px, fenêtre ${innerWidth} px, ${Utils.comptePlus ? "Compte+" : "sans Compte+"}`,
      avant.slice(0, 15).map(decrire).join("\n"),
    );
  }
  /**
   * @static
   * @method info
   * @param {String} source
   * @param {any} message
   * @param {any} [detail]
   */
  static info(source, message, detail) {
    Journal.noter("info", source, message, detail);
  }
  /**
   * Mesure du chargement d'une vue, notée au journal par `fin` : durée,
   * requêtes au jeu terminées entre-temps (celles d'autres modules de la page
   * comprises), dont celles du forum, et lectures évitées (sujet inchangé ou
   * lu il y a moins d'une minute). Sert à comparer les façons de lire les
   * partages dans le forum.
   *
   * @static
   * @method mesurer
   * @param {String} vue
   * @return {{fin: () => void}} `fin` ne note qu'une fois
   */
  static mesurer(vue) {
    let compte = () => (typeof COMPTE_REQUETES == "undefined" ? null : { ...COMPTE_REQUETES }),
      avant = compte(),
      depart = performance.now(),
      notee = false;
    return {
      fin: () => {
        if (notee) return;
        notee = true;
        let apres = compte(),
          s = (/** @type {Number} */ ms) => `${numeral(ms / 1000).format("0,0.0")} s`,
          n = (
            /** @type {Number} */ x,
            /** @type {String} */ un,
            /** @type {String} */ plusieurs,
          ) => `${numeral(x).format()} ${x > 1 ? plusieurs : un}`,
          texte = `${vue} : ${s(performance.now() - depart)}`;
        if (avant && apres) {
          let forum = apres.forum - avant.forum,
            dureeForum = apres.dureeForum - avant.dureeForum;
          texte +=
            ` ; ${n(apres.nombre - avant.nombre, "requête", "requêtes")} au jeu (${s(apres.duree - avant.duree)})` +
            `, dont ${numeral(forum).format()} au forum (${s(dureeForum)}` +
            (forum
              ? `, ${numeral(dureeForum / forum / 1000).format("0,0.00")} s chacune en moyenne`
              : "") +
            `) ; ${n(apres.cache - avant.cache, "lecture évitée", "lectures évitées")} (sujet inchangé ou lu il y a moins d'une minute)`;
        }
        Journal.info("Mesure", texte);
      },
    };
  }
  /**
   * Entrées, de la plus récente à la plus ancienne.
   *
   * @static
   * @method entrees
   * @return {Array<{t: Number, n: String, s: String, m: String, d: String, p: String, v: String, x: Number}>}
   */
  static entrees() {
    try {
      let liste = JSON.parse(localStorage.getItem(CLE_JOURNAL) || "[]");
      return Array.isArray(liste) ? liste : [];
    } catch (e) {
      return [];
    }
  }
  /**
   * @static
   * @method vider
   */
  static vider() {
    try {
      localStorage.removeItem(CLE_JOURNAL);
    } catch (e) {}
    document.dispatchEvent(new CustomEvent("fzzz_journal"));
  }
  /**
   * Adresse de script Google (elle permet d'écrire dans le fichier), son
   * identifiant, et paramètres d'adresse qui portent un code ou un jeton.
   *
   * @static
   * @method masquer
   * @param {String} texte
   * @return {String}
   */
  static masquer(texte) {
    return String(texte == null ? "" : texte)
      .replace(
        /https?:\/\/script\.google(?:usercontent)?\.com\/[^\s"'<>]*/gi,
        "[adresse du script masquée]",
      )
      .replace(/AKfyc[\w-]{10,}/g, "[identifiant masqué]")
      .replace(
        /([?&;](?:code|mdp|motdepasse|password|pass|token|jeton|t|cle|key)=)[^&\s"'<>]+/gi,
        "$1…",
      )
      .replace(/(\b\w*_mdp=)[^&;\s"'<>]+/gi, "$1…")
      .replace(/(\bBearer\s+)[^\s"'<>,;]+/gi, "$1…")
      .replace(
        /("(?:mot_de_passe|code|password|token|jeton|cookie|autorisation|authorization|access_token|refresh_token|apikey)"\s*:\s*)"[^"]*"/gi,
        '$1"…"',
      );
  }
  /**
   * Texte lisible d'un message ou d'un détail : erreur (nom, message, début
   * de la pile), réponse de requête jQuery, objet (JSON) ou texte.
   *
   * @static
   * @method texteDe
   * @param {any} valeur
   * @return {String}
   */
  static texteDe(valeur) {
    if (valeur == null) return "";
    if (valeur instanceof Error || (valeur && typeof valeur.stack == "string")) {
      let pile = String(valeur.stack || "")
        .split("\n")
        .filter((l) => l.trim() && !l.includes(valeur.message))
        .slice(0, 4)
        .join("\n");
      return `${valeur.name || "Error"}: ${valeur.message}${pile ? "\n" + pile : ""}`;
    }
    if (typeof valeur == "object" && "status" in valeur && "statusText" in valeur)
      return `requête HTTP ${valeur.status} ${valeur.statusText || ""}`.trim();
    if (typeof valeur == "object") {
      try {
        return JSON.stringify(valeur);
      } catch (e) {
        return String(valeur);
      }
    }
    return String(valeur);
  }
  /**
   * Texte à copier : versions, navigateur, page, puis les entrées.
   *
   * @static
   * @method texte
   * @return {String}
   */
  static texte() {
    let date = (/** @type {Number} */ t) => moment(t).format("DD/MM/YYYY HH:mm:ss"),
      entrees = Journal.entrees(),
      lignes = [
        `Journal ${Journal._nom()} v${Journal._version()}, copié le ${date(Journal._maintenant())} (heure du jeu)`,
        `Gestionnaire : ${Journal._gestionnaire()} | Navigateur : ${navigator.userAgent}`,
        `Page : ${location.origin}${location.pathname}`,
        `${entrees.length} entrée(s), de la plus récente à la plus ancienne :`,
      ];
    entrees.forEach((e) => {
      lignes.push(
        "",
        `${date(e.t)} [${NIVEAUX_JOURNAL[e.n] || e.n}] ${e.s} (${e.p || "?"}, v${e.v || "?"})${e.x > 1 ? ` ×${e.x}` : ""}`,
        `  ${e.m}`,
      );
      if (e.d) lignes.push(`  Détail : ${e.d.replace(/\n/g, "\n    ")}`);
    });
    return Journal.masquer(lignes.join("\n"));
  }
  /**
   * Copie le texte complet : presse-papiers, sinon copie de la sélection
   * (page en http, où le presse-papiers n'existe pas) ; à défaut, le texte est
   * montré sélectionné après `$apres` pour une copie à la main.
   *
   * @static
   * @method copier
   * @param {any} $apres élément jQuery après lequel montrer le texte à copier à la main
   * @param {function(String): void} etat écrit où en est la copie
   * @param {String|null} [autre] texte à copier au lieu du journal (journal détaillé)
   * @param {String} [copie] message une fois cet autre texte copié
   * @return {Promise<void>}
   */
  static copier($apres, etat, autre = null, copie = "") {
    let texte = autre == null ? Journal.texte() : autre,
      n = Journal.entrees().length,
      fait = () => {
        $apres.next(".o_journalCopie").remove();
        etat(
          autre == null
            ? `Journal copié (${n} entrée${n > 1 ? "s" : ""}) : colle-le dans ton message.`
            : copie,
        );
      },
      parSelection = () => (Journal._copierParSelection(texte) ? fait() : manuelle()),
      manuelle = () => {
        let $zone = $apres.next(".o_journalCopie");
        if (!$zone.length)
          $zone = $("<textarea class='o_journalCopie' readonly></textarea>").insertAfter($apres);
        $zone.val(texte).trigger("focus").trigger("select");
        etat("Texte sélectionné : copie-le (Ctrl+C, ou appui long puis « Copier »).");
      };
    if (!navigator.clipboard || !navigator.clipboard.writeText)
      return Promise.resolve(parSelection());
    return navigator.clipboard.writeText(texte).then(fait, parSelection);
  }
  /**
   * Copie par une zone de texte invisible sélectionnée (execCommand) ; lecture
   * seule retirée le temps de la sélection, comme clipboard.js le fait pour Safari iOS.
   *
   * @private
   * @static
   * @param {String} texte
   * @return {Boolean} copié
   */
  static _copierParSelection(texte) {
    let zone = document.createElement("textarea"),
      copie = false;
    zone.value = texte;
    zone.setAttribute("readonly", "");
    zone.style.cssText =
      "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:12pt;";
    document.body.appendChild(zone);
    try {
      zone.removeAttribute("readonly");
      zone.select();
      zone.setSelectionRange(0, texte.length);
      zone.setAttribute("readonly", "");
      copie = document.execCommand("copy") === true;
    } catch (e) {}
    zone.remove();
    return copie;
  }
  /**
   * Le joueur de la page a-t-il la boîte « Journal » ? Les joueurs de la ligne
   * « Journal » du sujet des réglages de l'alliance, d'après sa dernière
   * lecture ; casse ignorée.
   *
   * @static
   * @method pourCeJoueur
   * @param {String} [pseudo] celui de la page par défaut
   * @return {Boolean}
   */
  static pourCeJoueur(pseudo = $("#pseudo").text()) {
    let p = String(pseudo || "")
      .trim()
      .toLowerCase();
    return !!p && ReglagesAlliance.contient("journal", p);
  }
  /**
   * Active le journal et y note les notifications affichées, les erreurs
   * écrites dans la console et les erreurs JavaScript non rattrapées. Une
   * seule fois par page.
   *
   * @static
   * @method installer
   */
  static installer() {
    if (journalInstalle) return;
    journalInstalle = true;
    let toast = $.toast;
    if (typeof toast == "function") {
      let notifier = function (/** @type {any} */ options) {
        Journal.depuisNotification(options);
        return toast.apply(this, arguments);
      };
      // $.toast.options : réglages lus par le module des notifications
      $.toast = Object.assign(notifier, toast);
    }
    ["error", "warn"].forEach((methode) => {
      let ecrire = console[methode];
      console[methode] = function (/** @type {Array} */ ...args) {
        let [premier, ...reste] = args;
        Journal.noter(
          methode == "error" ? "erreur" : "alerte",
          "Console",
          typeof premier == "string" ? premier : Journal.texteDe(premier),
          reste.map(Journal.texteDe).join("\n"),
        );
        return ecrire.apply(console, args);
      };
    });
    window.addEventListener("error", (e) => {
      let fichier = String(e.filename || ""),
        duJeu = /fourmizzz\.fr|googleapis/.test(fichier);
      // une erreur du jeu n'est pas à corriger dans l'extension : en « info »,
      // elle n'envoie pas le journal du jour (EnvoiJournal)
      Journal.noter(
        duJeu ? "info" : "erreur",
        duJeu ? "JavaScript du jeu" : "JavaScript",
        e.message || "erreur",
        [
          fichier && `${fichier.replace(/^.*\//, "")}${e.lineno ? ":" + e.lineno : ""}`,
          e.error ? Journal.texteDe(e.error) : "",
        ]
          .filter(Boolean)
          .join("\n"),
      );
    });
    window.addEventListener("unhandledrejection", (e) =>
      Journal.noter(
        "erreur",
        "JavaScript",
        "promesse rejetée sans traitement",
        Journal.texteDe(e.reason),
      ),
    );
  }
  /**
   * @static
   * @method depuisNotification
   * @param {any} options celles de $.toast (ou son texte)
   */
  static depuisNotification(options) {
    let o = typeof options == "string" ? { text: options } : options || {},
      niveau = { error: "erreur", warning: "alerte", success: "succes" }[o.icon] || "info",
      titre = Journal._texteHtml(o.heading),
      texte = Journal._texteHtml(Array.isArray(o.text) ? o.text.join(" ; ") : o.text);
    if (texte)
      Journal.noter(
        niveau,
        titre && !TITRES_NOTIFICATION.includes(titre) ? titre : "Notification",
        texte,
      );
  }
  /**
   * @private
   * @static
   * @param {any} html
   * @return {String}
   */
  static _texteHtml(html) {
    if (!html) return "";
    // DOMParser : rien n'est exécuté
    let doc = new DOMParser().parseFromString(String(html), "text/html");
    // un blanc après chaque élément : « <b>v1.87.0</b><ul><li>Nouvelle… » ne colle pas
    doc.body.querySelectorAll("*").forEach((e) => e.append(" "));
    return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
  }
  /**
   * @private
   * @static
   * @param {String} texte
   * @param {Number} max
   * @return {String}
   */
  static _court(texte, max) {
    return texte.length > max ? texte.slice(0, max - 1) + "…" : texte;
  }
  /**
   * @private
   * @static
   * @param {Array} entrees
   */
  static _garder(entrees) {
    try {
      localStorage.setItem(CLE_JOURNAL, JSON.stringify(entrees));
    } catch (e) {
      // stockage plein : les plus récentes seulement
      try {
        localStorage.setItem(CLE_JOURNAL, JSON.stringify(entrees.slice(0, 20)));
      } catch (e2) {}
    }
  }
  /**
   * Heure du serveur ; celle du PC si l'horloge n'est pas encore chargée
   * (erreur pendant le chargement des scripts).
   *
   * @static
   * @return {Number}
   */
  static _maintenant() {
    try {
      return Horloge.maintenant();
    } catch (e) {
      return Date.now();
    }
  }
  /**
   * @static
   * @return {String}
   */
  static _version() {
    try {
      return VERSION;
    } catch (e) {
      return "";
    }
  }
  /**
   * @static
   * @return {String}
   */
  static _nom() {
    try {
      return NOM_EXTENSION;
    } catch (e) {
      return "Extension OUAF";
    }
  }
  /**
   * Gestionnaire de scripts et navigateur, pour savoir d'où vient un journal envoyé.
   *
   * @static
   * @method appareil
   * @return {String}
   */
  static appareil() {
    return `${Journal._gestionnaire()} | ${navigator.userAgent}`;
  }
  /**
   * @static
   * @return {String}
   */
  static _gestionnaire() {
    try {
      return `${GM_info.scriptHandler || "gestionnaire de scripts"} ${GM_info.version || ""}`.trim();
    } catch (e) {
      return "extension du navigateur";
    }
  }
}

const CLE_TRACES_RECOLTE = "fzzz_tracesRecolte";
const TRACES_RECOLTE_MAX = 10;
const TRACE_ETAPES_MAX = 80;
const TRACE_REQUETES_MAX = 80;

/**
 * Journal détaillé des clics sur un montant du Récapitulatif (demande du
 * mainteneur, 08/12/2026 : analyser le calcul d'avant la récolte) : étapes
 * datées depuis le clic, requêtes au jeu de la page pendant le calcul (attente
 * dans la file, réseau), blocage et lancement du convoi. Gardé dans ce
 * navigateur, pour ce serveur (TRACES_RECOLTE_MAX clics), exporté par
 * Préférences → Général. Pas d'armée : nombres d'ouvrières et de cm² seulement.
 *
 * @class TraceRecolte
 */
class TraceRecolte {
  /**
   * @static
   * @method debut
   * @param {Object} contexte ce que le clic sait déjà (montant, trajet, option, ouvrières…)
   * @return {any} la trace, à passer à noter et terminer
   */
  static debut(contexte) {
    let debut = performance.now(),
      trace = {
        id: `${Math.round(debut)}-${Math.random().toString(36).slice(2, 6)}`,
        heure: Journal._maintenant(),
        debut,
        page: Math.round(debut),
        contexte,
        etapes: [],
        requetes: [],
        fin: null,
      };
    TraceRecolte._ouvertes.add(trace);
    if (!TraceRecolte._suivi) {
      TraceRecolte._suivi = true;
      window.addEventListener("pagehide", () =>
        TraceRecolte._ouvertes.forEach((t) =>
          TraceRecolte.noter(t, "page quittée avant la fin du calcul"),
        ),
      );
    }
    TraceRecolte.noter(trace, "clic sur un montant", contexte);
    return trace;
  }
  /**
   * @static
   * @method noter
   * @param {any} trace celle de debut (rien si null)
   * @param {String} etape
   * @param {any} [detail]
   */
  static noter(trace, etape, detail) {
    if (!trace) return;
    if (trace.etapes.length < TRACE_ETAPES_MAX)
      trace.etapes.push({
        ms: Math.round(performance.now() - trace.debut),
        e: etape,
        ...(detail == null ? {} : { d: detail }),
      });
    TraceRecolte._garder(trace);
  }
  /**
   * Fin du calcul : les requêtes de la trace sont celles de la page entre le
   * clic et maintenant ; les étapes notées ensuite (lancement) n'en ajoutent plus.
   *
   * @static
   * @method terminer
   * @param {any} trace
   * @param {String} etape
   * @param {any} [detail]
   */
  static terminer(trace, etape, detail) {
    if (!trace || trace.fin != null) return;
    TraceRecolte._requetes(trace);
    trace.fin = Math.round(performance.now() - trace.debut);
    TraceRecolte._ouvertes.delete(trace);
    TraceRecolte.noter(trace, etape, detail);
  }
  /**
   * @private
   * @static
   * @param {any} trace
   */
  static _requetes(trace) {
    if (trace.fin != null || typeof JOURNAL_REQUETES == "undefined") return;
    let rel = (/** @type {Number|null} */ t) => (t == null ? null : Math.round(t - trace.debut));
    trace.requetes = JOURNAL_REQUETES.filter((r) => r.finie == null || r.finie >= trace.debut)
      .slice(-TRACE_REQUETES_MAX)
      .map((r) => ({
        u: Journal.masquer(r.url),
        m: r.methode,
        a: r.appel,
        f: r.file,
        aj: rel(r.ajoutee),
        dv: r.devant,
        env: rel(r.envoyee),
        fin: rel(r.finie),
        e: r.essais,
        s: r.statut,
        o: r.taille,
      }));
  }
  /**
   * @private
   * @static
   * @param {any} trace
   */
  static _garder(trace) {
    TraceRecolte._requetes(trace);
    // gardée à sa place : l'ordre reste celui des clics
    let liste = TraceRecolte.liste(),
      i = liste.findIndex((t) => t.id == trace.id);
    if (i >= 0) liste[i] = trace;
    else liste.unshift(trace);
    try {
      localStorage.setItem(CLE_TRACES_RECOLTE, JSON.stringify(liste.slice(0, TRACES_RECOLTE_MAX)));
    } catch (e) {}
  }
  /**
   * Traces gardées, de la plus récente à la plus ancienne.
   *
   * @static
   * @method liste
   * @return {Array<any>}
   */
  static liste() {
    try {
      let l = JSON.parse(localStorage.getItem(CLE_TRACES_RECOLTE) || "[]");
      return Array.isArray(l) ? l : [];
    } catch (e) {
      return [];
    }
  }
  /**
   * Texte du journal détaillé : les calculs d'avant la récolte, puis le
   * journal de débug.
   *
   * @static
   * @method texte
   * @return {String}
   */
  static texte() {
    let s = (/** @type {Number|null} */ ms) =>
        ms == null ? "—" : `${numeral(ms / 1000).format("0,0.000")} s`,
      signe = (/** @type {Number|null} */ ms) => (ms == null ? "—" : `+${s(ms)}`),
      date = (/** @type {Number} */ t) => moment(t).format("DD/MM/YYYY HH:mm:ss"),
      traces = TraceRecolte.liste(),
      lignes = [
        `Journal détaillé ${Journal._nom()} v${Journal._version()}, exporté le ${date(Journal._maintenant())} (heure du jeu)`,
        `Gestionnaire : ${Journal._gestionnaire()} | Navigateur : ${navigator.userAgent}`,
        `Page : ${location.origin}${location.pathname}`,
        "",
        `=== Clics sur un montant du Récapitulatif (calcul « Convoi avant la récolte ») : ${traces.length}, du plus récent au plus ancien ===`,
        "Instants comptés depuis le clic. Requêtes : toutes celles de la page au jeu pendant le calcul, une à la fois (file : action, puis lecture, puis fond) ; attente = de l'ajout dans la file à l'envoi, réseau = de l'envoi à la réponse.",
      ];
    traces.forEach((t) => {
      let reqs = t.requetes || [],
        attente = reqs.reduce(
          (/** @type {Number} */ x, /** @type {any} */ r) => x + (r.env != null ? r.env - r.aj : 0),
          0,
        ),
        reseau = reqs.reduce(
          (/** @type {Number} */ x, /** @type {any} */ r) =>
            x + (r.env != null && r.fin != null ? r.fin - r.env : 0),
          0,
        );
      lignes.push(
        "",
        `--- Clic du ${date(t.heure)} · page ouverte depuis ${s(t.page)} ---`,
        `Calcul : ${t.fin == null ? "pas terminé (page quittée, ou encore en cours)" : s(t.fin)} · ${reqs.length} requête(s) au jeu : attente cumulée ${s(attente)}, réseau cumulé ${s(reseau)}`,
        "Étapes :",
      );
      (t.etapes || []).forEach((/** @type {any} */ e) =>
        lignes.push(
          `  ${signe(e.ms).padEnd(11)} ${e.e}${e.d == null ? "" : " : " + Journal.texteDe(e.d)}`,
        ),
      );
      if (reqs.length) lignes.push("Requêtes au jeu :");
      reqs.forEach((/** @type {any} */ r, /** @type {Number} */ i) =>
        lignes.push(
          `  ${i + 1}. ${r.m} ${r.u}${r.a ? ` (${r.a})` : ""} [${r.f}] : ajoutée ${signe(r.aj)} (${r.dv} devant), envoyée ${signe(r.env)}, réponse ${signe(r.fin)} · attente ${r.env == null ? "—" : s(r.env - r.aj)} · réseau ${r.env == null || r.fin == null ? "—" : s(r.fin - r.env)} · ${r.s == null ? "sans réponse" : r.s}${r.e > 1 ? ` · ${r.e} essais` : ""}${r.o != null ? ` · ${numeral(r.o / 1024).format("0,0")} Ko` : ""}`,
        ),
      );
    });
    lignes.push("", "=== Journal de débug ===", "", Journal.texte());
    return Journal.masquer(lignes.join("\n"));
  }
}
/** @type {Set<any>} calculs pas encore terminés (page quittée pendant le calcul) */
TraceRecolte._ouvertes = new Set();
TraceRecolte._suivi = false;

const CLE_ACCES_SITES = "fzzz_accesSites";

/**
 * Le Google Sheet de l'alliance et le site de suivi des convois échouent tous
 * deux sans réponse dans le gestionnaire de scripts : souvent son « Accès aux
 * sites » limité au jeu dans Chrome (journal d'un joueur, 17/12/2026), parfois un
 * antivirus ou un réseau filtré, qui donnent le même échec. Le joueur en est
 * prévenu une fois par jour du serveur, comme d'une piste.
 *
 * @class AccesSites
 */
class AccesSites {
  /**
   * Résultat d'une requête au Sheet ou au site : un échec sans réponse est
   * gardé pour la journée, une réponse (même une erreur du serveur) l'efface.
   *
   * @static
   * @method noter
   * @param {"sheet"|"site"} hote
   * @param {Boolean} joint false : échec sans réponse ; true : une réponse est arrivée
   */
  static noter(hote, joint) {
    try {
      // extension du navigateur : ses accès sont ses permissions, refusées à part
      if (typeof GM_info == "undefined") return;
      let jour = Horloge.serveur().format("YYYY-MM-DD"),
        etat = JSON.parse(localStorage.getItem(CLE_ACCES_SITES) || "{}") || {},
        echecs = etat.jour == jour && etat.echecs ? etat.echecs : {};
      if (joint) {
        if (!echecs[hote]) return;
        delete echecs[hote];
      } else echecs[hote] = 1;
      let prevenir = !!(echecs.sheet && echecs.site) && etat.prevenu != jour,
        prevenu = prevenir ? jour : etat.prevenu;
      localStorage.setItem(
        CLE_ACCES_SITES,
        JSON.stringify({ jour, echecs, ...(prevenu ? { prevenu } : {}) }),
      );
      if (prevenir) AccesSites._prevenir();
    } catch (e) {
      /* stockage refusé ou horloge pas encore lue : pas d'avis */
    }
  }
  /**
   * @static
   * @method texte
   * @return {String} HTML de l'avis
   */
  static texte() {
    let gestionnaire = "";
    try {
      gestionnaire = String(GM_info.scriptHandler || "");
    } catch (e) {
      /* gestionnaire inconnu */
    }
    return `Le Google Sheet de l'alliance et le site de suivi des convois ne répondent pas depuis ce navigateur. Piste probable : ${gestionnaire ? Utils.echapper(gestionnaire) : "ton gestionnaire de scripts"} n'a accès qu'au jeu. Dans Chrome : page des extensions (chrome://extensions) → « Détails » de ${gestionnaire ? Utils.echapper(gestionnaire) : "ce gestionnaire"} → « Accès aux sites » → « Sur tous les sites », puis recharge la page. Sinon, un antivirus ou ton réseau (travail, école) les bloque peut-être : copie ton journal de débug (Préférences → Général) pour le signaler.`;
  }
  /**
   * @private
   * @static
   * @method _prevenir
   */
  static _prevenir() {
    let coupee = document.documentElement.classList.contains("o_origineGenerale");
    Journal.info(
      "Accès aux sites",
      `Google Sheet et site de suivi sans réponse le même jour : piste de l'accès aux sites du gestionnaire de scripts${coupee ? " (pas d'avis : extension coupée sur toutes les pages)" : ", joueur prévenu"}`,
    );
    if (coupee) return;
    $.toast({
      ...TOAST_WARNING,
      heading: "Google Sheet et site de suivi injoignables",
      text: AccesSites.texte(),
      hideAfter: false,
      allowToastClose: true,
    });
  }
}

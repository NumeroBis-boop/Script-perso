// @ts-check
/*
 * ReglagesAlliance.js
 * Réglages propres à une alliance (adresses de ses sites et de ses fichiers,
 * listes de joueurs), écrits à la main par un chef dans le premier message du
 * sujet caché TITRE_REGLAGES : rien de l'alliance n'est écrit dans le code
 * (règle du mainteneur, 18/11/2026).
 **********************************************************************/

const TITRE_REGLAGES = "Réglages de l'extension";
// dernière lecture du sujet et dernier essai, dans le localStorage du jeu (propre au serveur)
const CLE_REGLAGES_ALLIANCE = "fzzz_reglagesAlliance";
// une ligne « Nom : valeur » par réglage, nom sans tenir compte de la casse ni des accents
const REGLAGES_ALLIANCE = {
  siteConvois: { nom: "Site de suivi des convois", type: "site" },
  // outil public de synchronisation de guerre, ouvert par l'entrée « Site de
  // guerre » du menu Guerre (adresse hors du code, demande du mainteneur)
  siteGuerre: { nom: "Site de guerre", type: "site" },
  feuilleRc: { nom: "Google Sheet des RC", type: "sheet" },
  autorisesRc: { nom: "Joueurs autorisés à partager des RC", type: "liste" },
  feuilleStats: { nom: "Google Sheet des stats membres", type: "sheet" },
  chefs: { nom: "Chefs", type: "liste" },
  chasseurs: { nom: "Chasseurs", type: "liste" },
  greniers: { nom: "Greniers", type: "liste" },
  passeurs: { nom: "Passeurs", type: "liste" },
  journal: { nom: "Journal", type: "liste" },
  convoiEssai: { nom: "Destinataire du convoi d'essai", type: "liste" },
  // joueurs chez qui l'extension cesse de fonctionner (mainteneur, 19/12/2026 : un
  // joueur banni de l'alliance), écrits aussi sous un titre « ===== Joueurs à désactiver ===== »
  desactives: { nom: "Joueurs à désactiver", type: "liste" },
  // vue « Stats membres » (mainteneur, 22/12/2026) : celui que les joueurs préviennent
  // quand leurs cases changent, et, sous un titre « ===== Autorisation de partage ===== »,
  // une ligne « Pseudo : TdP, CdF… » par joueur (ce que les autres membres voient de lui)
  responsableStats: { nom: "Responsable des stats membres", type: "liste" },
  autorisations: { nom: "Autorisation de partage", type: "autorisations" },
  // joueurs qui reçoivent une fonction encore en test (mainteneur, 31/12/2026),
  // écrits aussi sous un titre « ===== TESTEUR ===== » ; les autres gardent le
  // comportement précédent de la fonction
  testeurs: { nom: "Testeur", type: "liste" },
  // alliances ennemies (tags), écrites sous un titre « ===== GUERRE ===== » ;
  // la page « Ennemis » du menu Guerre lit le classement de chacune
  guerre: { nom: "Guerre", type: "liste" },
  // salle de guerre (backend Supabase) : URL du projet, clé publishable (publique
  // par conception) et domaine des identifiants techniques fzz.<pseudo>@domaine.
  // Valeurs publiques du config.js du site, mises ici pour ne rien écrire en dur
  // et limiter le transport à supabase.co (GuerreSite.js, réservé aux testeurs)
  supabaseGuerre: { nom: "Supabase", type: "site" },
  cleGuerre: { nom: "Clé Supabase", type: "valeur" },
  domaineGuerre: { nom: "Domaine identifiants", type: "valeur" },
};
// joueurs de ce navigateur désactivés par la liste, dans le localStorage du jeu
// (propre au serveur) : {pseudo en minuscules: {alliance, le}} ; lu aussi par bootstrap.js
const CLE_DESACTIVATION_ALLIANCE = "fzzz_desactivationAlliance";
// données de l'alliance effacées quand le joueur est désactivé : lectures du
// forum caché, listes et images de ses sujets, niveaux lus dans son Google Sheet,
// site de suivi des convois ; les listes publiques du jeu et les données du
// joueur lui-même restent
const DONNEES_ALLIANCE_LOCALES = [
  "fzzz_cacheForum",
  "fzzz_sujetsGardes",
  "fzzz_gifAlliance",
  "fzzz_smileysAlliance",
  "fzzz_niveauxColonies",
  "fzzz_profilConvois",
  "fzzz_placeStockVue",
  "fzzz_ouafCookieEnvoye",
];
// dans le stockage de l'extension, propres au serveur (Utils.cleServeur) : adresse
// du Google Sheet des RC, site de suivi des convois accepté et son mot de passe
const DONNEES_ALLIANCE_EXTENSION = [
  "fzzz_exportSheetAlliance",
  "fzzz_siteConvoisAccepte",
  "fzzz_ouafCode",
];
// titre de section du message : « ===== Joueurs à désactiver ===== »
const TITRE_SECTION_REGLAGES = /^\s*={3,}\s*([^=]*?)\s*={3,}\s*$/;
// lecture gardée relue au plus une fois par heure, à l'ouverture d'une page
const REGLAGES_RELECTURE = 3600000;
// lecture assez récente pour servir telle quelle à une fonction qui en a besoin
const REGLAGES_FRAIS = 60000;
const ADRESSE_SITE = /^https?:\/\/[a-z0-9.-]+(?::\d+)?(?:\/[^\s"'<>]*)?$/i;

class ReglagesAlliance {
  /**
   * @static
   * @method vides
   * @return {{siteConvois: String, siteGuerre: String, feuilleRc: String, autorisesRc: Array<String>, feuilleStats: String, chefs: Array<String>, chasseurs: Array<String>, greniers: Array<String>, passeurs: Array<String>, journal: Array<String>, convoiEssai: Array<String>, desactives: Array<String>, responsableStats: Array<String>, autorisations: Record<String, {pseudo: String, colonnes: Array<String>}>, testeurs: Array<String>, guerre: Array<String>, supabaseGuerre: String, cleGuerre: String, domaineGuerre: String, lignes: Array<String>, fichiers: Array<String>}}
   *   fichiers : lignes de Google Sheet qui donnent l'adresse du fichier au lieu de celle de son script ;
   *   autorisations : par pseudo en minuscules, les colonnes telles qu'écrites (SuiviMembres les reconnaît)
   */
  static vides() {
    return {
      siteConvois: "",
      siteGuerre: "",
      feuilleRc: "",
      autorisesRc: [],
      feuilleStats: "",
      chefs: [],
      chasseurs: [],
      greniers: [],
      passeurs: [],
      journal: [],
      convoiEssai: [],
      desactives: [],
      responsableStats: [],
      autorisations: {},
      testeurs: [],
      guerre: [],
      supabaseGuerre: "",
      cleGuerre: "",
      domaineGuerre: "",
      lignes: [],
      fichiers: [],
    };
  }
  /**
   * @private
   * @static
   * @param {String} texte
   * @return {String} minuscules sans accent, espaces simples
   */
  static _nom(texte) {
    return String(texte || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[’‘`]/g, "'")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }
  /**
   * Réglages du premier message du sujet (réponse de callGetTopic). Une
   * adresse que le forum a changée en lien, au texte parfois raccourci, est
   * lue dans son href.
   *
   * @static
   * @method lire
   * @param {any} data réponse xajax
   * @return {ReturnType<typeof ReglagesAlliance.vides>}
   */
  static lire(data) {
    let $div = Utils.parseHtml(PartageChasses._html(data)),
      $premier = $div.find(".messageForum").first(),
      $message = $premier.length ? $premier : $div;
    $message.find("a[href]").each((/** @type {Number} */ i, /** @type {Element} */ a) => {
      let href = String(a.getAttribute("href") || "");
      if (/^https?:\/\//i.test(href) && /^\s*(https?:\/\/|www\.)/i.test($(a).text()))
        $(a).replaceWith(` ${href} `);
    });
    $message.find("br").replaceWith("\n");
    return ReglagesAlliance.lireTexte($message.text());
  }
  /**
   * Une ligne « Nom : valeur » par réglage ; une valeur peut continuer sur les
   * lignes suivantes, jusqu'à une ligne vide ou la prochaine ligne « Nom : … »,
   * pour qu'une phrase écrite sous une liste n'y ajoute pas ses mots. Un titre
   * « ===== Nom ===== » ouvre aussi ce réglage, sa valeur sur les lignes
   * suivantes (les lignes vides juste après lui ne la ferment pas) ; tout titre
   * ferme la valeur en cours. Lignes inconnues ignorées. Sous le titre
   * « Autorisation de partage », chaque ligne « Pseudo : colonnes » est une
   * entrée, lignes vides comprises, jusqu'au titre suivant ou à une ligne
   * « Nom : … » d'un réglage connu.
   *
   * @static
   * @method lireTexte
   * @param {String} texte
   * @return {ReturnType<typeof ReglagesAlliance.vides>}
   */
  static lireTexte(texte) {
    let r = ReglagesAlliance.vides(),
      /** @type {String|null} */ courant = null,
      apresTitre = false,
      reglage = (/** @type {String} */ nom) =>
        Object.keys(REGLAGES_ALLIANCE).find(
          (c) => ReglagesAlliance._nom(REGLAGES_ALLIANCE[c].nom) == ReglagesAlliance._nom(nom),
        ) || null;
    for (let ligne of String(texte || "").split("\n")) {
      let entrees = !!courant && REGLAGES_ALLIANCE[courant].type == "autorisations";
      if (!ligne.trim()) {
        if (!apresTitre && !entrees) courant = null;
        continue;
      }
      apresTitre = false;
      let titre = TITRE_SECTION_REGLAGES.exec(ligne);
      if (titre) {
        courant = reglage(titre[1]);
        apresTitre = !!courant;
        if (courant && !r.lignes.includes(courant)) r.lignes.push(courant);
        continue;
      }
      let m = /^\s*([^:]{2,60}?)\s*:\s*(.*)$/.exec(ligne);
      if (m && !/^https?$/i.test(m[1].trim())) {
        let connu = reglage(m[1]);
        // « Pseudo : colonnes » d'un joueur, sous le titre des autorisations
        if (!connu && entrees) ReglagesAlliance._ajouter(r, String(courant), ligne);
        else {
          courant = connu;
          if (courant) {
            if (!r.lignes.includes(courant)) r.lignes.push(courant);
            ReglagesAlliance._ajouter(r, courant, m[2]);
          }
        }
      } else if (courant && !entrees) ReglagesAlliance._ajouter(r, courant, ligne);
    }
    return r;
  }
  /**
   * @private
   * @static
   * @param {any} r
   * @param {String} cle
   * @param {String} valeur
   */
  static _ajouter(r, cle, valeur) {
    let type = REGLAGES_ALLIANCE[cle].type;
    if (type == "autorisations") {
      let m = /^\s*([^:]{1,60}?)\s*:\s*(.*)$/.exec(valeur),
        pseudo = m ? PartageChasses.nettoyer(m[1]).replace(/\.+$/, "") : "";
      // un pseudo n'a pas d'espace : une phrase « Note : … » n'est pas un joueur
      if (!m || !pseudo || /[\s/]/.test(pseudo)) return;
      // la dernière ligne d'un joueur compte
      r[cle][pseudo.toLowerCase()] = {
        pseudo,
        colonnes: m[2]
          .split(/[,;]/)
          .map((c) => c.trim())
          .filter(Boolean),
      };
    } else if (type == "liste") {
      for (let p of String(valeur).split(/[\s,;]+/)) {
        let pseudo = PartageChasses.nettoyer(p).replace(/\.+$/, "");
        if (
          pseudo &&
          !/[:/]/.test(pseudo) &&
          !r[cle].some((/** @type {String} */ x) => x.toLowerCase() == pseudo.toLowerCase())
        )
          r[cle].push(pseudo);
      }
    } else if (type == "valeur") {
      // valeur simple (clé publishable, domaine) : premier mot, la première ligne compte
      if (!r[cle]) {
        let v = String(valeur).trim().split(/\s+/)[0] || "";
        if (v) r[cle] = v;
      }
    } else if (!r[cle]) {
      let m =
        type == "sheet"
          ? /https:\/\/script\.google\.com\/[^\s"'<>]+?\/exec\b/.exec(valeur)
          : /https?:\/\/[^\s"'<>]+/i.exec(valeur);
      let url = m ? m[0].replace(/[.,;)]+$/, "") : "";
      if (type == "sheet" ? ExportRapports.adresseValide(url) : ADRESSE_SITE.test(url))
        r[cle] = url;
      // erreur vue le 18/11/2026 : le lien du fichier ne permet pas d'y écrire
      else if (
        type == "sheet" &&
        /docs\.google\.com\/spreadsheets\//i.test(valeur) &&
        !r.fichiers.includes(cle)
      )
        r.fichiers.push(cle);
    }
  }
  /**
   * La ligne de ce Google Sheet donne-t-elle, à la dernière lecture, l'adresse
   * du fichier (docs.google.com) au lieu de celle de son script ?
   *
   * @static
   * @method fichier
   * @param {String} cle "feuilleRc" ou "feuilleStats"
   * @return {Boolean}
   */
  static fichier(cle) {
    let g = ReglagesAlliance.garde(),
      fichiers = g && g.reglages && g.reglages.fichiers;
    return Array.isArray(fichiers) && fichiers.includes(cle);
  }
  /**
   * @static
   * @method aideFichier
   * @param {String} cle "feuilleRc" ou "feuilleStats"
   * @return {String} quoi corriger dans le sujet, et où trouver la bonne adresse
   */
  static aideFichier(cle) {
    return `la ligne « ${REGLAGES_ALLIANCE[cle].nom} » du sujet « ${TITRE_REGLAGES} » donne l'adresse du fichier (docs.google.com) au lieu de celle de son script, qui finit par /exec (dans le fichier : Extensions → Apps Script → Déployer → Gérer les déploiements)`;
  }
  /**
   * @private
   * @static
   * @return {any} ce qui est gardé tel quel (dernière lecture, dernier essai), null sans rien
   */
  static _brut() {
    try {
      return JSON.parse(localStorage.getItem(CLE_REGLAGES_ALLIANCE) || "null");
    } catch (e) {
      return null;
    }
  }
  /**
   * @private
   * @static
   * @param {Object} g
   */
  static _ecrire(g) {
    try {
      localStorage.setItem(CLE_REGLAGES_ALLIANCE, JSON.stringify(g));
    } catch (e) {}
  }
  /**
   * @private
   * @static
   * @return {String} tag de l'alliance affiché par la page, "" sans alliance
   */
  static _tag() {
    return String($("#tag_alliance").text() || "").trim();
  }
  /**
   * Dernière lecture gardée dans ce navigateur pour ce serveur (le localStorage
   * du jeu est propre à chaque serveur) ; celle d'une autre alliance que celle
   * de la page (le joueur en a changé) ne compte pas, ni aucune quand la case
   * « Sans config alliance » est cochée.
   *
   * @static
   * @method garde
   * @return {{lu: Number, version: String, alliance: String, section: Boolean, sujet: Boolean, reglages: ReturnType<typeof ReglagesAlliance.vides>}|null}
   */
  static garde() {
    if (Utils.sansConfigAlliance()) return null;
    let g = ReglagesAlliance._brut(),
      tag = ReglagesAlliance._tag();
    if (!g || !g.reglages) return null;
    if (g.alliance && tag && String(g.alliance).toLowerCase() != tag.toLowerCase()) return null;
    return { ...g, reglages: { ...ReglagesAlliance.vides(), ...g.reglages } };
  }
  /**
   * @private
   * @static
   * @param {Boolean} section section cachée trouvée
   * @param {Boolean} sujet sujet des réglages trouvé
   * @param {ReturnType<typeof ReglagesAlliance.vides>} reglages
   */
  static _garder(section, sujet, reglages) {
    let alliance = ReglagesAlliance._tag(),
      pseudo = ReglagesAlliance._pseudo().toLowerCase();
    if (sujet && pseudo) {
      if (reglages.desactives.some((j) => j.toLowerCase() == pseudo)) {
        ReglagesAlliance._desactiver(pseudo, alliance);
        // rien de cette lecture ne sert plus, même à la fonction qui l'a demandée
        reglages = ReglagesAlliance.vides();
      } else ReglagesAlliance._reactiver(pseudo, alliance);
    }
    let g = {
      ...ReglagesAlliance._brut(),
      lu: Horloge.maintenant(),
      version: PartageChasses._version(),
      alliance,
      section,
      sujet,
      reglages,
    };
    ReglagesAlliance._ecrire(g);
    return g;
  }
  /**
   * @private
   * @static
   * @return {String} pseudo du joueur connecté, lu dans la page du jeu
   */
  static _pseudo() {
    return String($("#pseudo").first().text() || "").trim();
  }
  /**
   * @static
   * @method desactivations
   * @return {Object<String, {alliance: String, le: Number}>} joueurs de ce
   *   navigateur désactivés par la liste de leur alliance (ce serveur)
   */
  static desactivations() {
    try {
      let d = JSON.parse(localStorage.getItem(CLE_DESACTIVATION_ALLIANCE) || "null");
      return d && typeof d == "object" && !Array.isArray(d) ? d : {};
    } catch (e) {
      return {};
    }
  }
  /**
   * @static
   * @method desactivation
   * @param {String} pseudo
   * @return {{alliance: String, le: Number}|null} désactivation de ce joueur, casse ignorée
   */
  static desactivation(pseudo) {
    let p = String(pseudo || "")
      .trim()
      .toLowerCase();
    return (p && ReglagesAlliance.desactivations()[p]) || null;
  }
  /**
   * @private
   * @static
   * @param {Object} d
   */
  static _ecrireDesactivations(d) {
    try {
      if (Object.keys(d).length)
        localStorage.setItem(CLE_DESACTIVATION_ALLIANCE, JSON.stringify(d));
      else localStorage.removeItem(CLE_DESACTIVATION_ALLIANCE);
    } catch (e) {}
  }
  /**
   * Joueur de la liste « Joueurs à désactiver » : noté désactivé, puis les
   * données de l'alliance gardées dans ce navigateur sont effacées.
   *
   * @private
   * @static
   * @param {String} pseudo en minuscules
   * @param {String} alliance tag de la page
   */
  static _desactiver(pseudo, alliance) {
    let d = ReglagesAlliance.desactivations();
    if (!d[pseudo]) d[pseudo] = { alliance, le: Horloge.maintenant() };
    ReglagesAlliance._ecrireDesactivations(d);
    ReglagesAlliance.effacerDonnees();
  }
  /**
   * Levée seulement par une lecture du sujet de la même alliance qui ne le
   * nomme plus : un joueur qui a quitté l'alliance reste désactivé.
   *
   * @private
   * @static
   * @param {String} pseudo en minuscules
   * @param {String} alliance tag de la page
   */
  static _reactiver(pseudo, alliance) {
    let d = ReglagesAlliance.desactivations(),
      e = d[pseudo];
    if (!e || !alliance || String(e.alliance || "").toLowerCase() != alliance.toLowerCase()) return;
    delete d[pseudo];
    ReglagesAlliance._ecrireDesactivations(d);
  }
  /**
   * Efface les données de l'alliance gardées dans ce navigateur pour ce serveur.
   *
   * @static
   * @method effacerDonnees
   * @return {Promise<void>}
   */
  static effacerDonnees() {
    try {
      DONNEES_ALLIANCE_LOCALES.forEach((cle) => localStorage.removeItem(cle));
    } catch (e) {}
    try {
      return chrome.storage.local
        .remove(DONNEES_ALLIANCE_EXTENSION.map((cle) => Utils.cleServeur(cle)))
        .catch(() => {});
    } catch (e) {
      return Promise.resolve();
    }
  }
  /**
   * Début de content.js, joueur connecté : désactivé par la liste de son
   * alliance, l'extension ne fait rien d'autre qu'effacer de nouveau les
   * données de l'alliance et relire ses réglages (au plus
   * une fois par heure, tant que la page montre cette alliance) pour lever la
   * désactivation ; un autre joueur de ce navigateur retrouve la page que
   * bootstrap.js a laissée telle que le jeu l'affiche.
   *
   * @static
   * @method appliquerDesactivation
   * @param {String} pseudo
   * @return {Boolean} true : l'extension s'arrête là
   */
  static appliquerDesactivation(pseudo) {
    let e = ReglagesAlliance.desactivation(pseudo),
      html = document.documentElement;
    if (!e) {
      // classes posées par bootstrap.js à cause d'un autre joueur de la liste
      if (html.dataset.oSansListe != null) {
        let sans = html.dataset.oSansListe.split(" ");
        html.classList.toggle("o_origineGenerale", sans.includes("o_origineGenerale"));
        html.classList.toggle("o_originePage", sans.includes("o_originePage"));
      }
      return false;
    }
    html.classList.add("o_origineGenerale", "o_originePage");
    // une donnée réécrite par un module de la page où la liste a été lue
    ReglagesAlliance.effacerDonnees();
    let tag = ReglagesAlliance._tag();
    if (tag && String(e.alliance || "").toLowerCase() == tag.toLowerCase())
      ReglagesAlliance.actualiser();
    return true;
  }
  /**
   * Essai de lecture noté avant la requête, réussi ou non : il règle le rythme
   * de la relecture à l'ouverture des pages (actualiser).
   *
   * @private
   * @static
   */
  static _noterEssai() {
    ReglagesAlliance._ecrire({
      ...ReglagesAlliance._brut(),
      essai: Horloge.maintenant(),
      versionEssai: PartageChasses._version(),
    });
  }
  /**
   * @private
   * @static
   * @param {Number} duree
   * @return {Boolean} lecture gardée par cette version du script depuis moins de `duree`
   */
  static _recente(duree) {
    let g = ReglagesAlliance.garde(),
      age = g ? Horloge.maintenant() - g.lu : NaN;
    return !!g && g.version === PartageChasses._version() && age >= 0 && age < duree;
  }
  /**
   * @private
   * @static
   * @param {Number} duree
   * @return {Boolean} essai de lecture fait par cette version du script depuis moins de `duree`
   */
  static _essaiRecent(duree) {
    let g = ReglagesAlliance._brut(),
      age = g && g.essai ? Horloge.maintenant() - g.essai : NaN;
    return !!g && g.versionEssai === PartageChasses._version() && age >= 0 && age < duree;
  }
  /**
   * Réglages de la dernière lecture gardée, vides sans lecture.
   *
   * @static
   * @method reglages
   * @return {ReturnType<typeof ReglagesAlliance.vides>}
   */
  static reglages() {
    let g = ReglagesAlliance.garde();
    return g ? g.reglages : ReglagesAlliance.vides();
  }
  /**
   * @static
   * @method contient
   * @param {"chasseurs"|"greniers"|"passeurs"|"journal"|"autorisesRc"|"chefs"|"responsableStats"|"testeurs"} cle
   * @param {String} pseudo
   * @return {Boolean} pseudo dans cette liste de la dernière lecture, casse ignorée
   */
  static contient(cle, pseudo) {
    let p = String(pseudo || "")
        .trim()
        .toLowerCase(),
      // lecture gardée par une version qui ne connaissait pas cette ligne
      liste = ReglagesAlliance.reglages()[cle] || [];
    return !!p && liste.some((/** @type {String} */ j) => j.toLowerCase() == p);
  }
  /**
   * Ce pseudo reçoit-il les fonctions encore en test (ligne « Testeur » ou
   * section « ===== TESTEUR ===== » des réglages, dernière lecture, casse ignorée) ?
   *
   * @static
   * @method estTesteur
   * @param {String} pseudo
   * @return {Boolean}
   */
  static estTesteur(pseudo) {
    return ReglagesAlliance.contient("testeurs", pseudo);
  }
  /**
   * Lit le sujet des réglages dans le forum. Sans section cachée visible ni
   * sujet : réglages vides, gardés ; une réponse du forum sans la section déjà
   * lue pour cette alliance est prise pour une panne, ses réglages restent.
   *
   * @static
   * @method charger
   * @param {Object} [options] réglages de plus pour les requêtes du forum (PartageChasses._xajax)
   * @param {"garde"|"sujet"|"tout"} [lecture] "garde" : une lecture de moins d'une
   *   minute sert telle quelle ; "sujet" : le sujet est relu (clic d'un export : le
   *   forum fait foi), la liste des sujets pouvant venir de la minute écoulée ;
   *   "tout" : liste et sujet relus (bouton « Relire les réglages »)
   * @return {Promise<{section: Boolean, sujet: Boolean, reglages: ReturnType<typeof ReglagesAlliance.vides>}>} rejetée si le forum ne se lit pas
   */
  static charger(options = {}, lecture = "garde") {
    // case « Sans config alliance » : aucune requête, réglages vides
    if (Utils.sansConfigAlliance())
      return Promise.resolve({ section: false, sujet: false, reglages: ReglagesAlliance.vides() });
    if (lecture == "garde" && ReglagesAlliance._recente(REGLAGES_FRAIS))
      return Promise.resolve(/** @type {any} */ (ReglagesAlliance.garde()));
    ReglagesAlliance._noterEssai();
    return PartageChasses.sujets(lecture != "tout", options).then(
      (sujets) =>
        sujets.reglages
          ? PartageChasses._xajax("callGetTopic", sujets.reglages, options).then((data) =>
              ReglagesAlliance._garder(true, true, ReglagesAlliance.lire(data)),
            )
          : ReglagesAlliance._garder(true, false, ReglagesAlliance.vides()),
      (e) => {
        if (e && e.message == "absente") {
          let avant = ReglagesAlliance.garde();
          if (avant && avant.section) throw new Error("section cachée introuvable");
          // section inexistante ou cachée au grade du joueur : pas une panne
          return ReglagesAlliance._garder(false, false, ReglagesAlliance.vides());
        }
        throw e;
      },
    );
  }
  /**
   * Ce que dit la dernière lecture, pour Préférences → Partage de données : les
   * adresses des Google Sheet, qui permettent d'y écrire, ne sont jamais montrées.
   *
   * @static
   * @method resume
   * @return {String}
   */
  static resume() {
    if (Utils.sansConfigAlliance())
      return "Réglages de l'alliance ni lus ni utilisés : case « Sans config alliance » cochée.";
    let g = ReglagesAlliance.garde();
    if (!g) return "Réglages de l'alliance pas encore lus dans ce navigateur.";
    let minutes = Math.max(0, Math.round((Horloge.maintenant() - g.lu) / 60000)),
      quand = minutes < 1 ? "à l'instant" : `il y a ${numeral(minutes).format()} min`;
    if (!g.section)
      return `Lus ${quand} : section cachée « ${FORUM_SECTIONS_CHASSES[0]} » introuvable ou invisible pour ton grade.`;
    if (!g.sujet)
      return `Lus ${quand} : pas de sujet « ${TITRE_REGLAGES} » dans la section cachée.`;
    let r = g.reglages,
      // une faute dans la section « Autorisation de partage » cache une colonne sans rien dire
      inconnues = typeof SuiviMembres == "undefined" ? [] : SuiviMembres.colonnesInconnues(r),
      liste = (/** @type {Array<String>} */ l) => numeral(l.length).format(),
      feuille = (/** @type {String} */ cle) =>
        r[cle]
          ? "renseigné"
          : ReglagesAlliance.fichier(cle)
            ? "à corriger : adresse du fichier au lieu de celle de son script (…/exec)"
            : "absent";
    return `Lus ${quand} : site de suivi des convois ${r.siteConvois ? r.siteConvois.replace(/^https?:\/\//, "").replace(/\/.*$/, "") : "absent"} ; Google Sheet des RC ${feuille("feuilleRc")} (${liste(r.autorisesRc)} joueur(s) autorisé(s)) ; Google Sheet des stats membres ${feuille("feuilleStats")} ; ${liste(r.chefs)} chef(s), ${liste(r.chasseurs)} chasseur(s), ${liste(r.greniers)} grenier(s), ${liste(r.passeurs)} passeur(s), ${liste(r.journal)} au journal, ${liste(r.desactives)} à désactiver ; ${numeral(Object.keys(r.autorisations || {}).length).format()} autorisation(s) de partage${inconnues.length ? ` (colonne(s) non reconnue(s) : ${inconnues.join(", ")})` : ""}, responsable des stats membres : ${(r.responsableStats || [])[0] || "absent"}.`;
  }
  /**
   * Relit les réglages à l'ouverture d'une page, au plus une fois par heure
   * (essai raté compris) et à la priorité la plus faible ; jamais sur les pages Armée et d'attaque, où
   * une lecture en cours retarderait un envoi réglé à la seconde, ni sans
   * alliance (pas de forum).
   *
   * @static
   * @method actualiser
   * @return {Promise<void>}
   */
  static actualiser() {
    if (
      !Utils.alliance ||
      ReglagesAlliance._recente(REGLAGES_RELECTURE) ||
      ReglagesAlliance._essaiRecent(REGLAGES_RELECTURE) ||
      Utils.pageSansAlertePonte(location)
    )
      return Promise.resolve();
    return ReglagesAlliance.charger({ fond: true }).then(
      () => {},
      (e) =>
        Journal.info(
          "Réglages de l'alliance",
          "sujet des réglages non relu",
          String(e && e.message),
        ),
    );
  }
}

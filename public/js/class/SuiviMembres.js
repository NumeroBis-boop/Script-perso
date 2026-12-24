// @ts-check
/*
 * SuiviMembres.js
 * Partage de données : relevé quotidien des statistiques du joueur pour le
 * Google Sheet « Stats membres » de son alliance, refait quand le niveau de
 * sa Champignonnière, de son Étable à pucerons, de sa Couveuse, de son Solarium
 * ou de sa Technique de ponte change.
 **********************************************************************/

/**
 * Informations relevées, une case chacune dans Préférences → Partage de données
 * (ce que le joueur souhaite montrer aux autres membres) ; les clés sont celles
 * du script du fichier (google-sheet/stats-membres.gs).
 */
const DONNEES_PARTAGEES = [
  { cle: "tdp", titre: "TdP", libelle: "TdP : Couveuse + Solarium + Technique de ponte" },
  {
    cle: "cdf",
    titre: "CdF",
    libelle: "CdF : nombre total d'unités de ton armée, ouvrières non comptées",
  },
  { cle: "fdfHB", titre: "FdF HB", libelle: "FdF HB : force de frappe de ton armée, hors bonus" },
  {
    cle: "fdfAB",
    titre: "FdF AB",
    libelle: "FdF AB : force de frappe avec le bonus de la recherche Armes",
  },
  { cle: "va", titre: "VA", libelle: "VA : niveau de Vitesse d'attaque" },
  { cle: "vc", titre: "VC", libelle: "VC : niveau de Vitesse de chasse" },
  { cle: "puceron", titre: "Puceron", libelle: "Puceron : niveau de l'Étable à pucerons" },
  { cle: "champignonniere", titre: "Champignonnière", libelle: "Champignonnière : niveau" },
  {
    cle: "ouvrieres",
    titre: "Ouvrières",
    libelle: "Ouvrières : nombre total, y compris celles parties en convoi",
  },
];
// ordre des informations dans la vue « Stats membres » et les cases du partage
// (mainteneur, 18/11/2026) ; une information qui n'y est pas va à la fin
const ORDRE_STATS = [
  "tdp",
  "ouvrieres",
  "cdf",
  "fdfHB",
  "fdfAB",
  "va",
  "vc",
  "champignonniere",
  "puceron",
];
const TITRES_COURTS_STATS = { ouvrieres: "Ov", champignonniere: "Champi" };
// case « Partagé » décochée : "0" ; cochée par défaut. Elle dit ce que le joueur
// souhaite montrer aux autres membres : tout est relevé et envoyé quand même, et
// ce qu'ils voient suit la section AUTORISATION_PARTAGE du sujet des réglages
// (mainteneur, 22/12/2026). Les clés fzzz_partageAutres_ du partage à deux
// niveaux (1.136.0 à 1.147.0) ne sont plus lues
const CLE_PARTAGE = "fzzz_partage_";
// dernière demande de mise à jour des autorisations envoyée au fichier :
// {pseudo en minuscules: {ligne, le}} (localStorage du jeu, propre au serveur)
const CLE_DEMANDE_PARTAGE = "fzzz_demandePartage";
// par pseudo : jour du dernier relevé tenté, s'il est fait (et sans quoi),
// essais du jour, annonce déjà montrée, dernier envoi, construction suivie en cours
const CLE_SUIVI_MEMBRES = "fzzz_suiviMembres";
// relevé qui échoue (jeu, forum ou fichier sans réponse) : nouvel essai à une
// page ouverte plus tard, jamais à chaque page
const SUIVI_ESSAIS_PAR_JOUR = 3;
const SUIVI_PAUSE_ESSAIS = 3600 * 1000;
const JOURNAL_SUIVI = "Partage de données";
// pages du jeu où se lit chaque information
const SUIVI_CONSTRUCTION = ["tdp", "puceron", "champignonniere"];
const SUIVI_LABORATOIRE = ["tdp", "va", "vc", "fdfAB"];
const SUIVI_ARMEE = ["cdf", "fdfHB", "fdfAB"];
const SUIVI_REINE = ["ouvrieres"];
// sans Compte+ : une chasse ou une attaque lancée ailleurs est en cours, ses
// troupes sont inconnues (_armeeSansComptePlus) ; au dernier essai du jour, le
// reste part sans l'armée (réponse du mainteneur, 20/11/2026)
const ARMEE_INCOMPLETE = "armeeIncomplete";
// niveaux du profil du site de suivi des convois (ProfilConvois) : clé → nom du bâtiment
const SUIVI_NIVEAUX_SUIVIS = { champignonniere: "champignonniere", puceron: "etable a pucerons" };
// niveaux dont le changement fait refaire le relevé du jour sans attendre le
// lendemain : Champignonnière, Étable à pucerons et ceux du TdP (mainteneur,
// 22/12/2026) ; une construction et une recherche peuvent être en cours ensemble
const SUIVI_CONSTRUCTIONS = { ...SUIVI_NIVEAUX_SUIVIS, couveuse: "couveuse", solarium: "solarium" };
const SUIVI_RECHERCHES = { techniquePonte: "technique de ponte" };
const NOMS_NIVEAUX_SUIVIS = {
  champignonniere: "Champignonnière",
  puceron: "Étable à pucerons",
  couveuse: "Couveuse",
  solarium: "Solarium",
  techniquePonte: "Technique de ponte",
};
// chantier suivi : page où il se lit, ligne de l'encart Compte+ du jeu, clé de l'état
const SUIVI_CHANTIERS = {
  construction: {
    page: "/construction.php",
    encart: "#ligne_construction",
    etat: "chantier",
    suivis: SUIVI_CONSTRUCTIONS,
  },
  recherche: {
    page: "/laboratoire.php",
    encart: "#ligne_recherche",
    etat: "recherche",
    suivis: SUIVI_RECHERCHES,
  },
};
// la fin d'une construction est estimée (heure du serveur à la seconde près,
// délai d'affichage de la page) : écart toléré
const SUIVI_ECART_FIN = 30 * 1000;

/**
 * Une fois par jour, à la première page que le joueur ouvre, toutes ses
 * informations sont relevées (pages Construction, Laboratoire et Reine, lues
 * une fois chacune ; sans Compte+, Convois, Armée et Ressources au lieu des
 * champs de la page Reine) et envoyées au script du fichier de l'alliance, dont
 * l'adresse est dans le sujet des réglages de l'alliance (ReglagesAlliance) :
 * sans elle, rien n'est lu ni envoyé. Les cases du joueur partent avec, comme
 * son souhait ; ce que les autres membres voient suit la section
 * AUTORISATION_PARTAGE du sujet (StatsMembres). Le relevé du jour est refait à
 * la première page ouverte après un changement de niveau de
 * SUIVI_CONSTRUCTIONS ou SUIVI_RECHERCHES (observer).
 *
 * Règles s5 : tout part de l'ouverture d'une page par le joueur, une fois par
 * jour et une fois par changement de niveau ; aucune minuterie, aucune requête
 * répétée.
 *
 * @class SuiviMembres
 */
class SuiviMembres {
  /**
   * @private
   * @static
   * @param {String} prefixe
   * @param {String} cle
   * @return {String|null} choix gardé
   */
  static _choix(prefixe, cle) {
    try {
      return localStorage.getItem(prefixe + cle);
    } catch (e) {
      return null;
    }
  }
  /**
   * @private
   * @static
   * @param {String} prefixe
   * @param {String} cle
   * @param {Boolean} coche
   */
  static _garderChoix(prefixe, cle, coche) {
    try {
      localStorage.setItem(prefixe + cle, coche ? "1" : "0");
    } catch (e) {}
  }
  /**
   * @static
   * @method partage
   * @param {String} cle clé de DONNEES_PARTAGEES
   * @return {Boolean} case « Partagé » cochée : le joueur souhaite montrer
   *   l'information aux autres membres (elle est relevée dans tous les cas)
   */
  static partage(cle) {
    return SuiviMembres._choix(CLE_PARTAGE, cle) != "0";
  }
  /**
   * @static
   * @method partages
   * @return {Record<String, Boolean>} chaque information : partagée ou non
   */
  static partages() {
    /** @type {Record<String, Boolean>} */
    let partages = {};
    DONNEES_PARTAGEES.forEach((d) => (partages[d.cle] = SuiviMembres.partage(d.cle)));
    return partages;
  }
  /**
   * Case « Partagé » cochée ou décochée par le joueur : le
   * fichier le saura à la prochaine page ouverte, sans attendre le lendemain.
   *
   * @static
   * @method choisir
   * @param {String} cle
   * @param {Boolean} coche
   */
  static choisir(cle, coche) {
    SuiviMembres._garderChoix(CLE_PARTAGE, cle, coche);
    SuiviMembres._garder({ ...SuiviMembres.etat(), fait: false, essais: 0, essai: 0, raison: "" });
  }
  /**
   * @static
   * @method ordonnees
   * @return {Array<{cle: String, titre: String, libelle: String}>} DONNEES_PARTAGEES dans l'ordre de la vue « Stats membres »
   */
  static ordonnees() {
    let rang = (/** @type {{cle: String}} */ d) => {
      let i = ORDRE_STATS.indexOf(d.cle);
      return i < 0 ? ORDRE_STATS.length : i;
    };
    return [...DONNEES_PARTAGEES].sort((a, b) => rang(a) - rang(b));
  }
  /**
   * @static
   * @method titreCourt
   * @param {{cle: String, titre: String}} d
   * @return {String} titre de sa colonne et de sa case
   */
  static titreCourt(d) {
    return TITRES_COURTS_STATS[d.cle] || d.titre;
  }
  /**
   * La ligne de cases du partage, la même dans Préférences → Partage de
   * données et dans la vue « Stats membres » ; majCases les coche.
   *
   * @static
   * @method casesPartage
   * @param {String} classe de chaque ligne
   * @return {String} HTML
   */
  static casesPartage(classe) {
    return `<div class='${classe}'><span class='gras'>Partagé :</span>${SuiviMembres.ordonnees()
      .map(
        (d) =>
          `<label class='o_partageCase'><input type='checkbox' data-partage='${d.cle}'/> ${SuiviMembres.titreCourt(d)}</label>`,
      )
      .join(
        "",
      )}</div><div class='${classe} o_partageAutorisation' style='display:none'><span class='o_partageAutorisationEtat'></span> <button type='button' class='o_button o_partagePrevenir'></button></div>`;
  }
  /**
   * @private
   * @static
   * @param {String} texte
   * @return {String} lettres et chiffres seuls, minuscules sans accent : « FdF HB » → « fdfhb »
   */
  static _alnum(texte) {
    return SuiviMembres._nom(texte).replace(/[^a-z0-9]/g, "");
  }
  /**
   * @static
   * @method cleColonne
   * @param {String} texte colonne écrite dans la section des autorisations
   * @return {String} clé de DONNEES_PARTAGEES (titre court, titre ou clé, sans
   *   tenir compte de la casse, des accents ni des espaces), "" si inconnue
   */
  static cleColonne(texte) {
    let n = SuiviMembres._alnum(texte),
      d = DONNEES_PARTAGEES.find((d) =>
        [d.cle, d.titre, SuiviMembres.titreCourt(d)].some((t) => SuiviMembres._alnum(t) == n),
      );
    return n && d ? d.cle : "";
  }
  /**
   * Informations qu'un joueur montre aux autres membres, d'après sa ligne de
   * la section « Autorisation de partage » du sujet des réglages (dernière
   * lecture, sans requête).
   *
   * @static
   * @method autorisees
   * @param {String} pseudo
   * @param {any} [reglages] ReglagesAlliance.reglages()
   * @return {Array<String>|null} clés, dans l'ordre de DONNEES_PARTAGEES ; null sans ligne
   */
  static autorisees(pseudo, reglages = ReglagesAlliance.reglages()) {
    let entree = ((reglages && reglages.autorisations) || {})[
      String(pseudo || "")
        .trim()
        .toLowerCase()
    ];
    if (!entree || !Array.isArray(entree.colonnes)) return null;
    let cles = entree.colonnes.map((/** @type {String} */ c) => SuiviMembres.cleColonne(c));
    return DONNEES_PARTAGEES.map((d) => d.cle).filter((c) => cles.includes(c));
  }
  /**
   * @static
   * @method colonnesInconnues
   * @param {any} [reglages] ReglagesAlliance.reglages()
   * @return {Array<String>} colonnes de la section que l'extension ne reconnaît pas
   */
  static colonnesInconnues(reglages = ReglagesAlliance.reglages()) {
    /** @type {Array<String>} */
    let inconnues = [];
    Object.values((reglages && reglages.autorisations) || {}).forEach((/** @type {any} */ e) =>
      (e.colonnes || []).forEach((/** @type {String} */ c) => {
        if (!SuiviMembres.cleColonne(c) && !inconnues.includes(c)) inconnues.push(c);
      }),
    );
    return inconnues;
  }
  /**
   * @static
   * @method ligneAutorisation
   * @param {String} pseudo
   * @param {Array<String>} cles informations montrées
   * @return {String} la ligne à écrire dans la section : « Pseudo : TdP, CdF, VA »
   */
  static ligneAutorisation(pseudo, cles) {
    return `${pseudo} : ${DONNEES_PARTAGEES.filter((d) => cles.includes(d.cle))
      .map((d) => SuiviMembres.titreCourt(d))
      .join(", ")}`.trim();
  }
  /**
   * @static
   * @method responsable
   * @param {any} [reglages] ReglagesAlliance.reglages()
   * @return {String} pseudo de la ligne « Responsable des stats membres », "" sans elle
   */
  static responsable(reglages = ReglagesAlliance.reglages()) {
    return String(((reglages && reglages.responsableStats) || [])[0] || "");
  }
  /**
   * @private
   * @static
   * @return {{ligne: String, le: Number}|null} dernière demande envoyée par ce joueur
   */
  static _demande() {
    let d = Utils.lireStockage(CLE_DEMANDE_PARTAGE)[SuiviMembres._pseudo()];
    return d && typeof d.ligne == "string" ? d : null;
  }
  /**
   * Ce que les réglages de l'alliance autorisent pour ce joueur, comparé à ses
   * cases, et la demande déjà envoyée.
   *
   * @static
   * @method etatAutorisation
   * @return {{souhaits: Array<String>, autorisees: Array<String>|null, ligne: String, qui: String, egal: Boolean, envoyee: Boolean, demande: any}}
   */
  static etatAutorisation() {
    let reglages = ReglagesAlliance.reglages(),
      souhaits = DONNEES_PARTAGEES.map((d) => d.cle).filter((c) => SuiviMembres.partage(c)),
      autorisees = SuiviMembres.autorisees(monProfil.pseudo, reglages),
      ligne = SuiviMembres.ligneAutorisation(String(monProfil.pseudo || ""), souhaits),
      demande = SuiviMembres._demande();
    return {
      souhaits,
      autorisees,
      ligne,
      qui: SuiviMembres.responsable(reglages),
      egal: !!autorisees && autorisees.join() == souhaits.join(),
      envoyee: !!demande && demande.ligne == ligne,
      demande,
    };
  }
  /**
   * Ligne sous les cases : ce que les réglages de l'alliance autorisent, et
   * le bouton qui prévient le responsable des stats membres quand les cases
   * en diffèrent. Cachée sans réglages lus (ou case « Sans config alliance »).
   *
   * @static
   * @method majAutorisation
   * @param {String} [message] résultat du dernier clic
   * @param {Boolean} [erreur]
   */
  static majAutorisation(message = "", erreur = false) {
    let $blocs = $(".o_partageAutorisation");
    if (!$blocs.length) return;
    if (Utils.sansConfigAlliance() || !ReglagesAlliance.garde()) return void $blocs.hide();
    let e = SuiviMembres.etatAutorisation(),
      qui = e.qui || "le responsable des stats membres",
      // titres courts, dans l'ordre de la ligne à écrire dans le forum
      titres = (/** @type {Array<String>} */ cles) => {
        let t = DONNEES_PARTAGEES.filter((d) => cles.includes(d.cle)).map((d) =>
          SuiviMembres.titreCourt(d),
        );
        return t.length > 1 ? `${t.slice(0, -1).join(", ")} et ${t[t.length - 1]}` : t[0] || "rien";
      },
      texte = !e.autorisees
        ? `Tu n'es pas encore dans les autorisations de partage de l'alliance : les autres membres ne voient pas tes statistiques, ni toi les leurs. Demande à ${qui} de t'ajouter au suivi.`
        : e.egal
          ? `Réglages de l'alliance : tu montres ${titres(e.autorisees)} aux autres membres, comme tes cases.`
          : `Réglages de l'alliance : tu montres ${titres(e.autorisees)} aux autres membres. Tes cases diffèrent : préviens ${qui}.`;
    if (e.envoyee && !e.egal && e.demande)
      texte += ` Demande envoyée le ${moment(e.demande.le).format("DD/MM [à] HH[h]mm")}, en attente de la mise à jour des réglages.`;
    $blocs.show();
    $blocs
      .find(".o_partageAutorisationEtat")
      .text(message || texte)
      .toggleClass("red", !!message && erreur);
    $blocs
      .find(".o_partagePrevenir")
      .text(`Prévenir ${e.qui || "le responsable"}`)
      .prop("disabled", e.egal || e.envoyee || SuiviMembres._prevenirEnCours)
      .attr(
        "title",
        e.egal
          ? "Tes cases correspondent déjà aux réglages de l'alliance."
          : e.envoyee
            ? "Demande déjà envoyée pour ces cases."
            : `Envoie au Google Sheet des stats membres la ligne « ${e.ligne} », que ${qui} recopie dans le sujet « ${TITRE_REGLAGES} ».`,
      );
  }
  /**
   * Prévient le responsable des stats membres que les cases du joueur ont
   * changé : une demande au script du fichier (onglet « Demandes de partage »,
   * et Discord si le propriétaire du fichier l'a réglé), au clic du joueur.
   *
   * @static
   * @method prevenir
   * @return {Promise<any>} réponse du script ; rejetée avec un message
   */
  static prevenir() {
    let e = SuiviMembres.etatAutorisation();
    return SuiviMembres.adresse()
      .then(
        ({ url, manque }) => {
          if (!url) throw new Error(SuiviMembres.sansAdresse(manque));
          return ExportRapports.requete(url, "POST", {
            demandePartage: {
              joueur: monProfil.pseudo,
              partages: SuiviMembres.partages(),
              version: VERSION,
            },
          });
        },
        () => {
          throw new Error("le forum de l'alliance n'a pas pu être lu, réessaie dans un instant");
        },
      )
      .then((/** @type {any} */ r) => {
        if (!r || !r.ok) throw new Error("réponse inattendue du script");
        let demandes = Utils.lireStockage(CLE_DEMANDE_PARTAGE);
        demandes[SuiviMembres._pseudo()] = { ligne: e.ligne, le: Horloge.maintenant() };
        try {
          localStorage.setItem(CLE_DEMANDE_PARTAGE, JSON.stringify(demandes));
        } catch (err) {}
        Journal.info(
          JOURNAL_SUIVI,
          "demande de mise à jour des autorisations de partage envoyée",
          `${r.deja ? "déjà en attente dans le fichier" : "notée dans le fichier"} ; Discord : ${r.discord || "?"}`,
        );
        return r;
      })
      .catch((err) => {
        let message = String((err && err.message) || err);
        if (/requête invalide/.test(message))
          message =
            "le script du Google Sheet « Stats membres » n'est pas à jour, son propriétaire doit le redéployer (nouvelle version)";
        throw new Error(message);
      });
  }
  /**
   * Coche les cases du partage de la page d'après les choix gardés ;
   * l'info-bulle dit l'information. Les lignes d'autorisation suivent.
   *
   * @static
   * @method majCases
   */
  static majCases() {
    let libelle = (/** @type {String} */ cle) =>
      (DONNEES_PARTAGEES.find((d) => d.cle == cle) || { libelle: cle }).libelle;
    $("input[data-partage]").each((/** @type {Number} */ i, /** @type {any} */ c) => {
      let cle = String(c.dataset.partage);
      c.checked = SuiviMembres.partage(cle);
      $(c).parent().attr("title", libelle(cle));
    });
    SuiviMembres.majAutorisation();
  }
  /**
   * Une case du partage changée, dans la vue ou les Préférences : le choix est
   * gardé, toutes les cases de la page suivent, puis l'événement
   * « o_partageChoisi » est lancé sur le document. Branché une fois.
   *
   * @static
   * @method brancherCases
   */
  static brancherCases() {
    $(document)
      .off("change.o_partage")
      .on("change.o_partage", "input[data-partage]", (/** @type {any} */ e) => {
        let c = e.currentTarget;
        SuiviMembres.choisir(String(c.dataset.partage), c.checked);
        SuiviMembres.majCases();
        $(document).trigger("o_partageChoisi");
      })
      .off("click.o_partagePrevenir")
      .on("click.o_partagePrevenir", ".o_partagePrevenir", (/** @type {any} */ e) => {
        e.preventDefault();
        if (SuiviMembres._prevenirEnCours) return;
        SuiviMembres._prevenirEnCours = true;
        SuiviMembres.majAutorisation("Envoi de la demande…");
        SuiviMembres.prevenir().then(
          (r) => {
            SuiviMembres._prevenirEnCours = false;
            let qui = SuiviMembres.responsable() || "le responsable des stats membres";
            SuiviMembres.majAutorisation(
              r.deja
                ? `Demande déjà en attente : ${qui} la verra dans le Google Sheet.`
                : `Demande envoyée : ${qui} mettra à jour les réglages de l'alliance.`,
            );
          },
          (err) => {
            SuiviMembres._prevenirEnCours = false;
            SuiviMembres.majAutorisation(`Demande non envoyée : ${err.message}.`, true);
          },
        );
      });
  }
  /**
   * @static
   * @method jour
   * @return {String} jour du serveur, "AAAA-MM-JJ"
   */
  static jour() {
    return Horloge.serveur().format("YYYY-MM-DD");
  }
  /**
   * @private
   * @static
   * @return {String}
   */
  static _pseudo() {
    return String(monProfil.pseudo || "").toLowerCase();
  }
  /**
   * @static
   * @method etat
   * @return {any} suivi du joueur dans ce navigateur : {jour, fait, essais, essai, raison,
   *   incomplet (informations envoyées sans valeur), annonce, envoi}
   */
  static etat() {
    let e = Utils.lireStockage(CLE_SUIVI_MEMBRES)[SuiviMembres._pseudo()];
    return e && typeof e == "object" ? e : {};
  }
  /**
   * @private
   * @static
   * @param {any} etat
   */
  static _garder(etat) {
    let tous = Utils.lireStockage(CLE_SUIVI_MEMBRES);
    tous[SuiviMembres._pseudo()] = etat;
    try {
      localStorage.setItem(CLE_SUIVI_MEMBRES, JSON.stringify(tous));
    } catch (e) {}
  }
  /**
   * Adresse du script du fichier de l'alliance : ligne « Google Sheet des stats
   * membres » du sujet des réglages de l'alliance.
   *
   * @static
   * @method adresse
   * @param {"garde"|"sujet"|"tout"} [lecture] voir ReglagesAlliance.charger
   * @return {Promise<{url: String, manque: String}>} sans adresse, ce qui manque :
   *   "section" (cachée absente ou invisible pour le grade), "sujet", "ligne" ou
   *   "adresse" (ligne présente, adresse illisible) ; rejetée si le forum ne se lit pas
   */
  static adresse(lecture = "garde") {
    return ReglagesAlliance.charger({}, lecture).then((r) =>
      !r.section
        ? { url: "", manque: "section" }
        : !r.sujet
          ? { url: "", manque: "sujet" }
          : r.reglages.feuilleStats
            ? { url: r.reglages.feuilleStats, manque: "" }
            : { url: "", manque: r.reglages.lignes.includes("feuilleStats") ? "adresse" : "ligne" },
    );
  }
  /**
   * @private
   * @static
   * @param {String} texte nom d'une construction ou d'une recherche
   * @return {String} minuscules sans accent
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
   * Niveaux d'une page Construction ou Laboratoire, par nom.
   *
   * @static
   * @method niveaux
   * @param {any} $page jQuery
   * @return {Record<String, Number>} {"couveuse": 14, "etable a pucerons": 0…}
   */
  static niveaux($page) {
    /** @type {Record<String, Number>} */
    let niveaux = {};
    $page.find(".ligneAmelioration").each((/** @type {Number} */ i, /** @type {Element} */ elt) => {
      let nom = SuiviMembres._nom($(elt).find("h2").first().text()),
        niveau = parseInt(
          (/\d+/.exec($(elt).find(".niveau_amelioration").first().text()) || [])[0],
        );
      if (nom && !isNaN(niveau)) niveaux[nom] = niveau;
    });
    return niveaux;
  }
  /**
   * Niveaux lus par nom (niveaux) dans l'ordre d'une liste du jeu
   * (CONSTRUCTION, RECHERCHE) : un nom absent de la page garde son ancien
   * niveau, -1 s'il n'en avait pas. Une page Construction ou Laboratoire sans
   * la liste (une confirmation…) n'efface donc rien, et une ligne en plus ou en
   * moins ne décale pas les autres.
   *
   * @static
   * @method ranger
   * @param {Record<String, Number>} niveaux (niveaux)
   * @param {Array<String>} noms
   * @param {Array<any>} anciens
   * @return {Array<Number>}
   */
  static ranger(niveaux, noms, anciens) {
    return noms.map((nom, i) => {
      let lu = niveaux[SuiviMembres._nom(nom)],
        ancien = (anciens || [])[i];
      return lu != null ? lu : Number.isInteger(ancien) ? ancien : -1;
    });
  }
  /**
   * Niveaux d'une page Construction ou Laboratoire : la page ouverte si c'est
   * elle, sinon lue dans le jeu une fois par page ouverte (le relevé et le
   * profil du site de suivi des convois, ProfilConvois, partagent la lecture).
   *
   * @static
   * @method niveauxDe
   * @param {String} chemin "/construction.php" ou "/laboratoire.php"
   * @param {{chantier?: any, recherche?: any} | null} [vu] reçoit le chantier
   *   suivi en cours d'une page lue dans le jeu : construction (« chantier ») ou
   *   recherche (« recherche »)
   * @return {Promise<Record<String, Number>>}
   */
  static niveauxDe(chemin, vu = null) {
    if (location.pathname.toLowerCase() == chemin)
      return Promise.resolve(SuiviMembres.niveaux($(document.body)));
    let t =
      chemin == SUIVI_CHANTIERS.recherche.page
        ? SUIVI_CHANTIERS.recherche
        : SUIVI_CHANTIERS.construction;
    if (!SuiviMembres._lues[chemin])
      SuiviMembres._lues[chemin] = SuiviMembres._html(chemin)
        .then(Utils.parseHtml)
        .then(($page) => ({
          niveaux: SuiviMembres.niveaux($page),
          chantier: SuiviMembres.chantierDe($page, Horloge.maintenant(), t.suivis),
        }));
    return SuiviMembres._lues[chemin].then((lue) => {
      if (vu) vu[t.etat] = lue.chantier;
      return lue.niveaux;
    });
  }
  /**
   * @private
   * @static
   * @param {String} nom construction ou recherche en cours, telle que le jeu l'affiche
   * @param {Number} secondes temps restant
   * @param {Number} instant heure du serveur à la lecture
   * @param {Record<String, String>} [suivis] clé → nom dans le jeu
   * @return {{cle: String, fin: Number} | null} null si ce n'est pas un niveau suivi
   */
  static _chantier(nom, secondes, instant, suivis = SUIVI_CONSTRUCTIONS) {
    let construction = SuiviMembres._nom(nom),
      cle = Object.keys(suivis).find((c) => construction.includes(suivis[c]));
    return cle && secondes > 0 ? { cle, fin: instant + secondes * 1000 } : null;
  }
  /**
   * Construction suivie en cours, d'après une page Construction telle que le
   * jeu l'écrit (« - Etable à pucerons 3 se termine dans : », chrono `reste`) ;
   * recherche suivie en cours, d'après une page Laboratoire écrite de même
   * (supposé : pas de page enregistrée avec une recherche en cours).
   *
   * @static
   * @method chantierDe
   * @param {any} $page jQuery
   * @param {Number} instant heure du serveur à la lecture
   * @param {Record<String, String>} [suivis] SUIVI_CONSTRUCTIONS ou SUIVI_RECHERCHES
   * @return {{cle: String, fin: Number} | null}
   */
  static chantierDe($page, instant, suivis = SUIVI_CONSTRUCTIONS) {
    /** @type {{cle: String, fin: Number} | null} */
    let chantier = null;
    $page.find("#centre > strong").each((/** @type {Number} */ i, /** @type {Element} */ elt) => {
      let secondes = parseInt(
        ($(elt)
          .children("script")
          .text()
          .match(/reste\((\d+),/) || [])[1],
      );
      chantier = chantier || SuiviMembres._chantier($(elt).text(), secondes, instant, suivis);
    });
    return chantier;
  }
  /**
   * Compte+ : construction (ou recherche) suivie en cours d'après l'encart du
   * jeu, présent sur chaque page (nom et secondes restantes), sans requête.
   *
   * @static
   * @method chantierEncart
   * @param {Number} instant heure du serveur à la lecture
   * @param {String} [ligne] "#ligne_construction" ou "#ligne_recherche"
   * @param {Record<String, String>} [suivis] SUIVI_CONSTRUCTIONS ou SUIVI_RECHERCHES
   * @return {{cle: String, fin: Number} | null | undefined} undefined sans cet encart
   */
  static chantierEncart(instant, ligne = "#ligne_construction", suivis = SUIVI_CONSTRUCTIONS) {
    let $ligne = $(ligne);
    if (!$ligne.length) return undefined;
    return SuiviMembres._chantier(
      $ligne.find("td").eq(1).text(),
      parseInt(
        ($ligne
          .find("script")
          .text()
          .match(/resteTemps\((\d+)/) || [])[1],
      ),
      instant,
      suivis,
    );
  }
  /**
   * @private
   * @static
   * @param {{cle: String, fin: Number} | undefined} avant construction suivie jusqu'ici
   * @param {{cle: String, fin: Number} | null | undefined} vue celle que la page
   *   affiche ; undefined quand la page ne le dit pas
   * @param {Number} instant
   * @return {Boolean} la construction suivie est terminée
   */
  static _finie(avant, vue, instant) {
    if (!avant) return false;
    // la page ne dit rien : à l'heure prévue, passée de l'écart toléré
    if (vue === undefined) return avant.fin + SUIVI_ECART_FIN <= instant;
    // la page dit ce qui se construit : terminée si ce n'est plus elle, vers
    // l'heure prévue (plus tôt, elle a été annulée)
    return (
      avant.fin - SUIVI_ECART_FIN <= instant &&
      !(vue && vue.cle == avant.cle && Math.abs(vue.fin - avant.fin) < SUIVI_ECART_FIN)
    );
  }
  /**
   * Ce que la page ouverte dit d'un chantier suivi (construction ou
   * recherche), sans requête : les niveaux affichés (sur sa page), le chantier
   * suivi jusqu'ici, celui que la page affiche (encart Compte+ du jeu, ou sa
   * page ; undefined quand la page ne le dit pas) et si le premier est terminé.
   *
   * @static
   * @method chantierVu
   * @param {"construction"|"recherche"} type clé de SUIVI_CHANTIERS
   * @param {Number} instant heure du serveur
   * @return {{niveaux: Record<String, Number>, avant: any, vue: any, finie: Boolean}}
   */
  static chantierVu(type, instant) {
    let t = SUIVI_CHANTIERS[type],
      surPage = location.pathname.toLowerCase() == t.page,
      niveaux = surPage ? SuiviMembres.niveaux($(document.body)) : {},
      avant = SuiviMembres.etat()[t.etat],
      vue = SuiviMembres.chantierEncart(instant, t.encart, t.suivis);
    if (vue === undefined && surPage)
      vue = SuiviMembres.chantierDe($(document.body), instant, t.suivis);
    return { niveaux, avant, vue, finie: SuiviMembres._finie(avant, vue, instant) };
  }
  /**
   * @static
   * @method constructionVue
   * @param {Number} instant heure du serveur
   * @return {ReturnType<typeof SuiviMembres.chantierVu>} la construction (chantierVu)
   */
  static constructionVue(instant) {
    return SuiviMembres.chantierVu("construction", instant);
  }
  /**
   * Niveaux suivis changés depuis un envoi : sur la page du chantier, niveau
   * affiché différent de celui envoyé ; ailleurs, chantier suivi terminé
   * après l'envoi.
   *
   * @static
   * @method niveauxChanges
   * @param {ReturnType<typeof SuiviMembres.chantierVu>} vu
   * @param {Record<String, Number>} envoyes niveaux envoyés, par clé de `suivis`
   * @param {Number} [depuis] heure de l'envoi
   * @param {Record<String, String>} [suivis] clé → nom dans le jeu ; par défaut
   *   ceux du profil du site de suivi des convois
   * @return {Array<String>} clés de `suivis`
   */
  static niveauxChanges(vu, envoyes, depuis, suivis = SUIVI_NIVEAUX_SUIVIS) {
    return Object.keys(suivis).filter((c) => {
      let affiche = vu.niveaux[suivis[c]];
      if (affiche != null && envoyes[c] != null) return affiche != envoyes[c];
      return vu.finie && vu.avant.cle == c && !(depuis != null && depuis >= vu.avant.fin);
    });
  }
  /**
   * Niveau de SUIVI_CONSTRUCTIONS ou SUIVI_RECHERCHES changé depuis le relevé
   * du jour : ce relevé est marqué à refaire, et lancer() le refait sur cette
   * page. Le changement se voit sans requête (chantierVu) : sur la page
   * Construction ou Laboratoire, au niveau affiché, différent du dernier
   * envoyé ; ailleurs, à la fin d'un chantier suivi (encart Compte+ du jeu,
   * page ouverte ou lue par un relevé). À appeler à l'ouverture de chaque
   * page, avant que son module ne la modifie et après ProfilConvois.observer(),
   * qui lit la construction suivie avant qu'elle ne soit oubliée ici ; rien
   * n'est lu dans le jeu ni envoyé ici.
   *
   * @static
   * @method observer
   */
  static observer() {
    if (!SuiviMembres._pseudo() || !Utils.alliance) return;
    let etat = SuiviMembres.etat(),
      instant = Horloge.maintenant(),
      envoyes = (etat.envoi && etat.envoi.niveaux) || {},
      depuis = etat.envoi && etat.envoi.instant,
      /** @type {Array<String>} */
      changes = [],
      /** @type {Record<String, any>} */
      chantiers = {},
      bouge = false;
    Object.keys(SUIVI_CHANTIERS).forEach((type) => {
      let t = SUIVI_CHANTIERS[type],
        vu = SuiviMembres.chantierVu(/** @type {any} */ (type), instant),
        chantier = vu.vue !== undefined ? vu.vue : vu.finie ? null : vu.avant;
      changes.push(...SuiviMembres.niveauxChanges(vu, envoyes, depuis, t.suivis));
      chantiers[t.etat] = chantier || undefined;
      bouge = bouge || JSON.stringify(chantier || null) != JSON.stringify(vu.avant || null);
    });
    let refaire =
      changes.length > 0 && etat.jour == SuiviMembres.jour() && etat.fait && !etat.raison;
    if (!refaire && !bouge) return;
    if (refaire)
      Journal.info(
        JOURNAL_SUIVI,
        "niveau changé depuis le relevé du jour : relevé à refaire",
        changes.map((c) => NOMS_NIVEAUX_SUIVIS[c] || c).join(", "),
      );
    SuiviMembres._garder({
      ...etat,
      ...(refaire ? { fait: false, essais: 0, essai: 0 } : {}),
      ...chantiers,
    });
  }
  /**
   * Armée complète (garnison et troupes parties), d'après la page Reine ;
   * sans Compte+, reconstituée (_armeeSansComptePlus).
   *
   * @private
   * @static
   * @return {Promise<Array<Number>>} nombres par unité, ordre d'Armee.unite
   */
  static _armee() {
    return Utils.lireReine().then((/** @type {any} */ reine) => {
      if (!reine.reine && reine.sansComptePlus) return SuiviMembres._armeeSansComptePlus();
      if (!reine.reine) throw new Error(`page Reine illisible (${reine.raison})`);
      let unites = Utils.armeeReine(reine.brut, null);
      if (unites) return unites;
      // lignes de la page Reine sans nom d'unité : rangs des unités débloquées, page Armée
      return Promise.resolve($.get(location.origin + "/Armee.php")).then((html) => {
        let parRang = Utils.armeeReine(reine.brut, Armee.debloquees(html));
        if (!parRang) {
          // ce qu'il faut pour reconnaître une écriture inconnue (envoyé avec le journal)
          Journal.erreur(
            JOURNAL_SUIVI,
            "unités de la page Reine non reconnues",
            Utils.diagnosticReine(reine.brut, String(html)),
          );
          throw new Error("unités de la page Reine non reconnues");
        }
        return parRang;
      });
    });
  }
  /**
   * Nombre total d'ouvrières de la page Reine (celles parties en convoi
   * comprises), page lue une fois par page ouverte (Utils.lireReine) ; sans
   * Compte+, reconstitué (_ouvrieresSansComptePlus).
   *
   * @static
   * @method ouvrieres
   * @return {Promise<Number>}
   */
  static ouvrieres() {
    return Utils.lireReine().then((/** @type {any} */ reine) => {
      if (reine.reine) return reine.ouvrieres;
      if (reine.sansComptePlus) return SuiviMembres._ouvrieresSansComptePlus();
      throw new Error(`page Reine illisible (${reine.raison})`);
    });
  }
  /**
   * Page du jeu lue une fois par page ouverte, partagée par le relevé, le profil
   * du site de suivi des convois et le bloc « Déblocage ».
   *
   * @static
   * @param {String} chemin page du jeu
   * @return {Promise<String>} son HTML
   */
  static _html(chemin) {
    let cle = "html " + chemin;
    if (!SuiviMembres._lues[cle])
      SuiviMembres._lues[cle] = Promise.resolve($.get(location.origin + chemin));
    return SuiviMembres._lues[cle];
  }
  /**
   * Sans Compte+ : Utils.ouvrieresAvecConvois sur la page Convois, avec le
   * niveau d'étable de la page Construction.
   *
   * @private
   * @static
   * @return {Promise<Number>}
   */
  static _ouvrieresSansComptePlus() {
    return Promise.all([
      SuiviMembres.niveauxDe("/construction.php"),
      SuiviMembres._html("/commerce.php"),
    ]).then(([niveaux, html]) => {
      let $page = Utils.parseHtml(html),
        etable = niveaux[SUIVI_NIVEAUX_SUIVIS.puceron];
      if (etable == null) throw new Error(`niveau introuvable : ${SUIVI_NIVEAUX_SUIVIS.puceron}`);
      let total = Utils.ouvrieresAvecConvois($page, Utils.parOuvriere(etable));
      if (!$page.find("#centre").length || isNaN(total))
        throw new Error("page Convois illisible (ouvrières sans Compte+)");
      return total;
    });
  }
  /**
   * Sans Compte+, aucune page ne donne les troupes parties : garnison de la
   * page Armée et troupes parties en chasse ou en attaque connues de ce
   * navigateur (TroupesDehors, mémorisées à l'envoi). Une chasse ou une attaque
   * en cours dont elles sont inconnues (lancée ailleurs) fait échouer le
   * relevé (ARMEE_INCOMPLETE), refait plus tard comme pour une page illisible :
   * jamais d'armée comptée en moins.
   *
   * @private
   * @static
   * @return {Promise<Array<Number>>} nombres par unité, ordre d'Armee.unite
   */
  static _armeeSansComptePlus() {
    return Promise.all([
      SuiviMembres._html("/Armee.php"),
      SuiviMembres._html("/Ressources.php"),
    ]).then(([htmlArmee, htmlRessources]) => {
      if (!/Troupes en Garnison/i.test(htmlArmee))
        throw new Error("page Armée illisible (armée sans Compte+)");
      let $ressources = Utils.parseHtml(htmlRessources);
      if (!$ressources.find("#quantite_tdc").length)
        throw new Error("page Ressources illisible (armée sans Compte+)");
      // un renfort (sans cible) n'est pas une troupe du joueur
      let attaques = AttaqueLancee.extraireLignes(Utils.parseHtml(htmlArmee)).filter(
        (/** @type {any} */ l) => l.cible,
      );
      TroupesDehors.synchroniserAttaques(attaques);
      let liste = TroupesDehors.synchroniserChasses($ressources),
        connue = (/** @type {String} */ type, /** @type {Number} */ id) =>
          liste.some((t) => t.type == type && t.id == id),
        inconnues =
          attaques.filter((/** @type {any} */ l) => !connue("attaque", l.id)).length +
          TroupesDehors.lignesChasses($ressources).filter((l) => !connue("chasse", l.id)).length;
      if (inconnues) {
        let erreur = new Error(
          `${inconnues} chasse(s) ou attaque(s) en cours aux troupes inconnues sans Compte+ (lancées depuis un autre navigateur) : armée incomplète`,
        );
        erreur.name = ARMEE_INCOMPLETE;
        throw erreur;
      }
      let dehors = TroupesDehors.total();
      return new Armee()
        .chargeData(htmlArmee)
        .unite.map((/** @type {Number} */ n, /** @type {Number} */ i) => n + dehors[i]);
    });
  }
  /**
   * Valeurs des informations demandées ; seules les pages utiles sont lues.
   *
   * @static
   * @method relever
   * @param {Record<String, Boolean>} partages informations à relever
   * @param {{chantier?: any, recherche?: any} | null} [vu] reçoit la construction
   *   et la recherche suivies en cours, si leur page est lue dans le jeu
   * @return {Promise<Record<String, Number>>} rejetée si une valeur demandée ne se lit pas
   */
  static relever(partages, vu = null) {
    let utile = (/** @type {Array<String>} */ cles) => cles.some((c) => partages[c]);
    return Promise.all([
      utile(SUIVI_CONSTRUCTION) ? SuiviMembres.niveauxDe("/construction.php", vu) : null,
      utile(SUIVI_LABORATOIRE) ? SuiviMembres.niveauxDe("/laboratoire.php", vu) : null,
      utile(SUIVI_ARMEE) ? SuiviMembres._armee() : null,
      utile(SUIVI_REINE) ? SuiviMembres.ouvrieres() : null,
    ]).then(([construction, recherche, unites, ouvrieres]) => {
      let niveau = (/** @type {any} */ niveaux, /** @type {String} */ nom) => {
          if (!niveaux || niveaux[nom] == null) throw new Error(`niveau introuvable : ${nom}`);
          return niveaux[nom];
        },
        armee = new Armee(),
        /** @type {Record<String, () => Number>} */
        valeurs = {
          tdp: () =>
            niveau(construction, "couveuse") +
            niveau(construction, "solarium") +
            niveau(recherche, "technique de ponte"),
          cdf: () => armee.getSommeUnite(),
          fdfHB: () => armee.getBaseAtt(),
          fdfAB: () => armee.getTotalAtt(niveau(recherche, "armes")),
          va: () => niveau(recherche, "vitesse d'attaque"),
          vc: () => niveau(recherche, "vitesse de chasse"),
          puceron: () => niveau(construction, "etable a pucerons"),
          champignonniere: () => niveau(construction, "champignonniere"),
          ouvrieres: () => Number(ouvrieres),
        },
        /** @type {Record<String, Number>} */
        donnees = {};
      if (unites) armee.unite = unites;
      DONNEES_PARTAGEES.forEach((d) => {
        if (partages[d.cle]) donnees[d.cle] = valeurs[d.cle]();
      });
      return donnees;
    });
  }
  /**
   * @static
   * @method envoyer
   * @param {String} url adresse du script du fichier
   * @param {String} jour "AAAA-MM-JJ"
   * @param {Record<String, Number>} donnees
   * @param {Record<String, Boolean>} partages
   * @return {Promise<any>} rejetée avec un message si le fichier refuse ou ne répond pas
   */
  static envoyer(url, jour, donnees, partages) {
    return ExportRapports.requete(url, "POST", {
      suivi: { joueur: monProfil.pseudo, jour, donnees, partages, version: VERSION },
    }).then((r) => {
      if (!r.ok) throw new Error("réponse inattendue du script");
      return r;
    });
  }
  /**
   * Relevé du jour, s'il reste à faire : appelé à chaque page ouverte, il ne
   * lit et n'envoie quelque chose qu'à la première du jour, puis à celle où
   * observer() a vu un niveau suivi changer (ou, après un échec, à une page
   * ouverte au moins SUIVI_PAUSE_ESSAIS plus tard, SUIVI_ESSAIS_PAR_JOUR fois
   * au plus). Toutes les informations sont relevées, les cases du joueur
   * envoyées comme son souhait. La première fois, le joueur est prévenu et rien
   * n'est envoyé : l'envoi se fait à la page suivante.
   *
   * @static
   * @method lancer
   * @param {Boolean} [maintenant] bouton « Envoyer maintenant » : sans attendre le lendemain
   * @return {Promise<String>} "sans alliance", "attente", "sans sujet", "annonce", "envoyé" ou "échec"
   */
  static lancer(maintenant = false) {
    if (!SuiviMembres._pseudo() || !Utils.alliance) return Promise.resolve("sans alliance");
    // bouton « Envoyer maintenant » : les pages lues à l'ouverture de cette page ont pu changer
    if (maintenant) SuiviMembres._lues = {};
    let jour = SuiviMembres.jour(),
      instant = Horloge.maintenant(),
      etat = SuiviMembres.etat();
    if (etat.jour != jour)
      etat = {
        annonce: etat.annonce,
        envoi: etat.envoi,
        chantier: etat.chantier,
        jour,
        fait: false,
        essais: 0,
        essai: 0,
      };
    // « rien aujourd'hui » conclu par une autre version du script : à revoir (« non autorisé » :
    // la 1.134.0 réservait l'envoi à une liste de joueurs, cet état peut rester ce jour-là)
    if ((etat.raison == "sans sujet" || etat.raison == "non autorisé") && etat.version !== VERSION)
      etat = { ...etat, fait: false, essais: 0, essai: 0, raison: "" };
    if (
      !maintenant &&
      (etat.fait ||
        etat.essais >= SUIVI_ESSAIS_PAR_JOUR ||
        instant - (etat.essai || 0) < SUIVI_PAUSE_ESSAIS)
    )
      return Promise.resolve("attente");
    // noté avant les lectures : une page quittée en route ne relance pas tout à la suivante
    etat = {
      ...etat,
      essais: (etat.essais || 0) + 1,
      essai: instant,
      raison: "",
      incomplet: undefined,
    };
    SuiviMembres._garder(etat);
    let partages = SuiviMembres.partages(),
      /** @type {Record<String, Boolean>} */
      tout = Object.fromEntries(DONNEES_PARTAGEES.map((d) => [d.cle, true])),
      dernierEssai = etat.essais >= SUIVI_ESSAIS_PAR_JOUR,
      /** @type {Array<String>} informations de l'armée laissées de côté */
      sansArmee = [],
      raisonArmee = "",
      fin = (/** @type {String} */ resultat, /** @type {any} */ suite) => {
        SuiviMembres._garder({ ...etat, ...suite });
        return resultat;
      };
    return SuiviMembres.adresse()
      .then(({ url, manque }) => {
        // ligne présente, adresse illisible (message en cours d'écriture, lecture
        // ratée) : un échec, repris plus tard comme les autres
        if (manque == "adresse") throw new Error(SuiviMembres.sansAdresse(manque));
        if (!url) {
          Journal.info(
            JOURNAL_SUIVI,
            manque == "section"
              ? "section cachée du forum introuvable ou invisible pour ton grade : rien n'est relevé aujourd'hui"
              : manque == "sujet"
                ? `pas de sujet « ${TITRE_REGLAGES} » dans la section cachée du forum : rien n'est relevé aujourd'hui`
                : `pas de ligne « ${REGLAGES_ALLIANCE.feuilleStats.nom} » dans le sujet « ${TITRE_REGLAGES} » : rien n'est relevé aujourd'hui`,
          );
          return fin("sans sujet", { fait: true, raison: "sans sujet", version: VERSION });
        }
        if (!etat.annonce && !maintenant) {
          SuiviMembres.annoncer(partages);
          return fin("annonce", { annonce: true, essais: 0, essai: 0 });
        }
        // avec l'encart Compte+, la page ouverte dit déjà ce qui se construit (observer)
        /** @type {{chantier?: any} | null} */
        let vu = $("#ligne_construction").length ? null : {};
        return (
          SuiviMembres.relever(tout, vu)
            .catch((e) => {
              if (!dernierEssai || !e || e.name != ARMEE_INCOMPLETE) throw e;
              // le fichier laisse ces cellules vides (sans couleur si partagées)
              sansArmee = [...SUIVI_ARMEE];
              raisonArmee = e.message;
              let reste = { ...tout };
              SUIVI_ARMEE.forEach((c) => (reste[c] = false));
              return SuiviMembres.relever(reste, vu);
            })
            .then((donnees) =>
              SuiviMembres.envoyer(url, jour, donnees, partages).then(() => donnees),
            )
            // niveaux des pages déjà lues par relever (sans nouvelle requête), pour observer()
            .then((donnees) =>
              Promise.all([
                SuiviMembres.niveauxDe(SUIVI_CHANTIERS.construction.page),
                SuiviMembres.niveauxDe(SUIVI_CHANTIERS.recherche.page),
              ]).then(([construction, recherche]) => ({ donnees, construction, recherche })),
            )
            .then(({ donnees, construction, recherche }) => {
              let cles = DONNEES_PARTAGEES.map((d) => d.cle).filter((c) => donnees[c] != null),
                /** @type {Record<String, Number>} */
                niveaux = {};
              Object.entries(SUIVI_CONSTRUCTIONS).forEach(
                ([c, nom]) => (niveaux[c] = construction[nom]),
              );
              Object.entries(SUIVI_RECHERCHES).forEach(([c, nom]) => (niveaux[c] = recherche[nom]));
              let partagees =
                DONNEES_PARTAGEES.filter((d) => partages[d.cle])
                  .map((d) => d.cle)
                  .join(", ") || "rien";
              if (sansArmee.length)
                Journal.info(
                  JOURNAL_SUIVI,
                  `relevé du ${jour} envoyé sans ${SuiviMembres._titres(sansArmee)} (dernier essai du jour)`,
                  `${raisonArmee} ; partagé : ${partagees}`,
                );
              else
                Journal.info(JOURNAL_SUIVI, `relevé du ${jour} envoyé`, `partagé : ${partagees}`);
              return fin("envoyé", {
                annonce: true,
                fait: true,
                incomplet: sansArmee.length ? sansArmee : undefined,
                envoi: { instant: Horloge.maintenant(), cles, niveaux },
                ...(vu && "chantier" in vu ? { chantier: vu.chantier || undefined } : {}),
                ...(vu && "recherche" in vu ? { recherche: vu.recherche || undefined } : {}),
              });
            })
        );
      })
      .catch((e) => {
        let raison = String((e && e.message) || "forum de l'alliance illisible");
        Journal.erreur(JOURNAL_SUIVI, `relevé du ${jour} non envoyé`, raison);
        return fin("échec", { raison });
      });
  }
  /**
   * @private
   * @static
   * @param {Array<String>} cles
   * @return {String} « TdP, CdF et VA »
   */
  static _titres(cles) {
    let titres = DONNEES_PARTAGEES.filter((d) => cles.includes(d.cle)).map((d) => d.titre);
    return titres.length > 1
      ? `${titres.slice(0, -1).join(", ")} et ${titres[titres.length - 1]}`
      : titres.join("");
  }
  /**
   * Prévient le joueur, avant le premier envoi : ce qui est envoyé, qui le
   * voit, et où dire ce qu'il souhaite montrer.
   *
   * @static
   * @method annoncer
   * @param {Record<String, Boolean>} partages
   */
  static annoncer(partages) {
    let titres = SuiviMembres._titres(DONNEES_PARTAGEES.map((d) => d.cle));
    $.toast({
      ...TOAST_INFO,
      heading: "Partage de données",
      text: `Une fois par jour, et quand le niveau de ta Champignonnière, de ton Étable à pucerons ou de ton TdP change, l'extension envoie tes statistiques au Google Sheet des stats membres de ton alliance : ${titres}. Les chefs les voient ; les autres membres voient ce que les réglages de l'alliance autorisent. Le premier envoi se fera à ta prochaine page. Tu dis ce que tu souhaites montrer aux autres membres dans <a href='#' class='o_ouvrirPartage'>Préférences → Partage de données</a>.`,
      hideAfter: false,
      allowToastClose: true,
    });
    SuiviMembres.lierPreferences();
  }
  /**
   * Les liens « Préférences → Partage de données » des annonces (classe
   * o_ouvrirPartage) ouvrent cet onglet.
   *
   * @static
   * @method lierPreferences
   */
  static lierPreferences() {
    $(document)
      .off("click.o_ouvrirPartage")
      .on("click.o_ouvrirPartage", ".o_ouvrirPartage", (e) => {
        e.preventDefault();
        BoiteParametre.ouvrirOnglet("Partage");
      });
  }
  /**
   * Ce qui a empêché le relevé d'aujourd'hui dans ce navigateur, pour l'onglet
   * des Préférences.
   *
   * @static
   * @method probleme
   * @return {String} texte, vide quand rien ne l'a empêché
   */
  static probleme() {
    let e = SuiviMembres.etat();
    if (e.jour != SuiviMembres.jour()) return "";
    if (!e.fait && e.raison)
      return `Aujourd'hui, le relevé n'a pas pu être envoyé : ${e.raison}. Nouvel essai à une page ouverte plus tard (${numeral(SUIVI_ESSAIS_PAR_JOUR).format()} essais par jour au plus).`;
    if (e.raison == "sans sujet")
      return `Aujourd'hui, rien n'a été envoyé : pas de ligne « ${REGLAGES_ALLIANCE.feuilleStats.nom} » dans le sujet « ${TITRE_REGLAGES} » du forum caché de ton alliance.`;
    if (e.fait && Array.isArray(e.incomplet) && e.incomplet.length)
      return `Aujourd'hui, relevé envoyé sans ${SuiviMembres._titres(e.incomplet)} : une chasse ou une attaque lancée depuis un autre appareil ou navigateur était en cours (troupes inconnues sans Compte+).`;
    return "";
  }
  /**
   * Pourquoi le fichier de l'alliance est introuvable, d'après ce que
   * `adresse()` dit qu'il manque.
   *
   * @static
   * @method sansAdresse
   * @param {String} manque "section", "sujet", "ligne" ou "adresse"
   * @return {String}
   */
  static sansAdresse(manque) {
    let ligne = REGLAGES_ALLIANCE.feuilleStats.nom;
    return manque == "section"
      ? `section cachée « ${FORUM_SECTIONS_CHASSES[0]} » du forum introuvable ou invisible pour ton grade`
      : manque == "sujet"
        ? `pas de sujet « ${TITRE_REGLAGES} » dans la section cachée du forum`
        : manque == "ligne"
          ? `pas de ligne « ${ligne} » dans le sujet « ${TITRE_REGLAGES} »`
          : ReglagesAlliance.fichier("feuilleStats")
            ? ReglagesAlliance.aideFichier("feuilleStats")
            : `pas d'adresse de script lisible à la ligne « ${ligne} » du sujet « ${TITRE_REGLAGES} »`;
  }
}
// pages lues dans le jeu depuis l'ouverture de la page, une fois chacune :
// niveaux de Construction et Laboratoire, HTML des pages lues sans Compte+
SuiviMembres._lues = /** @type {Record<String, Promise<any>>} */ ({});
// demande au responsable en cours d'envoi : un clic de plus n'envoie rien
SuiviMembres._prevenirEnCours = false;

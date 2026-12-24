// @ts-check
/*
 * ExportAuto.js
 * Partage de données : export automatique des rapports de chasse des joueurs
 * de la ligne « Chasseurs » des réglages de l'alliance vers le Google Sheet, à
 * la première page ouverte après le rendez-vous, deux fois par semaine au plus.
 **********************************************************************/

// par pseudo : rendez-vous traité, essais du jour, raison du dernier échec,
// conversations à remettre « non lues », dernier export
const CLE_EXPORT_AUTO = "fzzz_exportAuto";
// export qui échoue (jeu, forum ou fichier sans réponse) ou page quittée en
// route : nouvel essai à une page ouverte plus tard, jamais à chaque page
const EXPORT_AUTO_ESSAIS_PAR_JOUR = 3;
const EXPORT_AUTO_PAUSE_ESSAIS = 3600 * 1000;
// conversations lues puis envoyées par lots : une page quittée en route ne
// perd que le lot en cours
const EXPORT_AUTO_LOT = 10;
// toutes les requêtes de l'export automatique au jeu : la priorité la plus
// faible de toutes (règle du mainteneur), après les autres (Requetes.js)
const REQUETE_DE_FOND = Object.freeze({ fond: true });

/**
 * Quand un export est dû (RappelExport : après le mercredi et le dimanche 22h,
 * un export des 24 h d'avant compte), les rapports de chasse de la messagerie
 * pas encore dans le fichier sont lus et envoyés à la première page ouverte,
 * comme le fait le bouton « Exporter mes chasses », qui reste pour un export
 * immédiat. Règles du mainteneur (14/12/2026) : pour les joueurs de la ligne
 * « Chasseurs » des réglages de l'alliance, quel que soit leur rôle dans les
 * Préférences, sans action ni validation du joueur (ni clic, ni case, ni
 * annonce) ; requêtes de la priorité la plus faible de toutes.
 *
 * Le jeu marque « lue » une conversation qu'on lui demande : celles qui ne
 * l'étaient pas sont remises « non lues » (requête du bouton « Marquer comme
 * non lu » de la messagerie), le joueur retrouve sa messagerie comme il l'a
 * laissée.
 *
 * Règles s5 : lecture à une page que le joueur ouvre, deux fois par semaine
 * au plus (décision du mainteneur, docs/conformite.md) ; aucune minuterie,
 * aucune requête répétée.
 *
 * @class ExportAuto
 */
class ExportAuto {
  /**
   * @static
   * @method actif
   * @return {Boolean} joueur de la ligne « Chasseurs » de la dernière lecture des réglages de l'alliance
   */
  static actif() {
    return ReglagesAlliance.contient("chasseurs", monProfil.pseudo);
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
   * @return {any} export automatique du joueur dans ce navigateur :
   *   {rdv, jour, essais, essai, raison, aRemettre, dernier}
   */
  static etat() {
    let e = Utils.lireStockage(CLE_EXPORT_AUTO)[ExportAuto._pseudo()];
    return e && typeof e == "object" ? e : {};
  }
  /**
   * @private
   * @static
   * @param {any} etat
   */
  static _garder(etat) {
    let tous = Utils.lireStockage(CLE_EXPORT_AUTO);
    tous[ExportAuto._pseudo()] = etat;
    try {
      localStorage.setItem(CLE_EXPORT_AUTO, JSON.stringify(tous));
    } catch (e) {}
  }
  /**
   * L'export automatique s'occupe-t-il de ce rendez-vous ? Oui pour un joueur
   * de la ligne « Chasseurs » tant que son dernier essai pour ce rendez-vous
   * n'a pas échoué : pas de rappel « Export des chasses à faire » pendant ce
   * temps.
   *
   * @static
   * @method enCharge
   * @param {Number} rdv instant du rendez-vous (ms)
   * @return {Boolean}
   */
  static enCharge(rdv) {
    if (!ExportAuto.actif()) return false;
    let e = ExportAuto.etat();
    return !(e.rdv == rdv && e.raison);
  }
  /**
   * Conversations de chasse de la boîte de réception : la liste de la page si
   * c'est elle qui est affichée, sinon la page de la messagerie, lue une fois.
   *
   * @static
   * @method liste
   * @return {Promise<Array<{id: Number, titre: String, camp: String, nonLue: Boolean}>>}
   */
  static liste() {
    return ExportRapports.boiteDeReception("chasse", REQUETE_DE_FOND);
  }
  /**
   * Remet « non lues » des conversations que l'export a lues ; un échec est
   * noté au journal, sans suite (elles restent lues).
   *
   * @private
   * @static
   * @param {Array<Number>} ids
   * @return {Promise<void>}
   */
  static _remettre(ids) {
    if (!ids.length) return Promise.resolve();
    return Promise.resolve(
      $.ajax({
        url: location.origin + "/messagerie.php",
        type: "post",
        data: { traitement: "lecture", id_conversations: ids, est_lu: 0 },
        ...REQUETE_DE_FOND,
      }),
    )
      .then((reponse) => {
        if (!/action_valide/.test(String(reponse))) throw new Error("refusé par le jeu");
      })
      .catch((e) => {
        Journal.noter(
          "alerte",
          JOURNAL_EXPORT,
          `${ids.length} conversation(s) de chasse lue(s) par l'export automatique pas remise(s) « non lues »`,
          e,
        );
      });
  }
  /**
   * Lit et envoie les conversations par lots ; après chaque lot, ses
   * conversations non lues le redeviennent, que l'envoi ait réussi ou non.
   *
   * @private
   * @static
   * @param {Array<{id: Number, titre: String, camp: String, nonLue: Boolean}>} aLire
   * @param {String} url
   * @return {Promise<{lues: Number, echecs: Number, ajoutees: Number, deja: Number, sansDate: Number, entete: String}>}
   */
  static _parLots(aLire, url) {
    let total = { lues: 0, echecs: 0, ajoutees: 0, deja: 0, sansDate: 0, entete: "" },
      /** @type {Array<typeof aLire>} */
      lots = [];
    for (let i = 0; i < aLire.length; i += EXPORT_AUTO_LOT)
      lots.push(aLire.slice(i, i + EXPORT_AUTO_LOT));
    return lots
      .reduce(
        (suite, lot) =>
          suite.then(() => {
            let nonLues = lot.filter((c) => c.nonLue).map((c) => c.id),
              rendre = () => {
                ExportAuto._garder({ ...ExportAuto.etat(), aRemettre: [] });
                return ExportAuto._remettre(nonLues);
              };
            // noté avant de lire : après une page quittée en route, la suivante les remet « non lues »
            ExportAuto._garder({ ...ExportAuto.etat(), aRemettre: nonLues });
            return ExportRapports.lireEtEnvoyer(
              "chasse",
              lot,
              url,
              new Set(),
              () => {},
              REQUETE_DE_FOND,
            ).then(
              (b) =>
                rendre().then(() => {
                  total.lues += b.lues;
                  total.echecs += b.echecs;
                  total.sansDate += b.sansDate;
                  total.entete = total.entete || b.entete;
                  b.bilans.forEach((o) => {
                    total.ajoutees += o.ajoutees;
                    total.deja += o.deja;
                  });
                }),
              (e) =>
                rendre().then(() => {
                  throw e;
                }),
            );
          }),
        Promise.resolve(),
      )
      .then(() => total);
  }
  /**
   * Export des chasses dû : fait à cette page, sauf essai trop récent ou page
   * où l'armée se lance ou se replace (une lecture en cours retarderait un
   * envoi à la seconde près). Appelé à l'ouverture de chaque page.
   *
   * @static
   * @method lancer
   * @return {Promise<String>} ce qui a été fait
   */
  static lancer() {
    if (!ExportAuto._pseudo() || Utils.pageSansAlertePonte(location))
      return Promise.resolve("page");
    // conversations qu'un export quitté en route a laissées lues
    let enSuspens = ExportAuto.etat().aRemettre || [];
    if (enSuspens.length) ExportAuto._garder({ ...ExportAuto.etat(), aRemettre: [] });
    let remise = ExportAuto._remettre(enSuspens);
    if (!ExportAuto.actif()) return remise.then(() => "inactif");
    let rdv = RappelExport.rendezVousDu(),
      etat = ExportAuto.etat();
    if (!rdv) return remise.then(() => "à jour");
    let instant = Horloge.maintenant(),
      jour = Horloge.serveur().format("YYYY-MM-DD");
    if (etat.rdv != rdv) etat = { dernier: etat.dernier, rdv, jour, essais: 0, essai: 0 };
    else if (etat.jour != jour) etat = { ...etat, jour, essais: 0 };
    if (
      ExportRapports.enCours ||
      etat.essais >= EXPORT_AUTO_ESSAIS_PAR_JOUR ||
      instant - (etat.essai || 0) < EXPORT_AUTO_PAUSE_ESSAIS
    )
      return remise.then(() => "attente");
    // noté avant les lectures : une page quittée en route ne relance pas tout à la suivante
    etat = { ...etat, essais: (etat.essais || 0) + 1, essai: instant, raison: "" };
    ExportAuto._garder(etat);
    ExportRapports.enCours = true;
    let fin = (/** @type {String} */ resultat, /** @type {any} */ suite) => {
      ExportAuto._garder({ ...ExportAuto.etat(), ...suite });
      return resultat;
    };
    return remise
      .then(() => ExportRapports.cible(REQUETE_DE_FOND))
      .then(({ url, alliance, illisible }) => {
        if (!ExportRapports.adresseValide(url)) {
          // joueur sans alliance : pas de forum à relire
          let seul = !Utils.alliance,
            raison = seul
              ? "tu n'as pas d'alliance et aucune adresse de Google Sheet n'est renseignée dans Préférences → Partage de données"
              : ExportRapports.sansAdresse(alliance, !!illisible);
          // forum pas lu : un échec comme un autre
          if (illisible && !seul) throw new Error(raison);
          // pas de fichier où exporter : rien à attendre d'un nouvel essai aujourd'hui
          Journal.info(JOURNAL_EXPORT, `export automatique des chasses impossible : ${raison}`);
          return fin("sans fichier", { raison, essais: EXPORT_AUTO_ESSAIS_PAR_JOUR });
        }
        return ExportAuto.liste()
          .then((listees) =>
            ExportRapports.aLire("chasse", listees, url).then(({ aLire, connues, absentes }) => {
              Journal.info(
                JOURNAL_EXPORT,
                `Export automatique des chasses vers le fichier ${alliance ? "de l'alliance" : "personnel"} : ${listees.length} conversation(s) listée(s), ${connues} RC déjà exporté(s) dont ${absentes} absent(s) du fichier, ${aLire.length} conversation(s) à lire`,
              );
              return ExportAuto._parLots(aLire, url);
            }),
          )
          .then((b) => {
            let s = (/** @type {Number} */ n) => (n > 1 ? "s" : "");
            if (b.ajoutees || b.sansDate)
              $.toast({
                ...(b.sansDate ? TOAST_WARNING : TOAST_SUCCESS),
                hideAfter: b.sansDate ? false : 6000,
                text:
                  `Export automatique des chasses : ${numeral(b.ajoutees).format()} ligne${s(b.ajoutees)} ajoutée${s(b.ajoutees)} dans « ${EXPORTS_RAPPORTS.chasse.onglet} ».` +
                  (b.sansDate ? ExportRapports.phraseSansDate(b.sansDate, b.entete) : ""),
              });
            // une conversation illisible : à refaire, l'export n'est pas mené au bout
            if (b.echecs) throw new Error(`${b.echecs} conversation(s) de chasse illisible(s)`);
            RappelExport.noterExport();
            Journal.info(
              JOURNAL_EXPORT,
              `export automatique des chasses mené au bout : ${b.lues} conversation(s) lue(s), ${b.ajoutees} ligne(s) ajoutée(s), ${b.deja} déjà présente(s)`,
            );
            return fin("exporté", {
              dernier: { instant: Horloge.maintenant(), ajoutees: b.ajoutees },
            });
          });
      })
      .catch((e) => {
        let raison = String((e && e.message) || "erreur inconnue");
        Journal.erreur(JOURNAL_EXPORT, "export automatique des chasses non mené au bout", raison);
        return fin("échec", { raison });
      })
      .finally(() => {
        ExportRapports.enCours = false;
      });
  }
}

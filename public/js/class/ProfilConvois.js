// @ts-check
/*
 * ProfilConvois.js
 * Profil du joueur sur le site de suivi des convois de l'alliance (page « Mon
 * profil » du site) : niveaux de l'Étable à pucerons et de la Champignonnière,
 * nombre total d'ouvrières.
 **********************************************************************/

// par pseudo : jour, fait, essais, essai, raison, cause (nom de l'échec de la
// dernière connexion : "refuse", "identite"…, "" quand ça a marché), prevenu
// (jour du dernier avertissement), envoi {instant, site, ecrit, puceron,
// champignonniere, ouvrieres}
const CLE_PROFIL_CONVOIS = "fzzz_profilConvois";
// par pseudo : ma place libre en stock lue ou écrite à la page Convois
const CLE_PLACE_STOCK_VUE = "fzzz_placeStockVue";
const JOURNAL_PROFIL = "Profil du site de suivi";
// champ du profil du site → information du relevé des stats membres
const CHAMPS_PROFIL_CONVOIS = {
  etable_puceron: "puceron",
  champi: "champignonniere",
  ouvriere: "ouvrieres",
};
const NOMS_PROFIL_CONVOIS = {
  puceron: "étable",
  champignonniere: "champi",
  ouvrieres: "ouvrières",
};

/**
 * Une fois par jour, en même temps que le relevé des stats membres
 * (SuiviMembres, dont les lectures des pages Construction et Reine servent
 * aussi ici), et à la première page ouverte après un changement de niveau de
 * la Champignonnière ou de l'Étable à pucerons (observer), le profil du joueur
 * sur le site de suivi des convois reçoit ces deux niveaux et son nombre total
 * d'ouvrières, celles parties en convoi comprises (demande du mainteneur,
 * 19/11/2026). Seulement vers le site des réglages de l'alliance accepté par
 * le joueur, avec le mot de passe enregistré dans ce navigateur, et dans le
 * profil de ce pseudo ; la case « Je ne souhaite pas recevoir de convois » et
 * la « Place libre en stock » du site sont renvoyées telles qu'il les donne :
 * seul le Récapitulatif de la page Convois les change (choisirSansReception,
 * choisirPlace), aux clics du joueur, et la case quand la place passe à 0
 * (placeVidee, noterPlace).
 *
 * Règles s5 : tout part d'une page ouverte par le joueur ; aucune minuterie,
 * aucune requête répétée.
 *
 * @class ProfilConvois
 */
class ProfilConvois {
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
   * @return {any} état du joueur dans ce navigateur, voir CLE_PROFIL_CONVOIS
   */
  static etat() {
    let e = Utils.lireStockage(CLE_PROFIL_CONVOIS)[ProfilConvois._pseudo()];
    return e && typeof e == "object" ? e : {};
  }
  /**
   * Le site a-t-il refusé le mot de passe à la dernière mise à jour du profil
   * (faite à chaque page, la page Convois comprise) ? Sert au tuto 1.197.0.
   *
   * @static
   * @method motDePasseRefuse
   * @return {Boolean}
   */
  static motDePasseRefuse() {
    return ProfilConvois.etat().cause === "refuse";
  }
  /**
   * @private
   * @static
   * @param {any} etat
   */
  static _garder(etat) {
    let tous = Utils.lireStockage(CLE_PROFIL_CONVOIS);
    tous[ProfilConvois._pseudo()] = etat;
    try {
      localStorage.setItem(CLE_PROFIL_CONVOIS, JSON.stringify(tous));
    } catch (e) {}
  }
  /**
   * @static
   * @method texte
   * @param {Record<String, Number>} valeurs {puceron, champignonniere, ouvrieres}
   * @return {String} « étable 6, champi 20, ouvrières 68 031 »
   */
  static texte(valeurs) {
    return Object.keys(NOMS_PROFIL_CONVOIS)
      .map((c) => `${NOMS_PROFIL_CONVOIS[c]} ${numeral(valeurs[c]).format()}`)
      .join(", ");
  }
  /**
   * Niveau de la Champignonnière ou de l'Étable à pucerons changé depuis la
   * mise à jour du jour : elle est marquée à refaire, et lancer() la refait sur
   * cette page. Sans requête, comme SuiviMembres.observer(), avant lequel il
   * faut l'appeler : celui-ci oublie la construction suivie une fois finie.
   *
   * @static
   * @method observer
   */
  static observer() {
    if (!ProfilConvois._pseudo() || !Utils.alliance) return;
    let etat = ProfilConvois.etat();
    // mise à jour du jour pas encore faite : elle prendra les niveaux du moment
    if (!etat.envoi || etat.jour != SuiviMembres.jour() || !etat.fait) return;
    let changes = SuiviMembres.niveauxChanges(
      SuiviMembres.constructionVue(Horloge.maintenant()),
      etat.envoi,
      etat.envoi.instant,
    );
    if (!changes.length) return;
    Journal.info(
      JOURNAL_PROFIL,
      "niveau changé depuis la mise à jour du profil : à refaire",
      changes.map((c) => NOMS_PROFIL_CONVOIS[c]).join(" et "),
    );
    ProfilConvois._garder({ ...etat, fait: false, essais: 0, essai: 0 });
  }
  /**
   * Le joueur vient d'accepter le site ou d'enregistrer son mot de passe : la
   * mise à jour du jour se fait à la page suivante, sans attendre la pause
   * entre deux essais.
   *
   * @static
   * @method reprendre
   */
  static reprendre() {
    let etat = ProfilConvois.etat();
    if (ProfilConvois._pseudo() && etat.jour == SuiviMembres.jour())
      ProfilConvois._garder({ ...etat, fait: false, essais: 0, essai: 0, raison: "" });
  }
  /**
   * Mise à jour du profil, si elle reste à faire : appelé à chaque page
   * ouverte, après le relevé des stats membres. Il n'écrit quelque chose qu'à
   * la première page du jour, puis à celle où observer() a vu un niveau
   * changer (ou, après un échec, à une page ouverte au moins
   * SUIVI_PAUSE_ESSAIS plus tard, SUIVI_ESSAIS_PAR_JOUR fois au plus). Site
   * pas accepté ou mot de passe absent : rien n'est lu ni envoyé, le joueur
   * est prévenu une fois par jour.
   *
   * @static
   * @method lancer
   * @return {Promise<String>} "sans alliance", "sans site", "attente", "à régler",
   *   "à jour" (rien à changer sur le site), "envoyé" ou "échec"
   */
  static lancer() {
    let site = OuafSuivi.site();
    if (!ProfilConvois._pseudo() || !Utils.alliance) return Promise.resolve("sans alliance");
    if (!site) return Promise.resolve("sans site");
    // une lecture du jeu en cours retarderait un envoi réglé à la seconde
    if (Utils.pageSansAlertePonte(location)) return Promise.resolve("attente");
    let jour = SuiviMembres.jour(),
      instant = Horloge.maintenant(),
      etat = ProfilConvois.etat();
    // nouveau jour, ou profil mis à jour sur un autre site (réglages changés ;
    // le même passé en https n'en est pas un autre)
    let memeSite = (/** @type {any} */ envoi) =>
      !!envoi && (envoi.site == site.origine || OuafSuivi.passeEnHttps(envoi.site, site.origine));
    if (etat.jour != jour || (etat.fait && !memeSite(etat.envoi)))
      etat = { envoi: etat.envoi, prevenu: etat.prevenu, jour, fait: false, essais: 0, essai: 0 };
    if (
      etat.fait ||
      etat.essais >= SUIVI_ESSAIS_PAR_JOUR ||
      instant - (etat.essai || 0) < SUIVI_PAUSE_ESSAIS
    )
      return Promise.resolve("attente");
    return Promise.all([OuafSuivi.siteAccepte(), OuafSuivi.codeEnregistre()]).then(
      ([accepte, code]) => {
        if (!accepte || !code) {
          ProfilConvois._garder(ProfilConvois._prevenir(etat, accepte ? "code" : "accepte", site));
          return "à régler";
        }
        // noté avant les lectures : une page quittée en route ne relance pas tout à la suivante
        etat = { ...etat, essais: (etat.essais || 0) + 1, essai: instant, raison: "", cause: "" };
        ProfilConvois._garder(etat);
        // le site d'abord : injoignable ou mot de passe refusé, aucune page du jeu n'est lue pour rien
        return ProfilConvois.lireProfil()
          .then((profil) =>
            ProfilConvois.valeurs().then((valeurs) =>
              ProfilConvois.ecrire(profil, valeurs).then((ecrit) => {
                Journal.info(
                  JOURNAL_PROFIL,
                  ecrit ? "profil du site mis à jour" : "profil du site déjà à jour",
                  ProfilConvois.texte(valeurs),
                );
                ProfilConvois._garder({
                  ...etat,
                  fait: true,
                  envoi: { instant, site: site.origine, ecrit, ...valeurs },
                });
                return ecrit ? "envoyé" : "à jour";
              }),
            ),
          )
          .catch((e) => {
            // une lecture du jeu refusée rejette avec la requête de jQuery (statut, sans message)
            let raison =
              e && e.message
                ? String(e.message)
                : e && e.status != null
                  ? `page du jeu sans réponse (erreur ${e.status || "réseau"})`
                  : String(e || "erreur inconnue");
            Journal[e && e.name == "session" ? "info" : "erreur"](
              JOURNAL_PROFIL,
              "profil du site non mis à jour",
              raison,
            );
            etat = { ...etat, raison, cause: (e && e.name) || "erreur" };
            // session non gardée par ce navigateur : un nouvel essai dans l'heure n'y changerait rien
            if (e && e.name == "session") etat.essais = SUIVI_ESSAIS_PAR_JOUR;
            if (e && (e.name == "refuse" || e.name == "identite"))
              etat = ProfilConvois._prevenir(etat, e.name, site, raison);
            ProfilConvois._garder(etat);
            return "échec";
          });
      },
    );
  }
  /**
   * Niveaux de la page Construction et nombre total d'ouvrières de la page
   * Reine, lues une fois par page ouverte avec le relevé des stats membres.
   *
   * @static
   * @method valeurs
   * @return {Promise<Record<String, Number>>} {puceron, champignonniere, ouvrieres}
   */
  static valeurs() {
    return Promise.all([
      SuiviMembres.niveauxDe("/construction.php"),
      SuiviMembres.ouvrieres(),
    ]).then(([niveaux, ouvrieres]) => {
      /** @type {Record<String, Number>} */
      let valeurs = { ouvrieres: Number(ouvrieres) };
      ["puceron", "champignonniere"].forEach((c) => {
        let nom = SUIVI_NIVEAUX_SUIVIS[c];
        if (niveaux[nom] == null)
          throw new Error(`niveau introuvable sur la page Construction : ${nom}`);
        valeurs[c] = niveaux[nom];
      });
      return valeurs;
    });
  }
  /**
   * Connexion au site et lecture du profil : il doit être celui de ce pseudo
   * (un mot de passe enregistré pour un autre joueur écrirait chez lui) et
   * donner sa case « Je ne souhaite pas recevoir de convois », renvoyée telle
   * quelle à l'écriture.
   *
   * @static
   * @method lireProfil
   * @return {Promise<any>} profil du site ; rejetée sinon
   */
  static lireProfil() {
    return OuafSuivi.connecter()
      .then(() => OuafSuivi.requete("GET", "/api/profil"))
      .then((/** @type {any} */ profil) => {
        let pseudo = String(profil.pseudo || "").trim();
        if (pseudo && pseudo.toLowerCase() != ProfilConvois._pseudo()) {
          let e = new Error(
            `le mot de passe enregistré dans ce navigateur est celui de ${pseudo} sur le site, pas le tien`,
          );
          e.name = "identite";
          throw e;
        }
        if (!("sans_reception" in profil))
          throw new Error("profil du site illisible : rien n'y est modifié");
        return profil;
      });
  }
  /**
   * Mes indications du profil du site : la case « Je ne souhaite pas recevoir
   * de convois » et la place libre en stock (null : le site ne la donne pas).
   *
   * @static
   * @method indications
   * @return {Promise<{sansReception: Boolean, place: Number|null}>} rejetée comme lireProfil()
   */
  static indications() {
    return ProfilConvois.lireProfil().then((profil) => ({
      sansReception: Boolean(profil.sans_reception),
      place: "place_stock" in profil ? ProfilConvois.place(profil) : null,
    }));
  }
  /**
   * @static
   * @method place
   * @param {any} profil
   * @return {Number} place libre en stock du profil, 0 sans indication
   */
  static place(profil) {
    let n = Math.round(Number(profil && profil.place_stock));
    return n > 0 ? n : 0;
  }
  /**
   * Indications du profil lu, à renvoyer telles quelles : la page « Mon
   * profil » du site les envoie avec les niveaux à chaque « Enregistrer », et
   * le site pourrait effacer une indication absente de la requête.
   *
   * @private
   * @static
   * @param {any} profil lu par lireProfil()
   * @return {Record<String, any>}
   */
  static _indicationsLues(profil) {
    return {
      sans_reception: Boolean(profil.sans_reception),
      // comme le champ de la page du site : le nombre en texte, 0 sans place
      ...("place_stock" in profil
        ? { place_stock: ProfilConvois.place(profil) ? String(ProfilConvois.place(profil)) : 0 }
        : {}),
    };
  }
  /**
   * Ma place libre en stock vient-elle de passer d'un montant à 0 depuis la
   * dernière notée (noterPlace) ? Je ne veux alors plus de convois (règle du
   * mainteneur, 21/12/2026). Aucune notée : non.
   *
   * @static
   * @method placeVidee
   * @param {Number} place lue ou gardée par le site
   * @return {Boolean}
   */
  static placeVidee(place) {
    return (
      Number(Utils.lireStockage(CLE_PLACE_STOCK_VUE)[ProfilConvois._pseudo()]) > 0 && place == 0
    );
  }
  /**
   * @static
   * @method noterPlace
   * @param {Number} place lue ou gardée par le site, à la page Convois
   */
  static noterPlace(place) {
    let vues = Utils.lireStockage(CLE_PLACE_STOCK_VUE);
    vues[ProfilConvois._pseudo()] = place;
    try {
      localStorage.setItem(CLE_PLACE_STOCK_VUE, JSON.stringify(vues));
    } catch (e) {}
  }
  /**
   * Niveaux et ouvrières du profil lu, en texte comme les champs de la page
   * « Mon profil » du site.
   *
   * @private
   * @static
   * @param {any} profil lu par lireProfil()
   * @return {Record<String, String>}
   */
  static _niveauxLus(profil) {
    return Object.fromEntries(
      Object.keys(CHAMPS_PROFIL_CONVOIS).map((c) => [
        c,
        profil[c] == null ? "" : String(profil[c]),
      ]),
    );
  }
  /**
   * Coche ou décoche « Je ne souhaite pas recevoir de convois » sur le site,
   * comme sa page « Mon profil » : le profil relu est renvoyé tel quel, cette
   * seule case changée, puis l'état gardé par le site est vérifié.
   *
   * @static
   * @method choisirSansReception
   * @param {Boolean} choix
   * @return {Promise<Boolean>} le choix, gardé par le site ; rejetée sinon
   */
  static choisirSansReception(choix) {
    return ProfilConvois.lireProfil().then((profil) => {
      if (Boolean(profil.sans_reception) == choix) return choix;
      return OuafSuivi.requete("PUT", "/api/profil", {
        ...ProfilConvois._niveauxLus(profil),
        ...ProfilConvois._indicationsLues(profil),
        sans_reception: choix,
      })
        .then((/** @type {any} */ garde) =>
          garde && "sans_reception" in garde ? garde : ProfilConvois.lireProfil(),
        )
        .then((/** @type {any} */ garde) => {
          if (Boolean(garde.sans_reception) != choix)
            throw new Error("le site n'a pas gardé ce choix");
          return choix;
        });
    });
  }
  /**
   * Indique ou retire ma place libre en stock sur le site, comme le champ
   * « Place libre en stock » puis « Enregistrer » de sa page « Mon profil » :
   * le profil relu est renvoyé tel quel, cette seule valeur changée, puis
   * celle gardée par le site est vérifiée.
   *
   * @static
   * @method choisirPlace
   * @param {Number} montant 0 : retirer l'indication
   * @return {Promise<Number>} la place gardée par le site ; rejetée sinon
   */
  static choisirPlace(montant) {
    return ProfilConvois.lireProfil().then((profil) => {
      if (!("place_stock" in profil))
        throw new Error("le site de suivi ne donne pas la place en stock dans le profil");
      if (ProfilConvois.place(profil) == montant) return montant;
      return OuafSuivi.requete("PUT", "/api/profil", {
        ...ProfilConvois._niveauxLus(profil),
        ...ProfilConvois._indicationsLues(profil),
        place_stock: montant > 0 ? String(montant) : 0,
      })
        .then((/** @type {any} */ garde) =>
          garde && "place_stock" in garde ? garde : ProfilConvois.lireProfil(),
        )
        .then((/** @type {any} */ garde) => {
          if (ProfilConvois.place(garde) != montant)
            throw new Error("le site n'a pas gardé cette place");
          return montant;
        });
    });
  }
  /**
   * Écrit les valeurs dans le profil du site, comme « Enregistrer » sur sa
   * page « Mon profil », s'il n'a pas déjà les mêmes : tous les champs, en
   * texte comme ceux de sa page, les indications telles que le site les donne.
   *
   * @static
   * @method ecrire
   * @param {any} profil lu par lireProfil()
   * @param {Record<String, Number>} valeurs voir valeurs()
   * @return {Promise<Boolean>} écrit (false : le site avait déjà ces valeurs) ;
   *   rejetée si le site refuse ou ne garde pas ce qui est envoyé
   */
  static ecrire(profil, valeurs) {
    let champs = Object.keys(CHAMPS_PROFIL_CONVOIS),
      different = (/** @type {any} */ p, /** @type {String} */ champ) =>
        Number(p[champ]) != valeurs[CHAMPS_PROFIL_CONVOIS[champ]];
    if (!champs.some((c) => different(profil, c))) return Promise.resolve(false);
    return OuafSuivi.requete("PUT", "/api/profil", {
      ...Object.fromEntries(champs.map((c) => [c, String(valeurs[CHAMPS_PROFIL_CONVOIS[c]])])),
      ...ProfilConvois._indicationsLues(profil),
    }).then((/** @type {any} */ garde) => {
      let ecarts = champs.filter((c) => c in garde && different(garde, c));
      if (ecarts.length)
        throw new Error(
          `le site a gardé ${ecarts.map((c) => `${NOMS_PROFIL_CONVOIS[CHAMPS_PROFIL_CONVOIS[c]]} ${garde[c]} au lieu de ${valeurs[CHAMPS_PROFIL_CONVOIS[c]]}`).join(", ")}`,
        );
      return true;
    });
  }
  /**
   * Prévient le joueur, une fois par jour au plus, que son profil n'est pas
   * mis à jour faute d'un réglage qu'il est seul à pouvoir faire.
   *
   * @private
   * @static
   * @param {any} etat
   * @param {"accepte"|"code"|"refuse"|"identite"} cause
   * @param {{hote: String}} site
   * @param {String} [raison] message de l'échec
   * @return {any} l'état, avec le jour de l'avertissement
   */
  static _prevenir(etat, cause, site, raison = "") {
    let jour = SuiviMembres.jour();
    // Préférences → Pages, « Toutes les pages » décochée : rien n'est affiché
    if (etat.prevenu == jour || document.documentElement.classList.contains("o_origineGenerale"))
      return etat;
    let probleme =
      cause == "accepte"
        ? `tu n'as pas encore accepté le site ${site.hote}`
        : cause == "code"
          ? "aucun mot de passe du site n'est enregistré dans ce navigateur"
          : cause == "refuse"
            ? `le site ${site.hote} refuse le mot de passe enregistré dans ce navigateur`
            : raison;
    Journal.info(JOURNAL_PROFIL, "joueur prévenu", probleme);
    $.toast({
      ...TOAST_WARNING,
      heading: "Site de suivi des convois",
      text: `Ton profil sur le site de suivi des convois n'est pas mis à jour : ${Utils.echapper(probleme)}. À régler dans <a href='#' class='o_ouvrirConvois'>Préférences → Convois</a>.`,
      hideAfter: false,
      allowToastClose: true,
    });
    $(document)
      .off("click.o_ouvrirConvois")
      .on("click.o_ouvrirConvois", ".o_ouvrirConvois", (e) => {
        e.preventDefault();
        BoiteParametre.ouvrirOnglet("Convois");
      });
    return { ...etat, prevenu: jour };
  }
  /**
   * Où en est le profil du site dans ce navigateur, pour Préférences → Convois.
   *
   * @static
   * @method resume
   * @param {Boolean} accepte site des réglages accepté
   * @param {String} code mot de passe enregistré
   * @return {String} texte
   */
  static resume(accepte, code) {
    let e = ProfilConvois.etat(),
      aujourdhui = e.jour == SuiviMembres.jour(),
      phrases = [];
    if (e.envoi && e.envoi.instant)
      phrases.push(
        `Profil du site ${e.envoi.ecrit ? "mis à jour" : "vérifié, déjà à jour,"} le ${moment(e.envoi.instant).format("DD/MM [à] HH[h]mm")} : ${ProfilConvois.texte(e.envoi)}.`,
      );
    if (!accepte)
      phrases.push(
        "Ton profil sur le site (Étable à pucerons, Champignonnière, ouvrières) n'est mis à jour qu'une fois ce site accepté.",
      );
    else if (!code)
      phrases.push(
        "Ton profil sur le site (Étable à pucerons, Champignonnière, ouvrières) n'est pas mis à jour sans mot de passe enregistré dans ce navigateur.",
      );
    else if (aujourdhui && !e.fait && e.raison)
      phrases.push(
        `Aujourd'hui, ton profil sur le site n'a pas pu être mis à jour : ${e.raison}. ${e.essais >= SUIVI_ESSAIS_PAR_JOUR ? "Nouvel essai demain." : `Nouvel essai à une page ouverte au moins une heure plus tard (${numeral(SUIVI_ESSAIS_PAR_JOUR).format()} essais par jour au plus).`}`,
      );
    else if (!(aujourdhui && e.fait))
      phrases.push(
        "Ton profil sur le site (Étable à pucerons, Champignonnière, ouvrières) sera mis à jour à ta prochaine page.",
      );
    return phrases.join(" ");
  }
}

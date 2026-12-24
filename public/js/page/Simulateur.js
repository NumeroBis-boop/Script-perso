// @ts-check
/*
 * Simulateur.js
 * Page « Simulateur de combat » du jeu (simulateur.php) : en bas du résultat,
 * la réplique du défenseur et ce qui la décide.
 **********************************************************************/

// La règle est PALIERS_REPLIQUE (content.js) ; les dégâts rendus au premier tour
// la contrôlent, un écart est affiché (Combat.libelleReplique) et noté.
// écart toléré entre les dégâts rendus et défense × réplique (arrondis du jeu)
const ECART_REPLIQUE = 0.02;

/**
 * @typedef {Object} RepliqueSimulee
 * @property {Number} taux réplique de la règle : 1, 0,5, 0,3 ou 0,1
 * @property {Number|null} lu réplique des dégâts rendus, null s'ils ne collent à aucune
 * @property {Number} mesure dégâts rendus / défense de base
 * @property {Number} degats dégâts de base rendus au premier tour
 * @property {Number} defense défense de base des troupes en défense
 * @property {Number} attaque dégâts de l'attaque au premier tour, bonus compris
 * @property {Number} vie vie hors bonus des troupes en défense
 * @property {Number|null} vieBonus vie avec bouclier et lieu, null si inconnue
 * @property {Number} armes niveau d'Armes de l'attaquant
 * @property {Boolean} tuee toute la défense tuée au premier tour
 * @property {Number} tues unités en défense tuées au premier tour
 * @property {Number} nombre unités en défense
 * @property {Number} seuil multiple de la vie dépassé (1,5 quand aucun)
 * @property {Number} tours
 */

/**
 * @class PageSimulateur
 */
class PageSimulateur {
  /**
   * Ajoute la réplique du défenseur sous le résultat (après l'expérience).
   *
   * @static
   * @method executer
   * @return {Boolean} ligne ajoutée
   */
  static executer() {
    let titre = $("h2")
      .filter((i, e) => /^Message que recevrait/i.test($(e).text().trim()))
      .get(0);
    if (!titre) return false;
    let noeuds = PageSimulateur.resultat(titre),
      r = PageSimulateur.replique(
        noeuds.map((n) => (n.nodeName == "BR" ? "\n" : n.textContent || "")).join(""),
        PageSimulateur.formulaire(),
      );
    if (!r) return false;
    let bloc = $(`<div class='o_simuReplique'>${Combat.libelleReplique(r)}</div>`);
    $(noeuds[noeuds.length - 1]).after(bloc);
    PageSimulateur.equivalents = Combat.completerEquivalents(bloc.get(0));
    if (r.lu !== r.taux)
      Journal.erreur(
        "Simulateur",
        "réplique du défenseur différente de la règle",
        `règle ${100 * r.taux} %, dégâts rendus ${Utils.decimal(100 * r.mesure, 1)} % de la défense, ` +
          `défense ${r.tuee ? "" : "non "}tuée au 1er tour, attaque / vie hors bonus ` +
          `${Utils.decimal(r.attaque / r.vie, 4)}, ${r.tours} tour(s)`,
      );
    return true;
  }
  /**
   * Nœuds du résultat, du titre à la fin du texte (bloc « Bas » du jeu exclu).
   *
   * @static
   * @method resultat
   * @param {Element} titre <h2> « Message que recevrait … »
   * @return {Array<ChildNode>}
   */
  static resultat(titre) {
    let noeuds = [];
    for (let n = titre.nextSibling; n; n = n.nextSibling) {
      if (n.nodeType == 1 && !/^(BR|STRONG|B|SPAN|EM|I|A|IMG|FONT)$/.test(n.nodeName)) break;
      noeuds.push(n);
    }
    return noeuds;
  }
  /**
   * Niveaux du formulaire du simulateur, que le jeu remplit avec ceux du combat
   * simulé (ses armées y sont celles d'après le combat) ; null sans formulaire.
   *
   * @static
   * @method formulaire
   * @return {{bouclier: Number, lieu: Number, niveauLieu: Number}|null}
   */
  static formulaire() {
    let destination = $("input[name='Destination']:checked").val();
    if (!$("#DEFtechBouclier").length || destination == null) return null;
    let lieu = destination == "Dome" ? LIEU.DOME : destination == "Loge" ? LIEU.LOGE : LIEU.TERRAIN;
    return {
      bouclier: ExportRapports.nombre(String($("#DEFtechBouclier").val())),
      lieu,
      niveauLieu: ExportRapports.nombre(
        String($(lieu == LIEU.DOME ? "#dome" : "#loge").val() || ""),
      ),
    };
  }
  /**
   * Réplique du défenseur d'après le résultat : la règle (PALIERS_REPLIQUE),
   * et celle que donnent ses dégâts de base au premier tour sur la défense de
   * base de ses troupes : il réplique avec toutes les troupes du début du
   * tour, même celles que l'attaquant vient de tuer (100 000 Soldates Naines
   * toutes tuées, 400 000 dégâts rendus).
   *
   * @static
   * @method replique
   * @param {String} texte texte du résultat, sauts de ligne compris
   * @param {{bouclier: Number, lieu: Number, niveauLieu: Number}|null} [niveaux]
   *   niveaux du formulaire (vie avec bonus des paliers de FdF)
   * @return {RepliqueSimulee|null}
   */
  static replique(texte, niveaux = null) {
    let t = ExportRapports.espaces(texte),
      troupes = ExportRapports.troupes(t, "défense");
    if (!troupes) return null;
    let armee = new Armee();
    armee.parseArmee(troupes);
    let defense = armee.getBaseDef(),
      vie = armee.getBaseVie(),
      nombre = armee.getSommeUnite(),
      N = EXPORT_NOMBRE,
      coups = [
        ...t.matchAll(
          new RegExp(
            `(Vous infligez|ennemie inflige)\\s+${N}\\(\\s*\\+\\s*${N}\\)\\s*d[ée]g[âa]ts[^.]*?(?:tuez|en tue)\\s+${N}`,
            "g",
          ),
        ),
      ];
    if (!(defense > 0) || !(vie > 0) || coups.length < 2) return null;
    // à chaque tour l'attaquant frappe le premier, quel que soit le camp du message
    let premier = coups[0],
      riposte = coups.find((c) => c[1] != premier[1]);
    if (!riposte) return null;
    let base = ExportRapports.nombre(premier[2]),
      attaque = base + ExportRapports.nombre(premier[3]),
      tues = ExportRapports.nombre(premier[4]),
      tuee = tues >= nombre,
      // vie avec bonus du formulaire, écartée si elle contredit le combat
      vieBonus = niveaux
        ? armee.getTotalVie(niveaux.bouclier, niveaux.lieu, niveaux.niveauLieu)
        : null,
      palier = tuee ? PALIERS_REPLIQUE.find(([seuil]) => attaque > seuil * vie) : undefined,
      degats = ExportRapports.nombre(riposte[2]),
      ecart = (/** @type {Number} */ f) => Math.abs(degats - defense * f),
      proche = [1, ...PALIERS_REPLIQUE.map((p) => p[1])].sort((a, b) => ecart(a) - ecart(b))[0];
    if (vieBonus != null && (tuee ? attaque < vieBonus : attaque >= vieBonus)) vieBonus = null;
    return {
      taux: palier ? palier[1] : 1,
      lu: ecart(proche) <= Math.max(1, ECART_REPLIQUE * defense * proche) ? proche : null,
      mesure: degats / defense,
      degats,
      defense,
      attaque,
      vie,
      vieBonus,
      // niveau d'Armes de l'attaquant : son bonus de dégâts dans le rapport
      armes: base > 0 ? Math.round((10 * (attaque - base)) / base) : 0,
      tuee,
      tues,
      nombre,
      seuil: palier ? palier[0] : PALIERS_REPLIQUE[PALIERS_REPLIQUE.length - 1][0],
      tours: coups.filter((c) => c[1] == premier[1]).length,
    };
  }
}
// équivalent en unités des FdF manquantes, écrit une fois la page Reine lue
PageSimulateur.equivalents = /** @type {Promise<void>} */ (Promise.resolve());

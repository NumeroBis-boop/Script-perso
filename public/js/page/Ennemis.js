/*
 * Ennemis.js
 * NumeroBis-boop
 **********************************************************************/

// Page « Ennemis » du menu Guerre (vue #guerreEnnemis de alliance.php?Membres).
// À la différence de la vue « Floods et chasses en cours » de la page Membres,
// qui augmente le tableau du jeu, il n'y a aucun tableau ennemi rendu par le
// jeu sur cette page : la vue construit ses propres tableaux à partir du
// classement de chaque alliance ennemie (classementAlliance.php?alliance=TAG),
// et montre, comme la vue Membres mais ciblé sur eux, « nos floods sur eux »
// (floods et chasses que notre alliance leur lance, simulés depuis les sujets
// partagés). Deux vues : « Par alliance » (un tableau par alliance, titre rouge
// = le tag) et « Regroupé » (un seul tableau, colonne « Alliance » après le
// pseudo). Tout est lu à l'ouverture de la vue, au clic du joueur (règles s5).

// colonnes affichables de la vue, dans l'ordre (liste du mainteneur,
// 02/01/2027). Pseudo et TdC actuel sont toujours montrés (deux premières
// colonnes) ; Alliance s'ajoute en vue regroupée. Les autres sont choisies en
// haut de la page (cases + « Valider la sélection »), gardées dans le
// localStorage du jeu ; « defaut » = montrées à la première ouverture.
// colonie : colonisé ou non, lu dans l'export public du jeu (un seigneur).
// osd, osl, armee : alimentées plus tard par le site de guerre (« — » pour
// l'instant).
const ENNEMIS_COLONNES = [
  { cle: "prochain", titre: "Date prochain<br/>mouvement", label: "Date prochain mouvement" },
  { cle: "variation", titre: "Prochaine<br/>variation TdC", label: "Prochaine variation TdC" },
  {
    cle: "total",
    titre: "Variation<br/>totale de TdC",
    label: "Variation totale de TdC",
    defaut: true,
  },
  { cle: "final", titre: "TdC final", label: "TdC final" },
  { cle: "trajet", titre: "Temps de<br/>trajet", label: "Temps de trajet", defaut: true },
  { cle: "retour", titre: "Retour", label: "Retour", defaut: true },
  { cle: "colonie", titre: "État de la<br/>colonie", label: "État de la colonie", defaut: true },
  { cle: "osd", titre: "OSD", label: "OSD", defaut: true },
  { cle: "osl", titre: "OSL", label: "OSL", defaut: true },
  { cle: "armee", titre: "Armée", label: "Armée", defaut: true },
];
// vue et colonnes choisies, dans le localStorage du jeu (propre au serveur)
const CLE_VUE_ENNEMIS = "fzzz_ennemisVue";
const CLE_COLONNES_ENNEMIS = "fzzz_ennemisColonnes";

/**
 * Page « Ennemis » : alliances ennemies (réglages + classement du jeu) et nos
 * floods/chasses sur elles (simulation des sujets partagés).
 *
 * @class Ennemis
 */
class Ennemis {
  /**
   * Tags des alliances ennemies, de la section « ===== GUERRE ===== » des
   * réglages (dernière lecture gardée, sans requête).
   *
   * @static
   * @method tags
   * @return {Array<String>}
   */
  static tags() {
    let g = typeof ReglagesAlliance != "undefined" && ReglagesAlliance.garde();
    return (g && g.reglages && g.reglages.guerre) || [];
  }
  /**
   * Membres d'une alliance ennemie depuis son classement, dans l'ordre du rang.
   *
   * @static
   * @method lireClassement
   * @param {String} tag
   * @return {Promise<Array<{rang: Number, pseudo: String, tdc: Number}>>}
   *   rejetée si la page n'a pas le tableau des membres (connexion, tag inconnu)
   */
  static lireClassement(tag) {
    return Promise.resolve(
      $.get(location.origin + "/classementAlliance.php?alliance=" + encodeURIComponent(tag)),
    ).then((html) => {
      let membres = Ennemis._parserClassement(Utils.parseHtml(String(html)));
      if (!membres.length) throw new Error("tableau des membres absent");
      return membres;
    });
  }
  /**
   * Lignes du tableau du classement : rang (colonne 1), pseudo (2), TdC (4),
   * comme PartageChasses.lireTdcMembres(…, 2, 4).
   *
   * @private
   * @static
   * @param {*} $page
   * @return {Array<{rang: Number, pseudo: String, tdc: Number}>}
   */
  static _parserClassement($page) {
    let membres = [];
    $page.find("#tabMembresAlliance tr").each((i, tr) => {
      let $c = $(tr).children("td"),
        pseudo = $c.eq(2).text().trim(),
        tdc = numeral($c.eq(4).text()).value();
      if (!pseudo || !(tdc > 0)) return;
      membres.push({ rang: numeral($c.eq(1).text()).value() || 0, pseudo, tdc });
    });
    return membres.sort((a, b) => a.rang - b.rang);
  }
  /**
   * Colonnes « nos floods sur eux » d'un ennemi, d'après la simulation, comme
   * la vue Membres (AllianceFzzz._remplir) : dernière et prochaine variation,
   * variation totale, TdC final, temps de trajet et retour depuis moi.
   *
   * @static
   * @method colonnes
   * @param {Object} sim PartageChasses.simuler
   * @param {{pseudo: String, tdc: Number}} membre
   * @param {Object} [ouverture] heure d'ouverture (moment) ; défaut Horloge.clic()
   * @return {Object}
   */
  static colonnes(sim, membre, ouverture = Horloge.clic()) {
    let vars = PartageChasses.chronologie(sim, membre.pseudo),
      somme = (lignes) => lignes.reduce((t, v) => t + v.delta, 0),
      total = somme(vars),
      // prochain mouvement : première minute où son TdC change (prises non nulles)
      minute = vars.map((v) => v.date).find((d) => somme(vars.filter((v) => v.date == d)) != 0),
      prochains = vars.filter((v) => v.date == minute),
      trajet = AllianceFzzz.trajet(membre.pseudo),
      retour = trajet != null ? Utils.roundMinute(trajet, ouverture) : null;
    return {
      dernier: vars[vars.length - 1] || null,
      total,
      aMouvement: vars.length > 0,
      prochain: prochains[0] || null,
      prochaine: somme(prochains),
      final: membre.tdc + total,
      trajet,
      retour,
    };
  }
  /**
   * Toutes les données de la vue : alliances ennemies, leurs membres et les
   * colonnes « nos floods sur eux ». Lit, au clic d'ouverture de la vue : les
   * sujets partagés (nos floods/chasses), le TdC de nos membres (lanceurs) et
   * le classement de chaque alliance ennemie. Une lecture ratée d'un classement
   * laisse l'alliance « illisible » sans bloquer les autres.
   *
   * @static
   * @method donnees
   * @param {Object} [ouverture] heure d'ouverture (moment) ; défaut Horloge.clic()
   * @return {Promise<{sansTags: Boolean, alliances: Array, sim?: Object, monTerrain?: Number, ouverture?: Object}>}
   */
  static donnees(ouverture = Horloge.clic()) {
    let tags = Ennemis.tags();
    if (!tags.length) return Promise.resolve({ sansTags: true, alliances: [] });
    return Promise.all([
      PartageChasses.charger().catch(() => ({ chasses: {}, floods: [] })),
      PartageChasses.tdcMembres().catch(() => ({})),
      // export public du jeu pour le statut « colonisé » (seigneur) ; au plus une
      // fois par heure, lecture à l'ouverture de la vue (clic, règles s5)
      ExportJoueurs.base().catch(() => ({})),
      ...tags.map((tag) =>
        Ennemis.lireClassement(tag).then(
          (membres) => ({ tag, membres }),
          () => ({ tag, membres: null }),
        ),
      ),
    ]).then(([d, tdcNous, base, ...classements]) => {
      // TdC ennemis lus à l'instant dans leurs classements ; ils font foi sur
      // ceux de nos membres (lanceurs), d'où tdcConnus(nos membres, ennemis)
      let tdcEnnemis = {};
      classements.forEach((c) =>
        (c.membres || []).forEach((m) => {
          tdcEnnemis[m.pseudo] = m.tdc;
        }),
      );
      let sim = PartageChasses.simuler(d, PartageChasses.tdcConnus(tdcNous, tdcEnnemis)),
        colonies = Ennemis._colonies(base),
        armees = Ennemis.armees(),
        monPseudo = String(monProfil.pseudo || "").toLowerCase(),
        monTerrain =
          Object.entries(tdcNous).find(([p]) => p.toLowerCase() == monPseudo)?.[1] || Utils.terrain;
      return {
        sansTags: false,
        sim,
        monTerrain,
        ouverture,
        alliances: classements.map((c) => ({
          tag: c.tag,
          lisible: !!c.membres,
          membres: (c.membres || []).map((m) => ({
            ...m,
            colonise: colonies[m.pseudo.toLowerCase()],
            armeeConnue: !!armees[m.pseudo.toLowerCase()],
            ...Ennemis.colonnes(sim, m, ouverture),
          })),
        })),
      };
    });
  }
  /**
   * Par pseudo en minuscules, colonisé ou non (un seigneur dans l'export
   * public du jeu) ; pseudo absent : non colonisé.
   *
   * @private
   * @static
   * @param {Object} base ExportJoueurs.base ({pseudo: [x, y, terrain, id, seigneur, alliance]})
   * @return {Object<String, Boolean>}
   */
  static _colonies(base) {
    let colonies = {};
    for (let pseudo in base || {})
      colonies[pseudo.toLowerCase()] = !!(base[pseudo] && base[pseudo][4]);
    return colonies;
  }
  /**
   * Armées ennemies connues sur le site de guerre, par pseudo en minuscules
   * ({pseudo: {unités}}). Vide tant que le site de guerre n'est pas branché :
   * la colonne « Armée » vaut alors « — » et la synthèse dit « non connue ».
   *
   * @static
   * @method armees
   * @return {Object<String, Object>}
   */
  static armees() {
    return (
      (typeof GuerreSite != "undefined" &&
        GuerreSite.armeesEnnemies &&
        GuerreSite.armeesEnnemies()) ||
      {}
    );
  }
  /**
   * Info-bulle de synthèse d'un ennemi (HTML), comme la page Membres : portée,
   * tableau d'évolution du TdC (nos floods et chasses sur lui), puis en bas
   * l'armée complète si elle est connue sur le site de guerre.
   *
   * @static
   * @method synthese
   * @param {Object} data Ennemis.donnees (avec sim, monTerrain, ouverture)
   * @param {String} pseudo
   * @param {Number} tdc TdC actuel de l'ennemi
   * @return {String}
   */
  static synthese(data, pseudo, tdc) {
    let vars = PartageChasses.chronologie(data.sim, pseudo),
      trajet = AllianceFzzz.trajet(pseudo),
      arrivee = PartageChasses.arriveeAttaque(vars, trajet, data.ouverture),
      synchro = {
        secondes: trajet,
        maintenant: data.ouverture,
        portee: PartageChasses.porteeParMinute(data.sim, pseudo, tdc, data.monTerrain),
      },
      evolution = vars.length
        ? `<table cellspacing='0'>${PartageChasses.lignesEvolution(tdc, vars, arrivee ? arrivee.ligne : null, "gras", synchro)}</table>` +
          PartageChasses.noteArrivee(
            arrivee,
            "TdC à l'arrivée d'une attaque : temps de trajet inconnu (« N/C »).",
          ) +
          PartageChasses.noteSynchro(vars, synchro)
        : "<em>Aucune variation partagée en cours.</em>";
    return `<div class='gras'>${Utils.echapper(pseudo)}${PartageChasses.mentionPortee(
      PartageChasses.portee(data.sim, pseudo, tdc, data.monTerrain),
    )}</div>${evolution}${Ennemis._sectionArmee(pseudo)}`;
  }
  /**
   * Section du bas de la synthèse : armée complète de l'ennemi si connue sur le
   * site de guerre, sinon « non connue ». (Le tableau d'armée sera rendu quand
   * le site de guerre fournira les unités.)
   *
   * @private
   * @static
   * @param {String} pseudo
   * @return {String}
   */
  static _sectionArmee(pseudo) {
    let armee = Ennemis.armees()[pseudo.toLowerCase()];
    if (!armee || !Object.keys(armee).length)
      return "<div class='o_ennemisArmeeSynthese'><em>Armée non connue sur le site de guerre.</em></div>";
    // armée complète : une ligne par unité de NOM_UNITE présente, dans l'ordre
    let lignes = NOM_UNITE.map((nom, i) => [nom, Number(armee[nom] || armee[i] || 0)])
      .filter(([, n]) => n > 0)
      .map(
        ([nom, n]) =>
          `<tr><td>${Utils.echapper(String(nom))}</td><td>${numeral(n).format()}</td></tr>`,
      )
      .join("");
    return (
      "<div class='o_ennemisArmeeSynthese'><div class='gras'>Armée connue</div>" +
      (lignes ? `<table cellspacing='0'>${lignes}</table>` : "<em>Armée vide.</em>") +
      "</div>"
    );
  }
  /**
   * Clés des colonnes choisies (localStorage du jeu) ; à défaut, les colonnes
   * « defaut ». Pseudo et TdC actuel ne sont pas dans la liste (toujours montrés).
   *
   * @static
   * @method colonnesChoisies
   * @return {Array<String>}
   */
  static colonnesChoisies() {
    let brut = localStorage.getItem(CLE_COLONNES_ENNEMIS);
    if (brut != null) {
      try {
        let cles = JSON.parse(brut);
        if (Array.isArray(cles))
          return ENNEMIS_COLONNES.filter((c) => cles.indexOf(c.cle) >= 0).map((c) => c.cle);
      } catch (e) {
        /* valeur abîmée : on retombe sur les défauts */
      }
    }
    return ENNEMIS_COLONNES.filter((c) => c.defaut).map((c) => c.cle);
  }
  /**
   * Garde les colonnes choisies (clés connues, dans l'ordre de la liste).
   *
   * @static
   * @method choisirColonnes
   * @param {Array<String>} cles
   */
  static choisirColonnes(cles) {
    let garde = ENNEMIS_COLONNES.filter((c) => cles.indexOf(c.cle) >= 0).map((c) => c.cle);
    localStorage.setItem(CLE_COLONNES_ENNEMIS, JSON.stringify(garde));
  }
  /**
   * Colonnes montrées : celles de ENNEMIS_COLONNES choisies, dans l'ordre
   * (Pseudo et TdC actuel, toujours montrés, sont ajoutés par le tableau).
   *
   * @static
   * @method colonnesMontrees
   * @return {Array<{cle: String, titre: String}>}
   */
  static colonnesMontrees() {
    let choisies = Ennemis.colonnesChoisies();
    return ENNEMIS_COLONNES.filter((c) => choisies.indexOf(c.cle) >= 0);
  }
  /**
   * Vue choisie : « alliance » (un tableau par tag) ou « groupe » (un seul).
   *
   * @static
   * @method vue
   * @return {String}
   */
  static vue() {
    return localStorage.getItem(CLE_VUE_ENNEMIS) == "groupe" ? "groupe" : "alliance";
  }
  /**
   * Cellule d'une colonne pour un ennemi (HTML), selon sa clé.
   *
   * @private
   * @static
   * @param {String} cle
   * @param {Object} m membre avec ses colonnes (Ennemis.colonnes)
   * @return {String}
   */
  static _cellule(cle, m) {
    let date = (v) =>
      v
        ? moment(v.date, "YYYY-MM-DD HH:mm").format("DD/MM HH[h]mm")
        : "<span class='o_allVide'>—</span>";
    switch (cle) {
      case "prochain":
        return date(m.prochain);
      case "variation":
        return m.prochain ? Ennemis._signe(m.prochaine) : "<span class='o_allVide'>—</span>";
      case "total":
        return m.aMouvement ? Ennemis._signe(m.total) : "<span class='o_allVide'>—</span>";
      case "final":
        return numeral(m.final).format();
      case "trajet":
        return m.trajet != null ? Utils.intToTime(m.trajet) : "<span class='o_allVide'>N/C</span>";
      case "retour":
        return m.retour ? m.retour.format("D MMM à HH[h]mm") : "<span class='o_allVide'>N/C</span>";
      case "colonie":
        // colonisé depuis l'export public du jeu (seigneur) ; inconnu si absent
        return m.colonise
          ? "<span class='o_ennemisColonise'>Colonisé</span>"
          : "<span class='o_allVide'>—</span>";
      case "armee":
        // « connue » si l'armée est connue sur le site de guerre, « — » sinon
        return m.armeeConnue
          ? "<span class='o_ennemisArmeeConnue'>connue</span>"
          : "<span class='o_allVide'>—</span>";
      // alimentées plus tard par le site de guerre : vides pour l'instant
      case "osd":
      case "osl":
        return "<span class='o_allVide'>—</span>";
      default:
        return "";
    }
  }
  /**
   * Variation signée, à la française ; baisse du TdC ennemi (nos prises) en
   * vert, hausse en rouge.
   *
   * @private
   * @static
   * @param {Number} n
   * @return {String}
   */
  static _signe(n) {
    let classe = n < 0 ? "o_ennemisBaisse" : n > 0 ? "o_ennemisHausse" : "";
    return `<span class='${classe}'>${numeral(n).format("+0,0")}</span>`;
  }
  /**
   * Un tableau de membres ennemis (HTML), avec ou sans la colonne « Alliance ».
   *
   * @private
   * @static
   * @param {Array} membres
   * @param {Array<{cle: String, titre: String}>} colonnes
   * @param {Boolean} avecAlliance colonne « Alliance » après le pseudo (vue regroupée)
   * @return {String}
   */
  static _tableau(membres, colonnes, avecAlliance) {
    let entetes =
        "<th>Pseudo</th><th>TdC actuel</th>" +
        (avecAlliance ? "<th>Alliance</th>" : "") +
        colonnes.map((c) => `<th>${c.titre}</th>`).join(""),
      lignes = membres
        .map(
          (m) =>
            `<tr data-pseudo='${Utils.echapper(m.pseudo)}' data-tdc='${m.tdc}'>` +
            `<td class='o_ennemisPseudo'><a href='Membre.php?Pseudo=${encodeURIComponent(m.pseudo)}'>${Utils.echapper(m.pseudo)}</a></td>` +
            `<td>${numeral(m.tdc).format()}</td>` +
            (avecAlliance ? `<td>${Utils.echapper(m.tag)}</td>` : "") +
            colonnes.map((c) => `<td>${Ennemis._cellule(c.cle, m)}</td>`).join("") +
            "</tr>",
        )
        .join("");
    return `<table class='o_ennemisTable'><thead><tr>${entetes}</tr></thead><tbody>${lignes}</tbody></table>`;
  }
  /**
   * Contenu de la vue (HTML) à partir des données : barre des deux vues, puis
   * les tableaux (un par alliance, ou un seul regroupé).
   *
   * @static
   * @method contenu
   * @param {Object} data Ennemis.donnees
   * @return {String}
   */
  static contenu(data) {
    if (data.sansTags)
      return "<p class='o_ennemisVide'>Aucune alliance ennemie : ajoute une section « ===== GUERRE ===== » au sujet « Réglages de l'extension » du forum.</p>";
    let colonnes = Ennemis.colonnesMontrees(),
      choisies = Ennemis.colonnesChoisies(),
      vue = Ennemis.vue(),
      // sélecteur de colonnes en haut de la page : une case par colonne
      // affichable, puis « Valider la sélection » (demande du mainteneur,
      // 02/01/2027). Pseudo et TdC actuel sont toujours montrés, donc absents.
      cases = ENNEMIS_COLONNES.map(
        (c) =>
          `<label class='o_ennemisCaseColonne'><input type='checkbox' data-colonne='${c.cle}'${choisies.indexOf(c.cle) >= 0 ? " checked" : ""}/> ${c.label}</label>`,
      ).join(""),
      selecteur =
        `<div class='o_ennemisColonnesChoix'><div class='o_ennemisCases'>${cases}</div>` +
        `<button type='button' class='dt-button o_ennemisValiderColonnes'>Valider la sélection</button></div>`,
      bouton = (v, t) =>
        `<button type='button' class='dt-button o_ennemisVue${vue == v ? " o_ennemisVueActive" : ""}' data-vue='${v}'>${t}</button>`,
      barre = `<div class='o_ennemisBarre'>${bouton("alliance", "Par alliance")}${bouton("groupe", "Regroupé")}</div>`,
      corps;
    if (vue == "groupe") {
      let membres = [];
      data.alliances.forEach((a) => a.membres.forEach((m) => membres.push({ ...m, tag: a.tag })));
      let illisibles = data.alliances.filter((a) => !a.lisible).map((a) => a.tag);
      corps =
        (membres.length
          ? Ennemis._tableau(membres, colonnes, true)
          : "<p class='o_ennemisVide'>Aucun membre ennemi lisible.</p>") +
        (illisibles.length
          ? `<p class='o_ennemisVide'>Classement illisible : ${illisibles.map((t) => Utils.echapper(t)).join(", ")}.</p>`
          : "");
    } else {
      corps = data.alliances
        .map(
          (a) =>
            `<div class='o_ennemisAlliance'><h3 class='o_ennemisTitre'>${Utils.echapper(a.tag)}</h3>` +
            (a.lisible
              ? a.membres.length
                ? Ennemis._tableau(a.membres, colonnes, false)
                : "<p class='o_ennemisVide'>Aucun membre.</p>"
              : "<p class='o_ennemisVide'>Classement illisible.</p>") +
            "</div>",
        )
        .join("");
    }
    return selecteur + barre + `<div class='o_ennemisTables'>${corps}</div>`;
  }
  /**
   * Montre la vue dans le conteneur : « Chargement… », puis les tableaux une
   * fois les données prêtes. Les données sont lues une fois par page et
   * réutilisées quand on bascule de vue.
   *
   * @static
   * @method afficher
   * @param {*} $conteneur élément où rendre la vue
   */
  static afficher($conteneur) {
    $conteneur.html("<p class='o_ennemisVide'>Chargement des ennemis…</p>");
    Ennemis._chargement = Ennemis._chargement || Ennemis.donnees();
    Ennemis._chargement.then(
      (data) => Ennemis._brancherVues($conteneur, data),
      (e) => {
        Journal.erreur("Ennemis", "chargement impossible", { message: e && e.message });
        $conteneur.html("<p class='o_ennemisVide'>Lecture des ennemis impossible : réessaie.</p>");
        Ennemis._chargement = null;
      },
    );
  }
  /**
   * Rend le contenu dans le conteneur et branche les boutons des deux vues (un
   * clic garde le choix et réaffiche).
   *
   * @private
   * @static
   */
  static _brancherVues($conteneur, data) {
    $conteneur.html(Ennemis.contenu(data));
    // bouton « Envoyer au site de guerre » (VA + RC hors alliance), en haut ;
    // seulement pour un testeur avec la config (GuerreSite.actif())
    let $guerre = typeof GuerreSite != "undefined" && GuerreSite.bouton && GuerreSite.bouton();
    if ($guerre) $conteneur.prepend($("<div class='o_ennemisGuerreEnvoi'></div>").append($guerre));
    $conteneur.find(".o_ennemisVue").on("click", (e) => {
      localStorage.setItem(CLE_VUE_ENNEMIS, $(e.currentTarget).data("vue"));
      Ennemis._brancherVues($conteneur, data);
    });
    $conteneur.find(".o_ennemisValiderColonnes").on("click", () => {
      let cles = $conteneur
        .find(".o_ennemisCases input:checked")
        .map((i, c) => $(c).data("colonne"))
        .get();
      Ennemis.choisirColonnes(cles);
      Ennemis._brancherVues($conteneur, data);
    });
    Ennemis._brancherInfobulle($conteneur, data);
  }
  /**
   * Info-bulle de synthèse au survol (ou au toucher) de chaque ligne ennemie,
   * comme la page Membres : elle réutilise l'info-bulle et le placement de
   * AllianceFzzz. Sans simulation (aucune alliance), rien n'est branché.
   *
   * @private
   * @static
   */
  static _brancherInfobulle($conteneur, data) {
    if (!data.sim) return;
    let $info = AllianceFzzz._infobulle(),
      tactile = window.matchMedia && window.matchMedia("(hover: none)").matches,
      placer = (x, y) => AllianceFzzz._placer($info, x, y);
    $conteneur.find("tr[data-pseudo]").each((i, tr) => {
      let $tr = $(tr),
        pseudo = $tr.attr("data-pseudo"),
        tdc = Number($tr.attr("data-tdc")) || 0,
        html = Ennemis.synthese(data, pseudo, tdc);
      if (tactile)
        $tr.on("click", (e) => {
          if ($(e.target).closest("a, button, input").length) return;
          if ($info.is(":visible") && $info.data("ligne") === pseudo) return $info.hide();
          $info.html(html).data("ligne", pseudo).show();
          placer(e.pageX, e.pageY);
        });
      else
        $tr
          .on("mouseenter", () => $info.html(html).data("ligne", pseudo).show())
          .on("mousemove", (e) => placer(e.pageX, e.pageY))
          .on("mouseleave", () => $info.hide());
    });
    if (tactile)
      $(document)
        .off("click.ennemisInfobulle")
        .on("click.ennemisInfobulle", (e) => {
          if (!$(e.target).closest(".o_ennemisTable tr[data-pseudo], #o_allInfobulle").length)
            $info.hide();
        });
  }
}

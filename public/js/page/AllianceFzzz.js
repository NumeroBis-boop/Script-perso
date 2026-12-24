/*
 * AllianceFzzz.js
 * NumeroBis-boop
 **********************************************************************/

// vue à rouvrir après le rechargement qui suit « Temps de trajet » synchronisé
const CLE_VUE_APRES_SYNCHRO = "fzzz_vueMembresApresSynchro";
// vues de la page Membres, dans l'ordre du réglage « vueMembres »
const VUES_MEMBRES = ["reset", "trajet", "floods"];
// police du tableau des membres réduite jusqu'à ce pourcentage pour qu'il tienne en entier
const TAILLE_MIN_MEMBRES = 60;
let ajustementMembresActif = false;
// membre sans mouvement en cours, ou sans temps de trajet connu : après les autres dans le tri croissant
const ALLIANCE_SANS_MOUVEMENT = 9999999999;
// colonnes ajoutées en fin de ligne au tableau des membres, montrées dans la vue
// « Floods et chasses en cours » quand leur case des Préférences est cochée ;
// forum : remplie d'après les partages du forum, lus au premier choix de la vue
const ALLIANCE_COLONNES_FZZZ = [
  {
    cle: "membresFloodsDernier",
    titre: "Date dernier<br/>mouvement",
    forum: true,
    ordre: ALLIANCE_SANS_MOUVEMENT,
  },
  { cle: "membresFloodsTotal", titre: "Variation<br/>totale de TdC", forum: true, ordre: 0 },
  {
    cle: "membresFloodsProchain",
    titre: "Date du prochain<br/>mouvement",
    forum: true,
    ordre: ALLIANCE_SANS_MOUVEMENT,
  },
  { cle: "membresFloodsVariation", titre: "Prochaine<br/>variation de TdC", forum: true, ordre: 0 },
  { cle: "membresFloodsFinal", titre: "TdC<br/>final", forum: true, ordre: 0 },
  {
    cle: "membresFloodsTrajet",
    titre: "Temps de<br/>trajet",
    forum: false,
    ordre: ALLIANCE_SANS_MOUVEMENT,
  },
  // rapport d'une attaque lancée à l'ouverture de la page, comme la colonne
  // « Retour » de la vue « Temps de trajet »
  { cle: "membresFloodsRetour", titre: "Retour", forum: false, ordre: ALLIANCE_SANS_MOUVEMENT },
  // copie des cellules « Etat » du jeu : sa colonne ne peut pas passer après
  // celles de l'extension sans changer l'ordre de la vue « Standard »
  { cle: "membresFloodsEtat", titre: "État de<br/>la colonie", forum: false, ordre: "" },
];

// « Gérer MF » : cibles choisies au plus, envoyées dans les cases de la vue Multi-flood opti
const MF_CIBLES_MAX = 5;
// tutoriel Passeur : membre inventé ajouté au tableau pour montrer une heure de
// synchro, même sans partage en cours (demande du mainteneur, 06/12/2026)
const MEMBRE_FICTIF = "joueur_fictif";
// temps de trajet vers lui (1 h 12 min 30 s, l'exemple du tutoriel)
const TRAJET_FICTIF = 4350;

/**
 * Page Membres de l'alliance : vues « Standard » (tableau du jeu, à
 * l'ouverture), « Temps de trajet » et « Floods et chasses en cours ». Les
 * chasses et floods partagés dans le forum (PartageChasses) ne sont lus qu'au
 * premier choix de cette dernière vue ; ils remplissent ses colonnes et
 * l'infobulle de l'évolution future du TdC au survol d'une ligne, où est
 * surlignée la ligne du TdC à l'arrivée d'une attaque lancée à l'ouverture.
 *
 * @class AllianceFzzz
 */
class AllianceFzzz {
  /**
   * Ajoute les colonnes Fzzz (vides) avant l'initialisation de DataTable.
   *
   * @static
   * @method colonnes
   */
  static colonnes() {
    let $t = $("#tabMembresAlliance");
    // case « Sans config alliance » : rien de partagé, pas de vue « Floods et chasses en cours »
    AllianceFzzz.avecFloods = Utils.affichage("membresFloods") && !Utils.sansConfigAlliance();
    if (AllianceFzzz.avecFloods)
      $t.find("thead tr").append(
        ALLIANCE_COLONNES_FZZZ.map(
          (c, i) => `<th class='o_allColFzzz o_allCol${i}'>${c.titre}</th>`,
        ).join(""),
      );
    // « Gérer MF » mène à la vue Multi-flood opti, absente quand le groupe Attaque est décoché
    AllianceFzzz.avecMF = !Utils.origine("Attaque");
    if (AllianceFzzz.avecMF) {
      $t.find("thead tr").append(
        `<th class='o_allColMF' data-orderable='false' data-searchable='false'>MF</th>`,
      );
      $t.find("tbody tr").append(`<td class='o_allColMF'></td>`);
    }
    // rang : largeur au plus juste (le libellé ne passe plus sur toute la ligne)
    $t.find("thead th:eq(2)").addClass("o_allRang");
    $t.find("tbody tr").each((i, tr) => $(tr).find("td:eq(2)").addClass("o_allRang"));
    if (AllianceFzzz.avecFloods)
      $t.find("tbody tr").each((i, tr) => {
        $(tr).append(
          ALLIANCE_COLONNES_FZZZ.map(
            (c, j) =>
              `<td class='o_allColFzzz o_allCol${j}' data-order='${c.ordre}'>${c.forum ? "…" : ""}</td>`,
          ).join(""),
        );
      });
    // ligne des totaux (pied fusionné sur toutes les colonnes) déplacée sous le
    // tableau : l'extension Responsive de DataTables plante sur un pied fusionné
    // dès qu'on masque ou affiche une colonne
    let $pied = $t.find("tfoot");
    if ($pied.length) {
      $(`<div id='o_allTotaux' class='centre gras'></div>`)
        .html($pied.find("td").first().html())
        .insertAfter($t);
      $pied.remove();
    }
  }
  /**
   * Boutons de vue ; partages du forum lus au premier choix de leur vue.
   *
   * @static
   * @method installer
   * @param {Function} synchroniser récupère les coordonnées (ancien « Synchroniser »)
   * @param {Boolean} avecTrajet colonnes Tdt / Retour présentes (coordonnées en cache)
   * @param {Function} [tempsTrajet] pseudo → temps de trajet (s) à ma vitesse d'attaque, null si inconnu
   */
  static installer(synchroniser, avecTrajet, tempsTrajet = () => null) {
    // coordonnées de la Carte, sinon celles de l'export des joueurs gardé
    let tempsVers = (pseudo) => AllianceFzzz.trajet(pseudo, tempsTrajet);
    let api = $("#tabMembresAlliance").DataTable(),
      // heure d'une attaque lancée à l'ouverture de la page, comme la colonne « Retour »
      ouverture = Horloge.clic(),
      // nombre de colonnes lu dans les réglages : columns() sans sélecteur plante en 1.10.16
      n = api.settings()[0].aoColumns.length,
      // colonne « MF » en dernier, montrée seulement pendant « Gérer MF »
      mf = AllianceFzzz.avecMF ? n - 1 : -1,
      // colonnes de la vue « Floods et chasses en cours », sans elles si sa case est décochée
      k = AllianceFzzz.avecFloods === false ? 0 : ALLIANCE_COLONNES_FZZZ.length,
      fzzz = [...Array(k).keys()].map((i) => n - (mf >= 0 ? 1 : 0) - k + i),
      trajet = avecTrajet ? [9, 10] : [],
      // colonne de numérotation du jeu (1, 2, 3…) : masquée dans toutes les vues
      numero = [0, 1].find((c) =>
        AllianceFzzz._lignes(api).every((r) => /^\s*\d+\s*$/.test($(api.cell(r, c).node()).text())),
      ),
      autres = [...Array(n).keys()].filter((i) => !fzzz.includes(i) && !trajet.includes(i)),
      entete = (i) => $(api.column(i).header()).text().trim(),
      terrain = [...Array(n).keys()].find((i) => entete(i) == "Terrain") ?? 5,
      // épées de portée du jeu (Compte+) : colonnes sans titre de part et d'autre du terrain
      epees = [terrain - 1, terrain + 1].filter((i) => i >= 0 && i < n && entete(i).length <= 1),
      // les deux cellules du jeu sous l'en-tête « Etat » (fusionné : header() n'y mène pas)
      etat = [...Array(n).keys()].filter(
        (i) => $(api.settings()[0].aoHeader[0]?.[i]?.cell).text().trim() == "Etat",
      ),
      // vue « Floods » : les colonnes cochées dans les Préférences ; aucune : le pseudo
      choisies = [
        ...(Utils.affichage("membresFloodsRang") ? [2] : []),
        ...(Utils.affichage("membresFloodsPseudo") ? [3] : []),
        ...(Utils.affichage("membresFloodsTdc") ? [terrain, ...epees] : []),
        ...fzzz.filter((c, j) => Utils.affichage(ALLIANCE_COLONNES_FZZZ[j].cle)),
      ],
      floods = choisies.length ? choisies : [3],
      vues = {
        trajet: (i) => !fzzz.includes(i) && i !== numero,
        reset: (i) => autres.includes(i) && i !== numero,
        floods: (i) => floods.includes(i),
      },
      // toujours un booléen : visible(undefined) de DataTables lit au lieu de cacher
      visible = (vue, i) => (i == mf ? !!AllianceFzzz.modeMF : !!vues[vue](i)),
      courante = "reset",
      // partages du forum (une requête par sujet de membre) : lus seulement
      // quand la vue qui les affiche est choisie
      partagesLus = false,
      appliquer = (vue) => {
        courante = vue;
        for (let i = 0; i < n; i++) api.column(i).visible(visible(vue, i), false);
        $("#tabMembresAlliance").toggleClass("o_allVueFloods", vue == "floods");
        api.columns.adjust().draw(false);
        AllianceFzzz.ajusterTaille();
        $(".o_allVue").removeClass("o_allVueActive");
        $(`.o_allVue[data-vue='${vue}']`).addClass("o_allVueActive");
        if (vue == "floods" && !partagesLus) {
          partagesLus = true;
          AllianceFzzz._charger(api, tempsVers, ouverture);
          if (
            k &&
            (Utils.affichage("membresFloodsTrajet") || Utils.affichage("membresFloodsRetour"))
          )
            AllianceFzzz._completerTrajets(api, tempsTrajet, ouverture);
        }
      };
    let $boutons = $("#tabMembresAlliance_wrapper .dt-buttons");
    if (!$boutons.length)
      $boutons = $("<div class='dt-buttons'></div>").prependTo("#tabMembresAlliance_wrapper");
    $boutons.prepend(
      `<a class='dt-button o_allVue' data-vue='reset' href='#'><span>Standard</span></a>
       <a class='dt-button o_allVue' data-vue='trajet' href='#'><span>Temps de trajet</span></a>
       ${k ? `<a class='dt-button o_allVue' data-vue='floods' href='#'><span>Floods et chasses en cours</span></a>` : ""}`,
    );
    $boutons.find(".o_allVue").on("click", (e) => {
      e.preventDefault();
      let vue = e.currentTarget.dataset.vue,
        $b = $(e.currentTarget);
      if ($b.hasClass("disabled")) return false;
      // temps de trajet sans coordonnées en cache : on les récupère, puis on recharge
      if (vue == "trajet" && !avecTrajet) {
        $b.addClass("disabled").find("span").text("Temps de trajet…");
        // après le rechargement qui suit, la page s'ouvre sur cette vue
        try {
          sessionStorage.setItem(CLE_VUE_APRES_SYNCHRO, "trajet");
        } catch (err) {}
        synchroniser((faits, total) => $b.find("span").text(`Temps de trajet… (${faits}/${total})`))
          .then(() => location.reload())
          .catch((err) => {
            $b.removeClass("disabled").find("span").text("Temps de trajet");
            $.toast({ ...TOAST_ERROR, text: err.message || "Erreur de synchronisation." });
          });
        return false;
      }
      appliquer(vue);
      return false;
    });
    // vue choisie dans les préférences (« Temps de trajet » seulement si les
    // coordonnées sont en cache : sinon il faudrait les lire), ou celle qui
    // suit une synchronisation des temps de trajet
    let parDefaut = VUES_MEMBRES[parseInt(monProfil.parametre["vueMembres"].valeur) || 0],
      initiale =
        (parDefaut == "trajet" && !avecTrajet) || (parDefaut == "floods" && !k)
          ? "reset"
          : parDefaut;
    try {
      initiale = sessionStorage.getItem(CLE_VUE_APRES_SYNCHRO) || initiale;
      sessionStorage.removeItem(CLE_VUE_APRES_SYNCHRO);
    } catch (e) {}
    // largeur commune : celle de la vue la plus large, pour que l'encart ne
    // change pas de taille d'une vue à l'autre (les colonnes se répartissent)
    let vuesAffichees = k ? VUES_MEMBRES : VUES_MEMBRES.filter((v) => v != "floods"),
      fixerLargeur = () => {
        // écran étroit (mobile) : le cadre suit le tableau jusqu'à la largeur de
        // l'écran, pas de largeur fixe ; la police se réduit s'il ne tient pas
        if (window.matchMedia && window.matchMedia("(max-width: 760px)").matches)
          return AllianceFzzz.ajusterTaille();
        let $t = $("#tabMembresAlliance"),
          $w = $("#tabMembresAlliance_wrapper"),
          vue = courante,
          max = 0;
        // mesuré à la police entière : réduite, la largeur commune rétrécirait à chaque passage
        $t.css("font-size", "");
        $w.css("width", "");
        $t.addClass("o_allMesure");
        vuesAffichees.forEach((v) => {
          for (let i = 0; i < n; i++) api.column(i).visible(visible(v, i), false);
          max = Math.max(max, $t.outerWidth());
        });
        $t.removeClass("o_allMesure");
        $w.css("width", max + "px");
        // second passage à la largeur fixée : une vue dont le contenu déborde
        // (rang à largeur fixe, en-têtes) agrandit la largeur commune
        vuesAffichees.forEach((v) => {
          for (let i = 0; i < n; i++) api.column(i).visible(visible(v, i), false);
          max = Math.max(max, $t.outerWidth());
        });
        // jamais plus large que le cadre de la page : les colonnes se resserrent
        let cadre = $w.parent().closest("#centre, center, div").innerWidth();
        if (cadre) max = Math.min(max, cadre);
        $w.css("width", max + "px");
        appliquer(vue);
      };
    AllianceFzzz._fixerLargeur = fixerLargeur;
    // une colonne illisible ne doit pas empêcher les vues de s'installer
    if (k)
      try {
        AllianceFzzz._remplirTrajets(api, tempsVers, ouverture);
      } catch (e) {
        console.error("Fzzz : temps de trajet des membres", e);
      }
    if (k && Utils.affichage("membresFloodsEtat"))
      try {
        AllianceFzzz._copierEtats(api, etat);
      } catch (e) {
        console.error("Fzzz : état de la colonie des membres", e);
      }
    appliquer(initiale);
    fixerLargeur();
    // sur un écran étroit, fixerLargeur ne fait que réduire la police : la colonne est montrée avant
    if (mf >= 0)
      AllianceFzzz.installerMF(api, mf, tempsVers, () => {
        appliquer(courante);
        fixerLargeur();
      });
  }
  /**
   * Police du tableau des membres réduite par pas de 5 %, jusqu'à
   * TAILLE_MIN_MEMBRES, tant qu'il dépasse de son cadre ; refaite quand la
   * fenêtre change de taille (affichage seulement).
   *
   * @static
   * @method ajusterTaille
   */
  static ajusterTaille() {
    let t = document.getElementById("tabMembresAlliance"),
      w = document.getElementById("tabMembresAlliance_wrapper");
    if (!t || !w) return;
    t.style.fontSize = "";
    // tableau caché (Carte, Stats membres) : rien à mesurer
    if (!w.clientWidth) return;
    let base = parseFloat(getComputedStyle(t).fontSize),
      taille = 100,
      deborde = () => Math.max(w.scrollWidth, t.offsetWidth) > w.clientWidth + 1;
    while (taille > TAILLE_MIN_MEMBRES && deborde()) {
      taille -= 5;
      t.style.fontSize = (base * taille) / 100 + "px";
    }
    if (!ajustementMembresActif) {
      ajustementMembresActif = true;
      /** @type {any} */
      let attente = null;
      $(window).on("resize", () => {
        clearTimeout(attente);
        attente = setTimeout(
          () => (AllianceFzzz._fixerLargeur || AllianceFzzz.ajusterTaille)(),
          150,
        );
      });
    }
  }
  /**
   * Temps de trajet jusqu'à un membre, à ma Vitesse d'attaque (niveau lu sur
   * la page Laboratoire, relu après chaque recherche) : coordonnées de la
   * Carte de l'alliance (vue « Temps de trajet »), sinon celles de l'export
   * des joueurs gardé dans le navigateur (ExportJoueurs).
   *
   * @static
   * @method trajet
   * @param {String} pseudo
   * @param {Function} tempsTrajet celui de la page (coordonnées de la Carte)
   * @return {Number|null} secondes, null si inconnu
   */
  static trajet(pseudo, tempsTrajet = () => null) {
    let s = tempsTrajet(pseudo);
    if (s != null) return s;
    if (!((monProfil.niveauRecherche || [])[6] >= 0)) return null;
    let base = Utils.lireStockage(ExportJoueurs.cle).joueurs || {},
      cle =
        pseudo in base
          ? pseudo
          : Object.keys(base).find((p) => p.toLowerCase() == String(pseudo).toLowerCase()),
      c = cle ? base[cle] : null;
    return c ? monProfil.getTempsParcours2({ x: c[0], y: c[1] }) : null;
  }
  /**
   * Colonnes « Temps de trajet » et « Retour » de la vue « Floods »
   * (AllianceFzzz.trajet) : le retour est celui de la vue « Temps de
   * trajet », départ à l'ouverture de la page, à la minute du rapport.
   * Sans requête.
   *
   * @private
   * @static
   * @param {Function} trajet pseudo → temps de trajet (s), null si inconnu
   * @param {Object} ouverture heure (moment) de l'ouverture de la page
   * @return {Number} nombre de membres sans temps de trajet
   */
  static _remplirTrajets(api, trajet, ouverture = Horloge.clic()) {
    let c = AllianceFzzz._colonne(api, "membresFloodsTrajet"),
      cr = AllianceFzzz._colonne(api, "membresFloodsRetour"),
      inconnus = 0;
    AllianceFzzz._lignes(api).forEach((r) => {
      let s = trajet($(api.cell(r, 3).node()).text().trim()),
        retour = s != null ? Utils.roundMinute(s, ouverture) : null;
      if (s == null) inconnus++;
      $(api.cell(r, c).node())
        .attr("data-order", s != null ? s : ALLIANCE_SANS_MOUVEMENT)
        .toggleClass("o_allVide", s == null)
        .text(s != null ? Utils.intToTime(s) : "N/C");
      $(api.cell(r, cr).node())
        .attr("data-order", retour ? retour.unix() : ALLIANCE_SANS_MOUVEMENT)
        .toggleClass("o_allVide", !retour)
        .text(retour ? retour.format("D MMM à HH[h]mm") : "N/C");
    });
    api.rows().invalidate("dom");
    return inconnus;
  }
  /**
   * Colonne « État de la colonie » de la vue « Floods » : copie du contenu des
   * cellules « Etat » du jeu, sans leurs id (uniques dans la page), triée sur
   * leur texte et celui de leurs images. Sans requête.
   *
   * @private
   * @static
   * @param {Number[]} etat indices des cellules « Etat » du jeu
   */
  static _copierEtats(api, etat) {
    let c = AllianceFzzz._colonne(api, "membresFloodsEtat");
    AllianceFzzz._lignes(api).forEach((r) => {
      let $copie = $(api.cell(r, c).node()).empty(),
        textes = [];
      etat.forEach((i) => {
        let $td = $(api.cell(r, i).node()),
          texte = [
            $td.text().trim(),
            ...$td
              .find("img")
              .map((j, img) => img.alt || img.title)
              .get(),
          ]
            .filter(Boolean)
            .join(" ");
        if (!texte && !$td.children().length) return;
        if (textes.length) $copie.append(" ");
        $copie.append($td.contents().clone());
        textes.push(texte);
      });
      $copie.find("[id]").removeAttr("id");
      $copie.attr("data-order", textes.filter(Boolean).join(" "));
    });
    api.rows().invalidate("dom");
  }
  /**
   * Membres sans coordonnées connues : l'export public des joueurs (une
   * requête, relue au plus une fois par heure, ExportJoueurs.base), lu au
   * premier choix de la vue « Floods » quand sa colonne « Temps de trajet »
   * ou « Retour » est cochée, puis les colonnes refaites.
   *
   * @private
   * @static
   * @param {Function} tempsTrajet celui de la page (coordonnées de la Carte)
   * @param {Object} ouverture heure (moment) de l'ouverture de la page
   */
  static _completerTrajets(api, tempsTrajet, ouverture = Horloge.clic()) {
    let trajet = (p) => AllianceFzzz.trajet(p, tempsTrajet);
    if (
      !((monProfil.niveauRecherche || [])[6] >= 0) ||
      !AllianceFzzz._remplirTrajets(api, trajet, ouverture)
    )
      return Promise.resolve();
    return ExportJoueurs.base()
      .then(() => {
        AllianceFzzz._remplirTrajets(api, trajet, ouverture);
        api.draw(false);
      })
      .catch((e) => Journal.info("Membres", "temps de trajet : export des joueurs illisible", e));
  }
  /**
   * Indice dans le tableau d'une colonne ajoutée (ALLIANCE_COLONNES_FZZZ).
   *
   * @private
   * @static
   * @param {String} cle
   * @return {Number}
   */
  static _colonne(api, cle) {
    return (
      api.settings()[0].aoColumns.length -
      (AllianceFzzz.avecMF ? 1 : 0) -
      ALLIANCE_COLONNES_FZZZ.length +
      ALLIANCE_COLONNES_FZZZ.findIndex((c) => c.cle == cle)
    );
  }
  /**
   * Lit les sujets communs des chasses et des floods du forum, remplit
   * les colonnes Fzzz et prépare l'infobulle de chaque ligne.
   *
   * @private
   */
  static _charger(api, tempsTrajet, ouverture) {
    let mesure = Journal.mesurer("Page Membres, vue « Floods et chasses en cours »");
    PartageChasses.charger()
      .then((d) =>
        PartageChasses.tdcCibles(d, AllianceFzzz._tdcTableau(api)).then((cibles) =>
          AllianceFzzz._remplir(api, d, tempsTrajet, ouverture, cibles),
        ),
      )
      .catch(() =>
        ALLIANCE_COLONNES_FZZZ.filter((c) => c.forum).forEach((c) => {
          let col = AllianceFzzz._colonne(api, c.cle);
          AllianceFzzz._lignes(api).forEach((r) => $(api.cell(r, col).node()).text("—"));
        }),
      )
      .then(mesure.fin);
  }
  /**
   * TdC du tableau du jeu : pseudo → TdC actuel.
   *
   * @private
   * @static
   * @return {Object<string, Number>}
   */
  static _tdcTableau(api) {
    /** @type {Object<string, Number>} */
    let tdc = {};
    AllianceFzzz._lignes(api).forEach((/** @type {Number} */ r) => {
      tdc[$(api.cell(r, 3).node()).text().trim()] =
        numeral($(api.cell(r, 5).node()).text()).value() || 0;
    });
    return tdc;
  }
  /**
   * Variation signée et colorée ; « ~ » si une prise n'est qu'estimée au lancement.
   *
   * @private
   */
  static _signe(v, estimee = false) {
    if (v == 0) return `<span>0</span>`;
    return `<span class='${v > 0 ? "o_varPos" : "o_varNeg"}'>${v > 0 ? "+" : "−"}${estimee ? "~" : ""}${numeral(Math.abs(v)).format()}</span>`;
  }
  /**
   * @private
   * @param {Function} tempsTrajet pseudo → temps de trajet (s), null si inconnu
   * @param {Object} ouverture heure (moment) d'une attaque lancée à l'ouverture de la page
   * @param {Object} [cibles] {pseudo: TdC} des cibles hors alliance lues (PartageChasses.tdcCibles)
   */
  static _remplir(api, d, tempsTrajet = () => null, ouverture = Horloge.clic(), cibles = {}) {
    let $info = AllianceFzzz._infobulle();
    // cellules lues par l'API : celles des colonnes masquées ne sont pas dans la page
    let cellule = (r, c) => $(api.cell(r, c).node()),
      colonne = (cle) => AllianceFzzz._colonne(api, cle),
      // TdC actuels des membres (tableau du jeu) : base de la simulation des prises
      connus = AllianceFzzz._tdcTableau(api);
    let sim = PartageChasses.simuler(d, { ...cibles, ...connus }),
      monPseudo = String(monProfil.pseudo || "").toLowerCase(),
      monTerrain =
        Object.entries(connus).find(([p]) => p.toLowerCase() == monPseudo)?.[1] || Utils.terrain,
      tactile = window.matchMedia && window.matchMedia("(hover: none)").matches,
      placer = (x, y) => AllianceFzzz._placer($info, x, y);
    AllianceFzzz._lignes(api).forEach((r) => {
      let $tr = $(api.row(r).node()),
        pseudo = cellule(r, 3).text().trim(),
        terrain = connus[pseudo],
        vars = PartageChasses.chronologie(sim, pseudo),
        total = vars.reduce((t, v) => t + v.delta, 0),
        final = terrain + total,
        dernier = vars[vars.length - 1],
        // prochain mouvement : la première minute où son TdC change, avec tous
        // ses mouvements (un multi-flood compte pour un) ; une minute dont les
        // prises sont nulles (hors portée) ne compte pas (règle du mainteneur)
        somme = (lignes) => lignes.reduce((t, v) => t + v.delta, 0),
        minute = vars.map((v) => v.date).find((d) => somme(vars.filter((v) => v.date == d)) != 0),
        prochains = vars.filter((v) => v.date == minute),
        prochaine = somme(prochains),
        // on ne s'attaque pas soi-même
        moi = pseudo.toLowerCase() == String(monProfil.pseudo).toLowerCase(),
        trajet = moi ? null : tempsTrajet(pseudo),
        arrivee = moi ? null : PartageChasses.arriveeAttaque(vars, trajet, ouverture),
        synchro = moi
          ? null
          : {
              secondes: trajet,
              maintenant: ouverture,
              portee: PartageChasses.porteeParMinute(sim, pseudo, terrain, monTerrain),
            },
        date = (v, cle) =>
          cellule(r, colonne(cle))
            .attr(
              "data-order",
              v ? moment(v.date, "YYYY-MM-DD HH:mm").unix() : ALLIANCE_SANS_MOUVEMENT,
            )
            .toggleClass("o_allVide", !v)
            .html(v ? moment(v.date, "YYYY-MM-DD HH:mm").format("DD/MM HH:mm") : "—"),
        variation = (lignes, somme, cle) =>
          cellule(r, colonne(cle))
            .attr("data-order", somme)
            .toggleClass("o_allVide", !lignes.length)
            .html(
              lignes.length
                ? AllianceFzzz._signe(
                    somme,
                    lignes.some((v) => v.statut == "inconnu"),
                  )
                : "—",
            );
      date(dernier, "membresFloodsDernier");
      variation(vars, total, "membresFloodsTotal");
      date(prochains[0], "membresFloodsProchain");
      variation(prochains, prochaine, "membresFloodsVariation");
      cellule(r, colonne("membresFloodsFinal"))
        .attr("data-order", final)
        .html(numeral(final).format());
      // infobulle : TdC après chaque variation, comme la synthèse de la page membre
      let html = `<div class='gras'>${Utils.echapper(pseudo)}${PartageChasses.mentionPortee(PartageChasses.portee(sim, pseudo, terrain, monTerrain))}</div>${
        vars.length
          ? `<table cellspacing='0'>${PartageChasses.lignesEvolution(terrain, vars, arrivee ? arrivee.ligne : null, "gras", synchro)}</table>` +
            PartageChasses.noteArrivee(
              arrivee,
              moi
                ? ""
                : "TdC à l'arrivée d'une attaque : temps de trajet inconnu (vue « Temps de trajet »).",
            ) +
            PartageChasses.noteSynchro(vars, synchro)
          : "<em>Aucune variation partagée en cours.</em>"
      }`;
      // souris : au survol ; écran tactile (pas de survol) : au toucher de la ligne
      if (tactile)
        $tr.on("click", (e) => {
          if ($(e.target).closest("a, button, input").length) return;
          if ($info.is(":visible") && $info.data("ligne") === r) return $info.hide();
          $info.html(html).data("ligne", r).show();
          placer(e.pageX, e.pageY);
        });
      else
        $tr
          .on("mouseenter", () => $info.html(html).data("ligne", r).show())
          .on("mousemove", (e) => placer(e.pageX, e.pageY))
          .on("mouseleave", () => $info.hide());
    });
    if (tactile)
      $(document).on("click", (e) => {
        if (!$(e.target).closest("#tabMembresAlliance tbody tr, #o_allInfobulle").length)
          $info.hide();
      });
    api.rows().invalidate("dom").draw(false);
    // les colonnes remplies ont pu élargir la vue « Floods et chasses »
    if (AllianceFzzz._fixerLargeur) AllianceFzzz._fixerLargeur();
  }
  /**
   * Lignes des membres, sans celle de joueur_fictif (tutoriel) : ni TdC, ni
   * simulation, ni cible de multi-flood, ni lecture pour elle.
   *
   * @private
   * @static
   * @return {Number[]} indices des lignes
   */
  static _lignes(api) {
    return api.rows()[0].filter((r) => !$(api.row(r).node()).hasClass("o_allFictif"));
  }
  /**
   * @private
   * @static
   * @return {any} info-bulle des lignes (jQuery), créée cachée au premier appel
   */
  static _infobulle() {
    let $info = $("#o_allInfobulle");
    if (!$info.length) $info = $("<div id='o_allInfobulle'></div>").appendTo("body").hide();
    return $info;
  }
  /**
   * Info-bulle près du pointeur, sans sortir de l'écran (téléphone).
   *
   * @private
   * @static
   */
  static _placer($info, x, y) {
    let tuto = $("#o_tutoBulle:visible")[0]?.getBoundingClientRect();
    $info.css(
      AllianceFzzz.positionInfobulle(
        x,
        y,
        $info.outerWidth(),
        $info.outerHeight(),
        {
          x: window.scrollX,
          y: window.scrollY,
          largeur: document.documentElement.clientWidth,
          hauteur: document.documentElement.clientHeight,
        },
        tuto && {
          left: tuto.left + window.scrollX,
          top: tuto.top + window.scrollY,
          right: tuto.right + window.scrollX,
          bottom: tuto.bottom + window.scrollY,
        },
      ),
    );
  }
  /**
   * Position de l'info-bulle : du côté du pointeur où l'écran a le plus de
   * place (au-dessus dans la moitié basse : sous le pointeur, elle cachait le
   * bas du tableau), dans l'écran quand elle y tient, son haut visible sinon ;
   * de l'autre côté si la bulle du tutoriel la couvrirait et pas là.
   *
   * @static
   * @method positionInfobulle
   * @param {Number} x pointeur (page)
   * @param {Number} y pointeur (page)
   * @param {Number} largeur de l'info-bulle
   * @param {Number} hauteur de l'info-bulle
   * @param {{x: Number, y: Number, largeur: Number, hauteur: Number}} ecran partie visible de la page
   * @param {{left: Number, top: Number, right: Number, bottom: Number}} [eviter] bulle du tutoriel (page)
   * @return {{left: Number, top: Number}}
   */
  static positionInfobulle(x, y, largeur, hauteur, ecran, eviter) {
    let marge = 8,
      left = Math.max(ecran.x + marge, Math.min(x + 16, ecran.x + ecran.largeur - largeur - marge)),
      position = (/** @type {Boolean} */ dessous) => ({
        left,
        top: Math.max(
          ecran.y + marge,
          Math.min(dessous ? y + 12 : y - 12 - hauteur, ecran.y + ecran.hauteur - marge - hauteur),
        ),
      }),
      couverte = (/** @type {{left: Number, top: Number}} */ p) =>
        !!eviter &&
        p.left < eviter.right &&
        p.left + largeur > eviter.left &&
        p.top < eviter.bottom &&
        p.top + hauteur > eviter.top,
      dessous = ecran.y + ecran.hauteur - (y + 12) >= y - 12 - ecran.y,
      p = position(dessous);
    if (couverte(p) && !couverte(position(!dessous))) p = position(!dessous);
    return p;
  }
  /**
   * Données inventées de joueur_fictif : son TdC (le mien arrondi), une chasse
   * deux heures après l'ouverture de la page et un flood qu'il lance 45 min
   * plus tard, au format de chronologie() ; portée par minute face à mon TdC.
   *
   * @static
   * @method donneesFictives
   * @param {Object} ouverture heure (moment) de l'ouverture de la page
   * @param {Number} monTdc
   * @return {{pseudo: String, tdc: Number, monTdc: Number, trajet: Number, ouverture: Object, vars: Array, synchro: {secondes: Number, maintenant: Object, portee: Object<string, Boolean>}}}
   */
  static donneesFictives(ouverture, monTdc) {
    let moi = monTdc > 0 ? monTdc : 100000,
      tdc = moi >= 10000 ? Math.round(moi / 1000) * 1000 : moi,
      base = ouverture.clone().startOf("minute"),
      date = (/** @type {Number} */ minutes) =>
        base.clone().add(minutes, "m").format("YYYY-MM-DD HH:mm"),
      centaines = (/** @type {Number} */ part) => Math.max(1, Math.round((tdc * part) / 100)) * 100,
      chasse = centaines(0.1),
      flood = centaines(0.05),
      vars = [
        { date: date(120), delta: chasse, autre: "Chasse", flood: false },
        {
          date: date(165),
          delta: flood,
          unites: flood,
          autre: "cible_fictive",
          lanceur: MEMBRE_FICTIF,
          cible: "cible_fictive",
          statut: "ok",
          lieu: null,
          flood: true,
        },
      ],
      lui = tdc,
      portee = /** @type {Object<string, Boolean>} */ ({});
    vars.forEach((v) => {
      lui += v.delta;
      portee[v.date] = Utils.aPortee(lui, moi);
    });
    return {
      pseudo: MEMBRE_FICTIF,
      tdc,
      monTdc: moi,
      trajet: TRAJET_FICTIF,
      ouverture,
      vars,
      synchro: { secondes: TRAJET_FICTIF, maintenant: ouverture, portee },
    };
  }
  /**
   * Exemple du tutoriel : la chasse de joueur_fictif telle que le jeu l'écrit
   * (« Arrivée à »), son rapport et l'heure de sa cellule « Synchro ».
   *
   * @static
   * @method exempleFictif
   * @return {{arrivee: String, rapport: String, trajet: String, synchro: String}}
   */
  static exempleFictif() {
    let d = AllianceFzzz._fictif || AllianceFzzz.donneesFictives(Horloge.clic(), Utils.terrain),
      rapport = moment(d.vars[0].date, "YYYY-MM-DD HH:mm"),
      lancement = rapport.clone().subtract(d.trajet, "s"),
      s = d.trajet;
    return {
      arrivee: rapport.clone().subtract(1, "m").format("HH[h]mm"),
      rapport: rapport.format("HH[h]mm"),
      trajet: `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min ${s % 60} s`,
      // même format que la cellule (PartageChasses.celluleSynchro)
      synchro: lancement.format(
        lancement.isSame(d.ouverture, "day") ? "HH[h]mm[m]ss[s]" : "DD/MM HH[h]mm[m]ss[s]",
      ),
    };
  }
  /**
   * Ajoute au tableau la ligne de joueur_fictif (tutoriel Passeur), une fois :
   * colonnes remplies d'après donneesFictives, info-bulle avec la colonne
   * « Synchro » au survol (au toucher sur téléphone). Rien n'est lu ni envoyé.
   *
   * @static
   * @method ajouterFictif
   * @return {Boolean} la ligne est dans le tableau
   */
  static ajouterFictif() {
    let $t = $("#tabMembresAlliance");
    if (!$t.length || !$.fn.dataTable || !$.fn.dataTable.isDataTable($t[0])) return false;
    let api = $t.DataTable();
    if (api.rows(".o_allFictif").count()) return true;
    let n = api.settings()[0].aoColumns.length,
      ouverture = Horloge.clic(),
      tdc = AllianceFzzz._tdcTableau(api),
      monPseudo = String(monProfil.pseudo || "").toLowerCase(),
      d = AllianceFzzz.donneesFictives(
        ouverture,
        Object.entries(tdc).find(([p]) => p.toLowerCase() == monPseudo)?.[1] || Utils.terrain,
      ),
      modele = AllianceFzzz._lignes(api)[0],
      tr = document.createElement("tr");
    tr.className = "o_allFictif";
    // classes et tri (data-order) des cellules d'une vraie ligne : alignement, colonnes de la vue
    for (let i = 0; i < n; i++) {
      let td = document.createElement("td"),
        m = modele != null ? api.cell(modele, i).node() : null;
      if (m) {
        td.className = m.className;
        $(td).removeClass("o_allVide sorting_1 sorting_2 sorting_3");
        if (m.hasAttribute("data-order")) td.setAttribute("data-order", "");
      }
      tr.appendChild(td);
    }
    let cellule = (/** @type {Number} */ i) => $(i >= 0 && i < n ? tr.children[i] : []),
      colonne = (/** @type {String} */ cle) =>
        cellule(AllianceFzzz.avecFloods ? AllianceFzzz._colonne(api, cle) : -1),
      date = (/** @type {any} */ v) => moment(v.date, "YYYY-MM-DD HH:mm"),
      total = d.vars.reduce((t, v) => t + v.delta, 0),
      premier = d.vars[0],
      dernier = d.vars[d.vars.length - 1],
      retour = Utils.roundMinute(d.trajet, ouverture),
      tdt = [...Array(n).keys()].find((i) => $(api.column(i).header()).text().trim() == "Tdt"),
      trajet = (/** @type {any} */ $c) =>
        $c.attr("data-order", d.trajet).text(Utils.intToTime(d.trajet)),
      arrivee = (/** @type {any} */ $c) =>
        $c.attr("data-order", retour.unix()).text(retour.format("D MMM à HH[h]mm"));
    cellule(2)
      .html("<span class='o_rangTexte'>Fictif</span>")
      .attr("title", "Membre fictif du tutoriel");
    cellule(3).text(MEMBRE_FICTIF);
    cellule(5).text(numeral(d.tdc).format());
    if (tdt != null) {
      trajet(cellule(tdt));
      arrivee(cellule(tdt + 1));
    }
    colonne("membresFloodsDernier")
      .attr("data-order", date(dernier).unix())
      .text(date(dernier).format("DD/MM HH:mm"));
    colonne("membresFloodsTotal").attr("data-order", total).html(AllianceFzzz._signe(total));
    colonne("membresFloodsProchain")
      .attr("data-order", date(premier).unix())
      .text(date(premier).format("DD/MM HH:mm"));
    colonne("membresFloodsVariation")
      .attr("data-order", premier.delta)
      .html(AllianceFzzz._signe(premier.delta));
    colonne("membresFloodsFinal")
      .attr("data-order", d.tdc + total)
      .text(numeral(d.tdc + total).format());
    trajet(colonne("membresFloodsTrajet"));
    arrivee(colonne("membresFloodsRetour"));
    if (AllianceFzzz.avecMF)
      cellule(n - 1)
        .text("—")
        .addClass("o_allVide")
        .attr("title", "Membre fictif du tutoriel");
    AllianceFzzz._fictif = d;
    let $info = AllianceFzzz._infobulle(),
      html = AllianceFzzz._infoFictif(d),
      montrer = () => $info.html(html).data("ligne", "fictif").show();
    if (window.matchMedia && window.matchMedia("(hover: none)").matches) {
      $(tr).on("click", (e) => {
        if ($info.is(":visible") && $info.data("ligne") === "fictif") return $info.hide();
        montrer();
        AllianceFzzz._placer($info, e.pageX, e.pageY);
      });
      $(document).on("click.o_allFictif", (e) => {
        if (!$(e.target).closest("#tabMembresAlliance tbody tr, #o_allInfobulle").length)
          $info.hide();
      });
    } else
      $(tr)
        .on("mouseenter", montrer)
        .on("mousemove", (e) => AllianceFzzz._placer($info, e.pageX, e.pageY))
        .on("mouseleave", () => $info.hide());
    api.row.add(tr);
    // tout en haut du tableau quel que soit le tri (demande du mainteneur, 06/12/2026) :
    // chaque draw remet les lignes dans l'ordre du tri, la recherche peut l'en ôter
    api.off("draw.o_allFictif").on("draw.o_allFictif", () => {
      let corps = api.table().body();
      if (tr.parentNode === corps && corps.firstChild !== tr)
        corps.insertBefore(tr, corps.firstChild);
    });
    api.draw(false);
    AllianceFzzz.ajusterTaille();
    return true;
  }
  /**
   * @private
   * @static
   * @param {any} d donneesFictives()
   * @return {String} HTML de l'info-bulle de joueur_fictif, comme celle d'un membre
   */
  static _infoFictif(d) {
    let arrivee = PartageChasses.arriveeAttaque(d.vars, d.trajet, d.ouverture),
      deja = Utils.aPortee(d.tdc, d.monTdc),
      change = Object.keys(d.synchro.portee).find((k) => d.synchro.portee[k] != deja);
    return (
      `<div class='gras'>${MEMBRE_FICTIF}${PartageChasses.mentionPortee({ deja, date: change || null })}</div>` +
      `<div class='o_note'>Membre fictif du tutoriel : heures, TdC et trajet inventés.</div>` +
      `<table cellspacing='0'>${PartageChasses.lignesEvolution(d.tdc, d.vars, arrivee ? arrivee.ligne : null, "gras", d.synchro)}</table>` +
      PartageChasses.noteArrivee(arrivee, "") +
      PartageChasses.noteSynchro(d.vars, d.synchro)
    );
  }
  /**
   * Retire la ligne de joueur_fictif (étape suivante du tutoriel, tutoriel fermé).
   *
   * @static
   * @method retirerFictif
   */
  static retirerFictif() {
    $(document).off("click.o_allFictif");
    AllianceFzzz._fictif = null;
    let $t = $("#tabMembresAlliance");
    if (!$t.length || !$.fn.dataTable || !$.fn.dataTable.isDataTable($t[0])) return;
    $t.DataTable().off("draw.o_allFictif");
    let lignes = $t.DataTable().rows(".o_allFictif");
    if (!lignes.count()) return;
    let $info = $("#o_allInfobulle");
    if ($info.data("ligne") === "fictif") $info.hide();
    lignes.remove().draw(false);
    AllianceFzzz.ajusterTaille();
  }
  /**
   * « Gérer MF » à droite de « Rechercher : » (demande du mainteneur,
   * 29/11/2026) : choisir jusqu'à MF_CIBLES_MAX membres à portée, puis les
   * envoyer dans les cases de la vue Multi-flood opti. Les membres hors de
   * portée de mon TdC restent dans le tableau, atténués et sans bouton ; ma
   * ligne aussi, sans bouton.
   *
   * @static
   * @method installerMF
   * @param {any} api DataTable des membres
   * @param {Number} colonne indice de la colonne « MF »
   * @param {Function} tempsVers pseudo → temps de trajet (s), null si inconnu
   * @param {Function} redessiner colonnes montrées selon le mode, largeur refaite
   */
  static installerMF(api, colonne, tempsVers, redessiner) {
    let mf = { api, colonne, tempsVers, choisis: [], sim: null, partages: "", exportLu: false };
    AllianceFzzz.modeMF = false;
    AllianceFzzz._mf = mf;
    $("#o_allMFBoutons, #o_allMFRecap").remove();
    // classe de l'extension : Firefox Android ne grossit plus le texte de la ligne (text-size-adjust)
    let $filtre = $("#tabMembresAlliance_filter").addClass("o_allFiltre");
    $(`<span id='o_allMFBoutons'>
        <button type='button' class='dt-button o_lieu1 o_allMFGerer'>Gérer MF</button>
        <button type='button' class='dt-button o_lieu1 o_allMFQuitter' style='display:none'>Quitter la gestion MF</button>
        <button type='button' class='dt-button o_lieu1 o_allMFValider' style='display:none' disabled>Valider la sélection</button>
      </span>`).appendTo($filtre.length ? $filtre : "#tabMembresAlliance_wrapper");
    $(`<div id='o_allMFRecap' style='display:none'></div>`).insertBefore("#tabMembresAlliance");
    let basculer = (actif) => {
      AllianceFzzz.modeMF = actif;
      if (!actif) mf.choisis = [];
      $(".o_allMFGerer").toggle(!actif);
      $(".o_allMFQuitter, .o_allMFValider").toggle(actif);
      if (actif) AllianceFzzz._partagesMF();
      AllianceFzzz.remplirMF();
      redessiner();
    };
    $(".o_allMFGerer").on("click", () => basculer(true));
    $(".o_allMFQuitter").on("click", () => basculer(false));
    $(".o_allMFValider").on("click", () => AllianceFzzz.validerMF());
    $("#tabMembresAlliance tbody").on("click", ".o_allMFChoix", (e) => {
      let pseudo = String(e.currentTarget.dataset.pseudo),
        i = mf.choisis.indexOf(pseudo);
      if (i >= 0) mf.choisis.splice(i, 1);
      else if (mf.choisis.length < MF_CIBLES_MAX) mf.choisis.push(pseudo);
      AllianceFzzz.remplirMF();
      return false;
    });
  }
  /**
   * TdC du tableau : pseudo → TdC, et le mien.
   *
   * @private
   * @static
   * @return {{tdc: Object<string, Number>, lignes: Array<{r: Number, pseudo: String}>, moi: String, monTdc: Number}}
   */
  static _tdcMF() {
    let api = AllianceFzzz._mf.api,
      monPseudo = String(monProfil.pseudo || "").toLowerCase(),
      tdc = {},
      lignes = [],
      moi = "";
    AllianceFzzz._lignes(api).forEach((r) => {
      let pseudo = $(api.cell(r, 3).node()).text().trim();
      tdc[pseudo] = numeral($(api.cell(r, 5).node()).text()).value() || 0;
      lignes.push({ r, pseudo });
      if (pseudo.toLowerCase() == monPseudo) moi = pseudo;
    });
    return { tdc, lignes, moi, monTdc: (moi && tdc[moi]) || Utils.terrain };
  }
  /**
   * Partages du forum pour la prise à l'impact, lus une fois au premier
   * « Gérer MF » (clic du joueur ; gardés une minute comme les autres lectures).
   *
   * @private
   * @static
   */
  static _partagesMF() {
    let mf = AllianceFzzz._mf;
    if (mf.partages) return;
    mf.partages = "lecture";
    PartageChasses.charger()
      .then((d) => {
        let tdc = AllianceFzzz._tdcMF().tdc;
        // cibles hors alliance lues une fois par page (déjà lues si la vue « Floods » l'a fait)
        return PartageChasses.tdcCibles(d, tdc).then((cibles) => {
          mf.sim = PartageChasses.simuler(d, { ...cibles, ...tdc });
          mf.partages = "lus";
        });
      })
      .catch((e) => {
        mf.partages = "echec";
        Journal.info("Membres", "Gérer MF : partages illisibles", String((e && e.message) || e));
      })
      .then(() => AllianceFzzz.remplirMF());
  }
  /**
   * Colonne « MF », lignes atténuées et liste récapitulative, refaites à
   * chaque choix ; sans requête.
   *
   * @static
   * @method remplirMF
   */
  static remplirMF() {
    let mf = AllianceFzzz._mf;
    if (!mf) return;
    let { tdc, lignes, moi, monTdc } = AllianceFzzz._tdcMF();
    // un membre parti de l'alliance n'est plus une cible proposée
    mf.choisis = mf.choisis.filter((p) => p in tdc);
    let plein = mf.choisis.length >= MF_CIBLES_MAX;
    lignes.forEach(({ r, pseudo }) => {
      let $tr = $(mf.api.row(r).node()),
        $td = $(mf.api.cell(r, mf.colonne).node()),
        estMoi = pseudo == moi,
        choisi = mf.choisis.includes(pseudo),
        hors = !estMoi && !Utils.aPortee(tdc[pseudo], monTdc);
      $tr.toggleClass("o_allMFHors", AllianceFzzz.modeMF && hors);
      $tr.toggleClass("o_allMFChoisi", AllianceFzzz.modeMF && choisi);
      if (!AllianceFzzz.modeMF) return $td.empty();
      if (estMoi || hors)
        return $td
          .html("—")
          .addClass("o_allVide")
          .attr("title", estMoi ? "Toi" : "Hors de portée de ton TdC");
      $td
        .removeClass("o_allVide")
        .removeAttr("title")
        .html(
          `<button type='button' class='dt-button o_lieu1 o_allMFChoix' data-pseudo='${Utils.echapper(pseudo)}'${!choisi && plein ? ` disabled title='${MF_CIBLES_MAX} cibles au plus'` : ""}>${choisi ? "Retirer" : "Ajouter"}</button>`,
        );
    });
    $(".o_allMFValider").prop("disabled", !mf.choisis.length);
    $("#o_allMFRecap")
      .toggle(AllianceFzzz.modeMF)
      .html(AllianceFzzz.modeMF ? AllianceFzzz._recapMF(tdc, moi, monTdc) : "");
    // un trajet inconnu : coordonnées de l'export public des joueurs, une fois (au plus une lecture par heure)
    if (
      AllianceFzzz.modeMF &&
      !mf.exportLu &&
      (monProfil.niveauRecherche || [])[6] >= 0 &&
      mf.choisis.some((p) => mf.tempsVers(p) == null)
    ) {
      mf.exportLu = true;
      ExportJoueurs.base()
        .then(() => AllianceFzzz.remplirMF())
        .catch((e) => Journal.info("Membres", "Gérer MF : export des joueurs illisible", e));
    }
  }
  /**
   * Prise d'un multi-flood (méthode Optimisée de la vue Multi-flood opti) sur
   * une cible seule : avec les TdC actuels, et avec ceux à l'impact d'une
   * attaque lancée maintenant (partages du forum simulés, mon temps de trajet).
   *
   * @static
   * @method priseMF
   * @param {String} pseudo
   * @param {Number} tdc son TdC actuel
   * @param {String} moi mon pseudo dans le tableau
   * @param {Number} monTdc
   * @return {{actuelle: Number, impact: {total: Number, hors: String|null, minute: any}|null, raison: String}}
   *   impact null : raison (trajet inconnu, partages en lecture ou illisibles)
   */
  static priseMF(pseudo, tdc, moi, monTdc) {
    let mf = AllianceFzzz._mf,
      actuelle = MultiFlood.attaquesCible(monTdc, tdc).total,
      secondes = mf.tempsVers(pseudo);
    if (secondes == null) return { actuelle, impact: null, raison: "trajet inconnu" };
    if (mf.partages != "lus")
      return {
        actuelle,
        impact: null,
        raison: mf.partages == "echec" ? "partages illisibles" : "lecture…",
      };
    let minute = Utils.roundMinute(secondes, Horloge.clic()),
      cle = minute.format("YYYY-MM-DD HH:mm"),
      aLImpact = (p, base) =>
        base +
        (p ? PartageChasses.chronologie(mf.sim, p) : [])
          .filter((v) => v.date <= cle)
          .reduce((t, v) => t + v.delta, 0),
      r = MultiFlood.attaquesCible(aLImpact(moi, monTdc), aLImpact(pseudo, tdc));
    return { actuelle, impact: { total: r.total, hors: r.hors, minute }, raison: "" };
  }
  /**
   * @private
   * @static
   * @return {String} HTML de la liste des cibles choisies
   */
  static _recapMF(tdc, moi, monTdc) {
    let mf = AllianceFzzz._mf,
      b = Utils.bornesPortee(monTdc),
      entete = `<p><span class='gras'>Cibles du multi-flood (${mf.choisis.length} / ${MF_CIBLES_MAX})</span> · lignes atténuées : hors de portée de ton TdC (de ${numeral(Math.ceil(b.min)).format()} à ${numeral(Math.floor(b.max)).format()})</p>`;
    if (!mf.choisis.length)
      return `${entete}<p class='o_allMFAide'>Choisis tes cibles avec « Ajouter », puis « Valider la sélection » pour les mettre dans le Multi-flood opti.</p>`;
    let lignes = mf.choisis.map((p) => {
      let pr = AllianceFzzz.priseMF(p, tdc[p], moi, monTdc),
        impact = pr.impact
          ? pr.impact.hors
            ? `<span class='o_allVide'>hors de portée</span>`
            : numeral(pr.impact.total).format()
          : `<span class='o_allVide'>${pr.raison == "lecture…" ? "…" : "?"}</span>`,
        quand = pr.impact
          ? `<br/><span class='o_allMFMinute'>${pr.impact.minute.format("DD/MM [à] HH[h]mm")}</span>`
          : "",
        titre = pr.impact ? "" : ` title='${pr.raison}'`;
      return `<tr><td class='left'>${Utils.echapper(p)}</td><td>${numeral(tdc[p]).format()}</td><td>${numeral(pr.actuelle).format()}</td><td${titre}>${impact}${quand}</td></tr>`;
    });
    return `${entete}<div class='o_allMFDefile'><table class='o_allMFListe' cellspacing='0'><thead><tr><th class='left'>Joueur</th><th>TdC</th><th>Prise max actuelle</th><th>Prise max à l'impact</th></tr></thead><tbody>${lignes.join("")}</tbody></table></div>`;
  }
  /**
   * Cibles choisies envoyées dans les cases de la vue Multi-flood opti.
   *
   * @static
   * @method validerMF
   */
  static validerMF() {
    let mf = AllianceFzzz._mf;
    if (!mf || !mf.choisis.length) return;
    try {
      sessionStorage.setItem(CLE_MULTI_FLOOD_CIBLES, JSON.stringify(mf.choisis));
    } catch (e) {}
    AllianceFzzz.ouvrir("ennemie.php" + HASH_MULTI_FLOOD);
  }
  /**
   * @static
   * @method ouvrir
   * @param {String} adresse
   */
  static ouvrir(adresse) {
    location.href = adresse;
  }
}

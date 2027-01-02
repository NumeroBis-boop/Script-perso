/*
 * Attaquer.js
 * Hraesvelg
 **********************************************************************/

/**
 * Classe de fonction pour les pages d'attaques.
 *
 * @class PageAttaquer
 * @constructor
 */
// garde-fou : pages de résultats chargées au plus par « Charger toutes les pages »
const PAGES_ENNEMIS_MAX = 40;
// valeur de l'option « Terrain de Chasse » dans la liste Lieu du jeu (2 dôme, 3 loge)
const LIEU_JEU_TERRAIN = 1;
// nom court de chaque valeur de la liste Lieu, pour le bouton « Sonder »
const ZONES_LIEU_JEU = { 1: "TdC", 2: "Dôme", 3: "Loge" };

class PageAttaquer {
  constructor(boiteComptePlus) {
    /**
     * Accés à la boite compte+
     */
    this._boiteComptePlus = boiteComptePlus;
    /**
     *
     */
    this._nbAttaque =
      monProfil.niveauRecherche[6] +
      2 -
      $("#centre")
        .text()
        .split(/- Vous allez attaquer|- Des renforts arrivent/g).length;
    /**
     *
     */
    this._cible = new Joueur({ pseudo: $("input[name=pseudoCible]").val() });
    /**
     * Armee.
     */
    this._armee = null;
  }
  /**
   *
   */
  /**
   * Page Ennemies (ennemie.php) : champ sous l'encadré « Cibles » qui filtre,
   * pendant la frappe, la liste affichée (pseudo ou alliance, plusieurs termes
   * séparés par « ; »). Aucune requête : seule la page de résultats affichée.
   *
   * @static
   * @method ajouterFiltreEnnemis
   */
  static ajouterFiltreEnnemis() {
    if (!Utils.affichage("ennemisFiltre")) return;
    let $cibles = $("#formulairePageEnnemie fieldset")
      .filter((i, f) => $(f).children("legend").text().trim() == "Cibles")
      .first();
    if (!$cibles.length || !$("#tabEnnemie").length || $("#o_filtreEnnemis").length) return;
    // hors du formulaire du jeu, dont la feuille de style aligne les encadrés
    // côte à côte : juste après lui, dans la même cellule, sous « Cibles »
    let $form = $cibles.closest("form"),
      tous = ["#terrain_max", "#terrain_min"].every(
        (c) => $(c).length && !parseInt(String($(c).val()).replace(/\D/g, "")),
      ),
      $bloc =
        $(`<div id="o_filtreEnnemisZone"><fieldset id="o_filtreEnnemis"><legend><h2 style="display:inline">Filtrer la liste</h2></legend>
        <input type="text" id="o_filtreEnnemisTexte" placeholder="Pseudo ou alliance (Sam;Max)" autocomplete="off"/>
        <span id="o_filtreEnnemisCompte" class="small"></span>
        <p class="o_ennemisPages"><input type="button" id="o_ennemisToutes" value="Charger toutes les pages" title="Le jeu affiche les joueurs page par page : charge les pages suivantes de cette recherche dans ce tableau (une requête par page)"/> <span id="o_ennemisPagesEtat" class="small"></span></p>
        <label class="o_filtreEnnemisTous" title="Relance la recherche du jeu sans limite de terrain (Terrain Max et Min à 0)"><input type="checkbox" id="o_filtreEnnemisTous" ${tous ? "checked" : ""}/> Afficher tous les joueurs, même hors de portée</label></fieldset></div>`);
    if ($form.length && $form.parent().is("td")) $bloc.insertAfter($form);
    else $bloc.insertAfter($cibles);
    $bloc
      .find("#o_ennemisToutes")
      .on("click", (e) => PageAttaquer.chargerToutesPagesEnnemis($(e.currentTarget)));
    // un clic du joueur relance la recherche du jeu (une requête, page rechargée)
    $bloc.find("#o_filtreEnnemisTous").on("change", (e) => {
      PageAttaquer.preparerTousEnnemis(e.currentTarget.checked);
      $("input[name='boutonRecherchePageEnnemie']").trigger("click");
    });
    $bloc
      .find("#o_filtreEnnemisTexte")
      // Entrée ne doit jamais soumettre la recherche du jeu
      .on("keydown", (e) => {
        if (e.key == "Enter") e.preventDefault();
      })
      .on("input", (e) => {
        let { visibles, total } = PageAttaquer.filtrerEnnemis(e.currentTarget.value);
        $("#o_filtreEnnemisCompte").text(
          e.currentTarget.value.trim() ? `${visibles} / ${total}` : "",
        );
      });
  }
  /**
   * Colonne « Temps » (trajet jusqu'à la fourmilière) après la distance, sur
   * les coordonnées de l'export des joueurs gardé dans le navigateur. Quand un
   * joueur y manque, l'export est relu une fois pour la page s'il a plus d'une
   * heure (ExportJoueurs.base), puis les cellules refaites.
   *
   * @static
   * @method tempsEnnemis
   * @param {jQuery} $lignes lignes du tableau #tabEnnemie
   * @return {Promise<void>}
   */
  static tempsEnnemis($lignes) {
    $lignes.each((i, elt) => {
      $(elt).children("td").eq(5).after("<td class='centre o_ennemiTemps'></td>");
    });
    let manquants = PageAttaquer.remplirTempsEnnemis(
      $lignes,
      Utils.lireStockage(ExportJoueurs.cle).joueurs || {},
    );
    if (!manquants) return Promise.resolve();
    if (!PageAttaquer._exportEnnemis)
      PageAttaquer._exportEnnemis = ExportJoueurs.base().catch((e) => {
        Journal.info("Ennemies", "temps de trajet : export des joueurs illisible", e);
        return null;
      });
    return PageAttaquer._exportEnnemis.then((base) => {
      if (base) PageAttaquer.remplirTempsEnnemis($lignes, base);
    });
  }
  /**
   * Écrit le temps de chaque ligne. Le jeu affiche la distance arrondie au
   * dessus (10,3 → 11) : sans coordonnées, le temps calculé sur elle est un
   * maximum, écrit « ≤ … ».
   *
   * @static
   * @method remplirTempsEnnemis
   * @param {jQuery} $lignes lignes du tableau #tabEnnemie, avec leur cellule « Temps »
   * @param {Object<string, Array<any>>} base {pseudo: [x, y, …]} (ExportJoueurs)
   * @return {Number} lignes sans coordonnées connues
   */
  static remplirTempsEnnemis($lignes, base) {
    let va = (monProfil.niveauRecherche || [])[6],
      pseudos = new Map(Object.keys(base).map((p) => [p.toLowerCase(), p])),
      position = (pseudo) => {
        let c = base[pseudos.get(String(pseudo).toLowerCase())];
        return c ? { x: c[0], y: c[1] } : null;
      },
      // 0 / 0 et -1 / -1 : coordonnées jamais lues (Joueur.getProfilCourant)
      moi =
        monProfil.x > 0 || monProfil.y > 0
          ? { x: monProfil.x, y: monProfil.y }
          : position(monProfil.pseudo),
      manquants = 0;
    $lignes.each((i, tr) => {
      let $cellules = $(tr).children("td"),
        $temps = $cellules.filter(".o_ennemiTemps"),
        cible = moi ? position($cellules.eq(1).text().trim()) : null,
        distance = parseInt($cellules.eq(5).text());
      if (!$temps.length) return;
      if (!Joueur.vaConnue(va)) {
        $temps.text("?").attr("title", TEXTE_VA_INCONNUE);
        return;
      }
      if (cible) {
        $temps.text(Utils.intToTime(Joueur.tempsTrajet(moi, cible, va))).removeAttr("title");
        return;
      }
      manquants++;
      $temps
        .text(
          isNaN(distance)
            ? ""
            : "≤ " + Utils.intToTime(Joueur.tempsTrajet({ x: 0, y: 0 }, { x: distance, y: 0 }, va)),
        )
        .attr(
          "title",
          "Coordonnées inconnues : temps sur la distance du jeu, arrondie au-dessus, donc au plus.",
        );
    });
    return manquants;
  }
  /**
   * Lignes de joueurs d'une page de résultats (sans l'en-tête).
   *
   * @static
   * @method lignesEnnemis
   * @param {jQuery} $racine page ou document
   * @return {jQuery}
   */
  static lignesEnnemis($racine) {
    return $racine.find("#tabEnnemie tr").filter((i, tr) => $(tr).children("td").length > 0);
  }
  /**
   * Au clic : pages suivantes de la recherche affichée, demandées l'une après
   * l'autre avec les critères du formulaire, et leurs joueurs ajoutés au
   * tableau ; s'arrête à la première page sans joueur nouveau.
   *
   * @static
   * @method chargerToutesPagesEnnemis
   * @param {jQuery} $bouton
   */
  static chargerToutesPagesEnnemis($bouton) {
    let $form = $("#formulairePageEnnemie"),
      $etat = $("#o_ennemisPagesEtat"),
      $corps = PageAttaquer.lignesEnnemis($(document)).first().parent(),
      vus = new Set(
        PageAttaquer.lignesEnnemis($(document))
          .map((i, tr) => $(tr).children("td").eq(1).text().trim())
          .get(),
      ),
      page = (parseInt($("#page").val()) || 1) + 1,
      ajoutes = 0,
      suivante = () => {
        if (page > PAGES_ENNEMIS_MAX) return Promise.resolve();
        $etat.text(`page ${page}…`);
        let donnees = $form
          .serializeArray()
          .map((c) => (c.name == "page" ? { ...c, value: page } : c));
        return Promise.resolve($.post(location.origin + "/ennemie.php", $.param(donnees))).then(
          (html) => {
            let nouvelles = PageAttaquer.lignesEnnemis(Utils.parseHtml(html)).filter(
              (i, tr) => !vus.has($(tr).children("td").eq(1).text().trim()),
            );
            if (!nouvelles.length) return;
            nouvelles.each((i, tr) => vus.add($(tr).children("td").eq(1).text().trim()));
            if (Utils.affichage("ennemisTemps")) PageAttaquer.tempsEnnemis(nouvelles);
            $corps.append(nouvelles);
            ajoutes += nouvelles.length;
            page++;
            return suivante();
          },
        );
      };
    $bouton.prop("disabled", true);
    suivante()
      .then(
        () => $etat.text(`${vus.size} joueurs (${ajoutes} ajoutés)`),
        () => {
          $bouton.prop("disabled", false);
          $etat.text(`page ${page} illisible : ${vus.size} joueurs affichés`);
        },
      )
      // le filtre en cours s'applique aussi aux lignes ajoutées
      .finally(() => $("#o_filtreEnnemisTexte").trigger("input"));
  }
  /**
   * Prépare le formulaire de recherche du jeu : tous les joueurs (Terrain Max
   * et Min à 0, cases de portée décochées) ou ceux à portée (case « je peux
   * attaquer » cochée : le jeu recalcule alors les limites de terrain).
   * Les cases sont cliquées pour que le jeu réagisse comme à la main.
   *
   * @static
   * @method preparerTousEnnemis
   * @param {Boolean} tous
   */
  static preparerTousEnnemis(tous) {
    let attaquable = $("#fourmiliere_attaquable")[0],
      attaquante = $("#fourmiliere_attaquante")[0];
    if (tous) {
      if (attaquable && attaquable.checked) attaquable.click();
      if (attaquante && attaquante.checked) attaquante.click();
      $("#terrain_max, #terrain_min").val("0");
    } else if (attaquable && !attaquable.checked) attaquable.click();
    $("#page").val("1");
  }
  /**
   * Masque les lignes de #tabEnnemie dont ni l'alliance ni le pseudo ne
   * contient l'un des termes (casse ignorée).
   *
   * @static
   * @method filtrerEnnemis
   * @param {String} texte termes séparés par « ; » (vide : tout afficher)
   * @return {{visibles: Number, total: Number}}
   */
  static filtrerEnnemis(texte) {
    let termes = String(texte)
        .toLowerCase()
        .split(";")
        .map((t) => t.trim())
        .filter(Boolean),
      $lignes = $("#tabEnnemie tr").filter((i, tr) => $(tr).children("td").length > 0),
      visibles = 0;
    $lignes.each((i, tr) => {
      let cellules = $(tr).children("td"),
        nom = (cellules.eq(0).text() + " " + cellules.eq(1).text()).toLowerCase(),
        garder = !termes.length || termes.some((t) => nom.includes(t));
      $(tr).toggle(garder);
      if (garder) visibles++;
    });
    return { visibles, total: $lignes.length };
  }
  executer() {
    // liste « Attaque(s) en cours » du jeu : annuler sans quitter la page d'attaque
    $(document).on("click", "a[href*='ennemie.php?annuler=']", (e) => {
      e.preventDefault();
      AttaqueLancee.annulerSurPlace($(e.currentTarget));
    });
    if ($("#tabChoixArmee").length) {
      // TdC de la page lus maintenant : base du TdC à l'impact du Lanceur de Flood
      this._ouverture = Horloge.serveur();
      // récupération de l'armée
      this._armee = new Armee({ unite: this.extraitArmee() });
      if (Utils.affichage("statArmee")) {
        this.majStatistique(this._armee);
        $("input[id^=unite]").on("input", () => this.majStatistique());
      }
      this.ajouterBoutons();
      this.gardeesFormulaire();
      // on recupére le profil du joueur pour les coordonnées
      this._cible.getProfil().then((data) => {
        this._cible.chargerProfil(data);
        this.activerBoutons();
        if (Utils.affichage("lanceurFlood")) this.formulaireFlood();
      });
    }
    if (!Utils.comptePlus) this.plus();
    AttaqueLancee.afficherRetours();
    // pas de bloc « Mes attaques en cours » : il s'afficherait après coup
    // au-dessus du formulaire et déplacerait le bouton du jeu sous le doigt
    AttaqueLancee.afficherTableaux(false);
    // rechargement après un clic (Lancer, Annuler…) : même position à l'écran
    Utils.garderPosition("fzzz_positionAttaquer");
    return this;
  }
  /**
   *
   */
  extraitArmee() {
    let unites = {};
    $("input[id^='unite']").each((i, elt) => {
      let nom = $(elt).parent().parent().find("td:first").text();
      Utils.uniteLue(nom, "Attaque");
      unites[nom] = numeral($(elt).val()).value();
    });
    return unites;
  }
  /**
   * Affiche les données de l'armée selectionné.
   *
   * @private
   * @method majStatistique
   */
  majStatistique(armee = null) {
    let tmp = armee ? armee : new Armee({ unite: this.extraitArmee() }),
      html = `<table id="o_tableStatArmee" cellspacing=0>
            <tr class="gras centre"><td></td><td>HB</td><td>AB</td></tr>
            <tr><td>${IMG_VIE}</td><td>${numeral(tmp.getBaseVie()).format()}</td><td>${numeral(tmp.getTotalVie(monProfil.niveauRecherche[1])).format()}</td></tr>
            <tr><td>${IMG_ATT}</td><td>${numeral(tmp.getBaseAtt()).format()}</td><td>${numeral(tmp.getTotalAtt(monProfil.niveauRecherche[2])).format()}</td></tr>
            <tr><td>${IMG_DEF}</td><td>${numeral(tmp.getBaseDef()).format()}</td><td>${numeral(tmp.getTotalDef(monProfil.niveauRecherche[2])).format()}</td></tr>
            <tr><td><img alt="Nombre" src="images/icone/fourmi.png" height="18"/></td><td colspan="2" class="centre">${numeral(tmp.getSommeUnite()).format()}</td></tr>
            </table>`;
    // info-bulle visible seulement quand le pointeur est sur le tableau Armée
    let $tableau = $("#tabChoixArmee"),
      $info = $("#o_statArmeeInfo"),
      placer = () => $info.position({ my: "left+10 center", at: "right center", of: $tableau });
    if (!$info.length) {
      $info = $(
        `<div id="o_statArmeeInfo" class="ui-tooltip ui-widget ui-corner-all ui-widget-content ui-tooltip-right ui-tooltip-brown ui-tooltip-lightBrown" style="display:none;position:absolute"><div class="ui-tooltip-content"></div></div>`,
      ).appendTo("body");
      $tableau
        .on("mouseenter", () => {
          $info.show();
          placer();
        })
        .on("mouseleave", () => $info.hide());
    }
    $info.find(".ui-tooltip-content").html(html);
    if ($info.is(":visible")) placer();
  }
  /**
   * Boutons de l'extension posés sous « Attaquer X ! » dès l'ouverture, et
   * inactifs jusqu'au profil de la cible : rien n'apparaît ensuite au-dessus
   * ou à la place du bouton du jeu, un doigt qui le vise ne peut pas tomber
   * sur un autre bouton. Aucun bouton ne change le lieu choisi par le joueur.
   *
   * @private
   * @method ajouterBoutons
   */
  ajouterBoutons() {
    const titrePartager = `Lance l'attaque comme le bouton du jeu, vers le lieu de la liste (couleur : vert terrain, orange dôme, rouge loge), puis la publie avec ce lieu dans le forum de la ${Utils.alliance || "l'alliance"}.`;
    const titreSonder = `Envoie tout de suite la sonde : uniquement le nombre et l'unité définis dans Préférences → Attaque (par défaut 100 de la première unité disponible), rien d'autre. Vers le lieu de sonde des préférences ou, à défaut, celui de la liste. Couleur : vert terrain, orange dôme, rouge loge.`;
    const titreSynchroSonde = `Prépare la sonde dans le formulaire et affiche le compte à rebours jusqu'à la minute pleine. À zéro, c'est à toi de cliquer sur Sonder.`;
    const titreSync = `Affiche le compte à rebours, au dixième de seconde et en heure du serveur + latence, jusqu'au moment où l'attaque arrivera sur une minute pleine (utile pour synchroniser plusieurs attaques avec des alliés). À zéro, c'est à toi de cliquer sur le bouton du jeu.`;
    let sonder = Utils.affichage("sonder"),
      synchroniser = Utils.affichage("synchroniser"),
      boutons =
        (Utils.affichage("lancerPartager") && !Utils.sansConfigAlliance()
          ? `<button type="button" id="o_lancerPartager" class="o_button" title="${Utils.echapper(titrePartager)}" disabled>Lancer + partager</button>`
          : "") +
        (sonder
          ? `<button type="button" id="o_sonder" class="o_button" title="${Utils.echapper(titreSonder)}" disabled>Sonder</button>`
          : "") +
        (synchroniser
          ? `<button type="button" id="o_synchro" class="o_button f_info" title="${Utils.echapper(titreSync)}" disabled>Synchroniser</button>`
          : "") +
        (sonder
          ? `<button type="button" id="o_synchroSonde" class="o_button f_info" title="${Utils.echapper(titreSynchroSonde)}" disabled>Synchro sonde</button>`
          : "");
    $("input[name='ChoixArmee']")
      .first()
      .after(
        `${boutons ? `<div id="o_btnLancer">${boutons}</div>` : ""}${Utils.affichage("trajet") ? `<p class="centre reduce">Temps de trajet : <span id="o_tempsTrajet" class="gras">…</span></p>` : ""}${Utils.affichage("retourArmee") ? `<p class="centre reduce ligne_paire">Votre armée rentrera le <span id="o_retourArmee" class="gras">…</span> (RC : <span id="o_retourArmeeRC" class="gras">…</span>).</p>` : ""}`,
      );
    // ligne du compte à rebours réservée dès l'affichage : la lancer ne
    // décale pas le reste de la page
    if ((synchroniser || sonder) && !$("#o_syncA").length)
      $("#formulaireChoixArmee fieldset:eq(1)").append(
        "<p id='o_syncA' class='centre o_syncReserve'>&nbsp;</p>",
      );
    $("#lieu").on("change", () => this.majCouleurs());
    this.majCouleurs();
    $("#o_lancerPartager").on("click", (e) => {
      if (e.currentTarget.disabled) return;
      // couleur recalée au clic : le navigateur peut remettre une ancienne
      // valeur dans la liste sans événement « change »
      this.majCouleurs();
      // un seul envoi par clic, même en double-cliquant
      $(e.currentTarget).prop("disabled", true);
      // le submit part pendant click() : la capture lit l'option à ce moment
      this._partagerEnvoi = true;
      $("input[name='ChoixArmee']")[0].click();
      this._partagerEnvoi = false;
    });
    // page affichée ou reprise par « Précédent » : le navigateur peut avoir
    // remis une ancienne valeur dans la liste sans « change », et le bouton
    // désactivé par le clic revient actif
    window.addEventListener("pageshow", (e) => {
      this.majCouleurs();
      if (e.persisted && this._pret) $("#o_lancerPartager").prop("disabled", false);
    });
    $("#o_synchro").on("click", (e) => {
      e.preventDefault();
      $("#o_synchro").prop("disabled", true);
      let attente = this._cible.attenteSynchro();
      if (attente != null) this.lancerSynchro(attente);
      return false;
    });
    $("#o_sonder").on("click", (e) => {
      if (!e.currentTarget.disabled) this.sonder();
    });
    $("#o_synchroSonde").on("click", (e) => {
      let attente = this._cible.attenteSynchro();
      if (e.currentTarget.disabled || attente == null || !this.preparerSonde()) return;
      $("#o_synchro, #o_synchroSonde").prop("disabled", true);
      this.lancerSynchro(attente, $("#o_sonder"), "Sonder");
    });
  }
  /**
   * Unités gardées sous le formulaire d'attaque du jeu (demande du mainteneur, 13/12/2026) :
   * le champ Armée de chaque unité vaut ce qu'elle a chez moi moins les unités gardées, à
   * l'ouverture puis à chaque changement du bloc ; c'est le joueur qui lance l'attaque.
   *
   * @private
   * @method gardeesFormulaire
   */
  gardeesFormulaire() {
    // armée des colonnes Terrain, Fourmilière et Loge : les champs, réécrits ici, ne la
    // donnent plus
    let dispo = PageAttaquer.unitesDisponibles(),
      armee = new Armee({
        unite: Object.fromEntries(Object.entries(dispo).map(([nom, d]) => [nom, d.nb])),
      });
    this._gardeesJeu = new UnitesGardees("o_jeuGardees", () => this.appliquerGardees(), {
      resultat: false,
      autresACocher: true,
    });
    this._armeeJeu = armee;
    // juste sous la ligne de retour de l'armée, sans espace vide : la ligne réservée au compte
    // à rebours (#o_syncA) passe sous le bloc (demande du mainteneur, 13/12/2026)
    let $cadre = $("#formulaireChoixArmee fieldset:eq(1)"),
      $compte = $cadre.children("#o_syncA");
    if ($compte.length) $compte.before(this._gardeesJeu.html());
    else $cadre.append(this._gardeesJeu.html());
    this._gardeesJeu.brancher();
    armee.gardees = this._gardeesJeu.reglage;
    // dans le formulaire du jeu : Entrée dans un champ du bloc lancerait l'attaque
    $("#o_jeuGardees").on("keydown", "input", (e) => {
      if (e.key == "Enter") e.preventDefault();
    });
    // un rechargement ne remet pas dans les champs les valeurs écrites ici (Firefox
    // les restaure, et l'armée du Lanceur de Flood est lue dans ces champs)
    Object.values(dispo).forEach((d) => $("#" + d.id).attr("autocomplete", "off"));
    this.appliquerGardees();
  }
  /**
   * Champs Armée du formulaire du jeu : l'armée moins les unités gardées du bloc.
   *
   * @private
   * @method appliquerGardees
   */
  appliquerGardees() {
    let disponibles = this._armeeJeu.disponibleFlood();
    Object.entries(PageAttaquer.unitesDisponibles()).forEach(([nom, d]) => {
      let u = Utils.indexUnite(nom);
      // même écriture que le jeu (espaces entre les milliers), qu'il relit lui-même
      if (u > 0) $("#" + d.id).val(numeral(disponibles[u - 1] || 0).format());
    });
    this._gardeesJeu.afficher(this._armeeJeu);
    if (Utils.affichage("statArmee")) this.majStatistique();
  }
  /**
   * Lieu où part la sonde : celui des préférences, sinon celui de la liste.
   * La liste du jeu n'est jamais modifiée.
   *
   * @private
   * @method lieuSonde
   * @return {Number} 1 terrain, 2 dôme, 3 loge
   */
  lieuSonde() {
    return (
      parseInt(monProfil.parametre["sondeLieu"].valeur) ||
      parseInt($("#lieu").val()) ||
      LIEU_JEU_TERRAIN
    );
  }
  /**
   * Couleur du lieu visé : vert terrain, orange dôme, rouge loge. Liste du
   * jeu, bouton du jeu et « Lancer + partager » d'après le lieu choisi dans la
   * liste, chaque choix de la liste d'après le sien, « Sonder » d'après le lieu
   * de sonde.
   *
   * @private
   * @method majCouleurs
   */
  majCouleurs() {
    let colorer = ($b, lieu) => $b.removeClass("o_lieu1 o_lieu2 o_lieu3").addClass("o_lieu" + lieu),
      lieu = parseInt($("#lieu").val()) || LIEU_JEU_TERRAIN;
    colorer(
      $(
        Utils.affichage("couleurAttaquer")
          ? "input[name='ChoixArmee']:first, #o_lancerPartager"
          : "#o_lancerPartager",
      ),
      lieu,
    );
    if (Utils.affichage("couleurLieu")) {
      colorer($("#lieu"), lieu);
      $("#lieu option").each((i, choix) => {
        if (ZONES_LIEU_JEU[choix.value]) colorer($(choix), choix.value);
      });
    }
    let lieuSonde = this.lieuSonde(),
      $sonder = $("#o_sonder");
    if ($sonder.length) {
      colorer($sonder, lieuSonde);
      this.majTexteSonder($sonder, lieuSonde);
    }
  }
  /**
   * Texte du bouton « Sonder (lieu) » : le lieu sur la 1re ligne, puis, en
   * italique et plus petit, le nombre et l'unité que la sonde enverra (réglage
   * des préférences). Si ce nombre + l'unité ne tient pas sur une ligne du
   * bouton, on écrit « N unités ». Le montant reste uniquement celui des
   * réglages (aucun clic ni envoi ici).
   *
   * @private
   * @method majTexteSonder
   * @param {JQuery} $sonder
   * @param {Number} lieuSonde
   */
  majTexteSonder($sonder, lieuSonde) {
    $sonder.empty().append(document.createTextNode(`Sonder (${ZONES_LIEU_JEU[lieuSonde]})`));
    let sonde = this.sondePrevue();
    if (!sonde) return;
    let rang = Utils.indexUnite(sonde.nom),
      nom = (sonde.nb == 1 ? NOM_UNITE[rang] : NOM_UNITES[rang]) || sonde.nom,
      $compo = $("<span class='o_sondeCompo'></span>").text(`${Utils.decimal(sonde.nb)} ${nom}`);
    $sonder.append($compo);
    // le span est en nowrap ; s'il déborde de la largeur du bouton, « N unités »
    let el = $compo[0];
    if (el.scrollWidth > el.clientWidth)
      $compo.text(`${Utils.decimal(sonde.nb)} ${sonde.nb == 1 ? "unité" : "unités"}`);
  }
  /**
   * Composition de la sonde d'après les réglages (sans toucher au formulaire),
   * pour le texte du bouton et preparerSonde.
   *
   * @private
   * @method sondePrevue
   * @return {{nom: String, id: String, nb: Number}|null}
   */
  sondePrevue() {
    let p = monProfil.parametre;
    return PageAttaquer.compositionSonde(
      PageAttaquer.unitesDisponibles(),
      (parseInt(p["sondeUnite"].valeur) || 0) > 0
        ? NOM_UNITE[parseInt(p["sondeUnite"].valeur)]
        : null,
      parseInt(p["sondeQuantite"].valeur) || 1,
    );
  }
  /**
   * Unités présentes chez moi, d'après les colonnes Terrain, Fourmilière et
   * Loge du formulaire (le champ Armée peut avoir été modifié).
   *
   * @static
   * @method unitesDisponibles
   * @return {Object} {nom d'unité: {id du champ, nb}}
   */
  static unitesDisponibles() {
    let dispo = {};
    $("#tabChoixArmee tr").each((i, tr) => {
      let $td = $(tr).children("td"),
        $champ = $(tr).find("input[id^='unite']");
      if (!$champ.length || $td.length < 4) return;
      let nb = [1, 2, 3].reduce(
        (somme, k) => somme + (parseInt($td.eq(k).text().replace(/\D/g, "")) || 0),
        0,
      );
      let u = Utils.indexUnite($td.eq(0).text());
      if (nb > 0 && u > 0) dispo[NOM_UNITE[u]] = { id: $champ.attr("id"), nb };
    });
    return dispo;
  }
  /**
   * Sonde à envoyer : l'unité des préférences (sans : la première disponible,
   * dans l'ordre de NOM_UNITE), au plus la quantité réglée ; si je n'ai pas
   * l'unité choisie, une seule unité de la moins chère à produire.
   *
   * @static
   * @method compositionSonde
   * @param {Object} dispo résultat de unitesDisponibles
   * @param {String|null} nom unité choisie dans les préférences, null : la première disponible
   * @param {Number} quantite quantité choisie dans les préférences
   * @return {{nom: String, id: String, nb: Number}|null} null : aucune troupe
   */
  static compositionSonde(dispo, nom, quantite) {
    let rang = (n) => Utils.indexUnite(n);
    if (!nom)
      nom =
        Object.keys(dispo)
          .filter((n) => rang(n) > 0)
          .sort((a, b) => rang(a) - rang(b))[0] || null;
    if (nom && dispo[nom])
      return { nom, id: dispo[nom].id, nb: Math.max(1, Math.min(quantite, dispo[nom].nb)) };
    let noms = Object.keys(dispo)
      .filter((n) => rang(n) > 0)
      .sort(
        (a, b) =>
          COUT_UNITE[rang(a)] - COUT_UNITE[rang(b)] || VIE_UNITE[rang(a)] - VIE_UNITE[rang(b)],
      );
    return noms.length ? { nom: noms[0], id: dispo[noms[0]].id, nb: 1 } : null;
  }
  /**
   * Remplit le formulaire avec la sonde seule, sans toucher à la liste Lieu.
   *
   * @private
   * @method preparerSonde
   * @return {{nom: String, id: String, nb: Number}|null}
   */
  preparerSonde() {
    let sonde = this.sondePrevue();
    if (!sonde) {
      $.toast({ ...TOAST_ERROR, text: "Pas de troupe disponible : aucune sonde envoyée." });
      return null;
    }
    $("#tabChoixArmee input[id^='unite']").each((i, champ) => {
      champ.value = champ.id == sonde.id ? String(sonde.nb) : "0";
    });
    this.majStatistique();
    this.majCouleurs();
    return sonde;
  }
  /**
   * Envoie la sonde vers le lieu de sonde (la liste du jeu reste telle
   * quelle), puis recharge la page pour l'afficher dans la liste du jeu.
   *
   * @private
   * @method sonder
   */
  sonder() {
    let sonde = this.preparerSonde();
    if (!sonde) return;
    let lieu = this.lieuSonde(),
      $boutons = $("#o_sonder, #o_synchroSonde").prop("disabled", true),
      jeton = $("#t:last"),
      donnees = {
        [jeton.attr("name")]: jeton.val(),
        ChoixArmee: "1",
        lieu: String(lieu),
        pseudoCible: $("input[name=pseudoCible]").val(),
      };
    $("#tabChoixArmee input[id^='unite']").each((i, champ) => {
      donnees[champ.name] = champ.id == sonde.id ? sonde.nb : 0;
    });
    // adresse absolue : une adresse relative ne passerait pas par la file des
    // requêtes (Requetes.js), et le jeu refuse deux requêtes simultanées
    $.post(`${location.origin}/${$("#formulaireChoixArmee").attr("action")}`, donnees)
      .done((data) => {
        let reponse = Utils.parseHtml(data).find("center:last").text().trim();
        if (reponse.indexOf("Vos troupes sont en marche") == -1) {
          $boutons.prop("disabled", false);
          $.toast({ ...TOAST_ERROR, text: reponse || "Le jeu a refusé la sonde." });
          return;
        }
        AttaqueLancee.enregistrer(
          this._cible.pseudo,
          $(`#lieu option[value='${lieu}']`).text().trim(),
          { [sonde.nom]: sonde.nb },
          { html: data, terrain: this._cible.terrain },
        );
        location.href = location.pathname + location.search;
      })
      // sans réponse, la sonde est peut-être partie : pas de nouvel essai
      .fail(() =>
        $.toast({
          ...TOAST_ERROR,
          hideAfter: false,
          text: "Le jeu n'a pas répondu : vérifie tes attaques en cours avant de sonder à nouveau.",
        }),
      );
  }
  /**
   * Profil de la cible lu : trajet, retour, capture des envois et boutons actifs.
   *
   * @private
   * @method activerBoutons
   */
  activerBoutons() {
    // null sans coordonnées ou sans Vitesse d'attaque : « ? » et pas de synchro
    let trajet = monProfil.getTempsParcours2(this._cible);
    if (trajet == null)
      $("#o_tempsTrajet, #o_retourArmee, #o_retourArmeeRC")
        .text("?")
        .attr("title", monProfil.raisonSansTemps());
    else {
      $("#o_tempsTrajet").text(Utils.duree(trajet));
      $("#o_retourArmee").text(Horloge.clic().add(trajet, "s").format("D MMM à HH[h]mm[m]ss[s]"));
      $("#o_retourArmeeRC").text(
        Utils.roundMinute(trajet, Horloge.clic()).format("D MMM à HH[h]mm"),
      );
      Utils.incrementTime(trajet, "o_retourArmee", "o_retourArmeeRC");
    }
    // Capture de l'attaque au moment de l'envoi pour le récapitulatif par
    // cible : bouton du jeu, « Lancer + partager » et touche Entrée.
    $("input[name='ChoixArmee']")
      .closest("form")
      .on("submit", () => {
        AttaqueLancee.enregistrer(
          this._cible.pseudo,
          $("#lieu option:selected").text().trim(),
          this.extraitArmee(),
          { terrain: this._cible.terrain, partager: this._partagerEnvoi },
        );
      });
    this._pret = true;
    $("#o_btnLancer button").prop("disabled", false);
    if (trajet == null)
      $("#o_synchro, #o_synchroSonde")
        .prop("disabled", true)
        .attr("title", monProfil.raisonSansTemps());
  }
  /**
   * @param {Number} attente secondes avant de cliquer
   * @param {Object} $bouton (jQuery) bouton à cliquer à zéro ; défaut : ceux du jeu et « Lancer + partager »
   * @param {String} libelle nom de ce bouton dans le texte du compte à rebours
   */
  lancerSynchro(
    attente,
    $bouton = $("input[name='ChoixArmee']:first, #o_lancerPartager"),
    libelle = "Lancer",
  ) {
    // Règlement du s5 : le clic final appartient au joueur. L'extension affiche
    // seulement le compte à rebours et signale le moment de cliquer.
    // Compte à rebours au dixième, en heure serveur + latence : un réglage de
    // la latence pendant le décompte est pris en compte.
    let cible = Horloge.clic().valueOf() + attente * 1000,
      arrivee = Horloge.clic().add(attente, "s").add(monProfil.getTempsParcours2(this._cible), "s");
    let texte = `Clique sur <b>${libelle}</b> dans : <span id='o_decSyncA' class='gras'></span> (arrivée ${arrivee.format("HH[h]mm[m]ss[s]")}, latence ${Horloge.libelleLatence()}).`;
    if ($("#o_syncA").length) $("#o_syncA").removeClass("red").html(texte);
    else
      $("#formulaireChoixArmee fieldset:eq(1)").append(
        `<p id="o_syncA" class="centre o_syncReserve">${texte}</p>`,
      );
    let tic = () => {
      let reste = cible - Horloge.clic().valueOf();
      if (reste > 0) {
        $("#o_decSyncA").text(Utils.decimal(reste / 1000, 1) + " s");
        setTimeout(tic, Math.min(100, reste));
      } else {
        $("#o_syncA").html(`<b>Clique sur ${libelle} maintenant.</b>`).addClass("red");
        // cadre autour du ou des boutons à cliquer ; focus sans faire défiler la page
        $bouton.addClass("o_synchroPret");
        $bouton.first()[0]?.focus({ preventScroll: true });
      }
    };
    tic();
  }
  /**
   * Formulaire de lancemenet de flood.
   *
   * @private
   * @method formulaireFlood
   */
  formulaireFlood() {
    let methode = monProfil.parametre["methodeFlood"].valeur,
      // créneaux d'attaques simultanées encore libres (VA + 1 au total)
      creneaux = Math.max(0, this._nbAttaque),
      trajet = monProfil.getTempsParcours2(this._cible);
    this._unitesGardees = new UnitesGardees("o_floodGardees", () => this.actualiserFlood(), {
      resultat: false,
      autresACocher: true,
    });
    $(".simulateur:not(.o_blocAttaques):first")
      .append(`<fieldset id='o_prepaFlood' class='centre'><legend><span class='titre'>Lanceur de Flood</span> <span class='reduce'>(${creneaux} créneau${creneaux > 1 ? "x" : ""} libre${creneaux > 1 ? "s" : ""} sur ${monProfil.niveauRecherche[6] + 1})</span></legend>
            <table id='o_simulationFlood' class='o_maxWidth' cellspacing=0>
			<tr class='gras'><td>Etape</td><td>Troupes</td><td>Reste</td><td>Mon Terrain</td><td>${this._cible.pseudo} (${trajet == null ? "?" : Utils.intToTime(trajet)})</td></tr>
			<tr><td><select id='o_methodeFlood'><option value='0' ${methode == 0 ? "selected" : ""}>${METHODE_FLOOD[0]}</option><option value='1' ${methode == 1 ? "selected" : ""}>${METHODE_FLOOD[1]}</option><option value='2' ${methode == 2 ? "selected" : ""}>${METHODE_FLOOD[2]}</option><option value='3' ${methode == 3 ? "selected" : ""}>${METHODE_FLOOD[3]}</option></select></td><td colspan="2" class="o_floodPortee"></td><td><input value='${Utils.terrain}' size='12' id='o_floodTDCA'/></td><td><input value='${this._cible.terrain}' size='12' id='o_floodTDCB'/></td></tr>
			<tr><td>Antisonde (<span id="o_pourcentAttaque0">0</span>%)</td><td><input value='0' size='12' id='o_floodAntiSonde'/></td><td></td><td>${numeral(Utils.terrain).format()}</td><td>${numeral(this._cible.terrain).format()}</td></tr>
            <tr id="o_floodActions" class="gras reduce"><td colspan="3"></td><td><span id="o_supprimeAttaque" class="souligne cursor">Supprimer une attaque</span></td><td><span id="o_ajouteAttaque" class="souligne cursor">Ajouter une attaque</span></td></tr>
            ${
              Utils.affichage("floodImpact")
                ? `<tr class="o_floodImpactLigne"><td colspan="3" rowspan="4" class="o_floodBoutonsCase"></td><td colspan="2" class="o_floodImpact"><span class="souligne cursor o_floodImpactLire">Calculer le TdC à l'impact</span></td></tr>
            <tr class="o_floodImpactLigne"><td colspan="2" class="o_floodImpactInfo"></td></tr>
            <tr class="o_floodImpactLigne"><td class="o_floodActuel"></td><td class="o_floodActuel"></td></tr>
            <tr class="o_floodImpactLigne"><td colspan="2" class="o_floodActuelInfo"></td></tr>`
                : ""
            }
            </table>
            <div class='o_floodBoutons'><div class='o_pile'><button id='o_lanceFlood' class='o_button o_lieu1'>Flooder</button>
            ${Utils.sansConfigAlliance() ? "" : `<button type='button' id='o_lanceFloodPartager' class='o_button o_lieu1' title='Flood, puis publication des attaques dans le forum de la ${Utils.echapper(Utils.alliance || "l'alliance")}'>Flooder + partager</button>`}</div></div>
            <p class="reduce left">Reste : place les unités restantes sur l'attaque sélectionnée.</p>
            ${this._unitesGardees.html()}
            </fieldset>`);
    $("#o_floodTDCA, #o_floodTDCB, #o_floodAntiSonde, input[id^='o_attaque']").spinner({
      min: 0,
    });
    $("#o_simulationFlood tr:not(.o_floodImpactLigne):even").addClass("ligne_paire");
    if (Utils.affichage("floodImpact")) this.brancherImpact();
    this._unitesGardees.brancher();
    this._armee.gardees = this._unitesGardees.reglage;
    this.afficherGardees();
    this._methodeFlood = $("#o_methodeFlood").val();
    // Optimisée : lignes dont le montant a été saisi ; nombre de lignes choisi par le joueur
    this._saisiesOptimisee = new Set();
    this._lignesOptimisee = false;
    this.proposerAttaques();
    // Si la methode par defaut est par standard on prepare
    if (methode)
      this.preparerFlood($("#o_floodTDCA").spinner("value"), $("#o_floodTDCB").spinner("value"));
    // event
    $("#o_methodeFlood").change((e) => {
      this._saisieDegressive = null;
      this._saisiesOptimisee = new Set();
      this._lignesOptimisee = false;
      // Optimisée choisit elle-même le nombre d'attaques : en la quittant, on
      // repart du nombre proposé, comme à l'ouverture de la page
      if (this._methodeFlood == "1" && e.currentTarget.value != "1") this.proposerAttaques();
      this._methodeFlood = e.currentTarget.value;
      this.preparerFlood($("#o_floodTDCA").spinner("value"), $("#o_floodTDCB").spinner("value"));
    });
    $("#o_floodTDCA").on("input spin", (e, ui) => {
      let nombre = ui ? ui.value : $(e.currentTarget).spinner("value");
      $(e.currentTarget).spinner("value", nombre);
      this.preparerFlood(
        ui ? ui.value : $(e.currentTarget).spinner("value"),
        $("#o_floodTDCB").spinner("value"),
      );
    });
    $("#o_floodTDCB").on("input spin", (e, ui) => {
      let nombre = ui ? ui.value : $(e.currentTarget).spinner("value");
      $(e.currentTarget).spinner("value", nombre);
      this.preparerFlood(
        $("#o_floodTDCA").spinner("value"),
        ui ? ui.value : $(e.currentTarget).spinner("value"),
      );
    });
    $("#o_floodAntiSonde").on("input spin", (e, ui) => {
      let nombre = ui ? ui.value : $(e.currentTarget).spinner("value");
      $(e.currentTarget).spinner("value", nombre);
      this.preparerFlood($("#o_floodTDCA").spinner("value"), $("#o_floodTDCB").spinner("value"));
    });
    // largeur fixe : « Flood en cours… » ne décale rien
    Utils.figerLargeur($("#o_lanceFlood"), ["Flood en cours…", "Flood interrompu"]);
    $("#o_lanceFlood, #o_lanceFloodPartager").click((e) => {
      // désactivés dès le premier clic : un double clic lançait deux floods en
      // parallèle (chaque attaque partait deux fois)
      $("#o_lanceFlood, #o_lanceFloodPartager").prop("disabled", true);
      this._unitesGardees.activer(false);
      $("#o_lanceFlood").text("Flood en cours…");
      // contexte pour que envoyerFlood capture chaque attaque confirmée. Le
      // terrain de départ est celui saisi dans la simulation (par défaut celui
      // du profil, modifiable si on connaît une valeur plus fraîche)
      let tdcCible = $("#o_floodTDCB").spinner("value");
      AttaqueLancee.contexteFlood = {
        cible: this._cible.pseudo,
        // TdC à l'impact mis d'un clic : le forum garde celui du lancement, d'où
        // repart la simulation des partages (sinon les floods d'avant l'impact
        // compteraient deux fois pour une cible hors alliance)
        terrain: tdcCible === this._tdcImpactCible ? this._cible.terrain : tdcCible,
        partager: e.currentTarget.id == "o_lanceFloodPartager",
      };
      this._armee.envoyerFlood(
        this._cible.id,
        0,
        $("#t:last").attr("name") + "=" + $("#t:last").attr("value"),
      );
    });
    // réglage changé dans les préférences (antisondes, flood dégressif…)
    $(document)
      .off("o_parametre.o_flood")
      .on("o_parametre.o_flood", () => this.actualiserFlood());
    // en Optimisée, une ligne ajoutée ou retirée fixe le nombre d'attaques, jusqu'au
    // changement de méthode ; une ligne retirée laisse aux autres leur montant
    $("#o_ajouteAttaque").click((e) => {
      let optimisee = $("#o_methodeFlood").val() == "1";
      if (optimisee) this._lignesOptimisee = true;
      this.ajouterAttaque();
      if (optimisee)
        this.preparerFlood($("#o_floodTDCA").spinner("value"), $("#o_floodTDCB").spinner("value"));
    });
    $("#o_supprimeAttaque").click((e) => {
      let optimisee = $("#o_methodeFlood").val() == "1";
      if (optimisee) this._lignesOptimisee = true;
      this.supprimerAttaque();
      let lignes = $("input[id^='o_attaque']").length;
      this._saisiesOptimisee.delete(lignes + 1);
      if (optimisee && lignes) this._saisiesOptimisee.add(lignes);
      // le flood part du dernier calcul : sans le refaire, la ligne retirée partait quand même
      this.preparerFlood($("#o_floodTDCA").spinner("value"), $("#o_floodTDCB").spinner("value"));
    });
  }
  /**
   * TdC à l'impact sous le Lanceur de Flood : boutons du flood à gauche (sous
   * le tableau sur téléphone, où il défile), lien « Calculer le TdC à
   * l'impact », clic sur un TdC pour le mettre dans son champ.
   *
   * @private
   * @method brancherImpact
   */
  brancherImpact() {
    let etroit = window.matchMedia ? window.matchMedia("(max-width: 760px)") : null,
      placer = () => {
        let $boutons = $("#o_prepaFlood .o_floodBoutons");
        if (etroit && etroit.matches) $boutons.insertAfter("#o_simulationFlood");
        else $boutons.appendTo("#o_simulationFlood .o_floodBoutonsCase");
      };
    placer();
    if (etroit && etroit.addEventListener) etroit.addEventListener("change", placer);
    else if (etroit && etroit.addListener) etroit.addListener(placer);
    $("#o_simulationFlood")
      .on("click", ".o_floodImpactLire", () => this.lireImpact())
      .on("click", ".o_tdcImpact", (e) => {
        let champ = e.currentTarget.dataset.champ,
          valeur = Number(e.currentTarget.dataset.valeur);
        $("#" + champ).spinner("value", valeur);
        if (champ == "o_floodTDCB") this._tdcImpactCible = valeur;
        // valeur remise d'un clic : le champ suit de nouveau l'impact
        if (this._impactAttendu) this._impactAttendu[champ] = valeur;
        this.preparerFlood($("#o_floodTDCA").spinner("value"), $("#o_floodTDCB").spinner("value"));
      })
      .on("click", ".o_floodActuelLire", () => this.lireActuel())
      .on("click", ".o_tdcActuel", (e) => {
        let champ = e.currentTarget.dataset.champ;
        $("#" + champ).spinner("value", Number(e.currentTarget.dataset.valeur));
        // retour au TdC actuel : le champ ne suit plus l'impact, et le forum
        // garde ce TdC au lancement
        if (champ == "o_floodTDCB") this._tdcImpactCible = null;
        if (this._impactAttendu) this._impactAttendu[champ] = null;
        this.preparerFlood($("#o_floodTDCA").spinner("value"), $("#o_floodTDCB").spinner("value"));
      });
    this._actuel = { moi: Utils.terrain, cible: this._cible.terrain, lu: this._ouverture };
    this.afficherActuel();
    // option : lu dès l'ouverture (une lecture des partages, comme un clic) et
    // mis dans les champs, qui suivent l'impact tant que le joueur n'y touche pas
    if (monProfil.parametre["floodImpactAuto"]?.valeur) {
      this._impactAttendu = {
        o_floodTDCA: $("#o_floodTDCA").spinner("value"),
        o_floodTDCB: $("#o_floodTDCB").spinner("value"),
      };
      this.lireImpact();
    }
  }
  /**
   * Option « TdC à l'impact dès l'ouverture » : TdC à l'impact mis dans leurs
   * champs, flood recalculé ; un champ changé par le joueur garde sa valeur.
   *
   * @private
   * @method remplirImpact
   * @param {Object} r tdcImpact()
   */
  remplirImpact(r) {
    let change = false;
    [
      ["o_floodTDCA", r.moi.tdc],
      ["o_floodTDCB", r.cible.tdc],
    ].forEach(([champ, tdc]) => {
      let $champ = $("#" + champ);
      if (tdc == null || $champ.spinner("value") !== this._impactAttendu[champ]) return;
      if ($champ.spinner("value") !== tdc) {
        $champ.spinner("value", tdc);
        change = true;
      }
      this._impactAttendu[champ] = tdc;
      if (champ == "o_floodTDCB") this._tdcImpactCible = tdc;
    });
    if (change)
      this.preparerFlood($("#o_floodTDCA").spinner("value"), $("#o_floodTDCB").spinner("value"));
  }
  /**
   * Lit les floods et chasses partagés (avec les TdC des membres :
   * PartageChasses.completer), mes chasses (Ressources.php) et mes attaques en
   * cours (liste du jeu de cette page, qui fait foi pour moi), puis affiche les
   * TdC à l'impact ; ils suivent ensuite l'heure d'arrivée minute par minute,
   * sans nouvelle requête.
   *
   * @private
   * @method lireImpact
   */
  lireImpact() {
    if (this._lectureImpact) return;
    $("#o_simulationFlood .o_floodImpactLire")
      .removeClass("souligne cursor o_floodImpactLire")
      .text("Lecture des partages…");
    let suivis = [monProfil.pseudo, this._cible.pseudo],
      mesure = Journal.mesurer("Page d'attaque, TdC à l'impact");
    this._lectureImpact = Promise.all([
      PartageChasses.charger(suivis),
      Promise.resolve($.get(location.origin + "/Ressources.php"))
        .then((html) => PageRessource.lireChasses(Utils.parseHtml(String(html))))
        .catch(() => null),
    ])
      .then(([d, chasses]) => {
        let captures = AttaqueLancee.charger(),
          lignes = AttaqueLancee.extraireLignes().filter((l) => l.cible),
          mesFloods = PartageChasses.entreesFloods(
            lignes.map((l) =>
              AttaqueLancee.pourPartage({
                ligne: l,
                capture: captures.find((c) => c.id == l.id) || null,
              }),
            ),
          ),
          mesChasses = chasses
            ? PageRessource.aPartager(PageRessource.grouperChasses(chasses)).map((g) => ({
                date: g.impact.format("YYYY-MM-DD HH:mm"),
                terrain: g.terrain,
              }))
            : null;
        return PartageChasses.completer(
          PartageChasses.avecMesMouvements(
            d,
            monProfil.pseudo,
            mesFloods,
            mesChasses,
            lignes.map((l) => l.id),
          ),
          suivis,
        );
      })
      .then(({ d, tdc }) => {
        this._partagesImpact = { d, tdc };
        this.simulerImpact();
        if (!this._suiviImpact) this._suiviImpact = setInterval(() => this.afficherImpact(), 1000);
      })
      .catch(() =>
        $("#o_simulationFlood .o_floodImpactInfo").html(
          "Partages illisibles : <span class='souligne cursor o_floodImpactLire'>réessayer</span>",
        ),
      )
      .then(() => {
        mesure.fin();
        this._lectureImpact = null;
      });
  }
  /**
   * TdC à l'impact depuis les TdC actuels (ouverture de la page, ou dernier
   * « Relire » de la ligne « TdC actuel ») et les partages déjà lus, sans requête.
   *
   * @private
   * @method simulerImpact
   */
  simulerImpact() {
    let base = this._actuel || {
        moi: Utils.terrain,
        cible: this._cible.terrain,
        lu: this._ouverture,
      },
      { d, tdc } = this._partagesImpact;
    this._simImpact = PartageChasses.simuler(
      d,
      PartageChasses.tdcConnus(tdc, {
        [monProfil.pseudo]: base.moi,
        [this._cible.pseudo]: base.cible,
      }),
      base.lu,
    );
    this._minuteImpact = null;
    this.afficherImpact();
  }
  /**
   * TdC à l'impact d'un flood lancé maintenant (minute du RC), recalculés
   * quand cette minute change.
   *
   * @private
   * @method afficherImpact
   */
  afficherImpact() {
    if (!this._simImpact) return;
    let trajet = monProfil.getTempsParcours2(this._cible);
    // sans Vitesse d'attaque ou sans coordonnées, pas de minute d'impact
    if (trajet == null) {
      if (this._minuteImpact == "?") return;
      this._minuteImpact = "?";
      $("#o_simulationFlood .o_floodImpact").remove();
      $("#o_simulationFlood .o_floodImpactLigne:first").append(
        "<td class='o_floodImpact'>?</td><td class='o_floodImpact'>?</td>",
      );
      $("#o_simulationFlood .o_floodImpactInfo").html(
        `TdC à l'impact : ${Utils.echapper(monProfil.raisonSansTemps())} · <span class='souligne cursor o_floodImpactLire'>Relire</span>`,
      );
      return;
    }
    let minute = Utils.roundMinute(trajet, Horloge.clic()),
      cle = minute.format("YYYY-MM-DD HH:mm");
    if (cle == this._minuteImpact) return;
    this._minuteImpact = cle;
    let r = PageAttaquer.tdcImpact(this._simImpact, monProfil.pseudo, this._cible.pseudo, cle),
      cellule = (t, champ, nom) =>
        t.tdc == null
          ? "?"
          : `<span class='o_tdcImpact' data-champ='${champ}' data-valeur='${t.tdc}' title='Mettre ce TdC dans ${Utils.echapper(nom)}'>${numeral(t.tdc).format()}</span> <small>${t.ecart ? `(${numeral(t.ecart).format("+0,0")})` : "(inchangé)"}</small>`,
      horsPortee =
        r.moi.tdc != null && r.cible.tdc != null && !Utils.aPortee(r.cible.tdc, r.moi.tdc);
    $("#o_simulationFlood .o_floodImpact").remove();
    $("#o_simulationFlood .o_floodImpactLigne:first").append(
      `<td class='o_floodImpact'>${cellule(r.moi, "o_floodTDCA", "« Mon Terrain »")}</td><td class='o_floodImpact'>${cellule(r.cible, "o_floodTDCB", "le champ de " + this._cible.pseudo)}</td>`,
    );
    $("#o_simulationFlood .o_floodImpactInfo").html(
      `TdC à l'impact (${minute.format("DD/MM HH[h]mm")}) · <span class='souligne cursor o_floodImpactLire'>Relire</span>` +
        (horsPortee
          ? "<div class='o_floodHorsPortee'>Hors portée à l'impact : le flood ne prendrait rien.</div>"
          : ""),
    );
    if (this._impactAttendu) this.remplirImpact(r);
  }
  /**
   * Ligne « TdC actuel » sous le TdC à l'impact : les TdC lus à l'ouverture de
   * la page ou au dernier « Relire », un clic remet l'un d'eux dans son champ.
   *
   * @private
   * @method afficherActuel
   */
  afficherActuel() {
    let a = this._actuel,
      cellule = (
        /** @type {Number} */ tdc,
        /** @type {String} */ champ,
        /** @type {String} */ nom,
      ) =>
        tdc > 0
          ? `<span class='o_tdcActuel' data-champ='${champ}' data-valeur='${tdc}' title='Remettre ce TdC dans ${Utils.echapper(nom)}'>${numeral(tdc).format()}</span>`
          : "?",
      $cases = $("#o_simulationFlood .o_floodActuel");
    $cases.eq(0).html(cellule(a.moi, "o_floodTDCA", "« Mon Terrain »"));
    $cases.eq(1).html(cellule(a.cible, "o_floodTDCB", "le champ de " + this._cible.pseudo));
    $("#o_simulationFlood .o_floodActuelInfo").html(
      `TdC actuel (lu à ${a.lu ? moment(a.lu).format("HH[h]mm") : "?"}) · <span class='souligne cursor o_floodActuelLire'>Relire</span>`,
    );
  }
  /**
   * « Relire » de la ligne « TdC actuel » : la page du membre visé, au clic,
   * donne son TdC et le mien (encart de la page) ; le TdC à l'impact en repart.
   *
   * @private
   * @method lireActuel
   */
  lireActuel() {
    if (this._lectureActuel) return;
    $("#o_simulationFlood .o_floodActuelLire")
      .removeClass("souligne cursor o_floodActuelLire")
      .text("Lecture…");
    let cible = new Joueur({ pseudo: this._cible.pseudo });
    this._lectureActuel = Promise.resolve(cible.getProfil())
      .then((html) => {
        let texte = String(html);
        if (!cible.chargerProfil(texte) || !(cible.terrain > 0)) throw new Error("TdC illisible");
        let moi = parseInt(Utils.parseHtml(texte).find("#quantite_tdc").text());
        this._actuel = {
          moi: moi > 0 ? moi : this._actuel.moi,
          cible: cible.terrain,
          lu: Horloge.serveur(),
        };
        // le plus frais : celui que les partages gardent au lancement
        this._cible.terrain = cible.terrain;
        this.afficherActuel();
        if (this._partagesImpact) this.simulerImpact();
      })
      .catch(() =>
        $("#o_simulationFlood .o_floodActuelInfo").html(
          "TdC actuel illisible : <span class='souligne cursor o_floodActuelLire'>réessayer</span>",
        ),
      )
      .then(() => (this._lectureActuel = null));
  }
  /**
   * TdC de moi et de la cible à une minute d'impact, d'après une simulation
   * des partages : TdC de départ + variations arrivées à cette minute ou avant.
   *
   * @static
   * @method tdcImpact
   * @param {Object} sim PartageChasses.simuler()
   * @param {String} moi
   * @param {String} cible
   * @param {String} cle minute d'impact « AAAA-MM-JJ HH:mm »
   * @return {Object} {moi: {tdc, ecart}, cible: {tdc, ecart}} ; tdc null si inconnu
   */
  static tdcImpact(sim, moi, cible, cle) {
    let suivre = (p) => {
      let depart = sim.depart[p.toLowerCase()],
        ecart = PartageChasses.chronologie(sim, p)
          .filter((v) => v.date <= cle)
          .reduce((t, v) => t + v.delta, 0);
      return { tdc: depart == null ? null : depart + ecart, ecart };
    };
    return { moi: suivre(moi), cible: suivre(cible) };
  }
  /**
   * Unités gardées pour cette attaque, sous le lanceur.
   *
   * @private
   * @method afficherGardees
   */
  afficherGardees() {
    this._unitesGardees.afficher(this._armee);
  }
  /**
   * Unités gardées ou réglage changés : les attaques affichées sont celles qui
   * partiront ; rien ne change pendant l'envoi.
   *
   * @private
   * @method actualiserFlood
   */
  actualiserFlood() {
    if ($("#o_lanceFlood").prop("disabled")) return;
    this.afficherGardees();
    this.preparerFlood($("#o_floodTDCA").spinner("value"), $("#o_floodTDCB").spinner("value"));
  }
  /**
   * Lance une simulation si les données saisies sont correctes.
   *
   * @private
   * @method compileDataFlood
   */
  preparerFlood(tdcAtt, tdcCible, bRecup = false, ligne = 0) {
    // champ vide ou en cours de saisie : rien à calculer
    if (!(tdcAtt > 0 && tdcCible > 0)) return;
    // hors de portée (TdC à l'impact mis dans les champs, par exemple), le
    // flood est calculé quand même, à 0 % : sans cela les montants restaient
    // ceux d'avant, quelle que soit la méthode choisie
    let $portee = $("#o_simulationFlood .o_floodPortee"),
      bornes = Utils.bornesPortee(tdcAtt);
    if (Utils.aPortee(tdcCible, tdcAtt)) $portee.text("").removeAttr("title");
    else
      $portee
        .text("Hors de portée")
        .attr(
          "title",
          `Avec ces TdC, ${this._cible.pseudo} doit avoir de ${numeral(Math.ceil(bornes.min)).format()} à ${numeral(Math.floor(bornes.max)).format()} cm² (de la moitié au triple de « Mon Terrain », compris) : aucune attaque ne prendrait de TdC.`,
        );
    let methode = $("#o_methodeFlood").val(),
      p = monProfil.parametre;
    // Dégressive : l'attaque 1 saisie relance le calcul des suivantes ; une
    // attaque suivante saisie fige toutes les valeurs, jusqu'au changement de méthode
    if (methode == "3" && bRecup && ligne) this._saisieDegressive = ligne == 1 ? 1 : 2;
    if (methode == "3" && this._saisieDegressive == 2) methode = "0";
    // Optimisée : une attaque saisie garde son montant, et celles d'avant le leur ;
    // les suivantes sont recalculées à partir des TdC qu'elles laissent
    if (methode == "1" && bRecup && ligne) this._saisiesOptimisee.add(ligne);
    let fixees = methode == "1" ? Math.max(0, ...this._saisiesOptimisee) : 0,
      saisies = Array.from({ length: fixees }, (_, i) =>
        $("#o_attaque" + (i + 1)).spinner("value"),
      ),
      // une attaque par ligne, plus l'antisonde envoyée, qui compte dans ce total ;
      // Optimisée en fixe elle-même le nombre tant qu'aucune ligne n'est ajoutée ni retirée
      parLigne = methode == "2" || methode == "3" || (methode == "1" && this._lignesOptimisee);
    // on recup les attaques manuellement
    let attaques = new Array();
    // on push au moins l'antisonde quelque soit le cas !
    attaques.push($("#o_floodAntiSonde").spinner("value"));
    if (bRecup || methode == "0") {
      for (let i = 1; i < this._nbAttaque; i++)
        if ($("#o_attaque" + i).length) attaques.push($("#o_attaque" + i).spinner("value"));
    }
    // si attaques n'est pas vide c'est qu'on parametre soit meme les floods
    // si la methode est uniforme ou degressive on utilise que le nbAttaque dans le tableau
    let indSupp = $("input[name='o_suppAttaque']:checked").length
      ? $("input[name='o_suppAttaque']:checked").attr("id").replace("o_suppAttaque", "")
      : -1;
    let simulation = this._armee.simulerFlood(
      tdcAtt,
      tdcCible,
      methode,
      attaques,
      $("#o_attaque1").spinner("value"),
      parLigne
        ? Math.min(
            $("input[id^='o_attaque']").length +
              ($("#o_floodAntiSonde").spinner("value") > 0 ? 1 : 0),
            this._nbAttaque,
          )
        : this._nbAttaque,
      indSupp,
      {
        base: p["degressifBase"].valeur > 0 ? p["degressifBase"].valeur : 20,
        regle: p["degressifRegle"].valeur == 1 ? "ecart" : "restant",
        premiere: this._saisieDegressive == 1 ? $("#o_attaque1").spinner("value") : null,
      },
      saisies,
    );
    // le jeu prend au plus 20 % du TdC de la cible, et rien hors de portée :
    // une attaque arrivée après que la cible en est sortie est à 0 %
    let prendre = (/** @type {Number} */ envoi) => {
        if (!(envoi > 0) || !Utils.aPortee(tdcCible, tdcAtt)) return 0;
        let prise = Math.min(envoi, Math.floor(tdcCible * 0.2)),
          pourcent = Math.round((prise * 100) / tdcCible);
        tdcAtt += prise;
        tdcCible -= prise;
        return pourcent;
      },
      // ligne 0 : l'antisonde ; TdC de chacun après cette attaque
      afficher = (/** @type {Number} */ i, /** @type {Number} */ pourcent) => {
        $("#o_pourcentAttaque" + i).text(numeral(pourcent).format());
        $("#o_simulationFlood tr:eq(" + (i + 2) + ") td:eq(3)").text(numeral(tdcAtt).format());
        $("#o_simulationFlood tr:eq(" + (i + 2) + ") td:eq(4)").text(numeral(tdcCible).format());
      };
    afficher(0, prendre(simulation[0]));
    for (let i = 1; i < simulation.length; i++) {
      if (!$("#o_attaque" + i).length) this.ajouterAttaque(true);
      $("#o_attaque" + i).spinner("value", simulation[i]);
      afficher(i, prendre(simulation[i]));
    }
    // attaques en trop : retirées quand Optimisée en fixe le nombre (sauf une
    // attaque saisie) ; à 0 sinon, pour garder le nombre choisi (unités
    // épuisées, réserve agrandie)
    if (methode == "1" && !parLigne)
      for (
        let n = $("input[id^='o_attaque']").length - Math.max(simulation.length - 1, fixees);
        n > 0;
        n--
      )
        this.supprimerAttaque();
    for (let i = simulation.length; i <= $("input[id^='o_attaque']").length; i++) {
      $("#o_attaque" + i).spinner("value", 0);
      afficher(i, 0);
    }
  }
  /**
   * Lignes d'attaque manquantes jusqu'au nombre proposé (Préférences →
   * Attaque), dans la limite des créneaux libres.
   *
   * @private
   * @method proposerAttaques
   */
  proposerAttaques() {
    let proposees = Math.max(1, parseInt(monProfil.parametre["floodAttaques"].valeur) || 3);
    for (
      let i = $("input[id^='o_attaque']").length + 1;
      i < Math.min(proposees + 1, this._nbAttaque);
      i++
    )
      this.ajouterAttaque(true);
  }
  /**
   *
   */
  ajouterAttaque(silencieux = false) {
    let nbAttaque = $("input[id^='o_attaque']").length + 1,
      // l'antisonde occupe un créneau d'attaque seulement si elle est envoyée :
      // à 0 la simulation place une attaque de plus, la ligne doit exister
      // sinon elle est envoyée sans être affichée
      creneaux = this._nbAttaque - ($("#o_floodAntiSonde").spinner("value") ? 1 : 0);
    // si le nombre d'attaque depasse la VA
    if (nbAttaque > creneaux) {
      // Toast seulement sur clic manuel : en pré-remplissage auto (preparerFlood),
      // l'utilisateur n'a rien fait, l'avertissement est trompeur.
      if (!silencieux)
        $.toast({
          ...TOAST_WARNING,
          text: "Votre vitesse d'attaque ne vous permet d'envoyer plus d'attaques",
        });
    } else {
      $("#o_floodActions").before(
        `<tr class='ligne_paire'><td>Attaque ${nbAttaque} (<span id="o_pourcentAttaque${nbAttaque}">0</span>%)</td><td><input value='0' size='12' id='o_attaque${nbAttaque}'/></td><td><input type="checkbox" id="o_suppAttaque${nbAttaque}" name="o_suppAttaque"/></td><td>${numeral(Utils.terrain).format()}</td><td>${numeral(this._cible.terrain).format()}</td></tr>`,
      );
      $("#o_attaque" + nbAttaque).spinner({ min: 0 });
      $("#o_simulationFlood tr").removeClass("ligne_paire");
      $("#o_simulationFlood tr:not(.o_floodImpactLigne):even").addClass("ligne_paire");
      // Event
      $("#o_attaque" + nbAttaque).on("input spin", (e, ui) => {
        this.preparerFlood(
          $("#o_floodTDCA").spinner("value"),
          $("#o_floodTDCB").spinner("value"),
          true,
          nbAttaque,
        );
      });
      $("input[name='o_suppAttaque']").on("change", (e) => {
        // une seule checkbox peut etre cocher
        $("input[name='o_suppAttaque']").not(e.currentTarget).prop("checked", false);
        this.preparerFlood($("#o_floodTDCA").spinner("value"), $("#o_floodTDCB").spinner("value"));
      });
      // si la methode est uniforme ou degressive on utilise autocomplete la valeur de l'attaque
      let methode = $("#o_methodeFlood").val();
      if (methode == "2" || methode == "3")
        this.preparerFlood($("#o_floodTDCA").spinner("value"), $("#o_floodTDCB").spinner("value"));
    }
  }
  /**
   *
   */
  supprimerAttaque() {
    // si le nombre d'attaque est de 0
    let nbAttaque = $("input[id^='o_attaque']").length + 1;
    if (nbAttaque == 1)
      $.toast({ ...TOAST_WARNING, text: "Vous ne pouvez plus supprimer d'attaque" });
    else {
      $("#o_attaque" + (nbAttaque - 1)).off();
      $("#o_simulationFlood tr:eq(" + (nbAttaque + 1) + ")").remove();
      $("#o_simulationFlood tr").removeClass("ligne_paire");
      $("#o_simulationFlood tr:not(.o_floodImpactLigne):even").addClass("ligne_paire");
    }
  }
  /**
   * Ajoute les fonctionnalités du compte+. Affiche les infos sur l'armée et les fléches dans le tableau des unités.
   *
   * @private
   * @method plus
   */
  plus() {
    // Affichage de l'arrivée + sauvegarde des attaques en cours
    let listeAttaque = AttaqueLancee.enrichirLignes();
    // Verification si les données sont deja enregistré
    this.saveAttaque(listeAttaque);
  }
  /**
   * Verifie les attaques en cours avec ce qui est sauvegarder.
   *
   * @private
   * @method saveAttaque
   */
  saveAttaque(listeAttaque) {
    let dataEvo = Utils.lireStockage("outiiil_evolution");
    if (
      !dataEvo.hasOwnProperty("attaque") ||
      dataEvo.attaque.length != listeAttaque.length ||
      (listeAttaque.length &&
        (dataEvo.attaque[0]["cible"] != listeAttaque[0]["cible"] ||
          listeAttaque[0]["exp"].diff(dataEvo.attaque[0]["exp"], "s") > 1))
    ) {
      dataEvo.attaque = listeAttaque;
      dataEvo.startAttaque = Horloge.serveur();
      localStorage.setItem("outiiil_evolution", JSON.stringify(dataEvo));
      if (!Utils.comptePlus && $("#boiteComptePlus").length) {
        this._boiteComptePlus.attaque = dataEvo.attaque;
        this._boiteComptePlus.startAttaque = dataEvo.startAttaque;
        this._boiteComptePlus.majAttaque();
      }
    }
  }
}

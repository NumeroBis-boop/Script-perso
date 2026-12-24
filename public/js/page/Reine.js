/*
 * Reine.js
 * Hraesvelg
 **********************************************************************/

/**
 * Classe de fonction pour la page /reine.php.
 *
 * @class PageReine
 * @constructor
 * @extends Page
 */
class PageReine {
  constructor(boiteComptePlus) {
    /**
     * Accés à la boite compte+
     */
    this._boiteComptePlus = boiteComptePlus;
  }
  /**
   * Modifie les champs de saisie, sauvegarde la ponte en cours.
   * @method plus
   */
  plus() {
    if (Utils.affichage("reineBonus")) this.bonusUnites();
    if (Utils.affichage("reinePonte")) this.formulairePonte();
    // Sauvegarde de la ponte en cours (encart Compte+ recréé)
    let listePonte = Utils.pontesReine($(document)).map((p) => ({
      unite: p.unite.substr(0, 1).toUpperCase() + p.unite.substr(1),
      nombre: p.nombre,
      exp: Horloge.serveur().add(p.secondes, "s"),
    }));
    if (listePonte.length) this.savePonte(listePonte);
    return this;
  }
  /**
   * Tableau « Pontes en cours » : date et heure de fin de chaque ponte, dans
   * la colonne « Ponte finie » du jeu (Compte+ : heure seule, gardée) ou dans
   * cette colonne ajoutée après « Temps total restant » (sans Compte+).
   *
   * @static
   * @method finPontes
   * @param {any} [$racine]
   */
  static finPontes($racine = $(document)) {
    let $table = $racine.find(".tableau_leger").first(),
      scripts = $table.text(),
      $entete = $table.find("tr:eq(0)").children("td"),
      colonne = $entete.toArray().findIndex((td) => /ponte finie/i.test($(td).text())),
      ajoutee = colonne == -1;
    if ($entete.length < 4) return;
    if (ajoutee) $entete.eq(3).after("<td><strong>Ponte finie</strong></td>");
    $table.find("tr:gt(0)").each((i, tr) => {
      let $cases = $(tr).children("td"),
        id = $cases.eq(3).find("span[id]").attr("id"),
        m = id && new RegExp(`\\(\\s*(\\d+)\\s*,\\s*["']${id}["']`).exec(scripts),
        fin = m ? Horloge.serveur().add(parseInt(m[1]), "s") : null;
      if (ajoutee) {
        $cases.eq(3).after(`<td class="o_ponteFinie">${fin ? PageReine.libelleFin(fin) : ""}</td>`);
        return;
      }
      if (!fin) return;
      // heure du jeu gardée, au jour le plus proche de la fin calculée
      let h = $cases
        .eq(colonne)
        .text()
        .match(/(\d{1,2})\s*h\s*(\d{2})/i);
      if (h) {
        let jeu = fin.clone().hours(parseInt(h[1])).minutes(parseInt(h[2])).startOf("minute"),
          ecart = jeu.diff(fin, "hours", true);
        if (ecart > 12) jeu.subtract(1, "day");
        else if (ecart < -12) jeu.add(1, "day");
        fin = jeu;
      }
      $cases.eq(colonne).text(PageReine.libelleFin(fin));
    });
  }
  /**
   * @static
   * @method libelleFin
   * @param {any} fin moment
   * @return {String} « 22 nov. à 15h00 »
   */
  static libelleFin(fin) {
    return fin.format("D MMM [à] HH[h]mm");
  }
  /**
   * Vie et dégâts « Avec bonus » de chaque unité, au clic sur son icône.
   *
   * @private
   * @method bonusUnites
   */
  bonusUnites() {
    $(".icones_unite").addClass("cliquable3");
    $(".icones_unite").attr("onclick", "$('.tab_stat').toggle();");
    // Ajout des statistiques des unités avec bonus
    $(".icones_unite").each((i, elt) => {
      let index = Utils.uniteLue($(elt).parent().find("h2").text(), "Reine");
      $(elt).append(
        `<table class="tab_stat" style="display: none;"><tbody><tr><td style="text-align:center;font-size:0.8em;height:30px;" colspan="2"> Avec Bonus</td></tr><tr title="Vie avec Bouclier niveau ${monProfil.niveauRecherche[1]}"><td class="icone_vie" style="position:relative; top:4px">${IMG_VIE}</td><td class="vie" style="white-space:nowrap">${Utils.decimal(VIE_UNITE[index] + (VIE_UNITE[index] / 10) * monProfil.niveauRecherche[1], 1, true)}</td></tr><tr title="Dégâts en Attaque avec Armes niveau ${monProfil.niveauRecherche[2]}"><td class="icone_degat_attaque" style="position:relative;top:3px">${IMG_ATT}</td><td class="degat_defense" style="white-space:nowrap">${Utils.decimal(ATT_UNITE[index] + (ATT_UNITE[index] / 10) * monProfil.niveauRecherche[2], 1, true)}</td></tr><tr title="Dégâts en Défense avec Armes niveau ${monProfil.niveauRecherche[2]}"><td class="icone_degat_defense" style="position:relative;top:3px">${IMG_DEF}</td><td class="degat_defense" style="white-space:nowrap">${Utils.decimal(DEF_UNITE[index] + (DEF_UNITE[index] / 10) * monProfil.niveauRecherche[2], 1, true)}</td></tr><tr><td style="height:30px;" colspan="2"></td></tr></tbody></table>`,
      );
    });
  }
  /**
   * Rang dans NOM_UNITE de l'unité d'un formulaire de ponte : le nom de sa
   * ligne, sinon son champ typeUnite, -1 si inconnue. Les id du formulaire
   * (cout_temps10…) portent le numéro d'unité du jeu, pas ce rang : unite7 est
   * l'Artilleuse, unite10 le Tank (ordre du jeu, RANGS_CHAMPS_ATTAQUE).
   *
   * @static
   * @method uniteFormulaire
   * @param {any} $form
   * @return {Number}
   */
  static uniteFormulaire($form) {
    let nom = $form.closest("tr.ligneAmelioration").find("h2").first().text(),
      index = nom.trim() ? Utils.uniteLue(nom, "Reine (ponte)") : -1;
    if (index >= 0) return index;
    let type = String($form.find("input[name='typeUnite']").val() || ""),
      numero = /^unite(\d+)$/.exec(type),
      rang = numero ? RANGS_CHAMPS_ATTAQUE[parseInt(numero[1]) - 1] : undefined;
    if (type == "ouvriere") return 0;
    return rang == null ? -1 : rang + 1;
  }
  /**
   * Formulaire de ponte : nombre, durée ou nourriture, curseur de 1 à 7 jours.
   *
   * @private
   * @method formulairePonte
   */
  formulairePonte() {
    const CHAMPS = ["cout_nombre", "cout_temps", "cout_nourriture"],
      BOUTONS = CHAMPS.map((c) => `span[id^='bouton_${c}']`).join(", "),
      SAISIES = CHAMPS.map((c) => `input[id^='input_${c}']`).join(", ");
    // Champs de durée et de nourriture, que le jeu n'écrit qu'en Compte+, au
    // suffixe de leur bouton : une unité bloquée plus haut n'a pas de bouton
    [
      ["cout_temps", "text", "Ex: 1.5 jour, 1j 12h, 36h"],
      ["cout_nourriture", "tel", "Ex: 100 000, 100k, 0.1M"],
    ].forEach(([champ, type, aide]) =>
      $(`span[id^='bouton_${champ}']`).each((i, elt) => {
        let suffixe = $(elt)
          .attr("id")
          .replace("bouton_" + champ, "");
        if (!$("#input_" + champ + suffixe).length)
          $(elt).after(
            `<input id="input_${champ}${suffixe}" class="tooltip_droite" type="${type}" style="height: 20px; width: 85px;" title="${aide}"/>`,
          );
      }),
    );
    // Les onclick, onblur et onkeyup du jeu (ouvrir_input, fermer_input…)
    // semblent réservés au Compte+ : ils peuvent échouer et bloquer le reste.
    $(BOUTONS).addClass("cliquable3").removeAttr("onclick");
    $(SAISIES).removeAttr("onblur").removeAttr("onkeyup");
    // Sans Compte+ le span du nombre n'a pas la taille des deux autres
    $("span[id^='cout_nombre']").css({ height: "20px", width: "85px" });
    // Au départ les valeurs, pas les champs (le jeu montre le champ du nombre)
    $(CHAMPS.map((c) => `span[id^='${c}']`).join(", ")).css("display", "inline-block");
    $(SAISIES).hide();
    // Clic sur un bouton : son champ s'ouvre, ceux de la même unité se ferment
    CHAMPS.forEach((champ, i) =>
      $(`span[id^='bouton_${champ}']`).click((e) => {
        let j = $(e.currentTarget)
            .attr("id")
            .replace("bouton_" + champ, ""),
          autres = [CHAMPS[(i + 1) % 3], CHAMPS[(i + 2) % 3]];
        $("#input_" + champ + j)
          .val($("#" + champ + j).text())
          .show()
          .focus();
        $(autres.map((c) => "#" + c + j).join(", ")).css("display", "inline-block");
        $(["#" + champ + j, ...autres.map((c) => "#input_" + c + j)].join(", ")).hide();
      }),
    );
    // Sortie du champ (clic ailleurs, Tab…) : il se referme sur sa valeur
    $(document).on("blur", SAISIES, (e) => {
      let m = $(e.currentTarget)
        .attr("id")
        .match(/^input_(cout_(?:nombre|temps|nourriture))(\d*)$/);
      if (!m) return;
      $(e.currentTarget).hide();
      $("#" + m[1] + m[2]).css("display", "inline-block");
    });
    // Curseur de ponte (comme celui du Compte+), de 1 à ce que la Reine pond
    // en 7 jours, pour chaque unité débloquée (elle a un champ de nombre)
    const SECONDES_7J = 7 * 24 * 3600;
    $("input[id^='input_cout_nombre']").each((idx, input) => {
      let suffix = $(input).attr("id").replace("input_cout_nombre", ""),
        iUnite = PageReine.uniteFormulaire($(input).closest("form")),
        connue = iUnite >= 0,
        tempsParUnite = connue ? TEMPS_UNITE[iUnite] * Math.pow(0.9, monProfil.getTDP()) : 0,
        max7j = connue ? Math.floor(SECONDES_7J / tempsParUnite) : 0,
        sliderId = "o_sliderPonte" + suffix,
        step = 0,
        slidMax = 0;
      // Met à jour les affichages et le champ caché que le jeu soumet ; le
      // champ saisi (source) garde son texte
      let sync = (nombre, source = "", texte = "") => {
        $("#cout_nombre" + suffix).text(numeral(nombre).format());
        if (source != "nombre") $("#input_cout_nombre" + suffix).val(nombre);
        $("#nombre_de_ponte" + suffix)
          .val(nombre)
          .attr("value", nombre);
        if (!connue) return;
        $("#cout_temps" + suffix).text(
          source == "temps" ? texte : Utils.intToTime(nombre * tempsParUnite),
        );
        $("#cout_nourriture" + suffix).text(
          source == "nourriture" ? texte : numeral(nombre * COUT_UNITE[iUnite]).format("0 a"),
        );
        if (source && slidMax)
          $("#" + sliderId).slider("value", nombre >= max7j ? slidMax : Math.max(1, nombre));
      };
      let entier = (n) => Math.max(0, Math.floor(n || 0));
      // Saisie du nombre : sans ce relais (onkeyup du jeu retiré) le champ caché
      // garderait la valeur du curseur (issue #24). Accepte 30 000, 30k, 0.5M.
      $(input).on("input", (e) => sync(entier(numeral(e.currentTarget.value).value()), "nombre"));
      if (!connue) return;
      $("#input_cout_temps" + suffix).on("input", (e) =>
        sync(
          entier(Utils.timeToInt(e.currentTarget.value) / tempsParUnite),
          "temps",
          e.currentTarget.value,
        ),
      );
      $("#input_cout_nourriture" + suffix).on("input", (e) =>
        sync(
          entier(numeral(e.currentTarget.value).value() / COUT_UNITE[iUnite]),
          "nourriture",
          e.currentTarget.value,
        ),
      );
      if (max7j < 1) return;
      $(input)
        .closest("form")
        .find("table:first tbody")
        .prepend(
          `<tr><td colspan="2"><div id="${sliderId}" class="slider tooltip_haut" title="Vous pouvez aussi cliquer sur les nombres." style="margin:3px;margin-right:12px;"></div></td></tr>`,
        );
      // 20 paliers : jQuery UI veut (max - min) multiple de step, d'où
      // slidMax = 1 + 20 × step, le dernier cran valant max7j (7 jours)
      const PALIERS = 20;
      step = Math.max(1, Math.floor((max7j - 1) / PALIERS));
      slidMax = 1 + PALIERS * step;
      $("#" + sliderId).slider({
        min: 1,
        max: slidMax,
        value: 1,
        step: step,
        // tout le dernier cran : sur Firefox la barre s'arrête parfois un
        // palier avant slidMax, et le dernier cran affichait ~6 j
        slide: (event, ui) => sync(ui.value >= slidMax - step ? max7j : ui.value),
      });
      // le curseur part de 1 : les affichages aussi, pas de la valeur du jeu
      sync(1);
    });
  }
  /**
   * Affiche le nombre d'unités possédées à côté de leur nom (dans un span
   * après le <h2>, pas dedans, pour qu'il reste petit), en version courte
   * (12,3k, 1,5M, 2G… cf. Utils.nombreCourt) avec le nombre exact au survol.
   * Les ouvrières viennent de l'entête, l'armée d'Armee.php plus les
   * troupes parties en chasse ou en attaque (cf. TroupesDehors), qu'Armee.php
   * ne montre pas : on resynchronise leur registre avec les listes du jeu.
   * @method nombreUnites
   */
  nombreUnites() {
    let afficher = (index, nombre) => {
      $("h2")
        .filter((i, elt) => Utils.indexUnite($(elt).text()) == index)
        .after(
          `<span class="o_nbUnite" title="${numeral(nombre).format()} ${nombre > 1 ? NOM_UNITES[index] : NOM_UNITE[index]}">${Utils.nombreCourt(nombre)}</span>`,
        );
    };
    afficher(0, Utils.ouvrieres || 0);
    let armee = new Armee();
    Promise.all([armee.getArmee(), $.ajax({ url: location.origin + "/Ressources.php" })]).then(
      ([htmlArmee, htmlRessources]) => {
        armee.chargeData(htmlArmee);
        let $armee = Utils.parseHtml(htmlArmee),
          lignes = AttaqueLancee.extraireLignes($armee);
        AttaqueLancee.synchroniser(lignes, AttaqueLancee.listeComplete($armee, lignes));
        TroupesDehors.synchroniserChasses(Utils.parseHtml(htmlRessources));
        let dehors = TroupesDehors.total();
        armee.unite.forEach((nombre, i) => afficher(i + 1, nombre + dehors[i]));
      },
    );
    return this;
  }
  /**
   * Sauvegarde la ponte en cours.
   * @method savePonte
   */
  savePonte(listePonte) {
    if (
      !this._boiteComptePlus.ponte ||
      this._boiteComptePlus.ponte.length != listePonte.length ||
      (listePonte[0]["exp"].diff(this._boiteComptePlus.ponte[0]["exp"], "s") > 1 &&
        !Utils.comptePlus &&
        $("#boiteComptePlus").length)
    ) {
      this._boiteComptePlus.ponte = listePonte;
      this._boiteComptePlus.startPonte = Horloge.serveur();
      this._boiteComptePlus.sauvegarder().majPonte();
    }
    return this;
  }
}

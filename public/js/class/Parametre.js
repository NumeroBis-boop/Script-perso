/*
 * Parametre.js
 * Hraesvelg
 **********************************************************************/

/**
 * Classe permettant la gestion de parametre
 *
 * @class Page
 */
class Parametre {
  constructor(id, libelle, type = "", valeur = "", valeurPossible = []) {
    /**
     * id du parametre
     */
    this._id = id;
    /**
     * nom du parametre
     */
    this._libelle = libelle;
    /**
     * type du parametre : input ou select
     */
    this._type = type;
    /**
     * valeur du parametre
     */
    this._valeur = valeur;
    /**
     * dans le cas d'un select les valeurs possibles
     */
    this._valeurPossible = valeurPossible;
  }
  /**
   *
   */
  get id() {
    return this._id;
  }
  /**
   *
   */
  get libelle() {
    return this._libelle;
  }
  /**
   *
   */
  set libelle(newLibelle) {
    this._libelle = newLibelle;
  }
  /**
   *
   */
  get type() {
    return this._type;
  }
  /**
   *
   */
  set type(newType) {
    this._type = newType;
  }
  /**
   *
   */
  get valeur() {
    return this._valeur;
  }
  /**
   *
   */
  set valeur(newValeur) {
    this._valeur = newValeur;
  }
  /**
   *
   */
  get valeurPossible() {
    return this._valeurPossible;
  }
  /**
   *
   */
  set valeurPossible(newPossible) {
    this._valeurPossible = newPossible;
  }
  /**
   * override JSON
   */
  toJSON() {
    return this._valeur;
  }
  /**
   *
   */
  sauvegarde() {
    localStorage.setItem("outiiil_parametre", JSON.stringify(monProfil.parametre));
    // lanceur de flood et multi-flood ouverts : refaits avec le nouveau réglage
    $(document).trigger("o_parametre", [this._id]);
    return this;
  }
  /**
   * Nombre entier de 0 à `max` ; 0 pour une valeur illisible.
   *
   * @static
   * @method borner
   * @param {any} valeur
   * @param {Number} max
   * @return {Number}
   */
  static borner(valeur, max) {
    let n = Math.round(Number(valeur));
    return isNaN(n) ? 0 : Math.min(max, Math.max(0, n));
  }
  /**
   * Valeur d'un réglage de type « ordre » remise d'aplomb : les éléments de
   * `possibles` seulement, sans doublon, les oubliés ajoutés à la fin dans
   * l'ordre de `possibles`.
   *
   * @static
   * @method ordre
   * @param {any} valeur
   * @param {Array<number>} possibles
   * @return {Array<number>}
   */
  static ordre(valeur, possibles) {
    let ordre = (Array.isArray(valeur) ? valeur : [])
      .map(Number)
      .filter((u, i, t) => possibles.includes(u) && t.indexOf(u) == i);
    return [...ordre, ...possibles.filter((u) => !ordre.includes(u))];
  }
  /**
   * Libellé et champ sur une ligne ; `suite` : HTML ajouté au bout de la ligne.
   */
  getForm(libelle = this._libelle, suite = "") {
    let champ;
    switch (this._type) {
      case "ordre": {
        // valeurPossible : indices d'Armee.unite ; la liste se range avec ▲ ▼
        // (pas de glisser-déposer : il manque au toucher d'un téléphone)
        let ordre = Parametre.ordre(this._valeur, this._valeurPossible),
          dernier = ordre.length - 1;
        return `<div class="o_ligneParam"><span id="${this._id}Libelle">${libelle}</span>${suite}</div><ol id="${this._id}" class="o_ordreListe" aria-labelledby="${this._id}Libelle">${ordre
          .map(
            (u, k) =>
              `<li data-unite="${u}"><span class="o_ordreNom">${NOM_UNITE[u + 1]}</span><button type="button" class="o_ordreMonter" title="Monter" aria-label="Monter ${NOM_UNITE[u + 1]}"${k ? "" : " disabled"}>▲</button><button type="button" class="o_ordreDescendre" title="Descendre" aria-label="Descendre ${NOM_UNITE[u + 1]}"${k < dernier ? "" : " disabled"}>▼</button></li>`,
          )
          .join("")}</ol>`;
      }
      case "color":
        champ = `<input id="${this._id}" type="text" value="${this._valeur}" size="7"/><input id="${this._id}Picker" class="o_inputColor" type="color" value="${this._valeur}"/>`;
        break;
      case "number":
        // valeurPossible facultatif : { max, unite }, champ borné de 0 à max
        champ = `<input id="${this._id}" value="${this._valeur}" size="7"/>${this._valeurPossible.unite || ""}`;
        break;
      case "input":
        champ = `<input id="${this._id}" type="text" value="${this._valeur}"/>`;
        break;
      case "checkbox":
        champ = `<input id="${this._id}" type="checkbox" ${this._valeur ? "checked" : ""}/>`;
        break;
      case "slider":
        // valeurPossible = { min, max, step, unite } ; la valeur est aussi
        // saisissable au clavier, dans un champ synchronisé avec le curseur
        return `<div id="${this._id}Groupe" class="o_ligneParam"><label for="${this._id}Valeur">${libelle}</label><input id="${this._id}Valeur" class="o_sliderValeur" type="text" value="${this._valeur}"/>${this._valeurPossible.unite || ""}<div id="${this._id}" class="slider o_sliderParam"></div>${suite}</div>`;
      case "select":
        champ = `<select id="${this._id}">${this._valeurPossible.map((item, index) => `<option value="${index}" ${index == this._valeur ? "selected" : ""}>${item}</option>`).join("")}</select>`;
        break;
      default:
        champ = "";
    }
    return `<div class="o_ligneParam"><label for="${this._id}">${libelle}</label>${champ}${suite}</div>`;
  }
  /**
   *
   */
  ajouterEvent() {
    switch (this._type) {
      case "ordre":
        $("#" + this._id).on("click", "button", (e) => {
          let $liste = $("#" + this._id),
            $li = $(e.currentTarget).closest("li");
          if ($(e.currentTarget).hasClass("o_ordreMonter")) $li.prev().before($li);
          else $li.next().after($li);
          let $items = $liste.children("li");
          $items.each((k, li) => {
            $(li)
              .find(".o_ordreMonter")
              .prop("disabled", k == 0);
            $(li)
              .find(".o_ordreDescendre")
              .prop("disabled", k == $items.length - 1);
          });
          this._valeur = $items.map((k, li) => Number(li.dataset.unite)).get();
          // le bouton déplacé garde le focus au clavier
          $(e.currentTarget).trigger("focus");
          this.sauvegarde();
        });
        break;
      case "number": {
        let max = this._valeurPossible.max,
          borne = typeof max == "number";
        $("#" + this._id).spinner({
          min: 0,
          ...(borne ? { max: max } : {}),
          classes: { "ui-spinner": "o_number ui-corner-all" },
        });
        $("#" + this._id).on("spinchange spinstop", (e) => {
          let champ = $(e.currentTarget),
            v = champ.spinner("value") ?? 0;
          // une saisie hors bornes est réécrite : le « change » qui suit l'enregistre
          if (borne && v !== Parametre.borner(v, max))
            return void champ.spinner("value", Parametre.borner(v, max));
          this._valeur = v;
          this.sauvegarde();
        });
        break;
      }
      case "color":
        $("#" + this._id).on("input", (e) => {
          this._valeur = e.currentTarget.value.padEnd(7, "0");
          $("#" + this._id + "Picker").val(this._valeur);
          this.sauvegarde();
        });
        $("#" + this._id + "Picker").on("change", (e) => {
          this._valeur = e.currentTarget.value;
          $("#" + this._id).val(this._valeur);
          this.sauvegarde();
        });
        break;
      case "checkbox":
        $("#" + this._id).on("change", (e) => {
          this._valeur = e.currentTarget.checked;
          this.sauvegarde();
        });
        break;
      case "slider": {
        let min = this._valeurPossible.min,
          max = this._valeurPossible.max,
          pas = this._valeurPossible.step || 1,
          // pas décimal (0,1…) : curseur et champ au pas, valeurs arrondies au pas
          decimales = pas < 1 ? Math.ceil(-Math.log10(pas)) : 0,
          lireNombre = (v) => {
            let n = decimales ? parseFloat(String(v).replace(",", ".")) : parseInt(v);
            if (isNaN(n)) n = min;
            n = Math.min(max, Math.max(min, n));
            return decimales ? Number((Math.round(n / pas) * pas).toFixed(decimales)) : n;
          },
          champ = $("#" + this._id + "Valeur"),
          enregistrer = (v) => {
            this._valeur = v;
            champ.spinner("value", v);
            this.sauvegarde();
          };
        // Pas entier : le pas jQuery UI reste à 1 (avec un pas de `pas`, une
        // valeur fine posée depuis le champ serait arrondie) ; le glissement à
        // la souris est filtré sur les multiples de `pas` pour garder un curseur
        // rapide, le clavier sur la poignée garde la précision.
        $("#" + this._id).slider({
          min: min,
          max: max,
          step: decimales ? pas : 1,
          value: lireNombre(this._valeur),
          slide: (e, ui) => {
            if (
              !decimales &&
              (ui.value - min) % pas &&
              !(e.originalEvent && e.originalEvent.type == "keydown")
            )
              return false;
            champ.spinner("value", ui.value);
          },
          // seulement sur action de l'utilisateur : une valeur posée depuis le
          // champ est enregistrée par le champ
          change: (e, ui) => {
            if (e.originalEvent) enregistrer(ui.value);
          },
        });
        champ.spinner({ min: min, max: max, step: decimales ? pas : 1 });
        champ.on("spinstop change", () => {
          let v = lireNombre(champ.val());
          $("#" + this._id).slider("value", v);
          enregistrer(v);
        });
        break;
      }
      default:
        $("#" + this._id).on("input", (e) => {
          this._valeur = e.currentTarget.value;
          this.sauvegarde();
        });
        break;
    }
    return this;
  }
}

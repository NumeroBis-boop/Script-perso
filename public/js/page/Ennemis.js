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

// colonnes de la vue, dans l'ordre d'affichage ; montrées selon leur case de
// Préférences → Guerre (défauts dans AFFICHAGES_REGLABLES). Pseudo, et Alliance
// en vue regroupée, sont toujours montrées.
const ENNEMIS_COLONNES = [
  { cle: "guerreEnnemisRang", titre: "Rang" },
  { cle: "guerreEnnemisTdc", titre: "TdC actuel" },
  { cle: "guerreEnnemisDernier", titre: "Date dernier<br/>mouvement" },
  { cle: "guerreEnnemisTotal", titre: "Variation<br/>totale de TdC" },
  { cle: "guerreEnnemisProchain", titre: "Date du prochain<br/>mouvement" },
  { cle: "guerreEnnemisVariation", titre: "Prochaine<br/>variation de TdC" },
  { cle: "guerreEnnemisFinal", titre: "TdC final" },
  { cle: "guerreEnnemisTrajet", titre: "Temps de<br/>trajet" },
  { cle: "guerreEnnemisRetour", titre: "Retour" },
];
// vue choisie, dans le localStorage du jeu (propre au serveur)
const CLE_VUE_ENNEMIS = "fzzz_ennemisVue";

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
   * @return {Promise<{sansTags: Boolean, alliances: Array}>}
   */
  static donnees(ouverture = Horloge.clic()) {
    let tags = Ennemis.tags();
    if (!tags.length) return Promise.resolve({ sansTags: true, alliances: [] });
    return Promise.all([
      PartageChasses.charger().catch(() => ({ chasses: {}, floods: [] })),
      PartageChasses.tdcMembres().catch(() => ({})),
      ...tags.map((tag) =>
        Ennemis.lireClassement(tag).then(
          (membres) => ({ tag, membres }),
          () => ({ tag, membres: null }),
        ),
      ),
    ]).then(([d, tdcNous, ...classements]) => {
      // TdC ennemis lus à l'instant dans leurs classements ; ils font foi sur
      // ceux de nos membres (lanceurs), d'où tdcConnus(nos membres, ennemis)
      let tdcEnnemis = {};
      classements.forEach((c) =>
        (c.membres || []).forEach((m) => {
          tdcEnnemis[m.pseudo] = m.tdc;
        }),
      );
      let sim = PartageChasses.simuler(d, PartageChasses.tdcConnus(tdcNous, tdcEnnemis));
      return {
        sansTags: false,
        alliances: classements.map((c) => ({
          tag: c.tag,
          lisible: !!c.membres,
          membres: (c.membres || []).map((m) => ({ ...m, ...Ennemis.colonnes(sim, m, ouverture) })),
        })),
      };
    });
  }
  /**
   * Colonnes montrées : Pseudo (toujours), puis celles de ENNEMIS_COLONNES dont
   * la case de Préférences → Guerre est cochée, dans l'ordre.
   *
   * @static
   * @method colonnesMontrees
   * @return {Array<{cle: String, titre: String}>}
   */
  static colonnesMontrees() {
    return ENNEMIS_COLONNES.filter((c) => Utils.affichage(c.cle));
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
      case "guerreEnnemisRang":
        return String(m.rang || "");
      case "guerreEnnemisTdc":
        return numeral(m.tdc).format();
      case "guerreEnnemisDernier":
        return date(m.dernier);
      case "guerreEnnemisTotal":
        return m.aMouvement ? Ennemis._signe(m.total) : "<span class='o_allVide'>—</span>";
      case "guerreEnnemisProchain":
        return date(m.prochain);
      case "guerreEnnemisVariation":
        return m.prochain ? Ennemis._signe(m.prochaine) : "<span class='o_allVide'>—</span>";
      case "guerreEnnemisFinal":
        return numeral(m.final).format();
      case "guerreEnnemisTrajet":
        return m.trajet != null ? Utils.intToTime(m.trajet) : "<span class='o_allVide'>N/C</span>";
      case "guerreEnnemisRetour":
        return m.retour ? m.retour.format("D MMM à HH[h]mm") : "<span class='o_allVide'>N/C</span>";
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
        "<th class='o_ennemisGauche'>Pseudo</th>" +
        (avecAlliance ? "<th class='o_ennemisGauche'>Alliance</th>" : "") +
        colonnes.map((c) => `<th>${c.titre}</th>`).join(""),
      lignes = membres
        .map(
          (m) =>
            "<tr>" +
            `<td class='o_ennemisPseudo'><a href='Membre.php?Pseudo=${encodeURIComponent(m.pseudo)}'>${Utils.echapper(m.pseudo)}</a></td>` +
            (avecAlliance ? `<td class='o_ennemisGauche'>${Utils.echapper(m.tag)}</td>` : "") +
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
      vue = Ennemis.vue(),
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
    return barre + `<div class='o_ennemisTables'>${corps}</div>`;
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
    $conteneur.find(".o_ennemisVue").on("click", (e) => {
      localStorage.setItem(CLE_VUE_ENNEMIS, $(e.currentTarget).data("vue"));
      Ennemis._brancherVues($conteneur, data);
    });
  }
}

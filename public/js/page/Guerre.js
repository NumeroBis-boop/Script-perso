// Section « Guerre » du menu Alliance (étape 1 : juste les entrées et leurs
// vues, en construction ; le contenu de chaque page viendra ensuite). Les
// entrées sont injectées dans le menu du jeu comme « Carte » et « Stats
// membres », et chaque page est une vue de alliance.php?Membres (un #hash),
// montrée au clic sans recharger. Une dernière entrée, « Site de guerre »,
// ouvre dans un nouvel onglet l'outil de synchronisation dont l'adresse est
// dans les réglages de l'alliance (ligne « Site de guerre » ; aucune adresse
// dans le code, demande du mainteneur) ; absente sans cette ligne.
// Rien n'est lu ni envoyé ici (règles s5).

/**
 * Pages de la section « Guerre ». `icone` réutilise une classe d'icône du jeu,
 * le temps de l'étape 1 (à affiner). Les titres sont repris à l'identique dans
 * l'onglet « Guerre » des Préférences (Parametres.js).
 */
const PAGES_GUERRE = [
  { cle: "Ennemis", hash: "#guerreEnnemis", titre: "Ennemis", icone: "boutonEnnemies" },
  { cle: "Synchro", hash: "#guerreSynchro", titre: "Synchro dispo", icone: "boutonCarte" },
  { cle: "Armees", hash: "#guerreArmees", titre: "Armées connues", icone: "boutonArmee" },
  { cle: "Stats", hash: "#guerreStats", titre: "Stats de guerre", icone: "boutonStatJoueur" },
  {
    cle: "Simulateur",
    hash: "#guerreSimulateur",
    titre: "Simulateur combat",
    icone: "boutonSimulateurFlood",
  },
  { cle: "Consignes", hash: "#guerreConsignes", titre: "Consignes", icone: "boutonMessagerie" },
];

/**
 * Menu « Guerre » de l'alliance et ses vues (en construction).
 *
 * @class PageGuerre
 */
class PageGuerre {
  /**
   * Adresse du site de guerre, lue dans les réglages de l'alliance (dernière
   * lecture gardée, sans requête), ou "" si la ligne « Site de guerre » manque.
   *
   * @static
   * @method siteGuerre
   * @return {String}
   */
  static siteGuerre() {
    let g = typeof ReglagesAlliance != "undefined" && ReglagesAlliance.garde();
    return (g && g.reglages && g.reglages.siteGuerre) || "";
  }
  /**
   * La section « Guerre » n'est montrée qu'aux testeurs (liste « ===== TESTEUR
   * ===== » des réglages) tant qu'elle est en construction, et jamais avec
   * « Sans config alliance ». Gate des deux entrées (menu et vues).
   *
   * @static
   * @method actif
   * @return {Boolean}
   */
  static actif() {
    return !Utils.sansConfigAlliance() && Utils.estTesteur();
  }
  /**
   * Séparateur « Guerre » pleine largeur puis les entrées, ajoutés à la fin du
   * menu Alliance (après les entrées du jeu), pour garder le menu tel quel.
   * Réservé aux testeurs tant que la section est en construction
   * (PageGuerre.actif). L'entrée « Site de guerre » n'est ajoutée que si son
   * adresse est réglée.
   *
   * @static
   * @method ajouterMenu
   */
  static ajouterMenu() {
    let $menu = $("#menuAlliance");
    if (!$menu.length || $("#o_ongletGuerreEnnemis").length || !PageGuerre.actif()) return;
    let entrees = PAGES_GUERRE.map(
      (p) =>
        `<li><a id='o_ongletGuerre${p.cle}' class='o_ongletGuerre ${p.icone}' href='alliance.php?Membres${p.hash}'><span></span>${p.titre}</a></li>`,
    ).join("");
    // lien externe vers le site de guerre (adresse des réglages) : nouvel
    // onglet, pas une vue interne ; rien sans adresse réglée
    let url = PageGuerre.siteGuerre();
    let site = url
      ? `<li><a id='o_ongletGuerreSite' class='o_ongletGuerre boutonEnnemies' href='${url}' target='_blank' rel='noopener'><span></span>Site de guerre</a></li>`
      : "";
    // Après la dernière entrée du jeu (les li du menu sont en float:left, 3
    // colonnes) : un séparateur pleine largeur (float:none, clear:both) qui porte
    // les deux barres et le titre rouge « Guerre », puis les vues en float comme
    // les autres entrées. Injecter au milieu cassait la grille de floats.
    $menu.append(`<li class='o_menuGuerreTitre'>Guerre</li>${entrees}${site}`);
  }
  /**
   * Sur la page Membres : au clic d'une entrée ou à l'arrivée par son #hash
   * (aussi tapé sur la page déjà ouverte), montre la vue sans recharger.
   *
   * @static
   * @method installer
   */
  static installer() {
    if (!$("#alliance").length || !PageGuerre.actif()) return;
    PAGES_GUERRE.forEach((p) =>
      $("#o_ongletGuerre" + p.cle).on("click", (e) => {
        e.preventDefault();
        PageGuerre.afficher(p.cle);
      }),
    );
    let surHash = () => {
      let p = PAGES_GUERRE.find((p) => location.hash == p.hash);
      if (p) PageGuerre.afficher(p.cle);
    };
    window.addEventListener("hashchange", surHash);
    surHash();
  }
  /**
   * Cache le contenu du jeu (et les autres vues) et montre l'encart de la page
   * demandée. « Ennemis » a son contenu (Ennemis.afficher) ; les autres pages
   * sont en construction.
   *
   * @static
   * @method afficher
   * @param {String} cle clé de PAGES_GUERRE
   */
  static afficher(cle) {
    let p = PAGES_GUERRE.find((x) => x.cle == cle);
    if (!p) return;
    if (!$("#o_guerre").length) $("#alliance").after("<div id='o_guerre'></div>");
    $("#alliance, #o_statsMembres, #o_carteAlliance").hide();
    let $g = $("#o_guerre").html(`<h2 class='o_guerreTitre'>${p.titre}</h2>`).show();
    if (cle == "Ennemis" && typeof Ennemis != "undefined") {
      $g.append("<div id='o_guerreContenu'></div>");
      Ennemis.afficher($("#o_guerreContenu"));
    } else {
      $g.append("<p class='o_guerreEnConstruction'>Cette page arrivera bientôt.</p>");
    }
  }
}

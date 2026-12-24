// @ts-check
/*
 * bootstrap.js
 *
 * Mini-script chargé au plus tôt (`run_at: document_start`) pour poser des
 * classes CSS sur <html> avant que le navigateur ne parse le body. Permet à
 * outiiil.css d'appliquer des règles d'affichage conditionnelles (lignes des
 * évolutions en cours de Construction et du Laboratoire cachées, par exemple)
 * sans flash.
 *
 * Il empêche aussi qu'actualiser une page de réponse renvoie le formulaire
 * qui l'a produite (convoi, attaque envoyés deux fois) ou refasse l'action
 * du lien qui l'a ouverte (construction, déplacement de troupes).
 *
 * Aucune dépendance, aucun accès jQuery — le DOM est encore vide à cet instant.
 **********************************************************************/

(function () {
  // Injection inline du CSS de masquage : le manifest content_scripts.css
  // suit le run_at du script (idle par défaut), Chrome est assez rapide pour
  // que le natif ne flashe pas mais Firefox laisse passer un coup d'œil.
  // L'injection inline depuis ce script document_start garantit que la
  // règle est posée avant le parse du body, sur les deux navigateurs.
  let style = document.createElement("style");
  style.textContent = `
    .toolzzz-mode-evolution #centre > strong,
    .toolzzz-mode-evolution #centre > br,
    .toolzzz-mode-evolution #centre > small,
    /* Page de confirmation d'annulation : hide aussi le <p> warning + le
     * <a>Je confirme</a> natif (C+ uniquement, où il est sibling direct)
     * + notre <a class='o_retourAnnuler'>Retour</a> (idem). Sinon ils
     * clignotent à leur position d'origine avant que tableauEvolution
     * les déplace sous le tableau récap. */
    .toolzzz-mode-evolution #centre > p:has(strong),
    .toolzzz-mode-evolution #centre > a[href*='confAnnuler'],
    .toolzzz-mode-evolution #centre > a.o_retourAnnuler {
      display: none !important;
    }
  `;
  (document.head || document.documentElement).appendChild(style);

  // Préférences → Pages : page où l'extension est désactivée, telle que le jeu
  // l'affiche ; classes posées avant l'affichage, lues par outiiil.css (règles
  // qui touchent le jeu) et content.js (modules des pages). Page de PAGES_EXTENSION
  // de chaque adresse modifiée par l'extension ; 3e élément : l'expression lit
  // aussi les paramètres de l'adresse (alliance.php sert le chat, le forum et la
  // page Membres)
  /** @type {Array<[RegExp, String, Boolean?]>} */
  const ONGLET_PAGE = [
    [/^\/(construction|laboratoire)\.php$/i, "Laboratoire"],
    [/^\/ressources\.php$/i, "Ressources"],
    [/^\/armee\.php$/i, "Armee"],
    [/^\/ennemie\.php$/i, "Attaque"],
    [/^\/simulateur\.php$/i, "Simulateur"],
    [/^\/messagerie\.php$/i, "Messagerie"],
    [/^\/commerce\.php$/i, "Convois"],
    [/^\/membre\.php$/i, "Membre"],
    [/^\/alliance\.php\?Membres/i, "Membre", true],
    [/^\/reine\.php$/i, "Reine"],
    [/^\/classementalliance\.php$/i, "Classement"],
    [/^\/(alliance|chat)\.php$/i, "Chat", true],
    [/^\/alliance\.php\?forum_menu/i, "Forum", true],
    [/^\/compte\.php$/i, "Compte"],
  ];
  let lire = (cle) => {
      try {
        return localStorage.getItem(cle) == "1";
      } catch (e) {
        return false;
      }
    },
    origine = (onglet) => lire("fzzz_origine_" + onglet),
    // « Désactiver l'extension » (boîte Extension OUAF) : toute la page comme le jeu
    desactivee = lire("fzzz_desactivee"),
    // un joueur de ce navigateur est dans la liste « Joueurs à désactiver » de son
    // alliance (ReglagesAlliance) : page du jeu telle quelle ; content.js, qui
    // connaît le pseudo, rend la page à l'extension pour un autre joueur
    listee = (() => {
      try {
        let d = JSON.parse(localStorage.getItem("fzzz_desactivationAlliance") || "null");
        return !!d && typeof d == "object" && Object.keys(d).length > 0;
      } catch (e) {
        return false;
      }
    })(),
    // sans le jeton « jt » que le jeu ajoute à l'adresse, comme Utils.requete
    requete = (() => {
      let p = location.search
        .replace(/^\?/, "")
        .split("&")
        .filter((x) => x && !/^jt=/i.test(x));
      return p.length ? "?" + p.join("&") : "";
    })(),
    ongletPage = ONGLET_PAGE.find(([re, , avecRequete]) =>
      re.test(avecRequete ? location.pathname + requete : location.pathname),
    ),
    origineGenerale = desactivee || origine("General"),
    originePage = desactivee || (!!ongletPage && origine(ongletPage[1]));
  document.documentElement.classList.toggle("o_desactivee", desactivee);
  document.documentElement.classList.toggle("o_origineGenerale", origineGenerale || listee);
  document.documentElement.classList.toggle("o_originePage", originePage || listee);
  if (listee)
    document.documentElement.dataset.oSansListe = [
      origineGenerale ? "o_origineGenerale" : "",
      originePage ? "o_originePage" : "",
    ].join(" ");
  // case décochée dans les Préférences : la règle CSS de cet affichage tombe
  // avant le rendu (classe o_sans_<clé> sur <html>) ; décochées tant que le
  // joueur ne les a pas cochées, comme dans AFFICHAGES_REGLABLES
  const DECOCHES_PAR_DEFAUT = ["messagerieCompacte", "messagerieNonLus"];
  let coupe = (cle) => {
    try {
      let v = localStorage.getItem("fzzz_affichage_" + cle);
      return v == null ? DECOCHES_PAR_DEFAUT.includes(cle) : v == "0";
    } catch (e) {
      return DECOCHES_PAR_DEFAUT.includes(cle);
    }
  };
  ["styleFormulaires", "laboBordures", "messagerieCompacte", "messagerieNonLus"].forEach((cle) =>
    document.documentElement.classList.toggle("o_sans_" + cle, coupe(cle)),
  );
  let appliquer = () => {
    if (originePage || listee) return;
    // construction.php / laboratoire.php : on cache les `<strong>` (évolutions
    // en cours) avant le parse du body, pour éviter le flash entre le rendu
    // natif et notre tableau récap (cf. Utils.tableauEvolution).
    let evolutionPage =
      location.pathname === "/construction.php" || location.pathname === "/laboratoire.php";
    document.documentElement.classList.toggle(
      "toolzzz-mode-evolution",
      evolutionPage && !coupe("evolutionEnCours"),
    );
  };
  appliquer();
  window.addEventListener("hashchange", appliquer);

  // Fzzz : une page affichée en réponse à un formulaire (convoi, attaque,
  // ponte…) ne doit pas renvoyer ce formulaire si on l'actualise : un second
  // convoi ou une seconde attaque partirait. Remplacer l'entrée d'historique
  // par la même adresse lui fait oublier les données envoyées ; actualiser
  // recharge alors simplement la page.
  let remplacerAdresse = (adresse) => {
    try {
      history.replaceState(history.state, "", adresse);
    } catch (e) {
      /* historique inaccessible : comportement du navigateur inchangé */
    }
  };
  if (desactivee || listee) return;
  remplacerAdresse(location.href);
  // Les liens d'action du jeu (construire, rechercher, déplacer des troupes,
  // annuler un convoi) portent le jeton t : les recharger referait l'action.
  // L'entrée garde la page sans paramètres, une fois les scripts du jeu passés
  // (ils peuvent lire l'adresse pendant le chargement).
  if (!/[?&]t=/.test(location.search)) return;
  let sansAction = () => remplacerAdresse(location.pathname + location.hash);
  if (document.readyState == "loading") document.addEventListener("DOMContentLoaded", sansAction);
  else sansAction();
})();

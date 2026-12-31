/**
 * Tutoriel : parcours guidés des outils de l'extension, un de base et un par
 * rôle (demande du mainteneur, 05/12/2026). Il montre et explique : aucun clic
 * ni envoi au jeu à la place du joueur, aucune requête (règles s5) ; au plus,
 * au clic du joueur, il remplit le formulaire de convoi comme un montant du
 * Récapitulatif. Une étape d'une autre page s'ouvre au clic sur « Suivant ».
 */
const CLE_TUTORIEL = "fzzz_tutoriel";
/**
 * Lignes de rôles des réglages de l'alliance : le tutoriel n'est ouvert qu'à
 * leurs joueurs (demande du mainteneur, 06/12/2026).
 */
const LIGNES_ROLES_TUTORIEL = ["chasseurs", "greniers", "passeurs"];
/**
 * Tutos de mise à jour (demande du mainteneur, 23/12/2026) : les parcours de
 * TUTORIELS qui ont une `version` se lancent seuls, pour tout joueur, une fois,
 * à la première page après la mise à jour, l'un après l'autre ; ils restent
 * ensuite dans Préférences → Général. `obligatoire` : ni « Quitter » ni Échap,
 * une croix à toucher CLICS_CROIX_OBLIGATOIRE fois, qui arrête aussi les tutos
 * de mise à jour restants.
 */
const CLICS_CROIX_OBLIGATOIRE = 5;
/** Lien de l'extension (script utilisateur), à donner pour l'installer ou la mettre à jour. */
const LIEN_EXTENSION =
  "https://raw.githubusercontent.com/NumeroBis-boop/Script-perso/main/fzzz.user.js";
/** Attente d'un élément affiché après des lectures (Récapitulatif, Multi-flood…). */
const SONDES_CIBLE_TUTORIEL = 32;
const MS_SONDE_CIBLE_TUTORIEL = 250;
/** Recherche continuée, plus lente, d'un élément toujours absent après l'attente. */
const MS_SONDE_LENTE_TUTORIEL = 1000;
/** Mise en page téléphone du jeu (41em) : la bulle devient un panneau pleine largeur. */
const LARGEUR_PANNEAU_TUTORIEL = 656;
/** Écart entre l'élément montré et son cadre, en px. */
const MARGE_CADRE_TUTORIEL = 4;
/** Message « ✓ … » montré avant de passer seul à l'étape suivante. */
const MS_BRAVO_TUTORIEL = 1200;

const PAGES_TUTORIEL = {
  convois: {
    nom: "Convois",
    adresse: "/commerce.php",
    groupe: "Convois",
    est: (l) => /^\/commerce\.php$/i.test(l.pathname),
  },
  membres: {
    nom: "Membres de l'alliance",
    adresse: "/alliance.php?Membres",
    groupe: "Membre",
    est: (l) =>
      /^\/alliance\.php$/i.test(l.pathname) && /^\?Membres/i.test(Utils.requete(l.search)),
  },
  multiflood: {
    nom: "Multi-flood opti",
    adresse: "/ennemie.php#multiflood",
    groupe: "Attaque",
    est: (l) =>
      /^\/ennemie\.php$/i.test(l.pathname) &&
      Utils.requete(l.search) == "" &&
      l.hash == "#multiflood",
  },
  construction: {
    nom: "Construction",
    adresse: "/construction.php",
    groupe: "Laboratoire",
    est: (l) => /^\/construction\.php$/i.test(l.pathname),
  },
  ressources: {
    nom: "Ressources",
    adresse: "/Ressources.php",
    groupe: "Ressources",
    est: (l) => /^\/ressources\.php$/i.test(l.pathname),
  },
  ennemis: {
    nom: "Ennemies",
    adresse: "/ennemie.php",
    groupe: "Attaque",
    est: (l) =>
      /^\/ennemie\.php$/i.test(l.pathname) &&
      Utils.requete(l.search) == "" &&
      l.hash != "#multiflood",
  },
  stats: {
    nom: "Stats membres",
    adresse: "/alliance.php?Membres#statsMembres",
    groupe: "Membre",
    est: (l) =>
      /^\/alliance\.php$/i.test(l.pathname) &&
      /^\?Membres/i.test(Utils.requete(l.search)) &&
      l.hash == "#statsMembres",
  },
  // sans adresse fixe : on y arrive par l'icône Attaquer d'un ennemi, depuis
  // l'étape de la page `depuis` (Tutoriel._entree) ; « Suivant » de cette
  // étape passe ses étapes
  attaque: {
    nom: "d'attaque",
    adresse: "/ennemie.php",
    groupe: "Attaque",
    depuis: "ennemis",
    est: (l) => Utils.pageAttaque(l),
  },
};

/** Étape des tutos de mise à jour : le joueur ouvre lui-même les Préférences. */
const ETAPE_OUVRIR_PREFERENCES = {
  titre: "Ouvre les Préférences",
  cible: "#o_itemParametre",
  proche: ".o_toolbarOutil",
  telephone: true,
  texte: "Touche <b>Préférences</b>, dans la boîte Extension OUAF, à gauche de la page.",
  fait: () => $("#o_boiteParametre").is(":visible"),
  bravo: "Préférences ouvertes.",
};
const PREFERENCES_FERMEES = "Ouvre d'abord les Préférences, dans la boîte Extension OUAF.";

/**
 * Parcours. Une étape : `titre`, `texte` (HTML, ou fonction qui le rend), et
 * au besoin `page` (clé de PAGES_TUTORIEL ; sans : la page où l'on est),
 * `groupe` (groupe de Préférences → Pages dont l'étape dépend en plus de sa
 * page), `cible` (sélecteurs essayés dans l'ordre, le premier élément visible
 * est encadré), `proche` (encadrer son ancêtre le plus proche), `prefs` (onglet
 * des Préférences à ouvrir), `absent` (texte, ou fonction, quand l'élément
 * n'est pas affiché), `telephone` (élément de la colonne de gauche, cachée par
 * le jeu sur téléphone), `parcours` (boutons vers d'autres parcours), `si`
 * (fonction rendant un booléen ou sa promesse : faux, l'étape est passée ;
 * aussi appelée avant d'ouvrir sa page, d'où elle doit répondre vrai quand
 * elle ne peut pas savoir), `fait` (fonction (cible, départ) : vraie une fois
 * l'action montrée faite par le joueur, l'étape suivante vient alors seule,
 * après `bravo` ; `depart` (fonction (cible)) donne l'état de départ), `clic`
 * (sélecteur : le clic du joueur dessus, qui peut changer de page, garde
 * l'étape suivante), `sinon` (étape de remplacement quand la cible n'apparaît
 * pas, ou dès que `sinonSi` est vraie) et `action` (fonction rendant
 * {libelle, faire} ou null : un bouton de la bulle). Un texte tient en 25 mots
 * au plus (tests/tutoriel.test.ts).
 */
const TUTORIELS = {
  base: {
    titre: "Les bases",
    etapes: [
      {
        titre: "Ta version",
        cible: [".o_majDisponible", ".o_versionExtension"],
        telephone: true,
        texte:
          "Ta version est en haut de la boîte Extension OUAF. En vert, à jour ; en rouge, touche le lien <b>mettre à jour</b> qui apparaît dessous.",
      },
      {
        titre: "Les Préférences",
        cible: "#o_itemParametre",
        proche: ".o_toolbarOutil",
        telephone: true,
        texte:
          "Touche <b>Préférences</b>, dans la boîte Extension OUAF : tous les réglages de l'extension sont là.",
        fait: () => $("#o_boiteParametre").is(":visible"),
        bravo: "Préférences ouvertes.",
      },
      {
        titre: "Ton rôle",
        prefs: "General",
        cible: "#role",
        proche: ".o_sectionParam",
        texte: () =>
          Tutoriel.parcoursRole()
            ? "Ton rôle dans l'alliance décide de ton parcours du tutoriel. Change-le ici si besoin."
            : "Choisis ton rôle dans l'alliance : il décide de ton parcours du tutoriel.",
        // déjà choisi : l'étape le montre, elle passe seule s'il change
        depart: () => Tutoriel.parcoursRole(),
        fait: (cible, avant) => !!Tutoriel.parcoursRole() && Tutoriel.parcoursRole() != avant,
        bravo: "Rôle choisi.",
      },
      {
        titre: "Autre moyen de mettre à jour",
        prefs: "General",
        cible: "#o_majFzzz",
        proche: ".o_sectionParam",
        texte:
          "Ou touche <b>Mettre à jour l'extension</b>, ici : ton gestionnaire de scripts propose la nouvelle version. Accepte-la, puis recharge la page.",
      },
      {
        titre: "Ton mot de passe du site de suivi",
        si: () =>
          Tutoriel.siteConvois() &&
          Promise.all([OuafSuivi.siteAccepte(), OuafSuivi.codeEnregistre()]).then(
            ([accepte, code]) => !accepte || !code,
          ),
        prefs: "Convois",
        cible: "#o_ouafCode",
        proche: ".o_sectionParam",
        texte:
          "Touche <b>Accepter ce site</b> s'il est proposé. Tape ton mot de passe du site de suivi des convois, puis touche <b>Enregistrer</b>.",
        fait: () =>
          $("#o_siteConvoisEtat .green").length > 0 && $("#o_ouafCodeEtat .green").length > 0,
        bravo: "Mot de passe enregistré.",
      },
      {
        titre: "Tes antisondes",
        prefs: "Armee",
        cible: "#uniteAntisondeTerrain",
        proche: ".o_sectionParam",
        texte:
          "Choisis tes antisondes, gardées au replacement de l'armée et au flood. Par défaut : 1 en terrain, 50 en dôme, première unité disponible.",
      },
      {
        titre: "Ta sonde",
        prefs: "Attaque",
        cible: "#sondeUnite",
        proche: ".o_sectionParam",
        texte:
          "Choisis ta sonde, envoyée par le bouton <b>Sonder</b> de la page d'attaque. Par défaut : 100 unités, la première disponible.",
      },
      {
        titre: "Le TdC à l'impact",
        prefs: "Attaque",
        cible: "#floodImpactAuto",
        proche: ".o_ligneParam",
        texte:
          "Coché par défaut : à l'ouverture d'une page d'attaque, le Lanceur de Flood prend les TdC à l'arrivée du flood, chasses et floods partagés compris.",
      },
      // page d'attaque d'un ennemi (demande du mainteneur, 06/12/2026) : montrée,
      // rien n'y est cliqué ni envoyé
      {
        titre: "Ouvre une attaque",
        page: "ennemis",
        cible: "#tabEnnemie a[href*='Attaquer=']",
        clic: "#tabEnnemie a[href*='Attaquer=']",
        absent:
          "Aucune icône Attaquer dans la liste : ouvre l'attaque d'un joueur depuis sa page, le tutoriel reprendra là.",
        texte:
          "Touche l'icône <b>Attaquer</b> d'un ennemi pour voir sa page d'attaque. Rien ne part sans ton clic sur un bouton d'envoi.",
      },
      {
        titre: "Où vont tes troupes",
        page: "attaque",
        cible: "#lieu",
        absent: () => Tutoriel.sansFormulaireAttaque(),
        texte:
          "La liste <b>Lieu</b> choisit où vont tes troupes : vert terrain de chasse, orange dôme, rouge loge. Un flood vise toujours le terrain.",
      },
      {
        titre: "Partager",
        page: "attaque",
        si: () => Utils.affichage("lancerPartager") && !Utils.sansConfigAlliance(),
        cible: "#o_lancerPartager",
        absent: () => Tutoriel.sansFormulaireAttaque(),
        texte:
          "<b>Lancer + partager</b> lance comme le bouton du jeu, puis note l'attaque dans le forum caché : les membres la comptent dans leurs TdC à l'impact.",
      },
      {
        titre: "Sonder",
        page: "attaque",
        si: () => Utils.affichage("sonder"),
        cible: "#o_sonder",
        absent: () => Tutoriel.sansFormulaireAttaque(),
        texte:
          "<b>Sonder</b> envoie aussitôt ta sonde (Préférences → Attaque ; par défaut 100 unités de la première disponible) vers le lieu de la liste. Son rapport révèle l'armée.",
      },
      {
        titre: "Synchroniser",
        page: "attaque",
        si: () => Utils.affichage("synchroniser"),
        cible: "#o_synchro",
        absent: () => Tutoriel.sansFormulaireAttaque(),
        texte:
          "<b>Synchroniser</b> affiche un compte à rebours : lancée à zéro, ton attaque arrive pile sur une minute pleine, pour se caler sur un mouvement partagé.",
      },
      {
        titre: "Toi seul lances",
        page: "attaque",
        si: () => Utils.affichage("synchroniser"),
        cible: "#o_synchro",
        absent: () => Tutoriel.sansFormulaireAttaque(),
        texte:
          "Règle du jeu : l'optimisation est permise, pas l'automatisation. L'extension ne clique ni n'envoie jamais seule ; le dernier clic est toujours le tien.",
      },
      {
        titre: "Le Lanceur de Flood",
        page: "attaque",
        si: () => Utils.affichage("lanceurFlood"),
        cible: "#o_prepaFlood",
        absent: () => Tutoriel.sansFormulaireAttaque(),
        texte:
          "Le <b>Lanceur de Flood</b> calcule tes attaques. Par défaut : méthode Dégressive, 3 attaques, la 1re à 20 % du TdC de la cible.",
      },
      {
        titre: "Règle ton lanceur",
        page: "attaque",
        si: () => Utils.affichage("lanceurFlood"),
        prefs: "Attaque",
        cible: "#methodeFlood",
        proche: ".o_sectionParam",
        texte:
          "Règle ici les valeurs par défaut du lanceur : méthode, nombre d'attaques, part de la 1re attaque. Elles restent modifiables à chaque flood.",
      },
      {
        titre: "TdC à l'impact dans le lanceur",
        page: "attaque",
        si: () => Utils.affichage("lanceurFlood") && Utils.affichage("floodImpact"),
        cible: "#o_simulationFlood td.o_floodImpact",
        absent: () => Tutoriel.sansFormulaireAttaque(),
        texte:
          "Coché par défaut : les TdC à l'impact vont seuls dans le lanceur. Décoché : touche <b>Calculer le TdC à l'impact</b>, puis chaque montant.",
      },
      // vue des floods et synthèse sur la ligne inventée de joueur_fictif
      {
        titre: "La vue des floods",
        page: "membres",
        si: () => Utils.affichageCoche("membresFloods") && !Utils.sansConfigAlliance(),
        fictif: true,
        cible: ".o_allVue[data-vue='floods']",
        texte:
          "Touche <b>Floods et chasses en cours</b> : le TdC à venir de chaque membre. Ses colonnes se règlent dans Préférences → Alliance.",
        fait: (cible) => $(cible).hasClass("o_allVueActive"),
        bravo: "Vue ouverte.",
      },
      {
        titre: "La synthèse d'un membre",
        page: "membres",
        si: () => Utils.affichageCoche("membresFloods") && !Utils.sansConfigAlliance(),
        fictif: true,
        cible: "#tabMembresAlliance tbody tr.o_allFictif",
        texte:
          "En haut du tableau, <b>joueur_fictif</b> est inventé. Survole ou touche sa ligne : son TdC après chaque chasse et flood, et l'heure de <b>Synchro</b>.",
        // pas de « fait » : l'étape suivante ouvre les Préférences par-dessus
        // l'info-bulle, seul « Suivant » y passe (demande du mainteneur, 06/12/2026)
      },
      {
        titre: "Les colonnes des floods",
        groupe: "Membre",
        si: () => Utils.affichageCoche("membresFloods") && !Utils.sansConfigAlliance(),
        prefs: "Alliance",
        cible: "input[data-affichage='membresFloodsRang']",
        proche: ".o_sectionParam",
        texte:
          "Choisis les colonnes de la vue <b>Floods et chasses en cours</b>, page Membres de l'alliance : dates, variations et TdC à venir de chaque membre.",
      },
      {
        titre: "Où agit l'extension",
        prefs: "Pages",
        cible: "input[data-page]",
        proche: ".o_sectionParam",
        texte:
          "Choisis les pages où l'extension agit : une page décochée reste telle que le jeu l'affiche, au prochain chargement.",
      },
      {
        titre: "Tout désactiver",
        cible: "#o_desactiverExtension",
        proche: ".o_desactiverExtension",
        telephone: true,
        // la case recharge la page sans extension, tutoriel compris : montrée, pas demandée
        texte:
          "Pour couper toute l'extension d'un coup : <b>Désactiver l'extension</b>. Chaque page redevient celle du jeu ; décoche pour la retrouver. Pas maintenant : le tutoriel s'arrêterait.",
      },
      {
        titre: "À toi de jouer",
        parcours: ["grenier", "passeur", "chasseur"],
        texte:
          "Suis maintenant le parcours de ton rôle. Ils restent tous dans <b>Préférences → Général → Tutoriel</b>.",
      },
    ],
  },
  grenier: {
    titre: "Grenier",
    etapes: [
      {
        titre: "Accepte le site de suivi",
        page: "convois",
        si: () => Tutoriel.siteConvois() && OuafSuivi.siteAccepte().then((a) => !a),
        cible: ".o_convoisSite .o_button",
        texte: "Touche <b>Accepter ce site</b> : rien n'y part sans ton accord.",
        fait: (cible) => !document.contains(cible),
        bravo: "Site accepté.",
      },
      {
        titre: "Ton mot de passe",
        page: "convois",
        si: () => Tutoriel.siteConvois() && OuafSuivi.codeEnregistre().then((c) => !c),
        prefs: "Convois",
        cible: "#o_ouafCode",
        proche: "p",
        texte:
          "Tape ton mot de passe du site de suivi, touche <b>Enregistrer</b>, puis recharge la page.",
      },
      {
        titre: "Crée ta liste",
        page: "convois",
        si: () => Tutoriel.siteConvois(),
        cible: ["#o_convoisMembresTous", "#o_convoisMembreAjouter"],
        proche: "td",
        texte: () => {
          let n = Tutoriel.suivis();
          return n
            ? `Tu suis ${numeral(n).format()} membre(s). Ajoute-en avec <b>+ Ajouter…</b>, ou passe à la suite.`
            : "Touche <b>+ Ajouter tous les membres</b>, ou <b>+ Ajouter un membre à suivre</b> pour un seul.";
        },
        depart: () => Tutoriel.suivis(),
        fait: (cible, n) => Tutoriel.suivis() > n,
        bravo: "Liste complétée.",
      },
      {
        titre: "Trie ta liste",
        page: "convois",
        si: () => Tutoriel.siteConvois(),
        cible: "th[data-tri='reste']",
        texte:
          "Touche le <b>⇅</b> de <b>Convoi à faire</b> : les plus gros convois passent en tête.",
        depart: () => Tutoriel.tri(),
        fait: (cible, t) => Tutoriel.tri() != t,
        bravo: "Liste triée.",
      },
      {
        titre: "Qui ne veut pas de convois",
        page: "convois",
        si: () => Tutoriel.siteConvois(),
        cible: ".o_convoisStatutTete",
        absent: "Colonne « Statut des stocks » décochée dans Préférences → Convois.",
        texte:
          "<b>⚠️ Plein ⚠️</b> : il ne veut pas de convois, ne lui envoie rien. <b>(+avance)</b> : il demande une avance.",
      },
      {
        titre: "Prépare ton convoi",
        page: "convois",
        si: () => Tutoriel.siteConvois(),
        cible: ".o_convoisMembreMontant",
        // liste lue sans montant à livrer : la variante ; site pas lu : on attend
        sinonSi: () =>
          Tutoriel.etatListe() == "lue" && !$(".o_convoisMembreMontant:visible").length,
        absent: () =>
          ({
            erreur: "Le site de suivi n'a pas répondu : pas de montant à toucher pour l'instant.",
            code: "Sans ton mot de passe du site de suivi (Préférences → Convois), ta liste n'a pas de montant.",
          })[Tutoriel.etatListe()] || "Ta liste se charge depuis le site de suivi…",
        texte: "Touche un montant de ta liste : le destinataire et les matériaux se remplissent.",
        depart: () => Tutoriel.formulaire(),
        fait: (cible, f) => Tutoriel.convoiPret(f),
        bravo: "Convoi prêt.",
        sinon: {
          cible: "#pseudo_convoi",
          proche: "form",
          texte: () => {
            let d = Tutoriel.destinataireEssai();
            return d
              ? `Personne n'attend de convoi de toi. Entraîne-toi : 1 matériau à <b>${Utils.echapper(d)}</b>.`
              : "Personne n'attend de convoi de toi pour l'instant : passe à la suite.";
          },
          action: () =>
            Tutoriel.destinataireEssai()
              ? { libelle: "Préparer l'avance d'essai", faire: () => Tutoriel.preparerEssai() }
              : null,
        },
      },
      {
        titre: "Lance le convoi",
        page: "convois",
        // formulaire vide (pas de convoi préparé) : rien à lancer
        si: () => Tutoriel.siteConvois() && Tutoriel.convoiPret(""),
        cible: "input[name='convoi']",
        proche: "form",
        texte: "Vérifie, puis touche <b>Lancer le convoi</b> : c'est toujours toi qui lances.",
        clic: "input[name='convoi']",
      },
      {
        titre: "Note-le sur le site",
        page: "convois",
        si: () => Tutoriel.siteConvois(),
        cible: ".o_ouafEnvoyer:visible:not(:disabled)",
        absent:
          "Aucun convoi à noter pour l'instant. Après « Lancer le convoi », le bouton 📤 Envoyer au suivi apparaît à côté de lui.",
        texte: "Touche <b>📤 Envoyer au suivi</b> à côté de ton convoi : il est noté sur le site.",
        fait: (cible) =>
          !$(cible).is(":visible") &&
          $(cible).closest(".o_ouafLigne").find(".o_ouafOui").is(":visible"),
        bravo: "Convoi noté sur le site.",
      },
      {
        titre: "Monter ton étable ?",
        page: "construction",
        cible: "#o_rentabiliteEtableLigne .o_spoilerBandeau",
        absent: "Le calcul s'affiche sous l'Étable à pucerons de cette page.",
        texte: "Touche ce bandeau : il dit si le niveau suivant d'Étable à pucerons vaut le coup.",
        fait: (cible) => $(cible).hasClass("o_ouvert"),
        bravo: "Calcul ouvert.",
      },
      {
        titre: "Le verdict",
        page: "construction",
        cible: "#o_rentabiliteEtableLigne .o_spoilerContenu table",
        absent: "Le calcul vient dans le bandeau ouvert, une fois tes ouvrières lues.",
        parcours: ["base", "passeur", "chasseur"],
        texte: () =>
          "En vert, <b>rentable</b> : monte-la. En rouge : les ouvrières qui te manquent pour qu'elle le soit." +
          (Tutoriel.siteConvois() ? " Pense aussi à <b>Vérifier</b>, page Convois." : ""),
      },
    ],
  },
  passeur: {
    titre: "Passeur",
    etapes: [
      {
        titre: "Les mouvements partagés",
        page: "membres",
        cible: ".o_allVue[data-vue='floods']",
        absent:
          "Vue absente : affichage « Floods et chasses en cours » décoché dans Préférences → Alliance, ou case « Sans config alliance » cochée.",
        texte:
          "Touche <b>Floods et chasses en cours</b> : les chasses et floods partagés de chaque membre.",
        fait: (cible) => $(cible).hasClass("o_allVueActive"),
        bravo: "Vue ouverte.",
      },
      // ligne inventée (AllianceFzzz.ajouterFictif) : une heure de synchro même
      // sans partage en cours (demande du mainteneur, 06/12/2026)
      {
        titre: "L'heure de synchro",
        page: "membres",
        fictif: true,
        cible: "#tabMembresAlliance tbody tr.o_allFictif",
        texte:
          "En haut du tableau, <b>joueur_fictif</b> est un membre inventé. Survole ou touche sa ligne : colonne <b>Synchro</b>, l'heure où lancer pour arriver juste après chaque mouvement.",
        fait: () =>
          $("#o_allInfobulle").is(":visible") && $("#o_allInfobulle").data("ligne") === "fictif",
        bravo: "Info-bulle ouverte.",
      },
      {
        titre: "Exemple de synchro",
        page: "membres",
        fictif: true,
        cible: "#tabMembresAlliance tbody tr.o_allFictif",
        texte: () => {
          let e = AllianceFzzz.exempleFictif();
          return `Sur la ligne de <b>joueur_fictif</b> : chasse « Arrivée à ${e.arrivee} », rapport à <b>${e.rapport}</b>. Trajet ${e.trajet} : Synchro <b>${e.synchro}</b>.`;
        },
      },
      {
        titre: "Lancer à la seconde",
        page: "membres",
        fictif: true,
        texte:
          "Sur la page d'attaque, touche <b>Synchroniser</b> dans la minute avant cette heure. À zéro, clique toi-même sur le bouton du jeu.",
      },
      {
        titre: "Gérer MF",
        page: "membres",
        groupe: "Attaque",
        cible: ".o_allMFGerer",
        texte: "Touche <b>Gérer MF</b> pour choisir les cibles de ton multi-flood.",
        fait: () => $(".o_allMFQuitter").is(":visible"),
        bravo: "Gestion MF ouverte.",
      },
      {
        titre: "Choisis tes cibles",
        page: "membres",
        groupe: "Attaque",
        cible: ".o_allMFChoix:not(:disabled)",
        texte: "Touche <b>Ajouter</b> sur une à cinq cibles. Les lignes pâles sont hors de portée.",
        fait: () => !$(".o_allMFValider").prop("disabled"),
        bravo: "Cible ajoutée.",
      },
      {
        titre: "Valide",
        page: "membres",
        groupe: "Attaque",
        cible: ".o_allMFValider",
        texte: "Touche <b>Valider la sélection</b> : le Multi-flood opti s'ouvre avec tes cibles.",
        clic: ".o_allMFValider",
      },
      {
        titre: "Tes attaques",
        page: "multiflood",
        cible: "#o_mfoResultats",
        absent: "Les attaques s'affichent ici une fois tes cibles lues.",
        parcours: ["base", "grenier", "chasseur"],
        texte:
          "Vérifie les attaques cochées. <b>Lancer + partager</b> les envoie toutes, après confirmation.",
      },
    ],
  },
  chasseur: {
    titre: "Chasseur",
    etapes: [
      {
        titre: "Pertes acceptées : 40 %",
        page: "ressources",
        si: () => !Tutoriel.chasseConseillee(),
        cible: "#o_chasseBudget",
        proche: "tr",
        absent: "Lanceur de chasses pas affiché : il se coche dans Préférences → Ressources.",
        texte:
          "Coche <b>Auto</b> partout, sauf pour les pertes acceptées : décoche leur Auto et mets <b>40</b>.",
        fait: () => Tutoriel.chasseConseillee(),
        bravo: "Réglage conseillé posé.",
      },
      {
        titre: "Ta simulation",
        page: "ressources",
        cible: "#o_simuChasse",
        absent: "La simulation s'affiche quand ton armée est lue.",
        texte: "Tes chasses prévues : terrain, unités, pertes et XP. Vérifie-les avant d'envoyer.",
      },
      {
        titre: "Lance la série",
        page: "ressources",
        cible: ["#o_chasseEnvoyerPartager", "#o_chasseEnvoyer"],
        proche: ".o_pile",
        texte: () =>
          Utils.sansConfigAlliance()
            ? "Quand tu es prêt, touche <b>Envoyer</b> et reste sur la page le temps du lancement."
            : "Quand tu es prêt, touche <b>Envoyer + partager</b> et reste sur la page : les passeurs verront tes chasses.",
        clic: "#o_chasseEnvoyerPartager, #o_chasseEnvoyer",
      },
      {
        titre: "Tes chasses en cours",
        page: "ressources",
        cible: "#o_syntheseChasses",
        absent: "Tes chasses s'affichent ici une fois lancées.",
        parcours: ["base", "grenier", "passeur"],
        texte: "Tes chasses en cours, par minute de retour.",
      },
    ],
  },
  // tutos de la mise à jour 1.195.0, obligatoires (demande du mainteneur, 23/12/2026)
  majMotDePasse: {
    titre: "Mot de passe du site de suivi",
    version: "1.195.0",
    obligatoire: true,
    etapes: [
      { ...ETAPE_OUVRIR_PREFERENCES, si: () => Tutoriel.siteConvois() },
      {
        titre: "Onglet Convois",
        si: () => Tutoriel.siteConvois(),
        cible: "a[href='#o_tabsParametreConvois']",
        absent: PREFERENCES_FERMEES,
        texte: "Touche l'onglet <b>Convois</b> des Préférences.",
        fait: () => $("#o_tabsParametreConvois").is(":visible"),
        bravo: "Onglet Convois ouvert.",
      },
      {
        titre: "Accepte le site",
        si: () => Tutoriel.siteConvois() && OuafSuivi.siteAccepte().then((ok) => !ok),
        prefs: "Convois",
        cible: "#o_siteConvoisAccepter",
        texte:
          "Touche <b>Accepter ce site</b> : c'est le site de suivi des convois de l'alliance, donné par ses réglages.",
        fait: () => $("#o_siteConvoisEtat .green").length > 0,
        bravo: "Site accepté.",
      },
      {
        titre: "Ton mot de passe",
        si: () => Tutoriel.siteConvois(),
        prefs: "Convois",
        cible: "#o_ouafCode",
        proche: ".o_reglage",
        texte:
          "Tape ton mot de passe du site de suivi, puis touche <b>Enregistrer</b>. Déjà enregistré ? Retape-le seulement s'il a changé.",
        // enregistré pendant l'étape : un mot de passe déjà là ne la fait pas passer seule
        fait: () =>
          Tutoriel.geste("input", "#o_ouafCode") &&
          Tutoriel.geste("click", "#o_ouafCodeEnregistrer") &&
          $("#o_ouafCodeEtat .green").length > 0,
        bravo: "Mot de passe enregistré.",
      },
      {
        titre: "À quoi il sert",
        si: () => Tutoriel.siteConvois(),
        prefs: "Convois",
        cible: ["#o_profilSiteEtat", "#o_ouafCodeEtat"],
        texte:
          "Avec lui, l'extension met à jour chaque jour ton profil du site : niveaux d'Étable à pucerons, de Champignonnière, et tes ouvrières.",
      },
    ],
  },
  majPartage: {
    titre: "Partage des stats membres",
    version: "1.195.0",
    obligatoire: true,
    etapes: [
      { ...ETAPE_OUVRIR_PREFERENCES, si: () => Tutoriel.statsMembres() },
      {
        titre: "Onglet Partage de données",
        si: () => Tutoriel.statsMembres(),
        cible: "a[href='#o_tabsParametrePartage']",
        absent: PREFERENCES_FERMEES,
        texte: "Touche l'onglet <b>Partage de données</b> des Préférences.",
        fait: () => $("#o_tabsParametrePartage").is(":visible"),
        bravo: "Onglet Partage de données ouvert.",
      },
      {
        titre: "Ce que tu montres",
        si: () => Tutoriel.statsMembres(),
        prefs: "Partage",
        cible: "#o_tabsParametrePartage .o_partageLigne",
        texte:
          "Coche ce que tu acceptes de montrer aux autres membres, avec ton pseudo. Tu ne verras chez eux que ce que tu montres.",
      },
      {
        titre: "Préviens le responsable",
        si: () => Tutoriel.statsMembres(),
        prefs: "Partage",
        cible: "#o_tabsParametrePartage .o_partagePrevenir",
        absent:
          "Le bouton Prévenir apparaît sous tes cases une fois les réglages de l'alliance lus.",
        texte:
          "Touche <b>Prévenir</b> : ton choix part au responsable des stats membres, qui met ta ligne à jour. Grisé : rien à changer.",
      },
      {
        titre: "La vue Stats membres",
        si: () => Tutoriel.statsMembres(),
        page: "stats",
        cible: "#o_statsMembres",
        texte:
          "Menu Alliance → <b>Stats membres</b> : les stats de chacun, avec son pseudo. Une colonne que tu ne montres pas reste vide, en « - » rouge.",
      },
    ],
  },
  majNotification: {
    titre: "Notification des nouveautés",
    version: "1.195.0",
    obligatoire: true,
    etapes: [
      ETAPE_OUVRIR_PREFERENCES,
      {
        titre: "Notes des mises à jour",
        prefs: "General",
        cible: "#o_tabsParametreGeneral input[data-affichage='nouveautes']",
        proche: ".o_affichageFzzz",
        texte: () =>
          Utils.affichageCoche("nouveautes")
            ? "Onglet <b>Général</b> : <b>Notification des nouveautés</b> est cochée, tu verras ce qui change à chaque mise à jour."
            : "Onglet <b>Général</b> : coche <b>Notification des nouveautés</b> pour voir ce qui change à chaque mise à jour. Facultatif.",
        // facultatif : pas cochée, « Suivant » passe quand même
        depart: () => Utils.affichageCoche("nouveautes"),
        fait: (cible, avant) =>
          !avant && $("#o_tabsParametreGeneral input[data-affichage='nouveautes']").is(":checked"),
        bravo: "Notification activée.",
      },
    ],
  },
  majExtension: {
    titre: "Mettre à jour l'extension",
    version: "1.195.0",
    obligatoire: true,
    etapes: [
      {
        titre: "Ta version",
        cible: [".o_majDisponible", ".o_versionExtension"],
        telephone: true,
        texte:
          "Ta version est en haut de la boîte Extension OUAF : en vert, à jour ; en rouge, touche le lien <b>mettre à jour</b> qui apparaît dessous.",
      },
      ETAPE_OUVRIR_PREFERENCES,
      {
        titre: "Mettre à jour l'extension",
        prefs: "General",
        cible: "#o_majFzzz",
        proche: ".o_sectionParam",
        texte:
          "Ou touche <b>Mettre à jour l'extension</b>, onglet Général : ton gestionnaire de scripts ouvre la nouvelle version. Accepte-la, puis recharge la page du jeu.",
      },
      {
        titre: "Sur un autre appareil",
        texte: `Sur un autre appareil, avec Violentmonkey, Tampermonkey ou Userscripts installé, ouvre le <a href='${LIEN_EXTENSION}' target='_blank' rel='noopener'>lien de l'extension</a> : ton gestionnaire propose de l'installer.`,
      },
    ],
  },
  majTutoPreferences: {
    titre: "Où retrouver les tutos",
    version: "1.195.1",
    etapes: [
      ETAPE_OUVRIR_PREFERENCES,
      {
        titre: "Section Tutoriel",
        prefs: "General",
        cible: "#o_tutoMaj",
        proche: ".o_sectionParam",
        texte:
          "Onglet <b>Général</b>, tout en bas : la section <b>Tutoriel</b>. Touche un bouton pour rejouer un tuto.",
      },
    ],
  },
  // tuto de la 1.197.0, réservé aux testeurs pour l'instant (mainteneur, 31/12/2026) :
  // chaque étape a un `si` qui commence par Utils.estTesteur(), donc le parcours se
  // termine sans rien afficher pour les autres joueurs. Non obligatoire : « Quitter »
  // (un clic) le ferme. Les étapes du mot de passe ne s'affichent que s'il manque ou
  // a été refusé (motDePasseARegler) ; elles reprennent celles de majMotDePasse.
  majPlaceStock: {
    titre: "Site de suivi : place en stock et cadence",
    version: "1.197.0",
    // réservé aux testeurs pour l'instant (chaque `si` commence par Utils.estTesteur) :
    // un non-testeur qui le lance à la main est prévenu plutôt que de ne rien voir
    testeurs: true,
    etapes: [
      {
        ...ETAPE_OUVRIR_PREFERENCES,
        si: () => Utils.estTesteur() && Tutoriel.siteConvois() && Tutoriel.motDePasseARegler(),
      },
      {
        titre: "Onglet Convois",
        si: () => Utils.estTesteur() && Tutoriel.siteConvois() && Tutoriel.motDePasseARegler(),
        cible: "a[href='#o_tabsParametreConvois']",
        absent: PREFERENCES_FERMEES,
        texte: "Touche l'onglet <b>Convois</b> des Préférences.",
        fait: () => $("#o_tabsParametreConvois").is(":visible"),
        bravo: "Onglet Convois ouvert.",
      },
      {
        titre: "Accepte le site",
        si: () => Utils.estTesteur() && OuafSuivi.siteAccepte().then((ok) => !ok),
        prefs: "Convois",
        cible: "#o_siteConvoisAccepter",
        texte: "Touche <b>Accepter ce site</b> : c'est le site de suivi des convois de l'alliance.",
        fait: () => $("#o_siteConvoisEtat .green").length > 0,
        bravo: "Site accepté.",
      },
      {
        titre: "Ton mot de passe",
        si: () => Utils.estTesteur() && Tutoriel.siteConvois() && Tutoriel.motDePasseARegler(),
        prefs: "Convois",
        cible: "#o_ouafCode",
        proche: ".o_reglage",
        texte:
          "Tape ton mot de passe du site, puis <b>Enregistrer</b>. Il sert à lire et écrire ta place libre en stock.",
        fait: () =>
          Tutoriel.geste("input", "#o_ouafCode") &&
          Tutoriel.geste("click", "#o_ouafCodeEnregistrer") &&
          $("#o_ouafCodeEtat .green").length > 0,
        bravo: "Mot de passe enregistré.",
      },
      {
        titre: "Ta place libre en stock",
        page: "convois",
        si: () => Utils.estTesteur() && Tutoriel.siteConvois(),
        cible: ".o_convoisPlace",
        texte:
          "Dans le Récapitulatif, indique ta <b>place libre en stock</b> : les autres savent ce que tu peux encore recevoir.",
      },
      {
        titre: "Place à 0",
        page: "convois",
        si: () => Utils.estTesteur() && Tutoriel.siteConvois(),
        cible: "#o_convoisSansReceptionMoi",
        proche: ".o_convoisMoi",
        texte:
          "Quand ta place tombe à 0, l'extension coche <b>Je ne souhaite pas recevoir de convois</b> et te prévient au milieu de l'écran.",
      },
      {
        titre: "Statut des autres",
        page: "convois",
        si: () => Utils.estTesteur() && Tutoriel.siteConvois(),
        cible: ["#o_convoisMembres .o_convoisStatutTete", "#o_convoisMembres"],
        texte:
          "Le statut de chaque membre est relu après chaque convoi envoyé : plus besoin de recharger la page Convois.",
      },
    ],
  },
};

/** Parcours conseillé pour chaque rôle de ROLES. */
const PARCOURS_ROLE = { 1: "passeur", 2: "grenier", 3: "chasseur" };

class Tutoriel {
  /**
   * À chaque page, après les modules de la page : reprend le parcours en cours,
   * sinon le propose une fois par joueur.
   *
   * @static
   * @method lancer
   * @param {{nouveautes?: Boolean}} [options] nouveautes : la notification des
   * nouveautés est affichée sur cette page (la proposition attend la suivante)
   */
  static lancer(options = {}) {
    if (!Tutoriel._cle() || typeof Horloge == "undefined") return;
    Tutoriel.brancher();
    // page décochée dans Préférences → Pages : telle que le jeu l'affiche ; le parcours reprend ailleurs
    if (document.documentElement.classList.contains("o_originePage")) return;
    let etat = Tutoriel.noterMiseAJour(),
      // pages d'un envoi minuté à la seconde (Armée, attaque) : un tuto de mise à jour attend la suivante
      presse = Utils.pageSansAlertePonte(location);
    if (etat.parcours) {
      if (TUTORIELS[etat.parcours].version ? !presse : Tutoriel.actif()) Tutoriel.afficher();
    } else if (etat.file.length) {
      if (!presse) Tutoriel.demarrer(etat.file[0]);
    } else if (Tutoriel.actif() && !etat.propose && !options.nouveautes && !presse)
      Tutoriel.proposer();
  }
  /**
   * Met en file, une fois par joueur, les tutos de mise à jour des versions
   * qu'il n'a pas encore eues (au plus celle de l'extension). Sans trace d'une
   * mise à jour précédente : ceux de la dernière version qui en a, et tous les
   * obligatoires.
   *
   * @static
   * @method noterMiseAJour
   * @return {ReturnType<typeof Tutoriel.etat>}
   */
  static noterMiseAJour() {
    let etat = Tutoriel.etat(),
      versions = Tutoriel.versionsMiseAJour();
    if (!versions.length) return etat;
    let derniere = versions[0];
    if (etat.majVue && Nouveautes.comparer(etat.majVue, derniere) >= 0) return etat;
    let nouveaux = Object.keys(TUTORIELS).filter((id) => {
      let p = TUTORIELS[id];
      if (!versions.includes(p.version)) return false;
      return etat.majVue
        ? Nouveautes.comparer(p.version, etat.majVue) > 0
        : p.obligatoire || p.version == derniere;
    });
    etat.file = etat.file.concat(nouveaux.filter((id) => !etat.file.includes(id)));
    etat.majVue = derniere;
    // l'état n'est lu qu'avec une date (Tutoriel.etat) ; la proposition des parcours reste à faire
    if (!etat.proposeLe) etat.proposeLe = Horloge.maintenant();
    Tutoriel._garder(etat);
    return etat;
  }
  /**
   * @static
   * @method versionsMiseAJour
   * @return {Array<String>} versions qui ont des tutos, jusqu'à celle de l'extension, la plus récente d'abord
   */
  static versionsMiseAJour() {
    if (typeof VERSION == "undefined" || typeof Nouveautes == "undefined") return [];
    return [
      ...new Set(
        Object.values(TUTORIELS)
          .map((p) => p.version)
          .filter((v) => v && Nouveautes.comparer(v, VERSION) <= 0),
      ),
    ].sort((a, b) => Nouveautes.comparer(b, a));
  }
  /**
   * Le parcours en cours est un tuto obligatoire lancé par la mise à jour (en tête de la file).
   *
   * @static
   * @method obligatoire
   * @return {Boolean}
   */
  static obligatoire() {
    let etat = Tutoriel.etat(),
      p = etat.parcours && TUTORIELS[etat.parcours];
    return !!p && !!p.obligatoire && etat.file[0] == etat.parcours;
  }
  /**
   * Croix d'un tuto obligatoire : au dernier des CLICS_CROIX_OBLIGATOIRE
   * clics, arrête ce tuto et les tutos de mise à jour restants.
   *
   * @static
   * @method croix
   */
  static croix() {
    if (++Tutoriel._croix >= CLICS_CROIX_OBLIGATOIRE) return Tutoriel.quitter();
    $("#o_tutoBulle .o_tutoCroixNote").text(Tutoriel.texteCroix());
    Tutoriel.placer();
  }
  static texteCroix() {
    let reste = CLICS_CROIX_OBLIGATOIRE - Tutoriel._croix;
    return Tutoriel._croix
      ? `Encore ${reste} clic${reste > 1 ? "s" : ""} sur × pour arrêter les tutos de la mise à jour.`
      : "Tuto obligatoire de la mise à jour.";
  }
  /**
   * Boutons « démarrer un parcours » de la notification, des Préférences et
   * des fins de parcours.
   *
   * @static
   * @method brancher
   */
  static brancher() {
    $(document)
      .off("click.o_tuto")
      .on("click.o_tuto", ".o_tutoDemarrer", (e) => {
        e.preventDefault();
        Tutoriel._fermerNotification(e.currentTarget);
        let id = String($(e.currentTarget).data("parcours")),
          p = TUTORIELS[id];
        // tuto réservé aux testeurs lancé à la main par un non-testeur : sans ce
        // message il ne verrait rien (toutes les étapes sautées par leur `si`)
        if (p && p.testeurs && (typeof Utils == "undefined" || !Utils.estTesteur()))
          return void $.toast({
            ...TOAST_INFO,
            text: "Ce tutoriel est réservé aux testeurs : ajoute ton pseudo à la ligne « Testeur » du sujet « Réglages de l'extension », puis « Relire les réglages ».",
          });
        Tutoriel.demarrer(id);
      })
      .on("click.o_tuto", ".o_tutoPlusTard", (e) => {
        e.preventDefault();
        Tutoriel._fermerNotification(e.currentTarget);
      });
  }
  static _fermerNotification(element) {
    $(element).closest(".jq-toast-single").find(".close-jq-toast-single").trigger("click");
  }
  /**
   * @static
   * @method proposer
   */
  static proposer() {
    let etat = Tutoriel.etat();
    etat.propose = true;
    etat.proposeLe = Horloge.maintenant();
    Tutoriel._garder(etat);
    let role = Tutoriel.parcoursRole();
    $.toast({
      ...TOAST_INFO,
      heading: "Découvrir l'extension",
      text: `<p>Un tutoriel en quelques étapes montre les outils de l'extension. Il ne clique sur rien et n'envoie rien au jeu.</p>
        <p class='o_tutoNotification'><button type='button' class='o_button f_success o_tutoDemarrer' data-parcours='base'>Commencer</button>${
          role
            ? ` <button type='button' class='o_button o_tutoDemarrer' data-parcours='${role}'>Parcours ${TUTORIELS[role].titre}</button>`
            : ""
        } <button type='button' class='o_button o_tutoPlusTard'>Plus tard</button></p>
        <p class='small'>Toujours disponible dans Préférences → Général → Tutoriel.</p>`,
      hideAfter: false,
      allowToastClose: true,
    });
  }
  /**
   * Le tutoriel est ouvert à ce joueur : son pseudo est sur une ligne de rôle
   * des réglages de l'alliance (« Chasseurs », « Greniers », « Passeurs »),
   * d'après la dernière lecture gardée.
   *
   * @static
   * @method actif
   * @return {Boolean}
   */
  static actif() {
    let pseudo = Tutoriel._cle();
    return (
      !!pseudo &&
      typeof Horloge != "undefined" &&
      typeof ReglagesAlliance != "undefined" &&
      LIGNES_ROLES_TUTORIEL.some((ligne) => ReglagesAlliance.contient(ligne, pseudo))
    );
  }
  /**
   * Boutons des parcours, pour Préférences → Général (✓ : parcours terminé ;
   * mis en avant : celui du rôle du joueur).
   *
   * @static
   * @method boutons
   * @return {String}
   */
  static boutons() {
    let etat = Tutoriel.etat(),
      role = Tutoriel.parcoursRole();
    return Object.entries(TUTORIELS)
      .filter(([, p]) => !p.version)
      .map(
        ([id, p]) =>
          `<button type='button' class='o_button o_tutoDemarrer${id == role ? " f_info" : ""}' data-parcours='${id}'>${p.titre}${etat.termines.includes(id) ? " ✓" : ""}</button>`,
      )
      .join(" ");
  }
  /**
   * Tutos des mises à jour, pour Préférences → Général, ouverts à tous les
   * joueurs : une ligne par version, la plus récente d'abord (✓ : fini).
   *
   * @static
   * @method boutonsMiseAJour
   * @return {String} "" sans tuto
   */
  static boutonsMiseAJour() {
    let etat = Tutoriel.etat();
    return Tutoriel.versionsMiseAJour()
      .map(
        (v) =>
          `<p class='o_tutoMajLigne'><span>v${v} :</span> ${Object.entries(TUTORIELS)
            .filter(([, p]) => p.version == v)
            .map(
              ([id, p]) =>
                `<button type='button' class='o_button o_tutoDemarrer' data-parcours='${id}'>${p.titre}${etat.termines.includes(id) ? " ✓" : ""}</button>`,
            )
            .join(" ")}</p>`,
      )
      .join("");
  }
  /**
   * @static
   * @method demarrer
   * @param {String} id clé de TUTORIELS
   */
  static demarrer(id) {
    let p = TUTORIELS[id];
    // tuto de mise à jour : tous les joueurs ; parcours des outils : lignes de rôles
    if (!p || !Tutoriel._cle() || !(p.version ? typeof Horloge != "undefined" : Tutoriel.actif()))
      return;
    if (document.documentElement.classList.contains("o_origineGenerale")) {
      $.toast({
        ...TOAST_INFO,
        text: "Le tutoriel ne s'affiche pas tant que « Toutes les pages » est décochée dans Préférences → Pages.",
      });
      return;
    }
    let etat = Tutoriel.etat();
    // autre parcours lancé depuis la dernière étape de celui en cours : ce dernier est fini
    if (
      etat.parcours &&
      Tutoriel.etapePossible(etat.parcours, etat.etape + 1, 1) < 0 &&
      !etat.termines.includes(etat.parcours)
    )
      etat.termines.push(etat.parcours);
    if (p.version) {
      if (!etat.proposeLe) etat.proposeLe = Horloge.maintenant();
    } else {
      if (!etat.propose) etat.proposeLe = Horloge.maintenant();
      etat.propose = true;
    }
    etat.parcours = id;
    etat.etape = 0;
    etat.vues = [];
    Tutoriel._garder(etat);
    Tutoriel._croix = 0;
    // la boîte des Préférences, d'où le parcours a pu être lancé, cacherait l'étape
    if ($("#o_boiteParametre:visible").length) $("#o_boiteParametreClose").trigger("click");
    Tutoriel.aller(0, 1);
  }
  /**
   * Va à l'étape `i`, ou à la suivante possible dans le sens `sens` : une étape
   * d'une page décochée dans Préférences → Pages est passée.
   *
   * @static
   * @method aller
   * @param {Number} i
   * @param {Number} sens 1 ou -1
   */
  static aller(i, sens) {
    let etat = Tutoriel.etat();
    if (!etat.parcours) return;
    Tutoriel._sens = sens;
    let vers = ++Tutoriel._vers,
      j = Tutoriel.etapePossible(etat.parcours, i, sens);
    if (j < 0) {
      if (sens > 0) Tutoriel.terminer();
      return;
    }
    let etape = TUTORIELS[etat.parcours].etapes[j],
      page = PAGES_TUTORIEL[etape.page],
      ouvrir = () => {
        let garde = Tutoriel.etat();
        if (garde.parcours != etat.parcours) return;
        // page d'attaque quittée (« Précédent ») : retour à l'étape qui y mène
        let k =
            page && page.depuis && !page.est(location) ? Tutoriel._entree(etat.parcours, j) : -1,
          vers = k >= 0 ? PAGES_TUTORIEL[TUTORIELS[etat.parcours].etapes[k].page] : page;
        garde.etape = k >= 0 ? k : j;
        Tutoriel._garder(garde);
        if (vers && !vers.est(location)) Tutoriel._ouvrirPage(vers);
        else Tutoriel.afficher();
      };
    // étape d'une autre page qui serait passée : sa page ne s'ouvre pas pour rien
    if (page && !page.est(location) && etape.si && !etat.vues.includes(j))
      return Tutoriel._quand(etape, (oui) => {
        if (vers != Tutoriel._vers) return;
        if (oui) ouvrir();
        else Tutoriel.aller(j + sens, sens);
      });
    ouvrir();
  }
  /**
   * @static
   * @method etapePossible
   * @param {String} parcours
   * @param {Number} i
   * @param {Number} sens
   * @return {Number} index, -1 sans étape possible
   */
  static etapePossible(parcours, i, sens) {
    let etapes = TUTORIELS[parcours].etapes;
    for (let j = i; j >= 0 && j < etapes.length; j += sens) {
      let page = PAGES_TUTORIEL[etapes[j].page],
        groupe = etapes[j].groupe;
      if ((!page || !Utils.origine(page.groupe)) && (!groupe || !Utils.origine(groupe))) return j;
    }
    return -1;
  }
  /**
   * Étape de la page d'entrée (`depuis`) d'une page sans adresse fixe : la
   * dernière avant `i`.
   *
   * @static
   * @method _entree
   * @param {String} parcours
   * @param {Number} i étape d'une page qui a `depuis`
   * @return {Number} index, -1 sans elle
   */
  static _entree(parcours, i) {
    let etapes = TUTORIELS[parcours].etapes,
      depuis = PAGES_TUTORIEL[etapes[i].page].depuis;
    for (let k = i - 1; k >= 0; k--) if (etapes[k].page == depuis) return k;
    return -1;
  }
  /**
   * @static
   * @method sansFormulaireAttaque
   * @return {String} texte d'un élément absent de la page d'attaque, "" : le texte par défaut
   */
  static sansFormulaireAttaque() {
    return $("#tabChoixArmee").length
      ? ""
      : "Pas de formulaire d'attaque sur cette page : ouvre l'attaque d'un ennemi à portée.";
  }
  static _ouvrirPage(page) {
    let adresse = new URL(page.adresse, location.origin);
    // déjà sur la page sans le bon ancrage (#multiflood) : la vue s'ouvre sans recharger
    if (adresse.pathname.toLowerCase() == location.pathname.toLowerCase() && adresse.hash) {
      if (Utils.requete(location.search) == Utils.requete(adresse.search)) {
        location.hash = adresse.hash;
        return;
      }
    }
    location.assign(adresse.pathname + adresse.search + adresse.hash);
  }
  /**
   * Affiche l'étape en cours : bulle, cadre autour de l'élément montré.
   *
   * @static
   * @method afficher
   */
  static afficher() {
    let etat = Tutoriel.etat();
    if (!etat.parcours) return Tutoriel.fermer();
    let parcours = TUTORIELS[etat.parcours],
      etape = parcours.etapes[etat.etape];
    if (!etape) return Tutoriel.terminer();
    Tutoriel._ecouter();
    let page = PAGES_TUTORIEL[etape.page];
    if (page && !page.est(location)) {
      // page sans adresse fixe : l'étape qui y mène (jamais un changement de page seul)
      let k = page.depuis ? Tutoriel._entree(etat.parcours, etat.etape) : -1,
        // page ouverte par le joueur depuis l'étape qui y mène (lien hors de la liste)
        j = Tutoriel.etapePossible(etat.parcours, etat.etape + 1, 1),
        apres = j >= 0 ? PAGES_TUTORIEL[parcours.etapes[j].page] : null;
      if (k < 0 && apres && apres.depuis == etape.page && apres.est(location)) k = j;
      if (k >= 0) {
        etat.etape = k;
        Tutoriel._garder(etat);
        return Tutoriel.afficher();
      }
      Tutoriel._fermerPrefs();
      Tutoriel._cible = null;
      return Tutoriel._bulle(
        parcours,
        etat.etape,
        {
          titre: etape.titre,
          texte: `La suite du parcours ${parcours.titre} est sur la page <b>${page.nom}</b>.`,
        },
        `<button type='button' class='o_button f_success o_tutoAller'>Aller à la page ${page.nom}</button>`,
      );
    }
    // déjà montrée dans ce parcours : elle garde sa place (« ✓ » si faite depuis)
    if (!etape.si || etat.vues.includes(etat.etape))
      return Tutoriel._afficherEtape(parcours, etat.etape, etape);
    let numero = ++Tutoriel._numero,
      sens = Tutoriel._sens;
    Tutoriel._quand(etape, (oui) => {
      if (numero != Tutoriel._numero) return;
      if (oui) return Tutoriel._afficherEtape(parcours, etat.etape, etape);
      Tutoriel._passer(etat.parcours, etat.etape + sens, sens, etat.etape, numero);
    });
  }
  /**
   * Après une étape passée (`si` faux) : la prochaine possible dans le sens
   * `sens`. Celle d'une autre page n'est proposée (« Aller à la page … ») que
   * si son `si` le permet ; jamais un changement de page sans le clic du joueur.
   *
   * @private
   * @static
   * @param {String} id parcours
   * @param {Number} i première étape essayée
   * @param {Number} sens 1 ou -1
   * @param {Number} depuis étape passée
   * @param {Number} numero affichage en cours (Tutoriel._numero)
   */
  static _passer(id, i, sens, depuis, numero) {
    let etapes = TUTORIELS[id].etapes,
      j = Tutoriel.etapePossible(id, i, sens);
    if (j < 0) return sens > 0 ? Tutoriel.terminer() : Tutoriel.aller(depuis + 1, 1);
    let page = PAGES_TUTORIEL[etapes[j].page];
    if (!page || page.est(location)) return Tutoriel.aller(j, sens);
    let proposer = () => {
      let garde = Tutoriel.etat();
      garde.etape = j;
      Tutoriel._garder(garde);
      Tutoriel.afficher();
    };
    if (!etapes[j].si || Tutoriel.etat().vues.includes(j)) return proposer();
    Tutoriel._quand(etapes[j], (oui) => {
      if (numero != Tutoriel._numero) return;
      if (oui) proposer();
      else Tutoriel._passer(id, j + sens, sens, depuis, numero);
    });
  }
  /**
   * Appelle `suite` avec la réponse du `si` de l'étape : tout de suite quand il
   * rend un booléen, à sa réponse quand il rend une promesse ; une erreur vaut faux.
   *
   * @static
   * @method _quand
   * @param {any} etape
   * @param {Function} suite (oui: Boolean)
   */
  static _quand(etape, suite) {
    let r;
    try {
      r = etape.si();
    } catch (e) {
      r = false;
    }
    if (!r || typeof r.then != "function") return suite(!!r);
    Promise.resolve(r).then(
      (oui) => suite(!!oui),
      () => suite(false),
    );
  }
  static _afficherEtape(parcours, i, etape) {
    if (etape.prefs) {
      BoiteParametre.ouvrirOnglet(etape.prefs);
      Tutoriel._prefs = true;
    } else Tutoriel._fermerPrefs();
    Tutoriel._ligneFictive(!!etape.fictif);
    Tutoriel._cible = null;
    Tutoriel._arreterAttente();
    Tutoriel._bulle(parcours, i, etape);
    if (!etape.cible) return Tutoriel.placer();
    let essais = 0,
      numero = ++Tutoriel._numero,
      // après l'attente, l'élément peut encore venir (forum ou site lent, menu du
      // jeu ouvert sur téléphone) : on le cherche encore, plus lentement
      chercher = () => {
        if (numero != Tutoriel._numero) return;
        // tableau des membres pas encore prêt au premier passage
        if (etape.fictif) Tutoriel._ligneFictive(true);
        let cible = Tutoriel.trouver(etape);
        if (cible && Tutoriel._montrer(cible, etape, numero)) return;
        // sans `sinonSi`, la variante remplace l'étape quand l'élément ne vient pas
        let sinon =
          etape.sinon &&
          (etape.sinonSi ? etape.sinonSi() : !cible && essais + 1 >= Tutoriel._sondes);
        if (sinon)
          return Tutoriel._afficherEtape(parcours, i, {
            ...etape,
            cible: undefined,
            proche: undefined,
            sinon: undefined,
            sinonSi: undefined,
            ...etape.sinon,
          });
        if (++essais < Tutoriel._sondes) return setTimeout(chercher, MS_SONDE_CIBLE_TUTORIEL);
        if (!cible) Tutoriel._note(Tutoriel._absent(etape));
        setTimeout(chercher, MS_SONDE_LENTE_TUTORIEL);
      };
    Tutoriel.placer();
    chercher();
  }
  /**
   * Premier élément visible des sélecteurs de l'étape (ou son ancêtre `proche`).
   *
   * @static
   * @method trouver
   * @param {{cible?: String|Array<String>, proche?: String}} etape
   * @return {Element|null}
   */
  static trouver(etape) {
    for (let s of [].concat(etape.cible || [])) {
      let $e = $(s).filter(":visible").first(),
        e = $e.length && ((etape.proche && $e.closest(etape.proche)[0]) || $e[0]);
      // vide (résultats pas encore calculés) : rien à montrer
      if (e && Tutoriel.emprise(e).height >= 4) return e;
    }
    return null;
  }
  /**
   * Emprise à l'écran ; un conteneur dont les enfants sont placés en absolu
   * (boîte « Extension OUAF ») n'a pas de hauteur : celle de ses enfants.
   *
   * @static
   * @method emprise
   * @param {Element} e
   * @return {{left: Number, top: Number, right: Number, bottom: Number, width: Number, height: Number}}
   */
  static emprise(e) {
    let r = e.getBoundingClientRect(),
      rects = [r];
    if (r.width < 4 || r.height < 4)
      for (let enfant of e.children) {
        let q = enfant.getBoundingClientRect();
        if (q.width && q.height) rects.push(q);
      }
    let left = Math.min(...rects.map((q) => q.left)),
      top = Math.min(...rects.map((q) => q.top)),
      right = Math.max(...rects.map((q) => q.right)),
      bottom = Math.max(...rects.map((q) => q.bottom));
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  }
  /**
   * Encadre l'élément (défilé jusqu'à lui une seule fois par étape).
   *
   * @static
   * @method _montrer
   * @param {Element} cible
   * @param {any} etape
   * @param {Number} numero affichage de l'étape
   * @return {Boolean} faux : élément hors de l'écran
   */
  static _montrer(cible, etape, numero) {
    Tutoriel._cible = cible;
    let r = Tutoriel.emprise(cible),
      dehors = (r) =>
        r.bottom <= 0 || r.top >= window.innerHeight || r.right <= 0 || r.left >= window.innerWidth,
      coupeEnHauteur = r.top < 0 || r.bottom > window.innerHeight,
      // page du jeu plus large qu'un téléphone (attaque, Ennemies) : élément coupé à droite
      coupeEnLargeur = r.width <= window.innerWidth && (r.left < 0 || r.right > window.innerWidth);
    if (
      Tutoriel._defile != numero &&
      (dehors(r) || coupeEnHauteur || coupeEnLargeur) &&
      cible.scrollIntoView
    ) {
      Tutoriel._defile = numero;
      cible.scrollIntoView({
        block:
          dehors(r) || coupeEnHauteur
            ? r.height > window.innerHeight
              ? "start"
              : "center"
            : "nearest",
        inline: "nearest",
        behavior: "instant",
      });
      r = Tutoriel.emprise(cible);
    }
    // la colonne de gauche du jeu, hors de l'écran sur téléphone tant que son menu est fermé
    if (dehors(r)) {
      Tutoriel._cible = null;
      Tutoriel._note(
        etape.telephone
          ? "Sur téléphone, cette boîte est dans le menu du jeu : touche sa première icône, en haut à gauche."
          : Tutoriel._absent(etape),
      );
      return false;
    }
    $("#o_tutoBulle .o_tutoNote:not(.o_tutoBravo)").hide();
    Tutoriel.placer();
    Tutoriel._attendre(etape, cible);
    return true;
  }
  /**
   * Attend que le joueur fasse l'action montrée (`fait`, `clic`) : écoute la
   * page seulement, sans rien lire ni envoyer.
   *
   * @static
   * @method _attendre
   * @param {any} etape
   * @param {Element} cible
   */
  static _attendre(etape, cible) {
    Tutoriel._arreterAttente();
    if (!etape.fait && !etape.clic) return;
    let { parcours, etape: i } = Tutoriel.etat(),
      numero = Tutoriel._numero,
      depart = etape.depart ? etape.depart(cible) : null,
      fini = false,
      parti = false,
      // revenu par « Précédent » sur une action déjà faite : ✓ sans repartir seul,
      // sinon l'étape renverrait aussitôt à la suivante
      retour = Tutoriel._sens < 0,
      // pendant le « ✓ » de l'étape faite, le clic attendu par la suivante compte déjà
      suivante = Tutoriel.etapePossible(parcours, i + 1, 1),
      clicSuivant = suivante >= 0 ? TUTORIELS[parcours].etapes[suivante].clic : null,
      verifier = () => {
        if (fini || numero != Tutoriel._numero || !etape.fait) return;
        let ok = false;
        try {
          ok = !!etape.fait(cible, depart);
        } catch (e) {
          ok = false;
        }
        let dejaFait = retour;
        retour = false;
        if (!ok) return;
        fini = true;
        $("#o_tutoBulle .o_tutoNote")
          .addClass("o_tutoBravo")
          .text("✓ " + (etape.bravo || "C'est fait."))
          .show();
        Tutoriel.placer();
        if (dejaFait) return;
        setTimeout(() => {
          if (numero == Tutoriel._numero && !parti) Tutoriel.aller(i + 1, 1);
        }, MS_BRAVO_TUTORIEL);
      },
      apres = (/** @type {Event} */ e) => {
        Tutoriel._gestes.push({ type: e.type, cible: e.target });
        setTimeout(verifier, 0);
      },
      // bouton du jeu qui change de page : l'étape suivante est gardée avant
      clic = (/** @type {Event} */ e) => {
        let t = /** @type {Element} */ (e.target);
        if (numero != Tutoriel._numero || !t || !t.closest) return;
        let vise = (sel) => !!sel && !!(e.type == "submit" ? t.querySelector(sel) : t.closest(sel)),
          k = vise(etape.clic) ? i : fini && vise(clicSuivant) ? suivante : -1;
        if (k < 0) return;
        let etat = Tutoriel.etat(),
          j = Tutoriel.etapePossible(etat.parcours, k + 1, 1);
        if (j < 0) return;
        parti = true;
        etat.etape = j;
        Tutoriel._garder(etat);
      },
      observateur = new MutationObserver(verifier);
    Tutoriel._gestes = [];
    observateur.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class", "style", "disabled"],
    });
    document.addEventListener("input", apres, true);
    document.addEventListener("change", apres, true);
    document.addEventListener("click", apres, true);
    document.addEventListener("click", clic, true);
    document.addEventListener("submit", clic, true);
    Tutoriel._verifier = verifier;
    Tutoriel._attente = () => {
      observateur.disconnect();
      document.removeEventListener("input", apres, true);
      document.removeEventListener("change", apres, true);
      document.removeEventListener("click", apres, true);
      document.removeEventListener("click", clic, true);
      document.removeEventListener("submit", clic, true);
    };
    verifier();
  }
  /**
   * Le joueur a fait ce geste (« input », « change », « click ») sur cet
   * élément depuis l'affichage de l'étape.
   *
   * @static
   * @method geste
   * @param {String} type
   * @param {String} selecteur
   * @return {Boolean}
   */
  static geste(type, selecteur) {
    return Tutoriel._gestes.some(
      (g) => g.type == type && g.cible && g.cible.closest && !!g.cible.closest(selecteur),
    );
  }
  static _arreterAttente() {
    if (Tutoriel._attente) Tutoriel._attente();
    Tutoriel._attente = null;
    Tutoriel._verifier = null;
  }
  static _note(texte) {
    let $note = $("#o_tutoBulle .o_tutoNote");
    if ($note.is(":visible") && $note.text() == texte) return;
    $note.text(texte).show();
    Tutoriel.placer();
  }
  /** Texte d'un élément pas (encore) affiché : sans en deviner la cause. */
  static _absent(etape) {
    let a = typeof etape.absent == "function" ? etape.absent() : etape.absent;
    return a || "Pas encore affiché ici : il apparaîtra dès qu'il sera là.";
  }
  static _bulle(parcours, i, etape, action = "") {
    let bouton = typeof etape.action == "function" ? etape.action() : null,
      texte = typeof etape.texte == "function" ? etape.texte() : etape.texte;
    if (bouton)
      action += `<button type='button' class='o_button f_info o_tutoAction'>${Utils.echapper(bouton.libelle)}</button>`;
    let etat = Tutoriel.etat(),
      suivante = Tutoriel.etapePossible(etat.parcours, i + 1, 1),
      precedente = Tutoriel.etapePossible(etat.parcours, i - 1, -1),
      pageSuivante = suivante >= 0 && PAGES_TUTORIEL[parcours.etapes[suivante].page],
      // page sans adresse fixe (attaque) : on y va par son lien ; « Suivant » passe ses étapes
      passer = !!pageSuivante && !!pageSuivante.depuis && !pageSuivante.est(location);
    if (passer) {
      let k = suivante;
      while (
        k < parcours.etapes.length &&
        parcours.etapes[k].page == parcours.etapes[suivante].page
      )
        k++;
      suivante = Tutoriel.etapePossible(etat.parcours, k, 1);
    }
    let pageApres = passer && suivante >= 0 && PAGES_TUTORIEL[parcours.etapes[suivante].page],
      obligatoire = Tutoriel.obligatoire(),
      // tutos de la mise à jour : le suivant vient à la fin de celui-ci
      apresLui = etat.file[0] == etat.parcours && etat.file.length > 1,
      libelleSuivant =
        suivante < 0
          ? apresLui
            ? "Tuto suivant →"
            : "Terminer"
          : pageApres && !pageApres.est(location)
            ? `Passer à la page ${pageApres.nom} →`
            : passer
              ? `Passer la page ${pageSuivante.nom} →`
              : pageSuivante && !pageSuivante.est(location)
                ? `Suivant : page ${pageSuivante.nom} →`
                : "Suivant",
      role = Tutoriel.parcoursRole(),
      autres = (etape.parcours || [])
        .map(
          (id) =>
            `<button type='button' class='o_button o_tutoDemarrer${id == role ? " f_info" : ""}' data-parcours='${id}'>Parcours ${TUTORIELS[id].titre}</button>`,
        )
        .join(" ");
    $("#o_tutoBulle").remove();
    if (!document.getElementById("o_tutoCadre"))
      $("<div id='o_tutoCadre' aria-hidden='true'></div>").appendTo(document.body);
    let entete = Tutoriel._entete(etat.parcours),
      $bulle =
        $(`<div id='o_tutoBulle' role='dialog' aria-labelledby='o_tutoTitre'${obligatoire ? " class='o_tutoObligatoire'" : ""}>
        ${obligatoire ? "<button type='button' class='o_tutoCroix' aria-label='Arrêter les tutos de la mise à jour'>×</button>" : ""}
        <p class='o_tutoProgres'></p>
        <p id='o_tutoTitre' class='o_tutoTitre'></p>
        <div class='o_tutoTexte'>${texte}</div>
        <p class='o_tutoNote' style='display:none'></p>
        ${autres ? `<p class='o_tutoAutres'>${autres}</p>` : ""}
        ${obligatoire ? "<p class='o_tutoCroixNote'></p>" : ""}
        <p class='o_tutoBoutons'>${action}<button type='button' class='o_button o_tutoPrecedent'${precedente < 0 ? " disabled" : ""}>Précédent</button><button type='button' class='o_button f_success o_tutoSuivant'>${libelleSuivant}</button>${obligatoire ? "" : "<button type='button' class='o_button o_tutoQuitter'>Quitter</button>"}</p>
      </div>`)
          .find(".o_tutoTitre")
          .text(etape.titre)
          .end()
          .find(".o_tutoProgres")
          .text(entete)
          .end()
          .find(".o_tutoCroixNote")
          .text(Tutoriel.texteCroix())
          .end()
          .appendTo(document.body)
          .on("click", ".o_tutoPrecedent", () => precedente >= 0 && Tutoriel.aller(precedente, -1))
          .on("click", ".o_tutoSuivant", () =>
            suivante < 0 ? Tutoriel.terminer() : Tutoriel.aller(suivante, 1),
          )
          .on("click", ".o_tutoQuitter", () => Tutoriel.quitter())
          .on("click", ".o_tutoCroix", () => Tutoriel.croix())
          .on("click", ".o_tutoAller", () => Tutoriel.aller(i, 1))
          .on("click", ".o_tutoAction", () => {
            if (bouton) bouton.faire();
            if (Tutoriel._verifier) Tutoriel._verifier();
          });
    if (!etat.parcours) return;
    if (!etat.vues.includes(i)) {
      etat.vues.push(i);
      Tutoriel._garder(etat);
    }
    Tutoriel._numeroter(etat.parcours, i, (k, n) =>
      $bulle.find(".o_tutoProgres").text(`${entete} · étape ${k} / ${n}`),
    );
    // étapes d'avant passées (déjà faites) : « Précédent » grisé plutôt que sans effet
    Tutoriel._precedente(etat.parcours, i, (j) => {
      precedente = j;
      $bulle.find(".o_tutoPrecedent").prop("disabled", j < 0);
    });
  }
  /**
   * En-tête de la bulle : « Tutoriel · Les bases », ou pour un tuto de mise à
   * jour sa version et son rang parmi ceux de la version.
   *
   * @private
   * @static
   * @param {String} id
   * @return {String}
   */
  static _entete(id) {
    let p = TUTORIELS[id];
    if (!p.version) return `Tutoriel · ${p.titre}`;
    let ids = Object.keys(TUTORIELS).filter((k) => TUTORIELS[k].version == p.version);
    return `Mise à jour ${p.version} · ${p.titre} (${ids.indexOf(id) + 1}/${ids.length})`;
  }
  /**
   * Numéro de l'étape `i` parmi celles montrées : avant elle, celles déjà
   * montrées dans ce parcours ; après, celles qui le seront (page cochée, `si`
   * vrai) ou l'ont déjà été. Une étape passée ne laisse pas de trou.
   *
   * @static
   * @method _numeroter
   * @param {String} parcours
   * @param {Number} i
   * @param {Function} suite (numero: Number, total: Number)
   */
  static _numeroter(parcours, i, suite) {
    let etapes = TUTORIELS[parcours].etapes,
      vues = Tutoriel.etat().vues,
      numero = vues.filter((j) => j < i).length + 1,
      apres = [];
    for (let j = i + 1; j < etapes.length; j++)
      apres.push(
        vues.includes(j)
          ? true
          : Tutoriel.etapePossible(parcours, j, 1) != j
            ? false
            : !etapes[j].si || new Promise((ok) => Tutoriel._quand(etapes[j], ok)),
      );
    Promise.all(apres).then((r) => suite(numero, numero + r.filter(Boolean).length));
  }
  /**
   * Étape montrée avant `i`, son `si` demandé ; -1 sans.
   *
   * @static
   * @method _precedente
   * @param {String} parcours
   * @param {Number} i
   * @param {Function} suite (index: Number)
   */
  static _precedente(parcours, i, suite) {
    let j = Tutoriel.etapePossible(parcours, i - 1, -1);
    if (j < 0) return suite(-1);
    let etape = TUTORIELS[parcours].etapes[j];
    if (!etape.si || Tutoriel.etat().vues.includes(j)) return suite(j);
    Tutoriel._quand(etape, (oui) => (oui ? suite(j) : Tutoriel._precedente(parcours, j, suite)));
  }
  /**
   * Place le cadre sur l'élément montré et la bulle à côté (dessous, sinon
   * dessus) ; sur téléphone, la bulle est un panneau en bas ou en haut de l'écran.
   *
   * @static
   * @method placer
   */
  static placer() {
    let bulle = document.getElementById("o_tutoBulle"),
      cadre = document.getElementById("o_tutoCadre");
    if (!bulle || !cadre) return;
    let largeur = window.innerWidth,
      hauteur = window.innerHeight,
      cible = Tutoriel._cible && document.contains(Tutoriel._cible) ? Tutoriel._cible : null,
      r = cible && Tutoriel.emprise(cible),
      panneau = largeur < LARGEUR_PANNEAU_TUTORIEL;
    if (r) {
      let m = MARGE_CADRE_TUTORIEL;
      Object.assign(cadre.style, {
        display: "block",
        left: `${r.left - m}px`,
        top: `${r.top - m}px`,
        width: `${r.width + 2 * m}px`,
        height: `${r.height + 2 * m}px`,
      });
    } else cadre.style.display = "none";
    bulle.classList.toggle("o_tutoPanneau", panneau);
    let bh = bulle.offsetHeight,
      bw = bulle.offsetWidth;
    if (panneau) {
      let enHaut = !!r && r.top + r.height / 2 > hauteur / 2;
      Object.assign(bulle.style, {
        left: "",
        top: enHaut ? "8px" : "",
        bottom: enHaut ? "" : "8px",
      });
      return;
    }
    let haut;
    if (!r) haut = Math.max(8, (hauteur - bh) / 2);
    else if (r.bottom + 12 + bh <= hauteur - 8) haut = r.bottom + 12;
    else if (r.top - 12 - bh >= 8) haut = r.top - 12 - bh;
    else haut = Math.max(8, hauteur - bh - 8);
    let gauche = r ? r.left : (largeur - bw) / 2;
    Object.assign(bulle.style, {
      left: `${Math.max(8, Math.min(gauche, largeur - bw - 8))}px`,
      top: `${haut}px`,
      bottom: "",
    });
  }
  static _ecouter() {
    if (Tutoriel._ecoute) return;
    let replacer = () => {
        if (Tutoriel._image) return;
        Tutoriel._image = requestAnimationFrame(() => {
          Tutoriel._image = 0;
          Tutoriel.placer();
        });
      },
      // un menu du jeu ouvert au toucher déplace la colonne de gauche
      apresClic = () => setTimeout(replacer, 400),
      clavier = (e) => {
        if (e.key == "Escape" && !Tutoriel.obligatoire()) Tutoriel.quitter();
      },
      ancrage = () => Tutoriel.afficher(),
      // le Dock déplace les boîtes de gauche (transform) sans événement, parfois
      // après l'ouverture du tuto : le cadre suit, sans réagir à ses propres styles
      deplace = new MutationObserver((changements) => {
        if (changements.some((c) => !$(c.target).closest("#o_tutoBulle, #o_tutoCadre").length))
          replacer();
      });
    deplace.observe(document.body, {
      attributes: true,
      attributeFilter: ["style", "class"],
      subtree: true,
    });
    window.addEventListener("scroll", replacer, true);
    window.addEventListener("resize", replacer);
    window.addEventListener("hashchange", ancrage);
    document.addEventListener("click", apresClic, true);
    document.addEventListener("keydown", clavier);
    Tutoriel._ecoute = () => {
      deplace.disconnect();
      window.removeEventListener("scroll", replacer, true);
      window.removeEventListener("resize", replacer);
      window.removeEventListener("hashchange", ancrage);
      document.removeEventListener("click", apresClic, true);
      document.removeEventListener("keydown", clavier);
    };
  }
  /**
   * Ligne de joueur_fictif dans le tableau des membres : seulement pendant les
   * étapes `fictif` du parcours Passeur.
   *
   * @static
   * @method _ligneFictive
   * @param {Boolean} montrer
   */
  static _ligneFictive(montrer) {
    if (typeof AllianceFzzz == "undefined") return;
    if (montrer) AllianceFzzz.ajouterFictif();
    else AllianceFzzz.retirerFictif();
  }
  static _fermerPrefs() {
    if (!Tutoriel._prefs) return;
    Tutoriel._prefs = false;
    if ($("#o_boiteParametre:visible").length) $("#o_boiteParametreClose").trigger("click");
  }
  /**
   * @static
   * @method fermer
   */
  static fermer() {
    Tutoriel._numero++;
    Tutoriel._cible = null;
    Tutoriel._arreterAttente();
    $("#o_tutoBulle, #o_tutoCadre").remove();
    Tutoriel._fermerPrefs();
    Tutoriel._ligneFictive(false);
    if (Tutoriel._ecoute) Tutoriel._ecoute();
    Tutoriel._ecoute = null;
  }
  /**
   * @static
   * @method terminer
   */
  static terminer() {
    let etat = Tutoriel.etat();
    if (etat.parcours && !etat.termines.includes(etat.parcours)) etat.termines.push(etat.parcours);
    etat.file = etat.file.filter((id) => id != etat.parcours);
    etat.parcours = null;
    etat.etape = 0;
    etat.vues = [];
    Tutoriel._garder(etat);
    Tutoriel.fermer();
    $("#o_tutoParcours").html(Tutoriel.boutons());
    $("#o_tutoMaj").html(Tutoriel.boutonsMiseAJour());
    // tutos de la mise à jour : le suivant aussitôt
    if (etat.file.length && !Utils.pageSansAlertePonte(location)) Tutoriel.demarrer(etat.file[0]);
  }
  /**
   * @static
   * @method quitter
   */
  static quitter() {
    let etat = Tutoriel.etat(),
      // tuto lancé par la mise à jour : ceux qui restent s'arrêtent aussi
      miseAJour = !!etat.parcours && etat.file[0] == etat.parcours;
    if (miseAJour) etat.file = [];
    etat.parcours = null;
    etat.etape = 0;
    etat.vues = [];
    Tutoriel._garder(etat);
    Tutoriel.fermer();
    $.toast({
      ...TOAST_INFO,
      text: miseAJour
        ? "Tutos de la mise à jour arrêtés : ils restent dans Préférences → Général → Tutoriel."
        : "Tutoriel arrêté : il reste dans Préférences → Général → Tutoriel.",
    });
  }
  /**
   * Parcours du rôle du joueur : celui choisi dans les Préférences ouvertes,
   * sinon celui enregistré.
   *
   * @static
   * @method parcoursRole
   * @return {String} clé de TUTORIELS, "" sans rôle
   */
  static parcoursRole() {
    let role = $("#role").val() ?? monProfil?.parametre?.["role"]?.valeur;
    return PARCOURS_ROLE[parseInt(role)] || "";
  }
  /**
   * Lanceur de chasses de la page au réglage conseillé : Ratio en Auto, pertes
   * acceptées fixées à PERTES_CONSEILLEES. Faux sans lanceur affiché.
   *
   * @static
   * @method chasseConseillee
   * @return {Boolean}
   */
  static chasseConseillee() {
    let $auto = $("#o_chasseBudgetAuto");
    if (!$auto.length || typeof PERTES_CONSEILLEES == "undefined") return false;
    let pertes = parseFloat(
      String($("#o_chasseBudget").val() || "")
        .replace(/\s/g, "")
        .replace(",", "."),
    );
    return (
      $("#o_chasseDiffAuto").is(":checked") && !$auto.is(":checked") && pertes == PERTES_CONSEILLEES
    );
  }
  /**
   * Parcours Grenier : site de suivi des convois donné par les réglages de l'alliance.
   *
   * @static
   * @method siteConvois
   * @return {Boolean}
   */
  static siteConvois() {
    return typeof OuafSuivi != "undefined" && !!OuafSuivi.site();
  }
  /**
   * Le mot de passe du site est-il à (re)mettre : aucun n'est enregistré, ou
   * le site l'a refusé à la dernière mise à jour du profil (tuto 1.197.0).
   *
   * @static
   * @method motDePasseARegler
   * @return {Promise<Boolean>}
   */
  static motDePasseARegler() {
    if (typeof OuafSuivi == "undefined") return Promise.resolve(false);
    return OuafSuivi.codeEnregistre().then(
      (code) => !code || (typeof ProfilConvois != "undefined" && ProfilConvois.motDePasseRefuse()),
    );
  }
  /**
   * Vue « Stats membres » et partage de ses données : joueur d'une alliance,
   * « Sans config alliance » décochée.
   *
   * @static
   * @method statsMembres
   * @return {Boolean}
   */
  static statsMembres() {
    return !!Utils.alliance && !Utils.sansConfigAlliance();
  }
  static suivis() {
    return $("#o_convoisMembres tbody tr[data-pseudo]").length;
  }
  /**
   * Lecture du Récapitulatif, d'après sa ligne Total : « … » en lecture, « ? »
   * site en erreur, « — » sans mot de passe, un nombre une fois lu.
   *
   * @static
   * @method etatListe
   * @return {String} "lue", "attente", "erreur", "code" ; "" sans Récapitulatif
   */
  static etatListe() {
    let $total = $("#o_convoisMembres .o_convoisTotalMontant");
    if (!$total.length) return "";
    let $p = $total.children("span.small");
    if (!$p.length) return "lue";
    let t = $p.text().trim();
    return t == "…" ? "attente" : t == "?" ? "erreur" : "code";
  }
  static tri() {
    return $("#o_convoisMembres .o_triIcone").text();
  }
  static formulaire() {
    return ["#pseudo_convoi", "#input_nbNourriture", "#input_nbMateriaux"]
      .map((s) => String($(s).val() || ""))
      .join("|");
  }
  /**
   * Formulaire de convoi rempli (destinataire et ressources), changé depuis `depart`.
   *
   * @static
   * @method convoiPret
   * @param {String} depart formulaire() au début de l'étape
   * @return {Boolean}
   */
  static convoiPret(depart) {
    let nombre = (s) => parseInt(String($(s).val() || "").replace(/\D/g, "")) || 0;
    return (
      !!String($("#pseudo_convoi").val() || "").trim() &&
      nombre("#input_nbNourriture") + nombre("#input_nbMateriaux") > 0 &&
      Tutoriel.formulaire() != depart
    );
  }
  /**
   * Destinataire de l'avance d'essai : ligne « Destinataire du convoi d'essai »
   * des réglages de l'alliance (aucun pseudo dans le code), jamais le joueur.
   *
   * @static
   * @method destinataireEssai
   * @return {String} "" sans ligne
   */
  static destinataireEssai() {
    let g = typeof ReglagesAlliance != "undefined" ? ReglagesAlliance.garde() : null,
      d = (g && g.reglages.convoiEssai[0]) || "";
    return d && d.toLowerCase() != Tutoriel._cle() ? d : "";
  }
  /**
   * Au clic du joueur : 1 matériau vers le destinataire de l'essai, comme un
   * montant du Récapitulatif ; c'est lui qui lance le convoi.
   *
   * @static
   * @method preparerEssai
   */
  static preparerEssai() {
    let d = Tutoriel.destinataireEssai();
    if (!d || !$("#input_nbMateriaux").length) return;
    $("#input_nbNourriture, #nbNourriture").val("");
    CommerceFzzz.remplirDestinataire(d);
    let total = Utils.ouvrieres || 0;
    CommerceFzzz.ecrireConvoi(1, Math.max(1, total - Math.min(total, Utils.terrain || 0)));
    if ($("#input_nbMateriaux").val() == "0")
      Tutoriel._note("Pas de matériau en stock : l'avance d'essai attendra ta prochaine récolte.");
  }
  /**
   * État du joueur : `propose` (notification déjà montrée, `proposeLe` à
   * l'horloge du serveur), `termines`, `parcours` en cours et son `etape`.
   * Proposition et parcours des versions 1.167 à 1.169.0 (sans `proposeLe`) oubliés.
   *
   * @static
   * @method etat
   * `file` : tutos de mise à jour à faire, l'un après l'autre ; `majVue` : dernière
   * version dont les tutos ont été mis en file.
   * @return {{propose: Boolean, proposeLe: Number|null, termines: Array<String>, parcours: String|null, etape: Number, vues: Array<Number>, file: Array<String>, majVue: String|null}}
   */
  static etat() {
    let t = Utils.lireStockage(CLE_TUTORIEL, {})[Tutoriel._cle()] || {},
      ouvert = Number.isFinite(t.proposeLe) && t.proposeLe > 0;
    return {
      propose: ouvert && !!t.propose,
      proposeLe: ouvert ? t.proposeLe : null,
      termines: Array.isArray(t.termines) ? t.termines.filter((id) => TUTORIELS[id]) : [],
      parcours: ouvert && TUTORIELS[t.parcours] ? t.parcours : null,
      etape: ouvert && Number.isInteger(t.etape) && t.etape >= 0 ? t.etape : 0,
      // étapes montrées dans ce parcours : la numérotation saute celles passées
      vues:
        ouvert && TUTORIELS[t.parcours] && Array.isArray(t.vues)
          ? t.vues.filter((j) => Number.isInteger(j))
          : [],
      file: Array.isArray(t.file)
        ? t.file.filter(
            (id, i) => TUTORIELS[id] && TUTORIELS[id].version && t.file.indexOf(id) == i,
          )
        : [],
      majVue: typeof t.majVue == "string" ? t.majVue : null,
    };
  }
  static _garder(etat) {
    try {
      let tous = Utils.lireStockage(CLE_TUTORIEL, {});
      tous[Tutoriel._cle()] = etat;
      localStorage.setItem(CLE_TUTORIEL, JSON.stringify(tous));
    } catch (e) {
      /* stockage indisponible : le parcours ne reprend pas d'une page à l'autre */
    }
  }
  static _cle() {
    return typeof monProfil != "undefined" && monProfil && monProfil.pseudo
      ? String(monProfil.pseudo).toLowerCase()
      : "";
  }
}
Tutoriel._numero = 0;
Tutoriel._cible = null;
Tutoriel._prefs = false;
Tutoriel._ecoute = null;
Tutoriel._image = 0;
Tutoriel._sens = 1;
Tutoriel._sondes = SONDES_CIBLE_TUTORIEL;
Tutoriel._attente = null;
Tutoriel._verifier = null;
Tutoriel._defile = -1;
Tutoriel._vers = 0;
Tutoriel._croix = 0;
/** @type {Array<{type: String, cible: any}>} */
Tutoriel._gestes = [];

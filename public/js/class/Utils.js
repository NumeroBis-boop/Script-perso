/*
 * Util.js
 * Hraesvelg
 **********************************************************************/

/**
 * Comptes à rebours en cours (cf. Utils.decreaseTime) : id de l'élément →
 * {fin (timestamp ms), format, chaqueSeconde, aZero}.
 */
const COMPTES_A_REBOURS = {};
let intervalleComptesARebours = null;

/**
 * Données globales du projet, de fourmizzz et des fonctions utilisables partout dans le code.
 *
 * @class Utils
 */
// Fzzz : nom de l'extension affiché aux joueurs (le nom technique, Fzzz, reste
// celui du dépôt, des clés de stockage et de l'identifiant Firefox)
// script utilisateur : nom du script installé (version d'essai « … - TEST »)
const NOM_EXTENSION =
  (typeof FZZZ_NOM_EXTENSION == "string" && FZZZ_NOM_EXTENSION) || "Extension OUAF";
// titre de l'encadré de synthèse recréé hors Compte+ (et de son bascule radar)
const TITRE_SYNTHESE = "Synthèse";
// seul serveur des versions 1.42 à 1.125 : ses clés du stockage de l'extension
// sont restées sans suffixe (Utils.cleServeur)
const SERVEUR_CLES_SANS_SUFFIXE = "s5";
// case « Sans config alliance » (Préférences → Partage de données), par serveur
const CLE_SANS_CONFIG_ALLIANCE = "fzzz_sansConfigAlliance";

// Fzzz : champs jQuery UI « spinner » : nombres affichés et relus à la
// française, quelle que soit la langue du navigateur. Le widget délègue à
// Globalize dès qu'un numberFormat est donné ; le format « i » qu'utilisait
// l'extension partout affichait via toLocaleString() (« 1.804 » en allemand,
// « 1'804 » en suisse, « 9,1 » en français pour un décimal) mais relisait en
// culture « en », celle par défaut (1.804, NaN, 91 : les flèches multipliaient
// le ratio par dix). Ici, sans numberFormat : culture française fixe
// (« 1 804 000 », « 9,1 »), autant de décimales que le nombre en a, et la
// relecture accepte « 9,1 » comme « 9.1 » (le point n'est pas un séparateur en
// français). Un numberFormat explicite (« d2 » : niveau sur deux chiffres)
// passe à Globalize en culture française.
if (typeof $ != "undefined" && $.ui && $.ui.spinner && typeof Globalize != "undefined")
  $.widget("ui.spinner", $.ui.spinner, {
    _format(value) {
      if (typeof value != "number" || !isFinite(value)) return this._super(value);
      let format = this.options.numberFormat;
      if (!format) {
        let [, decimales = ""] = String(Math.round(value * 1e4) / 1e4).split(".");
        format = "n" + decimales.length;
      }
      return Globalize.format(value, format, "fr");
    },
    _parse(val) {
      if (typeof val == "string" && val !== "") val = Globalize.parseFloat(val, 10, "fr");
      return val === "" || isNaN(val) ? null : val;
    },
  });

// tableaux DataTables
if (typeof $ != "undefined" && $.fn && $.fn.dataTable) {
  // textes de la bibliothèque et de ses boutons en français (« Copy », « No data
  // available in table » sinon) ; un tableau peut préciser les siens (`language`)
  $.extend(true, $.fn.dataTable.defaults, {
    language: {
      emptyTable: "Aucune donnée",
      zeroRecords: "Aucun résultat",
      search: "Rechercher : ",
      lengthMenu: "Afficher _MENU_ lignes",
      info: "Lignes _START_ à _END_ sur _TOTAL_",
      infoEmpty: "Aucun enregistrement",
      infoFiltered: "(Filtré par _MAX_ enregistrements)",
      thousands: " ",
      loadingRecords: "Chargement…",
      processing: "Traitement…",
      paginate: { first: "Début", previous: "Préc.", next: "Suiv.", last: "Fin" },
      aria: {
        sortAscending: " : trier par ordre croissant",
        sortDescending: " : trier par ordre décroissant",
      },
      buttons: {
        copy: "Copier",
        copyTitle: "Copie du tableau",
        copySuccess: { 0: "Aucune ligne copiée", 1: "1 ligne copiée", _: "%d lignes copiées" },
        copyKeys:
          "Appuie sur <i>Ctrl</i> ou <i>⌘</i> + <i>C</i> pour copier le tableau.<br><br>Pour annuler, clique sur ce message ou appuie sur Échap.",
        csv: "CSV",
        excel: "Excel",
        colvis: "Colonnes",
        colvisRestore: "Rétablir les colonnes",
        collection: "Plus",
        pageLength: { "-1": "Afficher toutes les lignes", _: "Afficher %d lignes" },
      },
    },
  });
  // export CSV : Excel en français sépare les colonnes par « ; » et, sans marque
  // UTF-8 en tête du fichier, lit les accents de travers (« Ã© » pour « é »)
  if ($.fn.dataTable.ext.buttons && $.fn.dataTable.ext.buttons.csvHtml5)
    Object.assign($.fn.dataTable.ext.buttons.csvHtml5, { fieldSeparator: ";", bom: true });
}

// affichages ajoutés par l'extension ; seuls ceux d'AFFICHAGES_REGLABLES ont une case dans les Préférences
const AFFICHAGES_FZZZ = {
  horloge: "Horloge du serveur au-dessus de l'encart « S5 pseudo »",
  journal: "Boîte « Journal » sous « Extension OUAF » (étapes et erreurs à copier)",
  rapprocherEncadres: "Encadrés « S5 pseudo » et Compte+ rapprochés dans la colonne de gauche",
  radar: "Boîte radar des joueurs et alliances surveillés (Compte+ : dans l'encart Compte+ du jeu)",
  jaugeTdc: "Jauge du TdC en rouge dans la barre d'infos quand du terrain est découvert",
  infobulleRessources:
    "Info-bulles Nourriture et Matériaux de la barre d'infos : capacité de l'entrepôt et place libre",
  remplissageEntrepots:
    "Temps avant que les entrepôts soient pleins (ou avant la famine), sous la nourriture et les matériaux de l'encart « S5 pseudo » et dans leur info-bulle, en rouge à moins de 8 h (toutes les pages)",
  bilanRecolte:
    "Bilan de la récolte du jour sous le bloc « Récoltes » de la page Ressources : armée, pillage subi et pillage de tes colonies comptés",
  menuCarte: "Entrée « Carte » dans le menu Alliance",
  styleFormulaires:
    "Style des champs du jeu : cases à cocher et boutons radio alignés, champs nombre élargis, boutons inactifs grisés",
  nouveautes: "Notification des nouveautés après une mise à jour",
  rappelExport:
    "Rappel « Export des chasses à faire » à partir du mercredi et du dimanche 22h (rôle Chasseur)",
  rentabilite:
    "Bandeaux « rentabilité du niveau supérieur » (et Étable à pucerons dans Construction)",
  messagerieCouleurs: "Couleurs des titres par type de message",
  messagerieCopie: "Icônes de copie des rapports",
  messagerieAnalyse: "Boutons « Analyser » sous les rapports",
  messagerieExport:
    "Boutons « Exporter mes chasses » et « Exporter mes RC » dans la messagerie (Google Sheet de l'alliance ; toujours dans l'onglet « Partage de données »)",
  messagerieRanger:
    "Rangement des messages dans les dossiers Commerce, Chasse, Combat et Conversation à l'ouverture",
  messagerieCompacte: "Liste compacte : un message par ligne, titre coupé (en entier au survol)",
  messagerieNonLus: "Pastille bleue « ● » devant les messages non lus",
  messagerieMiseEnForme:
    "Hors Compte+ : couleur et boutons de mise en forme (gras, italique, lien, pseudo…) pour écrire",
  messagerieSmileys: "Hors Compte+ : listes de smileys et flèches pour passer de l'une à l'autre",
  messagerieSmileysAlliance:
    "Bouton « Smileys » des messages à écrire (nouveau message, réponses) : les smileys du sujet « Smileys de l'alliance » du forum caché, leurs codes {nom} remplacés par les images à l'envoi",
  lancerPartager: "Bouton « Lancer + partager » (page d'attaque)",
  sonder: "Boutons « Sonder » et « Synchro sonde » (page d'attaque)",
  synchroniser:
    "Bouton « Synchroniser » : compte à rebours pour une arrivée à la minute pleine (page d'attaque)",
  couleurAttaquer:
    "Couleur du bouton « Attaquer » du jeu selon le lieu visé : vert terrain, orange dôme, rouge loge",
  couleurLieu:
    "Couleur de la liste déroulante du lieu visé et de ses choix (page d'attaque) : vert terrain, orange dôme, rouge loge",
  trajet: "Ligne « Temps de trajet » (page d'attaque)",
  retourArmee: "Ligne « Votre armée rentrera le … (RC : …) » (page d'attaque)",
  statArmee:
    "Info-bulle des statistiques de l'armée choisie (vie, attaque, défense, nombre) au survol du tableau des unités (page d'attaque)",
  lanceurFlood: "Bloc « Lanceur de Flood » (page d'attaque)",
  floodImpact:
    "Lanceur de Flood : ton TdC et celui de la cible à l'impact (lien « Calculer le TdC à l'impact ») et le TdC actuel (« Relire » le relit), un clic les met dans leur champ",
  ennemisFiltre:
    "Bloc « Filtrer la liste » de la page Ennemies (filtre, « Charger toutes les pages », « Afficher tous les joueurs »)",
  ennemisTemps: "Colonne « Temps » (temps de trajet) de la page Ennemies",
  syntheseChasses: "Synthèse des chasses en cours",
  lanceurChasse: "Lanceur de chasses (page Ressources)",
  lanceurChasseJsnMin:
    "Colonne « JSN min » du tableau des chasses du lanceur : JSN à envoyer au moins dans chaque chasse (ses pertes max estimées)",
  chassesAnnulerTout: "Bouton « Annuler toutes les chasses »",
  affectationOuvrieres:
    "Affectation des ouvrières préparée à l'ouverture de la page Ressources : choix « Ratio », ligne « Répartition » et champs préremplis",
  ressourcesMax: "Hors Compte+ : flèches « max » à côté des champs Nourriture et Matériaux",
  chassesRetour: "Hors Compte+ : « Retour le … » sous chaque chasse en cours",
  armeeMiseEnPage:
    "Page Armée en mise en page allégée : textes d'aide du jeu retirés, « Déplacer son armée » resserré, noms courts TdC / Dôme / Loge, blocs à égale distance",
  armeeTotalUnites: "Nombre total d'unités dans le titre « Troupes en Garnison »",
  replacerArmee: "Bouton « Replacer l'armée » (page Armée)",
  armeeHof: "Ligne « Temps HOF » et « Temps relatif » sous les troupes",
  armeeStatistiques:
    "Dépliant « Statistiques » sous les troupes de la page Armée (vie, attaque, défense ; HB et AB)",
  armeeAttaquesRestantes:
    "Nombre d'attaques en cours et d'attaques restantes dans le titre « Attaque(s) en cours »",
  listeAttaques:
    "Bloc « Mes attaques en cours » (page Armée) : mes attaques, mes chasses et les floods partagés sur moi, avec la variation de mon TdC",
  armeeFleches: "Hors Compte+ : flèches pour déplacer une troupe d'un lieu à l'autre",
  armeeLignes: "Hors Compte+ : lignes Vie, Attaque, Défense et Consommation par lieu",
  arriveeRenforts:
    "Hors Compte+ : heure d'arrivée sous les renforts de la liste « Attaque(s) en cours » du jeu (pages Armée et d'attaque)",
  profilPartages: "Évolution du TdC avec les chasses et floods partagés",
  profilRetour: "Lignes « Retour le » et « Rapport » (attaque lancée maintenant vers ce joueur)",
  profilTrajet: "Hors Compte+ : ligne « Temps de trajet »",
  profilSurveiller: "Lien « Surveiller ce joueur » (boîte radar)",
  membresEtats:
    "Membres de l'alliance : nombre de membres par état (actifs, vacances, inactifs, bannis, colonisés)",
  membresEpees:
    "Membres de l'alliance : épées de portée à côté du terrain, quand le jeu n'en affiche pas",
  membresTableau:
    "Membres de l'alliance : tableau triable, vues « Standard » et « Temps de trajet », recherche, totaux sous le tableau",
  membresFloods:
    "Membres de l'alliance : vue « Floods et chasses en cours » (colonnes et info-bulle de l'évolution du TdC)",
  membresCarte: "Membres de l'alliance : « Carte de l'alliance » (menu Alliance → Carte)",
  membresMoi: "Membres de l'alliance : ta ligne en surbrillance",
  // colonnes de la vue « Floods et chasses en cours » (MEMBRES_COLONNES_FLOODS)
  membresFloodsRang: "Rang",
  membresFloodsPseudo: "Pseudo",
  membresFloodsTdc: "TdC actuel",
  membresFloodsDernier: "Date dernier mouvement",
  membresFloodsTotal: "Variation totale de TdC",
  membresFloodsProchain: "Date du prochain mouvement",
  membresFloodsVariation: "Prochaine variation de TdC",
  membresFloodsFinal: "TdC final",
  membresFloodsTrajet: "Temps de trajet (à ta Vitesse d'attaque)",
  membresFloodsRetour:
    "Retour d'une attaque lancée au chargement de la page (comme la vue « Temps de trajet »)",
  membresFloodsEtat: "État de la colonie (colonne « Etat » du jeu)",
  // colonnes de la page « Ennemis » du menu Guerre (ENNEMIS_COLONNES)
  guerreEnnemisRang: "Rang",
  guerreEnnemisTdc: "TdC actuel",
  guerreEnnemisDernier: "Date dernier mouvement",
  guerreEnnemisTotal: "Variation totale de TdC (nos floods sur lui)",
  guerreEnnemisProchain: "Date du prochain mouvement",
  guerreEnnemisVariation: "Prochaine variation de TdC",
  guerreEnnemisFinal: "TdC final",
  guerreEnnemisTrajet: "Temps de trajet (à ta Vitesse d'attaque)",
  guerreEnnemisRetour: "Retour (arrivée d'une attaque lancée maintenant)",
  evolutionEnCours:
    "Tableau « Construction(s) / Recherche(s) en cours » à la place des lignes du jeu",
  retourAnnuler: "Lien « Retour » à côté de « Je confirme » quand on annule",
  laboBordures: "Lignes de Construction et du Laboratoire sans bordure",
  laboInfobulles: "Conseils sous « Bouclier Thoracique » et « Armes » (page Laboratoire)",
  reineBonus: "Hors Compte+ : vie et dégâts « Avec bonus » au clic sur l'icône d'une unité",
  reinePonte:
    "Hors Compte+ : formulaire de ponte par nombre, durée ou nourriture, avec un curseur de 1 à 7 jours",
  reineNombre: "Hors Compte+ : nombre d'unités possédées à côté de chaque nom",
  classementTableau:
    "Tableau des membres d'une alliance : tri, recherche, exports et totaux (cadre du classement retiré)",
  classementIcones: "Hors Compte+ : épée d'attaque et bouclier de défense selon la portée",
  classementSurveiller: "Bouton « Surveiller / Ignorer » l'alliance (boîte radar)",
  chatCiter: "Lien « citer » dans chaque message",
  chatCouleur: "Choix de la couleur du texte (remplace le bouton du jeu)",
  chatMiseEnForme:
    "Hors Compte+ : boutons de mise en forme (taille, gras, italique, lien, pseudo…)",
  chatSmileys: "Hors Compte+ : listes de smileys et flèches pour passer de l'une à l'autre",
  chatMesGif:
    "Bouton « GIF » des chats (alliance et général), liste « Mes GIF » : les GIF que tu as envoyés avec [img]",
  chatGifAlliance:
    "Bouton « GIF » des chats (alliance et général), liste « GIF de l'alliance » : ceux du sujet du même nom du forum caché",
  chatSmileysAlliance:
    "Bouton « Smileys » des chats (alliance et général) : les smileys du sujet « Smileys de l'alliance » du forum caché, leurs codes {nom} remplacés par les images à l'envoi",
  forumGif:
    "Bouton « GIF » du forum de l'alliance (nouveau sujet, réponse, modification) : listes « Mes GIF » et « GIF de l'alliance », comme dans les chats",
  forumSmileysAlliance:
    "Bouton « Smileys » du forum de l'alliance : les smileys du sujet « Smileys de l'alliance », leurs codes {nom} remplacés par les images à l'envoi",
  forumSection:
    "Bouton pour créer la section cachée du partage des chasses, quand elle n'existe pas encore",
  menuRapide:
    "Menu rapide : bloc hors Compte+ ; en Compte+, cases du jeu cochées comme dans ce navigateur",
};

// Fzzz : couleur des titres de la messagerie par type de message, réglable
// dans Préférences → Messagerie (couleur vide : celle du jeu)
const COULEURS_MESSAGES = {
  defense: { libelle: "Combat en défense", classe: "o_titreDefense", defaut: "#b42318" },
  attaque: { libelle: "Combat en attaque", classe: "o_titreAttaque", defaut: "#287a36" },
  chasse: { libelle: "Chasse", classe: "o_titreChasse", defaut: "#000000" },
  convoi: { libelle: "Convoi", classe: "o_titreConvoi", defaut: "#7137a8" },
  autre: { libelle: "Autres messages", classe: "o_titreAutre", defaut: "#ffffff" },
};

// affichages de la page Convois ; ceux d'AFFICHAGES_REGLABLES se règlent dans Préférences → Convois
const AFFICHAGES_CONVOIS = {
  convoisInfoEtable: "Ligne « Niveau d'étable, 1 ouvrière peut transporter… »",
  convoisArrondir: "Liens « arrondir… » des quantités de nourriture et de matériaux",
  convoisRetour: "Heure de retour de chaque convoi en cours (hors Compte+)",
  convoisRecherche: "Recherche du destinataire pendant la saisie (hors Compte+)",
  convoisMembres:
    "Bloc « Récapitulatif » sous les convois en cours (convoi à faire, temps de trajet, horaire de retour)",
  convoisSuiviLignes:
    "Suivi des convois devant chaque convoi : « ✅ Enregistré » ou bouton « 📤 Envoyer au suivi »",
  convoisColonnes:
    "Convois en cours en deux colonnes : le suivi des convois à gauche, le texte replié à droite (« Annuler » jamais près d'un bouton d'envoi)",
  convoisSansReceptionBarree: "Sa ligne barrée",
  convoisSansReceptionRouge: "Sa ligne en rouge",
  convoisSansReceptionColonne: "Colonne « Statut des stocks »",
  convoisLancementOptimise:
    "Ligne « Prochain lancement optimisé » entre les convois en cours et le Récapitulatif",
};
// marques du Récapitulatif pour un joueur qui ne veut pas de convois, cumulables
// (demande du mainteneur) ; dans cet ordre dans Préférences → Convois
const MARQUES_SANS_RECEPTION = [
  "convoisSansReceptionBarree",
  "convoisSansReceptionRouge",
  "convoisSansReceptionColonne",
];

// retard au hasard des heures partagées dans le forum : réglage du joueur au
// plus (règle du mainteneur, 09/12/2026 ; 59 min avant), lu par Joueur et
// PartageChasses
const DECALAGE_REGLABLE_MAX = 30;
// Fzzz : seuils (s) du paramètre « alertePonte », dans l'ordre de ses choix
const SEUILS_ALERTE_PONTE = [0, 900, 1800, 3600, 7200, 14400, 28800, 43200, 57600, 86400];
// affichages réglables dans les Préférences (liste du mainteneur, 14/11/2026),
// avec leur état par défaut ; les autres sont toujours montrés, un choix
// enregistré par une version précédente est oublié (oublierAffichagesFixes)
const AFFICHAGES_REGLABLES = {
  horloge: true,
  // notes de mise à jour : décochée par défaut (mainteneur, 22/12/2026)
  nouveautes: false,
  remplissageEntrepots: true,
  bilanRecolte: true,
  affectationOuvrieres: true,
  armeeMiseEnPage: true,
  replacerArmee: true,
  armeeStatistiques: true,
  listeAttaques: true,
  couleurAttaquer: true,
  statArmee: true,
  lanceurFlood: true,
  // messagerie : tout décoché par défaut sauf les smileys (règle du mainteneur) ;
  // GIF et smileys de l'alliance, sans case : toujours montrés (mainteneur, 06/12/2026)
  messagerieCouleurs: false,
  messagerieCopie: false,
  messagerieAnalyse: false,
  messagerieExport: false,
  messagerieRanger: false,
  messagerieCompacte: false,
  messagerieNonLus: false,
  messagerieMiseEnForme: false,
  messagerieSmileys: true,
  membresTableau: true,
  membresFloods: true,
  membresMoi: true,
  // colonnes de la vue « Floods et chasses en cours » : la liste du mainteneur
  // (14/11/2026) ; cochées par défaut celles de sa capture du 06/12/2026
  membresFloodsRang: false,
  membresFloodsPseudo: true,
  membresFloodsTdc: true,
  membresFloodsDernier: true,
  membresFloodsTotal: true,
  membresFloodsProchain: false,
  membresFloodsVariation: false,
  membresFloodsFinal: true,
  membresFloodsTrajet: false,
  membresFloodsRetour: true,
  membresFloodsEtat: false,
  // colonnes de la page « Ennemis » du menu Guerre (mêmes défauts que la vue
  // « Floods et chasses en cours » de la page Membres)
  guerreEnnemisRang: false,
  guerreEnnemisTdc: true,
  guerreEnnemisDernier: false,
  guerreEnnemisTotal: false,
  guerreEnnemisProchain: false,
  guerreEnnemisVariation: false,
  guerreEnnemisFinal: false,
  guerreEnnemisTrajet: true,
  guerreEnnemisRetour: true,
  rappelExport: true,
  lanceurChasse: true,
  // colonne du tableau des chasses, masquée par défaut (mainteneur, 09/12/2026)
  lanceurChasseJsnMin: false,
  convoisSuiviLignes: true,
  // les trois marques du Récapitulatif (demande du mainteneur, 20/11/2026)
  convoisSansReceptionBarree: true,
  convoisSansReceptionRouge: true,
  convoisSansReceptionColonne: true,
  // décochée par défaut, pour tous les joueurs (demande du mainteneur, 19/12/2026)
  convoisLancementOptimise: false,
};
// colonnes au choix de la vue « Floods et chasses en cours » de la page Membres,
// dans l'ordre où la vue les montre (cases de Préférences → Alliance)
const MEMBRES_COLONNES_FLOODS = [
  "membresFloodsRang",
  "membresFloodsPseudo",
  "membresFloodsTdc",
  "membresFloodsDernier",
  "membresFloodsTotal",
  "membresFloodsProchain",
  "membresFloodsVariation",
  "membresFloodsFinal",
  "membresFloodsTrajet",
  "membresFloodsRetour",
  "membresFloodsEtat",
];
// page où l'extension est désactivée (onglet « Pages » des Préférences, + id de PAGES_EXTENSION)
const CLE_ORIGINE = "fzzz_origine_";
// affichages qui ne dépendent pas de la page courante : coupés avec « Toutes les pages »
const AFFICHAGES_ONGLET = {
  horloge: "General",
  journal: "General",
  rapprocherEncadres: "General",
  radar: "General",
  jaugeTdc: "General",
  infobulleRessources: "General",
  remplissageEntrepots: "General",
  bilanRecolte: "Ressources",
  menuCarte: "General",
  styleFormulaires: "General",
  nouveautes: "General",
  rappelExport: "General",
};
// « me le rappeler plus tard » : alerte de ponte muette jusqu'à cette date (ms)
const CLE_ALERTE_PONTE_MUETTE = "fzzz_alertePonteMuette";
// fin de la file de ponte lue sur la page Reine : {fin (ms, horloge du PC), lu (ms)}
const CLE_FIN_PONTE = "fzzz_finPonte";
// la page Reine n'est relue que si la fin connue approche du seuil d'alerte
// (marge) ou si elle date (une ponte annulée ailleurs n'y figure pas)
const MARGE_RELECTURE_PONTE = 10 * 60000;
const VALIDITE_FIN_PONTE = 30 * 60000;
// la croix masque le bandeau ce temps (min) ; ensuite, il ne revient que si la
// page Reine relue montre toujours une fin de ponte sous le seuil
const MINUTES_MASQUAGE_PONTE = 10;
// écart (px) entre le menu principal du jeu et le bandeau d'alerte de ponte
const ECART_SOUS_MENU = 6;
/** Déclenché sur document quand l'horloge passe sous la barre du menu du jeu, ou en sort. */
const EVENEMENT_HORLOGE_PLACEE = "o_horlogePlacee";
/** Noms des unités dans l'ordre de NOM_UNITE, sous la forme de Utils.cleUnite. */
const CLES_UNITES = [
  "ouvriere",
  "jeune soldate naine",
  "soldate naine",
  "naine d'elite",
  "jeune soldate",
  "soldate",
  "concierge",
  "concierge d'elite",
  "artilleuse",
  "artilleuse d'elite",
  "soldate d'elite",
  "tank",
  "tank d'elite",
  "tueuse",
  "tueuse d'elite",
];

class Utils {
  /**
   * Renvoie le serveur sur lequel joue le joueur.
   *
   * @static
   * @method serveur
   * @return {String} le serveur en cours.
   */
  static get serveur() {
    return location.hostname.split(".")[0].toUpperCase();
  }
  /**
   * Clé du stockage de l'extension ou du gestionnaire de scripts, commun à tous
   * les serveurs, au contraire du localStorage du jeu : une par serveur (un même
   * pseudo sur deux serveurs n'en mélange pas les données), celle d'avant sur le
   * serveur des versions qui ne marchaient que sur lui.
   *
   * @static
   * @method cleServeur
   * @param {String} cle
   * @return {String}
   */
  static cleServeur(cle) {
    let serveur = location.hostname.split(".")[0].toLowerCase();
    return serveur == SERVEUR_CLES_SANS_SUFFIXE ? cle : `${cle}_${serveur}`;
  }
  /**
   * AntLeaks ne référence que le serveur s4 : ailleurs, ses liens mèneraient
   * à des joueurs/alliances homonymes d'un autre serveur.
   *
   * @static
   * @method antleaksDisponible
   * @return {Boolean}
   */
  static get antleaksDisponible() {
    return Utils.serveur === "S4";
  }
  /**
   *
   */
  static get alliance() {
    return $("#tag_alliance").text();
  }
  /**
   * Case « Sans config alliance » de Préférences → Partage de données, gardée
   * dans le localStorage du jeu, donc par serveur : ni réglages d'alliance, ni
   * lecture ou écriture du forum de l'alliance, ni partages.
   *
   * @static
   * @method sansConfigAlliance
   * @return {Boolean}
   */
  static sansConfigAlliance() {
    try {
      return localStorage.getItem(CLE_SANS_CONFIG_ALLIANCE) == "1";
    } catch (e) {
      return false;
    }
  }
  /**
   * @static
   * @method choisirSansConfigAlliance
   * @param {Boolean} coche
   */
  static choisirSansConfigAlliance(coche) {
    try {
      if (coche) localStorage.setItem(CLE_SANS_CONFIG_ALLIANCE, "1");
      else localStorage.removeItem(CLE_SANS_CONFIG_ALLIANCE);
    } catch (e) {}
  }
  /**
   * Le joueur connecté reçoit-il les fonctions encore en test (ligne « Testeur »
   * des réglages de l'alliance, dernière lecture gardée) ? Faux sans pseudo,
   * sans lecture ou avec « Sans config alliance ».
   *
   * @static
   * @method estTesteur
   * @return {Boolean}
   */
  static estTesteur() {
    return (
      typeof monProfil != "undefined" &&
      !!monProfil &&
      !!monProfil.pseudo &&
      ReglagesAlliance.estTesteur(monProfil.pseudo)
    );
  }
  /**
   * Renvoie si le joueur à du compte plus.
   *
   * @static
   * @method comptePlus
   * @return {Boolean} Vrai si le joueur a du compte plus, faux sinon.
   */
  static get comptePlus() {
    return $("#menuComptePlus a.boutonStatJoueur").length &&
      $("#menuComptePlus a.boutonStatJoueur").text() == "Stat"
      ? true
      : false;
  }
  /**
   * Niveau d'Étable à pucerons du joueur, lu sur la page Construction.
   *
   * @static
   * @method niveauEtable
   * @return {Number|null} null : inconnu (page Construction pas encore lue dans ce navigateur)
   */
  static niveauEtable() {
    // rang de « Etable à pucerons » dans CONSTRUCTION (content.js)
    let n = ((monProfil && monProfil.niveauConstruction) || [])[11];
    return Number.isInteger(n) && n >= 0 ? n : null;
  }
  /**
   * Ressources qu'une ouvrière porte en convoi : 10 + niveau d'Étable à
   * pucerons / 2 ; niveau inconnu : celles du niveau 0, jamais plus qu'elle
   * ne porte.
   *
   * @static
   * @method parOuvriere
   * @param {Number|null} [niveau] niveau de l'Étable, celui de la page Construction par défaut
   * @return {Number}
   */
  static parOuvriere(niveau = Utils.niveauEtable()) {
    return 10 + (niveau || 0) / 2;
  }
  /**
   * Renvoie le terrain du joueur en cm².
   *
   * @static
   * @method tag
   * @return {Integer} le de nombre de cm².
   */
  static get terrain() {
    return parseInt($("#quantite_tdc").text());
  }
  /**
   * Cible attaquable par le lanceur : TdC de la moitié au triple du sien,
   * compris ; la seule définition de la portée (tests/portee.test.ts).
   *
   * @static
   * @method aPortee
   * @param {Number} tdcCible
   * @param {Number} tdcLanceur
   * @return {Boolean}
   */
  static aPortee(tdcCible, tdcLanceur) {
    let b = Utils.bornesPortee(tdcLanceur);
    return tdcCible >= b.min && tdcCible <= b.max;
  }
  /**
   * @static
   * @method bornesPortee
   * @param {Number} tdcLanceur
   * @return {{min: Number, max: Number}} une cible est à portée quand son TdC est entre les deux, compris
   */
  static bornesPortee(tdcLanceur) {
    // moitié comprise : vérifié sur le RC du 05/11/26 (54 865 cm² face à 109 730,
    // conquis 10 973) ; triple compris : la page « Flood TdC » du Compte+ (choix du
    // mainteneur, 19/11/26), la page Ennemies montrait triple − 1 (observations-s5.md)
    return { min: tdcLanceur / 2, max: tdcLanceur * 3 };
  }
  /**
   * Échappe un texte venu du jeu, du forum ou d'un autre joueur avant de
   * l'insérer comme HTML : sans cela, une ligne de forum contenant une balise
   * serait exécutée dans la page de chaque lecteur.
   *
   * @static
   * @method echapper
   */
  static echapper(texte) {
    return String(texte ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  }
  /**
   * Valeur JSON du localStorage, ou `defaut` si elle est absente, vide ou
   * illisible (une valeur abîmée ne doit pas bloquer l'extension).
   *
   * @static
   * @method lireStockage
   */
  static lireStockage(cle, defaut = {}) {
    try {
      return JSON.parse(localStorage.getItem(cle)) || defaut;
    } catch (e) {
      return defaut;
    }
  }
  /**
   * Renvoie le nombre d'ouvrières.
   *
   * @static
   * @method ouvrieres
   * @return {Integer} le nombre d'ouvriére.
   */
  static get ouvrieres() {
    return parseInt($("#nb_ouvrieres").text());
  }
  /**
   * Renvoie le nombre de nourritures en stock dans l'entrepot.
   *
   * @static
   * @method nourriture
   * @return {Integer} le quantité de nourritures.
   */
  static get nourriture() {
    return parseInt($("#nb_nourriture").text());
  }
  /**
   * Matériaux en stock, tels que l'encart « S5 Pseudo » les affiche : le
   * nombre caché de la page peut le dépasser de 1 (stock à virgule, arrondi
   * d'un côté et tronqué de l'autre), et le jeu n'en envoie pas plus qu'il
   * n'en affiche.
   *
   * @static
   * @method materiaux
   * @return {Integer} la quantité de matériaux, NaN si elle ne se lit pas
   */
  static get materiaux() {
    let cache = parseInt($("#nb_materiaux").text()),
      affiche = parseInt(
        $("#boiteInfo .icone_materiaux_boite_info")
          .siblings(".texte_ligne_boite_info")
          .text()
          .replace(/\D/g, ""),
      );
    if (isNaN(affiche)) return cache;
    return isNaN(cache) ? affiche : Math.min(cache, affiche);
  }
  /**
   * Calcul des quantités de ressources commandées - fdthierry
   */
  static calculQuantite(evo_commande) {
    switch (true) {
      // cas Champi
      case evo_commande == 0:
        return [
          0,
          COUT_CONSTUCTION[evo_commande] *
            Math.pow(1.85, monProfil.niveauConstruction[evo_commande]),
        ];
      // cas construction
      case evo_commande > 0 && evo_commande < 13:
        return [
          0,
          COUT_CONSTUCTION[evo_commande] * Math.pow(2, monProfil.niveauConstruction[evo_commande]),
        ];
      // cas recherche
      case evo_commande >= 13 && evo_commande < 23:
        return [
          COUT_RECHERCHE_POM[evo_commande - 13] *
            Math.pow(2, monProfil.niveauRecherche[evo_commande - 13]),
          COUT_RECHERCHE_BOI[evo_commande - 13] *
            Math.pow(2, monProfil.niveauRecherche[evo_commande - 13]),
        ];
      default:
        return [0, 0];
    }
  }
  /**
   *
   */
  static arrondiQuantite(val) {
    if (val > 10000000000) return Math.floor(val / 1000000000) * 1000000000;
    if (val > 10000000) return Math.floor(val / 1000000) * 1000000;
    if (val > 1000) return Math.floor(val / 1000) * 1000;
    return val;
  }
  /**
   * Nombre écrit à la française, « 1 234,5 » : toFixed() et String() donnent
   * « 1234.5 ». Décimales facultatives : « 12 » plutôt que « 12,0 ».
   *
   * @static
   * @method decimal
   * @param {Number} n
   * @param {Number} [decimales]
   * @param {Boolean} [facultatives]
   * @return {String}
   */
  static decimal(n, decimales = 0, facultatives = false) {
    let d = "0".repeat(decimales);
    return numeral(n).format(decimales ? `0,0.${facultatives ? `[${d}]` : d}` : "0,0");
  }
  /**
   * Formate un nombre en version courte : 950, 12,3k, 1,5M, 2G, 3,2T, puis P et
   * E, que numeral ne connaît pas (il afficherait 1000T).
   *
   * @static
   * @method nombreCourt
   * @param {Number} val
   * @return {String} La chaine formatée.
   */
  static nombreCourt(val) {
    if (Math.abs(val) >= 1e18) return numeral(val / 1e18).format("0.[0]") + "E";
    if (Math.abs(val) >= 1e15) return numeral(val / 1e15).format("0.[0]") + "P";
    return numeral(val).format("0.[0]a");
  }
  /**
   * Durée avec les secondes, toujours affichées : « 8h 05m 03s ».
   *
   * @static
   * @method duree
   * @param {Number} secondes
   * @return {String}
   */
  static duree(secondes) {
    let s = Math.round(secondes),
      j = Math.floor(s / 86400),
      h = Math.floor((s % 86400) / 3600),
      m = Math.floor((s % 3600) / 60),
      deux = (n) => String(n).padStart(2, "0");
    return `${j ? j + "J " : ""}${h}h ${deux(m)}m ${deux(s % 60)}s`;
  }
  /**
   * Formate un nombre entier en temps.
   *
   * @static
   * @method intToTime
   * @param {Integer} val
   * @return {String} La chaine formatée.
   */
  static intToTime(val) {
    if (!val) return "0 sec";
    let temps = moment
      .duration(val, "s")
      .format("Y[A ]d[J ]h[h ]m[m ]s[s]")
      .split(" ")
      .filter((elt) => {
        return parseInt(elt);
      })
      .join(" ");
    // Sous la seconde (une unité rapide avec un haut niveau de ponte) tous les
    // morceaux valent 0 et sont filtrés, ce qui laissait le temps de ponte vide.
    return temps || numeral(val).format("0.[00]") + "s";
  }
  /**
   * Convertit une chaine de caractere en entier.
   *
   * @static
   * @method timeToInt
   * @param {String} val
   * @return {Integer} le nombre de seconde correspondant la chaine.
   */
  static timeToInt(val) {
    let regexp = new RegExp("((\\d+)J ?)?\\s*((\\d+)h ?)?\\s*((\\d+)m ?)?\\s*((\\d+)s)?\\s*", "i"),
      duree = 0,
      sec,
      minute,
      heure,
      jour;
    if ((sec = val.replace(regexp, "$8"))) duree += ~~sec;
    if ((minute = val.replace(regexp, "$6"))) duree += ~~minute * 60;
    if ((heure = val.replace(regexp, "$4"))) duree += ~~heure * 3600;
    if ((jour = val.replace(regexp, "$2"))) duree += ~~jour * 86400;
    return duree;
  }
  /**
   * Minute du RC d'un événement dans `temps` secondes, compté depuis `depart`
   * (par défaut l'heure du serveur ; Horloge.clic() pour une action lancée
   * maintenant, latence comprise).
   *
   * @static
   * @method roundMinute
   * @param {Number} temps secondes
   * @param {Object} depart moment de départ
   * @return {Object} minute du RC
   */
  static roundMinute(temps, depart = Horloge.serveur()) {
    return Utils.minuteRC(moment(depart).add(temps, "s"));
  }
  /**
   * Un affichage ajouté par l'extension est-il activé ? Ceux de
   * AFFICHAGES_REGLABLES suivent leur case des Préférences (état par défaut
   * tant qu'elle n'a pas été changée) ; les autres sont toujours montrés.
   *
   * @static
   * @method affichage
   * @param {String} cle clé de AFFICHAGES_FZZZ ou AFFICHAGES_CONVOIS
   * @return {Boolean}
   */
  static affichage(cle) {
    if (AFFICHAGES_ONGLET[cle] && Utils.origine(AFFICHAGES_ONGLET[cle])) return false;
    return Utils.affichageCoche(cle);
  }
  /**
   * État de la case d'un affichage, sans tenir compte des pages désactivées.
   *
   * @static
   * @method affichageCoche
   * @param {String} cle
   * @return {Boolean}
   */
  static affichageCoche(cle) {
    let defaut = AFFICHAGES_REGLABLES[cle] !== false;
    try {
      let v = localStorage.getItem("fzzz_affichage_" + cle);
      return v == null ? defaut : v != "0";
    } catch (e) {
      return defaut;
    }
  }
  /**
   * Oublie les choix enregistrés des affichages qui n'ont plus de case dans
   * les Préférences : ils reprennent leur état par défaut (règle du
   * mainteneur, 14/11/2026).
   *
   * @static
   * @method oublierAffichagesFixes
   */
  static oublierAffichagesFixes() {
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        let cle = localStorage.key(i),
          m = cle && /^fzzz_affichage_(\w+)$/.exec(cle);
        if (m && !(m[1] in AFFICHAGES_REGLABLES)) localStorage.removeItem(cle);
      }
    } catch (e) {}
  }
  /**
   * Une ligne dans la console (F12) sur le temps de chargement de la page :
   * connexion au jeu, attente de sa réponse, réception, puis démarrage de
   * l'extension (de son premier script à la fin des outils de la page).
   *
   * @static
   * @method noterChargement
   * @param {Number} debutExtension performance.now() au début de content.js
   */
  static noterChargement(debutExtension) {
    let finExtension = performance.now(),
      noter = () => {
        let n = /** @type {PerformanceNavigationTiming} */ (
          performance.getEntriesByType("navigation")[0]
        );
        if (!n) return;
        let ms = (a, b) => Math.max(0, Math.round(b - a)) + " ms";
        console.info(
          `[${NOM_EXTENSION}] chargement de la page : connexion ${ms(n.startTime, n.requestStart)}, réponse du jeu ${ms(n.requestStart, n.responseStart)}, réception ${ms(n.responseStart, n.responseEnd)}, page affichée à ${ms(0, n.domContentLoadedEventEnd)} ; extension ${ms(debutExtension, finExtension)} (de ${ms(0, debutExtension)} à ${ms(0, finExtension)})`,
        );
      };
    if (document.readyState == "complete") setTimeout(noter, 0);
    else window.addEventListener("load", () => setTimeout(noter, 0));
  }
  /**
   * Pages où l'extension est désactivée (onglet « Pages » des Préférences) :
   * elles restent telles que le jeu les affiche.
   *
   * @static
   * @method origine
   * @param {String} onglet id de PAGES_EXTENSION
   */
  static origine(onglet) {
    try {
      return localStorage.getItem(CLE_ORIGINE + onglet) == "1";
    } catch (e) {
      return false;
    }
  }
  /**
   * Fzzz : couleur des titres d'un type de message (clé de COULEURS_MESSAGES),
   * "" pour garder celle du jeu.
   *
   * @static
   * @method couleurMessage
   * @param {String} type
   */
  static couleurMessage(type) {
    let lue = null;
    try {
      lue = localStorage.getItem("fzzz_couleurMessage_" + type);
    } catch (e) {}
    return lue ?? COULEURS_MESSAGES[type].defaut;
  }
  /**
   * Fzzz : encart repliable. Renvoie le HTML d'un titre cliquable (flèche
   * ▶/▼) suivi de son contenu, replié par défaut ; l'état ouvert/fermé est
   * mémorisé par clé dans le navigateur.
   *
   * @static
   * @method spoiler
   */
  static spoiler(titre, corps, cle, classeTitre = "", ouvertParDefaut = true) {
    let ouvert = ouvertParDefaut;
    try {
      // seul le choix du joueur est mémorisé (clé « spoiler2 » : les états
      // enregistrés en 1.16, quand les encarts étaient repliés, sont ignorés)
      let choix = localStorage.getItem("fzzz_spoiler2_" + cle);
      if (choix != null) ouvert = choix != "0";
    } catch (e) {}
    if (!Utils._spoilersActifs) {
      Utils._spoilersActifs = true;
      $(document).on("click", ".o_spoilerTitre", (e) => {
        let $t = $(e.currentTarget),
          $c = $t.next(".o_spoilerCorps"),
          ouvrir = !$c.is(":visible");
        $c.toggle(ouvrir);
        $t.find(".o_spoilerFleche").text(ouvrir ? "▼" : "▶");
        try {
          localStorage.setItem("fzzz_spoiler2_" + $t.data("spoiler"), ouvrir ? "1" : "0");
        } catch (err) {}
      });
    }
    return `<div class='o_spoilerTitre ${classeTitre}' data-spoiler='${cle}'><span class='o_spoilerFleche'>${ouvert ? "▼" : "▶"}</span> ${titre}</div><div class='o_spoilerCorps'${ouvert ? "" : " style='display:none;'"}>${corps}</div>`;
  }
  /**
   * Fzzz : bandeau « Estimer le niveau de rentabilité du niveau supérieur »
   * sous une ligne de Laboratoire ou de Construction, replié par défaut.
   *
   * @static
   * @method ajouterSpoilerRentabilite
   * @param {Object} $ligne ligne .ligneAmelioration du jeu
   * @param {String} id identifiant de la ligne ajoutée
   * @param {String|Function} contenu HTML, ou fonction rendant une promesse de
   *   HTML, appelée à la première ouverture
   */
  static ajouterSpoilerRentabilite($ligne, id, contenu) {
    let charger = typeof contenu == "function" ? contenu : null;
    if (!Utils.affichage("rentabilite")) return;
    $("#" + id).remove();
    $ligne.after(`
      <tr id='${id}' class='o_spoilerLigne'><td colspan='${$ligne.children("td").length || 4}'>
        <div class='o_spoilerCadre'>
          <div class='o_spoilerBandeau'><span class='o_fleche'>▶</span> Estimer le niveau de rentabilité du niveau supérieur</div>
          <div class='o_spoilerContenu' style='display:none'>${charger ? "<p class='small'>Chargement…</p>" : contenu}</div>
        </div>
      </td></tr>`);
    $(`#${id} .o_spoilerBandeau`).click((e) => {
      let $contenu = $(`#${id} .o_spoilerContenu`),
        ouvert = !$contenu.is(":visible");
      $contenu.toggle(ouvert);
      if (ouvert && charger) {
        charger().then((html) => $contenu.html(html));
        charger = null;
      }
      $(e.currentTarget)
        .toggleClass("o_ouvert", ouvert)
        .find(".o_fleche")
        .text(ouvert ? "▼" : "▶");
    });
  }
  /**
   * Page Reine, lue une seule fois par page (alerte de ponte, ouvrières) ;
   * la page elle-même quand on y est.
   *
   * @static
   * @method pageReine
   * @return {Promise<Object>} jQuery
   */
  static pageReine() {
    if (!Utils._pageReine)
      Utils._pageReine = /^\/Reine\.php/i.test(location.pathname)
        ? Promise.resolve($(document))
        : Promise.resolve($.get(location.origin + "/Reine.php")).then(Utils.parseHtml);
    return Utils._pageReine;
  }
  /**
   * Données de la page Reine : ouvrières totales (#armee_initial, convois
   * compris) et armée complète par unité (#armee_initial1 à 14, dans l'ordre
   * de NOM_UNITE : garnison et troupes parties comprises).
   *
   * Une seule lecture par chargement de page, partagée (Laboratoire :
   * rentabilité Armes et Étable), ou directement dans la page Reine.
   *
   * La page Reine d'un joueur sans Compte+ n'a pas ces champs (relevé refusé
   * le 19/11/2026 : « nombre d'ouvrières absent de la page ») : sansComptePlus
   * est vrai quand la page lue est bien une page du jeu qui ne les a pas.
   *
   * @static
   * @method lireReine
   * @return {Promise} {ouvrieres, brut, reine, raison, sansComptePlus}
   */
  static lireReine() {
    if (Utils._reine) return Utils._reine;
    let defaut = (raison, sansComptePlus = false) => ({
        ouvrieres: null,
        brut: null,
        reine: false,
        raison: raison,
        sansComptePlus: sansComptePlus,
      }),
      analyser = ($page) => {
        try {
          return Utils.analyserReine($page);
        } catch (e) {
          // l'en-tête du jeu (TdC) distingue une page sans ces champs d'une page
          // de connexion
          return defaut(e.message, $page.find("#quantite_tdc").length > 0);
        }
      };
    if (/^\/Reine\.php/i.test(location.pathname)) {
      Utils._reine = Promise.resolve(analyser($(document.body)));
      return Utils._reine;
    }
    Utils._reine = Utils.pageReine().then(analyser, (jqXHR) =>
      defaut(
        jqXHR && jqXHR.status == 503
          ? "le jeu traitait une autre action"
          : jqXHR && jqXHR.statusText == "timeout"
            ? "pas de réponse du jeu"
            : `erreur ${(jqXHR && jqXHR.status) || "réseau"}`,
      ),
    );
    return Utils._reine;
  }
  /**
   * @static
   * @method analyserReine
   * @param {Object} $page page Reine (jQuery)
   * @return {Object} {ouvrieres, brut: [{nombre, unite, libelle si unité non reconnue}], reine: true}
   */
  static analyserReine($page) {
    let nombre = (id) =>
        parseInt(
          $page
            .find("#" + id)
            .text()
            .replace(/\D/g, ""),
        ),
      ouvrieres = nombre("armee_initial");
    if (isNaN(ouvrieres)) throw new Error("nombre d'ouvrières absent de la page");
    // Les champs armee_initial1, 2… suivent les unités débloquées dans l'ordre
    // du jeu : le Concierge d'élite et le Tank d'élite, débloqués plus tard,
    // sont sautés tant qu'ils ne le sont pas (12 champs au lieu de 14). Le
    // numéro ne désigne donc pas une unité fixe : on garde les valeurs dans
    // l'ordre, et le nom de l'unité quand la ligne le donne.
    let brut = [];
    for (let i = 1; $page.find("#armee_initial" + i).length; i++) {
      let $champ = $page.find("#armee_initial" + i),
        // le titre de la ligne : sa description cite d'autres unités (« L'Elite des soldates Naines »)
        unite = Utils.uniteDepuisLibelle($champ.closest("td").find("h2").first().text()),
        libelle = "";
      if (unite <= 0) {
        libelle = Utils.libelleLigne($champ.closest("tr"));
        unite = Utils.uniteDepuisLibelle(libelle);
      }
      // texte gardé pour la note du journal quand l'unité n'est pas reconnue
      brut.push({
        nombre: nombre("armee_initial" + i) || 0,
        unite,
        ...(unite > 0 ? {} : { libelle }),
      });
    }
    return { ouvrieres: ouvrieres, brut: brut, reine: true };
  }
  /**
   * Texte d'une ligne du jeu où chercher un nom d'unité : son texte, puis le
   * texte des images (alt, title), au cas où le nom n'y serait qu'en image.
   *
   * @static
   * @method libelleLigne
   * @param {Object} $ligne ligne (jQuery)
   * @return {String}
   */
  static libelleLigne($ligne) {
    let images = $ligne
      .find("img")
      .map((i, img) => [img.getAttribute("alt") || "", img.getAttribute("title") || ""])
      .get()
      .filter(Boolean);
    return [$ligne.text(), ...images].join(" ");
  }
  /**
   * Note du journal quand les unités de la page Reine ne sont pas reconnues :
   * nombre de champs, texte des lignes non reconnues (sans les nombres : pas
   * d'armée dans le journal) avec le code de leurs caractères spéciaux, et ce
   * que donne la page Armée.
   *
   * @static
   * @method diagnosticReine
   * @param {Array} brut voir analyserReine
   * @param {String} [armeeHtml] Armee.php
   * @return {String}
   */
  static diagnosticReine(brut, armeeHtml = "") {
    let court = (/** @type {String} */ t) => {
        let c = String(t)
          .replace(/[\d.,]+/g, " ")
          .replace(/\s+/g, " ")
          .trim();
        return c.length > 90 ? c.slice(0, 89) + "…" : c;
      },
      inconnue = (/** @type {String} */ t) => {
        let c = court(t),
          codes = Utils.codesSpeciaux(c);
        return `« ${c} »${codes ? ` (${codes})` : ""}`;
      },
      lignes = brut
        .map((b, i) => (b.unite > 0 ? null : `n°${i + 1} ${inconnue(b.libelle || "")}`))
        .filter(Boolean),
      $armee = armeeHtml ? Utils.parseHtml(armeeHtml) : $(),
      noms = $armee
        .find(".simulateur tr[align='center']")
        .map((i, tr) => $(tr).find(".pas_sur_telephone").first().text())
        .get(),
      lus = noms.map((n) => Utils.uniteDepuisLibelle(n)).filter((u) => u > 0),
      autres = noms.filter((n) => Utils.uniteDepuisLibelle(n) <= 0).map(inconnue);
    return [
      `page Reine : ${brut.length} champs, noms lus ${brut.map((b) => (b.unite > 0 ? b.unite : "?")).join(" ")}`,
      lignes.length ? `non reconnus : ${lignes.join(" ; ")}` : "",
      armeeHtml
        ? `page Armée : ${noms.length} lignes, ${lus.length} unités reconnues (${lus.join(" ")})${autres.length ? `, autres lignes : ${autres.join(" ; ")}` : ""}`
        : "page Armée non lue",
    ]
      .filter(Boolean)
      .join(" | ");
  }
  /**
   * « ’ U+2019, É U+00C9 » : les caractères non ASCII d'un texte et leur code
   * (une autre apostrophe ou un autre accent ne se voit pas).
   *
   * @static
   * @method codesSpeciaux
   * @param {String} texte
   * @return {String}
   */
  static codesSpeciaux(texte) {
    return [...new Set([...String(texte)].filter((c) => c > "~"))]
      .map((c) => `${c} U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`)
      .join(", ");
  }
  /**
   * Clé d'un nom d'unité : minuscules, sans accents, apostrophe droite, mots
   * au singulier (« Naines d’Élites » → « naine d'elite »).
   *
   * @static
   * @method cleUnite
   * @param {String} nom
   * @return {String}
   */
  static cleUnite(nom) {
    return Utils.texteUnite(nom)
      .split(" ")
      .map((mot) => mot.replace(/s$/, ""))
      .join(" ");
  }
  /**
   * Texte où chercher un nom d'unité : minuscules, sans accents, apostrophes
   * droites, espaces (insécables compris) réduites à une.
   *
   * @static
   * @method texteUnite
   * @param {String} texte
   * @return {String}
   */
  static texteUnite(texte) {
    return String(texte)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[’‘`´ʼ]/g, "'")
      .replace(/\s+/g, " ")
      .trim();
  }
  /**
   * Indice dans NOM_UNITE (0 : ouvrière) d'un nom d'unité écrit par le jeu,
   * au singulier ou au pluriel, ou -1. Casse, accents et apostrophe ignorés :
   * le jeu a écrit « d’élite », « d'élite » puis « d’Élite » selon les pages
   * et les dates (24/11/2026 : des unités d'élite manquaient au lanceur).
   *
   * @static
   * @method indexUnite
   * @param {String} nom
   * @return {Number}
   */
  static indexUnite(nom) {
    return CLES_UNITES.indexOf(Utils.cleUnite(nom));
  }
  /**
   * Indice d'un nom d'unité lu dans une page du jeu, comme indexUnite. Un nom
   * inconnu est noté en erreur dans le journal, avec le code de ses caractères
   * non ASCII (une autre apostrophe ne se voit pas) : une nouvelle écriture du
   * jeu arrive dans le fichier du mainteneur, et se corrige dans texteUnite
   * ou CLES_UNITES.
   *
   * @static
   * @method uniteLue
   * @param {String} nom texte qui ne peut être qu'un nom d'unité
   * @param {String} source source de la note
   * @return {Number}
   */
  static uniteLue(nom, source) {
    let u = Utils.indexUnite(nom),
      texte = String(nom).trim();
    if (u < 0 && texte && typeof Journal != "undefined")
      Journal.erreur(source, `unité non reconnue : « ${texte} »`, Utils.codesSpeciaux(texte));
    return u;
  }
  /**
   * Indice (dans NOM_UNITE) de l'unité nommée dans un texte, ou -1. Le nom
   * le plus long l'emporte (« Artilleuse d'élite » avant « Artilleuse »).
   *
   * @static
   * @method uniteDepuisLibelle
   * @param {String} texte
   * @return {Number}
   */
  static uniteDepuisLibelle(texte) {
    let t = Utils.texteUnite(texte),
      meilleur = -1,
      longueur = 0,
      position = Infinity;
    CLES_UNITES.slice(1).forEach((nom, i) => {
      // pluriel accepté (« Tanks d'élites »), mots entiers
      let m = new RegExp(
          "(^|[^a-z])" +
            nom
              .split(" ")
              .map((mot) => mot + "s?")
              .join(" ") +
            "($|[^a-z])",
        ).exec(t),
        debut = m ? m.index + m[1].length : Infinity;
      // à longueur égale (« soldate naine » et « naine d'elite »), le nom venu en premier
      if (m && (nom.length > longueur || (nom.length == longueur && debut < position))) {
        meilleur = i + 1;
        longueur = nom.length;
        position = debut;
      }
    });
    return meilleur;
  }
  /**
   * Armée complète par unité (14 valeurs, ordre d'Armee.unite) d'après la
   * page Reine. Chaque champ est attribué à une unité : par le nom lu sur sa
   * ligne, sinon par rang parmi les unités débloquées (lignes d'Armee.php,
   * dans l'ordre du jeu), sinon, avec 14 champs, par numéro.
   *
   * @static
   * @method armeeReine
   * @param {Array} brut voir analyserReine
   * @param {Array} debloquees indices NOM_UNITE des lignes d'Armee.php, ou null
   * @return {Array|null} null si l'attribution est impossible
   */
  static armeeReine(brut, debloquees) {
    if (!brut || !brut.length) return null;
    let unites = new Array(14).fill(0),
      valides = (liste) =>
        liste &&
        liste.length == brut.length &&
        liste.every((n) => n > 0) &&
        new Set(liste).size == liste.length,
      parNom = brut.map((b) => b.unite),
      indices = valides(parNom)
        ? parNom
        : valides(debloquees)
          ? debloquees
          : brut.length == 14
            ? brut.map((b, i) => i + 1)
            : null;
    if (!indices) return null;
    brut.forEach((b, k) => (unites[indices[k] - 1] += b.nombre));
    return unites;
  }
  /**
   * Sans Compte+, aucune page ne donne le total des ouvrières : celles de
   * l'en-tête de la page Convois (présentes) et celles de ses convois en cours,
   * (nourriture + matériaux) ÷ ce que porte une ouvrière, arrondi au-dessus
   * comme pour « Convoi avant la récolte ».
   *
   * @static
   * @method ouvrieresAvecConvois
   * @param {Object} $page page Convois (jQuery)
   * @param {Number} parOuvriere ressources portées par une ouvrière
   * @return {Number} NaN si l'en-tête n'a pas les ouvrières présentes
   */
  static ouvrieresAvecConvois($page, parOuvriere) {
    return CommerceFzzz.montantsEnvoyes($page).reduce(
      (total, montant) => total + Math.ceil(montant / parOuvriere),
      parseInt($page.find("#nb_ouvrieres").text().replace(/\D/g, "")),
    );
  }
  /**
   * Nombre total d'ouvrières, y compris celles parties en convoi, que le
   * compteur de l'en-tête ne compte pas : lu dans la page Reine ; sans
   * Compte+, reconstitué avec la page Convois (ouvrieresAvecConvois). À
   * défaut, compteur de l'en-tête, avec la raison de l'échec.
   *
   * @static
   * @method ouvrieresTotales
   * @return {Promise} {total, reine, convois, raison}
   */
  static ouvrieresTotales() {
    return Utils.lireReine().then((r) => {
      if (r.reine) return { total: r.ouvrieres, reine: true };
      let entete = { total: Utils.ouvrieres || 0, reine: false, raison: r.raison },
        etable = Utils.niveauEtable();
      if (!r.sansComptePlus) return entete;
      if (etable == null) return { ...entete, raison: "niveau d'étable inconnu" };
      return DelaiRessources.pageConvois().then(
        ($page) => {
          let total = Utils.ouvrieresAvecConvois($page, Utils.parOuvriere(etable));
          return isNaN(total)
            ? { ...entete, raison: "page Convois sans ouvrières présentes" }
            : { total, reine: false, convois: true };
        },
        (e) => ({ ...entete, raison: `page Convois illisible : ${e.message}` }),
      );
    });
  }
  /**
   * Bandeau de rentabilité de l'Étable : la page Reine est lue au chargement,
   * le contenu est affiché à l'ouverture du bandeau.
   *
   * @static
   * @method ajouterRentabiliteEtable
   */
  static ajouterRentabiliteEtable($ligne) {
    if (!Utils.affichage("rentabilite")) return;
    let html = Utils.ouvrieresTotales().then(Utils.htmlRentabiliteEtable);
    Utils.ajouterSpoilerRentabilite($ligne, "o_rentabiliteEtableLigne", () => html);
  }
  /**
   * Contenu du bandeau de rentabilité de l'Étable à pucerons, affiché sous
   * l'Étable (Construction) et sous Communication avec les animaux (Laboratoire).
   *
   * Le niveau n exige Communication avec les animaux au niveau n + 2 ; les
   * ouvrières sacrifiées (Cₙ) sont celles des niveaux de Communication qui
   * manquent (80 × 2^(k−1) pour le niveau k). Chaque ouvrière disponible pour
   * les convois transporte 10 + 0,5 × n ressources. Avec O ouvrières
   * disponibles pour les convois (ouvrières − TdC exploité) :
   *
   *   ΔK = 0,5 × O − Cₙ × (10 + 0,5 × n)   rentable si ΔK > 0,
   *   soit au moins Cₙ × (20 + n) + 1 ouvrières disponibles.
   *
   * Sur plusieurs niveaux, chaque sacrifice est déduit de O avant le suivant.
   *
   * @static
   * @method htmlRentabiliteEtable
   * @param {Object} ouvrieres {total, reine} (voir ouvrieresTotales)
   * @return {String} HTML
   */
  static htmlRentabiliteEtable({ total, reine, convois = false, raison = "" }) {
    let tdc = Math.min(total, Utils.terrain || 0),
      dispo = total - tdc,
      niveau = Utils.niveauEtable() || 0,
      communication = parseInt(monProfil.niveauRecherche[4]),
      coutComm = (k) => 80 * Math.pow(2, k - 1),
      capacite = (o, n) => o * (10 + 0.5 * n),
      fmt = (n) => numeral(Math.round(n)).format(),
      lignes = [],
      o = dispo;
    // niveau de Communication inconnu : on suppose le minimum requis aujourd'hui
    if (isNaN(communication)) communication = niveau ? niveau + 2 : 0;
    for (let k = 0, n = niveau + 1; k < 20; k++, n++) {
      let requis = n + 2,
        sacrifiees = 0;
      for (let c = communication + 1; c <= requis; c++) sacrifiees += coutComm(c);
      let gain = 0.5 * o - sacrifiees * (10 + 0.5 * n),
        minimum = sacrifiees * (20 + n) + 1,
        rentable = gain > 0;
      lignes.push(`<tr><td class='left'>Puceron ${n} <span class='small'>(Communication ${requis})</span></td>
        <td class='right'>${fmt(sacrifiees)}</td>
        <td class='right'>${fmt(capacite(Math.max(0, o - sacrifiees), n))}</td>
        <td class='right ${rentable ? "green" : "red"}'>${gain >= 0 ? "+" : ""}${fmt(gain)}</td>
        <td class='right ${rentable ? "green" : "red"}'>${rentable ? "rentable" : fmt(minimum - o) + " ouvrières"}</td></tr>`);
      if (!rentable) break;
      o -= sacrifiees;
      communication = Math.max(communication, requis);
    }
    return `<p><strong>Ouvrières : ${fmt(total)}</strong>${
      reine
        ? ""
        : convois
          ? " <span class='small'>(sans Compte+ : présentes et parties en convoi)</span>"
          : ` <span class='small red'>(Reine.php illisible${raison ? ` : ${Utils.echapper(raison)}` : ""} ; ouvrières en convoi non comptées)</span>`
    } · exploitées sur le TdC : ${fmt(tdc)} ·
        <strong>disponibles pour les convois : ${fmt(dispo)}</strong></p>
      <p class='small'>Capacité de convoi actuelle (étable ${niveau}) : ${fmt(capacite(dispo, niveau))} ressources par convoi.</p>
      <table cellspacing='0'>
        <tr class='gras'><td class='left'>Niveau visé</td><td class='right'>Ouvrières sacrifiées</td><td class='right'>Capacité de convoi après</td><td class='right'>Gain de capacité</td><td class='right'>Il manque</td></tr>
        ${lignes.join("")}
      </table>`;
  }
  /**
   * Variation « +1 234 (+5,2 %) » colorée : vert si elle est favorable au
   * joueur, rouge sinon. `inverse` pour les stats de l'ennemi, dont une baisse
   * est favorable.
   *
   * @static
   * @method variation
   * @param {Number} diff écart
   * @param {Number} base valeur de départ
   * @param {Boolean} inverse vrai si une baisse est favorable
   * @return {String} HTML
   */
  static variation(diff, base, inverse = false) {
    let signe = diff > 0 ? 1 : diff < 0 ? -1 : 0,
      classe = (inverse ? -signe : signe) > 0 ? "o_varPos" : signe ? "o_varNeg" : "",
      // pourcentage calculé ici : le format « % » de numeral est faux en français
      p = base ? (diff / base) * 100 : 0,
      pct = base ? ` (${p > 0 ? "+" : ""}${Utils.decimal(p, 1)} %)` : "";
    return `<span class='${classe}'>${numeral(diff).format("+0,0")}${pct}</span>`;
  }
  /**
   * Le RC est daté de la minute qui suit l'impact, à la seconde près :
   * 17h23:12 → 17h24, et 17h23:00 pile → 17h23.
   *
   * @static
   * @method minuteRC
   * @param {Object} impact moment de l'impact
   * @return {Object} minute du RC
   */
  static minuteRC(impact) {
    return moment(Math.ceil(Math.floor(moment(impact).valueOf() / 1000) / 60) * 60000);
  }
  /**
   * Sur construction.php / laboratoire.php, remplace les blocs natifs
   * `<strong>…</strong><br><small>…</small>` qui annoncent les évolutions
   * en cours par un petit tableau récap (Nom / Temps restant / Terminé le
   * / Annuler).
   *
   * Le span de countdown natif est *déplacé* dans la nouvelle cellule, pas
   * recréé, pour que le `setTimeout` natif de Fourmizzz (cf. fonction `reste()`
   * du jeu) continue à mettre l'élément à jour en temps réel — il accède le
   * span par son ID, qui reste valide tant qu'il est dans le DOM.
   *
   * @static
   * @method tableauEvolution
   * @param {String} typeLabel Texte de l'entête de la 1re colonne (ex. "Recherche").
   * @param {String} [sectionH2] Texte du h2 affiché au-dessus du tableau
   *                             (ex. "Construction" / "Laboratoire"). Omis = pas de h2.
   */
  static tableauEvolution(typeLabel, sectionH2) {
    let $strongs = $("#centre > strong");
    if (!$strongs.length) return;
    // `tableau_leger` = classe native Fourmizzz utilisée par le tableau des
    // pontes sur Reine.php — donne le même look visuel que le récap ponte.
    let $table = $(
      `<table id='o_evolutionEnCours' class='tableau_leger o_maxWidth' cellspacing='0'>
        <caption class='gras left'>${typeLabel}(s) en cours:</caption>
        <thead><tr>
          <th class='left'>${typeLabel}</th>
          <th>Temps restant</th>
          <th>Terminé le</th>
          <th></th>
        </tr></thead>
        <tbody></tbody>
      </table>`,
    );
    // Container caché pour les spans natifs : la chaîne setTimeout du jeu
    // les met à jour via getElementById, on les déplace ici pour qu'elle
    // continue à tourner sans erreur (au lieu de les supprimer avec le strong
    // → null.innerHTML → throw). Le contenu de ces spans n'est plus affiché.
    let $hidden = $("#o_resteHidden");
    if (!$hidden.length)
      $hidden = $("<div id='o_resteHidden' style='display:none'></div>").appendTo("body");
    let toastErrors = [],
      validRows = 0;
    $strongs.each((_, elt) => {
      let $strong = $(elt),
        $nativeSpan = $strong.children("span").first(),
        $link = $strong.children("a").last(),
        // `.clone()` puis `.children().remove()` pour récupérer le préfixe
        // "- Name level (terminé|se termine) dans:" sans contaminer avec le
        // contenu du <script> inline (sinon `.text()` récursif renvoie le
        // body du script, ex. `reste(22, "batiment_…");`)
        $cloneText = $strong.clone(),
        scriptText = $strong.children("script").text(),
        secMatch = scriptText.match(/reste\((\d+),/);
      $cloneText.children().remove();
      // Pas de chrono `reste(N, …)` = ce n'est pas une évolution réelle mais
      // un message d'erreur du jeu (ex. "Prerequis non valide." quand la file
      // d'attente C+ tente de lancer une construction dont les prérequis ne
      // sont pas remplis). On évite la ligne 0s/maintenant dans le tableau,
      // on relaye le texte en toast à la fin.
      if (!secMatch) {
        let errText = $cloneText
          .text()
          .replace(/^\s*-\s*/, "")
          .trim();
        if (errText) toastErrors.push(errText);
        return;
      }
      let seconds = parseInt(secMatch[1]),
        endDate = Utils.roundMinute(seconds).format("D MMM YYYY à HH[h]mm");
      // Construction = "...se termine dans :" ; Recherche = "...terminé dans:".
      let name = $cloneText
        .text()
        .replace(/^\s*-\s*/, "")
        .replace(/\s+(?:terminé|se\s+termine).*$/i, "")
        .trim();
      // On déplace le span natif dans le container caché (préserve l'ID) et
      // on monte notre propre span avec un format compact via Utils.intToTime.
      $nativeSpan.appendTo($hidden);
      let toolzzzId = "o_evoTime_" + ($nativeSpan.attr("id") || Date.now());
      let $row = $(
        `<tr>
          <td class='left'>${name}</td>
          <td><span id='${toolzzzId}'>${Utils.intToTime(seconds)}</span></td>
          <td class='reduce'>${endDate}</td>
          <td></td>
        </tr>`,
      );
      // Native `appendChild` (au lieu de jQuery `.append()`) pour bypass
      // `domManip` qui collecte les `<script>` descendants et les passe à
      // `DOMEval` → bloqué par la CSP MV3 de l'extension. Le `<a>Annuler</a>`
      // natif est juste déplacé, son flag HTML "already-started" est préservé.
      if ($link.length) $row.find("td:last")[0].appendChild($link[0]);
      $table.find("tbody")[0].appendChild($row[0]);
      validRows++;
      // Countdown isolated-world, basé sur `Date.now()` pour ne pas dériver.
      let start = Date.now();
      let intervalId = setInterval(() => {
        let $el = $("#" + toolzzzId);
        if (!$el.length) {
          clearInterval(intervalId);
          return;
        }
        let remaining = seconds - Math.floor((Date.now() - start) / 1000);
        if (remaining <= 0) {
          $el.text("0s");
          clearInterval(intervalId);
          return;
        }
        $el.text(Utils.intToTime(remaining));
      }, 1000);
    });
    let $first = $strongs.first();
    // Cas "que des erreurs" (typique : file d'attente C+ qui échoue alors qu'il
    // n'y a rien en construction) → pas de h2 ni de tableau vide, juste le toast.
    if (validRows) {
      if (sectionH2) $first.before(`<h2 class='o_marginT15 o_evolutionH2'>${sectionH2}</h2>`);
      // Native `insertBefore` : $table contient le `<a>Annuler</a>` natif déplacé
      // ; un append jQuery scanne ses descendants pour `DOMEval` → bloqué par CSP.
      $first[0].parentNode.insertBefore($table[0], $first[0]);
    }
    // Cleanup : retire les <strong>, <small> et <br> entre la table et le
    // séparateur natif `.Bas` (qui marque la fin de la zone évolutions).
    $first.nextUntil(".Bas").addBack().filter("strong, small, br").remove();
    // Dedup du toast : le serveur garde le message d'erreur ~2 min sur la page.
    // Sur un simple reload (F5) on évite de re-spam le toast tant que le même
    // message est encore là. En revanche pour toute autre navigation (clic
    // "Construire", clic dans le menu…), on considère que l'utilisateur a
    // agi et qu'il faut le notifier à nouveau si l'erreur persiste.
    let toastKey = "o_evoErrSeen_" + location.pathname;
    if (toastErrors.length) {
      let signature = toastErrors.join("|"),
        navType = performance.getEntriesByType("navigation")[0]?.type,
        skip = navType === "reload" && sessionStorage.getItem(toastKey) === signature;
      sessionStorage.setItem(toastKey, signature);
      if (!skip) $.toast({ ...TOAST_WARNING, text: toastErrors.join("<br>") });
    } else {
      sessionStorage.removeItem(toastKey);
    }
    // Sur la page de confirmation d'annulation, Fourmizzz ajoute :
    //  - non-C+ : un `<p>` contenant strong+Je confirme (tout dans le même p).
    //  - C+ : un `<p>` contenant juste strong, et `<a>Je confirme</a>` en
    //    sibling direct de #centre. Notre `<a>Retour</a>` (cf. confirmationAnnuler)
    //    est ajouté juste après "Je confirme", donc aussi sibling en C+.
    // On déplace le tout sous le tableau. DocumentFragment pour préserver
    // l'ordre DOM (jQuery `.after()` avec une collection insère en reverse).
    let $warning = $("#centre > p").has("strong");
    if ($warning.length) {
      let $confAnnuler = $("#centre > a[href*='confAnnuler']"),
        $retour = $confAnnuler.next("a"),
        $wrapper = $("<div class='o_annulationGroup'></div>");
      // En C+, "Je confirme" + "Retour" sont siblings du `<p>` (qui ne contient
      // que le `<strong>` + un `<br>`). On les déplace DANS le `<p>` pour
      // qu'ils restent collés au texte — sinon le `margin-bottom` natif du
      // `<p>` crée un gap entre le warning et les liens. En non-C+, les liens
      // sont déjà dans le `<p>`, donc $confAnnuler.length = 0 → no-op.
      if ($confAnnuler.length) {
        $warning[0].appendChild(document.createTextNode(" "));
        $warning[0].appendChild($confAnnuler[0]);
        $warning[0].appendChild(document.createTextNode(" "));
        $warning[0].appendChild($retour[0]);
      }
      $wrapper[0].appendChild($warning[0]);
      // Native insertion : $wrapper porte le `<strong>` natif qui contient un
      // `<script>reste(…)>` inline → un append jQuery déclencherait `DOMEval`,
      // bloqué par CSP MV3.
      $table[0].parentNode.insertBefore($wrapper[0], $table[0].nextSibling);
    }
  }
  /**
   * Bandeau d'alerte sous le menu du jeu : la reine ne pond plus, ou sa file
   * se termine sous le seuil (Préférences → Général). La file est lue sur la
   * page Reine à chaque chargement de page. Rien sur la page Reine. La croix
   * masque le bandeau 10 min, ou jusqu'à ce que la file repasse au-dessus du
   * seuil (ponte relancée) : la fin de ponte suivante est alors signalée.
   *
   * @static
   * @method alertePonte
   */
  /**
   * Page d'attaque (ennemie.php?Attaquer=…) ou page Armée.
   *
   * @static
   * @method pageSansAlertePonte
   * @param {{pathname: String, search: String}} adresse
   * @return {Boolean}
   */
  static pageSansAlertePonte(adresse) {
    return /^\/Armee\.php$/i.test(adresse.pathname) || Utils.pageAttaque(adresse);
  }
  /**
   * Page d'attaque d'un ennemi (ennemie.php?Attaquer=…).
   *
   * @static
   * @method pageAttaque
   * @param {{pathname: String, search: String}} adresse
   * @return {Boolean}
   */
  static pageAttaque(adresse) {
    return /^\/ennemie\.php$/i.test(adresse.pathname) && /[?&]Attaquer=/i.test(adresse.search);
  }
  static alertePonte() {
    let seuil = SEUILS_ALERTE_PONTE[parseInt(monProfil.parametre["alertePonte"].valeur)] || 0,
      // une ligne dans la console (F12) pour comprendre une alerte absente
      noter = (texte) => console.info(`[${NOM_EXTENSION}] alerte de ponte : ${texte}`);
    if (!seuil) return noter("désactivée dans Préférences → Général");
    // pages où l'on lance ou replace l'armée : un bandeau ajouté après coup
    // déplacerait les boutons sous le doigt
    if (Utils.pageSansAlertePonte(location)) return noter("pas sur cette page");
    let surReine = /^\/Reine\.php/i.test(location.pathname),
      connue = Utils.lireStockage(CLE_FIN_PONTE, {});
    // fin de ponte connue, loin du seuil et récente : pas de requête au jeu
    if (
      !surReine &&
      !Utils._pageReine &&
      connue.fin - Horloge.maintenant() > seuil * 1000 + MARGE_RELECTURE_PONTE &&
      Horloge.maintenant() - connue.lu < VALIDITE_FIN_PONTE
    )
      return noter(
        `fin de la file vers ${moment(connue.fin).format("HH[h]mm")} (lue à ${moment(connue.lu).format("HH[h]mm")}), page Reine non relue`,
      );
    Utils.pageReine()
      .then(($page) => {
        // pas la page Reine (session expirée…) : pas d'alerte plutôt qu'une fausse
        if (!Utils.estPageReine($page)) return noter("page Reine illisible");
        let pontes = Utils.pontesReine($page),
          reste = Math.max(0, ...pontes.map((p) => p.secondes)),
          muette = 0;
        try {
          localStorage.setItem(
            CLE_FIN_PONTE,
            JSON.stringify({ fin: Horloge.maintenant() + reste * 1000, lu: Horloge.maintenant() }),
          );
        } catch (e) {}
        try {
          // file relancée au-delà du seuil : la prochaine fin de ponte sera signalée
          if (reste > seuil) localStorage.removeItem(CLE_ALERTE_PONTE_MUETTE);
          muette = parseInt(localStorage.getItem(CLE_ALERTE_PONTE_MUETTE)) || 0;
        } catch (e) {}
        let decision =
          reste > seuil
            ? "pas de bandeau"
            : surReine
              ? "pas de bandeau sur la page Reine"
              : Horloge.maintenant() < muette
                ? `masquée jusqu'à ${moment(muette).format("HH[h]mm")} (croix du bandeau)`
                : "bandeau affiché";
        noter(
          `${pontes.length} ponte(s), fin de la file dans ${reste} s, seuil ${seuil} s : ${decision}`,
        );
        if (decision == "bandeau affiché") Utils.bandeauPonte(reste);
      })
      .catch((e) => console.error("Fzzz : lecture de la page Reine", e));
  }
  /**
   * La page contient le formulaire de ponte de la page Reine.
   *
   * @static
   * @method estPageReine
   */
  static estPageReine($page) {
    return $page.find(".icones_unite, span[id^='bouton_cout_nombre']").length > 0;
  }
  /**
   * Pontes de la file d'une page Reine. Colonne « Temps total restant » : le
   * jeu l'anime par reste(secondes, "<id du span>"), ce sont les secondes
   * jusqu'à la fin de cette ponte, file comprise (la plus grande = fin de file).
   *
   * @static
   * @method pontesReine
   * @param {Object} $racine page Reine (jQuery)
   * @return {Array} [{unite, nombre, secondes}]
   */
  static pontesReine($racine) {
    let pontes = [],
      $table = $racine.find(".tableau_leger").first(),
      scripts = $table.text();
    $table.find("tr:gt(0)").each((i, tr) => {
      let id = $(tr).find("td:eq(3) span[id]").attr("id"),
        apres = "";
      for (let n = tr.nextSibling; n && n.nodeName != "TR"; n = n.nextSibling)
        apres += n.textContent;
      let m =
        (id && new RegExp(`\\(\\s*(\\d+)\\s*,\\s*["']${id}["']`).exec(scripts)) ||
        (apres || $(tr).next().text()).match(/\(\s*(\d+)\s*,/);
      if (!m) return;
      let texte = $(tr).find("td:eq(0)").text(),
        unite = texte.replace(/[0-9]+/g, "").trim();
      Utils.uniteLue(unite, "Reine");
      pontes.push({
        unite: unite,
        nombre: parseInt(texte.replace(/\D+/g, "")) || 0,
        secondes: parseInt(m[1]),
      });
    });
    return pontes;
  }
  /**
   * Bandeau d'alerte de ponte, sous le menu principal du jeu ; sa croix le
   * masque MINUTES_MASQUAGE_PONTE min.
   *
   * @static
   * @method bandeauPonte
   * @param {Number} reste secondes de ponte restantes
   */
  static bandeauPonte(reste) {
    $("#o_alertePonte").remove();
    let texte =
        reste <= 0
          ? "<strong>La reine ne pond plus</strong> : aucune ponte en cours."
          : `<strong>Ponte bientôt terminée</strong> : fin de la file dans ${Utils.intToTime(reste)}.`,
      $bandeau =
        $(`<div id="o_alertePonte" class="${reste <= 0 ? "o_alertePonteArretee" : ""}" role="alert">
        <span class="o_alertePonteSymbole" aria-hidden="true">⚠</span>
        <a class="o_alertePonteTexte" href="/Reine.php" title="Aller à la Reine">${texte}</a>
        <button type="button" class="o_alertePonteFermer" title="Masquer pendant ${MINUTES_MASQUAGE_PONTE} min" aria-label="Masquer pendant ${MINUTES_MASQUAGE_PONTE} min">×</button>
      </div>`);
    $bandeau.find(".o_alertePonteFermer").on("click", () => {
      try {
        localStorage.setItem(
          CLE_ALERTE_PONTE_MUETTE,
          String(Horloge.maintenant() + MINUTES_MASQUAGE_PONTE * 60000),
        );
      } catch (e) {}
      $bandeau.remove();
    });
    // « Mes attaques en cours » reste collé au menu : le bandeau passe dessous ;
    // le rappel d'export, lui, passe sous le bandeau de ponte
    if ($("#o_rappelExport").length) $bandeau.insertBefore("#o_rappelExport");
    else if ($("#o_attaquesLancees.o_epingle").length) $bandeau.insertAfter("#o_attaquesLancees");
    else if ($("#menu").length) $bandeau.insertAfter("#menu");
    else if ($("#centre").length) $bandeau.prependTo("#centre");
    else $bandeau.prependTo("body");
    let caler = () =>
      $bandeau.prev().is("#menu")
        ? Utils.calerSousMenu($bandeau[0])
        : $bandeau.css("margin-top", ECART_SOUS_MENU + "px");
    caler();
    if (typeof RappelExport != "undefined") RappelExport.caler();
    // la page peut encore bouger (images, polices, largeur de fenêtre)
    $(window).off(".o_alertePonte").on("load.o_alertePonte resize.o_alertePonte", caler);
    $(document)
      .off(`${EVENEMENT_HORLOGE_PLACEE}.o_alertePonte`)
      .on(`${EVENEMENT_HORLOGE_PLACEE}.o_alertePonte`, caler);
    if (document.fonts) document.fonts.ready.then(caler);
  }
  /**
   * Bas de l'horloge de l'extension quand elle est sous la barre du menu
   * (affichage mobile du jeu, Horloge.afficher), en px depuis le haut de
   * l'écran ; 0 sinon. Fixée à l'écran : c'est aussi sa place en haut de page.
   *
   * @static
   * @method basHorlogeSousMenu
   * @return {Number}
   */
  static basHorlogeSousMenu() {
    let h = document.querySelector("#o_horloge.o_horlogeSousMenu:not(.o_horlogeMasquee)");
    return h ? h.getBoundingClientRect().bottom : 0;
  }
  /**
   * Place `elt` à ECART_SOUS_MENU px sous le menu principal du jeu, quelle que
   * soit la page : selon la page, le menu est suivi de contenus différents, ou
   * sort du flux et recouvrirait le bandeau. La marge haute compense l'écart
   * mesuré (elle peut décaler le contenu de la page vers le bas).
   *
   * @static
   * @method calerSousMenu
   * @param {HTMLElement} elt
   */
  static calerSousMenu(elt, ecart = ECART_SOUS_MENU) {
    let menu = document.getElementById("menu_horizontal") || document.getElementById("menu");
    if (!menu || !elt || !elt.isConnected) return;
    // un menu fixé à l'écran se mesure sans le défilement de la page
    let fixe = [menu, document.getElementById("menu")].some(
        (m) => m && getComputedStyle(m).position == "fixed",
      ),
      basMenu = Math.max(
        menu.getBoundingClientRect().bottom + (fixe ? 0 : window.scrollY),
        Utils.basHorlogeSousMenu(),
      );
    elt.style.marginTop = "0px";
    let haut = elt.getBoundingClientRect().top + window.scrollY;
    elt.style.marginTop = Math.round(basMenu + ecart - haut) + "px";
  }
  /**
   * Largeur minimale d'un bouton : celle de son plus long libellé possible,
   * pour qu'un changement de texte au clic ne décale rien autour.
   *
   * @static
   * @method figerLargeur
   * @param {Object} $bouton (jQuery)
   * @param {Array<String>} libelles autres libellés possibles
   */
  static figerLargeur($bouton, libelles) {
    if (!$bouton.length) return;
    let initial = $bouton.text(),
      largeur = $bouton.outerWidth();
    libelles.forEach((l) => {
      $bouton.text(l);
      largeur = Math.max(largeur, $bouton.outerWidth());
    });
    $bouton.text(initial).css({ minWidth: largeur + "px", boxSizing: "border-box" });
  }
  /**
   * Après un rechargement provoqué par un clic (lancement, annulation…),
   * l'élément cliqué (ou son plus proche parent identifiable) revient à la
   * même hauteur à l'écran : rien ne bouge à part les données mises à jour.
   *
   * @static
   * @method garderPosition
   * @param {String} cle clé de stockage (une par page)
   */
  static garderPosition(cle) {
    let lire = () => {
        try {
          return JSON.parse(sessionStorage.getItem(cle));
        } catch (e) {
          return null;
        }
      },
      ecrire = (v) => {
        try {
          sessionStorage.setItem(cle, JSON.stringify(v));
        } catch (e) {}
      },
      p = lire();
    // Page de confirmation du jeu (« Je confirme », annulation d'une
    // construction ou d'une recherche) : simple étape. La position d'avant le
    // premier clic est gardée pour la page qui suit la confirmation.
    if ($("a:contains('Je confirme')").length) {
      if (p && p.page === location.pathname)
        window.addEventListener("pagehide", () => ecrire({ ...p, t: Date.now() }));
      return;
    }
    // dernier clic : l'élément cliqué et sa position à l'écran
    let dernier = null,
      moment = 0;
    document.addEventListener(
      "click",
      (e) => {
        dernier = e.target;
        moment = Date.now();
      },
      true,
    );
    window.addEventListener("pagehide", () => {
      if (!dernier || Date.now() - moment > 10000) return;
      // ancres : ancêtres ayant un id, les id stables (sans numéro final,
      // souvent un rang de ligne qui change au rechargement) d'abord
      let ancres = [];
      for (let e = dernier; e && e !== document.body; e = e.parentElement)
        if (e.id && !/^ui-/.test(e.id))
          ancres.push({ id: e.id, haut: e.getBoundingClientRect().top });
      ancres.sort((a, b) => /\d$/.test(a.id) - /\d$/.test(b.id));
      ecrire({ ancres, y: window.scrollY, page: location.pathname, t: Date.now() });
    });
    try {
      sessionStorage.removeItem(cle);
    } catch (e) {}
    if (!p || Date.now() - p.t > 60000 || p.page !== location.pathname) return;
    // ni le navigateur (restauration, ancrage du défilement) ni la page ne
    // doivent déplacer la vue pendant le recalage
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    let racine = document.documentElement,
      ancrage = racine.style.overflowAnchor;
    racine.style.overflowAnchor = "none";
    // dernier défilement fait par Fzzz : les autres (barre de défilement,
    // script de la page…) arrêtent le recalage, l'ancrage du navigateur étant
    // coupé pendant ce temps
    let notreDefilement = 0,
      placer = () => {
        let a = (p.ancres || []).find((x) => document.getElementById(x.id)),
          y = a
            ? window.scrollY + document.getElementById(a.id).getBoundingClientRect().top - a.haut
            : p.y;
        if (Math.abs(y - window.scrollY) < 1) return;
        notreDefilement = Date.now();
        window.scrollTo(0, y);
      };
    // La page continue de se construire après coup (lectures en arrière-plan,
    // tableaux, images) : on recale à chaque changement de mise en page
    // pendant quelques secondes, et on s'arrête dès que le joueur agit
    // (molette, doigt, clavier, souris).
    let actif = true,
      attente = null,
      evenements = ["wheel", "touchstart", "keydown", "mousedown", "pointerdown"],
      recaler = () => {
        if (!actif) return;
        cancelAnimationFrame(attente);
        attente = requestAnimationFrame(placer);
      },
      arreter = () => {
        if (!actif) return;
        actif = false;
        observateurs.forEach((o) => o.disconnect());
        evenements.forEach((t) => window.removeEventListener(t, arreter, true));
        window.removeEventListener("scroll", defilement);
        racine.style.overflowAnchor = ancrage;
      },
      defilement = () => {
        if (Date.now() - notreDefilement > 150) arreter();
      },
      observateurs = [new MutationObserver(recaler)];
    observateurs[0].observe(document.body, { childList: true, subtree: true, attributes: true });
    if (window.ResizeObserver) {
      observateurs.push(new ResizeObserver(recaler));
      observateurs[1].observe(document.body);
    }
    evenements.forEach((t) => window.addEventListener(t, arreter, true));
    window.addEventListener("scroll", defilement, { passive: true });
    placer();
    $(window).one("load", recaler);
    setTimeout(arreter, 5000);
  }

  /**
   * Sur la page de confirmation d'annulation d'une recherche ou construction
   * (`?confAnnuler=ID&t=TOKEN`), ajoute un lien "Retour" à côté du "Je confirme"
   * natif (sinon l'utilisateur n'a aucun moyen évident de revenir en arrière)
   * et nettoie l'URL via `history.replaceState` pour qu'un Ctrl+R ramène sur
   * la page normale au lieu de re-afficher la confirmation.
   *
   * @static
   * @method confirmationAnnuler
   * @param {String} retourUrl URL de retour (ex. "construction.php").
   */
  static confirmationAnnuler(retourUrl) {
    let $confirmer = $("a:contains('Je confirme')");
    if (!$confirmer.length) return;
    $confirmer.after(
      ` <a href='${retourUrl}' class='o_retourAnnuler' style='margin-left:12px;'>Retour</a>`,
    );
    if (location.search.includes("confAnnuler")) history.replaceState({}, "", retourUrl);
  }
  /**
   * Compte à rebours dans l'élément id. Le temps restant est recalculé depuis
   * l'heure de fin à chaque tick (et au retour sur l'onglet) : un onglet en
   * arrière-plan, où le navigateur espace les timers, ou une mise en veille
   * ne le font pas dériver. Un seul intervalle sert tous les comptes, et
   * relancer un compte sur le même id remplace le précédent au lieu de
   * l'empiler.
   *
   * @static
   * @method decreaseTime
   * @param {Number} time secondes restantes
   * @param {String} id
   * @param {Object} options
   *   - format(secondes) : texte affiché, Utils.intToTime par défaut
   *   - chaqueSeconde(secondes) : appelé à chaque mise à jour
   *   - aZero() : appelé une fois le compte arrivé à 0 (s'il ne l'était pas au départ)
   */
  static decreaseTime(time, id, options = {}) {
    COMPTES_A_REBOURS[id] = { ...options, fin: Date.now() + time * 1000 };
    if (time <= 0) delete COMPTES_A_REBOURS[id].aZero;
    if (intervalleComptesARebours === null) {
      intervalleComptesARebours = setInterval(Utils.majComptesARebours, 1000);
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) Utils.majComptesARebours();
      });
    }
    Utils.majComptesARebours();
  }
  /**
   * Arrête le compte à rebours de l'élément id (le texte reste en place).
   *
   * @static
   * @method arreterTime
   * @param {String} id
   */
  static arreterTime(id) {
    delete COMPTES_A_REBOURS[id];
  }
  /**
   * Met à jour tous les comptes à rebours ; ceux à 0 ou dont l'élément a
   * disparu sont retirés.
   *
   * @static
   * @method majComptesARebours
   */
  static majComptesARebours() {
    for (let id in COMPTES_A_REBOURS) {
      let compte = COMPTES_A_REBOURS[id],
        elt = document.getElementById(id);
      if (!elt) {
        delete COMPTES_A_REBOURS[id];
        continue;
      }
      let reste = Math.max(0, Math.ceil((compte.fin - Date.now()) / 1000));
      elt.textContent = compte.format ? compte.format(reste) : Utils.intToTime(reste);
      if (compte.chaqueSeconde) compte.chaqueSeconde(reste);
      if (!reste) {
        delete COMPTES_A_REBOURS[id];
        if (compte.aZero) compte.aZero();
      }
    }
  }
  /**
   * Incremente un chrono dynamique toutes les secondes.
   *
   * @static
   * @method incrementTime
   * @param {Integer} time
   * @param {String} id
   * @param {String} idRound
   * @return L'affichage du contenue de l'id est incrementé d'une seconde.
   */
  static incrementTime(time, id, idRound = "") {
    // élément retiré de la page : la mise à jour s'arrête
    if (!document.getElementById(id)) return;
    let retour = Horloge.clic().add(time, "s");
    $("#" + id).text(retour.format("D MMM à HH[h]mm[m]ss[s]"));
    if (idRound)
      $("#" + idRound).text(Utils.roundMinute(time, Horloge.clic()).format("D MMM à HH[h]mm"));
    setTimeout(() => {
      Utils.incrementTime(time, id, idRound);
    }, 1000);
  }
  /**
   * Réduit la taille d'une chaine de caractére qui représente une durée.
   *
   * @static
   * @method shortcutTime
   * @param {String} time
   * @return {String} La chaine coupée.
   */
  static shortcutTime(time) {
    let tmp = this.intToTime(time).split(" ");
    if (tmp.length > 4) return tmp.splice(0, tmp.length - 3).join(" ");
    else if (tmp.length > 3) return tmp.splice(0, tmp.length - 2).join(" ");
    else if (tmp.length > 2) return tmp.splice(0, tmp.length - 1).join(" ");
    else return tmp.join(" ");
  }
  /**
   * Paramètres de l'adresse sans le jeton « jt » que le jeu y ajoute (signalé le
   * 20/11/2026 : « ennemie.php?jt=1.84…#multiflood ») : « ?Membres »,
   * « ?Attaquer=12 », "" pour une page sans paramètre.
   *
   * @static
   * @method requete
   * @param {String} [recherche] location.search par défaut
   * @return {String}
   */
  static requete(recherche = location.search) {
    let parametres = String(recherche || "")
      .replace(/^\?/, "")
      .split("&")
      .filter((p) => p && !/^jt=/i.test(p));
    return parametres.length ? "?" + parametres.join("&") : "";
  }
  /**
   * Extrait les paramétres d'une URL.
   *
   * @static
   * @method extractUrlParams
   * @return {Array} La liste associatives des paramétres.
   */
  static extractUrlParams() {
    let f = new Array(),
      t = location.search.substring(1).split("&");
    if (t != "") {
      for (let elt of t) {
        let x = elt.split("=");
        f["" + x[0]] = "" + x[1];
      }
    }
    return f;
  }
  /**
   * Joueurs et alliances de la réponse de la recherche du jeu
   * (`Joueur.rechercher`, `Alliance.rechercher`) : 6 d'un seul type, ou 3 de
   * chaque. Avec le texte saisi, ceux dont le nom (ou le tag) commence par lui
   * passent d'abord, l'ordre du jeu gardé dans chaque groupe (le jeu cherche
   * le texte n'importe où dans le nom).
   *
   * @static
   * @method extraitRecherche
   * @param {any} data réponse de la recherche
   * @param {Boolean} [joueur]
   * @param {Boolean} [alliance]
   * @param {String} [terme] texte saisi
   * @return {Array<any>} {value, value_avec_html, url, tag?}
   */
  static extraitRecherche(data, joueur = true, alliance = true, terme = "") {
    let element = new Array(),
      cptJ = alliance ? 3 : 6,
      cptA = joueur ? 3 : 6;
    // si la recherche renvoi ne renvoi qu'un resultat on tombe sur un profil de joueur
    if ($(data).find("h2").length) {
      let pseudo = $(data).find("h2").text();
      element.push({ value: pseudo, value_avec_html: pseudo, url: "Membre.php?Pseudo=" + pseudo });
      return element;
    }
    /** @type {Array<{joueur: Boolean, noms: Array<String>, item: any}>} */
    let trouves = [];
    $(data)
      .find(".simulateur:eq(0) tr")
      .each((i, elt) => {
        // les joueurs et les alli ont 6 cellules
        if ($(elt).find("td").length != 6) return;
        let cellule = $(elt).find("td:eq(1) a"),
          lien = cellule.attr("href") || "",
          nom = cellule.text();
        // c'est un joueur si on trouve un lien de profil cellule 2
        if (joueur && lien.includes("Membre.php"))
          trouves.push({
            joueur: true,
            noms: [nom],
            item: { value: nom, value_avec_html: nom, url: "Membre.php?Pseudo=" + nom },
          });
        // c'est une alliance
        if (alliance && lien.includes("classementAlliance.php")) {
          let tag = $(elt).find("td:eq(0)").text();
          trouves.push({
            joueur: false,
            noms: [nom, tag],
            item: {
              value: nom,
              value_avec_html: `<span style="white-space:nowrap;"><strong>${tag}</strong> ${nom}</span>`,
              tag: tag,
              url: "classementAlliance.php?alliance=" + tag,
            },
          });
        }
      });
    let plat = (/** @type {String} */ t) =>
        String(t || "")
          .trim()
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, ""),
      debut = plat(terme),
      commence = (/** @type {any} */ t) => !!debut && t.noms.some((n) => plat(n).startsWith(debut));
    // tri stable : l'ordre du jeu reste dans chaque groupe
    trouves
      .sort((a, b) => Number(!commence(a)) - Number(!commence(b)))
      .forEach((t) => {
        if (t.joueur ? cptJ-- > 0 : cptA-- > 0) element.push(t.item);
      });
    return element;
  }
  /**
   * Coordonnées d'un joueur lues sur sa page de profil (lien « x=.. et y=.. »
   * vers la carte). Le lien mène à carte2.php sur s4 mais à carte.php sur s5 :
   * on accepte les deux.
   *
   * @static
   * @method coordonnees
   * @param {jQuery} page la page de profil, ou un conteneur qui la contient
   * @return {Object} {x, y}, -1 / -1 si le lien est introuvable
   */
  static coordonnees(page) {
    let m = $(page)
      .find("a[href^='carte2.php?'], a[href^='carte.php?']")
      .first()
      .text()
      .match(/x=(\d+) et y=(\d+)/);
    return m ? { x: parseInt(m[1]), y: parseInt(m[2]) } : { x: -1, y: -1 };
  }
  /**
   * Page de la carte sur le serveur courant, lue dans le menu du jeu :
   * carte2.php sur s4, carte.php sur s5.
   *
   * @static
   * @method pageCarte
   * @return {String}
   */
  static get pageCarte() {
    return $("a[href='carte.php']").length && !$("a[href='carte2.php']").length
      ? "carte.php"
      : "carte2.php";
  }
  /**
   * Parse une chaîne HTML reçue d'une page Fourmizzz sans exécuter ses scripts
   * inline. À utiliser à la place de `$("<div/>").append(html)` qui, sur Chrome,
   * exécute les `<script>` du HTML reçu et propage leurs ReferenceError jusqu'à
   * casser la suite du callback (cf. `envoyerFlood` / `_mfEnvoyerAttaqueSuivante`).
   *
   * @static
   * @method parseHtml
   * @param {String} html
   * @return {jQuery} wrapper jQuery du `<body>` parsé, prêt pour `.find()`.
   */
  static parseHtml(html) {
    return $(new DOMParser().parseFromString(html, "text/html").body);
  }
}

// @ts-check
/*
 * Nouveautes.js
 * Nouveautés de chaque version, montrées dans le jeu après une mise à jour :
 * la page des versions de GitHub ne liste que les versions Firefox signées,
 * souvent plus anciennes que le script utilisateur.
 **********************************************************************/

/**
 * Plus récente en premier (tests/nouveautes.test.ts). Montrées seulement aux
 * joueurs qui cochent la case « nouveautes » (décochée par défaut,
 * mainteneur, 22/12/2026) ; 1.189.0 à 1.189.2 n'en ont pas, la note de
 * 1.189.0 ayant été retirée à la demande du mainteneur.
 */
const NOUVEAUTES = [
  {
    version: "1.201.2",
    notes: [
      "Le bouton « Sonder » montre maintenant le nombre et l'unité qu'il enverra (réglage de Préférences → Attaque), en plus petit sous le lieu ; s'il n'y a pas la place, il affiche « N unités ».",
    ],
  },
  {
    version: "1.198.0",
    notes: [
      "La cadence des floods et des chasses est sur « Minimal » par défaut pour tout le monde (réglable dans Préférences → Attaque et le lanceur de chasses) : chaque attaque part dès la réponse de la précédente.",
      "Site de suivi : ta « place libre » plafonne désormais le remplissage d'un convoi, et un message au centre de l'écran te prévient quand elle tombe à 0.",
    ],
  },
  {
    version: "1.196.0",
    notes: [
      "Le script se met désormais à jour depuis sa nouvelle adresse : plus rien à faire après cette réinstallation. Pour un bug, envoie le journal de débug (Préférences → Général) au mainteneur.",
    ],
  },
  {
    version: "1.195.1",
    notes: ["Préférences → Général : la section Tutoriel est maintenant la dernière de l'onglet."],
  },
  {
    version: "1.195.0",
    notes: [
      "Après une mise à jour, des tutos courts montrent ce qui change, une seule fois, puis restent dans Préférences → Général → Tutoriel. Ceux de cette version (mot de passe du site de suivi, partage des stats membres, notification des nouveautés, mise à jour de l'extension) sont obligatoires.",
    ],
  },
  {
    version: "1.194.0",
    notes: [
      "Pages Reine, Construction et Laboratoire : sous chaque unité, bâtiment ou recherche encore bloqué, un bloc « Déblocage » donne les niveaux de prérequis qui manquent, leur coût et leur durée, comme dans Optizzz.",
    ],
  },
  {
    version: "1.193.1",
    notes: [
      "Stats membres : les autorisations de partage du sujet « Réglages de l'extension » sont relues à chaque ouverture de la vue et de l'onglet Préférences → Partage de données, un changement compte donc tout de suite.",
    ],
  },
  {
    version: "1.193.0",
    notes: [
      "Stats membres : le TdC de chaque membre est affiché pour tous, plus seulement pour les chefs. Toutes les colonnes sont toujours là : une information non partagée est marquée « - » en rouge.",
    ],
  },
  {
    version: "1.192.0",
    notes: [
      "Stats membres : toutes tes statistiques sont relevées pour le fichier de l'alliance, aussi quand ta Couveuse, ton Solarium ou ta Technique de ponte change de niveau ; les chefs voient tout, les autres membres voient, avec les pseudos, ce que la section « Autorisation de partage » des réglages de l'alliance permet. Tes cases de Préférences → Partage de données disent ce que tu souhaites montrer, et le bouton « Prévenir » prévient le responsable quand elles changent.",
    ],
  },
  {
    version: "1.191.1",
    notes: ["Page Convois : les montants d'avance du Récapitulatif ne sont plus en gras."],
  },
  {
    version: "1.191.0",
    notes: [
      "Page Convois : un clic sur le montant d'une avance du Récapitulatif remplit le convoi comme pour un convoi classique, sans dépasser le montant demandé. Le vert des avances est plus franc, pour ne plus le confondre avec le bleu de la place libre en stock.",
    ],
  },
  {
    version: "1.190.3",
    notes: [
      "Site de suivi des convois : l'extension prépare une connexion qui pourra marcher sur iPhone, dès que le site l'acceptera.",
    ],
  },
  {
    version: "1.190.2",
    notes: [
      "Vérification des convois : un convoi dont le jeu n'a pas laissé lire la conversation est marqué « Non vérifié » au lieu de « Aucun message ».",
    ],
  },
  {
    version: "1.190.1",
    notes: [
      "Quand le jeu refuse des requêtes parce qu'il en reçoit trop, l'extension te prévient et réessaie quelques fois avant d'abandonner une lecture. Une action (attaque, chasse, déplacement d'armée) n'est jamais renvoyée toute seule.",
    ],
  },
  {
    version: "1.190.0",
    notes: [
      "Page Convois : quand ta place libre en stock passe à 0, la case « Je ne souhaite pas recevoir de convois » est cochée sur le site. Cette case, ta demande d'avance et ta place libre prennent les couleurs qu'elles ont dans le Récapitulatif quand elles sont actives.",
    ],
  },
  {
    version: "1.188.0",
    notes: [
      "Page Convois : la ligne « Prochain lancement optimisé » (heure à partir de laquelle un convoi peut découvrir du TdC) est proposée à tous. Elle s'active dans Préférences → Convois, case décochée par défaut.",
    ],
  },
  {
    version: "1.187.2",
    notes: [
      "Page Convois : le trait pointillé de la ligne « Prochain lancement optimisé » passe au-dessus d'elle, entre les convois en cours et cette ligne.",
    ],
  },
  {
    version: "1.187.1",
    notes: [
      "Page Convois, ligne « Prochain lancement optimisé » (réservée au mainteneur) : elle ne donne plus que l'heure, le détail s'affiche au survol ou au toucher, une information par ligne. Un trait pointillé la sépare du Récapitulatif.",
    ],
  },
  {
    version: "1.187.0",
    notes: [
      "Page Convois : une ligne « Prochain lancement optimisé », réservée au mainteneur pour l'essayer, donne l'heure à partir de laquelle un convoi peut découvrir du TdC que reprendront les ouvrières d'un convoi qui rentre avant la récolte. Rien ne change pour les autres joueurs.",
    ],
  },
  {
    version: "1.186.0",
    notes: [
      "Quand le Google Sheet de l'alliance et le site de suivi des convois ne répondent ni l'un ni l'autre, un message propose de vérifier l'accès aux sites de ton gestionnaire de scripts (Violentmonkey, Tampermonkey…).",
    ],
  },
  {
    version: "1.185.1",
    notes: [
      "Le journal de débug précise pourquoi le Google Sheet de l'alliance ne répond pas, pour aider à trouver ce qui bloque l'envoi des statistiques.",
    ],
  },
  {
    version: "1.185.0",
    notes: [
      "Le Récapitulatif de la page Convois montre en bleu la place libre en stock que chaque membre indique sur le site de suivi. Tu peux indiquer ou retirer la tienne sous la demande d'avance, sans passer par le site.",
    ],
  },
  {
    version: "1.184.4",
    notes: [
      "Le Récapitulatif de la page Convois s'affiche en une fois, quand toutes les informations du site de suivi sont arrivées, au lieu de se remplir par morceaux. Une ligne sous son titre donne le temps de chargement.",
    ],
  },
  {
    version: "1.184.3",
    notes: [
      "Sans vitesse d'attaque connue (page Laboratoire jamais lue), les temps de trajet, retours et heures de synchro sont marqués inconnus au lieu d'être trop longs. L'estimateur de vitesse d'attaque de la boîte Combat ne compte plus de trajet retour, et la vérification des convois n'utilise plus ta vitesse d'attaque pour ceux que tu reçois (c'est celle de l'expéditeur qui compte).",
    ],
  },
  {
    version: "1.184.2",
    notes: [
      "Page Ennemis : la colonne « Temps » est calculée sur les coordonnées des joueurs, et non plus sur la distance arrondie au-dessus par le jeu, qui l'allongeait de quelques minutes. Dans de rares cas, l'heure copiée d'une attaque, celle des renforts et l'arrivée attendue des convois en route étaient décalées : c'est corrigé, et l'onglet Multi-flood de la boîte Combat n'invente plus de temps de trajet sans coordonnées.",
    ],
  },
  {
    version: "1.184.1",
    notes: [
      "Simulateurs de combat : les paliers et la réplique du défenseur sont alignés à gauche, y compris sous le rapport centré de la boîte Combat.",
    ],
  },
  {
    version: "1.184.0",
    notes: [
      "Simulateurs de combat : l'explication de la réplique du défenseur tient en une courte ligne (one-shot, FdF et vie HB), le détail des termes dans son info-bulle.",
    ],
  },
  {
    version: "1.183.0",
    notes: [
      "Simulateurs de combat : paliers de réplique plus courts, « Atteint » en vert ou ce qui manque en rouge, avec son équivalent en Tanks, sinon en Artilleuses, sinon en Jeunes Soldates selon tes unités débloquées.",
    ],
  },
  {
    version: "1.182.0",
    notes: [
      "Simulateurs de combat (page du jeu et boîte Combat) : avant la réplique du défenseur, la FdF qui donne une réplique de 10, 30 et 50 %, avec la FdF qui manque et son équivalent en Tanks selon le niveau d'Armes de l'attaquant.",
    ],
  },
  {
    version: "1.181.2",
    notes: [
      "Boîte Combat : le simulateur applique la réplique exacte du jeu (100, 50, 30 ou 10 % selon la vie hors bonus, seulement quand toute la défense meurt au 1er tour) au lieu de 10 % dès que l'attaque dépassait la vie. L'analyse de sonde demande une FdF strictement au-dessus de 3 fois la vie hors bonus pour la réplique à 10 %.",
    ],
  },
  {
    version: "1.181.1",
    notes: [
      "Simulateur de combat : la réplique du défenseur (100, 50, 30 ou 10 %) passe en bas du rapport, avec la règle du jeu qui la donne (toute la défense tuée au 1er tour, dégâts comparés à 1,5, 2 ou 3 fois sa vie hors bonus).",
    ],
  },
  {
    version: "1.181.0",
    notes: [
      "Simulateur de combat : sous le résultat, la réplique du défenseur (100 %, 30 % ou 10 %), lue dans les dégâts qu'il rend au premier tour.",
      "Une case « Simulateur de combat » s'ajoute dans Préférences → Pages pour la retirer.",
    ],
  },
  {
    version: "1.180.0",
    notes: [
      "L'export des rapports de chasse se fait tout seul pour les joueurs de la liste « Chasseurs » de l'alliance : à la première page ouverte après le mercredi ou le dimanche 22h, sans clic ni réglage. La case qui le gérait disparaît des Préférences.",
    ],
  },
  {
    version: "1.179.2",
    notes: [
      "Page Convois, Récapitulatif : pour un joueur qui ne veut pas de convois, seule la ligne des convois classiques est barrée et en rouge, son avance demandée restant lisible dessous, en vert. Sans convoi prévu vers lui, « ⚠️ Plein ⚠️ » a sa propre ligne au-dessus de l'avance.",
    ],
  },
  {
    version: "1.179.1",
    notes: ["Page Convois, Récapitulatif : retrait des lignes d'aperçu « Fictif »."],
  },
  {
    version: "1.179.0",
    notes: [
      "Préférences → Attaque : choisis la première unité envoyée au flood (par exemple les Soldates Naines, puis les Naines d'Elite…), les unités d'avant partant en dernier. Par défaut rien ne change : les Jeunes Soldates Naines d'abord.",
    ],
  },
  {
    version: "1.178.1",
    notes: [
      "Page Convois, Récapitulatif : la coche ✅ d'un joueur reste sur la ligne de son convoi quand il a aussi demandé une avance. Page d'attaque : plus d'espace vide au-dessus des unités gardées, et un espace sépare le cadre « Armée » du Lanceur de Flood.",
    ],
  },
  {
    version: "1.178.0",
    notes: [
      "Page d'attaque : les unités gardées se règlent aussi sous le bouton d'attaque du jeu, dont les champs Armée en sont diminués, et d'autres unités ne s'ajoutent qu'avec la case « Ajouter d'autres unités à garder ». La liste des unités gardées et le lien vers les Préférences sous le Lanceur de Flood sont retirés.",
    ],
  },
  {
    version: "1.177.0",
    notes: [
      "Page Convois, Récapitulatif : le convoi à faire reste sur la première ligne d'un joueur et une avance demandée passe dessous, chaque statut sur sa ligne, en face de son libellé dans « Statut des stocks ».",
    ],
  },
  {
    version: "1.176.1",
    notes: [
      "Page Convois, Récapitulatif : le montant d'une avance demandée reste sur la même ligne que le convoi à faire et que « (+avance) ».",
    ],
  },
  {
    version: "1.176.0",
    notes: [
      "Page Convois : « ⚠️ Plein ⚠️ » et les autres marques d'un joueur qui ne veut pas de convois viennent maintenant de la page Soldes du site de suivi, pour tous les membres, et plus seulement pour ceux à qui tu livres.",
    ],
  },
  {
    version: "1.175.1",
    notes: [
      "Page Membres de l'alliance : l'info-bulle d'un membre s'ouvre au-dessus du pointeur dans la moitié basse de l'écran, pour ne plus cacher le bas du tableau.",
    ],
  },
  {
    version: "1.175.0",
    notes: [
      "Chat général : un bouton « Exporter le CG », réservé au mainteneur, archive les messages affichés dans son Google Sheet. Rien ne change pour les autres joueurs.",
    ],
  },
  {
    version: "1.174.0",
    notes: [
      "Lanceur de chasses : une colonne « JSN min » peut montrer, pour chaque chasse, les JSN à envoyer au moins (ses pertes max estimées), en rouge quand la chasse en emporte moins. À cocher dans Préférences → Ressources, masquée par défaut.",
    ],
  },
  {
    version: "1.173.6",
    notes: [
      "Convoi avant la récolte : sur certains téléphones, depuis la 1.173.3, les ouvrières d'un convoi sur le point de rentrer n'étaient plus comptées. C'est corrigé.",
    ],
  },
  {
    version: "1.173.5",
    notes: [
      "Retard des heures partagées dans le forum (Préférences → Général) : 30 min au plus au lieu de 59, réglé dans un champ au lieu d'un curseur ; 0 reste la valeur par défaut, un réglage plus haut est ramené à 30.",
    ],
  },
  {
    version: "1.173.4",
    notes: [
      "Retrait des deux modes de test réservés aux joueurs de la ligne « Journal » : la ligne « (test) » du Récapitulatif des convois et le flood fictif de l'alerte des floods.",
    ],
  },
  {
    version: "1.173.3",
    notes: [
      "Convoi avant la récolte : le calcul vaut pour un lancement immédiat, l'heure limite affichée étant celle où une récolte de plus compterait (au plus 5 min) ; un convoi rentré entre l'ouverture de la page Convois et le clic n'est plus compté deux fois.",
    ],
  },
  {
    version: "1.173.2",
    notes: [
      "Convois : « Convoi avant la récolte » est maintenant coché par défaut ; sans Compte+, il ne change rien.",
      "Les TdC des membres sont lus directement sur le classement de l'alliance : une lecture de moins pour le calcul des convois, « Mes attaques en cours » et le TdC à l'impact.",
    ],
  },
  {
    version: "1.173.1",
    notes: [
      "Journal de débug : les erreurs du jeu lui-même (par exemple sur la Messagerie) sont notées comme information et ne déclenchent plus l'envoi du journal.",
    ],
  },
  {
    version: "1.173.0",
    notes: [
      "Préférences → Général : « Exporter le journal détaillé » enregistre un fichier qui décrit tes clics sur un montant du Récapitulatif (étapes du calcul, attente et durée de chaque lecture), à joindre à un signalement. Les joueurs de la ligne « Journal » des réglages de l'alliance peuvent y avoir un convoi de test, à régler dans le sujet « Réglages de l'extension ».",
    ],
  },
  {
    version: "1.172.2",
    notes: [
      "Convois : avec « Convoi avant la récolte », « Lancer le convoi » reste grisé jusqu'à la fin du calcul, et une confirmation est demandée si tu lances après l'heure jusqu'à laquelle le calcul est valable. Le calcul ne lit plus la page Armée quand aucune de tes attaques n'arrive avant le retour du convoi, et ne simule que celles qui arrivent avant.",
    ],
  },
  {
    version: "1.172.1",
    notes: [
      "Pendant le tutoriel, la ligne inventée joueur_fictif est tout en haut du tableau des membres, quel que soit le tri. Dans le tutoriel des bases, l'étape de sa synthèse attend ton clic sur « Suivant » au lieu de passer seule à la suivante.",
    ],
  },
  {
    version: "1.172.0",
    notes: [
      "« TdC à l'impact dès l'ouverture » est coché par défaut, et le tutoriel des bases présente la page d'attaque (lieu, partage, sonde, synchro, Lanceur de Flood) puis la vue des floods de la page Membres.",
      "La vue des floods y montre la synthèse de joueur_fictif, une ligne inventée visible seulement pendant le tutoriel, avec son heure de synchro.",
    ],
  },
  {
    version: "1.171.5",
    notes: [
      "Sur téléphone, sans Compte+, les boutons de mise en forme du chat reprennent la taille du bouton « Envoyer ».",
    ],
  },
  {
    version: "1.171.4",
    notes: [
      "Sur téléphone, les messages du chat de l'alliance reprennent la taille du reste du chat.",
    ],
  },
  {
    version: "1.171.3",
    notes: [
      "Le tutoriel est ouvert à tous les joueurs qui ont un rôle (Chasseur, Grenier ou Passeur) dans les réglages de l'alliance.",
    ],
  },
  {
    version: "1.171.2",
    notes: [
      "Boutons : « GIF » et « Smileys » du chat reprennent la taille d'« Envoyer » sur téléphone, les boutons des lignes de convoi celle de « Lancer le convoi », et ceux des Préférences et de la boîte Combat ont tous la même taille. Les boutons qui lancent des floods sont tous verts (terrain), ceux de la boîte Combat compris.",
    ],
  },
  {
    version: "1.171.1",
    notes: [
      "Convois : l'option « Convoi avant la récolte » ne sert plus qu'avec le Compte+ réglé sur l'affectation automatique Nourriture ou Matériaux. Sans elle, un clic sur un montant du Récapitulatif garde de nouveau les ouvrières qui exploitent ton TdC.",
    ],
  },
  {
    version: "1.171.0",
    notes: [
      "Tutoriel « Les bases » : l'étape du rôle est toujours montrée, deux étapes présentent le choix des pages où l'extension agit et la case « Désactiver l'extension », et la numérotation des étapes n'a plus de trou. La colonne « Retour » des floods reste cochée pour les Greniers.",
    ],
  },
  {
    version: "1.170.0",
    notes: [
      "Tutoriel « Les bases » complété (mise à jour de l'extension, mot de passe du site de suivi, antisondes, sonde, colonnes des floods), et « Précédent » ne renvoie plus à l'étape suivante. Nouveaux réglages par défaut, appliqués aussi si tu avais gardé les anciens : antisondes 1 en terrain et 50 en dôme, sonde de 100 de la première unité disponible, colonne « Retour » des floods cochée ; les GIF et smileys de l'alliance sont toujours affichés.",
    ],
  },
  {
    version: "1.169.1",
    notes: [
      "Le tutoriel ouvre le dimanche 6 décembre à 16h (heure du jeu) : il te sera proposé à la première page ouverte ensuite, puis restera dans Préférences → Général → Tutoriel.",
    ],
  },
  {
    version: "1.169.0",
    notes: [
      "Tutoriels refaits : quatre parcours courts (bases, Grenier, Passeur, Chasseur), une ou deux phrases par étape, et ils avancent seuls dès que tu as fait l'action montrée. Ils restent dans Préférences → Général → Tutoriel, celui de ton rôle en bleu.",
    ],
  },
  {
    version: "1.168.0",
    notes: [
      "Tutoriel Grenier refait : plus court, il t'accompagne pour créer et trier ta liste du Récapitulatif, faire un vrai convoi (ou une avance d'essai de 1 matériau) et le noter sur le site de suivi, puis lire le conseil de l'Étable à pucerons. Il passe à l'étape suivante quand tu as fait l'action, et la ligne « Destinataire du convoi d'essai » des réglages de l'alliance choisit qui reçoit l'avance d'essai.",
    ],
  },
  {
    version: "1.167.1",
    notes: [
      "Pages Armée et d'attaque : la ligne « Retour le » sous chaque attaque n'est plus ajoutée avec le Compte+, dont le détail donne déjà l'heure d'arrivée, qui est celle du retour. Sans Compte+, elle reste.",
    ],
  },
  {
    version: "1.167.0",
    notes: [
      "Tutoriel : une visite guidée des outils de l'extension, les bases puis un parcours par rôle (Grenier, Passeur, Chasseur), proposée une fois et toujours disponible dans Préférences → Général → Tutoriel. Les chasseurs de la liste de l'alliance reçoivent une fois le réglage conseillé du lanceur (Ratio en Auto, pertes acceptées à 40 %), et une ligne « Passeurs » rejoint les réglages de l'alliance.",
    ],
  },
  {
    version: "1.166.6",
    notes: [
      "Vérification des convois : un convoi bien reçu au début des 7 jours pouvait passer en « Aucun message dans la Messagerie » quand le jeu avait supprimé la conversation d'un convoi identique plus ancien. Corrigé.",
    ],
  },
  {
    version: "1.166.5",
    notes: [
      "Site de suivi des convois passé en https : tu n'as pas à l'accepter de nouveau ni à retaper ton mot de passe. Si le site répond depuis une autre adresse que celle des réglages de l'alliance, la page Convois le dit au lieu de « mot de passe refusé ».",
    ],
  },
  {
    version: "1.166.4",
    notes: [
      "Page Reine sans Compte+ : l'Artilleuse et les unités suivantes affichaient le temps et la nourriture de l'unité d'à côté (un Tank ceux de la Soldate d'élite), et le clic sur le sablier ou la pomme n'ouvrait pas de champ quand une unité plus haut était bloquée. Corrigé.",
    ],
  },
  {
    version: "1.166.3",
    notes: [
      "Floods sur un joueur hors alliance : son TdC est maintenant lu sur sa page à l'ouverture de la page (page Membres, page d'un membre, « Mes attaques en cours », TdC à l'impact, Multi-flood), au lieu du TdC noté au lancement du flood, pour calculer la prise et la portée à l'impact. Ses chasses et les attaques d'autres alliances restent inconnues.",
    ],
  },
  {
    version: "1.166.2",
    notes: [
      "Site de suivi des convois : sur un navigateur qui ne garde pas ta connexion au site (vu sur iPhone et sur un téléphone Android), l'extension renvoie elle-même le cookie de connexion du site, comme le fait la page du site.",
    ],
  },
  {
    version: "1.166.1",
    notes: [
      "Lanceur de chasses sur téléphone : « Armée et niveaux utilisés » n'écrit plus ses unités et ses niveaux lettre par lettre ; l'armée et les niveaux s'affichent l'un sous l'autre quand l'écran est étroit.",
    ],
  },
  {
    version: "1.166.0",
    notes: [
      "Page Convois : nouveau bloc « Vérification des convois ». Un clic sur « Vérifier » compare ce que le site de suivi a noté ces 7 derniers jours aux convois arrivés dans ta Messagerie, et met en tête ceux qui ne correspondent pas (aucun message, montant différent, convoi non déclaré ou annulé sur le site).",
    ],
  },
  {
    version: "1.165.0",
    notes: [
      "Lanceur de chasses : l'XP prévue de chaque chasse s'affiche (une estimation), et la répartition « Mélangée » de Préférences → Ressources donne à chaque chasse la même composition, ce qui fait en général plus évoluer les Jeunes Soldates. L'alerte des floods sur toi regarde désormais 3 h à l'avance par défaut.",
    ],
  },
  {
    version: "1.164.0",
    notes: [
      "Lanceur de chasses : dans Préférences → Ressources, choisis l'ordre des unités envoyées en priorité pour l'XP (par exemple les Jeunes Soldates puis les Soldates avant les Artilleuses). Les premières de la liste partent dans les chasses à part, où l'XP est la plus forte.",
    ],
  },
  {
    version: "1.163.4",
    notes: [
      "Convois, Récapitulatif : si tu reçois des convois, « Convoi à faire » montre en négatif ce que chaque membre doit encore te livrer. La ligne « Total » donne le total du site de suivi, à livrer ou à recevoir, quels que soient les membres affichés.",
    ],
  },
  {
    version: "1.163.3",
    notes: [
      "Convois, Récapitulatif : « − Retirer tous les membres » vide le tableau d'un coup, et « + Ajouter tous les membres » disparaît quand tous les membres lus à son dernier clic sont déjà suivis.",
    ],
  },
  {
    version: "1.163.2",
    notes: [
      "Replacer l'armée : des unités pondues vers le TdC ou le dôme pendant le replacement n'arrêtent plus les déplacements, le TdC reçoit toujours son antisonde. Elles sont signalées dans le message de réussite au lieu d'un avertissement.",
    ],
  },
  {
    version: "1.163.1",
    notes: [
      "Convois : les boutons de la demande d'avance ont le style de « Lancer le convoi », et le résultat s'affiche sur sa propre ligne.",
    ],
  },
  {
    version: "1.163.0",
    notes: [
      "Convois, Récapitulatif : coche « Je ne souhaite pas recevoir de convois » et publie ou retire ta demande d'avance, directement sur le site de suivi. Une ligne « Total » donne ce qu'il te reste à livrer, et un bouton ajoute tous les membres de l'alliance d'un clic.",
    ],
  },
  {
    version: "1.162.4",
    notes: [
      "Relevé des stats membres : la Naine d'Élite de la page Reine n'est plus confondue avec la Soldate Naine, ce qui bloquait le relevé de certains joueurs.",
    ],
  },
  {
    version: "1.162.3",
    notes: [
      "Tes floods partagés ne sont plus retirés du forum quand le jeu affiche un avertissement à la place de la liste des attaques (cible sortie de portée…). Si c'est déjà arrivé, repartage-les depuis la page Armée avec « Partager tous ».",
    ],
  },
  {
    version: "1.162.2",
    notes: [
      "Relevé des stats membres : le nom des unités de la page Reine est aussi cherché dans ses images. Quand elles ne sont toujours pas reconnues, le journal de débug note ce qui a été lu, sans les effectifs de l'armée.",
    ],
  },
  {
    version: "1.162.1",
    notes: [
      "« Gérer MF » : boutons au style de la page Membres, en vert, et les cibles validées arrivent dans le Multi-flood avec toutes leurs attaques cochées. Les info-bulles des entrepôts et des coûts signalent le TdC sans ouvrière, qui ne produit rien.",
    ],
  },
  {
    version: "1.162.0",
    notes: [
      "Multi-flood opti : choix de la méthode, Optimisée ou Dégressive (réglée dans Préférences → Attaque), avec des attaques à ajouter ou supprimer par cible. Page Membres : « Gérer MF » à côté de « Rechercher » pour choisir jusqu'à 5 cibles à portée, voir la prise possible maintenant et à l'impact, puis les envoyer dans le Multi-flood opti.",
    ],
  },
  {
    version: "1.161.1",
    notes: [
      "Laboratoire : les conseils sous « Bouclier Thoracique » et « Armes » prennent la forme du dépliant de rentabilité de l'étable, sur toute la largeur sous la recherche.",
    ],
  },
  {
    version: "1.161.0",
    notes: [
      "Laboratoire : sous « Armes », le même conseil que sous le Bouclier, comparé sur l'attaque ou la défense au choix ; il remplace l'ancienne estimation de rentabilité. Sur téléphone, le navigateur ne grossit plus le texte des blocs de l'extension.",
    ],
  },
  {
    version: "1.160.0",
    notes: [
      "Laboratoire : sous « Bouclier Thoracique », le conseil d'Optizzz dit si le niveau suivant renforce plus ton armée que les unités que la Reine pondrait à la place des ouvrières qu'il coûte. Correction des temps de ponte et de la nourriture du Concierge d'élite et du Tank d'élite, d'après le jeu.",
    ],
  },
  {
    version: "1.159.0",
    notes: [
      "Préférences → Partage de données : nouvelle case « Sans config alliance sur ce serveur », pour une alliance qui n'a pas réglé l'extension. Cochée, l'extension ne lit plus le forum de l'alliance et retire ce qui ne sert qu'à plusieurs (partages, GIF et smileys de l'alliance, Stats membres, alerte des floods).",
    ],
  },
  {
    version: "1.158.0",
    notes: [
      "Messagerie : un bouton « GIF » (Mes GIF et GIF de l'alliance) à côté de « Smileys OUAF », dans un nouveau message comme dans une réponse, à tous ou à un seul. Les GIF que tu envoies depuis la Messagerie rejoignent aussi « Mes GIF ».",
    ],
  },
  {
    version: "1.157.3",
    notes: [
      "Récapitulatif de la page Convois : sans convoi prévu vers un membre, le montant de l'avance qu'il a demandée prend la place du « — » dans « Convoi à faire ».",
    ],
  },
  {
    version: "1.157.2",
    notes: [
      "Récapitulatif de la page Convois : la colonne « Statut des stocks » écrit « (+avance) » au lieu de « Avance » pour un membre qui a demandé une avance.",
    ],
  },
  {
    version: "1.157.1",
    notes: [
      "Récapitulatif de la page Convois : la colonne « Statut des stocks » affiche aussi « Avance » en vert et en gras pour un membre qui a demandé une avance sur le site de suivi.",
    ],
  },
  {
    version: "1.157.0",
    notes: [
      "Page Convois : le Récapitulatif montre en vert, après le convoi à faire, l'avance qu'un membre suivi a demandée sur la page Avances du site de suivi, « (+montant) ».",
    ],
  },
  {
    version: "1.156.9",
    notes: [
      "Lanceur de Flood, méthode « Optimisée » : supprimer une attaque laisse aux autres leur montant, au lieu de les recalculer pour le nouveau nombre d'attaques.",
    ],
  },
  {
    version: "1.156.8",
    notes: [
      "Lanceur de Flood, méthode « Optimisée » : tu peux maintenant supprimer ou ajouter une attaque et modifier un montant, comme dans les autres méthodes. Un montant saisi est gardé, comme ceux des attaques d'avant, et les attaques suivantes sont recalculées à partir des TdC qu'il laisse.",
    ],
  },
  {
    version: "1.156.7",
    notes: [
      "Chasses partagées : une ligne par minute d'arrivée au forum, au lieu d'une seule pour une série étalée sur plusieurs minutes, dont les premières chasses arrivées étaient comptées deux fois par les autres membres. Le bloc « Mes attaques en cours » et la synthèse des chasses de la page Ressources montrent aussi une ligne par minute.",
    ],
  },
  {
    version: "1.156.6",
    notes: [
      "TdC à l'impact et évolutions du TdC : une chasse ou un flood arrivé dans la minute où le TdC est lu n'est plus compté deux fois. Une chasse partagée avec un retard depuis un autre appareil n'est plus proposée au partage une seconde fois, ce qui faisait un doublon au forum.",
    ],
  },
  {
    version: "1.156.5",
    notes: [
      "Page Membres sur téléphone : le cadre reprend presque toute la largeur de l'écran, comme avant la 1.156.1. La police du tableau se réduit pour que toutes les colonnes s'affichent.",
    ],
  },
  {
    version: "1.156.4",
    notes: [
      "Lanceur de chasses (proposé par Grim) : les chasses d'une série partent plus vite, la page n'est plus relue avant chacune. L'intervalle entre les chasses propose aussi « Minimal » (dès que la précédente est confirmée) et 1 seconde.",
    ],
  },
  {
    version: "1.156.3",
    notes: [
      "Unités d'élite écrites « d’Élite » : les Statistiques et le replacement de la page Armée, et l'armée du Lanceur de Flood, les comptent de nouveau. Lanceur de Flood : une attaque retirée avec « Supprimer une attaque » n'est plus envoyée, et avec une antisonde, Uniforme et Dégressive calculent une attaque par ligne.",
    ],
  },
  {
    version: "1.156.2",
    notes: [
      "Unités d'élite : le jeu écrit désormais « d’Élite » avec une majuscule, et l'extension ne les reconnaissait plus. Le lanceur de chasses, le Multi-flood, le replacement de l'armée et les autres lectures de l'armée les comptent de nouveau.",
    ],
  },
  {
    version: "1.156.1",
    notes: [
      "Téléphone sans « site pour ordinateur » : l'horloge ne cache plus le menu du jeu (sa première icône ouvre les encadrés, dont celui de l'extension), ni le bloc « Mes attaques en cours » et les bandeaux placés sous le menu. Les listes des Ennemies et des Membres, la synthèse des chasses et la ligne d'envoi du chat n'élargissent plus la page.",
    ],
  },
  {
    version: "1.156.0",
    notes: [
      "Évolution du TdC (page d'un membre, info-bulle de la page Membres) : la colonne Synchro affiche « HdP (heure) » quand la cible sera hors de ta portée à l'arrivée du flood, d'après les mouvements partagés connus.",
    ],
  },
  {
    version: "1.155.2",
    notes: [
      "Carte de l'alliance : la couleur, la forme, la taille et le bouton de chaque ligne sont alignés en colonnes ; sur téléphone, le nom passe au-dessus de ses réglages.",
    ],
  },
  {
    version: "1.155.1",
    notes: [
      "Carte de l'alliance : légende allégée, sans la mention des cases à plusieurs membres.",
    ],
  },
  {
    version: "1.155.0",
    notes: [
      "Carte de l'alliance : ta fourmilière a sa propre ligne, sous celle de ton alliance, avec sa couleur, sa forme, sa taille et un bouton « Masquer » indépendant de celui de l'alliance.",
    ],
  },
  {
    version: "1.154.0",
    notes: [
      "Carte de l'alliance : choisis un joueur de départ et une Vitesse d'attaque, un tableau sous la carte donne son temps de trajet vers chacun des joueurs affichés, du plus proche au plus loin.",
    ],
  },
  {
    version: "1.153.0",
    notes: [
      "Carte de l'alliance : un bouton « Masquer » sur la ligne de ton alliance la retire de la carte, pour ne regarder que les joueurs et alliances ajoutés ; « Afficher » la remet.",
    ],
  },
  {
    version: "1.152.1",
    notes: [
      "Recherche d'un joueur (Multi-flood opti, convois, boîte Combat, radar) : les pseudos qui commencent par ce que tu tapes sont proposés en premier, sans requête de plus au jeu.",
    ],
  },
  {
    version: "1.152.0",
    notes: [
      "Carte de l'alliance : en tapant un pseudo ou un tag, la carte propose les noms qui correspondent. Chaque ligne, dont celle de ton alliance (ses membres), a sa couleur, sa forme (rond, carré, losange, triangles, croix) et sa taille.",
    ],
  },
  {
    version: "1.151.1",
    notes: [
      "Carte de l'alliance : neuf couleurs au choix pour les joueurs et alliances ajoutés (bleu, violet, rose, vert, orange, noir, bleu marine, bordeaux, gris), avec un aperçu de la couleur choisie.",
    ],
  },
  {
    version: "1.151.0",
    notes: [
      "Carte de l'alliance : même échelle en X et en Y (les distances à l'œil sont celles des temps de trajet), dessinée seulement quand tu l'ouvres, la chaîne entre membres calculée à la demande. Tu peux y ajouter des joueurs ou des alliances entières (alliés, ennemis, recrues), en losanges à la couleur de ton choix.",
    ],
  },
  {
    version: "1.150.4",
    notes: [
      "Page Armée, bloc « Mes attaques en cours » : la colonne « Lieu » revient (TdC, Dôme ou Loge) pour chaque attaque et chaque flood reçu.",
    ],
  },
  {
    version: "1.150.3",
    notes: [
      "Mise à jour avec Violentmonkey : le lien « mettre à jour » de la boîte « Extension OUAF » et le bouton des Préférences ouvrent la page d'installation au premier plan, et l'onglet vide qui restait est refermé.",
    ],
  },
  {
    version: "1.150.2",
    notes: [
      "Page Armée sans Compte+ : « Replacer l'armée » ne se termine plus par « le jeu n'a pas répondu » alors que l'armée a bien été replacée.",
    ],
  },
  {
    version: "1.150.1",
    notes: [
      "Site de suivi des convois : sur un navigateur qui ne garde pas la connexion au site (Userscripts sur iPhone), un message clair le dit, au lieu d'erreurs à chaque page. Corrections d'erreurs vues dans les journaux de débug.",
    ],
  },
  {
    version: "1.150.0",
    notes: [
      "Page Armée, bloc « Mes attaques en cours » : « Annuler » sur tes chasses que le jeu permet encore d'annuler ; la chasse est annulée et son partage retiré du forum.",
    ],
  },
  {
    version: "1.149.3",
    notes: [
      "Page d'attaque : la date et l'heure de retour s'affichent aussi sous chaque attaque de la liste « Attaque(s) en cours », dès que tu viens de lancer.",
    ],
  },
  {
    version: "1.149.2",
    notes: [
      "Heures de tes chasses et floods partagés dans le forum : plus aucun retard par défaut, pour tout le monde. Tu peux toujours en choisir un dans Préférences → Général.",
    ],
  },
  {
    version: "1.149.1",
    notes: [
      "Heures des chasses partagées : pas de retard par défaut pour les joueurs au rôle Chasseur (5 min au hasard pour les autres), et les curseurs de Préférences → Général tiennent sur une ligne au téléphone. Page Convois : une seule notification reste, quand le montant est réduit faute d'ouvrières pour le porter.",
    ],
  },
  {
    version: "1.149.0",
    notes: [
      "L'heure de tes chasses partagées dans le forum est retardée de 0 à 5 min au hasard, et celle de tes floods si tu le choisis (Préférences → Général), pour qu'une fuite ne donne pas l'heure exacte où ton armée est dehors. Page Reine : date de fin de chaque ponte ; page Armée : date et heure de retour sous chaque attaque ; page Convois : le Récapitulatif se met à jour quand tu enregistres un convoi.",
    ],
  },
  {
    version: "1.148.3",
    notes: [
      "Colonne de gauche : l'encart sous « S5 pseudo » (Compte+ ou « Synthèse ») suit sa taille et ne recouvre plus la ligne du TdC, sur téléphone notamment.",
    ],
  },
  {
    version: "1.148.2",
    notes: [
      "Page Ressources : l'alerte des floods qui arrivent sur toi s'affiche sous le bouton « Envoyer », sur toute la largeur du lanceur.",
    ],
  },
  {
    version: "1.148.1",
    notes: [
      "Stats membres : pour les membres qui ne sont pas chefs, les joueurs sont affichés dans un ordre tiré au hasard à chaque chargement.",
    ],
  },
  {
    version: "1.148.0",
    notes: [
      "Stats membres : un seul niveau de partage ; les chefs voient les pseudos, les autres membres les mêmes stats sans pseudo, sauf le leur. Les réglages de l'extension sont envoyés une fois par jour au fichier des stats membres, pour aider à corriger les problèmes d'affichage.",
    ],
  },
  {
    version: "1.147.0",
    notes: [
      "Construction et Laboratoire : sans Compte+, la rentabilité de l'étable compte aussi les ouvrières parties en convoi. Convois : les trois marques des joueurs qui ne veulent pas de convois (ligne barrée, rouge, colonne) sont recochées une fois.",
    ],
  },
  {
    version: "1.146.0",
    notes: [
      "Page Ressources : à droite des boutons « Envoyer » du lanceur de chasses, une alerte signale les floods partagés sur toi qui arrivent dans l'heure. Le délai se règle dans Préférences → Ressources.",
    ],
  },
  {
    version: "1.145.3",
    notes: ["Stats membres : une espace sépare le nombre de son préfixe (3,67 M, 150 k)."],
  },
  {
    version: "1.145.2",
    notes: [
      "Stats membres : les grands nombres utilisent les préfixes du Système international k, M, G, T (3,67M au lieu de 3,67m).",
    ],
  },
  {
    version: "1.145.1",
    notes: [
      "Export des RC, stats membres et journal : l'« erreur 405 » qui apparaissait sur certains navigateurs (Opera) est corrigée.",
    ],
  },
  {
    version: "1.145.0",
    notes: [
      "Les jours où ton journal de débug contient une erreur, il est envoyé une fois au Google Sheet des stats membres de l'alliance, pour aider à corriger les bugs. La case est dans Préférences → Partage de données.",
    ],
  },
  {
    version: "1.144.0",
    notes: [
      "Préférences → Général : bouton « Copier le journal de débug ». Pour signaler un bug, copie-le et colle-le dans ton message.",
    ],
  },
  {
    version: "1.143.5",
    notes: [
      "Pages Construction et Laboratoire : sur téléphone, le texte de l'info-bulle du délai (« dispo dans … ») n'est plus agrandi par le navigateur.",
    ],
  },
  {
    version: "1.143.4",
    notes: [
      "« Multi-flood opti » s'ouvre de nouveau depuis le menu : le jeu ajoute maintenant un jeton à certaines adresses, que l'extension ne reconnaissait pas.",
    ],
  },
  {
    version: "1.143.3",
    notes: [
      "Stats membres sans Compte+ : si une chasse ou une attaque lancée depuis un autre appareil empêche encore de compter l'armée au 3e essai du jour, le relevé part sans CdF ni FdF. Page Convois : les trois marques d'un joueur qui ne veut pas de convois sont cochées par défaut, et le Récapitulatif défile sur téléphone au lieu d'élargir la page.",
    ],
  },
  {
    version: "1.143.2",
    notes: [
      "Préférences : moins de textes d'explication dans les onglets Général, Convois et Partage de données.",
    ],
  },
  {
    version: "1.143.1",
    notes: [
      "Stats membres : le relevé quotidien fonctionne maintenant sans Compte+. Les ouvrières parties en convoi et les troupes parties en chasse ou en attaque depuis ce navigateur sont comptées.",
    ],
  },
  {
    version: "1.143.0",
    notes: [
      "Page Convois : les marques d'un joueur qui ne veut pas de convois (ligne barrée, ligne en rouge, colonne « Statut des stocks ») se cumulent maintenant au choix, dans Préférences → Convois.",
    ],
  },
  {
    version: "1.142.1",
    notes: [
      "Page Convois : le tri choisi dans le Récapitulatif est gardé, même après avoir quitté la page ou le lendemain. Sans tri choisi, les joueurs restent dans l'ordre où tu les as ajoutés.",
    ],
  },
  {
    version: "1.142.0",
    notes: [
      "Page Convois : dans le Récapitulatif, un joueur qui a coché « Je ne souhaite pas recevoir de convois » sur le site de suivi est signalé (ligne barrée par défaut). Préférences → Convois permet de choisir plutôt une ligne en rouge ou une colonne « Statut des stocks ».",
    ],
  },
  {
    version: "1.141.2",
    notes: [
      "Construction et Laboratoire : le temps avant d'avoir les ressources s'écrit maintenant « dispo dans … », sous le coût comme dans l'info-bulle.",
    ],
  },
  {
    version: "1.141.1",
    notes: [
      "Construction, Laboratoire et encart des entrepôts : les convois que tu vas recevoir sont maintenant comptés (leurs lignes de la page Convois n'étaient pas lues), et une ligne illisible est signalée dans l'info-bulle du coût. Les niveaux de tes bâtiments et recherches ne sont plus effacés par une page Construction ou Laboratoire qui n'affiche pas leur liste, et la page Convois dit « inconnu » au lieu de « null » pour l'étable tant que la page Construction n'a pas été ouverte.",
    ],
  },
  {
    version: "1.141.0",
    notes: [
      "Construction et Laboratoire : sous le coût, le temps avant d'avoir les ressources compte maintenant les convois et le pillage (il remplace celui du Compte+), et l'info-bulle détaille le calcul en cycles de récolte de 30 min. L'historique des chasses n'est plus écrit dans le forum.",
    ],
  },
  {
    version: "1.140.1",
    notes: [
      "Colonne « Synchro » (info-bulle de la page Membres, page d'un membre) : l'heure de lancement s'affiche aussi sur chaque flood, pour arriver au début de sa minute, donc après lui.",
    ],
  },
  {
    version: "1.140.0",
    notes: [
      "Page Membres (info-bulle de la vue « Floods et chasses en cours ») et page d'un membre : nouvelle colonne « Synchro » sur les lignes « Chasse », la seconde où lancer une attaque pour qu'elle arrive au début de la minute du retour de chasse, donc après la chasse.",
      "Sur téléphone, le tableau de cette info-bulle défile au doigt : ses dernières colonnes étaient hors de l'écran.",
    ],
  },
  {
    version: "1.139.3",
    notes: [
      "Multi-flood opti : les floods lancés avec « Lancer + partager » sur une cible dont le pseudo avait été tapé sans ses majuscules (« grim » pour Grim) n'étaient pas partagés ; ils le sont, et la cible s'écrit maintenant comme dans le jeu. L'onglet Multi-flood de la boîte Combat avait le même problème.",
    ],
  },
  {
    version: "1.139.2",
    notes: [
      "Multi-flood opti : la ligne sous le nom de chaque cible est plus courte (« toi 134 964 (+61 648 chasse, +13 504 MF) » ; MF : les attaques cochées de ce multi-flood) et passe à la ligne au lieu de faire dépasser le tableau.",
    ],
  },
  {
    version: "1.139.1",
    notes: [
      "Portée : une cible qui a exactement le triple de ton TdC compte maintenant comme à portée partout (vue Membres, « à portée le … », Lanceur de Flood, TdC à l'impact), comme sur la page Flood TdC du Compte+ et dans le Multi-flood.",
    ],
  },
  {
    version: "1.139.0",
    notes: [
      "Multi-flood opti : un avertissement en rouge, au-dessus du bouton « Lancer + partager » et dans la confirmation, signale chacun de tes floods déjà lancés que les attaques cochées feraient sortir de portée (il ne prendrait plus rien).",
    ],
  },
  {
    version: "1.138.0",
    notes: [
      "Site de suivi des convois : plus besoin de remplir « Mon profil ». L'extension y écrit tes niveaux d'Étable à pucerons et de Champignonnière et ton nombre total d'ouvrières (convois compris), une fois par jour et dès que l'un de ces deux niveaux change. La case « Je ne souhaite pas recevoir de convois » n'est pas touchée.",
      "Il faut avoir accepté le site et enregistré son mot de passe dans Préférences → Convois, sur chaque navigateur ; sinon l'extension te prévient, une fois par jour. La dernière mise à jour est indiquée dans cet onglet.",
    ],
  },
  {
    version: "1.137.2",
    notes: [
      "Multi-flood opti : la ligne sous le nom de chaque cible donne les TdC d'où partent ses attaques, avec les attaques cochées sur les cibles plus proches, et d'où vient l'écart (chasses et floods en cours, ce multi-flood).",
      "Multi-flood opti : ces attaques comptent aussi pour les floods qui dépendent de ton TdC ; un flood déjà lancé qu'elles mettent hors de portée ne compte plus.",
    ],
  },
  {
    version: "1.137.1",
    notes: [
      "Construction et Laboratoire : info-bulle des coûts plus courte. « Matériaux suffisants dans 6j21h (Le 25/11 à 07h33) », « Pommes suffisantes dans … », la plus tardive en premier et en gras ; dessous, seulement pour ce qui manque, ce qui est compté (production du TdC, convois, pillage, champignonnière, armée), en vert ou en rouge.",
    ],
  },
  {
    version: "1.137.0",
    notes: [
      "Construction et Laboratoire : au survol (ou au toucher) du coût d'un bâtiment ou d'une recherche, ce qui manque en nourriture et en matériaux et l'heure où chacun sera en stock, puis l'heure où tout est réuni. La page Convois est relue à l'ouverture de la page pour compter les convois qui arrivent.",
      "Entrepôts : la champignonnière et la consommation de l'armée comptent à chaque récolte du jeu, toutes les 30 min, avec le terrain (et non plus en continu).",
      "L'annonce d'une nouvelle version dans la boîte « Extension OUAF » est vérifiée une fois par 24 h au plus (une fois par heure avant).",
    ],
  },
  {
    version: "1.136.0",
    notes: [
      "Stats membres : deux lignes de cases, « Partagé avec les chefs » et « Partagé avec les autres » (dans la vue Stats membres et dans Préférences → Partage de données).",
      "Champignonnière et Puceron sont toujours partagés avec les chefs.",
      "Les membres qui ne sont pas chefs voient dans le tableau les joueurs qui partagent des informations avec les autres, et ces informations-là.",
    ],
  },
  {
    version: "1.135.1",
    notes: [
      "Stats membres : l'entrée du menu Alliance et la vue reviennent pour tous (cases « Je partage ») ; seul le tableau est réservé aux chefs.",
    ],
  },
  {
    version: "1.135.0",
    notes: [
      "Stats membres : chaque joueur envoie de nouveau ses stats (la 1.134.0 réservait l'envoi à une liste, par erreur).",
      "La vue Stats membres (menu Alliance) est réservée aux chefs, listés sur la ligne « Chefs » du sujet « Réglages de l'extension » (forum caché).",
    ],
  },
  {
    version: "1.134.0",
    notes: [
      "Stats membres : seuls les joueurs de la ligne « Joueurs autorisés à partager des stats membres » du sujet « Réglages de l'extension » (forum caché) envoient leurs stats. Sans cette ligne, personne n'envoie rien.",
      "Un joueur qui n'est pas dans la liste le voit dans Préférences → Partage de données et dans la vue Stats membres.",
    ],
  },
  {
    version: "1.133.0",
    notes: [
      "Multi-flood opti : toutes les cibles dans un seul tableau, chacune encadrée, les cases des attaques alignées d'une cible à l'autre.",
      "Un seul bouton, « Lancer + partager », en vert (les attaques vont au terrain de chasse).",
      "Les unités gardées passent en bas de la page, sous un trait fin.",
    ],
  },
  {
    version: "1.132.2",
    notes: [
      "Stats membres : la police du tableau rétrécit (jusqu'à 60 %) pour qu'il tienne dans la page ; trop large malgré tout (téléphone), il défile en largeur.",
    ],
  },
  {
    version: "1.132.1",
    notes: ["Stats membres : CdF et FdF avec 3 chiffres, tronqués (3,67m ; 12,3k ; 150k)."],
  },
  {
    version: "1.132.0",
    notes: [
      "Multi-flood opti : même forme que la page Flood TdC du Compte+ (attaquant, une case « Pseudo » par cible, options repliées, un tableau par cible). Une case vide de plus apparaît pour ajouter une cible ; vider une case la retire.",
      "Case « Calculer avec le TdC de chacun à l'impact » : cochée, une ligne sous chaque cible dit d'où partent les chiffres ; décochée, les TdC actuels, comme le Compte+.",
      "Stats membres : CdF et FdF en 4 caractères au plus, tronqués (150k, 999k, 2,4m).",
    ],
  },
  {
    version: "1.131.0",
    notes: [
      "Stats membres : colonnes dans un nouvel ordre (TdP, Ov, CdF, FdF HB, FdF AB, VA, VC, Champi, Puceron), toutes centrées, et ta ligne mise en valeur ; CdF et FdF sont abrégés en k, m, g, t (2,4m), la valeur exacte au survol.",
      "Nouvelle colonne TdC à la fin : le TdC actuel de chaque membre, lu sur la page Membres.",
      "Bouton « Exporter en CSV » : le tableau dans un fichier pour Excel, daté de l'export et de la lecture des TdC.",
    ],
  },
  {
    version: "1.130.0",
    notes: [
      "Menu Fourmilière → « Multi-flood opti » : le Flood TdC du Compte+, pour tous, avec le TdC de chacun à l'impact (floods et chasses partagés, tes chasses, tes attaques en cours) et autant de cibles que tu veux ; %% propose les membres à portée.",
      "Les attaques partent au clic, de la cible la plus proche à la plus lointaine, puis la page Armée s'ouvre ; « Lancer + partager » les publie dans le forum de l'alliance.",
      "L'entrée « Coûts » du menu Fourmilière et ses courbes sont retirées.",
    ],
  },
  {
    version: "1.129.1",
    notes: [
      "Réglages de l'alliance : une ligne « Google Sheet des RC » ou « Google Sheet des stats membres » qui donne l'adresse du fichier (docs.google.com) au lieu de celle de son script (…/exec) est maintenant signalée telle quelle, avec où trouver la bonne adresse (Préférences → Partage de données, export des RC, relevé des stats).",
    ],
  },
  {
    version: "1.129.0",
    notes: [
      "Stats membres : une information qu'un joueur ne partage pas s'affiche sur fond rouge ; la légende sous le tableau l'explique.",
      "Nouvelle information partagée, cochée par défaut : le nombre total d'ouvrières, celles parties en convoi comprises. Elle part avec ton prochain relevé (demain, ou tout de suite avec « Envoyer maintenant » dans Préférences → Partage de données), où tu peux aussi la décocher.",
    ],
  },
  {
    version: "1.128.0",
    notes: [
      "Les réglages de l'alliance sont lus dans un seul sujet de la section cachée du forum, « Réglages de l'extension » : site de suivi des convois, adresses des Google Sheet, joueurs autorisés à partager des RC, chasseurs, greniers. Préférences → Partage de données, « Fonctionnement sur les autres serveurs », montre ce qui a été lu.",
      "Page Convois : le site de suivi des convois est à accepter une fois (« Accepter ce site ») avant que rien n'y soit envoyé.",
      "Les greniers listés dans ce sujet reçoivent une fois les réglages des greniers (rôle Grenier, TdC à l'impact dès l'ouverture, replacement automatique de l'armée, convoi avant la récolte, sans le lanceur de chasses).",
    ],
  },
  {
    version: "1.127.0",
    notes: [
      "Menu Alliance → « Stats membres » : le dernier relevé de chaque joueur du Google Sheet « Stats membres » (TdP, CdF, FdF, VA, VC, Puceron, Champignonnière), trié au clic sur une colonne. Une information qu'un joueur ne partage pas s'affiche « — ».",
      "En haut du tableau : tes cases de partage (les mêmes que Préférences → Partage de données) et une case « Couleurs » qui colore chaque colonne du vert clair (valeur la plus faible) au vert foncé (la plus élevée).",
    ],
  },
  {
    version: "1.126.0",
    notes: [
      "L'extension marche maintenant sur les serveurs s1 à s5. Le suivi des convois de la OUAF reste sur le s5.",
      "Sur un autre serveur, une alliance qui veut partager ses floods et ses chasses crée dans son forum la section « BDD partagée cachée » et les mêmes sujets que la OUAF.",
    ],
  },
  {
    version: "1.125.2",
    notes: [
      "Lanceur de Flood : changer de méthode recalcule de nouveau les troupes quand la cible est hors de portée avec les TdC des champs (TdC à l'impact par exemple) ; « Hors de portée » s'affiche alors à côté des TdC.",
      "Une attaque qui ne prendrait rien (cible déjà hors de portée) affiche 0 % au lieu de la part de l'attaque précédente, et en quittant Optimisée le nombre d'attaques proposé revient.",
    ],
  },
  {
    version: "1.125.1",
    notes: [
      "Lanceur de Flood : « Relire » du TdC actuel refait aussi le TdC à l'impact à partir des TdC relus, sans relire le forum ; le TdC relu de la cible est celui noté dans le partage au lancement.",
    ],
  },
  {
    version: "1.125.0",
    notes: [
      "Page d'attaque, Lanceur de Flood : sous le TdC à l'impact, une ligne « TdC actuel » pour revenir en arrière. Un clic sur un TdC le remet dans son champ (il ne suit plus l'impact) ; « Relire » relit le TdC actuel de la cible et le tien.",
    ],
  },
  {
    version: "1.124.1",
    notes: [
      "Encart « S5 Pseudo » : un entrepôt en construction compte dans le temps avant qu'il soit plein. Sa nouvelle capacité s'applique à la fin de la construction (vue dans l'encart Compte+ du jeu ou sur la page Construction), et l'info-bulle le dit.",
    ],
  },
  {
    version: "1.124.0",
    notes: [
      "Carte de l'alliance (menu Alliance → Carte) : bouton « Exporter en Excel ». Le fichier donne les coordonnées des membres affichés, le temps de trajet entre chacun (vitesse d'attaque 10, à changer dans la case B1 de la feuille « Trajets » : tout se recalcule) et la formule utilisée.",
    ],
  },
  {
    version: "1.123.2",
    notes: [
      "Le temps avant que les entrepôts soient pleins ne compte plus le terrain que rapporteront tes chasses et tes floods en cours (dit dans Préférences → Ressources, « Méthode de calcul »).",
    ],
  },
  {
    version: "1.123.1",
    notes: [
      "Les Préférences s'ouvrent toujours sur l'onglet « Général ».",
      "Préférences → Ressources, section « Entrepôts et récolte » : une case pour le temps avant que les entrepôts soient pleins (encart « S5 Pseudo »), une autre pour le bilan de la récolte (page Ressources), et la méthode de calcul à déplier.",
    ],
  },
  {
    version: "1.123.0",
    notes: [
      "Encart « S5 Pseudo » : le temps avant que l'entrepôt soit plein compte la récolte du terrain toutes les 30 min, à l'heure des récoltes du jeu, et les convois qui arrivent (vus sur la page Convois). Si ton armée mange plus que ce qui rentre, la nourriture annonce « Famine dans … ». La ligne se met à jour chaque minute. Le terrain de tes chasses et floods n'est compté qu'avec l'affectation automatique des ouvrières.",
      "Seigneur : ce que tu pilles sur tes colonies n'est plus compté dans le remplissage, il est montré dans l'info-bulle. Sur la page Ressources, le bilan du jour le compte : 20 % + 1 % par niveau de ton Étable à pucerons, sur le TdC de chaque colonie et sur sa champignonnière (niveau lu dans le fichier « Stats membres »).",
    ],
  },
  {
    version: "1.122.1",
    notes: [
      "Encart « S5 Pseudo » : un entrepôt plein dans moins de 8 h s'affiche en rouge. Préférences → Général, section « Entrepôts » : une case (cochée) pour masquer ces lignes et le bilan de la page Ressources.",
      "Page Ressources, bloc « Récoltes » : le bilan du jour déduit aussi ce que consomme ton armée, et le trait qui le sépare traverse le bloc.",
    ],
  },
  {
    version: "1.122.0",
    notes: [
      "Encart « S5 Pseudo » : sous la nourriture et les matériaux, le temps avant que l'entrepôt soit plein, avec la production du jour, le pillage (seigneur ou vassal) et le TdC de tes chasses et floods en cours. Ouvre la page Ressources pour que le pillage et les chasses soient comptés.",
      "Page Ressources, bloc « Récoltes » : sous un trait fin, ce que tu récoltes vraiment chaque jour une fois le pillage compté.",
    ],
  },
  {
    version: "1.121.0",
    notes: [
      "Forum caché : les floods arrivés sont seulement retirés de ta réponse dans « BDD générale flood », ils ne sont plus recopiés dans des sujets « Historique Floods ». L'historique des chasses ne change pas.",
    ],
  },
  {
    version: "1.120.1",
    notes: [
      "Page Membres de l'alliance, vue « Floods et chasses en cours » : la colonne « État de la colonie » est maintenant la dernière du tableau.",
    ],
  },
  {
    version: "1.120.0",
    notes: [
      "Page Membres de l'alliance, vue « Floods et chasses en cours » : deux colonnes en plus, à cocher dans Préférences → Alliance (décochées par défaut) : « Retour », l'heure de retour d'une attaque lancée au chargement de la page, comme dans la vue « Temps de trajet », et « État de la colonie », la colonne « Etat » du jeu.",
    ],
  },
  {
    version: "1.119.0",
    notes: [
      "Convois, option « Convoi avant la récolte » : nouveau calcul. Ouvrières disponibles = ouvrières présentes + retours de convoi au moins une minute avant la récolte − ton TdC − terrain de tes chasses et de tes floods arrivés avant la récolte, vérifié à chaque récolte jusqu'au retour du convoi que tu envoies (valable s'il part dans les 5 minutes).",
      "La prise de tes floods vient de la synthèse, comme dans « Mes attaques en cours ». Un convoi qui revient au moins une minute avant la prochaine récolte peut emmener toutes tes ouvrières.",
    ],
  },
  {
    version: "1.118.0",
    notes: [
      "Convois, option « Convoi avant la récolte » : un convoi qui revient juste après ton clic est maintenant compté (ses ouvrières n'étaient comptées nulle part).",
      "Même option : les ouvrières pondues d'ici la récolte ne sont plus comptées (l'affectation automatique du Compte+ ne les met pas au travail), et les ouvrières qu'il faudra pour le terrain de tes attaques arrivées avant la récolte restent (page Armée lue au clic).",
    ],
  },
  {
    version: "1.117.3",
    notes: [
      "Page Armée, bloc « Mes attaques en cours » : les chasses ont aussi un bouton « Copier », qui copie chaque chasse comme la page Ressources l'écrit (terrain, temps restant, troupes, arrivée), puis ton terrain estimé après elles.",
    ],
  },
  {
    version: "1.117.2",
    notes: [
      "Boîte « Extension OUAF » : toute la ligne « Nouvelle version … : mettre à jour » est le lien de mise à jour, en rouge et en gras.",
    ],
  },
  {
    version: "1.117.1",
    notes: [
      "Page Convois, Récapitulatif : quand un temps de trajet est inconnu (nouveau membre de l'alliance), un lien « Actualiser les positions » apparaît en bas du tableau (même lecture que « Charger / Actualiser » de la Carte).",
    ],
  },
  {
    version: "1.117.0",
    notes: [
      "Préférences rangées par page du jeu : Général, Ressources, Armée, Attaque, Convois, Messagerie, Alliance, Partage de données, Pages et À propos. Tes réglages sont gardés.",
      "En haut de la fenêtre, « Rechercher un réglage » ; les aides longues se déplient avec « En savoir plus » ; les réglages d'un rôle portent son étiquette (Chasseur, Grenier), en couleur pour le tien ; la fenêtre se rouvre sur le dernier onglet utilisé.",
    ],
  },
  {
    version: "1.116.0",
    notes: [
      "Page Convois : nouvelle option « Convoi avant la récolte » (Préférences → Grenier, décochée par défaut). Au clic sur un montant du Récapitulatif, les ouvrières qui reviennent de convoi ou sont pondues avant la prochaine récolte peuvent partir aussi, le terrain restant exploité à chaque récolte.",
      "Efficace seulement avec le Compte+ réglé sur l'affectation automatique Nourriture ou Matériaux : les ouvrières qui arrivent sont mises au travail d'elles-mêmes. Idée de KWHWWYMWN.",
    ],
  },
  {
    version: "1.115.2",
    notes: [
      "Boîte « Extension OUAF » : le numéro de version est en vert quand l'extension est à jour, en rouge dès qu'une nouvelle version est publiée ; le lien « mettre à jour » est en gras.",
    ],
  },
  {
    version: "1.115.1",
    notes: [
      "Page Membres de l'alliance, vue « Floods et chasses en cours » : « Date du prochain mouvement » donne la prochaine minute où le TdC du membre change ; les floods hors portée, sans effet sur son TdC, ne comptent plus.",
      "« Temps de trajet » est calculé avec ta Vitesse d'attaque et les coordonnées gardées par l'extension, sans passer par la vue « Temps de trajet ».",
    ],
  },
  {
    version: "1.115.0",
    notes: [
      "Page Membres de l'alliance, vue « Floods et chasses en cours » : choisis ses colonnes dans Préférences → Affichage (rang, pseudo, TdC actuel, date du dernier mouvement, variation totale, date du prochain mouvement, prochaine variation, TdC final, temps de trajet).",
      "Prochain mouvement : la minute des prochains floods et chasses partagés du membre, un multi-flood compté en une fois. Le rang n'est plus affiché par défaut ; tu peux le recocher.",
    ],
  },
  {
    version: "1.114.1",
    notes: [
      "Boîte « Extension OUAF » : avec Violentmonkey, « mettre à jour » n'ouvre plus un onglet vide en plus (Firefox Android) ; la page du jeu reste ouverte.",
    ],
  },
  {
    version: "1.114.0",
    notes: [
      "Floods et chasses partagés : chaque joueur a maintenant sa propre réponse dans les sujets « BDD générale flood » et « BDD générale chasse », que seule son extension modifie. Un partage ne peut plus effacer celui d'un autre membre.",
      "Les partages faits avec les versions précédentes ne sont plus lus : partage de nouveau tes floods et chasses en cours (« Partager tous » dans le bloc « Mes attaques en cours »).",
    ],
  },
  {
    version: "1.113.1",
    notes: [
      "Floods et chasses partagés : l'affichage (TdC à l'impact, page d'un membre, page Membres, « Mes attaques en cours ») relit le forum chaque minute. Depuis la 1.113.0, il pouvait rester sur une ancienne lecture et ne pas voir les floods partagés ensuite par les autres membres.",
    ],
  },
  {
    version: "1.113.0",
    notes: [
      "Floods et chasses partagés : ils sont maintenant enregistrés dans les sujets « BDD générale flood » et « BDD générale chasse » du forum caché, et lus seulement là. Tes sujets « Floods » et « Chasses » ne servent plus. Mets l'extension à jour : une version plus ancienne ne voit plus les partages des autres.",
    ],
  },
  {
    version: "1.112.0",
    notes: [
      "Forum de l'alliance : boutons « GIF » et « Smileys » sous le message que tu écris (nouveau sujet, réponse, modification), avec les mêmes listes que dans les chats. Les codes des smileys deviennent des images à l'envoi.",
      "Deux cases dans Préférences → Affichage pour les masquer.",
    ],
  },
  {
    version: "1.111.0",
    notes: [
      "Préférences réorganisées : Options, Partage de données, Mise en page, Armée et floods, Messagerie, Affichage, Chasseur, Grenier, Pages et À propos. Seuls les réglages choisis par l'alliance restent modifiables ; les autres ajouts de l'extension sont toujours affichés.",
      "Nouvel onglet « Pages » : décoche une page pour la voir telle que le jeu l'affiche, sans l'extension. Il remplace les cases « Rétablir l'affichage d'origine » ; tes choix sont gardés.",
      "Messagerie : les ajouts de l'extension sont décochés par défaut, sauf les smileys. Les boutons « Exporter mes chasses » et « Exporter mes RC » sont dans Préférences → Partage de données, utilisables de n'importe quelle page ; le rappel d'export y mène.",
    ],
  },
  {
    version: "1.110.3",
    notes: [
      "Rôle Chasseur : le rappel « Export des chasses à faire » ne s'affiche plus quand l'export automatique est actif. Il revient seulement si un essai d'export échoue, ou si tu décoches l'export automatique (Préférences → Partage de données).",
      "L'export automatique part seulement après un clic sur « Envoyer » ou « Envoyer + partager » du lanceur de chasses : avec le formulaire du jeu, tes chasses ne sont pas exportées automatiquement.",
    ],
  },
  {
    version: "1.110.2",
    notes: [
      "Page d'un membre : le bloc « Chasses et floods en cours partagés » ne montre plus que l'évolution du TdC, où chaque chasse et chaque flood a sa ligne. Les tableaux séparés des chasses et des floods sont retirés.",
    ],
  },
  {
    version: "1.110.1",
    notes: [
      "Rôle Chasseur : l'export automatique des chasses part après ton clic sur « Envoyer » ou « Envoyer + partager » du lanceur de chasses (deux fois par semaine au plus, après le mercredi et le dimanche 22h). Le formulaire du jeu ne le déclenche plus.",
      "L'export automatique passe après toutes les autres demandes de l'extension au jeu : il ne retarde ni l'envoi des chasses, ni leur partage, ni le reste.",
      "Jusqu'à ce clic, le rappel « Export des chasses à faire » s'affiche de nouveau : tu peux aussi exporter tout de suite avec le bouton de la messagerie.",
    ],
  },
  {
    version: "1.110.0",
    notes: [
      "Rôle Chasseur : l'export automatique des chasses ne part plus à la première page ouverte après le mercredi et le dimanche 22h, mais quand tu lances une chasse après ces dates (deux fois par semaine au plus). Sans chasse lancée, rien n'est lu ni envoyé ; le bouton « Exporter mes chasses » reste.",
      "Les chasseurs de l'alliance (liste tenue par DoggyBag) ont le rôle « Chasseur » par défaut. Tu peux le changer dans Préférences → Rôle.",
    ],
  },
  {
    version: "1.109.0",
    notes: [
      "Rôle Chasseur : tes rapports de chasse sont maintenant exportés automatiquement vers le Google Sheet, deux fois par semaine, à la première page que tu ouvres après le mercredi et le dimanche à 22h (jamais sur les pages Armée et d'attaque). Tu es prévenu avant le premier export ; les rapports que tu n'avais pas lus restent marqués non lus. Le bouton « Exporter mes chasses » de la messagerie reste, pour un export immédiat. Case dans Préférences → Partage de données.",
      "Outils pour Chasseur → Synthèse : tout en bas, un « Tableau récapitulatif » liste chacune de tes chasses de la période (retour, terrain, pertes, pertes par M cm², nourriture, expéditions, troupes envoyées, difficulté par cm²), puis leur total.",
      "Horloge : une croix la masque pendant 1 h. Elle revient dès que tu ouvres une page d'attaque, ou par le lien « La remettre » de la notification.",
    ],
  },
  {
    version: "1.108.2",
    notes: [
      "Convois : en cliquant sur un montant du Récapitulatif, les matériaux pouvaient être remplis avec 1 de trop par rapport au stock affiché dans l'encart. Le montant ne dépasse plus ce stock.",
    ],
  },
  {
    version: "1.108.1",
    notes: [
      "Firefox sur Android : correction d'une erreur qui empêchait les curseurs (ponte, récolte, coûts, Préférences…) de réagir au doigt.",
      "Partage de données : juste après une mise à jour, le sujet « Stats membres » pouvait ne pas être trouvé et le relevé du jour était sauté. C'est corrigé ; si le sujet existe mais que son adresse est illisible, un nouvel essai est fait plus tard dans la journée.",
    ],
  },
  {
    version: "1.108.0",
    notes: [
      "Page d'attaque : la liste déroulante du lieu visé prend la couleur du lieu choisi, comme les boutons (vert terrain, orange dôme, rouge loge), et ses choix sont colorés aussi. Sur téléphone, seule la liste fermée est colorée : la fenêtre de choix est celle du téléphone. Case dans Préférences → Attaque.",
    ],
  },
  {
    version: "1.107.0",
    notes: [
      "Partage de données : quand le niveau de ta Champignonnière ou de ton Étable à pucerons change, tes statistiques sont renvoyées au fichier de l'alliance à la première page que tu ouvres ensuite, sans attendre le lendemain (seulement si tu partages ce niveau ; cases dans Préférences → Partage de données).",
    ],
  },
  {
    version: "1.106.0",
    notes: [
      "Page Armée : le replacement de l'armée passe toujours avant le chargement du bloc « Mes attaques en cours ». Après un flood, le bloc attend la fin du replacement ; si tu cliques sur « Replacer l'armée » pendant qu'il se charge, il se met en pause.",
      "« Mes attaques en cours » : le titre indique le chargement (lectures faites, temps restant estimé).",
      "« Mes attaques en cours » : plus de bouton « Retirer » ni « Retirer mes partages ». Un flood partagé ne quitte le forum que s'il est réellement annulé.",
      "Smileys de l'alliance : la mention sous les smileys est retirée, le code de chaque smiley reste dans son info-bulle.",
    ],
  },
  {
    version: "1.105.1",
    notes: [
      "Page Armée, « Mes attaques en cours » : pour une chasse dont le jeu ne détaille pas les troupes (compte sans Compte+), la colonne « Unités » affiche « — » au lieu de 0.",
    ],
  },
  {
    version: "1.105.0",
    notes: [
      "Page Armée : le bloc « Mes attaques en cours » liste maintenant tous tes mouvements dans l'ordre — tes attaques, tes chasses (partagées ou non) et les floods partagés sur toi — avec la variation de ton TdC et ton TdC après chacun, comme sur la page d'un membre.",
      "« Mes attaques en cours » : bouton « Partager » pour chaque chasse, et « Partager tous » publie aussi tes chasses. « Annuler » est écrit en noir gras : l'ordre du jeu est annulé d'abord, le partage du forum retiré ensuite.",
      "Page Armée : le bloc « Floods en cours sur … » est supprimé, ses lignes sont dans « Mes attaques en cours ».",
    ],
  },
  {
    version: "1.104.0",
    notes: [
      "Partage de données (nouvel onglet des Préférences) : une fois par jour, à ta première page, l'extension envoie au Google Sheet « Stats membres » de l'alliance tes TdP, CdF, FdF HB, FdF AB, VA, VC, Puceron et Champignonnière. Tu es prévenu avant le premier envoi et tu choisis, case par case, ce que tu partages. Rien n'est envoyé tant que l'alliance n'a pas mis son fichier en place.",
    ],
  },
  {
    version: "1.103.0",
    notes: [
      "Smileys de l'alliance : ils s'écrivent comme ceux du jeu, avec un code entre accolades. Un clic sur un smiley écrit son code (par exemple {colley}), que tu peux aussi taper ; il devient son image quand tu envoies le message, visible de tous.",
      "Smileys de l'alliance : ils sont rangés sous les titres écrits dans le sujet « Smileys de l'alliance » (« Membres », « Génériques »…).",
      "Messagerie : bouton « Smileys OUAF » pour écrire un nouveau message ou une réponse. Une case dans Préférences → Messagerie.",
    ],
  },
  {
    version: "1.102.0",
    notes: [
      "Page Membres de l'alliance : ta ligne est mise en surbrillance. Une case dans Préférences → Page membre.",
    ],
  },
  {
    version: "1.101.6",
    notes: [
      "Correction : l'heure d'une chasse partagée est maintenant la minute où le TdC change (celle du rapport), une minute après l'« Arrivée à » affichée par le jeu. Une synchro calée sur l'heure affichée arrivait trop tôt. Les chasses déjà partagées sont corrigées quand le chasseur, à jour, ouvre sa page Ressources.",
    ],
  },
  {
    version: "1.101.5",
    notes: [
      "Attaques au dôme ou en loge : l'info-bulle de « (dôme) » ou « (loge) » indique seulement que le TdC est pris comme au terrain de chasse.",
    ],
  },
  {
    version: "1.101.4",
    notes: [
      "Correction : une attaque au dôme ou en loge prend du TdC avec la même règle qu'au terrain de chasse (au plus 20 % du TdC de la cible, rien hors de portée). Elle compte maintenant dans « Mes attaques en cours », les floods partagés, la page Membres, la page Armée, la page d'un membre et le TdC à l'impact, avec « (dôme) » ou « (loge) » à côté de la prise.",
    ],
  },
  {
    version: "1.101.3",
    notes: [
      "Correction : avec « Envoyer + partager » sur la page Ressources, le partage pouvait ne jamais se faire, sans aucun message (page relue trop tard, ou demande du navigateur de renvoyer un formulaire). La page est maintenant relue sans renvoyer de formulaire, et si le partage n'a pas pu se faire, un message le dit et indique le bouton « Partager mes chasses ».",
    ],
  },
  {
    version: "1.101.2",
    notes: [
      "Correction : un flood d'un autre membre hors de portée à l'impact comptait quand même 20 % sur la page Armée (« Floods en cours sur … »), dans le TdC à l'impact du lanceur de Flood et sur la page d'un membre. Comme la page Membres, ces calculs connaissent maintenant le TdC de chaque membre et les chasses des joueurs liés par des floods.",
    ],
  },
  {
    version: "1.101.1",
    notes: [
      "Chat : le panneau « Smileys OUAF » se ferme après le choix d'un smiley, comme celui des GIF.",
    ],
  },
  {
    version: "1.101.0",
    notes: [
      "Chat : bouton « Smileys OUAF » à côté de « GIF ». Il montre les smileys du premier message du sujet « Smileys de l'alliance » du forum caché (à créer, avec les adresses des images). Un clic met le smiley dans ton message ; le panneau reste ouvert pour en ajouter d'autres. Une case dans Préférences → Chat.",
    ],
  },
  {
    version: "1.100.3",
    notes: [
      "Chat, bouton « GIF » : un clic sur le titre « Mes GIF » ou « GIF de l'alliance » replie ou déplie sa liste, qui reste comme tu l'as laissée. Le bouton « Relire » disparaît : la liste de l'alliance est relue à chaque ouverture de la page du chat.",
      "Page Armée : « Replacer l'armée » est plus rapide, environ 1 à 2 s au lieu de 4 à 7 s : une courte pause entre deux déplacements évite que le jeu en ignore un.",
    ],
  },
  {
    version: "1.100.2",
    notes: [
      "Chat : la liste « GIF de l'alliance » est relue à chaque ouverture de la page du chat. Un GIF ajouté au sujet du forum apparaît sans cliquer sur « Relire », qui reste pour une page laissée ouverte.",
    ],
  },
  {
    version: "1.100.1",
    notes: [
      "Correction : l'encart Compte+ pouvait rester vide (sans les pontes, constructions, recherches…) quand la vue radar avait été choisie et que le radar ne s'affichait plus. Le tableau n'est plus caché que par le radar affiché à sa place.",
      "Partage des chasses et des floods : après l'envoi, le forum est relu. Si le sujet n'a pas été créé ou modifié (grade sans droit d'écriture, réponse qui bloque le premier message), un message rouge le dit au lieu d'annoncer le partage. « Section « BDD partagée cachée » introuvable » rappelle qu'elle peut exister mais être cachée à ton grade : demande à un chef.",
    ],
  },
  {
    version: "1.100.0",
    notes: [
      "Lanceur de Flood : option « TdC à l'impact dès l'ouverture » dans Préférences → Attaque (décochée par défaut). Cochée, le TdC à l'impact est calculé sans clic à l'ouverture de la page d'attaque et mis dans « Mon Terrain » et le champ de la cible : le flood est calculé au TdC à l'impact. Une valeur que tu tapes est gardée.",
      "Chat : le bouton « GIF » est aussi sur le chat général. Correction : avec le Compte+, il pouvait se retrouver caché dans la liste des couleurs du jeu ; il est au bout de la ligne d'« Envoyer » et passe à la ligne sur téléphone au lieu d'élargir la page.",
    ],
  },
  {
    version: "1.99.0",
    notes: [
      "Page Membres (info-bulle de la vue « Floods et chasses en cours ») et page d'un membre : après le pseudo, « à portée le 10/11 à 12h45 », l'heure à partir de laquelle tu pourras le flooder d'après les floods et chasses partagés (son TdC et le tien). Sinon « déjà à portée », avec « jusqu'au … » s'il doit en sortir, ou « hors de portée ».",
    ],
  },
  {
    version: "1.98.1",
    notes: [
      "Chat d'alliance : le bouton « GIF » est au bout de la ligne d'« Envoyer », après les boutons de mise en forme, avec le même aspect que « Envoyer » et « Actualiser ».",
    ],
  },
  {
    version: "1.98.0",
    notes: [
      "Chat d'alliance : bouton « GIF ». « Mes GIF » garde dans ton navigateur les GIF que tu envoies avec [img]adresse du GIF[/img] ; « GIF de l'alliance » montre ceux du premier message du sujet « GIF de l'alliance » du forum caché. Un clic met le GIF dans ton message, tu l'envoies toi-même ; tous les membres le voient, même sans l'extension. Une case pour chaque liste dans Préférences → Chat.",
    ],
  },
  {
    version: "1.97.2",
    notes: [
      "Convois : les convois arrivés ne sont plus recopiés dans les sujets « Historique Convois » du forum, ils sont seulement retirés du sujet « Convois | pseudo ». Les sujets « Historique Convois » déjà créés ne servent plus : ils peuvent être supprimés à la main.",
    ],
  },
  {
    version: "1.97.1",
    notes: [
      "Rappel « Export des chasses à faire » : un export fait dans les 24 h avant le mercredi ou le dimanche 22h compte, le bandeau ne revient plus juste après. Il en faut deux par semaine : le jeu supprime les conversations lues au bout de 7 jours.",
    ],
  },
  {
    version: "1.97.0",
    notes: [
      "Préférences → Rôle : choisis ton rôle dans l'alliance (passeur, grenier ou chasseur).",
      "Chasseur : à partir du mercredi et du dimanche 22h (heure du serveur), un bandeau « Export des chasses à faire » mène à la messagerie, où « Exporter mes chasses » est encadré, jusqu'à ce que tu exportes tes chasses. La croix le masque une heure ; case dans l'onglet Général.",
    ],
  },
  {
    version: "1.96.3",
    notes: [
      "Lanceur de Flood : « Flooder + partager » et « Flooder » sont en vert, la couleur du TdC (les floods partent toujours sur le terrain de chasse), comme « Lancer + partager » vers le TdC.",
    ],
  },
  {
    version: "1.96.2",
    notes: [
      "Lanceur de Flood : la méthode par défaut devient « Dégressive ». Si « Optimisée » (l'ancien défaut) était enregistrée, elle passe en Dégressive ; « Standard » et « Uniforme » restent. Elle se change dans Préférences → Attaque, « Méthode de flood par défaut ».",
    ],
  },
  {
    version: "1.96.1",
    notes: [
      "Préférences → Page membre : l'onglet couvre aussi la page Membres de l'alliance. « Rétablir l'affichage d'origine » s'y applique, et une case pour le nombre de membres par état, les épées de portée, le tableau triable (vues « Standard » et « Temps de trajet »), la vue « Floods et chasses en cours » et la Carte de l'alliance.",
    ],
  },
  {
    version: "1.96.0",
    notes: [
      "Préférences : cinq nouveaux onglets, Reine, Classement (page d'une alliance), Chat, Forum et Compte, chacun avec « Rétablir l'affichage d'origine » et une case par ajout. Toutes cochées : rien ne change tant que vous ne décochez pas.",
    ],
  },
  {
    version: "1.95.12",
    notes: [
      "Préférences : une case aussi pour chaque ajout des onglets Général (menus « Carte » et « Coûts », info-bulles de la barre d'infos, jauge du TdC, radar, style des champs, encadrés rapprochés, notes de version), Ressources, Laboratoire, Messagerie et Page membre. Toutes cochées : rien ne change tant que vous ne décochez pas.",
    ],
  },
  {
    version: "1.95.11",
    notes: [
      "Lanceur de Flood : « Flooder + partager » et « Flooder » passent à gauche. À leur droite, « Calculer le TdC à l'impact » donne ton TdC et celui de la cible à l'arrivée d'un flood lancé maintenant (floods et chasses partagés, plus tes propres attaques et chasses en cours), avec l'écart à maintenant ; une cible hors portée à l'impact est signalée en rouge.",
      "Un clic sur l'un de ces TdC le met dans « Mon Terrain » ou dans le champ de la cible, et les attaques se recalculent. Case dans Préférences → Attaque.",
    ],
  },
  {
    version: "1.95.10",
    notes: [
      "Page d'un membre, tableau « Évolution du TdC » : la ligne du TdC qu'il aurait à l'arrivée d'une attaque lancée à l'ouverture de la page (votre Vitesse d'attaque) est surlignée, comme dans la page Membres.",
      "Préférences : une case pour chaque ajout de la page d'attaque (« Lancer + partager », « Sonder », « Synchroniser », couleur du bouton « Attaquer », ligne de retour, info-bulle de l'armée, Lanceur de Flood), de la liste des Ennemies (colonne « Temps ») et de la page Armée (mise en page, « Replacer l'armée », temps HOF, Statistiques, nombres dans les titres, ajouts hors Compte+). Toutes cochées : rien ne change tant que vous ne décochez pas.",
    ],
  },
  {
    version: "1.95.9",
    notes: [
      "Alliance → Membres, vue « Floods et chasses en cours » : les colonnes « Prochaine variation » et « TdC (estimé) » deviennent « Date dernier mouvement » (dernier flood ou dernière chasse en cours) et « Variation totale de TdC » (gain ou perte après tous les mouvements).",
      "Dans l'info-bulle d'un membre, la ligne du TdC qu'il aurait à l'arrivée d'une attaque lancée à l'ouverture de la page (temps de trajet à votre Vitesse d'attaque) est surlignée.",
    ],
  },
  {
    version: "1.95.8",
    notes: [
      "Export des chasses et des RC sur téléphone : la date des rapports, que le jeu écrit sur deux lignes (« 07/11/26 » puis « 23h35 »), est lue ; plus besoin de passer en mode ordinateur.",
    ],
  },
  {
    version: "1.95.7",
    notes: [
      "Préférences : nouvelles cases pour masquer les boutons « Exporter mes chasses » / « Exporter mes RC » et le rangement automatique des messages (Messagerie), le bloc « Filtrer la liste » de la page Ennemies (Attaque) et la mise en page en deux colonnes des convois en cours (Convois).",
    ],
  },
  {
    version: "1.95.6",
    notes: [
      "Export des chasses et des RC : dates lues aussi en toutes lettres, en français ou en anglais (« 7 nov. 2026 à 21h07 », « Nov 7 2026 at 9:07 PM ») ; l'heure exportée est toujours celle du serveur, même pour un joueur qui voit l'heure de chez lui.",
    ],
  },
  {
    version: "1.95.5",
    notes: [
      "Export des chasses et des RC : la date des rapports est lue même écrite autrement (année absente, « 21:07 », « aujourd'hui », « hier ») ; un rapport dont la date reste illisible n'est plus envoyé sans date : le message le dit et cite la date lue.",
      "Export : les rapports envoyés sans date par une version d'avant sont relus et renvoyés avec leur date au prochain export.",
      "Google Sheet : un nouveau chasseur entre tout seul dans l'onglet « Statistiques » et son graphique des terrains, sans recréer l'onglet (script à recoller et redéployer une fois).",
      "Synthèse : pas d'écart à la moyenne pour un joueur qui n'a pas chassé dans la période.",
    ],
  },
  {
    version: "1.95.4",
    notes: [
      "Convois : le « - » et l'état de suivi (« ✅ Enregistré », « 📤 Envoyer au suivi ») dans leur colonne, le texte du convoi replié à côté : « Annuler » n'est plus jamais au-dessus ou en dessous d'un bouton d'envoi.",
      "Synthèse : la ligne en tirets des pertes par M cm² est la moyenne de la période (pertes totales ÷ terrain total), le même chiffre que la carte.",
      "Synthèse : du 7e au 12e autre chasseur, une nuance plus claire ou plus foncée des six couleurs, toujours en pointillés.",
      "Google Sheet : la même moyenne et les mêmes nuances dans l'onglet « Statistiques » (la personne qui gère le fichier recolle le script, le redéploie et recrée l'onglet).",
    ],
  },
  {
    version: "1.95.3",
    notes: [
      "Synthèse : sous « Pertes » et « Pertes / M cm² », un écart au-dessus de la moyenne des chasseurs est en rouge (plus de pertes, c'est moins bien), en dessous en vert.",
      "Google Sheet, onglet « Statistiques » : l'écart de chaque chiffre à la moyenne des chasseurs et le tableau des chasseurs de la période, comme dans la Synthèse (la personne qui gère le fichier recolle le script, le redéploie et recrée l'onglet).",
    ],
  },
  {
    version: "1.95.2",
    notes: [
      "Armée : une unité pondue pendant le replacement ne fausse plus le nouvel essai quand le jeu ignore un déplacement (il restait 2 unités en dôme au lieu de 1).",
    ],
  },
  {
    version: "1.95.1",
    notes: [
      "Synthèse, terrain chassé à chaque chasse : tous les chasseurs en pointillés, une couleur chacun (toi en vert) ; plus de courbe moyenne, seulement sa tendance (rouge), qui suit les chasseurs affichés ; ta tendance en vert ; les tendances en tirets, différents des pointillés.",
    ],
  },
  {
    version: "1.95.0",
    notes: [
      "Synthèse : sous chacun des 7 chiffres de chasse, l'écart en % avec la moyenne des chasseurs de la période (au-dessus en vert, en dessous en rouge).",
      "Synthèse : à la fin, un tableau par chasseur — terrain, terrain par multi-chasse, pertes, pertes par M cm², nourriture, nourriture par multi-chasse — et leur moyenne.",
      "Synthèse : plus de courbe épaisse ; les chiffres rangés en lignes égales selon la largeur de la boîte.",
      "Google Sheet : le tableau et les écarts demandent le script à jour (la personne qui gère le fichier le recolle et le redéploie).",
    ],
  },
  {
    version: "1.94.0",
    notes: [
      "Synthèse : terrain (colonnes), nourriture et pertes de chaque chasse, chacune son axe ; « Chasse 1 (01/11) »… en abscisse.",
      "Synthèse : ton terrain chassé (vert) face aux autres chasseurs (pointillés, leurs chasses étirées sur les tiennes) et à leur moyenne (rouge), avec les deux tendances ; un clic sur un nom de la légende le cache ou le montre, et la moyenne suit.",
      "Synthèse : nourriture selon le terrain, terrain selon la difficulté par cm² (faune rencontrée), pertes par M cm² dans le temps ; « Comparer aux autres chasseurs » y ajoute leurs points.",
      "Google Sheet : l'onglet « Statistiques » a les mêmes graphiques, une fois le script mis à jour par la personne qui gère le fichier et l'onglet recréé.",
    ],
  },
  {
    version: "1.93.3",
    notes: [
      "Armée : « Replacer l'armée » vérifie chaque déplacement dans la réponse du jeu, qui en ignore parfois un envoyé juste après un autre : la page est relue et ce qui manque est renvoyé (trois fois au plus). Et moins de déplacements : deux au plus par unité.",
    ],
  },
  {
    version: "1.93.2",
    notes: [
      "Armée : « Replacer l'armée » passe par le dôme pour aller de la loge au TdC (le jeu refusait le déplacement direct), et refait une fois un déplacement refusé, d'après la page relue.",
    ],
  },
  {
    version: "1.93.1",
    notes: [
      "Armée : après « Replacer l'armée », quand la réponse du jeu montre encore l'armée d'avant le déplacement, la page est relue avant de conclure (plus de fausse alerte) ; quand un déplacement n'est vraiment pas fait, l'alerte dit ce qui manque (TdC, dôme, unités restées hors de la loge).",
    ],
  },
  {
    version: "1.93.0",
    notes: [
      "Synthèse : pertes par million de cm² chassés (carte et graphique), nourriture par multi-chasse (une chasse seule compte pour une multi-chasse).",
      "Synthèse : l'armée (FdF, défense, vie, capacité de flood) ne compte plus tes pontes : on part de ta première multi-chasse et chaque chasse y applique ses pertes et l'expérience gagnée, lues dans ses RC.",
      "Google Sheet : l'onglet « Statistiques » suit, une fois le script mis à jour par la personne qui gère le fichier.",
    ],
  },
  {
    version: "1.92.0",
    notes: [
      "Synthèse : seulement les chasses — les 11 chiffres demandés (chasses, multi-chasses, terrain, pertes, pertes par cm², nourriture, armée de la première à la dernière multi-chasse), puis les graphiques. Plus d'attaques, de défenses ni de floods internes.",
      "Synthèse : les graphiques suivent tes chasses dans l'ordre (« Chasse 1 », « Chasse 2 »…, une multi-chasse comptant pour une chasse, résultats additionnés), sans écart-type.",
      "Boîtes « Outils pour Chasseur », « Combat » et Préférences : déplace-les par leur titre et change leur taille en tirant un bord ou un coin, comme une fenêtre ; la taille est retenue (sur téléphone, seule la hauteur se règle).",
    ],
  },
  {
    version: "1.91.1",
    notes: [
      "Synthèse : la tendance du terrain chassé ne tient compte que des jours où tu as chassé (un jour sans chasse, ou d'avant tes premiers exports, ne la tire plus vers le bas) et n'est jamais négative.",
      "Google Sheet, onglet « Statistiques » : la 4e ligne de chaque tableau n'est plus masquée (après mise à jour du script, ouvre son adresse une fois).",
    ],
  },
  {
    version: "1.91.0",
    notes: [
      "Synthèse : nombre de multi-chasses (chasses rentrées à moins de 5 minutes l'une de l'autre), pertes par cm² chassé, nourriture par chasse, et ton armée hors bonus (capacité de flood, FdF, défense, vie) de la première à la dernière multi-chasse, avec sa variation en %.",
      "Synthèse : nouveaux graphiques — terrain chassé par jour et sa tendance, pertes par cm² de chaque multi-chasse avec la moyenne et l'écart-type, armée envoyée en multi-chasse (comme la page Statistiques du jeu : unités, vie, dégâts, temps de ponte), nourriture de chaque chasse.",
      "Synthèse : case « Comparer aux autres chasseurs » pour ajouter leurs courbes (une couleur par chasseur) et un tableau comparatif.",
      "Google Sheet : l'onglet « Statistiques » montre les mêmes chiffres et graphiques, une fois le script mis à jour par la personne qui gère le fichier.",
    ],
  },
  {
    version: "1.90.1",
    notes: [
      "Boîtes « Outils pour Chasseur », « Combat » et Préférences : elles restent dans l'écran ; un contenu plus haut défile à l'intérieur de la boîte, et on la déplace par son titre ou par n'importe quel bord.",
      "Synthèse : chiffres clés en tête, puis « Détail », « Évolution » et « Classements » à déplier ou replier (le choix est retenu) ; mise en page plus compacte.",
    ],
  },
  {
    version: "1.90.0",
    notes: [
      "« Outils pour Chasseur » : nouvel onglet « Synthèse ». Choisis une période : tes chasses (terrain, nourriture, pertes par million de cm²), tes attaques et défenses hors alliance, tes floods internes et le terrain gagné, avec leurs graphiques. Les résultats viennent du Google Sheet où tu exportes tes rapports.",
      "Google Sheet : onglet « Statistiques » avec les mêmes résultats pour le joueur et la période choisis (après mise à jour du script par la personne qui gère le fichier).",
    ],
  },
  {
    version: "1.89.0",
    notes: [
      "Forum caché : les chasses, floods et convois passés ne sont plus effacés de tes sujets « Chasses | pseudo », « Floods | pseudo » et « Convois | pseudo ». Ils sont rangés dans « Historique Chasses 1 | pseudo » (de même pour Floods et Convois), puis dans la page 2, 3… quand une page est pleine. Les sujets de suivi ne gardent que ce qui est en cours.",
    ],
  },
  {
    version: "1.88.0",
    notes: [
      "Messagerie : boutons « Exporter mes chasses » et « Exporter mes RC » vers le Google Sheet de l'alliance (joueurs de la liste du sujet « Export Google Sheet » du forum caché ; les autres renseignent leur propre fichier dans Préférences → Messagerie). Les floods entre membres de l'alliance vont dans « Flood internes », une seule ligne quel que soit le camp qui exporte.",
      "Dans « BDD attaques » et « BDD défenses », colonnes « Arme », « Bouclier », « Dôme » et « Loge » de l'ennemi, tirées du RC. Dans sa fourmilière ou sa loge, le RC ne donne que son bonus de vie total : la case indique le niveau possible pour chaque bouclier proche de son arme. Une case reste vide quand le RC ne permet pas de le savoir (flood, armée tuée d'un coup).",
    ],
  },
  {
    version: "1.87.1",
    notes: [
      "La boîte « Journal » n'est plus affichée : elle sert seulement au suivi des problèmes de l'extension.",
    ],
  },
  {
    version: "1.87.0",
    notes: [
      "Nouvelle boîte « Journal » sous « Extension OUAF » : elle garde ce que fait l'extension et ses erreurs. En cas de problème, « Copier » prend tout le texte (versions, page, erreurs) à coller dans un message ; les adresses et les codes y sont masqués. Masquable dans Préférences → Général.",
    ],
  },
  {
    version: "1.86.4",
    notes: [
      "Bouton « CSV » des tableaux : le fichier s'ouvre correctement dans Excel en français (une colonne par donnée, accents corrects).",
    ],
  },
  {
    version: "1.86.3",
    notes: [
      "Tableaux en français : bouton « Copier » (au lieu de « Copy ») et ses messages, « Aucune donnée » quand un tableau est vide (Temps de trajet pendant le calcul). Sur téléphone, la fenêtre « Copie du tableau » tient dans l'écran.",
    ],
  },
  {
    version: "1.86.2",
    notes: [
      "Nombres écrits à la française partout (« 12,5 % » et non « 12.5% ») : analyses de combat et de chasse, lanceur de chasses (ratios, réplique, ratio plancher), sonde et vitesse d'attaque estimée, info-bulle des entrepôts, page Reine, ressources par ouvrière (page Convois), carte de l'alliance.",
    ],
  },
  {
    version: "1.86.1",
    notes: [
      "Convois annulés : si le site de suivi ou le forum échoue en cours de retrait, le nouvel essai reprend là où il s'était arrêté (rien de perdu, rien de retiré deux fois).",
    ],
  },
  {
    version: "1.86.0",
    notes: [
      "Convois, suivi OUAF : un convoi enregistré puis annulé avec le lien « Annuler » du jeu est retiré du suivi au chargement suivant de la page Convois : sa part sur le site de suivi (convoi prévu et avance) et sa ligne du forum. Seulement les siennes : un convoi identique resté en cours garde les siennes.",
      "Un convoi enregistré avant cette version est retiré du forum, mais pas du site de suivi : retire-le à la main sur le site.",
    ],
  },
  {
    version: "1.85.9",
    notes: [
      "Convois : quand le site de suivi OUAF ne répond pas, la page le dit en clair (au lieu de « ? »), l'attente est plus courte et un nouveau clic répond tout de suite. Pendant un envoi, le bouton affiche « ⏳ Envoi au suivi… ».",
    ],
  },
  {
    version: "1.85.8",
    notes: [
      "Convois, suivi OUAF : « ✅ Enregistré » vient seulement de ton sujet « Convois » dans le forum de l'alliance, plus de l'historique du site de suivi. Un convoi envoyé au site mais que le forum n'a pas pu noter affiche « 📝 Noter dans le forum » : ce bouton le note sans le renvoyer au site.",
    ],
  },
  {
    version: "1.85.7",
    notes: [
      "Convois, suivi OUAF : deux clics rapprochés sur « 📤 Envoyer au suivi » partent l'un après l'autre ; le convoi prévu n'est plus compté deux fois. Deux envois identiques faits à moins de 2 minutes d'intervalle sont reconnus tous les deux, même depuis un autre appareil.",
    ],
  },
  {
    version: "1.85.6",
    notes: [
      "Convois, suivi OUAF : deux convois identiques (même joueur, même montant, même arrivée) ne passent plus tous les deux « ✅ Enregistré » quand un seul a été envoyé au suivi ; chaque envoi noté ne compte que pour un convoi. Un convoi marqué à tort avant cette version : retire sa ligne de ton sujet « Convois » du forum pour pouvoir l'envoyer.",
    ],
  },
  {
    version: "1.85.5",
    notes: [
      "Convois : « arrondir… » compte les ouvrières à l'arrondi supérieur ; il n'en manque plus une quand le total ne tombe pas juste.",
      "Préférences → Convois : la case du bloc « Récapitulatif » porte son nom (elle s'appelait encore « Joueur à livrer »).",
    ],
  },
  {
    version: "1.85.4",
    notes: [
      "Chasses et Préférences (correction de Grim) : dans un navigateur en français, les flèches ne multiplient plus le ratio par dix, et une virgule tapée n'est plus effacée. Les champs de nombres s'affichent à la française (« 1 804 000 », « 9,1 ») quelle que soit la langue du navigateur ; virgule ou point acceptés.",
      "Multi-flood : un « Terrain Final » ou une « Prise Max » modifié est relu en entier (« 1 900 000 » était lu 1).",
    ],
  },
  {
    version: "1.85.3",
    notes: [
      "Page d'attaque sur téléphone en mode « site pour ordinateur » : « Lancer + partager » et « Synchroniser » sont de nouveau juste sous le bouton « Attaquer … ! », qui ne bouge pas.",
    ],
  },
  {
    version: "1.85.2",
    notes: [
      "Boîte « Extension OUAF » : « Nouvelle version v… : mettre à jour » s'affiche dès qu'une mise à jour est publiée (vérifié au plus une fois par heure, sur GitHub). Le lien l'ouvre dans Violentmonkey ou Tampermonkey : clique « Mettre à jour », puis recharge la page.",
    ],
  },
  {
    version: "1.85.1",
    notes: ["Préférences → À propos : développement DoggyBag, chasses Grim."],
  },
  {
    version: "1.85.0",
    notes: [
      "Chasses (travail de Grim) : un seul lanceur, sur la page Ressources et dans l'onglet « Lancer » de la boîte Chasse. Tu fixes ce que tu veux (nombre de chasses, terrain ou heure de retour, ratio, pertes acceptées, rendement) et le lanceur calcule le reste. Il remplace le simulateur de Calystène.",
      "Pertes des chasses estimées par un modèle du mécanisme du jeu, vérifié sur plus de 5 000 tirages de son simulateur, à la place des anciens paliers. Un encart permet de simuler avec une autre armée ou d'autres niveaux, et « Envoyer + partager » marche aussi depuis la boîte Chasse.",
      "Synthèse des chasses : TdC gagné et JSN perdues par heure. Préférences → Ressources : TdC à l'arrivée proposé et ratio plancher réglables. « Annuler toutes les chasses » ne compte plus que les chasses encore annulables.",
    ],
  },
  {
    version: "1.84.0",
    notes: [
      "Lanceur de flood : unités gardées affichées sous le lanceur et modifiables pour l'attaque en cours : les antisondes, plus d'autres unités, une ligne par unité (« + ajouter une unité »). Les Préférences (onglet Attaque) en donnent les valeurs par défaut. Une unité choisie garde au plus ce que l'armée en a, et aucune unité gardée ne part.",
      "Multi-flood : mêmes unités gardées, modifiables pour chaque multi-flood ; rien ne part si les attaques en entameraient.",
      "Méthode « Dégressive » réglable dans les Préférences : 1re attaque en % du TdC de la cible, puis même part du TdC restant ou écart fixe de 5 points. Le nombre d'attaques proposées est réglable, et les Préférences n'affichent que les réglages de la méthode choisie.",
      "Corrections du lanceur : « Reste » sur une ligne sans attaque calculée n'est plus perdu, et une attaque sans unité n'est plus envoyée.",
    ],
  },
  {
    version: "1.83.0",
    notes: [
      "Heures : toutes les heures de l'extension (attaques, chasses, convois, pontes, constructions, recherches, partages dans le forum) sont prises sur l'heure du serveur. Un PC ou un téléphone mal réglé ne les décale plus.",
      "Fuseau horaire : elles restent à l'heure de Paris, celle du jeu, même si ton appareil est réglé sur un autre fuseau. Dans ce cas, ton heure locale s'affiche sous l'horloge de l'extension, par exemple « Chez toi : 18:01 (−6 h) ».",
    ],
  },
  {
    version: "1.82.0",
    notes: [
      "Boîte Combat, temps de trajet : les coordonnées viennent de l'export public des joueurs, gardé une heure dans le navigateur, au lieu de lire la page de chaque joueur. Avec toi en joueur 1, les temps partaient d'une mauvaise position : corrigé. Un pseudo inconnu est signalé au lieu de donner une ligne fausse.",
    ],
  },
  {
    version: "1.81.1",
    notes: [
      "Actualiser une page ouverte par un lien d'action du jeu (construire, rechercher, déplacer des troupes avec les flèches de la page Armée, annuler un convoi) ne refait plus l'action : la page est simplement rechargée.",
    ],
  },
  {
    version: "1.81.0",
    notes: [
      "Temps de trajet de la page Membres et carte de l'alliance : les coordonnées viennent de l'export public des joueurs du jeu (une seule requête), au lieu de lire la page de chaque membre. Seuls les membres arrivés depuis le dernier export sont lus un par un.",
      "Boîte « Extension OUAF » : message si Optizzz est aussi active, avec les fonctions à y couper pour que les deux extensions ne se gênent pas.",
    ],
  },
  {
    version: "1.80.3",
    notes: [
      "Lanceur de flood, méthode « Optimisée » : l'attaque « limite » amène la cible à exactement la moitié de ton TdC (encore à portée) au lieu de garder 1 cm² de marge : 1 cm² de plus par flood optimisé.",
    ],
  },
  {
    version: "1.80.2",
    notes: [
      "Floods partagés : une cible à exactement la moitié du TdC du lanceur est à portée (vérifié sur un rapport de combat). La prise de ces floods n'est plus comptée à tort comme « hors portée » ; les épées de la page Membres suivent la même règle.",
    ],
  },
  {
    version: "1.80.1",
    notes: [
      "Retour au lanceur de chasse d'avant la 1.80.0 (page Ressources, onglet « Simuler » de la boîte Chasse) et au simulateur de Calystène : le nouveau lanceur est retiré en attendant d'être mis au point.",
    ],
  },
  {
    version: "1.80.0",
    notes: [
      "Chasses (travail de Grim) : un seul lanceur, sur la page Ressources et dans l'onglet « Simuler » de la boîte Chasse. Tu fixes ce que tu veux (nombre de chasses, terrain ou heure de retour, difficulté, pertes acceptées, rendement en cm²/h) et le lanceur calcule le reste. Le simulateur de Calystène est remplacé par ce lanceur.",
      "Chasses : le TdC à l'arrivée proposé n'est plus plafonné à 1 000 000 cm² ; plafond réglable dans Préférences → Ressources (2 000 000 par défaut).",
      "Synthèse des chasses : TdC gagné et JSN perdues par heure.",
    ],
  },
  {
    version: "1.79.3",
    notes: [
      "Script utilisateur sur iPhone et iPad (app Userscripts dans Safari) : la mise en forme de l'extension s'affiche, les réglages enregistrés (position de l'horloge, code du site OUAF…) sont gardés, et les graphiques et le simulateur de Calystène se chargent.",
    ],
  },
  {
    version: "1.79.2",
    notes: [
      "Plus d'alerte de fin de ponte sur la page d'attaque ni sur la page Armée : affichée après coup, elle décalait les boutons sous le doigt. Elle reste sur les autres pages.",
    ],
  },
  {
    version: "1.79.1",
    notes: [
      "Page d'attaque : le bouton « Sonder » indique sa destination : « Sonder (TdC) », « Sonder (Dôme) » ou « Sonder (Loge) ».",
    ],
  },
  {
    version: "1.79.0",
    notes: [
      "Lanceur de flood : la colonne « Supp.* » s'appelle « Reste ».",
      "Préférences → Armée : unité de l'antisonde au choix pour le terrain et pour le dôme séparément.",
      "Préférences → Page membre : vue par défaut de la page Membres de l'alliance (Standard, Temps de trajet ou Floods et chasses en cours).",
      "Page d'attaque : l'info-bulle de l'armée (HB/AB) n'apparaît que quand le pointeur est sur le tableau Armée.",
    ],
  },
  {
    version: "1.78.1",
    notes: [
      "Page d'attaque : « Annuler » dans la liste du jeu n'envoie plus sur la page Ennemies ; l'attaque est annulée et tu restes sur la page d'attaque.",
    ],
  },
  {
    version: "1.78.0",
    notes: [
      "Affichages plus rapides : les sujets du forum partagé lus pour les floods et chasses en cours (pages Armée, Membres, joueur) sont réutilisés pendant une minute d'une page à l'autre. Un nouveau partage d'un allié ou d'un autre appareil peut donc apparaître jusqu'à une minute plus tard ; les partages et retraits relisent toujours le forum.",
    ],
  },
  {
    version: "1.77.0",
    notes: [
      "Plus rapide : attaques, sondes, floods, chasses, annulations et replacement de l'armée passent devant les lectures automatiques de l'extension (forum, profils…), qui attendent la fin de l'action.",
      "« Replacer l'armée » : si seules les antisondes sont hors de la loge, seule la différence est déplacée (1 ou 2 requêtes au lieu de 3), et rien pour un lieu déjà dans ses bornes.",
      "Compte+ : à la fin d'une recherche, ses niveaux sont relus automatiquement (Vitesse d'attaque juste pour les temps de trajet), sans passer par la page Laboratoire.",
    ],
  },
  {
    version: "1.76.1",
    notes: [
      "« Replacer l'armée » : si l'unité choisie pour les antisondes manque, la première unité disponible est utilisée ; s'il n'y a pas assez d'unités pour les deux maximums, 1 en TdC et le maximum possible en dôme (dans la limite de son maximum).",
    ],
  },
  {
    version: "1.76.0",
    notes: [
      "Alerte de fin de ponte : nouveaux choix 12 h, 16 h et 24 h.",
      "« Replacer l'armée » sans recharger la page : tout en loge, puis les antisondes (90 à 100 % des maximums des préférences) vers le TdC puis le dôme ; le tableau se met à jour. Unité des antisondes au choix dans Préférences → Armée (par défaut la première disponible).",
    ],
  },
  {
    version: "1.75.0",
    notes: [
      "« Lancer + partager » sur chaque lieu, de la couleur du lieu choisi : l'attaque est publiée avec sa zone (Dôme ou Loge), affichée sans TdC pris dans les chronologies, la page Membres et les floods reçus. « Partager » aussi pour ces attaques dans « Mes attaques en cours ».",
      "« Synchro sonde » garde la couleur de « Synchroniser » (aucun des deux n'envoie d'attaque).",
      "Une attaque en dôme ou en loge ne baisse plus le TdC estimé de la cible pour les floods suivants.",
    ],
  },
  {
    version: "1.74.0",
    notes: [
      "Page d'attaque : le bouton « Attaquer » prend la couleur du lieu choisi (vert terrain, orange dôme, rouge loge).",
      "Boutons « Sonder » (envoi immédiat) et « Synchro sonde » (compte à rebours, c'est toi qui cliques sur Sonder). Ils ne changent jamais la liste Lieu : la sonde part vers le lieu réglé dans Préférences → Attaque → Sonder, ou à défaut celui de la liste. Unité et nombre réglables (par défaut 1 Jeune Soldate Naine) ; sans cette unité, 1 unité de la moins chère disponible.",
    ],
  },
  {
    version: "1.73.1",
    notes: [
      "Lanceur de flood, méthode « Optimisée » : plus d'attaque de 0 ou −1 unité quand la cible est déjà à la limite de portée, ni de petite attaque inutile quand le reste de l'armée ne dépasse pas 20 % du terrain de la cible (tout part d'un coup, même terrain pris).",
    ],
  },
  {
    version: "1.73.0",
    notes: [
      "Page d'attaque : bloc « Mes attaques en cours » retiré (il apparaissait après coup au-dessus du formulaire et déplaçait le bouton « Attaquer »). Il reste sur la page Armée ; le partage des floods fonctionne comme avant.",
    ],
  },
  {
    version: "1.72.0",
    notes: [
      "Page d'attaque : boutons « Sonder » et « Sonder direct » retirés (ils passaient le lieu en Loge Impériale). Le bouton du jeu « Attaquer » ne bouge plus : « Lancer + partager » et « Synchroniser » s'affichent dessous dès l'ouverture de la page.",
      "« Lancer + partager » n'envoie que sur le Terrain de chasse (vérifié au clic) et une seule fois par clic.",
    ],
  },
  {
    version: "1.71.0",
    notes: [
      "Boîte « Extension OUAF » : message en rouge si Toolzzz ou Outiiil est active en même temps (les deux extensions se gênent).",
    ],
  },
  {
    version: "1.70.3",
    notes: [
      "Partage des floods : un partage ou un retrait du forum interrompu par un changement de page est repris automatiquement au chargement de la page suivante, quelle qu'elle soit.",
    ],
  },
  {
    version: "1.70.2",
    notes: [
      "« Flooder + partager » : le partage n'est plus perdu quand l'armée se replace après le flood (le replacement attend la fin du partage) ; un partage interrompu est refait à la page suivante.",
      "Flood annulé : retiré du forum même s'il a été partagé à la main, depuis un autre appareil, ou sans être capturé par l'extension.",
    ],
  },
  {
    version: "1.70.1",
    notes: [
      "Horloge flottante : à sa place d'origine au-dessus de l'encart S5 tant qu'elle n'est pas déplacée ; une fois déplacée, même position sur toutes les pages et tous les onglets.",
    ],
  },
  {
    version: "1.70.0",
    notes: [
      "Horloge flottante : toujours visible, déplaçable en la faisant glisser ; sa position est retenue.",
    ],
  },
  {
    version: "1.69.1",
    notes: ["Page Ennemies : bouton « Charger toutes les pages » au style des boutons du jeu."],
  },
  {
    version: "1.69.0",
    notes: [
      "Page Ennemies : bouton « Charger toutes les pages » dans Filtrer la liste, qui ajoute au tableau les pages suivantes de la recherche (le filtre porte alors sur tous les joueurs).",
    ],
  },
  {
    version: "1.68.2",
    notes: ["Page Ennemies : case « tous les joueurs » collée à son texte, à gauche."],
  },
  {
    version: "1.68.1",
    notes: [
      "Page Ennemies : Filtrer la liste aligné à gauche, option « tous les joueurs » en bas, en italique.",
    ],
  },
  {
    version: "1.68.0",
    notes: [
      "Page Ennemies, Filtrer la liste : case « Afficher tous les joueurs, même hors de portée », qui relance la recherche du jeu sans limite de terrain.",
    ],
  },
  {
    version: "1.67.1",
    notes: ["Convois : lien vers le site de suivi plus discret (italique, couleur atténuée)."],
  },
  {
    version: "1.67.0",
    notes: [
      "Convois → Récapitulatif : lien « Ouvrir le site de suivi OUAF », qui ouvre le site déjà connecté avec le mot de passe enregistré.",
    ],
  },
  {
    version: "1.66.4",
    notes: ["Page Ennemies : « Filtrer la liste » vraiment sous l'encadré Cibles."],
  },
  {
    version: "1.66.3",
    notes: ["Page Ennemies : « Filtrer la liste » placé juste sous l'encadré Cibles."],
  },
  {
    version: "1.66.2",
    notes: ["Bouton « Mettre à jour l'extension » déplacé dans Préférences → Général."],
  },
  {
    version: "1.66.1",
    notes: [
      "Alliance → Membres, vue Floods : rang, pseudo et terrain au plus juste, les colonnes Prochaine variation, TdC (estimé) et TdC final se partagent la place restante.",
    ],
  },
  {
    version: "1.66.0",
    notes: [
      "Page Ennemies : champ « Filtrer la liste » sous l'encadré Cibles, qui ne garde que les fourmilières dont le pseudo ou l'alliance contient le texte tapé (plusieurs termes séparés par « ; »).",
    ],
  },
  {
    version: "1.65.1",
    notes: [
      "Alliance → Membres : les épées de portée encadrent au plus près la valeur du terrain.",
    ],
  },
  {
    version: "1.65.0",
    notes: [
      "Case « Désactiver l'extension » sous le titre de la boîte Extension OUAF : chaque page s'affiche comme sans extension, sans aucun calcul ni requête ; seule la boîte reste, pour la réactiver.",
      "Préférences → À propos → « Mettre à jour l'extension » : avec le script utilisateur, ouvre directement la dernière version dans Violentmonkey ou Tampermonkey.",
    ],
  },
  {
    version: "1.64.0",
    notes: [
      "Alliance → Membres : épées de portée affichées même sans Compte+ (bleue : peut te flooder, rouge : tu peux le flooder) ; vue Floods sans la colonne « Unités envoyées ».",
      "Évolution du TdC : une chasse s'affiche simplement « Chasse ».",
    ],
  },
  {
    version: "1.63.1",
    notes: [
      "Mes attaques en cours : un envoi refusé par le jeu (troupes insuffisantes…) n'est plus compté dans le TdC estimé des floods suivants sur la même cible.",
    ],
  },
  {
    version: "1.63.0",
    notes: [
      "Mes attaques en cours : tes chasses partagées dans le forum apparaissent avec tes floods, dans l'ordre d'arrivée (heure à la minute).",
      "Alliance → Membres : la colonne « Avec » de l'évolution du TdC devient « Lanceur → cible » (aussi sur la page d'un membre) ; colonne « Joueur cible » retirée ; épées de portée dans la vue Floods ; tableau resserré pour tenir dans le cadre.",
      "Messagerie sur téléphone : l'analyse des chasses ne dépasse plus du cadre.",
      "Alerte de fin de ponte : 8 h par défaut (un réglage déjà enregistré est gardé). Version installée affichée à côté du titre « Extension OUAF ».",
    ],
  },
  {
    version: "1.62.2",
    notes: [
      "Convois → Récapitulatif : le clic sur un montant garde à la fourmilière les ouvrières qui exploitent ton terrain ; le montant est réduit à ce que les autres peuvent porter (un message l'indique).",
    ],
  },
  {
    version: "1.62.1",
    notes: [
      "Convois → Récapitulatif : un clic sur un pseudo ou un montant écrit directement le destinataire (et les matériaux) dans le bloc Convoi, sans recharger la page.",
    ],
  },
  {
    version: "1.62.0",
    notes: [
      "Convois → Récapitulatif : cliquer sur le montant d'un convoi à faire prépare le convoi vers ce joueur avec ce montant en matériaux (au plus ton stock). Tu valides toi-même.",
    ],
  },
  {
    version: "1.61.3",
    notes: [
      "Mes attaques en cours : l'heure d'arrivée est vérifiée avec celle qu'écrit le jeu (« Arrivée à … »). Si l'horloge du navigateur est décalée, l'heure du jeu s'affiche, à la minute (en italique), et c'est elle qui est partagée.",
    ],
  },
  {
    version: "1.61.2",
    notes: [
      "Mes attaques en cours : l'heure d'arrivée n'est plus en avance sur téléphone après une mise en veille (écart égal à la durée de veille).",
    ],
  },
  {
    version: "1.61.1",
    notes: [
      "Convois : un convoi envoyé au suivi reste « Enregistré » après la disparition de son lien Annuler, et sur un autre appareil.",
      "Convois : un avertissement s'affiche si le convoi n'a pas pu être noté dans le forum de l'alliance ; un convoi retrouvé sur le site de suivi mais absent du forum y est ajouté.",
    ],
  },
  {
    version: "1.61.0",
    notes: [
      "Alliance → Membres : la page s'ouvre toujours sur la vue Standard, sans lecture du forum ; les floods et chasses partagés ne sont chargés qu'au clic sur leur vue.",
    ],
  },
  {
    version: "1.60.6",
    notes: [
      "Partage (chasses, floods, convois) : la section cachée du forum s'appelle désormais « BDD partagée cachée » ; l'ancien nom reste reconnu.",
    ],
  },
  {
    version: "1.60.5",
    notes: [
      "Convois → Récapitulatif : cliquer sur un pseudo ouvre de nouveau la page Convois avec ce joueur en destinataire, comme en 1.59, y compris quand la carte d'alliance n'a pas son numéro.",
    ],
  },
  {
    version: "1.60.4",
    notes: [
      "Convois : la liste de suggestions ne s'ouvre plus quand un pseudo est mis en destinataire depuis le Récapitulatif.",
    ],
  },
  {
    version: "1.60.3",
    notes: [
      "Convois → Récapitulatif : cliquer sur un pseudo l'écrit dans « Destinataire du convoi » (Ctrl+clic : page du joueur).",
    ],
  },
  {
    version: "1.60.2",
    notes: [
      "Convois → Récapitulatif : cliquer sur un pseudo prépare de nouveau un convoi vers ce joueur (retour au fonctionnement de la 1.59).",
    ],
  },
  {
    version: "1.60.1",
    notes: ["Convois → Récapitulatif : le pseudo mène à la page du joueur."],
  },
  {
    version: "1.60.0",
    notes: [
      "Chasses partagées puis annulées (en masse ou une par une) : retirées du forum à l'ouverture de la page Ressources, la page membre reste juste.",
    ],
  },
  {
    version: "1.59.4",
    notes: [
      "Convois envoyés au suivi en avance : une ligne par convoi, au lieu d'additionner à l'avance déjà notée vers ce joueur.",
    ],
  },
  {
    version: "1.59.3",
    notes: [
      "Lanceur « Budget de pertes » : ne fige plus la page Ressources en attendant le jeu.",
      "Console (F12) : une ligne par page indique où passe le temps de chargement (jeu ou extension).",
    ],
  },
  {
    version: "1.59.2",
    notes: ["Préférences : réglage « Couleurs des boîtes » retiré (couleurs par défaut)."],
  },
  {
    version: "1.59.1",
    notes: [
      "« Rétablir l'affichage d'origine » : les styles de l'extension ne touchent plus non plus les pages concernées (messagerie, attaque, laboratoire…), et l'onglet Général coupe aussi le thème des fenêtres, l'encadré Compte+ refait et le radar.",
    ],
  },
  {
    version: "1.59.0",
    notes: [
      "Préférences : chaque onglet a une case « Rétablir l'affichage d'origine » qui laisse ses pages telles que le jeu les affiche.",
    ],
  },
  {
    version: "1.58.0",
    notes: [
      "Pages plus rapides : la page Reine n'est plus relue à chaque page quand la fin de ponte est loin du seuil d'alerte (relue au moins toutes les 30 min), ni deux fois sur Construction et Laboratoire.",
      "Horloge et encadrés de gauche : moins de calculs au chargement et au défilement.",
      "Script utilisateur : Highcharts et le simulateur de Calystène ne sont exécutés que sur les pages qui s'en servent.",
      "Alliance → Membres : petites épées retirées de la colonne Rang.",
    ],
  },
  {
    version: "1.57.2",
    notes: ["Notification des nouveautés : croix de fermeture plus grande."],
  },
  {
    version: "1.57.1",
    notes: ["Mes attaques en cours : bandeau du titre de la couleur du menu principal."],
  },
  {
    version: "1.57.0",
    notes: [
      "Mes attaques en cours : nouvel habillage (parchemin, cadre bois, bandeau vert, boutons en onglets).",
      "« Annuler » affiche le délai d'annulation restant (attaques lancées depuis cet appareil).",
    ],
  },
  {
    version: "1.56.1",
    notes: [
      "Mes attaques en cours : fond plus marqué, encadré, plus large que « Troupes en garnison » sans dépasser le menu.",
    ],
  },
  {
    version: "1.56.0",
    notes: [
      "Mes attaques en cours : collé sous le menu et toujours visible en faisant défiler la page.",
    ],
  },
  {
    version: "1.55.3",
    notes: [
      "Page Armée : « Mes attaques en cours » et « Floods en cours sur toi » à la largeur de « Troupes en garnison ».",
    ],
  },
  {
    version: "1.55.2",
    notes: [
      "Mes attaques en cours : arrivée au format 29/10 04h20:58.",
      "Déplacer son armée : « De » et « Vers » en colonnes (TdC, Dôme, Loge), côte à côte.",
    ],
  },
  {
    version: "1.55.1",
    notes: [
      "Page Armée : TdC, Dôme et Loge au lieu des noms longs ; blocs à égale distance ; Statistiques dans le bloc « Troupes en garnison ».",
      "Page Armée : la liste « Attaque(s) en cours » du jeu retrouve son affichage d'origine, hors cadre.",
    ],
  },
  {
    version: "1.55.0",
    notes: [
      "Page Armée : textes d'aide du jeu retirés, « Déplacer son armée » plus compact, « Statistiques » et « Floods en cours sur toi » repliés par défaut.",
      "Page Armée : « Mes attaques en cours » et la liste « Attaque(s) en cours » du jeu encadrés comme les autres blocs.",
    ],
  },
  {
    version: "1.54.1",
    notes: [
      "Mes attaques en cours : en haut de la page, plus compact (boutons groupés sur la ligne du titre).",
    ],
  },
  {
    version: "1.54.0",
    notes: [
      "Mes attaques en cours : arrivée à la seconde (jj/mm hh:mm:ss), calculée à partir de l'instant où le serveur a produit la page ; minute du RC au survol.",
      "La liste d'attaques du jeu sous « Attaque(s) en cours » est de nouveau affichée telle quelle.",
      "Synchroniser : le cadre rouge entoure aussi « Lancer + partager ».",
    ],
  },
  {
    version: "1.53.3",
    notes: [
      "Synchroniser / Sonder : l'arrivée tombe de nouveau sur la seconde 00 (le temps de trajet était calculé avec la vitesse d'attaque de la cible au lieu de la tienne).",
    ],
  },
  {
    version: "1.53.2",
    notes: ["Boutons « + partager » en haut de la pile, au-dessus du bouton de lancement."],
  },
  {
    version: "1.53.1",
    notes: ["Boutons « + partager » placés sous le bouton de lancement, à la même largeur."],
  },
  {
    version: "1.53.0",
    notes: [
      "Boutons « Lancer + partager » (attaque au terrain de chasse, lanceur de flood, multi-flood) et « Envoyer + partager » (lanceur de chasses) : lancement puis partage dans le forum, en un clic.",
      "Un flood partagé puis annulé est retiré du forum au chargement suivant de la page Armée ou Attaquer.",
    ],
  },
  {
    version: "1.52.12",
    notes: ["Rentabilité de l'étable : niveaux notés « Puceron 1, 2… » au lieu de « Étable »."],
  },
  {
    version: "1.52.11",
    notes: ["Récapitulatif : titre en rouge, comme les titres des cadres du jeu."],
  },
  {
    version: "1.52.10",
    notes: ["Convois à faire devient « Récapitulatif », titre écrit comme « Convois » au-dessus."],
  },
  {
    version: "1.52.9",
    notes: [
      "Convois à faire : cadre de la même largeur que le cadre « Convoi » du jeu, juste au-dessus.",
    ],
  },
  {
    version: "1.52.8",
    notes: [
      "Convois à faire : le tri choisi est conservé tant que tu restes sur la page Convois (même après un envoi).",
    ],
  },
  {
    version: "1.52.7",
    notes: ["Convois à faire : cadre moins large (85 %), centré."],
  },
  {
    version: "1.52.6",
    notes: [
      "Convois à faire : colonnes Joueur, Convoi à faire, Temps de trajet, Horaire de retour ; tableau moins large.",
    ],
  },
  {
    version: "1.52.5",
    notes: [
      "Convois à faire : icône de tri ⇅ dans chaque en-tête ; 1er clic croissant, 2e décroissant, 3e ordre d'origine.",
    ],
  },
  {
    version: "1.52.4",
    notes: [
      "Convois à faire : retour au tableau de la version 1.52.0 (sélecteur de membre dans le tableau, sans tri).",
    ],
  },
  {
    version: "1.52.3",
    notes: [
      "Convois à faire : icône de tri ⇅ sur chaque en-tête ; 1er clic croissant, 2e décroissant, 3e ordre d'origine.",
    ],
  },
  {
    version: "1.52.2",
    notes: [
      "Convois à faire : sélecteur de membre sous le tableau (« + Suivre »), qui ne se réinitialise plus pendant le choix ; noms à gauche, chiffres alignés à droite.",
    ],
  },
  {
    version: "1.52.1",
    notes: [
      "Convois à faire : tableau resserré (tient sur téléphone), tri au clic sur les en-têtes.",
    ],
  },
  {
    version: "1.52.0",
    notes: [
      "Convois : chaque envoi au suivi est noté avec son numéro dans le forum (sujet « Convois | pseudo ») ; un convoi déjà envoyé est reconnu sur tous tes appareils, sans erreur.",
    ],
  },
  {
    version: "1.51.4",
    notes: [
      "Convois : un convoi déjà enregistré sur le site est de nouveau reconnu (tolérance sur le temps de trajet).",
    ],
  },
  {
    version: "1.51.3",
    notes: [
      "Convois : plus d'erreur à l'ouverture de la page si le site de suivi est injoignable ; l'explication s'affiche à l'envoi.",
    ],
  },
  {
    version: "1.51.2",
    notes: [
      "Notification de mise à jour : affichée une seule fois, tient dans l'écran du téléphone, croix plus grande.",
      "Page Reine : colonne « Terminé le » retirée (doublon de « Ponte finie » du jeu, elle élargissait le tableau sur téléphone).",
    ],
  },
  {
    version: "1.51.0",
    notes: [
      "Attaque lancée sans l'extension : TdC de la cible lu sur sa page, prise estimée et partage possibles.",
      "Convois : un nouveau convoi n'est plus marqué « Enregistré » à cause d'un envoi précédent du même montant.",
      "Notifications lisibles sur téléphone.",
    ],
  },
  {
    version: "1.50.1",
    notes: [
      "Partage des floods : marche aussi pour une attaque lancée depuis un autre appareil ou le formulaire du jeu.",
    ],
  },
  {
    version: "1.50.0",
    notes: ["« Voir les nouveautés » s'affiche dans le jeu au lieu d'ouvrir GitHub."],
  },
  {
    version: "1.49.4",
    notes: [
      "Bandeau de ponte : fin, cadre rouge, à la même place sous le menu sur toutes les pages.",
      "Sa croix le masque 10 min ; il revient si la ponte n'est toujours pas relancée.",
    ],
  },
  {
    version: "1.49.1",
    notes: [
      "Page Reine relue à chaque page pour l'alerte de ponte.",
      "Relancer la ponte lève le masquage du bandeau.",
    ],
  },
  {
    version: "1.48.1",
    notes: [
      "Alliance → Membres : rang limité à 12 caractères, épée rouge (peut te flooder) ou bleue (tu peux le flooder).",
    ],
  },
  {
    version: "1.47.0",
    notes: ["Alerte de ponte en bandeau sous le menu du jeu, au lieu d'une fenêtre."],
  },
  {
    version: "1.46.0",
    notes: [
      "Préférences plus compactes, sans animation d'ouverture ; alerte de ponte réglable jusqu'à 8 h.",
    ],
  },
  {
    version: "1.45.0",
    notes: [
      "Préférences : un onglet par page du jeu ; la croix reste toujours visible.",
      "Noms sous les icônes de l'encadré Extension OUAF.",
    ],
  },
  {
    version: "1.44.0",
    notes: ["Option pour masquer le lanceur de chasses (Préférences → Ressources)."],
  },
  {
    version: "1.43.0",
    notes: ["Messagerie : couleurs des titres réglables, séparées des icônes de copie."],
  },
  {
    version: "1.42.0",
    notes: ["L'extension ne fonctionne plus que sur le serveur s5."],
  },
];

class Nouveautes {
  /**
   * Comparaison de deux numéros de version « 1.49.4 ».
   *
   * @static
   * @method comparer
   */
  static comparer(a, b) {
    let x = String(a).split(".").map(Number),
      y = String(b).split(".").map(Number);
    for (let i = 0; i < 3; i++) if ((x[i] || 0) != (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
    return 0;
  }
  /**
   * Entrées publiées après `vue` (dernière version vue par le joueur), jusqu'à
   * `actuelle` ; sans version vue : seulement la version actuelle.
   *
   * @static
   * @method depuis
   * @param {String|null} vue
   * @param {String} actuelle
   * @param {Number} max nombre d'entrées au plus
   */
  static depuis(vue, actuelle, max = 3) {
    return NOUVEAUTES.filter(
      (n) =>
        Nouveautes.comparer(n.version, actuelle) <= 0 &&
        (vue ? Nouveautes.comparer(n.version, vue) > 0 : n.version == actuelle),
    ).slice(0, max);
  }
  /**
   * Texte du toast « mise à jour » : nouveautés depuis la version vue ; vide
   * sans note, et alors pas de toast (une version n'a de note que si le
   * mainteneur la demande, règle du 20/12/2026).
   *
   * @static
   * @method html
   */
  static html(vue, actuelle) {
    let entrees = Nouveautes.depuis(vue, actuelle);
    if (!entrees.length) return "";
    return entrees
      .map(
        (n) =>
          `<b>v${n.version}</b><ul class='o_nouveautes'>${n.notes.map((t) => `<li>${t}</li>`).join("")}</ul>`,
      )
      .join("");
  }
}

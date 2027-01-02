// ==UserScript==
// @name           Fzzz
// @name:fr        Extension OUAF
// @namespace      https://github.com/NumeroBis-boop/Fzzz
// @version        1.201.3
// @description    Outils perso
// @description:fr Outils perso
// @author         Hraesvelg (Outiiil), GuiEpi (Toolzzz), NumeroBis-boop (Fzzz)
// @license        GPL-3.0
// @homepageURL    https://github.com/NumeroBis-boop/Script-perso
// @updateURL      https://raw.githubusercontent.com/NumeroBis-boop/Script-perso/main/fzzz.user.js
// @downloadURL    https://raw.githubusercontent.com/NumeroBis-boop/Script-perso/main/fzzz.user.js
// @match          *://s1.fourmizzz.fr/*
// @match          *://s2.fourmizzz.fr/*
// @match          *://s3.fourmizzz.fr/*
// @match          *://s4.fourmizzz.fr/*
// @match          *://s5.fourmizzz.fr/*
// @run-at         document-end
// @noframes
// @grant          GM_info
// @grant          GM_getValue
// @grant          GM_setValue
// @grant          GM_deleteValue
// @grant          GM_listValues
// @grant          GM_xmlhttpRequest
// @grant          GM_addStyle
// @grant          GM_getResourceText
// @grant          GM.getValue
// @grant          GM.setValue
// @grant          GM.deleteValue
// @grant          GM.listValues
// @grant          GM.xmlHttpRequest
// @connect        *
// @connect        script.google.com
// @connect        script.googleusercontent.com
// @resource       fzzzBase https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/ouaf-autorisation.html
// @resource       fzzzCss0 https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/css/outiiil.css
// @resource       fzzzCss1 https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/css/toasts.css
// @resource       fzzzCss2 https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/css/datatables.css
// @resource       fzzzJs0 https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/highcharts_6.0.7.js
// @resource       fzzzJs1 https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/highcharts-more.js
// @resource       fzzzJs2 https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/highcharts-data.js
// @resource       fzzzJs3 https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/highcharts-stock.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/userscript/shim.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/bootstrap.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/jquery_3.2.1.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/jquery-ui_1.12.1.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/jquery-ui-touch-punch_0.2.3.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/jquery-datetimepicker_1.6.3.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/jquery-toast_1.3.1.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/globalize_0.1.1.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/globalize-locale-fr.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/clipboard_1.7.1.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/datatables_1.10.16.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/numeral_2.0.6.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/numeral-locale-fr.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/moment_2.19.1.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/moment-locale-fr.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/moment-duration-format.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/moment-timezone_0.5.48.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/Journal.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/Fuseau.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/Requetes.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/data/menuRapide.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/Utils.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/ReglagesAlliance.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/ExportJoueurs.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/ExportRapports.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/ExportCG.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/GuerreSite.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/Classeur.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/Alliance.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/Armee.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/AttaqueLancee.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/Entrepots.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/DelaiRessources.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/ConseilRecherche.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/Deblocage.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/Chasse.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/Combat.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/Horloge.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/Joueur.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/Nouveautes.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/Tutoriel.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/MiseAJour.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/OuafSuivi.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/Parametre.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/RappelExport.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/SuiviMembres.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/EnvoiJournal.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/EnvoiReglages.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/ProfilConvois.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/ExportAuto.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/VerifConvois.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/SimulationChasse.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/ModeleChasse.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/LanceurChasse.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/AlerteFloods.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/TroupesDehors.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/class/UnitesGardees.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/boite/ComptePlus.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/boite/Radar.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/boite/Dock.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/boite/Journal.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/boite/Boite.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/boite/ImportArmee.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/boite/Synthese.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/boite/Chasse.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/boite/Combat.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/boite/Parametres.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/boite/Rapport.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/AllianceFzzz.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/Alliance.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/Armee.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/Attaquer.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/Chat.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/ChatGif.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/CommerceFzzz.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/Commerce.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/Compte.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/Construction.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/Description.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/Laboratoire.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/MessagerieFzzz.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/Messagerie.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/PartageChasses.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/ConvoisForum.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/Profil.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/Reine.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/Ressource.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/StatsMembres.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/MultiFlood.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/Guerre.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/Ennemis.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/page/Simulateur.js
// @require        https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/content.js
// ==/UserScript==

// Fichier généré par scripts/userscript.ts : ne pas modifier à la main.
// Le code de Fzzz est dans les @require ci-dessus ; ici, ses feuilles de style et
// les bibliothèques réservées à certaines pages. Userscripts (Safari iOS) ne gère
// pas @resource : elles sont alors lues directement sur jsDelivr.
function fzzzRessource(nom) {
  try {
    if (typeof GM_getResourceText == "function") return GM_getResourceText(nom) || "";
  } catch (e) {}
  return "";
}
function fzzzStyle(nom, url) {
  let texte = fzzzRessource(nom);
  if (texte && typeof GM_addStyle == "function") return GM_addStyle(texte);
  // déjà liée par userscript/shim.js
  if ([...document.querySelectorAll("link[rel=stylesheet]")].some((l) => l.href == url)) return;
  let lien = document.createElement("link");
  lien.rel = "stylesheet";
  lien.href = url;
  (document.head || document.documentElement).appendChild(lien);
}
// lecture synchrone : la bibliothèque doit exister avant que la page ne s'en serve
function fzzzScript(nom, url) {
  let texte = fzzzRessource(nom);
  if (texte) return texte;
  try {
    let x = new XMLHttpRequest();
    x.open("GET", url, false);
    x.send();
    return x.status == 200 ? x.responseText : "";
  } catch (e) {
    return "";
  }
}
fzzzStyle("fzzzCss0", "https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/css/outiiil.css");
fzzzStyle("fzzzCss1", "https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/css/toasts.css");
fzzzStyle("fzzzCss2", "https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/css/datatables.css");

// Bibliothèques réservées à certaines pages (voir wxt.config.ts), exécutées seulement là.
if (["/alliance.php","/messagerie.php"].some((p) => location.pathname.toLowerCase().startsWith(p))) {
  eval(fzzzScript("fzzzJs0", "https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/highcharts_6.0.7.js") + "\n;"); // js/lib/highcharts_6.0.7.js
  eval(fzzzScript("fzzzJs1", "https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/highcharts-more.js") + "\n;"); // js/lib/highcharts-more.js
  eval(fzzzScript("fzzzJs2", "https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/highcharts-data.js") + "\n;"); // js/lib/highcharts-data.js
  eval(fzzzScript("fzzzJs3", "https://cdn.jsdelivr.net/gh/NumeroBis-boop/Script-perso@5c3dea50a7ce63b860cdb7f664d740eb3c1f259e/public/js/lib/highcharts-stock.js") + "\n;"); // js/lib/highcharts-stock.js
}

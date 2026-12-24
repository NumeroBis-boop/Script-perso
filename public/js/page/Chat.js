// @ts-check
/*
 * Chat.js
 * Hraesvelg
 **********************************************************************/

/**
 * Classe de fonction pour les chats.
 *
 * @class PageChat
 * @constructor
 */
class PageChat {
  constructor() {
    /**
     * Compteur pour l'autoactualisation
     */
  }
  /**
   *
   */
  executer() {
    // fonction plus
    if (!Utils.comptePlus) this.plus();
    if (Utils.affichage("chatCiter")) this.afficheMessage();
    // chats d'alliance et général, Compte+ compris
    let sections = {
      mes: Utils.affichage("chatMesGif"),
      alliance: Utils.affichage("chatGifAlliance"),
      smileys: Utils.affichage("chatSmileysAlliance"),
    };
    if (sections.mes || sections.alliance || sections.smileys) ChatGif.installer(sections);
    if (location.pathname == "/chat.php") ExportCG.installer();
    if (!Utils.affichage("chatCouleur")) return this;
    // Couleur du texte, ajoutée au message à l'envoi
    this.couleur();
    $("#message").on("keypress", (e) => {
      let code = e.keyCode || e.which;
      if (code == 13) this.parserMessage();
    });
    $("input[name='Envoyer']").click((e) => {
      this.parserMessage();
    });
    return this;
  }
  /**
   * Change l'apparance de l'affichage des messages, "Pseudo (datetime) :" au lieu de "datetime pseudo :"
   *
   * @private
   * @method afficheMessage
   */
  afficheMessage() {
    // « citer » avant le 3e « : » du texte du message (les « : » des balises,
    // dans un lien https: par exemple, ne comptent pas)
    let ajouterCiter = (elt) => {
      let $p = $(elt);
      if ($p.hasClass("o_parsed")) return;
      $p.addClass("o_parsed");
      $p.html((i, html) => {
        let nth = 0;
        return html.replace(/<[^>]*>|:/g, (match) => {
          if (match != ":") return match;
          nth++;
          return nth == 3
            ? ` <span id="o_cite${$p.attr("id")}" class="reduce souligne cursor">citer</span> :`
            : match;
        });
      });
    };
    $("#anciensMessages p, #nouveauxMessages p").each((i, elt) => ajouterCiter(elt));
    // un seul écouteur délégué : il couvre aussi les messages ajoutés ensuite
    $(document).on("click", "span[id^='o_cite']", (e) => {
      let texte = this.citerMessage(e);
      texte.length && $("#message").val(`[i]${texte}[/i] // `).focus();
    });
    // messages ajoutés par le jeu (l'événement DOMNodeInserted utilisé
    // auparavant a été retiré de Chrome)
    let observer = new MutationObserver((mutations) =>
      mutations.forEach((m) =>
        m.addedNodes.forEach((n) => {
          if (n.nodeName == "P") ajouterCiter(n);
        }),
      ),
    );
    ["nouveauxMessages", "anciensMessages"].forEach((id) => {
      let cible = document.getElementById(id);
      if (cible) observer.observe(cible, { childList: true, subtree: true });
    });
    return this;
  }
  /**
   * Ajoute la Couleur, options de chat.
   *
   * @private
   * @method plus
   */
  plus() {
    // Fzzz : l'actualisation automatique du chat (une requête toutes les 5 s) a
    // été retirée. Le règlement du s5 interdit les requêtes périodiques, qui
    // maintiennent la session. Le bouton « Actualiser » du jeu reste disponible.
    if (Utils.affichage("chatMiseEnForme")) this.miseEnForme();
    if (Utils.affichage("chatSmileys")) this.smileys();
  }
  /**
   * Hors Compte+ : boutons de mise en forme du message.
   *
   * @private
   * @method miseEnForme
   */
  miseEnForme() {
    $("#formulaireChat")
      .append(`<div class='o_group_bouton o_group_bouton_chat'><span id='o_msgUp' class='option_gestion'>aA</span><span id='o_msgDown' class='option_gestion'>Aa</span></div>
            <div class='o_group_bouton o_group_bouton_chat'><span id='o_msgB' class='option_gestion gras' onclick="miseEnForme('message','gras');">B</span><span id='o_msgI' class='option_gestion' onclick="miseEnForme('message','italic');"><em>I</em></span><span id='o_msgU' class='option_gestion' onclick="miseEnForme('message','souligne');" style='text-decoration:underline'>U</span></div>
            <div class='o_group_bouton o_group_bouton_chat'><span id='o_msgImg' class='option_gestion' onclick="miseEnForme('message','img');"><img height='12' src='images/BBCode/picture.png' title='Image' /></span><span id='o_msgLink' class='option_gestion' class='btn' onclick="miseEnForme('message','url');"><img height='12' src='images/BBCode/link.png' title='Lien' /></span><span id='o_msgPlay' class='option_gestion' onclick="miseEnForme('message','player');"><img height='12' src='images/BBCode/membre.gif' title='Pseudo'/></span><span id='o_msgAlly' class='option_gestion' onclick="miseEnForme('message','ally');"><img height='12' src='images/BBCode/groupe.gif' title='Alliance'/></span></div>`);
    $(".o_group_bouton span").css("background-color", monProfil.couleur1);

    $("#o_msgUp").click((e) => {
      e.preventDefault();
      $("#message").val("[size=4]" + $("#message").val() + "[/size]");
      $("#message")[0].selectionStart += 8;
      $("#message")[0].selectionEnd -= 7;
      $("#message").focus();
    });
    $("#o_msgDown").click((e) => {
      e.preventDefault();
      $("#message").val("[size=2]" + $("#message").val() + "[/size]");
      $("#message")[0].selectionStart += 8;
      $("#message")[0].selectionEnd -= 7;
      $("#message").focus();
    });
    $("#o_msgB, #o_msgI, #o_msgU, #o_msgImg, #o_msgLink, #o_msgPlay, #o_msgAlly").click((e) => {
      e.preventDefault();
    });
  }
  /**
   * Hors Compte+ : listes de smileys et flèches pour passer de l'une à l'autre.
   *
   * @private
   * @method smileys
   */
  smileys() {
    // Ajout des emoticone
    $("#listeSmiley20").html(LISTESMILEY1);
    $("#listeSmiley30").html(LISTESMILEY2);
    $("#listeSmiley40").html(LISTESMILEY3);
    $("#listeSmiley50").html(LISTESMILEY4);
    $("#listeSmiley60").html(LISTESMILEY5);
    $("#listeSmiley70").html(LISTESMILEY6);
    // Flèches pour passer d'un pack à l'autre : présentes mais vides hors
    // Compte+ (changerCookiePack est réservé au C+)
    $("#smileyPrecedent0")
      .html(`<img title='Précédent' class='cursor' src='images/bouton/fleche-champs-gauche.gif'/>`)
      .css({ position: "relative", top: "2px" })
      .click((e) => {
        let div = $("#tousLesSmiley0 div:visible");
        div.hide();
        div.prev().length ? div.prev().show() : $("#tousLesSmiley0 div:last").show();
      });
    $("#smileySuivant0")
      .html(`<img title='Suivant' class='cursor' src='images/bouton/fleche-champs-droite.gif'/>`)
      .css({ position: "relative", top: "2px" })
      .click((e) => {
        let div = $("#tousLesSmiley0 div:visible");
        div.hide();
        div.next().length ? div.next().show() : $("#tousLesSmiley0 div:first").show();
      });
  }
  /**
   *
   */
  citerMessage(e) {
    let clone = $(e.currentTarget).parent().clone();
    $("span", clone).remove();
    let texte = clone.text();
    if (texte.length > 80) texte = texte.substring(0, 80) + "...";
    return texte;
  }
  /**
   * Parse le message pour convertir les smiley par le bbcode correspondant.
   *
   * @private
   * @method parserMessage
   */
  parserMessage() {
    let color = $("#inputCouleur").val();
    if (color != "000000" && color != "0000000")
      $("#message").val("[color=#" + color + "]" + $("#message").val() + "[/color]");
    return this;
  }
  /**
   * Ajoute/modifie le color picker.
   *
   * @private
   * @method couleur
   */
  couleur() {
    $("#inputCouleur").val(monProfil.parametre["couleurChat"].valeur.substring(1));
    $("#boutonCouleur").remove();
    $("#smileySuivant0").after(
      `<span><input id='color' type='color' name='couleur' value='${monProfil.parametre["couleurChat"].valeur}'/></span>`,
    );
    $("#color").change((e) => {
      let color = e.currentTarget.value;
      $("#inputCouleur").val(color.substring(1));
      monProfil.parametre["couleurChat"].valeur = color;
      monProfil.parametre["couleurChat"].sauvegarde();
    });
  }
  /**
   * Ajoute les emoticones de base pour les non compte+.
   *
   * @private
   * @method emoticone
   */
}

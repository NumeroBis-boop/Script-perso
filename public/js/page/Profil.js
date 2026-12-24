// @ts-check
/*
 * Profil.js
 * Hraesvelg
 **********************************************************************/

/**
 * Classe de fonction pour la page /Membre.php?Pseudo=?.
 *
 * @class PageProfil
 * @constructor
 */
class PageProfil {
  /**
   *
   */
  constructor(boiteRadar) {
    /**
     * Creation du modele profil
     */
    this._profil = null;
    /**
     * Acces à la boite radar
     */
    this._boiteRadar = boiteRadar;
  }
  /**
   *
   */
  executer() {
    // Sélecteur scopé `center > h2` : la toast "Toolzzz mis à jour" utilise
    // aussi un <h2> (cf. jquery-toast `.jq-toast-heading`) qu'un `$("h2")` global
    // concaténerait avec le pseudo de la page et corromprait la clé de
    // surveillance dans `_joueurs`.
    this._profil = new Joueur({ pseudo: $("center > h2").text() });
    let coordonnees = Utils.coordonnees($(".boite_membre"));
    this._profil.x = coordonnees.x;
    this._profil.y = coordonnees.y;
    this._profil.mv = $(".boite_membre table:eq(0) tr:eq(0) td:eq(0)")
      .text()
      .includes("Joueur en vacances");
    // lien commerce absent (son propre profil, page inattendue) : id inconnu
    this._profil.id = (($("a[href^='commerce.php?ID=']").attr("href") || "").match(/\d+/) || [
      -1,
    ])[0];
    this._profil.terrain = numeral($(".tableau_score tr:eq(1) td:eq(1)").text()).value();
    // Fzzz : chasses partagées par ce joueur (forum de l'alliance) ; temps de
    // trajet des lignes « Retour le » et « Rapport »
    let soi = this._profil.estJoueurCourant(),
      // null sans coordonnées ou sans Vitesse d'attaque
      trajet = monProfil.getTempsParcours2(this._profil);
    PartageChasses.afficherProfil(
      this._profil.pseudo,
      this._profil.terrain,
      soi ? null : { secondes: trajet, depart: Horloge.clic() },
    );
    // si on consulte un profil différent du sien
    if (!this._profil.estJoueurCourant()) {
      // si on a pas de compte+ on affiche le temps de trajet
      if (!Utils.comptePlus && Utils.affichage("profilTrajet")) this.plus(trajet);
      // Affichage du retour dynamique
      if (Utils.affichage("profilRetour")) {
        let inconnu = `<td title='${Utils.echapper(monProfil.raisonSansTemps())}'>?</td>`;
        $(".boite_membre:first div:first table").append(
          trajet == null
            ? `<tr><td class='right'>Retour le :</td>${inconnu}</tr><tr><td class='right'>Rapport :</td>${inconnu}</tr>`
            : `<tr><td class='right'>Retour le :</td><td id='o_tempsRetour'>${Horloge.clic().add(trajet, "s").format("D MMM à HH[h]mm[m]ss[s]")}</td></tr><tr><td class='right'>Rapport :</td><td id='o_tempsRetourRapport'>${Utils.roundMinute(trajet, Horloge.clic()).format("D MMM à HH[h]mm")}</td></tr>`,
        );
        if (trajet != null) Utils.incrementTime(trajet, "o_tempsRetour", "o_tempsRetourRapport");
      }
    }

    // Ajout de l'option pour ajouter au radar + un lien vers AntLeaks (s4 seulement)
    // (https://antleaks.guics.st) avec le pseudo dans le chemin — outil community
    // pour consulter l'historique public d'un joueur Fourmizzz.
    if (!Utils.affichage("profilSurveiller")) return this;
    let antleaksUrl = `https://antleaks.guics.st/player/${encodeURIComponent(this._profil.pseudo)}`;
    $(".boite_membre:eq(1) table tr td:eq(0)").append(
      `${Utils.comptePlus ? "<br/>" : ""}- <span id='o_surveiller' class='cursor gras'>${this._boiteRadar.joueurs.hasOwnProperty(this._profil.pseudo) ? "Supprimer la surveillance" : "Surveiller ce joueur"}</span>${Utils.antleaksDisponible ? `<br/>- <a class='gras' href='${antleaksUrl}' target='_blank' rel='noopener'>Voir sur AntLeaks</a>` : ""}`,
    );

    $("#o_surveiller").click((e) => {
      if (!this._boiteRadar.joueurs.hasOwnProperty(this._profil.pseudo)) {
        $(e.currentTarget).text("Supprimer la surveillance");
        this._boiteRadar.ajouteJoueur(this._profil);
      } else {
        $(e.currentTarget).text("Surveiller ce joueur");
        this._boiteRadar.supprimeJoueur(this._profil);
      }
      this._boiteRadar.sauvegarder().actualiser();
    });
    return this;
  }
  /**
   *
   */
  plus(trajet = monProfil.getTempsParcours2(this._profil)) {
    // Affichage du temps de trajet
    $(".boite_membre:first div:first table").append(
      trajet == null
        ? `<tr><td style='text-align:right'>Temps de trajet :</td><td title='${Utils.echapper(monProfil.raisonSansTemps())}'>?</td></tr>`
        : `<tr><td style='text-align:right'>Temps de trajet :</td><td>${Utils.intToTime(trajet)}</td></tr>`,
    );
    return this;
  }
}

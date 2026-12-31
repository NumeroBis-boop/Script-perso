/*
 * CommerceFzzz.js
 * NumeroBis-boop
 **********************************************************************/

// pseudos suivis dans le bloc « Récapitulatif », dans l'ordre d'ajout
const CLE_CONVOIS_MEMBRES = "fzzz_convoisMembres";
// membres de l'alliance lus au dernier clic sur « + Ajouter tous les membres » : {alliance, membres}
const CLE_MEMBRES_ALLIANCE_CONVOIS = "fzzz_convoisMembresAlliance";
// tri du « Récapitulatif » choisi par le joueur, gardé jusqu'à ce qu'il le
// change (demande du mainteneur) ; sans tri choisi : ordre d'ajout
const CLE_TRI_CONVOIS = "fzzz_triConvoisMembres";
const OUAF_PANNE =
  "Le site de suivi des convois ne répond pas : « Convoi à faire » et « 📤 Envoyer au suivi » sont indisponibles pour l'instant. Réessaie plus tard.";
// le jeu produit 48 récoltes par jour (production du jour = récolte × 48)
const RECOLTE_PERIODE = 30 * 60000;
// B (règle du mainteneur) : les ouvrières d'un convoi ne comptent que s'il
// rentre au moins une minute avant la récolte
const RECOLTE_AVANCE_RETOUR = 60000;
// convoi encore parti à la lecture de la page Ressources : son compte à rebours
// (à la seconde près) finit au moins 2 s après
const RECOLTE_MARGE_RETOUR = 2000;
// minute « Retour le » du jeu passée depuis 90 s : convoi revenu, quel que soit
// le compte à rebours affiché (figé si la page a été mise en pause)
const RECOLTE_RETOUR_PASSE = 90000;
// temps laissé au joueur pour lancer le convoi rempli, au plus : le calcul vaut
// pour un lancement immédiat, jusqu'à ce qu'une récolte de plus le trouve
// dehors (option A du mainteneur, 08/12/2026 : un joueur, convoi lancé 5 s
// après le clic, 100 000 ouvrières gardées pour une récolte où il était rentré)
const RECOLTE_DELAI_ENVOI = 5 * 60000;
// heure limite à moins de ce temps du calcul : calcul prudent (lancement au bout
// de RECOLTE_DELAI_ENVOI), une confirmation étant sinon presque sûre
const RECOLTE_DELAI_ENVOI_MIN = 60000;
// le jeu date le convoi à la réception du formulaire, après son envoi
const RECOLTE_MARGE_ENVOI = 2000;
// option « Convoi avant la récolte » sans affectation automatique (Compte+ sur
// Nourriture ou Matériaux) : les ouvrières revenues restent sans travail
const SANS_AFFECTATION_RECOLTE =
  "Sans l'affectation automatique des ouvrières (Compte+ réglé sur Nourriture ou Matériaux, page Ressources), celles qui reviennent de convoi ne sont pas remises sur ton TdC d'elles-mêmes : remplissage habituel.";
const RECOLTES_EXAMINEES_MAX = 48 * 14;
// début du chargement de la page sur l'horloge du PC, pris au chargement du
// script : performance.timeOrigin peut être trop tôt, de la durée cumulée des
// veilles du téléphone probablement (un joueur, Firefox Android, 09/12/2026 :
// 70 min, un convoi rentrant 3 min plus tard compté comme déjà revenu), et
// performance.now() peut ne pas compter une veille survenue après
const DEBUT_PAGE_PC = Date.now() - performance.now();
// pages Ressources et Armée relues au plus une fois par minute (clics successifs) ;
// l'encart Compte+ de la page n'est cru que pendant cette minute après son ouverture
const RECOLTE_VALIDITE_LECTURE = 60000;
// attaques lues seulement si l'une peut arriver avant le retour du convoi, compté
// avec cette marge pour la durée des lectures elles-mêmes
const RECOLTE_MARGE_LECTURE = 10 * 60000;
// « Lancer le convoi » bloqué pendant le calcul (signalements d'un joueur,
// 07/12/2026 : convois lancés avec le remplissage habituel, flood pas compté) ;
// au plus ce temps, le calcul continuant derrière
const MS_CALCUL_CONVOI_MAX = 15000;
const LIBELLE_CALCUL_CONVOI = "Calcul en cours…";
// convoi en cours du joueur : quantités de nourriture et de matériaux
const LIGNE_CONVOI_ENVOYE = /Vous allez livrer\s+([\d\s  ]+)\D+?et\s+([\d\s  ]+)\D+?à\s/i;
// convoi enregistré sur le site de suivi : le Récapitulatif relit « Mes convois »
const EVENEMENT_CONVOI_ENREGISTRE = "o_convoiEnregistre";
// Récapitulatif : info-bulle d'un destinataire qui ne veut pas de convois
const TITRE_SANS_RECEPTION =
  "Ne veut pas de convois : case « Je ne souhaite pas recevoir de convois » cochée sur le site de suivi";

/**
 * Ajouts Fzzz à la page /commerce.php : lecture des convois en cours, et
 * devant chacun son état sur le site de suivi de l'alliance. Rien n'est envoyé
 * au jeu. `texte` et `copier` servent aussi aux autres pages.
 *
 * @class CommerceFzzz
 */
class CommerceFzzz {
  /**
   * Lignes des convois en cours : les <strong> qui suivent le titre
   * « Convois en cours: » et commencent par « - », ou déjà rangés en deux
   * colonnes (CommerceFzzz.colonnes).
   *
   * @static
   * @method lignes
   * @param {jQuery} [$racine] page Convois ouverte (par défaut) ou lue
   */
  static lignes($racine = $(document)) {
    let $titre = $racine
      .find("#centre > h3")
      .filter((i, e) => $(e).text().includes("Convois en cours"));
    if (!$titre.length) return $();
    let $section = $titre.first().nextUntil("h3");
    return $section
      .filter("strong")
      .filter((i, e) => /^\s*-/.test($(e).text()) && $(e).text().includes("dans"))
      .add($section.filter(".o_convois").find(".o_convoiTexte > strong:first-child"));
  }
  /**
   * Quantités (nourriture + matériaux) des convois en cours du joueur, sur la
   * page Convois ouverte ou lue.
   *
   * @static
   * @method montantsEnvoyes
   * @param {jQuery} [$racine] page Convois
   * @return {Array<Number>}
   */
  static montantsEnvoyes($racine = $(document)) {
    let nombre = (t) => parseInt(String(t).replace(/\D/g, "")) || 0;
    return CommerceFzzz.lignes($racine)
      .get()
      .map((elt) => CommerceFzzz.texte(elt).match(LIGNE_CONVOI_ENVOYE))
      .filter(Boolean)
      .map((m) => nombre(m[1]) + nombre(m[2]));
  }
  /**
   * Convois en cours en deux colonnes : le « - » du jeu et l'état de suivi à
   * gauche, le reste de la ligne à droite, replié sous « Vous allez… » ; ainsi
   * « Annuler » ne se trouve jamais sous ou sur un bouton d'envoi (demande du
   * mainteneur). Rend la case d'état de chaque ligne.
   *
   * @static
   * @method colonnes
   * @param {Array<Element>} lignes <strong> des convois (CommerceFzzz.lignes)
   * @return {Map<Element, any>}
   */
  static colonnes(lignes) {
    let cases = new Map(),
      $convois = $("<div class='o_convois'></div>");
    lignes.forEach((elt) => {
      let noeud = elt.firstChild,
        tiret = noeud instanceof Text ? noeud.data.match(/^\s*-\s*/) : null;
      // sans « - » en tête : ligne d'un autre format, ou déjà rangée
      if (!tiret) return;
      // une ligne du jeu : le <strong>, puis « - Retour… - Annuler » jusqu'au <br>
      let suite = [],
        n = elt.nextSibling;
      for (
        ;
        n &&
        n.nodeName != "BR" &&
        (n instanceof Text || /^(A|SMALL|EM|I|B|SPAN|IMG|FONT)$/.test(n.nodeName));
        n = n.nextSibling
      )
        suite.push(n);
      if (!$convois.parent().length) $convois.insertBefore(elt);
      noeud.splitText(tiret[0].length);
      let $etat = $("<span class='o_convoiEtat'></span>").append(noeud);
      $("<span class='o_convoi'></span>")
        .append($etat, $("<span class='o_convoiTexte'></span>").append(elt, suite))
        .appendTo($convois);
      if (n && n.nodeName == "BR") n.remove();
      cases.set(elt, $etat);
    });
    return cases;
  }
  /**
   * Cadre « Organiser un convoi » du jeu : le tableau du formulaire, ou son
   * ancêtre encadré s'il en a un.
   *
   * @static
   * @method cadreConvoi
   */
  static cadreConvoi() {
    let $t = $("#centre form table").first();
    if (!$t.length) return null;
    let cadre = $t[0];
    $t.parentsUntil("#centre").each((i, e) => {
      let st = getComputedStyle(e);
      if (st.borderTopStyle != "none" && parseFloat(st.borderTopWidth) > 0) cadre = e;
    });
    return cadre;
  }
  /**
   * Même largeur et même bord gauche que le cadre « Organiser un convoi ».
   *
   * @static
   * @method calerSurCadreConvoi
   */
  static calerSurCadreConvoi($bloc) {
    let cadre = CommerceFzzz.cadreConvoi(),
      parent = $bloc.parent()[0];
    if (!cadre || !parent) return;
    let r = cadre.getBoundingClientRect(),
      rp = parent.getBoundingClientRect(),
      gauche = r.left - rp.left - parseFloat(getComputedStyle(parent).paddingLeft || "0");
    if (!r.width) return;
    $bloc.css({ width: `${r.width}px`, marginLeft: `${Math.max(0, gauche)}px`, marginRight: "0" });
  }
  /**
   * Suivi des convois de l'alliance sur la page Convois : rien sans site de
   * suivi dans ses réglages ; le site accepté par le joueur, l'état de chaque
   * convoi et le Récapitulatif ; sinon la demande d'accord.
   *
   * @static
   * @method suivi
   * @return {Promise<void>|undefined}
   */
  static suivi() {
    let lancer = () => {
      let site = OuafSuivi.site();
      if (!site) return;
      return OuafSuivi.siteAccepte().then((ok) => {
        if (!ok) return CommerceFzzz.proposerSite(site);
        CommerceFzzz.suiviOuaf();
        CommerceFzzz.membresSuivis();
        VerifConvois.installer();
      });
    };
    // jamais lus dans ce navigateur : les réglages sont lus d'abord
    return ReglagesAlliance.garde() ? lancer() : ReglagesAlliance.charger().then(lancer, () => {});
  }
  /**
   * Site de suivi des réglages pas encore accepté : rien n'y part (ni convoi
   * ni mot de passe) avant l'accord du joueur, le forum pouvant être modifié
   * par un autre membre.
   *
   * @static
   * @method proposerSite
   * @param {{url: String, origine: String, hote: String}} site
   */
  static proposerSite(site) {
    if ($("#centre .o_convoisSite").length) return;
    let $titre = $("#centre > h3")
      .filter((i, e) => $(e).text().includes("Convois en cours"))
      .first();
    if (!$titre.length) return;
    $(
      `<p class='o_convoisSite'>Suivi des convois de l'alliance : ses réglages donnent le site <b>${Utils.echapper(site.hote)}</b>. Tes convois et le mot de passe du site n'y partent qu'avec ton accord. <button type='button' class='o_button f_info'>Accepter ce site</button></p>`,
    )
      .insertAfter($titre)
      .find("button")
      .on("click", (e) => {
        $(e.currentTarget).prop("disabled", true);
        OuafSuivi.accepterSite().then(() => {
          $("#centre .o_convoisSite").remove();
          CommerceFzzz.suiviOuaf();
          CommerceFzzz.membresSuivis();
          VerifConvois.installer();
        });
      });
  }
  /**
   * Devant chaque convoi envoyé, son état d'après le sujet « Convois » du forum
   * de l'alliance, seule référence : « ✅ Enregistré » s'il y est noté, sinon
   * un bouton « 📤 Envoyer au suivi », qui le transmet au site de suivi puis le
   * note dans le sujet. Transmis mais pas noté (écriture du forum en échec) :
   * bouton « 📝 Noter dans le forum », qui ne renvoie rien au site. Le mot de
   * passe du site se renseigne seulement dans Préférences → Convois. L'état va
   * dans une colonne à part (CommerceFzzz.colonnes).
   *
   * @static
   * @method suiviOuaf
   */
  static suiviOuaf() {
    if (!OuafSuivi.site() || !Utils.affichage("convoisSuiviLignes") || $(".o_ouafLigne").length)
      return;
    let convois = OuafSuivi.convoisJeu();
    CommerceFzzz.reporterAnnulations(convois);
    if (!convois.length) return;
    let cases = Utils.affichage("convoisColonnes")
        ? CommerceFzzz.colonnes(CommerceFzzz.lignes().get())
        : new Map(),
      toast = (texte, type = TOAST_INFO) => $.toast({ ...type, text: texte, hideAfter: 8000 }),
      // convoi noté dans le forum → sa ligne (sa répartition sert à une annulation)
      notees = new Map(),
      // clic sur « Annuler » du jeu, pour un convoi transmis : retenu, puis retiré
      // du suivi au chargement suivant s'il n'est plus en cours
      surveillerAnnulation = (c) => {
        let lien = OuafSuivi.lienAnnuler(c.elt);
        if (!lien || $(lien).data("o_annulation")) return;
        $(lien)
          .data("o_annulation", true)
          .on("click", () => {
            let note = notees.get(c),
              source = note || c;
            if (!note && c.prevu == null) return;
            OuafSuivi.enregistrerAnnulations(
              OuafSuivi.annulations()
                .filter((x) => x.id != c.id)
                .concat([
                  {
                    id: c.id,
                    vers: c.vers,
                    montant: c.montant,
                    arrivee: c.arrivee,
                    ...(source.prevu != null
                      ? { prevu: source.prevu, avance: source.avance || 0 }
                      : {}),
                    dansForum: !!note,
                    siteFait: false,
                    quand: Horloge.maintenant(),
                  },
                ]),
            );
          });
      },
      titres = {
        verif: "Lecture du forum de l'alliance…",
        envoi: "Envoi au site de suivi…",
        non: "Pas encore noté dans le forum de l'alliance",
        introuvable: "Destinataire introuvable sur le site de suivi",
        erreur: "Le dernier envoi a échoué",
        forum: "Transmis au site de suivi, pas encore noté dans le forum : ne le renvoie pas",
        note: "Écriture dans le forum…",
      },
      // état affiché devant un convoi : noté dans le forum, bouton d'envoi, ou
      // bouton de note dans le forum (transmis au site, pas encore noté)
      etatLigne = (c, statut, detail = "") => {
        let $case = cases.get(c.elt),
          $l = ($case || $(c.elt)).find(".o_ouafLigne");
        if (!$l.length) {
          $l = $(
            `<span class='o_ouafLigne'><span class='o_ouafOui'>✅ Enregistré</span><button type='button' class='o_ouafEnvoyer'>📤 Envoyer au suivi</button><button type='button' class='o_ouafNoter'>📝 Noter dans le forum</button></span>`,
          );
          // après le « - » du jeu : dans la colonne des états, sinon dans la ligne
          let noeud = c.elt.firstChild,
            tiret = noeud instanceof Text ? noeud.data.match(/^\s*-\s*/) : null;
          if ($case) $case.append($l);
          else if (tiret) $l.insertBefore(noeud.splitText(tiret[0].length));
          else $(c.elt).prepend($l);
          $l.find(".o_ouafEnvoyer").on("click", (e) => {
            e.preventDefault();
            envoyer(c);
          });
          $l.find(".o_ouafNoter").on("click", (e) => {
            e.preventDefault();
            noter(c);
          });
        }
        let titre = [titres[statut], detail].filter(Boolean).join(" : "),
          aNoter = statut == "forum" || statut == "note";
        $l.find(".o_ouafOui")
          .toggle(statut == "transmis")
          .attr("title", statut == "transmis" ? detail || "Noté dans le forum de l'alliance" : "");
        $l.find(".o_ouafEnvoyer")
          .text(
            statut == "verif"
              ? "⏳ Vérification…"
              : statut == "envoi"
                ? "⏳ Envoi au suivi…"
                : "📤 Envoyer au suivi",
          )
          .toggle(statut != "transmis" && !aNoter)
          .prop("disabled", statut == "verif" || statut == "envoi")
          .attr("title", titre);
        $l.find(".o_ouafNoter")
          .text(statut == "note" ? "⏳ Note dans le forum…" : "📝 Noter dans le forum")
          .toggle(aNoter)
          .prop("disabled", statut == "note")
          .attr("title", titre);
      },
      echec = (e) => {
        if (e.name == "permission") {
          toast(
            `${NOM_EXTENSION} n'a pas encore accès à ${Utils.echapper((OuafSuivi.site() || { hote: "ce site" }).hote)}. <button type='button' id='o_ouafAcces' class='o_button f_info'>Autoriser l'accès</button> puis relance l'envoi.`,
            TOAST_WARNING,
          );
          $(document)
            .off("click.ouafAcces")
            .on("click.ouafAcces", "#o_ouafAcces", () => OuafSuivi.demanderAcces());
        } else if (e.name == "code") CommerceFzzz.ouvrirParametresOuaf();
        else if (e.name == "site") toast(Utils.echapper(e.message), TOAST_WARNING);
        else if (e.name == "session")
          toast(`${Utils.echapper(e.message)}. Rien n'a été envoyé.`, TOAST_WARNING);
        else if (e.name == "reseau") {
          let site = OuafSuivi.site() || { url: "", hote: "" };
          CommerceFzzz.signalerSuiviOuaf(OUAF_PANNE);
          toast(
            `Le site de suivi des convois ne répond pas : rien n'a été envoyé, réessaie plus tard. Si <a href='${Utils.echapper(site.url)}' target='_blank' rel='noopener'>${Utils.echapper(site.hote)}</a> s'ouvre normalement dans un onglet, c'est ton navigateur qui le bloque${/^http:/i.test(site.url) ? " (Firefox, mode « HTTPS uniquement » : choisis « Continuer vers le site HTTP »)" : ""}.`,
            TOAST_ERROR,
          );
        } else
          toast(
            "Le site de suivi n'a pas pu être joint : " + Utils.echapper(e.message),
            TOAST_ERROR,
          );
      },
      // la note dans le sujet du forum fait « ✅ Enregistré »
      noter = (c, detail = "") => {
        etatLigne(c, "note");
        ConvoisForum.noter([c]).then(
          () => {
            notees.set(c, { id: c.id || 0, prevu: c.prevu, avance: c.avance });
            surveillerAnnulation(c);
            etatLigne(
              c,
              "transmis",
              ["Noté dans le forum de l'alliance", detail].filter(Boolean).join(" : "),
            );
          },
          (e) => {
            let raison =
              e.message == "absente"
                ? "section « " + FORUM_SECTIONS_CHASSES[0] + " » inexistante ou cachée à ton grade"
                : Utils.echapper(e.message);
            etatLigne(c, "forum", raison);
            surveillerAnnulation(c);
            toast(
              `Convoi noté sur le site de suivi, mais pas dans le forum de l'alliance (${raison}). Clique « 📝 Noter dans le forum » : sinon il s'affichera de nouveau « 📤 Envoyer au suivi », et le renvoyer le compterait deux fois sur le site.`,
              TOAST_WARNING,
            );
          },
        );
      },
      envoyer = (c) => {
        etatLigne(c, "envoi");
        OuafSuivi.envoyer([c], (x, statut, detail) => {
          if (statut == "envoye") {
            $("#centre .o_convoisOuafPanne").remove();
            noter(x, detail);
            // « Convoi à faire » du Récapitulatif, relu sur le site
            $(document).trigger(EVENEMENT_CONVOI_ENREGISTRE);
          } else etatLigne(x, statut, detail);
        }).then(
          (b) => {
            if (b.introuvables)
              toast(
                `${Utils.echapper(c.vers)} est introuvable dans « Vers joueur » sur le site de suivi : rien n'a été noté.`,
                TOAST_WARNING,
              );
            else if (b.erreurs) toast("L'envoi au site de suivi a échoué.", TOAST_ERROR);
          },
          (e) => {
            etatLigne(c, "non");
            echec(e);
          },
        );
      };
    convois.forEach((c) => etatLigne(c, "verif"));
    // état lu dans le sujet « Convois » du forum seulement, jamais sur le site de suivi
    ConvoisForum.notes().then(
      (notes) => {
        ConvoisForum.trouves(convois, notes).forEach((note, c) => notees.set(c, note));
        convois.forEach((c) => {
          etatLigne(c, notees.has(c) ? "transmis" : "non");
          if (notees.has(c)) surveillerAnnulation(c);
        });
      },
      (e) => {
        let raison =
          e.message == "absente"
            ? "section « " + FORUM_SECTIONS_CHASSES[0] + " » inexistante ou cachée à ton grade"
            : Utils.echapper(e.message);
        convois.forEach((c) => etatLigne(c, "non", "forum illisible, état inconnu"));
        toast(
          `Le forum de l'alliance n'a pas pu être lu (${raison}) : l'état des convois est inconnu. N'envoie pas au suivi un convoi déjà noté.`,
          TOAST_WARNING,
        );
      },
    );
  }
  /**
   * Convois transmis dont le joueur a cliqué « Annuler » : au chargement
   * suivant, celui qui n'est plus en cours avant son arrivée est retiré du site
   * de suivi (sa part seulement, d'après la répartition notée à l'envoi), puis
   * sa ligne du forum, une seule : un convoi identique resté en cours n'est
   * pas touché. En échec, nouvel essai au chargement suivant.
   *
   * @static
   * @method reporterAnnulations
   * @param {Array} convois convois en cours (voir OuafSuivi.convoisJeu)
   * @return {Promise}
   */
  static reporterAnnulations(convois) {
    let maintenant = Horloge.maintenant(),
      toast = (texte, type) => $.toast({ ...type, text: texte, hideAfter: 12000 }),
      changer = (a, champs) =>
        OuafSuivi.enregistrerAnnulations(
          OuafSuivi.annulations()
            .map((x) => (x.id == a.id ? (champs ? { ...x, ...champs } : null) : x))
            .filter(Boolean),
        ),
      montant = (n) => numeral(n).format();
    return OuafSuivi.annulations().reduce(
      (suite, a) =>
        suite.then(() => {
          // toujours en cours (annulation refusée ou abandonnée), ou arrivé
          if (convois.some((c) => c.id == a.id) || a.arrivee <= maintenant + OUAF_ECART_ARRIVEE)
            return changer(a);
          let convoi = `Convoi annulé vers ${Utils.echapper(a.vers)} (${montant(a.montant)})`;
          if (maintenant - a.quand > OUAF_DUREE_ANNULATION) {
            changer(a);
            return toast(
              `${convoi} : annulation non reportée à temps, retire-le à la main du site de suivi et du forum.`,
              TOAST_WARNING,
            );
          }
          let progres = (champs) => changer(a, champs),
            site =
              a.siteFait || a.prevu == null ? Promise.resolve(null) : OuafSuivi.retirer(a, progres);
          return site
            .then((bilan) => {
              if (bilan) changer(a, { siteFait: true });
              return (a.dansForum ? ConvoisForum.retirer(a, progres) : Promise.resolve(false)).then(
                () => bilan,
              );
            })
            .then(
              (bilan) => {
                changer(a);
                let parts = bilan
                  ? [
                      bilan.prevu && `${montant(bilan.prevu)} du convoi prévu`,
                      bilan.avance && `${montant(bilan.avance)} d'avance`,
                    ].filter(Boolean)
                  : [];
                toast(
                  `${convoi} : ${[
                    a.prevu == null
                      ? null
                      : `retiré du site de suivi${parts.length ? " (" + parts.join(", ") + ")" : ""}`,
                    a.dansForum ? "retiré du forum" : null,
                  ]
                    .filter(Boolean)
                    .join(" et ")}.${
                    a.prevu == null
                      ? " Retire-le à la main du site de suivi : sa répartition n'était pas notée."
                      : bilan && bilan.manque.length
                        ? " À vérifier sur le site : " +
                          Utils.echapper(bilan.manque.join(", ")) +
                          "."
                        : ""
                  }`,
                  a.prevu == null || (bilan && bilan.manque.length) ? TOAST_WARNING : TOAST_SUCCESS,
                );
              },
              (e) =>
                toast(
                  `${convoi} : pas encore retiré du suivi (${Utils.echapper(e.message)}). Nouvel essai au prochain chargement de la page Convois.`,
                  TOAST_WARNING,
                ),
            );
        }),
      Promise.resolve(),
    );
  }
  /**
   * Problème du site de suivi écrit sur la page (une info-bulle ne se voit pas
   * sur téléphone) : dans le Récapitulatif, sinon sous « Convois en cours ».
   *
   * @static
   * @method signalerSuiviOuaf
   * @param {String} texte
   */
  static signalerSuiviOuaf(texte) {
    let $p = $("#centre .o_convoisOuafPanne");
    if (!$p.length) {
      $p = $("<p class='o_convoisOuafPanne'></p>");
      let $recap = $("#o_convoisMembres table.o_convoisMembres"),
        $titre = $("#centre > h3")
          .filter((i, e) => $(e).text().includes("Convois en cours"))
          .first();
      if ($recap.length) $p.insertBefore($recap);
      else if ($titre.length) $p.insertAfter($titre);
      else return;
    }
    $p.text("⚠ " + texte);
  }
  /**
   * Écrit le destinataire du convoi, sans donner le focus au champ ni
   * déclencher d'événement : la liste de suggestions ne s'ouvre pas.
   *
   * @static
   * @method remplirDestinataire
   * @param {String} pseudo
   */
  static remplirDestinataire(pseudo) {
    let $champ = $("#pseudo_convoi");
    if (!$champ.length) return;
    $champ.val(pseudo);
    if ($champ.autocomplete && $champ.autocomplete("instance")) $champ.autocomplete("close");
    if (document.activeElement === $champ[0]) $champ.trigger("blur");
  }
  /**
   * Quantité de matériaux à écrire, en chiffres seuls (le champ du jeu refuse
   * les espaces) : le montant dû, au plus le stock et au plus ce que peuvent
   * porter les ouvrières qui ne sont pas nécessaires au terrain.
   *
   * @static
   * @method montantMateriaux
   * @param {Number} du montant restant à livrer
   * @param {Number} stock matériaux en stock (NaN si inconnu)
   * @param {Number} [portable] ressources transportables en plus de la nourriture déjà saisie (NaN si inconnu)
   * @return {String}
   */
  static montantMateriaux(du, stock, portable = NaN) {
    let n = Math.min(du, isNaN(stock) ? du : stock, isNaN(portable) ? du : portable);
    return String(Math.max(0, Math.floor(n)));
  }
  /**
   * Écrit les matériaux du convoi (nourriture inchangée) et les ouvrières
   * nécessaires. Les ouvrières qui exploitent le terrain (une par cm²)
   * restent à la fourmilière : seules les autres partent en convoi. Option
   * « convoisAvantRecolte » : le calcul est refait avec ce qui arrive avant
   * chaque récolte (remplirAvantRecolte), seulement avec le Compte+ : sans son
   * affectation automatique, les ouvrières qui reviennent ne sont pas remises
   * sur le TdC d'elles-mêmes.
   *
   * @static
   * @method remplirMateriaux
   * @param {Number} du montant restant à livrer
   * @param {Number|null} [trajet] temps de trajet vers le destinataire (s), null si inconnu
   * @param {Number|null} [placeLibre] place libre en stock du destinataire (site de suivi), null si inconnue
   * @return {Promise<void>|undefined} la lecture d'avant la récolte, quand l'option la fait
   */
  static remplirMateriaux(du, trajet = null, placeLibre = null) {
    if (!$("#input_nbMateriaux").length) return;
    // la place libre en stock du destinataire (site de suivi) plafonne ce qu'on
    // envoie : ne pas dépasser ce qu'il peut encore recevoir (mainteneur, 31/12/2026)
    let demande = du;
    if (placeLibre != null && placeLibre >= 0 && du > placeLibre) du = placeLibre;
    let total = Utils.ouvrieres,
      libres = total - Math.min(total, Utils.terrain || 0),
      avantRecolte = !!monProfil.parametre?.["convoisAvantRecolte"]?.valeur;
    // un nouveau clic remplace le remplissage dont l'heure de départ est surveillée
    CommerceFzzz._remplissage = null;
    let trace = (CommerceFzzz._trace = TraceRecolte.debut({
      montant: du,
      montantDemande: demande,
      placeLibre,
      trajet,
      option: avantRecolte,
      comptePlus: !!Utils.comptePlus,
      presentes: total,
      terrain: Utils.terrain,
      libres,
      stock: Utils.materiaux,
      parOuvriere: Utils.parOuvriere(),
    }));
    let ecrit = CommerceFzzz.ecrireConvoi(du, libres);
    TraceRecolte.noter(trace, "remplissage habituel écrit", {
      materiaux: ecrit.mat,
      ouvrieres: ecrit.ouvrieres,
      reduit: ecrit.reduit,
    });
    CommerceFzzz.suivreLancement();
    // sans Compte+, l'option (cochée par défaut) ne compte pas : rien au journal,
    // le journal détaillé seul le dit
    if (!avantRecolte || !Utils.comptePlus) {
      TraceRecolte.terminer(trace, "pas de calcul", {
        raison: avantRecolte ? "sans Compte+" : "option « Convoi avant la récolte » décochée",
      });
      return void CommerceFzzz.avisCapacite(ecrit);
    }
    return CommerceFzzz.remplirAvantRecolte(du, libres, ecrit, trajet, trace);
  }
  /**
   * Matériaux et ouvrières du convoi pour `libres` ouvrières disponibles.
   *
   * @static
   * @method ecrireConvoi
   * @param {Number} du montant restant à livrer
   * @param {Number} libres ouvrières qui peuvent partir
   * @return {{mat: String, ouvrieres: Number, reduit: String|null, capacite: Boolean}} reduit : texte
   *   de la réduction des matériaux ; capacite : réduits faute d'ouvrières, pas de stock
   */
  static ecrireConvoi(du, libres) {
    let parOuvriere = Utils.parOuvriere(),
      nou = Math.floor(parseFloat($("#nbNourriture").val())) || 0,
      mat = CommerceFzzz.montantMateriaux(du, Utils.materiaux, libres * parOuvriere - nou),
      ouvrieres = Math.ceil((parseInt(mat) + nou) / parOuvriere);
    $("#input_nbMateriaux").val(mat);
    $("#nbMateriaux").val(mat);
    $("#input_nbOuvriere").val(String(ouvrieres));
    $("#nbOuvriere").val(ouvrieres);
    let reduit = parseInt(mat) < Math.floor(du),
      stock = parseInt(mat) >= Utils.materiaux;
    return {
      mat,
      ouvrieres,
      reduit: reduit
        ? `Matériaux réduits à ${numeral(mat).format()} sur ${numeral(du).format()} : ${
            stock
              ? "stock"
              : libres >= Utils.ouvrieres
                ? "pas assez d'ouvrières"
                : "ouvrières à garder pour exploiter le terrain"
          }.`
        : null,
      capacite: reduit && !stock,
    };
  }
  /**
   * Seule notification du remplissage d'un convoi (demande du mainteneur,
   * 21/11/2026) : le montant réduit faute d'ouvrières pour le porter.
   *
   * @static
   * @method avisCapacite
   * @param {{reduit: String|null, capacite: Boolean}} ecrit ecrireConvoi
   */
  static avisCapacite(ecrit) {
    if (ecrit.capacite) $.toast({ ...TOAST_INFO, text: ecrit.reduit });
  }
  /**
   * Remplissage refait selon la formule du mainteneur (idée d'un joueur) :
   * ouvrières disponibles = A + B − E − F à chaque récolte avant le retour du
   * convoi envoyé (libresAvantRecolte, calculAvantRecolte), pages Ressources et
   * Armée lues au clic. Les champs ne sont réécrits que
   * s'ils gardent les valeurs écrites au clic (le joueur a pu les changer
   * entre-temps) ; sans lecture possible, le remplissage habituel reste.
   * « Lancer le convoi » est bloqué jusqu'au résultat (bloquerLancement) : la
   * note du journal donne la durée du calcul et ses requêtes au jeu.
   *
   * @static
   * @method remplirAvantRecolte
   * @param {Number} du montant restant à livrer
   * @param {Number} habituelles ouvrières libres du remplissage habituel
   * @param {Object} ecrit ce que ecrireConvoi a écrit au clic
   * @param {Number|null} [trajet] temps de trajet vers le destinataire (s)
   * @param {any} [trace] journal détaillé du clic (TraceRecolte)
   */
  static remplirAvantRecolte(du, habituelles, ecrit, trajet = null, trace = null) {
    let jeton = (CommerceFzzz._jetonRecolte = (CommerceFzzz._jetonRecolte || 0) + 1),
      intacts = () =>
        $("#input_nbMateriaux").val() == ecrit.mat &&
        String($("#input_nbOuvriere").val()) == String(ecrit.ouvrieres),
      debut = performance.now(),
      requetes = typeof COMPTE_REQUETES == "undefined" ? 0 : COMPTE_REQUETES.nombre,
      // dernier instant où une arrivée peut compter : retour du convoi lancé au
      // plus tard (RECOLTE_DELAI_ENVOI), plus la marge des lectures
      limite =
        trajet != null
          ? Horloge.maintenant() +
            RECOLTE_DELAI_ENVOI +
            trajet * 1000 +
            RECOLTE_AVANCE_RETOUR +
            RECOLTE_MARGE_LECTURE
          : Infinity;
    CommerceFzzz._traceCalcul = { jeton, trace };
    TraceRecolte.noter(trace, "calcul lancé", {
      calcul: jeton,
      attaquesComptéesJusqua:
        limite == Infinity ? "toutes (trajet inconnu)" : moment(limite).format("HH:mm:ss"),
    });
    CommerceFzzz.bloquerLancement(jeton);
    return CommerceFzzz.lireRecolte(limite, trace)
      .then((lu) => {
        if (jeton != CommerceFzzz._jetonRecolte)
          return void TraceRecolte.terminer(trace, "résultat ignoré : clic plus récent");
        if (!lu.automatique) {
          TraceRecolte.terminer(
            trace,
            "pas d'affectation automatique (Compte+, page Ressources) : remplissage habituel",
          );
          Journal.info("Convois", "remplissage avant la récolte", {
            message: SANS_AFFECTATION_RECOLTE,
          });
          if (intacts()) CommerceFzzz.avisCapacite(ecrit);
          return;
        }
        let maintenant = Horloge.maintenant(),
          { calcul, envoi, immediat } = CommerceFzzz.calculAvantRecolte(
            {
              presentes: lu.presentes,
              terrain: lu.terrain,
              recolte: lu.recolte,
              maintenant,
              retours: CommerceFzzz.retoursConvois(lu.instant, Utils.parOuvriere()),
              chasses: lu.chasses,
              attaques: lu.attaques,
            },
            trajet,
          ),
          garde = !intacts(),
          refait = garde ? ecrit : CommerceFzzz.ecrireConvoi(du, calcul.libres);
        TraceRecolte.terminer(
          trace,
          garde ? "résultat, champs changés entre-temps : gardés" : "résultat écrit",
          {
            libres: calcul.libres,
            habituelles,
            recolte: calcul.recolte == null ? null : moment(calcul.recolte).format("HH:mm:ss"),
            revenues: calcul.revenues,
            chasses: calcul.gagne,
            attaques: calcul.attaques,
            materiaux: refait.mat,
            ouvrieres: refait.ouvrieres,
            lancerAvant: envoi == null ? null : moment(envoi).format("HH:mm:ss"),
            calculePour:
              envoi == null ? null : immediat ? "lancement immédiat" : "lancement dans 5 min",
          },
        );
        Journal.info("Convois", "remplissage avant la récolte", {
          message: CommerceFzzz.messageRecolte(calcul, habituelles, {
            reduit: refait.reduit,
            armee: lu.armee,
            inconnues: lu.attaquesInconnues,
            envoi,
            garde,
          }),
          recolte: calcul.recolte == null ? null : moment(calcul.recolte).format("HH:mm:ss"),
          libres: calcul.libres,
          habituelles,
          presentes: lu.presentes,
          terrain: lu.terrain,
          revenues: calcul.revenues,
          chasses: calcul.gagne,
          attaques: calcul.attaques,
          attaquesInconnues: lu.attaquesInconnues,
          armee: lu.armee,
          ...(lu.attaquesApres ? { attaquesApres: lu.attaquesApres } : {}),
          trajet,
          champsGardes: garde,
          duree: Math.round((performance.now() - debut) / 100) / 10,
          requetes: (typeof COMPTE_REQUETES == "undefined" ? 0 : COMPTE_REQUETES.nombre) - requetes,
        });
        if (!garde) {
          if (envoi != null)
            CommerceFzzz._remplissage = {
              mat: String(refait.mat),
              ouvrieres: String(refait.ouvrieres),
              calcul: maintenant,
              envoi,
            };
          CommerceFzzz.avisCapacite(refait);
        }
      })
      .catch((err) => {
        if (jeton != CommerceFzzz._jetonRecolte)
          return void TraceRecolte.terminer(trace, "échec ignoré : clic plus récent");
        TraceRecolte.terminer(trace, "échec : remplissage habituel", err && err.message);
        Journal.erreur(
          "Convois",
          "remplissage avant la récolte : remplissage habituel",
          err && err.message,
        );
        CommerceFzzz.avisCapacite(ecrit);
      })
      .then(() => CommerceFzzz.debloquerLancement(jeton, "fin du calcul"));
  }
  /**
   * Bouton « Lancer le convoi » du jeu, dans le formulaire que remplit le
   * Récapitulatif.
   *
   * @static
   * @method boutonLancer
   * @return {JQuery}
   */
  static boutonLancer() {
    return $("#input_nbMateriaux").closest("form").find("input[name='convoi']");
  }
  /**
   * Pendant le calcul d'avant la récolte, les champs gardent le remplissage
   * habituel : « Lancer le convoi » est bloqué pour qu'il ne parte pas avant
   * le résultat. Rien n'est cliqué ni envoyé (règles du s5) ; au plus
   * MS_CALCUL_CONVOI_MAX, le calcul pouvant encore réécrire les champs après.
   *
   * @static
   * @method bloquerLancement
   * @param {Number} jeton calcul en cours
   */
  static bloquerLancement(jeton) {
    let $b = CommerceFzzz.boutonLancer();
    TraceRecolte.noter(
      CommerceFzzz._traceDe(jeton),
      $b.length ? "« Lancer le convoi » bloqué" : "« Lancer le convoi » introuvable : pas bloqué",
    );
    if (!$b.length) return;
    if (!$b.is("[data-o-libelle]"))
      $b.attr({
        "data-o-libelle": String($b.val()),
        "data-o-desactive": $b.prop("disabled") ? "1" : "0",
      });
    $b.prop("disabled", true).val(LIBELLE_CALCUL_CONVOI);
    CommerceFzzz.surveillerLancement();
    setTimeout(
      () => CommerceFzzz.debloquerLancement(jeton, "délai de 15 s dépassé, calcul pas fini"),
      MS_CALCUL_CONVOI_MAX,
    );
  }
  /**
   * @private
   * @static
   * @param {Number} jeton
   * @return {any} trace du calcul `jeton` (TraceRecolte), null sinon
   */
  static _traceDe(jeton) {
    let c = CommerceFzzz._traceCalcul;
    return c && c.jeton == jeton ? c.trace : null;
  }
  /**
   * Fin du calcul `jeton` (résultat, échec ou délai) : le bouton revient tel
   * que le jeu l'avait mis, sauf si un clic plus récent calcule encore.
   *
   * @static
   * @method debloquerLancement
   * @param {Number} jeton
   * @param {String} [raison] pour le journal détaillé
   */
  static debloquerLancement(jeton, raison = "") {
    let $b = CommerceFzzz.boutonLancer();
    if (jeton != CommerceFzzz._jetonRecolte || !$b.is("[data-o-libelle]")) return;
    TraceRecolte.noter(CommerceFzzz._traceDe(jeton), "« Lancer le convoi » rendu", raison || null);
    $b.val(String($b.attr("data-o-libelle")))
      .prop("disabled", $b.attr("data-o-desactive") == "1")
      .removeAttr("data-o-libelle data-o-desactive");
  }
  /**
   * Au lancement du convoi : rien pendant le calcul, et une confirmation quand
   * les champs gardent un remplissage calculé pour un départ déjà passé (page
   * restée ouverte) : son retour, et donc les récoltes qu'il couvre, ont changé.
   *
   * @static
   * @method surveillerLancement
   */
  static surveillerLancement() {
    $("#input_nbMateriaux")
      .closest("form")
      .off("submit.o_recolte")
      .on("submit.o_recolte", (e) => {
        if (CommerceFzzz.boutonLancer().is("[data-o-libelle]")) {
          TraceRecolte.noter(CommerceFzzz._trace, "lancement tenté pendant le calcul : refusé");
          return void e.preventDefault();
        }
        let r = CommerceFzzz._remplissage;
        if (
          r &&
          Horloge.maintenant() > r.envoi &&
          $("#input_nbMateriaux").val() == r.mat &&
          String($("#input_nbOuvriere").val()) == r.ouvrieres
        ) {
          let oui = confirm(CommerceFzzz.texteRemplissagePasse(r));
          TraceRecolte.noter(CommerceFzzz._trace, "confirmation : heure limite du calcul passée", {
            reponse: oui ? "lancer quand même" : "annuler",
          });
          if (!oui) e.preventDefault();
        }
      });
  }
  /**
   * Journal détaillé : l'envoi du formulaire du convoi après un clic sur un
   * montant, lancé ou annulé (lu après les autres gestionnaires, au niveau du
   * document). Rien n'est changé à l'envoi.
   *
   * @static
   * @method suivreLancement
   */
  static suivreLancement() {
    if (CommerceFzzz._lancementSuivi) return;
    CommerceFzzz._lancementSuivi = true;
    $(document).on("submit.o_traceRecolte", "form", (e) => {
      let $f = $(e.currentTarget);
      if (!$f.find("#input_nbMateriaux").length || !CommerceFzzz._trace) return;
      let r = CommerceFzzz._remplissage,
        mat = String($("#input_nbMateriaux").val()),
        ouvrieres = String($("#input_nbOuvriere").val());
      TraceRecolte.noter(
        CommerceFzzz._trace,
        e.isDefaultPrevented() ? "envoi du formulaire annulé" : "convoi lancé (formulaire envoyé)",
        {
          materiaux: mat,
          ouvrieres,
          remplissage: !r
            ? "pas de remplissage calculé gardé"
            : mat == r.mat && ouvrieres == r.ouvrieres
              ? "celui du calcul"
              : "changé depuis le calcul",
          ...(r
            ? {
                lancerAvant: moment(r.envoi).format("HH:mm:ss"),
                apresLimite: Horloge.maintenant() > r.envoi,
              }
            : {}),
        },
      );
    });
  }
  /**
   * @static
   * @method texteRemplissagePasse
   * @param {{calcul: Number, envoi: Number}} r
   * @return {String}
   */
  static texteRemplissagePasse(r) {
    let h = (/** @type {Number} */ t) => moment(t).format("HH[h]mm");
    return `Ce convoi a été calculé à ${h(r.calcul)} pour partir avant ${h(r.envoi)} : les ouvrières à garder pour tes récoltes ont pu changer. Reclique sur le montant du Récapitulatif pour le recalculer.\n\nLancer quand même ?`;
  }
  /**
   * Détail du remplissage avant la récolte, noté au journal de débug (la
   * notification ne dit que la réduction faute d'ouvrières, avisCapacite).
   *
   * @static
   * @method messageRecolte
   * @param {Object} calcul résultat de libresAvantRecolte
   * @param {Number} habituelles ouvrières libres du remplissage habituel
   * @param {Object} d {reduit, armee (page Armée lue : vrai,
   *   illisible : faux, pas lue : null), inconnues, envoi (ms, convoi à lancer
   *   avant, ou null), garde}
   * @return {String}
   */
  static messageRecolte(calcul, habituelles, d) {
    let n = (x) => numeral(x).format(),
      mot = (x, singulier) => (x >= 2 ? singulier + "s" : singulier),
      ecart = calcul.libres - habituelles,
      gains = [
        calcul.gagne ? `${n(calcul.gagne)} cm² de chasses` : "",
        calcul.attaques ? `${n(calcul.attaques)} cm² de tes floods` : "",
      ]
        .filter(Boolean)
        .join(" et "),
      texte;
    if (calcul.recolte == null)
      texte =
        "Le convoi revient au moins une minute avant la prochaine récolte : toutes tes ouvrières présentes peuvent partir.";
    else {
      let heure = moment(calcul.recolte).format("HH[h]mm");
      texte =
        ecart > 0
          ? `Récolte de ${heure} : ${n(ecart)} ${mot(ecart, "ouvrière")} de plus pour le convoi (comptées : ${n(calcul.revenues)} de retour de convoi${gains ? ` ; terrain gagné d'ici là : ${gains}` : ""}).`
          : ecart < 0
            ? `Récolte de ${heure} : ${n(-ecart)} ${mot(-ecart, "ouvrière")} de moins pour le convoi, ${mot(-ecart, "gardée")} pour exploiter ton terrain${gains ? ` (${gains} compris)` : ""}.`
            : `Récolte de ${heure} : pas d'ouvrière de plus pour le convoi.`;
    }
    if (d.garde) texte += " Champs du convoi changés entre-temps : non réécrits.";
    else {
      if (d.reduit) texte += " " + d.reduit;
      if (d.envoi)
        texte += ` Valable si tu lances le convoi d'ici ${moment(d.envoi).format("HH[h]mm")}.`;
    }
    if (d.armee === false)
      texte += " Page Armée illisible : le terrain de tes floods en cours n'est pas compté.";
    else if (d.inconnues)
      texte += ` ${n(d.inconnues)} ${mot(d.inconnues, "flood")} en cours sans troupes connues : ${d.inconnues > 1 ? "leur" : "son"} terrain n'est pas compté.`;
    return texte;
  }
  /**
   * Ouvrières qui peuvent partir en convoi sans laisser de terrain inexploité
   * (une ouvrière par cm²), formule du mainteneur, à chaque récolte où le
   * convoi envoyé est dehors : A + B − E − F, A les ouvrières présentes, B
   * celles d'un convoi qui rentre au moins une minute avant la récolte, E le
   * TdC, F le terrain de mes chasses et de mes floods arrivés avant la récolte.
   * Les floods reçus et les pontes ne comptent pas (prudence). Le plus petit
   * résultat, entre 0 et A ; aucune récolte avant le retour du convoi : A.
   *
   * @static
   * @method libresAvantRecolte
   * @param {Object} d
   * @param {Number} d.presentes A
   * @param {Number} d.terrain E
   * @param {Number} d.recolte la prochaine récolte (ms, horloge du serveur), les suivantes de 30 en 30 min
   * @param {Number} [d.maintenant] récoltes passées ignorées
   * @param {Array} [d.retours] [{retour (ms), ouvrieres}]
   * @param {Array} [d.chasses] [{arrivee (ms), terrain (cm²)}]
   * @param {Array} [d.attaques] mes floods, comme d.chasses (prise de la synthèse)
   * @param {Number|null} [d.retourConvoi] retour du convoi envoyé (ms) ; inconnu : toutes les récoltes jusqu'à la dernière arrivée connue
   * @return {{libres: Number, recolte: Number|null, revenues: Number, gagne: Number, attaques: Number}} la récolte qui limite (null : aucune) et ce qui y compte (gagne : terrain des chasses, attaques : celui des floods)
   */
  static libresAvantRecolte(d) {
    let retours = d.retours || [],
      chasses = d.chasses || [],
      attaques = d.attaques || [],
      revenues = (/** @type {Number} */ h) =>
        retours.reduce((s, r) => s + (r.retour < h - RECOLTE_AVANCE_RETOUR ? r.ouvrieres : 0), 0),
      gain = (/** @type {Array} */ liste, /** @type {Number} */ h) =>
        liste.reduce((s, c) => s + (c.arrivee < h ? c.terrain : 0), 0),
      // dernière récolte où le convoi envoyé est encore dehors (il ne rentre pas
      // une minute avant) ; sans son retour, celle qui suit la dernière arrivée
      derniere =
        d.retourConvoi != null
          ? d.retourConvoi + RECOLTE_AVANCE_RETOUR
          : Math.max(
              d.recolte,
              ...retours.map((r) => r.retour + RECOLTE_AVANCE_RETOUR),
              ...chasses.map((c) => c.arrivee),
              ...attaques.map((c) => c.arrivee),
            ) + RECOLTE_PERIODE,
      h = d.recolte,
      limite = null;
    if (d.maintenant > h) h += Math.ceil((d.maintenant - h) / RECOLTE_PERIODE) * RECOLTE_PERIODE;
    for (let k = 0; k < RECOLTES_EXAMINEES_MAX && h <= derniere; k++, h += RECOLTE_PERIODE) {
      let r = revenues(h),
        g = gain(chasses, h),
        a = gain(attaques, h),
        libres = d.presentes + r - d.terrain - g - a;
      if (!limite || libres < limite.libres)
        limite = { libres, recolte: h, revenues: r, gagne: g, attaques: a };
    }
    if (!limite) return { libres: d.presentes, recolte: null, revenues: 0, gagne: 0, attaques: 0 };
    limite.libres = Math.max(0, Math.min(d.presentes, limite.libres));
    return limite;
  }
  /**
   * Calcul pour un convoi lancé tout de suite, et heure limite de son
   * lancement : celle où une récolte de plus le trouverait encore dehors (son
   * retour moins d'une minute avant), au plus RECOLTE_DELAI_ENVOI après le
   * calcul. Une limite à moins de RECOLTE_DELAI_ENVOI_MIN : calcul pour un
   * lancement au bout de RECOLTE_DELAI_ENVOI. Lancer plus tard ne fait que
   * compter plus de récoltes (le résultat ne peut que baisser).
   *
   * @static
   * @method calculAvantRecolte
   * @param {Object} d données de libresAvantRecolte, sans retourConvoi ; d.maintenant : heure du calcul
   * @param {Number|null} trajet temps de trajet vers le destinataire (s) ; inconnu : pas d'heure limite
   * @return {{calcul: Object, envoi: Number|null, immediat: Boolean}} envoi :
   *   lancer avant (ms) ; immediat : calcul pour un lancement tout de suite
   */
  static calculAvantRecolte(d, trajet) {
    if (trajet == null)
      return {
        calcul: CommerceFzzz.libresAvantRecolte({ ...d, retourConvoi: null }),
        envoi: null,
        immediat: false,
      };
    let pour = (/** @type {Number} */ envoi) =>
        CommerceFzzz.libresAvantRecolte({ ...d, retourConvoi: envoi + trajet * 1000 }),
      prudent = d.maintenant + RECOLTE_DELAI_ENVOI,
      immediat = pour(d.maintenant),
      h = d.recolte;
    if (d.maintenant > h) h += Math.ceil((d.maintenant - h) / RECOLTE_PERIODE) * RECOLTE_PERIODE;
    for (let k = 0; k < RECOLTES_EXAMINEES_MAX; k++, h += RECOLTE_PERIODE) {
      // lancé à cet instant ou après, le convoi est dehors à la récolte h
      let bascule = h - RECOLTE_AVANCE_RETOUR - trajet * 1000;
      if (bascule > prudent) break;
      if (bascule <= d.maintenant || pour(bascule).libres >= immediat.libres) continue;
      let envoi = bascule - RECOLTE_MARGE_ENVOI;
      return envoi - d.maintenant < RECOLTE_DELAI_ENVOI_MIN
        ? { calcul: pour(prudent), envoi: prudent, immediat: false }
        : { calcul: immediat, envoi, immediat: true };
    }
    return { calcul: immediat, envoi: prudent, immediat: true };
  }
  /**
   * Convois que je livre, d'après la page Convois : retour à la fin du compte
   * à rebours du jeu (« dans … », le même instant que son « Retour le » en
   * Compte+) et ouvrières qui le portent. Seuls ceux encore partis à `depuis`
   * (lecture de la page Ressources, qui donne les ouvrières présentes)
   * comptent : un convoi revenu avant est déjà parmi les présentes. Pour un
   * retour dans la minute de cette lecture, seul le compte à rebours dit s'il
   * était déjà revenu : la minute « Retour le » ne le dit pas. Le jeu écrit ce
   * compte à rebours une fois, à la création de la page, sans le décompter :
   * il part de l'ouverture de la page (journal du 08/12/2026 : compté depuis le
   * clic, 74 s après, un convoi rentré entre-temps l'était deux fois).
   *
   * @static
   * @method retoursConvois
   * @param {Number} depuis ms
   * @param {Number} parOuvriere ressources portées par une ouvrière
   * @param {Number} [affiche] ms, heure du serveur où les comptes à rebours ont été écrits
   * @return {Array} [{retour (ms), ouvrieres}]
   */
  static retoursConvois(depuis, parOuvriere, affiche = CommerceFzzz.ouverture()) {
    return CommerceFzzz.convoisEnRoute(depuis, parOuvriere, affiche).map((c) => ({
      retour: c.retour,
      ouvrieres: c.ouvrieres,
    }));
  }
  /**
   * Convois de retoursConvois, avec leur destinataire.
   *
   * @static
   * @method convoisEnRoute
   * @param {Number} depuis ms
   * @param {Number} parOuvriere ressources portées par une ouvrière
   * @param {Number} [affiche] ms, heure du serveur où les comptes à rebours ont été écrits
   * @return {Array<{retour: Number, ouvrieres: Number, vers: String}>}
   */
  static convoisEnRoute(depuis, parOuvriere, affiche = CommerceFzzz.ouverture()) {
    let nombre = (t) => parseInt(String(t).replace(/\D/g, "")) || 0;
    return CommerceFzzz.lignes()
      .get()
      .map((elt) => {
        let texte = CommerceFzzz.texte(elt),
          m = texte.match(LIGNE_CONVOI_ENVOYE),
          compte = texte.match(/\bdans\s+(.+?)(?:\s+-|$)/i),
          arrivee = compte ? affiche + Utils.timeToInt(compte[1]) * 1000 : null,
          retour = CommerceFzzz.texteRetour(elt),
          minuteJeu = retour == null ? null : CommerceFzzz.minuteRetour(retour, depuis);
        if (!m || (arrivee == null && minuteJeu == null)) return null;
        let parti =
          arrivee != null
            ? arrivee > depuis + RECOLTE_MARGE_RETOUR &&
              !(minuteJeu != null && minuteJeu + RECOLTE_RETOUR_PASSE <= depuis)
            : /** @type {Number} */ (minuteJeu) >= depuis;
        if (!parti) return null;
        return {
          // sans compte à rebours, la fin de la minute « Retour le » (au plus tard)
          retour: arrivee != null ? arrivee : /** @type {Number} */ (minuteJeu) + 59999,
          ouvrieres: Math.ceil((nombre(m[1]) + nombre(m[2])) / parOuvriere),
          vers:
            $(elt).find("a[href*='Pseudo=']").first().text().trim() ||
            ((texte.match(/\sà\s+(.+?)\s+dans\s/i) || [])[1] || "").trim(),
        };
      })
      .filter(Boolean);
  }
  /**
   * Texte « Retour le … » écrit par le jeu après la ligne d'un convoi
   * (Compte+), pas celui qu'ajoute l'extension sans Compte+ (l'heure
   * d'arrivée, dans un <span>).
   *
   * @static
   * @method texteRetour
   * @param {Element} elt <strong> du convoi
   * @return {String|null}
   */
  static texteRetour(elt) {
    for (let n = elt.nextSibling; n && n.nodeName != "BR"; n = n.nextSibling)
      if (n.nodeName == "SMALL" && /Retour le/i.test(n.textContent)) return n.textContent;
    return null;
  }
  /**
   * Début de la minute « Retour le 25 oct. à 15h32 » (heure du serveur) ;
   * sans année, celle qui place la date au plus près de `maintenant`.
   *
   * @static
   * @method minuteRetour
   * @param {String} texte
   * @param {Number} maintenant ms
   * @return {Number|null}
   */
  static minuteRetour(texte, maintenant) {
    let m = String(texte)
      .replace(/\s+/g, " ")
      .match(/Retour le (\d{1,2}) ([a-zà-ÿ]+)\.? (?:(\d{4}) )?à (\d{1,2})h(\d{2})/i);
    if (!m) return null;
    let mois = MOIS_EN_LETTRES[m[2].toLowerCase()];
    if (mois == null) return null;
    let date = (an) =>
        moment({
          year: an,
          month: mois,
          date: parseInt(m[1]),
          hour: parseInt(m[4]),
          minute: parseInt(m[5]),
        }).valueOf(),
      an = moment(maintenant).year();
    if (m[3]) return date(parseInt(m[3]));
    return [an - 1, an, an + 1]
      .map(date)
      .reduce((a, b) => (Math.abs(b - maintenant) < Math.abs(a - maintenant) ? b : a));
  }
  /**
   * Prochain créneau où un convoi lancé peut découvrir du TdC : dès la récolte
   * qui précède le retour d'un de mes convois en route, dont les ouvrières
   * comptent à la suivante (rentré au moins RECOLTE_AVANCE_RETOUR avant, comme
   * dans le calcul « Convoi avant la récolte ») et reprennent le TdC découvert.
   * Les convois qui comptent à la même récolte font un seul créneau ; un convoi
   * rentré avant que la récolte d'avant soit sûrement passée n'en donne pas.
   *
   * @static
   * @method creneauOptimise
   * @param {Array<{retour: Number, ouvrieres: Number, vers: String}>} convois en route (convoisEnRoute)
   * @param {Number} recolte une récolte du jeu (ms), au plus tôt
   * @param {Number} incertitude ms : cette récolte a lieu au plus tard à recolte + incertitude
   * @return {{debut: Number, fin: Number, recolte: Number, ouvrieres: Number, convois: Array}|null}
   *   debut : récolte d'avant passée (au plus tard) ; fin : dernier retour ;
   *   recolte : celle où leurs ouvrières comptent (au plus tôt)
   */
  static creneauOptimise(convois, recolte, incertitude) {
    let groupes = new Map();
    convois.forEach((c) => {
      // première récolte h telle que retour < h − RECOLTE_AVANCE_RETOUR
      let h =
        recolte +
        (Math.floor((c.retour + RECOLTE_AVANCE_RETOUR - recolte) / RECOLTE_PERIODE) + 1) *
          RECOLTE_PERIODE;
      groupes.set(h, (groupes.get(h) || []).concat([c]));
    });
    let creneaux = [];
    groupes.forEach((liste, h) => {
      let debut = h - RECOLTE_PERIODE + incertitude,
        dehors = liste.filter((c) => c.retour > debut).sort((a, b) => a.retour - b.retour);
      if (dehors.length)
        creneaux.push({
          debut,
          fin: dehors[dehors.length - 1].retour,
          recolte: h,
          ouvrieres: dehors.reduce((s, c) => s + c.ouvrieres, 0),
          convois: dehors,
        });
    });
    return creneaux.sort((a, b) => a.debut - b.debut)[0] || null;
  }
  /**
   * Ligne « Prochain lancement optimisé » : sa valeur, courte, et le détail
   * montré au survol ou au clic, une information par ligne (HTML).
   *
   * @static
   * @method contenuCreneau
   * @param {Object|null} creneau voir creneauOptimise
   * @param {Array} convois en route
   * @param {Number} maintenant ms
   * @return {{valeur: String, details: Array<String>}}
   */
  static contenuCreneau(creneau, convois, maintenant) {
    if (!convois.length) return { valeur: "aucun convoi en route", details: [] };
    if (!creneau)
      return {
        valeur: "aucun",
        details: [
          "Tes convois rentrent moins d'une minute avant une récolte : leurs ouvrières n'y comptent pas.",
        ],
      };
    let heure = (t) =>
        moment(t).format(
          moment(t).isSame(moment(maintenant), "day") ? "HH[h]mm[m]ss[s]" : "DD/MM HH[h]mm[m]ss[s]",
        ),
      // insécable : un téléphone couperait « 131 / 872 cm² »
      surface = `${numeral(creneau.ouvrieres).format().replace(/\s/g, "\u00a0")}\u00a0cm²`,
      dedans = creneau.debut <= maintenant,
      details = creneau.convois.map(
        (c) => `Le convoi vers <b>${Utils.echapper(c.vers || "?")}</b> rentre à ${heure(c.retour)}`,
      );
    details.push(
      `Récolte suivante : ${heure(creneau.recolte)}`,
      `Tu ${dedans ? "peux" : "pourras"} découvrir jusqu'à ${surface} de TdC`,
    );
    if (!monProfil.parametre?.["convoisAvantRecolte"]?.valeur)
      details.push(
        "Coche « Convoi avant la récolte » (Préférences → Convois) pour que le clic sur un montant en tienne compte.",
      );
    if (Utils.niveauEtable() == null)
      details.push("Niveau d'étable inconnu : ouvrières comptées à 10 ressources chacune.");
    return {
      valeur: `<b class='o_creneauHeure'>${dedans ? "maintenant" : heure(Math.ceil(creneau.debut / 1000) * 1000)}</b>`,
      details,
    };
  }
  /**
   * Prochaine récolte lue sur la page Ressources, et si les ouvrières qui
   * rentrent reprennent le TdC (affectation automatique du Compte+).
   *
   * @static
   * @method lireRecolteCreneau
   * @return {Promise<{recolte: Number, incertitude: Number, automatique: Boolean}>}
   */
  static lireRecolteCreneau() {
    let avant = Horloge.maintenant();
    // compté depuis l'envoi qui a eu la réponse : la file des requêtes peut
    // l'avoir retardé (attente, refus 429 réessayé après une pause)
    // sans valeur rendue : un beforeSend qui rend false annule la requête
    let envoi = () => {
      avant = Horloge.maintenant();
    };
    return Promise.resolve($.get({ url: "/Ressources.php", beforeSend: envoi })).then(
      (html) => {
        let apres = Horloge.maintenant(),
          texte = String(html),
          $page = Utils.parseHtml(texte),
          secondes = (texte.match(/reste\(\s*(\d+)\s*,\s*["']retour_ouvrieres["']/) || [])[1];
        if (secondes == null || !$page.find("#retour_ouvrieres").length)
          throw new Error("heure de la récolte absente");
        let choix = $page.find("input[name=choixOuvriere]:checked").val();
        return {
          recolte: avant + parseInt(secondes) * 1000,
          // page produite entre l'envoi et la réponse, compte à rebours en secondes entières
          incertitude: apres - avant + 1000,
          automatique: choix == "nourriture" || choix == "materiaux",
        };
      },
      (x) => {
        throw new Error(x && x.status ? `erreur ${x.status}` : "pas de réponse du jeu");
      },
    );
  }
  /**
   * Ligne entre les convois en cours et le Récapitulatif : avant lui (ou la
   * vérification des convois) s'il est déjà là, sinon après la section des
   * convois en cours, où il viendra ensuite.
   *
   * @static
   * @method placerCreneau
   * @param {any} $ligne
   */
  static placerCreneau($ligne) {
    let $suivant = $("#o_convoisMembres, #o_verifConvois").first();
    if ($suivant.length) {
      $ligne.insertBefore($suivant);
      return;
    }
    let $titre = $("#centre > h3").filter((i, e) => $(e).text().includes("Convois en cours"));
    if ($titre.length) $ligne.insertAfter($titre.first().nextUntil("h3").addBack().last());
    else $("#centre").append($ligne);
  }
  /**
   * « Prochain lancement optimisé » (demande du mainteneur, 19/12/2026 ; case
   * de Préférences → Convois, décochée par défaut) : quand lancer un convoi
   * pour découvrir du TdC que les ouvrières d'un de mes convois en route
   * reprendront à la récolte ; le détail au survol ou au clic.
   * La page Ressources est lue à l'ouverture, seulement quand un convoi est en
   * route ; la ligne est redessinée au début du créneau et au retour d'un
   * convoi, sans requête.
   *
   * @static
   * @method creneauConvoi
   * @return {Promise<void>}
   */
  static creneauConvoi() {
    if (!Utils.affichage("convoisLancementOptimise") || $("#o_convoiOptimise").length)
      return Promise.resolve();
    let $ligne = $(
        "<p id='o_convoiOptimise'><span class='o_creneauMention'><b>Prochain lancement optimisé :</b> <span class='o_creneauTexte'></span></span></p>",
      ),
      $mention = $ligne.find(".o_creneauMention"),
      details = [],
      contenu = () =>
        `<ul class='o_creneauDetail'>${details.map((d) => `<li>${d}</li>`).join("")}</ul>`,
      poser = (valeur, lignes = []) => {
        details = lignes;
        $mention.find(".o_creneauTexte").html(valeur);
        $mention.toggleClass("o_creneauAvecDetail", details.length > 0);
        if (!details.length) $mention.tooltip("close");
        else if ($mention.attr("aria-describedby")) $mention.tooltip("option", "content", contenu);
      },
      parOuvriere = Utils.parOuvriere(),
      enRoute = () => CommerceFzzz.convoisEnRoute(Horloge.maintenant(), parOuvriere);
    CommerceFzzz.placerCreneau($ligne);
    CommerceFzzz.calerSurCadreConvoi($ligne);
    $(window).on("resize", () => CommerceFzzz.calerSurCadreConvoi($ligne));
    $mention.tooltip({
      items: ".o_creneauAvecDetail",
      content: contenu,
      // dessous : sur un téléphone, le doigt ne la couvre pas
      position: { my: "left top+6", at: "left bottom", collision: "flipfit" },
      tooltipClass: "warning-tooltip o_creneauInfobulle",
    });
    // au toucher : un téléphone n'envoie pas toujours de survol ; toucher ailleurs la ferme
    $mention.on("click.o_creneau", () => $mention.tooltip("open"));
    $(document)
      .off("click.o_creneau")
      .on("click.o_creneau", (/** @type {any} */ e) => {
        if (!$(e.target).closest(".o_creneauMention").length) $mention.tooltip("close");
      });
    if (!enRoute().length) {
      let c = CommerceFzzz.contenuCreneau(null, [], Horloge.maintenant());
      poser(c.valeur, c.details);
      return Promise.resolve();
    }
    poser("lecture de la page Ressources…");
    return CommerceFzzz.lireRecolteCreneau().then(
      (lu) => {
        if (!lu.automatique) {
          poser("aucun", [
            "Sans l'affectation automatique des ouvrières (Compte+ réglé sur Nourriture ou Matériaux, page Ressources), celles qui rentrent ne reprennent pas ton TdC.",
          ]);
          return;
        }
        let minuterie = null,
          afficher = () => {
            clearTimeout(minuterie);
            let maintenant = Horloge.maintenant(),
              convois = enRoute(),
              creneau = CommerceFzzz.creneauOptimise(convois, lu.recolte, lu.incertitude),
              suite = Math.min(
                ...convois.map((c) => c.retour),
                creneau && creneau.debut > maintenant ? creneau.debut : Infinity,
              ),
              c = CommerceFzzz.contenuCreneau(creneau, convois, maintenant);
            poser(c.valeur, c.details);
            // affichage seulement (règles s5) : début du créneau, retour d'un convoi
            if (isFinite(suite)) minuterie = setTimeout(afficher, suite - maintenant + 1000);
          };
        afficher();
      },
      (e) => {
        poser("inconnu", [`Page Ressources illisible (${Utils.echapper(e.message)}).`]);
        Journal.info("Lancement optimisé", `page Ressources illisible : ${e.message}`);
      },
    );
  }
  /**
   * Pages Ressources puis Armée lues pour le remplissage avant la récolte,
   * gardées une minute pour les clics suivants. Les requêtes au jeu partant une
   * à une (Requetes.js), le calcul n'attend que ce qui peut compter : la page
   * Armée n'est lue que si une attaque peut arriver avant `limite` (retour du
   * convoi), d'après l'encart Compte+ quand la page a été ouverte il y a moins
   * d'une minute, et la synthèse des floods (forum, pages des cibles) ne porte
   * que sur celles-là.
   *
   * @static
   * @method lireRecolte
   * @param {Number} [limite] dernier instant où une arrivée compte (ms) ; sans : toutes
   * @param {any} [trace] journal détaillé du clic (TraceRecolte)
   * @return {Promise} voir analyserRecolte, plus {attaques, attaquesInconnues,
   *   armee, attaquesApres (mes attaques laissées de côté : arrivée après `limite`),
   *   limite}
   */
  static lireRecolte(limite = Infinity, trace = null) {
    let garde = CommerceFzzz._recolteLue,
      encours = CommerceFzzz._recolteEnCours;
    if (
      garde &&
      Horloge.maintenant() - garde.instant < RECOLTE_VALIDITE_LECTURE &&
      (!garde.attaquesApres || limite <= garde.limite)
    ) {
      TraceRecolte.noter(
        trace,
        "pages Ressources et Armée lues il y a moins d'une minute : reprises",
        {
          age: `${Math.round((Horloge.maintenant() - garde.instant) / 1000)} s`,
        },
      );
      return Promise.resolve(garde);
    }
    // lecture en cours pour une fenêtre plus courte : la suivante attend sa fin
    if (encours) {
      TraceRecolte.noter(
        trace,
        encours.limite >= limite
          ? "lecture d'un clic précédent en cours : reprise"
          : "lecture d'un clic précédent en cours (fenêtre plus courte) : attendue, puis relue",
      );
      return encours.limite >= limite
        ? encours
        : encours.then(
            () => CommerceFzzz.lireRecolte(limite, trace),
            () => CommerceFzzz.lireRecolte(limite, trace),
          );
    }
    let lire = (url) => {
      let avant = Horloge.maintenant();
      TraceRecolte.noter(trace, `${url} demandée`);
      // compté depuis l'envoi qui a eu la réponse (file des requêtes, refus 429)
      let envoi = () => {
        avant = Horloge.maintenant();
      };
      return Promise.resolve($.get({ url, beforeSend: envoi })).then(
        (html) => {
          TraceRecolte.noter(trace, `${url} reçue`, { caracteres: String(html).length });
          return { html: String(html), avant, apres: Horloge.maintenant() };
        },
        (jqXHR) => {
          TraceRecolte.noter(trace, `${url} en échec`, {
            statut: jqXHR && jqXHR.status,
            texte: jqXHR && jqXHR.statusText,
          });
          throw new Error(
            jqXHR && jqXHR.status == 503
              ? "le jeu traitait une autre action"
              : jqXHR && jqXHR.statusText == "timeout"
                ? "pas de réponse du jeu"
                : `erreur ${(jqXHR && jqXHR.status) || "réseau"}`,
          );
        },
      );
    };
    let fin = () => (CommerceFzzz._recolteEnCours = null),
      encart = CommerceFzzz.encartAttaques(),
      attaques = encart == null || encart.nombre > 0,
      // toutes celles de l'encart arrivent trop tard : page Armée non lue
      apres = attaques && encart != null && encart.premiere >= limite ? encart.nombre : 0;
    TraceRecolte.noter(
      trace,
      "encart Compte+ des attaques",
      encart == null
        ? {
            cru: false,
            raison: !Utils.comptePlus
              ? "pas de Compte+"
              : `page ouverte depuis ${Math.round((Horloge.maintenant() - CommerceFzzz.ouverture()) / 1000)} s (crue la première minute)`,
          }
        : {
            cru: true,
            attaques: encart.nombre,
            premiereArrivee: !encart.nombre
              ? "aucune"
              : encart.premiere == -Infinity
                ? "illisible"
                : moment(encart.premiere).format("HH:mm:ss"),
            pageArmee: !attaques
              ? "pas lue : aucune attaque"
              : apres
                ? "pas lue : première arrivée après la fenêtre"
                : "à lire",
          },
    );
    let promesse = lire("/Ressources.php")
      .then((ressources) => {
        let lu = CommerceFzzz.analyserRecolte(ressources);
        TraceRecolte.noter(trace, "page Ressources analysée", {
          recolte: moment(lu.recolte).format("HH:mm:ss"),
          presentes: lu.presentes,
          terrain: lu.terrain,
          chasses: lu.chasses.length,
          affectationAutomatique: lu.automatique,
        });
        // sans affectation automatique, le calcul ne sert pas : page Armée non lue
        return (
          attaques && !apres && lu.automatique
            ? lire("/Armee.php").then(
                (armee) => CommerceFzzz.attaquesArmee(armee.html, lu.chassesLues, limite, trace),
                () => ({ liste: [], inconnues: 0, lue: false }),
              )
            : Promise.resolve({ liste: [], inconnues: 0, lue: null, apres })
        ).then((a) => {
          let resultat = {
            ...lu,
            attaques: a.liste,
            attaquesInconnues: a.inconnues,
            armee: a.lue,
            attaquesApres: lu.automatique ? a.apres || 0 : 0,
            limite,
          };
          CommerceFzzz._recolteLue = resultat;
          return resultat;
        });
      })
      .finally(fin);
    promesse.limite = limite;
    return (CommerceFzzz._recolteEnCours = promesse);
  }
  /**
   * Ligne « attaques » de l'encart Compte+ de la page : nombre et première
   * arrivée (le compte à rebours resteTemps du jeu, en secondes depuis
   * l'ouverture de la page ; vérifié sur une page enregistrée : celle de la
   * première attaque de son info-bulle). Crue seulement la première minute :
   * une attaque lancée ensuite d'un autre onglet n'y est pas.
   *
   * @static
   * @method encartAttaques
   * @return {{nombre: Number, premiere: Number}|null} null : à lire sur la page
   *   Armée (pas de Compte+, ou page ouverte depuis une minute ou plus) ;
   *   premiere (ms) : Infinity sans attaque, -Infinity quand son compte à
   *   rebours est illisible (page Armée lue)
   */
  static encartAttaques() {
    let ouverture = CommerceFzzz.ouverture(),
      $ligne = $("#ligne_attaque");
    if (!Utils.comptePlus || Horloge.maintenant() - ouverture >= RECOLTE_VALIDITE_LECTURE)
      return null;
    let nombre = parseInt($ligne.find("strong").first().text()) || 0,
      secondes = parseInt(
        ($ligne
          .find("script")
          .text()
          .match(/resteTemps\((\d+)/) || [])[1],
      );
    return {
      nombre,
      premiere: !nombre ? Infinity : secondes >= 0 ? ouverture + secondes * 1000 : -Infinity,
    };
  }
  /**
   * Heure du serveur au début du chargement de la page, un peu avant que le jeu
   * écrive ses comptes à rebours : une arrivée calculée d'après elle n'est
   * jamais plus tard que la vraie (DEBUT_PAGE_PC ramené à l'heure du jeu).
   *
   * @static
   * @method ouverture
   * @return {Number} ms
   */
  static ouverture() {
    return Horloge.serveurA(DEBUT_PAGE_PC).valueOf();
  }
  /**
   * Page Ressources lue au clic : prochaine récolte (prise au plus tôt, depuis
   * l'envoi de la demande), ouvrières présentes (A) et TdC (E) du bloc du
   * joueur, chasses en cours.
   *
   * @static
   * @method analyserRecolte
   * @param {Object} ressources {html, avant, apres (ms)}
   * @return {Object} {recolte, presentes, terrain, chasses [{arrivee, terrain}],
   *   chassesLues (PageRessource.lireChasses), automatique, instant}
   */
  static analyserRecolte(ressources) {
    let $ressources = Utils.parseHtml(ressources.html),
      secondes = (ressources.html.match(/reste\(\s*(\d+)\s*,\s*["']retour_ouvrieres["']/) || [])[1],
      nombre = ($page, selecteur) =>
        parseInt($page.find(selecteur).first().text().replace(/[^\d]/g, ""));
    if (secondes == null || !$ressources.find("#retour_ouvrieres").length)
      throw new Error("heure de la récolte absente de la page Ressources");
    let presentes = nombre($ressources, "#nb_ouvrieres"),
      terrain = nombre($ressources, "#quantite_tdc");
    if (isNaN(presentes) || isNaN(terrain))
      throw new Error("ouvrières ou TdC absents de la page Ressources");
    let lues = PageRessource.lireChasses($ressources);
    if (lues.length < (ressources.html.match(/Vos chasseuses vont conquérir/g) || []).length)
      throw new Error("chasses en cours illisibles");
    let choix = $ressources.find("input[name=choixOuvriere]:checked").val();
    return {
      recolte: ressources.avant + parseInt(secondes) * 1000,
      presentes,
      terrain,
      chasses: lues.map((c) => ({ arrivee: c.arrivee.valueOf(), terrain: c.terrain })),
      chassesLues: lues,
      automatique: choix == "nourriture" || choix == "materiaux",
      instant: ressources.apres,
    };
  }
  /**
   * Terrain que prendront mes floods en cours (liste du jeu d'une page Armée) :
   * la prise de la synthèse, calculée comme dans « Mes attaques en cours »
   * (AttaqueLancee.mouvements, mes chasses déjà lues), sinon ses troupes, le
   * plus qu'il puisse prendre. Le dôme et la loge prennent le TdC comme le
   * terrain de chasse.
   *
   * @static
   * @method attaquesArmee
   * @param {String} html page Armée
   * @param {Array} chassesLues mes chasses (PageRessource.lireChasses)
   * @param {Number} [limite] attaques arrivant à cet instant (ms) ou après : ni simulées ni comptées
   * @param {any} [trace] journal détaillé du clic (TraceRecolte)
   * @return {Promise<{liste: Array, inconnues: Number, lue: Boolean, apres?: Number}>}
   *   liste [{arrivee (ms), terrain}] ; inconnues : floods sans prise ni
   *   troupes connues ; lue : faux si ce n'est pas une page Armée ; apres :
   *   attaques laissées de côté (arrivée à `limite` ou après)
   */
  static attaquesArmee(html, chassesLues, limite = Infinity, trace = null) {
    // page de connexion ou autre : floods inconnus, signalé dans le message
    if (!/Troupes en Garnison/i.test(html)) {
      TraceRecolte.noter(trace, "page Armée illisible (pas de « Troupes en Garnison »)");
      return Promise.resolve({ liste: [], inconnues: 0, lue: false });
    }
    let captures = AttaqueLancee.charger(),
      attaques = AttaqueLancee.extraireLignes(Utils.parseHtml(html))
        // un renfort n'a pas de cible
        .filter((l) => l.cible)
        .map((l) => ({ ligne: l, capture: captures.find((c) => c.id == l.id) || null }));
    if (!attaques.length) {
      TraceRecolte.noter(trace, "page Armée analysée", { attaques: 0 });
      return Promise.resolve({ liste: [], inconnues: 0, lue: true });
    }
    // celles qui arrivent après le retour du convoi ne changent ni le calcul ni
    // la prise des précédentes : pas simulées, ni leurs cibles lues
    let avant = attaques.filter((a) => !(a.ligne.arrivee && a.ligne.arrivee.valueOf() >= limite)),
      apres = attaques.length - avant.length;
    TraceRecolte.noter(trace, "page Armée analysée", {
      attaques: attaques.length,
      avantLaFenetre: avant.length,
      apres,
    });
    if (!avant.length) return Promise.resolve({ liste: [], inconnues: 0, lue: true, apres });
    TraceRecolte.noter(trace, "simulation des floods (forum, pages des cibles au besoin)");
    return AttaqueLancee.mouvements(avant, null, chassesLues).then((mouvements) => {
      let liste = [],
        inconnues = 0;
      avant.forEach((a) => {
        let e = mouvements.floods[a.ligne.id],
          unites = Object.values(
            a.ligne.troupesNatif
              ? AttaqueLancee.uniteNatif(a.ligne.troupesNatif)
              : (a.capture && a.capture.unite) || {},
          ).reduce((s, n) => s + (n || 0), 0),
          terrain = e && e.prise != null ? e.prise : unites || null;
        if (terrain == null) inconnues++;
        else liste.push({ arrivee: a.ligne.arrivee.valueOf(), terrain });
      });
      TraceRecolte.noter(trace, "simulation des floods terminée", {
        comptes: liste.length,
        inconnus: inconnues,
        terrain: liste.reduce((x, a) => x + a.terrain, 0),
      });
      return { liste, inconnues, lue: true, ...(apres ? { apres } : {}) };
    });
  }
  /**
   * Bloc « Récapitulatif » sous les convois en cours : pour chaque membre
   * suivi, temps de trajet (avec la Vitesse d'attaque), heure de retour d'un
   * convoi lancé maintenant, et reste à livrer d'après le site de suivi de l'alliance
   * (lu une fois à l'ouverture, si le mot de passe est enregistré). Les
   * positions viennent du cache de la Carte de l'alliance, relu au clic sur
   * « Actualiser les positions » (PageAlliance.actualiserPositions).
   *
   * @static
   * @method membresSuivis
   */
  static membresSuivis() {
    // fait pour le site de suivi de l'alliance (« Convoi à faire »)
    if (!OuafSuivi.site() || !Utils.affichage("convoisMembres") || $("#o_convoisMembres").length)
      return;
    let cache = Utils.lireStockage(`outiiil_carteAlliance_${Utils.serveur}_${Utils.alliance}`),
      connus = {};
    (cache.members || []).forEach((m) => {
      if (m.pseudo && m.pseudo != monProfil.pseudo) connus[m.pseudo] = m;
    });
    let suivis = [];
    try {
      suivis = JSON.parse(localStorage.getItem(CLE_CONVOIS_MEMBRES)) || [];
    } catch (e) {}
    let enregistrer = () => {
        try {
          localStorage.setItem(CLE_CONVOIS_MEMBRES, JSON.stringify(suivis));
        } catch (e) {}
      },
      ouaf = {
        restes: null,
        receptions: null,
        total: null,
        etat: "attente",
        membres: [],
        sansReception: null,
        // choix de chaque membre d'après la page Soldes du site (null : pas lue)
        soldes: null,
        avances: null,
        places: null,
      },
      barree = Utils.affichage("convoisSansReceptionBarree"),
      rouge = Utils.affichage("convoisSansReceptionRouge"),
      colonneStatut = Utils.affichage("convoisSansReceptionColonne"),
      refusSignale = barree || rouge || colonneStatut,
      deux = (n) => String(n).padStart(2, "0"),
      hms = (s) =>
        `${deux(Math.floor(s / 3600))}:${deux(Math.floor((s % 3600) / 60))}:${deux(s % 60)}`,
      // null sans position ou sans Vitesse d'attaque
      trajet = (p) => (connus[p] ? OuafSuivi.trajet(p) : null),
      sansPosition = (p) => !Joueur.positionConnue(connus[p]),
      // clic : ce joueur en destinataire (voir plus bas) ; Ctrl+clic ou clic
      // du milieu : sa page, par le lien
      lien = (p) =>
        `<a href='Membre.php?Pseudo=${encodeURIComponent(p)}' class='o_convoisMembreDestinataire' title='Clic : convoi vers ${Utils.echapper(p)} (Ctrl+clic : sa page)'>${Utils.echapper(p)}</a>`,
      // site pas encore lu, sans mot de passe ou en erreur : même cellule pour toutes ses colonnes
      provisoire = () =>
        ouaf.etat == "attente"
          ? "<span class='small'>…</span>"
          : ouaf.etat == "code"
            ? "<span class='small' title='Mot de passe du site de suivi à renseigner dans Préférences → Convois'>—</span>"
            : ouaf.etat == "erreur"
              ? `<span class='small' title='${Utils.echapper(ouaf.erreur || "")}'>?</span>`
              : null,
      // vrai : ne veut pas de convois ; indéfini : le site ne le dit pas. La page
      // Soldes donne tous les membres ; « Mes convois », à défaut, ceux à qui je livre
      refuse = (p) => {
        let cle = p.toLowerCase();
        if (ouaf.soldes && ouaf.soldes.has(cle)) return ouaf.soldes.get(cle);
        return ouaf.sansReception ? ouaf.sansReception.get(cle) : undefined;
      },
      // « ✅ » ou « — » : ce que le site dit du choix de p (r : voir refuse)
      choixSite = (r) =>
        r == null
          ? `<span class='small' title='${ouaf.soldes ? "Absent de la page Soldes du site de suivi" : "Aucun convoi prévu vers ce joueur sur le site de suivi"} : son choix n&#39;y est pas donné'>—</span>`
          : "<span title='Accepte les convois (site de suivi)'>✅</span>",
      // a : avance demandée sur la page Avances du site (voir avance) ; clic : le formulaire
      // rempli comme pour un convoi à faire, au plus ce montant (demande du 22/12/2026)
      montantAvance = (p, a) =>
        `<a href='#' class='o_convoisAvance' data-montant='${Math.round(a)}' title='Avance demandée par ${Utils.echapper(p)} sur le site de suivi (page Avances) : ${numeral(a).format()}. Clic : ${Utils.echapper(p)} en destinataire et ce montant en matériaux (au plus ton stock)'>(+${numeral(a).format()})</a>`,
      motAvance = (a) =>
        `<span class='o_convoisAvanceStatut' title='A demandé une avance de ${numeral(a).format()} sur le site de suivi (page Avances)'>(+avance)</span>`,
      // 0 sans demande (site pas encore lu : provisoire() l'emporte dans chaque cellule)
      avance = (p) => (ouaf.avances ? ouaf.avances.get(p.toLowerCase()) || 0 : 0),
      // l : place libre en stock indiquée par p dans son profil du site (format choisi par le
      // mainteneur le 13/12/2026 : en bleu, une ligne comme l'avance)
      montantPlace = (p, l) =>
        `<span class='o_convoisPlaceLibre' title='Place libre en stock indiquée par ${Utils.echapper(p)} sur le site de suivi (page Mon profil) : ${numeral(l).format()}'>(+${numeral(l).format()})</span>`,
      motPlace = (l) =>
        `<span class='o_convoisPlaceLibreStatut' title='Place libre en stock : ${numeral(l).format()} (indication du site de suivi, sans effet sur les convois calculés)'>(Place libre)</span>`,
      place = (p) => (ouaf.places ? ouaf.places.get(p.toLowerCase()) || 0 : 0),
      // convoi à faire (null : aucun convoi prévu vers lui)
      aFaire = (p) => (provisoire() ? null : ouaf.restes.get(p.toLowerCase())),
      // ce que p doit encore me livrer (null : aucun convoi prévu de lui vers moi)
      aRecevoir = (p) =>
        provisoire() || !ouaf.receptions ? null : ouaf.receptions.get(p.toLowerCase()),
      // à livrer moins à recevoir (tri de la colonne)
      net = (p) => {
        let r = aFaire(p),
          e = aRecevoir(p);
        return r == null && e == null ? null : (r || 0) - (e || 0);
      },
      // montant de la ligne du convoi (null : aucun convoi prévu avec p)
      montantConvoi = (p) => {
        let r = aFaire(p),
          e = aRecevoir(p);
        if (r == null && e == null) return null;
        return [
          r == null
            ? ""
            : r > 0
              ? `<a href='#' class='o_convoisMembreMontant' data-montant='${Math.round(r)}' title='Clic : ${Utils.echapper(p)} en destinataire et ce montant en matériaux (au plus ton stock)'>${numeral(r).format()}</a>`
              : numeral(r).format(),
          // en négatif : ce qu'il doit encore me livrer (« Tes convois à recevoir » du site)
          e > 0
            ? `<span class='o_convoisARecevoir' title='${Utils.echapper(p)} doit encore te livrer ${numeral(e).format()}'>${numeral(-e).format()}</span>`
            : e === 0 && r == null
              ? numeral(0).format()
              : "",
        ]
          .filter(Boolean)
          .join(" ");
      },
      // lignes d'un joueur dans « Convoi à faire » et « Statut des stocks » (demande du
      // 13/12/2026) : le convoi sur la première avec son statut (« ✅ », « — » ou « ⚠️ Plein ⚠️ »,
      // même avec une avance), puis une ligne par statut (avance…) ; sans convoi, le premier
      // statut prend la première ligne. « ⚠️ Plein ⚠️ » ne vise que les convois classiques : il
      // garde sa ligne de convoi, « — » sans convoi prévu, seule barrée et rouge, au-dessus
      // d'une avance (demande du 13/12/2026). convoi : montant ou null ; r : voir refuse ;
      // statuts : [{type, montant, statut}]
      composer = (convoi, r, statuts) => {
        let plein =
          r === true
            ? `<span class='o_convoisPlein' title='${TITRE_SANS_RECEPTION}'>⚠️ Plein ⚠️</span>`
            : "";
        if (convoi == null && (!statuts.length || (plein && refusSignale)))
          convoi =
            "<span class='small' title='Aucun convoi prévu avec ce joueur sur le site de suivi'>—</span>";
        return convoi == null
          ? statuts
          : [{ type: "convoi", montant: convoi, statut: plein || choixSite(r) }, ...statuts];
      },
      lignesJoueur = (p, a, l) =>
        composer(
          montantConvoi(p),
          refuse(p),
          [
            a && { type: "avance", montant: montantAvance(p, a), statut: motAvance(a) },
            l && { type: "libre", montant: montantPlace(p, l), statut: motPlace(l) },
          ].filter(Boolean),
        ),
      // une seule ligne : son contenu tel quel ; plusieurs : une par statut, alignées d'une
      // colonne à l'autre
      cellule = (lignes, cle) =>
        lignes.length == 1
          ? lignes[0][cle]
          : lignes
              .map(
                (l) =>
                  `<div class='o_convoisSousLigne' data-ligne='${l.type}'>${l[cle] || "&nbsp;"}</div>`,
              )
              .join(""),
      // total de « Mes convois » donné par le site, quels que soient les membres du tableau
      total = () => provisoire() || numeral(ouaf.total || 0).format(),
      erreurSite = (/** @type {any} */ e) =>
        e.name == "permission"
          ? "Accès au site de suivi non accordé (bouton « Autoriser l'accès » en envoyant un convoi au suivi)"
          : e.name == "reseau"
            ? OUAF_PANNE
            : e.name == "session" || e.name == "identite"
              ? e.message
              : e.name == "code"
                ? "Mot de passe du site de suivi à renseigner dans Préférences → Convois"
                : "Site de suivi des convois : " + e.message,
      choix = () => {
        let libres = [...new Set([...Object.keys(connus), ...ouaf.membres])]
          .filter((p) => p && p != monProfil.pseudo && !suivis.includes(p))
          .sort((a, b) => a.localeCompare(b, "fr", { sensitivity: "base" }));
        return `<select class='o_convoisMembreChoix'><option value=''>— choisir un membre —</option>${libres.map((p) => `<option value='${Utils.echapper(p)}'>${Utils.echapper(p)}</option>`).join("")}</select>`;
      },
      ligne = (p) => {
        if (!p)
          return `<tr class='o_convoisMembreVide'><td>${choix()}</td><td>—</td>${colonneStatut ? "<td>—</td>" : ""}<td>—</td><td>—</td><td></td></tr>`;
        let t = trajet(p),
          lignes = provisoire() ? null : lignesJoueur(p, avance(p), place(p)),
          refuseTout = refuse(p) === true,
          classes = [
            refuseTout && barree && "o_convoisBarree",
            refuseTout && rouge && "o_convoisRouge",
            lignes && lignes.length > 1 && "o_convoisPlusieurs",
          ].filter(Boolean);
        return `<tr data-pseudo='${Utils.echapper(p)}'${classes.length ? ` class='${classes.join(" ")}'` : ""}${refuseTout && (barree || rouge) ? ` title='${TITRE_SANS_RECEPTION}'` : ""}><td>${lien(p)}</td>
          <td class='o_convoisAFaire'>${lignes ? cellule(lignes, "montant") : provisoire()}</td>
          ${colonneStatut ? `<td class='o_convoisMembreStatut'>${lignes ? cellule(lignes, "statut") : provisoire()}</td>` : ""}
          <td>${t == null ? `<span class='small' title='${sansPosition(p) ? "Position inconnue : « Actualiser les positions » en bas de ce tableau" : Utils.echapper(TEXTE_VA_INCONNUE)}'>?</span>` : hms(t)}</td>
          <td class='o_convoisMembreRetour'>${t == null ? "—" : Horloge.clic().add(t, "s").format("DD/MM HH:mm")}</td>
          <td><span class='o_convoisMembreRetirer' title='Ne plus suivre ce membre'>✕</span></td></tr>`;
      },
      // encadré à part, comme « Organiser un convoi » : bien distinct des convois en cours
      $bloc = $(`<div id='o_convoisMembres' class='boite_amelioration simulateur centre'>
          <div class='o_convoisMembresTitre'><span class='titre'>Récapitulatif</span></div>
          <p class='small o_convoisChargement' title='Temps de lecture du site de suivi'>Chargement du site de suivi…</p>
          <p class='o_convoisMoi'><label title='Case « Je ne souhaite pas recevoir de convois » de ton profil sur le site de suivi : les autres membres la voient. Cochée par l&#39;extension quand ta place libre en stock passe à 0'><input type='checkbox' id='o_convoisSansReceptionMoi' disabled> Je ne souhaite pas recevoir de convois</label> <span class='small o_convoisMoiEtat'>…</span></p>
          <p class='o_convoisDemande'><span title='Comme « Demander une avance » de la page Avances du site de suivi : une indication pour les livreurs, sans effet sur les soldes ni sur les convois calculés'>Demande d&#39;avance :</span> <input type='text' inputmode='numeric' class='o_convoisDemandeMontant' placeholder='montant' size='11' disabled> <input type='button' class='o_convoisDemander' value='Demander' disabled> <input type='button' class='o_convoisRetirerDemande' value='Retirer ma demande' disabled> <span class='small o_convoisDemandeEtat'>…</span></p>
          <p class='o_convoisPlace'><span title='Comme « Place libre en stock » de la page Mon profil du site de suivi : une indication pour les autres, sans effet sur les convois calculés. Passée à 0, « Je ne souhaite pas recevoir de convois » est cochée'>Place libre en stock :</span> <input type='text' inputmode='numeric' class='o_convoisPlaceMontant' placeholder='montant' size='11' disabled> <input type='button' class='o_convoisIndiquerPlace' value='Enregistrer' disabled> <input type='button' class='o_convoisRetirerPlace' value='Retirer' disabled> <span class='small o_convoisPlaceEtat'>…</span></p>
          <div class='o_convoisMembresDefile'><table class='o_convoisMembres o_maxWidth centre' cellspacing='0'>
            <thead><tr><th data-tri='joueur'>Joueur&nbsp;<span class='o_triIcone'></span></th><th data-tri='reste' title='Convoi restant à livrer (site de suivi) ; en négatif, ce que ce joueur doit encore te livrer'>Convoi à faire&nbsp;<span class='o_triIcone'></span></th>${colonneStatut ? "<th class='o_convoisStatutTete' title='⚠️ Plein ⚠️ : ne veut pas de convois (case du site de suivi) ; ✅ : en accepte ; (+avance) : a demandé une avance sur le site ; (Place libre) : a indiqué de la place en stock sur le site ; — : le site ne le dit pas'>Statut des stocks</th>" : ""}<th data-tri='trajet'>Temps de trajet&nbsp;<span class='o_triIcone'></span></th><th data-tri='retour' title='Horaire de retour d&#39;un convoi lancé maintenant'>Horaire de retour&nbsp;<span class='o_triIcone'></span></th><th></th></tr></thead>
            <tbody></tbody>
            <tfoot><tr class='o_convoisTotal'><td title='Total de « Mes convois » sur le site de suivi, tous les membres : ce qui te reste à livrer, ou à recevoir en négatif ; avances non comprises'>Total</td><td class='o_convoisTotalMontant'></td>${colonneStatut ? "<td></td>" : ""}<td></td><td></td><td></td></tr>
            <tr><td colspan='${colonneStatut ? 6 : 5}'><a href='#' id='o_convoisMembreAjouter'>+ Ajouter un membre à suivre</a><a href='#' id='o_convoisMembresTous' title='Ajoute d&#39;un coup tous les membres de l&#39;alliance (page Membres du jeu, lue au clic)'>+ Ajouter tous les membres</a><a href='#' id='o_convoisMembresRetirer' title='Ne plus suivre aucun membre (après confirmation)'>− Retirer tous les membres</a><a href='#' class='o_convoisPositions' title='Relit les positions des membres de l&#39;alliance, comme « Charger / Actualiser » de la Carte (un nouveau membre, une fourmilière déplacée)'>Actualiser les positions</a></td></tr></tfoot>
          </table></div>
          ${Object.keys(connus).length ? "" : "<p class='small o_convoisPositionsInconnues'>Positions des membres inconnues : « Actualiser les positions » en bas de ce tableau.</p>"}
          <p class='o_convoisLienOuaf'><a href='${Utils.echapper(OuafSuivi.site().url)}' target='_blank' rel='noopener' title='Ouvre le site de suivi, connecté avec le mot de passe enregistré (Préférences → Convois)'>Ouvrir le site de suivi des convois</a></p>
        </div>`),
      // tri par colonne : croissant, décroissant, puis ordre d'ajout (col null) ;
      // un tri gardé sur une colonne que le tableau n'a plus est ignoré
      tri = (() => {
        let colonnes = $bloc
            .find("th[data-tri]")
            .map((i, th) => th.dataset.tri)
            .get(),
          garde = Utils.lireStockage(CLE_TRI_CONVOIS, null);
        return garde && colonnes.includes(garde.col) && (garde.sens == 1 || garde.sens == -1)
          ? { col: garde.col, sens: garde.sens }
          : { col: null, sens: 1 };
      })(),
      valeurTri = (p) =>
        tri.col == "joueur" ? p.toLowerCase() : tri.col == "reste" ? net(p) : trajet(p),
      ordonnes = () =>
        !tri.col
          ? suivis
          : suivis.slice().sort((a, b) => {
              let x = valeurTri(a),
                y = valeurTri(b);
              // valeur inconnue (« ? », « — ») toujours en bas
              if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
              return tri.sens * (typeof x == "string" ? x.localeCompare(y, "fr") : x - y);
            }),
      icones = () =>
        $bloc.find("th[data-tri]").each((i, th) => {
          let actif = th.dataset.tri == tri.col;
          $(th)
            .find(".o_triIcone")
            .text(actif ? (tri.sens > 0 ? "▲" : "▼") : "⇅")
            .toggleClass("o_triActif", actif)
            .attr(
              "title",
              actif
                ? tri.sens > 0
                  ? "Trié croissant : clic pour décroissant"
                  : "Trié décroissant : clic pour l'ordre d'origine"
                : "Trier par ordre croissant",
            );
        }),
      // « Actualiser les positions » seulement quand un temps de trajet est
      // inconnu faute de position (demande du mainteneur)
      majPositions = () => {
        let inconnus = suivis.some(sansPosition);
        $bloc.find(".o_convoisPositions:not(.o_enCours)").toggle(inconnus);
        $bloc.find(".o_convoisPositionsInconnues").toggle(inconnus);
      },
      // « + Ajouter tous les membres » caché quand la liste lue à son dernier
      // clic est toute suivie (sans relire la page Membres : choix du
      // mainteneur) ; « − Retirer tous les membres » toujours là
      majTous = () => {
        let lue = Utils.lireStockage(CLE_MEMBRES_ALLIANCE_CONVOIS, null),
          moi = String(monProfil.pseudo || "").toLowerCase(),
          deja = new Set(suivis.map((p) => p.toLowerCase())),
          tous =
            !!lue &&
            lue.alliance == String(Utils.alliance).trim() &&
            Array.isArray(lue.membres) &&
            lue.membres.every(
              (p) => String(p).toLowerCase() == moi || deja.has(String(p).toLowerCase()),
            );
        $bloc.find("#o_convoisMembresTous:not(.o_enCours)").toggle(!tous);
        $bloc.find("#o_convoisMembresRetirer").toggleClass("o_convoisLienInactif", !suivis.length);
      },
      afficher = () => {
        let vides = $bloc.find(".o_convoisMembreVide").length || (suivis.length ? 0 : 1);
        $bloc
          .find("tbody")
          .html(ordonnes().map(ligne).join("") + Array(vides).fill(ligne("")).join(""));
        $bloc.find(".o_convoisTotalMontant").html(total());
        icones();
        majPositions();
        majTous();
      };
    // sous les convois en cours (dernier élément de la section)
    let $titre = $("#centre > h3").filter((i, e) => $(e).text().includes("Convois en cours")),
      $section = $titre.first().nextUntil("h3").addBack();
    if ($titre.length) $bloc.insertAfter($section.last());
    else $("#centre").append($bloc);
    afficher();
    CommerceFzzz.calerSurCadreConvoi($bloc);
    $(window).on("resize", () => CommerceFzzz.calerSurCadreConvoi($bloc));
    $bloc.on("click", ".o_triIcone", (e) => {
      let col = $(e.currentTarget).closest("th").data("tri");
      if (tri.col != col) Object.assign(tri, { col, sens: 1 });
      else if (tri.sens > 0) tri.sens = -1;
      else Object.assign(tri, { col: null, sens: 1 });
      try {
        if (tri.col) localStorage.setItem(CLE_TRI_CONVOIS, JSON.stringify(tri));
        else localStorage.removeItem(CLE_TRI_CONVOIS);
      } catch (err) {}
      afficher();
    });
    // destinataire (et montant en matériaux) écrits sans recharger la page ; le
    // joueur valide lui-même
    let preparer = (pseudo, montant = null) => {
      CommerceFzzz.remplirDestinataire(pseudo);
      if (montant == null) return;
      // place libre en stock du destinataire indiquée par le site : plafonne
      // l'envoi (mainteneur, 31/12/2026). Réservé aux testeurs pour l'instant ;
      // place inconnue (site non lu, membre sans valeur) : pas de plafond
      let placeLibre =
        Utils.estTesteur() && ouaf.places ? (ouaf.places.get(pseudo.toLowerCase()) ?? null) : null;
      CommerceFzzz.remplirMateriaux(montant, trajet(pseudo), placeLibre);
    };
    $bloc.on("click", ".o_convoisMembreDestinataire", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault();
      preparer(String($(e.currentTarget).closest("tr").data("pseudo")));
    });
    $bloc.on("click", ".o_convoisMembreMontant, a.o_convoisAvance", (e) => {
      e.preventDefault();
      preparer(
        String($(e.currentTarget).closest("tr").data("pseudo")),
        parseInt($(e.currentTarget).data("montant")) || 0,
      );
    });
    $bloc.on("change", ".o_convoisMembreChoix", (e) => {
      let p = String($(e.currentTarget).val() || "");
      if (!p || suivis.includes(p)) return;
      $(e.currentTarget).closest("tr").remove();
      suivis.push(p);
      enregistrer();
      afficher();
    });
    $bloc.on("click", ".o_convoisMembreRetirer", (e) => {
      let p = String($(e.currentTarget).closest("tr").data("pseudo"));
      suivis = suivis.filter((x) => x != p);
      enregistrer();
      afficher();
    });
    // connexion faite par l'extension (cookie de session du site), puis le
    // site s'ouvre déjà connecté ; l'onglet est ouvert au clic pour ne pas
    // être bloqué comme fenêtre surgissante
    $bloc.find(".o_convoisLienOuaf a").on("click", (e) => {
      e.preventDefault();
      let onglet = window.open("about:blank", "_blank"),
        ouvrir = () => {
          if (onglet) {
            onglet.opener = null;
            onglet.location.href = OuafSuivi.site().url;
          } else window.open(OuafSuivi.site().url, "_blank", "noopener");
        };
      OuafSuivi._connecter().then(ouvrir, (err) => {
        ouvrir();
        $.toast({
          ...TOAST_WARNING,
          text:
            err.name == "code"
              ? "Mot de passe du site de suivi à enregistrer dans Préférences → Convois : connecte-toi sur le site."
              : "Connexion automatique impossible : connecte-toi sur le site.",
        });
      });
    });
    $bloc.find("#o_convoisMembreAjouter").on("click", (e) => {
      e.preventDefault();
      if ($bloc.find(".o_convoisMembreVide").length) return;
      $bloc.find("tbody").append(ligne(""));
    });
    // membres de l'alliance lus au clic (règles s5), moi et ceux déjà suivis exceptés
    $bloc.find("#o_convoisMembresTous").on("click", (e) => {
      e.preventDefault();
      let $lien = $(e.currentTarget);
      if ($lien.hasClass("o_enCours")) return;
      $lien.addClass("o_enCours").text("Lecture des membres…");
      PartageChasses.tdcMembres(true)
        .then((tdc) => {
          let membres = Object.keys(tdc || {});
          if (!membres.length) throw new Error("liste des membres illisible");
          try {
            localStorage.setItem(
              CLE_MEMBRES_ALLIANCE_CONVOIS,
              JSON.stringify({ alliance: String(Utils.alliance).trim(), membres }),
            );
          } catch (err) {}
          let moi = String(monProfil.pseudo || "").toLowerCase(),
            deja = new Set(suivis.map((p) => p.toLowerCase())),
            nouveaux = membres
              .filter((p) => p && p.toLowerCase() != moi && !deja.has(p.toLowerCase()))
              .sort((a, b) => a.localeCompare(b, "fr", { sensitivity: "base" }));
          if (!nouveaux.length) return;
          $bloc.find(".o_convoisMembreVide").remove();
          suivis.push(...nouveaux);
          enregistrer();
          afficher();
        })
        .catch((err) =>
          $.toast({
            ...TOAST_ERROR,
            text: `Membres non ajoutés : ${Utils.echapper((err && err.message) || "lecture impossible")}`,
          }),
        )
        .then(() => {
          $lien.removeClass("o_enCours").text("+ Ajouter tous les membres");
          majTous();
        });
    });
    $bloc.find("#o_convoisMembresRetirer").on("click", (e) => {
      e.preventDefault();
      if (!suivis.length || !confirm(`Ne plus suivre les ${suivis.length} membre(s) du tableau ?`))
        return;
      suivis = [];
      $bloc.find(".o_convoisMembreVide").remove();
      enregistrer();
      afficher();
    });
    // case de mon profil sur le site : cochée ou décochée au clic, et cochée quand ma place
    // libre en stock passe à 0 ; en rouge cochée, comme un membre qui ne veut pas de convois
    let $moi = $bloc.find("#o_convoisSansReceptionMoi"),
      etatMoi = (texte, classe = "", titre = "") =>
        $bloc
          .find(".o_convoisMoiEtat")
          .text(texte)
          .attr("title", titre)
          .removeClass("o_convoisMoiOk o_convoisMoiErreur")
          .addClass(classe),
      cocherMoi = (/** @type {Boolean} */ coche) => {
        $moi.prop("checked", coche);
        $bloc.find(".o_convoisMoi").toggleClass("o_convoisActif", coche);
      },
      ecrireMoi = (/** @type {Boolean} */ voulu, placeVide = false) => {
        cocherMoi(voulu);
        $moi.prop("disabled", true);
        etatMoi("enregistrement…");
        return ProfilConvois.choisirSansReception(voulu)
          .then(
            (garde) => {
              cocherMoi(garde);
              etatMoi(
                placeVide
                  ? "cochée sur le site : ta place libre est passée à 0"
                  : "enregistré sur le site",
                "o_convoisMoiOk",
              );
              Journal.info(
                "Suivi des convois",
                `« Je ne souhaite pas recevoir de convois » ${garde ? "cochée" : "décochée"} sur le site${placeVide ? " : place libre en stock passée à 0" : ""}`,
              );
              return true;
            },
            (err) => {
              cocherMoi(!voulu);
              etatMoi(`non enregistré : ${erreurSite(err)}`, "o_convoisMoiErreur");
              Journal[
                ["session", "code", "reseau", "permission"].includes(err && err.name)
                  ? "info"
                  : "erreur"
              ](
                "Suivi des convois",
                "« Je ne souhaite pas recevoir de convois » non enregistrée sur le site",
                err && err.message,
              );
              return false;
            },
          )
          .then((/** @type {Boolean} */ ok) => {
            $moi.prop("disabled", false);
            return ok;
          });
      },
      // message une fois par passage à 0 : le joueur passe en « ne veut pas de convois »
      // (coché par le site, règle DonLapatte du 21/12, ou par l'extension) et pense
      // rarement à décocher ensuite ; exception voulue à la règle du 21/11 (1.149.1) sur
      // les notifications des convois. Réservé aux testeurs pour l'instant (1.197.0) :
      // les autres joueurs ne voient rien (comportement de la 1.196.1). Au milieu de
      // l'écran plutôt qu'en coin (mainteneur, 31/12/2026, pour être sûr qu'il le voie),
      // croix de 44 px au doigt, disparaît seul après 15 s s'il n'a pas été fermé.
      prevenirPlaceVidee = () => {
        if (!Utils.estTesteur()) return;
        if (document.getElementById("o_messagePlaceVidee")) return; // une seule à la fois
        let minuterie,
          fermer = () => {
            clearTimeout(minuterie);
            $message.remove();
          },
          $message = $(
            `<div id='o_messagePlaceVidee' role='alert'><button type='button' class='o_messageCentralCroix' title='Fermer' aria-label='Fermer'>×</button><div class='o_messageCentralTitre'>Site de suivi des convois</div><div class='o_messageCentralTexte'>Ta place libre en stock est tombée à 0 : ton compte est passé en « Je ne souhaite pas recevoir de convois », tes camarades ne te livrent plus. Décoche la case dans le Récapitulatif quand tu as de nouveau de la place en stock.</div></div>`,
          );
        $message.find(".o_messageCentralCroix").on("click", fermer);
        minuterie = setTimeout(fermer, 15000);
        $("body").append($message);
      },
      // règle du mainteneur (21/12/2026) : ma place libre passée d'un montant à 0, je ne
      // veux plus de convois ; vue à l'ouverture (convois reçus déduits par le site) ou
      // après « Retirer ». Notée une fois la case écrite : un échec réessaie à l'ouverture.
      placeVue = (/** @type {Number} */ place) => {
        if (!ProfilConvois.placeVidee(place)) return ProfilConvois.noterPlace(place);
        // déjà cochée (par le site) : juste prévenir ; sinon l'extension coche sur le site
        if ($moi.prop("checked")) {
          prevenirPlaceVidee();
          return ProfilConvois.noterPlace(place);
        }
        ecrireMoi(true, true).then((ok) => {
          if (!ok) return;
          prevenirPlaceVidee();
          ProfilConvois.noterPlace(place);
        });
      };
    $moi.on("change", () => ecrireMoi($moi.prop("checked")));
    // ma demande d'avance sur le site : lue avec les autres, publiée ou retirée au clic
    let $demande = $bloc.find(".o_convoisDemande"),
      maDemande = null,
      etatDemande = (texte, classe = "", titre = "") =>
        $demande
          .find(".o_convoisDemandeEtat")
          .text(texte)
          .attr("title", titre)
          .removeClass("o_convoisMoiOk o_convoisMoiErreur")
          .addClass(classe),
      majDemande = (/** @type {Number|null} */ montant, message = "", classe = "") => {
        maDemande = montant;
        // aux couleurs de l'avance dans le tableau, tant qu'une demande avec montant est en cours
        $demande.toggleClass("o_convoisActif", montant > 0);
        $demande.find("input").prop("disabled", false);
        $demande.find(".o_convoisRetirerDemande").prop("disabled", montant == null);
        if (montant) $demande.find(".o_convoisDemandeMontant").val(numeral(montant).format());
        etatDemande(
          message ||
            (montant == null
              ? "aucune demande en cours"
              : `en cours : ${montant ? numeral(montant).format() : "sans montant"}`),
          classe,
        );
      },
      envoyerDemande = (/** @type {Number|null} */ montant) => {
        $demande.find("input").prop("disabled", true);
        etatDemande("envoi…");
        OuafSuivi.demanderAvance(montant).then(
          (r) => {
            ouaf.avances = r.demandes;
            ouaf.places = r.places;
            afficher();
            majDemande(
              r.maDemande,
              montant == null
                ? "demande retirée du site"
                : `demande de ${numeral(r.maDemande).format()} publiée sur le site`,
              "o_convoisMoiOk",
            );
            Journal.info(
              "Suivi des convois",
              montant == null
                ? "demande d'avance retirée"
                : `demande d'avance de ${montant} publiée`,
            );
          },
          (err) => {
            majDemande(maDemande, `non enregistrée : ${erreurSite(err)}`, "o_convoisMoiErreur");
            Journal[
              ["session", "code", "reseau", "permission"].includes(err && err.name)
                ? "info"
                : "erreur"
            ](
              "Suivi des convois",
              `demande d'avance non ${montant == null ? "retirée" : "publiée"}`,
              err && err.message,
            );
          },
        );
      },
      demander = () => {
        // \s couvre aussi les espaces insécables (« 1 000 » écrit à la française)
        let texte = String($demande.find(".o_convoisDemandeMontant").val() || "").replace(
            /\s/g,
            "",
          ),
          montant = /^\d+$/.test(texte) ? parseInt(texte, 10) : NaN;
        if (!(montant > 0)) etatDemande("montant à indiquer (nombre entier)", "o_convoisMoiErreur");
        else envoyerDemande(montant);
      };
    $demande.on("click", ".o_convoisDemander", demander);
    $demande.on("keydown", ".o_convoisDemandeMontant", (e) => {
      if (e.key == "Enter") {
        e.preventDefault();
        demander();
      }
    });
    $demande.on("click", ".o_convoisRetirerDemande", () => envoyerDemande(null));
    // ma place libre en stock (profil du site) : lue à l'ouverture, écrite au clic
    let $place = $bloc.find(".o_convoisPlace"),
      maPlace = 0,
      etatPlace = (texte, classe = "", titre = "") =>
        $place
          .find(".o_convoisPlaceEtat")
          .text(texte)
          .attr("title", titre)
          .removeClass("o_convoisMoiOk o_convoisMoiErreur")
          .addClass(classe),
      majPlace = (/** @type {Number} */ montant, message = "", classe = "") => {
        maPlace = montant;
        $place.toggleClass("o_convoisActif", montant > 0);
        $place.find("input").prop("disabled", false);
        $place.find(".o_convoisRetirerPlace").prop("disabled", !montant);
        $place.find(".o_convoisPlaceMontant").val(montant ? numeral(montant).format() : "");
        etatPlace(
          message ||
            (montant ? `indiquée : ${numeral(montant).format()}` : "aucune place indiquée"),
          classe,
        );
      },
      envoyerPlace = (/** @type {Number} */ montant) => {
        $place.find("input").prop("disabled", true);
        etatPlace("enregistrement…");
        ProfilConvois.choisirPlace(montant).then(
          (garde) => {
            placeVue(garde);
            majPlace(
              garde,
              garde
                ? `place de ${numeral(garde).format()} enregistrée sur le site`
                : "place retirée du site",
              "o_convoisMoiOk",
            );
            Journal.info(
              "Suivi des convois",
              garde
                ? `place libre en stock de ${garde} enregistrée`
                : "place libre en stock retirée",
            );
          },
          (err) => {
            majPlace(maPlace, `non enregistrée : ${erreurSite(err)}`, "o_convoisMoiErreur");
            Journal[
              ["session", "code", "reseau", "permission"].includes(err && err.name)
                ? "info"
                : "erreur"
            ](
              "Suivi des convois",
              `place libre en stock non ${montant ? "enregistrée" : "retirée"}`,
              err && err.message,
            );
          },
        );
      },
      indiquerPlace = () => {
        // \s couvre aussi les espaces insécables (« 1 000 » écrit à la française)
        let texte = String($place.find(".o_convoisPlaceMontant").val() || "").replace(/\s/g, ""),
          montant = /^\d+$/.test(texte) ? parseInt(texte, 10) : NaN;
        if (!(montant > 0)) etatPlace("montant à indiquer (nombre entier)", "o_convoisMoiErreur");
        else envoyerPlace(montant);
      };
    $place.on("click", ".o_convoisIndiquerPlace", indiquerPlace);
    $place.on("keydown", ".o_convoisPlaceMontant", (e) => {
      if (e.key == "Enter") {
        e.preventDefault();
        indiquerPlace();
      }
    });
    $place.on("click", ".o_convoisRetirerPlace", () => envoyerPlace(0));
    // positions relues au clic seulement (règles s5), comme le bouton de la Carte
    $bloc.on("click", ".o_convoisPositions", (e) => {
      e.preventDefault();
      let $lien = $(e.currentTarget);
      if ($lien.hasClass("o_enCours")) return;
      $lien.addClass("o_enCours").text("Actualisation des positions…");
      PageAlliance.actualiserPositions((faits, total) =>
        $lien.text(`Actualisation des positions… (${faits}/${total})`),
      )
        .then(
          ({ members }) => {
            for (let p in connus) delete connus[p];
            members.forEach((m) => {
              if (m.pseudo && m.pseudo != monProfil.pseudo) connus[m.pseudo] = m;
            });
            $bloc.find(".o_convoisPositionsInconnues").remove();
            afficher();
          },
          (err) =>
            $.toast({
              ...TOAST_ERROR,
              text: `Positions non mises à jour : ${Utils.echapper((err && err.message) || "lecture impossible")}`,
            }),
        )
        .then(() => {
          $lien.removeClass("o_enCours").text("Actualiser les positions");
          majPositions();
        });
    });
    // heure de retour : recalculée toutes les 30 s (affichage seulement)
    setInterval(() => {
      $bloc.find("tr[data-pseudo]").each((i, tr) => {
        let t = trajet(String($(tr).data("pseudo")));
        if (t != null)
          $(tr)
            .find(".o_convoisMembreRetour")
            .text(Horloge.clic().add(t, "s").format("DD/MM HH:mm"));
      });
    }, 30000);
    // le site est lu à l'ouverture de la page, puis après chaque convoi que le
    // joueur y enregistre (EVENEMENT_CONVOI_ENREGISTRE) ; ses lectures partent
    // ensemble et le bloc ne s'affiche qu'une fois toutes revenues, avec le temps
    // de chargement (mainteneur, 15/12/2026 : « tout afficher quand tout est prêt »)
    let lue = false,
      derniere = 0,
      minuteur = null,
      $chargement = $bloc.find(".o_convoisChargement"),
      secondes = (/** @type {Number} */ ms) => Utils.decimal(ms / 1000, 1),
      lireSite = () =>
        OuafSuivi.lireCode().then((code) => {
          if (!code) {
            ouaf.etat = "code";
            clearInterval(minuteur);
            $chargement.hide();
            etatMoi("—", "", erreurSite({ name: "code" }));
            etatDemande("—", "", erreurSite({ name: "code" }));
            etatPlace("—", "", erreurSite({ name: "code" }));
            return afficher();
          }
          let premiere = !lue,
            numero = ++derniere,
            debut = performance.now(),
            durees = [],
            // résultat et durée de chaque lecture, réussie ou non
            mesurer = (/** @type {String} */ nom, /** @type {Promise<any>} */ p) =>
              p.then(
                (v) => (durees.push([nom, performance.now() - debut]), { ok: true, v }),
                (e) => (durees.push([nom, performance.now() - debut]), { ok: false, e }),
              ),
            lectures = {
              connexion: mesurer("Connexion", OuafSuivi.connecter()),
              mes: mesurer("Mes convois", OuafSuivi.mesConvois()),
              avances: mesurer("Avances", OuafSuivi.lireAvances()),
              // mon profil ne change pas avec un convoi : lu une fois, à l'ouverture
              moi: premiere ? mesurer("Mon profil", ProfilConvois.indications()) : null,
              // Soldes relus à chaque convoi (quand une marque est cochée) : une livraison
              // vide la place d'un membre, que le site passe alors en « ne veut pas de
              // convois » (DonLapatte, 21/12 ; la place reçue est déduite, règle du 16/12).
              // Réservé aux testeurs pour l'instant (1.197.0) : les autres ne lisent Soldes
              // qu'à l'ouverture, comme en 1.196.1.
              soldes:
                refusSignale && (Utils.estTesteur() || premiere)
                  ? mesurer("Soldes", OuafSuivi.lireSoldes())
                  : null,
            },
            cles = Object.keys(lectures).filter((k) => lectures[k]),
            attente = () =>
              `${premiere ? "Chargement" : "Actualisation"} du site de suivi… ${Math.floor((performance.now() - debut) / 1000)} s`;
          lue = true;
          clearInterval(minuteur);
          $chargement.attr("title", "").text(attente()).show();
          // compteur affiché seulement : aucune requête
          minuteur = setInterval(() => $chargement.text(attente()), 1000);
          return Promise.all(cles.map((k) => lectures[k])).then((resultats) => {
            let r = Object.fromEntries(cles.map((k, i) => [k, resultats[i]])),
              aJour = numero == derniere;
            if (r.moi) {
              if (r.moi.ok) {
                cocherMoi(r.moi.v.sansReception);
                $moi.prop("disabled", false);
                etatMoi("");
                if (r.moi.v.place == null)
                  etatPlace("—", "", "Le site de suivi ne donne pas encore la place en stock");
                else {
                  majPlace(r.moi.v.place);
                  placeVue(r.moi.v.place);
                }
              } else {
                etatMoi("?", "", erreurSite(r.moi.e));
                etatPlace("?", "", erreurSite(r.moi.e));
              }
            }
            // une lecture plus récente est partie (convoi enregistré entre-temps) : elle l'emporte
            if (aJour) {
              if (r.soldes) {
                // soldes pas encore calculés sur le site : « Mes convois » seul
                if (r.soldes.ok) ouaf.soldes = r.soldes.v.size ? r.soldes.v : null;
                else
                  Journal.info(
                    "Convois",
                    "page Soldes du site non lue : choix « ne veut pas de convois » d'après « Mes convois »",
                    r.soldes.e && r.soldes.e.message,
                  );
              }
              if (r.avances.ok) {
                ouaf.avances = r.avances.v.demandes;
                ouaf.places = r.avances.v.places;
                majDemande(r.avances.v.maDemande);
              } else {
                Journal.info(
                  "Convois",
                  "demandes d'avance du site non lues",
                  r.avances.e && r.avances.e.message,
                );
                etatDemande("?", "", erreurSite(r.avances.e));
              }
              if (r.mes.ok)
                Object.assign(ouaf, {
                  etat: "ok",
                  restes: r.mes.v.restes,
                  receptions: r.mes.v.receptions,
                  total: r.mes.v.total,
                  membres: r.mes.v.membres,
                  sansReception: r.mes.v.sansReception,
                });
              else Object.assign(ouaf, { etat: "erreur", erreur: erreurSite(r.mes.e) });
              clearInterval(minuteur);
              let duree = Math.max(0, ...durees.map((d) => d[1]));
              $chargement
                .text(
                  r.mes.ok
                    ? `Site de suivi lu en ${secondes(duree)} s`
                    : `Site de suivi : échec après ${secondes(duree)} s`,
                )
                .attr(
                  "title",
                  `${durees
                    .sort((a, b) => a[1] - b[1])
                    .map(([nom, ms]) => `${nom} : ${secondes(ms)} s`)
                    .join(" · ")} (depuis le début du chargement ; tout s'affiche à la dernière)`,
                );
            }
            afficher();
            if (aJour && !r.mes.ok) CommerceFzzz.signalerSuiviOuaf(ouaf.erreur);
          });
        });
    lireSite();
    $(document).on(EVENEMENT_CONVOI_ENREGISTRE, () => lireSite());
  }
  /**
   * Premier envoi sans mot de passe : ouvre Préférences → Convois, sur le champ
   * du mot de passe du site de suivi.
   *
   * @static
   * @method ouvrirParametresOuaf
   */
  static ouvrirParametresOuaf() {
    $.toast({
      ...TOAST_INFO,
      text: "Renseigne d'abord le mot de passe du site de suivi (Préférences → Convois), puis relance l'envoi.",
      hideAfter: 8000,
    });
    BoiteParametre.ouvrirOnglet("Convois");
    setTimeout(() => $("#o_ouafCode").trigger("focus").addClass("o_champSignale"), 400);
  }
  /**
   * Texte d'un convoi : la ligne en gras puis ce qui suit jusqu'au saut de
   * ligne (heure de retour), sans le lien « Annuler » ni les ajouts Fzzz.
   * Les icônes de ressources sont remplacées par leur nom.
   *
   * @static
   * @method texte
   */
  static texte(elt) {
    let $clone = $(elt).clone();
    $clone.find(".o_ouafLigne").remove();
    $clone.find("img").each((i, img) => {
      let alt = (img.getAttribute("alt") || "").replace(/^materiaux$/i, "matériaux");
      $(img).replaceWith(" " + alt + " ");
    });
    let morceaux = [$clone.text()];
    for (let n = elt.nextSibling; n && n.nodeName != "BR"; n = n.nextSibling) {
      if (n.nodeName == "A" && /annuler=/.test(n.getAttribute("href") || "")) continue;
      morceaux.push(n.textContent);
    }
    return morceaux
      .join("")
      .replace(/\s+/g, " ")
      .replace(/^\s*-\s*/, "")
      .replace(/(\s*-)+\s*$/, "")
      .replace(/(\s-)+\s-/g, " -")
      .trim();
  }
  /**
   * @static
   * @method copier
   */
  static copier(texte, message) {
    let ecrire =
      navigator.clipboard && navigator.clipboard.writeText
        ? navigator.clipboard.writeText(texte)
        : Promise.reject(new Error("presse-papier indisponible"));
    ecrire.then(
      () => $.toast({ ...TOAST_SUCCESS, text: message }),
      () => MessagerieFzzz._copieManuelle(texte),
    );
  }
}

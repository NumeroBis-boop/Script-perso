// @ts-check
/*
 * VerifConvois.js
 * Vérification des convois (page Convois, au clic) : l'historique du site de
 * suivi rapproché des convois arrivés dans la Messagerie du jeu.
 **********************************************************************/

const JOURNAL_VERIF_CONVOIS = "Vérification des convois";
// conversations de convoi déjà lues (par joueur) : {joueur, conversations: {id: {cle, messages}}}
const CLE_VERIF_CONVOIS = "fzzz_verifConvois";
// le jeu efface une conversation lue au bout de 7 jours
const VERIF_JOURS = 7;
const VERIF_JOUR = 86400000;
// un convoi arrive dans les 24 h de sa déclaration
const VERIF_DELAI_MAX = VERIF_JOUR;
// heure du message : la minute d'arrivée, secondes coupées
const VERIF_AVANT = 60000;
// convoi prévu et avance d'un même convoi, déclarés ensemble par l'extension
const VERIF_SIMULTANES = 2000;
// au-delà de l'arrivée attendue, un convoi sans message n'est plus « en route »
const VERIF_MARGE_ROUTE = 30 * 60000;
// historique entier, sans filtre connu : plus long à venir que les autres lectures
const VERIF_DELAI_HISTORIQUE = 20000;
// gravité des états, de la plus forte à la plus faible (ordre du tableau)
const VERIF_GRAVITES = ["anomalie", "nonverifie", "attention", "route", "ok"];

/**
 * Vérification des convois : pour les 7 derniers jours, chaque convoi ou
 * avance déclaré sur le site de suivi (GET /api/historique, les deux sens)
 * est rapproché d'un message « Convoi reçu de … » ou « Convoi livré à … » de
 * la Messagerie (même expéditeur, même destinataire, même montant nourriture +
 * matériaux, arrivé dans les 24 h). Le site ne garde ni le numéro du convoi
 * dans le jeu ni son heure d'arrivée : le rapprochement se fait par le
 * montant et l'ordre des heures. Tout est lu au clic du joueur (règles s5).
 *
 * @class VerifConvois
 */
class VerifConvois {
  /**
   * Déclarations du joueur dans l'historique du site, ses annulations
   * appliquées : une annulation retire la dernière déclaration de même montant
   * entre les mêmes joueurs, sinon les dernières dont la somme fait son montant
   * (« Annuler l'envoi » du site remet à 0 tout l'envoyé d'une ligne).
   * « Remplacée par … » (fusion des avances, ancien fonctionnement du site
   * jusqu'au 18/11/2026) n'est pas une annulation.
   *
   * @static
   * @method historique
   * @param {Array<any>} lignes lignes de /api/historique
   * @param {String} moi
   * @return {{declarations: Array<any>, annulees: Array<any>, nonRapprochees: Number}}
   */
  static historique(lignes, moi) {
    let m = String(moi).toLowerCase(),
      /** @type {Array<any>} */ declarations = [],
      /** @type {Array<any>} */ annulees = [],
      nonRapprochees = 0,
      lues = (Array.isArray(lignes) ? lignes : [])
        .map((l) => ({
          t: moment.utc(String((l && l.quand) || ""), moment.ISO_8601).valueOf(),
          action: String((l && l.action) || ""),
          de: String((l && l.de) || ""),
          vers: String((l && l.vers) || ""),
          montant: Math.round(Number(l && l.montant) || 0),
          detail: String((l && l.detail) || ""),
        }))
        .filter(
          (l) =>
            isFinite(l.t) &&
            l.montant > 0 &&
            (l.de.toLowerCase() == m) != (l.vers.toLowerCase() == m),
        )
        .sort((a, b) => a.t - b.t);
    for (let l of lues) {
      let base = l.action.replace(/_annule$/, "");
      if (base != "convoi" && base != "avance") continue;
      if (l.action == base) {
        declarations.push({ ...l, partenaire: VerifConvois._partenaire(l, m) });
        continue;
      }
      if (/rempla/i.test(l.detail)) continue;
      let memes = declarations.filter(
          (d) => d.action == base && VerifConvois.paire(d) == VerifConvois.paire(l) && d.t <= l.t,
        ),
        k = memes.map((d) => d.montant).lastIndexOf(l.montant),
        pris = k >= 0 ? [memes[k]] : null;
      if (!pris) {
        let somme = 0,
          /** @type {Array<any>} */ suite = [];
        for (let d of [...memes].reverse()) {
          somme += d.montant;
          suite.push(d);
          if (somme == l.montant) pris = suite;
          if (somme >= l.montant) break;
        }
      }
      if (!pris) {
        nonRapprochees++;
        continue;
      }
      pris.forEach((d) => {
        declarations.splice(declarations.indexOf(d), 1);
        annulees.push(d);
      });
    }
    return { declarations, annulees, nonRapprochees };
  }
  /**
   * @private
   * @static
   * @param {{de: String, vers: String}} l
   * @param {String} moi en minuscules
   */
  static _partenaire(l, moi) {
    return l.de.toLowerCase() == moi ? l.vers : l.de;
  }
  /**
   * Clé expéditeur → destinataire, sans casse.
   *
   * @static
   * @method paire
   * @param {{de: String, vers: String}} l
   * @return {String}
   */
  static paire(l) {
    return `${l.de.toLowerCase()}>${l.vers.toLowerCase()}`;
  }
  /**
   * Quantités de nourriture et de matériaux d'un texte où chaque icône est
   * écrite « [nourriture] » ou « de nourriture » ; null sans aucune quantité.
   *
   * @static
   * @method quantites
   * @param {String} texte
   * @return {{nourriture: Number, materiaux: Number}|null}
   */
  static quantites(texte) {
    let q = { nourriture: 0, materiaux: 0 },
      vu = false,
      motif = /(\d+(?:[\s  .]\d{3})*)\s*(?:\[|de\s+)(nourriture|mat[ée]riaux)\b/gi,
      m;
    while ((m = motif.exec(String(texte)))) {
      let n = parseInt(m[1].replace(/\D/g, "")) || 0;
      if (/^n/i.test(m[2])) q.nourriture += n;
      else q.materiaux += n;
      vu = true;
    }
    return vu ? q : null;
  }
  /**
   * Conversations de convoi de la liste de la Messagerie.
   *
   * @static
   * @method conversations
   * @param {any} $racine document ou page lue
   * @param {String} moi
   * @return {Array<{id: Number, de: String, vers: String, totaux: {nourriture: Number, materiaux: Number}|null, derniere: Number|null, cle: String, nonLue: Boolean}>}
   */
  static conversations($racine, moi) {
    return $racine
      .find("tr.en_tete_message[id^='conversation_']")
      .get()
      .map((/** @type {Element} */ elt) => {
        let $ligne = $(elt),
          c = MessagerieFzzz.categorie($ligne);
        if (!c || c.nom != "convoi") return null;
        let $titre = $ligne.find(".intitule_message").first().clone();
        $titre
          .find("img")
          .each((i, img) =>
            $(img).replaceWith(` [${img.getAttribute("alt") || img.getAttribute("title") || ""}] `),
          );
        let titre = $titre.text().replace(/\s+/g, " ").trim(),
          p = titre.match(/convoi\s+(reçu de|livré à)\s+(.+?)\s*:/i);
        if (!p) return null;
        // heure de la liste : « 11h31 » (aujourd'hui), « hier 20h49 », « lundi 23h16 », « 26 novembre 19h44 »
        let heure = $ligne
            .children(".td_objet")
            .children("span")
            .first()
            .text()
            .replace(/\s+/g, " ")
            .trim(),
          date = ExportRapports.date(
            /^\d{1,2}\s*h\s*\d{2}$/i.test(heure) ? `aujourd'hui ${heure}` : heure,
          ),
          recu = /^reçu/i.test(p[1]);
        return {
          id: parseInt((elt.id.match(/\d+/) || ["0"])[0]),
          de: recu ? p[2] : moi,
          vers: recu ? moi : p[2],
          totaux: VerifConvois.quantites(titre.slice(titre.indexOf(":"))),
          derniere: date ? moment(date, "YYYY-MM-DD HH:mm").valueOf() : null,
          // le titre (total) et l'heure changent à chaque convoi ajouté à la conversation
          cle: `${titre}|${date || heure}`,
          nonLue: $ligne.children(".td_objet").children(".nbr_mess_non_lus_conv").length > 0,
        };
      })
      .filter((c) => c && c.id);
  }
  /**
   * Convois d'une conversation lue (ExportRapports.messages).
   *
   * @static
   * @method convois
   * @param {Array<{id: Number, date: String, rc?: String, texte: String}>} messages
   * @return {{convois: Array<{id: Number, t: Number, nourriture: Number, materiaux: Number}>, illisibles: Number}}
   */
  static convois(messages) {
    let illisibles = 0,
      convois = messages
        .map((m) => {
          let q = VerifConvois.quantites(m.rc || m.texte),
            t = m.date ? moment(m.date, "YYYY-MM-DD HH:mm").valueOf() : NaN;
          if (!q || !isFinite(t)) {
            illisibles++;
            return null;
          }
          return { id: m.id, t, nourriture: q.nourriture, materiaux: q.materiaux };
        })
        .filter(Boolean);
    return { convois: /** @type {Array<any>} */ (convois), illisibles };
  }
  /**
   * Rapprochement des déclarations du site et des messages de la Messagerie,
   * par passes successives (un message ne sert qu'une fois) :
   * 1. même montant, arrivé dans les 24 h de la déclaration ;
   * 2. déclarations simultanées (convoi prévu + avance) dont la somme fait le montant ;
   * 3. même montant, arrivé dans les 24 h avant la déclaration (notée après coup) ;
   * 4. déclaration annulée sur le site, mais convoi arrivé ;
   * 5. même expéditeur et destinataire, montant différent.
   * À chaque passe, les déclarations de la période passent avant celles des 24 h d'avant.
   * Restent les déclarations sans message (en route, ou absentes) et les
   * messages sans déclaration. Une déclaration sans message dont la
   * conversation n'a pas pu être lue (échouees) n'est pas vérifiée : son
   * message peut y être. Seuls les convois de la période sont rendus.
   *
   * @static
   * @method rapprocher
   * @param {{declarations: Array<any>, annulees?: Array<any>, messages: Array<any>, moi: String, maintenant: Number, debut: Number,
   *   enCours?: Array<{vers: String, montant: Number, arrivee: Number}>, trajet?: (partenaire: String) => Number|null,
   *   echouees?: Array<{de: String, vers: String, derniere: Number|null}>}} d
   *   messages : {t, de, vers, montant} ; enCours : mes convois en route sur la page Convois ; trajet : durée (ms), null si inconnue ;
   *   echouees : conversations de convoi que la Messagerie n'a pas laissé lire
   * @return {Array<{etat: String, gravite: String, sens: String, joueur: String, type: String, montant: Number, recu: Number|null,
   *   declare: Number|null, arrive: Number|null, attendue: Number|null}>}
   */
  static rapprocher(d) {
    let moi = d.moi.toLowerCase(),
      bas = d.debut - VERIF_DELAI_MAX,
      par = (/** @type {any} */ a, /** @type {any} */ b) => a.t - b.t,
      decl = d.declarations.filter((x) => x.t >= bas).sort(par),
      // le jeu supprime les conversations lues au bout de 7 jours : une déclaration d'avant la période
      // a pu perdre son message, elle ne prend que ceux qu'aucune déclaration de la période ne prend
      periodeDabord = (/** @type {Array<any>} */ l) => [
        ...l.filter((x) => x.t >= d.debut),
        ...l.filter((x) => x.t < d.debut),
      ],
      ordre = periodeDabord(decl),
      annulees = periodeDabord((d.annulees || []).filter((x) => x.t >= bas).sort(par)),
      libres = d.messages.filter((x) => x.t >= bas).sort(par),
      /** @type {Array<{decl: Array<any>, msg: any, etat: String}>} */
      paires = [],
      /** @type {Set<any>} */
      faites = new Set(),
      prendre = (
        /** @type {Array<any>} */ ds,
        /** @type {any} */ m,
        /** @type {String} */ etat,
      ) => {
        ds.forEach((x) => faites.add(x));
        libres.splice(libres.indexOf(m), 1);
        paires.push({ decl: ds, msg: m, etat });
      },
      memePaire = (/** @type {any} */ x, /** @type {any} */ m) =>
        VerifConvois.paire(x) == VerifConvois.paire(m),
      apres = (/** @type {Number} */ t, /** @type {any} */ m) =>
        m.t >= t - VERIF_AVANT && m.t <= t + VERIF_DELAI_MAX;
    for (let x of ordre) {
      let m = libres.find((m) => memePaire(x, m) && m.montant == x.montant && apres(x.t, m));
      if (m) prendre([x], m, "recu");
    }
    ordre.forEach((x) => {
      if (faites.has(x)) return;
      let groupe = [
        x,
        ...decl
          .slice(decl.indexOf(x) + 1)
          .filter((y) => !faites.has(y) && memePaire(x, y) && y.t - x.t <= VERIF_SIMULTANES),
      ];
      if (groupe.length < 2) return;
      let somme = groupe.reduce((s, y) => s + y.montant, 0),
        m = libres.find((m) => memePaire(x, m) && m.montant == somme && apres(x.t, m));
      if (m) prendre(groupe, m, "recu");
    });
    for (let x of ordre) {
      if (faites.has(x)) continue;
      let avant = libres.filter(
        (m) =>
          memePaire(x, m) &&
          m.montant == x.montant &&
          m.t < x.t - VERIF_AVANT &&
          m.t >= x.t - VERIF_DELAI_MAX,
      );
      if (avant.length) prendre([x], avant[avant.length - 1], "apres");
    }
    for (let x of annulees) {
      let m = libres.find((m) => memePaire(x, m) && m.montant == x.montant && apres(x.t, m));
      if (m) prendre([x], m, "annule");
    }
    for (let x of ordre) {
      if (faites.has(x)) continue;
      let m = libres.find((m) => memePaire(x, m) && apres(x.t, m));
      if (m) prendre([x], m, "different");
    }
    // durée observée entre déclaration et arrivée, par expéditeur et destinataire
    /** @type {Object<string, Array<Number>>} */
    let ecarts = {};
    paires
      .filter((p) => p.etat == "recu")
      .forEach((p) => {
        let k = VerifConvois.paire(p.msg);
        (ecarts[k] = ecarts[k] || []).push(p.msg.t - p.decl[0].t);
      });
    let mediane = (/** @type {Array<Number>} */ v) => {
        let s = [...v].sort((a, b) => a - b);
        return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
      },
      enCours = [...(d.enCours || [])],
      type = (/** @type {Array<any>} */ ds) =>
        [...new Set(ds.map((x) => x.action))]
          .sort()
          .map((a) => (a == "convoi" ? "Convoi" : "Avance"))
          .join(" + ")
          .replace("Avance + Convoi", "Convoi + avance"),
      /** @type {Array<any>} */
      lignes = [],
      ligne = (/** @type {any} */ x, /** @type {Object} */ reste) => ({
        sens: x.de.toLowerCase() == moi ? "envoye" : "recu",
        joueur: x.de.toLowerCase() == moi ? x.vers : x.de,
        recu: null,
        declare: null,
        arrive: null,
        attendue: null,
        ...reste,
      });
    for (let p of paires) {
      if (Math.max(p.msg.t, p.decl[0].t) < d.debut) continue;
      let etat = p.etat;
      lignes.push(
        ligne(p.msg, {
          etat,
          gravite: etat == "recu" || etat == "apres" ? "ok" : "anomalie",
          type: type(p.decl),
          montant: p.decl.reduce((s, y) => s + y.montant, 0),
          recu: p.msg.montant,
          declare: p.decl[0].t,
          arrive: p.msg.t,
        }),
      );
    }
    decl.forEach((x, i) => {
      if (faites.has(x)) return;
      // convoi prévu + avance d'un même convoi : une seule ligne
      let groupe = [
        x,
        ...decl
          .slice(i + 1)
          .filter((y) => !faites.has(y) && memePaire(x, y) && y.t - x.t <= VERIF_SIMULTANES),
      ];
      groupe.forEach((y) => faites.add(y));
      if (x.t < d.debut) return;
      let montant = groupe.reduce((s, y) => s + y.montant, 0),
        base = { type: type(groupe), montant, declare: x.t },
        route =
          x.de.toLowerCase() == moi
            ? enCours.find(
                (c) => c.vers.toLowerCase() == x.vers.toLowerCase() && c.montant == montant,
              )
            : null;
      if (route) {
        enCours.splice(enCours.indexOf(route), 1);
        lignes.push(
          ligne(x, { ...base, etat: "route", gravite: "route", attendue: route.arrivee }),
        );
        return;
      }
      // son message peut être dans une conversation de la paire qui n'a pas été lue (refus 429…) :
      // elle contient les convois arrivés jusqu'à sa dernière heure, ceux notés après coup compris
      let nonLue = (d.echouees || []).some(
          (c) => memePaire(x, c) && (c.derniere == null || c.derniere >= x.t - VERIF_DELAI_MAX),
        ),
        sansMessage = (/** @type {String} */ etat, /** @type {String} */ gravite) =>
          nonLue ? { etat: "nonverifie", gravite: "nonverifie" } : { etat, gravite };
      // un convoi va à la Vitesse d'attaque de l'expéditeur (mainteneur, 14/12/2026) :
      // ma VA ne vaut que pour les miens ; reçu, seul le délai des convois de la paire
      let vus = ecarts[VerifConvois.paire(x)],
        trajet = d.trajet && x.de.toLowerCase() == moi ? d.trajet(x.vers) : null,
        duree = vus ? mediane(vus) : trajet;
      if (duree == null)
        lignes.push(
          ligne(x, {
            ...base,
            ...(d.maintenant < x.t + VERIF_DELAI_MAX
              ? sansMessage("inconnu", "attention")
              : sansMessage("absent", "anomalie")),
          }),
        );
      else {
        let attendue = x.t + duree,
          enRoute = d.maintenant < attendue + VERIF_MARGE_ROUTE;
        lignes.push(
          ligne(x, {
            ...base,
            ...(enRoute ? { etat: "route", gravite: "route" } : sansMessage("absent", "anomalie")),
            attendue,
          }),
        );
      }
    });
    for (let m of libres)
      if (m.t >= d.debut)
        lignes.push(
          ligne(m, {
            etat: "sans",
            gravite: "anomalie",
            type: "",
            montant: m.montant,
            recu: m.montant,
            arrive: m.t,
          }),
        );
    // anomalies d'abord, puis les plus récentes
    let quand = (/** @type {any} */ l) => Math.max(l.declare || 0, l.arrive || 0, l.attendue || 0);
    return lignes.sort(
      (a, b) =>
        VERIF_GRAVITES.indexOf(a.gravite) - VERIF_GRAVITES.indexOf(b.gravite) ||
        quand(b) - quand(a),
    );
  }
  /**
   * Liste des conversations de la Messagerie, lue au clic.
   *
   * @static
   * @method liste
   * @param {String} moi
   * @return {Promise<Array<any>>}
   */
  static liste(moi) {
    return Promise.resolve($.ajax({ url: location.origin + "/messagerie.php" })).then((html) => {
      let $page = Utils.parseHtml(String(html));
      // page de connexion (session finie) : pas « aucun convoi »
      if (!$page.find("#liste_conversations").length)
        throw new Error("liste des conversations de la Messagerie illisible");
      return VerifConvois.conversations($page, moi);
    });
  }
  /**
   * @private
   * @static
   * @param {String} moi
   * @return {Object<string, {cle: String, convois: Array<any>}>}
   */
  static _memoire(moi) {
    try {
      let m = JSON.parse(localStorage.getItem(CLE_VERIF_CONVOIS) || "null");
      if (m && m.joueur == moi.toLowerCase() && m.conversations) return m.conversations;
    } catch (e) {}
    return {};
  }
  /**
   * @private
   * @static
   * @param {String} moi
   * @param {Object} conversations
   */
  static _garder(moi, conversations) {
    try {
      localStorage.setItem(
        CLE_VERIF_CONVOIS,
        JSON.stringify({ joueur: moi.toLowerCase(), conversations }),
      );
    } catch (e) {}
  }
  /**
   * Lit les conversations de convoi de la période, une à une ; une
   * conversation déjà lue et inchangée (même titre, même heure) est reprise de
   * la mémoire. Celles qui étaient non lues le redeviennent ensuite.
   *
   * @static
   * @method lireConversations
   * @param {Array<any>} conversations voir conversations
   * @param {String} moi
   * @param {Number} debut
   * @param {(texte: String) => void} [progres]
   * @return {Promise<{messages: Array<any>, lues: Number, gardees: Number, echecs: Number, incompletes: Number, illisibles: Number,
   *   echouees: Array<{de: String, vers: String, derniere: Number|null}>}>}
   */
  static lireConversations(conversations, moi, debut, progres = () => {}) {
    let memoire = VerifConvois._memoire(moi),
      /** @type {Object<string, any>} */ garde = {},
      /** @type {Array<any>} */ messages = [],
      /** @type {Array<Number>} */ aRemettre = [],
      /** @type {Array<{de: String, vers: String, derniere: Number|null}>} */ echouees = [],
      bilan = { lues: 0, gardees: 0, echecs: 0, incompletes: 0, illisibles: 0 },
      periode = conversations.filter(
        (c) => c.derniere == null || c.derniere >= debut - VERIF_DELAI_MAX,
      ),
      aLire = periode.filter((c) => !(memoire[c.id] && memoire[c.id].cle == c.cle)),
      ajouter = (/** @type {any} */ c, /** @type {Array<any>} */ convois) =>
        convois.forEach((m) =>
          messages.push({ ...m, de: c.de, vers: c.vers, montant: m.nourriture + m.materiaux }),
        );
    periode
      .filter((c) => !aLire.includes(c))
      .forEach((c) => {
        garde[c.id] = memoire[c.id];
        ajouter(c, memoire[c.id].convois);
        bilan.gardees++;
      });
    progres(`Conversations de convoi : 0 / ${aLire.length}`);
    return aLire
      .reduce(
        (suite, c, k) =>
          suite
            .then(() => ExportRapports.messages(c.id))
            .then(
              (lus) => {
                bilan.lues++;
                if (c.nonLue) aRemettre.push(c.id);
                let { convois, illisibles } = VerifConvois.convois(lus),
                  somme = (/** @type {String} */ r) =>
                    convois.reduce((s, /** @type {any} */ m) => s + m[r], 0),
                  complete =
                    !c.totaux ||
                    (somme("nourriture") == c.totaux.nourriture &&
                      somme("materiaux") == c.totaux.materiaux);
                bilan.illisibles += illisibles;
                if (!complete) bilan.incompletes++;
                // relue au prochain clic tant qu'elle n'est pas lue en entier
                if (complete && !illisibles) garde[c.id] = { cle: c.cle, convois };
                ajouter(c, convois);
              },
              (e) => {
                bilan.echecs++;
                echouees.push({ de: c.de, vers: c.vers, derniere: c.derniere });
                Journal.erreur(JOURNAL_VERIF_CONVOIS, `conversation ${c.id} illisible`, e);
              },
            )
            .then(() => progres(`Conversations de convoi : ${k + 1} / ${aLire.length}`)),
        Promise.resolve(),
      )
      .then(() => {
        VerifConvois._garder(moi, garde);
        return VerifConvois._remettre(aRemettre);
      })
      .then(() => ({ messages, echouees, ...bilan }));
  }
  /**
   * Remet « non lues » les conversations que la vérification a ouvertes.
   *
   * @private
   * @static
   * @param {Array<Number>} ids
   * @return {Promise<void>}
   */
  static _remettre(ids) {
    if (!ids.length) return Promise.resolve();
    return Promise.resolve(
      $.ajax({
        url: location.origin + "/messagerie.php",
        type: "post",
        data: { traitement: "lecture", id_conversations: ids, est_lu: 0 },
      }),
    )
      .then((reponse) => {
        if (!/action_valide/.test(String(reponse))) throw new Error("refusé par le jeu");
      })
      .catch((e) =>
        Journal.noter(
          "alerte",
          JOURNAL_VERIF_CONVOIS,
          `${ids.length} conversation(s) de convoi pas remise(s) « non lues »`,
          e,
        ),
      );
  }
  /**
   * Lit l'historique du site, puis la Messagerie, et rapproche les deux.
   *
   * @static
   * @method verifier
   * @param {(texte: String) => void} [progres]
   * @return {Promise<{lignes: Array<any>, debut: Number, maintenant: Number, declarations: Number, messages: Number,
   *   lues: Number, gardees: Number, echecs: Number, incompletes: Number, illisibles: Number, nonRapprochees: Number}>}
   */
  static verifier(progres = () => {}) {
    let moi = String(monProfil.pseudo || ""),
      maintenant = Horloge.maintenant(),
      debut = maintenant - VERIF_JOURS * VERIF_JOUR,
      /** @type {any} */ historique;
    progres("Lecture de l'historique du site de suivi…");
    return OuafSuivi.connecter()
      .then(() => OuafSuivi.requete("GET", "/api/historique", undefined, VERIF_DELAI_HISTORIQUE))
      .then((/** @type {any} */ h) => {
        if (!h || !Array.isArray(h.lignes))
          throw new Error("historique du site de suivi illisible");
        if (h.pseudo && String(h.pseudo).toLowerCase() != moi.toLowerCase()) {
          let e = new Error(`le mot de passe enregistré est celui de ${h.pseudo}`);
          e.name = "identite";
          throw e;
        }
        historique = VerifConvois.historique(h.lignes, moi);
        progres("Lecture de la Messagerie…");
        return VerifConvois.liste(moi);
      })
      .then((conversations) => VerifConvois.lireConversations(conversations, moi, debut, progres))
      .then((lu) => {
        /** @type {Array<any>} */
        let enCours = [];
        try {
          enCours = OuafSuivi.convoisJeu();
        } catch (e) {}
        let lignes = VerifConvois.rapprocher({
          declarations: historique.declarations,
          annulees: historique.annulees,
          messages: lu.messages,
          moi,
          maintenant,
          debut,
          enCours,
          echouees: lu.echouees,
          trajet: (p) => {
            let s = OuafSuivi.trajet(p);
            return s == null ? null : s * 1000;
          },
        });
        return {
          lignes,
          debut,
          maintenant,
          declarations: historique.declarations.filter((/** @type {any} */ x) => x.t >= debut)
            .length,
          messages: lu.messages.filter((m) => m.t >= debut).length,
          lues: lu.lues,
          gardees: lu.gardees,
          echecs: lu.echecs,
          incompletes: lu.incompletes,
          illisibles: lu.illisibles,
          nonRapprochees: historique.nonRapprochees,
        };
      });
  }
  /**
   * Bloc « Vérification des convois » de la page Convois, sous le
   * Récapitulatif : rien n'est lu avant le clic sur « Vérifier ».
   *
   * @static
   * @method installer
   */
  static installer() {
    if (!OuafSuivi.site() || $("#o_verifConvois").length) return;
    let $bloc = $(
      `<div id='o_verifConvois' class='boite_amelioration simulateur centre'>
        <div class='o_convoisMembresTitre'><span class='titre'>Vérification des convois</span></div>
        <p class='o_verifIntro'>Compare ce que le site de suivi a noté (tes envois et ce qu'on t'envoie, ${VERIF_JOURS} derniers jours) aux convois arrivés dans ta Messagerie.</p>
        <p class='o_verifActions'><input type='button' id='o_verifLancer' value='Vérifier'/> <span class='o_verifEtat'></span></p>
        <div class='o_verifResultat'></div>
      </div>`,
    );
    let $recap = $("#o_convoisMembres");
    if ($recap.length) $bloc.insertAfter($recap);
    else {
      let $titre = $("#centre > h3").filter((i, e) => $(e).text().includes("Convois en cours")),
        $section = $titre.first().nextUntil("h3").addBack();
      if ($titre.length) $bloc.insertAfter($section.last());
      else $("#centre").append($bloc);
    }
    CommerceFzzz.calerSurCadreConvoi($bloc);
    $(window).on("resize", () => CommerceFzzz.calerSurCadreConvoi($bloc));
    let $bouton = $bloc.find("#o_verifLancer"),
      $etat = $bloc.find(".o_verifEtat");
    OuafSuivi.lireCode().then((code) => {
      if (code) return;
      $bouton.prop("disabled", true);
      $etat.text("Mot de passe du site de suivi à renseigner dans Préférences → Convois.");
    });
    $bouton.on("click", () => {
      $bouton.prop("disabled", true);
      $etat.removeClass("o_verifErreur");
      VerifConvois.verifier((t) => $etat.text(t))
        .then(
          (r) => {
            $etat.text("");
            VerifConvois.afficher($bloc.find(".o_verifResultat"), r);
            let compte = (/** @type {String} */ g) => r.lignes.filter((l) => l.gravite == g).length;
            Journal.info(
              JOURNAL_VERIF_CONVOIS,
              `${r.declarations} déclaration(s), ${r.messages} convoi(s) arrivé(s) ; ${r.lues} conversation(s) lue(s), ${r.gardees} en mémoire ; ${compte("anomalie")} à vérifier, ${compte("attention")} sans trajet connu, ${compte("route")} en route${compte("nonverifie") ? `, ${compte("nonverifie")} non vérifié(s)` : ""}`,
              r.echecs || r.incompletes || r.illisibles || r.nonRapprochees
                ? `illisibles : ${r.echecs} conversation(s), ${r.illisibles} message(s) ; lues en partie : ${r.incompletes} ; annulations sans déclaration : ${r.nonRapprochees}`
                : "",
            );
          },
          (e) => {
            let attendue = [
              "code",
              "permission",
              "session",
              "identite",
              "refuse",
              "reseau",
            ].includes(e && e.name);
            $etat
              .addClass("o_verifErreur")
              .text(`Vérification impossible : ${VerifConvois.raison(e)}`);
            Journal[attendue ? "info" : "erreur"](
              JOURNAL_VERIF_CONVOIS,
              "vérification impossible",
              e,
            );
          },
        )
        .then(() => $bouton.prop("disabled", false));
    });
  }
  /**
   * Raison d'un échec, pour le joueur.
   *
   * @static
   * @method raison
   * @param {any} e
   * @return {String}
   */
  static raison(e) {
    let nom = e && e.name,
      message = String((e && e.message) || e || "erreur inconnue");
    if (nom == "code")
      return "mot de passe du site de suivi à renseigner dans Préférences → Convois.";
    if (nom == "permission")
      return "accès au site de suivi non accordé (page Convois : « Accepter ce site »).";
    return `${message}.`;
  }
  /**
   * Tableau des résultats : les convois à vérifier en premier, mis en avant ;
   * les conformes restent affichés.
   *
   * @static
   * @method afficher
   * @param {any} $cible
   * @param {{lignes: Array<any>, debut: Number, maintenant: Number, echecs: Number, incompletes: Number, illisibles: Number, lues?: Number, gardees?: Number}} r
   */
  static afficher($cible, r) {
    let jour = (/** @type {Number} */ t) => moment(t).format("DD/MM"),
      heure = (/** @type {Number|null} */ t) => (t ? moment(t).format("DD/MM HH[h]mm") : "—"),
      // insécable : « 4 999 » jamais coupé dans une cellule qui passe à la ligne
      nombre = (/** @type {Number} */ n) => numeral(n).format().replace(/\s/g, "\u00a0"),
      compte = (/** @type {String} */ g) => r.lignes.filter((l) => l.gravite == g).length,
      etat = (/** @type {any} */ l) => {
        let arrive = l.sens == "envoye" ? "Livré" : "Reçu";
        switch (l.etat) {
          case "recu":
            return [`✅ ${arrive}`, ""];
          case "apres":
            return [
              `✅ ${arrive}, déclaré après l'arrivée`,
              "Noté sur le site après l'arrivée du convoi.",
            ];
          case "route":
            return [
              `🚚 En route${l.attendue ? `, arrivée vers ${moment(l.attendue).format("HH[h]mm")}` : ""}`,
              "Pas encore de message : arrivée attendue d'après les convois précédents, le temps de trajet ou la page Convois.",
            ];
          case "inconnu":
            return [
              "⏳ Pas encore de message",
              "Temps de trajet inconnu : il peut être encore en route.",
            ];
          case "nonverifie":
            return [
              "Non vérifié (conversation non lue)",
              "La conversation de la Messagerie avec ce joueur n'a pas pu être lue (refusée par le jeu ou sans réponse) : relance la vérification.",
            ];
          case "absent":
            return [
              "❌ Aucun message dans la Messagerie",
              "Déclaré sur le site, mais aucun convoi de ce montant n'est arrivé : convoi pas envoyé, déclaré deux fois, ou message supprimé de la Messagerie.",
            ];
          case "annule":
            return [
              "⚠️ Arrivé, mais annulé sur le site",
              "Le convoi est arrivé alors que sa déclaration a été annulée sur le site.",
            ];
          case "different":
            return [
              `⚠️ Montant différent : ${nombre(l.recu)} arrivé`,
              "Le montant arrivé n'est pas celui déclaré sur le site.",
            ];
          default:
            return [
              "⚠️ Arrivé sans déclaration sur le site",
              "Ce convoi n'est pas noté sur le site de suivi.",
            ];
        }
      },
      lignes = r.lignes
        .map((l) => {
          let [texte, aide] = etat(l);
          return `<tr class='o_verif_${l.gravite}'>
            <td class='o_verifEtatLigne'${aide ? ` title="${Utils.echapper(aide)}"` : ""}>${Utils.echapper(texte)}</td>
            <td title="${l.sens == "envoye" ? "Envoyé à" : "Reçu de"} ${Utils.echapper(l.joueur)}">${l.sens == "envoye" ? "à" : "de"} ${Utils.echapper(l.joueur)}</td>
            <td class='o_verifType'>${Utils.echapper(l.type || "—")}</td>
            <td class='right'>${nombre(l.montant)}</td>
            <td>${heure(l.declare)}</td>
            <td>${heure(l.arrive)}</td>
          </tr>`;
        })
        .join(""),
      notes = [];
    if (r.echecs || r.illisibles)
      notes.push(
        `${r.echecs + r.illisibles} conversation(s) ou message(s) illisible(s) : relance la vérification (détail dans le journal de débug).`,
      );
    if (r.incompletes)
      notes.push(
        `${r.incompletes} conversation(s) lue(s) en partie : certains convois peuvent manquer.`,
      );
    $cible.html(
      `<p class='o_verifBilan'>Du ${jour(r.debut)} au ${jour(r.maintenant)} : <b class='${compte("anomalie") ? "o_verifRouge" : ""}'>${compte("anomalie")} à vérifier</b>${compte("nonverifie") ? ` · ${compte("nonverifie")} non vérifié(s)` : ""} · ${compte("attention") + compte("route")} en route · ${compte("ok")} conforme(s).</p>
      ${notes.map((n) => `<p class='o_verifNote'>${Utils.echapper(n)}</p>`).join("")}
      ${
        r.lignes.length
          ? `<div class='o_convoisMembresDefile'><table class='o_verifTable o_maxWidth' cellspacing='0'>
          <thead><tr><th>État</th><th>Convoi</th><th>Type</th><th>Montant</th><th>Déclaré le</th><th>Arrivé le</th></tr></thead>
          <tbody>${lignes}</tbody></table></div>`
          : "<p>Aucun convoi sur la période, ni sur le site ni dans la Messagerie.</p>"
      }
      <p class='o_verifNote'>Montant : nourriture + matériaux. Un convoi est rapproché par son expéditeur, son destinataire et son montant, arrivé dans les 24 h de sa déclaration ; le site ne garde pas son numéro dans le jeu.</p>`,
    );
  }
}

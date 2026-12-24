// @ts-check
/*
 * Deblocage.js
 * NumeroBis-boop
 **********************************************************************/

// Ce qu'il reste à faire pour débloquer une unité (Reine), un bâtiment
// (Construction) ou une recherche (Laboratoire) : méthode et table de coûts
// d'Optizzz (github.com/Achaak/Optizzz, licence MIT, « Coût du déblocage »).
// Le niveau N d'une ligne demande son prérequis au niveau N + k, k fixe : chaque
// niveau gagné par un prérequis demande donc les siens un niveau plus haut.

// pages lues en plus de la page ouverte, pour les lignes qu'elle ne montre pas
const PAGES_DEBLOCAGE = {
  "/reine.php": [
    { chemin: "/construction.php", nom: "Construction" },
    { chemin: "/laboratoire.php", nom: "Laboratoire" },
  ],
  "/construction.php": [{ chemin: "/laboratoire.php", nom: "Laboratoire" }],
  "/laboratoire.php": [{ chemin: "/construction.php", nom: "Construction" }],
};
const JOURNAL_DEBLOCAGE = "Déblocage";
// une chaîne plus longue est une erreur de lecture : celles du jeu ont trois ou quatre prérequis
const ETAPES_MAX_DEBLOCAGE = 100;
const PROFONDEUR_MAX_DEBLOCAGE = 5;
// le coût double d'un niveau au suivant (sauf la Champignonnière, × 1,85 tronqué)…
const CROISSANCE_COUT_DEBLOCAGE = 2;
// … la durée hors bonus croît de × 1,6 (bâtiment) ou × 1,7 (recherche), puis de
// × 1,3, × 1,2 et × 1,12 à partir des niveaux `paliers` de chaque ligne (Toolzzz)
const CROISSANCE_TEMPS_DEBLOCAGE = { construction: 1.6, recherche: 1.7 };
const RALENTISSEMENTS_DEBLOCAGE = [1.3, 1.2, 1.12];
const RESSOURCES_DEBLOCAGE = [
  { cle: "ouvrieres", nom: "ouvrières", icone: "images/icone/icone_ouvriere.png" },
  { cle: "nourriture", nom: "nourriture", icone: "images/icone/icone_pomme.png" },
  { cle: "materiaux", nom: "matériaux", icone: "images/icone/icone_bois.png" },
];
const JOUR_MS_DEBLOCAGE = 86400000;

/**
 * Niveau 1 de chaque bâtiment et recherche, bonus à part (table d'Optizzz,
 * relevée sur toolzzz.fr/couts.php et sur s5 et s2) : ouvrières, nourriture,
 * matériaux, durée en secondes.
 *
 * @typedef {{nom: String, construction: Boolean, cout: Array<Number>, secondes: Number, paliers: Array<Number>, croissance?: Number}} BaseDeblocage
 * @type {Array<BaseDeblocage>}
 */
const NIVEAUX_DEBLOCAGE = [
  {
    nom: "Champignonnière",
    construction: true,
    cout: [0, 0, 90],
    secondes: 120,
    paliers: [24, 32, 38],
    croissance: 1.85,
  },
  {
    nom: "Entrepôt de Nourriture",
    construction: true,
    cout: [0, 0, 600],
    secondes: 180,
    paliers: [23, 31, 37],
  },
  {
    nom: "Entrepôt de Matériaux",
    construction: true,
    cout: [0, 0, 600],
    secondes: 180,
    paliers: [23, 31, 37],
  },
  { nom: "Couveuse", construction: true, cout: [0, 0, 600], secondes: 180, paliers: [23, 31, 37] },
  {
    nom: "Solarium",
    construction: true,
    cout: [0, 0, 2000],
    secondes: 1000,
    paliers: [19, 27, 34],
  },
  {
    nom: "Laboratoire",
    construction: true,
    cout: [0, 0, 1400],
    secondes: 300,
    paliers: [22, 30, 36],
  },
  {
    nom: "Salle d'analyse",
    construction: true,
    cout: [0, 0, 1400],
    secondes: 300,
    paliers: [22, 30],
  },
  {
    nom: "Salle de combat",
    construction: true,
    cout: [0, 0, 300],
    secondes: 120,
    paliers: [24, 31],
  },
  { nom: "Caserne", construction: true, cout: [0, 0, 800], secondes: 200, paliers: [22, 31] },
  { nom: "Dôme", construction: true, cout: [0, 0, 3500], secondes: 400, paliers: [21, 29] },
  {
    nom: "Loge Impériale",
    construction: true,
    cout: [0, 0, 5000],
    secondes: 500,
    paliers: [20, 29],
  },
  {
    nom: "Etable à pucerons",
    construction: true,
    cout: [0, 0, 1500],
    secondes: 500,
    paliers: [20, 31],
  },
  {
    nom: "Etable à cochenilles",
    construction: true,
    cout: [0, 0, 10000],
    secondes: 150,
    paliers: [23, 31],
  },
  {
    nom: "Technique de ponte",
    construction: false,
    cout: [0, 120, 120],
    secondes: 120,
    paliers: [21, 29, 36],
  },
  {
    nom: "Bouclier Thoracique",
    construction: false,
    cout: [80, 200, 300],
    secondes: 120,
    paliers: [21, 29],
  },
  { nom: "Armes", construction: false, cout: [80, 300, 200], secondes: 120, paliers: [21, 29] },
  {
    nom: "Architecture",
    construction: false,
    cout: [0, 100, 200],
    secondes: 200,
    paliers: [20, 29, 35],
  },
  {
    nom: "Communication avec les animaux",
    construction: false,
    cout: [80, 200, 500],
    secondes: 120,
    paliers: [21, 29],
  },
  {
    nom: "Vitesse de chasse",
    construction: false,
    cout: [50, 4000, 2500],
    secondes: 200,
    paliers: [20, 29],
  },
  {
    nom: "Vitesse d'attaque",
    construction: false,
    cout: [0, 3000, 1000],
    secondes: 200,
    paliers: [20, 29],
  },
  {
    nom: "Génétique",
    construction: false,
    cout: [1000, 3000, 10000],
    secondes: 180,
    paliers: [21, 29],
  },
  {
    nom: "Acide",
    construction: false,
    cout: [5000, 100000, 300000],
    secondes: 10000,
    paliers: [13, 29],
  },
  // Toolzzz ne ralentit jamais le Poison, jusqu'à son niveau 20
  {
    nom: "Poison",
    construction: false,
    cout: [250000, 40000000, 15000000],
    secondes: 50000,
    paliers: [],
  },
];

const TEXTE_DEBLOCAGE =
  "Les niveaux manquants de chaque prérequis, et ceux de leurs propres prérequis, au coût que montrent Construction et Laboratoire (bonus compris), doublé à chaque niveau. Chaque niveau de plus d'un prérequis demande le sien un niveau plus haut. Un niveau en cours compte comme fait. Les niveaux de Laboratoire servent aussi aux autres recherches : ils sont comptés en entier quand même.";
const TEXTE_TEMPS_DEBLOCAGE =
  "Temps : Construction et Laboratoire travaillent côte à côte, chacun un niveau à la fois, et un niveau commence quand ceux qu'il demande sont finis. Les chantiers en cours ne sont pas comptés : à partir de files libres.";
const TEXTE_AU_MOINS_DEBLOCAGE = "« Au moins » : un prérequis n'a pas pu être chiffré.";

/**
 * @typedef {{ouvrieres: Number, nourriture: Number, materiaux: Number}} CoutDeblocage
 * @typedef {{nom: String, niveau: Number}} Prerequis
 * @typedef {{nom: String, niveau: Number, cout: CoutDeblocage, duree: Number|null, requis: Array<Prerequis>, $description?: any, bloquee?: Boolean}} LigneDeblocage
 * @typedef {{nom: String, niveau: Number, depuis: Number, demandePar: String|null}} EtapeDeblocage
 * @typedef {{etapes: Array<EtapeDeblocage>, cout: CoutDeblocage, duree: Number|null, complet: Boolean}} ResultatDeblocage
 */

class Deblocage {
  /**
   * Nom comparable : casse, accents, apostrophes et espaces ignorés.
   *
   * @static
   * @method cle
   * @param {String} nom
   * @return {String}
   */
  static cle(nom) {
    return Utils.texteUnite(nom);
  }
  /**
   * @static
   * @method base
   * @param {String} nom bâtiment ou recherche, tel que le jeu l'écrit
   * @return {BaseDeblocage | null} null pour un nom inconnu
   */
  static base(nom) {
    let cle = Deblocage.cle(nom);
    return NIVEAUX_DEBLOCAGE.find((b) => Deblocage.cle(b.nom) == cle) || null;
  }
  /**
   * Coût et durée d'un niveau, bonus à part.
   *
   * @static
   * @method niveau
   * @param {BaseDeblocage} base
   * @param {Number} n niveau (1 ou plus)
   * @return {{cout: CoutDeblocage, secondes: Number}}
   */
  static niveau(base, n) {
    let facteur = (base.croissance || CROISSANCE_COUT_DEBLOCAGE) ** (n - 1),
      secondes = base.secondes;
    for (let k = 2; k <= n; k++) {
      let palier = -1;
      base.paliers.forEach((p, i) => {
        if (p <= k) palier = i;
      });
      secondes *=
        palier >= 0
          ? RALENTISSEMENTS_DEBLOCAGE[palier]
          : base.construction
            ? CROISSANCE_TEMPS_DEBLOCAGE.construction
            : CROISSANCE_TEMPS_DEBLOCAGE.recherche;
    }
    return {
      cout: {
        ouvrieres: Math.floor(base.cout[0] * facteur),
        nourriture: Math.floor(base.cout[1] * facteur),
        materiaux: Math.floor(base.cout[2] * facteur),
      },
      secondes,
    };
  }
  /**
   * Le niveau `niveau` et les `nombre` − 1 suivants, à partir de ce que la page
   * montre pour `niveau` : chacun grandit comme la table, si bien que le bonus
   * du joueur (Architecture, Salle d'analyse) est gardé. Coûts à l'unité,
   * durées à la milliseconde.
   *
   * @static
   * @method niveauxDepuis
   * @param {BaseDeblocage} base
   * @param {Number} niveau premier niveau, celui que la ligne affiche
   * @param {{cout: CoutDeblocage, duree: Number}} affiche son coût et sa durée (ms)
   * @param {Number} nombre
   * @return {Array<{cout: CoutDeblocage, duree: Number}>}
   */
  static niveauxDepuis(base, niveau, affiche, nombre) {
    let premier = Deblocage.niveau(base, niveau),
      echelle = (/** @type {Number} */ montant, /** @type {Number} */ b, /** @type {Number} */ s) =>
        b > 0 ? Math.round((montant * s) / b) : 0;
    return Array.from({ length: Math.max(0, nombre) }, (_, i) => {
      let suivant = Deblocage.niveau(base, niveau + i);
      return {
        cout: {
          ouvrieres: echelle(
            affiche.cout.ouvrieres,
            premier.cout.ouvrieres,
            suivant.cout.ouvrieres,
          ),
          nourriture: echelle(
            affiche.cout.nourriture,
            premier.cout.nourriture,
            suivant.cout.nourriture,
          ),
          materiaux: echelle(
            affiche.cout.materiaux,
            premier.cout.materiaux,
            suivant.cout.materiaux,
          ),
        },
        duree: Math.round((affiche.duree * suivant.secondes) / premier.secondes),
      };
    });
  }
  /**
   * @private
   * @static
   * @param {Array<LigneDeblocage>} lignes
   * @param {String} nom
   * @return {LigneDeblocage|undefined}
   */
  static _ligne(lignes, nom) {
    let cle = Deblocage.cle(nom);
    return lignes.find((l) => Deblocage.cle(l.nom) == cle);
  }
  /**
   * Ce que coûte d'atteindre chacun des prérequis `requis`, les leurs compris,
   * depuis les niveaux que montrent les lignes. Un prérequis demandé deux fois
   * est compté une fois, au plus haut niveau.
   *
   * @static
   * @method calculer
   * @param {Array<Prerequis>} requis
   * @param {Array<LigneDeblocage>} lignes lignes des pages Construction et Laboratoire
   * @return {ResultatDeblocage}
   */
  static calculer(requis, lignes) {
    /** @type {Map<LigneDeblocage, {niveau: Number, demandePar: String|null}>} */
    let cibles = new Map(),
      complet = true,
      /** @type {Array<{nom: String, niveau: Number, demandePar: String|null}>} */
      file = requis.map((r) => ({ nom: r.nom, niveau: r.niveau, demandePar: null }));
    for (let etape = 0; etape < ETAPES_MAX_DEBLOCAGE && file.length; etape++) {
      let r = /** @type {{nom: String, niveau: Number, demandePar: String|null}} */ (file.shift()),
        source = Deblocage._ligne(lignes, r.nom);
      if (!source || !Deblocage.base(source.nom)) {
        complet = false;
        continue;
      }
      let cible = cibles.get(source);
      if (r.niveau <= (cible ? cible.niveau : source.niveau)) continue;
      cibles.set(source, { niveau: r.niveau, demandePar: r.demandePar });
      let gagnes = r.niveau - (source.niveau + 1),
        nom = source.nom;
      source.requis.forEach((p) =>
        file.push({ nom: p.nom, niveau: p.niveau + gagnes, demandePar: nom }),
      );
    }
    if (file.length) complet = false;
    /** @type {CoutDeblocage} */
    let cout = { ouvrieres: 0, nourriture: 0, materiaux: 0 };
    cibles.forEach(({ niveau }, source) => {
      let base = /** @type {BaseDeblocage} */ (Deblocage.base(source.nom));
      Deblocage.niveauxDepuis(
        base,
        source.niveau + 1,
        { cout: source.cout, duree: 0 },
        niveau - source.niveau,
      ).forEach((n) => RESSOURCES_DEBLOCAGE.forEach(({ cle }) => (cout[cle] += n.cout[cle])));
    });
    let liste = [...cibles];
    return {
      etapes: liste.map(([source, { niveau, demandePar }]) => ({
        nom: source.nom,
        niveau,
        depuis: source.niveau,
        demandePar,
      })),
      cout,
      duree: Deblocage._planifier(
        liste.map(([source, { niveau }]) => ({ source, niveau })),
        lignes,
      ),
      complet,
    };
  }
  /**
   * Fin du dernier niveau à faire : Construction et Laboratoire font chacun un
   * niveau à la fois, dans l'ordre sur une ligne, un niveau une fois finis ceux
   * qu'il demande ; une file prend d'abord un niveau qu'une autre attend. Les
   * chantiers en cours du jeu sont comptés comme libres.
   *
   * @private
   * @static
   * @param {Array<{source: LigneDeblocage, niveau: Number}>} cibles
   * @param {Array<LigneDeblocage>} lignes
   * @return {Number|null} millisecondes ; null quand une ligne ne montre pas de durée
   */
  static _planifier(cibles, lignes) {
    /** @typedef {{ligne: LigneDeblocage, niveau: Number, duree: Number, construction: Boolean, besoins: Array<{ligne: LigneDeblocage, niveau: Number}>}} TravailDeblocage */
    /** @type {Array<TravailDeblocage>} */
    let travaux = [];
    for (let { source, niveau } of cibles) {
      let base = Deblocage.base(source.nom);
      if (!base || source.duree == null) return null;
      let construction = base.construction;
      Deblocage.niveauxDepuis(
        base,
        source.niveau + 1,
        { cout: source.cout, duree: source.duree },
        niveau - source.niveau,
      ).forEach(({ duree }, i) => {
        /** @type {Array<{ligne: LigneDeblocage, niveau: Number}>} */
        let besoins = [];
        source.requis.forEach((p) => {
          let ligne = Deblocage._ligne(lignes, p.nom),
            voulu = p.niveau + i;
          if (ligne && voulu > ligne.niveau) besoins.push({ ligne, niveau: voulu });
        });
        travaux.push({
          ligne: source,
          niveau: source.niveau + 1 + i,
          duree,
          construction,
          besoins,
        });
      });
    }
    /** @type {Map<LigneDeblocage, Map<Number, Number>>} */
    let finis = new Map(),
      finA = (/** @type {LigneDeblocage} */ l, /** @type {Number} */ n) =>
        n <= l.niveau ? 0 : (finis.get(l) || new Map()).get(n),
      libre = { construction: 0, recherche: 0 },
      restants = travaux.slice(),
      fin = 0,
      attendu = (/** @type {TravailDeblocage} */ t) =>
        restants.some((o) => o.besoins.some((b) => b.ligne === t.ligne && b.niveau >= t.niveau));
    while (restants.length) {
      /** @type {Array<{t: TravailDeblocage, debut: Number}>} */
      let prets = [];
      restants.forEach((t) => {
        let apres = [finA(t.ligne, t.niveau - 1), ...t.besoins.map((b) => finA(b.ligne, b.niveau))];
        if (apres.some((x) => x === undefined)) return;
        prets.push({
          t,
          debut: Math.max(
            t.construction ? libre.construction : libre.recherche,
            .../** @type {Array<Number>} */ (apres),
          ),
        });
      });
      prets.sort((a, b) => a.debut - b.debut || Number(attendu(b.t)) - Number(attendu(a.t)));
      let suivant = prets[0];
      if (!suivant) break;
      let t = suivant.t,
        a = suivant.debut + t.duree;
      if (!finis.has(t.ligne)) finis.set(t.ligne, new Map());
      /** @type {Map<Number, Number>} */ (finis.get(t.ligne)).set(t.niveau, a);
      if (t.construction) libre.construction = a;
      else libre.recherche = a;
      fin = Math.max(fin, a);
      restants.splice(restants.indexOf(t), 1);
    }
    return fin;
  }
  /**
   * Durée écrite par le jeu (« 1J 21H 48m 40s », « 59s ») en millisecondes.
   *
   * @static
   * @method dureeJeu
   * @param {String} texte
   * @return {Number|null} null sans durée lisible
   */
  static dureeJeu(texte) {
    /** @type {Record<String, Number>} */
    let unites = { j: 86400, h: 3600, m: 60, s: 1 },
      secondes = 0,
      trouve = false;
    let re = /(\d+(?:[.,]\d+)?)\s*([jhms])/gi,
      m;
    while ((m = re.exec(String(texte || "")))) {
      secondes += Number(m[1].replace(",", ".")) * unites[m[2].toLowerCase()];
      trouve = true;
    }
    return trouve ? Math.round(secondes * 1000) : null;
  }
  /**
   * Prérequis « Requis : Laboratoire niveau 17 » d'une description, remplis ou
   * non ; le plus haut niveau quand un nom revient.
   *
   * @static
   * @method requis
   * @param {any} $description jQuery
   * @return {Array<Prerequis>}
   */
  static requis($description) {
    /** @type {Map<String, Number>} */
    let vus = new Map();
    $description
      .find(".verificationOK, .verificationNonOK")
      .each((/** @type {Number} */ i, /** @type {Element} */ a) => {
        let m = /^(.+?)\s+niveau\s+(\d+)/i.exec(
          String(a.textContent || "")
            .replace(/\s+/g, " ")
            .trim(),
        );
        if (m) vus.set(m[1], Math.max(vus.get(m[1]) || 0, Number(m[2])));
      });
    return [...vus].map(([nom, niveau]) => ({ nom, niveau }));
  }
  /**
   * Lignes d'une page Construction ou Laboratoire : nom, plus haut niveau
   * montré (en cours compris : la ligne montre alors le coût du niveau
   * d'après), coût et durée du niveau suivant, prérequis.
   *
   * @static
   * @method lignes
   * @param {any} $page jQuery de la page (document.body ou page lue)
   * @return {Array<LigneDeblocage>}
   */
  static lignes($page) {
    /** @type {Array<LigneDeblocage>} */
    let lignes = [];
    $page.find(".ligneAmelioration").each((/** @type {Number} */ i, /** @type {Element} */ tr) => {
      let $description = $(tr).find(".desciption_amelioration").first(),
        nom = $description.find("h2").first().text().trim(),
        nombres = (
          $description.find(".niveau_amelioration").first().text().match(/\d+/g) || []
        ).map(Number);
      if (!nom || !nombres.length) return;
      let $cout = $(tr).find(".cout_amelioration").first(),
        montant = (/** @type {String} */ classe) =>
          Number(
            $cout
              .find("." + classe)
              .first()
              .text()
              .replace(/\D/g, ""),
          ) || 0;
      lignes.push({
        nom,
        niveau: ConseilRecherche.niveauDepart($page, nom, Math.max(...nombres)),
        cout: {
          ouvrieres: montant("ouvriere"),
          nourriture: montant("nourriture"),
          materiaux: montant("materiaux"),
        },
        duree: Deblocage.dureeJeu($cout.find(".temps").first().text()),
        requis: Deblocage.requis($description),
        $description,
        bloquee: $description.find(".verificationNonOK").length > 0,
      });
    });
    return lignes;
  }
  /**
   * Unités de la page Reine dont un prérequis manque.
   *
   * @static
   * @method unitesBloquees
   * @param {any} $page jQuery
   * @return {Array<{requis: Array<Prerequis>, $description: any, niveauLigne: Number|null}>}
   */
  static unitesBloquees($page) {
    return $page
      .find(".ligneAmelioration .desciption_amelioration")
      .filter(
        (/** @type {Number} */ i, /** @type {Element} */ d) =>
          $(d).find("h2").length > 0 && $(d).find(".verificationNonOK").length > 0,
      )
      .map((/** @type {Number} */ i, /** @type {Element} */ d) => ({
        requis: Deblocage.requis($(d)),
        $description: $(d),
        niveauLigne: null,
      }))
      .get();
  }
  /**
   * Durée comme les autres outils jusqu'à 30 jours (« 2 j 5 h »), puis en jours,
   * puis en années.
   *
   * @static
   * @method duree
   * @param {Number} ms
   * @return {String}
   */
  static duree(ms) {
    if (ms <= 30 * JOUR_MS_DEBLOCAGE) {
      let minutes = Math.ceil(ms / 60000);
      if (minutes < 60) return `${minutes} min`;
      if (minutes < 24 * 60)
        return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
      let heures = Math.ceil(minutes / 60);
      return `${Math.floor(heures / 24)} j ${heures % 24} h`;
    }
    let jours = Math.ceil(ms / JOUR_MS_DEBLOCAGE);
    if (jours < 2 * 365) return `${numeral(jours).format("0,0")} j`;
    return `${numeral(Math.round(jours / 365)).format("0,0")} ans`;
  }
  /**
   * @private
   * @static
   * @param {String} texte
   * @return {String} espaces insécables : un nombre n'est jamais coupé
   */
  static _insecable(texte) {
    return texte.replace(/ /g, "\u00a0");
  }
  /**
   * « Acide 0 → 5 (Armes 7 → 10, Génétique 0 → 8) » : un prérequis demandé
   * d'abord, ceux qu'il demande à son tour entre parenthèses.
   *
   * @private
   * @static
   * @param {EtapeDeblocage} etape
   * @param {Array<EtapeDeblocage>} etapes
   * @param {Number} profondeur
   * @return {String} HTML
   */
  static _etape(etape, etapes, profondeur) {
    let siennes = etapes.filter(
        (o) => o.demandePar !== null && Deblocage.cle(o.demandePar) == Deblocage.cle(etape.nom),
      ),
      nom = Utils.echapper(etape.nom),
      html =
        (profondeur == 0 ? `<span class='o_deblocageNom'>${nom}</span>` : nom) +
        `\u00a0${etape.depuis}\u00a0→\u00a0${etape.niveau}`;
    if (siennes.length && profondeur < PROFONDEUR_MAX_DEBLOCAGE)
      html += ` (${siennes.map((o) => Deblocage._etape(o, etapes, profondeur + 1)).join(", ")})`;
    return `<span class='${profondeur == 0 ? "o_deblocageEtape" : "o_deblocageSous"}'>${html}</span>`;
  }
  /**
   * Bloc « Déblocage » : les niveaux à atteindre, puis leur coût et leur durée.
   *
   * @static
   * @method html
   * @param {ResultatDeblocage} r
   * @param {Number|null} niveauLigne niveau qu'une ligne Construction ou Laboratoire attend ; null pour une unité
   * @param {Array<String>} [nonLues] pages non lues (« Laboratoire »)
   * @return {String} HTML ; vide quand rien n'a pu être chiffré
   */
  static html(r, niveauLigne, nonLues = []) {
    let montants = RESSOURCES_DEBLOCAGE.filter(({ cle }) => r.cout[cle] > 0);
    if (!r.etapes.length || !montants.length) return "";
    let montant = (
        /** @type {String} */ icone,
        /** @type {String} */ nom,
        /** @type {String} */ texte,
        classe = "",
      ) =>
        `<span class='o_deblocageMontant${classe}'><img src='${icone}' alt='${nom}'/><span class='o_deblocageChiffre'>${Deblocage._insecable(texte)}</span></span>`,
      temps = r.duree !== null && r.duree > 0;
    return (
      `<div class='o_deblocage' data-niveau='${niveauLigne === null ? "" : niveauLigne}' data-temps='${temps ? 1 : 0}' data-complet='${r.complet ? 1 : 0}' data-non-lues='${Utils.echapper(nonLues.join(","))}'>` +
      `<span class='o_deblocageTitre'>Déblocage</span>` +
      `<div class='o_deblocageEtapes'>${r.etapes
        .filter((e) => e.demandePar === null)
        .map((e) => Deblocage._etape(e, r.etapes, 0))
        .join(" ")}</div>` +
      `<div class='o_deblocageCout'>${r.complet ? "" : "<span class='o_deblocageAuMoins'>au moins</span> "}${montants
        .map(({ cle, nom, icone }) => montant(icone, nom, numeral(r.cout[cle]).format("0,0")))
        .join(
          " ",
        )}${temps ? " " + montant("images/icone/icone_sablier.gif", "temps", Deblocage.duree(/** @type {Number} */ (r.duree)), " o_deblocageTemps") : ""}</div>` +
      `</div>`
    );
  }
  /**
   * Explication d'un bloc, en info-bulle (survol, ou toucher sur un téléphone).
   *
   * @static
   * @method texteInfobulle
   * @param {{niveau?: String, temps?: String, complet?: String, nonLues?: String}} donnees dataset du bloc
   * @return {String} HTML
   */
  static texteInfobulle(donnees) {
    let lignes = [];
    if (donnees.niveau) lignes.push(`Pour lancer le niveau ${Utils.echapper(donnees.niveau)}.`);
    lignes.push(TEXTE_DEBLOCAGE);
    if (donnees.temps == "1") lignes.push(TEXTE_TEMPS_DEBLOCAGE);
    if (donnees.complet != "1") lignes.push(TEXTE_AU_MOINS_DEBLOCAGE);
    String(donnees.nonLues || "")
      .split(",")
      .filter(Boolean)
      .forEach((p) =>
        lignes.push(`Page ${Utils.echapper(p)} non lue : ses niveaux manquent au calcul.`),
      );
    return lignes.map((l) => `<p>${l}</p>`).join("");
  }
  /**
   * Met le bloc dans la description, et sa copie pour téléphone sous la ligne,
   * à la place des précédents.
   *
   * @static
   * @method afficher
   * @param {any} $description jQuery de la cellule de description
   * @param {ResultatDeblocage} r
   * @param {Number|null} niveauLigne
   * @param {Array<String>} [nonLues]
   * @return {Boolean} un bloc a été mis
   */
  static afficher($description, r, niveauLigne, nonLues = []) {
    let $ligne = $description.closest("tr");
    $description.children(".o_deblocage").remove();
    $ligne.nextUntil(".ligneAmelioration", ".o_deblocageTel").remove();
    let html = Deblocage.html(r, niveauLigne, nonLues);
    if (!html) return false;
    $description.append(html);
    // mise en page téléphone du jeu : sa cellule de description fait une centaine de px ;
    // une ligne pleine largeur, comme ses blocs .que_sur_telephone, après les lignes de
    // l'extension qui la suivent (ConseilRecherche cherche la sienne juste après)
    let $apres = $ligne;
    while ($apres.next().is(".o_spoilerLigne")) $apres = $apres.next();
    $(
      `<tr class="o_deblocageTel"><td colspan="${$ligne.children("td").length || 4}">${html}</td></tr>`,
    ).insertAfter($apres);
    return true;
  }
  /**
   * Page Reine, Construction ou Laboratoire : un bloc sous chaque unité ou
   * ligne qui attend un prérequis. L'autre page (les deux pour la Reine) n'est
   * lue, une fois, que s'il y en a une, comme une lecture à l'ouverture d'une
   * page pour son affichage (règles s5).
   *
   * @static
   * @method installer
   * @return {Promise<void>}
   */
  static installer() {
    let chemin = location.pathname.toLowerCase(),
      autres = PAGES_DEBLOCAGE[/** @type {keyof typeof PAGES_DEBLOCAGE} */ (chemin)];
    if (!autres) return Promise.resolve();
    let $page = $(document.body),
      reine = chemin == "/reine.php",
      // avant que tableauEvolution déplace les chantiers en cours (#centre strong)
      propres = reine ? [] : Deblocage.lignes($page),
      bloques = reine
        ? Deblocage.unitesBloquees($page)
        : propres
            .filter((l) => l.bloquee)
            .map((l) => ({
              requis: l.requis,
              $description: l.$description,
              niveauLigne: l.niveau + 1,
            }));
    if (!bloques.length) return Promise.resolve();
    /** @type {Array<String>} */
    let nonLues = [];
    return Promise.all(
      autres.map((a) =>
        SuiviMembres._html(a.chemin)
          .then(Utils.parseHtml)
          .then(($p) => {
            if (!$p.find(".ligneAmelioration").length) throw new Error("page sans ses lignes");
            return Deblocage.lignes($p);
          })
          .catch((/** @type {any} */ e) => {
            nonLues.push(a.nom);
            Journal.info(
              JOURNAL_DEBLOCAGE,
              `page ${a.nom} non lue`,
              (e && (e.message || (e.status !== undefined && "HTTP " + e.status))) || String(e),
            );
            return [];
          }),
      ),
    )
      .then((listes) => {
        let lignes = propres.concat(...listes);
        bloques.forEach((b) =>
          Deblocage.afficher(
            b.$description,
            Deblocage.calculer(b.requis, lignes),
            b.niveauLigne,
            nonLues,
          ),
        );
        Deblocage._brancher();
      })
      .catch((/** @type {any} */ e) => console.error("Fzzz : déblocage", e));
  }
  /**
   * Info-bulles des blocs : au survol, ou au toucher (un téléphone n'envoie pas
   * toujours de survol) ; toucher ailleurs les ferme.
   *
   * @private
   * @static
   */
  static _brancher() {
    let $blocs = $(".o_deblocage");
    if (!$blocs.length || typeof $blocs.tooltip != "function") return;
    $blocs.tooltip({
      items: ".o_deblocage",
      content: function () {
        return Deblocage.texteInfobulle(/** @type {HTMLElement} */ (this).dataset);
      },
      position: { my: "center top+8", at: "center bottom", collision: "flipfit" },
      tooltipClass: "warning-tooltip o_deblocageInfobulle",
    });
    $blocs.off("click.o_deblocage").on("click.o_deblocage", function () {
      $(".o_deblocage[aria-describedby]").not(this).tooltip("close");
      $(this).tooltip("open");
    });
    $(document)
      .off("click.o_deblocage")
      .on("click.o_deblocage", (/** @type {any} */ e) => {
        if (!$(e.target).closest(".o_deblocage").length)
          $(".o_deblocage[aria-describedby]").tooltip("close");
      });
  }
}

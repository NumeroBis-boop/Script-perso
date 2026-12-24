// @ts-check
/*
 * SimulationChasse.js
 * Portage du simulateur de chasse de Calystene, révision 2.00.38
 * (http://alliancead2.free.fr), sans accès au DOM : le lanceur de chasses
 * (Ressources.php) et l'onglet « Simuler » de la boite chasse partagent le
 * même calcul.
 **********************************************************************/

/**
 * Calculs de chasse. Les armées sont des tableaux de 14 nombres dans l'ordre
 * de NOM_UNITE sans les ouvrières (indice 0 = JSN), comme Armee.unite.
 *
 * @class SimulationChasse
 */
class SimulationChasse {
  /**
   * JSN envoyées en tampon avec chaque chasse quand des unités XP partent :
   * au plus pertes max × ce facteur (au-delà, les JSN sont des attaquantes).
   * Dès × 1, les pertes max sont couvertes ; 2 est large.
   */
  static get FACTEUR_SECURITE() {
    return 2.0;
  }
  /**
   * Ratio en dessous duquel le lanceur ne descend pas de lui-même quand le
   * ratio est libre : plus aucune chance de réplique à 50 %. La réplique à
   * 50 % demande vie des prédateurs / B > 1,5 × ratio, et le tirage le plus
   * résistant possible (dionées seules, une escorte) donne vie / B = 10,76,
   * atteint sur 5 405 tirages du jeu : plus jamais de 50 % dès 7,17.
   */
  static get RATIO_PLANCHER() {
    return 7.2;
  }
  /**
   * Temps de ponte d'une JSN en secondes au niveau de ponte donné
   * (Couveuse + Solarium + Technique de ponte).
   */
  static tempsPonte(niveauPonte) {
    return TEMPS_UNITE[1] * Math.pow(0.9, niveauPonte);
  }
  /**
   * Attaque de base (hors bonus) d'une armée.
   */
  static attaqueBase(unites) {
    return unites.reduce((acc, n, i) => acc + n * ATT_UNITE[i + 1], 0);
  }
  /**
   * Attaque avec le bonus Armes.
   */
  static attaqueArmee(unites, armes) {
    let base = SimulationChasse.attaqueBase(unites);
    return base + (base * armes) / 10;
  }
  /**
   * Difficulté d'une chasse de `terrain` cm² qui arrive sur un TdC de `tdc` cm².
   */
  static difficulte(tdc, terrain) {
    return (
      (terrain + tdc * 0.01) *
      Math.pow(1.04, Math.round(Math.log(tdc / 50) / Math.log(Math.pow(10, 0.1)))) *
      3
    );
  }
  /**
   * Difficulté totale de `nombre` chasses de `terrain` cm², chacune arrivant
   * sur le TdC apporté par les précédentes.
   */
  static difficulteTotale(tdcArrivee, terrain, nombre) {
    let difficulte = 0;
    for (let i = 0; i < nombre; i++)
      difficulte += SimulationChasse.difficulte(tdcArrivee + terrain * i, terrain);
    return difficulte;
  }
  /**
   * Valeur d'une table de PERTES_CHASSE ("min", "moy", "max", "rep10") au
   * ratio donné : interpolation linéaire entre deux pas, constante au-delà
   * des bornes (au-dessus de 10,8 tous les tirages sont à 10 % de réplique).
   */
  static table(nom, ratio) {
    let t = PERTES_CHASSE,
      v = t[nom],
      x = (ratio - t.de) / t.pas,
      i = Math.floor(x);
    if (!(i >= 0)) return v[0];
    if (i >= v.length - 1) return v[v.length - 1];
    let w = x - i;
    return v[i] * (1 - w) + v[i + 1] * w;
  }
  /**
   * Pertes estimées au ratio donné, en nombre de JSN tuées (Bouclier compris).
   */
  static pertes(ratio, difficulte, bouclier) {
    let facteur = (difficulte / (10 + bouclier)) * 10;
    return {
      MIN: SimulationChasse.table("min", ratio) * facteur,
      AVG: SimulationChasse.table("moy", ratio) * facteur,
      MAX: SimulationChasse.table("max", ratio) * facteur,
    };
  }
  /**
   * Durée d'une chasse en secondes : (TdC au lancement + terrain) × 0,9^VC,
   * arrondie au supérieur comme le jeu (fonction `calculTempsChasse` de
   * Ressources.php ; Calystène arrondissait au plus proche).
   */
  static duree(tdcLancement, terrain, vitesseChasse) {
    return Math.ceil((terrain + tdcLancement) * Math.pow(0.9, vitesseChasse));
  }
  /**
   * Nombre de chasses et terrain par chasse qui gardent le ratio au moins au
   * niveau visé. La recherche (héritée du simulateur Excel de 2009) part d'un
   * quart du TdC de lancement.
   */
  static calculerChasses(
    ratio,
    attArmee,
    nombreMax,
    tdcArrivee,
    terrainMin,
    nombreFixe = 0,
    terrainFixe = 0,
  ) {
    let cible = ratio + 0.0001,
      terrain = terrainFixe > 0 ? terrainFixe : Math.max(1, terrainMin),
      nombre = nombreFixe > 0 ? nombreFixe : 1,
      ratioDe = (t, n) => attArmee / SimulationChasse.difficulteTotale(tdcArrivee, t, n);
    if (!nombreFixe) while (ratioDe(terrain, nombre + 1) >= cible && nombre < nombreMax) nombre++;
    if (!terrainFixe) {
      // trop difficile : on baisse le terrain, par puissances de dix décroissantes
      for (let j = 5000000000000; j > 4; j /= 10)
        while (terrain > j && terrain > 1 && ratioDe(terrain - j, nombre) < cible) terrain -= j;
      while (terrain > 1 && ratioDe(terrain - 1, nombre) < cible) terrain--;
      // trop facile : on l'augmente
      for (let j = 5000000000000; j > 4; j /= 10)
        while (ratioDe(terrain + j, nombre) >= cible) terrain += j;
      while (ratioDe(terrain + 1, nombre) >= cible) terrain++;
      // 2.00.38 : les petites chasses pouvaient finir 1 cm² au-dessus du ratio
      while (terrain > 1 && ratioDe(terrain, nombre) < cible) terrain--;
    }
    return { nombre, terrain };
  }
  /**
   * Loi de l'XP des chasses, mesurée sur 1 972 RC de chasse de l'alliance
   * (02/12/2026, R² 0,97, erreur typique ±13 %, Armes 9 à 12, Bouclier 8 à 12,
   * victoires en un tour) : chaque unité qui évolue gagne la même part de ses
   * survivantes, taux = XP_COEFFICIENT × (difficulté / puissance)^XP_EXPOSANT,
   * la puissance étant la somme attaque + défense + vie de base des unités
   * envoyées (les bonus n'améliorent pas l'ajustement).
   */
  static get XP_COEFFICIENT() {
    return 2.68;
  }
  static get XP_EXPOSANT() {
    return 2.32;
  }
  /**
   * @static
   * @method puissanceXp
   * @param {Array<number>} unites
   * @return {number} somme attaque + défense + vie de base
   */
  static puissanceXp(unites) {
    return unites.reduce(
      (s, n, i) => s + (n || 0) * (ATT_UNITE[i + 1] + DEF_UNITE[i + 1] + VIE_UNITE[i + 1]),
      0,
    );
  }
  /**
   * Part des survivantes de chaque unité qui évolue, prévue pour une chasse.
   *
   * @static
   * @method tauxXp
   * @param {number} difficulte de la chasse
   * @param {Array<number>} unites envoyées dans la chasse
   * @return {number} entre 0 et 1
   */
  static tauxXp(difficulte, unites) {
    let p = SimulationChasse.puissanceXp(unites);
    return p > 0 && difficulte > 0
      ? Math.min(
          1,
          SimulationChasse.XP_COEFFICIENT * Math.pow(difficulte / p, SimulationChasse.XP_EXPOSANT),
        )
      : 0;
  }
  /**
   * XP prévue d'une salve : taux de chaque chasse, et unités de chaque type qui
   * devraient évoluer (survivantes : les pertes moyennes, en JSN, ôtées des JSN).
   *
   * @static
   * @method xpPrevue
   * @param {Array<{unites: Array<number>, difficulte: number, pertes: Object}>} chasses
   * @return {{taux: Array<number>, unites: Array<number>}}
   */
  static xpPrevue(chasses) {
    let total = new Array(14).fill(0),
      taux = chasses.map((c) => {
        let r = SimulationChasse.tauxXp(c.difficulte, c.unites);
        UNITES_XP_CHASSE.forEach((u) => {
          let n = c.unites[u] - (u ? 0 : Math.min(c.unites[0], (c.pertes && c.pertes.AVG) || 0));
          total[u] += r * Math.max(0, n);
        });
        return r;
      });
    return { taux, unites: total.map((x) => Math.floor(x)) };
  }
  /**
   * `stock` partagé en entiers au prorata de `poids`, la somme valant le
   * stock (arrondi des cumuls : jamais de part négative).
   *
   * @static
   * @method prorata
   * @param {number} stock
   * @param {Array<number>} poids
   * @return {Array<number>}
   */
  static prorata(stock, poids) {
    let somme = poids.reduce((s, p) => s + Math.max(0, p), 0),
      cumul = 0,
      precedent = 0;
    if (!(somme > 0) || !(stock > 0)) return poids.map((p, i) => (i ? 0 : Math.max(0, stock || 0)));
    return poids.map((p) => {
      cumul += (stock * Math.max(0, p)) / somme;
      let arrondi = Math.round(cumul),
        n = arrondi - precedent;
      precedent = arrondi;
      return n;
    });
  }
  /**
   * Ordre d'envoi en chasse : les unités qui évoluent dans l'ordre choisi
   * (réglage « Unités envoyées en priorité pour l'XP » ; une unité absente
   * ou en double est corrigée, une oubliée reprend sa place de
   * ORDRE_XP_CHASSE à la fin), puis les autres comme ORDRE_UNITE_CHASSE.
   *
   * @static
   * @method ordreUnites
   * @param {any} [choix] indices d'Armee.unite, du plus prioritaire au moins
   * @return {Array<number>}
   */
  static ordreUnites(choix) {
    return [
      ...Parametre.ordre(choix, ORDRE_XP_CHASSE),
      ...ORDRE_UNITE_CHASSE.filter((u) => !ORDRE_XP_CHASSE.includes(u)),
    ];
  }
  /**
   * Répartit l'armée entre les chasses, de la dernière à la première : les JSN
   * d'abord (marge × pertes max quand des unités XP partent, sinon au
   * prorata de la difficulté), puis les autres unités dans l'ordre `ordre`
   * jusqu'à la part d'attaque de la chasse. La première chasse prend tout ce
   * qui reste : les unités en fin d'ordre et les élites. `melange` : chaque
   * chasse emmène la même composition (le tampon de JSN, puis chaque unité au
   * prorata de la difficulté) ; le taux d'XP (tauxXp) est alors le même
   * partout, ce qui en donne plus aux unités de faible attaque.
   * `facteur` remplace la marge de JSN par défaut (lanceur par budget de pertes).
   */
  static repartir(
    unites,
    tdcArrivee,
    terrain,
    nombre,
    ratio,
    bouclier,
    facteur = SimulationChasse.FACTEUR_SECURITE,
    ordre = ORDRE_UNITE_CHASSE,
    melange = false,
  ) {
    if (melange)
      return SimulationChasse._repartirMelange(
        unites,
        tdcArrivee,
        terrain,
        nombre,
        ratio,
        bouclier,
        facteur,
      );
    let dispo = unites.slice(),
      difficulte = SimulationChasse.difficulteTotale(tdcArrivee, terrain, nombre),
      restante = difficulte,
      base = SimulationChasse.attaqueBase(unites),
      chasses = new Array(nombre);
    for (let c = nombre - 1; c >= 0; c--) {
      let envoi = new Array(14).fill(0),
        diff = SimulationChasse.difficulte(tdcArrivee + c * terrain, terrain),
        pertes = SimulationChasse.pertes(ratio, diff, bouclier),
        att = difficulte ? (diff * base) / difficulte : 0,
        xp = ORDRE_XP_CHASSE.some((u) => dispo[u] > 0);
      if (xp) envoi[0] = Math.round(pertes.MAX * facteur);
      else {
        envoi[0] = Math.round((dispo[0] * diff) / restante);
        restante -= diff;
      }
      if (!c || envoi[0] > dispo[0] || envoi[0] < 0) envoi[0] = dispo[0];
      dispo[0] -= envoi[0];
      att -= envoi[0] * ATT_UNITE[1];
      for (let u of ordre) {
        if (dispo[u] <= 0 || att <= 0) continue;
        let n = dispo[u] * ATT_UNITE[u + 1] > att ? Math.round(att / ATT_UNITE[u + 1]) : dispo[u];
        // Écart volontaire avec la 2.00.38, qui teste `envoi[u] + n` ici : pour
        // le complément de JSN, les JSN de sécurité sont comptées deux fois et la
        // chasse prend alors tout le stock, laissant les premières sans JSN.
        if (!c || n > dispo[u] || n < 0) n = dispo[u];
        envoi[u] += n;
        dispo[u] -= n;
        att -= n * ATT_UNITE[u + 1];
      }
      chasses[c] = { unites: envoi, difficulte: diff, pertes };
    }
    return chasses;
  }
  /**
   * Répartition « Mélangée » (voir repartir).
   *
   * @private
   * @static
   */
  static _repartirMelange(unites, tdcArrivee, terrain, nombre, ratio, bouclier, facteur) {
    let diffs = [],
      pertes = [];
    for (let c = 0; c < nombre; c++) {
      diffs.push(SimulationChasse.difficulte(tdcArrivee + c * terrain, terrain));
      pertes.push(SimulationChasse.pertes(ratio, diffs[c], bouclier));
    }
    let xp = ORDRE_XP_CHASSE.some((u) => unites[u] > 0),
      tampon = pertes.map((p) => (xp ? Math.max(0, Math.round(p.MAX * facteur)) : 0)),
      voulu = tampon.reduce((s, t) => s + t, 0);
    // stock trop court pour le tampon de toutes : réduit pour toutes
    if (voulu > unites[0]) tampon = SimulationChasse.prorata(unites[0], tampon);
    let jsn = SimulationChasse.prorata(unites[0] - tampon.reduce((s, t) => s + t, 0), diffs),
      parUnite = unites.map((n, u) => (u ? SimulationChasse.prorata(n, diffs) : null));
    return diffs.map((difficulte, c) => ({
      unites: unites.map((n, u) => (u ? parUnite[u][c] : tampon[c] + jsn[c])),
      difficulte,
      pertes: pertes[c],
    }));
  }
  /**
   * Chiffres d'une salve de `nombre` chasses de `terrain` cm² : difficulté,
   * ratio, pertes, durée, part du temps de ponte et rendement, sans la
   * répartition (sert à comparer des salves).
   *
   * @param {Object} p unites, armes, bouclier, tdcLancement, tdcArrivee,
   *   et en option vitesse (niveau de vitesse de chasse) et tempsPonte (s / JSN)
   */
  static evaluer(p, nombre, terrain) {
    let tdcArrivee = Math.max(1, p.tdcArrivee),
      attArmee = SimulationChasse.attaqueArmee(p.unites, p.armes),
      difficulte = SimulationChasse.difficulteTotale(tdcArrivee, terrain, nombre),
      ratio = attArmee / difficulte,
      pertes = SimulationChasse.pertes(ratio, difficulte, p.bouclier),
      duree = Math.max(
        1,
        SimulationChasse.duree(Math.max(1, p.tdcLancement), terrain, p.vitesse || 0),
      );
    return {
      nombre,
      terrain,
      attArmee,
      difficulte,
      ratio,
      pertes,
      duree,
      // part du temps de ponte consacrée à remplacer les pertes moyennes
      budget: p.tempsPonte ? (pertes.AVG * p.tempsPonte) / duree : 0,
      // cm² chassés par seconde
      rendement: (nombre * terrain) / duree,
    };
  }
  /**
   * Salve complète : chiffres et répartition de l'armée. La marge de JSN max
   * est réduite uniformément quand le stock ne la permet pas pour toutes les
   * chasses (sinon les dernières servies partent sans JSN), puis le
   * rééquilibrage JSN → SN → NE est appliqué si demandé.
   *
   * @param {Object} p ceux d'`evaluer`, plus facteur (marge de JSN max, défaut
   *   FACTEUR_SECURITE), reequilibrer, ordreXp (voir ordreUnites) et melange
   *   (répartition « Mélangée », voir repartir)
   */
  static plan(p, nombre, terrain) {
    let salve = SimulationChasse.evaluer(p, nombre, terrain),
      marge = p.facteur == null ? SimulationChasse.FACTEUR_SECURITE : p.facteur,
      facteur = salve.pertes.MAX > 0 ? Math.min(marge, p.unites[0] / salve.pertes.MAX) : marge,
      chasses = SimulationChasse.repartir(
        p.unites,
        Math.max(1, p.tdcArrivee),
        terrain,
        nombre,
        salve.ratio,
        p.bouclier,
        facteur,
        SimulationChasse.ordreUnites(p.ordreXp),
        !!p.melange,
      ),
      residuel = p.reequilibrer ? SimulationChasse.reequilibrer(chasses, marge) : null;
    chasses = chasses.map((c) => {
      let att = SimulationChasse.attaqueArmee(c.unites, p.armes);
      return { ...c, att, ratio: att / c.difficulte };
    });
    return { ...salve, facteur, chasses, residuel };
  }
  /**
   * Plus grand terrain (≥ 1) qui vérifie `ok`, `ok` passant de vrai à faux
   * quand le terrain grandit ; 0 si même 1 cm² ne convient pas.
   */
  static plusGrandTerrain(ok, max = 5000000000000) {
    if (!ok(1)) return 0;
    if (ok(max)) return max;
    let bas = 1,
      haut = 2;
    while (ok(haut)) {
      bas = haut;
      haut = Math.min(max, haut * 2);
    }
    while (haut - bas > 1) {
      let milieu = Math.floor((bas + haut) / 2);
      if (ok(milieu)) bas = milieu;
      else haut = milieu;
    }
    return bas;
  }
  /**
   * Plus petit terrain (≥ 1) qui vérifie `ok`, `ok` passant de faux à vrai
   * quand le terrain grandit ; 0 si aucun terrain jusqu'à `max` ne convient.
   */
  static plusPetitTerrain(ok, max = 5000000000000) {
    if (ok(1)) return 1;
    if (!ok(max)) return 0;
    let bas = 1,
      haut = 2;
    while (!ok(haut)) {
      bas = haut;
      haut = Math.min(max, haut * 2);
    }
    while (haut - bas > 1) {
      let milieu = Math.floor((bas + haut) / 2);
      if (ok(milieu)) haut = milieu;
      else bas = milieu;
    }
    return haut;
  }
  /**
   * Salve à lancer d'après ce que le joueur fixe. Deux degrés de liberté, le
   * nombre de chasses et le terrain par chasse ; le reste en découle :
   *
   * - `nombre` et `terrain` fixés : la salve est entièrement déterminée ;
   * - sinon le coût accepté borne le terrain : ratio au moins `ratio`, ou
   *   pertes au plus `budget` (part du temps de ponte, le ratio restant au
   *   moins `ratioMin`), et le nombre libre est choisi pour le meilleur
   *   rendement (cm² par seconde) ;
   * - `rendement` fixé : la salve la moins coûteuse (part de ponte minimale)
   *   qui l'atteint, sans dépasser les bornes ci-dessus.
   *
   * Pour un nombre donné, tout varie dans un seul sens avec le terrain (le
   * ratio baisse ; pertes, part de ponte, durée et rendement montent) : chaque
   * borne est un terrain trouvé par dichotomie, et le meilleur terrain est à
   * une borne.
   *
   * @param {Object} p ceux de `plan`, plus nombreMax (places libres), et les
   *   valeurs fixées (0 ou absent = libre) : nombre, terrain, ratio, budget,
   *   rendement ; ratioMin (défaut RATIO_PLANCHER)
   * @return {Object|null} null sans armée ni place ; { erreur } si rien ne
   *   borne le coût ou si même 1 cm² (ou une chasse du terrain fixé) dépasse
   *   une borne ; sinon le plan avec en plus `limite` (ce qui a fixé le
   *   terrain : "fixe", "terrain", "ratio", "budget", "plancher" ou "rendement"),
   *   `ratioMin` (le plancher appliqué), `plafonne` (budget inatteignable
   *   au-dessus du plancher) et
   *   `infaisable` (rendement demandé hors d'atteinte dans les bornes)
   */
  static resoudre(p) {
    let nombreMax = Math.floor(p.nombreMax || 0),
      attArmee = SimulationChasse.attaqueArmee(p.unites, p.armes);
    if (!(attArmee > 0) || nombreMax < 1) return null;
    let nombreFixe = Math.min(nombreMax, Math.floor(p.nombre || 0)),
      terrainFixe = Math.floor(p.terrain || 0),
      ratioMin = p.ratioMin == null ? SimulationChasse.RATIO_PLANCHER : p.ratioMin;
    if (!(nombreFixe && terrainFixe) && !p.ratio && !p.budget && !p.rendement)
      return { erreur: "cout" };
    let candidats = [],
      impossible = null,
      de = nombreFixe || 1,
      a = nombreFixe || nombreMax;
    for (let nombre = de; nombre <= a; nombre++) {
      let salveDe = (terrain) => SimulationChasse.evaluer(p, nombre, terrain),
        terrain,
        limite = "fixe",
        plafonne = false,
        infaisable = false;
      if (terrainFixe) {
        terrain = terrainFixe;
        if (!nombreFixe) {
          // le nombre est libre : seuls les nombres qui tiennent les bornes comptent
          let salve = salveDe(terrain),
            ratioMinimal = p.ratio || ratioMin;
          limite = "terrain";
          if (salve.ratio < ratioMinimal + 0.0001) {
            impossible = impossible || (p.ratio ? "ratio" : "plancher");
            continue;
          }
          if (p.budget && salve.budget > p.budget) {
            impossible = impossible || "budget";
            continue;
          }
          if (p.rendement && salve.rendement < p.rendement) infaisable = true;
        }
      } else {
        // bornes hautes : le coût accepté
        let bornes = [];
        if (p.ratio)
          bornes.push({
            limite: "ratio",
            terrain: SimulationChasse.plusGrandTerrain((t) => salveDe(t).ratio >= p.ratio + 0.0001),
          });
        else
          bornes.push({
            limite: "plancher",
            terrain: SimulationChasse.plusGrandTerrain(
              (t) => salveDe(t).ratio >= ratioMin + 0.0001,
            ),
          });
        if (p.budget) {
          let plancher = bornes[0].terrain,
            t = SimulationChasse.plusGrandTerrain((t) => salveDe(t).budget <= p.budget, plancher);
          if (t >= plancher) plafonne = !p.ratio;
          else bornes.push({ limite: "budget", terrain: t });
        }
        let haute = bornes.reduce((b, c) => (c.terrain < b.terrain ? c : b));
        terrain = haute.terrain;
        limite = haute.limite;
        if (p.rendement) {
          // borne basse : le rendement demandé, atteint au plus juste
          let t = SimulationChasse.plusPetitTerrain(
            (t) => salveDe(t).rendement >= p.rendement,
            haute.terrain,
          );
          if (t >= 1 && t <= haute.terrain) {
            terrain = t;
            limite = "rendement";
          } else infaisable = true;
        }
      }
      if (terrain < 1) {
        // même 1 cm² dépasse cette borne
        impossible = impossible || limite;
        continue;
      }
      candidats.push({ ...salveDe(terrain), limite, plafonne, infaisable });
    }
    if (!candidats.length) return { erreur: impossible || "cout" };
    let faisables = candidats.filter((c) => !c.infaisable),
      meilleur = (liste, mieux) => liste.reduce((m, c) => (mieux(c, m) ? c : m)),
      choix = p.rendement
        ? faisables.length
          ? meilleur(faisables, (c, m) => c.budget < m.budget)
          : meilleur(candidats, (c, m) => c.rendement > m.rendement)
        : meilleur(candidats, (c, m) => c.rendement > m.rendement);
    return {
      ...SimulationChasse.plan(p, choix.nombre, choix.terrain),
      ratioMin,
      limite: choix.limite,
      plafonne: choix.plafonne,
      infaisable: choix.infaisable,
    };
  }
  /**
   * Tampon de pertes de chaque chasse : objectif `marge` × pertes max, en
   * équivalent JSN. Les JSN sont redistribuées entre les chasses au prorata de
   * ce besoin, puis le déficit restant est comblé avec les SN et les NE (ordre
   * de mort), convertis par leurs points de vie ; les totaux par unité ne
   * changent pas. Modifie `chasses` et renvoie le déficit restant par chasse
   * (en JSN). Portage du greffon « budget de pertes » de Calystène (CHS2B).
   */
  static reequilibrer(chasses, marge) {
    let n = chasses.length,
      besoin = chasses.map((c) => marge * c.pertes.MAX);
    for (let k of [0, 1, 2]) {
      let stock = chasses.reduce((s, c) => s + c.unites[k], 0);
      if (stock <= 0) continue;
      let pv = VIE_UNITE[k + 1] / VIE_UNITE[1],
        voulu = besoin.map((b) => Math.max(0, b) / pv),
        somme = voulu.reduce((s, v) => s + v, 0);
      if (somme <= 0) continue;
      // de quoi couvrir tout le monde : le surplus est rendu au prorata de la
      // répartition d'origine ; sinon chacun reçoit sa part du stock
      let parts =
          somme <= stock
            ? voulu.map((v, i) => v + ((stock - somme) * chasses[i].unites[k]) / stock)
            : voulu.map((v) => (stock * v) / somme),
        // entiers par arrondi des cumuls : la somme vaut le stock, aucun
        // négatif (arrondir chaque part et donner le reste au dernier pouvait
        // lui laisser un nombre négatif)
        cumul = 0,
        precedent = 0,
        alloc = parts.map((v) => {
          cumul += v;
          let arrondi = Math.round(cumul),
            nb = arrondi - precedent;
          precedent = arrondi;
          return nb;
        });
      alloc[n - 1] += stock - alloc.reduce((s, x) => s + x, 0);
      chasses.forEach((c, i) => {
        c.unites[k] = alloc[i];
        besoin[i] -= alloc[i] * pv;
      });
    }
    return besoin.map((b) => Math.max(0, Math.round(b)));
  }
  /**
   * Pertes si le TdC vaut `nouveauTdc` au lieu du `tdcArrivee` prévu quand les
   * chasses arrivent. Les armées restent celles de la répartition : chaque
   * chasse a son propre nouveau ratio (son attaque était calibrée sur le ratio
   * de la salve au TdC prévu).
   */
  static pertesAutreTdc(attArmee, tdcArrivee, nouveauTdc, terrain, nombre, ratio, bouclier) {
    let somme = { MIN: 0, AVG: 0, MAX: 0 },
      prevu = Math.max(1, tdcArrivee),
      nouveau = Math.max(1, nouveauTdc);
    for (let c = 0; c < nombre; c++) {
      let nouvelleDiff = SimulationChasse.difficulte(nouveau + terrain * c, terrain),
        ancienneDiff = SimulationChasse.difficulte(prevu + terrain * c, terrain),
        pertes = SimulationChasse.pertes(
          (ratio * ancienneDiff) / nouvelleDiff,
          nouvelleDiff,
          bouclier,
        );
      somme.MIN += pertes.MIN;
      somme.AVG += pertes.AVG;
      somme.MAX += pertes.MAX;
    }
    return {
      ...somme,
      ratio: attArmee / SimulationChasse.difficulteTotale(nouveau, terrain, nombre),
    };
  }
}

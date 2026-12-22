/* Prédiction du Pokémon envoyé par l'IA de Run & Bun.
 *
 * Source : feuille officielle « Post-KO Switch-in AI » (documentation Run & Bun 1.07)
 *   +5 : plus rapide que le Pokémon du joueur ET le met K.O. en un coup
 *   +4 : plus lent, le met K.O. en un coup ET n'est pas mis K.O. en un coup
 *   +3 : plus rapide ET inflige plus de dégâts (en %) qu'il n'en reçoit
 *   +2 : plus lent ET inflige plus de dégâts (en %) qu'il n'en reçoit
 *   +1 : plus rapide
 *    0 : par défaut
 *   -1 : plus lent ET mis K.O. en un coup
 *   Cas spéciaux : Ditto +2 ; Wynaut / Wobbuffet +2 sauf s'ils sont plus lents et mis K.O. en un coup
 *   Égalité : premier Pokémon dans l'ordre de l'équipe.
 * Vitesse : l'IA considère une égalité de vitesse comme « plus rapide » (document IA 1.07).
 * État du combat : le jeu calcule les scores juste après le K.O., avec le vrai état du combat.
 *   Vengeance (Retaliate) y vaut donc 140 (un allié vient de tomber) et Dernier Hommage (Last Respects)
 *   50 + 50 × alliés K.O. C'est pour ça que, p. ex., le Lockpin de Bastien entre juste après un K.O.
 *
 * Switch en plein combat (document IA 1.07, combats simples uniquement) :
 *  1) l'IA n'a que des attaques inefficaces (score <= -5 : Encore, PP, objet Choix…)
 *  2) un Pokémon de réserve est plus rapide et pas OHKO, ou plus lent et pas 2HKO
 *     (bug : dès qu'un Pokémon plus rapide est vu, tous les suivants sont considérés plus rapides)
 *  3) le Pokémon actif de l'IA a au moins 50 % de PV
 *  -> 50 % de chances de switch, vers le meilleur score ci-dessus parmi les Pokémon qui passent le test 2.
 */
(function () {
  const C = () => window.calc;

  // Puissance dépendant de l'état du combat (st = { retal: allié K.O. au tour précédent / à l'instant, fainted: nb d'alliés K.O. })
  function stateBP(mv, st) {
    if (!st) return null;
    if (mv === 'Retaliate' && st.retal) return 140;
    if (mv === 'Last Respects' && st.fainted) return Math.min(5050, 50 + 50 * st.fainted);
    return null;
  }
  function bestDamage(gen, att, def, field, which, st) {
    // which: 'min' | 'max'. Renvoie {pct, dmg, move}
    let best = { pct: 0, dmg: 0, move: '—' };
    for (const mv of att.moves) {
      if (!mv || mv === '(No Move)') continue;
      let r;
      try {
        const opt = { ability: att.ability, item: att.item, species: att.name }; const bp = stateBP(mv, st); if (bp) opt.overrides = { basePower: bp };
        r = C().calculate(gen, att, def, new (C().Move)(gen, mv, opt), field);
      } catch (e) { continue; }
      const d = r.damage;
      let arr = Array.isArray(d) ? (Array.isArray(d[0]) ? d[0].map((x, i) => d.reduce((s, h) => s + h[i], 0)) : d) : [d];
      arr = arr.map(Number).filter(x => !isNaN(x));
      if (!arr.length) continue;
      const v = which === 'min' ? Math.min(...arr) : Math.max(...arr);
      const pct = v / def.originalCurHP * 100;
      if (v > best.dmg) best = { pct, dmg: v, move: mv };
    }
    return best;
  }

  function speedOf(gen, mon, other, field) {
    // La vitesse finale (objets, talents, météo, paralysie, boosts) est calculée par le moteur
    try {
      const r = C().calculate(gen, mon, other, new (C().Move)(gen, 'Tackle'), field);
      return r.attacker.stats.spe;
    } catch (e) { return mon.stats.spe; }
  }

  function scoreOne(c) {
    // c: {aiFaster, aiOHKO, aiOHKOd, aiPct, playerPct, name}
    let s = 0, why = 'Par défaut';
    if (c.aiFaster && c.aiOHKO) { s = 5; why = 'Plus rapide et OHKO'; }
    else if (!c.aiFaster && c.aiOHKO && !c.aiOHKOd) { s = 4; why = 'Plus lent, OHKO et survit'; }
    else if (c.aiFaster && c.aiPct > c.playerPct) { s = 3; why = 'Plus rapide, inflige plus qu\'il ne subit'; }
    else if (!c.aiFaster && c.aiPct > c.playerPct) { s = 2; why = 'Plus lent, inflige plus qu\'il ne subit'; }
    else if (c.aiFaster) { s = 1; why = 'Plus rapide'; }
    else if (!c.aiFaster && c.aiOHKOd) { s = -1; why = 'Plus lent et OHKO'; }
    const base = c.name.split('-')[0];
    if (base === 'Ditto') { s = 2; why = 'Cas spécial : Ditto'; }
    if ((base === 'Wynaut' || base === 'Wobbuffet') && !(!c.aiFaster && c.aiOHKOd)) { s = 2; why = 'Cas spécial : ' + base; }
    return { s, why };
  }

  /**
   * @param gen        génération du moteur
   * @param player     calc.Pokemon du joueur (actif)
   * @param candidates [{mon: calc.Pokemon, idx: ordre dans l'équipe}]
   * @param fieldAI    Field du point de vue de l'IA (attaquant = IA)
   * @param fieldPl    Field du point de vue du joueur
   * @param state      { ai: {retal, fainted}, pl: {retal, fainted} } : état du combat pour Vengeance / Dernier Hommage
   */
  function predict(gen, player, candidates, fieldAI, fieldPl, state) {
    state = state || {};
    const out = [];
    for (const c of candidates) {
      const ai = c.mon;
      const aiSpe = speedOf(gen, ai, player, fieldAI);
      const plSpe = speedOf(gen, player, ai, fieldPl);
      const aiFaster = aiSpe >= plSpe; // égalité = l'IA se voit plus rapide
      const scen = {};
      for (const w of ['max', 'min']) {
        const aiHit = bestDamage(gen, ai, player, fieldAI, w, state.ai);
        const plHit = bestDamage(gen, player, ai, fieldPl, w, state.pl);
        const d = {
          name: ai.name, aiFaster,
          aiPct: aiHit.pct, playerPct: plHit.pct,
          aiOHKO: aiHit.dmg >= player.originalCurHP,
          aiOHKOd: plHit.dmg >= ai.originalCurHP && !((ai.ability === 'Sturdy' || ai.item === 'Focus Sash') && ai.originalCurHP === ai.maxHP()),
          aiMove: aiHit.move, plMove: plHit.move,
          ai2HKOd: plHit.dmg * 2 >= ai.originalCurHP,
        };
        Object.assign(d, scoreOne(d));
        scen[w] = d;
      }
      out.push({ idx: c.idx, mon: ai, aiSpe, plSpe, aiFaster, max: scen.max, min: scen.min,
        certain: scen.max.s === scen.min.s, sMax: Math.max(scen.max.s, scen.min.s), sMin: Math.min(scen.max.s, scen.min.s) });
    }
    // Classement : jets hauts (scénario principal) puis ordre d'équipe
    const rank = (key) => out.slice().sort((a, b) => (b[key].s - a[key].s) || (a.idx - b.idx));
    const byMax = rank('max'), byMin = rank('min');
    const pickMax = byMax[0], pickMin = byMin[0];

    // Switch en plein combat : test du 2e critère avec le bug « une fois plus rapide, tous plus rapides »
    let sawFaster = false;
    for (const o of out.sort((a, b) => a.idx - b.idx)) {
      if (o.aiFaster) sawFaster = true;
      const consideredFaster = o.aiFaster || sawFaster;
      o.midOK = consideredFaster ? !o.max.aiOHKOd : !o.max.ai2HKOd;
    }
    const midPool = out.filter(o => o.midOK).sort((a, b) => (b.max.s - a.max.s) || (a.idx - b.idx));
    return { rows: out.sort((a, b) => (b.max.s - a.max.s) || (a.idx - b.idx)), pickMax, pickMin, midPick: midPool[0] || null };
  }

  window.RNBSwitch = { predict };
})();

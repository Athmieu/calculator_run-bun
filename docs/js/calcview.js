/* Calculateur de dégâts + prédiction IA (attaque choisie et Pokémon envoyé). */
(function () {
  const C = window.calc;
  let R; // window.RNB, disponible après app.js
  const T = window.RNBTips || { natureLabel: n => n, natureTable: () => '', abilityLabel: a => a };
  const N = n => window.RNBNames ? window.RNBNames.fr(n) : n; // nom FR (anglais en survol)
  const NB = n => window.RNBNames ? window.RNBNames.both(n) : n;
  const NATURES = ['Hardy','Lonely','Brave','Adamant','Naughty','Bold','Docile','Relaxed','Impish','Lax','Timid','Hasty','Serious','Jolly','Naive','Modest','Mild','Quiet','Bashful','Rash','Calm','Gentle','Sassy','Careful','Quirky'];
  const STATUS = [['', 'Aucun'], ['par', 'Paralysie'], ['brn', 'Brûlure'], ['psn', 'Poison'], ['tox', 'Poison grave'], ['slp', 'Sommeil'], ['frz', 'Gel']];
  const BOOSTS = [['atk', 'Atq'], ['def', 'Déf'], ['spa', 'AtqS'], ['spd', 'DéfS'], ['spe', 'Vit']];
  const IVMAP = { hp: 'hp', at: 'atk', df: 'def', sa: 'spa', sd: 'spd', sp: 'spe' };
  const WEATHERS = [['', 'Aucune'], ['Sun', 'Soleil'], ['Rain', 'Pluie'], ['Sand', 'Tempête de sable'], ['Hail', 'Grêle'], ['Snow', 'Neige'], ['Harsh Sunshine', 'Soleil Ardent'], ['Heavy Rain', 'Pluie Battante'], ['Strong Winds', 'Souffle Delta']];
  const TERRAINS = [['', 'Aucun'], ['Electric', 'Champ Électrifié'], ['Grassy', 'Champ Herbu'], ['Misty', 'Champ Brumeux'], ['Psychic', 'Champ Psychique']];
  const GLOBALFX = [['trickRoom', 'Distorsion'], ['gravity', 'Gravité'], ['magicRoom', 'Zone Magique']];
  const SIDEFX = [['Reflect', 'Protection'], ['Light', 'Mur Lumière'], ['Veil', 'Voile Aurore'], ['Tailwind', 'Vent Arrière'], ['SR', 'Piège de Roc'], ['Help', 'Coup d\'Main'], ['Seed', 'Vampigraine']];
  // Talents qui posent une météo / un champ à l'entrée
  const ABIL_FX = { 'Drizzle': { weather: 'Rain' }, 'Drought': { weather: 'Sun' }, 'Sand Stream': { weather: 'Sand' }, 'Snow Warning': { weather: 'Hail' },
    'Electric Surge': { terrain: 'Electric' }, 'Grassy Surge': { terrain: 'Grassy' }, 'Misty Surge': { terrain: 'Misty' }, 'Psychic Surge': { terrain: 'Psychic' },
    'Desolate Land': { weather: 'Harsh Sunshine' }, 'Primordial Sea': { weather: 'Heavy Rain' }, 'Delta Stream': { weather: 'Strong Winds' } };
  const ROCK_EFF = { Fire: 2, Ice: 2, Flying: 2, Bug: 2, Fighting: 0.5, Ground: 0.5, Steel: 0.5 };
  const defaultField = () => {
    const f = { weather: '', terrain: '', trickRoom: false, gravity: false, magicRoom: false };
    for (const s of ['p', 'a']) { for (const [k] of SIDEFX) f[s + k] = false; f[s + 'Spikes'] = 0; }
    return f;
  };

  const defaultState = () => ({
    player: { species: 'Swampert', level: 50, nature: 'Adamant', ability: 'Torrent', item: '', ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }, evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, moves: ['Waterfall', 'Earthquake', 'Ice Punch', 'Rock Slide'], hp: 100, status: '', boosts: {}, from: null },
    trainer: null, active: 0, fainted: {}, ai: {},
    field: defaultField(),
    autoFx: null, // effets du lieu appliqués automatiquement : {trainer, place, labels, notes, applied: {clé: {v, prev}}, removed}
    entryOn: true, // talents à l'entrée (Intimidation…) appliqués automatiquement
    opt: { firstTurnOutAiOpt: true, playerFirstTurnOutAiOpt: false, suckerPunchAiOpt: false, protectLastAiOpt: false, protectLastTwoAiOpt: false, playerCharmedOrConfusedAiOpt: false, encoreAiOpt: false },
  });
  let S;
  // anciennes clés (weather, terrain, pReflect, pLight, pVeil, aReflect, aLight, aVeil) conservées telles quelles
  const load = () => { S = Object.assign(defaultState(), R.LS.get('calc', {})); S.field = Object.assign(defaultField(), S.field || {}); };
  const save = () => R.LS.set('calc', S);

  let lists = null;
  function datalists() {
    if (lists) return lists;
    const g = R.gen;
    const names = it => [...it].map(x => x.name).sort();
    lists = `${window.RNBNames ? window.RNBNames.datalist('dl-species') : `<datalist id="dl-species">${names(g.species).map(n => `<option value="${R.esc(n)}">`).join('')}</datalist>`}
      <datalist id="dl-moves">${names(g.moves).map(n => `<option value="${R.esc(n)}">`).join('')}</datalist>
      <datalist id="dl-items">${names(g.items).map(n => `<option value="${R.esc(n)}">`).join('')}</datalist>
      <datalist id="dl-abilities">${names(g.abilities).map(n => `<option value="${R.esc(n)}">`).join('')}</datalist>
      <datalist id="dl-trainers">${R.TR.map(t => `<option value="${R.esc(t.name)}">`).join('')}</datalist>`;
    return lists;
  }

  function trainerSetToState(m) {
    const ivs = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
    if (m.ivs) for (const k in m.ivs) if (IVMAP[k]) ivs[IVMAP[k]] = m.ivs[k];
    return { species: m.species, level: m.level, nature: m.nature || 'Hardy', ability: m.ability || '', item: m.item || '', ivs, evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, moves: (m.moves || []).slice(0, 4) };
  }
  function aiState(i) {
    const t = R.TR[S.trainer]; if (!t || !t.mons[i]) return null;
    const base = trainerSetToState(t.mons[i]);
    const ov = S.ai[i] || {};
    return Object.assign(base, { hp: ov.hp ?? 100, status: ov.status || '', boosts: ov.boosts || {}, item: ov.item ?? base.item, rampTurn: ov.rampTurn || 1, curled: !!ov.curled, koLast: !!ov.koLast });
  }

  function mkPokemon(st) {
    // Objet / talent inconnus du moteur (Miel, Potion, faute de frappe…) : ignorés, sinon le calcul plante
    // et les attaques adverses s'affichent en « — ». Ces objets n'ont aucun effet en combat.
    const item = st.item && R.gen.items.get(C.toID(st.item)) ? st.item : undefined;
    const ability = st.ability && R.gen.abilities.get(C.toID(st.ability)) ? st.ability : undefined;
    const opts = { level: +st.level || 1, nature: st.nature, ability, item, ivs: st.ivs, evs: st.evs, boosts: st.boosts || {}, status: st.status || '', moves: st.moves };
    const p = new C.Pokemon(R.gen, st.species, opts);
    const max = p.maxHP();
    p.originalCurHP = Math.max(1, Math.min(max, Math.floor(max * (st.hp ?? 100) / 100)));
    return p;
  }
  function mkField(f, playerIsAttacker) {
    // côté joueur = attackerSide quand le joueur attaque, defenderSide quand l'IA attaque
    const side = s => ({ isReflect: !!f[s + 'Reflect'], isLightScreen: !!f[s + 'Light'], isAuroraVeil: !!f[s + 'Veil'], isTailwind: !!f[s + 'Tailwind'],
      isSR: !!f[s + 'SR'], spikes: Math.max(0, Math.min(3, +f[s + 'Spikes'] || 0)), isHelpingHand: !!f[s + 'Help'], isSeeded: !!f[s + 'Seed'] });
    const pSide = side('p'), aSide = side('a');
    return new C.Field({ gameType: 'Singles', weather: f.weather || undefined, terrain: f.terrain || undefined,
      isTrickRoom: !!f.trickRoom, isGravity: !!f.gravity, isMagicRoom: !!f.magicRoom,
      attackerSide: playerIsAttacker ? pSide : aSide, defenderSide: playerIsAttacker ? aSide : pSide });
  }

  /* ---------- effets du lieu (automatiques au changement de dresseur) ---------- */
  function placeOf(name) {
    const n = String(name || '').trim();
    const r = (window.RNB_TRAINER_ROUTES || []).find(p => p.trainers.some(x => x.trim() === n));
    return r ? r.place : '';
  }
  function rulesFor(i) {
    const t = R.TR[i]; if (!t) return { place: '', rules: [] };
    const place = placeOf(t.name), key = place + ' | ' + t.name.trim();
    const rules = (window.RNB_BATTLE_EFFECTS || []).filter(r => { try { return new RegExp(r.match).test(key); } catch (e) { return false; } });
    return { place, rules };
  }
  function clearAuto() { // remet les valeurs d'avant, sauf si l'utilisateur les a changées depuis
    const a = S.autoFx; if (!a || !a.applied) return;
    for (const k in a.applied) if (S.field[k] === a.applied[k].v) S.field[k] = a.applied[k].prev;
    a.applied = {};
  }
  function applyAutoFor(i) {
    clearAuto();
    const { place, rules } = rulesFor(i);
    const applied = {}, labels = [], notes = []; let eot = 0;
    for (const r of rules) {
      const keys = Object.keys(r.field || {});
      if (keys.length) labels.push(r.label); else if (!r.note) notes.push(r.label);
      if (r.note) notes.push(keys.length ? r.note : `${r.label} : ${r.note}`);
      if (r.eot) eot = r.eot;
      for (const k of keys) { if (!(k in applied)) applied[k] = { prev: S.field[k] }; applied[k].v = r.field[k]; S.field[k] = r.field[k]; }
    }
    S.autoFx = rules.length ? { trainer: i, place, labels, notes, eot, applied, removed: false } : null;
  }
  function setTrainer(i) { S.trainer = i; S.active = 0; S.fainted = {}; S.ai = {}; applyAutoFor(i); }

  /* ---------- pièges d'entrée (côté adverse) ---------- */
  function entryHazard(mon, s) {
    const f = S.field, sr = !!f[s + 'SR'], sp = +f[s + 'Spikes'] || 0;
    if (!sr && !sp) return null;
    const max = mon.maxHP(), types = mon.types || [];
    if (mon.item === 'Heavy-Duty Boots') return { dmg: 0, pct: 0, why: 'Grosses Bottes' };
    if (mon.ability === 'Magic Guard') return { dmg: 0, pct: 0, why: 'Garde Magik' };
    let dmg = 0; const why = [];
    if (sr) { const eff = types.reduce((m, t) => m * (ROCK_EFF[t] || 1), 1); dmg += Math.floor(eff * max / 8); why.push(`Piège de Roc ×${eff}`); }
    if (sp) {
      const air = !f.gravity && mon.item !== 'Iron Ball' && (types.includes('Flying') || mon.ability === 'Levitate' || mon.item === 'Air Balloon');
      if (air) why.push('immunisé aux Picots');
      else { dmg += Math.floor(max / [0, 8, 6, 4][sp]); why.push(`Picots ×${sp}`); }
    }
    return { dmg, pct: Math.round(dmg / max * 1000) / 10, why: why.join(', ') };
  }

  /* ---------- Distorsion : l'ordre d'envoi utilise « plus lent = joue en premier » ---------- */
  function rescoreTR(c) { // même barème que aiswitch.js (scoreOne), avec aiFaster recalculé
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
    c.s = s; c.why = why + ' (Distorsion)';
  }
  function applyTrickRoom(sw) {
    const rows = sw.rows;
    for (const o of rows) {
      o.aiFaster = o.aiSpe <= o.plSpe; // sous Distorsion le plus lent agit d'abord ; égalité = l'IA se voit « plus rapide »
      for (const w of ['max', 'min']) { o[w].aiFaster = o.aiFaster; rescoreTR(o[w]); }
      o.certain = o.max.s === o.min.s; o.sMax = Math.max(o.max.s, o.min.s); o.sMin = Math.min(o.max.s, o.min.s);
    }
    const rank = key => rows.slice().sort((a, b) => (b[key].s - a[key].s) || (a.idx - b.idx));
    sw.pickMax = rank('max')[0]; sw.pickMin = rank('min')[0];
    let sawFaster = false;
    for (const o of rows.slice().sort((a, b) => a.idx - b.idx)) { if (o.aiFaster) sawFaster = true; o.midOK = (o.aiFaster || sawFaster) ? !o.max.aiOHKOd : !o.max.ai2HKOd; }
    sw.midPick = rows.filter(o => o.midOK).sort((a, b) => (b.max.s - a.max.s) || (a.idx - b.idx))[0] || null;
    sw.rows = rank('max');
    return sw;
  }
  const moveList = st => { const m = (st.moves || []).filter(Boolean).slice(0, 4); while (m.length < 4) m.push('(No Move)'); return m; };
  /* Attaques dont la puissance monte à chaque utilisation consécutive (le moteur ne calcule que le 1er tour) */
  const RAMP = {
    'Rollout': { turns: 5, bp: (b, n, curl) => b * 2 ** (n - 1) * (curl ? 2 : 1) },
    'Ice Ball': { turns: 5, bp: (b, n, curl) => b * 2 ** (n - 1) * (curl ? 2 : 1) },
    'Fury Cutter': { turns: 3, bp: (b, n) => Math.min(160, b * 2 ** (n - 1)) },
    'Echoed Voice': { turns: 5, bp: (b, n) => Math.min(200, b * n) },
  };
  // Puissance de l'attaque à son n-ième tour consécutif (null si l'attaque n'est pas concernée)
  function rampBP(name, n, curl) {
    const r = RAMP[name]; if (!r) return null;
    let b = 0; try { b = new C.Move(R.gen, name).bp; } catch (e) { return null; }
    return r.bp(b, ((n - 1) % r.turns) + 1, curl);
  }
  function calcOne(att, def, field, mv, bp) {
    const opt = { ability: att.ability, item: att.item, species: att.name };
    if (bp) opt.overrides = { basePower: bp };
    return C.calculate(R.gen, att, def, new C.Move(R.gen, mv, opt), field);
  }
  // ramp : { turn, curl } = tour choisi pour Roulade / Taillade… (1 = premier tour)
  function calcAll(att, def, field, moves, ramp) {
    return moves.map(mv => {
      try { let bp = ramp && RAMP[mv] && ((ramp.turn || 1) > 1 || ramp.curl) ? rampBP(mv, ramp.turn || 1, ramp.curl) : null; if (mv === 'Retaliate' && ramp && ramp.retal) bp = 140; return calcOne(att, def, field, mv, bp); }
      catch (e) { return C.calculate(R.gen, att, def, new C.Move(R.gen, '(No Move)'), field); }
    });
  }

  /* ---------- rendu ---------- */
  const sel = (id, opts, v) => `<select data-k="${id}">${opts.map(([k, l]) => `<option value="${k}" ${String(v) === String(k) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  function monForm(side, st) {
    const p = side;
    const ivev = `<div class="ivev"><span></span>${R.STATS.map(s => `<span class="h">${s[1]}</span>`).join('')}
      <span class="muted">IV</span>${R.STATS.map(([k]) => `<input type="number" min="0" max="31" data-k="${p}.ivs.${k}" value="${st.ivs?.[k] ?? 31}">`).join('')}
      <span class="muted">EV</span>${R.STATS.map(([k]) => `<input type="number" min="0" max="252" data-k="${p}.evs.${k}" value="${st.evs?.[k] ?? 0}">`).join('')}</div>`;
    const editable = side === 'player';
    return `
      ${editable ? `<div class="f"><label>Pokémon</label><input list="dl-species" data-k="player.species" value="${R.esc(N(st.species))}" placeholder="Nom français ou anglais"></div>${N(st.species) !== st.species ? `<div class="f"><span></span><span class="small muted">EN : ${R.esc(st.species)}</span></div>` : ''}` : ''}
      <div class="f"><label>Niveau</label><input type="number" min="1" max="100" data-k="${p}.level" value="${st.level}" ${editable ? '' : 'disabled'}></div>
      ${editable ? `<div class="f"><label>Nature <a href="javascript:void 0" class="nat-btn" data-nattoggle title="Afficher la table des natures">table</a></label>${sel('player.nature', NATURES.map(n => [n, T.natureLabel(n)]), st.nature)}</div>
      <div class="nat-pop" id="natpop" hidden>${T.natureTable(st.nature)}</div>
      <div class="f"><label>Talent <span class="info-i" data-ability="${R.esc(st.ability)}">ⓘ</span></label><input list="dl-abilities" data-k="player.ability" data-ability="" value="${R.esc(st.ability)}"></div>` : `<div class="f"><label>Nature</label><span data-tip="${R.esc(T.natureTable(st.nature))}" class="dotted">${R.esc(T.natureLabel(st.nature))}</span></div>
      <div class="f"><label>Talent</label><span class="dotted" data-ability="${R.esc(st.ability)}">${R.esc(T.abilityLabel(st.ability))} ⓘ</span></div>`}
      <div class="f"><label>Objet</label><input list="dl-items" data-k="${p}.item" value="${R.esc(st.item)}"></div>
      <div class="f"><label>PV actuels %</label><input type="number" min="1" max="100" data-k="${p}.hp" value="${st.hp ?? 100}"></div>
      <div class="f"><label>Statut</label>${sel(p + '.status', STATUS, st.status || '')}</div>
      ${editable ? `<div class="moves-in">${[0, 1, 2, 3].map(i => `<input list="dl-moves" placeholder="Attaque ${i + 1}" data-k="player.moves.${i}" value="${R.esc(st.moves[i] || '')}">`).join('')}</div>` : `<div class="small muted">${st.moves.map(R.esc).join(' / ')}</div>`}
      <details ${editable ? '' : ''}><summary>IV / EV</summary>${editable ? ivev : `<div class="small muted">IV : ${R.STATS.map(([k, l]) => `${l} ${st.ivs[k]}`).join(', ')} · EV : 0</div>`}</details>
      ${boostPanel(p, st, (() => { try { return boostsAll(); } catch (e) { return null; } })())}`;
  }

  /* ---------- changements de stats automatiques : talents d'entrée et effets d'attaque ---------- */
  const clamp6 = v => Math.max(-6, Math.min(6, v));
  const addB = (a, b) => { const o = Object.assign({}, a); for (const k in b) o[k] = clamp6((o[k] || 0) + b[k]); for (const k in o) if (!o[k]) delete o[k]; return o; };
  const STATFR = { atk: 'Atq', def: 'Déf', spa: 'AtqS', spd: 'DéfS', spe: 'Vit' };
  const fmtB = d => Object.entries(d).filter(([, v]) => v).map(([k, v]) => `${STATFR[k]} ${v > 0 ? '+' : '−'}${Math.abs(v)}`).join(', ');
  const ABFR = n => T.abilityLabel ? T.abilityLabel(n) : n;
  // Changement de stats subi par un Pokémon dont le talent est `abil` (byFoe : causé par l'adversaire)
  function statChange(abil, delta, byFoe) {
    let d = Object.assign({}, delta); const notes = [];
    if (byFoe) {
      const drop = ks => { const hit = ks.filter(k => d[k] < 0); hit.forEach(k => delete d[k]); return hit.length > 0; };
      if (['Clear Body', 'White Smoke', 'Full Metal Body'].includes(abil) && drop(Object.keys(d))) notes.push(`bloqué par ${ABFR(abil)}`);
      if (abil === 'Hyper Cutter' && drop(['atk'])) notes.push(`Atq protégée par ${ABFR(abil)}`);
      if (abil === 'Big Pecks' && drop(['def'])) notes.push(`Déf protégée par ${ABFR(abil)}`);
    }
    if (abil === 'Contrary') { for (const k in d) d[k] = -d[k]; if (Object.keys(d).length) notes.push(ABFR(abil) + ' : inversé'); }
    if (abil === 'Simple') { for (const k in d) d[k] *= 2; if (Object.keys(d).length) notes.push(ABFR(abil) + ' : doublé'); }
    if (byFoe && Object.values(d).some(v => v < 0)) {
      if (abil === 'Defiant') { d.atk = (d.atk || 0) + 2; notes.push(ABFR(abil) + ' : Atq +2'); }
      if (abil === 'Competitive') { d.spa = (d.spa || 0) + 2; notes.push(ABFR(abil) + ' : AtqS +2'); }
    }
    return { d, notes };
  }
  // Talents qui modifient les stats à l'entrée sur le terrain
  function entryFx(pSt, aSt) {
    const res = { player: { b: {}, notes: [] }, ai: { b: {}, notes: [] } };
    if (!pSt || !aSt) return res;
    const put = (side, d, txt) => { res[side].b = addB(res[side].b, d); res[side].notes.push(txt + (fmtB(d) ? ' : ' + fmtB(d) : '')); };
    for (const [me, st, foe, fst] of [['player', pSt, 'ai', aSt], ['ai', aSt, 'player', pSt]]) {
      const a = st.ability, src = `${ABFR(a)} de ${N(st.species)}`;
      if (a === 'Intimidate') {
        const fa = fst.ability;
        if (['Inner Focus', 'Oblivious', 'Own Tempo', 'Scrappy'].includes(fa)) res[foe].notes.push(`${src} bloquée par ${ABFR(fa)}`);
        else if (fa === 'Guard Dog') put(foe, { atk: 1 }, `${src} (${ABFR(fa)})`);
        else {
          const r = statChange(fa, { atk: -1 }, true);
          if (fa === 'Rattled') { r.d.spe = (r.d.spe || 0) + 1; r.notes.push(ABFR(fa) + ' : Vit +1'); }
          if (fst.item === 'Adrenaline Orb') { r.d.spe = (r.d.spe || 0) + 1; r.notes.push('Adrenaline Orb : Vit +1'); }
          put(foe, r.d, src + (r.notes.length ? ` (${r.notes.join(', ')})` : ''));
        }
      }
      if (a === 'Download') {
        let st2 = null; try { st2 = mkPokemon(Object.assign({}, fst, { boosts: {} })).rawStats; } catch (e) { }
        if (st2) put(me, st2.def < st2.spd ? { atk: 1 } : { spa: 1 }, src);
      }
      if (a === 'Intrepid Sword') put(me, { atk: 1 }, src);
      if (a === 'Dauntless Shield') put(me, { def: 1 }, src);
    }
    return res;
  }
  // Boosts effectifs = réglages manuels + talents d'entrée
  function boostsAll() {
    const aSt = aiState(S.active);
    const fx = entryFx(S.player, aSt);
    const on = S.entryOn !== false;
    return { fx, on, player: on ? addB(S.player.boosts || {}, fx.player.b) : addB(S.player.boosts || {}, {}), ai: aSt ? (on ? addB(aSt.boosts || {}, fx.ai.b) : addB(aSt.boosts || {}, {})) : {} };
  }
  // Effet d'une attaque sur les stats (attaquant / cible), selon les talents
  function moveFx(name, attSt, defSt) {
    const fx = (window.RNB_MOVE_FX || {})[name]; if (!fx) return null;
    const aa = attSt.ability, da = defSt.ability, notes = [];
    let c = fx.c;
    if (aa === 'Serene Grace' && c < 100) { c = Math.min(100, c * 2); notes.push(ABFR(aa) + ' : chance ×2'); }
    let foe = fx.foe ? Object.assign({}, fx.foe) : null, self = fx.self ? Object.assign({}, fx.self) : null;
    if (aa === 'Sheer Force') { foe = null; if (self && Object.values(self).some(v => v > 0)) self = null; notes.push(ABFR(aa) + ' : effet supprimé'); }
    if (foe && da === 'Shield Dust') { foe = null; notes.push(ABFR(da) + ' : effet bloqué'); }
    let foeD = {}, selfD = {};
    if (foe) { const r = statChange(da, foe, true); foeD = r.d; notes.push(...r.notes); }
    if (self) { const r = statChange(aa, self, false); selfD = r.d; notes.push(...r.notes); }
    if (!fmtB(foeD) && !fmtB(selfD)) return notes.length ? { c, foeD, selfD, notes, none: true } : null;
    return { c, foeD, selfD, notes };
  }

  /* ---------- modificateurs de stats (−6 … +6) ---------- */
  const stageMult = n => n >= 0 ? (2 + n) / 2 : 2 / (2 - n);
  const multTxt = n => { const m = stageMult(n); return '×' + (Math.round(m * 100) / 100).toString().replace('.', ','); };
  // Raccourcis : [libellé, modifs appliquées à ce côté, info-bulle]
  const PRESETS = [
    ['Danse Lames', { atk: 2 }, 'Atq +2'], ['Machination', { spa: 2 }, 'AtqS +2'], ['Danse Draco', { atk: 1, spe: 1 }, 'Atq +1, Vit +1'],
    ['Gonflette', { atk: 1, def: 1 }, 'Atq +1, Déf +1'], ['Plénitude', { spa: 1, spd: 1 }, 'AtqS +1, DéfS +1'], ['Hâte', { spe: 2 }, 'Vit +2'],
    ['Exuviation', { atk: 2, spa: 2, spe: 2, def: -1, spd: -1 }, 'Atq/AtqS/Vit +2, Déf/DéfS −1'],
    ['Intimidation', { atk: -1 }, 'Atq −1 (subi)'], ['Toile Gluante', { spe: -1 }, 'Vit −1 (subi)'],
  ];
  function boostState(p) {
    if (p === 'player') return S.player;
    S.ai[S.active] = S.ai[S.active] || {}; return S.ai[S.active];
  }
  function boostPanel(p, st, all) {
    const b = st.boosts || {};
    const auto = all && all.on ? all.fx[p].b : {}, notes = all ? all.fx[p].notes : [];
    let stats = null; try { stats = mkPokemon(Object.assign({}, st, { boosts: {} })).rawStats; } catch (e) { }
    const any = BOOSTS.some(([k]) => b[k]);
    return `<div class="boostpanel" data-bp="${p}"><div class="bp-h"><b>Modificateurs de stats</b>${any ? `<button type="button" class="fxb" data-bstreset="${p}">Réinitialiser</button>` : ''}</div>
      <div class="bp-grid">${BOOSTS.map(([k, l]) => { const m = b[k] || 0, a = auto[k] || 0, v = clamp6(m + a); const eff = stats ? Math.floor(stats[k] * stageMult(v)) : null;
        return `<div class="bp-stat ${v > 0 ? 'up' : v < 0 ? 'down' : ''}"><span class="bp-l">${l}</span>
          <button type="button" data-bst="${p}.${k}" data-d="-1" ${m <= -6 ? 'disabled' : ''}>−</button><span class="bp-v" ${a ? `title="dont ${a > 0 ? '+' : ''}${a} par talent"` : ''}>${v > 0 ? '+' + v : v}${a ? '*' : ''}</span><button type="button" data-bst="${p}.${k}" data-d="1" ${m >= 6 ? 'disabled' : ''}>+</button>
          <span class="bp-e small">${stats ? (v ? `${stats[k]} → <b>${eff}</b>` : stats[k]) : ''} <span class="muted">${v ? multTxt(v) : ''}</span></span></div>`; }).join('')}</div>
      ${notes.length ? `<div class="bp-auto small"><label><input type="checkbox" data-k="entryOn" ${all.on ? 'checked' : ''}> Talents à l'entrée :</label> ${notes.map(n => `<span class="${all.on ? '' : 'muted'}" style="${all.on ? '' : 'text-decoration:line-through'}">${R.esc(n)}</span>`).join(' · ')} ${all.on && fmtB(auto) ? '<span class="muted">(* inclus)</span>' : ''}</div>` : ''}
      <div class="bp-pre">${PRESETS.map(([l, m, tip], i) => `<button type="button" class="fxb" data-bpre="${p}.${i}" title="${tip}">${l}</button>`).join('')}</div></div>`;
  }
  function refreshBoosts() {
    let all = null; try { all = boostsAll(); } catch (e) { }
    for (const p of ['player', 'ai']) {
      const el = document.querySelector(`.boostpanel[data-bp="${p}"]`); if (!el) continue;
      const st = p === 'player' ? S.player : aiState(S.active); if (!st) continue;
      el.outerHTML = boostPanel(p, st, all);
    }
  }
  function onBoostClick(e) {
    const rc = e.target.closest('[data-rampcurl]');
    const rt = e.target.closest('[data-retal]');
    if (rt) { if (e.target.tagName !== 'INPUT') return; boostState(rt.dataset.retal).koLast = e.target.checked; save(); compute(); return; }
    if (rc) { if (e.target.tagName !== 'INPUT') return; const o = boostState(rc.dataset.rampcurl); o.curled = e.target.checked; save(); compute(); return; }
    const b = e.target.closest('[data-bst],[data-bpre],[data-bstreset],[data-fxa],[data-ramp]'); if (!b) return;
    if (b.dataset.ramp) { const [p, n] = b.dataset.ramp.split('.'); boostState(p).rampTurn = +n; save(); compute(); return; }
    if (b.dataset.fxa) { e.stopPropagation(); const d = JSON.parse(b.dataset.fxa); for (const p of ['player', 'ai']) if (d[p]) { const o = boostState(p); o.boosts = addB(o.boosts || {}, d[p]); } }
    else if (b.dataset.bstreset) { boostState(b.dataset.bstreset).boosts = {}; }
    else if (b.dataset.bst) {
      const [p, k] = b.dataset.bst.split('.'); const o = boostState(p); o.boosts = Object.assign({}, o.boosts);
      o.boosts[k] = Math.max(-6, Math.min(6, (o.boosts[k] || 0) + +b.dataset.d));
    } else {
      const [p, i] = b.dataset.bpre.split('.'); const o = boostState(p); o.boosts = Object.assign({}, o.boosts);
      for (const [k, d] of Object.entries(PRESETS[+i][1])) o.boosts[k] = Math.max(-6, Math.min(6, (o.boosts[k] || 0) + d));
    }
    save(); compute();
  }

  function render(q) {
    R = window.RNB; load();
    if (q && q.t !== undefined && R.TR[+q.t]) { setTrainer(+q.t); save(); history.replaceState(null, '', '#/calc'); }
    if (q && q.m !== undefined) {
      const m = R.Box.all()[+q.m];
      if (m) { S.player = playerFromBox(m); save(); }
      history.replaceState(null, '', '#/calc');
    }
    if (S.trainer == null) { const cap = R.currentCap(); S.trainer = 0; }
    // Nouvelle sauvegarde importée : on recharge le Pokémon choisi (IV, niveau, attaques, évolution…)
    { const bx = R.Box.get();
      if (S.player.from && bx.date && S.player.boxDate !== bx.date) { const m = R.Box.all().find(x => x.uid === S.player.from); if (m) S.player = playerFromBox(m); else S.player.boxDate = bx.date; save(); } }
    { const tk = ++renderToken; setTimeout(() => bind(tk)); };
    const box = R.Box.all();
    const t = R.TR[S.trainer];
    const cap = R.currentCap();
    return `${datalists()}<h1>Calculateur</h1>
      <p><a class="pill" href="#/simu?new=1" style="border-color:var(--acc);color:var(--acc)">▶ Préjouer ce combat tour par tour</a></p>
      ${R.Box.get().date && !R.Box.get().v ? '<div class="note"><a href="#/equipe">Réimporte ta sauvegarde</a> : les IV de l\'ancien import étaient mal lus.</div>' : ''}
      <p class="small muted">Moteur de dégâts Run &amp; Bun (calc de Dekzeh / SylmarDev). Level cap actuel : <b>${cap.cap}</b>. Clique sur un Pokémon adverse pour le rendre actif, sur KO pour le marquer K.O., sur une attaque pour le détail.</p>
      <div id="results"></div>
      <div class="calc">
        <div class="card side-panel"><h2>${R.esc(N(S.player.species))} ${R.sprite(S.player.species)}</h2>
          ${box.length ? `<div class="f"><label>Ma sauvegarde</label><select id="frombox"><option value="">— choisir —</option>${box.map((m, i) => `<option value="${i}" ${S.player.from === m.uid ? 'selected' : ''}>${R.esc(m.where)} · ${R.esc(m.nickname && m.nickname.toLowerCase() !== m.species.toLowerCase() ? m.nickname + ' (' + N(m.species) + ')' : N(m.species))} niv. ${m.level}</option>`).join('')}</select></div>` : `<p class="small"><a href="#/equipe">Importe ta sauvegarde</a> pour choisir tes Pokémon directement.</p>`}
          ${R.Box.get().party.length ? `<div class="small muted" style="margin:4px 0">Ton équipe (sauvegarde) : clique pour mettre en jeu</div><div class="party">${R.Box.get().party.map((m, i) => `<div class="slot ${S.player.from === m.uid ? 'on' : ''}" data-pslot="${i}" title="${R.esc(NB(m.species))}">${R.sprite(m.species, 'sm')}<div class="small">${R.esc((m.nickname || N(m.species)).slice(0, 10))}</div><div class="lv">niv. ${m.level}</div></div>`).join('')}</div><div style="height:8px"></div>` : ''}
          ${R.Box.get().boxes.flat().length ? (() => { const B = R.Box.get(); let k = B.party.length; return `<details class="pcbox" ${S.ui && S.ui.pcOpen ? 'open' : ''}><summary>PC (${B.boxes.flat().length} Pokémon) : clique pour mettre en jeu</summary>
            <input type="search" id="pcfilter" placeholder="Filtrer (nom FR/EN, talent, attaque…)" style="width:100%;margin:6px 0">
            ${B.boxes.map((bx, bi) => { const start = k; k += bx.length; return bx.length ? `<div class="pcbox-h small muted">Boîte ${bi + 1}</div><div class="party pcgrid">${bx.map((m, j) => `<div class="slot ${S.player.from === m.uid ? 'on' : ''}" data-boxi="${start + j}" data-search="${R.esc((m.species + ' ' + N(m.species) + ' ' + (m.nickname || '') + ' ' + m.ability + ' ' + m.moves.join(' ')).toLowerCase())}" title="${R.esc(NB(m.species))} niv. ${m.level} · ${R.esc(m.nature)} · ${R.esc(m.moves.join(', '))}">${R.sprite(m.species, 'sm')}<div class="small">${R.esc((m.nickname || N(m.species)).slice(0, 10))}</div><div class="lv">niv. ${m.level}</div></div>`).join('')}</div>` : ''; }).join('')}
          </details><div style="height:8px"></div>`; })() : ''}
          ${monForm('player', S.player)}
        </div>
        <div class="card side-panel"><h2>Adversaire</h2>
          <div class="f"><label>Dresseur</label><input id="trainer" list="dl-trainers" value="${R.esc(t ? t.name : '')}" placeholder="Rechercher un dresseur…"></div>
          <div id="fxban"></div>
          <div class="small muted" style="margin:2px 0 6px">Ordre d'envoi prévu face à ton ${R.esc(N(S.player.species))} : <b>#1</b> = prochain Pokémon envoyé après le K.O. de l'actif.</div>
          <div class="party">${t ? t.mons.map((m, i) => `<div class="slot ${i === S.active ? 'on' : ''} ${S.fainted[i] ? 'ko' : ''}" data-slot="${i}" title="${R.esc(NB(m.species))}"><div class="slot-top"><span class="rk ${i === S.active ? 'rk-on' : ''}" data-rk="${i}">${i === S.active ? 'ON' : S.fainted[i] ? '' : '…'}</span><span class="kob ${S.fainted[i] ? 'on' : ''}" data-ko="${i}" title="${S.fainted[i] ? 'Annuler le K.O.' : 'Marquer K.O.'}">KO</span></div>${R.sprite(m.species, 'sm')}<div class="small">${R.esc(N(m.species).length > 10 ? N(m.species).slice(0, 9) + '…' : N(m.species))}</div><div class="lv">niv. ${m.level}<span data-sc="${i}"></span></div></div>`).join('') : ''}</div>
          <div id="aiform" style="margin-top:10px">${t ? `<h3 style="margin-top:6px">${R.esc(NB(t.mons[S.active].species))} ${R.sprite(t.mons[S.active].species)}</h3>${monForm('ai', aiState(S.active))}` : ''}</div>
        </div>
      </div>
      <div id="fxwrap"></div>
      <div class="card"><details><summary>Options de l'IA (influencent la probabilité des attaques)</summary><div class="row">
        ${[['firstTurnOutAiOpt', 'Premier tour de l\'IA sur le terrain'], ['playerFirstTurnOutAiOpt', 'Premier tour de ton Pokémon'], ['suckerPunchAiOpt', 'L\'IA a utilisé Sucker Punch au tour précédent'], ['protectLastAiOpt', 'L\'IA a utilisé Protect au tour précédent'], ['protectLastTwoAiOpt', 'Protect les 2 derniers tours'], ['playerCharmedOrConfusedAiOpt', 'Ton Pokémon est confus ou amoureux'], ['encoreAiOpt', 'Ta dernière attaque est « encorable »']].map(([k, l]) => `<label><input type="checkbox" data-k="opt.${k}" ${S.opt[k] ? 'checked' : ''}> ${l}</label>`).join('')}
      </div></details></div>
      <div id="switchres"></div>`;
  }

  function playerFromBox(m) {
    return { species: m.species, level: m.level, nature: m.nature, ability: m.ability, item: m.item, ivs: { ...m.ivs }, evs: { ...m.evs }, moves: m.moves.slice(0, 4), hp: m.curHP && m.maxHP ? Math.max(1, Math.round(m.curHP / m.maxHP * 100)) : 100, status: m.status || '', boosts: {}, from: m.uid, boxDate: R.Box.get().date };
  }

  /* ---------- carte « Terrain & effets » et bandeau des effets du lieu ---------- */
  const fxBtns = (k, opts, v) => opts.map(([val, l]) => `<button type="button" class="fxb ${String(v ?? '') === String(val) ? 'on' : ''}" data-fk="${k}" data-fv="${val}">${l}</button>`).join('');
  const fxCb = (k, l) => `<label class="fxcb"><input type="checkbox" data-k="field.${k}" ${S.field[k] ? 'checked' : ''}> ${l}</label>`;
  function fieldCard() {
    const f = S.field;
    const sideCol = (s, title) => `<div class="fxside"><div class="fxst">${title}</div><div class="fxcbs">${SIDEFX.map(([k, l]) => fxCb(s + k, l)).join('')}</div>
      <div class="fxrow"><span class="fxl">Picots</span>${fxBtns(s + 'Spikes', [[0, '0'], [1, '1'], [2, '2'], [3, '3']], +f[s + 'Spikes'] || 0)}</div></div>`;
    // talents de météo / champ des Pokémon actifs (proposés, jamais forcés : l'ordre d'entrée compte)
    const pills = [];
    const t = R.TR[S.trainer], aiSt = t ? aiState(S.active) : null;
    for (const [who, st] of [['ton', S.player], ['adverse', aiSt]]) {
      if (!st || !ABIL_FX[st.ability]) continue;
      const fx = ABIL_FX[st.ability];
      if (Object.keys(fx).every(k => f[k] === fx[k])) continue;
      const what = fx.weather ? 'la météo' : 'le champ';
      pills.push(`<button type="button" class="pill fxab" data-ab="${R.esc(st.ability)}" title="${R.esc(N(st.species))} (${who === 'ton' ? 'ton Pokémon' : 'adversaire'})">Appliquer ${what} de ${R.esc(st.ability)} <span class="muted">(${R.esc(N(st.species))})</span></button>`);
    }
    return `<div class="card fxcard"><h3>Terrain &amp; effets</h3>
      <div class="fxrow"><span class="fxl">Météo</span>${fxBtns('weather', WEATHERS, f.weather || '')}</div>
      <div class="fxrow"><span class="fxl">Champ</span>${fxBtns('terrain', TERRAINS, f.terrain || '')}</div>
      <div class="fxrow"><span class="fxl">Global</span>${GLOBALFX.map(([k, l]) => fxCb(k, l)).join('')}</div>
      ${pills.length ? `<div class="fxrow"><span class="fxl">Talents</span>${pills.join('')}</div>` : ''}
      <div class="fxsides">${sideCol('p', 'Ton côté')}${sideCol('a', 'Côté adverse')}</div>
      <div class="small muted">Vent Arrière double la Vitesse du côté concerné ; sous Distorsion le plus lent agit en premier (badge de vitesse et ordre d'envoi de l'IA en tiennent compte). Piège de Roc / Picots côté adverse : dégâts d'entrée affichés à côté de l'ordre d'envoi (le barème de l'IA ne les compte pas).</div></div>`;
  }
  function fxBanner() {
    const a = S.autoFx;
    if (!a || a.trainer !== S.trainer || (!a.labels.length && !a.notes.length)) return '';
    const place = a.place ? ` <span class="muted">(${R.esc(a.place)})</span>` : '';
    const head = !a.labels.length ? `<b>Effets du lieu</b>${place}`
      : a.removed ? `<b>Effets du lieu retirés</b>${place} : ${a.labels.map(R.esc).join(', ')} <button type="button" class="fxbtn" data-fx="on">Réappliquer</button>`
      : `<b>Effets du lieu appliqués automatiquement</b>${place} : ${a.labels.map(R.esc).join(', ')} <button type="button" class="fxbtn" data-fx="off">Retirer</button>`;
    let eot = '';
    if (a.eot) { try { const max = mkPokemon(S.player).maxHP(); eot = `<div>Fin de tour : ton ${R.esc(N(S.player.species))} perd <b>${Math.max(1, Math.floor(max / a.eot))} PV</b> (1/${a.eot} de ${max} PV).</div>`; } catch (e) {} }
    return `<div class="info small fxban">${head}${a.notes.map(n => `<div class="muted">Note : ${R.esc(n)}</div>`).join('')}${eot}</div>`;
  }
  function renderFx() {
    const w = document.getElementById('fxwrap'); if (w) w.innerHTML = fieldCard();
    const b = document.getElementById('fxban'); if (b) b.innerHTML = fxBanner();
  }
  function onFxClick(e) {
    const b = e.target.closest('[data-fk],[data-ab],[data-fx]'); if (!b) return;
    if (b.dataset.fk) { const k = b.dataset.fk; S.field[k] = /Spikes$/.test(k) ? +b.dataset.fv : b.dataset.fv; }
    else if (b.dataset.ab) Object.assign(S.field, ABIL_FX[b.dataset.ab] || {});
    else if (b.dataset.fx === 'off' && S.autoFx) { clearAuto(); S.autoFx.removed = true; }
    else if (b.dataset.fx === 'on' && S.autoFx) applyAutoFor(S.autoFx.trainer);
    save(); compute();
  }

  function setPath(obj, path, val) {
    const ks = path.split('.'); let o = obj;
    for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null) o[ks[i]] = {}; o = o[ks[i]]; }
    o[ks[ks.length - 1]] = val;
  }

  let renderToken = 0;
  function bind(token) {
    if (token !== renderToken) return; // un rendu plus récent a eu lieu
    const root = document.getElementById('view');
    if (!root._calcBound) { // écouteurs délégués posés une seule fois (#view persiste entre les pages)
      root._calcBound = true;
      root.addEventListener('change', e => { if (location.hash.startsWith('#/calc')) onInput(e); });
      root.addEventListener('input', e => { if (location.hash.startsWith('#/calc') && e.target.matches('input[type=number]')) onInput(e); });
      root.addEventListener('click', e => { if (location.hash.startsWith('#/calc')) onBoostClick(e); });
    }
    const tr = document.getElementById('trainer');
    tr.addEventListener('change', () => {
      const i = R.TR.findIndex(t => t.name === tr.value);
      if (i >= 0) { setTrainer(i); save(); R.route(); }
    });
    root.querySelectorAll('[data-slot]').forEach(el => el.addEventListener('click', e => {
      const ko = e.target.closest('[data-ko]');
      if (ko) { const i = +ko.dataset.ko; S.fainted[i] = !S.fainted[i]; if (!S.fainted[i]) delete S.fainted[i]; }
      else S.active = +el.dataset.slot;
      save(); R.route();
    }));
    const nt = root.querySelector('[data-nattoggle]');
    if (nt) nt.addEventListener('click', () => { const p = document.getElementById('natpop'); p.hidden = !p.hidden; });
    root.querySelectorAll('#natpop [data-nat]').forEach(td => td.addEventListener('click', () => { S.player.nature = td.dataset.nat; save(); R.route(); }));
    root.querySelectorAll('[data-pslot]').forEach(el => el.addEventListener('click', () => { const m = R.Box.get().party[+el.dataset.pslot]; if (m) { S.player = playerFromBox(m); save(); R.route(); } }));
    root.querySelectorAll('[data-boxi]').forEach(el => el.addEventListener('click', () => { const m = R.Box.all()[+el.dataset.boxi]; if (m) { S.player = playerFromBox(m); S.ui = Object.assign({}, S.ui, { pcOpen: true }); save(); R.route(); } }));
    const pcd = root.querySelector('details.pcbox'); if (pcd) pcd.addEventListener('toggle', () => { S.ui = Object.assign({}, S.ui, { pcOpen: pcd.open }); save(); });
    const pcf = document.getElementById('pcfilter');
    if (pcf) pcf.addEventListener('input', () => { const q = pcf.value.trim().toLowerCase(); root.querySelectorAll('[data-boxi]').forEach(el => { el.style.display = !q || el.dataset.search.includes(q) ? '' : 'none'; }); });
    const fb = document.getElementById('frombox');
    if (fb) fb.addEventListener('change', () => { const m = R.Box.all()[+fb.value]; if (m) { S.player = playerFromBox(m); save(); R.route(); } });
    for (const id of ['fxwrap', 'fxban']) { const el = document.getElementById(id); if (el) el.addEventListener('click', onFxClick); }
    compute();
  }

  function onInput(e) {
    const el = e.target; const k = el.dataset.k; if (!k) return;
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if (el.type === 'number' || (el.tagName === 'SELECT' && /boosts/.test(k))) v = v === '' ? 0 : +v;
    if (k.startsWith('ai.')) {
      const sub = k.slice(3); S.ai[S.active] = S.ai[S.active] || {};
      setPath(S.ai[S.active], sub, v);
    } else setPath(S, k, v);
    if (k === 'player.species') {
      const en = window.RNBNames ? window.RNBNames.toEn(v) : v;
      if (!en) return; // nom incomplet : on attend
      S.player.species = en; v = en;
      const sp = R.species(en);
      if (sp) { S.player.ability = sp.abilities ? sp.abilities[0] : S.player.ability; S.player.from = null; save(); R.route(); return; }
    }
    save(); compute();
  }

  const pct = (d, hp) => Math.round(d / hp * 1000) / 10;
  function dmgArr(r) { const d = r.damage; if (typeof d === 'number') return [d]; if (Array.isArray(d[0])) return d[0].map((x, i) => d.reduce((s, h) => s + h[i], 0)); return d; }

  // Ligne « tour par tour » des attaques qui montent en puissance (Roulade, Taillade…)
  function rampLine(name, ctx, defender) {
    const R0 = RAMP[name]; if (!R0) return '';
    const isRoll = name === 'Rollout' || name === 'Ice Ball';
    const turn = Math.min(R0.turns, ctx.att.rampTurn || 1), curl = isRoll && !!ctx.att.curled;
    let att, def; try { att = mkPokemon(ctx.att); def = mkPokemon(ctx.def); } catch (e) { return ''; }
    const hp = def.originalCurHP, max = def.maxHP();
    const rows = []; let sumLo = 0, sumHi = 0, koLo = 0, koHi = 0;
    for (let n = turn; n <= R0.turns; n++) {
      let a; try { a = dmgArr(calcOne(att, def, ctx.field, name, rampBP(name, n, curl))); } catch (e) { return ''; }
      const lo = Math.min(...a), hi = Math.max(...a);
      sumLo += lo; sumHi += hi; const k = n - turn + 1;
      if (!koHi && sumHi >= hp) koHi = k; if (!koLo && sumLo >= hp) koLo = k;
      rows.push(`T${n} ${pct(lo, max)}–${pct(hi, max)}%`);
    }
    const left = R0.turns - turn + 1;
    const ko = koLo ? (koLo === koHi ? `K.O. en ${koLo} tour${koLo > 1 ? 's' : ''}` : `K.O. en ${koHi} à ${koLo} tours`) : koHi ? `K.O. possible en ${koHi} tour${koHi > 1 ? 's' : ''}` : `pas de K.O. en ${left} tour${left > 1 ? 's' : ''}`;
    const tip = isRoll ? 'Puissance doublée à chaque tour (5 tours, l\'attaquant est bloqué dessus), encore ×2 après Boul\'Armure. Suppose que chaque coup touche.' : name === 'Fury Cutter' ? 'Puissance doublée à chaque utilisation consécutive, jusqu\'à 160.' : 'Puissance +40 à chaque tour où l\'attaque est utilisée, jusqu\'à 200.';
    const btns = Array.from({ length: R0.turns }, (_, i) => `<button type="button" class="fxb ${i + 1 === turn ? 'on' : ''}" data-ramp="${ctx.side}.${i + 1}">${i + 1}</button>`).join('');
    return `<span class="mvfx ramp" title="${R.esc(tip)}"><span>Tour</span>${btns}${isRoll ? `<label class="small"><input type="checkbox" data-rampcurl="${ctx.side}" ${curl ? 'checked' : ''}> Boul'Armure utilisée</label>` : ''}</span>
      <span class="mvfx" title="${R.esc(tip)}">↗ ${rows.join(' · ')} · <b>${ko}</b></span>`;
  }

  // Vengeance : puissance 70 → 140 si un allié a été mis K.O. au tour précédent
  function retalLine(ctx, defender) {
    const on = !!ctx.att.koLast;
    let other = '';
    try { const a = dmgArr(calcOne(mkPokemon(ctx.att), mkPokemon(ctx.def), ctx.field, 'Retaliate', on ? null : 140)); other = `${pct(Math.min(...a), defender.maxHP())}–${pct(Math.max(...a), defender.maxHP())}%`; } catch (e) { }
    return `<span class="mvfx" title="Vengeance double de puissance (70 → 140) si un Pokémon de son équipe a été mis K.O. au tour précédent.">
      <label><input type="checkbox" data-retal="${ctx.side}" ${on ? 'checked' : ''}> allié K.O. au tour précédent (×2)</label>
      <span>${on ? `sans K.O. : ${other}` : `après un K.O. : <b>${other}</b>`}</span></span>`;
  }

  // Ligne « effet de l'attaque » d'une tuile : changement de stats + dégâts du coup suivant
  function fxLine(name, ctx, defender) {
    const f = moveFx(name, ctx.att, ctx.def); if (!f) return '';
    const foeSide = ctx.side === 'player' ? 'ai' : 'player';
    const parts = [];
    if (fmtB(f.foeD)) parts.push(`cible ${fmtB(f.foeD)}`);
    if (fmtB(f.selfD)) parts.push(`lanceur ${fmtB(f.selfD)}`);
    let next = '';
    if (!f.none) {
      try {
        const att2 = mkPokemon(Object.assign({}, ctx.att, { boosts: addB(ctx.att.boosts || {}, f.selfD) }));
        const def2 = mkPokemon(Object.assign({}, ctx.def, { boosts: addB(ctx.def.boosts || {}, f.foeD) }));
        const r2 = calcAll(att2, def2, ctx.field, [name])[0]; const a2 = dmgArr(r2);
        const lo = Math.min(...a2), hi = Math.max(...a2);
        next = ` · coup suivant <b>${pct(lo, defender.maxHP())}–${pct(hi, defender.maxHP())}%</b>`;
      } catch (e) { }
    }
    const apply = f.none ? '' : { [ctx.side]: f.selfD, [foeSide]: f.foeD };
    const tip = (f.c < 100 ? `${f.c} % de chances. ` : '') + (f.notes.length ? f.notes.join(' · ') + '. ' : '');
    return `<span class="mvfx" title="${R.esc(tip)}">${f.none ? `<span class="muted">${R.esc(f.notes.join(' · '))}</span>` : `${parts.join(' · ')} <span class="muted">(${f.c} %)</span>${next}`}
      ${apply ? `<button type="button" class="fxb" data-fxa="${R.esc(JSON.stringify(apply))}" title="Ajouter cet effet aux modificateurs de stats">appliquer</button>` : ''}</span>`;
  }

  function resBlock(results, defender, probs, ctx) {
    let best = -1, bestV = -1;
    results.forEach((r, i) => { const v = Math.max(...dmgArr(r)); if (v > bestV) { bestV = v; best = i; } });
    return `<div class="mvgrid">` + results.map((r, i) => {
      const name = r.move.name;
      if (name === '(No Move)') return '<div class="tile empty">—</div>';
      const arr = dmgArr(r); const lo = Math.min(...arr), hi = Math.max(...arr);
      let ko = '';
      try { ko = hi > 0 ? r.kochance().text : ''; } catch (e) {}
      const kill = hi >= defender.originalCurHP;
      const desc = (() => { try { return r.fullDesc(); } catch (e) { return name; } })();
      return `<div class="tile ${i === best && hi > 0 ? 'best' : ''} ${kill ? 'kill' : ''}" data-desc="${R.esc(desc)}" title="${R.esc(ko)}${hi > 0 ? ` · ${lo}–${hi} PV` : ''}">
        <span class="mv">${R.esc(name)}</span><span class="pct">${hi > 0 ? `${pct(lo, defender.maxHP())}–${pct(hi, defender.maxHP())}%` : '<span class="muted">—</span>'}</span>
        <span class="ko">${hi > 0 ? R.esc(ko.replace(/guaranteed /, '').replace(/chance to /, '')) : 'statut'}</span>${probs ? `<span class="prob" title="Probabilité que l'IA choisisse cette attaque">IA ${(probs[i] * 100).toFixed(0)}%</span>` : '<span></span>'}${ctx && hi > 0 ? fxLine(name, ctx, defender) : ''}${ctx && hi > 0 ? rampLine(name, ctx, defender) : ''}${ctx && name === 'Retaliate' ? retalLine(ctx, defender) : ''}</div>`;
    }).join('') + `</div>`;
  }


  function compute() {
    const out = document.getElementById('results'); if (!out) return;
    renderFx(); refreshBoosts();
    const t = R.TR[S.trainer];
    if (!t) { out.innerHTML = '<p class="muted">Choisis un dresseur.</p>'; return; }
    let player, ai;
    const BA = boostsAll();
    const pSt = Object.assign({}, S.player, { boosts: BA.player });
    try { player = mkPokemon(pSt); } catch (e) { out.innerHTML = `<div class="note">Ton Pokémon est invalide : ${R.esc(e.message)}</div>`; return; }
    const aiSt = Object.assign(aiState(S.active), { boosts: BA.ai });
    try { ai = mkPokemon(aiSt); } catch (e) { out.innerHTML = `<div class="note">Pokémon adverse invalide : ${R.esc(e.message)}</div>`; return; }
    const fP = mkField(S.field, true), fA = mkField(S.field, false);
    const rampOf = st => ({ turn: st.rampTurn || 1, curl: !!st.curled, retal: !!st.koLast });
    const pRes = calcAll(player, ai, fP, moveList(S.player), rampOf(S.player));
    const aRes = calcAll(ai, player, fA, moveList(aiSt), rampOf(aiSt));
    const pSpe = pRes[0].attacker.stats.spe, aSpe = aRes[0].attacker.stats.spe;
    const TR = !!S.field.trickRoom; // Distorsion : le plus lent agit en premier
    const fastest = TR ? (pSpe < aSpe ? '0' : pSpe > aSpe ? '1' : 'tie') : (pSpe > aSpe ? '0' : pSpe < aSpe ? '1' : 'tie');

    // Probabilités d'attaque de l'IA
    let probs = null, probErr = '';
    const remaining = t.mons.map((m, i) => i).filter(i => i !== S.active && !S.fainted[i]);
    const opt = Object.assign({}, S.opt, { lastMonAiOpt: remaining.length === 0, playerLastMonAiOpt: false });
    try { probs = C.generateMoveDist([pRes, aRes], fastest, opt); if (!probs || probs.some(x => isNaN(x))) probs = null; }
    catch (e) { probErr = e.message; probs = null; }

    // Prédiction du prochain Pokémon
    const cands = remaining.map(i => ({ idx: i, mon: mkPokemon(Object.assign(aiState(i), { boosts: {}, status: (S.ai[i] || {}).status || '' })) }));
    let sw = null;
    if (cands.length) { try { sw = window.RNBSwitch.predict(R.gen, player, cands, fA, fP, { ai: { retal: true, fainted: Object.keys(S.fainted).length + 1 }, pl: { retal: !!S.player.koLast, fainted: 0 } }); if (sw && TR) applyTrickRoom(sw); } catch (e) { console.error(e); } }
    // Dégâts d'entrée (Piège de Roc / Picots côté adverse) pour chaque Pokémon envoyé
    const hz = {}; if (sw) for (const o of sw.rows) hz[o.idx] = entryHazard(o.mon, 'a');
    const hzOn = !!(S.field.aSR || +S.field.aSpikes);
    const hzTxt = o => { const h = hz[o.idx]; if (!h) return ''; return h.dmg ? `<b style="color:var(--warn)">−${h.pct} %</b> <span class="muted">(${R.esc(h.why)})</span>` : `<span class="muted">0 % (${R.esc(h.why)})</span>`; };

    const spd = `<div class="speed">${R.sprite(S.player.species, 'sm')} <b>${pSpe}</b> Vit. ${fastest === '0' ? '<span style="color:var(--good)">▶ tu joues en premier</span>' : fastest === '1' ? '<span style="color:var(--bad)">◀ l\'IA joue en premier</span>' : '<span style="color:var(--warn)">égalité (l\'IA se considère plus rapide)</span>'} Vit. <b>${aSpe}</b> ${R.sprite(aiSt.species, 'sm')}</div>`;

    let swHtml = '';
    if (!cands.length) swHtml = `<div class="card"><h3>Pokémon envoyé ensuite</h3><p class="muted">${R.esc(N(aiSt.species))} est le dernier Pokémon de l'adversaire.</p></div>`;
    else if (sw) {
      const pk = sw.pickMax, pk2 = sw.pickMin;
      const same = pk.idx === pk2.idx;
      const nm = o => `<b>${R.esc(N(o.mon.name))}</b> (#${o.idx + 1})`;
      const sc = s => `<span class="score ${s < 0 ? 'n1' : 'p' + s}">${s > 0 ? '+' + s : s}</span>`;
      swHtml = `<div class="card"><h3>Ordre d'envoi de l'IA après le K.O. de ${R.esc(N(aiSt.species))}</h3>
        <div class="row" style="gap:14px;margin:6px 0 10px">${R.sprite(pk.mon.name, 'lg')}<div>
          <div style="font-size:16px">Face à ton <b>${R.esc(N(player.name))}</b>, l'IA enverra ${same ? nm(pk) : `${nm(pk)} <span class="muted">(jets hauts)</span> ou ${nm(pk2)} <span class="muted">(jets bas)</span>`}.</div>
          <div class="small muted">${R.esc(pk.max.why)} · score ${sc(pk.max.s)}${same ? '' : ` / ${R.esc(pk2.min.why)} · score ${sc(pk2.min.s)}`}. En cas d'égalité, l'IA prend le premier dans l'ordre de son équipe.</div>
          ${hzOn && hz[pk.idx] ? `<div class="small">Dégâts d'entrée de ${R.esc(N(pk.mon.name))} : ${hzTxt(pk)}${same || !hz[pk2.idx] ? '' : ` · ${R.esc(N(pk2.mon.name))} : ${hzTxt(pk2)}`}</div>` : ''}
          ${sw.midPick ? `<div class="small" style="margin-top:6px">Switch en plein combat (rare) : si ${R.esc(N(aiSt.species))} n'a plus que des attaques inefficaces (score ≤ −5 : Encore, plus de PP, objet Choix…) et a encore ≥ 50 % PV${S.ai[S.active] && S.ai[S.active].hp < 50 ? ' <b style="color:var(--bad)">(ce n\'est pas le cas)</b>' : ''}, il a 50 % de chances de switcher vers <b>${R.esc(N(sw.midPick.mon.name))}</b>.</div>` : ''}
        </div></div>
        <table class="switch-table"><tr><th>Rang</th><th>#</th><th>Pokémon</th><th class="num">Vit. IA / toi</th><th>Meilleure attaque de l'IA</th><th>Ta meilleure attaque</th><th>Raison</th><th class="num">Score</th>${hzOn ? '<th class="num">Entrée</th>' : ''}</tr>
        ${sw.rows.map((o, r) => `<tr class="${o === pk ? 'pick' : ''}"><td><b>#${r + 1}</b></td><td class="muted">${o.idx + 1}</td><td>${R.sprite(o.mon.name, 'sm')} <span title="${R.esc(o.mon.name)}">${R.esc(N(o.mon.name))}</span> <span class="muted small">niv. ${o.mon.level}</span></td>
          <td class="num">${o.aiSpe} / ${o.plSpe} ${o.aiFaster ? '<span style="color:var(--bad)">IA</span>' : '<span style="color:var(--good)">toi</span>'}</td>
          <td class="small">${R.esc(o.max.aiMove)} : ${o.min.aiPct.toFixed(1)} – ${o.max.aiPct.toFixed(1)} %${o.max.aiOHKO ? (o.min.aiOHKO ? ' <b style="color:var(--bad)">OHKO</b>' : ' <span style="color:var(--warn)">OHKO possible</span>') : ''}</td>
          <td class="small">${R.esc(o.max.plMove)} : ${o.min.playerPct.toFixed(1)} – ${o.max.playerPct.toFixed(1)} %${o.max.aiOHKOd ? (o.min.aiOHKOd ? ' <b style="color:var(--good)">OHKO</b>' : ' <span style="color:var(--warn)">OHKO possible</span>') : ''}</td>
          <td class="small">${R.esc(o.max.why)}${o.certain ? '' : ` <span class="muted">/ jets bas : ${R.esc(o.min.why)}</span>`}</td>
          <td class="num">${sc(o.max.s)}${o.certain ? '' : ` <span class="muted">/</span> ${sc(o.min.s)}`}</td>${hzOn ? `<td class="num small hzc">${hzTxt(o)}</td>` : ''}</tr>`).join('')}</table>
        ${hzOn ? `<p class="small muted">Colonne Entrée : PV perdus en arrivant sur le terrain (Piège de Roc selon les types, Picots sauf type Vol / Lévitation / Ballon ; Grosses Bottes et Garde Magik annulent tout). Information seule : le barème officiel ne les prend pas en compte.</p>` : ''}
        <p class="small muted">Barème officiel « Post-KO Switch-in AI » : +5 plus rapide et OHKO · +4 plus lent, OHKO et survit · +3 plus rapide et inflige plus de % qu'il n'en subit · +2 plus lent et inflige plus de % · +1 plus rapide · 0 sinon · −1 plus lent et OHKO. Ditto, Wynaut et Wobbuffet : +2. Rang = ordre d'envoi si ton Pokémon reste le même (l'IA recalcule à chaque K.O. contre ton Pokémon sur le terrain à ce moment-là). Colonne # = position dans l'équipe du dresseur. Les Pokémon marqués K.O. sont exclus. Les scores sont calculés contre ton Pokémon actuel (PV et boosts compris), avec l'état du combat juste après le K.O. : Vengeance compte à 140 (un allié vient de tomber) et Dernier Hommage selon le nombre d'alliés K.O.</p></div>`;
    }

    const vb = (mine, other) => { const fast = TR ? mine < other : mine > other, slow = TR ? mine > other : mine < other;
      return `<span class="vit ${fast ? 'fast' : slow ? 'slow' : 'tie'}" ${TR ? 'title="Distorsion : le plus lent agit en premier"' : ''}>Vit : ${mine}${TR ? ' · Distorsion' : ''}</span>`; };
    out.innerHTML = `<div class="calc top">
        <div class="card mvcard"><div class="mvhead"><span><b>${R.esc(N(S.player.species))}</b> → <span class="muted">${R.esc(N(aiSt.species))}</span> <span class="small muted">${ai.originalCurHP}/${ai.maxHP()} PV</span></span>${vb(pSpe, aSpe)}</div>${resBlock(pRes, ai, null, { side: 'player', att: pSt, def: aiSt, field: fP })}</div>
        <div class="card mvcard"><div class="mvhead"><span><b>${R.esc(N(aiSt.species))}</b> → <span class="muted">${R.esc(N(S.player.species))}</span> <span class="small muted">${player.originalCurHP}/${player.maxHP()} PV</span></span>${vb(aSpe, pSpe)}</div>${resBlock(aRes, player, probs, { side: 'ai', att: aiSt, def: pSt, field: fA })}${probErr ? `<p class="small muted">Prédiction d'attaque indisponible (${R.esc(probErr)}).</p>` : ''}</div>
      </div>
      <div class="desc" id="desc"></div>`;
    const sr = document.getElementById('switchres'); if (sr) sr.innerHTML = swHtml;
    const showDesc = el => { out.querySelectorAll('.tile.sel').forEach(x => x.classList.remove('sel')); el.classList.add('sel'); document.getElementById('desc').textContent = el.dataset.desc; };
    out.querySelectorAll('.tile[data-desc]').forEach(el => el.addEventListener('click', () => showDesc(el)));
    const first = out.querySelector('.mvcard .tile.best') || out.querySelector('.tile[data-desc]'); if (first) showDesc(first);
    // Rangs #1, #2… sur l'équipe adverse (ordre d'envoi prévu face à ton Pokémon actuel)
    document.querySelectorAll('[data-rk]').forEach(el => { const i = +el.dataset.rk; if (i !== S.active) { el.textContent = ''; el.className = 'rk'; } });
    document.querySelectorAll('[data-sc]').forEach(el => { el.textContent = ''; });
    if (sw) sw.rows.forEach((o, r) => {
      const el = document.querySelector(`[data-rk="${o.idx}"]`); if (!el) return;
      el.textContent = '#' + (r + 1); el.className = 'rk' + (r === 0 ? ' rk-1' : '');
      el.title = o.certain ? `Score ${o.max.s} : ${o.max.why}` : `Score ${o.max.s} (jets hauts) / ${o.min.s} (jets bas)`;
      const sc = document.querySelector(`[data-sc="${o.idx}"]`); if (sc) sc.textContent = ` · ${o.max.s > 0 ? '+' : ''}${o.max.s}${o.certain ? '' : '?'}`;
    });
  }

  // API réutilisée par le simulateur de combat (js/simu.js)
  const api = {
    state() { R = R || window.RNB; load(); return S; },
    mkPokemon: st => { R = R || window.RNB; return mkPokemon(st); },
    rampBP, mkField, aiState: i => { R = R || window.RNB; load(); return aiState(i); }, trainerSetToState, calcAll, moveList, applyTrickRoom, playerFromBox,
  };
  window.RNBCalcView = { render, api };
})();

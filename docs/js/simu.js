/* Préjouer un combat : simulateur tour par tour avec prédiction de l'IA Run & Bun.
 * - Attaque de l'IA : probabilités du moteur (calc.generateMoveDist, document IA 1.07)
 * - Envoi après K.O. : barème officiel « Post-KO Switch-in AI » (RNBSwitch)
 * - Switch en plein combat : conditions du document IA (simplifiées, voir switchChance)
 * Simplifications assumées : précision 100 %, effets secondaires aléatoires seulement si cochés pour le tour,
 * choix du jet (min / moyen / max), un seul combat simple (pas de doubles).
 */
(function () {
  const C = window.calc;
  let R, A;
  const N = n => window.RNBNames ? window.RNBNames.fr(n) : n;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = o => JSON.parse(JSON.stringify(o));

  /* ---------- tables d'effets simplifiées ---------- */
  const SELF_BOOST = {
    'Swords Dance': { atk: 2 }, 'Nasty Plot': { spa: 2 }, 'Dragon Dance': { atk: 1, spe: 1 }, 'Calm Mind': { spa: 1, spd: 1 },
    'Bulk Up': { atk: 1, def: 1 }, 'Quiver Dance': { spa: 1, spd: 1, spe: 1 }, 'Shell Smash': { atk: 2, spa: 2, spe: 2, def: -1, spd: -1 },
    'Agility': { spe: 2 }, 'Rock Polish': { spe: 2 }, 'Autotomize': { spe: 2 }, 'Iron Defense': { def: 2 }, 'Acid Armor': { def: 2 }, 'Barrier': { def: 2 },
    'Amnesia': { spd: 2 }, 'Coil': { atk: 1, def: 1 }, 'Hone Claws': { atk: 1 }, 'Work Up': { atk: 1, spa: 1 }, 'Growth': { atk: 1, spa: 1 },
    'Tail Glow': { spa: 3 }, 'Cosmic Power': { def: 1, spd: 1 }, 'Cotton Guard': { def: 3 }, 'Howl': { atk: 1 },
    'Shift Gear': { atk: 1, spe: 2 }, 'Victory Dance': { atk: 1, def: 1, spe: 1 }, 'No Retreat': { atk: 1, def: 1, spa: 1, spd: 1, spe: 1 },
    'Curse': { atk: 1, def: 1, spe: -1 }, 'Meditate': { atk: 1 }, 'Sharpen': { atk: 1 }, 'Harden': { def: 1 }, 'Withdraw': { def: 1 }, 'Defense Curl': { def: 1 },
    'Charge Beam': { spa: 1 }, 'Power-Up Punch': { atk: 1 }, 'Flame Charge': { spe: 1 }, 'Close Combat': { def: -1, spd: -1 }, 'Superpower': { atk: -1, def: -1 },
    'Overheat': { spa: -2 }, 'Leaf Storm': { spa: -2 }, 'Draco Meteor': { spa: -2 }, 'Fleur Cannon': { spa: -2 }, 'Psycho Boost': { spa: -2 },
    'Hammer Arm': { spe: -1 }, 'Ice Hammer': { spe: -1 }, 'V-create': { def: -1, spd: -1, spe: -1 }, 'Dragon Ascent': { def: -1, spd: -1 }, 'Headlong Rush': { def: -1, spd: -1 },
  };
  const FOE_DROP = {
    'Rock Smash': { def: -1 }, // Run & Bun : 100 %
    'Icy Wind': { spe: -1 }, 'Electroweb': { spe: -1 }, 'Rock Tomb': { spe: -1 }, 'Mud Shot': { spe: -1 }, 'Low Sweep': { spe: -1 }, 'Bulldoze': { spe: -1 },
    'Snarl': { spa: -1 }, 'Struggle Bug': { spa: -1 }, 'Mystical Fire': { spa: -1 }, 'Skitter Smack': { spa: -1 }, 'Spirit Break': { spa: -1 },
    'Trop Kick': { atk: -1 }, 'Lunge': { atk: -1 }, 'Breaking Swipe': { atk: -1 }, 'Acid Spray': { spd: -2 }, 'Fire Lash': { def: -1 },
    'Growl': { atk: -1 }, 'Charm': { atk: -2 }, 'Feather Dance': { atk: -2 }, 'Screech': { def: -2 }, 'Metal Sound': { spd: -2 }, 'Fake Tears': { spd: -2 },
    'Scary Face': { spe: -2 }, 'String Shot': { spe: -2 }, 'Cotton Spore': { spe: -2 }, 'Leer': { def: -1 }, 'Tail Whip': { def: -1 }, 'Noble Roar': { atk: -1, spa: -1 },
    'Parting Shot': { atk: -1, spa: -1 }, 'Memento': { atk: -2, spa: -2 }, 'Captivate': { spa: -2 }, 'Eerie Impulse': { spa: -2 }, 'Tickle': { atk: -1, def: -1 },
  };
  const STATUS_MOVE = {
    'Thunder Wave': 'par', 'Stun Spore': 'par', 'Glare': 'par', 'Nuzzle': 'par', 'Zap Cannon': 'par',
    'Will-O-Wisp': 'brn', 'Toxic': 'tox', 'Smog': 'psn' /* Run & Bun : 100 % */, 'Poison Powder': 'psn', 'Poison Gas': 'psn', 'Toxic Thread': 'psn',
    'Spore': 'slp', 'Sleep Powder': 'slp', 'Hypnosis': 'slp', 'Sing': 'slp', 'Grass Whistle': 'slp', 'Lovely Kiss': 'slp', 'Dark Void': 'slp',
  };
  const HEAL_HALF = ['Recover', 'Roost', 'Slack Off', 'Soft-Boiled', 'Milk Drink', 'Heal Order', 'Shore Up', 'Morning Sun', 'Synthesis', 'Moonlight', 'Strength Sap'];
  const PROTECT = ['Protect', 'Detect', 'Defend Order' /* Run & Bun : fonctionne comme Abri */, "King's Shield", 'Spiky Shield', 'Baneful Bunker', 'Obstruct', 'Silk Trap'];
  const SELF_KO = ['Explosion', 'Self-Destruct', 'Misty Explosion', 'Memento', 'Final Gambit', 'Healing Wish', 'Lunar Dance'];
  const STAT_FR = { atk: 'Atq', def: 'Déf', spa: 'Atq Spé', spd: 'Déf Spé', spe: 'Vit' };
  const STATUS_FR = { par: 'paralysé', brn: 'brûlé', psn: 'empoisonné', tox: 'gravement empoisonné', slp: 'endormi', frz: 'gelé' };


  /* ---------- effets secondaires aléatoires (chances gen. 8, corrigées par « Move Changes » Run & Bun) ----------
   * st = statut infligé, fl = peur, cf = confusion ; c = chance en %. Les baisses/hausses de stats aléatoires
   * viennent de RNB_MOVE_FX (data/move_fx.js). */
  const SEC = {
    'Ember': { st: 'brn', c: 10 }, 'Flamethrower': { st: 'brn', c: 10 }, 'Fire Blast': { st: 'brn', c: 10 }, 'Fire Punch': { st: 'brn', c: 10 },
    'Flame Wheel': { st: 'brn', c: 10 }, 'Heat Wave': { st: 'brn', c: 10 }, 'Lava Plume': { st: 'brn', c: 30 }, 'Scald': { st: 'brn', c: 30 },
    'Blaze Kick': { st: 'brn', c: 10 }, 'Flare Blitz': { st: 'brn', c: 10 }, 'Sacred Fire': { st: 'brn', c: 50 }, 'Steam Eruption': { st: 'brn', c: 30 },
    'Searing Shot': { st: 'brn', c: 30 }, 'Blue Flare': { st: 'brn', c: 20 }, 'Pyro Ball': { st: 'brn', c: 10 }, 'Scorching Sands': { st: 'brn', c: 30 },
    'Ice Burn': { st: 'brn', c: 30 }, 'Inferno': { st: 'brn', c: 100 }, 'Fire Fang': { st: 'brn', c: 10, fl: 10 },
    'Thunderbolt': { st: 'par', c: 10 }, 'Thunder': { st: 'par', c: 30 }, 'Thunder Punch': { st: 'par', c: 10 }, 'Spark': { st: 'par', c: 30 },
    'Discharge': { st: 'par', c: 30 }, 'Body Slam': { st: 'par', c: 30 }, 'Force Palm': { st: 'par', c: 30 }, 'Bounce': { st: 'par', c: 30 },
    'Dragon Breath': { st: 'par', c: 30 }, 'Lick': { st: 'par', c: 30 }, 'Thunder Shock': { st: 'par', c: 10 }, 'Volt Tackle': { st: 'par', c: 10 },
    'Bolt Strike': { st: 'par', c: 20 }, 'Freeze Shock': { st: 'par', c: 30 }, 'Thunder Fang': { st: 'par', c: 10, fl: 10 },
    'Ice Beam': { st: 'frz', c: 10 }, 'Blizzard': { st: 'frz', c: 10 }, 'Ice Punch': { st: 'frz', c: 10 }, 'Powder Snow': { st: 'frz', c: 10 },
    'Freeze-Dry': { st: 'frz', c: 10 }, 'Ice Fang': { st: 'frz', c: 10, fl: 10 },
    'Poison Sting': { st: 'psn', c: 30 }, 'Sludge': { st: 'psn', c: 30 }, 'Sludge Bomb': { st: 'psn', c: 30 }, 'Poison Jab': { st: 'psn', c: 30 },
    'Gunk Shot': { st: 'psn', c: 30 }, 'Cross Poison': { st: 'psn', c: 10 }, 'Poison Tail': { st: 'psn', c: 10 }, 'Sludge Wave': { st: 'psn', c: 10 },
    'Twineedle': { st: 'psn', c: 20 }, 'Shell Side Arm': { st: 'psn', c: 20 }, 'Poison Fang': { st: 'tox', c: 50 }, 'Relic Song': { st: 'slp', c: 10 },
    'Bite': { fl: 30 }, 'Headbutt': { fl: 30 }, 'Stomp': { fl: 30 }, 'Rock Slide': { fl: 30 }, 'Air Slash': { fl: 30 }, 'Iron Head': { fl: 30 },
    'Zen Headbutt': { fl: 20 }, 'Dark Pulse': { fl: 20 }, 'Waterfall': { fl: 20 }, 'Extrasensory': { fl: 10 }, 'Astonish': { fl: 30 },
    'Needle Arm': { fl: 30 }, 'Hyper Fang': { fl: 10 }, 'Twister': { fl: 20 }, 'Dragon Rush': { fl: 20 }, 'Icicle Crash': { fl: 30 },
    'Snore': { fl: 30 }, 'Heart Stamp': { fl: 30 }, 'Steamroller': { fl: 30 }, 'Zing Zap': { fl: 30 }, 'Sky Attack': { fl: 30 },
    'Double Iron Bash': { fl: 30 }, 'Bone Club': { fl: 10 }, 'Rolling Kick': { fl: 30 }, 'Fake Out': { fl: 100 },
    'Confusion': { cf: 10 }, 'Psybeam': { cf: 10 }, 'Dynamic Punch': { cf: 100 }, 'Water Pulse': { cf: 20 }, 'Signal Beam': { cf: 10 },
    'Rock Climb': { cf: 20 }, 'Dizzy Punch': { cf: 20 }, 'Hurricane': { cf: 30 }, 'Strange Steam': { cf: 20 },
  };
  const CONFUSE_MOVE = { 'Confuse Ray': null, 'Supersonic': null, 'Sweet Kiss': null, 'Teeter Dance': null, 'Swagger': { atk: 2 }, 'Flatter': { spa: 1 } };
  const STATUS_IMMUNE = { brn: ['Fire'], par: ['Electric'], frz: ['Ice'], psn: ['Poison', 'Steel'], tox: ['Poison', 'Steel'], slp: [] };
  const ABIL_STATUS_IMMUNE = { brn: ['Water Veil', 'Water Bubble'], par: ['Limber'], frz: ['Magma Armor'], psn: ['Immunity'], tox: ['Immunity'], slp: ['Insomnia', 'Vital Spirit', 'Sweet Veil'] };
  // Effet secondaire d'une attaque offensive pour ces deux Pokémon (null si aucun)
  function secFor(moveName, attAb, defAb, defItem) {
    const base = SEC[moveName] ? Object.assign({}, SEC[moveName]) : {};
    const fx = (window.RNB_MOVE_FX || {})[moveName];
    if (fx && fx.c < 100) { base.stat = fx; }
    if (!base.st && !base.fl && !base.cf && !base.stat) return null;
    if (attAb === 'Sheer Force') return { blocked: 'Sans Limite' };
    if (defAb === 'Shield Dust' || defItem === 'Covert Cloak') return { blocked: defAb === 'Shield Dust' ? 'Écran Poudre' : 'Covert Cloak' };
    const k = attAb === 'Serene Grace' ? 2 : 1;
    const chance = x => Math.min(100, x * k);
    const out = {};
    if (base.st) out.st = { v: base.st, c: chance(base.c) };
    if (base.fl) out.fl = { c: chance(base.fl) };
    if (base.cf) out.cf = { c: chance(base.cf) };
    if (base.stat) out.stat = { fx: base.stat, c: chance(base.stat.c) };
    out.c = Math.max(...[out.st, out.fl, out.cf, out.stat].filter(Boolean).map(x => x.c));
    return out;
  }
  const secLabel = s => [s.st && `${STATUS_FR[s.st.v]} ${s.st.c} %`, s.fl && `peur ${s.fl.c} %`, s.cf && `confusion ${s.cf.c} %`, s.stat && `stats ${s.stat.c} %`].filter(Boolean).join(', ');
  function canStatus(o, p, st) {
    if (o.status) return false;
    if ((STATUS_IMMUNE[st] || []).some(t => p.types.includes(t))) return false;
    if ((ABIL_STATUS_IMMUNE[st] || []).includes(p.ability)) return false;
    return true;
  }

  /* ---------- objets tenus : baies et objets consommables ---------- */
  const RESIST_BERRY = { 'Occa Berry': 'Fire', 'Passho Berry': 'Water', 'Wacan Berry': 'Electric', 'Rindo Berry': 'Grass', 'Yache Berry': 'Ice', 'Chople Berry': 'Fighting',
    'Kebia Berry': 'Poison', 'Shuca Berry': 'Ground', 'Coba Berry': 'Flying', 'Payapa Berry': 'Psychic', 'Tanga Berry': 'Bug', 'Charti Berry': 'Rock', 'Kasib Berry': 'Ghost',
    'Haban Berry': 'Dragon', 'Colbur Berry': 'Dark', 'Babiri Berry': 'Steel', 'Chilan Berry': 'Normal', 'Roseli Berry': 'Fairy' };
  const CURE_BERRY = { 'Lum Berry': ['par', 'brn', 'psn', 'tox', 'slp', 'frz'], 'Cheri Berry': ['par'], 'Chesto Berry': ['slp'], 'Pecha Berry': ['psn', 'tox'], 'Rawst Berry': ['brn'], 'Aspear Berry': ['frz'] };
  const PINCH_STAT = { 'Liechi Berry': 'atk', 'Ganlon Berry': 'def', 'Petaya Berry': 'spa', 'Apicot Berry': 'spd', 'Salac Berry': 'spe' };
  const CONFUSE_BERRY = ['Figy Berry', 'Wiki Berry', 'Mago Berry', 'Aguav Berry', 'Iapapa Berry'];
  const HIT_BOOST_ITEM = { 'Absorb Bulb': ['Water', 'spa'], 'Cell Battery': ['Electric', 'atk'], 'Snowball': ['Ice', 'atk'], 'Luminous Moss': ['Water', 'spd'] };
  const nm = o => esc(N(o.st.species));
  const sub = t => SIM.log.push('&nbsp;&nbsp;↳ ' + t);
  const ab = o => o.st.ability || '';
  const itemsOff = o => ab(o) === 'Klutz' || SIM.field.magicRoom;
  function consume(o) { o.item = ''; o.lostItem = true; }
  function canEat(o, foe) {
    if (!o.item || !/Berry$/.test(o.item) || o.fainted || itemsOff(o)) return false;
    return !(foe && !foe.fainted && /^(Unnerve|As One)/.test(ab(foe)));
  }
  function heal(o, g) { g = Math.min(o.max - o.hp, g); o.hp += g; return g; }
  function effMult(type, defTypes) { let e = 1; for (const t of defTypes) { try { e *= R.gen.types.get(C.toID(type)).effectiveness[t] ?? 1; } catch (x) {} } return e; }
  // Effet d'une baie mangée (force : mangée via Picore/Piqûre, sans condition de PV)
  function eatBerry(o, berry, force) {
    const k = ab(o) === 'Ripen' ? 2 : 1, pinch = ab(o) === 'Gluttony' ? 0.5 : 0.25;
    const half = force || o.hp * 2 <= o.max, low = force || o.hp <= Math.floor(o.max * pinch);
    if (berry === 'Sitrus Berry' && half) return `+${heal(o, Math.floor(o.max / 4) * k)} PV`;
    if (berry === 'Oran Berry' && half) return `+${heal(o, 10 * k)} PV`;
    if (berry === 'Berry Juice' && half) return `+${heal(o, 20)} PV`;
    if (CONFUSE_BERRY.includes(berry) && low) return `+${heal(o, Math.floor(o.max / 2) * k)} PV`; // Run & Bun : 1/2 PV à 1/4
    if (PINCH_STAT[berry] && low) { clampBoost(o, PINCH_STAT[berry], k); return `${STAT_FR[PINCH_STAT[berry]]} +${k}`; }
    if (berry === 'Starf Berry' && low) return 'une stat au hasard +2 <span class="muted">(non simulé)</span>';
    if (berry === 'Lansat Berry' && low) return 'taux de critique augmenté <span class="muted">(non simulé)</span>';
    if (CURE_BERRY[berry] && o.status && CURE_BERRY[berry].includes(o.status)) { const st = o.status; o.status = ''; o.tox = 0; return `n'est plus ${STATUS_FR[st]}`; }
    if (berry === 'Leppa Berry' && force) return 'PP restaurés';
    return null;
  }
  // À appeler après toute perte de PV ou tout changement de statut
  function checkItems(o, foe) {
    if (!o || o.fainted || o.hp <= 0 || !o.item) return;
    if (canEat(o, foe) || o.item === 'Berry Juice' && !itemsOff(o)) {
      const it = o.item, r = eatBerry(o, it, false);
      if (r) { consume(o); sub(`${nm(o)} mange sa ${esc(it)} : ${r}.`); if (ab(o) === 'Cheek Pouch' && !/PV/.test(r)) sub(`Bajoues : +${heal(o, Math.floor(o.max / 3))} PV.`); }
    }
    if (o.item === 'White Herb' && !itemsOff(o) && Object.values(o.boosts).some(v => v < 0)) {
      for (const k in o.boosts) if (o.boosts[k] < 0) o.boosts[k] = 0;
      consume(o); sub(`${nm(o)} utilise son White Herb : baisses de stats annulées.`);
    }
  }
  // Réactions des objets après qu'une attaque offensive a touché (d > 0)
  function onHit(me, foe, mi, moveType, d, defTypes) {
    const se = effMult(moveType, defTypes) > 1;
    // objets du défenseur
    if (foe.item && !itemsOff(foe)) {
      const it = foe.item;
      if (RESIST_BERRY[it] === moveType && (se || it === 'Chilan Berry') && canEat(Object.assign({}, foe, { fainted: false }), me)) { consume(foe); sub(`${nm(foe)} mange sa ${esc(it)} : dégâts divisés par 2.`); }
      else if (it === 'Air Balloon') { consume(foe); sub(`Le Ballon de ${nm(foe)} éclate.`); }
      else if (!foe.fainted && it === 'Weakness Policy' && se) { clampBoost(foe, 'atk', 2); clampBoost(foe, 'spa', 2); consume(foe); sub(`Vulné-Assurance de ${nm(foe)} : Atq +2, Atq Spé +2.`); }
      else if (!foe.fainted && it === 'Enigma Berry' && se && canEat(foe, me)) { const g = heal(foe, Math.floor(foe.max / 4)); consume(foe); sub(`${nm(foe)} mange sa Enigma Berry : +${g} PV.`); }
      else if (!foe.fainted && it === 'Kee Berry' && mi.category === 'Physical' && canEat(foe, me)) { clampBoost(foe, 'def', 1); consume(foe); sub(`${nm(foe)} mange sa Kee Berry : Déf +1.`); }
      else if (!foe.fainted && it === 'Maranga Berry' && mi.category === 'Special' && canEat(foe, me)) { clampBoost(foe, 'spd', 1); consume(foe); sub(`${nm(foe)} mange sa Maranga Berry : Déf Spé +1.`); }
      else if ((it === 'Jaboca Berry' && mi.category === 'Physical' || it === 'Rowap Berry' && mi.category === 'Special') && canEat(Object.assign({}, foe, { fainted: false }), me)) {
        const g = Math.floor(me.max / 8); me.hp = Math.max(0, me.hp - g); consume(foe); sub(`${nm(foe)} mange sa ${esc(it)} : ${nm(me)} perd ${g} PV.`);
      } else if (!foe.fainted && HIT_BOOST_ITEM[it] && HIT_BOOST_ITEM[it][0] === moveType) { const st = HIT_BOOST_ITEM[it][1]; clampBoost(foe, st, 1); consume(foe); sub(`${esc(it)} de ${nm(foe)} : ${STAT_FR[st]} +1.`); }
      else if (it === 'Rocky Helmet' && mi.flags && mi.flags.contact && ab(me) !== 'Magic Guard') { const g = Math.floor(me.max / 6); me.hp = Math.max(0, me.hp - g); sub(`Casque Brut de ${nm(foe)} : ${nm(me)} perd ${g} PV.`); }
    }
    if (mi.flags && mi.flags.contact && ['Rough Skin', 'Iron Barbs'].includes(ab(foe)) && ab(me) !== 'Magic Guard') { const g = Math.floor(me.max / 8); me.hp = Math.max(0, me.hp - g); sub(`${ab(foe) === 'Rough Skin' ? 'Peau Dure' : 'Épine de Fer'} : ${nm(me)} perd ${g} PV.`); }
    // objets de l'attaquant
    if (me.item === `${moveType} Gem` && !itemsOff(me)) { consume(me); sub(`${nm(me)} utilise son ${esc(moveType)} Gem.`); }
    if (me.item === 'Shell Bell' && !itemsOff(me) && me.hp > 0) { const g = heal(me, Math.max(1, Math.floor(d / 8))); if (g) sub(`Grelot Coque : ${nm(me)} récupère ${g} PV.`); }
    // attaques qui retirent / volent l'objet
    const mv = mi.name;
    if (foe.item && ab(foe) !== 'Sticky Hold') {
      if (mv === 'Knock Off') { sub(`${nm(foe)} perd son ${esc(foe.item)}.`); consume(foe); }
      else if (mv === 'Incinerate' && /Berry$/.test(foe.item)) { sub(`La ${esc(foe.item)} de ${nm(foe)} brûle.`); consume(foe); }
      else if ((mv === 'Bug Bite' || mv === 'Pluck') && /Berry$/.test(foe.item) && !me.fainted) { const it = foe.item; consume(foe); const r = eatBerry(me, it, true); sub(`${nm(me)} mange la ${esc(it)} de ${nm(foe)}${r ? ' : ' + r : ''}.`); }
      // Run & Bun : Larcin et Implore ne volent plus d'objet
    }
  }

  /* ---------- état ---------- */
  let SIM = null;
  const saveSim = () => R.LS.set('simu', SIM);

  function newSim() {
    const S = A.state();
    const t = R.TR[S.trainer];
    if (!t) return null;
    const all = R.Box.all(), chosen = R.LS.get('simuTeam', null);
    const party = chosen && chosen.length ? chosen.map(u => all.find(m => m.uid === u)).filter(Boolean) : R.Box.get().party;
    let team;
    if (party.length) team = party.map(m => A.playerFromBox(m));
    else team = [clone(S.player)];
    const pActive = 0; // toujours le n°1 de l'équipe choisie (ordre de « Composer mon équipe », sinon ordre de la sauvegarde)
    const mk = st => { st = clone(st); st.boosts = {}; const p = A.mkPokemon(Object.assign({}, st, { hp: 100 })); return { st, max: p.maxHP(), hp: Math.max(1, Math.floor(p.maxHP() * (st.hp ?? 100) / 100)), status: st.status || '', boosts: {}, fainted: false, tox: 0 }; };
    const ai = t.mons.map((m, i) => { const st = A.trainerSetToState(m); const o = mk(Object.assign(st, { hp: 100 })); o.item = st.item; return o; });
    const pl = team.map(st => { const o = mk(st); o.item = st.item; return o; });
    return {
      trainer: S.trainer, boxDate: R.Box.get().date, field: clone(S.field), field0: clone(S.field), chain: [], turn: 1, pActive, aActive: 0, player: pl, ai,
      aFirst: true, pFirst: true, aProtect: 0, aLastMove: '', aLocked: '', log: [`Début du combat contre <b>${esc(t.name)}</b>. ${esc(N(ai[0].st.species))} est envoyé.`],
      hist: [], roll: 'avg', pCrit: false, aCrit: false, needSwitch: false, over: '',
      pChoice: null, aChoice: null,
    };
  }

  /* ---------- construction des Pokémon pour le moteur ---------- */
  function mon(side, i) {
    const o = side === 'p' ? SIM.player[i] : SIM.ai[i];
    const st = Object.assign({}, o.st, { hp: 100, boosts: o.boosts, status: o.status, item: o.item || '' });
    const p = A.mkPokemon(st);
    if (o.lostItem && p.ability === 'Unburden') p.abilityOn = true; // Délestage : Vit ×2 après avoir perdu l'objet
    p.originalCurHP = Math.max(0, Math.min(p.maxHP(), o.hp));
    return p;
  }
  const fieldFor = playerAtk => A.mkField(SIM.field, playerAtk);
  function dmgArr(r) { const d = r.damage; if (typeof d === 'number') return [d]; if (Array.isArray(d[0])) return d[0].map((x, i) => d.reduce((s, h) => s + h[i], 0)); return d; }
  function hitFor(att, def, moveName, playerAtk, crit, bp) {
    try {
      const mo = { ability: att.ability, item: att.item, species: att.name, isCrit: !!crit }; if (bp) mo.overrides = { basePower: bp };
      const r = C.calculate(R.gen, att, def, new C.Move(R.gen, moveName, mo), fieldFor(playerAtk));
      const arr = dmgArr(r).map(Number);
      return { r, arr, min: Math.min(...arr), max: Math.max(...arr), avg: arr[Math.floor(arr.length / 2)] };
    } catch (e) { return { r: null, arr: [0], min: 0, max: 0, avg: 0 }; }
  }
  const moveInfo = n => { try { return new C.Move(R.gen, n); } catch (e) { return null; } };

  /* ---------- prédiction de l'IA pour le tour ---------- */
  function predict() {
    const P = mon('p', SIM.pActive), Ai = mon('a', SIM.aActive);
    const pMoves = A.moveList(SIM.player[SIM.pActive].st), aMoves = A.moveList(SIM.ai[SIM.aActive].st);
    // Roulade & co. : les dégâts affichés sont ceux du prochain tour de la série en cours
    const rampOf = (o, side) => Object.assign(o.streak ? { turn: o.streak.n + 1, curl: !!o.curled } : { turn: 1, curl: !!o.curled }, { retal: SIM[side + 'FaintTurn'] === SIM.turn - 1 });
    const pRes = A.calcAll(P, Ai, fieldFor(true), pMoves, rampOf(SIM.player[SIM.pActive], 'p'));
    const aRes = A.calcAll(Ai, P, fieldFor(false), aMoves, rampOf(SIM.ai[SIM.aActive], 'a'));
    const pSpe = pRes[0].attacker.stats.spe, aSpe = aRes[0].attacker.stats.spe;
    const TR = !!SIM.field.trickRoom;
    const fastest = TR ? (pSpe < aSpe ? '0' : pSpe > aSpe ? '1' : 'tie') : (pSpe > aSpe ? '0' : pSpe < aSpe ? '1' : 'tie');
    const remaining = SIM.ai.map((m, i) => i).filter(i => i !== SIM.aActive && !SIM.ai[i].fainted);
    const S = A.state();
    const opt = Object.assign({}, S.opt, {
      firstTurnOutAiOpt: SIM.aFirst, playerFirstTurnOutAiOpt: SIM.pFirst, lastMonAiOpt: remaining.length === 0,
      playerLastMonAiOpt: SIM.player.filter(m => !m.fainted).length === 1,
      suckerPunchAiOpt: SIM.aLastMove === 'Sucker Punch', protectLastAiOpt: SIM.aProtect >= 1, protectLastTwoAiOpt: SIM.aProtect >= 2,
    });
    let probs = null, err = '';
    try { probs = C.generateMoveDist([pRes, aRes], fastest, opt); if (!probs || probs.some(x => isNaN(x))) probs = null; } catch (e) { err = e.message; }
    if (!probs) probs = aMoves.map(m => m === '(No Move)' ? 0 : 1 / aMoves.filter(x => x !== '(No Move)').length);
    // Verrou d'objet Choix : l'IA ne peut utiliser que l'attaque verrouillée
    const item = SIM.ai[SIM.aActive].item || '';
    if (/^Choice /.test(item) && SIM.aLocked && aMoves.includes(SIM.aLocked)) probs = aMoves.map(m => m === SIM.aLocked ? 1 : 0);
    // Switch en plein combat (doc IA 1.07) : attaques inefficaces + candidat valable + PV >= 50 % -> 50 %
    let sw = null;
    if (remaining.length) {
      const cands = remaining.map(i => ({ idx: i, mon: mon('a', i) }));
      try { sw = window.RNBSwitch.predict(R.gen, P, cands, fieldFor(false), fieldFor(true), battleState(false)); if (sw && TR) A.applyTrickRoom(sw); } catch (e) { sw = null; }
    }
    const aMon = SIM.ai[SIM.aActive];
    const usable = aMoves.map((m, i) => ({ m, i })).filter(x => x.m !== '(No Move)' && probs[x.i] > 0);
    const allIneffective = usable.length > 0 && usable.every(x => { const mi = moveInfo(x.m); return mi && mi.category !== 'Status' && Math.max(...dmgArr(aRes[x.i])) === 0; });
    const midOk = !!(sw && sw.midPick) && aMon.hp * 2 >= aMon.max && allIneffective;
    const switchP = midOk ? 0.5 : 0;
    return { P, Ai, pRes, aRes, pMoves, aMoves, pSpe, aSpe, fastest, probs: probs.map(p => p * (1 - switchP)), switchP, sw, err, allIneffective };
  }

  /* ---------- résolution d'un tour ---------- */
  const roll = h => SIM.roll === 'min' ? h.min : SIM.roll === 'max' ? h.max : h.avg;
  function clampBoost(o, k, d) { o.boosts[k] = Math.max(-6, Math.min(6, (o.boosts[k] || 0) + d)); }
  function hpLine(o) { return `${o.hp}/${o.max} PV (${Math.round(o.hp / o.max * 100)} %)`; }

  function useMove(side, moveName, ctx) {
    const me = side === 'p' ? SIM.player[SIM.pActive] : SIM.ai[SIM.aActive];
    const foe = side === 'p' ? SIM.ai[SIM.aActive] : SIM.player[SIM.pActive];
    const who = `${side === 'p' ? 'Ton' : 'L\'adversaire'} ${esc(N(me.st.species))}`;
    if (me.fainted) return;
    ctx[side + 'Acted'] = true;
    const firstAction = !!SIM[side + 'First']; SIM[side + 'First'] = false; // 1re action d'attaque depuis l'entrée sur le terrain
    if (me.status === 'slp' || me.status === 'frz') { SIM.log.push(`${who} est ${STATUS_FR[me.status]} et ne peut pas attaquer (suppose qu'il ne se réveille pas).`); me.streak = null; return; }
    if (ctx[side + 'Flinch']) { SIM.log.push(`${who} a peur et ne peut pas attaquer !`); me.streak = null; return; }
    if (me.status === 'par' && SIM[side + 'FullPara']) { SIM.log.push(`${who} est paralysé ! Il ne peut pas attaquer.`); me.streak = null; return; }
    if (me.confused) {
      SIM.log.push(`${who} est confus.`);
      if (SIM[side + 'ConfHit']) { const p = mon(side, side === 'p' ? SIM.pActive : SIM.aActive); const d = confusionDamage(p); me.hp = Math.max(0, me.hp - d); me.streak = null;
        SIM.log.push(`&nbsp;&nbsp;↳ il se blesse dans sa confusion : −${d} PV.`); if (!me.hp) { me.fainted = true; SIM.log.push(`&nbsp;&nbsp;↳ <b style="color:var(--bad)">${esc(N(me.st.species))} est K.O.</b>`); } else checkItems(me, foe); return; }
    }
    const mi = moveInfo(moveName);
    if (!mi) return;
    // Bluff / Escarmouche : ne marche qu'au premier tour sur le terrain
    if ((moveName === 'Fake Out' || moveName === 'First Impression') && !firstAction) { SIM.log.push(`${who} utilise <b>${esc(moveName)}</b> mais échoue (seulement à sa première attaque depuis son entrée sur le terrain).`); if (side === 'a') SIM.aLastMove = moveName; return; }
    if (me.streak && me.streak.move !== moveName) me.streak = null;
    if (moveName === 'Defense Curl') me.curled = true;
    if (side === 'a') { SIM.aLastMove = moveName; if (/^Choice /.test(SIM.ai[SIM.aActive].item || '')) SIM.aLocked = moveName; }
    if (PROTECT.includes(moveName)) {
      ctx[side + 'Protect'] = true; SIM.log.push(`${who} utilise <b>${esc(moveName)}</b> et se protège.`);
      if (side === 'a') SIM.aProtect++;
      return;
    }
    if (side === 'a') SIM.aProtect = 0;
    const att = mon(side, side === 'p' ? SIM.pActive : SIM.aActive), def = mon(side === 'p' ? 'a' : 'p', side === 'p' ? SIM.aActive : SIM.pActive);
    let text = `${who} utilise <b>${esc(moveName)}</b>`;
    if (mi.category !== 'Status') {
      // Roulade / Ball'Glace / Taillade / Écho : puissance selon le nombre d'utilisations consécutives
      const n = me.streak && me.streak.move === moveName ? me.streak.n + 1 : 1;
      let bp = A.rampBP ? A.rampBP(moveName, n, me.curled) : null;
      const retal = moveName === 'Retaliate' && SIM[side + 'FaintTurn'] === SIM.turn - 1;
      if (retal) bp = 140;
      const h = hitFor(att, def, moveName, side === 'p', side === 'p' ? SIM.pCrit : SIM.aCrit, bp);
      if (retal) text += ' <span class="muted">(allié K.O. au tour précédent : puissance 140)</span>';
      else if (bp) { text += ` <span class="muted">(${n}e tour, puissance ${bp})</span>`; me.streak = { move: moveName, n }; }
      let d = roll(h);
      const foeSide = side === 'p' ? 'a' : 'p';
      if (ctx[foeSide + 'Protect']) { SIM.log.push(text + ` mais ${esc(N(foe.st.species))} se protège.`); d = -1; me.streak = null; }
      else {
        if (moveName === 'Final Gambit') d = me.hp;
        // Ceinture Force / Fermeté
        if (d >= foe.hp && foe.hp === foe.max && (foe.item === 'Focus Sash' || def.ability === 'Sturdy') && foe.max > 1) {
          d = foe.hp - 1; text += ` (${foe.item === 'Focus Sash' ? 'Ceinture Force' : 'Fermeté'} : tient à 1 PV)`; if (foe.item === 'Focus Sash') consume(foe);
        }
        d = Math.min(d, foe.hp);
        foe.hp -= d;
        text += ` : <b>−${d} PV</b> (${Math.round(d / foe.max * 1000) / 10} %, jets ${h.min}–${h.max})`;
        if (h.max === 0) text += ' — aucun effet';
        if (foe.hp <= 0) { foe.hp = 0; foe.fainted = true; text += ` · <b style="color:var(--bad)">${esc(N(foe.st.species))} est K.O.</b>`; }
        SIM.log.push(text);
        if (d > 0 && h.r) onHit(me, foe, mi, h.r.move.type, d, def.types);
        if (d > 0 && !foe.fainted) applySecondary(side, me, foe, moveName, att, def, ctx);
        if (d > 0) {
          if (mi.drain) { const g = Math.floor(d * mi.drain[0] / mi.drain[1]); me.hp = Math.min(me.max, me.hp + g); SIM.log.push(`&nbsp;&nbsp;↳ récupère ${g} PV.`); }
          if (mi.recoil && att.ability !== 'Rock Head' && att.ability !== 'Magic Guard') { const g = Math.max(1, Math.floor(d * mi.recoil[0] / mi.recoil[1])); me.hp = Math.max(0, me.hp - g); SIM.log.push(`&nbsp;&nbsp;↳ subit ${g} PV de contrecoup.`); }
          if (me.item === 'Life Orb' && att.ability !== 'Magic Guard') { const g = Math.floor(me.max / 10); me.hp = Math.max(0, me.hp - g); SIM.log.push(`&nbsp;&nbsp;↳ Orbe Vie : −${g} PV.`); }
          if (FOE_DROP[moveName] && !foe.fainted) { for (const k in FOE_DROP[moveName]) clampBoost(foe, k, FOE_DROP[moveName][k]); SIM.log.push(`&nbsp;&nbsp;↳ ${esc(N(foe.st.species))} : ${Object.entries(FOE_DROP[moveName]).map(([k, v]) => `${STAT_FR[k]} ${v}`).join(', ')}.`); }
          if (STATUS_MOVE[moveName] && !foe.status && !foe.fainted) { foe.status = STATUS_MOVE[moveName]; SIM.log.push(`&nbsp;&nbsp;↳ ${esc(N(foe.st.species))} est ${STATUS_FR[foe.status]}.`); }
        }
        if (me.hp <= 0 && !me.fainted) { me.fainted = true; SIM.log.push(`&nbsp;&nbsp;↳ <b style="color:var(--bad)">${esc(N(me.st.species))} est K.O.</b>`); }
      }
      if (SELF_BOOST[moveName] && !me.fainted && d >= 0) { for (const k in SELF_BOOST[moveName]) clampBoost(me, k, SELF_BOOST[moveName][k]); }
      checkItems(foe, me); checkItems(me, foe);
    } else {
      // Attaques de statut
      if (SELF_BOOST[moveName]) { for (const k in SELF_BOOST[moveName]) clampBoost(me, k, SELF_BOOST[moveName][k]); text += ` : ${Object.entries(SELF_BOOST[moveName]).map(([k, v]) => `${STAT_FR[k]} ${v > 0 ? '+' : ''}${v}`).join(', ')}`; }
      else if (moveName === 'Belly Drum') { if (me.hp > me.max / 2) { me.hp -= Math.floor(me.max / 2); me.boosts.atk = 6; text += ' : Atq au max, −50 % PV'; } else text += ' mais échoue'; }
      else if (HEAL_HALF.includes(moveName)) { const g = Math.min(me.max - me.hp, Math.floor(me.max / 2)); me.hp += g; text += ` : +${g} PV`; }
      else if (moveName === 'Rest') { me.hp = me.max; me.status = 'slp'; text += ' : PV max, s\'endort'; }
      else if (moveName in CONFUSE_MOVE) {
        if (ctx[(side === 'p' ? 'a' : 'p') + 'Protect']) text += ' mais la cible se protège';
        else {
          const up = CONFUSE_MOVE[moveName]; if (up) { for (const k in up) clampBoost(foe, k, up[k]); text += ` : ${esc(N(foe.st.species))} ${Object.entries(up).map(([k, v]) => `${STAT_FR[k]} +${v}`).join(', ')}`; }
          if (foe.confused) text += ' (déjà confus)'; else if (def.ability === 'Own Tempo') text += ' mais Tempo Perso empêche la confusion'; else { foe.confused = true; text += `${up ? ' et' : ' :'} ${esc(N(foe.st.species))} devient confus`; }
        }
      }
      else if (STATUS_MOVE[moveName]) {
        if (ctx[(side === 'p' ? 'a' : 'p') + 'Protect']) text += ' mais la cible se protège';
        else if (foe.status) text += ' mais la cible a déjà un statut';
        else { foe.status = STATUS_MOVE[moveName]; text += ` : ${esc(N(foe.st.species))} est ${STATUS_FR[foe.status]}`; }
      } else if (FOE_DROP[moveName]) { for (const k in FOE_DROP[moveName]) clampBoost(foe, k, FOE_DROP[moveName][k]); text += ` : ${Object.entries(FOE_DROP[moveName]).map(([k, v]) => `${STAT_FR[k]} ${v}`).join(', ')} pour la cible`; }
      else if (moveName === 'Stealth Rock') { SIM.field[(side === 'p' ? 'a' : 'p') + 'SR'] = true; text += ' : Piège de Roc posé'; }
      else if (moveName === 'Spikes') { const k = (side === 'p' ? 'a' : 'p') + 'Spikes'; SIM.field[k] = Math.min(3, (+SIM.field[k] || 0) + 1); text += ` : Picots (${SIM.field[k]})`; }
      else if (moveName === 'Reflect' || moveName === 'Light Screen' || moveName === 'Aurora Veil' || moveName === 'Tailwind') { SIM.field[side + ({ Reflect: 'Reflect', 'Light Screen': 'Light', 'Aurora Veil': 'Veil', Tailwind: 'Tailwind' })[moveName]] = true; text += ' (activé sur le terrain)'; }
      else if (moveName === 'Trick Room') { SIM.field.trickRoom = !SIM.field.trickRoom; text += SIM.field.trickRoom ? ' : Distorsion activée' : ' : Distorsion annulée'; }
      else if (['Rain Dance', 'Sunny Day', 'Sandstorm', 'Hail', 'Snowscape'].includes(moveName)) { SIM.field.weather = ({ 'Rain Dance': 'Rain', 'Sunny Day': 'Sun', Sandstorm: 'Sand', Hail: 'Hail', Snowscape: 'Snow' })[moveName]; text += ' (météo changée)'; }
      else text += ' <span class="muted">(effet non simulé)</span>';
      SIM.log.push(text);
      checkItems(foe, me); checkItems(me, foe);
    }
    if (SELF_KO.includes(moveName) && !me.fainted) { me.hp = 0; me.fainted = true; SIM.log.push(`&nbsp;&nbsp;↳ <b style="color:var(--bad)">${esc(N(me.st.species))} est K.O.</b> (${esc(moveName)})`); }
  }

  // Dégâts de confusion : attaque de 40 de puissance, sans type, avec l'Atq et la Déf du Pokémon lui-même
  function confusionDamage(p) {
    const st = k => { const n = (p.boosts && p.boosts[k]) || 0; return Math.floor(p.rawStats[k] * (n >= 0 ? (2 + n) / 2 : 2 / (2 - n))); };
    const base = Math.floor(Math.floor(Math.floor(2 * p.level / 5 + 2) * 40 * st('atk') / st('def')) / 50) + 2;
    const f = SIM.roll === 'min' ? 0.85 : SIM.roll === 'max' ? 1 : 0.92;
    return Math.max(1, Math.floor(base * f));
  }
  // Applique l'effet secondaire d'une attaque qui a touché (garanti, ou coché pour ce tour)
  function applySecondary(side, me, foe, moveName, att, def, ctx) {
    const s = secFor(moveName, att.ability, def.ability, foe.item); if (!s || s.blocked) return;
    const forced = SIM[side + 'Sec'];
    const on = x => x && (x.c >= 100 || forced);
    const foeSide = side === 'p' ? 'a' : 'p', fn = esc(N(foe.st.species));
    if (on(s.st) && canStatus(foe, def, s.st.v)) { foe.status = s.st.v; foe.tox = 0; sub(`${fn} est ${STATUS_FR[s.st.v]} (effet de ${esc(moveName)}).`); checkItems(foe, me); }
    if (on(s.fl)) {
      if (def.ability === 'Inner Focus') sub(`${fn} ne prend pas peur (Attention).`);
      else if (!ctx[foeSide + 'Acted']) { ctx[foeSide + 'Flinch'] = true; sub(`${fn} prend peur !`); }
      else if (s.fl.c < 100) sub(`<span class="muted">Peur sans effet : ${fn} a déjà agi ce tour.</span>`);
    }
    if (on(s.cf) && !foe.confused) { if (def.ability === 'Own Tempo') sub(`${fn} ne devient pas confus (Tempo Perso).`); else { foe.confused = true; sub(`${fn} devient confus !`); } }
    if (on(s.stat)) {
      const fx = s.stat.fx;
      if (fx.foe) { for (const k in fx.foe) clampBoost(foe, k, fx.foe[k]); sub(`${fn} : ${Object.entries(fx.foe).map(([k, v]) => `${STAT_FR[k]} ${v}`).join(', ')}.`); checkItems(foe, me); }
      if (fx.self) { for (const k in fx.self) clampBoost(me, k, fx.self[k]); sub(`${esc(N(me.st.species))} : ${Object.entries(fx.self).map(([k, v]) => `${STAT_FR[k]} ${v > 0 ? '+' : ''}${v}`).join(', ')}.`); }
    }
  }

  function entryDamage(side) {
    const o = side === 'p' ? SIM.player[SIM.pActive] : SIM.ai[SIM.aActive];
    const p = mon(side, side === 'p' ? SIM.pActive : SIM.aActive);
    if (p.ability === 'Magic Guard' || o.item === 'Heavy-Duty Boots') return;
    let d = 0;
    if (SIM.field[side + 'SR']) { let e = 1; for (const t of p.types) { try { e *= R.gen.types.get(C.toID('Rock')).effectiveness[t] ?? 1; } catch (x) {} } d += Math.floor(o.max * e / 8); }
    const sp = +SIM.field[side + 'Spikes'] || 0;
    if (sp && !p.types.includes('Flying') && p.ability !== 'Levitate' && o.item !== 'Air Balloon') d += Math.floor(o.max * [0, 1 / 8, 1 / 6, 1 / 4][sp]);
    if (d > 0) { o.hp = Math.max(0, o.hp - d); SIM.log.push(`&nbsp;&nbsp;↳ ${esc(N(o.st.species))} subit ${d} PV de pièges à l'entrée.`); if (!o.hp) { o.fainted = true; SIM.log.push(`&nbsp;&nbsp;↳ <b style="color:var(--bad)">${esc(N(o.st.species))} est K.O.</b>`); } }
    if (o.item === 'Air Balloon' && !o.fainted) sub(`${nm(o)} flotte grâce à son Ballon.`);
    checkItems(o, side === 'p' ? SIM.ai[SIM.aActive] : SIM.player[SIM.pActive]);
  }

  function endOfTurn() {
    for (const side of ['p', 'a']) {
      const o = side === 'p' ? SIM.player[SIM.pActive] : SIM.ai[SIM.aActive];
      if (!o || o.fainted) continue;
      const p = mon(side, side === 'p' ? SIM.pActive : SIM.aActive);
      const mg = p.ability === 'Magic Guard';
      const name = esc(N(o.st.species));
      const foeO = side === 'p' ? SIM.ai[SIM.aActive] : SIM.player[SIM.pActive];
      const w = SIM.field.weather;
      if (!mg && w === 'Sand' && !p.types.some(t => ['Rock', 'Ground', 'Steel'].includes(t)) && !['Sand Veil', 'Sand Rush', 'Sand Force', 'Overcoat'].includes(p.ability) && o.item !== 'Safety Goggles') { const d = Math.max(1, Math.floor(o.max / 16)); o.hp -= d; SIM.log.push(`${name} subit la tempête de sable (−${d}).`); checkItems(o, foeO); }
      if (!mg && w === 'Hail' && !p.types.includes('Ice') && !['Ice Body', 'Snow Cloak', 'Overcoat'].includes(p.ability) && o.item !== 'Safety Goggles') { const d = Math.max(1, Math.floor(o.max / 16)); o.hp -= d; SIM.log.push(`${name} subit la grêle (−${d}).`); checkItems(o, foeO); }
      if (!mg && o.status === 'brn') { const d = Math.max(1, Math.floor(o.max / 16)); o.hp -= d; SIM.log.push(`${name} souffre de sa brûlure (−${d}).`); checkItems(o, foeO); }
      if (!mg && o.status === 'psn' && p.ability !== 'Poison Heal') { const d = Math.max(1, Math.floor(o.max / 8)); o.hp -= d; SIM.log.push(`${name} souffre du poison (−${d}).`); checkItems(o, foeO); }
      if (!mg && o.status === 'tox' && p.ability !== 'Poison Heal') { o.tox = (o.tox || 0) + 1; const d = Math.max(1, Math.floor(o.max * o.tox / 16)); o.hp -= d; SIM.log.push(`${name} souffre du poison grave (−${d}).`); checkItems(o, foeO); }
      if (o.hp > 0 && (o.item === 'Leftovers' || (o.item === 'Black Sludge' && p.types.includes('Poison')))) { const g = Math.min(o.max - o.hp, Math.max(1, Math.floor(o.max / 16))); if (g > 0) { o.hp += g; SIM.log.push(`${name} récupère ${g} PV (${o.item === 'Leftovers' ? 'Restes' : 'Boue Noire'}).`); } }
      if (o.hp > 0 && !o.status && !itemsOff(o) && (o.item === 'Toxic Orb' || o.item === 'Flame Orb')) { const stt = o.item === 'Toxic Orb' ? 'tox' : 'brn'; const immune = stt === 'tox' ? p.types.some(t => t === 'Poison' || t === 'Steel') : p.types.includes('Fire'); if (!immune) { o.status = stt; o.tox = 0; SIM.log.push(`${name} est ${STATUS_FR[stt]} par son ${esc(o.item)}.`); } }
      checkItems(o, foeO);
      if (o.hp <= 0 && !o.fainted) { o.hp = 0; o.fainted = true; SIM.log.push(`<b style="color:var(--bad)">${name} est K.O.</b>`); }
    }
  }

  // État du combat vu par l'IA pour le choix d'envoi (postKO : un Pokémon de l'IA vient de tomber)
  function battleState(postKO) {
    const nA = SIM.ai.filter(m => m.fainted).length, nP = SIM.player.filter(m => m.fainted).length;
    return { ai: { retal: postKO || SIM.aFaintTurn === SIM.turn - 1, fainted: nA }, pl: { retal: SIM.pFaintTurn === SIM.turn - 1, fainted: nP } };
  }
  function aiSendNext() {
    const remaining = SIM.ai.map((m, i) => i).filter(i => !SIM.ai[i].fainted);
    if (!remaining.length) { SIM.over = 'win'; SIM.log.push('<b style="color:var(--good)">Tu as gagné le combat !</b>'); return; }
    const P = mon('p', SIM.pActive);
    const cands = remaining.map(i => ({ idx: i, mon: mon('a', i) }));
    let pick = remaining[0], why = 'dernier Pokémon';
    if (cands.length > 1) {
      try { const sw = window.RNBSwitch.predict(R.gen, P, cands, fieldFor(false), fieldFor(true), battleState(true)); if (sw && SIM.field.trickRoom) A.applyTrickRoom(sw); pick = sw.pickMax.idx; why = `score ${sw.pickMax.max.s > 0 ? '+' : ''}${sw.pickMax.max.s} : ${sw.pickMax.max.why}${sw.pickMax.idx !== sw.pickMin.idx ? ` (avec des jets bas : ${N(sw.pickMin.mon.name)})` : ''}`; } catch (e) {}
    }
    SIM.aActive = pick; SIM.aFirst = true; SIM.aProtect = 0; SIM.aLastMove = ''; SIM.aLocked = '';
    SIM.ai[pick].boosts = {};
    SIM.log.push(`L'adversaire envoie <b>${esc(N(SIM.ai[pick].st.species))}</b> <span class="muted">(${esc(why)})</span>.`);
    entryDamage('a');
    if (SIM.ai[pick].fainted) aiSendNext();
  }

  function playTurn() {
    SIM.hist.push(JSON.stringify(Object.assign({}, SIM, { hist: [] })));
    if (SIM.hist.length > 60) SIM.hist.shift();
    const pc = SIM.pChoice, ac = SIM.aChoice;
    SIM.log.push(`<div class="sim-turn">— Tour ${SIM.turn} —</div>`);
    const ctx = {};
    const koCount = () => [SIM.player.filter(m => m.fainted).length, SIM.ai.filter(m => m.fainted).length];
    const ko0 = koCount();
    // 1) switchs (toujours avant les attaques)
    if (pc && pc.type === 'switch') {
      SIM.log.push(`Tu rappelles ${esc(N(SIM.player[SIM.pActive].st.species))} et envoies <b>${esc(N(SIM.player[pc.idx].st.species))}</b>.`);
      SIM.player[SIM.pActive].boosts = {}; SIM.player[SIM.pActive].streak = null; SIM.player[SIM.pActive].curled = false; SIM.player[SIM.pActive].confused = false; SIM.pActive = pc.idx; SIM.pFirst = true; entryDamage('p');
    }
    if (ac && ac.type === 'switch') {
      SIM.log.push(`L'adversaire rappelle ${esc(N(SIM.ai[SIM.aActive].st.species))} et envoie <b>${esc(N(SIM.ai[ac.idx].st.species))}</b> (switch en plein combat).`);
      SIM.ai[SIM.aActive].boosts = {}; SIM.ai[SIM.aActive].streak = null; SIM.ai[SIM.aActive].curled = false; SIM.ai[SIM.aActive].confused = false; SIM.aActive = ac.idx; SIM.aFirst = true; SIM.aLocked = ''; entryDamage('a');
    }
    // 2) attaques, par priorité puis vitesse
    const acts = [];
    if (pc && pc.type === 'move') acts.push({ side: 'p', move: pc.move });
    if (ac && ac.type === 'move') acts.push({ side: 'a', move: ac.move });
    if (acts.length === 2) {
      const pr = m => (moveInfo(m) || {}).priority || 0;
      const P = mon('p', SIM.pActive), Ai = mon('a', SIM.aActive);
      const sp = (a, b, pa) => { try { return C.calculate(R.gen, a, b, new C.Move(R.gen, 'Tackle'), fieldFor(pa)).attacker.stats.spe; } catch (e) { return a.stats.spe; } };
      const ps = sp(P, Ai, true), as = sp(Ai, P, false);
      const TR = !!SIM.field.trickRoom;
      acts.sort((x, y) => {
        const d = pr(y.move) - pr(x.move); if (d) return d;
        const sx = x.side === 'p' ? ps : as, sy = y.side === 'p' ? ps : as;
        if (sx === sy) return x.side === 'a' ? -1 : 1; // égalité : on suppose le pire (l'IA d'abord)
        return TR ? sx - sy : sy - sx;
      });
      if (ps === as) SIM.log.push('<span class="muted">Égalité de vitesse : on suppose que l\'adversaire agit en premier.</span>');
    }
    for (const a of acts) {
      if (a.side === 'p' && SIM.player[SIM.pActive].fainted) continue;
      if (a.side === 'a' && SIM.ai[SIM.aActive].fainted) continue;
      useMove(a.side, a.move, ctx);
    }
    // 3) fin de tour
    endOfTurn();
    { const ko1 = koCount(); if (ko1[0] > ko0[0]) SIM.pFaintTurn = SIM.turn; if (ko1[1] > ko0[1]) SIM.aFaintTurn = SIM.turn; } // pour Vengeance
    SIM.turn++; // pFirst / aFirst restent vrais tant que le Pokémon entré n'a pas tenté d'attaque (un switch ne compte pas)
    // 4) remplacements
    const pAlive = SIM.player.some(m => !m.fainted);
    if (!pAlive) { SIM.over = 'lose'; SIM.log.push('<b style="color:var(--bad)">Toute ton équipe est K.O.</b>'); }
    if (SIM.ai[SIM.aActive].fainted) aiSendNext();
    if (!SIM.over && SIM.player[SIM.pActive].fainted) SIM.needSwitch = true;
    SIM.pChoice = null; SIM.aChoice = null;
    for (const k of ['pSec', 'aSec', 'pFullPara', 'aFullPara', 'pConfHit', 'aConfHit']) SIM[k] = false;
    saveSim();
  }


  /* ---------- enchaîner un autre combat (PV, statuts et objets conservés) ---------- */
  function chainSim(ti) {
    const t = R.TR[ti]; if (!t || !SIM) return false;
    const prev = SIM;
    const hist = prev.hist; hist.push(JSON.stringify(Object.assign({}, prev, { hist: [] }))); if (hist.length > 60) hist.shift();
    const ai = t.mons.map(m => { const st = A.trainerSetToState(m); const p = A.mkPokemon(Object.assign({}, st, { hp: 100, boosts: {} })); return { st, max: p.maxHP(), hp: p.maxHP(), status: '', boosts: {}, fainted: false, tox: 0, item: st.item }; });
    const player = prev.player.map(o => Object.assign(clone(o), { boosts: {}, streak: null, curled: false, confused: false }));
    // entre deux combats : boosts, pièges, écrans, Distorsion et météo posée par attaque disparaissent
    const field = clone(prev.field0 || prev.field);
    for (const k in field) if (/^[pa][A-Z]/.test(k)) field[k] = typeof field[k] === 'number' ? 0 : false;
    field.trickRoom = false;
    const pActive = Math.max(0, player.findIndex(o => !o.fainted));
    const left = player.filter(o => !o.fainted).map(o => `${nm(o)} ${Math.round(o.hp / o.max * 100)} %${o.status ? ' (' + STATUS_FR[o.status] + ')' : ''}`).join(', ');
    SIM = {
      trainer: ti, field, field0: prev.field0 || prev.field, chain: (prev.chain || []).concat([prev.trainer]), turn: 1, pActive, aActive: 0, player, ai,
      aFirst: true, pFirst: true, aProtect: 0, aLastMove: '', aLocked: '', hist, roll: prev.roll, pCrit: false, aCrit: false, needSwitch: false, over: '',
      pChoice: null, aChoice: null,
      log: prev.log.concat([`<div class="sim-turn">═══ Combat ${(prev.chain || []).length + 2} : ${esc(t.name)} ═══</div>`,
        `Sans soin depuis le combat précédent : ${left}.`, `Tu envoies <b>${nm(player[pActive])}</b>. ${esc(t.name)} envoie <b>${nm(ai[0])}</b>.`]),
    };
    return true;
  }
  function chainBox() {
    const next = R.TR[SIM.trainer + 1];
    return `<div class="f" style="margin-top:8px"><label>Enchaîner contre</label><input id="chainTr" list="dl-simtr" value="${esc(next ? next.name : '')}" placeholder="Rechercher un dresseur…">
      <datalist id="dl-simtr">${R.TR.map(t => `<option value="${esc(t.name)}">`).join('')}</datalist></div>
      <p class="small muted">Ton équipe garde ses PV, statuts, K.O. et objets consommés (pas de Centre Pokémon entre les deux), par exemple les deux sbires du Musée.</p>
      <p><button class="primary" data-chain>Enchaîner le combat ▶</button></p>`;
  }

  /* ---------- rendu ---------- */
  const bar = o => { const p = Math.max(0, Math.round(o.hp / o.max * 100)); return `<div class="hpbar"><div style="width:${p}%;background:${p > 50 ? 'var(--good)' : p > 20 ? 'var(--warn)' : 'var(--bad)'}"></div></div>`; };
  const boostsTxt = o => Object.entries(o.boosts || {}).filter(([, v]) => v).map(([k, v]) => `${STAT_FR[k]} ${v > 0 ? '+' : ''}${v}`).join(' · ');
  function monCard(o, side, active) {
    return `<div class="sim-mon ${active ? 'on' : ''}">${R.sprite(o.st.species)}<div style="flex:1"><div><b>${esc(N(o.st.species))}</b> <span class="muted small">niv. ${o.st.level}${o.item ? ' · @ ' + esc(o.item) : ''}</span></div>${bar(o)}<div class="small">${hpLine(o)}${o.status ? ` · <span style="color:var(--warn)">${STATUS_FR[o.status]}</span>` : ''}${o.confused ? ' · <span style="color:var(--warn)">confus</span>' : ''}${boostsTxt(o) ? ` · <span style="color:var(--acc)">${boostsTxt(o)}</span>` : ''}</div></div></div>`;
  }

  function render(q) {
    R = window.RNB; A = window.RNBCalcView.api;
    SIM = R.LS.get('simu', null);
    const boxChanged = SIM && SIM.boxDate !== R.Box.get().date;
    if (boxChanged && SIM.turn === 1 && !(SIM.chain || []).length) SIM = null; // combat pas commencé : on prend la nouvelle sauvegarde
    if ((q && q.new) || !SIM || !R.TR[SIM.trainer]) { SIM = newSim(); if (SIM) saveSim(); history.replaceState(null, '', '#/simu'); }
    if (!SIM) return '<h1>Préjouer un combat</h1><p>Choisis d\'abord un dresseur dans le <a href="#/calc">calculateur</a>.</p>';
    { const tk = ++renderToken; setTimeout(() => bind(tk)); }
    return `<h1>Préjouer un combat</h1>
      <p class="small muted">Simulation tour par tour contre <b>${esc(R.TR[SIM.trainer].name)}</b>${SIM.chain && SIM.chain.length ? ` <span class="pill">combat ${SIM.chain.length + 1} enchaîné après ${SIM.chain.map(i => esc(R.TR[i] ? R.TR[i].name : '?')).join(', ')}</span>` : ''} avec ${R.Box.all().length ? 'ton équipe (modifiable ci-dessous, Équipe + PC)' : 'le Pokémon du calculateur'}. L'IA est prédite avec le document IA 1.07 et le barème officiel d'envoi. Précision supposée à 100 %. Effets secondaires garantis appliqués (Bluff, Éclate-Roc…) ; les effets aléatoires (brûlure, peur, confusion…) se déclenchent si tu coches la case du tour.
      <a href="#/simu?new=1">Recommencer</a> · <a href="#/calc">Retour au calculateur</a></p>
      ${SIM.boxDate !== R.Box.get().date ? '<div class="note">Tu as importé une nouvelle sauvegarde depuis le début de ce combat. <a href="#/simu?new=1">Recommence</a> pour utiliser tes Pokémon à jour.</div>' : ''}
      ${teamPicker()}
      <div id="simbody"></div>`;
  }

  function draw() {
    const body = document.getElementById('simbody'); if (!body) return;
    const pa = SIM.player[SIM.pActive], aa = SIM.ai[SIM.aActive];
    let pred = null;
    if (!SIM.over && !SIM.needSwitch) { try { pred = predict(); } catch (e) { console.error(e); } }
    // choix IA par défaut = attaque la plus probable
    if (pred && !SIM.aChoice) {
      let bi = 0; pred.probs.forEach((p, i) => { if (p > pred.probs[bi]) bi = i; });
      SIM.aChoice = pred.switchP > pred.probs[bi] && pred.sw && pred.sw.midPick ? { type: 'switch', idx: pred.sw.midPick.idx } : { type: 'move', move: pred.aMoves[bi] };
    }
    // rangs d'envoi IA
    const ranks = {};
    if (pred && pred.sw) pred.sw.rows.forEach((o, r) => { ranks[o.idx] = r + 1; });
    const aiTeam = SIM.ai.map((o, i) => `<div class="slot ${i === SIM.aActive ? 'on' : ''} ${o.fainted ? 'ko' : ''}" title="${esc(N(o.st.species))} — ${hpLine(o)}"><div class="slot-top"><span class="rk ${i === SIM.aActive ? 'rk-on' : ranks[i] === 1 ? 'rk-1' : ''}">${i === SIM.aActive ? 'ON' : o.fainted ? 'KO' : ranks[i] ? '#' + ranks[i] : ''}</span></div>${R.sprite(o.st.species, 'sm')}${bar(o)}</div>`).join('');
    const plTeam = SIM.player.map((o, i) => `<div class="slot ${i === SIM.pActive ? 'on' : ''} ${o.fainted ? 'ko' : ''}" ${!o.fainted && i !== SIM.pActive ? `data-psw="${i}"` : ''} title="${esc(N(o.st.species))} — ${hpLine(o)}${!o.fainted && i !== SIM.pActive ? ' — clique pour switcher' : ''}">${R.sprite(o.st.species, 'sm')}${bar(o)}</div>`).join('');

    let action = '';
    if (SIM.over) action = `<div class="card"><h2>${SIM.over === 'win' ? '🏆 Victoire' : '💀 Défaite'}</h2><p>Combat terminé en ${SIM.turn - 1} tours. <a href="#/simu?new=1">Recommencer</a> ou <button data-undo>Annuler le dernier tour</button></p>${SIM.over === 'win' ? chainBox() : ''}</div>`;
    else if (SIM.needSwitch) action = `<div class="card"><h2>${esc(N(pa.st.species))} est K.O. : choisis ton prochain Pokémon</h2><div class="party">${SIM.player.map((o, i) => o.fainted ? '' : `<div class="slot" data-pnext="${i}">${R.sprite(o.st.species, 'sm')}<div class="small">${esc(N(o.st.species))}</div>${bar(o)}</div>`).join('')}</div>
      ${pred === null ? nextPreview() : ''}<p><button data-undo>Annuler le dernier tour</button></p></div>`;
    else if (pred) {
      const pBest = (() => { let b = -1, bv = -1; pred.pRes.forEach((r, i) => { const v = Math.max(...dmgArr(r)); if (v > bv) { bv = v; b = i; } }); return b; })();
      const pBtns = pred.pMoves.map((m, i) => m === '(No Move)' ? '' : (() => { const a = dmgArr(pred.pRes[i]); const lo = Math.min(...a), hi = Math.max(...a); const sel = SIM.pChoice && SIM.pChoice.type === 'move' && SIM.pChoice.move === m; return `<button class="tile simbtn ${sel ? 'sel' : ''} ${i === pBest && hi > 0 ? 'best' : ''} ${hi >= aa.hp ? 'kill' : ''}" data-pmove="${esc(m)}"><span class="mv">${esc(m)}</span><span class="pct">${hi > 0 ? `${Math.round(lo / aa.max * 1000) / 10}–${Math.round(hi / aa.max * 1000) / 10}%` : '—'}</span><span class="ko">${hi >= aa.hp ? (lo >= aa.hp ? 'K.O. sûr' : 'K.O. possible') : hi > 0 ? Math.ceil(aa.hp / Math.max(1, hi)) + '+ coups' : 'statut'}</span><span></span></button>`; })()).join('');
      const aRows = pred.aMoves.map((m, i) => m === '(No Move)' ? '' : (() => { const a = dmgArr(pred.aRes[i]); const lo = Math.min(...a), hi = Math.max(...a); const p = pred.probs[i]; const sel = SIM.aChoice && SIM.aChoice.type === 'move' && SIM.aChoice.move === m; return `<button class="tile simbtn ${sel ? 'sel' : ''} ${hi >= pa.hp ? 'kill' : ''}" data-amove="${esc(m)}"><span class="mv">${esc(m)}</span><span class="pct">${hi > 0 ? `${Math.round(lo / pa.max * 1000) / 10}–${Math.round(hi / pa.max * 1000) / 10}%` : '—'}</span><span class="ko">${SELF_KO.includes(m) ? '💥 se met K.O.' : hi >= pa.hp ? (lo >= pa.hp ? 'te met K.O.' : 'K.O. possible') : hi > 0 ? '' : 'statut'}</span><span class="prob">${(p * 100).toFixed(1)} %</span><div class="pbar"><div style="width:${(p * 100).toFixed(1)}%"></div></div></button>`; })()).join('');
      const swRow = pred.sw ? `<button class="tile simbtn ${SIM.aChoice && SIM.aChoice.type === 'switch' ? 'sel' : ''}" data-aswitch="${pred.sw.midPick ? pred.sw.midPick.idx : pred.sw.pickMax.idx}" title="${esc(switchWhy(pred))}"><span class="mv">🔄 Switch → ${esc(N((pred.sw.midPick || pred.sw.pickMax).mon.name))}</span><span class="pct"></span><span class="ko">${pred.switchP ? 'conditions réunies' : 'conditions non réunies'}</span><span class="prob">${(pred.switchP * 100).toFixed(1)} %</span><div class="pbar"><div style="width:${pred.switchP * 100}%"></div></div></button>` : '';
      const first = pred.fastest === '0' ? 'Tu agis en premier' : pred.fastest === '1' ? 'L\'adversaire agit en premier' : 'Égalité de vitesse';
      action = `<div class="calc top">
        <div class="card"><div class="mvhead"><b>Ton action</b><span class="vit ${pred.fastest === '0' ? 'fast' : pred.fastest === '1' ? 'slow' : 'tie'}">Vit : ${pred.pSpe}</span></div>
          <div class="mvgrid">${pBtns}</div>
          ${SIM.player.some((o, i) => !o.fainted && i !== SIM.pActive) ? `<div class="small muted" style="margin-top:6px">Ou switcher : clique sur un Pokémon de ton équipe ci-dessus.</div>` : ''}
          ${SIM.pChoice && SIM.pChoice.type === 'switch' ? `<div class="small" style="margin-top:4px">Switch prévu vers <b>${esc(N(SIM.player[SIM.pChoice.idx].st.species))}</b>.</div>` : ''}
        </div>
        <div class="card"><div class="mvhead"><b>Ce que l'IA va faire</b><span class="vit ${pred.fastest === '1' ? 'fast' : pred.fastest === '0' ? 'slow' : 'tie'}">Vit : ${pred.aSpe}</span></div>
          <div class="mvgrid">${aRows}${swRow}</div>
          <div class="small muted" style="margin-top:6px">% = probabilité que l'IA choisisse l'option (clique pour simuler une autre option). ${pred.err ? 'Prédiction partielle : ' + esc(pred.err) : ''}</div>
        </div></div>
        <div class="card row" style="justify-content:space-between">
          <span>${first}. Jet de dégâts :
            ${['min', 'avg', 'max'].map(k => `<label><input type="radio" name="roll" value="${k}" ${SIM.roll === k ? 'checked' : ''}> ${({ min: 'minimum', avg: 'moyen', max: 'maximum' })[k]}</label>`).join(' ')}
            · <label><input type="checkbox" data-crit="pCrit" ${SIM.pCrit ? 'checked' : ''}> ton coup critique</label> <label><input type="checkbox" data-crit="aCrit" ${SIM.aCrit ? 'checked' : ''}> critique adverse</label>
            ${randomToggles(pred)}</span>
          <span><button data-undo ${SIM.hist.length ? '' : 'disabled'}>↶ Annuler</button> <button class="primary" data-play ${SIM.pChoice ? '' : 'disabled'}>Jouer le tour ${SIM.turn} ▶</button></span>
        </div>`;
    }
    body.innerHTML = `
      <div class="calc">
        <div class="card"><h3>Ton équipe</h3><div class="party">${plTeam}</div>${monCard(pa, 'p', true)}</div>
        <div class="card"><h3>${esc(R.TR[SIM.trainer].name)} <span class="small muted">· #n = ordre d'envoi prévu</span></h3><div class="party">${aiTeam}</div>${monCard(aa, 'a', true)}</div>
      </div>
      ${fieldLine()}
      ${action}
      <div class="card"><h3>Journal du combat</h3><div class="sim-log">${SIM.log.slice().reverse().map(l => `<div>${l}</div>`).join('')}</div></div>`;
  }
  // Cases « ce tour-ci » pour les événements aléatoires (effet secondaire, paralysie totale, confusion)
  function randomToggles(pred) {
    const out = [];
    for (const [side, o, ch, who] of [['p', SIM.player[SIM.pActive], SIM.pChoice, 'ton'], ['a', SIM.ai[SIM.aActive], SIM.aChoice, 'adverse']]) {
      if (ch && ch.type === 'move') {
        const P = side === 'p' ? pred.P : pred.Ai, D = side === 'p' ? pred.Ai : pred.P;
        const s = secFor(ch.move, P.ability, D.ability, (side === 'p' ? SIM.ai[SIM.aActive] : SIM.player[SIM.pActive]).item);
        if (s && s.blocked) out.push(`<span class="muted">${esc(ch.move)} : effet bloqué (${esc(s.blocked)})</span>`);
        else if (s && s.c < 100) out.push(`<label title="Coche si l'effet se déclenche ce tour"><input type="checkbox" data-crit="${side}Sec" ${SIM[side + 'Sec'] ? 'checked' : ''}> effet de ${esc(ch.move)} ${who === 'ton' ? '(toi)' : '(adverse)'} : ${secLabel(s)}</label>`);
        else if (s) out.push(`<span class="muted">${esc(ch.move)} : ${secLabel(s)} (garanti)</span>`);
      }
      if (o.status === 'par') out.push(`<label><input type="checkbox" data-crit="${side}FullPara" ${SIM[side + 'FullPara'] ? 'checked' : ''}> paralysie totale ${who} (25 %)</label>`);
      if (o.confused) out.push(`<label><input type="checkbox" data-crit="${side}ConfHit" ${SIM[side + 'ConfHit'] ? 'checked' : ''}> ${who === 'ton' ? 'ton Pokémon' : 'l\'adversaire'} se blesse (confusion, 33 %)</label> <button class="fxb" data-unconf="${side}" title="La confusion dure 2 à 5 tours">fin de la confusion</button>`);
    }
    return out.length ? `<div class="small" style="margin-top:6px;display:flex;flex-wrap:wrap;gap:4px 14px">${out.join('')}</div>` : '';
  }
  function teamPicker() {
    const all = R.Box.all(); if (!all.length) return '';
    const cur = R.LS.get('simuTeam', null) || R.Box.get().party.map(m => m.uid);
    return `<details class="card" id="teampick"><summary><b>Composer mon équipe</b> <span class="small muted">(${cur.length}/6 : ${cur.map(u => { const m = all.find(x => x.uid === u); return m ? esc(N(m.species)) : ''; }).filter(Boolean).join(', ')})</span></summary>
      <p class="small muted">Coche jusqu'à 6 Pokémon parmi ton équipe et ton PC, dans l'ordre d'envoi souhaité (le premier coché commence), puis clique sur « Recommencer avec cette équipe ».</p>
      <input type="search" id="tpfilter" placeholder="Filtrer…" style="width:100%;margin-bottom:6px">
      <div class="party pcgrid">${all.map(m => { const i = cur.indexOf(m.uid); return `<label class="slot ${i >= 0 ? 'on' : ''}" data-search="${esc((m.species + ' ' + N(m.species) + ' ' + (m.nickname || '')).toLowerCase())}" title="${esc(m.where)} · niv. ${m.level}"><input type="checkbox" data-tp="${esc(m.uid)}" ${i >= 0 ? 'checked' : ''} hidden>${i >= 0 ? `<span class="rk rk-1">${i + 1}</span>` : ''}${R.sprite(m.species, 'sm')}<div class="small">${esc((m.nickname || N(m.species)).slice(0, 10))}</div><div class="lv">${esc(m.where)} · ${m.level}</div></label>`; }).join('')}</div>
      <p><button data-tpreset>Reprendre l'équipe de la sauvegarde</button> <button class="primary" data-tpgo>Recommencer avec cette équipe ▶</button></p></details>`;
  }
  function bindPicker() {
    const tp = document.getElementById('teampick'); if (!tp || tp._bound) return; tp._bound = true;
    if (R.LS.get('simuPickOpen', false)) tp.open = true;
    tp.addEventListener('toggle', () => R.LS.set('simuPickOpen', tp.open));
    tp.addEventListener('change', e => {
      const u = e.target.dataset.tp; if (!u) return;
      let cur = R.LS.get('simuTeam', null) || R.Box.get().party.map(m => m.uid);
      if (e.target.checked) { if (cur.length >= 6) { R.toast && R.toast('6 Pokémon maximum'); e.target.checked = false; return; } cur.push(u); } else cur = cur.filter(x => x !== u);
      R.LS.set('simuTeam', cur); R.route();
    });
    tp.addEventListener('click', e => {
      if (e.target.dataset.tpreset !== undefined) { R.LS.set('simuTeam', null); R.route(); }
      if (e.target.dataset.tpgo !== undefined) { location.hash = '#/simu?new=' + Date.now(); }
    });
    const f = document.getElementById('tpfilter');
    if (f) f.addEventListener('input', () => { const q = f.value.trim().toLowerCase(); tp.querySelectorAll('[data-search]').forEach(el => { el.style.display = !q || el.dataset.search.includes(q) ? '' : 'none'; }); });
  }
  function switchWhy(pred) {
    return 'Switch en plein combat (document IA 1.07, combats simples) : il faut que toutes les attaques de l\'IA soient inefficaces (score ≤ −5 : Encore, plus de PP, objet Choix bloqué…), qu\'un Pokémon de réserve soit plus rapide et non OHKO ou plus lent et non 2HKO, et que l\'IA ait ≥ 50 % de PV. Alors 50 % de chances. Ici : ' +
      (pred.allIneffective ? 'attaques inefficaces ✓' : 'l\'IA a des attaques utiles ✗') + ', PV ' + Math.round(SIM.ai[SIM.aActive].hp / SIM.ai[SIM.aActive].max * 100) + ' %.';
  }
  function nextPreview() { return ''; }
  function fieldLine() {
    const f = SIM.field; const bits = [];
    const W = { Sun: 'Soleil', Rain: 'Pluie', Sand: 'Tempête de sable', Hail: 'Grêle', Snow: 'Neige' };
    if (f.weather) bits.push(W[f.weather] || f.weather);
    if (f.terrain) bits.push('Champ ' + f.terrain);
    if (f.trickRoom) bits.push('Distorsion');
    for (const [s, l] of [['p', 'ton côté'], ['a', 'côté adverse']]) {
      const x = [];
      if (f[s + 'SR']) x.push('Piège de Roc'); if (+f[s + 'Spikes']) x.push('Picots ×' + f[s + 'Spikes']); if (f[s + 'Tailwind']) x.push('Vent Arrière');
      if (f[s + 'Reflect']) x.push('Protection'); if (f[s + 'Light']) x.push('Mur Lumière'); if (f[s + 'Veil']) x.push('Voile Aurore');
      if (x.length) bits.push(l + ' : ' + x.join(', '));
    }
    return `<div class="small muted" style="margin:-4px 0 10px">Terrain : ${bits.length ? esc(bits.join(' · ')) : 'aucun effet'} <span>(repris du calculateur au début du combat)</span></div>`;
  }

  let renderToken = 0;
  function bind(tk) {
    if (tk !== renderToken) return;
    bindPicker();
    const body = document.getElementById('simbody'); if (!body || body._bound) return;
    body._bound = true;
    draw();
    body.addEventListener('click', e => {
      const t = e.target.closest('button,[data-psw],[data-pnext]'); if (!t) return;
      if (t.dataset.pmove) { SIM.pChoice = { type: 'move', move: t.dataset.pmove }; }
      else if (t.dataset.psw !== undefined) { SIM.pChoice = { type: 'switch', idx: +t.dataset.psw }; }
      else if (t.dataset.pnext !== undefined) { SIM.hist.push(JSON.stringify(Object.assign({}, SIM, { hist: [] }))); SIM.pActive = +t.dataset.pnext; SIM.pFirst = true; SIM.needSwitch = false; SIM.log.push(`Tu envoies <b>${esc(N(SIM.player[SIM.pActive].st.species))}</b>.`); entryDamage('p'); if (SIM.player[SIM.pActive].fainted) SIM.needSwitch = true; SIM.aChoice = null; }
      else if (t.dataset.amove) { SIM.aChoice = { type: 'move', move: t.dataset.amove }; }
      else if (t.dataset.aswitch !== undefined) { SIM.aChoice = { type: 'switch', idx: +t.dataset.aswitch }; }
      else if (t.dataset.unconf) { (t.dataset.unconf === 'p' ? SIM.player[SIM.pActive] : SIM.ai[SIM.aActive]).confused = false; SIM.log.push(`${esc(N((t.dataset.unconf === 'p' ? SIM.player[SIM.pActive] : SIM.ai[SIM.aActive]).st.species))} n'est plus confus.`); }
      else if (t.dataset.play !== undefined) { if (SIM.pChoice) playTurn(); }
      else if (t.dataset.chain !== undefined) { const v = (document.getElementById('chainTr') || {}).value || ''; const i = R.TR.findIndex(x => x.name === v.trim()); if (i < 0 || !chainSim(i)) { R.toast && R.toast('Dresseur introuvable'); return; } saveSim(); R.route(); return; }
      else if (t.dataset.undo !== undefined) { const h = SIM.hist.pop(); if (h) { const keep = SIM.hist, tr0 = SIM.trainer; SIM = JSON.parse(h); SIM.hist = keep; SIM.pChoice = null; SIM.aChoice = null; if (SIM.trainer !== tr0) { saveSim(); R.route(); return; } } }
      else return;
      saveSim(); draw();
    });
    body.addEventListener('change', e => {
      const t = e.target;
      if (t.name === 'roll') SIM.roll = t.value;
      else if (t.dataset.crit) SIM[t.dataset.crit] = t.checked;
      else return;
      saveSim(); draw();
    });
  }

  window.RNBSimu = { render };
})();

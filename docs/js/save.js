/* Lecteur de sauvegarde Run & Bun (.sav, base Pokémon Émeraude).
 * Lecture seule, 100 % locale. Structure Gen 3 standard + champs propres à Run & Bun :
 *  - IV décalés d'un bit dans leur mot (bits 1-30 au lieu de 0-29)
 *  - nature forcée (bits 16-20 du 3e mot du bloc Croissance), 25+ = nature issue du PID
 *  - slot de talent (bits 29-30 du 3e mot du bloc Divers)
 *  - numéros d'espèces / capacités / objets propres à la ROM (tables RNB_SAVE)
 * Tables d'index reprises de unclest/rnbsavefile via SynchEleven/rnb-calc-ultimate (MIT).
 */
(function () {
  const T = window.RNB_SAVE;
  const SECTOR = 4096, DATA = 3968, SIG = 0x08012025;
  const ORDER = [[0,1,2,3],[0,1,3,2],[0,2,1,3],[0,3,1,2],[0,2,3,1],[0,3,2,1],[1,0,2,3],[1,0,3,2],[2,0,1,3],[3,0,1,2],[2,0,3,1],[3,0,2,1],[1,2,0,3],[1,3,0,2],[2,1,0,3],[3,1,0,2],[2,3,0,1],[3,2,0,1],[1,2,3,0],[1,3,2,0],[2,1,3,0],[3,1,2,0],[2,3,1,0],[3,2,1,0]];
  const HP_TYPES = ['Fighting','Flying','Poison','Ground','Rock','Bug','Ghost','Steel','Fire','Water','Grass','Electric','Psychic','Ice','Dragon','Dark'];

  const u8 = (b, o) => b[o];
  const u16 = (b, o) => b[o] | (b[o + 1] << 8);
  const u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;

  // Table de caractères Gen 3 (version occidentale, partielle mais suffisante pour les surnoms)
  function decodeText(b, o, len) {
    let s = '';
    for (let i = 0; i < len; i++) {
      const c = b[o + i];
      if (c === 0xFF) break;
      if (c === 0x00) s += ' ';
      else if (c >= 0xBB && c <= 0xD4) s += String.fromCharCode(65 + c - 0xBB);
      else if (c >= 0xD5 && c <= 0xEE) s += String.fromCharCode(97 + c - 0xD5);
      else if (c >= 0xA1 && c <= 0xAA) s += String.fromCharCode(48 + c - 0xA1);
      else s += ({0xAB:'!',0xAC:'?',0xAD:'.',0xAE:'-',0xB0:'…',0xB1:'“',0xB2:'”',0xB3:'‘',0xB4:'’',0xB5:'♂',0xB6:'♀',0xB8:',',0xBA:'/'})[c] || '';
    }
    return s.trim();
  }

  function expForLevel(curve, n) {
    switch (curve) {
      case 1: // erratic
        if (n <= 50) return Math.floor(((100 - n) * n ** 3) / 50);
        if (n <= 68) return Math.floor(((150 - n) * n ** 3) / 100);
        if (n <= 98) return Math.floor(Math.floor((1911 - 10 * n) / 3) * n ** 3 / 500);
        return Math.floor((160 - n) * n ** 3 / 100);
      case 2: // fluctuating
        if (n < 15) return Math.floor((Math.floor((n + 1) / 3) + 24) * n ** 3 / 50);
        if (n <= 36) return Math.floor((n + 14) * n ** 3 / 50);
        return Math.floor((Math.floor(n / 2) + 32) * n ** 3 / 50);
      case 3: return Math.floor(6 * n ** 3 / 5) - 15 * n ** 2 + 100 * n - 140; // medium slow
      case 4: return Math.floor(4 * n ** 3 / 5); // fast
      case 5: return Math.floor(5 * n ** 3 / 4); // slow
      default: return n ** 3; // medium fast
    }
  }
  function levelFromExp(exp, species) {
    const curve = T.curve[species - 1] || 0;
    let lv = 1;
    while (lv < 100 && exp >= expForLevel(curve, lv + 1)) lv++;
    return lv;
  }

  /** Décode les 80 octets d'un Pokémon. Renvoie null si l'emplacement est vide/corrompu. */
  let STRICT = true;
  function readBoxMon(b, o) {
    const pid = u32(b, o), otid = u32(b, o + 4);
    if (!pid && !otid) return null;
    const key = (pid ^ otid) >>> 0;
    const ord = ORDER[pid % 24];
    const sub = [];
    for (let s = 0; s < 4; s++) {
      const base = o + 32 + ord[s] * 12;
      sub[s] = [0, 1, 2].map(i => (u32(b, base + i * 4) ^ key) >>> 0);
    }
    // Checksum : somme des mots de 16 bits des données déchiffrées (élimine les emplacements corrompus)
    let sum = 0;
    for (const blk of sub) for (const w of blk) sum = (sum + (w & 0xFFFF) + (w >>> 16)) & 0xFFFF;
    if (STRICT && sum !== u16(b, o + 28)) return null;
    const [g, a, e, m] = sub; // Croissance, Attaques, EV, Divers
    const species = g[0] & 0xFFFF;
    if (!species || species > T.mons.length) return null;
    // Run & Bun réutilise le bit 30 du mot des IV (l'« œuf » du jeu de base) : on se fie à l'en-tête,
    // octet 19 : bit 0 = mauvais œuf, bit 2 = œuf.
    if (b[o + 19] & 1) return null;
    const flagsEgg = (b[o + 19] >>> 2) & 1;
    const mon = {
      pid, otid, speciesId: species,
      heldItem: g[0] >>> 16,
      exp: g[1],
      friendship: (g[2] >>> 8) & 0xFF,
      hiddenNature: (g[2] >>> 16) & 0x1F,
      moveIds: [a[0] & 0xFFFF, a[0] >>> 16, a[1] & 0xFFFF, a[1] >>> 16],
      evs: { hp: e[0] & 0xFF, atk: (e[0] >>> 8) & 0xFF, def: (e[0] >>> 16) & 0xFF, spe: e[0] >>> 24, spa: e[1] & 0xFF, spd: (e[1] >>> 8) & 0xFF },
      // Run & Bun décale les IV d'un bit (bit 0 réservé) : PV bits 1-5, Atq 6-10, Déf 11-15, Vit 16-20, AtqS 21-25, DéfS 26-30.
      // Vérifié contre les stats calculées par le jeu (octets 88-99 de l'équipe).
      ivs: (iw => ({ hp: iw & 0x1F, atk: (iw >>> 5) & 0x1F, def: (iw >>> 10) & 0x1F, spe: (iw >>> 15) & 0x1F, spa: (iw >>> 20) & 0x1F, spd: (iw >>> 25) & 0x1F }))(m[1] >>> 1),
      isEgg: !!flagsEgg,
      abilitySlot: (m[2] >>> 29) & 3,
      metLevel: (m[0] >>> 16) & 0x7F,
      nickname: decodeText(b, o + 8, 10),
    };
    return mon;
  }

  function toSet(raw, where) {
    const name = T.mons[raw.speciesId - 1];
    const abiRow = T.abi[raw.speciesId + 1] || ['None', 'None', 'None'];
    let ability = abiRow[raw.abilitySlot] || 'None';
    if (ability === 'None') ability = abiRow[0];
    const nature = raw.hiddenNature < 25 ? T.natures[raw.hiddenNature] : T.natures[raw.pid % 25];
    const iv = raw.ivs;
    const hpType = HP_TYPES[Math.floor(((iv.hp & 1) + 2 * (iv.atk & 1) + 4 * (iv.def & 1) + 8 * (iv.spe & 1) + 16 * (iv.spa & 1) + 32 * (iv.spd & 1)) * 15 / 63)];
    const moves = raw.moveIds.filter(x => x).map(id => {
      const mv = T.moves[id] || '';
      return mv === 'Hidden Power' ? 'Hidden Power ' + hpType : mv;
    }).filter(Boolean);
    return {
      uid: (raw.pid >>> 0).toString(16) + '-' + (raw.otid >>> 0).toString(16),
      species: name, nickname: raw.nickname, level: raw.level,
      nature, ability, item: raw.heldItem ? (T.items[raw.heldItem] || '') : '',
      ivs: raw.ivs, evs: raw.evs, moves, where,
      curHP: raw.curHP, maxHP: raw.maxHP, status: raw.status || '', stats: raw.stats || null,
    };
  }

  function statusFromBits(s) {
    if (!s) return '';
    if (s & 0x7) return 'slp';
    if (s & 0x80) return 'tox';
    if (s & 0x8) return 'psn';
    if (s & 0x10) return 'brn';
    if (s & 0x20) return 'frz';
    if (s & 0x40) return 'par';
    return '';
  }

  /** Point d'entrée : ArrayBuffer -> { party:[], boxes:[[...]], meta } */
  function parseSave(buffer) {
    STRICT = true;
    let r = parseSaveInner(buffer);
    if (!r.party.length && r.meta.teamSize > 0) { STRICT = false; r = parseSaveInner(buffer); r.meta.noChecksum = true; STRICT = true; }
    return r;
  }
  function parseSaveInner(buffer) {
    let b = new Uint8Array(buffer);
    if (b.length < 0x20000) throw new Error('Fichier trop petit (' + b.length + ' octets) : ce n\'est pas une sauvegarde GBA 128 Ko.');
    // Choix du bloc de sauvegarde le plus récent (A ou B)
    const slots = [0, 14 * SECTOR].map(start => {
      const map = {}; let idx = -1, valid = 0;
      for (let i = 0; i < 14; i++) {
        const off = start + i * SECTOR;
        if (u32(b, off + 0xFF8) !== SIG) continue;
        map[u16(b, off + 0xFF4)] = off;
        idx = Math.max(idx, u32(b, off + 0xFFC));
        valid++;
      }
      return { map, idx, valid };
    });
    const ok = slots.filter(s => s.valid >= 14);
    if (!ok.length) throw new Error('Signature de sauvegarde introuvable. Le fichier est-il bien une sauvegarde Run & Bun (.sav) ?');
    const S = ok.sort((x, y) => y.idx - x.idx)[0];

    // Équipe : section 1, taille à 0x234, Pokémon (100 octets) à partir de 0x238
    const t = S.map[1];
    const teamSize = Math.min(6, u32(b, t + 0x234));
    const party = [];
    for (let i = 0; i < teamSize; i++) {
      const o = t + 0x238 + i * 100;
      const raw = readBoxMon(b, o);
      if (!raw || raw.isEgg) continue;
      raw.status = statusFromBits(u32(b, o + 80));
      raw.level = u8(b, o + 84);
      raw.curHP = u16(b, o + 86);
      raw.maxHP = u16(b, o + 88);
      raw.stats = { hp: raw.maxHP, atk: u16(b, o + 90), def: u16(b, o + 92), spe: u16(b, o + 94), spa: u16(b, o + 96), spd: u16(b, o + 98) }; // stats calculées par le jeu
      party.push(toSet(raw, 'Équipe'));
    }

    // PC : sections 5 à 13 concaténées
    const pc = new Uint8Array(9 * DATA);
    for (let id = 5; id <= 13; id++) {
      const off = S.map[id];
      if (off === undefined) continue;
      pc.set(b.subarray(off, off + DATA), (id - 5) * DATA);
    }
    const boxes = [];
    for (let bx = 0; bx < 14; bx++) {
      const list = [];
      for (let sl = 0; sl < 30; sl++) {
        const o = 4 + (bx * 30 + sl) * 80;
        const raw = readBoxMon(pc, o);
        if (!raw || raw.isEgg) continue;
        raw.level = levelFromExp(raw.exp, raw.speciesId);
        list.push(toSet(raw, 'Boîte ' + (bx + 1)));
      }
      boxes.push(list);
    }
    return { party, boxes, meta: { saveIndex: S.idx, currentBox: u32(pc, 0) + 1, teamSize } };
  }

  window.RNBSave = { parseSave };
})();

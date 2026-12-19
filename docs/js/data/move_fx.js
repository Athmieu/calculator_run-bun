/* Effets de stats des attaques offensives (le moteur de dégâts ne les connaît pas).
 * foe = changement sur la cible, self = sur le lanceur, c = chance en % (100 = garanti).
 * Valeurs gen. 8, corrigées avec « Move Changes » de Run & Bun 1.07 (colonne Effect Chance) :
 * Rock Smash 50 % > 100 %, Charge Beam 70 % > 100 %.
 * Les attaques de statut (Danse Lames, Rugissement…) sont gérées par le simulateur, pas ici.
 */
window.RNB_MOVE_FX = {
  // --- baisses sur la cible, garanties ---
  'Rock Smash': { foe: { def: -1 }, c: 100 }, // Run & Bun : 100 %
  'Icy Wind': { foe: { spe: -1 }, c: 100 }, 'Electroweb': { foe: { spe: -1 }, c: 100 }, 'Rock Tomb': { foe: { spe: -1 }, c: 100 },
  'Mud Shot': { foe: { spe: -1 }, c: 100 }, 'Low Sweep': { foe: { spe: -1 }, c: 100 }, 'Bulldoze': { foe: { spe: -1 }, c: 100 },
  'Glaciate': { foe: { spe: -1 }, c: 100 }, 'Drum Beating': { foe: { spe: -1 }, c: 100 },
  'Snarl': { foe: { spa: -1 }, c: 100 }, 'Struggle Bug': { foe: { spa: -1 }, c: 100 }, 'Mystical Fire': { foe: { spa: -1 }, c: 100 },
  'Skitter Smack': { foe: { spa: -1 }, c: 100 }, 'Spirit Break': { foe: { spa: -1 }, c: 100 },
  'Trop Kick': { foe: { atk: -1 }, c: 100 }, 'Lunge': { foe: { atk: -1 }, c: 100 }, 'Breaking Swipe': { foe: { atk: -1 }, c: 100 },
  'Acid Spray': { foe: { spd: -2 }, c: 100 }, 'Fire Lash': { foe: { def: -1 }, c: 100 }, 'Thunderous Kick': { foe: { def: -1 }, c: 100 },
  'Grav Apple': { foe: { def: -1 }, c: 100 }, 'Apple Acid': { foe: { spd: -1 }, c: 100 },
  // --- baisses sur la cible, aléatoires ---
  'Crush Claw': { foe: { def: -1 }, c: 50 }, 'Razor Shell': { foe: { def: -1 }, c: 50 },
  'Iron Tail': { foe: { def: -1 }, c: 30 }, 'Crunch': { foe: { def: -1 }, c: 20 }, 'Liquidation': { foe: { def: -1 }, c: 20 },
  'Shadow Bone': { foe: { def: -1 }, c: 20 }, 'Triple Arrows': { foe: { def: -1 }, c: 50 },
  'Shadow Ball': { foe: { spd: -1 }, c: 20 }, 'Psychic': { foe: { spd: -1 }, c: 10 }, 'Bug Buzz': { foe: { spd: -1 }, c: 10 },
  'Energy Ball': { foe: { spd: -1 }, c: 10 }, 'Flash Cannon': { foe: { spd: -1 }, c: 10 }, 'Earth Power': { foe: { spd: -1 }, c: 10 },
  'Focus Blast': { foe: { spd: -1 }, c: 10 }, 'Acid': { foe: { spd: -1 }, c: 10 }, 'Luster Purge': { foe: { spd: -1 }, c: 50 },
  'Seed Flare': { foe: { spd: -2 }, c: 40 }, 'Lumina Crash': { foe: { spd: -2 }, c: 100 },
  'Play Rough': { foe: { atk: -1 }, c: 10 }, 'Aurora Beam': { foe: { atk: -1 }, c: 10 },
  'Moonblast': { foe: { spa: -1 }, c: 30 }, 'Mist Ball': { foe: { spa: -1 }, c: 50 },
  'Bubble': { foe: { spe: -1 }, c: 10 }, 'Bubble Beam': { foe: { spe: -1 }, c: 10 }, 'Constrict': { foe: { spe: -1 }, c: 10 },
  // --- hausses sur le lanceur ---
  'Power-Up Punch': { self: { atk: 1 }, c: 100 }, 'Flame Charge': { self: { spe: 1 }, c: 100 }, 'Charge Beam': { self: { spa: 1 }, c: 100 } /* Run & Bun : 100 % */,
  'Trailblaze': { self: { spe: 1 }, c: 100 }, 'Aqua Step': { self: { spe: 1 }, c: 100 }, 'Esper Wing': { self: { spe: 1 }, c: 100 },
  'Torch Song': { self: { spa: 1 }, c: 100 }, 'Rapid Spin': { self: { spe: 1 }, c: 100 },
  'Metal Claw': { self: { atk: 1 }, c: 10 }, 'Meteor Mash': { self: { atk: 1 }, c: 20 }, 'Steel Wing': { self: { def: 1 }, c: 10 },
  'Fiery Dance': { self: { spa: 1 }, c: 50 }, 'Diamond Storm': { self: { def: 2 }, c: 50 },
  'Ancient Power': { self: { atk: 1, def: 1, spa: 1, spd: 1, spe: 1 }, c: 10 }, 'Silver Wind': { self: { atk: 1, def: 1, spa: 1, spd: 1, spe: 1 }, c: 10 },
  'Ominous Wind': { self: { atk: 1, def: 1, spa: 1, spd: 1, spe: 1 }, c: 10 },
  // --- baisses sur le lanceur ---
  'Close Combat': { self: { def: -1, spd: -1 }, c: 100 }, 'Superpower': { self: { atk: -1, def: -1 }, c: 100 },
  'Overheat': { self: { spa: -2 }, c: 100 }, 'Leaf Storm': { self: { spa: -2 }, c: 100 }, 'Draco Meteor': { self: { spa: -2 }, c: 100 },
  'Fleur Cannon': { self: { spa: -2 }, c: 100 }, 'Psycho Boost': { self: { spa: -2 }, c: 100 },
  'Hammer Arm': { self: { spe: -1 }, c: 100 }, 'Ice Hammer': { self: { spe: -1 }, c: 100 },
  'V-create': { self: { def: -1, spd: -1, spe: -1 }, c: 100 }, 'Dragon Ascent': { self: { def: -1, spd: -1 }, c: 100 },
  'Headlong Rush': { self: { def: -1, spd: -1 }, c: 100 }, 'Armor Cannon': { self: { def: -1, spd: -1 }, c: 100 },
  'Clanging Scales': { self: { def: -1 }, c: 100 }, 'Spin Out': { self: { spe: -2 }, c: 100 }, 'Make It Rain': { self: { spa: -1 }, c: 100 },
};

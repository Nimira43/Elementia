// The party and everything they can do in battle.
// stat: which number powers the action (atk = weapons, mag = magic).
// range: [min, max] in tiles, counted in steps (no diagonals).

export const ACTIONS = {
  // Eleanor
  hammer: {
    name: 'Hammer',
    kind: 'attack',
    stat: 'atk',
    power: 0,
    range: [1, 1],
  },
  // Items used in battle work like actions
  herb: {
    name: 'Healing herb',
    kind: 'heal',
    item: 'herb',
    range: [0, 1],
    desc: 'Restores half of an ally’s health (or your own).',
  },
  mend: {
    name: 'Mend',
    kind: 'heal',
    element: 'Earth',
    stat: 'mag',
    power: 8,
    mp: 4,
    range: [0, 3],
    desc: 'Earth magic. Heals an ally, or Eleanor herself.',
  },
  grip: {
    name: 'Earthen Grip',
    kind: 'attack',
    element: 'Earth',
    stat: 'mag',
    power: 1,
    mp: 5,
    range: [1, 3],
    root: 1,
    desc: 'Roots burst from the ground and hold an enemy in place for a turn.',
  },

  // Kelvin
  greatHammer: {
    name: 'Hammer',
    kind: 'attack',
    stat: 'atk',
    power: 2,
    range: [1, 1],
  },
  smash: {
    name: 'Smash',
    kind: 'attack',
    stat: 'atk',
    power: 4,
    range: [1, 1],
    cooldown: 2,
    knockback: 1,
    desc: 'A huge swing that knocks the enemy back a tile. Needs two turns to recover.',
  },

  // Tves
  staff: {
    name: 'Staff',
    kind: 'attack',
    stat: 'atk',
    power: 0,
    range: [1, 1],
  },
  lash: {
    name: 'Water Lash',
    kind: 'attack',
    element: 'Water',
    stat: 'mag',
    power: 3,
    mp: 3,
    range: [1, 4],
    desc: 'Water magic. A whip of seawater that strikes from a distance.',
  },

  // Enemies
  blade: {
    name: 'Blade',
    kind: 'attack',
    stat: 'atk',
    power: 1,
    range: [1, 1],
  },
  bow: { name: 'Bow', kind: 'attack', stat: 'atk', power: 0, range: [2, 4] },
  dagger: {
    name: 'Dagger',
    kind: 'attack',
    stat: 'atk',
    power: -1,
    range: [1, 1],
  },
  bite: { name: 'Bite', kind: 'attack', stat: 'atk', power: 1, range: [1, 1] },
}

export const PARTY = {
  eleanor: {
    name: 'Eleanor',
    sprite: 'eleanor',
    role: 'Healer',
    element: 'Earth',
    maxHp: 24,
    maxMp: 16,
    atk: 5,
    mag: 8,
    def: 2,
    move: 4,
    spd: 6,
    actions: ['hammer', 'mend', 'grip'],
  },
  kelvin: {
    name: 'Kelvin',
    sprite: 'kelvin',
    role: 'Fighter',
    element: null,
    maxHp: 34,
    maxMp: 0,
    atk: 9,
    mag: 0,
    def: 5,
    move: 3,
    spd: 4,
    actions: ['greatHammer', 'smash'],
  },
  tves: {
    name: 'Tves',
    sprite: 'tves',
    role: 'Mage',
    element: 'Water',
    maxHp: 22,
    maxMp: 14,
    atk: 5,
    mag: 9,
    def: 2,
    move: 5,
    spd: 7,
    actions: ['staff', 'lash'],
  },
}

// Tves joins in Port Halcyon, during the opening (src/data/story.js)
export const STARTING_PARTY = ['eleanor', 'kelvin']

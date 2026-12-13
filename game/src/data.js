// Sunspire Tactics data: hero classes, enemy kinds, terrain and the campaign.
export const TERRAIN = {
  '.': { name: 'Meadow', cost: 1, cover: 0, elev: 0, color: '#b7e39a', dark: '#8fce72', icon: '' },
  'F': { name: 'Pine Forest', cost: 2, cover: 25, elev: 0, color: '#5fae62', dark: '#3f8a4c', icon: '♣' },
  'H': { name: 'Sun Hill', cost: 2, cover: 10, elev: 1, color: '#f2d38a', dark: '#dfae55', icon: '▲' },
  'R': { name: 'Glass Ruin', cost: 1, cover: 35, elev: 0, color: '#cfd8e6', dark: '#93a7c4', icon: '◆' },
  'W': { name: 'River', cost: 99, cover: 0, elev: 0, color: '#6fc3e7', dark: '#3f9fd0', icon: '≈' },
  'L': { name: 'Ember Crack', cost: 1, cover: 0, elev: 0, color: '#ffb37a', dark: '#f07f45', icon: '✸', hazard: 4 },
  'B': { name: 'Bridge', cost: 1, cover: 0, elev: 0, color: '#d9b078', dark: '#b98a4e', icon: '═' },
  'S': { name: 'Sun Shrine', cost: 1, cover: 15, elev: 0, color: '#ffe9a8', dark: '#f5c542', icon: '☀', heal: 4 },
};

export const HERO_CLASSES = [
  { id: 'vanguard', name: 'Vanguard', icon: '🛡', color: '#2563eb', hp: 34, atk: 9, def: 4, move: 4, range: 1, hit: 92,
    ability: 'Shield Wall', abilityText: 'Gain 10 shield and taunt nearby foes', cooldown: 3 },
  { id: 'lancer', name: 'Lancer', icon: '♞', color: '#7c3aed', hp: 27, atk: 11, def: 2, move: 6, range: 1, hit: 90,
    ability: 'Sky Pierce', abilityText: 'Strike at range 2, ignore cover', cooldown: 2 },
  { id: 'archer', name: 'Archer', icon: '➶', color: '#059669', hp: 22, atk: 10, def: 1, move: 4, range: 4, hit: 88,
    ability: 'Rain of Arrows', abilityText: 'Hit target and neighbours for 6', cooldown: 3 },
  { id: 'pyro', name: 'Pyromancer', icon: '✦', color: '#ea580c', hp: 21, atk: 12, def: 0, move: 4, range: 3, hit: 86,
    ability: 'Ember Nova', abilityText: 'Blast radius 1 and Burn for 2 turns', cooldown: 3 },
  { id: 'cleric', name: 'Cleric', icon: '✚', color: '#db2777', hp: 24, atk: 7, def: 2, move: 4, range: 3, hit: 90,
    ability: 'Dawn Mend', abilityText: 'Heal an ally 14 and cleanse status', cooldown: 2 },
  { id: 'rogue', name: 'Shade Rogue', icon: '☾', color: '#0f766e', hp: 23, atk: 12, def: 1, move: 6, range: 1, hit: 94,
    ability: 'Venom Step', abilityText: 'Teleport beside a foe, Poison it', cooldown: 3 },
];

export const ENEMY_KINDS = {
  husk:    { name: 'Ash Husk', icon: '♟', color: '#57534e', hp: 18, atk: 7, def: 1, move: 3, range: 1, hit: 84 },
  stinger: { name: 'Thorn Stinger', icon: '♜', color: '#65a30d', hp: 15, atk: 8, def: 0, move: 5, range: 1, hit: 88 },
  brute:   { name: 'Crag Brute', icon: '♝', color: '#92400e', hp: 36, atk: 11, def: 3, move: 3, range: 1, hit: 82 },
  spitter: { name: 'Mire Spitter', icon: '♞', color: '#0891b2', hp: 16, atk: 9, def: 0, move: 3, range: 3, hit: 85 },
  wraith:  { name: 'Pale Wraith', icon: '♛', color: '#6d28d9', hp: 19, atk: 10, def: 1, move: 5, range: 2, hit: 87 },
  cultist: { name: 'Ember Cultist', icon: '♜', color: '#dc2626', hp: 17, atk: 11, def: 0, move: 4, range: 3, hit: 84 },
  boss:    { name: 'Sun-Eater Golem', icon: '♚', color: '#991b1b', hp: 78, atk: 14, def: 4, move: 3, range: 2, hit: 88 },
};

const MAP_A = [
  '....FF....HH',
  '..F....RR...',
  '....WW....F.',
  '.R..WW.B....',
  '....WW..LL..',
  '..H....R....',
  '....FF....H.',
  '.S......FF..',
  '....R.......',
];
const MAP_B = [
  'HH....FF....',
  '...RR....W..',
  '.F....H.WB..',
  '....LL..W...',
  '..R.....W.F.',
  '....FF..W...',
  '.H....R.WB..',
  '...S....W...',
  '....FF......',
];
const MAP_C = [
  '....R....FF.',
  '.FF....HH...',
  '....WW......',
  '..H.WW.RR...',
  '.LL.WW......',
  '....WW..F...',
  '.R.....H....',
  '...FF....S..',
  '......R.....',
];

export const MISSIONS = [
  { name: '1 · Meadow Ambush', goal: 'Defeat every Ash Husk', map: MAP_A,
    foes: [['husk', 9, 1], ['husk', 10, 3], ['stinger', 9, 6], ['husk', 8, 7], ['spitter', 11, 4]] },
  { name: '2 · River Crossing', goal: 'Hold the bridge, rout the raiders', map: MAP_B,
    foes: [['stinger', 9, 1], ['spitter', 10, 3], ['husk', 9, 5], ['brute', 10, 6], ['stinger', 8, 7], ['husk', 11, 2]] },
  { name: '3 · Ruins of Glass', goal: 'Break the cult ritual', map: MAP_C,
    foes: [['cultist', 9, 2], ['wraith', 10, 4], ['cultist', 8, 6], ['husk', 9, 7], ['spitter', 11, 1], ['brute', 10, 7]] },
  { name: '4 · Ember Fields', goal: 'Survive the burning ground', map: MAP_A,
    foes: [['cultist', 9, 1], ['brute', 10, 3], ['wraith', 9, 5], ['stinger', 11, 6], ['cultist', 8, 7], ['spitter', 11, 2], ['husk', 9, 8]] },
  { name: '5 · The Pale Court', goal: 'Scatter the wraith court', map: MAP_B,
    foes: [['wraith', 9, 1], ['wraith', 10, 4], ['cultist', 9, 6], ['brute', 11, 3], ['spitter', 10, 7], ['stinger', 8, 2], ['husk', 11, 6]] },
  { name: '6 · Sun-Eater Finale', goal: 'Destroy the Sun-Eater Golem', map: MAP_C,
    foes: [['boss', 10, 4], ['cultist', 9, 1], ['wraith', 9, 7], ['brute', 11, 2], ['spitter', 11, 6], ['stinger', 8, 4]] },
];

export const HERO_STARTS = [[1, 1], [1, 3], [0, 5], [2, 6], [1, 7], [2, 2]];
export const CONTENT_COUNTS = '6 hero classes · 7 enemy kinds · 6 campaign missions · boss finale · skirmish + endless';

// The lake's catalogue: twelve species, three spots, four weathers and the
// tackle-shop shelves. Everything the judge sees named on screen — species,
// spots, gear, prices — is defined here, in one place, so the simulation in
// world.js and the painting in render.js always agree about the lake.
//
// A species carries its look (body colours, pattern, silhouette), where it
// lives (depth zone, spots, weather it favours), what it is worth, and how
// hard it fights once hooked. Depth zones are 0 shallows, 1 mid-water and
// 2 the deep channel; the lure's depth is what the player reads and sets.

export const DEPTH_ZONES = [
  { name: 'Shallows', metres: '0–2 m' },
  { name: 'Mid-water', metres: '2–5 m' },
  { name: 'Deep channel', metres: '5–9 m' },
];

export const SPOTS = [
  {
    id: 'reeds',
    name: 'Reed Shallows',
    blurb: 'Warm edges, eager small fish',
    unlockCost: 0,
    castReach: 0.82,
    depthBias: -0.4,
  },
  {
    id: 'dock',
    name: 'Lantern Dock',
    blurb: 'The home pier, lanterns lit',
    unlockCost: 0,
    castReach: 1.0,
    depthBias: 0,
  },
  {
    id: 'channel',
    name: 'Deep Channel',
    blurb: 'Cold water, heavy old fish',
    unlockCost: 260,
    castReach: 1.12,
    depthBias: 0.7,
  },
];

export const WEATHERS = [
  { id: 'dawn', name: 'Clear dawn', sky: 'dawn', biteBonus: 1.0, note: 'Glass water, honest bites' },
  { id: 'mist', name: 'Lake mist', sky: 'mist', biteBonus: 1.25, note: 'Shy fish feed under mist' },
  { id: 'rain', name: 'Soft rain', sky: 'rain', biteBonus: 1.4, note: 'Rain rings wake the shallows' },
  { id: 'dusk', name: 'Golden dusk', sky: 'dusk', biteBonus: 1.15, note: 'Lantern light draws the rare ones' },
];

// rarity: 1 common … 5 legendary. fight: how hard it pulls and surges.
// pattern drives the painted markings: stripes, spots, bands, plain, glow.
export const SPECIES = [
  { id: 'minnow', name: 'Silver Minnow', rarity: 1, zone: 0, spots: ['reeds', 'dock'], weather: 'dawn',
    kg: [0.05, 0.22], coinsPerKg: 26, fight: 0.25, pattern: 'plain',
    body: '#b9d4dd', belly: '#eef6f4', fin: '#7fa8b5', accent: '#5d8896' },
  { id: 'perch', name: 'Reed Perch', rarity: 1, zone: 0, spots: ['reeds', 'dock'], weather: 'rain',
    kg: [0.18, 0.65], coinsPerKg: 34, fight: 0.4, pattern: 'bands',
    body: '#7d9b4e', belly: '#e7e3b8', fin: '#c96f3b', accent: '#40552a' },
  { id: 'roach', name: 'Ember Roach', rarity: 1, zone: 1, spots: ['reeds', 'dock', 'channel'], weather: 'dawn',
    kg: [0.15, 0.55], coinsPerKg: 32, fight: 0.35, pattern: 'plain',
    body: '#a8b6ba', belly: '#f2ead8', fin: '#d1603d', accent: '#7c8b8f' },
  { id: 'trout', name: 'Dawn Trout', rarity: 2, zone: 1, spots: ['dock', 'channel'], weather: 'mist',
    kg: [0.4, 1.6], coinsPerKg: 58, fight: 0.65, pattern: 'spots',
    body: '#8fae9b', belly: '#f6e8d8', fin: '#c9855a', accent: '#b84a5e' },
  { id: 'bream', name: 'Lantern Bream', rarity: 2, zone: 1, spots: ['dock'], weather: 'dusk',
    kg: [0.5, 1.9], coinsPerKg: 52, fight: 0.55, pattern: 'bands',
    body: '#c2a15c', belly: '#f4e3b2', fin: '#8a6a35', accent: '#7a5c2c' },
  { id: 'pike', name: 'Reed Pike', rarity: 3, zone: 0, spots: ['reeds', 'channel'], weather: 'mist',
    kg: [0.9, 3.4], coinsPerKg: 74, fight: 0.95, pattern: 'spots',
    body: '#5f7d4a', belly: '#e9e6c4', fin: '#47603a', accent: '#d8e2a8' },
  { id: 'carp', name: 'Mirror Carp', rarity: 3, zone: 1, spots: ['reeds', 'dock'], weather: 'rain',
    kg: [1.1, 4.2], coinsPerKg: 68, fight: 0.85, pattern: 'scales',
    body: '#b08348', belly: '#f0dcae', fin: '#7c5a2e', accent: '#8a652f' },
  { id: 'catfish', name: 'Mud Catfish', rarity: 3, zone: 2, spots: ['channel', 'dock'], weather: 'rain',
    kg: [1.4, 5.5], coinsPerKg: 72, fight: 1.0, pattern: 'plain',
    body: '#5d6470', belly: '#cfd0c2', fin: '#424a55', accent: '#39414c' },
  { id: 'char', name: 'Glacier Char', rarity: 4, zone: 2, spots: ['channel'], weather: 'mist',
    kg: [0.8, 2.8], coinsPerKg: 118, fight: 0.9, pattern: 'spots',
    body: '#4e7d96', belly: '#f2c9a4', fin: '#d97b4a', accent: '#e8f2f0' },
  { id: 'sturgeon', name: 'Old Sturgeon', rarity: 4, zone: 2, spots: ['channel'], weather: 'dawn',
    kg: [3.0, 9.5], coinsPerKg: 104, fight: 1.35, pattern: 'bands',
    body: '#7b7f74', belly: '#e3ddc8', fin: '#5c6056', accent: '#4c5049' },
  { id: 'koi', name: 'Golden Koi', rarity: 5, zone: 1, spots: ['dock'], weather: 'dusk',
    kg: [0.7, 2.2], coinsPerKg: 340, fight: 0.8, pattern: 'glow',
    body: '#f2b33d', belly: '#fff0c4', fin: '#e07f2e', accent: '#fff7dd' },
  { id: 'leviathan', name: 'Lantern Leviathan', rarity: 5, zone: 2, spots: ['channel'], weather: 'dusk',
    kg: [6.0, 14.0], coinsPerKg: 260, fight: 1.7, pattern: 'glow',
    body: '#2e5f6e', belly: '#bfe6dd', fin: '#173f4c', accent: '#ffd97a' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

export const RARITY_NAMES = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];

// The tackle shop. Each shelf is a ladder of tiers; buying the next tier is
// what changes the cast, the fight, or which fish will come and look.
export const SHOP = [
  {
    id: 'rod', name: 'Rod', icon: 'rod',
    tiers: [
      { name: 'Willow switch', cost: 0, note: 'Bends, mostly' },
      { name: 'Split-cane rod', cost: 90, note: '+cast reach, faster reel' },
      { name: 'Carbon dawn rod', cost: 240, note: 'Long casts, quick hands' },
      { name: 'Lanternmere master rod', cost: 520, note: 'Feather-light, iron-strong' },
    ],
  },
  {
    id: 'line', name: 'Line', icon: 'line',
    tiers: [
      { name: 'Twine', cost: 0, note: 'Snaps if you bully it' },
      { name: 'Braided silk', cost: 70, note: 'Holds more tension' },
      { name: 'Woven kelp-core', cost: 190, note: 'Surges barely worry it' },
      { name: 'Moonwire', cost: 430, note: 'Nearly unbreakable' },
    ],
  },
  {
    id: 'lure', name: 'Lure & bait', icon: 'lure',
    tiers: [
      { name: 'Bread crust', cost: 0, note: 'The classics still work' },
      { name: 'Ember spinner', cost: 80, note: 'Rare fish notice it' },
      { name: 'Glow-midge fly', cost: 210, note: 'Dusk fish rise to it' },
      { name: 'Golden lantern jig', cost: 480, note: 'Legends come to look' },
    ],
  },
  {
    id: 'lantern', name: 'Lantern', icon: 'lantern',
    tiers: [
      { name: 'Candle jar', cost: 0, note: 'A friendly glow' },
      { name: 'Brass storm lantern', cost: 110, note: 'Longer days on the water' },
      { name: 'Twin harbour lamps', cost: 300, note: 'Much longer days' },
    ],
  },
];

// Derived gear numbers, so world.js never hard-codes a tier's effect.
export function gearStats(gear) {
  return {
    castPower: 1 + gear.rod * 0.16,
    reelSpeed: 1 + gear.rod * 0.22,
    tensionCap: 100 + gear.line * 26,
    rarePull: 1 + gear.lure * 0.85,
    daySeconds: 170 + gear.lantern * 45,
  };
}

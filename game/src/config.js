// Golden Hour at Gull Pond — configuration: field, species, shop and tuning.
// All names, species and prices are invented for this game.
export const CANVAS = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const DAY_LENGTH = 150; // seconds of real play in one fishing day
export const DAY_START_HOUR = 6;
export const DAY_END_HOUR = 18;

// Waterline and dock geometry (canvas coordinates).
export const WATER_Y = 430;
export const DOCK = { x0: 60, x1: 330, y: 408, plank: 34 };
export const ANGLER = { speed: 170, minX: 90, maxX: 300 };
export const ROD_TIP_OFFSET = { x: 46, y: -72 };

// Casting.
export const CAST = { minX: 420, maxX: 1210, flightTime: 0.55, maxRange: 900 };
export const BITE_WINDOW = 1.25; // seconds to strike after the bobber plunges
export const NIBBLE_TIME = 2.2; // seconds a curious fish nibbles before biting

// Reeling / tension. Tension 0..1; 1 snaps the line.
export const FIGHT = {
  reelSpeed: 170, // px/s the fish is pulled closer while reeling
  fishPull: 60, // px/s the fish swims away on its own
  surgePull: 90, // px/s extra during a surge
  tensionReel: 0.35, // tension/s while reeling
  tensionSurge: 0.45, // tension/s while the fish surges
  tensionRelief: 1.1, // tension/s recovered while neither reeling nor surging
  escapeDistance: 1100, // fish escapes past this distance
  catchDistance: 26, // fish is landed inside this distance
};

// Fish species. depth: 0 = near surface, 1 = deep. valuePerKg in coins.
export const SPECIES = [
  {
    id: 'sunny-perch', name: 'Sunny Perch', colour: '#e8a13a', belly: '#f7d774',
    minW: 0.2, maxW: 0.6, valuePerKg: 6, depth: 0.25, speed: 46, strength: 0.7,
    pattern: 'stripes', rarity: 'common',
  },
  {
    id: 'gull-bluegill', name: 'Gull Bluegill', colour: '#5b8fd6', belly: '#cfe3f5',
    minW: 0.15, maxW: 0.45, valuePerKg: 7, depth: 0.45, speed: 58, strength: 0.8,
    pattern: 'spot', rarity: 'common',
  },
  {
    id: 'copper-carp', name: 'Copper Carp', colour: '#c96a2e', belly: '#e8b06a',
    minW: 0.8, maxW: 2.4, valuePerKg: 9, depth: 0.7, speed: 34, strength: 1.2,
    pattern: 'scales', rarity: 'uncommon',
  },
  {
    id: 'moonfin-trout', name: 'Moonfin Trout', colour: '#7fb069', belly: '#e6f2d8',
    minW: 0.5, maxW: 1.6, valuePerKg: 16, depth: 0.55, speed: 74, strength: 1.5,
    pattern: 'spots', rarity: 'uncommon',
  },
  {
    id: 'old-whiskers', name: 'Old Whiskers', colour: '#5a4a63', belly: '#b9aec4',
    minW: 3.0, maxW: 6.5, valuePerKg: 22, depth: 0.9, speed: 26, strength: 2.2,
    pattern: 'whiskers', rarity: 'legendary',
  },
];

// Bait: how much each species likes it (multiplier on bite interest).
export const BAITS = [
  { id: 'crumbs', name: 'Bread Crumbs', price: 0, desc: 'Free. Perch and bluegill love it.', likes: { 'sunny-perch': 1.6, 'gull-bluegill': 1.6, 'copper-carp': 0.7, 'moonfin-trout': 0.4, 'old-whiskers': 0.2 } },
  { id: 'worm', name: 'Wiggly Worm', price: 5, desc: 'Bigger fish come looking.', likes: { 'sunny-perch': 1.0, 'gull-bluegill': 1.0, 'copper-carp': 1.5, 'moonfin-trout': 1.2, 'old-whiskers': 0.6 } },
  { id: 'spinner', name: 'Shiny Spinner', price: 12, desc: 'Flashes deep. Trout and legends notice.', likes: { 'sunny-perch': 0.5, 'gull-bluegill': 0.5, 'copper-carp': 0.9, 'moonfin-trout': 1.8, 'old-whiskers': 1.6 } },
];

// One-off gear upgrades.
export const GEAR = [
  { id: 'sturdy-rod', name: 'Sturdy Rod', price: 25, desc: 'Tension builds 30% slower while reeling.' },
  { id: 'braided-line', name: 'Braided Line', price: 15, desc: 'Line holds 25% more tension before snapping.' },
];

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_DAYEND = 'dayend';

export const PHASE_IDLE = 'idle';
export const PHASE_CASTING = 'casting';
export const PHASE_WAITING = 'waiting';
export const PHASE_BITE = 'bite';
export const PHASE_FIGHT = 'fight';

// Original pixel-art sprites as matrices of palette indices.
// Characters: '0'-'f' = palette index, '.' = transparent, and three livery slots:
// 'p' primary, 's' secondary, 'l' lights (resolved per livery when baked).
// Sprites with `mirror: true` list only the left half; the right half is mirrored.
import { PAL } from './palette.mjs';

// ---------------------------------------------------------------- cars (rear view)

const OPEN_WHEEL = {
  mirror: true,
  rows: [
    '..00000000000000000000',
    '..0ppppppppppppppppppp',
    '..0ppppppppppppppppppp',
    '..0sssssssssssssssssss',
    '..00000000000000000000',
    '..0p0...............00',
    '..0p0...............00',
    '..000............000pp',
    '.0000000....0000pppppp',
    '055555550...0ppppppppp',
    '056666650...0pppppppss',
    '055555550...0pppppppss',
    '056666650...0pppppppss',
    '0aaaaaaa00000pppppppss',
    '055555550...0000000000',
    '056666650...0606060600',
    '055555550...06060600ll',
    '056666650...06060600ll',
    '055555550...0000000000',
    '056666650.............',
    '055555550.............',
    '056666650.............',
    '005555500.............',
    '.0000000..............',
  ],
};

const PROTOTYPE = {
  mirror: true,
  rows: [
    '..0000000000000000000000',
    '..0ppppppppppppppppppppp',
    '..0sssssssssssssssssssss',
    '..0000000000000000000000',
    '..00...................0',
    '..00..........0000000000',
    '..00........007222222220',
    '..00......00pppppppppp00',
    '..0pppppppppppppppppppp0',
    '..0ppppppppppppppppppppp',
    '..0sssssssssssssssssssss',
    '..0ppppppppppppppppppppp',
    '..0000000000000000000000',
    '..00lllllllllllllll07777',
    '..0000000000000000000000',
    '..0ppppppppppppppppppppp',
    '..0ppppppppppppppppppppp',
    '..0000000000000000000000',
    '...055555555006060606060',
    '...056666665006060606060',
    '...055555555000000000000',
    '....00000000............',
  ],
};

const GT = {
  mirror: true,
  rows: [
    '....0000000000000000000',
    '....0ppppppppppppppppps',
    '....0000000000000000000',
    '....0........0.........',
    '....0....00000000000000',
    '.........02220222222222',
    '........072220222222222',
    '.......0272220222222222',
    '......0pppppp0ppppppppp',
    '...0ppppppppppppppppppp',
    '..0pppppppppppppppppppp',
    '..0ssssssssssssssssssss',
    '..0000000pppppppppppppp',
    '..00ll440pppppppppppppp',
    '..0000000pppppppp077777',
    '..0ppppppppppppppp07777',
    '..0pppppppppppppppppppp',
    '..000000000000000000000',
    '..055555550060606060606',
    '..056666650060606060606',
    '..055555550000000000707',
    '...0000000.............',
  ],
};

const TOURING = {
  mirror: true,
  rows: [
    '........00000000000000',
    '.......0pppppppppppppp',
    '......0222222222222222',
    '......0722222222222222',
    '.....02722222222222222',
    '.....02272222222222222',
    '....022222222222222222',
    '...0000000000000000000',
    '..0sssssssssssssssssss',
    '..00000000000000000000',
    '.0pppppppppppppppppppp',
    '.0pppppppppppppppppppp',
    '.0000000pppppppppppppp',
    '.00ll440pppppppppppppp',
    '.0000000pppppppppppppp',
    '.0ssssssssssssssssssss',
    '.0ppppppppppppp0777777',
    '.0ppppppppppppp0777777',
    '.000000000000000000000',
    '.066666666666666666666',
    '.000000000000000000000',
    '..055555550...........',
    '..056666650...........',
    '..055555550...........',
    '...0000000............',
  ],
};

const RALLY = {
  mirror: true,
  rows: [
    '..0000000000000000000',
    '..0pppppppppppppppppp',
    '..0ssssssssssssssssss',
    '..0000000000000000000',
    '..0.......0.........0',
    '......000000000000000',
    '.....02222022222222pp',
    '....027222022222222pp',
    '....022722022222222pp',
    '...0ppppppppppppppppp',
    '..0pppppppppppppppppp',
    '..0ssssssssssssssssss',
    '..0000000pppppppppppp',
    '..00aall0pppppppppppp',
    '..0000000ppppp0777777',
    '..0pppppppppppp077777',
    '..0000000000000000000',
    '..0666666666666666666',
    '..0000000000000000000',
    '...055555500000000000',
    '...05666650........07',
    '...05555550........00',
    '...0sssss60..........',
    '...0sppps60..........',
    '...0sppps60..........',
    '...0sssss60..........',
    '...00000000..........',
  ],
};

const BIKE = {
  mirror: true,
  rows: [
    '.........000',
    '.......00888',
    '......088888',
    '......08pppp',
    '......088888',
    '.......00000',
    '....000ppppp',
    '...0pppppppp',
    '..0pppppssss',
    '..0pppppppss',
    '.00ppppppppp',
    '070.0ppppppp',
    '00..0ppppppp',
    '....0ppppppp',
    '...000000000',
    '..0ss00sssss',
    '..0ss00sslll',
    '..00..000000',
    '.........055',
    '.........056',
    '.........055',
    '.........056',
    '.........055',
    '.........056',
    '.........055',
    '..........00',
  ],
};

// ---------------------------------------------------------------- roadside props

const TYRE_WALL = {
  rows: [
    '.0000..0000..0000..0000.',
    '056650056650056650056650',
    '055550055550055550055550',
    '.0000..0000..0000..0000.',
    '998888999988889999888899',
    '998888999988889999888899',
    '.0000..0000..0000..0000.',
    '056650056650056650056650',
    '055550055550055550055550',
    '.0000..0000..0000..0000.',
    '000000000000000000000000',
  ],
};

const MARSHAL_A = { // arm raised: hand at top-right (9, 0)
  rows: [
    '...000...0',
    '..07770.04',
    '...000.04.',
    '..044404..',
    '.0444440..',
    '.0444440..',
    '.0888880..',
    '.0444440..',
    '..04440...',
    '..04040...',
    '..04040...',
    '..04040...',
    '..00.00...',
  ],
};

const MARSHAL_B = { // arm out sideways: hand at (9, 3)
  rows: [
    '...000....',
    '..07770...',
    '...000....',
    '..04444440',
    '.0444440..',
    '.0444440..',
    '.0888880..',
    '.0444440..',
    '..04440...',
    '..04040...',
    '..04040...',
    '..04040...',
    '..00.00...',
  ],
};

const MARSHAL_C = { // standing by
  rows: [
    '...000....',
    '..07770...',
    '...000....',
    '..044400..',
    '.0444440..',
    '.0404040..',
    '.0888880..',
    '.0444440..',
    '..04440...',
    '..04040...',
    '..04040...',
    '..04040...',
    '..00.00...',
  ],
};

const MARSHAL_POST = {
  rows: [
    '00000000000000',
    '04444444444440',
    '00000000000000',
    '.077777777770.',
    '.072222222270.',
    '.072222222270.',
    '.077777777770.',
    '.077777777770.',
    '.077777777770.',
    '.000000000000.',
    '..0........0..',
  ],
};

const FLAG_A = { // cloth in livery 'p'; pole bottom-left is the grip point
  rows: [
    '7pppppp..',
    '7ppppppp.',
    '7pppppppp',
    '7ppppppp.',
    '7pppppp..',
    '7........',
    '7........',
    '7........',
  ],
};

const FLAG_B = {
  rows: [
    '7ppp.....',
    '7pppppppp',
    '7pppppppp',
    '7.ppppppp',
    '7.....ppp',
    '7........',
    '7........',
    '7........',
  ],
};

const SPARK = {
  rows: [
    '..a..',
    '.a8a.',
    'a888a',
    '.a8a.',
    '..a..',
  ],
};

const SPARKLE = {
  rows: [
    '...a...',
    '...a...',
    '..a8a..',
    'aa888aa',
    '..a8a..',
    '...a...',
    '...a...',
  ],
};

const SMOKE = {
  rows: [
    '..7777..',
    '.777887.',
    '77788887',
    '77788877',
    '67777777',
    '66777776',
    '.666667.',
    '..6666..',
  ],
};

const TYRE = {
  rows: [
    '.000.',
    '05550',
    '05050',
    '05550',
    '.000.',
  ],
};

const PINE = {
  rows: [
    '.....00.....',
    '....0bb0....',
    '....0bb0....',
    '...0bbbb0...',
    '...0bcbb0...',
    '..0bbbbbb0..',
    '...0bcbb0...',
    '..0bbbcbb0..',
    '.0bbbbbbbb0.',
    '..0bbcbbb0..',
    '.0bbbbbcbb0.',
    '0bbbbbbbbbb0',
    '.000bbbb000.',
    '.....00.....',
    '.....00.....',
  ],
};

const OAK = {
  rows: [
    '....0000....',
    '..00cccc00..',
    '.0ccbccccc0.',
    '0cccccbcccc0',
    '0cbcccccbcc0',
    '0ccccbccccc0',
    '.0cbcccccb0.',
    '..00cccc00..',
    '....0000....',
    '.....00.....',
    '.....00.....',
    '.....00.....',
  ],
};

const BILLBOARD = {
  rows: [
    '00000000000000000000000000',
    '08888888888888888888888880',
    '08000000000000000000000000',
    '08099909990999099900000000',
    '080999099909990999000aa000',
    '08000000000000000000000000',
    '08888888888888888888888880',
    '00000000000000000000000000',
    '..0....................0..',
    '..0....................0..',
  ],
};

/** Chevron board pointing right (mirror for left); red with white arrows. */
function chevronRows() {
  const rows = ['0000000000000000'];
  for (let k = 0; k < 7; k++) {
    const d = k <= 3 ? k : 6 - k;
    const r = ['0'];
    for (let x = 1; x < 15; x++) {
      const u = (x - 1) % 7;
      r.push(u === d || u === d + 1 ? '8' : '9');
    }
    r.push('0');
    rows.push(r.join(''));
  }
  rows.push('0000000000000000', '..0.........0...', '..0.........0...');
  return rows;
}
const CHEVRON = { rows: chevronRows() };

/** Grandstand: roof, struts and a crowd of coloured dots (seeded, stable). */
function grandstandRows() {
  const w = 48;
  const rows = ['0'.repeat(w), '0' + '7'.repeat(w - 2) + '0', '0'.repeat(w)];
  rows.push(('0' + '.'.repeat(10)).repeat(5).slice(0, w - 1) + '0');
  const crowd = '7489e8a';
  let seed = 7;
  for (let r = 0; r < 9; r++) {
    let row = '';
    for (let x = 0; x < w; x++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const step = r % 2 === 0 ? '1' : '2';
      row += (x + r) % 2 === 0 ? crowd[seed % crowd.length] : step;
    }
    rows.push('0' + row.slice(1, w - 1) + '0');
  }
  rows.push('0'.repeat(w), '06' + '6'.repeat(w - 4) + '60', '0'.repeat(w));
  return rows;
}
const GRANDSTAND = { rows: grandstandRows() };

export const SPRITES = {
  'open-wheel': OPEN_WHEEL, prototype: PROTOTYPE, gt: GT, touring: TOURING, bike: BIKE, rally: RALLY,
  tyreWall: TYRE_WALL, marshalA: MARSHAL_A, marshalB: MARSHAL_B, marshalC: MARSHAL_C, post: MARSHAL_POST,
  flagA: FLAG_A, flagB: FLAG_B, spark: SPARK, sparkle: SPARKLE, smoke: SMOKE, tyre: TYRE,
  pine: PINE, oak: OAK, billboard: BILLBOARD, chevron: CHEVRON, grandstand: GRANDSTAND,
};

export const CAR_CLASSES = ['open-wheel', 'prototype', 'gt', 'touring', 'bike', 'rally'];

const SERIES_CLASS = {
  F1: 'open-wheel', INDYCAR: 'open-wheel', F2: 'open-wheel',
  WEC: 'prototype', IMSA: 'prototype', ELMS: 'prototype', ALMS: 'prototype', LEMANS: 'prototype',
  GTWC: 'gt', NLS: 'gt', GT: 'gt',
  DTM: 'touring', BTCC: 'touring',
  MOTOGP: 'bike', SBK: 'bike', TT: 'bike',
  WRC: 'rally', DAKAR: 'rally',
};

/** Car class for a series id ("F1", "Le Mans", "MotoGP"...). Unknown → open-wheel. */
export function seriesClass(series) {
  if (CAR_CLASSES.includes(series)) return series;
  const key = String(series ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return SERIES_CLASS[key] ?? 'open-wheel';
}

// Liveries map the 'p', 's', 'l' slots (and optional palette overrides) to indices.
// 'b'/'c' (11/12) in tree sprites are plain palette indices.
export const LIVERY = {
  player: { p: 9, s: 8, l: 10 },
  ai: { p: 14, s: 1, l: 9 },
  aiBrake: { p: 14, s: 1, l: 8 },
  rival: { p: 15, s: 8, l: 9 },
  yellow: { p: 10 },
  green: { p: 13 },
  blue: { p: 14 },
  plain: { p: 9, s: 8, l: 9 },
};

/** Full rows of a sprite (expands mirrored halves). */
export function spriteRows(def) {
  if (!def.mirror) return def.rows;
  return def.rows.map((r) => r + [...r].reverse().join(''));
}

/** Width/height of a sprite in pixels. */
export function spriteSize(def) {
  const rows = spriteRows(def);
  return { w: rows[0].length, h: rows.length };
}

const bakeCache = new Map();
// Fast path for the per-frame calls: livery object -> name -> [plain, flipped]. No
// strings are built when the same livery object is passed again.
const byLivery = new WeakMap();

/**
 * Bake a sprite to an offscreen canvas (cached per sprite + livery + flip).
 * `doc` defaults to the global document (browser only).
 */
export function bake(name, livery = LIVERY.plain, flip = false, doc = globalThis.document) {
  let names = byLivery.get(livery);
  const pair = names?.get(name);
  const hit = pair?.[flip ? 1 : 0];
  if (hit) return hit;
  const c = bakeSlow(name, livery, flip, doc);
  if (!names) { names = new Map(); byLivery.set(livery, names); }
  const p = names.get(name) ?? [null, null];
  p[flip ? 1 : 0] = c;
  names.set(name, p);
  return c;
}

function bakeSlow(name, livery, flip, doc) {
  const key = `${name}|${JSON.stringify(livery)}|${flip}`;
  let c = bakeCache.get(key);
  if (c) return c;
  const rows = spriteRows(SPRITES[name]);
  const h = rows.length, w = rows[0].length;
  c = doc.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = rows[y][flip ? w - 1 - x : x];
      if (ch === '.') continue;
      const idx = ch in livery ? livery[ch] : parseInt(ch, 16);
      g.fillStyle = PAL[idx];
      g.fillRect(x, y, 1, 1);
    }
  }
  bakeCache.set(key, c);
  return c;
}

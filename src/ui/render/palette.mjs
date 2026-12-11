// The ElevenTenths 16-colour palette (original). Everything on the canvas is drawn
// with these indices. The six neon accents are the tier colours from the engine.
import { TIERS } from '../../engine/tiers.mjs';

const tc = Object.fromEntries(TIERS.map((t) => [t.id, t.color]));

export const PAL = [
  '#0b0a14', // 0 ink: outlines, tyres, night
  '#191a35', // 1 navy: upper sky, shadows
  '#302c5e', // 2 indigo: sky band, far hills
  '#6a3a72', // 3 plum: dusk band, near silhouettes
  tc.oversteer, // 4 orange: dusk glow, marshals, smoke-fire
  '#34343f', // 5 asphalt dark
  '#4a4a57', // 6 asphalt light
  '#9496aa', // 7 silver: smoke, metal, lane lines (dim)
  '#f2efe6', // 8 white: kerbs, lines, highlights
  tc.barriers, // 9 red: kerbs, liveries, tail lights
  tc.yellow, // 10 yellow: flags, gold, sparks
  '#173f2e', // 11 dark grass / forest
  '#2a6b3d', // 12 grass
  tc.green, // 13 neon green
  tc.latebraker, // 14 neon cyan
  tc.purple, // 15 neon purple
];

/** Named palette indices, so drawing code reads as intent. */
export const C = {
  ink: 0, navy: 1, indigo: 2, plum: 3, orange: 4, asphalt: 5, asphalt2: 6, silver: 7,
  white: 8, red: 9, yellow: 10, forest: 11, grass: 12, green: 13, cyan: 14, purple: 15,
};

/** Palette index used to accent each tier (matches TIERS colours; eleven = gold). */
export const TIER_COLOR = {
  barriers: C.red, yellow: C.yellow, oversteer: C.orange, green: C.green,
  latebraker: C.cyan, purple: C.purple, eleven: C.yellow,
};

/** Resolve a palette index (or pass a CSS colour string through). */
export const col = (c) => (typeof c === 'number' ? PAL[c] : c);

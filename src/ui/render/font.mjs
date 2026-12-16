// Hand-drawn 5x7 bitmap font for HUD text on the canvas. Each glyph is 7 rows of
// 5 pixels ('#' on, '.' off). Advance is 6 px (1 px spacing) times scale.
import { col } from './palette.mjs';

export const GLYPH_W = 5;
export const GLYPH_H = 7;
export const ADVANCE = 6;

const G = {
  A: '.###. #...# #...# ##### #...# #...# #...#',
  B: '####. #...# #...# ####. #...# #...# ####.',
  C: '.###. #...# #.... #.... #.... #...# .###.',
  D: '####. #...# #...# #...# #...# #...# ####.',
  E: '##### #.... #.... ####. #.... #.... #####',
  F: '##### #.... #.... ####. #.... #.... #....',
  G: '.###. #...# #.... #.### #...# #...# .####',
  H: '#...# #...# #...# ##### #...# #...# #...#',
  I: '.###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.',
  J: '..### ...#. ...#. ...#. ...#. #..#. .##..',
  K: '#...# #..#. #.#.. ##... #.#.. #..#. #...#',
  L: '#.... #.... #.... #.... #.... #.... #####',
  M: '#...# ##.## #.#.# #.#.# #...# #...# #...#',
  N: '#...# #...# ##..# #.#.# #..## #...# #...#',
  O: '.###. #...# #...# #...# #...# #...# .###.',
  P: '####. #...# #...# ####. #.... #.... #....',
  Q: '.###. #...# #...# #...# #.#.# #..#. .##.#',
  R: '####. #...# #...# ####. #.#.. #..#. #...#',
  S: '.###. #...# #.... .###. ....# #...# .###.', // round shoulders, so it never reads as 5
  T: '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
  U: '#...# #...# #...# #...# #...# #...# .###.',
  V: '#...# #...# #...# #...# #...# .#.#. ..#..',
  W: '#...# #...# #...# #.#.# #.#.# #.#.# .#.#.',
  X: '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
  Y: '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..',
  Z: '##### ....# ...#. ..#.. .#... #.... #####',
  0: '.###. #...# #..## #.#.# ##..# #...# .###.',
  1: '..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.',
  2: '.###. #...# ....# ...#. ..#.. .#... #####',
  3: '##### ...#. ..#.. ...#. ....# #...# .###.',
  4: '...#. ..##. .#.#. #..#. ##### ...#. ...#.',
  5: '##### #.... ####. ....# ....# #...# .###.',
  6: '..##. .#... #.... ####. #...# #...# .###.',
  7: '##### ....# ...#. ..#.. .#... .#... .#...',
  8: '.###. #...# #...# .###. #...# #...# .###.',
  9: '.###. #...# #...# .#### ....# ...#. .##..',
  ' ': '..... ..... ..... ..... ..... ..... .....',
  '.': '..... ..... ..... ..... ..... .##.. .##..',
  ',': '..... ..... ..... ..... .##.. ..#.. .#...',
  ':': '..... .##.. .##.. ..... .##.. .##.. .....',
  ';': '..... .##.. .##.. ..... .##.. ..#.. .#...',
  '!': '..#.. ..#.. ..#.. ..#.. ..#.. ..... ..#..',
  '?': '.###. #...# ....# ...#. ..#.. ..... ..#..',
  "'": '..#.. ..#.. .#... ..... ..... ..... .....',
  '"': '.#.#. .#.#. ..... ..... ..... ..... .....',
  '-': '..... ..... ..... .###. ..... ..... .....',
  '+': '..... ..#.. ..#.. ##### ..#.. ..#.. .....',
  '/': '....# ....# ...#. ..#.. .#... #.... #....',
  '(': '...#. ..#.. .#... .#... .#... ..#.. ...#.',
  ')': '.#... ..#.. ...#. ...#. ...#. ..#.. .#...',
  '%': '##..# ##..# ...#. ..#.. .#... #..## #..##',
  '#': '.#.#. .#.#. ##### .#.#. ##### .#.#. .#.#.',
  '&': '.##.. #..#. #.#.. .#... #.#.# #..#. .##.#',
  '*': '..... ..#.. #.#.# .###. #.#.# ..#.. .....',
  '=': '..... ..... ##### ..... ##### ..... .....',
  '<': '...#. ..#.. .#... #.... .#... ..#.. ...#.',
  '>': '.#... ..#.. ...#. ....# ...#. ..#.. .#...',
  _: '..... ..... ..... ..... ..... ..... #####',
  '▸': '..... .#... .##.. .###. .##.. .#... .....',
  '·': '..... ..... ..... ..#.. ..... ..... .....',
  '×': '..... #...# .#.#. ..#.. .#.#. #...# .....',
  '\u0000': '##### #...# #...# #...# #...# #...# #####', // unknown character
};

/** Glyph rows as arrays of [start, length] runs, for fast drawing. */
const RUNS = {};
for (const [ch, src] of Object.entries(G)) {
  RUNS[ch] = src.split(' ').map((row) => {
    const runs = [];
    for (let i = 0; i < row.length; i++) {
      if (row[i] !== '#') continue;
      const s = i;
      while (i < row.length && row[i] === '#') i++;
      runs.push([s, i - s]);
    }
    return runs;
  });
}

/** Characters the font can draw (after normalisation). */
export const FONT_CHARS = Object.keys(G).filter((c) => c !== '\u0000');

/** Uppercase, strip accents; unknown characters become a hollow box. */
export function normalizeText(text) {
  return [...String(text).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()]
    .map((c) => (RUNS[c] ? c : '\u0000'));
}

// HUD text repeats every frame: keep each string's glyph runs, so drawing it again
// allocates nothing. Bounded, since a few strings (names, numbers) cover the HUD.
const glyphCache = new Map();
const GLYPH_CACHE_MAX = 512;
function glyphsOf(text) {
  const key = typeof text === 'string' ? text : String(text);
  let g = glyphCache.get(key);
  if (!g) {
    if (glyphCache.size >= GLYPH_CACHE_MAX) glyphCache.clear();
    g = normalizeText(key).map((c) => RUNS[c]);
    glyphCache.set(key, g);
  }
  return g;
}

/** Width in pixels of `text` drawn at `scale`. */
export function measureText(text, scale = 1) {
  const n = glyphsOf(text).length;
  return n ? (n * ADVANCE - 1) * scale : 0;
}

/** Draw `text` with its top-left at (x, y). Colour is a palette index or CSS colour. */
export function drawText(ctx, text, x, y, color, scale = 1) {
  ctx.fillStyle = col(color);
  let cx = Math.round(x);
  const cy = Math.round(y);
  const glyphs = glyphsOf(text);
  for (let i = 0; i < glyphs.length; i++) {
    const rows = glyphs[i];
    for (let r = 0; r < GLYPH_H; r++) {
      const runs = rows[r];
      for (let k = 0; k < runs.length; k++) ctx.fillRect(cx + runs[k][0] * scale, cy + r * scale, runs[k][1] * scale, scale);
    }
    cx += ADVANCE * scale;
  }
  return cx - Math.round(x) - scale;
}

const NEIGHBOURS = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];

/** Text with a 1-step outline (all 8 neighbours) for legibility over busy art. */
export function drawTextOutlined(ctx, text, x, y, color, outline = 0, scale = 1) {
  for (let i = 0; i < NEIGHBOURS.length; i++) {
    drawText(ctx, text, x + NEIGHBOURS[i][0] * scale, y + NEIGHBOURS[i][1] * scale, outline, scale);
  }
  return drawText(ctx, text, x, y, color, scale);
}

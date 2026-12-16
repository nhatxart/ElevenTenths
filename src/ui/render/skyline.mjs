// Sky bands and parallax skyline per track theme (all procedural, original motifs).
import { PAL, C } from './palette.mjs';
import { W, HORIZON } from './road.mjs';
import { makeRng, hash32 } from '../../engine/rng.mjs';

const SKY_TOP = 11; // below the HUD bar
const PERIOD = 640; // skyline layers repeat every PERIOD px

/**
 * Periodic height field: sum of sines with integer frequencies over PERIOD, baked
 * once into a table of rounded column heights (one per x in 0..PERIOD-1).
 */
function ridge(seed, base, amps) {
  const rng = makeRng(seed);
  const waves = amps.map((a, i) => ({ a, f: i + 1 + rng.int(2), p: rng.next() * Math.PI * 2 }));
  const table = new Int16Array(PERIOD);
  for (let x = 0; x < PERIOD; x++) {
    table[x] = Math.round(base + waves.reduce((h, w) => h + w.a * Math.sin((2 * Math.PI * w.f * x) / PERIOD + w.p), 0));
  }
  return table;
}

const mod = (a, m) => ((a % m) + m) % m;

function fillColumns(ctx, colour, heights, off) {
  ctx.fillStyle = PAL[colour];
  for (let x = 0; x < W; x++) {
    const h = heights[mod(x + off, PERIOD)];
    if (h > 0) ctx.fillRect(x, HORIZON - h, 1, h);
  }
}

// Ridge tables per track (they only depend on the track and its scenery).
const layerCache = new Map();
function layers(trackId, art, seed) {
  let l = layerCache.get(trackId);
  if (!l) {
    l = {
      far: ridge(seed, art.scenery === 'hills' ? 22 : 14, [6, 4, 3]),
      mid: ridge(seed + 1, 8, [4, 3, 2]),
      hills: art.scenery === 'hills' ? ridge(seed + 2, 14, [7, 3]) : null,
      forest: art.scenery === 'forest' ? ridge(seed + 3, 20, [8, 5, 2]) : null,
    };
    layerCache.set(trackId, l);
  }
  return l;
}
const MOTIF_AT = [140, 140 + PERIOD];

function drawSky(ctx, bands, seed) {
  let y = SKY_TOP;
  for (let i = 0; i < bands.length; i++) {
    const [c, h] = bands[i];
    ctx.fillStyle = PAL[c];
    ctx.fillRect(0, y, W, h);
    // dithered seam into the next band
    if (i > 0) {
      ctx.fillStyle = PAL[c];
      for (let x = 0; x < W; x += 2) ctx.fillRect(x, y - 1, 1, 1);
      ctx.fillStyle = PAL[bands[i - 1][0]];
      for (let x = 1; x < W; x += 2) ctx.fillRect(x, y, 1, 1);
    }
    y += h;
  }
  if (y < HORIZON) { ctx.fillStyle = PAL[bands[bands.length - 1][0]]; ctx.fillRect(0, y, W, HORIZON - y); }
  // stars in the top band
  const rng = makeRng(seed);
  for (let i = 0; i < 26; i++) {
    const sx = rng.int(W), sy = SKY_TOP + rng.int(bands[0][1] + 6);
    ctx.fillStyle = PAL[rng.next() < 0.3 ? C.white : C.silver];
    ctx.fillRect(sx, sy, 1, 1);
  }
}

// ---------------------------------------------------------------- motifs
// Each motif draws at screen x `mx` (its centre) on the horizon line.

function px(ctx, c, x, y, w = 1, h = 1) {
  ctx.fillStyle = PAL[c];
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function ferrisWheel(ctx, mx, t) {
  const cx = mx, cy = HORIZON - 30, r = 22;
  // legs
  for (let i = 0; i < 30; i++) { px(ctx, C.navy, cx - i * 0.35 - 1, cy + i); px(ctx, C.navy, cx + i * 0.35, cy + i); }
  // rim
  for (let a = 0; a < 160; a++) {
    const th = (a / 160) * Math.PI * 2;
    px(ctx, C.plum, cx + Math.cos(th) * r, cy + Math.sin(th) * r);
  }
  // spokes and lit gondolas, slowly turning
  for (let k = 0; k < 12; k++) {
    const th = (k / 12) * Math.PI * 2 + t * 0.00015;
    for (let i = 2; i < r; i += 2) px(ctx, C.indigo, cx + Math.cos(th) * i, cy + Math.sin(th) * i);
    px(ctx, k % 3 ? C.yellow : C.cyan, cx + Math.cos(th) * r - 1, cy + Math.sin(th) * r, 2, 2);
  }
  px(ctx, C.yellow, cx - 1, cy - 1, 2, 2);
  // a little coaster track beside it
  for (let i = 0; i < 46; i++) {
    const y = HORIZON - 10 - Math.round(7 * Math.abs(Math.sin(i / 7)));
    px(ctx, C.plum, cx + 26 + i, y);
    if (i % 6 === 0) px(ctx, C.navy, cx + 26 + i, y + 1, 1, HORIZON - y - 1);
  }
}

function castle(ctx, mx) {
  // hill
  for (let i = -40; i <= 40; i++) px(ctx, C.navy, mx + i, HORIZON - 16 + Math.round((i * i) / 110), 1, 30);
  // keep and walls with battlements
  px(ctx, C.ink, mx - 5, HORIZON - 40, 10, 26);
  for (let i = 0; i < 4; i++) px(ctx, C.ink, mx - 5 + i * 3, HORIZON - 42, 2, 2);
  px(ctx, C.ink, mx - 20, HORIZON - 26, 40, 12);
  for (let i = 0; i < 10; i++) px(ctx, C.ink, mx - 20 + i * 4, HORIZON - 28, 2, 2);
  px(ctx, C.ink, mx + 14, HORIZON - 32, 6, 18);
  px(ctx, C.yellow, mx - 1, HORIZON - 34, 2, 3);
  px(ctx, C.yellow, mx + 16, HORIZON - 26, 1, 2);
}

function banking(ctx, mx) {
  // an old concrete banking rising out of the trees, on struts
  for (let i = 0; i < 120; i++) {
    const h = Math.round(4 + 18 * Math.sin((i / 120) * Math.PI));
    px(ctx, C.silver, mx - 60 + i, HORIZON - h - 4, 1, 2);
    px(ctx, C.indigo, mx - 60 + i, HORIZON - h - 2, 1, 2);
    if (i % 8 === 0) px(ctx, C.navy, mx - 60 + i, HORIZON - h, 1, h);
  }
}

function bridge(ctx, mx) {
  // a footbridge shaped like a giant tyre over the road
  const cx = mx, cy = HORIZON - 14, r = 14;
  for (let a = 0; a < 120; a++) {
    const th = Math.PI + (a / 120) * Math.PI;
    px(ctx, C.ink, cx + Math.cos(th) * r, cy + Math.sin(th) * r, 2, 3);
    px(ctx, C.plum, cx + Math.cos(th) * (r - 3), cy + Math.sin(th) * (r - 3));
  }
  px(ctx, C.ink, cx - 40, cy - 2, 80, 4);
  px(ctx, C.yellow, cx - 38, cy - 1, 76, 1);
  px(ctx, C.ink, cx - 40, cy, 3, 14);
  px(ctx, C.ink, cx + 37, cy, 3, 14);
}

const ZIG = [[-60, 8], [30, 16], [-24, 26], [14, 34], [-6, 40]];
function mountain(ctx, mx) {
  // a broad mountain with a zig-zag road climbing it
  for (let i = -90; i <= 90; i++) {
    const h = Math.round(44 - Math.abs(i) * 0.42 + 3 * Math.sin(i / 6));
    px(ctx, C.indigo, mx + i, HORIZON - h, 1, h);
  }
  let x0 = -80, y0 = 4;
  for (let k = 0; k < ZIG.length; k++) {
    const x1 = ZIG[k][0], y1 = ZIG[k][1];
    const steps = Math.max(Math.abs(x1 - x0), 1);
    for (let s = 0; s <= steps; s++) px(ctx, C.navy, mx + x0 + ((x1 - x0) * s) / steps, HORIZON - (y0 + ((y1 - y0) * s) / steps));
    x0 = x1; y0 = y1;
  }
}

function city(ctx, mx, seed) {
  const rng = makeRng(seed);
  let x = mx - 110;
  while (x < mx + 110) {
    const w = 8 + rng.int(12), h = 14 + rng.int(36);
    px(ctx, rng.next() < 0.5 ? C.navy : C.indigo, x, HORIZON - h, w, h);
    for (let wy = HORIZON - h + 3; wy < HORIZON - 4; wy += 4) {
      for (let wx = x + 2; wx < x + w - 2; wx += 3) if (rng.next() < 0.35) px(ctx, rng.next() < 0.8 ? C.yellow : C.white, wx, wy);
    }
    if (rng.next() < 0.3) px(ctx, C.red, x + (w >> 1), HORIZON - h - 3, 1, 3);
    x += w + 1;
  }
}

// ---------------------------------------------------------------- near layers

function treeline(ctx, kind, off) {
  for (let x = 0; x < W; x++) {
    const wx = mod(x + off, PERIOD);
    let h;
    if (kind === 'pine') h = 6 + ((wx * 7) % 9 < 5 ? (wx * 7) % 9 : 9 - ((wx * 7) % 9)) + 3 * Math.sin(wx / 23);
    else h = 5 + 3 * Math.abs(Math.sin(wx / 5)) + 2 * Math.sin(wx / 17);
    h = Math.round(h);
    px(ctx, C.ink, x, HORIZON - h, 1, h);
  }
}

/** Draw sky, far ridge, motif and near treeline. `skyX` is the parallax offset. */
export function drawSkyline(ctx, art, trackId, skyX, t) {
  const seed = hash32(trackId);
  drawSky(ctx, art.sky, seed);
  const L = layers(trackId, art, seed);
  fillColumns(ctx, C.indigo, L.far, Math.round(skyX * 0.25));
  const midOff = Math.round(skyX * 0.5);
  if (L.hills) fillColumns(ctx, C.plum, L.hills, midOff);
  if (L.forest) fillColumns(ctx, C.navy, L.forest, Math.round(skyX * 0.35));
  // motif at two points around the panorama
  for (let k = 0; k < MOTIF_AT.length; k++) {
    const at = MOTIF_AT[k];
    const mx = at - mod(midOff, PERIOD);
    if (mx < -140 || mx > W + 140) continue;
    if (art.scenery === 'ferris') ferrisWheel(ctx, mx, t);
    else if (art.scenery === 'castle') castle(ctx, mx);
    else if (art.scenery === 'banking') banking(ctx, mx);
    else if (art.scenery === 'bridge') bridge(ctx, mx);
    else if (art.scenery === 'mountain') mountain(ctx, mx);
    else if (art.scenery === 'city') city(ctx, mx, seed);
  }
  fillColumns(ctx, C.navy, L.mid, midOff);
  treeline(ctx, art.trees === 'pine' ? 'pine' : 'round', Math.round(skyX * 0.8));
}

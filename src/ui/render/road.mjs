// Pseudo-3D road: segment projection with per-sector curves derived from the
// track outline, gentle hills, kerbs, lane lines and roadside props.
// The road is a set of looping blocks, one per sector of the lap.
import { PAL, C } from './palette.mjs';
import { outlineMetrics, pointAt } from './tracks-art.mjs';
import { makeRng, hash32 } from '../../engine/rng.mjs';

export const W = 320;
export const H = 180;
export const HORIZON = 86; // screen row of the horizon
export const CAR_Y = 176; // screen row of the player car's tyres
export const SEG_LEN = 200; // world units per segment
export const ROAD_W = 1350; // half road width, world units
export const CAM_H = 1000; // camera height above the road
export const FOCAL = 134; // px; about a 100 degree horizontal field of view
export const DRAW = 150; // segments drawn ahead
export const RUMBLE = 3; // segments per kerb/stripe colour band
export const BLOCK = 300; // segments per sector block (multiple of 2 * RUMBLE)
const PIECES = 12; // corners sampled per sector
const PIECE_LEN = BLOCK / PIECES;
/** Depth (from camera) where the road meets the bottom of the player car. */
export const PLAYER_Z = (CAM_H * FOCAL) / (CAR_Y - HORIZON);

const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Curvature per piece of sector `s` (of `n`), from heading changes along the outline. */
export function sectorCurves(points, s, n) {
  const m = outlineMetrics(points);
  const heading = (j) => {
    const u0 = (s + j / PIECES) / n;
    const u1 = (s + (j + 1) / PIECES) / n;
    const a = pointAt(points, u0, m);
    const b = pointAt(points, u1, m);
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };
  const out = [];
  for (let j = 0; j < PIECES; j++) {
    const d = wrapAngle(heading(j) - heading(j - 1));
    const c = clamp(d * 4, -6, 6);
    out.push(Math.abs(c) < 0.5 ? 0 : c);
  }
  return out;
}

/** Roadside props for one segment (deterministic per track, sector and index). */
function propsFor(k, curve, rng, art, s) {
  const props = [];
  const side = (k >> 4) % 2 ? 1 : -1;
  if (Math.abs(curve) > 1.2 && k % 3 === 0) {
    const out = curve > 0 ? -1 : 1; // outside of the corner
    props.push({ kind: 'tyreWall', offset: out * 1.32, scale: 2.2 });
    if (k % 12 === 0) props.push({ kind: 'chevron', offset: out * 1.22, scale: 1.6, flip: curve < 0 });
  }
  if (k % 60 === 24) props.push({ kind: 'post', offset: side * 1.45, scale: 2.4 });
  if (k >= 6 && k <= 30 && k % 8 === 6) props.push({ kind: 'grandstand', offset: (s % 2 ? 1 : -1) * 2.25, scale: 3.6 });
  if (k % 46 === 40) props.push({ kind: 'billboard', offset: -side * 1.6, scale: 2.2 });
  if (art.trees && k % 5 === 2 && rng.next() < 0.75) {
    const off = (rng.next() < 0.5 ? -1 : 1) * (2.0 + rng.next() * 1.8);
    props.push({ kind: art.trees, offset: off, scale: 3 + rng.next() * 1.5 });
  }
  return props;
}

/** Build the looping road for a track: `n` blocks of BLOCK segments. */
export function buildRoad(trackId, art, n) {
  const blocks = [];
  for (let s = 0; s < n; s++) {
    const curves = sectorCurves(art.outline, s, n);
    const rng = makeRng(hash32(`${trackId}|${s}|${n}`));
    const periods = 1 + (s % 3);
    const segs = [];
    for (let k = 0; k < BLOCK; k++) {
      const j = Math.floor(k / PIECE_LEN);
      const u = (k - j * PIECE_LEN + 0.5) / PIECE_LEN;
      const curve = curves[j] * Math.sin(Math.PI * u);
      const y = art.hills * Math.sin((2 * Math.PI * periods * k) / BLOCK) * (s % 2 ? 1 : -1);
      segs.push({ curve, y, props: propsFor(k, curves[j], rng, art, s) });
    }
    blocks.push(segs);
  }
  return { blocks, n };
}

/** Segment `i` ahead of the start of `block`, spilling into `next` after the end. */
function segAt(road, block, next, i) {
  if (i < BLOCK) return road.blocks[block][i];
  return road.blocks[next][(i - BLOCK) % BLOCK];
}

/**
 * Draw the road. `view` = {block, next, pos} where pos is the camera's world z
 * inside the block. Returns the projected segments (near to far) for sprites.
 */
// Projected segments are written into a reused pool, so drawing a frame allocates
// nothing. The returned frame is only valid until the next drawRoad call.
const POOL = Array.from({ length: DRAW }, () => ({ seg: null, z1: 0, z2: 0, p1: { x: 0, y: 0, w: 0 }, p2: { x: 0, y: 0, w: 0 }, clip: 0, scale: 0 }));
const FRAME = { segs: [], playerCurve: 0 };

export function drawRoad(ctx, road, view) {
  const base = Math.floor(view.pos / SEG_LEN);
  const frac = (view.pos % SEG_LEN) / SEG_LEN;
  const { block, next } = view;
  const at = (n) => segAt(road, block, next, base + n);

  // Camera height follows the road under the player car.
  const pz = view.pos + PLAYER_Z;
  const pi = Math.floor(pz / SEG_LEN) - base;
  const pf = (pz % SEG_LEN) / SEG_LEN;
  const playerY = at(pi).y + (at(pi + 1).y - at(pi).y) * pf;
  const camY = CAM_H + playerY;

  ctx.fillStyle = PAL[C.forest];
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  let x = 0;
  let dx = -at(0).curve * frac;
  let maxy = H;
  const out = FRAME.segs;
  out.length = 0;
  for (let n = 0; n < DRAW; n++) {
    const seg = at(n);
    const z1 = (n - frac) * SEG_LEN;
    const z2 = z1 + SEG_LEN;
    const x1 = x;
    const x2 = x + dx;
    x = x2;
    dx += seg.curve;
    if (z1 < 40) continue;
    const s1 = FOCAL / z1;
    const s2 = FOCAL / z2;
    const rec = POOL[out.length];
    const { p1, p2 } = rec;
    p1.x = W / 2 + x1 * s1; p1.y = HORIZON + (camY - seg.y) * s1; p1.w = ROAD_W * s1;
    p2.x = W / 2 + x2 * s2; p2.y = HORIZON + (camY - at(n + 1).y) * s2; p2.w = ROAD_W * s2;
    rec.seg = seg; rec.z1 = z1; rec.z2 = z2; rec.clip = maxy; rec.scale = s1;
    out.push(rec);
    if (p2.y >= maxy || p2.y >= p1.y) continue;
    const band = Math.floor((base + n) / RUMBLE) % 2;
    drawRows(ctx, p1, p2, maxy, band);
    maxy = Math.max(p2.y, HORIZON);
  }
  FRAME.playerCurve = at(pi).curve;
  return FRAME;
}

function drawRows(ctx, p1, p2, maxy, band) {
  const top = Math.max(Math.ceil(p2.y - 0.5), 0);
  const bottom = Math.min(Math.ceil(Math.min(p1.y, maxy) - 0.5), H);
  const grass = PAL[band ? C.grass : C.forest];
  const kerb = PAL[band ? C.red : C.white];
  const road = PAL[band ? C.asphalt : C.asphalt2];
  const line = PAL[C.white];
  for (let r = top; r < bottom; r++) {
    const t = (r + 0.5 - p2.y) / (p1.y - p2.y);
    const cx = p2.x + (p1.x - p2.x) * t;
    const w = p2.w + (p1.w - p2.w) * t;
    const kw = Math.max(1, w * 0.12);
    ctx.fillStyle = grass;
    ctx.fillRect(0, r, W, 1);
    const l = Math.round(cx - w), rr = Math.round(cx + w);
    ctx.fillStyle = kerb;
    ctx.fillRect(Math.round(cx - w - kw), r, Math.max(1, l - Math.round(cx - w - kw)), 1);
    ctx.fillRect(rr, r, Math.max(1, Math.round(cx + w + kw) - rr), 1);
    ctx.fillStyle = road;
    ctx.fillRect(l, r, rr - l, 1);
    // white edge lines, and a dashed centre line on alternate bands
    const lw = Math.max(1, Math.round(w * 0.03));
    ctx.fillStyle = line;
    const inset = Math.round(w * 0.05);
    ctx.fillRect(l + inset, r, lw, 1);
    ctx.fillRect(rr - inset - lw, r, lw, 1);
    if (band) ctx.fillRect(Math.round(cx - lw / 2), r, lw, 1);
  }
}

/**
 * Screen placement for something on the road at camera depth `z` and lateral
 * `offset` (in half road widths). Returns {x, y, scale, clip} or null.
 */
export function placeAt(frame, z, offset = 0) {
  for (const s of frame.segs) {
    if (z >= s.z1 && z < s.z2) {
      const f = (z - s.z1) / (s.z2 - s.z1);
      const x = s.p1.x + (s.p2.x - s.p1.x) * f;
      const y = s.p1.y + (s.p2.y - s.p1.y) * f;
      const w = s.p1.w + (s.p2.w - s.p1.w) * f;
      return { x: x + offset * w, y, scale: PLAYER_Z / z, clip: s.clip };
    }
  }
  return null;
}

/**
 * Draw an image anchored bottom-centre at (x, y), scaled, clipped below `clip`.
 */
export function drawScaled(ctx, img, x, y, scale, clip = H) {
  const dw = Math.round(img.width * scale);
  const dh = Math.round(img.height * scale);
  if (dw < 1 || dh < 1) return;
  const dx = Math.round(x - dw / 2);
  const dy = Math.round(y - dh);
  const visible = Math.min(dh, Math.round(clip) - dy);
  if (visible <= 0) return;
  const sh = (img.height * visible) / dh;
  ctx.drawImage(img, 0, 0, img.width, sh, dx, dy, dw, visible);
}

/**
 * Draw props far to near. `resolve(prop)` returns parts [{img, ox, oy}] with
 * offsets in sprite pixels relative to the prop's bottom-centre anchor.
 */
export function drawProps(ctx, frame, resolve) {
  for (let i = frame.segs.length - 1; i >= 0; i--) {
    const s = frame.segs[i];
    for (const prop of s.seg.props) {
      const scale = (prop.scale * PLAYER_Z) / s.z1;
      if (scale < 0.08) continue;
      const x = s.p1.x + prop.offset * s.p1.w;
      if (x < -200 || x > W + 200) continue;
      for (const part of resolve(prop)) {
        drawScaled(ctx, part.img, x + (part.ox || 0) * scale, s.p1.y + (part.oy || 0) * scale, scale, s.clip);
      }
    }
  }
}

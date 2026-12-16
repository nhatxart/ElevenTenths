// HUD drawn over the scene: top bar (track, sector, timing tower strip),
// mini track map with the car dot, and the speed readout.
import { PAL, C, TIER_COLOR } from './palette.mjs';
import { drawText, drawTextOutlined, measureText } from './font.mjs';
import { pointAt, outlineMetrics } from './tracks-art.mjs';
import { W, H } from './road.mjs';

const MAP = { x: 262, y: 14, w: 55, h: 42 };

// Strings the HUD draws every frame, built once so a frame allocates nothing.
const upperCache = new Map();
const upper = (name) => {
  let u = upperCache.get(name);
  if (u === undefined) { u = String(name).toUpperCase(); upperCache.set(name, u); }
  return u;
};
const sectorLabels = new Map();
const sectorLabel = (i, n) => {
  const k = i * 100 + n;
  let l = sectorLabels.get(k);
  if (l === undefined) { l = `▸ S${i + 1}/${n}`; sectorLabels.set(k, l); }
  return l;
};
const NUMBERS = Array.from({ length: 100 }, (_, i) => String(i));
const START = [0, 0];
const DOT = [0, 0];
const KMH = Array.from({ length: 313 }, (_, i) => String(i).padStart(3, ' '));

/** Top bar: "SUZUKA ▸ S3/7" and one box per sector coloured by its tier. */
export function drawTopBar(ctx, { name, sector, sectors, tower, clock }) {
  ctx.fillStyle = PAL[C.ink];
  ctx.fillRect(0, 0, W, 11);
  ctx.fillStyle = PAL[C.indigo];
  ctx.fillRect(0, 11, W, 1);
  const lw = drawText(ctx, upper(name), 3, 2, C.white);
  drawText(ctx, sectorLabel(sector, sectors), 3 + lw + 5, 2, C.yellow);
  const bw = 11, gap = 1;
  const x0 = W - 2 - sectors * (bw + gap) + gap;
  for (let i = 0; i < sectors; i++) {
    const x = x0 + i * (bw + gap);
    const tier = tower[i];
    const current = i === sector && !tier;
    ctx.fillStyle = PAL[tier ? TIER_COLOR[tier] : C.navy];
    ctx.fillRect(x, 1, bw, 9);
    if (current && Math.floor(clock / 400) % 2 === 0) {
      ctx.fillStyle = PAL[C.white];
      ctx.fillRect(x, 1, bw, 1); ctx.fillRect(x, 9, bw, 1);
      ctx.fillRect(x, 1, 1, 9); ctx.fillRect(x + bw - 1, 1, 1, 9);
    }
    const n = NUMBERS[i + 1] ?? String(i + 1);
    drawText(ctx, n, x + ((bw - measureText(n)) >> 1), 2, tier ? C.ink : current ? C.white : C.indigo);
  }
}

const mapCache = new Map();

/** Pixels of an outline polyline scaled into the map box, with lap fraction per pixel. */
function mapPixels(trackId, points) {
  if (mapCache.has(trackId)) return mapCache.get(trackId);
  const m = outlineMetrics(points);
  const pts = [];
  const seen = new Set();
  const steps = 600;
  for (let i = 0; i < steps; i++) {
    const u = i / steps;
    const [px, py] = pointAt(points, u, m);
    const x = MAP.x + 3 + Math.round(px * (MAP.w - 7));
    const y = MAP.y + 3 + Math.round(py * (MAP.h - 7));
    const key = x * 1000 + y;
    if (seen.has(key)) continue;
    seen.add(key);
    pts.push({ x, y, u });
  }
  mapCache.set(trackId, pts);
  return pts;
}

/** Mini map: outline, completed sectors in tier colours, blinking car dot. */
export function drawMiniMap(ctx, { trackId, points, progress, sectors, tower, clock }) {
  ctx.fillStyle = PAL[C.ink];
  ctx.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);
  ctx.fillStyle = PAL[C.indigo];
  ctx.fillRect(MAP.x, MAP.y, MAP.w, 1); ctx.fillRect(MAP.x, MAP.y + MAP.h - 1, MAP.w, 1);
  ctx.fillRect(MAP.x, MAP.y, 1, MAP.h); ctx.fillRect(MAP.x + MAP.w - 1, MAP.y, 1, MAP.h);
  const pixels = mapPixels(trackId, points);
  for (let i = 0; i < pixels.length; i++) {
    const p = pixels[i];
    const tier = tower[Math.min(sectors - 1, Math.floor(p.u * sectors))];
    ctx.fillStyle = PAL[tier ? TIER_COLOR[tier] : C.silver];
    ctx.fillRect(p.x, p.y, 1, 1);
  }
  // start line
  const s = pointAt(points, 0, undefined, START);
  const sx = MAP.x + 3 + Math.round(s[0] * (MAP.w - 7)), sy = MAP.y + 3 + Math.round(s[1] * (MAP.h - 7));
  ctx.fillStyle = PAL[C.white];
  ctx.fillRect(sx - 1, sy - 1, 3, 3);
  ctx.fillStyle = PAL[C.ink];
  ctx.fillRect(sx, sy, 1, 1);
  // car dot
  const [cx, cy] = pointAt(points, progress, undefined, DOT);
  const dx = MAP.x + 3 + Math.round(cx * (MAP.w - 7)), dy = MAP.y + 3 + Math.round(cy * (MAP.h - 7));
  ctx.fillStyle = PAL[C.ink];
  ctx.fillRect(dx - 2, dy - 2, 4, 4);
  ctx.fillStyle = PAL[Math.floor(clock / 250) % 2 ? C.yellow : C.white];
  ctx.fillRect(dx - 1, dy - 1, 2, 2);
}

/** Speed readout bottom-left. */
export function drawSpeed(ctx, speed) {
  const v = Math.max(0, Math.min(312, Math.round(speed * 312)));
  const kmh = KMH[v];
  drawTextOutlined(ctx, kmh, 4, H - 19, C.white, C.ink, 2);
  drawTextOutlined(ctx, 'KM/H', 42, H - 11, C.yellow, C.ink);
}

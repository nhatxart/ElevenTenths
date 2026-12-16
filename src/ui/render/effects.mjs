// One effect per tier. An effect is a pure-ish description over time t (ms):
//   pose(t)            -> overrides for the car/scene this frame
//   emit(t, dt, ctx)   -> spawns particles (seeded rng, so frames are reproducible)
//   overlay(ctx, t, x) -> draws banners and screen-space extras on top
// The scene owns the loop, particles and the road; effects only describe.
import { PAL, C, TIER_COLOR } from './palette.mjs';
import { drawTextOutlined, measureText, drawText } from './font.mjs';
import { TIERS } from '../../engine/tiers.mjs';
import { W, H, HORIZON, CAR_Y } from './road.mjs';

const TIER = Object.fromEntries(TIERS.map((t) => [t.id, t]));
const SUB = Object.fromEntries(TIERS.map((t) => [t.id, `+${t.points} PTS`]));
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => { const x = clamp01(v); return x * x * (3 - 2 * x); };
const span = (t, a, b) => clamp01((t - a) / (b - a));

/** Sliding banner across the sky: tier name plus points. */
export function drawBanner(ctx, tierId, t, dur, reduced, text = TIER[tierId].name) {
  const colour = TIER_COLOR[tierId];
  const tw = measureText(text, 2);
  let x = (W - tw) >> 1;
  if (!reduced) {
    const inn = ease(span(t, 0, 260));
    const out = ease(span(t, dur - 240, dur));
    x += Math.round((1 - inn) * (W - x + 4) - out * (x + tw + 4));
  }
  // Title: 14 px tall at scale 2 plus a 2 px outline; the subtitle sits 3 px below
  // the outline so the two never touch.
  const y = 30;
  ctx.fillStyle = PAL[C.ink];
  ctx.fillRect(0, y - 4, W, 31);
  ctx.fillStyle = PAL[colour];
  ctx.fillRect(0, y - 6, W, 2);
  ctx.fillRect(0, y + 27, W, 2);
  drawTextOutlined(ctx, text, x, y, colour, C.ink, 2);
  const sub = SUB[tierId];
  drawText(ctx, sub, x + ((tw - measureText(sub)) >> 1), y + 18, C.white);
}

/** Streaks radiating from the vanishing point, moving outward with time. */
function speedLines(ctx, t, colour, count = 18) {
  ctx.fillStyle = PAL[colour];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + i * 0.7;
    const ca = Math.cos(a), sa = Math.sin(a) * 0.6;
    const phase = ((t / 350 + i * 0.37) % 1);
    for (let k = 0; k < 4; k++) {
      const r = 60 + (phase + k * 0.04) * 200;
      const x = Math.round(160 + ca * r), y = Math.round(HORIZON + 10 + sa * r);
      if (y > 12 && y < H) ctx.fillRect(x, y, 2, 1);
    }
  }
}

// One 2x2 checker pattern per colour and phase, made once per context. Filling with
// it is a single fillRect instead of ~27k one-pixel rects per frame.
const ditherPatterns = new WeakMap();
function ditherPattern(ctx, colour, odd) {
  let byCtx = ditherPatterns.get(ctx);
  if (!byCtx) { byCtx = new Map(); ditherPatterns.set(ctx, byCtx); }
  const key = colour * 2 + odd;
  if (byCtx.has(key)) return byCtx.get(key);
  let pat = null;
  const doc = globalThis.document;
  if (doc && typeof ctx.createPattern === 'function') {
    const c = doc.createElement('canvas');
    c.width = 2; c.height = 2;
    const g = c.getContext('2d');
    g.fillStyle = PAL[colour];
    // Pixel (x, y) is lit when (x + y + phase) is even, as in the per-pixel version.
    if (odd) { g.fillRect(1, 0, 1, 1); g.fillRect(0, 1, 1, 1); } else { g.fillRect(0, 0, 1, 1); g.fillRect(1, 1, 1, 1); }
    pat = ctx.createPattern(c, 'repeat');
  }
  byCtx.set(key, pat);
  return pat;
}

/** Checkerboard tint over the whole screen (keeps strict palette colours). */
function dither(ctx, colour, phase) {
  const odd = phase & 1;
  const pat = ditherPattern(ctx, colour, odd);
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 12, W, H - 12);
    return;
  }
  ctx.fillStyle = PAL[colour];
  for (let y = 12; y < H; y++) {
    for (let x = (y + phase) % 2; x < W; x += 2) ctx.fillRect(x, y, 1, 1);
  }
}

export const EFFECTS = {
  barriers: {
    duration: 2400,
    pose(t) {
      const slide = ease(span(t, 0, 560));
      const hit = t >= 560;
      const shake = hit ? Math.max(0, 6 * (1 - (t - 560) / 600)) : 0;
      return {
        carDX: 104 * slide,
        carAngle: 0.55 * slide + (hit ? 0.25 * ease(span(t, 560, 900)) : 0),
        speedMul: hit ? 0 : 1 - slide * 0.6,
        shake,
        flash: t >= 560 && t < 620 ? C.white : null,
        wall: true,
        flags: t > 700 ? 'yellow' : null,
      };
    },
    still: { carDX: 104, carAngle: 0.8, speedMul: 0, wall: true, flags: 'yellow' },
    emit(t, dt, fx) {
      const { rng, emit, last } = fx;
      if (last < 560 && t >= 560) {
        for (let i = 0; i < 26; i++) emit({ kind: 'spark', x: W - 56, y: CAR_Y - 10, vx: (0.3 - rng.next()) * 160, vy: -40 - rng.next() * 140, g: 260, life: 400 + rng.next() * 400 });
        for (let i = 0; i < 3; i++) emit({ kind: 'tyre', x: W - 30 - i * 12, y: CAR_Y - 24, vx: 20 - rng.next() * 90, vy: -120 - rng.next() * 60, g: 320, life: 1200 });
      }
      if (t > 560 && rng.next() < dt / 70) emit({ kind: 'smoke', x: W - 60 - rng.next() * 30, y: CAR_Y - 6, vx: -10 - rng.next() * 12, vy: -16 - rng.next() * 10, g: 0, life: 1100, grow: 1.2 });
    },
    overlay(ctx, t, x) { if (t > 650 || x.reduced) drawBanner(ctx, 'barriers', x.reduced ? 1000 : t - 650, 1750, x.reduced); },
  },

  yellow: {
    duration: 1900,
    pose(t) {
      const lift = Math.sin(Math.PI * span(t, 0, 1900));
      return { speedMul: 1 - 0.45 * lift, flags: 'yellow', brake: t > 100 && t < 1300, lamp: C.yellow };
    },
    still: { flags: 'yellow', lamp: C.yellow },
    emit() {},
    overlay(ctx, t, x) { drawBanner(ctx, 'yellow', x.reduced ? 800 : t, 1900, x.reduced); },
  },

  oversteer: {
    duration: 2100,
    pose(t) {
      const env = 1 - ease(span(t, 1100, 2000));
      const ph = (t / 760) * Math.PI * 2;
      return {
        carAngle: 0.42 * Math.sin(ph) * env,
        carDX: 26 * Math.sin(ph - 0.6) * env,
        speedMul: 1 - 0.3 * env,
        shake: 0,
      };
    },
    still: { carAngle: 0.3, carDX: 14 },
    emit(t, dt, fx) {
      const { rng, emit, car } = fx;
      if (t < 1700 && rng.next() < dt / 28) {
        const side = rng.next() < 0.5 ? -1 : 1;
        emit({ kind: 'smoke', x: car.x + side * 16 + (rng.next() - 0.5) * 6, y: CAR_Y - 2, vx: side * (10 + rng.next() * 30), vy: -10 - rng.next() * 18, g: 0, life: 900 + rng.next() * 300, grow: 1.6 });
      }
    },
    overlay(ctx, t, x) { drawBanner(ctx, 'oversteer', x.reduced ? 800 : t, 2100, x.reduced); },
  },

  green: {
    duration: 1500,
    pose() { return { flags: 'green', lamp: C.green }; },
    still: { flags: 'green', lamp: C.green },
    emit() {},
    overlay(ctx, t, x) {
      if (!x.reduced) speedLines(ctx, t, C.green, 10);
      drawBanner(ctx, 'green', x.reduced ? 700 : t, 1500, x.reduced);
    },
  },

  latebraker: {
    duration: 2500,
    pose(t) {
      // AI car ahead (relative depth from the player), braking; we dive inside.
      const rel = 5200 * (1 - ease(span(t, 0, 1500))) - 900 * span(t, 1500, 2100);
      const dive = ease(span(t, 500, 1000)) * (1 - ease(span(t, 1700, 2300)));
      return {
        carDX: -54 * dive,
        carAngle: -0.12 * (ease(span(t, 500, 800)) - ease(span(t, 800, 1100))),
        ai: rel > -700 ? { rel, offset: 0.38, brake: t > 200 && t < 1700 } : null,
        speedLines: t > 400 && t < 2100 ? C.cyan : null,
      };
    },
    still: { ai: { rel: 300, offset: 0.38, brake: true }, carDX: -54 },
    emit() {},
    overlay(ctx, t, x) {
      if (x.state.speedLines != null) speedLines(ctx, t, C.cyan, 14);
      if (t > 1100 || x.reduced) drawBanner(ctx, 'latebraker', x.reduced ? 700 : t - 1100, 1400, x.reduced);
    },
  },

  purple: {
    duration: 1800,
    pose(t) {
      const pulse = Math.floor(t / 150) % 2 === 0 && t < 900;
      return { tint: pulse ? C.purple : null, speedLines: C.purple, flash: t < 50 ? C.purple : null };
    },
    still: { border: C.purple },
    emit() {},
    overlay(ctx, t, x) {
      if (!x.reduced) speedLines(ctx, t, C.purple, 22);
      drawBanner(ctx, 'purple', x.reduced ? 800 : t, 1800, x.reduced);
    },
  },

  eleven: {
    duration: 2600,
    pose(t) {
      return {
        flash: t < 60 ? C.white : t < 120 ? C.yellow : null,
        speedLines: C.yellow,
        tint: t > 120 && t < 600 && Math.floor(t / 120) % 2 ? C.yellow : null,
      };
    },
    still: { border: C.yellow },
    emit(t, dt, fx) {
      const { rng, emit } = fx;
      if (t < 2100 && rng.next() < dt / 45) {
        emit({ kind: 'sparkle', x: 20 + rng.next() * 280, y: 20 + rng.next() * 140, vx: 0, vy: -6, g: 0, life: 500 + rng.next() * 400 });
      }
    },
    overlay(ctx, t, x) {
      if (!x.reduced) speedLines(ctx, t, C.yellow, 24);
      const drop = x.reduced ? 1 : ease(span(t, 80, 480));
      const out = x.reduced ? 0 : ease(span(t, 2350, 2600));
      const text = 'ELEVEN TENTHS';
      const tw = measureText(text, 2);
      const bw = tw + 24, bh = 34;
      const bx = (W - bw) >> 1;
      const by = Math.round(-bh + drop * (20 + bh) - out * (20 + bh));
      ctx.fillStyle = PAL[C.ink];
      ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
      ctx.fillStyle = PAL[C.yellow];
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = PAL[C.orange];
      ctx.fillRect(bx, by + bh - 3, bw, 3);
      ctx.fillStyle = PAL[C.white];
      ctx.fillRect(bx, by, bw, 1);
      for (let i = 0; i < bw; i += 6) ctx.fillRect(bx + i, by + 2, 3, 1);
      drawText(ctx, text, bx + 12, by + 7, C.ink, 2);
      const sub = '11/10  +100 PTS';
      drawText(ctx, sub, bx + ((bw - measureText(sub)) >> 1), by + 23, C.ink);
    },
  },
};

export { dither };

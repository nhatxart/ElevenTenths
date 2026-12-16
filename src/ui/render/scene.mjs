// The racing scene: owns the canvas, the animation loop, the road camera,
// particles and the active tier effect, and composes all render layers.
import { PAL, C } from './palette.mjs';
import { TRACKS } from '../../engine/tracks.mjs';
import { TIERS } from '../../engine/tiers.mjs';
import { makeRng, hash32 } from '../../engine/rng.mjs';
import { trackArt } from './tracks-art.mjs';
import { bake, seriesClass, LIVERY } from './sprites.mjs';
import {
  W, H, CAR_Y, SEG_LEN, BLOCK, PLAYER_Z, buildRoad, drawRoad, drawProps, placeAt, drawScaled,
} from './road.mjs';
import { drawSkyline } from './skyline.mjs';
import { drawTopBar, drawMiniMap, drawSpeed } from './hud.mjs';
import { EFFECTS, dither } from './effects.mjs';

const MAX_V = 60 * SEG_LEN; // world units per second at full speed
const STEP = 1000 / 60;
const REDUCED_MS = 250;
const TIER_IDS = new Set(TIERS.map((t) => t.id));
const NO_POSE = Object.freeze({});
const PLAYER_BRAKE = Object.freeze({ ...LIVERY.player, l: C.white });

function prefersReducedMotion() {
  try { return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false; } catch { return false; }
}

/**
 * createScene(canvas, {track, series, reducedMotion, manual, hud})
 *   track: a TRACKS id; series: e.g. 'F1', 'WEC', 'MotoGP' (picks the car class).
 *   manual: true disables the requestAnimationFrame loop (for tests: use advance()).
 *   hud: false hides the top bar, mini map and speed (attract mode on the title).
 * The loop is allocation-free in steady state: per-frame scratch objects are reused.
 * Returns { setSpeed, setSector, playTier, setTowerColors, destroy, advance, renderFrame, carClass }.
 */
export function createScene(canvas, opts = {}) {
  const trackId = TRACKS.some((t) => t.id === opts.track) ? opts.track : TRACKS[0].id;
  const info = TRACKS.find((t) => t.id === trackId);
  const art = trackArt(trackId);
  const carClass = seriesClass(opts.series);
  const reduced = opts.reducedMotion ?? prefersReducedMotion();
  const manual = !!opts.manual;
  const hud = opts.hud !== false;

  canvas.width = W;
  canvas.height = H;
  canvas.style.imageRendering = 'pixelated';
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const st = {
    clock: 0, speed: reduced ? 0.7 : 0, target: 0.7, sector: 0, n: 7, sectorDist: 0,
    view: { block: 0, next: 0, pos: 0 }, skyX: 0, curve: 0,
    tower: [], fx: null, particles: [], pose: {}, carDX: 0, carAngle: 0,
  };
  let road = buildRoad(trackId, art, st.n);
  let raf = 0, last = 0, destroyed = false;

  // Scratch objects reused every frame.
  const emitParticle = (p) => { p.age = 0; st.particles.push(p); };
  const fxArgs = { rng: null, last: 0, emit: emitParticle, car: { x: 0 } };
  const overlayArgs = { reduced, state: NO_POSE };
  const topBar = { name: info.name, sector: 0, sectors: 7, tower: st.tower, clock: 0 };
  const miniMap = { trackId, points: art.outline, progress: 0, sectors: 7, tower: st.tower, clock: 0 };

  // ------------------------------------------------------------ simulation
  function finishFx() {
    const fx = st.fx;
    if (!fx) return;
    st.fx = null;
    clearTimeout(fx.timer);
    fx.resolve();
  }

  function step(dt) {
    st.clock += dt;
    let pose = NO_POSE;
    const fx = st.fx;
    if (fx) {
      const t = st.clock - fx.start;
      pose = reduced ? fx.def.still : fx.def.pose(t);
      if (!reduced) {
        fxArgs.rng = fx.rng;
        fxArgs.last = t - dt;
        fxArgs.car.x = W / 2 + st.carDX;
        fx.def.emit(t, dt, fxArgs);
      }
      if (t >= fx.duration) finishFx();
    }
    st.pose = pose;

    const want = st.target * (pose.speedMul ?? 1);
    const rate = want < st.speed ? 3 : 1.2;
    st.speed += (want - st.speed) * Math.min(1, (dt / 1000) * rate);
    if (!reduced) {
      const d = st.speed * MAX_V * (dt / 1000);
      st.view.pos += d;
      st.sectorDist += d;
      const len = BLOCK * SEG_LEN;
      while (st.view.pos >= len) { st.view.pos -= len; st.view.block = st.view.next; }
      st.skyX += st.curve * st.speed * dt * 0.03;
    }

    const k = Math.min(1, dt / 140);
    st.carDX = pose.carDX ?? st.carDX + (0 - st.carDX) * k;
    st.carAngle = pose.carAngle ?? st.carAngle + (0 - st.carAngle) * k;

    // Age and move particles, compacting dead ones out in place.
    const ps = st.particles;
    let alive = 0;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      p.age += dt;
      p.vy += (p.g || 0) * (dt / 1000);
      p.x += p.vx * (dt / 1000);
      p.y += p.vy * (dt / 1000);
      if (p.age < p.life) ps[alive++] = p;
    }
    ps.length = alive;
  }

  // ------------------------------------------------------------ rendering
  const flagLivery = (f) => LIVERY[f] ?? LIVERY.yellow;

  // Prop part lists are built once and reused (baked sprites are cached too).
  const propParts = new WeakMap();
  const postParts = new Map(); // '' (no flags) or flag colour -> [down, up]
  function postFor(flags, up) {
    let pair = postParts.get(flags);
    if (!pair) {
      pair = flags
        ? [false, true].map((u) => [
          { img: bake('post'), ox: -5 },
          { img: bake(u ? 'marshalA' : 'marshalB'), ox: 9 },
          { img: bake(u ? 'flagA' : 'flagB', flagLivery(flags)), ox: 17.5, oy: u ? -12 : -9 },
        ])
        : [0, 1].map(() => [{ img: bake('post'), ox: -5 }, { img: bake('marshalC'), ox: 9 }]);
      postParts.set(flags, pair);
    }
    return pair[up ? 1 : 0];
  }
  function resolveProp(prop) {
    if (prop.kind === 'post') {
      const flags = st.pose.flags || '';
      return postFor(flags, !!flags && (reduced || Math.floor(st.clock / 180) % 2 === 0));
    }
    let parts = propParts.get(prop);
    if (!parts) { parts = [{ img: bake(prop.kind, LIVERY.plain, !!prop.flip) }]; propParts.set(prop, parts); }
    return parts;
  }

  function drawParticle(p) {
    const f = p.age / p.life;
    if (p.kind === 'spark') {
      ctx.fillStyle = PAL[f < 0.5 ? C.white : C.yellow];
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
    } else if (p.kind === 'smoke') {
      const img = bake('smoke');
      const s = 1 + f * (p.grow || 1);
      if (f < 0.85 || Math.floor(p.age / 60) % 2) drawScaled(ctx, img, p.x, p.y, s);
    } else if (p.kind === 'tyre') {
      drawScaled(ctx, bake('tyre'), p.x, p.y, 2);
    } else if (p.kind === 'sparkle') {
      drawScaled(ctx, bake('sparkle'), p.x, p.y, f < 0.5 ? 1 : 2);
    }
  }

  function drawCar(img, x, y, angle) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (angle) ctx.rotate(angle);
    ctx.drawImage(img, -Math.round(img.width / 2), -img.height);
    ctx.restore();
  }

  function render() {
    const pose = st.pose;
    ctx.save();
    if (pose.shake && !reduced) {
      ctx.translate(Math.round(Math.sin(st.clock * 0.09) * pose.shake), Math.round(Math.cos(st.clock * 0.13) * pose.shake * 0.6));
    }
    drawSkyline(ctx, art, trackId, st.skyX, reduced ? 0 : st.clock);
    const frame = drawRoad(ctx, road, st.view);
    st.curve = frame.playerCurve;
    drawProps(ctx, frame, resolveProp);

    if (pose.wall) {
      const t = st.fx ? st.clock - st.fx.start : 1e9;
      const rel = reduced ? 0 : Math.max(0, 2600 * (1 - t / 560));
      const at = placeAt(frame, PLAYER_Z + rel, 1.05);
      if (at) drawScaled(ctx, bake('tyreWall'), at.x, at.y + 2, 2.2 * at.scale, H);
    }
    if (pose.ai) {
      const z = PLAYER_Z + pose.ai.rel;
      const at = placeAt(frame, z, pose.ai.offset);
      if (at) drawScaled(ctx, bake(carClass, pose.ai.brake ? LIVERY.aiBrake : LIVERY.ai), at.x, at.y, at.scale, at.clip);
    }
    const ps = st.particles;
    for (let i = 0; i < ps.length; i++) if (ps[i].kind === 'smoke') drawParticle(ps[i]);

    const bounce = !reduced && st.speed > 0.05 && Math.floor(st.clock / 70) % 2 ? 1 : 0;
    drawCar(bake(carClass, pose.brake ? PLAYER_BRAKE : LIVERY.player), W / 2 + st.carDX, CAR_Y - bounce, st.carAngle);
    for (let i = 0; i < ps.length; i++) if (ps[i].kind !== 'smoke') drawParticle(ps[i]);

    if (pose.lamp != null) drawLamp(pose.lamp);
    if (pose.tint != null) dither(ctx, pose.tint, Math.floor(st.clock / 50));
    if (pose.flash != null) { ctx.fillStyle = PAL[pose.flash]; ctx.fillRect(0, 12, W, H - 12); }
    if (pose.border != null) {
      ctx.fillStyle = PAL[pose.border];
      ctx.fillRect(0, 12, W, 3); ctx.fillRect(0, H - 3, W, 3);
      ctx.fillRect(0, 12, 3, H - 12); ctx.fillRect(W - 3, 12, 3, H - 12);
    }
    ctx.restore();

    if (st.fx) {
      overlayArgs.state = pose;
      st.fx.def.overlay(ctx, st.clock - st.fx.start, overlayArgs);
    }
    if (!hud) {
      // No top bar: extend the top sky band over the rows it would cover.
      ctx.fillStyle = PAL[art.sky[0][0]];
      ctx.fillRect(0, 0, W, 12);
      return;
    }
    topBar.sector = st.sector; topBar.sectors = st.n; topBar.tower = st.tower; topBar.clock = st.clock;
    drawTopBar(ctx, topBar);
    // The tier banner crosses the sky, so the mini map steps aside while an effect plays.
    if (!st.fx) {
      const f = 0.97 * (1 - Math.exp(-st.sectorDist / (BLOCK * SEG_LEN * 2)));
      miniMap.progress = (st.sector + f) / st.n; miniMap.sectors = st.n; miniMap.tower = st.tower; miniMap.clock = st.clock;
      drawMiniMap(ctx, miniMap);
    }
    drawSpeed(ctx, st.speed);
  }

  /** Digital marshalling light panel by the right-hand verge. */
  function drawLamp(colour) {
    const on = reduced || Math.floor(st.clock / 200) % 2 === 0;
    ctx.fillStyle = PAL[C.ink];
    ctx.fillRect(292, 90, 18, 14);
    ctx.fillRect(300, 104, 2, 20);
    ctx.fillStyle = PAL[on ? colour : C.navy];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) ctx.fillRect(294 + x * 2 + (y % 2), 92 + y * 3, 1, 2);
  }

  // ------------------------------------------------------------ loop
  function loop(now) {
    if (destroyed) return;
    const dt = last ? Math.min(50, now - last) : STEP;
    last = now;
    step(dt);
    render();
    raf = requestAnimationFrame(loop);
  }
  if (!manual) raf = requestAnimationFrame(loop);
  else render();

  // ------------------------------------------------------------ API
  return {
    carClass,
    reducedMotion: reduced,
    setSpeed(v) { st.target = Math.max(0, Math.min(1, Number(v) || 0)); },
    setSector(i, n = st.n) {
      n = Math.max(1, Math.floor(n));
      i = ((Math.floor(i) % n) + n) % n;
      if (n !== st.n) { st.n = n; road = buildRoad(trackId, art, n); st.view = { block: i, next: i, pos: 0 }; }
      else if (i === (st.sector + 1) % n) st.view.next = i; // drive on into the next block
      else st.view = { block: i, next: i, pos: 0 };
      st.sector = i;
      st.sectorDist = 0;
      canvas.setAttribute('aria-label', `${info.name}, sector ${i + 1} of ${n}`);
    },
    setTowerColors(ids) {
      st.tower = Array.from(ids ?? [], (id) => (TIER_IDS.has(id) ? id : null));
    },
    playTier(tierId) {
      finishFx();
      const def = EFFECTS[tierId];
      if (!def) return Promise.resolve();
      return new Promise((resolve) => {
        const duration = reduced ? REDUCED_MS : def.duration;
        st.fx = { def, start: st.clock, duration, resolve, rng: makeRng(hash32(tierId)) };
        st.particles.length = 0;
        // Safety net: a hidden tab pauses requestAnimationFrame; never leave callers hanging.
        if (!manual) st.fx.timer = setTimeout(() => { if (st.fx?.resolve === resolve) finishFx(); }, duration + 1500);
      });
    },
    /** Deterministic test hook: step the simulation by `ms` in fixed 60 Hz steps, then draw. */
    advance(ms) {
      let left = ms;
      while (left > 1e-6) { const dt = Math.min(STEP, left); step(dt); left -= dt; }
      render();
    },
    /** Draw the current state without advancing time. */
    renderFrame() { render(); },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      finishFx();
    },
  };
}

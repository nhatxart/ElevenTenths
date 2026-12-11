// Renders the 8-bit scene in headless Chromium and saves PNGs to output/art/:
// each tier effect mid-way, the idle scene per track (with mini map), one image
// per car class, a reduced-motion frame and a sprite sheet. Review them by eye.
// Usage: node scripts/art-check.mjs
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

// Playwright is installed globally (resolved via NODE_PATH), so load it with require.
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = join(ROOT, 'output', 'art');
const TYPES = { '.mjs': 'text/javascript', '.js': 'text/javascript', '.html': 'text/html' };

const PAGE = `<!doctype html><meta charset="utf-8"><style>
  body { margin: 0; background: #000; }
  canvas { width: 960px; height: 540px; image-rendering: pixelated; display: block; }
  #sheet { width: auto; height: auto; }
</style><canvas id="c"></canvas><script type="module">
  import { createScene } from '/src/ui/render/scene.mjs';
  import { SPRITES, bake, LIVERY } from '/src/ui/render/sprites.mjs';
  window.createScene = createScene;
  window.sheet = () => {
    const c = document.getElementById('c');
    c.width = 320; c.height = 180;
    const g = c.getContext('2d');
    g.fillStyle = '#4a4a57'; g.fillRect(0, 0, 320, 180);
    let x = 2, y = 2, rowH = 0;
    for (const name of Object.keys(SPRITES)) {
      const img = bake(name, name.startsWith('flag') ? LIVERY.yellow : ['open-wheel','prototype','gt','touring','bike','rally'].includes(name) ? LIVERY.player : LIVERY.plain);
      if (x + img.width > 318) { x = 2; y += rowH + 3; rowH = 0; }
      g.drawImage(img, x, y); x += img.width + 3; rowH = Math.max(rowH, img.height);
    }
  };
  window.ready = true;
</script>`;

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(PAGE); }
  const file = normalize(join(ROOT, path));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const errors = [];
const shots = [];

async function shot(name, setup) {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
  await page.goto(url);
  await page.waitForFunction(() => window.ready === true);
  await page.evaluate(setup);
  const file = join(OUT, `${name}.png`);
  await page.locator('#c').screenshot({ path: file });
  shots.push(file);
  await page.close();
}

const TOWER = ['purple', 'green', 'yellow', null, null, null, null];
// Mid-effect moments (ms after playTier) chosen to show each effect's key beat.
const TIER_AT = { barriers: 1150, yellow: 800, oversteer: 600, green: 700, latebraker: 1350, purple: 380, eleven: 1100 };

for (const [tier, at] of Object.entries(TIER_AT)) {
  await shot(`tier-${tier}`, `(() => {
    const s = createScene(document.getElementById('c'), { track: 'suzuka', series: 'F1', manual: true, reducedMotion: false });
    s.setTowerColors(${JSON.stringify(TOWER)}); s.setSector(3, 7); s.setSpeed(0.85);
    s.advance(2500); s.playTier(${JSON.stringify(tier)}); s.advance(${at});
  })()`);
}

const TRACK_IDS = ['suzuka', 'spa', 'monza', 'nordschleife', 'laguna', 'lemans', 'bathurst', 'interlagos'];
for (const [i, track] of TRACK_IDS.entries()) {
  await shot(`track-${track}`, `(() => {
    const s = createScene(document.getElementById('c'), { track: ${JSON.stringify(track)}, series: 'F1', manual: true, reducedMotion: false });
    s.setTowerColors(${JSON.stringify(TOWER)}); s.setSector(${i % 7}, 7); s.setSpeed(0.8);
    s.advance(${2200 + i * 700});
  })()`);
}

const CLASSES = { 'open-wheel': 'F1', prototype: 'WEC', gt: 'GTWC', touring: 'BTCC', bike: 'MotoGP', rally: 'WRC' };
for (const [cls, series] of Object.entries(CLASSES)) {
  await shot(`car-${cls}`, `(() => {
    const s = createScene(document.getElementById('c'), { track: 'spa', series: ${JSON.stringify(series)}, manual: true, reducedMotion: false });
    if (s.carClass !== ${JSON.stringify(cls)}) throw new Error('class mismatch ' + s.carClass);
    s.setSector(1, 7); s.setSpeed(0.7); s.advance(1800);
  })()`);
}

await shot('reduced-purple', `(() => {
  const s = createScene(document.getElementById('c'), { track: 'lemans', series: 'WEC', manual: true, reducedMotion: true });
  s.setTowerColors(${JSON.stringify(TOWER)}); s.setSector(3, 7);
  let done = false; s.playTier('purple').then(() => { done = true; });
  s.advance(120);
  window.__reducedDone = () => { s.advance(200); return done; };
})()`);

await shot('sprites', `window.sheet()`);

// Reduced motion resolves within 300 ms of simulated time; full effects within 1.2-2.6 s.
const page = await browser.newPage();
await page.goto(url);
await page.waitForFunction(() => window.ready === true);
const timing = await page.evaluate(async () => {
  const out = {};
  for (const reduced of [false, true]) {
    for (const tier of ['barriers', 'yellow', 'oversteer', 'green', 'latebraker', 'purple', 'eleven']) {
      const s = createScene(document.createElement('canvas'), { track: 'monza', manual: true, reducedMotion: reduced });
      let done = false;
      s.playTier(tier).then(() => { done = true; });
      let ms = 0;
      while (!done && ms < 5000) { s.advance(50); ms += 50; await Promise.resolve(); }
      out[`${tier}${reduced ? '/reduced' : ''}`] = ms;
      s.destroy();
    }
  }
  return out;
});
await page.close();

await browser.close();
server.close();

const bad = Object.entries(timing).filter(([k, ms]) => (k.endsWith('/reduced') ? ms > 300 : ms < 1200 || ms > 2650));
for (const f of shots) console.log('wrote', f.replace(ROOT, ''));
console.log('effect durations (ms):', JSON.stringify(timing));
if (errors.length || bad.length) {
  console.error('FAIL', errors, bad);
  process.exit(1);
}
console.log(`ok: ${shots.length} images`);

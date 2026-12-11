// End-to-end UI check in headless Chromium, fully offline and deterministic:
// the page runs in fixture mode (?fixture=1 → tests/fixtures/ui-fixture.mjs) and every
// non-local request is blocked. Screenshots go to output/ui/.
//   node scripts/ui-check.mjs
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { answersByPrompt } from '../tests/fixtures/ui-fixture.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'output', 'ui');
await mkdir(outDir, { recursive: true });

async function loadPlaywright() {
  try { return await import('playwright'); } catch { /* fall back to the global install */ }
  const { createRequire } = await import('node:module');
  const { execSync } = await import('node:child_process');
  const g = execSync('npm root -g').toString().trim();
  return createRequire(path.join(g, 'x.js'))('playwright');
}
const { chromium } = await loadPlaywright();

// ---------- inline static server ----------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png',
};
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(root, path.normalize(rel));
  if (!file.startsWith(root + path.sep)) { res.statusCode = 403; return res.end('no'); }
  try {
    const body = await readFile(file);
    res.setHeader('content-type', MIME[path.extname(file)] ?? 'application/octet-stream');
    res.end(body);
  } catch { res.statusCode = 404; res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const app = (hash = '') => `${base}/?fixture=1${hash}`;
const today = new Date().toISOString().slice(0, 10);

// ---------- tiny assertion log ----------
const results = [];
let failed = 0;
function check(name, ok, detail = '') {
  results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
  if (!ok) failed += 1;
  console.log(results.at(-1));
}
const shot = (page, name, opts = {}) => page.screenshot({ path: path.join(outDir, `${name}.png`), ...opts });

const browser = await chromium.launch();
const pageErrors = [];

async function newPage(viewport, extra = {}) {
  const context = await browser.newContext({ viewport, ...extra });
  // Offline guarantee: only the local server is reachable.
  await context.route('**/*', (route) => (route.request().url().startsWith(base) ? route.continue() : route.abort()));
  const page = await context.newPage();
  page.on('pageerror', (e) => pageErrors.push(`${viewport.width}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') pageErrors.push(`${viewport.width} console: ${m.text()}`); });
  return { context, page };
}

const prompt = (page) => page.locator('#prompt').innerText();
const answersFor = async (page) => {
  const p = (await prompt(page)).trim();
  const list = answersByPrompt[p];
  if (!list) throw new Error(`unknown fixture prompt: ${p}`);
  return list;
};
async function waitInput(page) {
  await page.waitForSelector('#answer:not([readonly])', { timeout: 10000 });
}
async function submit(page, text) {
  await page.fill('#answer', text);
  await page.press('#answer', 'Enter');
}
async function tierAfter(page) {
  await page.waitForSelector('.reveal', { timeout: 5000 });
  return (await page.locator('.reveal .tier-big').innerText()).trim();
}

/**
 * Play a solo lap. plan(i, answers) returns { wrong?, text } or 'pass'.
 * Returns the tier labels seen.
 */
async function playLap(page, plan, { shots = {} } = {}) {
  const tiers = [];
  await page.waitForSelector('[data-screen=sector]', { timeout: 15000 });
  for (let i = 0; ; i++) {
    await page.waitForSelector('#answer', { timeout: 10000 });
    if (i === 0 && shots.preview) await shot(page, shots.preview);
    await waitInput(page);
    const answers = await answersFor(page);
    const step = plan(i, answers);
    if (i === 0 && shots.input) {
      await page.fill('#answer', step === 'pass' ? '' : step.text.slice(0, 4));
      await shot(page, shots.input);
    }
    if (step === 'pass') {
      await page.click('.pass');
    } else {
      if (step.wrong) {
        await submit(page, step.wrong);
        await page.waitForFunction(() => /No match/.test(document.querySelector('.feedback')?.textContent ?? ''));
        check(`rejects wrong answer "${step.wrong}" and allows a retry`, await page.locator('#answer:not([readonly])').count() === 1);
      }
      await submit(page, step.text);
    }
    const tier = await tierAfter(page);
    tiers.push(tier);
    if (shots.reveal && shots.revealAt === i) {
      await page.locator('details.answers').evaluate((d) => { d.open = true; });
      await page.waitForTimeout(700); // let the tier effect play into frame
      await shot(page, shots.reveal, { fullPage: true });
    }
    const next = page.locator('button.next');
    const label = await next.innerText();
    await next.click();
    if (/Chequered/.test(label)) break;
  }
  await page.waitForSelector('[data-screen=flag]', { timeout: 10000 });
  return tiers;
}

try {
  // ================= 1. Daily at 1280x800 =================
  const desk = await newPage({ width: 1280, height: 800 });
  let page = desk.page;
  await page.goto(app('#'));
  await page.waitForSelector('[data-screen=title]');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await shot(page, '01-title-desktop');
  check('title screen shows today\'s daily', (await page.locator('.daily-card').innerText()).includes(today));

  await page.click('[data-act=play-daily]');
  const deskTiers = await playLap(page, (i, a) => {
    if (i === 0) return { wrong: 'Zzyzx Nobody', text: a.at(-1) }; // the gem
    if (i === 1) return { text: a[0].toUpperCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '') }; // most popular, no accents
    if (i === 2) return 'pass';
    return { text: a[Math.floor(a.length / 2)] };
  }, { shots: { preview: '02-sector-preview-desktop', input: '03-sector-input-desktop', reveal: '04-reveal-desktop', revealAt: 0 } });
  check('gem answer scores Eleven Tenths', /Eleven Tenths/.test(deskTiers[0]), deskTiers[0]);
  check('popular answer typed in caps without accents scores Yellow', /Yellow Sector/.test(deskTiers[1]), deskTiers[1]);
  check('pass scores Into the Barriers', /Into the Barriers/.test(deskTiers[2]), deskTiers[2]);
  check('7 sectors played', deskTiers.length === 7, String(deskTiers.length));

  const share = await page.locator('#share-text').innerText();
  check('share text names the daily', share.startsWith(`ElevenTenths ${today} · `), share.split('\n')[0]);
  const m = /#r=(\S+)/.exec(share);
  check('share text carries a #r= result link on this origin', !!m && share.includes(`${base}/#r=`));
  const emojiRow = share.split('\n')[1] ?? '';
  check('share row starts with ✨ and has 7 tiers', emojiRow.startsWith('✨') && [...emojiRow].length === 7, emojiRow);
  check('share text has no answers by default', !share.includes(deskTiers[0]) && !/Denny|Hulme/.test(share));
  await page.fill('#share-name', 'Nhat');
  const share2 = await page.locator('#share-text').innerText();
  await page.check('#share-answers');
  const share3 = await page.locator('#share-text').innerText();
  check('include-my-answers makes a longer result code', share3.length > share2.length);
  await page.uncheck('#share-answers');
  const resultCode = /#r=(\S+)/.exec(await page.locator('#share-text').innerText())[1];
  check('challenge-a-friend link points at the daily', (await page.getAttribute('#challenge-link', 'href')).endsWith(`#d=${today}`));
  check('lap recorded note shows', await page.locator('.note.ok').count() === 1);
  await page.evaluate(() => document.fonts.ready);
  await shot(page, '05-flag-desktop', { fullPage: true });

  // Replaying the daily is practice.
  await page.goto(app('#'));
  await page.waitForSelector('[data-screen=title]');
  await page.evaluate((d) => { location.hash = `#d=${d}`; }, today);
  await page.waitForSelector('[data-screen=sector]', { timeout: 15000 });
  check('replaying the daily is marked practice', await page.locator('.lap-strip .badge').innerText() === 'Practice');
  await page.goto(app('#'));
  await page.waitForSelector('[data-screen=title]');
  check('title shows the lap as set', (await page.locator('.daily-card').innerText()).includes('Lap set'));

  // Other screens render.
  for (const [hash, sel, name] of [['#garage', 'garage', '06-garage'], ['#build', 'build', '07-build'], ['#settings', 'settings', '08-settings'], ['#about', 'about', '09-about']]) {
    await page.goto(app(hash));
    await page.waitForSelector(`[data-screen=${sel}]`);
    await shot(page, name, { fullPage: true });
  }
  await page.goto(app('#garage'));
  await page.waitForSelector('[data-screen=garage]');
  check('garage counts one recorded lap and a 1-day streak', (await page.locator('.tile .big').allInnerTexts()).slice(0, 2).join(',') === '1,1');
  check('builder produces a c1 code', /^c1\./.test(await (await page.goto(app('#build')), page.locator('#build-code')).innerText()));

  // ================= 2. Friend's #r= link at 390x844 =================
  const phone = await newPage({ width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  page = phone.page;
  await page.goto(app(`#r=${resultCode}`));
  await page.waitForSelector('[data-screen=friend]');
  await page.evaluate(() => document.fonts.ready);
  const intro = await page.locator('.friend-line').innerText();
  check('friend intro reads "<name> — <lap> at <track> · Race them"', /^Nhat — \d:\d\d\.\d{3} at .+ · Race them$/.test(intro.replace(/\s+/g, ' ').trim()), intro);
  await shot(page, '10-friend-intro-mobile');
  await page.click('[data-act=race]');
  await playLap(page, (i, a) => (i === 1 ? 'pass' : { text: a[Math.min(a.length - 1, 2 + i)] }),
    { shots: { preview: '11-sector-preview-mobile', input: '12-sector-input-mobile', reveal: '13-reveal-mobile', revealAt: 0 } });
  const rows = await page.locator('table.tower tbody tr').count();
  check('timing tower shows both results', rows === 2, `${rows} rows`);
  check('tower has the friend row', (await page.locator('table.tower').innerText()).includes('Nhat'));
  await page.locator('table.tower').scrollIntoViewIfNeeded();
  await shot(page, '14-flag-mobile', { fullPage: true });
  await page.locator('table.tower').screenshot({ path: path.join(outDir, '15-tower-mobile.png') });
  await page.goto(app(`#tower=${resultCode}`));
  await page.waitForSelector('[data-screen=tower]');
  check('#tower= route lists the friend and you', await page.locator('table.tower tbody tr').count() === 2);
  await shot(page, '16-tower-route-mobile', { fullPage: true });

  // ================= 3. Race night, 2 players, collisions on =================
  const night = await newPage({ width: 1280, height: 800 });
  page = night.page;
  await page.goto(app('#night'));
  await page.waitForSelector('[data-screen=night-setup]');
  const names = page.locator('input.player-name');
  await names.nth(0).fill('Ana');
  await names.nth(1).fill('Ben');
  await page.check('input[name=lap][value=q3]');
  await page.check('#collisions');
  await shot(page, '17-night-setup');
  await page.click('[data-act=start-night]');
  await page.waitForSelector('[data-screen=night]', { timeout: 15000 });
  let sectorCount = 0;
  for (let s = 0; ; s++) {
    for (let p = 0; p < 2; p++) {
      await page.waitForSelector('[data-act=ready]');
      if (s === 0 && p === 0) await shot(page, '18-night-curtain');
      await page.click('[data-act=ready]');
      await waitInput(page);
      const a = await answersFor(page);
      if (s === 0) await submit(page, a[1]); // both give the same answer: collision
      else if (s === 1) await submit(page, a[p === 0 ? 0 : a.length - 1]);
      else if (p === 0) await page.click('.pass');
      else await submit(page, a[3]);
      if (p === 0) {
        await page.waitForSelector('[data-act=locked]');
        check(`sector ${s + 1}: player 1's answer is hidden before the reveal`, !(await page.locator('.play-panel').innerText()).includes(a[1]) || s !== 0);
        await page.click('[data-act=locked]');
      }
    }
    await page.waitForSelector('.night-reveal');
    sectorCount += 1;
    if (s === 0) {
      const collided = await page.locator('.reveal-table tr.collided').count();
      check('collision halves both players', collided === 2, `${collided} collided rows`);
      const pts = await page.locator('.reveal-table tbody td.num').allInnerTexts();
      check('collided points are equal and halved', pts.length === 2 && pts[0] === pts[1] && /½/.test(pts[0]), pts.join(' | '));
      await page.locator('.night-reveal details.answers').evaluate((d) => { d.open = true; });
      await page.waitForTimeout(600);
      await shot(page, '19-night-reveal', { fullPage: true });
    }
    const label = await page.locator('button.next').innerText();
    await page.click('button.next');
    if (/Podium/.test(label)) break;
  }
  check('race night played 3 sectors', sectorCount === 3);
  await page.waitForSelector('[data-screen=podium]');
  const nightShare = await page.locator('#share-text').innerText();
  check('combined share text lists both players', nightShare.includes('Ana') && nightShare.includes('Ben'), nightShare.split('\n')[0]);
  check('podium tower shows 2 rows', await page.locator('table.tower tbody tr').count() === 2);
  await shot(page, '20-night-podium', { fullPage: true });

  // ================= 4. Damaged links and red flag =================
  page = phone.page;
  for (const bad of ['#r=garbage', '#c=c1.zz.ff.999.1.1', '#d=2026-13-45']) {
    await page.goto(app(bad));
    await page.waitForSelector('[data-screen=message]');
    check(`${bad} shows the damaged-link message`, (await page.locator('[data-screen=message] h1').innerText()) === 'That link looks damaged');
  }
  await page.goto(app('#r=garbage'));
  await page.waitForSelector('[data-screen=message]');
  await shot(page, '21-damaged-link-mobile');

  const off = await newPage({ width: 390, height: 844 }, { isMobile: true, hasTouch: true });
  // Live (non-fixture) mode: load the app, then drop the network and start the daily.
  await off.page.goto(`${base}/#`);
  await off.page.waitForSelector('[data-screen=title]');
  await off.context.setOffline(true);
  await off.page.evaluate((d) => { location.hash = `#d=${d}`; }, today);
  await off.page.waitForSelector('[data-screen=redflag]', { timeout: 10000 });
  check('offline shows the red flag screen with Retry', await off.page.locator('[data-act=retry]').count() === 1);
  await shot(off.page, '22-red-flag-mobile');

  check('no page errors', pageErrors.length === 0, pageErrors.slice(0, 5).join(' || '));
} catch (e) {
  check('ui-check ran to completion', false, e.stack?.split('\n').slice(0, 3).join(' ') ?? String(e));
} finally {
  await browser.close();
  server.close();
}

console.log(`\n${results.length - failed}/${results.length} checks passed. Screenshots: ${path.relative(root, outDir)}/`);
process.exit(failed ? 1 : 0);

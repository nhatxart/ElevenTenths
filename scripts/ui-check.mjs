// End-to-end UI check in headless Chromium, fully offline and deterministic:
// the page runs in fixture mode (?fixture=1 → tests/fixtures/ui-fixture.mjs) and every
// non-local request is blocked. Screenshots go to output/ui/.
//   node scripts/ui-check.mjs
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { answersByPrompt } from '../tests/fixtures/ui-fixture.mjs';
import { encodeResult } from '../src/engine/codes.mjs';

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
  await page.waitForSelector('#answer[data-mode=answer]', { timeout: 10000 });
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
async function playLap(page, plan, { shots = {}, enterForNext = false, checkPreview = false } = {}) {
  const tiers = [];
  await page.waitForSelector('[data-screen=sector]', { timeout: 15000 });
  await page.click('[data-act=lights]');
  check('Lights out tap focuses the answer box (iOS keyboard needs a gesture)', await page.evaluate(() => document.activeElement?.id === 'answer'));
  for (let i = 0; ; i++) {
    await page.waitForSelector('#answer', { timeout: 10000 });
    if (i === 0 && shots.preview) await shot(page, shots.preview);
    if (i === 0 && checkPreview) {
      await page.waitForSelector('#answer[data-mode=preview]');
      await page.fill('#answer', 'early');
      await page.press('#answer', 'Enter');
      const fb = await page.locator('.feedback').innerText();
      check('submits during the preview are ignored; the box stays editable', /Wait for the lights/.test(fb) && await page.locator('#answer[data-mode=preview]:not([readonly]):not([disabled])').count() === 1, fb);
      await page.fill('#answer', 'early head start');
    }
    await waitInput(page);
    if (i === 0 && checkPreview) {
      check('text typed during the preview is cleared when the clock starts, and focus stays',
        await page.inputValue('#answer') === '' && await page.evaluate(() => document.activeElement?.id === 'answer'));
    }
    if (i === 1) check('the answer box keeps focus between sectors', await page.evaluate(() => document.activeElement?.id === 'answer'));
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
        check(`rejects wrong answer "${step.wrong}" and allows a retry`, await page.locator('#answer[data-mode=answer]').count() === 1);
      }
      await submit(page, step.text);
    }
    const tier = await tierAfter(page);
    tiers.push(tier);
    if (i === 0 && checkPreview) {
      // A double Enter / key repeat right after answering must not skip the reveal.
      await page.press('#answer', 'Enter');
      await page.waitForTimeout(50);
      check('Enter right after the reveal appears is ignored (reveal guard)', await page.locator('.reveal').count() === 1 && await page.locator('#prompt').count() === 0);
    }
    if (shots.reveal && shots.revealAt === i) {
      await page.locator('details.answers').evaluate((d) => { d.open = true; });
      await page.waitForTimeout(700); // let the tier effect play into frame
      await shot(page, shots.reveal, { fullPage: true });
    }
    const next = page.locator('button.next');
    const label = await next.innerText();
    if (enterForNext) {
      await page.waitForTimeout(650); // past the reveal guard
      await page.press('#answer', 'Enter'); // keyboard "go" advances; the keyboard stays up
    }
    else await next.click();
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
  }, { checkPreview: true, shots: { preview: '02-sector-preview-desktop', input: '03-sector-input-desktop', reveal: '04-reveal-desktop', revealAt: 0 } });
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
  await page.fill('#share-name', 'Driver A');
  await page.press('#share-name', 'Tab'); // change event saves the name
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
  const phone = await newPage({ width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  page = phone.page;
  await page.goto(app(`#r=${resultCode}`));
  await page.waitForSelector('[data-screen=friend]');
  await page.evaluate(() => document.fonts.ready);
  const intro = await page.locator('.friend-line').innerText();
  check('friend intro reads "<name> — <lap> at <track> · Race them"', /^Driver A — \d:\d\d\.\d{3} at .+ · Race them$/.test(intro.replace(/\s+/g, ' ').trim()), intro);
  await shot(page, '10-friend-intro-mobile');
  await page.click('[data-act=race]');
  await playLap(page, (i, a) => (i === 1 ? 'pass' : { text: a[Math.min(a.length - 1, 2 + i)] }),
    { enterForNext: true, shots: { preview: '11-sector-preview-mobile', input: '12-sector-input-mobile', reveal: '13-reveal-mobile', revealAt: 0 } });
  const rows = await page.locator('table.tower tbody tr').count();
  check('timing tower shows both results', rows === 2, `${rows} rows`);
  check('tower has the friend row', (await page.locator('table.tower').innerText()).includes('Driver A'));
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
  await names.nth(0).fill('Driver B');
  await names.nth(1).fill('Driver C');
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
      if (s === 0 && p === 1) {
        // Keyboard-only: the curtain button has focus and Enter opens the turn (after the guard).
        check('race night: "I\'m X — go" gets keyboard focus', await page.evaluate(() => document.activeElement?.dataset.act === 'ready'));
        await page.waitForTimeout(650);
        await page.keyboard.press('Enter');
        await waitInput(page);
        check('race night: Enter on "go" focuses the answer box', await page.evaluate(() => document.activeElement?.id === 'answer'));
      } else {
        await page.click('[data-act=ready]');
        await waitInput(page);
      }
      const a = await answersFor(page);
      let typed = '';
      if (s === 0) typed = a[1]; // both give the same answer: collision
      else if (s === 1) typed = a[p === 0 ? 0 : a.length - 1];
      else if (p !== 0) typed = a[3];
      if (typed) await submit(page, typed); else await page.click('.pass');
      if (p === 0) {
        await page.waitForSelector('[data-act=locked]');
        const visible = await page.locator('.play-panel').innerText();
        const box = await page.inputValue('#answer');
        check(`sector ${s + 1}: player 1's answer is hidden before the reveal`, box === '' && !/Sector|Barriers|\+\d/.test(visible) && (!typed || !visible.includes(typed)), box || visible.replace(/\s+/g, ' ').slice(0, 60));
        if (s === 0) {
          check('race night: "Hide & pass" gets keyboard focus', await page.evaluate(() => document.activeElement?.dataset.act === 'locked'));
          await page.keyboard.press('Enter'); // a doubled Enter from answering: ignored
          await page.waitForTimeout(50);
          check('race night: an Enter right after locking in does not pass the device', await page.locator('[data-act=locked]').count() === 1);
          await page.waitForTimeout(650);
          await page.keyboard.press('Enter');
        } else {
          await page.click('[data-act=locked]');
        }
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
  check('combined share text lists both players', nightShare.includes('Driver B') && nightShare.includes('Driver C'), nightShare.split('\n')[0]);
  check('podium tower shows 2 rows', await page.locator('table.tower tbody tr').count() === 2);
  await shot(page, '20-night-podium', { fullPage: true });

  // ================= 3b. Fix round 1: rules and edge cases =================
  page = desk.page;
  // Own result link on the device that set it: shown, not saved as a friend.
  await page.goto(app(`#r=${resultCode}`));
  await page.waitForSelector('[data-screen=friend]');
  check('own result link is recognised and not saved as a friend', /your own result link/.test(await page.locator('[data-screen=friend]').innerText())
    && await page.evaluate(() => globalThis.__eleventenths.ctx.store.friends.list().length) === 0);
  check('share link carries an ownership tag', /&k=[a-z0-9]{8}$/.test(resultCode), resultCode.slice(-14));
  // Same code (same name and tiers) from another device has another tag: that's a friend.
  await page.goto(app(`#r=${resultCode.replace(/&k=.*$/, '&k=zz9zz9zz')}`));
  await page.waitForSelector('[data-screen=friend]');
  check('same name and tiers with another device\'s tag is a friend, not you', !/your own result link/.test(await page.locator('[data-screen=friend]').innerText())
    && await page.evaluate(() => globalThis.__eleventenths.ctx.store.friends.list().length) === 1);
  await page.evaluate(() => globalThis.__eleventenths.ctx.store.friends.clear());
  // Future dailies are blocked on every route.
  const future = encodeResult({ challenge: 'd.2099-01-01', name: 'Driver B', tiers: [1, 1, 1, 1, 1, 1, 1] });
  for (const hash of ['#d=2099-01-01', '#c=d.2099-01-01', `#r=${future}`]) {
    await page.goto(app(hash));
    await page.waitForSelector('[data-screen=message]');
    check(`${hash.slice(0, 16)} future daily shows "Not out yet"`, (await page.locator('[data-screen=message] h1').innerText()) === 'Not out yet');
  }
  // A result whose sector count doesn't match its challenge is damaged.
  await page.goto(app(`#r=${encodeResult({ challenge: `d.${today}`, name: 'Driver B', tiers: [1, 2, 3] })}`));
  await page.waitForSelector('[data-screen=message]');
  check('result with the wrong sector count shows the damaged-link message', (await page.locator('[data-screen=message] h1').innerText()) === 'That link looks damaged');
  // Mute button keeps a fixed label; aria-pressed carries the state.
  await page.goto(app('#'));
  await page.waitForSelector('[data-screen=title]');
  await page.click('#mute');
  check('mute button: fixed label, aria-pressed toggles', await page.getAttribute('#mute', 'aria-label') === 'Mute sound' && await page.getAttribute('#mute', 'aria-pressed') === 'true');
  await page.click('#mute');
  // In-app reduced motion sets a class on <html>.
  await page.goto(app('#settings'));
  await page.waitForSelector('[data-screen=settings]');
  await page.check('#set-motion');
  check('reduced-motion setting toggles the html class', await page.evaluate(() => document.documentElement.classList.contains('reduced-motion')));
  await page.uncheck('#set-motion');

  // Leaving a daily mid-lap still uses it up.
  const quit = await newPage({ width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await quit.page.goto(app(`#d=${today}`));
  await quit.page.waitForSelector('[data-act=lights]', { timeout: 15000 });
  await quit.page.click('[data-act=lights]');
  await quit.page.waitForSelector('#answer[data-mode=preview]', { timeout: 10000 });
  await quit.page.goto(app('#')); // walk away while sector 1's prompt is on screen (preview)
  await quit.page.waitForSelector('[data-screen=title]');
  const card = await quit.page.locator('.daily-card').innerText();
  check('a daily left during sector 1\'s preview is recorded with Barriers and said so on the title', /Lap set/.test(card) && /Left unfinished/.test(card), card.replace(/\s+/g, ' ').slice(0, 90));
  await shot(quit.page, '23-title-abandoned-mobile');
  await quit.page.evaluate((d) => { location.hash = `#d=${d}`; }, today);
  await quit.page.waitForSelector('[data-screen=sector]', { timeout: 15000 });
  check('replaying an abandoned daily is practice', await quit.page.locator('.lap-strip .badge').innerText() === 'Practice');

  // Two tabs: a lap under way in one is not settled by the other.
  const mt = await newPage({ width: 390, height: 844 });
  const tabA = mt.page;
  const tabB = await mt.context.newPage();
  tabB.on('pageerror', (e) => pageErrors.push(`tabB: ${e.message}`));
  await tabA.goto(app(`#d=${today}`));
  await tabA.click('[data-act=lights]', { timeout: 15000 });
  await tabA.waitForSelector('#answer[data-mode=answer]', { timeout: 10000 });
  await tabB.goto(app('#'));
  await tabB.waitForSelector('[data-screen=title]');
  const cardB = await tabB.locator('.daily-card').innerText();
  check('another tab does not settle a lap still in progress', /another tab/.test(cardB) && !/Lap set/.test(cardB)
    && await tabB.evaluate(() => globalThis.__eleventenths.ctx.store.history.list().length) === 0, cardB.replace(/\s+/g, ' ').slice(0, 90));
  check('the playing tab keeps its heartbeat on the started marker', await tabA.evaluate((c) => Number.isFinite(globalThis.__eleventenths.ctx.store.daily.get(c)?.beat), `d.${today}`));
  await shot(tabB, '24-title-other-tab-mobile');

  // Choosing today's daily for race night uses up the solo daily.
  const nd = await newPage({ width: 1280, height: 800 });
  await nd.page.goto(app('#night'));
  await nd.page.waitForSelector('[data-screen=night-setup]');
  check('race night labels the daily as using up the solo daily', /uses up/.test(await nd.page.locator('fieldset.choices').innerText()));
  await nd.page.click('[data-act=start-night]');
  await nd.page.waitForSelector('[data-screen=night]', { timeout: 15000 });
  await nd.page.goto(app('#'));
  await nd.page.waitForSelector('[data-screen=title]');
  check('title says the daily was used in race night', /race night/i.test(await nd.page.locator('.daily-card').innerText()));

  // #tower= shows codes without saving them.
  const tw = await newPage({ width: 390, height: 844 });
  await tw.page.goto(app(`#tower=${resultCode}`));
  await tw.page.waitForSelector('[data-screen=tower]');
  check('#tower= shows the pasted result', await tw.page.locator('table.tower tbody tr').count() === 1);
  check('#tower= does not persist codes', await tw.page.evaluate(() => globalThis.__eleventenths.ctx.store.friends.list().length) === 0);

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
  await off.page.goto(`${base}/#night`);
  await off.page.waitForSelector('[data-screen=night-setup]');
  await off.context.setOffline(true);
  await off.page.click('[data-act=start-night]'); // today's daily, but the warm-up red-flags
  await off.page.waitForSelector('[data-screen=redflag]', { timeout: 10000 });
  await off.page.evaluate(() => { location.hash = '#'; });
  await off.page.waitForSelector('[data-screen=title]');
  check('a race-night daily that red-flags in the warm-up does not use up the solo daily',
    await off.page.locator('[data-act=play-daily]').count() === 1 && !/race night/i.test(await off.page.locator('.daily-card').innerText()));
  await off.page.evaluate((d) => { location.hash = `#d=${d}`; }, today);
  await off.page.waitForSelector('[data-screen=redflag]', { timeout: 10000 });
  check('offline shows the red flag screen with Retry', await off.page.locator('[data-act=retry]').count() === 1);
  await shot(off.page, '22-red-flag-mobile');

  // ?fixture=1 where tests/ isn't deployed (GitHub Pages): no crash, live data instead.
  const pages = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await pages.route('**/*', (route) => {
    const u = route.request().url();
    if (!u.startsWith(base)) return route.abort();
    if (u.includes('/tests/')) return route.fulfill({ status: 404, body: 'not found' });
    return route.continue();
  });
  const pg = await pages.newPage();
  const pgErrors = [];
  pg.on('pageerror', (e) => pgErrors.push(e.message));
  await pg.goto(app(`#d=${today}`));
  await pg.waitForSelector('[data-screen=redflag], [data-screen=sector]', { timeout: 20000 });
  check('?fixture=1 without the fixture falls back to live data (no crash)', pgErrors.length === 0
    && await pg.evaluate(() => globalThis.__eleventenths.ctx.fixture === false), pgErrors.join(' | '));
  await pages.close();

  check('no page errors', pageErrors.length === 0, pageErrors.slice(0, 5).join(' || '));
} catch (e) {
  check('ui-check ran to completion', false, e.stack?.split('\n').slice(0, 3).join(' ') ?? String(e));
} finally {
  await browser.close();
  server.close();
}

console.log(`\n${results.length - failed}/${results.length} checks passed. Screenshots: ${path.relative(root, outDir)}/`);
process.exit(failed ? 1 : 0);

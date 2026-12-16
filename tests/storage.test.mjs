import test from 'node:test';
import assert from 'node:assert/strict';
import { createStorage, memoryStorage, DEFAULT_SETTINGS, STALE_MS } from '../src/ui/storage.mjs';
import { encodeResult } from '../src/engine/codes.mjs';

const fresh = () => {
  const local = memoryStorage();
  const session = memoryStorage();
  return { local, session, s: createStorage({ local, session }) };
};
const lap = (challenge, date, extra = {}) => ({ challenge, date, track: 'suzuka', lapMs: 95000, tiers: [1, 3, 5], ...extra });

test('settings: defaults, merge and name cap', () => {
  const { s } = fresh();
  assert.deepEqual(s.loadSettings(), DEFAULT_SETTINGS);
  s.saveSettings({ mute: true, name: '  Alexandrina Longname ' });
  const got = s.loadSettings();
  assert.equal(got.mute, true);
  assert.equal(got.name, 'Alexandrina', 'capped at 12 then trimmed');
  assert.equal(got.reducedMotion, false);
});

test('settings survive corrupted JSON', () => {
  const { local, s } = fresh();
  local.setItem('et:settings', '{nope');
  assert.deepEqual(s.loadSettings(), DEFAULT_SETTINGS);
});

test('history: a daily records once, replays are practice; custom always records', () => {
  const { s } = fresh();
  assert.deepEqual(s.history.add(lap('d.2026-12-11', '2026-12-11')), { recorded: true, practice: false });
  assert.deepEqual(s.history.add(lap('d.2026-12-11', '2026-12-11', { lapMs: 90000 })), { recorded: false, practice: true });
  assert.equal(s.history.played('d.2026-12-11'), true);
  assert.equal(s.history.played('d.2026-12-10'), false);
  const custom = 'c1.abc.7.111.3.0';
  assert.equal(s.history.add(lap(custom, '2026-12-11')).recorded, true);
  assert.equal(s.history.add(lap(custom, '2026-12-11')).recorded, true);
  assert.equal(s.history.list().length, 3);
});

test('history rejects malformed entries', () => {
  const { s } = fresh();
  assert.equal(s.history.add(lap('garbage', '2026-12-11')).recorded, false);
  assert.equal(s.history.add(lap('d.2026-12-11', 'yesterday')).recorded, false);
  assert.equal(s.history.add(lap('d.2026-12-11', '2026-12-11', { tiers: [9] })).recorded, false);
  assert.equal(s.history.add(lap('d.2026-12-11', '2026-12-11', { track: 'nowhere' })).recorded, false);
  assert.equal(s.history.list().length, 0);
});

test('stats: streak counts consecutive dailies ending today or yesterday', () => {
  const { s } = fresh();
  for (const d of ['2026-12-05', '2026-12-08', '2026-12-09', '2026-12-10']) s.history.add(lap(`d.${d}`, d));
  assert.equal(s.history.stats({ today: '2026-12-10' }).streak, 3);
  assert.equal(s.history.stats({ today: '2026-12-11' }).streak, 3, "today's daily still to play keeps the streak");
  assert.equal(s.history.stats({ today: '2026-12-12' }).streak, 0, 'a missed day breaks it');
  s.history.add(lap('d.2026-12-11', '2026-12-11'));
  assert.equal(s.history.stats({ today: new Date('2026-12-11T23:59:00Z') }).streak, 4);
  assert.equal(s.history.stats({ today: '2026-12-01' }).streak, 0);
});

test('stats: custom challenges do not count toward the streak', () => {
  const { s } = fresh();
  s.history.add(lap('c1.abc.7.111.3.0', '2026-12-11'));
  assert.equal(s.history.stats({ today: '2026-12-11' }).streak, 0);
});

test('stats: best lap per track, tier counts and per-group averages', () => {
  const { s } = fresh();
  s.history.add(lap('d.2026-12-09', '2026-12-09', { lapMs: 99000, tiers: [0, 6, 3], groups: ['rally', 'rally', 'endurance'] }));
  s.history.add(lap('d.2026-12-10', '2026-12-10', { lapMs: 91000, tiers: [5, 5, 1] }));
  s.history.add(lap('d.2026-12-11', '2026-12-11', { track: 'monza', lapMs: 80000, tiers: [4, 1, 2], groups: ['rally', 'technical', 'technical'] }));
  const st = s.history.stats({ today: '2026-12-11' });
  assert.equal(st.best.suzuka.lapMs, 91000);
  assert.equal(st.best.monza.lapMs, 80000);
  assert.deepEqual(st.tierCounts, [1, 2, 1, 1, 1, 2, 1]);
  assert.deepEqual(st.byGroup.rally, { sectors: 3, points: 0 + 100 + 60, avg: 53 });
  assert.deepEqual(st.byGroup.endurance, { sectors: 1, points: 30, avg: 30 });
  assert.deepEqual(st.byGroup.technical, { sectors: 2, points: 25, avg: 13 });
  assert.equal(st.laps, 3);
});

test('export/import round-trips and merges without duplicates', () => {
  const a = fresh().s;
  a.history.add(lap('d.2026-12-10', '2026-12-10', { groups: ['rally', 'sim-racing', 'technical'] }));
  a.history.add(lap('c1.abc.7.111.3.0', '2026-12-11'));
  const code = a.exportCode();
  assert.match(code, /^h1\.[A-Za-z0-9_-]+$/);

  const b = fresh().s;
  b.history.add(lap('d.2026-12-10', '2026-12-10', { lapMs: 100000 })); // same daily, other lap
  assert.equal(b.importCode(`  ${code}. `), 1, 'daily already recorded, custom is new');
  assert.equal(b.importCode(code), 0, 'idempotent');
  assert.equal(b.history.list().length, 2);

  const c = fresh().s;
  assert.equal(c.importCode(code), 2);
  assert.deepEqual(c.history.list()[0].groups, ['rally', 'sim-racing', 'technical']);
});

test('import rejects junk without throwing', () => {
  const { s } = fresh();
  for (const bad of ['', 'h1.', 'h1.!!!', 'h2.abcd', 'h1.e30', null, undefined, 'h1.' + btoa('[["x"]]')]) {
    assert.equal(s.importCode(bad), null, String(bad));
  }
});

test('friends: stores decoded results by challenge, dedupes, ignores garbage', () => {
  const { s } = fresh();
  const code = encodeResult({ challenge: 'd.2026-12-11', name: 'Driver A', tiers: [1, 3, 5, 6, 0, 2, 4] });
  const r = s.friends.add(`https://example.org/game/#r=${code}`);
  assert.equal(r.name, 'Driver A');
  assert.equal(r.code, code);
  s.friends.add(code);
  assert.equal(s.friends.add('#r=garbage'), null);
  s.friends.add(encodeResult({ challenge: 'd.2026-12-10', name: 'Ben', tiers: [1, 1, 1, 1, 1, 1, 1] }));
  assert.equal(s.friends.list('d.2026-12-11').length, 1);
  assert.equal(s.friends.list().length, 2);
});

test('sessionCache keeps rounds per challenge code', () => {
  const { s, session } = fresh();
  assert.equal(s.sessionCache.get('d.2026-12-11'), null);
  s.sessionCache.set('d.2026-12-11', [{ prompt: 'x', answers: [] }]);
  assert.deepEqual(s.sessionCache.get('d.2026-12-11'), [{ prompt: 'x', answers: [] }]);
  session.setItem('et:rounds:d.2026-12-10', 'not json');
  assert.equal(s.sessionCache.get('d.2026-12-10'), null);
});

test('a throwing storage degrades to defaults instead of crashing', () => {
  const boom = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() {} };
  const s = createStorage({ local: boom, session: boom });
  assert.deepEqual(s.loadSettings(), DEFAULT_SETTINGS);
  assert.deepEqual(s.history.add(lap('d.2026-12-11', '2026-12-11')), { recorded: false, practice: false });
  assert.equal(s.history.list().length, 0);
  assert.equal(s.sessionCache.get('x'), null);
});

// ---------- fix round 1 ----------
const seven = [1, 3, 5, 6, 0, 2, 4];

test('streak only counts a daily played on its own date or the next UTC day', () => {
  const { s } = fresh();
  s.history.add(lap('d.2026-12-09', '2026-12-09'));
  s.history.add(lap('d.2026-12-10', '2026-12-11')); // finished just after midnight
  s.history.add(lap('d.2026-12-11', '2026-12-11'));
  assert.equal(s.history.stats({ today: '2026-12-11' }).streak, 3);
  const b = fresh().s;
  b.history.add(lap('d.2026-12-10', '2026-12-10'));
  b.history.add(lap('d.2026-12-08', '2026-12-11')); // an old daily played late
  b.history.add(lap('d.2026-12-09', '2026-12-11'));
  assert.equal(b.history.stats({ today: '2026-12-10' }).streak, 1, 'old dailies do not back-fill');
});

test('friends.add rejects a result whose sector count does not match its challenge', () => {
  const { s } = fresh();
  assert.equal(s.friends.add(encodeResult({ challenge: 'd.2026-12-11', name: 'Driver A', tiers: [1, 2, 3] })), null);
  assert.equal(s.friends.add(encodeResult({ challenge: 'c1.abc.7.111.3.0', name: 'Driver A', tiers: [1, 2, 3, 4] })), null);
  assert.ok(s.friends.add(encodeResult({ challenge: 'c1.abc.7.111.3.0', name: 'Driver A', tiers: [1, 2, 3] })));
});

test('own results: a per-lap tag decides ownership, so same name and tiers never collide', () => {
  const { s } = fresh();
  const other = fresh().s; // another device
  const r = { challenge: 'd.2026-12-11', name: 'Driver', tiers: seven };
  const mine = s.own.newTag();
  const theirs = other.own.newTag();
  assert.match(mine, /^[a-z0-9]{8}$/);
  assert.notEqual(mine, theirs);
  s.own.remember(mine, r);
  other.own.remember(theirs, r);
  assert.equal(s.own.is(r, mine), true);
  assert.equal(s.own.is(r, theirs), false, 'identical code from another device is a friend');
  assert.equal(other.own.is(r, mine), false);
  // A bare code (no tag) falls back to codes I shared; answers don't matter.
  assert.equal(s.own.is({ ...r, answers: Array(7).fill('x') }, null), true);
  assert.equal(s.own.is({ ...r, name: 'Driver B' }, null), false);
  assert.equal(fresh().s.own.is(r, null), false);
  assert.equal(s.own.remember(mine, r), true, 'idempotent');
});

test('parseResultRef splits the ownership tag and trailing chat punctuation off a link', async () => {
  const { parseResultRef } = await import('../src/ui/kit.mjs');
  const code = encodeResult({ challenge: 'd.2026-12-11', name: 'Driver', tiers: seven });
  assert.deepEqual(parseResultRef(`${code}&k=ab12cd34`), { code, tag: 'ab12cd34' });
  assert.deepEqual(parseResultRef(`https://x.test/#r=${code}&k=ab12cd34).`), { code: `https://x.test/#r=${code}`, tag: 'ab12cd34' });
  assert.deepEqual(parseResultRef(`  ${code}!? `), { code, tag: null });
  assert.deepEqual(parseResultRef(`${code}&k=`), { code, tag: null });
  assert.deepEqual(parseResultRef(null), { code: '', tag: null });
  assert.deepEqual(parseResultRef(`https://x.test/?u=a&v=b#r=${code}&k=ab12cd34`), { code: `https://x.test/?u=a&v=b#r=${code}`, tag: 'ab12cd34' });
});

test('a started daily is used up; an abandoned solo lap settles as practice with Barriers for the rest', () => {
  const { s } = fresh();
  const code = 'd.2026-12-11';
  assert.equal(s.daily.used(code), false);
  s.daily.start(code, { track: 'monza', date: '2026-12-11', groups: ['rally', 'rally', 'technical', 'rally', 'rally', 'rally', 'rally'] });
  s.daily.progress(code, [6, 5]);
  assert.equal(s.daily.used(code), true);
  assert.equal(s.history.played(code), false);
  assert.equal(s.daily.settle(), 1);
  const [e] = s.history.list();
  assert.deepEqual(e.tiers, [6, 5, 0, 0, 0, 0, 0]);
  assert.equal(e.abandoned, true);
  assert.equal(e.lapMs, Math.round(79500 * (1 + 0.25 * (1 - 185 / 700))));
  assert.equal(s.daily.get(code), null);
  assert.equal(s.daily.used(code), true);
  assert.equal(s.daily.settle(), 0, 'idempotent');
  assert.equal(s.history.add(lap(code, '2026-12-11')).practice, true);
});

test('a finished lap clears its marker; race-night use blocks a recorded solo lap without a history entry', () => {
  const { s } = fresh();
  s.daily.start('d.2026-12-11', { track: 'suzuka', date: '2026-12-11', rounds: 7 });
  s.history.add(lap('d.2026-12-11', '2026-12-11', { tiers: seven }));
  s.daily.finish('d.2026-12-11');
  assert.equal(s.daily.settle(), 0);
  assert.equal(s.history.list().length, 1);

  s.daily.start('d.2026-12-12', { via: 'night', date: '2026-12-12', track: 'suzuka', rounds: 7 });
  assert.equal(s.daily.used('d.2026-12-12'), true);
  assert.equal(s.daily.settle(), 0);
  assert.equal(s.history.played('d.2026-12-12'), false);
  assert.equal(s.daily.get('d.2026-12-12').via, 'night');
  s.daily.start('d.2026-12-12', { track: 'suzuka', date: '2026-12-12', rounds: 7 });
  assert.equal(s.daily.get('d.2026-12-12').via, 'night', 'first start wins');
});

test('settle leaves a lap another tab is still playing, and settles it once that tab goes quiet', () => {
  const local = memoryStorage();
  let t = 1_000_000;
  const now = () => t;
  const playing = createStorage({ local, session: memoryStorage(), now });
  const other = createStorage({ local, session: memoryStorage(), now });
  assert.notEqual(playing.daily.tabId, other.daily.tabId);
  const code = 'd.2026-12-11';
  playing.daily.start(code, { track: 'suzuka', date: '2026-12-11', rounds: 7 });
  playing.daily.progress(code, [3]);
  t += 30_000;
  assert.equal(other.daily.liveElsewhere(code), true);
  assert.equal(other.daily.settle(), 0, 'in progress in another tab');
  assert.equal(other.daily.used(code), true, 'still used up: laps there are practice');
  t += 60_000;
  playing.daily.beat(code);
  t += STALE_MS - 1;
  assert.equal(other.daily.settle(), 0, 'heartbeat keeps it alive');
  assert.equal(playing.daily.liveElsewhere(code), false, 'not "elsewhere" for its own tab');
  t += 2;
  assert.equal(other.daily.liveElsewhere(code), false);
  assert.equal(other.daily.settle(), 1, 'stale: the playing tab is gone');
  assert.deepEqual(other.history.list()[0].tiers, [3, 0, 0, 0, 0, 0, 0]);
});

test('settle in the playing tab (reload or navigation) is immediate; reload keeps the tab id', () => {
  const local = memoryStorage();
  const session = memoryStorage();
  const t = 5_000_000;
  const a = createStorage({ local, session, now: () => t });
  a.daily.start('d.2026-12-11', { track: 'suzuka', date: '2026-12-11', rounds: 7 });
  const reloaded = createStorage({ local, session, now: () => t });
  assert.equal(reloaded.daily.tabId, a.daily.tabId);
  assert.equal(reloaded.daily.settle(), 1);
  // Markers from before heartbeats existed (no beat) count as stale.
  local.setItem('et:started', JSON.stringify({ 'd.2026-12-12': { via: 'solo', track: 'suzuka', date: '2026-12-12', rounds: 7, tiers: [] } }));
  assert.equal(createStorage({ local, session: memoryStorage(), now: () => t }).daily.settle(), 1);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { createStorage, memoryStorage, DEFAULT_SETTINGS } from '../src/ui/storage.mjs';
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
  const code = encodeResult({ challenge: 'd.2026-12-11', name: 'Ana', tiers: [1, 3, 5, 6, 0, 2, 4] });
  const r = s.friends.add(`https://example.org/game/#r=${code}`);
  assert.equal(r.name, 'Ana');
  assert.equal(r.code, code);
  s.friends.add(code);
  assert.equal(s.friends.add('#r=garbage'), null);
  s.friends.add(encodeResult({ challenge: 'd.2026-12-10', name: 'Ben', tiers: [1, 1, 1] }));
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

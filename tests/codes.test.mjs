import test from 'node:test';
import assert from 'node:assert/strict';
import { hash32 } from '../src/engine/rng.mjs';
import { GROUPS, TRACKS } from '../src/engine/tracks.mjs';
import { TIERS, TIER_INDEX } from '../src/engine/tiers.mjs';
import { encodeChallenge, decodeChallenge, encodeResult, decodeResult } from '../src/engine/codes.mjs';

test('tiers are fixed', () => {
  assert.deepEqual(TIERS.map(t => [t.id, t.points, t.emoji]), [
    ['barriers', 0, '💥'], ['yellow', 10, '🟨'], ['oversteer', 15, '🌀'], ['green', 30, '🟩'],
    ['latebraker', 60, '💨'], ['purple', 85, '🟪'], ['eleven', 100, '✨']]);
  assert.equal(TIER_INDEX.purple, 5);
  for (const t of TIERS) assert.ok(t.name && t.color && t.blurb);
});

test('tracks and groups', () => {
  assert.equal(TRACKS.length, 8);
  assert.equal(TRACKS[0].id, 'suzuka');
  assert.equal(TRACKS[3].refMs, 390000);
  assert.equal(GROUPS.length, 8);
});

test('daily decode', () => {
  assert.deepEqual(decodeChallenge('d.2026-12-11'), {
    v: 1, kind: 'daily', date: '2026-12-11', seed: hash32('2026-12-11'),
    groups: GROUPS, mix: [2, 3, 2], rounds: 7, timer: 25 });
});

test('daily round trip', () => {
  const s = decodeChallenge('d.2026-12-11');
  assert.equal(encodeChallenge(s), 'd.2026-12-11');
});

test('custom round trip', () => {
  const s = { v: 1, kind: 'custom', seed: 123456789, groups: ['rally', 'open-wheel', 'sim-racing'],
    mix: [1, 4, 2], rounds: 7, timer: 40 };
  const code = encodeChallenge(s);
  assert.match(code, /^c1\./);
  const back = decodeChallenge(code);
  assert.deepEqual(back, { ...s, groups: ['open-wheel', 'rally', 'sim-racing'] });
  assert.equal(encodeChallenge(back), code);
});

test('challenge extraction and trimming', () => {
  assert.deepEqual(decodeChallenge('  d.2026-12-11\n'), decodeChallenge('d.2026-12-11'));
  assert.deepEqual(decodeChallenge('https://x/#c=d.2026-12-11'), decodeChallenge('d.2026-12-11'));
  assert.equal(decodeChallenge('https://x/#d=d.2026-12-11').date, '2026-12-11');
});

test('bad challenges return null', () => {
  const custom = encodeChallenge({ v: 1, kind: 'custom', seed: 5, groups: ['rally'], mix: [2, 3, 2], rounds: 7, timer: 25 });
  const bad = ['d.2026-1', 'c9.x', 'garbage~~', 'd.2026-12-11~bad', 'd.2026-12-11.', 'd.2026-02-30', 'd.2026-13-01',
    '', '   ', null, undefined, 42, custom + '.', custom.slice(0, -2), 'c1.5.0.232.7.25', 'c1.5.zz.232.7.25',
    'c1.5.1.233.7.25', 'c1.5.1.232.2.25', 'c1.5.1.232.7.30', 'c1.5.1.232.7', 'c1.-5.1.232.7.25',
    'c1.5.1.131.7.25', 'c1.zzzzzzzzzzzz.1.232.7.25', 'c1.5.1ff.232.7.25'];
  for (const b of bad) assert.doesNotThrow(() => decodeChallenge(b));
  for (const b of bad) assert.equal(decodeChallenge(b), null, String(b));
  assert.notEqual(decodeChallenge('c1.5.1.232.7.25'), null);
});

const R = { challenge: 'd.2026-12-11', name: 'Nhật 🏁', tiers: [6, 5, 4, 3, 2, 1, 0], answers: ['Senna', 'ç', '😀', '', 'a', 'b', 'c'] };

test('result round trip with unicode name and answers', () => {
  const code = encodeResult(R);
  assert.match(code, /^d\.2026-12-11~[A-Za-z0-9_-]+~6543210~[A-Za-z0-9_-]+$/);
  assert.deepEqual(decodeResult(code), R);
  assert.deepEqual(decodeResult(`https://x/#r=${code}`), R);
  assert.deepEqual(decodeResult(`  ${code}\n`), R);
});

test('result links with a trailing &k= ownership tag still decode', () => {
  const code = encodeResult(R);
  assert.deepEqual(decodeResult(`${code}&k=ab12cd34`), R);
  assert.deepEqual(decodeResult(`https://x/?utm=a&b=c#r=${code}&k=ab12cd34`), R);
  const bare = encodeResult({ challenge: 'd.2020-01-01', name: 'Bob', tiers: [0, 1, 2] });
  assert.equal(decodeResult(`${bare}&k=zz99`).name, 'Bob');
});

test('result without answers; challenge preserved (never today)', () => {
  const r = { challenge: 'd.2020-01-01', name: 'Bob', tiers: [0, 1, 2] };
  const code = encodeResult(r);
  assert.equal(code.split('~').length, 3);
  assert.deepEqual(decodeResult(code), r);
});

test('result with custom challenge', () => {
  const challenge = encodeChallenge({ v: 1, kind: 'custom', seed: 99, groups: ['rally'], mix: [2, 3, 2], rounds: 7, timer: 0 });
  const r = { challenge, name: 'X', tiers: [1, 1, 1, 1, 1, 1, 1] };
  assert.deepEqual(decodeResult(encodeResult(r)), r);
});

test('name capped at 12 code points', () => {
  const r = decodeResult(encodeResult({ challenge: 'd.2026-12-11', name: '🏁'.repeat(20), tiers: [1, 2, 3] }));
  assert.equal([...r.name].length, 12);
});

test('bad results return null', () => {
  const ok = encodeResult({ challenge: 'd.2026-12-11', name: 'A', tiers: [1, 2, 3] });
  const nine = ok.replace('~123', '~129');
  const bad = ['garbage~~', 'd.2026-12-11~bad', nine, ok + '.', ok + '~', 'd.2026-12-11~QQ~12', 'd.2026-12-11~QQ~1234567890123',
    'd.2026-12-11~QQ~123~!!!', `d.2026-12-11~QQ~123~${btoa('[1]')}`, `d.2026-12-11~QQ~123~${btoa('{"a":1}')}`,
    `d.2026-12-11~QQ~123~${btoa('["a","b"]')}`, `d.2026-12-11~QQ~123~${btoa('[1,2,3]')}`, 'x~QQ~123', '~QQ~123',
    'd.2026-12-11~~123', 'd.2026-12-11~QQ~12a', ok + '~a~b', null, undefined, 7];
  for (const b of bad) assert.doesNotThrow(() => decodeResult(b));
  for (const b of bad) assert.equal(decodeResult(b), null, String(b));
  assert.notEqual(decodeResult(ok), null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { hash32, makeRng, deriveSeed } from '../src/engine/rng.mjs';

test('hash32 is FNV-1a uint32', () => {
  assert.equal(hash32(''), 0x811c9dc5);
  assert.equal(hash32('a'), 0xe40c292c);
  assert.ok(Number.isInteger(hash32('2026-12-11')));
});

test('rng is deterministic per seed and differs across seeds', () => {
  const a = makeRng(42), b = makeRng(42), c = makeRng(43);
  const sa = Array.from({ length: 10 }, () => a.next());
  const sb = Array.from({ length: 10 }, () => b.next());
  const sc = Array.from({ length: 10 }, () => c.next());
  assert.deepEqual(sa, sb);
  assert.notDeepEqual(sa, sc);
  for (const x of sa) assert.ok(x >= 0 && x < 1);
});

test('int and pick stay in range', () => {
  const r = makeRng(7);
  for (let i = 0; i < 200; i++) {
    const n = r.int(5);
    assert.ok(Number.isInteger(n) && n >= 0 && n < 5);
  }
  assert.ok(['x', 'y', 'z'].includes(r.pick(['x', 'y', 'z'])));
});

test('shuffle keeps elements and does not mutate input', () => {
  const arr = [1, 2, 3, 4, 5, 6, 7, 8];
  const out = makeRng(9).shuffle(arr);
  assert.deepEqual([...out].sort((x, y) => x - y), arr);
  assert.deepEqual(arr, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(makeRng(9).shuffle(arr), out);
});

test('deriveSeed is deterministic and part-sensitive', () => {
  assert.equal(deriveSeed(1, 'a', 2), deriveSeed(1, 'a', 2));
  assert.notEqual(deriveSeed(1, 'a', 2), deriveSeed(1, 'a', 3));
  assert.notEqual(deriveSeed(1, 'a'), deriveSeed(2, 'a'));
  const s = deriveSeed(1, 'x');
  assert.ok(Number.isInteger(s) && s >= 0 && s <= 0xffffffff);
});

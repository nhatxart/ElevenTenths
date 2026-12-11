import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreSector, slotNames } from '../src/ui/screens/racenight.mjs';

const hit = (answer, points, tier = 'green') => ({ input: answer, result: { ok: true, answer: { answer }, tier, points } });
const miss = (input = '') => ({ input, result: { ok: false, tier: 'barriers', points: 0 } });

test('collisions halve only identical matched answers, and only when enabled', () => {
  const outs = [hit('Porsche', 10, 'yellow'), hit('Porsche', 10, 'yellow'), hit('Matra', 85, 'purple'), miss('x')];
  assert.deepEqual(scoreSector(outs).map((s) => s.points), [10, 10, 85, 0]);
  const on = scoreSector(outs, { collisions: true });
  assert.deepEqual(on.map((s) => s.points), [5, 5, 85, 0]);
  assert.deepEqual(on.map((s) => s.collided), [true, true, false, false]);
  assert.equal(on[3].tier, 'barriers');
});

test('two misses never collide', () => {
  const on = scoreSector([miss('a'), miss('a')], { collisions: true });
  assert.deepEqual(on.map((s) => s.collided), [false, false]);
});

test('reused names stay distinct per slot; blanks get a slot name', () => {
  assert.deepEqual(slotNames(['Ana', 'ana', ' ', 'Ana']), ['Ana', 'ana (2)', 'Player 3', 'Ana (3)']);
});

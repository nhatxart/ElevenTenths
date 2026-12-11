import test from 'node:test';
import assert from 'node:assert/strict';
import { normalize, autoAliases, judge } from '../src/engine/match.mjs';

function mk(answer, extra = {}) {
  const wiki = extra.wiki;
  const aliases = [...(extra.aliases || []), ...autoAliases(answer, wiki)];
  return { answer, aliases, wiki, popularity: extra.popularity ?? 0, tier: extra.tier ?? 'green', points: extra.points ?? 30 };
}

const round = {
  answers: [
    mk('Max Verstappen', { popularity: 900, tier: 'eleven', points: 100 }),
    mk('Jos Verstappen', { popularity: 50, tier: 'purple', points: 85 }),
    mk('Kimi Räikkönen', { popularity: 500, aliases: ['Räikkönen'] }),
    mk('Sergio Pérez', { popularity: 400, aliases: ['Checo'] }),
  ],
};

test('normalize', () => {
  assert.equal(normalize('Kimi Räikkönen'), 'kimiraikkonen');
  assert.equal(normalize('Fast & Furious!'), 'fastandfurious');
  assert.equal(normalize(''), '');
});

test('autoAliases', () => {
  assert.deepEqual(autoAliases('Max Verstappen'), ['Verstappen']);
  const a = autoAliases('Monaco (circuit)', 'Circuit de Monaco (track)');
  assert.ok(a.includes('Monaco'));
  assert.ok(a.includes('Circuit de Monaco'));
  assert.ok(!autoAliases('Max Lee').includes('Lee'));
});

test('exact accent-insensitive match is not corrected', () => {
  const r = judge(round, 'raikkonen');
  assert.equal(r.ok, true);
  assert.equal(r.answer.answer, 'Kimi Räikkönen');
  assert.equal(r.corrected, false);
});

test('alias and ambiguity', () => {
  assert.equal(judge(round, 'Checo').answer.answer, 'Sergio Pérez');
  assert.equal(judge(round, '  VERSTAPPEN ').answer.answer, 'Max Verstappen');
  assert.equal(judge(round, 'Jos Verstappen').answer.answer, 'Jos Verstappen');
});

test('typo is fuzzy matched and corrected', () => {
  const r = judge(round, 'Raikonnen');
  assert.equal(r.ok, true);
  assert.equal(r.answer.answer, 'Kimi Räikkönen');
  assert.equal(r.corrected, true);
  assert.equal(r.tier, 'green');
  assert.equal(r.points, 30);
});

test('misses', () => {
  for (const s of ['', '   ', 'x'.repeat(300), 'Max', 'Hamilton']) {
    const r = judge(round, s);
    assert.equal(r.ok, false);
    assert.equal(r.tier, 'barriers');
    assert.equal(r.points, 0);
    assert.equal(r.corrected, false);
  }
});

test('does not mutate inputs', () => {
  const copy = structuredClone(round);
  judge(round, 'raikonnen');
  assert.deepEqual(round, copy);
});

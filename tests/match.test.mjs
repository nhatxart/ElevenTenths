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

test('autoAliases: no generic single-word aliases', () => {
  const a = autoAliases('Silverstone Circuit');
  assert.ok(a.includes('Silverstone'));
  assert.ok(!a.includes('Circuit'));
  const m = autoAliases('Monaco Grand Prix');
  assert.ok(!m.includes('Prix') && !m.includes('Grand'));
  assert.ok(autoAliases('Lewis Hamilton').includes('Hamilton'));
});

test('autoAliases: prefix and suffix stripping', () => {
  assert.ok(autoAliases('Circuit de Spa-Francorchamps').includes('Spa-Francorchamps'));
  assert.ok(autoAliases('Autodromo Nazionale Monza').includes('Monza'));
  assert.ok(autoAliases('Suzuka International Racing Course').every((x) => x !== 'Course'));
  assert.ok(autoAliases('Bahrain International Circuit').includes('Bahrain'));
  assert.ok(autoAliases('Indianapolis Motor Speedway').includes('Indianapolis'));
  assert.ok(autoAliases('Autódromo Internacional Nelson Piquet').includes('Nelson Piquet'));
  // remainder too short: no alias
  assert.ok(!autoAliases('Spa Circuit').includes('Spa'));
});

test('normalize source uses escaped combining range', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../src/engine/match.mjs', import.meta.url), 'utf8');
  assert.ok(/\[\\u0300-\\u036f\]/i.test(src));
  assert.ok(!/[̀-ͯ]/.test(src));
});

test('fuzzy tie-break: lowest distance first, then popularity', () => {
  const r = { answers: [
    { answer: 'Kimi Raikkonen', popularity: 1, tier: 'green', points: 30 },
    { answer: 'Kimmi Raikkonen', popularity: 999, tier: 'green', points: 30 },
  ] };
  // distance 0 to the exact-normalized? input equals the first exactly -> exact path
  assert.equal(judge(r, 'kimiraikkonen').answer.answer, 'Kimi Raikkonen');
  const r2 = { answers: [
    { answer: 'Abcdefgh', popularity: 1, tier: 'green', points: 30 },
    { answer: 'Abcdefgx', popularity: 500, tier: 'green', points: 30 },
    { answer: 'Abcdefyy', popularity: 900, tier: 'green', points: 30 },
  ] };
  // 'abcdefgh' typo "abcdefgz": distance 1 to first two, 2 to third -> popularity picks second, not third
  const j = judge(r2, 'Abcdefgz');
  assert.equal(j.answer.answer, 'Abcdefgx');
  assert.equal(j.corrected, true);
});

test('autoAliases: subtitle separators', () => {
  const g = autoAliases('Gran Turismo 3: A-Spec');
  assert.ok(g.includes('Gran Turismo 3'));
  assert.ok(g.includes('Gran Turismo 3 A-Spec'));
  const n = autoAliases('Need for Speed: Most Wanted');
  assert.ok(n.includes('Need for Speed Most Wanted'));
  assert.ok(!n.includes('Need for Speed'));
  assert.ok(autoAliases('Forza Horizon 4 - Ultimate Edition').includes('Forza Horizon 4'));
  assert.ok(!autoAliases('Racing: Something Long Here').includes('Racing'));
});

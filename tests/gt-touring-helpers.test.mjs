import test from 'node:test';
import assert from 'node:assert/strict';
import { gt3Candidates, withGt3Aliases, toAnswers } from '../src/engine/recipes/gt-touring/_helpers.mjs';
import { nicknameAliases } from '../src/engine/recipes/_shared/names.mjs';
import { nameAliases } from '../src/engine/recipes/rally/_helpers.mjs';
import { toRider } from '../src/engine/recipes/two-wheels/_helpers.mjs';
import motogpCircuit from '../src/engine/recipes/two-wheels/motogp-gp-circuit.mjs';

test('GT3 candidates drop the Evo/GT3 tail and keep the make', () => {
  assert.deepEqual(gt3Candidates('Audi R8 LMS GT3'), ['Audi R8 LMS']);
  const amg = gt3Candidates('Mercedes-AMG GT3 Evo');
  assert.ok(amg.includes('Mercedes-AMG GT3'));
  assert.ok(amg.includes('AMG GT3'), 'sub-brand of a hyphenated make');
  assert.ok(!amg.includes('Mercedes-AMG'), 'never the bare make');
  assert.ok(!amg.includes('GT3 Evo'), 'never a suffix-only name');
  assert.deepEqual(gt3Candidates('Porsche 911 GT3 R'), ['Porsche 911']);
  // No make-less common word or short code.
  assert.deepEqual(gt3Candidates('Bentley Continental GT3'), ['Bentley Continental']);
  assert.deepEqual(gt3Candidates('BMW M6 GT3'), ['BMW M6']);
  assert.deepEqual(gt3Candidates('Mitsubishi Lancer Evolution IX'), []);
  // A make-less 3+ character model code with a digit and a letter is fine.
  assert.ok(gt3Candidates('Audi RS3 Evo').includes('RS3'));
});

test('GT3 aliases never collide with another answer', () => {
  const out = withGt3Aliases([
    { answer: 'Mercedes-AMG GT3 Evo', aliases: [] },
    { answer: 'Mercedes-AMG GT3', aliases: [] },
    { answer: 'Audi R8 LMS GT3', aliases: [] },
  ]);
  const evo = out[0].aliases;
  assert.ok(!evo.includes('Mercedes-AMG GT3'), 'is another answer');
  assert.ok(!evo.includes('AMG GT3'), 'claimed by both AMG answers');
  assert.ok(out[2].aliases.includes('Audi R8 LMS'));
  const solo = withGt3Aliases([{ answer: 'Mercedes-AMG GT3 Evo', aliases: [] }])[0].aliases;
  assert.ok(solo.includes('Mercedes-AMG GT3') && solo.includes('AMG GT3'));
});

test('given-name nickname map applies to person names only', () => {
  assert.deepEqual(nicknameAliases('Peter Geoghegan'), ['Pete Geoghegan']);
  assert.deepEqual(nicknameAliases('Pete Geoghegan'), ['Peter Geoghegan']);
  assert.ok(nicknameAliases('Jim Richards').includes('James Richards'));
  assert.ok(nicknameAliases('Robert Reid').includes('Bob Reid'));
  assert.ok(nicknameAliases('Mick Doohan').includes('Michael Doohan'));
  assert.ok(nicknameAliases('Tom Kristensen').includes('Thomas Kristensen'));
  assert.ok(nicknameAliases('Alex Zanardi').includes('Alexander Zanardi'));
  assert.ok(nicknameAliases('Kenneth Acheson').includes('Ken Acheson'));
  assert.deepEqual(nicknameAliases('Joe Gibbs Racing'), [], 'teams are not people');
  assert.deepEqual(nicknameAliases('Team Joe Bloggs'), []);
  assert.deepEqual(nicknameAliases('Mike Rockenfeller Motorsport'), []);
  assert.deepEqual(nicknameAliases('Holden Torana'), []);
  assert.deepEqual(nicknameAliases('Peter'), []);
  assert.ok(toAnswers([{ title: 'Peter Geoghegan', text: 'x' }])[0].aliases.includes('Pete Geoghegan'));
  assert.ok(nameAliases('Michael Park').includes('Mike Park'));
  assert.ok(toRider('Mike Hailwood').aliases.includes('Michael Hailwood'));
});

test('motorcycle GP circuits leave out venues only proposed for future rounds', async () => {
  const src = { wiki: { categoryMembers: async () => ['Adelaide Street Circuit', 'TT Circuit Assen', 'Mugello Circuit'] } };
  const out = await motogpCircuit.resolve({}, src);
  assert.deepEqual(out.map((a) => a.answer), ['TT Circuit Assen', 'Mugello Circuit']);
});

test('Supercars champions: Ian Geoghegan answers to "Pete Geoghegan"', async () => {
  const { default: r } = await import('../src/engine/recipes/gt-touring/supercars-champion-driver.mjs');
  const row = (y, n) => `<tr><td>${y}</td><td><a href="/wiki/${n.replace(/ /g, '_')}">${n}</a></td><td>T</td><td>C</td></tr>`;
  const html = `<table><tr><th>Year</th><th>Driver</th><th>Team</th><th>Car</th></tr>${row(1964, 'Ian Geoghegan')}${row(1974, 'Peter Brock')}</table>`;
  const out = await r.resolve({}, { json: async () => ({ parse: { text: html } }) });
  assert.ok(out.find((a) => a.answer === 'Ian Geoghegan').aliases.includes('Pete Geoghegan'));
  assert.ok(out.find((a) => a.answer === 'Peter Brock').aliases.includes('Pete Brock'));
});

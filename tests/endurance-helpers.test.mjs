import test from 'node:test';
import assert from 'node:assert/strict';
import { lemansWinners, teamAliases, carAliases, resolveRedirects } from '../src/engine/recipes/endurance/_helpers.mjs';

const article = (t) => ({ article: { value: `https://en.wikipedia.org/wiki/${encodeURIComponent(t.replace(/ /g, '_'))}` }, sitelinks: { value: '10' } });
const fakeSrc = ({ sparql, json }) => ({
  sparql,
  json,
  wiki: { titleFromUrl: (u) => decodeURIComponent(u.split('/wiki/')[1]).replace(/_/g, ' ') },
});

test('lemansWinners fails when the navbox call fails', async () => {
  const src = fakeSrc({ sparql: async () => [article('A B')], json: async () => { throw new Error('boom'); } });
  await assert.rejects(lemansWinners(src), /boom/);
});

test('lemansWinners fails when the navbox has no links', async () => {
  const src = fakeSrc({ sparql: async () => [article('A B')], json: async () => ({ query: { pages: [] } }) });
  await assert.rejects(lemansWinners(src), /no links/);
});

test('lemansWinners adds navbox winners missing from the category', async () => {
  let n = 0;
  const src = fakeSrc({
    sparql: async () => (n++ === 0 ? [article('A B')] : [article('New Winner')]),
    json: async () => ({ query: { pages: [{ title: 'A B' }, { title: 'New Winner' }, { title: '24 Hours of Le Mans' }] } }),
  });
  const out = await lemansWinners(src);
  assert.deepEqual(out.map((a) => a.answer), ['A B', 'New Winner']);
});

test('resolveRedirects drops redirect-only entries and propagates failures', async () => {
  const ok = fakeSrc({ json: async () => ({ query: { redirects: [{ from: 'Old', to: 'New' }] } }) });
  const out = await resolveRedirects(ok, [{ answer: 'Old', wiki: 'Old' }, { answer: 'Keep', wiki: 'Keep' }]);
  assert.deepEqual(out.map((a) => a.answer), ['Keep']);
  const bad = fakeSrc({ json: async () => { throw new Error('down'); } });
  await assert.rejects(resolveRedirects(bad, [{ answer: 'X', wiki: 'X' }]), /down/);
});

test('team aliases: makes yes, generic junk no', () => {
  assert.ok(teamAliases('Toyota Racing GmbH').includes('Toyota'));
  assert.ok(teamAliases('Nismo').includes('Nissan'));
  assert.ok(teamAliases('Mazdaspeed').includes('Mazda'));
  assert.ok(teamAliases('BMW M Motorsport').includes('BMW'));
  assert.ok(teamAliases('The Heart of Racing').includes('Heart of Racing'));
  const junk = ['Speed', 'Class', 'Pro', 'Star', 'Total', 'Martin', 'Heart'];
  for (const n of ['Aston Martin Racing', 'Team Peugeot Total', 'The Heart of Racing', 'Pro Speed Racing']) {
    for (const a of teamAliases(n)) assert.ok(!junk.includes(a), `${n} -> ${a}`);
  }
});

test('car aliases', () => {
  assert.ok(carAliases('Toyota GR010 Hybrid').includes('Toyota GR010'));
  assert.ok(!carAliases('Toyota GR010 Hybrid').includes('Hybrid'));
  assert.ok(carAliases('Isotta Fraschini Tipo 6 LMH-C').includes('Isotta Fraschini Tipo 6'));
  assert.ok(!carAliases('Isotta Fraschini Tipo 6 LMH-C').includes('Isotta Fraschini 6'));
  assert.ok(carAliases('Aston Martin Valkyrie AMR-LMH').includes('Valkyrie'));
  assert.ok(carAliases('Glickenhaus SCG 007 LMH').includes('Glickenhaus SCG 007'));
});

test('"X in motorsport" shows the make; Kunimitsu and Iron Lynx answer to their makes', async () => {
  const { withTeamAliases } = await import('../src/engine/recipes/endurance/_helpers.mjs');
  const [p] = withTeamAliases([{ answer: 'Porsche in motorsport', wiki: 'Porsche in motorsport' }]);
  assert.equal(p.answer, 'Porsche');
  assert.ok(p.aliases.includes('Porsche in motorsport'));
  assert.ok(!p.aliases.includes('Porsche'));
  assert.ok(teamAliases('Team Kunimitsu').includes('Honda'));
  assert.ok(teamAliases('Iron Lynx').includes('Lamborghini'));
});

test('countryValues: P1532 decides, several P1532 values are settled by P27', async () => {
  const { countryValues, COUNTRIES } = await import('../src/engine/recipes/endurance/_helpers.mjs');
  const q = countryValues(COUNTRIES.Japanese);
  assert.match(q, /FILTER NOT EXISTS \{ \?item wdt:P1532 \?otherSport\. FILTER\(\?otherSport NOT IN \(wd:Q17\)\) \}/);
  assert.match(q, /wdt:P1532 \?country; wdt:P27 \?citizen\. FILTER\(\?country IN \(wd:Q17\)\) FILTER\(\?citizen IN \(wd:Q17\)\)/);
  assert.match(q, /\?item wdt:P27 \?country\. FILTER\(\?country IN \(wd:Q17\)\) FILTER NOT EXISTS \{ \?item wdt:P1532 \[\] \}/);
  assert.ok(!/VALUES/.test(q), 'FILTER IN, not a VALUES join (slow for England/Scotland)');
  assert.ok(!/p:P|ps:P/.test(q), 'best-rank (truthy) statements only');
});

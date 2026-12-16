// Unit tests for the rally recipe helpers (Wikipedia table parsing, merging, aliases).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  tableGrid, firstPerson, union, nameAliases, parseWinners, pageWinners, canonicalize, applyCanonical, plainPerson,
} from '../src/engine/recipes/rally/_helpers.mjs';

const flag = (c) => `<span class="flagicon"><a href="/wiki/${c}" title="${c}"><img alt="${c}" src="x.png" /></a></span>`;
const link = (t, text = t.replace(/_/g, ' ')) => `<a href="/wiki/${t}" title="${text}">${text}</a>`;
const red = (n) => `<a href="/w/index.php?title=${n}&amp;action=edit&amp;redlink=1" class="new">${n.replace(/_/g, ' ')}</a><span class="noprint">&#160;&#91;<a href="https://fr.wikipedia.org/wiki/${n}" class="extiw">fr</a>&#93;</span>`;

test('tableGrid expands rowspan and colspan, marking origin cells', () => {
  const g = tableGrid(`<table><tr><th rowspan="2">Year</th><th colspan="2">Cars</th></tr>
    <tr><th>Driver</th><th>Make</th></tr>
    <tr><td rowspan="2">1990</td><td>A</td><td>X</td></tr>
    <tr><td>B</td><td>Y</td></tr></table>`);
  assert.equal(g.length, 4);
  assert.deepEqual(g[0].map((c) => c.text), ['Year', 'Cars', 'Cars']);
  assert.deepEqual(g[0].map((c) => c.origin), [true, true, false]);
  assert.deepEqual(g[1].map((c) => c.text), ['Year', 'Driver', 'Make']);
  assert.equal(g[1][0].origin, false);
  assert.deepEqual(g[3].map((c) => c.text), ['1990', 'B', 'Y']);
});

test('firstPerson takes the driver (first line) and skips flags', () => {
  const a = firstPerson(`${flag('Finland')} ${link('Ari_Vatanen')}<br /> ${flag('Sweden')} ${link('Bruno_Berglund')}`);
  assert.equal(a.answer, 'Ari Vatanen');
  assert.equal(a.wiki, 'Ari Vatanen');
});

test('firstPerson keeps an unlinked driver as text, never the linked co-driver', () => {
  const a = firstPerson(`${flag('Germany')} ${red('Karl-Friedrich_Capito')}<br /> ${flag('Germany')} ${link('Jost_Capito')}`);
  assert.equal(a.answer, 'Karl-Friedrich Capito');
  assert.equal(a.wiki, undefined);
});

test('firstPerson splits "A (F) / B" crews and drops nationality codes', () => {
  assert.equal(firstPerson('Paul Coltelloni (F)/ <a href="/wiki/Pierre_Alexandre">Pierre Alexandre</a>').answer, 'Paul Coltelloni');
});

test('firstPerson rejects cancelled rows and class-only winners, strips class labels', () => {
  assert.equal(firstPerson('Cancelled (<a href="/wiki/Suez_Crisis">Suez Crisis</a>)'), null);
  assert.equal(firstPerson('Not held'), null);
  assert.equal(firstPerson("No drivers' championship"), null);
  assert.equal(firstPerson('Small cars (&lt;1100cc) Victor E. Leverett'), null);
  assert.equal(firstPerson('Large cars: Maurice Vasselle (F)').answer, 'Maurice Vasselle');
});

test('firstPerson maps namesake links (TITLE_FIX)', () => {
  assert.equal(firstPerson(link('Ian_Duncan,_Baron_Duncan_of_Springbank', 'Ian Duncan')).wiki, 'Ian Duncan (rally driver)');
  const m = firstPerson(link('Roger_Masson'));
  assert.equal(m.answer, 'Roger Masson');
  assert.equal(m.wiki, undefined);
});

test('plain-text honorifics become aliases', () => {
  const a = plainPerson('Miss Kitty Brunell');
  assert.equal(a.answer, 'Kitty Brunell');
  assert.ok(a.aliases.includes('Miss Kitty Brunell'));
  assert.equal(firstPerson('Col. Loughborough').answer, 'Loughborough');
  assert.equal(firstPerson('Sir John Doe').answer, 'John Doe');
});

test('nameAliases handles Sr./Jr. and particles, never a bare suffix', () => {
  assert.deepEqual(nameAliases('Carlos Sainz Sr.'), ['Carlos Sainz', 'Sainz']);
  assert.deepEqual(nameAliases('Franz Wittmann, Sr.'), ['Franz Wittmann', 'Wittmann']);
  assert.ok(nameAliases('Gerard de Rooy').includes('de Rooy'));
  for (const n of ['Carlos Sainz Jr.', 'Vic Preston Sr', 'X Y III']) {
    assert.ok(!nameAliases(n).some((a) => /^(sr|jr|iii)\.?$/i.test(a)), n);
  }
});

test('union merges by title, by name ignoring diacritics, and through full-name aliases', () => {
  const out = union(
    [{ answer: 'Markku Alén', aliases: [], wiki: 'Markku Alén' }, { answer: 'Carlos Sainz Sr.', aliases: [], wiki: 'Carlos Sainz Sr.' }],
    [{ answer: 'Markku Alen', aliases: [] }, { answer: 'Carlos Sainz', aliases: [] }],
    [{ answer: 'Genito Ortiz', aliases: ['Eugenio Ortiz'], wiki: 'Genito Ortiz' }, { answer: 'Eugenio Ortiz', aliases: [] }],
    [{ answer: 'Sebastien Ogier', aliases: [], wiki: 'Sébastien Ogier', sitelinks: 40 }, { answer: 'Sébastien Ogier', aliases: [] }],
  );
  assert.deepEqual(out.map((a) => a.answer), ['Markku Alén', 'Carlos Sainz Sr.', 'Genito Ortiz', 'Sebastien Ogier']);
  assert.equal(out[3].sitelinks, 40);
});

test('applyCanonical renames redirect titles and merges them', () => {
  const canon = (t) => ({ 'Massimo Biasion': 'Miki Biasion', 'Markku Alen': 'Markku Alén' }[t] ?? t);
  const out = applyCanonical([
    { answer: 'Massimo Biasion', aliases: ['Miki Biasion'], wiki: 'Massimo Biasion' },
    { answer: 'Miki Biasion', aliases: [], wiki: 'Miki Biasion' },
    { answer: 'Markku Alen', aliases: [], wiki: 'Markku Alen' },
  ], canon);
  assert.equal(out.length, 2);
  assert.equal(out[0].answer, 'Miki Biasion');
  assert.equal(out[0].wiki, 'Miki Biasion');
  assert.ok(out[0].aliases.includes('Massimo Biasion'));
  assert.equal(out[1].wiki, 'Markku Alén');
});

test('canonicalize resolves redirects in one batched query', async () => {
  const calls = [];
  const src = {
    json: async (u) => {
      calls.push(u);
      return { query: { redirects: [{ from: 'Maus Gatsonides', to: 'Maurice Gatsonides' }], pages: [] } };
    },
  };
  const out = await canonicalize(src, [
    { answer: 'Maus Gatsonides', aliases: [], wiki: 'Maus Gatsonides' },
    { answer: 'Maurice Gatsonides', aliases: [], wiki: 'Maurice Gatsonides' },
  ]);
  assert.equal(calls.length, 1);
  assert.match(calls[0], /action=query&redirects=1/);
  assert.equal(out.length, 1);
  assert.equal(out[0].wiki, 'Maurice Gatsonides');
});

const podium = `<table>
  <tr><th rowspan="2">Rally name</th><th colspan="3">Podium finishers</th></tr>
  <tr><th>Rank</th><th>Driver Co-driver</th><th>Car</th></tr>
  <tr><td rowspan="3">Rally 1975</td><td>1</td><td>${link('Sandro_Munari')}<br />${link('Mario_Mannucci')}</td><td>Stratos</td></tr>
  <tr><td>2</td><td>${link('Hannu_Mikkola')}</td><td>Fiat</td></tr>
  <tr><td>3</td><td>${link('Jean-Claude_Andruet')}</td><td>Fiat</td></tr>
</table>`;
const wins = `<table><tr><th>Wins</th><th>Driver</th></tr><tr><td>1990</td><td>${link('Wrong_Person')}</td></tr></table>`;

test('parseWinners keeps only rank-1 rows and skips "Wins" tables', () => {
  const r = parseWinners(podium + wins);
  assert.deepEqual(r.answers.map((a) => a.answer), ['Sandro Munari']);
  assert.equal(r.rows, 1);
  assert.equal(r.firstYear, 1975);
});

test('parseWinners reads several person columns under spanned headers, with year filters', () => {
  const html = `<table><tr><th rowspan="2">Year</th><th colspan="2">Cars</th><th colspan="2">Bikes</th></tr>
    <tr><th>Driver Co-driver</th><th>Make</th><th>Rider</th><th>Make</th></tr>
    <tr><td>1983</td><td>${link('Jacky_Ickx')}<br />${link('Claude_Brasseur')}</td><td>G</td><td>${link('Hubert_Auriol')}</td><td>BMW</td></tr>
    <tr><td>2008</td><td colspan="4">Cancelled</td></tr>
    <tr><td>2010</td><td>${link('Carlos_Sainz_Sr.')}</td><td>VW</td><td>${link('Cyril_Despres')}</td><td>KTM</td></tr></table>`;
  assert.deepEqual(parseWinners(html).answers.map((a) => a.answer), ['Jacky Ickx', 'Hubert Auriol', 'Carlos Sainz Sr.', 'Cyril Despres']);
  assert.deepEqual(parseWinners(html, { to: 2000 }).answers.map((a) => a.answer), ['Jacky Ickx', 'Hubert Auriol']);
});

const pageSrc = (html) => ({
  json: async (u) => (u.includes('action=parse') ? { parse: { text: html } } : { query: { pages: [] } }),
});

test('pageWinners throws when the page parse finds too little (no silent fallback)', async () => {
  await assert.rejects(pageWinners(pageSrc('<p>No tables here</p>'), 'Fixture Empty'), /winner rows/);
  await assert.rejects(pageWinners(pageSrc(podium), 'Fixture Podium'), /winner rows/); // 1 row < min 8
  await assert.rejects(pageWinners(pageSrc(podium), 'Fixture Podium 2', { min: 1, earliest: 1950 }), /starts in 1975/);
  const ok = await pageWinners(pageSrc(podium), 'Fixture Podium 3', { min: 1, earliest: 1975 });
  assert.equal(ok[0].answer, 'Sandro Munari');
});

test('parseColumnItems with firstOnly keeps the main car of each season', async () => {
  const { parseColumnItems } = await import('../src/engine/recipes/rally/_helpers.mjs');
  const a = (t) => `<a href="/wiki/${t.replace(/ /g, '_')}">${t}</a>`;
  const html = `<table><tr><th>Season</th><th>Driver</th><th>Car</th></tr>
    <tr><td>1984</td><td>Stig Blomqvist</td><td>${a('Audi Quattro A2')}<br>${a('Audi Sport Quattro S1')}</td></tr>
    <tr><td>1988</td><td>Miki Biasion</td><td>${a('Lancia Delta HF 4WD')}<br>${a('Lancia Delta HF Integrale')}</td></tr>
    <tr><td>1989</td><td>Miki Biasion</td><td>${a('Lancia Delta HF Integrale')}</td></tr></table>`;
  const all = parseColumnItems(html, 'P', /Season/, /^Car$/, { min: 1 }).map((x) => x.title);
  assert.ok(all.includes('Audi Sport Quattro S1'));
  const first = parseColumnItems(html, 'P', /Season/, /^Car$/, { min: 1, firstOnly: true }).map((x) => x.title);
  assert.deepEqual(first, ['Audi Quattro A2', 'Lancia Delta HF 4WD', 'Lancia Delta HF Integrale']);
});

test('rally car aliases drop inner spec tokens: Delta Integrale', async () => {
  const { carAliases } = await import('../src/engine/recipes/rally/_helpers.mjs');
  const al = carAliases('Lancia Delta HF Integrale');
  assert.ok(al.includes('Lancia Delta Integrale') && al.includes('Delta Integrale'));
});

test('Group B road-car members show their Group B name', async () => {
  const { default: r } = await import('../src/engine/recipes/rally/rally-group-b-car.mjs');
  const out = await r.resolve({}, { wiki: { categoryMembers: async () => ['Group B', 'Peugeot 205', 'Lancia Delta S4', 'Austin Metro'] } });
  const p = out.find((a) => a.wiki === 'Peugeot 205');
  assert.equal(p.answer, 'Peugeot 205 T16');
  assert.ok(p.aliases.includes('Peugeot 205') && !p.aliases.includes('Peugeot 205 T16'));
  assert.deepEqual(out.map((a) => a.answer), ['Peugeot 205 T16', 'Lancia Delta S4', 'MG Metro 6R4']);
});

test('WRC title cars: first car per season drops only the 1984 S1; one answer per car family', async () => {
  const { default: r } = await import('../src/engine/recipes/rally/rally-wrc-title-car.mjs');
  const a = (t, text = t, frag = '') => `<a href="/wiki/${t.replace(/ /g, '_')}${frag}">${text}</a>`;
  const seasons = [
    [1977, a('Lancia Stratos HF')],
    [1978, a('Fiat 131', 'Fiat 131 Abarth', '#The_131_as_a_rally_car')],
    [1983, `${a('Audi Quattro A1')}<br>${a('Audi Quattro A2')}`],
    [1984, `${a('Audi Quattro A2')}<br>${a('Audi Sport Quattro S1')}`],
    [1987, a('Lancia Delta HF 4WD')],
    [1988, `${a('Lancia Delta HF 4WD')}<br>${a('Lancia Delta HF Integrale')}`],
    [1989, `${a('Lancia Delta HF Integrale')}<br>${a('Lancia Delta Group A', 'Lancia Delta HF Integrale 16V')}`],
    [1991, a('Lancia Delta Group A', 'Lancia Delta HF Integrale 16V')],
    [1990, a('Toyota Celica GT-Four ST165')],
    [1992, a('Toyota Celica GT-Four', 'Toyota Celica Turbo 4WD ST185')],
  ];
  // 40 more filler seasons so the min-row check passes.
  for (let y = 1993; y < 2033; y++) seasons.push([y, a(`Car ${y}x`)]);
  const table = `<table><tr><th>Championship for drivers Season</th><th>Driver</th><th>Car</th></tr>${seasons.map(([y, c]) => `<tr><td>${y}</td><td>D</td><td>${c}</td></tr>`).join('')}</table>`;
  const out = await r.resolve({}, { json: async () => ({ parse: { text: table } }) });
  const names = out.map((x) => x.answer).filter((n) => !/^Car /.test(n));
  assert.ok(names.includes('Lancia Stratos HF'), '1977 Stratos');
  assert.ok(names.includes('Fiat 131 Abarth'), 'section link keeps the cell name');
  assert.ok(!out.some((x) => x.wiki === 'Audi Sport Quattro S1' || x.aliases.includes('Audi Sport Quattro S1')), 'S1 dropped');
  assert.deepEqual(names, ['Lancia Stratos HF', 'Fiat 131 Abarth', 'Audi Quattro A1', 'Lancia Delta HF 4WD',
    'Lancia Delta HF Integrale', 'Toyota Celica GT-Four ST165', 'Toyota Celica GT-Four']);
  const integrale = out.filter((x) => [x.answer, ...x.aliases].includes('Lancia Delta Integrale'));
  assert.equal(integrale.length, 1, 'the Integrale family is one answer');
  assert.ok(integrale[0].aliases.includes('Lancia Delta HF Integrale 16V'));
  assert.ok(out.find((x) => x.answer === 'Audi Quattro A1').aliases.includes('Audi Quattro A2'));
});

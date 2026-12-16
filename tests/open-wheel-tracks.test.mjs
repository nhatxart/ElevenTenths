import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import poleSitter from '../src/engine/recipes/open-wheel/f1-pole-sitter-at-circuit.mjs';
import penalised from '../src/engine/recipes/open-wheel/f1-penalised-driver-in-season.mjs';
import redFlag from '../src/engine/recipes/tracks-events/f1-red-flag-race.mjs';
import gpName from '../src/engine/recipes/tracks-events/f1-grand-prix-name.mjs';
import hostCountry from '../src/engine/recipes/tracks-events/f1-host-country.mjs';
import circuitHosted from '../src/engine/recipes/tracks-events/f1-circuit-hosted-gp.mjs';
import streetCircuit from '../src/engine/recipes/tracks-events/track-street-circuit.mjs';
import motogpCircuit from '../src/engine/recipes/two-wheels/motogp-gp-circuit.mjs';
import formulaE from '../src/engine/recipes/tracks-events/formula-e-circuit.mjs';
import wscVenue from '../src/engine/recipes/tracks-events/wsc-venue.mjs';
import trackInCountry from '../src/engine/recipes/tracks-events/track-circuit-in-country.mjs';
import { countryValues, COUNTRIES } from '../src/engine/recipes/endurance/_helpers.mjs';
import { resolveCandidate } from '../src/engine/challenge.mjs';
import { judge } from '../src/engine/match.mjs';
import { makeSources } from '../src/engine/sources.mjs';

const { titleFromUrl } = makeSources({ fetch: async () => { throw new Error('offline'); }, env: 'node' }).wiki;
const drv = (givenName, familyName) => ({ driverId: familyName.toLowerCase(), givenName, familyName, url: `http://en.wikipedia.org/wiki/${givenName}_${familyName}` });

// Small fake src: popularity from a views map so resolveCandidate can tier the set.
function fakeSrc(over = {}, views = {}) {
  return {
    jolpica: async () => { throw new Error('no jolpica'); },
    openf1: async () => { throw new Error('no openf1'); },
    sparql: async () => { throw new Error('no sparql'); },
    json: async () => { throw new Error('no json'); },
    ...over,
    wiki: {
      titleFromUrl,
      categoryMembers: async () => [],
      pageviews: async (titles) => new Map(titles.map((t, i) => [t, views[t] ?? 100 + i])),
      summaries: async () => new Map(),
      ...(over.wiki || {}),
    },
  };
}
const round = (answers) => ({ answers });

test('pole sitters: grid 1 fills seasons with no Jolpica qualifying data (Villeneuve, Suzuka 1996)', async () => {
  const q = (season, round, d) => ({ season, round, QualifyingResults: [{ Driver: d }] });
  const g = (season, round, d) => ({ season, round, Results: [{ grid: '1', Driver: d }] });
  const msc = drv('Michael', 'Schumacher');
  const src = fakeSrc({
    async jolpica(path) {
      if (path === 'circuits/suzuka/qualifying/1') return { RaceTable: { Races: [q('1995', '16', msc), q('2012', '15', drv('Sebastian', 'Vettel'))] } };
      if (path === 'circuits/suzuka/grid/1/results') {
        return { RaceTable: { Races: [
          g('1990', '15', drv('Ayrton', 'Senna')), // before 1994: outside the prompt
          g('1995', '16', msc),
          g('1996', '16', drv('Jacques', 'Villeneuve')), // no qualifying rows that season
          g('2012', '15', drv('Grid', 'Penalty')), // qualifying exists: grid 1 is not pole
        ] } };
      }
      throw new Error(path);
    },
  });
  const out = await poleSitter.resolve({ id: 'suzuka', name: 'Suzuka' }, src);
  assert.deepEqual(out.map((a) => a.answer).sort(), ['Jacques Villeneuve', 'Michael Schumacher', 'Sebastian Vettel']);
});

test('pole sitters: a failed grid call fails the candidate (no partial set)', async () => {
  const src = fakeSrc({ async jolpica(path) { if (path.includes('qualifying')) return { RaceTable: { Races: [] } }; throw new Error('down'); } });
  await assert.rejects(poleSitter.resolve({ id: 'suzuka', name: 'Suzuka' }, src), /down/);
});

test('no open-wheel or tracks recipe reads Jolpica sprint results', () => {
  for (const dir of ['open-wheel', 'tracks-events']) {
    const base = new URL(`../src/engine/recipes/${dir}/`, import.meta.url);
    for (const f of readdirSync(base)) assert.doesNotMatch(readFileSync(new URL(f, base), 'utf8'), /jolpica\([^)]*sprint/i, `${dir}/${f}`);
  }
});

test('penalised drivers is not tagged deep (most of the grid qualifies)', () => {
  assert.notEqual(penalised.difficulty, 'deep');
});

function redFlagSrc() {
  return fakeSrc({
    async openf1(path) {
      if (path === 'race_control') return [{ session_key: 1 }, { session_key: 2 }, { session_key: 3 }, { session_key: 4 }];
      if (path === 'sessions') return [1, 2, 3, 4].map((k) => ({ session_key: k, meeting_key: k, session_name: k === 4 ? 'Sprint' : 'Race' }));
      if (path === 'meetings') {
        return [
          { meeting_key: 1, year: 2024, meeting_name: 'Monaco Grand Prix' },
          { meeting_key: 2, year: 2023, meeting_name: 'Mexico City Grand Prix' },
          { meeting_key: 3, year: 2023, meeting_name: 'São Paulo Grand Prix' },
          { meeting_key: 4, year: 2025, meeting_name: 'São Paulo Grand Prix' },
        ];
      }
      throw new Error(path);
    },
  });
}

test('red-flag GPs: bare place name, GP form and the old Mexican name all match', async () => {
  const out = await redFlag.resolve({}, redFlagSrc());
  const r = round(out);
  for (const [input, want] of [
    ['Monaco', '2024 Monaco Grand Prix'], ['Monaco GP', '2024 Monaco Grand Prix'], ['monaco grand prix', '2024 Monaco Grand Prix'],
    ['Mexican Grand Prix', '2023 Mexico City Grand Prix'], ['Mexican GP', '2023 Mexico City Grand Prix'], ['Mexico City', '2023 Mexico City Grand Prix'],
    ['2023 Mexican GP', '2023 Mexico City Grand Prix'], ['2023 Brazilian Grand Prix', '2023 São Paulo Grand Prix'],
    ['2025 Sao Paulo GP', '2025 São Paulo Grand Prix'],
  ]) {
    const res = judge(r, input);
    assert.ok(res.ok, input);
    assert.equal(res.answer.answer, want, input);
  }
  assert.ok(judge(r, 'Sao Paulo').ok, 'a shared bare name still scores');
  assert.equal(judge(r, '2024 Mexican GP').ok, false, 'wrong year');
});

test('GP names: short, GP and bare forms', async () => {
  const src = fakeSrc({
    json: async () => ({ parse: { links: [
      { ns: 0, title: '1950 Monaco Grand Prix', exists: true },
      { ns: 0, title: '1963 Mexican Grand Prix', exists: true },
      { ns: 0, title: '2021 Mexico City Grand Prix', exists: true },
    ] } }),
    jolpica: async () => null,
  });
  const out = await gpName.resolve({}, src);
  const r = round(out);
  assert.equal(judge(r, 'Monaco').answer.answer, 'Monaco Grand Prix');
  assert.equal(judge(r, 'Monaco GP').answer.answer, 'Monaco Grand Prix');
  assert.equal(judge(r, 'Mexican GP').answer.answer, 'Mexican Grand Prix');
  assert.equal(judge(r, 'Mexico City GP').answer.answer, 'Mexico City Grand Prix');
});

test('host countries: popularity and fact come from the Grand Prix article, not the country page', async () => {
  const src = fakeSrc({
    jolpica: async () => ({ CircuitTable: { Circuits: [
      { Location: { country: 'Bahrain' } }, { Location: { country: 'India' } }, { Location: { country: 'UK' } },
      { Location: { country: 'Monaco' } }, { Location: { country: 'UAE' } }, { Location: { country: 'USA' } },
      { Location: { country: 'Brazil' } }, { Location: { country: 'Netherlands' } }, { Location: { country: 'Atlantis' } },
    ] } }),
  });
  const out = await hostCountry.resolve({}, src);
  const by = Object.fromEntries(out.map((a) => [a.answer, a.wiki]));
  assert.equal(by.Bahrain, 'Bahrain Grand Prix');
  assert.equal(by.India, 'Indian Grand Prix');
  assert.equal(by['United Kingdom'], 'British Grand Prix');
  assert.equal(by['United Arab Emirates'], 'Abu Dhabi Grand Prix');
  assert.equal(by['United States'], 'United States Grand Prix');
  assert.equal(by.Netherlands, 'Dutch Grand Prix');
  assert.equal(by.Atlantis, 'Atlantis', 'an unmapped new host falls back to its country page');
  assert.ok(judge(round(out), 'Holland').ok);
});

test('F1 circuits: Le Mans points at the Bugatti Circuit, not the Circuit de la Sarthe', async () => {
  const c = (circuitId, circuitName, locality, url) => ({ circuitId, circuitName, url, Location: { locality, country: 'X' } });
  const list = [
    c('lemans', 'Le Mans', 'Le Mans', 'https://en.wikipedia.org/wiki/Circuit_de_la_Sarthe#Bugatti_Circuit'),
    c('vegas', 'Las Vegas Strip Street Circuit', 'Las Vegas', 'https://en.wikipedia.org/wiki/Las_Vegas_Grand_Prix#Circuit'),
    // Jolpica's ids are crossed: las_vegas is the 1981-82 Caesars Palace track but links to the Strip.
    c('las_vegas', 'Las Vegas Street Circuit', 'Nevada', 'https://en.wikipedia.org/wiki/Las_Vegas_Strip_Circuit'),
    ...Array.from({ length: 8 }, (_, i) => c(`c${i}`, `Circuit ${'ABCDEFGH'[i]}ville`, `Town${i}`, `https://en.wikipedia.org/wiki/C${i}`)),
  ];
  const recipe = { ...circuitHosted };
  const src = fakeSrc({ jolpica: async () => ({ CircuitTable: { Circuits: list } }) });
  const { answers } = await resolveCandidate({ recipe, params: {} }, src);
  const lm = answers.find((a) => a.answer === 'Le Mans');
  assert.equal(lm.wiki, 'Bugatti Circuit');
  assert.equal(answers.find((a) => a.answer === 'Las Vegas Strip Street Circuit').wiki, 'Las Vegas Strip Circuit');
  assert.equal(answers.find((a) => a.answer === 'Las Vegas Street Circuit').wiki, 'Caesars Palace Grand Prix');
  const r = round(answers);
  assert.equal(judge(r, 'Caesars Palace').answer.answer, 'Las Vegas Street Circuit');
  assert.equal(judge(r, 'Las Vegas').answer.answer, 'Las Vegas Strip Street Circuit');
  assert.equal(judge(r, 'Circuit de la Sarthe').ok, false);
  assert.ok(judge(r, 'Bugatti Circuit').ok);
  assert.ok(judge(r, 'Le Mans').ok);
});

const row = (label, title = label) => ({ itemLabel: { value: label }, article: { value: `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}` }, sitelinks: { value: '5' } });

test('track in country: Jolpica-only circuits get the fixed title and aliases', async () => {
  const src = fakeSrc({
    sparql: async () => [row('Long Beach Street Circuit')],
    jolpica: async () => ({ CircuitTable: { Circuits: [
      { circuitId: 'las_vegas', circuitName: 'Las Vegas Street Circuit', url: 'https://en.wikipedia.org/wiki/Las_Vegas_Strip_Circuit', Location: { country: 'USA' } },
    ] } }),
  });
  const out = await trackInCountry.resolve({ q: 'Q30', jol: 'USA', name: 'the United States' }, src);
  const cp = out.find((a) => a.answer === 'Las Vegas Street Circuit');
  assert.equal(cp.wiki, 'Caesars Palace Grand Prix');
  assert.ok(cp.aliases.includes('Caesars Palace'));
});

test('street circuits: public-road courses dropped, short city names accepted', async () => {
  const rows = ['Circuit de Monaco', 'Circuit de Pau-Ville', 'Solitude Race Track', 'Dundrod Circuit', 'Snaefell Mountain Course',
    'Ards Circuit', 'Solitude Racetrack', 'Isle of Man TT Mountain Course',
    'Marina Bay Street Circuit', 'Long Beach Street Circuit', 'Detroit street circuit', 'Adelaide Street Circuit', 'Guia Circuit'].map((t) => row(t));
  const src = fakeSrc({ sparql: async () => rows });
  const out = await streetCircuit.resolve({}, src);
  const names = out.map((a) => a.answer);
  for (const bad of ['Solitude Race Track', 'Dundrod Circuit', 'Snaefell Mountain Course', 'Ards Circuit', 'Solitude Racetrack', 'Isle of Man TT Mountain Course']) assert.ok(!names.includes(bad), bad);
  const r = round(out);
  assert.equal(judge(r, 'Pau').answer.answer, 'Circuit de Pau-Ville');
  assert.equal(judge(r, 'Monaco').answer.answer, 'Circuit de Monaco');
  assert.equal(judge(r, 'Detroit').answer.answer, 'Detroit street circuit');
});

test('motorcycle GP circuits: the miscategorised Adelaide Street Circuit is dropped', async () => {
  const src = fakeSrc({ wiki: { categoryMembers: async () => ['TT Circuit Assen', 'Adelaide Street Circuit', 'Phillip Island Grand Prix Circuit'] } });
  const out = await motogpCircuit.resolve({}, src);
  assert.deepEqual(out.map((a) => a.wiki), ['TT Circuit Assen', 'Phillip Island Grand Prix Circuit']);
});

test('endurance nationality: country for sport (P1532) wins over citizenship (P27) when both exist', () => {
  const q = countryValues(COUNTRIES.German);
  assert.match(q, /wdt:P1532 \?country/);
  assert.match(q, /FILTER NOT EXISTS \{ \?item wdt:P1532 \[\] \}/);
  assert.doesNotMatch(q, /wdt:P27\|wdt:P1532/);
});

test('endurance nationality: British includes the home nations P1532 often names (Jim Clark: Scotland)', () => {
  for (const q of ['Q145', 'Q21', 'Q22', 'Q25', 'Q26']) assert.ok(COUNTRIES.British.qids.includes(q), q);
  assert.match(countryValues(COUNTRIES.British), /wd:Q22/);
});

const art = (t) => `https://en.wikipedia.org/wiki/${encodeURIComponent(t.replace(/ /g, '_'))}`;
// Fake WDQS: the navbox query (mwapi links) returns navbox titles; the alias query returns rows.
function wdqs({ navbox = [], aliases = {}, failNavbox = false, failAliases = false } = {}) {
  return async (q) => {
    if (/mwapi:generator "links"/.test(q)) {
      if (failNavbox) throw new Error('wdqs down');
      return navbox.map((t) => ({ title: { value: t } }));
    }
    if (/skos:altLabel/.test(q)) {
      if (failAliases) throw new Error('wdqs down');
      return Object.entries(aliases).flatMap(([t, vs]) => vs.map((v) => ({ article: { value: art(t) }, alt: { value: v } })));
    }
    throw new Error('unexpected query');
  };
}

test('formula-e-circuit: mid, never-run venues denied, short names and Wikidata aliases match', async () => {
  assert.equal(formulaE.difficulty, 'mid');
  const cat = ['Circuit de Monaco', 'Tempelhof Airport Street Circuit', 'Excel London', 'Brands Hatch', 'Circuit Zandvoort',
    'Circuit of the Americas', 'Riyadh Street Circuit', 'Long Beach Street Circuit', 'Marina Bay Street Circuit', 'Sanya Street Circuit',
    "Circuito Cittadino dell'EUR", 'Circuit Ricardo Tormo', 'Autódromo Hermanos Rodríguez', 'Miami International Autodrome'];
  let asked;
  const src = fakeSrc({
    wiki: { categoryMembers: async (c) => { asked = c; return cat; } },
    sparql: wdqs({ aliases: { 'Autódromo Hermanos Rodríguez': ['Mexico City'] } }),
  });
  const { answers } = await resolveCandidate({ recipe: formulaE, params: {} }, src);
  assert.equal(asked, 'Formula E circuits');
  const names = answers.map((a) => a.answer);
  for (const no of ['Brands Hatch', 'Circuit Zandvoort', 'Circuit of the Americas']) assert.ok(!names.includes(no), no);
  assert.ok(names.includes('Miami International Autodrome'));
  const r = round(answers);
  for (const [input, want] of [['Monaco', 'Circuit de Monaco'], ['Tempelhof', 'Tempelhof Airport Street Circuit'],
    ['EUR', "Circuito Cittadino dell'EUR"], ['Rome', "Circuito Cittadino dell'EUR"], ['Valencia', 'Circuit Ricardo Tormo'],
    ['Mexico City', 'Autódromo Hermanos Rodríguez']]) assert.equal(judge(r, input).answer?.answer, want, input);
  // Aliases are extras: a failed alias query still resolves; a failed category call fails.
  const noAlias = fakeSrc({ wiki: { categoryMembers: async () => cat }, sparql: wdqs({ failAliases: true }) });
  assert.equal((await formulaE.resolve({}, noAlias)).length, cat.length - 3);
  const bad = fakeSrc({ wiki: { categoryMembers: async () => { throw new Error('429'); } }, sparql: wdqs() });
  await assert.rejects(formulaE.resolve({}, bad), /429/);
});

test('wsc-venue: category plus navbox venues (Le Mans), both required, natural aliases', async () => {
  assert.equal(wscVenue.difficulty, 'deep');
  const cat = ['Circuit de Spa-Francorchamps', 'Mille Miglia', 'Zeltweg Air Base', 'Sebring International Raceway',
    'Autodrome de Linas-Montlhéry', 'Brands Hatch', 'Nürburgring', 'Autopolis', 'Circuito delle Madonie', 'Reims-Gueux', 'Red Bull Ring'];
  const navbox = ['Circuit de la Sarthe', 'Dijon-Prenois', 'Autodromo di Pergusa', 'Carrera Panamericana', 'Nürburgring',
    'List of World Sportscar Championship circuits', 'World Sportscar Championship'];
  const src = fakeSrc({
    wiki: { categoryMembers: async () => cat },
    sparql: wdqs({ navbox, aliases: { 'Red Bull Ring': ['Österreichring'], 'Circuit de la Sarthe': ['Le Mans'] } }),
  });
  const { answers } = await resolveCandidate({ recipe: wscVenue, params: {} }, src);
  const names = answers.map((a) => a.answer);
  for (const want of ['Circuit de la Sarthe', 'Dijon-Prenois', 'Autodromo di Pergusa', 'Carrera Panamericana']) assert.ok(names.includes(want), want);
  assert.equal(names.length, cat.length + 4, 'union without duplicates, list page and series article');
  const r = round(answers);
  for (const [input, want] of [['Spa', 'Circuit de Spa-Francorchamps'], ['Montlhery', 'Autodrome de Linas-Montlhéry'],
    ['Targa Florio', 'Circuito delle Madonie'], ['Reims', 'Reims-Gueux'], ['Osterreichring', 'Red Bull Ring'],
    ['Le Mans', 'Circuit de la Sarthe'], ['Dijon', 'Dijon-Prenois'], ['Pergusa', 'Autodromo di Pergusa']]) assert.equal(judge(r, input).answer?.answer, want, input);
  assert.equal(judge(r, 'Base').ok, false);
  const noNav = fakeSrc({ wiki: { categoryMembers: async () => cat }, sparql: wdqs({ failNavbox: true }) });
  await assert.rejects(wscVenue.resolve({}, noNav), /wdqs down/);
  const emptyNav = fakeSrc({ wiki: { categoryMembers: async () => cat }, sparql: wdqs({ navbox: [] }) });
  await assert.rejects(wscVenue.resolve({}, emptyNav), /no links/);
  const noCat = fakeSrc({ wiki: { categoryMembers: async () => { throw new Error('429'); } }, sparql: wdqs({ navbox }) });
  await assert.rejects(wscVenue.resolve({}, noCat), /429/);
});

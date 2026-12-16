import test from 'node:test';
import assert from 'node:assert/strict';
import { shortNames, addShortAliases, NOT_ARCADE, NOT_CANCELLED, SIM_CATEGORY, wp } from '../src/engine/recipes/sim-racing/_helpers.mjs';
import { isSimStudio } from '../src/engine/recipes/sim-racing/studios.mjs';
import RECIPES from '../src/engine/recipes/sim-racing/index.mjs';
import { resolveCandidate } from '../src/engine/challenge.mjs';
import { judge } from '../src/engine/match.mjs';
import { makeSources } from '../src/engine/sources.mjs';

const { titleFromUrl } = makeSources({ fetch: async () => { throw new Error('offline'); }, env: 'node' }).wiki;
const byId = (id) => RECIPES.find((r) => r.id === id);
const lit = (value) => ({ value });
const W = (t) => lit(`https://en.wikipedia.org/wiki/${t.replace(/ /g, '_')}`);
const Q = (n) => lit(`http://www.wikidata.org/entity/${n}`);

test('shortNames: initialisms, series numbers, title codes and legal suffixes', () => {
  const has = (name, ...xs) => { const s = shortNames(name); for (const x of xs) assert.ok(s.includes(x), `${name} -> ${x} (got ${s})`); };
  has('Image Space Incorporated', 'ISI', 'Image Space');
  has('Assetto Corsa Competizione', 'ACC');
  has('Gran Turismo 7', 'GT7');
  has('Grand Prix 4', 'GP4');
  has('RFactor 2', 'RF2');
  has('rFactor 2', 'rF2');
  has('R4: Ridge Racer Type 4', 'R4');
  has('Kunos Simulazioni', 'Kunos');
  has('Papyrus Design Group', 'Papyrus');
  has('Reiza Studios', 'Reiza');
  has('Slightly Mad Studios', 'SMS');
  has('Live for Speed', 'LFS');
  has('Richard Burns Rally', 'RBR');
  assert.deepEqual(shortNames('Assetto Corsa'), []); // 2 letters: too short
  assert.deepEqual(shortNames('Automobilista 2'), []); // one-word series: no initials
  assert.deepEqual(shortNames('Motorsport Games'), []); // leftover is a generic word
  assert.deepEqual(shortNames('F1 Championship Season 2000'), []); // not all words
});

test('addShortAliases: Wikidata alt labels kept, collisions and generic words dropped', () => {
  const mk = (answer, altAliases = []) => ({ answer, aliases: [answer], altAliases, wiki: answer });
  const out = addShortAliases([
    mk('Automobilista 2', ['AMS2']),
    mk('Need for Speed: Shift', ['NFS', 'Shift']),
    mk('Need for Speed: Most Wanted', ['NFS']),
    mk('Race – The Official WTCC Game', ['Race', 'RACE']),
    mk('Grand Prix Legends'),
    mk('Gran Prix Legends Revival'), // made-up: shares no initialism (GPLR)
  ]);
  const al = (n) => out.find((a) => a.answer === n).aliases;
  assert.ok(al('Automobilista 2').includes('AMS2'));
  assert.ok(!al('Need for Speed: Shift').includes('NFS') && !al('Need for Speed: Most Wanted').includes('NFS'));
  assert.ok(al('Need for Speed: Shift').includes('Shift'));
  assert.ok(!al('Race – The Official WTCC Game').some((x) => /^race$/i.test(x)));
  assert.ok(al('Grand Prix Legends').includes('GPL'));
  assert.ok(out.every((a) => !('altAliases' in a)));
  // An initialism equal to another answer's name is not added.
  const clash = addShortAliases([mk('Super Mega Speed'), mk('SMS')]);
  assert.ok(!clash[0].aliases.includes('SMS'));
});

test('addShortAliases: games that share a title keep their full Wikipedia title', () => {
  const out = addShortAliases([
    { answer: 'Forza Motorsport', aliases: [], wiki: 'Forza Motorsport (2005 video game)' },
    { answer: 'Forza Motorsport', aliases: [], wiki: 'Forza Motorsport (2023 video game)' },
  ]);
  assert.deepEqual(out.map((a) => a.answer), ['Forza Motorsport (2005 video game)', 'Forza Motorsport (2023 video game)']);
  assert.ok(out.every((a) => a.aliases.includes('Forza Motorsport')));
});

test('isSimStudio: racing specialists and multi-sim developers in, publishers and porters out', () => {
  // Wikidata counts (2026-12-16): sim racing games developed, racing games, all video games.
  assert.equal(isSimStudio({ sims: 2, racing: 5, all: 6 }), true); // Kunos Simulazioni
  assert.equal(isSimStudio({ sims: 2, racing: 2, all: 2 }), true); // Reiza Studios
  assert.equal(isSimStudio({ sims: 4, racing: 6, all: 71 }), true); // MicroProse (Grand Prix 1-4)
  assert.equal(isSimStudio({ sims: 2, racing: 19, all: 669 }), false); // Konami
  assert.equal(isSimStudio({ sims: 1, racing: 27, all: 456 }), false); // Sega
  assert.equal(isSimStudio({ sims: 1, racing: 15, all: 180 }), false); // Electronic Arts
  assert.equal(isSimStudio({ sims: 1, racing: 3, all: 31 }), false); // Feral Interactive
});

// A fake source for the sim studio recipe: four SPARQL shapes plus one category.
const STUDIOS = [
  // [qid, enwiki title or null, English label, sims, racing, all]
  ['Q17781287', 'Kunos Simulazioni', 'Kunos Simulazioni', 2, 5, 6],
  ['Q3739871', 'Image Space Incorporated', 'Image Space Incorporated', 5, 11, 11],
  ['Q1087007', 'Papyrus Design Group', 'Papyrus Design Group', 4, 10, 10],
  ['Q24255800', null, 'Reiza Studios', 2, 2, 2],
  ['Q2061879', null, 'SimBin', 6, 8, 8],
  ['Q1193145', 'Slightly Mad Studios', 'Slightly Mad Studios', 2, 8, 8],
  ['Q1053684', 'Polyphony Digital', 'Polyphony Digital', 4, 17, 18],
  ['Q130729', 'Turn 10 Studios', 'Turn 10 Studios', 5, 12, 28],
  ['Q652421', 'MicroProse', 'MicroProse', 4, 6, 71],
  ['Q45700', 'Konami', 'Konami', 2, 19, 669],
  ['Q122741', 'Sega', null, 1, 27, 456],
  ['Q173941', 'Electronic Arts', 'Electronic Arts', 1, 15, 180],
  ['Q863618', 'Feral Interactive', 'Feral Interactive', 1, 3, 31],
];
function studioSrc({ categoryFails = false, partialCounts = false } = {}) {
  const queries = [];
  return {
    queries,
    async sparql(q) {
      queries.push(q);
      if (q.includes('ORDER BY DESC(?sl)')) return [];
      if (q.includes('VALUES ?article')) return [{ item: Q('Q96774684'), article: W('Automobilista 2'), sl: lit('10') }];
      if (q.includes('SELECT DISTINCT ?item')) return [{ item: Q('Q50296420') }];
      if (q.includes('AS ?sims')) {
        return STUDIOS.map(([q2, t, l, sims]) => ({ dev: Q(q2), sl: lit('20'), sims: lit(String(sims)), ...(t ? { article: W(t) } : {}), ...(l ? { label: lit(l) } : {}) }));
      }
      if (q.includes('AS ?all')) return STUDIOS.slice(partialCounts ? 3 : 0).map(([q2, , , , racing, all]) => ({ dev: Q(q2), all: lit(String(all)), racing: lit(String(racing)) }));
      throw new Error(`unexpected query ${q.slice(0, 80)}`);
    },
    wiki: {
      titleFromUrl,
      async categoryMembers(cat) {
        assert.equal(cat, SIM_CATEGORY);
        if (categoryFails) throw new Error('HTTP 429');
        return ['Sim racing', 'Automobilista 2', 'Category:Something'];
      },
      async pageviews(titles) { return new Map([...titles].map((t) => [t, t.length])); },
      async summaries(titles) { return new Map([...titles].map((t) => [t, `${t} is a studio.`])); },
    },
  };
}

test('sim studios: publishers and porters filtered out, Reiza and SimBin in, short names accepted', async () => {
  const src = studioSrc();
  const r = await resolveCandidate({ recipe: byId('sim-racing-studio-sim-racing'), params: {} }, src);
  const names = r.answers.map((a) => a.answer);
  for (const n of ['Konami', 'Sega', 'Electronic Arts', 'Feral Interactive']) assert.ok(!names.includes(n), n);
  for (const n of ['Reiza Studios', 'SimBin', 'MicroProse', 'Kunos Simulazioni']) assert.ok(names.includes(n), n);
  const credited = (x) => { const j = judge(r, x); return j.ok ? j.answer.answer : null; };
  assert.equal(credited('Kunos'), 'Kunos Simulazioni');
  assert.equal(credited('ISI'), 'Image Space Incorporated');
  assert.equal(credited('Papyrus'), 'Papyrus Design Group');
  assert.equal(credited('Reiza'), 'Reiza Studios');
  assert.equal(credited('SMS'), 'Slightly Mad Studios');
  // The sim games behind the studios exclude arcade releases.
  assert.ok(src.queries.some((q) => q.includes('VALUES ?article') && q.includes(NOT_ARCADE())));
  assert.ok(src.queries.some((q) => q.includes('SELECT DISTINCT ?item') && q.includes(NOT_ARCADE())));
});

test('sim studios and sim games fail when the category source fails (no partial set)', async () => {
  await assert.rejects(byId('sim-racing-studio-sim-racing').resolve({}, studioSrc({ categoryFails: true })), /429/);
  await assert.rejects(byId('sim-racing-game-sim-racing').resolve({}, studioSrc({ categoryFails: true })), /429/);
});

test('sim-racing recipes hold no hand-written list of sim titles', async () => {
  const mod = await import('../src/engine/recipes/sim-racing/_helpers.mjs');
  assert.equal(mod.SIM_TITLES, undefined);
});

test('game-by-genre has at least 3 parameter choices (arcade is one of them)', () => {
  const r = byId('sim-racing-game-by-genre');
  const seen = new Set();
  let s = 1;
  const rng = { pick: (xs) => xs[(s++) % xs.length] };
  for (let i = 0; i < 12; i++) seen.add(r.prompt(r.params(rng)));
  assert.ok(seen.size >= 3, [...seen].join(' / '));
});

test('wp encodes titles the way Wikidata stores sitelinks', () => {
  assert.equal(wp("Hard Drivin'"), '<https://en.wikipedia.org/wiki/Hard_Drivin%27>');
  assert.equal(wp('R4: Ridge Racer Type 4'), '<https://en.wikipedia.org/wiki/R4:_Ridge_Racer_Type_4>');
  assert.equal(wp('Race – The Official WTCC Game'), '<https://en.wikipedia.org/wiki/Race_%E2%80%93_The_Official_WTCC_Game>');
  assert.equal(wp('PlayStation_(console)'), '<https://en.wikipedia.org/wiki/PlayStation_(console)>');
  assert.equal(wp('Warm Up!'), '<https://en.wikipedia.org/wiki/Warm_Up!>');
  assert.equal(wp('Who? & Why#1'), '<https://en.wikipedia.org/wiki/Who%3F_%26_Why%231>');
});

test('generic leftovers are not studio short names; real shorthand is', () => {
  for (const n of ['London Studio', 'Human Entertainment', 'Ocean Software', 'Evolution Studios', 'Rage Software', 'Vivid Games', 'Gaia Games', 'Juice Games']) {
    assert.ok(!shortNames(n).some((x) => !/^[A-Z]{3,}$/.test(x)), `${n}: ${shortNames(n)}`);
  }
  assert.ok(shortNames('Milestone S.r.l.').includes('Milestone'));
});

test('cancelled games are filtered in the series and sim queries', async () => {
  const queries = [];
  const src = {
    async sparql(q) { queries.push(q); return []; },
    wiki: { titleFromUrl, async categoryMembers() { return ['Gran Turismo for Boys']; } },
  };
  await byId('sim-racing-game-in-series').resolve({ name: 'Gran Turismo', q: 'Q652928', titlePrefix: 'Gran Turismo' }, src);
  await byId('sim-racing-game-sim-racing').resolve({}, src);
  assert.ok(queries.length >= 3);
  for (const q of queries) assert.ok(q.includes(NOT_CANCELLED()), q.slice(0, 80));
});

test('sim studios: a partial counts answer fails the candidate', async () => {
  await assert.rejects(byId('sim-racing-studio-sim-racing').resolve({}, studioSrc({ partialCounts: true })), /no output counts/);
});

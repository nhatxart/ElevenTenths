// Racing video games filtered by series / publisher / developer / platform / genre / year.
// All answers: Wikidata video games with genre racing video game (or a subgenre) and an
// English Wikipedia article.
import { games, gamesFirstReleasedBetween, simGames, wp } from './_helpers.mjs';

const RACING = '?item wdt:P136/wdt:P279* wd:Q860750 .';
const mk = (o) => ({ group: 'sim-racing', ...o });

// Series by Wikidata "part of the series" (P179). For Gran Turismo that item is incomplete
// (misses GT7), so racing games whose English Wikipedia title starts with "Gran Turismo" are
// added (a keyword filter, not a title list); Tourist Trophy and the Concept editions are
// excluded as spin-offs.
const SERIES = [
  { name: 'Need for Speed', q: 'Q55679' },
  { name: 'Gran Turismo', q: 'Q652928', titlePrefix: 'Gran Turismo', exclude: ['Tourist Trophy', 'Gran Turismo Concept', 'Gran Turismo HD Concept'] },
  { name: 'Ridge Racer', q: 'Q389781' },
  { name: 'Test Drive', q: 'Q1339152' },
  { name: 'Codemasters/EA F1', q: 'Q1437614' },
  { name: 'Colin McRae Rally and Dirt', q: 'Q1868782' },
];
// Series with 10-12 articled racing games (Wikidata, 2026-12-16).
const MINOR_SERIES = [
  { name: 'Asphalt', q: 'Q736972' },
  { name: 'F-Zero', q: 'Q6720878' },
  { name: 'Top Gear', q: 'Q3993398' },
  { name: 'Wipeout', q: 'Q1416204' },
  { name: 'MotoGP', q: 'Q21190191' },
  { name: 'Hot Wheels', q: 'Q108371023' },
];
function seriesFilter(p) {
  if (!p.titlePrefix) return `${RACING} ?item wdt:P179 wd:${p.q} .`;
  return `${RACING} { ?item wdt:P179 wd:${p.q} . } UNION { ?ta schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?tn . FILTER(STRSTARTS(?tn, ${JSON.stringify(p.titlePrefix)})) }`;
}
const seriesGames = (p, src) => games(src, seriesFilter(p), { exclude: p.exclude });

const PUBLISHERS = [
  { name: 'Electronic Arts', t: 'Electronic_Arts' },
  // Wikidata wrongly lists Sega as publisher of Crash Team Racing Nitro-Fueled.
  { name: 'Sega', t: 'Sega', exclude: ['Crash Team Racing Nitro-Fueled'] },
  { name: 'Codemasters', t: 'Codemasters' },
  { name: 'Nintendo', t: 'Nintendo' },
  { name: 'Namco', t: 'Namco' },
  { name: 'THQ', t: 'THQ' },
];
const DEVELOPERS = [
  { name: 'Codemasters', t: 'Codemasters' },
  { name: 'Namco', t: 'Namco' },
  { name: 'Criterion Games', t: 'Criterion_Games' },
  { name: 'Sega AM2', t: 'Sega_AM2' },
  { name: 'Polyphony Digital', t: 'Polyphony_Digital' },
];
const PLATFORMS = [
  { name: 'PlayStation', t: 'PlayStation_(console)' },
  { name: 'PlayStation 2', t: 'PlayStation_2' },
  { name: 'Nintendo 64', t: 'Nintendo_64' },
  { name: 'Sega Dreamcast', t: 'Dreamcast' },
  { name: 'Super Nintendo Entertainment System', t: 'Super_Nintendo_Entertainment_System' },
];
const GENRES = [
  { prompt: 'Name a kart racing game', filter: '?item wdt:P136/wdt:P279* wd:Q18759108 .', what: 'kart racing games' },
  // Arcade classics (Out Run, Daytona USA, Sega Rally, Ridge Racer) are tagged racing + arcade cabinet.
  { prompt: 'Name a racing video game released in arcades', filter: `${RACING} ?item wdt:P400 wd:Q192851 .`, what: 'racing games released on arcade machines' },
  // Off-road, motocross and supercross subgenres together (about 15 articled games).
  { prompt: 'Name an off-road racing video game (rally raid, trucks, motocross...)', filter: '{ ?item wdt:P136/wdt:P279* wd:Q73476571 . } UNION { ?item wdt:P136/wdt:P279* wd:Q109942850 . } UNION { ?item wdt:P136/wdt:P279* wd:Q111306718 . }', what: 'off-road, motocross and supercross racing games' },
];
// Half-decades keep every range under about 400 games, so no arbitrary cut is needed.
const PERIODS = [
  { a: 1970, b: 1989 }, { a: 1990, b: 1994 }, { a: 1995, b: 1999 }, { a: 2000, b: 2004 },
  { a: 2005, b: 2009 }, { a: 2010, b: 2014 }, { a: 2015, b: 2019 },
];


export default [
  mk({
    id: 'sim-racing-game-in-series', series: 'Racing games', difficulty: 'easy',
    params: (rng) => rng.pick(SERIES),
    prompt: (p) => `Name a video game in the ${p.name} series`,
    explain: (p) => `Racing video games in the ${p.name} series (Wikidata series property; Gran Turismo also by title prefix, spin-offs excluded).`,
    resolve: (p, src) => seriesGames(p, src),
  }),
  mk({
    id: 'sim-racing-game-by-publisher', series: 'Racing games', difficulty: 'easy',
    params: (rng) => rng.pick(PUBLISHERS),
    prompt: (p) => `Name a racing video game published by ${p.name}`,
    explain: (p) => `Racing video games with ${p.name} as publisher (Wikidata).`,
    resolve: (p, src) => games(src, `${RACING} ${wp(p.t)} schema:about ?pub . ?item wdt:P123 ?pub .`, { exclude: p.exclude }),
  }),
  mk({
    id: 'sim-racing-game-for-platform', series: 'Racing games', difficulty: 'mid',
    params: (rng) => rng.pick(PLATFORMS),
    prompt: (p) => `Name a racing video game released for the ${p.name}`,
    explain: (p) => `Racing video games with ${p.name} listed as a platform (Wikidata).`,
    resolve: (p, src) => games(src, `${RACING} ${wp(p.t)} schema:about ?plat . ?item wdt:P400 ?plat .`),
  }),
  mk({
    id: 'sim-racing-game-by-developer', series: 'Racing games', difficulty: 'mid',
    params: (rng) => rng.pick(DEVELOPERS),
    prompt: (p) => `Name a racing video game developed by ${p.name}`,
    explain: (p) => `Racing video games with ${p.name} as developer (Wikidata).`,
    resolve: (p, src) => games(src, `${RACING} ${wp(p.t)} schema:about ?dev . ?item wdt:P178 ?dev .`),
  }),
  mk({
    id: 'sim-racing-game-by-genre', series: 'Racing games', difficulty: 'easy',
    params: (rng) => rng.pick(GENRES),
    prompt: (p) => p.prompt,
    explain: (p) => `Wikidata ${p.what} with an English Wikipedia article.`,
    resolve: (p, src) => games(src, p.filter),
  }),
  mk({
    id: 'sim-racing-game-by-decade', series: 'Racing games', difficulty: 'mid',
    params: (rng) => rng.pick(PERIODS),
    prompt: (p) => `Name a racing video game first released between ${p.a} and ${p.b}`,
    explain: (p) => `Racing games whose earliest Wikidata release date falls in ${p.a}-${p.b}; ports and re-releases do not count.`,
    resolve: (p, src) => gamesFirstReleasedBetween(src, RACING, p.a, p.b),
  }),
  mk({
    id: 'sim-racing-game-sim-racing', series: 'Sim racing', difficulty: 'deep',
    params: () => ({}),
    prompt: () => 'Name a sim racing video game',
    explain: () => 'Games Wikidata tags as sim racing plus video games in Wikipedia\'s "Racing simulators" category; arcade releases excluded.',
    resolve: (p, src) => simGames(src),
  }),
  mk({
    id: 'sim-racing-game-minor-series', series: 'Racing games', difficulty: 'deep',
    params: (rng) => rng.pick(MINOR_SERIES),
    prompt: (p) => `Name an installment of the ${p.name} racing franchise`,
    explain: (p) => `Racing video games Wikidata lists as part of the ${p.name} series.`,
    resolve: (p, src) => seriesGames(p, src),
  }),
];

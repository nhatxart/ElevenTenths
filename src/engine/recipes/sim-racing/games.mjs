// Racing video games filtered by series / publisher / developer / platform / genre / year.
// All answers: Wikidata video games with genre racing video game (or a subgenre) and an
// English Wikipedia article.
import { games, wp } from './_helpers.mjs';

const RACING = '?item wdt:P136/wdt:P279* wd:Q860750 .';
const mk = (o) => ({ group: 'sim-racing', ...o });

const SERIES = [
  { name: 'Need for Speed', q: 'Q55679' },
  { name: 'Gran Turismo', q: 'Q652928' },
  { name: 'Ridge Racer', q: 'Q389781' },
  { name: 'Test Drive', q: 'Q1339152' },
  { name: 'F1', q: 'Q1437614' },
];
const MINOR_SERIES = [
  { name: 'Asphalt', q: 'Q736972' },
  { name: 'F-Zero', q: 'Q6720878' },
  { name: 'Top Gear', q: 'Q3993398' },
];
const seriesFilter = (p) => `${RACING} ?item wdt:P179 wd:${p.q} .`;

const PUBLISHERS = [
  { name: 'Electronic Arts', t: 'Electronic_Arts' },
  { name: 'Sega', t: 'Sega' },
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
  { name: 'Eutechnyx', t: 'Eutechnyx' },
];
const PLATFORMS = [
  { name: 'PlayStation', t: 'PlayStation_(console)' },
  { name: 'PlayStation 2', t: 'PlayStation_2' },
  { name: 'Xbox 360', t: 'Xbox_360' },
  { name: 'Nintendo 64', t: 'Nintendo_64' },
  { name: 'Wii', t: 'Wii' },
  { name: 'Sega Dreamcast', t: 'Dreamcast' },
  { name: 'Commodore 64', t: 'Commodore_64' },
  { name: 'Super Nintendo Entertainment System', t: 'Super_Nintendo_Entertainment_System' },
];
const GENRES = [
  { name: 'kart racing', q: 'Q18759108', noun: 'kart racing game' },
  { name: 'arcade racing', q: 'Q95124454', noun: 'arcade racing game' },
];
const DECADES = [
  { name: '1980s', a: 1980, b: 1989 }, { name: '1990s', a: 1990, b: 1999 },
  { name: '2000s', a: 2000, b: 2009 }, { name: '2010s', a: 2010, b: 2019 },
];

export default [
  mk({
    id: 'sim-racing-game-in-series', series: 'Racing games', difficulty: 'easy',
    params: (rng) => rng.pick(SERIES),
    prompt: (p) => `Name a video game in the ${p.name} series`,
    explain: (p) => `Racing video games Wikidata lists as part of the ${p.name} series.`,
    resolve: (p, src) => games(src, seriesFilter(p)),
  }),
  mk({
    id: 'sim-racing-game-by-publisher', series: 'Racing games', difficulty: 'easy',
    params: (rng) => rng.pick(PUBLISHERS),
    prompt: (p) => `Name a racing video game published by ${p.name}`,
    explain: (p) => `Racing video games with ${p.name} as publisher (Wikidata).`,
    resolve: (p, src) => games(src, `${RACING} ${wp(p.t)} schema:about ?pub . ?item wdt:P123 ?pub .`),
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
    prompt: (p) => `Name ${/^[aeiou]/.test(p.noun) ? 'an' : 'a'} ${p.noun}`,
    explain: (p) => `Video games Wikidata classifies as ${p.noun}.`,
    resolve: (p, src) => games(src, `?item wdt:P136/wdt:P279* wd:${p.q} .`),
  }),
  mk({
    id: 'sim-racing-game-by-decade', series: 'Racing games', difficulty: 'mid',
    params: (rng) => rng.pick(DECADES),
    prompt: (p) => `Name a racing video game first released in the ${p.name}`,
    explain: (p) => `The most widely documented racing games first released ${p.a}-${p.b} (Wikidata publication date; top 590 by Wikipedia language coverage).`,
    resolve: (p, src) => games(src, `${RACING} ?item wdt:P577 ?d . FILTER(YEAR(?d) >= ${p.a} && YEAR(?d) <= ${p.b})`, { minSitelinks: p.a < 1990 ? 3 : 9 }),
  }),
  mk({
    id: 'sim-racing-game-sim-racing', series: 'Sim racing', difficulty: 'deep',
    params: () => ({}),
    prompt: () => 'Name a video game classed as a sim racing title',
    explain: () => 'Video games Wikidata classifies with the genre sim racing.',
    resolve: (p, src) => games(src, '?item wdt:P136 wd:Q1417032 .'),
  }),
  mk({
    id: 'sim-racing-game-minor-series', series: 'Racing games', difficulty: 'deep',
    params: (rng) => rng.pick(MINOR_SERIES),
    prompt: (p) => `Name a video game in the ${p.name} series`,
    explain: (p) => `Racing video games Wikidata lists as part of the ${p.name} series.`,
    resolve: (p, src) => games(src, seriesFilter(p)),
  }),
];

// Shared Wikidata helper for racing video games.
// Q860750 = racing video game (genre, P136). The genre itself implies a video game, and many
// racing games have P31 = racing video game rather than video game, so P31 is not required. Every game must have an
// English Wikipedia article so rarity and the gem fact work; sitelinks drive ordering.
const TOP = 590;

// Wikidata tags some non-racing games with a racing genre. Known offenders are excluded by
// English Wikipedia title (curated; names only). Games with first-person shooter (Q185029),
// or the racing management genre (Q108924240), are excluded structurally in the query.
const NOISE = [
  /^Rage$/, /^Batman/, /^Neighbours from Hell$/, /^Total Recall/, /^Kirby's Dream Buffet$/,
  /^Planet 51/, /^Motorsport Manager/, /^Hard Drivin'/, /^Star Wars(?!.*Racer)(?!.*Racing)/,
];
export const isNoise = (title) => NOISE.some((re) => re.test(title));

const NOT_RACING = `FILTER NOT EXISTS { ?item wdt:P136 wd:Q185029 } FILTER NOT EXISTS { ?item wdt:P136 wd:Q108924240 }`;

export async function games(src, filter, { limit = TOP, minSitelinks = 0, exclude = [] } = {}) {
  const rows = await src.sparql(`SELECT ?item ?article ?sl WHERE {
    ${filter} ${NOT_RACING}
    ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> .
    ?item wikibase:sitelinks ?sl . ${minSitelinks ? `FILTER(?sl >= ${minSitelinks})` : ''}
  } ORDER BY DESC(?sl) LIMIT ${limit}`);
  return clean(toAnswers(rows, src), exclude);
}

function clean(list, exclude = []) {
  const ex = new Set(exclude.map((t) => t.toLowerCase()));
  return list.filter((a) => !isNoise(a.wiki) && !ex.has(a.wiki.toLowerCase()) && !ex.has(a.answer.toLowerCase()));
}

// Games placed by earliest publication date (re-releases and ports do not count): a game
// qualifies when it has a release date in range and no earlier date anywhere.
export async function gamesFirstReleasedBetween(src, filter, a, b, { limit = TOP } = {}) {
  const rows = await src.sparql(`SELECT ?item ?article ?sl WHERE {
    ${filter} ?item wdt:P577 ?d .
    FILTER(?d >= "${a}-01-01T00:00:00Z"^^xsd:dateTime && ?d < "${b + 1}-01-01T00:00:00Z"^^xsd:dateTime)
    FILTER NOT EXISTS { ?item wdt:P577 ?e . FILTER(?e < ?d) }
    ${NOT_RACING}
    ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> .
    ?item wikibase:sitelinks ?sl .
  } ORDER BY DESC(?sl) LIMIT ${limit}`);
  return clean(toAnswers(rows, src));
}

// Well-known titles resolved live by English Wikipedia title (names only, no facts stored).
export async function gamesByTitle(src, titles) {
  const values = titles.map((t) => wp(t)).join(' ');
  const rows = await src.sparql(`SELECT ?item ?article ?sl WHERE {
    VALUES ?article { ${values} }
    ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> .
    ?item wdt:P31/wdt:P279* wd:Q7889 ; wikibase:sitelinks ?sl .
  }`);
  return toAnswers(rows, src);
}

// Rows with ?article ?sl (and optionally ?label) -> RawAnswer[]. The label is not queried:
// some items have an article but no English label (e.g. Test Drive Unlimited), and the
// Wikipedia title (minus a parenthetical) is the answer.
export function toAnswers(rows, src) {
  const out = [];
  for (const r of rows) {
    const wiki = src.wiki.titleFromUrl(r.article.value);
    out.push({ answer: wiki.replace(/ \(.*\)$/, ''), aliases: [r.label?.value ?? wiki, wiki], wiki, sitelinks: Number(r.sl.value) });
  }
  return out;
}

export const wp = (title) => `<https://en.wikipedia.org/wiki/${title.replace(/ /g, '_')}>`;

// Well-known sims that Wikidata does not tag as sim racing; resolved live by Wikipedia title.
export const SIM_TITLES = [
  'RFactor', 'RFactor 2', 'Project CARS', 'Project CARS 2', 'Project CARS 3', 'Assetto Corsa',
  'Assetto Corsa Competizione', 'Assetto Corsa EVO', 'IRacing', 'Automobilista', 'Automobilista 2', 'Gran Turismo 6',
  'Gran Turismo 7', 'Gran Turismo Sport', 'Forza Motorsport (2023 video game)', 'Live for Speed',
  'Richard Burns Rally', 'Le Mans Ultimate', 'GTR 2 – FIA GT Racing Game', 'Grand Prix Legends',
  'Race 07', 'GT Legends', 'RaceRoom', 'Dirt Rally 2.0', 'BeamNG.drive', 'Stock Car Extreme',
  'Grand Prix 4', 'NASCAR Racing 2003 Season', 'Simulation Racing', 'F1 Challenge 99-02',
];


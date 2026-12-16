// Studios (developers) of racing video games.
import { addShortAliases, ARCADE_DENY, NOT_ARCADE, NOT_CANCELLED, SIM_TAG, simCategoryItems, wp } from './_helpers.mjs';

// Not studios: a person, and a slang-word article wrongly linked to a lighting maker.
const NOT_STUDIOS = new Set(['Bill Gates', 'Hella', 'Hella (disambiguation)', 'Neil Konzen']);
const LABEL = 'OPTIONAL { ?dev rdfs:label ?label . FILTER(LANG(?label) = "en") }';

// Rows (?dev ?sl, optional ?article ?label) -> RawAnswer[]. A studio without an English
// Wikipedia article (Reiza Studios, SimBin) is kept under its English label, with no wiki
// page: it is still a valid answer, it just cannot be the gem. Popularity from sitelinks
// avoids hundreds of pageview lookups.
function toStudios(rows, src) {
  const out = [];
  for (const r of rows) {
    const wiki = r.article ? src.wiki.titleFromUrl(r.article.value) : undefined;
    const label = r.label?.value;
    const name = wiki ? wiki.replace(/ \(.*\)$/, '') : label;
    if (!name || NOT_STUDIOS.has(name) || NOT_STUDIOS.has(wiki)) continue;
    const sitelinks = Number(r.sl.value);
    out.push({ answer: name, aliases: [label ?? name, ...(wiki ? [wiki] : [])].filter((x) => x !== name), ...(wiki ? { wiki } : {}), sitelinks, popularity: sitelinks, dev: r.dev?.value });
  }
  return out;
}

async function racingStudios(src) {
  const rows = await src.sparql(`SELECT DISTINCT ?dev ?article ?sl ?label WHERE {
    ?g wdt:P136/wdt:P279* wd:Q860750 .
    ?g wdt:P31/wdt:P279* wd:Q7889 ; wdt:P178 ?dev .
    FILTER NOT EXISTS { ?dev wdt:P31 wd:Q5 }
    ?article schema:about ?dev ; schema:isPartOf <https://en.wikipedia.org/> .
    ?dev wikibase:sitelinks ?sl . ${LABEL}
  } LIMIT 590`);
  return addShortAliases(toStudios(rows, src).map(({ dev, ...a }) => a));
}

// A sim racing studio: a developer credited (Wikidata P178) on a non-arcade sim racing game
// (sim racing tag, or a page in Wikipedia's "Racing simulators" category) that is also a
// racing specialist. Publishers and porting houses credited as developers (Sega, Electronic
// Arts, Konami, Feral Interactive) are filtered structurally: a studio qualifies when racing
// games are at least half of the video games it developed, or when it developed at least
// MIN_SIMS sim racing games (MicroProse, for Geoff Crammond's Grand Prix series).
export const MIN_SIMS = 3;
export const RACING_SHARE = 0.5;
export const isSimStudio = ({ sims, racing, all }) => sims >= MIN_SIMS || (all > 0 && racing / all >= RACING_SHARE);

const MAX_DEVS = 150;
const qid = (uri) => `wd:${uri.replace(/^.*\//, '')}`;

async function simStudios(src) {
  // The sim game items, vetted (video game, not arcade) by each source, joined in JS: one
  // UNION query over the genre tag and a VALUES list times out on WDQS.
  const [tagged, named] = await Promise.all([
    src.sparql(`SELECT DISTINCT ?item WHERE { ${SIM_TAG} ?item wdt:P31/wdt:P279* wd:Q7889 . ${NOT_ARCADE()} ${NOT_CANCELLED()}
      FILTER NOT EXISTS { VALUES ?deny { ${ARCADE_DENY.map(wp).join(' ')} } ?deny schema:about ?item . } }`),
    simCategoryItems(src),
  ]);
  const items = [...new Set([...tagged.map((r) => r.item.value), ...named])];
  if (!items.length) return [];
  // Developer rows and their output counts depend only on the item set: run both at once.
  // The counts query is capped at MAX_DEVS rows (about 35 developers live); a capped result
  // leaves developers without counts, which fails the candidate below.
  const values = items.map(qid).join(' ');
  const [rows, counts] = await Promise.all([
    src.sparql(`SELECT ?dev ?article ?sl ?label (COUNT(DISTINCT ?item) AS ?sims) WHERE {
    VALUES ?item { ${values} }
    ?item wdt:P178 ?dev .
    FILTER NOT EXISTS { ?dev wdt:P31 wd:Q5 }
    OPTIONAL { ?article schema:about ?dev ; schema:isPartOf <https://en.wikipedia.org/> . }
    ?dev wikibase:sitelinks ?sl . ${LABEL}
  } GROUP BY ?dev ?article ?sl ?label`),
    src.sparql(`SELECT ?dev (COUNT(DISTINCT ?g) AS ?all) (COUNT(DISTINCT ?r) AS ?racing) WHERE {
    VALUES ?item { ${values} }
    ?item wdt:P178 ?dev .
    FILTER NOT EXISTS { ?dev wdt:P31 wd:Q5 }
    ?g wdt:P178 ?dev .
    ?g wdt:P31/wdt:P279* wd:Q7889 .
    OPTIONAL { ?g wdt:P136/wdt:P279* wd:Q860750 . BIND(?g AS ?r) }
  } GROUP BY ?dev LIMIT ${MAX_DEVS}`),
  ]);
  const stat = new Map(counts.map((c) => [c.dev.value, { all: Number(c.all.value), racing: Number(c.racing.value) }]));
  // Every developer has at least the sim game itself, so a missing count means a partial
  // answer from WDQS: fail the candidate rather than judge studios on missing data.
  const missing = rows.filter((r) => !stat.has(r.dev.value));
  if (missing.length) throw new Error(`sim studios: no output counts for ${missing.length} developers`);
  const keep = rows.filter((r) => isSimStudio({ sims: Number(r.sims.value), ...stat.get(r.dev.value) }));
  return addShortAliases(toStudios(keep, src).map(({ dev, ...a }) => a));
}

export default [
  {
    id: 'sim-racing-studio-racing-games', group: 'sim-racing', series: 'Racing games', difficulty: 'mid',
    params: () => ({}),
    prompt: () => 'Name a studio that has developed a racing video game',
    explain: () => 'Every developer credited (Wikidata) on a racing video game, with an English Wikipedia article.',
    resolve: (p, src) => racingStudios(src),
  },
  {
    id: 'sim-racing-studio-sim-racing', group: 'sim-racing', series: 'Sim racing', difficulty: 'deep',
    params: () => ({}),
    prompt: () => 'Name a studio that has developed a sim racing video game',
    explain: () => `Racing-specialist developers (racing games at least half their output, or ${MIN_SIMS}+ sims) of non-arcade games tagged sim racing in Wikidata or listed in Wikipedia's "Racing simulators" category.`,
    resolve: (p, src) => simStudios(src),
  },
];

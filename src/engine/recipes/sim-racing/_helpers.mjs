// Shared Wikidata helper for racing video games.
// Q860750 = racing video game (genre, P136); Q7889 = video game (P31, subclasses allowed).
// P31 is required: without it franchise/series items ("Mario", "Need for Speed") and hoaxes
// slip in. The English label is NOT required (Test Drive Unlimited has none); the Wikipedia
// title is the answer and the label, when present, is only an alias. Every game must have an
// English Wikipedia article so rarity and the gem fact work; sitelinks drive ordering.
// English Wikidata aliases (skos:altLabel: "AMS2", "ACC", "Sega Rally") are fetched with the
// label and become aliases, subject to the collision rule in addShortAliases.
import { normalize } from '../../match.mjs';

const GAME = '?item wdt:P31/wdt:P279* wd:Q7889 .';
const LABEL = 'OPTIONAL { ?item rdfs:label ?label . FILTER(LANG(?label) = "en") } OPTIONAL { ?item skos:altLabel ?alt . FILTER(LANG(?alt) = "en") }';
const ALTS = '(GROUP_CONCAT(DISTINCT ?alt; separator="|") AS ?alts)';
const TOP = 590;

// Wikidata tags some non-racing games with a racing genre. Known offenders are excluded by
// English Wikipedia title (curated; names only). Games with first-person shooter (Q185029),
// or the racing management genre (Q108924240), are excluded structurally in the query.
const NOISE = [
  /^Rage$/, /^Batman/, /^Neighbours from Hell$/, /^Total Recall/, /^Kirby's Dream Buffet$/,
  /^Planet 51/, /^Motorsport Manager/, /^Star Wars(?!.*Racer)(?!.*Racing)/,
];
export const isNoise = (title) => NOISE.some((re) => re.test(title));

// Cancelled or unreleased games (P31 cancelled/unreleased video game Q61475894, a subclass of
// video game, or a subclass of it) are not answers: "Gran Turismo for Boys" was cancelled.
export const NOT_CANCELLED = (v = '?item') => `FILTER NOT EXISTS { ${v} wdt:P31/wdt:P279* wd:Q61475894 }`;
const NOT_RACING = `FILTER NOT EXISTS { ?item wdt:P136 wd:Q185029 } FILTER NOT EXISTS { ?item wdt:P136 wd:Q108924240 } ${NOT_CANCELLED()}`;

// Arcade releases are not sims: a game on the arcade platform (Q192851) or with the arcade
// racing genre (Q95124454) is kept out of every sim set (Hard Drivin', Race Drivin',
// Driver's Eyes, NASCAR 09). Use with ?item bound to the game.
// Arcade games Wikidata does not mark as arcade releases (deny-list of non-answers for the sim
// sets, by English Wikipedia title): WEC Le Mans is Konami's 1986 arcade cabinet.
export const ARCADE_DENY = ['WEC Le Mans'];
export const NOT_ARCADE = (v = '?item') => `FILTER NOT EXISTS { ${v} wdt:P400 wd:Q192851 } FILTER NOT EXISTS { ${v} wdt:P136 wd:Q95124454 }`;

// Wikipedia's main category of the sim racing genre (Wikidata Q1417032, P910). Its pages are
// resolved live and kept only when Wikidata says they are video games. This replaces the
// hand-written list of sim titles that used to supplement the genre tag.
export const SIM_CATEGORY = 'Racing simulators';
export const SIM_TAG = '?item wdt:P136 wd:Q1417032 .';

export async function games(src, filter, opts = {}) {
  return addShortAliases(await rawGames(src, filter, opts));
}

async function rawGames(src, filter, { limit = TOP, minSitelinks = 0, exclude = [] } = {}) {
  const rows = await src.sparql(`SELECT ?item ?article ?sl ?label ${ALTS} WHERE {
    ${filter} ${GAME} ${NOT_RACING}
    ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> .
    ?item wikibase:sitelinks ?sl . ${minSitelinks ? `FILTER(?sl >= ${minSitelinks})` : ''}
    ${LABEL}
  } GROUP BY ?item ?article ?sl ?label ORDER BY DESC(?sl) LIMIT ${limit}`);
  return clean(toAnswers(rows, src), exclude);
}

function clean(list, exclude = []) {
  const ex = new Set(exclude.map((t) => t.toLowerCase()));
  return list.filter((a) => !isNoise(a.wiki) && !ex.has(a.wiki.toLowerCase()) && !ex.has(a.answer.toLowerCase()));
}

// Games placed by earliest publication date (re-releases and ports do not count): a game
// qualifies when it has a release date in range and no earlier date anywhere. Popularity is
// set from sitelinks so the engine skips the many pageview batches a large set would need.
export async function gamesFirstReleasedBetween(src, filter, a, b, { minSitelinks = 0, limit = 600 } = {}) {
  const rows = await src.sparql(`SELECT ?item ?article ?sl ?label ${ALTS} WHERE {
    ${filter} ${GAME} ?item wdt:P577 ?d .
    FILTER(?d >= "${a}-01-01T00:00:00Z"^^xsd:dateTime && ?d < "${b + 1}-01-01T00:00:00Z"^^xsd:dateTime)
    FILTER NOT EXISTS { ?item wdt:P577 ?e . FILTER(?e < ?d) }
    ${NOT_RACING}
    ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> .
    ?item wikibase:sitelinks ?sl . ${minSitelinks ? `FILTER(?sl >= ${minSitelinks})` : ''}
    ${LABEL}
  } GROUP BY ?item ?article ?sl ?label ORDER BY DESC(?sl) LIMIT ${limit}`);
  return addShortAliases(clean(toAnswers(rows, src).map((x) => ({ ...x, popularity: x.sitelinks }))));
}

// Rows (?item ?article ?sl ?label ?alts) for games whose English Wikipedia titles come from a
// live source (a category), resolved by title in chunks (a long VALUES list overflows the GET
// URL). `filter` is extra SPARQL on ?item (e.g. NOT_ARCADE()).
const CHUNK = 40;
export async function gameRowsByTitle(src, titles, filter = '') {
  const chunks = [];
  for (let i = 0; i < titles.length; i += CHUNK) chunks.push(titles.slice(i, i + CHUNK));
  const parts = await Promise.all(chunks.map((c) => src.sparql(`SELECT ?item ?article ?sl ?label ${ALTS} WHERE {
    VALUES ?article { ${c.map((t) => wp(t)).join(' ')} }
    ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> .
    ${GAME} ${NOT_RACING} ${filter} ?item wikibase:sitelinks ?sl .
    ${LABEL}
  } GROUP BY ?item ?article ?sl ?label`)));
  return parts.flat();
}

// Page titles of Wikipedia's "Racing simulators" category (failure propagates).
export async function simCategoryTitles(src) {
  const titles = await src.wiki.categoryMembers(SIM_CATEGORY, { depth: 0, limit: 500 });
  return titles.filter((t) => !/^(Category|Template|List of)\b/.test(t));
}

// Wikidata items of the non-arcade video games in the "Racing simulators" category.
export async function simCategoryItems(src) {
  const titles = (await simCategoryTitles(src)).filter((t) => !ARCADE_DENY.includes(t));
  const rows = await gameRowsByTitle(src, titles, NOT_ARCADE());
  return [...new Set(rows.map((r) => r.item.value))];
}

// Sim racing games: Wikidata's sim racing tag plus the pages of Wikipedia's "Racing
// simulators" category, minus arcade releases. Both sources are required: if either fails,
// the candidate fails (no silent partial set).
export async function simGames(src) {
  const [tagged, rows] = await Promise.all([
    rawGames(src, `${SIM_TAG} ${NOT_ARCADE()}`),
    simCategoryTitles(src).then((t) => gameRowsByTitle(src, t, NOT_ARCADE())),
  ]);
  return addShortAliases(mergeByWiki(clean([...tagged, ...toAnswers(rows, src)], ARCADE_DENY)));
}

function mergeByWiki(list) {
  const by = new Map();
  for (const a of list) {
    const prev = by.get(a.wiki);
    if (prev) prev.aliases = [...new Set([...prev.aliases, ...a.aliases])];
    else by.set(a.wiki, { ...a, aliases: [...a.aliases] });
  }
  return [...by.values()];
}

// Rows with ?article ?sl (optionally ?label, ?alts) -> RawAnswer[]. The Wikipedia title
// (minus a parenthetical) is the answer, written as the English label when the two differ only
// in letter case ("IRacing" -> "iRacing"). Label and title are aliases; Wikidata alt labels
// go to `altAliases` for addShortAliases to vet.
export function toAnswers(rows, src) {
  const out = [];
  for (const r of rows) {
    const wiki = src.wiki.titleFromUrl(r.article.value);
    const label = r.label?.value;
    let answer = wiki.replace(/ \(.*\)$/, '');
    if (label && label !== answer && label.toLowerCase() === answer.toLowerCase()) answer = label;
    const altAliases = (r.alts?.value ?? '').split('|').filter(Boolean);
    out.push({ answer, aliases: [label ?? wiki, wiki], altAliases, wiki, sitelinks: Number(r.sl.value) });
  }
  return out;
}

// English Wikipedia URL as Wikidata stores sitelinks (MediaWiki wfUrlencode: percent-encode
// everything except ; @ $ ! * ( ) , / ~ :). encodeURI left ' & + = ? # raw, so a title such as
// "Hard Drivin'" (stored as Hard_Drivin%27) silently matched nothing.
export const wp = (title) => `<https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))
  .replace(/'/g, '%27')
  .replace(/%(3B|40|24|2C|2F|3A)/gi, (m) => decodeURIComponent(m))}>`;

// ---------- short names ----------
// Players type the short names of games and studios: "ISI", "GT7", "rF2", "Kunos", "R4".
// shortNames(name) derives them from the name alone:
// - initialism of a multi-word name, kept when it has at least 3 letters
//   ("Image Space Incorporated" -> "ISI", "Richard Burns Rally" -> "RBR");
// - "<Series> <n>" -> "<initials><n>" when the series gives at least 2 initials, counting the
//   capitals inside a camel-case word ("Gran Turismo 7" -> "GT7", "rFactor 2" -> "rF2");
// - a short code before a subtitle colon ("R4: Ridge Racer Type 4" -> "R4");
// - the name without a legal or company suffix ("Kunos Simulazioni" -> "Kunos",
//   "Papyrus Design Group" -> "Papyrus").
const LEGAL = /\s+(Design Group|Studios?|Simulazioni|Incorporated|Inc\.?|Entertainment|Games|Interactive|Software|Ltd\.?|Limited|GmbH|AG|S\.r\.l\.)$/i;
// One-word leftovers that would be a generic word rather than a name.
const NOT_A_NAME = new Set(['motorsport', 'motorsports', 'racing', 'sports', 'sport', 'game', 'games', 'image', 'turn', 'monster', 'digital', 'studio', 'ea',
  'london', 'human', 'ocean', 'evolution', 'rage', 'vivid', 'gaia', 'juice']);
const NUM = /^(\d{1,2}|[IVX]{1,4})$/;

const words = (s) => s.split(/[\s\-–—/]+/).filter((w) => /[A-Za-z]/.test(w));
// Initials of one word: its first letter plus every inner capital that starts a camel-case
// part: after a lower-case letter, or as the second letter when a lower-case letter follows
// (Wikipedia capitalises "rFactor" as "RFactor"). So "rFactor"/"RFactor" -> "rF"/"RF", while
// "CARS" -> "C".
const initialsOf = (w) => {
  const letters = w.replace(/[^A-Za-z]/g, '');
  if (!letters) return '';
  let out = letters[0];
  for (let i = 1; i < letters.length; i++) {
    if (!/[A-Z]/.test(letters[i])) continue;
    if (/[a-z]/.test(letters[i - 1]) || (i === 1 && /[a-z]/.test(letters[2] ?? ''))) out += letters[i];
  }
  return out;
};

export function shortNames(name) {
  const out = new Set();
  const base = String(name).replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  const sub = /^(.+?):\s+(.+)$/.exec(base);
  const main = sub ? sub[1].trim() : base;
  if (sub && /^[A-Za-z]{1,3}\d{1,2}$/.test(main)) out.add(main);
  const toks = main.split(/\s+/).filter(Boolean);
  const last = toks.at(-1);
  if (toks.length >= 2 && NUM.test(last)) {
    const series = toks.slice(0, -1);
    if (series.every((w) => /^[A-Za-z][A-Za-z.'’]*$/.test(w))) {
      const ini = series.map(initialsOf).join('');
      if (ini.length >= 2) out.add(`${ini}${last}`);
    }
  } else {
    const ws = words(main);
    if (ws.length >= 3 && toks.every((w) => /^[A-Za-z][A-Za-z.'’!-]*$/.test(w))) {
      const ini = ws.map((w) => w[0]).join('').toUpperCase();
      if (ini.length >= 3) out.add(ini);
    }
  }
  const stripped = base.replace(LEGAL, '').trim();
  if (stripped !== base && normalize(stripped).length >= 4 && !NOT_A_NAME.has(normalize(stripped))) out.add(stripped);
  out.delete(base);
  return [...out];
}

// Add short names and Wikidata alt labels as aliases, keeping the collision rule: a derived
// alias is dropped when another answer in the set has that text as its name or alias, or
// derives it too. Alt labels shorter than 3 characters (normalised) are dropped as well.
// Alt labels that are a bare generic word ("Race", "RACE") would credit nonsense input.
const GENERIC_ALT = new Set(['race', 'races', 'racing', 'rally', 'game', 'games', 'gp', 'f1', 'formula', 'formulaone',
  'motorsport', 'simulator', 'sim', 'cup', 'championship', 'nascar', 'indycar', 'wrc', 'gt', 'sport', 'sports', 'the', 'drive', 'speed', 'kart', 'karting']);

// Two different games can share a title once the Wikipedia parenthetical is dropped
// ("Forza Motorsport" 2005 and 2023). The engine merges answers by name, so such answers
// keep their full Wikipedia title as the name; the bare title stays an alias of each, and
// judge() gives a shared alias to the more popular one.
function disambiguate(list) {
  const count = new Map();
  for (const a of list) count.set(normalize(a.answer), (count.get(normalize(a.answer)) ?? 0) + 1);
  return list.map((a) => (count.get(normalize(a.answer)) > 1 && a.wiki && a.wiki !== a.answer
    ? { ...a, answer: a.wiki, aliases: [...new Set([a.answer, ...a.aliases])] } : a));
}

export function addShortAliases(input) {
  const list = disambiguate(input);
  const own = list.map((a) => new Set([a.answer, ...a.aliases].map(normalize)));
  const derived = list.map((a, i) => {
    const alts = (a.altAliases ?? []).filter((x) => !GENERIC_ALT.has(normalize(x)));
    const cand = [...shortNames(a.answer), ...(a.wiki && a.answer !== a.wiki ? shortNames(a.wiki) : []), ...alts];
    return [...new Set(cand)].filter((x) => normalize(x).length >= 2 && !own[i].has(normalize(x)) && (normalize(x).length >= 3 || /\d/.test(x)));
  });
  const claims = new Map();
  const claim = (k, i) => claims.set(k, (claims.get(k) ?? new Set()).add(i));
  own.forEach((set, i) => set.forEach((k) => claim(k, i)));
  derived.forEach((xs, i) => xs.forEach((x) => claim(normalize(x), i)));
  return list.map((a, i) => {
    const { altAliases, ...rest } = a;
    const keep = derived[i].filter((x) => claims.get(normalize(x)).size === 1);
    return { ...rest, aliases: [...new Set([...a.aliases, ...keep])] };
  });
}

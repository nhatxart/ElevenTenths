// Shared helpers for endurance recipes.
// Wikidata Query Service can read English Wikipedia category membership through
// the MWAPI "Generator" service, which lets one SPARQL call combine
// "is in Category:X" with Wikidata attributes (nationality, occupation, ...).

import { nicknameAliases } from '../_shared/names.mjs';

const ENWIKI = '<https://en.wikipedia.org/>';

// Wikidata country items, including the historic states that drivers' P27 can point to.
export const COUNTRIES = {
  // England, Scotland, Wales, Northern Ireland: P1532 often names the home nation (Jim Clark: Scotland).
  'British': { adj: 'British', qids: ['Q145', 'Q174193', 'Q21', 'Q22', 'Q25', 'Q26'] },
  'German': { adj: 'German', qids: ['Q183', 'Q43287'] },
  'French': { adj: 'French', qids: ['Q142'] },
  'Italian': { adj: 'Italian', qids: ['Q38', 'Q172579'] },
  'American': { adj: 'American', qids: ['Q30'] },
  'Japanese': { adj: 'Japanese', qids: ['Q17'] },
  'Brazilian': { adj: 'Brazilian', qids: ['Q155'] },
  'Spanish': { adj: 'Spanish', qids: ['Q29'] },
  'Dutch': { adj: 'Dutch', qids: ['Q55', 'Q29999'] },
  'Belgian': { adj: 'Belgian', qids: ['Q31'] },
  'Swiss': { adj: 'Swiss', qids: ['Q39'] },
  'Australian': { adj: 'Australian', qids: ['Q408'] },
  'Portuguese': { adj: 'Portuguese', qids: ['Q45'] },
  'Finnish': { adj: 'Finnish', qids: ['Q33'] },
  'Danish': { adj: 'Danish', qids: ['Q35', 'Q756617'] },
  'Swedish': { adj: 'Swedish', qids: ['Q34'] },
};

const catBlock = (cat) => `
  SERVICE wikibase:mwapi {
    bd:serviceParam wikibase:endpoint "en.wikipedia.org";
                    wikibase:api "Generator";
                    mwapi:generator "categorymembers";
                    mwapi:gcmtitle "Category:${cat}";
                    mwapi:gcmlimit "max";
                    mwapi:gcmnamespace "0".
    ?item wikibase:apiOutputItem mwapi:item.
  }`;

/**
 * Items that are members of ALL the given English Wikipedia categories, optionally
 * restricted by extra SPARQL patterns (which may use ?item).
 * Returns RawAnswer[]: answer = Wikipedia title without a "(racing driver)" suffix.
 * Large sets (> BIG) get popularity from Wikidata sitelinks so that the engine does not
 * need a dozen sequential pageview calls (the query LIMIT is above 600 so that an oversized set
 * fails the 8-600 check loudly instead of being silently truncated).
 */
const BIG = 200;
const rowsToAnswers = (src, rows, stripTitles) => {
  const out = [];
  const seen = new Set();
  for (const r of rows) {
    const title = src.wiki.titleFromUrl(r.article.value);
    if (stripTitles.test(title) || seen.has(title)) continue;
    seen.add(title);
    const answer = title.replace(/ \([^)]*\)$/, '');
    const nick = nicknameAliases(answer);
    out.push({
      answer,
      ...(nick.length ? { aliases: nick } : {}),
      wiki: title,
      sitelinks: Number(r.sitelinks?.value) || undefined,
    });
  }
  return out;
};
const withBigPopularity = (answers) => {
  if (answers.length > BIG) for (const a of answers) if (a.sitelinks) a.popularity = a.sitelinks;
  return answers;
};

export async function categoryAnswers(src, cats, { where = '', limit = 700, stripTitles = /^(List of|Template:|Category:)/ } = {}) {
  const q = `SELECT ?item ?article ?sitelinks WHERE {
${cats.map(catBlock).join('\n')}
  ${where}
  ?article schema:about ?item; schema:isPartOf ${ENWIKI}.
  ?item wikibase:sitelinks ?sitelinks.
} LIMIT ${limit}`;
  return withBigPopularity(rowsToAnswers(src, await src.sparql(q), stripTitles));
}

// Country: country for sport (P1532) when the driver has one, else citizenship (P27); P27 alone
// misses 5-10% of drivers. P1532 wins because it is the racing licence: Jochen Rindt (P27
// Germany, P1532 Austria) and Paul Frere (P27 Belgium and France, P1532 Belgium) were in the
// German and French sets while both properties counted. Best-rank statements only (wdt:).
// Several P1532 values with one outside the asked country (André Lotterer: Germany and Japan,
// from his Japanese racing years) are settled by P27: the driver counts only where P27 agrees.
// FILTER IN, not a VALUES join: with VALUES, WDQS may start from every item whose P27 is a
// country in the list, which is slow for England or Scotland (18 s against 3 s, 2026-12-16).
export const countryValues = (c) => {
  const list = c.qids.map((q) => `wd:${q}`).join(', ');
  return `{ ?item wdt:P1532 ?country. FILTER(?country IN (${list})) FILTER NOT EXISTS { ?item wdt:P1532 ?otherSport. FILTER(?otherSport NOT IN (${list})) } }
  UNION { ?item wdt:P1532 ?country; wdt:P27 ?citizen. FILTER(?country IN (${list})) FILTER(?citizen IN (${list})) }
  UNION { ?item wdt:P27 ?country. FILTER(?country IN (${list})) FILTER NOT EXISTS { ?item wdt:P1532 [] } }`;
};
export const pick = (names) => (rng) => COUNTRIES[rng.pick(names)];
// Formula One driver: occupation P106, or a Formula 1 Fandom wiki page (P6262 "f1:...").
// Wikidata's occupation alone misses Alonso, Kubica, de Vries, Hulkenberg and others.
export const F1_DRIVER = `{ ?item wdt:P106 wd:Q10841764. } UNION { ?item wdt:P6262 ?f1fd. FILTER(STRSTARTS(?f1fd, "f1:")) }`;

/** Overall Le Mans winners: the winners category plus the links of the winners navbox
 *  (the category misses recent winners such as Ryo Hirakawa). */
const LM_CAT = '24 Hours of Le Mans winning drivers';
const LM_TEMPLATE = 'Template:24 Hours of Le Mans winners';
export async function lemansWinners(src, { where = '' } = {}) {
  const tplUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=links&titles=${encodeURIComponent(LM_TEMPLATE)}&gpllimit=max&gplnamespace=0&redirects=1&format=json&formatversion=2&origin=*`;
  const [main, tpl] = await Promise.all([
    categoryAnswers(src, [LM_CAT], { where }),
    src.json(tplUrl),
  ]);
  const links = tpl?.query?.pages;
  if (!Array.isArray(links) || links.length === 0) throw new Error('lemansWinners: winners navbox returned no links');
  const have = new Set(main.map((a) => a.wiki));
  const extra = links
    .map((l) => l.title)
    .filter((t) => !have.has(t) && !/^(List of|24 Hours|Le Mans|Template:)/.test(t))
    .slice(0, 60);
  if (!extra.length) return main;
  const values = extra.map((t) => `<https://en.wikipedia.org/wiki/${encodeURIComponent(t.replace(/ /g, '_'))}>`).join(' ');
  const q = `SELECT ?item ?article ?sitelinks WHERE {
  VALUES ?article { ${values} }
  ?article schema:about ?item; schema:isPartOf ${ENWIKI}.
  ?item wdt:P31 wd:Q5. ?item wikibase:sitelinks ?sitelinks.
  ${where}
} LIMIT 100`;
  const more = rowsToAnswers(src, await src.sparql(q), /^(List of|Template:|Category:)/);
  return [...main, ...more.filter((a) => !have.has(a.wiki))];
}

/** Plain Wikipedia category listing (no SPARQL); for categories where the WDQS join is slow. */
export async function wikiCategoryAnswers(src, cat, { deny } = {}) {
  const titles = await src.wiki.categoryMembers(cat, { depth: 0, limit: 600 });
  return titles.filter((t) => !deny?.test(t)).map((t) => ({ answer: t, wiki: t }));
}

/**
 * Some category members are redirects (e.g. Alpine A480 -> Rebellion R13). Their gem fact and
 * popularity would describe a different car, so redirect-only entries are excluded. Batches run in
 * parallel (the source layer throttles); a failed batch fails the recipe.
 */
export async function resolveRedirects(src, answers) {
  const titles = answers.map((a) => a.wiki);
  const batches = [];
  for (let i = 0; i < titles.length; i += 50) batches.push(titles.slice(i, i + 50));
  const results = await Promise.all(batches.map((batch) =>
    src.json(`https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(batch.join('|'))}&redirects=1&format=json&formatversion=2&origin=*`)));
  const redirected = new Set();
  for (const d of results) for (const r of d?.query?.redirects ?? []) redirected.add(r.from);
  return answers.filter((a) => !redirected.has(a.wiki));
}

/** Aliases for team names: strip "in motorsport", "Racing", "Sport", "GmbH", "Team", "Competition"... */
const TEAM_NOISE = /^(racing|motorsports?|sport|sports|team|gmbh|competition|compétition|competizione|corse|cars|engineering|limited|ltd|group|in|and|&)$/i;
const TEAM_PREFIX = /^(scuderia|écurie|ecurie|équipe|equipe|team|automobiles|automobili)$/i;
const DANGLING = /^(of|for|de|the|and|&)$/i;
// Generic words that must never become a standalone alias.
const TOKEN_STOP = new Set(['speed', 'class', 'star', 'total', 'pro', 'martin', 'heart', 'racing', 'sport', 'sports', 'motorsport',
  'motorsports', 'power', 'international', 'engineering', 'competition', 'compétition', 'group', 'team', 'cars', 'corse', 'limited']);
// Car makes (normalisation list, not answers): a team named after a make also answers to the make.
const MAKES = ['Aston Martin', 'Alfa Romeo', 'Audi', 'BMW', 'Bentley', 'Cadillac', 'Chevrolet', 'Corvette', 'Ferrari', 'Ford', 'Genesis',
  'Honda', 'Jaguar', 'Lamborghini', 'Lexus', 'Lotus', 'Maserati', 'Mazda', 'McLaren', 'Mercedes', 'Nissan', 'Peugeot', 'Porsche',
  'Renault', 'Toyota', 'Alpine', 'Acura', 'Matra', 'Talbot', 'Volkswagen'];
// Works teams whose name does not contain the make (team -> make it raced for).
// Team Kunimitsu raced the Honda NSX at Le Mans (1994-96); Iron Lynx ran Lamborghini's SC63 works entry.
// Bentley has no team page in either category (verified 2026-12-16), so "Bentley" stays unmatched.
const TEAM_MAKE = { nismo: 'Nissan', mazdaspeed: 'Mazda', 'af corse': 'Ferrari', signatech: 'Alpine', 'joest racing': 'Audi',
  'chip ganassi racing': ['Ford', 'Cadillac'], 'corvette racing': 'Chevrolet', 'team kunimitsu': 'Honda', 'iron lynx': 'Lamborghini' };
export function teamAliases(name) {
  const out = new Set();
  let t = name.replace(/ in motorsport$/i, '').trim();
  if (t !== name) out.add(t);
  if (/^the /i.test(t)) out.add(t.replace(/^the /i, ''));
  let toks = t.split(/\s+/);
  const before = toks;
  while (toks.length > 1 && TEAM_NOISE.test(toks[toks.length - 1])) toks = toks.slice(0, -1);
  if (DANGLING.test(toks[toks.length - 1])) toks = before; // "The Heart of Racing": keep the suffix
  while (toks.length > 1 && TEAM_PREFIX.test(toks[0])) toks = toks.slice(1);
  const core = toks.join(' ');
  if (core && core !== name && !DANGLING.test(toks[toks.length - 1])) out.add(core);
  // "Chip Ganassi Racing" -> "Ganassi": surname-like last token, only after a stripped suffix
  const last = toks[toks.length - 1];
  if (toks.length === 2 && toks !== before && last.length >= 5 && !TOKEN_STOP.has(last.toLowerCase()) && /^\p{Lu}/u.test(last)) out.add(last);
  const ascii = core.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (ascii !== core) out.add(ascii);
  // make aliases
  const lower = core.toLowerCase();
  for (const make of MAKES) {
    const m = make.toLowerCase();
    if (lower === m || lower.startsWith(m + ' ') || lower.startsWith(m + '-')) out.add(make);
  }
  const mapped = TEAM_MAKE[name.toLowerCase()] ?? TEAM_MAKE[lower];
  for (const m of [].concat(mapped ?? [])) out.add(m);
  return [...out].filter((x) => x.length >= 3 && x !== name && !TEAM_NOISE.test(x));
}
// "Porsche in motorsport" is the article about the make's racing, not a team name: the answer
// shows the make, and the article title stays an alias.
export const withTeamAliases = (answers) =>
  answers.map((a) => {
    const answer = a.answer.replace(/ in motorsport$/i, '').trim();
    const aliases = [...(a.aliases ?? []), ...(answer !== a.answer ? [a.answer] : []), ...teamAliases(a.answer)];
    return { ...a, answer, aliases: [...new Set(aliases)].filter((x) => x !== answer) };
  });

/** Aliases for car models: drop noise tokens (Hybrid, LMH, SCG ...) and add the bare model code. */
const CLASS_NOISE = new Set(['hybrid', 'lmh', 'lmdh', 'lmh-c', 'amr-lmh', 'lmp1', 'lmp2', 'gtp']);
const BRAND_NOISE = new Set(['scg', 'vandervell']);
export function carAliases(name) {
  const out = new Set();
  const toks = name.split(/\s+/);
  const soft = toks.filter((t) => !CLASS_NOISE.has(t.toLowerCase()));
  if (soft.length < toks.length) out.add(soft.join(' ')); // "Isotta Fraschini Tipo 6", "Glickenhaus SCG 007"
  // "Tipo" is noise only when not followed by a number
  const full = soft.filter((t, i) => !BRAND_NOISE.has(t.toLowerCase()) && !(t.toLowerCase() === 'tipo' && !/^\d/.test(soft[i + 1] ?? '')));
  if (full.length < toks.length) out.add(full.join(' '));
  const last = full[full.length - 1];
  if (full.length >= 2 && last && /\d/.test(last) && /[A-Za-z]/.test(last) && last.length >= 3) {
    out.add(last);
    out.add(`${full[0]} ${last}`); // "Toyota GR010", "Glickenhaus 007"
  }
  // "Aston Martin Valkyrie AMR-LMH" -> "Valkyrie" (distinctive word followed by class noise)
  const lastSoft = soft[soft.length - 1];
  if (soft.length < toks.length && soft.length >= 2 && /^\p{Lu}[\p{L}]{5,}$/u.test(lastSoft) && !TOKEN_STOP.has(lastSoft.toLowerCase())) out.add(lastSoft);
  return [...out].filter((x) => x !== name && x.length >= 3);
}
export const withCarAliases = (answers) =>
  answers.map((a) => ({ ...a, aliases: [...new Set([...(a.aliases ?? []), ...carAliases(a.answer)])] }));

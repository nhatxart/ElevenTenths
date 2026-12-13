// Shared helpers for endurance recipes.
// Wikidata Query Service can read English Wikipedia category membership through
// the MWAPI "Generator" service, which lets one SPARQL call combine
// "is in Category:X" with Wikidata attributes (nationality, occupation, ...).

const ENWIKI = '<https://en.wikipedia.org/>';

// Wikidata country items, including the historic states that drivers' P27 can point to.
export const COUNTRIES = {
  'British': { adj: 'British', qids: ['Q145', 'Q174193'] },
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
    out.push({
      answer: title.replace(/ \([^)]*\)$/, ''),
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

// Country: citizenship (P27) or country for sport (P1532); P27 alone misses 5-10% of drivers.
export const countryValues = (c) =>
  `VALUES ?country { ${c.qids.map((q) => `wd:${q}`).join(' ')} } ?item (wdt:P27|wdt:P1532) ?country.`;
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
    src.json(tplUrl).catch(() => null),
  ]);
  const have = new Set(main.map((a) => a.wiki));
  const extra = (tpl?.query?.pages ?? [])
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
  try {
    const more = rowsToAnswers(src, await src.sparql(q), /^(List of|Template:|Category:)/);
    return [...main, ...more.filter((a) => !have.has(a.wiki))];
  } catch { return main; }
}

/** Plain Wikipedia category listing (no SPARQL); for categories where the WDQS join is slow. */
export async function wikiCategoryAnswers(src, cat, { deny } = {}) {
  const titles = await src.wiki.categoryMembers(cat, { depth: 0, limit: 600 });
  return titles.filter((t) => !deny?.test(t)).map((t) => ({ answer: t, wiki: t }));
}

/**
 * Some category members are redirects (e.g. Alpine A480 -> Rebellion R13). Resolve them with
 * batched redirects=1 queries: the answer text stays, `wiki` points at the target so that the
 * gem fact and popularity are right.
 */
export async function resolveRedirects(src, answers) {
  const byTitle = new Map(answers.map((a) => [a.wiki, a]));
  const titles = [...byTitle.keys()];
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    try {
      const d = await src.json(`https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(batch.join('|'))}&redirects=1&format=json&formatversion=2&origin=*`);
      for (const r of d?.query?.redirects ?? []) {
        const a = byTitle.get(r.from);
        if (a) { a.wiki = r.to; delete a.sitelinks; delete a.popularity; }
      }
    } catch { /* keep the unresolved titles */ }
  }
  return answers;
}

/** Aliases for team names: strip "in motorsport", "Racing", "Sport", "GmbH", "Team", "Competition"... */
const TEAM_NOISE = /^(racing|motorsports?|sport|sports|team|gmbh|competition|compétition|competizione|corse|cars|engineering|limited|ltd|group|in|and|&)$/i;
const TEAM_PREFIX = /^(scuderia|écurie|ecurie|équipe|equipe|team|automobiles|automobili)$/i;
export function teamAliases(name) {
  const out = new Set();
  let t = name.replace(/ in motorsport$/i, '').trim();
  if (t !== name) out.add(t);
  let toks = t.split(/\s+/);
  while (toks.length > 1 && TEAM_NOISE.test(toks[toks.length - 1])) toks = toks.slice(0, -1);
  while (toks.length > 1 && TEAM_PREFIX.test(toks[0])) toks = toks.slice(1);
  const core = toks.join(' ');
  if (core && core !== name) out.add(core);
  // "Chip Ganassi Racing" -> "Ganassi" (only when a suffix was stripped and 2+ words remain)
  if (toks.length >= 2 && core !== name) out.add(toks[toks.length - 1]);
  const ascii = core.normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (ascii !== core) out.add(ascii);
  return [...out].filter((x) => x.length >= 3 && x !== name && !TEAM_NOISE.test(x));
}
export const withTeamAliases = (answers) =>
  answers.map((a) => ({ ...a, aliases: [...new Set([...(a.aliases ?? []), ...teamAliases(a.answer)])] }));

/** Aliases for car models: drop noise tokens (Hybrid, LMH, SCG ...) and add the bare model code. */
const CAR_NOISE = new Set(['hybrid', 'lmh', 'lmdh', 'lmh-c', 'amr-lmh', 'lmp1', 'lmp2', 'gtp', 'scg', 'vandervell', 'tipo']);
export function carAliases(name) {
  const out = new Set();
  const toks = name.split(/\s+/);
  const cleaned = toks.filter((t) => !CAR_NOISE.has(t.toLowerCase()));
  if (cleaned.length && cleaned.length < toks.length) out.add(cleaned.join(' '));
  // also without a leading "Scuderia Cameron" style prefix is handled by the title itself
  const last = cleaned[cleaned.length - 1];
  if (cleaned.length >= 2 && last && /\d/.test(last) && last.length >= 3) {
    out.add(last);
    out.add(`${cleaned[0]} ${last}`); // "Toyota GR010", "Glickenhaus 007"
  }
  return [...out].filter((x) => x !== name);
}
export const withCarAliases = (answers) =>
  answers.map((a) => ({ ...a, aliases: [...new Set([...(a.aliases ?? []), ...carAliases(a.answer)])] }));

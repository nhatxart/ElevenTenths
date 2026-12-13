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
 * restricted by extra SPARQL triple patterns (which may use ?item).
 * Returns RawAnswer[]: answer = Wikipedia title without a "(racing driver)" suffix.
 */
export async function categoryAnswers(src, cats, { where = '', limit = 600, stripTitles = /^(List of|Template:|Category:)/ } = {}) {
  const q = `SELECT ?item ?article ?sitelinks WHERE {
${cats.map(catBlock).join('\n')}
  ${where}
  ?article schema:about ?item; schema:isPartOf ${ENWIKI}.
  ?item wikibase:sitelinks ?sitelinks.
} LIMIT ${limit}`;
  const rows = await src.sparql(q);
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
}

export const countryValues = (c) => `VALUES ?country { ${c.qids.map((q) => `wd:${q}`).join(' ')} } ?item wdt:P27 ?country.`;
export const pick = (names) => (rng) => COUNTRIES[rng.pick(names)];
export const F1_DRIVER = '?item wdt:P106 wd:Q10841764.';

/** Union of several single-category queries, deduped by Wikipedia title. */
export async function unionAnswers(src, catLists, opts) {
  const seen = new Map();
  for (const cats of catLists) for (const a of await categoryAnswers(src, cats, opts)) if (!seen.has(a.wiki)) seen.set(a.wiki, a);
  return [...seen.values()];
}

/** Plain Wikipedia category listing (no SPARQL); for categories where the WDQS join is slow. */
export async function wikiCategoryAnswers(src, cat, { deny = /^Le Mans Prototype$|^Group C$/ } = {}) {
  const titles = await src.wiki.categoryMembers(cat, { depth: 0, limit: 600 });
  return titles
    .filter((t) => !deny.test(t))
    .map((t) => ({ answer: t, wiki: t }));
}

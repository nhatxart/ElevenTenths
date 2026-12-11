// Shared helpers for rally recipes (Wikidata edition modelling).
// Rally edition items ("1996 Monte Carlo Rally") are instance of Q101246533 (rally edition),
// linked to the event via P3450 (sports season of a series), winner via P1346.
export const WIKI_ARTICLE = `?article schema:about ?w; schema:isPartOf <https://en.wikipedia.org/> .`;

// Turn SPARQL bindings that carry ?w (item), ?article and optional ?sl into RawAnswers.
// The English Wikipedia title (minus any parenthetical) is the answer, so items whose
// Wikidata label is missing still work.
export function toAnswers(rows, src, extra = {}) {
  const seen = new Map();
  for (const b of rows) {
    if (!b.article) continue;
    const wiki = src.wiki.titleFromUrl(b.article.value);
    if (seen.has(wiki)) continue;
    const answer = wiki.replace(/\s*\([^)]*\)\s*$/, '');
    const parts = answer.split(' ');
    const aliases = parts.length > 1 ? [parts[parts.length - 1]] : [];
    if (answer.includes(',')) aliases.push(answer.split(',')[0]);
    seen.set(wiki, { answer, aliases, wiki, ...(b.sl ? { sitelinks: Number(b.sl.value) } : {}), ...extra });
  }
  return [...seen.values()];
}

// Distinct human winners of a rally's editions. Editions that list several winners
// (class winners are mixed in on some items) are skipped to avoid accepting class winners.
export async function rallyWinners(src, qid, { beforeYear } = {}) {
  const yearFilter = beforeYear
    ? `?e rdfs:label ?el. FILTER(LANG(?el)="en" && xsd:integer(SUBSTR(?el,1,4)) < ${Number(beforeYear)})`
    : '';
  const rows = await src.sparql(`
    SELECT DISTINCT ?w ?article ?sl WHERE {
      ?e wdt:P31 wd:Q101246533; wdt:P3450 wd:${qid}; wdt:P1346 ?w.
      ?w wdt:P31 wd:Q5; wikibase:sitelinks ?sl.
      FILTER NOT EXISTS { ?e wdt:P1346 ?w2. FILTER(?w2 != ?w) }
      ${yearFilter}
      ${WIKI_ARTICLE}
    }`);
  return toAnswers(rows, src);
}

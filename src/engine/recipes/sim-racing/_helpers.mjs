// Shared Wikidata helper for racing video games.
// Q7889 = video game, Q860750 = racing video game (genre, P136). Every game must have an
// English Wikipedia article so rarity and the gem fact work; sitelinks drive ordering.
const TOP = 590;

export async function games(src, filter, { limit = TOP, minSitelinks = 0 } = {}) {
  const rows = await src.sparql(`SELECT ?item ?label ?article ?sl WHERE {
    ${filter} ?item wdt:P31 wd:Q7889 .
    ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> .
    ?item wikibase:sitelinks ?sl . ${minSitelinks ? `FILTER(?sl >= ${minSitelinks})` : ''}
    ?item rdfs:label ?label . FILTER(LANG(?label) = "en")
  } ORDER BY DESC(?sl) LIMIT ${limit}`);
  return toAnswers(rows, src);
}

// Rows with ?label ?article ?sl -> RawAnswer[]; the Wikipedia title (minus a
// parenthetical) is added as an alias automatically by the pipeline.
export function toAnswers(rows, src) {
  const out = [];
  for (const r of rows) {
    const wiki = src.wiki.titleFromUrl(r.article.value);
    out.push({ answer: wiki.replace(/ \(.*\)$/, ''), aliases: [r.label.value, wiki], wiki, sitelinks: Number(r.sl.value) });
  }
  return out;
}

export const wp = (title) => `<https://en.wikipedia.org/wiki/${title.replace(/ /g, '_')}>`;

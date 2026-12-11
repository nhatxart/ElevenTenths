// Shared SPARQL row -> RawAnswer mapping for Wikidata circuit queries.
export function circuitRows(rows, src) {
  return rows.map((b) => ({
    answer: b.itemLabel.value,
    wiki: b.article ? src.wiki.titleFromUrl(b.article.value) : undefined,
    sitelinks: b.sitelinks ? Number(b.sitelinks.value) : undefined,
  })).filter((r) => r.wiki && !/^Q\d+$/.test(r.answer));
}

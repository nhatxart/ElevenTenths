import { toAnswers, WIKI_ARTICLE } from './_helpers.mjs';

export default {
  id: 'rally-wrc-champion-codriver',
  group: 'rally',
  series: 'WRC',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => "Name a co-driver who partnered a WRC drivers' champion",
  explain: () => "Co-drivers (Wikidata P2095) of drivers who won the WRC drivers' title.",
  async resolve(p, src) {
    const rows = await src.sparql(`
      SELECT DISTINCT ?w ?article ?sl WHERE {
        ?s wdt:P3450 wd:Q7852; wdt:P1346 ?d.
        ?d wdt:P2095 ?w.
        ?w wikibase:sitelinks ?sl.
        ${WIKI_ARTICLE}
      }`);
    return toAnswers(rows, src);
  },
};

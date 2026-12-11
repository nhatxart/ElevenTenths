import { rallyWinners } from './_helpers.mjs';

export default {
  id: 'rally-dakar-winner',
  group: 'rally',
  series: 'Dakar',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a driver or rider who won the Dakar Rally in any category',
  explain: () => 'Category winners (bike, car, truck, quad, SSV) of Dakar Rally editions per Wikidata; coverage of older and 2022+ editions is partial.',
  async resolve(p, src) {
    // Dakar items list one winner per class, so multi-winner editions are kept here.
    const rows = await src.sparql(`
      SELECT DISTINCT ?w ?article ?sl WHERE {
        ?e wdt:P31 wd:Q101246533; wdt:P3450 wd:Q181336; wdt:P1346 ?w.
        ?w wdt:P31 wd:Q5; wikibase:sitelinks ?sl.
        ?article schema:about ?w; schema:isPartOf <https://en.wikipedia.org/> .
      }`);
    const { toAnswers } = await import('./_helpers.mjs');
    return toAnswers(rows, src);
  },
};

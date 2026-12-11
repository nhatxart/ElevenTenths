// WRC drivers' champions (season items, winner P1346). Includes the 1977-78 FIA Cup for Drivers
// winners (Munari, Alen), which Wikidata stores on the same season items.
import { toAnswers, WIKI_ARTICLE } from './_helpers.mjs';

export default {
  id: 'rally-wrc-drivers-champion',
  group: 'rally',
  series: 'WRC',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => "Name a driver who won the WRC drivers' title (FIA Cup for Drivers counts)",
  explain: () => "Season winners of the World Rally Championship drivers' title since 1977 (Wikidata).",
  async resolve(p, src) {
    const rows = await src.sparql(`
      SELECT DISTINCT ?w ?article ?sl WHERE {
        ?s wdt:P3450 wd:Q7852; wdt:P1346 ?w.
        ?w wdt:P31 wd:Q5; wikibase:sitelinks ?sl.
        ${WIKI_ARTICLE}
      }`);
    return toAnswers(rows, src);
  },
};

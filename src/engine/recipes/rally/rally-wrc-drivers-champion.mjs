// WRC drivers' champions: the champions table of the "World Rally Championship" article
// (complete through the current season, incl. the 1977-78 FIA Cup for Drivers winners
// Munari and Alen) united with Wikidata season winners (P1346), which add sitelinks.
import { pageWinners, toAnswers, union, WIKI_ARTICLE } from './_helpers.mjs';

export default {
  id: 'rally-wrc-drivers-champion',
  group: 'rally',
  series: 'WRC',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => "Name a driver who won the WRC drivers' title (FIA Cup for Drivers counts)",
  explain: () => "World Rally Championship drivers' champions since 1977 (1977-78: FIA Cup for Drivers), from Wikipedia plus Wikidata.",
  async resolve(p, src) {
    const [wp, wd] = await Promise.all([
      pageWinners(src, 'World Rally Championship', { tables: /Championship for drivers/i, min: 40, earliest: 1977 }),
      src.sparql(`
        SELECT DISTINCT ?w ?article ?sl ?label WHERE {
          ?s wdt:P3450 wd:Q7852; wdt:P1346 ?w.
          OPTIONAL { ?w rdfs:label ?label. FILTER(LANG(?label) = "en") }
          ?w wdt:P31 wd:Q5; wikibase:sitelinks ?sl.
          ${WIKI_ARTICLE}
        }`).then((rows) => toAnswers(rows, src)).catch(() => []),
    ]);
    return union(wp, wd);
  },
};

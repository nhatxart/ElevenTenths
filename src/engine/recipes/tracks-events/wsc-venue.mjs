// Venues of the World Sportscar Championship (1953-1992). Two live sources, both required (a
// failure fails the candidate; neither alone is complete):
//  1. Wikipedia category "World Sportscar Championship circuits" (45 members, 2026-12-16). It
//     misses the Circuit de la Sarthe, Dijon-Prenois, Pergusa and the Carrera Panamericana.
//  2. The links of the "World Sportscar Championship circuits" navbox, read through WDQS mwapi
//     (redirects resolved), so the call goes to Wikidata, not the rate-limited enwiki API. The
//     navbox also links the towns and mountain of the 1960s hill-climb rounds (Bolzano,
//     Schauinsland), a list page and the series article: Wikidata classes drop those (human settlement or administrative area,
//     mountain, Wikimedia list article); the series article is dropped by title.
// The early road races (Mille Miglia, Carrera Panamericana, Madonie) stay, hence "road course".
// Aliases: Wikidata altLabels and city (Österreichring, Le Mans), plus short names.
import { titleCircuit, withWikidataAliases } from './_helpers.mjs';

const CAT = 'World Sportscar Championship circuits';
const NAVBOX = 'Template:World Sportscar Championship circuits';
const NOT_VENUE = ['Q486972', 'Q56061', 'Q8502', 'Q13406463'].map((q) => `wd:${q}`).join(', ');

export default {
  id: 'wsc-venue',
  group: 'tracks-events',
  series: 'World Sportscar Championship',
  difficulty: 'deep',
  // No last-word aliases: "Hatch", "Base", "Miglia" are not venue names.
  surnameAliases: false,
  params: () => ({}),
  prompt: () => 'Name a circuit or road course that hosted a round of the World Sportscar Championship (1953-1992)',
  explain: () => "Members of Wikipedia's World Sportscar Championship circuits category, plus the venues linked from its circuits navbox.",
  async resolve(p, src) {
    const [cat, nav] = await Promise.all([
      src.wiki.categoryMembers(CAT, { depth: 0, limit: 300 }),
      src.sparql(`SELECT DISTINCT ?title WHERE {
  SERVICE wikibase:mwapi {
    bd:serviceParam wikibase:endpoint "en.wikipedia.org"; wikibase:api "Generator";
      mwapi:generator "links"; mwapi:titles "${NAVBOX}"; mwapi:gpllimit "max"; mwapi:gplnamespace "0"; mwapi:redirects "1".
    ?item wikibase:apiOutputItem mwapi:item. ?title wikibase:apiOutput mwapi:title.
  }
  FILTER NOT EXISTS { ?item wdt:P31/wdt:P279* ?bad . FILTER(?bad IN (${NOT_VENUE})) }
}`),
    ]);
    const navTitles = (nav ?? []).map((r) => r.title?.value).filter(Boolean);
    if (!navTitles.length) throw new Error(`${NAVBOX}: no links`);
    const titles = [...new Set([...cat, ...navTitles])].filter((t) => !/^(List of|World Sportscar Championship$)/.test(t));
    return withWikidataAliases(src, titles.map(titleCircuit));
  },
};

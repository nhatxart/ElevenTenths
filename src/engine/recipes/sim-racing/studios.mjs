// Studios (developers) of racing video games.
import { toAnswers } from './_helpers.mjs';

async function studios(src, gameFilter, minSitelinks) {
  const rows = await src.sparql(`SELECT DISTINCT ?label ?article ?sl WHERE {
    ?g wdt:P31 wd:Q7889 ; ${gameFilter} ; wdt:P178 ?dev ; wikibase:sitelinks ?gsl . FILTER(?gsl >= ${minSitelinks})
    ?article schema:about ?dev ; schema:isPartOf <https://en.wikipedia.org/> .
    ?dev wikibase:sitelinks ?sl ; rdfs:label ?label . FILTER(LANG(?label) = "en")
  } LIMIT 590`);
  return toAnswers(rows, src);
}

export default [
  {
    id: 'sim-racing-studio-racing-games', group: 'sim-racing', series: 'Racing games', difficulty: 'mid',
    params: () => ({}),
    prompt: () => 'Name a studio that has developed a well-documented racing video game',
    explain: () => 'Developers credited (Wikidata) on a racing video game with 25+ Wikipedia language editions.',
    resolve: (p, src) => studios(src, 'wdt:P136/wdt:P279* wd:Q860750', 25),
  },
  {
    id: 'sim-racing-studio-sim-racing', group: 'sim-racing', series: 'Sim racing', difficulty: 'deep',
    params: () => ({}),
    prompt: () => 'Name a studio that has developed a sim racing video game',
    explain: () => 'Developers credited (Wikidata) on at least one game with the genre sim racing.',
    resolve: (p, src) => studios(src, 'wdt:P136 wd:Q1417032', 0),
  },
];

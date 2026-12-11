// Studios (developers) of racing video games.
import { toAnswers, SIM_TITLES, wp } from './_helpers.mjs';

async function studios(src, gameFilter, minSitelinks) {
  const rows = await src.sparql(`SELECT DISTINCT ?article ?sl WHERE {
    ${gameFilter}
    ?g wdt:P178 ?dev ; wikibase:sitelinks ?gsl . FILTER(?gsl >= ${minSitelinks})
    FILTER NOT EXISTS { ?dev wdt:P31 wd:Q5 }
    ?article schema:about ?dev ; schema:isPartOf <https://en.wikipedia.org/> .
    ?dev wikibase:sitelinks ?sl .
  } LIMIT 590`);
  // Not studios: a person, and a slang-word article wrongly linked to a lighting maker.
  return toAnswers(rows, src).filter((a) => !['Bill Gates', 'Hella', 'Neil Konzen'].includes(a.answer));
}

const simTitles = SIM_TITLES.map((t) => wp(t)).join(' ');

export default [
  {
    id: 'sim-racing-studio-racing-games', group: 'sim-racing', series: 'Racing games', difficulty: 'mid',
    params: () => ({}),
    prompt: () => 'Name a studio that has developed a racing video game',
    explain: () => 'Developers credited (Wikidata) on a racing video game that has at least 9 Wikipedia language editions (filters out obscure shovelware).',
    resolve: (p, src) => studios(src, '?g wdt:P136/wdt:P279* wd:Q860750 .', 9),
  },
  {
    id: 'sim-racing-studio-sim-racing', group: 'sim-racing', series: 'Sim racing', difficulty: 'deep',
    params: () => ({}),
    prompt: () => 'Name a studio that has developed a sim racing video game',
    explain: () => 'Developers of games tagged sim racing in Wikidata, plus well-known sims looked up by Wikipedia title.',
    async resolve(p, src) {
      const parts = await Promise.all([
        studios(src, '?g wdt:P136 wd:Q1417032 .', 0),
        studios(src, `VALUES ?art { ${simTitles} } ?art schema:about ?g .`, 0),
      ]);
      return parts.flat();
    },
  },
];

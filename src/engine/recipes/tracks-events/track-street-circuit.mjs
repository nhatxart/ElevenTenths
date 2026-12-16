// Street circuits (Wikidata Q926439, ~121 with an English Wikipedia article).
import { circuitRows } from './_helpers.mjs';
// Wikidata also files closed public-road courses through open country under Q926439. They are
// road courses, not street circuits (beta 2026-12: Solitude), so they are not answers here:
// Solitude, the Isle of Man and Ulster road courses (Ards included), and an air-base circuit. Town courses such
// as Pau, Vila Real or Imatra stay.
const NOT_STREET = new Set([
  'Solitude Race Track', 'Solitude Racetrack', 'Solituderennen', 'Snaefell Mountain Course',
  'Isle of Man TT Mountain Course', 'Clypse Course', 'Four Inch Course', 'Highroads Course', 'Billown Circuit',
  'Dundrod Circuit', 'Clady Circuit', 'Ards Circuit', 'Tandragee 100', 'Wunstorf Air Base Circuit',
]);
export default {
  id: 'track-street-circuit',
  group: 'tracks-events',
  series: 'Motorsport',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a street circuit that has hosted motor racing',
  explain: () => 'Racing circuits classified as street circuits on Wikidata, with an English Wikipedia article (rural public-road courses such as Solitude or Dundrod excluded).',
  async resolve(p, src) {
    const rows = await src.sparql(`SELECT ?itemLabel ?article ?sitelinks WHERE {
  ?item wdt:P31/wdt:P279* wd:Q926439 ; wikibase:sitelinks ?sitelinks .
  ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
} LIMIT 600`);
    return circuitRows(rows, src).filter((r) => !NOT_STREET.has(r.wiki) && !NOT_STREET.has(r.answer));
  },
};

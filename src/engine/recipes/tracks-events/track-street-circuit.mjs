// Street circuits (Wikidata Q926439, ~121 with an English Wikipedia article).
import { circuitRows } from './_helpers.mjs';
export default {
  id: 'track-street-circuit',
  group: 'tracks-events',
  series: 'Motorsport',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a street circuit that has hosted motor racing',
  explain: () => 'Racing circuits classified as street circuits on Wikidata, with an English Wikipedia article.',
  async resolve(p, src) {
    const rows = await src.sparql(`SELECT ?itemLabel ?article ?sitelinks WHERE {
  ?item wdt:P31/wdt:P279* wd:Q926439 ; wikibase:sitelinks ?sitelinks .
  ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
} LIMIT 600`);
    return circuitRows(rows, src);
  },
};

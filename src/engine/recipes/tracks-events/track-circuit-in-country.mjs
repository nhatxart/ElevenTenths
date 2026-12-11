// Motorsport racing tracks (Wikidata Q2338524 and subclasses) in a country, with an English
// Wikipedia article. Counts verified live 2026-12-11 (all 8..600): UK 58, Australia 60,
// Canada 56, Argentina 44, Brazil 25, France 25, Italy 22, Germany 22, Japan 21, Spain 20,
// New Zealand 20, Sweden 17, Mexico 13, USA ~361.
import { circuitRows } from './_helpers.mjs';
const COUNTRIES = [
  { q: 'Q145', name: 'the United Kingdom', diff: 'mid' },
  { q: 'Q408', name: 'Australia', diff: 'mid' },
  { q: 'Q16', name: 'Canada', diff: 'mid' },
  { q: 'Q155', name: 'Brazil', diff: 'mid' },
  { q: 'Q142', name: 'France', diff: 'mid' },
  { q: 'Q38', name: 'Italy', diff: 'mid' },
  { q: 'Q183', name: 'Germany', diff: 'mid' },
  { q: 'Q17', name: 'Japan', diff: 'mid' },
  { q: 'Q29', name: 'Spain', diff: 'mid' },
  { q: 'Q30', name: 'the United States', diff: 'mid' },
  { q: 'Q34', name: 'Sweden', diff: 'mid' },
  { q: 'Q96', name: 'Mexico', diff: 'mid' },
];
export default {
  id: 'track-circuit-in-country',
  group: 'tracks-events',
  series: 'Motorsport',
  difficulty: 'mid',
  params: (rng) => rng.pick(COUNTRIES),
  prompt: (p) => `Name a motorsport race track or circuit located in ${p.name}`,
  explain: (p) => `Racing tracks in ${p.name} that have an English Wikipedia article (Wikidata).`,
  async resolve(p, src) {
    const rows = await src.sparql(`SELECT ?itemLabel ?article ?sitelinks WHERE {
  ?item wdt:P31/wdt:P279* wd:Q2338524 ; wdt:P17 wd:${p.q} ; wikibase:sitelinks ?sitelinks .
  ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
} LIMIT 600`);
    return circuitRows(rows, src);
  },
};

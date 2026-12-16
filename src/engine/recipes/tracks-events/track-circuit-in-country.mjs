// Motorsport racing tracks (Wikidata Q2338524 and subclasses: circuits, ovals, kart, speedway,
// street) in a country, with an English Wikipedia article, minus anything also classed as a
// stadium, plus the Jolpica F1 circuits of that country (catches e.g. Donington Park, which is
// missing from the Wikidata class). Two calls in parallel. Counts verified live 2026-12-11:
// UK ~51 (Snaefell Mountain Course and Tandragee 100 removed), Australia ~60, Canada ~56, Brazil ~25, France ~25, Italy ~22, Germany ~22, Japan ~21,
// Spain ~20, Sweden ~17, Mexico ~13, USA ~350. Items with only a `mul` label (e.g. Thruxton Circuit) are
// kept by using the Wikipedia article title.
import { circuitRows, jolpicaCircuitWiki, jolpicaCircuitAliases } from './_helpers.mjs';
// Isle of Man course (not in the UK) and a road race: not circuits in the UK.
const NOT_UK = new Set(['Snaefell Mountain Course', 'Tandragee 100']);
const COUNTRIES = [
  { q: 'Q145', jol: 'UK', name: 'the United Kingdom' },
  { q: 'Q408', jol: 'Australia', name: 'Australia' },
  { q: 'Q16', jol: 'Canada', name: 'Canada' },
  { q: 'Q155', jol: 'Brazil', name: 'Brazil' },
  { q: 'Q142', jol: 'France', name: 'France' },
  { q: 'Q38', jol: 'Italy', name: 'Italy' },
  { q: 'Q183', jol: 'Germany', name: 'Germany' },
  { q: 'Q17', jol: 'Japan', name: 'Japan' },
  { q: 'Q29', jol: 'Spain', name: 'Spain' },
  { q: 'Q30', jol: 'USA', name: 'the United States' },
  { q: 'Q34', jol: 'Sweden', name: 'Sweden' },
  { q: 'Q96', jol: 'Mexico', name: 'Mexico' },
];
export default {
  id: 'track-circuit-in-country',
  group: 'tracks-events',
  series: 'Motorsport',
  difficulty: 'mid',
  params: (rng) => rng.pick(COUNTRIES),
  prompt: (p) => `Name a motor racing track or circuit (any type) located in ${p.name}`,
  explain: (p) => `Racing tracks in ${p.name} that have an English Wikipedia article (Wikidata).`,
  async resolve(p, src) {
    const [rows, mr] = await Promise.all([
      src.sparql(`SELECT ?itemLabel ?article ?sitelinks WHERE {
  ?item wdt:P31/wdt:P279* wd:Q2338524 ; wdt:P17 wd:${p.q} ; wikibase:sitelinks ?sitelinks .
  ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> .
  FILTER NOT EXISTS { ?item wdt:P31/wdt:P279* wd:Q483110 }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
} LIMIT 600`),
      src.jolpica('circuits').catch(() => null),
    ]);
    const out = circuitRows(rows, src).filter((r) => !NOT_UK.has(r.wiki) && !NOT_UK.has(r.answer));
    const have = new Set(out.map((r) => r.wiki));
    for (const c of mr?.CircuitTable?.Circuits ?? []) {
      const wiki = c.Location?.country === p.jol ? jolpicaCircuitWiki(c, src) : undefined;
      if (!wiki) continue;
      if (!have.has(wiki)) { have.add(wiki); out.push({ answer: c.circuitName, aliases: jolpicaCircuitAliases(c), wiki }); }
    }
    return out;
  },
};

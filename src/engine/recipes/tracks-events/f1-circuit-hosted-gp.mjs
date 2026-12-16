// Circuits that hosted a World Championship F1 Grand Prix (Jolpica circuits, 78 verified; one call).
// A locality (e.g. "Monza") is added as an alias only when it is unique across the list and is a
// city rather than a region.
import { jolpicaCircuitWiki, jolpicaCircuitAliases } from './_helpers.mjs';

const REGIONS = new Set(['Kent', 'Uttar Pradesh', 'Eastern Cape Province', 'Nevada', 'California', 'Ontario',
  'Quebec', 'Florida', 'New York State', 'Styria',
  // Cities that are not the circuit's own name (nearby city, not the circuit's town).
  'Brussels', 'Liverpool', 'Berlin', 'Kuala Lumpur']);
export default {
  id: 'f1-circuit-hosted-gp',
  group: 'tracks-events',
  series: 'F1',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a circuit that has hosted an F1 World Championship Grand Prix',
  explain: () => 'Every circuit used for a round of the F1 World Championship since 1950 (Jolpica).',
  async resolve(p, src) {
    const mr = await src.jolpica('circuits');
    const list = mr?.CircuitTable?.Circuits ?? [];
    const count = new Map();
    for (const c of list) count.set(c.Location?.locality, (count.get(c.Location?.locality) ?? 0) + 1);
    return list.map((c) => {
      const loc = c.Location?.locality;
      return {
        answer: c.circuitName,
        aliases: [...(loc && count.get(loc) === 1 && !REGIONS.has(loc) ? [loc] : []), ...jolpicaCircuitAliases(c)],
        wiki: jolpicaCircuitWiki(c, src),
      };
    });
  },
};

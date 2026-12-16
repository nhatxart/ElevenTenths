// Venues of the World Sportscar Championship (1953-1992): Wikipedia category "World Sportscar
// Championship circuits" (45 members via WDQS mwapi, 2026-12-16). One call; a failure fails the
// candidate (no partial set). The category also holds the road races of the early seasons (Mille
// Miglia, Targa Florio's Circuito delle Madonie) and an air base, so the prompt says "venue".
import { titleCircuit } from './_helpers.mjs';

export default {
  id: 'wsc-venue',
  group: 'tracks-events',
  series: 'World Sportscar Championship',
  difficulty: 'deep',
  // No last-word aliases: "Hatch", "Base", "Miglia" are not venue names.
  surnameAliases: false,
  params: () => ({}),
  prompt: () => 'Name a circuit or road course that hosted a round of the World Sportscar Championship (1953-1992)',
  explain: () => "Members of Wikipedia's World Sportscar Championship circuits category.",
  async resolve(p, src) {
    const titles = await src.wiki.categoryMembers('World Sportscar Championship circuits', { depth: 0, limit: 300 });
    return titles.map(titleCircuit);
  },
};

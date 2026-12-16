// Circuits that have hosted a Formula E race: Wikipedia category "Formula E circuits" (43 members
// via WDQS mwapi, 2026-12-16). One call; a failure fails the candidate (no partial set).
// Members are venues as Wikipedia files them, e.g. "Excel London" (the indoor-outdoor track) and
// permanent circuits that held an E-Prix (Brands Hatch, Misano). Mid: many are current street
// circuits a fan of any series knows; it keeps the group at >= 4 mid recipes.
import { titleCircuit } from './_helpers.mjs';

export default {
  id: 'formula-e-circuit',
  group: 'tracks-events',
  series: 'Formula E',
  difficulty: 'mid',
  // No last-word aliases: "Hatch", "Base", "Miglia" are not venue names.
  surnameAliases: false,
  params: () => ({}),
  prompt: () => 'Name a circuit that has hosted a Formula E race',
  explain: () => "Members of Wikipedia's Formula E circuits category.",
  async resolve(p, src) {
    const titles = await src.wiki.categoryMembers('Formula E circuits', { depth: 0, limit: 300 });
    return titles.map(titleCircuit);
  },
};

import { toCircuit } from './_helpers.mjs';

// Wikipedia's "Grand Prix motorcycle circuits" category also holds the Adelaide Street Circuit
// (checked 2026-12-16), which never hosted a motorcycle GP: the Australian bike GP ran at Phillip
// Island and Eastern Creek. Its article puts it in the category for a proposed 2027 round; drop
// the entry once that race has run. ("List of ..." pages are already dropped by categoryMembers.)
const NOT_BIKE_GP = new Set(['Adelaide Street Circuit']);

export default {
  id: 'motogp-gp-circuit',
  group: 'two-wheels',
  series: 'MotoGP',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => 'Name a circuit that has hosted a motorcycle Grand Prix',
  explain: () => "Members of Wikipedia's Grand Prix motorcycle circuits category.",
  async resolve(p, src) {
    const titles = await src.wiki.categoryMembers('Grand Prix motorcycle circuits', { depth: 0, limit: 300 });
    return titles.filter((t) => !NOT_BIKE_GP.has(t)).map(toCircuit);
  },
};

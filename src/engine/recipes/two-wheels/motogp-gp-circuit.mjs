import { toCircuit } from './_helpers.mjs';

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
    return titles.map(toCircuit);
  },
};

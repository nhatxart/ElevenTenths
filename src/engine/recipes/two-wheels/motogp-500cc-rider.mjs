import { ridersFromCategories } from './_helpers.mjs';

const CATS = ['500cc World Championship riders'];

export default {
  id: 'motogp-500cc-rider',
  group: 'two-wheels',
  series: 'MotoGP',
  difficulty: 'deep',
  params: () => ({}),
  prompt: () => 'Name a rider who has competed in the 500cc Grand Prix World Championship',
  explain: () => `Members of the Wikipedia category "500cc World Championship riders".`,
  resolve: (p, src) => ridersFromCategories(src, CATS),
};

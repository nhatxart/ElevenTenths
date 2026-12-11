import { ridersFromCategories } from './_helpers.mjs';

const CATS = ['125cc World Riders\' Champions'];

export default {
  id: 'motogp-125cc-champion',
  group: 'two-wheels',
  series: 'MotoGP',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a rider who has won the 125cc World Championship',
  explain: () => `Members of the Wikipedia category "125cc World Riders' Champions".`,
  resolve: (p, src) => ridersFromCategories(src, CATS),
};

import { ridersFromCategories } from './_helpers.mjs';

const CATS = ['250cc World Riders\' Champions'];

export default {
  id: 'motogp-250cc-champion',
  group: 'two-wheels',
  series: 'MotoGP',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a rider who has won the 250cc World Championship',
  explain: () => `Members of the Wikipedia category "250cc World Riders' Champions".`,
  resolve: (p, src) => ridersFromCategories(src, CATS),
};

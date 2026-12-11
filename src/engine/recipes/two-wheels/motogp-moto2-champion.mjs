import { ridersFromCategories } from './_helpers.mjs';

const CATS = ['Moto2 World Riders\' Champions'];

export default {
  id: 'motogp-moto2-champion',
  group: 'two-wheels',
  series: 'MotoGP',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a rider who has won the Moto2 World Championship',
  explain: () => `Members of the Wikipedia category "Moto2 World Riders' Champions".`,
  resolve: (p, src) => ridersFromCategories(src, CATS),
};

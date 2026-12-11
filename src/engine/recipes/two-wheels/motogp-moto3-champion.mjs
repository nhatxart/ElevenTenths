import { ridersFromCategories } from './_helpers.mjs';

const CATS = ['Moto3 World Riders\' Champions'];

export default {
  id: 'motogp-moto3-champion',
  group: 'two-wheels',
  series: 'MotoGP',
  difficulty: 'deep',
  params: () => ({}),
  prompt: () => 'Name a rider who has won the Moto3 World Championship',
  explain: () => `Members of the Wikipedia category "Moto3 World Riders' Champions".`,
  resolve: (p, src) => ridersFromCategories(src, CATS),
};

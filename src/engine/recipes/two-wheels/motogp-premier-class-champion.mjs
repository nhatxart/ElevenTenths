import { ridersFromCategories } from './_helpers.mjs';

const CATS = ['500cc World Riders\' Champions', 'MotoGP World Riders\' Champions'];

export default {
  id: 'motogp-premier-class-champion',
  group: 'two-wheels',
  series: 'MotoGP',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => 'Name a rider who won the premier-class world title (500cc or MotoGP)',
  explain: () => `Riders in 500cc and MotoGP World Riders' Champions categories.`,
  resolve: (p, src) => ridersFromCategories(src, CATS),
};

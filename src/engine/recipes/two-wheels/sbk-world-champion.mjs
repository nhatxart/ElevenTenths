import { ridersFromCategories } from './_helpers.mjs';

const CATS = ['Superbike World Riders\' Champions'];

export default {
  id: 'sbk-world-champion',
  group: 'two-wheels',
  series: 'SBK',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a rider who has won the Superbike World Championship',
  explain: () => `Members of the Wikipedia category "Superbike World Riders' Champions".`,
  resolve: (p, src) => ridersFromCategories(src, CATS),
};

import { ridersFromCategories } from './_helpers.mjs';

const CATS = ['Superbike World Championship riders'];

export default {
  id: 'sbk-rider',
  group: 'two-wheels',
  series: 'SBK',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a rider who has competed in the Superbike World Championship',
  explain: () => `Members of the Wikipedia category "Superbike World Championship riders".`,
  resolve: (p, src) => ridersFromCategories(src, CATS),
};

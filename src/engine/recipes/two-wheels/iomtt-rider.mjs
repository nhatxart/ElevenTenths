import { ridersFromCategories } from './_helpers.mjs';

const CATS = ['Isle of Man TT riders'];

export default {
  id: 'iomtt-rider',
  group: 'two-wheels',
  series: 'Isle of Man TT',
  difficulty: 'deep',
  params: () => ({}),
  prompt: () => 'Name a rider who has competed at the Isle of Man TT',
  explain: () => `Members of the Wikipedia category "Isle of Man TT riders".`,
  resolve: (p, src) => ridersFromCategories(src, CATS),
};

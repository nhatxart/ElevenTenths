import { ridersFromCategories } from './_helpers.mjs';

const CATS = ['Moto2 World Championship riders'];

export default {
  id: 'motogp-moto2-rider',
  group: 'two-wheels',
  series: 'MotoGP',
  difficulty: 'deep',
  params: () => ({}),
  prompt: () => 'Name a rider who has competed in the Moto2 World Championship',
  explain: () => `Members of the Wikipedia category "Moto2 World Championship riders".`,
  resolve: (p, src) => ridersFromCategories(src, CATS),
};

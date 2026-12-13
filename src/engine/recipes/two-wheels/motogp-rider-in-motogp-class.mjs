import { ridersFromCategories } from './_helpers.mjs';

const CATS = ['MotoGP World Championship riders'];

export default {
  id: 'motogp-rider-in-motogp-class',
  group: 'two-wheels',
  series: 'MotoGP',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => 'Name a rider who has raced in the MotoGP class (2002 onwards)',
  explain: () => `Members of the Wikipedia category "MotoGP World Championship riders".`,
  resolve: (p, src) => ridersFromCategories(src, CATS),
};

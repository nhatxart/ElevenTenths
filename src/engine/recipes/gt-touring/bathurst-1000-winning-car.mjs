// Cars that won the Bathurst 500/1000 (Car column of the winners table, Mount
// Panorama years only). Generation pages ("Holden Commodore (VK)") are kept as the
// answer, so "Holden Commodore" works through the auto-alias without parenthetical.
import { tableRecipe } from './_helpers.mjs';

export default tableRecipe({
  id: 'bathurst-1000-winning-car',
  series: 'Bathurst 1000',
  difficulty: 'deep',
  page: 'Bathurst 1000',
  header: /^Year \| Event name \| Driver/,
  col: 4,
  textFallback: true,
  skipSection: /Phillip Island/,
  prompt: () => 'Name a car model that won the Bathurst 500/1000 at Mount Panorama',
  explain: () => 'Car models in the Bathurst 500/1000 winners table (Mount Panorama years) on Wikipedia.',
  name: (t) => t,
});

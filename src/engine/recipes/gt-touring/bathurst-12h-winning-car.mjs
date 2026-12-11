// Cars that won the Bathurst 12 Hour overall (Vehicle column of the winners table).
import { tableRecipe } from './_helpers.mjs';

export default tableRecipe({
  id: 'bathurst-12h-winning-car',
  series: 'Bathurst 12 Hour',
  difficulty: 'mid',
  page: 'Bathurst 12 Hour',
  header: /^Year \| Drivers \| Vehicle/,
  col: 2,
  textFallback: true,
  prompt: () => 'Name a car model that won the Bathurst 12 Hour overall (since 1991)',
  explain: () => 'Vehicles in the Bathurst 12 Hour winners table on Wikipedia.',
  name: (t) => t.replace(/\s*\([^)]*\)$/, ''),
});

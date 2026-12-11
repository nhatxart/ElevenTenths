// Bathurst 12 Hour winners (table on the race article, 1991-).
import { tableRecipe } from './_helpers.mjs';

export default tableRecipe({
  id: 'bathurst-12h-winning-driver',
  series: 'Bathurst 12 Hour',
  difficulty: 'deep',
  page: 'Bathurst 12 Hour',
  header: /^Year \| Drivers \| Vehicle/,
  col: 1,
  drop: /Hour|Pandemic|Bathurst/i,
  prompt: () => 'Name a driver who won the Bathurst 12 Hour overall (since 1991)',
  explain: () => 'Overall winning drivers of the Bathurst 12 Hour in the Wikipedia winners table (unlinked names omitted).',
});

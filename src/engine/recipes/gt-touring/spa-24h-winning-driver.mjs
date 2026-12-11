// Overall winners of the 24 Hours of Spa (table on the race article, 1924-).
import { tableRecipe } from './_helpers.mjs';

export default tableRecipe({
  id: 'spa-24h-winning-driver',
  series: 'Spa 24 Hours',
  difficulty: 'deep',
  page: '24 Hours of Spa',
  header: /^Year \| Drivers \| Team/,
  col: 1,
  drop: /^World War/,
  prompt: () => 'Name a driver who won the Spa 24 Hours overall (touring car or GT era, any year)',
  explain: () => 'Overall winning drivers of the 24 Hours of Spa listed in the Wikipedia winners table (unlinked names omitted).',
});

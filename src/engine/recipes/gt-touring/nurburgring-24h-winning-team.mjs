// Teams with an overall Nürburgring 24 Hours win ("Wins | Team | Years" table).
import { tableRecipe } from './_helpers.mjs';

export default tableRecipe({
  id: 'nurburgring-24h-winning-team',
  series: 'Nürburgring 24 Hours',
  difficulty: 'deep',
  page: 'Nürburgring 24 Hours',
  header: /^Wins \| Team/,
  col: 1,
  textFallback: true,
  colFromEnd: 2,
  useText: true,
  prompt: () => 'Name a team that has won the Nürburgring 24 Hours overall more than once',
  explain: () => 'Teams in the "wins by team" table of the Nürburgring 24 Hours article.',
});

import { rallyWinners } from './_helpers.mjs';

export default {
  id: 'rally-monte-carlo-winner',
  group: 'rally',
  series: 'WRC',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => 'Name a driver who has won the Monte Carlo Rally outright',
  explain: () => 'Overall winners of any edition of the Monte Carlo Rally (1911 onwards) per Wikidata.',
  resolve: (p, src) => rallyWinners(src, 'Q725531'),
};

import { rallyWinners } from './_helpers.mjs';

export default {
  id: 'rally-monte-carlo-winner',
  group: 'rally',
  series: 'WRC',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => 'Name a driver who has won the Monte Carlo Rally outright',
  explain: () => 'Overall winners of every Monte Carlo Rally since 1911, from the Wikipedia article\'s results tables plus Wikidata.',
  resolve: (p, src) => rallyWinners(src, { page: 'Monte Carlo Rally', qid: 'Q725531', earliest: 1911 }),
};

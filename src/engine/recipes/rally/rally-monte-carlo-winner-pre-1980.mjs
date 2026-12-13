import { rallyWinners } from './_helpers.mjs';

export default {
  id: 'rally-monte-carlo-winner-pre-1980',
  group: 'rally',
  series: 'WRC',
  difficulty: 'deep',
  params: () => ({}),
  prompt: () => 'Name a driver who won the Monte Carlo Rally outright before 1980',
  explain: () => 'Overall winners of the 1911-1979 Monte Carlo Rallies (Wikipedia results tables plus Wikidata). Class-only winners of 1931-32 are not counted.',
  resolve: (p, src) => rallyWinners(src, { page: 'Monte Carlo Rally', qid: 'Q725531', beforeYear: 1980, earliest: 1911 }),
};

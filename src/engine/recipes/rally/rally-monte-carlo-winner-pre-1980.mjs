import { rallyWinners } from './_helpers.mjs';

export default {
  id: 'rally-monte-carlo-winner-pre-1980',
  group: 'rally',
  series: 'WRC',
  difficulty: 'deep',
  params: () => ({}),
  prompt: () => 'Name a driver who won the Monte Carlo Rally outright before 1980',
  explain: () => 'Overall winners of Monte Carlo Rally editions up to 1979 (Wikidata; some early years lack a winner).',
  resolve: (p, src) => rallyWinners(src, 'Q725531', { beforeYear: 1980 }),
};

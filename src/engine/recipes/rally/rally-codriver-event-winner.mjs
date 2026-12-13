import { pageWinners, CODRIVER_COL } from './_helpers.mjs';

// Rally articles whose winners table has its own co-driver column (verified 2026-12-11;
// counts are distinct winning co-drivers).
const RALLIES = [
  { name: 'Rally Finland (1000 Lakes)', page: 'Rally Finland' }, // 1951-, ~42
  { name: 'Safari Rally', page: 'Safari Rally', tables: /Rally Name/i }, // 1953-, ~46
  { name: 'Tour de Corse', page: 'Tour de Corse' }, // 1956-, ~38
  { name: 'Rally New Zealand', page: 'Rally New Zealand' }, // 1969-, ~30
  { name: 'Rally Australia', page: 'Rally Australia' }, // 1988-, ~18
  { name: 'Rally Italia Sardegna', page: 'Rally Italia Sardegna' }, // 2004-, ~13
];

export default {
  id: 'rally-codriver-event-winner',
  group: 'rally',
  series: 'WRC',
  difficulty: 'deep',
  params: (rng) => rng.pick(RALLIES),
  prompt: (p) => `Name a co-driver who has won the ${p.name} outright`,
  explain: (p) => `Winning co-drivers of every ${p.name} listed in its Wikipedia winners table.`,
  resolve: (p, src) => pageWinners(src, p.page, { col: CODRIVER_COL, tables: p.tables }),
};

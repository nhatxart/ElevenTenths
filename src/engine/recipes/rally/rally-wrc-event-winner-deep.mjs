import { rallyWinners } from './_helpers.mjs';

// Pages verified 2026-12-11; counts are distinct winners.
const RALLIES = [
  // Only the main table (the Safari Classic historic rally has its own table).
  { name: 'Safari Rally', page: 'Safari Rally', tables: /Rally Name/i, qid: 'Q281772', earliest: 1953 }, // 1953-, ~41
  { name: 'Rally New Zealand', page: 'Rally New Zealand', qid: 'Q925509', earliest: 1969 }, // 1969-, ~28
  { name: 'Rally Australia', page: 'Rally Australia', qid: 'Q782015', earliest: 1988 }, // 1988-, ~16
  { name: 'Rally Italia Sardegna', page: 'Rally Italia Sardegna', qid: 'Q1294855', earliest: 2004 }, // 2004-, ~11
  { name: 'Rallye Deutschland', page: 'Rallye Deutschland', qid: 'Q636051' },
];

export default {
  id: 'rally-wrc-event-winner-deep',
  group: 'rally',
  series: 'WRC',
  difficulty: 'deep',
  params: (rng) => rng.pick(RALLIES),
  prompt: (p) => `Name a driver who has won the ${p.name} outright`,
  explain: (p) => `Overall winners of the ${p.name} in any era, from its Wikipedia winners table plus Wikidata.`,
  resolve: (p, src) => rallyWinners(src, { page: p.page, qid: p.qid, tables: p.tables, earliest: p.earliest }),
};

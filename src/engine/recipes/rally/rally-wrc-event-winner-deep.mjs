import { rallyWinners } from './_helpers.mjs';

const RALLIES = [
  { name: 'Safari Rally', qid: 'Q281772' },
  { name: 'Rally New Zealand', qid: 'Q925509' },
  { name: 'Rally Australia', qid: 'Q782015' },
  { name: 'Rally Italia Sardegna', qid: 'Q1294855' },
  { name: 'Rallye Deutschland', qid: 'Q636051' },
];

export default {
  id: 'rally-wrc-event-winner-deep',
  group: 'rally',
  series: 'WRC',
  difficulty: 'deep',
  params: (rng) => rng.pick(RALLIES),
  prompt: (p) => `Name a driver who has won the ${p.name} outright`,
  explain: (p) => `Overall winners of any edition of the ${p.name} per Wikidata.`,
  resolve: (p, src) => rallyWinners(src, p.qid),
};

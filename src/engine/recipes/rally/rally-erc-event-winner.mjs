import { rallyWinners } from './_helpers.mjs';

// Rally Poland (former ERC round) and Canary Islands and Azores ERC-level events.
// Each had >= 8 distinct single-winner human winners on 2026-12-11.
const RALLIES = [
  { name: 'Rally Poland', qid: 'Q2333258' },
  { name: 'Azores Rallye', qid: 'Q3884610' },
  { name: 'Rally Islas Canarias', qid: 'Q6098556' },
];

export default {
  id: 'rally-erc-event-winner',
  group: 'rally',
  series: 'ERC',
  difficulty: 'deep',
  params: (rng) => rng.pick(RALLIES),
  prompt: (p) => `Name a driver who has won the ${p.name} outright`,
  explain: (p) => `Overall winners of any edition of the ${p.name} per Wikidata.`,
  resolve: (p, src) => rallyWinners(src, p.qid),
};

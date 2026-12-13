import { rallyWinners } from './_helpers.mjs';

// European Rally Championship mainstays (also past WRC rounds), all eras. Winners come from
// each article's winners table plus Wikidata; counts verified 2026-12-11.
const RALLIES = [
  { name: 'Rally Poland', page: 'Rally Poland', qid: 'Q2333258', earliest: 1921 }, // 1921-, ~108
  { name: 'Azores Rallye', page: 'Rallye Açores', qid: 'Q3884610', earliest: 1965 }, // 1965-, ~38
  { name: 'Rally Islas Canarias', page: 'Rally Islas Canarias', qid: 'Q6098556', earliest: 1977 }, // 1977-, ~30
];

export default {
  id: 'rally-erc-event-winner',
  group: 'rally',
  // Not 'ERC': the series id also picks the car sprite, and only rally ids map to the rally car.
  series: 'rally',
  difficulty: 'deep',
  params: (rng) => rng.pick(RALLIES),
  prompt: (p) => `Name a driver who has won the ${p.name} outright`,
  explain: (p) => `Overall winners of every ${p.name} (all eras), from its Wikipedia winners table plus Wikidata.`,
  resolve: (p, src) => rallyWinners(src, { page: p.page, qid: p.qid, earliest: p.earliest }),
};

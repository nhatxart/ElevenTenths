import { rallyWinners } from './_helpers.mjs';

// Winners come from each rally's Wikipedia article (all editions listed there) united with
// Wikidata edition winners. Pages verified 2026-12-11; counts are distinct winners.
const RALLIES = [
  { name: 'Rally Finland (1000 Lakes)', page: 'Rally Finland', qid: 'Q849851', earliest: 1951 }, // 1951-, ~34
  { name: 'Rally Sweden', page: 'Rally Sweden', qid: 'Q819955', earliest: 1950 }, // 1950-, ~41
  { name: 'Acropolis Rally', page: 'Acropolis Rally', qid: 'Q556569', earliest: 1951 }, // 1951-, ~48
  { name: 'Rally de Portugal', page: 'Rally de Portugal', qid: 'Q898966', earliest: 1967 }, // 1967-, ~36
  { name: 'Rallye Sanremo', page: 'Rallye Sanremo', qid: 'Q1088759', earliest: 1928 }, // 1928-, ~44
  // The article's table starts in 1988 (earlier Costa Brava editions are not listed).
  { name: 'Rally de Catalunya', since: 1988, page: 'Rally Catalunya', qid: 'Q966789' }, // ~18
  { name: 'Rally of Great Britain (RAC Rally)', page: 'Wales Rally GB', qid: 'Q658888', earliest: 1932 }, // 1932-, ~42
  { name: 'Rally Argentina', page: 'Rally Argentina', qid: 'Q776859', earliest: 1980 }, // 1980-, ~22
  { name: 'Tour de Corse', page: 'Tour de Corse', qid: 'Q899197', earliest: 1956 }, // 1956-, ~35
];

export default {
  id: 'rally-wrc-event-winner',
  group: 'rally',
  series: 'WRC',
  difficulty: 'mid',
  params: (rng) => rng.pick(RALLIES),
  prompt: (p) => `Name a driver who has won the ${p.name} outright${p.since ? ` since ${p.since}` : ''}`,
  explain: (p) => `Overall winners of the ${p.name}${p.since ? ` from ${p.since}` : ' in any era'}, from its Wikipedia winners table plus Wikidata.`,
  resolve: (p, src) => rallyWinners(src, { page: p.page, qid: p.qid, fromYear: p.since, earliest: p.earliest ?? p.since }),
};

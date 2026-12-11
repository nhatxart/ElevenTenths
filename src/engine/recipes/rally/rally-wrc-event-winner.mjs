import { rallyWinners } from './_helpers.mjs';

// QIDs verified live 2026-12-11: each has >= 8 distinct single-winner human winners.
const RALLIES = [
  { name: 'Rally Finland (1000 Lakes)', qid: 'Q849851', aliases: [] },
  { name: 'Rally Sweden', qid: 'Q819955' },
  { name: 'Acropolis Rally', qid: 'Q556569' },
  { name: 'Rally de Portugal', qid: 'Q898966' },
  { name: 'Rallye Sanremo', qid: 'Q1088759' },
  { name: 'Rally de Catalunya', qid: 'Q966789' },
  { name: 'Rally of Great Britain (RAC Rally)', qid: 'Q658888' },
  { name: 'Rally Argentina', qid: 'Q776859' },
  { name: 'Tour de Corse', qid: 'Q899197' },
];

export default {
  id: 'rally-wrc-event-winner',
  group: 'rally',
  series: 'WRC',
  difficulty: 'mid',
  params: (rng) => rng.pick(RALLIES),
  prompt: (p) => `Name a driver who has won the ${p.name} outright`,
  explain: (p) => `Overall winners of any edition of the ${p.name} per Wikidata (all eras).`,
  resolve: (p, src) => rallyWinners(src, p.qid),
};

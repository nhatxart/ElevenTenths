import { championRiders } from './_helpers.mjs';

export default {
  id: 'motogp-premier-class-champion',
  group: 'two-wheels',
  series: 'MotoGP',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => 'Name a rider who won the premier-class world title (500cc or MotoGP)',
  explain: () => `List of 500cc/MotoGP World Riders' Champions plus the 500cc and MotoGP World Riders' Champions categories.`,
  resolve: (p, src) => championRiders(src, { page: "List of 500cc/MotoGP World Riders' Champions", cats: ["500cc World Riders' Champions", "MotoGP World Riders' Champions"] }),
};

import { championRiders } from './_helpers.mjs';

export default {
  id: 'motogp-moto3-champion',
  group: 'two-wheels',
  series: 'MotoGP',
  difficulty: 'deep',
  params: () => ({}),
  prompt: () => 'Name a rider who has won the Moto3 World Championship (2012 onwards)',
  explain: () => `List of 125cc/Moto3 World Riders' Champions (2012 onwards) plus the Moto3 World Riders' Champions category.`,
  resolve: (p, src) => championRiders(src, { page: "List of 125cc/Moto3 World Riders' Champions", cats: ["Moto3 World Riders' Champions"], from: 2012 }),
};

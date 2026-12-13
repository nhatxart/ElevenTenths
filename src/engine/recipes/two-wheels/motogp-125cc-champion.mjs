import { championRiders } from './_helpers.mjs';

export default {
  id: 'motogp-125cc-champion',
  group: 'two-wheels',
  series: 'MotoGP',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a rider who has won the 125cc World Championship (1949–2011)',
  explain: () => `List of 125cc/Moto3 World Riders' Champions (1949-2011) plus the 125cc World Riders' Champions category.`,
  resolve: (p, src) => championRiders(src, { page: "List of 125cc/Moto3 World Riders' Champions", cats: ["125cc World Riders' Champions"], to: 2011 }),
};

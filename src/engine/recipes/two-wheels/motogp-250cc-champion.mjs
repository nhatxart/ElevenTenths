import { championRiders } from './_helpers.mjs';

export default {
  id: 'motogp-250cc-champion',
  group: 'two-wheels',
  series: 'MotoGP',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a rider who has won the 250cc World Championship (1949–2009)',
  explain: () => `List of 250cc/Moto2 World Riders' Champions (1949-2009) plus the 250cc World Riders' Champions category.`,
  resolve: (p, src) => championRiders(src, { page: "List of 250cc/Moto2 World Riders' Champions", cats: ["250cc World Riders' Champions"], to: 2009 }),
};

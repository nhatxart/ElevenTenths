import { championRiders } from './_helpers.mjs';

export default {
  id: 'motogp-moto2-champion',
  group: 'two-wheels',
  series: 'MotoGP',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a rider who has won the Moto2 World Championship (2010 onwards)',
  explain: () => `List of 250cc/Moto2 World Riders' Champions (2010 onwards) plus the Moto2 World Riders' Champions category.`,
  resolve: (p, src) => championRiders(src, { page: "List of 250cc/Moto2 World Riders' Champions", cats: ["Moto2 World Riders' Champions"], from: 2010 }),
};

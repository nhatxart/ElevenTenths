import { pageWinners } from './_helpers.mjs';

// The Dakar Rally article's winners tables: "Cars | Bikes | Trucks" and "Quads". Only the
// first crew member (driver or rider) is taken; co-drivers, SSV/T3/Classic winners are not.
export default {
  id: 'rally-dakar-winner',
  group: 'rally',
  series: 'Dakar',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => "Name a driver or rider who won the Dakar Rally's car, bike, truck or quad category",
  explain: () => 'Car, bike, truck and quad winners (driver or rider, not co-drivers) of every Dakar since 1979, from Wikipedia.',
  resolve: (p, src) => pageWinners(src, 'Dakar Rally', { tables: /\b(Cars|Bikes|Trucks|Quads)\b/, min: 40, earliest: 1979 }),
};

// Drivers who raced for both of two constructors (intersection of Jolpica constructors/{id}/drivers).
// Pairs verified live (Ferrari-McLaren 13, McLaren-Williams 11, Ferrari-Williams 9).
import { jolpica, uniqueDrivers } from './_helpers.mjs';

const PAIRS = [
  { a: ['ferrari', 'Ferrari'], b: ['mclaren', 'McLaren'] },
  { a: ['ferrari', 'Ferrari'], b: ['williams', 'Williams'] },
  { a: ['mclaren', 'McLaren'], b: ['williams', 'Williams'] },
];

export default {
  id: 'f1-driver-for-both-teams',
  group: 'open-wheel',
  series: 'F1',
  difficulty: 'deep',
  params: (rng) => rng.pick(PAIRS),
  prompt: (p) => `Name a driver who started F1 Grands Prix for both ${p.a[1]} and ${p.b[1]}`,
  explain: (p) => `Drivers who have an F1 World Championship entry for ${p.a[1]} and for ${p.b[1]} (Jolpica).`,
  async resolve(p, src) {
    const da = (await jolpica(src, `constructors/${p.a[0]}/drivers`))?.DriverTable?.Drivers ?? [];
    const db = (await jolpica(src, `constructors/${p.b[0]}/drivers`))?.DriverTable?.Drivers ?? [];
    const ids = new Set(db.map((d) => d.driverId));
    return uniqueDrivers(da.filter((d) => ids.has(d.driverId)), src);
  },
};

// Drivers who won a World Championship race starting from a given grid slot (Jolpica grid/{n}/results/1).
// Slots verified live to have >= 8 distinct winners (P5 had 36).
import { jolpica, uniqueDrivers } from './_helpers.mjs';

const SLOTS = [3, 4, 5, 6, 7, 8];
const ord = (n) => `P${n}`;

export default {
  id: 'f1-win-from-grid-slot',
  group: 'open-wheel',
  series: 'F1',
  difficulty: 'deep',
  params: (rng) => ({ slot: rng.pick(SLOTS) }),
  prompt: (p) => `Name a driver who won an F1 Grand Prix after starting from ${ord(p.slot)} on the grid`,
  explain: (p) => `Drivers with a World Championship win from grid position ${p.slot} (Jolpica; 1950 onwards).`,
  async resolve(p, src) {
    const mr = await jolpica(src, `grid/${p.slot}/results/1/drivers`);
    return uniqueDrivers(mr?.DriverTable?.Drivers ?? [], src);
  },
};

// Drivers who won a World Championship Grand Prix from a given grid slot (Jolpica grid/{n}/results/1).
// Race-level fetch so the 1950-60 Indianapolis 500 rounds can be dropped. Slots verified live (>= 8 each).
import { jolpica, isIndy500Round, uniqueDrivers } from './_helpers.mjs';

const SLOTS = [3, 4, 5, 6, 7, 8];

export default {
  id: 'f1-win-from-grid-slot',
  group: 'open-wheel',
  series: 'F1',
  difficulty: 'deep',
  params: (rng) => ({ slot: rng.pick(SLOTS) }),
  prompt: (p) => `Name a driver who won an F1 Grand Prix after starting from P${p.slot} on the grid`,
  explain: (p) => `Drivers with a World Championship Grand Prix win from grid position ${p.slot} (Jolpica; Indianapolis 500 rounds excluded).`,
  async resolve(p, src) {
    const mr = await jolpica(src, `grid/${p.slot}/results/1`);
    const ds = (mr?.RaceTable?.Races ?? []).filter((r) => !isIndy500Round(r)).map((r) => r.Results?.[0]?.Driver).filter(Boolean);
    return uniqueDrivers(ds, src);
  },
};

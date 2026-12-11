// Verified live 2026-12-11: every circuit below has >= 17 distinct winners (Jolpica).
import { CIRCUITS, jolpica, uniqueDrivers } from './_helpers.mjs';

export default {
  id: 'f1-venue-grand-prix-winner',
  group: 'open-wheel',
  series: 'F1',
  difficulty: 'easy',
  params: (rng) => rng.pick(CIRCUITS),
  prompt: (p) => `Name a driver who has won an F1 World Championship race at ${p.name}`,
  explain: (p) => `Every driver with a World Championship Grand Prix win at ${p.name} (Jolpica F1 results).`,
  async resolve(p, src) {
    const mr = await jolpica(src, `circuits/${p.id}/results/1/drivers`);
    return uniqueDrivers(mr?.DriverTable?.Drivers ?? [], src);
  },
};

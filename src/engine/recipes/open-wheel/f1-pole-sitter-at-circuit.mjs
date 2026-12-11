// Jolpica qualifying data starts in 1994. Circuits verified live to have >= 9 distinct pole sitters.
import { CIRCUITS, jolpica, uniqueDrivers } from './_helpers.mjs';

export default {
  id: 'f1-pole-sitter-at-circuit',
  group: 'open-wheel',
  series: 'F1',
  difficulty: 'mid',
  params: (rng) => rng.pick(CIRCUITS),
  prompt: (p) => `Name a driver who took pole position at ${p.name} in an F1 Grand Prix (1994 onwards)`,
  explain: (p) => `Drivers who qualified first at ${p.name} in a World Championship race since 1994 (Jolpica qualifying results; earlier years are not recorded).`,
  async resolve(p, src) {
    const mr = await jolpica(src, `circuits/${p.id}/qualifying/1`);
    const ds = (mr?.RaceTable?.Races ?? []).map((r) => r.QualifyingResults?.[0]?.Driver).filter(Boolean);
    return uniqueDrivers(ds, src);
  },
};

// Jolpica "fastest/1" = rank 1 fastest lap in the race. >= 10 distinct drivers at every circuit listed.
import { CIRCUITS, jolpica, uniqueDrivers } from './_helpers.mjs';

export default {
  id: 'f1-fastest-lap-at-circuit',
  group: 'open-wheel',
  series: 'F1',
  difficulty: 'mid',
  params: (rng) => rng.pick(CIRCUITS),
  prompt: (p) => `Name a driver who set the fastest race lap at ${p.name} in an F1 Grand Prix`,
  explain: (p) => `Drivers credited with the fastest lap of a World Championship race at ${p.name} (Jolpica; coverage depends on recorded lap data).`,
  async resolve(p, src) {
    const mr = await jolpica(src, `circuits/${p.id}/fastest/1/results`);
    const ds = (mr?.RaceTable?.Races ?? []).flatMap((r) => (r.Results ?? []).map((x) => x.Driver)).filter(Boolean);
    return uniqueDrivers(ds, src);
  },
};

// Jolpica "fastest/1" = rank 1 fastest lap; reliable from 2004 only (a stray 1958/59 race is filtered out).
// Circuits verified live to have >= 8 distinct drivers since 2004.
// Deep: fastest laps are rarely remembered, unlike wins and poles. It is the group's third deep
// recipe, now that f1-penalised-driver-in-season is mid.
import { CIRCUITS, jolpica, uniqueDrivers } from './_helpers.mjs';

export default {
  id: 'f1-fastest-lap-setter-at-circuit',
  group: 'open-wheel',
  series: 'F1',
  difficulty: 'deep',
  params: (rng) => rng.pick(CIRCUITS),
  prompt: (p) => `Name a driver who set the fastest race lap at ${p.name} in an F1 Grand Prix since 2004`,
  explain: (p) => `Drivers credited with the fastest lap of a World Championship race at ${p.name} since 2004 (Jolpica; earlier fastest laps are not recorded).`,
  async resolve(p, src) {
    const mr = await jolpica(src, `circuits/${p.id}/fastest/1/results`);
    const ds = (mr?.RaceTable?.Races ?? []).filter((r) => Number(r.season) >= 2004).flatMap((r) => (r.Results ?? []).map((x) => x.Driver)).filter(Boolean);
    return uniqueDrivers(ds, src);
  },
};

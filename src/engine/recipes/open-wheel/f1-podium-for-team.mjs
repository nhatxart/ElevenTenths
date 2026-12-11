// Drivers with a 1st, 2nd or 3rd place for a constructor (Jolpica). Teams verified >= 8 podium drivers.
import { jolpica, uniqueDrivers } from './_helpers.mjs';

const TEAMS = [
  { name: 'Ferrari', ids: ['ferrari'] },
  { name: 'McLaren', ids: ['mclaren'], raw: ['mclaren-ford'] },
  { name: 'Williams', ids: ['williams'] },
  { name: 'Red Bull', ids: ['red_bull'] },
  { name: 'Mercedes', ids: ['mercedes'] },
  { name: 'Renault', ids: ['renault'] },
];

export default {
  id: 'f1-podium-for-team',
  group: 'open-wheel',
  series: 'F1',
  difficulty: 'mid',
  params: (rng) => rng.pick(TEAMS),
  prompt: (p) => `Name a driver who finished on the podium in an F1 Grand Prix for ${p.name}`,
  explain: (p) => `Drivers with a top-three finish in a World Championship race for ${p.name} (Jolpica F1 results).`,
  async resolve(p, src) {
    const all = [];
    for (const id of p.ids) for (const pos of [1, 2, 3]) {
      const mr = await jolpica(src, `constructors/${id}/results/${pos}/drivers`);
      all.push(...(mr?.DriverTable?.Drivers ?? []));
    }
    // Jolpica has no per-position shortcut worth 3 calls here: one call, filtered (Bruce McLaren's 1968-70 podiums).
    for (const id of p.raw ?? []) {
      const mr = await jolpica(src, `constructors/${id}/results`);
      for (const r of mr?.RaceTable?.Races ?? []) for (const x of r.Results ?? []) if (Number(x.position) <= 3 && x.Driver) all.push(x.Driver);
    }
    return uniqueDrivers(all, src);
  },
};

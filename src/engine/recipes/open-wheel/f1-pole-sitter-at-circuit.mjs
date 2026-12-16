// Pole sitters at a circuit, 1994 onwards. Jolpica's qualifying table starts in 1994 but has gaps
// (verified live 2026-12-16 at Suzuka: no qualifying rows for 1996-1999 and 2001, so Jacques
// Villeneuve's 1996 and 1997 poles were missing). Qualifying P1 is used where a race has
// qualifying rows; for any 1994+ race without them, the driver on grid 1 stands in. Grid 1 is
// not used where qualifying exists, because a grid penalty can move a non-pole driver there.
// Both calls are required: a failure fails the candidate rather than leaving a partial set.
// Circuits verified live to have >= 9 distinct pole sitters.
import { CIRCUITS, jolpica, uniqueDrivers } from './_helpers.mjs';

const FIRST_SEASON = 1994;
const key = (r) => `${r.season}/${r.round}`;

export default {
  id: 'f1-pole-sitter-at-circuit',
  group: 'open-wheel',
  series: 'F1',
  difficulty: 'mid',
  params: (rng) => rng.pick(CIRCUITS),
  prompt: (p) => `Name a driver who took pole position at ${p.name} in an F1 Grand Prix (1994 onwards)`,
  explain: (p) => `Drivers who qualified first at ${p.name} in a World Championship race since 1994 (Jolpica qualifying results; the grid-1 starter fills races with no qualifying data).`,
  async resolve(p, src) {
    const [q, g] = await Promise.all([
      jolpica(src, `circuits/${p.id}/qualifying/1`),
      jolpica(src, `circuits/${p.id}/grid/1/results`),
    ]);
    const qual = q?.RaceTable?.Races ?? [];
    const grid = g?.RaceTable?.Races ?? [];
    const have = new Set(qual.map(key));
    const ds = [
      ...qual.map((r) => r.QualifyingResults?.[0]?.Driver),
      ...grid.filter((r) => Number(r.season) >= FIRST_SEASON && !have.has(key(r))).map((r) => r.Results?.[0]?.Driver),
    ].filter(Boolean);
    return uniqueDrivers(ds, src);
  },
};

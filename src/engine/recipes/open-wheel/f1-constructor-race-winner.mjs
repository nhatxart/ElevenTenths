// Constructors credited with a World Championship Grand Prix win (Jolpica results/1/constructors).
// The 1950-60 Indianapolis 500 was a championship round; its winning chassis (Kurtis Kraft, Kuzma,
// Watson, Epperly) never won a real Grand Prix, so any constructor that only won there is dropped.
import { jolpica, isIndy500Round } from './_helpers.mjs';

export default {
  id: 'f1-constructor-race-winner',
  group: 'open-wheel',
  series: 'F1',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a constructor (team) that has won an F1 World Championship Grand Prix',
  explain: () => 'Every constructor with a World Championship Grand Prix win (Jolpica; engine-badged entries such as Lotus-Climax count separately; Indianapolis 500 winners excluded).',
  async resolve(p, src) {
    const all = (await jolpica(src, 'results/1/constructors'))?.ConstructorTable?.Constructors ?? [];
    const indy = (await jolpica(src, 'circuits/indianapolis/results/1'))?.RaceTable?.Races ?? [];
    const indyOnly = new Set(indy.filter(isIndy500Round).map((r) => r.Results?.[0]?.Constructor?.constructorId));
    for (const r of indy.filter((r) => !isIndy500Round(r))) indyOnly.delete(r.Results?.[0]?.Constructor?.constructorId);
    return all
      .filter((c) => !indyOnly.has(c.constructorId))
      .map((c) => ({ answer: c.name, wiki: c.url ? src.wiki.titleFromUrl(c.url) : undefined }));
  },
};

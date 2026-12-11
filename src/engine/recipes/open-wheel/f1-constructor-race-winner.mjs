// Constructors credited with at least one World Championship race win (Jolpica results/1/constructors).
import { jolpica } from './_helpers.mjs';

export default {
  id: 'f1-constructor-race-winner',
  group: 'open-wheel',
  series: 'F1',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a constructor (team) that has won an F1 World Championship Grand Prix',
  explain: () => 'Every constructor with a World Championship race win (Jolpica; engine-badged 1950s-60s entries such as Lotus-Climax count separately).',
  async resolve(p, src) {
    const mr = await jolpica(src, 'results/1/constructors');
    return (mr?.ConstructorTable?.Constructors ?? []).map((c) => ({
      answer: c.name,
      wiki: c.url ? src.wiki.titleFromUrl(c.url) : undefined,
    }));
  },
};

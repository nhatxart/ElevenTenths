// Wikipedia category "World Rally Championship drivers" (~390 articles).
import { nameAliases } from './_helpers.mjs';

export default {
  id: 'rally-wrc-driver',
  group: 'rally',
  series: 'WRC',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => 'Name a notable driver who has started a World Rally Championship event',
  explain: () => 'Drivers in the Wikipedia category "World Rally Championship drivers" (drivers notable enough for an article).',
  async resolve(p, src) {
    const titles = await src.wiki.categoryMembers('World Rally Championship drivers', { depth: 0, limit: 600 });
    return titles.map((t) => {
      const answer = t.replace(/\s*\([^)]*\)\s*$/, '');
      return { answer, aliases: nameAliases(answer), wiki: t };
    });
  },
};

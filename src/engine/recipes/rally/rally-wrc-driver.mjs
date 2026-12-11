// Wikipedia category "World Rally Championship drivers" (~390 articles).
export default {
  id: 'rally-wrc-driver',
  group: 'rally',
  series: 'WRC',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => 'Name a driver who has competed in the World Rally Championship',
  explain: () => 'Members of the Wikipedia category "World Rally Championship drivers".',
  async resolve(p, src) {
    const titles = await src.wiki.categoryMembers('World Rally Championship drivers', { depth: 0, limit: 600 });
    return titles.map((t) => {
      const answer = t.replace(/\s*\([^)]*\)\s*$/, '');
      return { answer, aliases: [answer.split(' ').pop()], wiki: t };
    });
  },
};

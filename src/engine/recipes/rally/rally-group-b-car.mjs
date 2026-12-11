// Wikipedia category "Group B cars" (verified 2026-12-11: ~22 articles).
export default {
  id: 'rally-group-b-car',
  group: 'rally',
  series: 'WRC',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a car homologated for Group B rallying',
  explain: () => 'Members of the Wikipedia category "Group B cars".',
  async resolve(p, src) {
    const titles = await src.wiki.categoryMembers('Group B cars', { depth: 0, limit: 200 });
    return titles
      .filter((t) => !/^Group B$|^Porsche 911 \(classic\)$/.test(t))
      .map((t) => ({ answer: t, wiki: t }));
  },
};

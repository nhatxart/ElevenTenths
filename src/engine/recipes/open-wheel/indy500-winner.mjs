// Wikipedia category "Indianapolis 500 winners" (77 members on 2026-12-11).

export default {
  id: 'indycar-indy500-winner',
  group: 'open-wheel',
  series: 'IndyCar',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a driver who has won the Indianapolis 500',
  explain: () => "Members of Wikipedia's category of Indianapolis 500 winners.",
  async resolve(p, src) {
    const titles = await src.wiki.categoryMembers('Indianapolis 500 winners', { depth: 0, limit: 200 });
    return titles.map((t) => ({ answer: t.replace(/ \([^)]*\)$/, ''), wiki: t }));
  },
};

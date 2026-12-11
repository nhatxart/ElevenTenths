// Wikipedia category "Formula One World Drivers' Champions" (36 members on 2026-12-11).
import { retry } from './_helpers.mjs';

export default {
  id: 'f1-world-champion',
  group: 'open-wheel',
  series: 'F1',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => "Name a driver who has won the F1 World Drivers' Championship",
  explain: () => "Members of Wikipedia's category of Formula One World Drivers' Champions.",
  async resolve(p, src) {
    const titles = await retry(() => src.wiki.categoryMembers("Formula One World Drivers' Champions", { depth: 0, limit: 200 }));
    return titles.map((t) => ({ answer: t.replace(/ \([^)]*\)$/, ''), wiki: t }));
  },
};

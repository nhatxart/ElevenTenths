// Wikipedia "<Demonym> Formula One drivers" categories; every country below has >= 9 members (checked 2026-12-11).
// Includes anyone with an entry (qualified or not); the parent "from X" category link is dropped.
import { retry } from './_helpers.mjs';

const COUNTRIES = [
  { name: 'Finland', cat: 'Finnish Formula One drivers' },
  { name: 'Brazil', cat: 'Brazilian Formula One drivers' },
  { name: 'Japan', cat: 'Japanese Formula One drivers' },
  { name: 'Australia', cat: 'Australian Formula One drivers' },
  { name: 'Spain', cat: 'Spanish Formula One drivers' },
  { name: 'Canada', cat: 'Canadian Formula One drivers' },
  { name: 'the Netherlands', cat: 'Dutch Formula One drivers' },
  { name: 'Belgium', cat: 'Belgian Formula One drivers' },
  { name: 'Austria', cat: 'Austrian Formula One drivers' },
  { name: 'Sweden', cat: 'Swedish Formula One drivers' },
  { name: 'Argentina', cat: 'Argentine Formula One drivers' },
  { name: 'France', cat: 'French Formula One drivers' },
  { name: 'Germany', cat: 'German Formula One drivers' },
  { name: 'Italy', cat: 'Italian Formula One drivers' },
  { name: 'the United States', cat: 'American Formula One drivers' },
];

export default {
  id: 'f1-driver-from-country',
  group: 'open-wheel',
  series: 'F1',
  difficulty: 'easy',
  params: (rng) => rng.pick(COUNTRIES),
  prompt: (p) => `Name a driver from ${p.name} who has entered an F1 World Championship Grand Prix`,
  explain: (p) => `Members of Wikipedia's "${p.cat}" category.`,
  async resolve(p, src) {
    const titles = await retry(() => src.wiki.categoryMembers(p.cat, { depth: 0, limit: 300 }));
    return titles
      .filter((t) => !/^Formula One drivers from /i.test(t))
      .map((t) => ({ answer: t.replace(/ \([^)]*\)$/, ''), wiki: t }));
  },
};

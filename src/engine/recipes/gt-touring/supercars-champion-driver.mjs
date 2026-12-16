// Australian Touring Car Championship / V8 Supercars / Supercars champions, 1960-,
// from "List of Australian Touring Car and V8 Supercar champions" (main table,
// Driver column). The lower tables of that page (Super2, Dunlop series) are not used.
import { pageTables, findTable, cellLinks, toAnswers } from './_helpers.mjs';

// Names fans use that neither the table nor a redirect gives: the five-time champion is
// linked as "Ian Geoghegan" (no "Pete Geoghegan" redirect, checked 2026-12-16).
const EXTRA = { 'Ian Geoghegan': ['Pete Geoghegan', 'Peter Geoghegan'] };

export default {
  id: 'supercars-champion-driver',
  group: 'gt-touring',
  series: 'Supercars',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a driver who won the Australian Touring Car / V8 Supercars / Supercars title (1960 onward)',
  explain: () => 'Drivers listed as champions in Wikipedia\'s list of Australian Touring Car and V8 Supercar champions.',
  async resolve(p, src) {
    const t = findTable(await pageTables(src, 'List of Australian Touring Car and V8 Supercar champions'), /^Year \| Driver \| Team/);
    if (!t) throw new Error('Supercars champions table not found');
    return toAnswers(t.slice(1).flatMap((row) => (row.length > 3 && row[1] ? cellLinks(row[1]).slice(0, 1) : [])))
      .map((a) => (EXTRA[a.answer] ? { ...a, aliases: [...new Set([...a.aliases, ...EXTRA[a.answer]])] } : a));
  },
};

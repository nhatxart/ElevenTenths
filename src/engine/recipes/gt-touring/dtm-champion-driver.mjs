// DTM drivers' champions 1984-present, from the "DTM champions" navbox on the
// Deutsche Tourenwagen Masters article (covers both the old Meisterschaft and the
// post-2000 Masters). The navbox is located by its title text; if it is missing
// or looks wrong (too few driver links) the recipe throws so the engine falls back
// to the next candidate instead of serving a wrong answer set.
import { pageTables, findTable, cellLinks, toAnswers } from './_helpers.mjs';

const NAVBOX = /Deutsche Tourenwagen Meisterschaft \/ Deutsche Tourenwagen Masters champions/;
const MIN_DRIVERS = 20; // 27 distinct champions as of 2025

export default {
  id: 'dtm-champion-driver',
  group: 'gt-touring',
  series: 'DTM',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => 'Name a driver who has won the DTM drivers\' championship (1984 onward)',
  explain: () => 'Drivers listed as champions of the Deutsche Tourenwagen Meisterschaft / Masters in the Wikipedia champions navbox.',
  async resolve(p, src) {
    const t = findTable(await pageTables(src, 'Deutsche Tourenwagen Masters'), NAVBOX);
    if (!t) throw new Error('DTM champions navbox not found');
    const links = t.slice(1).flatMap((row) => row.flatMap(cellLinks))
      .filter((l) => !/Deutsche|Template|Championship|Masters/.test(l.title));
    const out = toAnswers(links);
    if (out.length < MIN_DRIVERS) throw new Error(`DTM champions navbox has only ${out.length} driver links`);
    return out;
  },
};

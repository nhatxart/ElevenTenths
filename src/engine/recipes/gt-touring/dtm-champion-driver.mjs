// DTM drivers' champions 1984-present, from the "DTM champions" navbox on the
// Deutsche Tourenwagen Masters article (covers both the old Meisterschaft and the
// post-2000 Masters). The navbox is located by its title text.
import { pageHtml, parseTables, findTable, cellLinks, toAnswers } from './_helpers.mjs';

export default {
  id: 'dtm-champion-driver',
  group: 'gt-touring',
  series: 'DTM',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => 'Name a driver who has won the DTM drivers\' championship (1984 onward)',
  explain: () => 'Drivers listed as champions of the Deutsche Tourenwagen Meisterschaft / Masters in the Wikipedia champions navbox.',
  async resolve(p, src) {
    const t = findTable(parseTables(await pageHtml(src, 'Deutsche Tourenwagen Masters')), /Deutsche Tourenwagen Meisterschaft \/ Deutsche Tourenwagen Masters champions/);
    const t2 = t ?? parseTables(await pageHtml(src, 'Deutsche Tourenwagen Masters')).find((r) => r.length < 5 && /champions/.test(r.flat().join(' ')));
    if (!t2) throw new Error('DTM champions navbox not found');
    const links = t2.slice(1).flatMap((row) => row.flatMap(cellLinks))
      .filter((l) => !/Deutsche|Template|Championship|Masters/.test(l.title));
    return toAnswers(links);
  },
};

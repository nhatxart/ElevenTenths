// BTCC (British Saloon / Touring Car Championship) overall drivers' champions,
// 1958-present, from the champions table on the BTCC article. The cell reads
// "Jack Sears ( Austin A105 Westminster )"; only the link at the start of the cell
// (the driver) is used, never the car links after it.
import { pageHtml, parseTables, findTable, cellLinks, stripTags, toAnswers } from './_helpers.mjs';

export default {
  id: 'btcc-champion-driver',
  group: 'gt-touring',
  series: 'BTCC',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a driver who won the British Touring Car Championship (BTCC) overall drivers\' title',
  explain: () => 'Overall drivers\' champions in the British Saloon / Touring Car Championship, 1958 to date (Wikipedia BTCC champions table).',
  async resolve(p, src) {
    const t = findTable(parseTables(await pageHtml(src, 'British Touring Car Championship')), /^Season \| Overall \| Independent/);
    if (!t) throw new Error('BTCC champions table not found');
    const links = [];
    for (const row of t.slice(2)) {
      const cell = row[1];
      if (!cell || row.length < 3) continue;
      const text = stripTags(cell);
      const first = cellLinks(cell)[0];
      if (first && text.startsWith(first.text.slice(0, 6))) links.push(first);
    }
    return toAnswers(links);
  },
};

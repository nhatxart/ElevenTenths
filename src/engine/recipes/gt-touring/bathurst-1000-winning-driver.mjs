// Bathurst 1000 winners from the race-winners table on the "Bathurst 1000" article.
// The first rows (1960-62) are the Phillip Island 500 and are skipped through the
// "Phillip Island" section row; the Mount Panorama 500 mile (1963-72) and 1000 km
// eras are both the same race. Drivers without an English Wikipedia link are dropped.
import { tableRecipe } from './_helpers.mjs';

const ERAS = [
  { label: '1963 and 1989', from: 1963, to: 1989 },
  { label: '1990 and 2009', from: 1990, to: 2009 },
  { label: '2010 and 2026', from: 2010, to: 2026 },
  { label: '1963 and 2026', from: 1963, to: 2026 },
];
export default tableRecipe({
  id: 'bathurst-1000-winning-driver',
  series: 'Bathurst 1000',
  difficulty: 'mid',
  page: 'Bathurst 1000',
  header: /^Year \| Event name \| Driver/,
  col: 2,
  skipSection: /Phillip Island/,
  eras: ERAS,
  prompt: (p) => `Name a driver who won the Mount Panorama Bathurst 500/1000 race between ${p.label}`,
  explain: (p) => `Winning drivers (any co-driver) of the Bathurst 500/1000 at Mount Panorama between ${p.label}, from Wikipedia's winners table.`,
});

// Overall winners of the Nürburgring 24 Hours (table on the race article, 1970-).
// Drivers without an English Wikipedia link are left out.
import { tableRecipe } from './_helpers.mjs';

const ERAS = [
  { label: '1970 and 1999', from: 1970, to: 1999 },
  { label: '2000 and 2026', from: 2000, to: 2026 },
  { label: '1970 and 2026', from: 1970, to: 2026 },
];
export default tableRecipe({
  id: 'nurburgring-24h-winning-driver',
  series: 'Nürburgring 24 Hours',
  difficulty: 'mid',
  page: 'Nürburgring 24 Hours',
  header: /^Year \| Drivers \| Car/,
  col: 1,
  drop: /Zakspeed|Racing|Motorsport/i,
  eras: ERAS,
  prompt: (p) => `Name a driver who won the Nürburgring 24 Hours overall between ${p.label}`,
  explain: (p) => `Overall winning drivers of the Nürburgring 24 Hours between ${p.label} (Wikipedia winners table; unlinked names omitted).`,
});

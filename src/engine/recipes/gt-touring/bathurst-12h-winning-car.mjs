// Cars that won the Bathurst 12 Hour overall (Vehicle column of the winners table).
// GT3 names also answer without their trailing Evo/GT3 suffix or make ("Audi R8 LMS").
import { tableRecipe, withGt3Aliases } from './_helpers.mjs';

const base = tableRecipe({
  id: 'bathurst-12h-winning-car',
  series: 'Bathurst 12 Hour',
  difficulty: 'mid',
  page: 'Bathurst 12 Hour',
  header: /^Year \| Drivers \| Vehicle/,
  col: 2,
  textFallback: true,
  prompt: () => 'Name a car model that won the Bathurst 12 Hour overall (since 1991)',
  explain: () => 'Vehicles in the Bathurst 12 Hour winners table on Wikipedia; "Audi R8 LMS" or "AMG GT3" style short names are accepted.',
  name: (t) => t.replace(/\s*\([^)]*\)$/, ''),
});

export default {
  ...base,
  async resolve(p, src) {
    return withGt3Aliases(await base.resolve(p, src));
  },
};

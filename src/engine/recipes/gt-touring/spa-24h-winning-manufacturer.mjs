// Manufacturers with an overall 24 Hours of Spa win ("Wins | Manufacturer | Years" table).
import { tableRecipe } from './_helpers.mjs';

const base = tableRecipe({
  id: 'spa-24h-winning-manufacturer',
  series: 'Spa 24 Hours',
  difficulty: 'easy',
  page: '24 Hours of Spa',
  header: /^Wins \| Manufacturer/,
  col: 1,
  colFromEnd: 2,
  useText: true,
  prompt: () => 'Name a car manufacturer that has won the Spa 24 Hours overall',
  explain: () => 'Manufacturers in the "wins by manufacturer" table of the 24 Hours of Spa article.',
});

const EXTRA = { 'Mercedes-Benz': ['Mercedes', 'Mercedes-AMG'], Chevrolet: ['Chevy', 'Corvette'], Ford: ['Ford Motor Company'], Chrysler: ['Dodge'] };
export default {
  ...base,
  async resolve(p, src) {
    const out = await base.resolve(p, src);
    return out.map((a) => (EXTRA[a.answer] ? { ...a, aliases: [...a.aliases, ...EXTRA[a.answer]] } : a));
  },
};

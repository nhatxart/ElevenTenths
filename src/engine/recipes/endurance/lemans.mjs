import { countryValues, pick, F1_DRIVER, lemansWinners } from './_helpers.mjs';

export default [
  {
    id: 'lemans-overall-winning-driver',
    group: 'endurance',
    series: '24 Hours of Le Mans',
    difficulty: 'easy',
    params: () => ({}),
    prompt: () => 'Name a driver who has won the 24 Hours of Le Mans overall',
    explain: () => 'Overall winners: Wikipedia\'s "24 Hours of Le Mans winning drivers" category plus the links of the Le Mans winners navbox (class winners are not included).',
    resolve: (p, src) => lemansWinners(src),
  },
  {
    id: 'lemans-winner-also-f1-driver',
    group: 'endurance',
    series: '24 Hours of Le Mans',
    difficulty: 'mid',
    params: () => ({}),
    prompt: () => 'Name a Formula One driver who also won the 24 Hours of Le Mans overall',
    explain: () => 'Overall Le Mans winners who are Formula One drivers (Wikidata occupation or Formula 1 Fandom page).',
    resolve: (p, src) => lemansWinners(src, { where: F1_DRIVER }),
  },
  {
    id: 'lemans-winner-by-nationality',
    group: 'endurance',
    series: '24 Hours of Le Mans',
    difficulty: 'mid',
    params: pick(['French', 'British', 'German', 'Italian', 'American']),
    prompt: (p) => `Name ${/^[AEIOU]/.test(p.adj) ? 'an' : 'a'} ${p.adj} driver who has won the 24 Hours of Le Mans overall`,
    explain: (p) => `Overall Le Mans winners with ${p.adj} country for sport on Wikidata, or citizenship when that is missing (current or historic state).`,
    resolve: (p, src) => lemansWinners(src, { where: countryValues(p) }),
  },
];

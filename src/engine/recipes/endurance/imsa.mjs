import { categoryAnswers, countryValues, pick } from './_helpers.mjs';

export default [
  {
    id: 'alms-driver',
    group: 'endurance',
    series: 'ALMS',
    difficulty: 'deep',
    params: () => ({}),
    prompt: () => 'Name a driver who raced in the American Le Mans Series (1999-2013)',
    explain: () => 'Members of Wikipedia\'s "American Le Mans Series drivers" category.',
    resolve: (p, src) => categoryAnswers(src, ['American Le Mans Series drivers']),
  },
  {
    id: 'elms-driver-by-nationality',
    group: 'endurance',
    series: 'ELMS',
    difficulty: 'deep',
    params: pick(['British', 'French', 'Italian', 'American', 'German', 'Brazilian', 'Spanish', 'Japanese']),
    prompt: (p) => `Name ${/^[AEIOU]/.test(p.adj) ? 'an' : 'a'} ${p.adj} driver who has raced in the European Le Mans Series`,
    explain: (p) => `ELMS drivers (Wikipedia category) with ${p.adj} country for sport (or citizenship) on Wikidata.`,
    resolve: (p, src) => categoryAnswers(src, ['European Le Mans Series drivers'], { where: countryValues(p) }),
  },
  {
    id: 'daytona-24-driver-by-nationality',
    group: 'endurance',
    series: 'Daytona 24',
    difficulty: 'deep',
    params: pick(['British', 'French', 'Italian', 'German']),
    prompt: (p) => `Name ${/^[AEIOU]/.test(p.adj) ? 'an' : 'a'} ${p.adj} driver who has raced in the 24 Hours of Daytona`,
    explain: (p) => `Daytona 24 drivers (Wikipedia category) with ${p.adj} country for sport (or citizenship) on Wikidata.`,
    resolve: (p, src) => categoryAnswers(src, ['24 Hours of Daytona drivers'], { where: countryValues(p) }),
  },
  {
    id: 'sebring-12-driver-by-nationality',
    group: 'endurance',
    series: 'Sebring 12',
    difficulty: 'deep',
    params: pick(['British', 'French', 'Italian', 'German']),
    prompt: (p) => `Name ${/^[AEIOU]/.test(p.adj) ? 'an' : 'a'} ${p.adj} driver who has raced in the 12 Hours of Sebring`,
    explain: (p) => `Sebring 12 drivers (Wikipedia category) with ${p.adj} country for sport (or citizenship) on Wikidata.`,
    resolve: (p, src) => categoryAnswers(src, ['12 Hours of Sebring drivers'], { where: countryValues(p) }),
  },
];

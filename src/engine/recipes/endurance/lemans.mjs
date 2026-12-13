import { categoryAnswers, countryValues, pick, F1_DRIVER } from './_helpers.mjs';

const LM = '24 Hours of Le Mans winning drivers';

export default [
  {
    id: 'lemans-overall-winning-driver',
    group: 'endurance',
    series: '24 Hours of Le Mans',
    difficulty: 'easy',
    params: () => ({}),
    prompt: () => 'Name a driver who has won the 24 Hours of Le Mans overall',
    explain: () => 'Members of Wikipedia\'s "24 Hours of Le Mans winning drivers" category (overall winners, not class winners).',
    resolve: (p, src) => categoryAnswers(src, [LM]),
  },
  {
    id: 'lemans-winner-also-f1-driver',
    group: 'endurance',
    series: '24 Hours of Le Mans',
    difficulty: 'easy',
    params: () => ({}),
    prompt: () => 'Name a Formula One driver who also won the 24 Hours of Le Mans overall',
    explain: () => 'Overall Le Mans winners whose Wikidata occupation includes Formula One driver.',
    resolve: (p, src) => categoryAnswers(src, [LM], { where: F1_DRIVER }),
  },
  {
    id: 'lemans-winner-by-nationality',
    group: 'endurance',
    series: '24 Hours of Le Mans',
    difficulty: 'mid',
    params: pick(['French', 'British', 'German', 'Italian', 'American']),
    prompt: (p) => `Name a ${p.adj} driver who has won the 24 Hours of Le Mans overall`,
    explain: (p) => `Overall Le Mans winners with ${p.adj} citizenship on Wikidata (current or historic state).`,
    resolve: (p, src) => categoryAnswers(src, [LM], { where: countryValues(p) }),
  },
];

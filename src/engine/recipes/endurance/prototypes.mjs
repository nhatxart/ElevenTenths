import { categoryAnswers, wikiCategoryAnswers } from './_helpers.mjs';

export default [
  {
    id: 'lemans-prototype-car',
    group: 'endurance',
    series: 'Le Mans Prototypes',
    difficulty: 'deep',
    params: () => ({}),
    prompt: () => 'Name a car model built to Le Mans Prototype (LMP1, LMP2, LMP900 or LMP675) rules',
    explain: () => 'Members of Wikipedia\'s "Le Mans Prototypes" category (car models).',
    resolve: (p, src) => wikiCategoryAnswers(src, 'Le Mans Prototypes'),
  },
  {
    id: 'group-c-car',
    group: 'endurance',
    series: 'Group C',
    difficulty: 'deep',
    params: () => ({}),
    prompt: () => 'Name a car model built for Group C sports car racing (1982-1993)',
    explain: () => 'Members of Wikipedia\'s "Group C cars" category.',
    resolve: (p, src) => wikiCategoryAnswers(src, 'Group C cars'),
  },
  {
    id: 'lemans-team',
    group: 'endurance',
    series: '24 Hours of Le Mans',
    difficulty: 'deep',
    params: () => ({}),
    prompt: () => 'Name a team or manufacturer that has entered the 24 Hours of Le Mans',
    explain: () => 'Members of Wikipedia\'s "24 Hours of Le Mans teams" category.',
    resolve: (p, src) => categoryAnswers(src, ['24 Hours of Le Mans teams']),
  },
];

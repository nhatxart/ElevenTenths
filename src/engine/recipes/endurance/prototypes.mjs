import { categoryAnswers, wikiCategoryAnswers, withTeamAliases, withCarAliases, resolveRedirects } from './_helpers.mjs';

export default [
  {
    id: 'lemans-prototype-car',
    group: 'endurance',
    series: 'Le Mans Prototypes',
    difficulty: 'deep',
    surnameAliases: false,
    params: () => ({}),
    prompt: () => 'Name a Le Mans prototype car model (any era or class)',
    explain: () => 'Members of Wikipedia\'s "Le Mans Prototypes" category (includes Group C, LMP and LMDh/GTP era prototypes).',
    async resolve(p, src) {
      const all = await wikiCategoryAnswers(src, 'Le Mans Prototypes', {
        deny: /^(Le Mans Prototype|Le Mans Prototype Challenge|Porsche 911 GT1)$/,
      });
      return withCarAliases(await resolveRedirects(src, all));
    },
  },
  {
    id: 'group-c-car',
    group: 'endurance',
    series: 'Group C',
    difficulty: 'deep',
    surnameAliases: false,
    params: () => ({}),
    prompt: () => 'Name a car model built for Group C sports car racing (1982-1993)',
    explain: () => 'Members of Wikipedia\'s "Group C cars" category.',
    async resolve(p, src) {
      const all = await wikiCategoryAnswers(src, 'Group C cars', { deny: /^(Group C|Jaguar XJR sportscars)$/ });
      return withCarAliases(await resolveRedirects(src, all));
    },
  },
  {
    id: 'lemans-team',
    group: 'endurance',
    series: '24 Hours of Le Mans',
    difficulty: 'easy',
    surnameAliases: false,
    params: () => ({}),
    prompt: () => 'Name a team that has entered the 24 Hours of Le Mans',
    explain: () => 'Members of Wikipedia\'s "24 Hours of Le Mans teams" category; "Racing", "Sport", "in motorsport" etc. are optional.',
    async resolve(p, src) {
      return withTeamAliases(await categoryAnswers(src, ['24 Hours of Le Mans teams']));
    },
  },
];

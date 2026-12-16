import { categoryAnswers, countryValues, pick, F1_DRIVER, withTeamAliases, withCarAliases, resolveRedirects } from './_helpers.mjs';

const WEC = 'FIA World Endurance Championship drivers';

export default [
  {
    id: 'wec-driver',
    group: 'endurance',
    series: 'WEC',
    difficulty: 'easy',
    params: () => ({}),
    prompt: () => 'Name a driver who has raced in the FIA World Endurance Championship (2012 onwards)',
    explain: () => 'Members of Wikipedia\'s "FIA World Endurance Championship drivers" category.',
    resolve: (p, src) => categoryAnswers(src, [WEC]),
  },
  {
    id: 'wec-driver-by-nationality',
    group: 'endurance',
    series: 'WEC',
    difficulty: 'mid',
    params: pick(['British', 'French', 'Italian', 'American', 'German', 'Swiss', 'Japanese', 'Brazilian']),
    prompt: (p) => `Name ${/^[AEIOU]/.test(p.adj) ? 'an' : 'a'} ${p.adj} driver who has raced in the FIA World Endurance Championship`,
    explain: (p) => `WEC drivers (Wikipedia category) with ${p.adj} country for sport (or citizenship) on Wikidata.`,
    resolve: (p, src) => categoryAnswers(src, [WEC], { where: countryValues(p) }),
  },
  {
    id: 'wec-driver-also-f1',
    group: 'endurance',
    series: 'WEC',
    difficulty: 'mid',
    params: () => ({}),
    prompt: () => 'Name a Formula One driver who has also raced in the FIA World Endurance Championship',
    explain: () => 'WEC drivers whose Wikidata occupation includes Formula One driver.',
    resolve: (p, src) => categoryAnswers(src, [WEC], { where: F1_DRIVER }),
  },
  {
    id: 'wec-team',
    group: 'endurance',
    series: 'WEC',
    difficulty: 'mid',
    params: () => ({}),
    surnameAliases: false,
    prompt: () => 'Name a team that has entered the FIA World Endurance Championship',
    explain: () => 'Members of Wikipedia\'s "FIA World Endurance Championship teams" category; "Racing", "Sport", "in motorsport" etc. are optional.',
    async resolve(p, src) {
      return withTeamAliases(await categoryAnswers(src, ['FIA World Endurance Championship teams']));
    },
  },
  {
    id: 'wec-hypercar-model',
    group: 'endurance',
    series: 'WEC',
    difficulty: 'mid',
    surnameAliases: false,
    params: () => ({}),
    prompt: () => 'Name a car model built for the Hypercar class (LMH or LMDh) of the WEC era',
    explain: () => 'Wikipedia categories "Le Mans Hypercars" (LMH) and "Le Mans Daytona h cars" (LMDh); some listed models had not yet raced.',
    async resolve(p, src) {
      const [lmh, lmdh] = await Promise.all([
        categoryAnswers(src, ['Le Mans Hypercars']),
        categoryAnswers(src, ['Le Mans Daytona h cars']),
      ]);
      const seen = new Set();
      const all = [...lmh, ...lmdh].filter((a) => !/^Le Mans (Hypercar|Daytona h)$/.test(a.wiki) && !seen.has(a.wiki) && seen.add(a.wiki));
      return withCarAliases(await resolveRedirects(src, all));
    },
  },
];

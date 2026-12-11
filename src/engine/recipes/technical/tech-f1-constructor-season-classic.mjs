import { constructorAnswers } from './_helpers-constructors.mjs';

// Seasons 1950-1979 each had 14+ constructor entries (spot-checked live: 1950 24, 1958 16, 1966 15, 1975 20).
export const CLASSIC_YEARS = [1950, 1953, 1956, 1958, 1961, 1964, 1966, 1969, 1972, 1975, 1977, 1979];

export default {
  id: 'tech-f1-constructor-season-classic',
  group: 'technical',
  series: 'F1',
  difficulty: 'deep',
  params: (rng) => ({ year: rng.pick(CLASSIC_YEARS) }),
  prompt: (p) => `Name a constructor that entered the ${p.year} Formula One World Championship`,
  explain: (p) => `Constructors listed for the ${p.year} F1 season (Jolpica).`,
  resolve: (p, src) => constructorAnswers(src, `${p.year}/constructors`),
};

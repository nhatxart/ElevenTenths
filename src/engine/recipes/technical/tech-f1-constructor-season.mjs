// Constructors entered in a given World Championship season (Jolpica /{year}/constructors).
// Two recipes share this logic: modern seasons (mid) and 1950-1979 seasons (deep).
// Years verified live to return 8+ constructors (see docs/research/technical.md).
import { constructorAnswers } from './_helpers-constructors.mjs';

export const MODERN_YEARS = [1990, 1993, 1996, 1999, 2002, 2005, 2008, 2010, 2012, 2014, 2016, 2018, 2020];

export default {
  id: 'tech-f1-constructor-season-modern',
  group: 'technical',
  series: 'F1',
  difficulty: 'mid',
  params: (rng) => ({ year: rng.pick(MODERN_YEARS) }),
  prompt: (p) => `Name a constructor that entered the ${p.year} Formula One World Championship`,
  explain: (p) => `Constructors listed for the ${p.year} F1 season (Jolpica).`,
  resolve: (p, src) => constructorAnswers(src, `${p.year}/constructors`),
};

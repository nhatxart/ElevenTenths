import { seasonRecipe } from './_constructors.mjs';

// Seasons 1950-1979 each list 11+ constructors (checked live 2026-12; 1969-73 are the leanest at 11-12).
export const CLASSIC_YEARS = [1950, 1953, 1956, 1958, 1961, 1964, 1966, 1969, 1972, 1975, 1977, 1979];

export default seasonRecipe({ id: 'tech-f1-constructor-season-classic', difficulty: 'deep', years: CLASSIC_YEARS });

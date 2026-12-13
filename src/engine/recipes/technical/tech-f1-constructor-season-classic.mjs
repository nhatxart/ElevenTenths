import { seasonRecipe } from './_constructors.mjs';

// Answer counts after merging rows that share a Wikipedia page (checked live on Jolpica 2026-12-13):
// 1950 24, 1953 21, 1956 15, 1958 16, 1961 11, 1963 15, 1967 12, 1970 11, 1972 12, 1975 19,
// 1977 21, 1979 18. Too lean for the 10-answer floor: 1964 (10), 1965 (9), 1966 (9), 1969 (8).
// tests/technical-recipes.test.mjs pins the floor against tests/fixtures/jolpica-constructors.json.
export const CLASSIC_YEARS = [1950, 1953, 1956, 1958, 1961, 1963, 1967, 1970, 1972, 1975, 1977, 1979];

export default seasonRecipe({ id: 'tech-f1-constructor-season-classic', difficulty: 'deep', years: CLASSIC_YEARS });

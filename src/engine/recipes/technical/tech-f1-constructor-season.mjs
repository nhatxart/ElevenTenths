import { seasonRecipe } from './_constructors.mjs';

// Each listed season has 10+ answers after merging by Wikipedia page (checked live 2026-12-13;
// 2005 and 2018-2024 sit at exactly 10). Pinned by tests/technical-recipes.test.mjs.
export const MODERN_YEARS = [1982, 1986, 1990, 1993, 1996, 1999, 2002, 2005, 2008, 2010, 2012, 2014, 2016, 2018, 2020, 2022, 2024, 2026];

export default seasonRecipe({ id: 'tech-f1-constructor-season-modern', difficulty: 'mid', years: MODERN_YEARS });

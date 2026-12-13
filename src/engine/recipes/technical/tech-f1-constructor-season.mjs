import { seasonRecipe } from './_constructors.mjs';

// Seasons 1980-2026 each list 10+ constructors on Jolpica (checked live 2026-12).
export const MODERN_YEARS = [1982, 1986, 1990, 1993, 1996, 1999, 2002, 2005, 2008, 2010, 2012, 2014, 2016, 2018, 2020, 2022, 2024, 2026];

export default seasonRecipe({ id: 'tech-f1-constructor-season-modern', difficulty: 'mid', years: MODERN_YEARS });

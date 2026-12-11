// Live smoke test: resolve recipes against real sources, 3 seeds each.
// Usage: node scripts/smoke.mjs [group|recipeId]
// (In proxied sandboxes run with NODE_USE_ENV_PROXY=1.)
import { RECIPES, GROUPS, makeSources, resolveCandidate, makeRng, deriveSeed, hash32, TIERS } from '../src/engine/index.mjs';

const arg = process.argv[2];
const list = !arg ? RECIPES : GROUPS.includes(arg) ? RECIPES.filter((r) => r.group === arg) : RECIPES.filter((r) => r.id === arg);
if (!list.length) {
  console.error(`no recipes match ${arg ?? '(all)'}`);
  process.exit(1);
}

const src = makeSources({ fetch: globalThis.fetch, env: 'node' });
const SEEDS = 3;
let failedRecipes = 0;

for (const recipe of list) {
  let ok = 0;
  for (let i = 0; i < SEEDS; i++) {
    let prompt = '?';
    try {
      const params = recipe.params(makeRng(deriveSeed(hash32(recipe.id), i)));
      prompt = recipe.prompt(params);
      const t0 = Date.now();
      const { answers, gem } = await resolveCandidate({ recipe, params, prompt }, src);
      const counts = TIERS.map((t) => `${t.emoji}${answers.filter((a) => a.tier === t.id).length}`).join(' ');
      const g = gem ? `${gem.answer}${gem.fact ? ` — ${gem.fact}` : ''}` : '-';
      console.log(`${recipe.id} | ${prompt} | ${answers.length} | ${counts} | ${g} | ${Date.now() - t0}ms`);
      ok++;
    } catch (e) {
      console.log(`${recipe.id} | ${prompt} | ERROR ${e?.message ?? e}`);
    }
  }
  if (!ok) failedRecipes++;
}

console.log(`\n${list.length - failedRecipes}/${list.length} recipes resolved at least once`);
process.exit(failedRecipes ? 1 : 0);

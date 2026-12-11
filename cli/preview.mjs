// Preview a day or a challenge code: node cli/preview.mjs --date D | --code C [--answers]
// (In proxied sandboxes run with NODE_USE_ENV_PROXY=1.)
import { challengeFor, resolveSlots, makeSources, TIERS } from '../src/engine/index.mjs';

const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};
const date = opt('--date');
const code = opt('--code');
const showAnswers = argv.includes('--answers');
if (argv.includes('--help') || argv.includes('-h')) {
  console.log('usage: node cli/preview.mjs [--date YYYY-MM-DD | --code CODE] [--answers]');
  process.exit(0);
}

const ch = code !== undefined ? challengeFor({ code }) : challengeFor(date ? { date } : {});
if (!ch) {
  console.error(`invalid ${code !== undefined ? 'challenge code' : 'date'}: ${code ?? date}`);
  process.exit(2);
}

console.log(`ElevenTenths ${ch.code}`);
console.log(`Track: ${ch.track.name} (${ch.track.country})`);
console.log(`Rounds: ${ch.settings.rounds} · mix ${ch.settings.mix.join('/')} · timer ${ch.settings.timer || 'off'}\n`);

const src = makeSources({ fetch: globalThis.fetch, env: 'node' });
const results = await resolveSlots(ch, { src });
let red = 0;
for (const r of results) {
  if (!r.ok) {
    red++;
    const cause = r.error.cause?.message ? ` (last error: ${r.error.cause.message})` : ' (no unused candidate recipe)';
    console.log(`S${r.slot + 1} 🚩 RED FLAG: no recipe resolved${cause}`);
    continue;
  }
  const { round } = r;
  console.log(`S${round.index + 1} [${round.difficulty}/${round.group}] ${round.prompt}`);
  console.log(`   recipe ${round.recipeId} · ${round.answers.length} answers${round.gem ? ` · gem: ${round.gem.answer}` : ''}`);
  if (round.gem?.fact) console.log(`   ✨ ${round.gem.fact}`);
  if (showAnswers) {
    for (const t of [...TIERS].reverse()) {
      const as = round.answers.filter((a) => a.tier === t.id);
      if (as.length) console.log(`   ${t.emoji} ${t.name}: ${as.map((a) => a.answer).join(', ')}`);
    }
  }
}
if (red) console.log(`\n${red} slot(s) red-flagged.`);
process.exit(red ? 1 : 0);

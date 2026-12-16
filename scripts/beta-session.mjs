// Turn-by-turn play harness for scripted testers (persona beta tests).
//   node scripts/beta-session.mjs start  --dir DIR (--date YYYY-MM-DD | --code CODE)
//   node scripts/beta-session.mjs prompt --dir DIR
//   node scripts/beta-session.mjs answer --dir DIR "your answer"   (empty string passes)
//   node scripts/beta-session.mjs result --dir DIR
// `start` resolves the challenge once, live, and keeps the resolved rounds in
// DIR/.rounds.json so later steps make no network calls. Testers must not read
// that file: it holds the answers. Each round allows 3 attempts, as in the game.
// (In proxied sandboxes run with NODE_USE_ENV_PROXY=1.)
import fs from 'node:fs';
import path from 'node:path';
import {
  challengeFor, resolveChallenge, judge, lapTime, formatLap, makeSources, TIERS, TIER_INDEX,
} from '../src/engine/index.mjs';

const MAX_ATTEMPTS = 3;
const [cmd, ...rest] = process.argv.slice(2);
const opt = (n) => { const i = rest.indexOf(n); return i >= 0 ? rest[i + 1] : undefined; };
const dir = opt('--dir');
const out = (o) => console.log(JSON.stringify(o, null, 2));
if (!cmd || !dir) {
  console.error('usage: beta-session.mjs start|prompt|answer|result --dir DIR [...]');
  process.exit(2);
}
const roundsFile = path.join(dir, '.rounds.json');
const stateFile = path.join(dir, 'state.json');
const load = () => ({ rounds: JSON.parse(fs.readFileSync(roundsFile, 'utf8')), state: JSON.parse(fs.readFileSync(stateFile, 'utf8')) });
const save = (s) => fs.writeFileSync(stateFile, JSON.stringify(s, null, 2));
const promptOf = (r, i, n) => ({ round: i + 1, of: n, series: r.series, difficulty: r.difficulty, prompt: r.prompt });

// Up to 3 answers per tier, ordered most popular first (not source order,
// which is often alphabetical and misleads testers about tiering).
function sample(round) {
  const by = {};
  const ranked = [...round.answers].sort((a, b) => (b.popularity ?? -1) - (a.popularity ?? -1));
  for (const a of ranked) (by[a.tier] ??= []).length < 3 && by[a.tier].push(a.answer);
  return by;
}

if (cmd === 'start') {
  const code = opt('--code');
  const date = opt('--date');
  const ch = code ? challengeFor({ code }) : challengeFor(date ? { date } : {});
  if (!ch) { console.error('invalid date or code'); process.exit(2); }
  fs.mkdirSync(dir, { recursive: true });
  const rounds = await resolveChallenge(ch, { src: makeSources({ fetch: globalThis.fetch, env: 'node' }) });
  fs.writeFileSync(roundsFile, JSON.stringify(rounds));
  save({ code: ch.code, track: ch.track, index: 0, attemptsLeft: MAX_ATTEMPTS, log: [] });
  out({ code: ch.code, track: ch.track.name, rounds: rounds.length, next: promptOf(rounds[0], 0, rounds.length) });
} else if (cmd === 'prompt') {
  const { rounds, state } = load();
  out(state.index >= rounds.length ? { done: true } : { ...promptOf(rounds[state.index], state.index, rounds.length), attemptsLeft: state.attemptsLeft });
} else if (cmd === 'answer') {
  const { rounds, state } = load();
  if (state.index >= rounds.length) { out({ done: true }); process.exit(0); }
  const input = (rest.find((x, i) => x !== '--dir' && rest[i - 1] !== '--dir') ?? '').trim();
  const round = rounds[state.index];
  const res = input ? judge(round, input) : { ok: false };
  if (!res.ok && input && state.attemptsLeft > 1) {
    state.attemptsLeft -= 1;
    save(state);
    out({ rejected: input, attemptsLeft: state.attemptsLeft });
    process.exit(0);
  }
  const tier = res.ok ? res.tier : 'barriers';
  const reveal = {
    round: state.index + 1, input, tier, emoji: TIERS[TIER_INDEX[tier]].emoji, points: res.ok ? res.points : 0,
    matched: res.ok ? res.answer.answer : null, corrected: !!res.corrected,
    answerCount: round.answers.length, sampleByTier: sample(round),
    gem: round.gem ? { answer: round.gem.answer, fact: round.gem.fact } : null,
  };
  state.log.push({ prompt: round.prompt, ...reveal });
  state.index += 1;
  state.attemptsLeft = MAX_ATTEMPTS;
  save(state);
  out({ reveal, next: state.index < rounds.length ? promptOf(rounds[state.index], state.index, rounds.length) : null });
} else if (cmd === 'result') {
  const { rounds, state } = load();
  const score = state.log.reduce((s, r) => s + r.points, 0);
  out({ code: state.code, done: state.index >= rounds.length, score, of: rounds.length * 100,
    lap: formatLap(lapTime(score, rounds.length, state.track)), tiers: state.log.map((r) => r.emoji).join('') });
} else {
  console.error(`unknown command ${cmd}`);
  process.exit(2);
}

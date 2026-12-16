// ElevenTenths CLI: terminal game and JSON-lines machine interface.
//   node cli/play.mjs [--date YYYY-MM-DD | --code CODE] [--name NAME] [--json]
// (In proxied sandboxes run with NODE_USE_ENV_PROXY=1.)
// ELEVENTENTHS_FAKE=1 swaps in a fake registry and sources (tests, no network).
import readline from 'node:readline';
import {
  challengeFor, resolveChallenge, RedFlagError, judge, lapTime, formatLap, shareText,
  encodeResult, makeSources, TIERS, TIER_INDEX, GROUPS,
} from '../src/engine/index.mjs';

const MAX_ATTEMPTS = 3;
const SITE = 'https://nhatxart.github.io/ElevenTenths/';

const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 && i + 1 < argv.length ? argv[i + 1] : undefined;
};
if (argv.includes('--help') || argv.includes('-h')) {
  console.log('usage: node cli/play.mjs [--date YYYY-MM-DD | --code CODE] [--name NAME] [--json]');
  process.exit(0);
}
const json = argv.includes('--json');
const missingValue = ['--name', '--code', '--date'].find((f) => argv.includes(f) && opt(f) === undefined);
const name = (opt('--name') ?? 'Driver').trim() || 'Driver';
const date = opt('--date');
const code = opt('--code');

const emit = (o) => process.stdout.write(`${JSON.stringify(o)}\n`);

// ---------- fake mode ----------
function fakeSetup() {
  const mk = (id, group, difficulty) => ({
    id, group, series: 'Fake', difficulty,
    params: (rng) => ({ k: rng.int(1000) }),
    prompt: (p) => `Name a fake thing #${p.k}`,
    resolve: async () => Array.from({ length: 12 }, (_, i) => ({
      answer: `Fake Alpha${i}`, wiki: `Fake_Alpha${i}`, popularity: 1000 - i * 50,
    })),
  });
  const registry = GROUPS.flatMap((g) => ['easy', 'mid', 'deep'].flatMap((d) => [mk(`${g}-${d}-a`, g, d), mk(`${g}-${d}-b`, g, d)]));
  const src = {
    wiki: {
      async pageviews(titles) { return new Map([...titles].map((t) => [t, 1])); },
      async summaries(titles) { return new Map([...titles].map((t) => [t, `${t.replace(/_/g, ' ')} is a fake racing driver who won a fake championship race. It has more.`])); },
    },
  };
  return { registry, src };
}

// ---------- ANSI ----------
const color = !json && process.stdout.isTTY && !process.env.NO_COLOR;
const ansi = (code, s) => (color ? `\x1b[${code}m${s}\x1b[0m` : s);
const bold = (s) => ansi('1', s);
const dim = (s) => ansi('2', s);
function nearest256(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const q = (v) => Math.round((v / 255) * 5);
  return 16 + 36 * q(r) + 6 * q(g) + q(b);
}
const tierColor = (tierId, s) => ansi(`1;38;5;${nearest256(TIERS[TIER_INDEX[tierId]].color)}`, s);

// ---------- input ----------
function lineReader() {
  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  const queue = [];
  const waiters = [];
  let closed = false;
  rl.on('line', (l) => (waiters.length ? waiters.shift()(l) : queue.push(l)));
  rl.on('close', () => { closed = true; while (waiters.length) waiters.shift()(null); });
  return {
    // Resolves with a line, null on EOF, or undefined on timeout.
    next(timeoutMs) {
      if (queue.length) return Promise.resolve(queue.shift());
      if (closed) return Promise.resolve(null);
      return new Promise((resolve) => {
        let t;
        const w = (v) => { clearTimeout(t); resolve(v); };
        waiters.push(w);
        if (timeoutMs > 0) {
          t = setTimeout(() => {
            const i = waiters.indexOf(w);
            if (i >= 0) waiters.splice(i, 1);
            resolve(undefined);
          }, timeoutMs);
        }
      });
    },
    close: () => rl.close(),
  };
}

// ---------- round helpers ----------
function sampleOf(round) {
  const out = {};
  for (const a of round.answers) {
    (out[a.tier] ??= []).length < 5 && out[a.tier].push(a.answer);
  }
  return out;
}

async function playRound(round, total, reader, timerSec) {
  const scale = Number(process.env.ELEVENTENTHS_TIMER_SCALE) || 1;
  // No timer in --json mode: scripted clients are never auto-passed.
  const deadline = !json && timerSec > 0 ? Date.now() + timerSec * 1000 * scale : 0;
  let below = 0; // lines between the timer line and the cursor (TTY redraw anchor)
  let ticker;
  if (json) {
    emit({ type: 'round', index: round.index, total, prompt: round.prompt, series: round.series, difficulty: round.difficulty });
  } else {
    console.log(`\n${bold(`Round ${round.index + 1}/${total}`)} ${dim(`${round.series} · ${round.difficulty}`)}`);
    console.log(`  ${bold(round.prompt)}`);
    if (deadline && process.stdout.isTTY) {
      console.log('');
      below = 1;
      const draw = () => {
        const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
        process.stdout.write(`\x1b7\x1b[${below}A\r\x1b[2K  ${ansi(left <= 5 ? '1;31' : '33', `⏱  ${left}s`)}\x1b8`);
      };
      draw();
      ticker = setInterval(draw, 250);
    } else if (deadline) {
      console.log(dim(`  (${timerSec}s)`));
    }
  }
  let result = judge(round, '');
  let input = '';
  let attemptsLeft = MAX_ATTEMPTS;
  try {
    while (attemptsLeft > 0) {
      if (!json) process.stdout.write(`  ${dim('>')} `);
      const left = deadline ? deadline - Date.now() : 0;
      if (deadline && left <= 0) break;
      const line = await reader.next(deadline ? left : 0);
      if (line === undefined || line === null) break; // time up or EOF: pass
      if (ticker) below += 1; // the terminal echoed the Enter
      input = line.trim();
      if (!input) break; // empty line passes
      result = judge(round, input);
      if (result.ok) break;
      attemptsLeft -= 1;
      if (ticker) below += 1; // the "No match" line
      if (json) emit({ type: 'rejected', input, attemptsLeft });
      else console.log(`  ${ansi('31', 'No match.')} ${dim(`${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} left`)}`);
    }
  } finally {
    if (ticker) clearInterval(ticker);
  }
  if (!result.ok && input) result = judge(round, input);
  if (!result.ok) result = { ...result, tier: 'barriers', points: 0 };
  const reveal = {
    type: 'reveal',
    index: round.index,
    input,
    tier: result.tier,
    points: result.points,
    answer: result.answer?.answer ?? null,
    corrected: !!result.corrected,
    fact: round.gem?.fact ?? null,
    gem: round.gem?.answer ?? null,
    sample: sampleOf(round),
  };
  if (json) emit(reveal);
  else {
    const t = TIERS[TIER_INDEX[result.tier]];
    console.log(`  ${tierColor(result.tier, `${t.emoji} ${t.name}`)} ${bold(`+${result.points}`)}${reveal.answer ? `  ${reveal.answer}${reveal.corrected ? dim(' (corrected)') : ''}` : ''}`);
    if (round.gem) console.log(`  ${tierColor('eleven', '✨ Gem:')} ${round.gem.answer}${round.gem.fact ? ` — ${round.gem.fact}` : ''}`);
    for (const tier of TIERS.map((x) => x.id)) {
      if (sampleOf(round)[tier]) console.log(`  ${tierColor(tier, tier.padEnd(10))} ${reveal.sample[tier].join(', ')}`);
    }
  }
  return reveal;
}

// ---------- main ----------
async function main() {
  if (missingValue) {
    if (json) emit({ type: 'error', kind: missingValue === '--name' ? 'badname' : 'badcode' });
    else console.error(`Missing value for ${missingValue}`);
    return 2;
  }
  const challenge = code !== undefined ? challengeFor({ code }) : challengeFor(date ? { date } : {});
  if (!challenge) {
    if (json) emit({ type: 'error', kind: 'badcode' });
    else console.error(`Invalid ${code !== undefined ? 'challenge code' : 'date'}: ${code ?? date}`);
    return 2;
  }
  const fake = process.env.ELEVENTENTHS_FAKE === '1' ? fakeSetup() : null;
  const src = fake ? fake.src : makeSources({ fetch: globalThis.fetch, env: 'node' });
  if (!json) console.log(`${bold('ElevenTenths')} ${challenge.code} · ${challenge.track.name}\nResolving rounds...`);
  let rounds;
  try {
    rounds = await resolveChallenge(challenge, { src, ...(fake ? { registry: fake.registry } : {}) });
  } catch (e) {
    if (e instanceof RedFlagError) {
      if (json) emit({ type: 'error', kind: 'redflag', slot: e.slot });
      else console.error(ansi('1;31', `Red flag: could not resolve round ${e.slot + 1}. Try again later.`));
      return 2;
    }
    throw e;
  }
  if (json) emit({ type: 'start', code: challenge.code, track: challenge.track.name, rounds: rounds.length });
  else console.log(`${rounds.length} rounds. 3 attempts each; empty line passes.`);

  const reader = lineReader();
  const tiers = [];
  let score = 0;
  for (const round of rounds) {
    const rev = await playRound(round, rounds.length, reader, challenge.settings.timer);
    tiers.push(TIER_INDEX[rev.tier]);
    score += rev.points;
  }
  reader.close();
  const lapMs = lapTime(score, rounds.length, challenge.track);
  const resultCode = encodeResult({ challenge: challenge.code, name, tiers });
  const share = shareText({ challenge, track: challenge.track, lapMs, tiers, url: `${SITE}#r=${resultCode}` });
  const lap = formatLap(lapMs);
  if (json) emit({ type: 'result', score, lapMs, lap, tiers, resultCode, share });
  else console.log(`\n${bold('Finished!')} ${score} pts · lap ${bold(lap)}\n\n${share}`);
  return 0;
}

main().then((c) => process.exit(c), (e) => {
  if (json) emit({ type: 'error', kind: 'fatal', message: String(e?.message ?? e) });
  else console.error(e);
  process.exit(1);
});

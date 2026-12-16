import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  challengeFor, planRounds, resolveChallenge, resolveSlots, resolveCandidate, RedFlagError,
  lapTime, formatLap, shareText, encodeChallenge, TRACKS, GROUPS, TIERS, RECIPES, judge,
} from '../src/engine/index.mjs';
import { recentDailyRecipes, firstSentence, factOk } from '../src/engine/challenge.mjs';
import { assignTiers } from '../src/engine/rarity.mjs';

// ---------- fakes ----------
const DIFFS = ['easy', 'mid', 'deep'];

function answers(n, prefix = 'Ans') {
  return Array.from({ length: n }, (_, i) => ({ answer: `${prefix} Number${i}`, wiki: `${prefix} ${i}` }));
}

function mkRecipe(id, group, difficulty, resolve = async () => answers(12, id), extra = {}) {
  return {
    id, group, series: 'Test', difficulty,
    params: (rng) => ({ k: rng.int(1000) }),
    prompt: (p) => `Name a thing for ${id} #${p.k}`,
    resolve,
    ...extra,
  };
}

// Two recipes per group × difficulty.
const FULL = GROUPS.flatMap((g) => DIFFS.flatMap((d) => [mkRecipe(`${g}-${d}-a`, g, d), mkRecipe(`${g}-${d}-b`, g, d)]));

function fakeSrc({ views, failPageviews = false, failSummaries = false } = {}) {
  const calls = { pageviews: [], summaries: [] };
  return {
    calls,
    wiki: {
      async pageviews(titles) {
        calls.pageviews.push([...titles]);
        if (failPageviews) throw new Error('pageviews down');
        return new Map([...titles].map((t) => [t, views ? views(t) : 1000 - Number(/(\d+)$/.exec(t)?.[1] ?? 0)]));
      },
      async summaries(titles) {
        calls.summaries.push([...titles]);
        if (failSummaries) throw new Error('summaries down');
        return new Map([...titles].map((t) => [t, `${t} is a racing driver from the old days. It is great.`]));
      },
    },
  };
}

const custom = (over) => challengeFor({ code: encodeChallenge({ kind: 'custom', seed: 12345, groups: ['open-wheel'], mix: [3, 0, 0], rounds: 3, timer: 25, ...over }) });
const shape = (plan) => plan.map((s) => ({ slot: s.slot, d: s.difficulty, g: s.group, c: s.candidates.map((c) => `${c.recipe.id}|${c.prompt}`) }));

// ---------- challengeFor ----------
test('challengeFor date gives daily code, seed and a track', () => {
  const ch = challengeFor({ date: '2026-12-11' });
  assert.equal(ch.code, 'd.2026-12-11');
  assert.equal(ch.settings.kind, 'daily');
  assert.equal(ch.seed, ch.settings.seed);
  assert.ok(TRACKS.includes(ch.track));
  assert.deepEqual(challengeFor({ date: '2026-12-11' }), ch);
});

test('challengeFor defaults to the current UTC date', () => {
  const today = new Date().toISOString().slice(0, 10);
  assert.equal(challengeFor().code, `d.${today}`);
  assert.equal(challengeFor({}).code, `d.${today}`);
});

test('challengeFor accepts codes and URLs, rejects junk', () => {
  const code = encodeChallenge({ kind: 'custom', seed: 99, groups: ['rally', 'endurance'], mix: [1, 1, 1], rounds: 3, timer: 15 });
  assert.equal(challengeFor({ code }).code, code);
  assert.equal(challengeFor({ code: `https://x.io/#c=${code}` }).code, code);
  assert.equal(challengeFor({ code: 'https://x.io/#d=2026-12-11' }).code, 'd.2026-12-11');
  assert.equal(challengeFor({ code: 'nope' }), null);
  assert.equal(challengeFor({ code: 'd.2026-12-11~TmhhdA~0123456' }), null);
  assert.equal(challengeFor({ date: '2026-02-30' }), null);
});

// ---------- planRounds ----------
test('same date gives identical plans; different dates differ', () => {
  const a = planRounds(challengeFor({ date: '2026-12-11' }), FULL);
  const b = planRounds(challengeFor({ date: '2026-12-11' }), FULL);
  const c = planRounds(challengeFor({ date: '2026-12-12' }), FULL);
  assert.deepEqual(shape(a), shape(b));
  assert.notDeepEqual(shape(a), shape(c));
});

test('plan order does not depend on registry order', () => {
  const ch = challengeFor({ date: '2026-12-11' });
  assert.deepEqual(shape(planRounds(ch, FULL)), shape(planRounds(ch, [...FULL].reverse())));
});

test('slots are ordered easy→deep with distinct groups and matching first candidates', () => {
  const plan = planRounds(challengeFor({ date: '2026-12-11' }), FULL, { historyDays: 0 });
  assert.equal(plan.length, 7);
  assert.deepEqual(plan.map((s) => s.difficulty), ['easy', 'easy', 'mid', 'mid', 'mid', 'deep', 'deep']);
  assert.deepEqual(plan.map((s) => s.slot), [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(new Set(plan.map((s) => s.group)).size, 7);
  for (const s of plan) {
    const first = s.candidates[0].recipe;
    assert.equal(first.group, s.group);
    assert.equal(first.difficulty, s.difficulty);
    assert.equal(s.candidates[1].recipe.group, s.group);
    assert.equal(s.candidates[1].recipe.difficulty, s.difficulty);
  }
});

test('candidate order: same group+difficulty, other groups same difficulty, then same group other difficulty', () => {
  const plan = planRounds(challengeFor({ date: '2026-12-11' }), FULL, { historyDays: 0 });
  for (const s of plan) {
    const c = s.candidates.map((x) => x.recipe);
    const ids = c.map((r) => r.id);
    assert.equal(new Set(ids).size, ids.length, 'no duplicate ids');
    assert.ok(c.slice(0, 2).every((r) => r.group === s.group && r.difficulty === s.difficulty));
    assert.ok(c.slice(2, 16).every((r) => r.group !== s.group && r.difficulty === s.difficulty));
    assert.ok(c.slice(16).every((r) => r.group === s.group && r.difficulty !== s.difficulty));
    assert.equal(c.length, 6 + 7 * 2);
  }
});

test('a custom mix is honoured: right difficulty from another group beats the wrong one from the slot group', () => {
  // Every group lacks deep recipes except one: deep slots must still get deep recipes.
  const reg = [
    ...GROUPS.flatMap((g) => [mkRecipe(`${g}-easy`, g, 'easy'), mkRecipe(`${g}-mid`, g, 'mid')]),
    ...['x', 'y', 'z', 'w'].map((k) => mkRecipe(`rally-deep-${k}`, 'rally', 'deep')),
  ];
  for (const seed of [1, 2, 3, 12345]) {
    const ch = challengeFor({ code: encodeChallenge({ kind: 'custom', seed, groups: [...GROUPS], mix: [1, 2, 4], rounds: 7, timer: 25 }) });
    const plan = planRounds(ch, reg);
    const used = new Set();
    const picks = plan.map((s) => {
      const r = s.candidates.map((c) => c.recipe).find((x) => !used.has(x.id));
      used.add(r.id);
      return r.difficulty;
    });
    assert.deepEqual(picks, ['easy', 'mid', 'mid', 'deep', 'deep', 'deep', 'deep']);
  }
});

test('substitution keeps the difficulty: a failing slot-group recipe falls to another group at the same difficulty', async () => {
  const reg = [
    mkRecipe('ow-deep', 'open-wheel', 'deep', async () => answers(2)),
    ...['open-wheel', 'rally', 'endurance'].map((g) => mkRecipe(`${g}-easy`, g, 'easy')),
    mkRecipe('rally-deep', 'rally', 'deep'),
    mkRecipe('endurance-deep', 'endurance', 'deep'),
  ];
  let checked = 0;
  for (let seed = 1; seed < 20; seed++) {
    const ch = challengeFor({ code: encodeChallenge({ kind: 'custom', seed, groups: ['open-wheel', 'rally', 'endurance'], mix: [1, 0, 2], rounds: 3, timer: 25 }) });
    const plan = planRounds(ch, reg);
    if (plan[0].group === 'open-wheel') continue; // want open-wheel on a deep slot
    checked++;
    const res = await resolveSlots(ch, { src: fakeSrc(), registry: reg });
    assert.deepEqual(res.map((r) => r.ok && r.round.difficulty), ['easy', 'deep', 'deep']);
  }
  assert.ok(checked > 0);
});

// ---------- daily repetition ----------
const firstPicks = (plan) => {
  const used = [];
  for (const s of plan) {
    const c = s.candidates.find((x) => !used.includes(x.recipe.id));
    if (c) used.push(c.recipe.id);
  }
  return used;
};
const dayAfter = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

test('dailies avoid the recipes of the previous days, deterministically', () => {
  // 8 groups x 3 difficulties x 4 recipes: enough room to never repeat within 5 days.
  const reg = GROUPS.flatMap((g) => DIFFS.flatMap((d) => ['a', 'b', 'c', 'd'].map((k) => mkRecipe(`${g}-${d}-${k}`, g, d))));
  const days = Array.from({ length: 70 }, (_, i) => dayAfter('2027-01-01', i));
  const picks = days.map((d) => firstPicks(planRounds(challengeFor({ date: d }), reg)));
  let clashes = 0;
  for (let i = 1; i < picks.length; i++) clashes += picks[i].filter((id) => picks[i - 1].includes(id)).length;
  assert.ok(clashes <= 2, `consecutive-day repeats: ${clashes}`); // only possible at a 56-day block start
  // Same answer whatever the cache or registry order.
  const d = days[40];
  assert.deepEqual(firstPicks(planRounds(challengeFor({ date: d }), [...reg].reverse())), picks[40]);
  assert.deepEqual([...recentDailyRecipes(d, [...reg])].sort(), [...recentDailyRecipes(d, reg)].sort());
  const recent = recentDailyRecipes(d, reg);
  assert.deepEqual([...recent].sort(), [...new Set(picks.slice(35, 40).flat())].sort());
});

test('custom laps ignore daily history', () => {
  const ch = custom({ groups: [...GROUPS], mix: [2, 3, 2], rounds: 7 });
  assert.deepEqual(shape(planRounds(ch, FULL)), shape(planRounds(ch, FULL, { historyDays: 0 })));
});

test('real registry: a year of dailies spreads recipe use and avoids back-to-back repeats', () => {
  const uses = new Map(RECIPES.map((r) => [r.id, 0]));
  let prev = [];
  let backToBack = 0;
  for (let i = 0; i < 365; i++) {
    const p = firstPicks(planRounds(challengeFor({ date: dayAfter('2026-01-01', i) })));
    for (const id of p) uses.set(id, uses.get(id) + 1);
    backToBack += p.filter((id) => prev.includes(id)).length;
    prev = p;
  }
  const v = [...uses.values()];
  // Generous bounds, so recipe edits do not break this. Before the fix over 2026: 12-51
  // uses (mean 28) and 223 back-to-back repeats; after: 15-39 and 1.
  const mean = (365 * 7) / v.length;
  assert.ok(Math.max(...v) <= 2 * mean, `max uses ${Math.max(...v)} vs mean ${mean.toFixed(1)}`);
  assert.ok(Math.min(...v) >= 0.25 * mean, `min uses ${Math.min(...v)} vs mean ${mean.toFixed(1)}`);
  assert.ok(backToBack <= 30, `back-to-back repeats: ${backToBack}`);
});

test('groups are reused only when rounds exceed groups', () => {
  const ch = custom({ groups: ['open-wheel', 'rally'], mix: [2, 2, 1], rounds: 5 });
  const gs = planRounds(ch, FULL).map((s) => s.group);
  assert.equal(new Set(gs.slice(0, 2)).size, 2);
  assert.ok(gs.every((g) => g === 'open-wheel' || g === 'rally'));
});

test('params use rng seeded by (seed, slot, recipe id)', () => {
  const seen = [];
  const r = mkRecipe('spy', 'open-wheel', 'easy', undefined, { params: (rng) => { seen.push(rng.next()); return { k: 1 }; } });
  const ch = custom({});
  planRounds(ch, [r]);
  planRounds(ch, [r]);
  assert.equal(seen.length, 6);
  assert.deepEqual(seen.slice(0, 3), seen.slice(3));
  assert.equal(new Set(seen.slice(0, 3)).size, 3);
});

test('a recipe whose params/prompt throws is dropped from candidates', () => {
  const bad = mkRecipe('bad', 'open-wheel', 'easy', undefined, { prompt: () => { throw new Error('x'); } });
  const plan = planRounds(custom({}), [bad, mkRecipe('ok', 'open-wheel', 'easy')]);
  assert.deepEqual(plan[0].candidates.map((c) => c.recipe.id), ['ok']);
});

// ---------- resolveChallenge ----------
test('resolves every slot into a Round', async () => {
  const ch = challengeFor({ date: '2026-12-11' });
  assert.ok(Array.isArray(RECIPES) && RECIPES.length >= 1);
  const rounds2 = await resolveChallenge(ch, { src: fakeSrc(), registry: FULL });
  const plan2 = planRounds(ch, FULL);
  rounds2.forEach((r, i) => {
    assert.equal(r.index, i);
    assert.equal(r.recipeId, plan2[i].candidates[0].recipe.id);
    assert.equal(r.prompt, plan2[i].candidates[0].prompt);
    assert.equal(r.group, plan2[i].group);
    assert.equal(r.difficulty, plan2[i].difficulty);
    assert.equal(r.series, 'Test');
    assert.equal(r.answers.length, 12);
  });
});

test('if a recipe throws or returns 3 answers, the next candidate is used', async () => {
  const reg = [
    mkRecipe('ow-a', 'open-wheel', 'easy', async () => { throw new Error('boom'); }),
    mkRecipe('ow-b', 'open-wheel', 'easy', async () => answers(3)),
    mkRecipe('ow-c', 'open-wheel', 'easy'),
    mkRecipe('ow-d', 'open-wheel', 'easy'),
    mkRecipe('ow-e', 'open-wheel', 'easy'),
  ];
  const ch = custom({ mix: [3, 0, 0] });
  const rounds = await resolveChallenge(ch, { src: fakeSrc(), registry: reg });
  const ids = rounds.map((r) => r.recipeId);
  assert.equal(new Set(ids).size, 3);
  assert.ok(ids.every((id) => ['ow-c', 'ow-d', 'ow-e'].includes(id)));
});

test('a recipe that times out falls through to the next candidate', async () => {
  const reg = [
    mkRecipe('slow', 'open-wheel', 'easy', () => new Promise(() => {})),
    mkRecipe('fine', 'open-wheel', 'easy'),
  ];
  const ch = custom({ mix: [1, 1, 1], rounds: 3 });
  const res = await resolveSlots(ch, { src: fakeSrc(), registry: reg, timeoutMs: 30 });
  assert.equal(res[0].round.recipeId, 'fine');
});

test('more than 600 answers is invalid; minAnswers lowers the floor', async () => {
  const src = fakeSrc();
  const big = mkRecipe('big', 'open-wheel', 'easy', async () => answers(601));
  await assert.rejects(resolveCandidate({ recipe: big, params: {}, prompt: 'x' }, src));
  const ok600 = mkRecipe('ok600', 'open-wheel', 'easy', async () => answers(600));
  assert.equal((await resolveCandidate({ recipe: ok600, params: {}, prompt: 'x' }, src)).answers.length, 600);
  const few = mkRecipe('few', 'open-wheel', 'easy', async () => answers(5), { minAnswers: 5 });
  assert.equal((await resolveCandidate({ recipe: few, params: {}, prompt: 'x' }, src)).answers.length, 5);
  const seven = mkRecipe('seven', 'open-wheel', 'easy', async () => answers(7));
  await assert.rejects(resolveCandidate({ recipe: seven, params: {}, prompt: 'x' }, src));
});

test('all candidates failing → RedFlagError with slot', async () => {
  const reg = [mkRecipe('ow-a', 'open-wheel', 'easy', async () => answers(2))];
  const ch = custom({ mix: [3, 0, 0] });
  await assert.rejects(resolveChallenge(ch, { src: fakeSrc(), registry: reg }), (e) => {
    assert.ok(e instanceof RedFlagError);
    assert.equal(e.slot, 0);
    return true;
  });
});

test('no candidates at all → RedFlagError', async () => {
  await assert.rejects(resolveChallenge(custom({}), { src: fakeSrc(), registry: [] }), RedFlagError);
});

test('at most 6 candidates are tried per slot', async () => {
  let tried = 0;
  const reg = Array.from({ length: 10 }, (_, i) => mkRecipe(`r${i}`, 'open-wheel', 'easy', async () => { tried++; return answers(1); }));
  const ch = custom({ mix: [3, 0, 0] });
  const res = await resolveSlots(ch, { src: fakeSrc(), registry: reg });
  assert.equal(tried, 18);
  assert.ok(res.every((s) => !s.ok && s.error instanceof RedFlagError));
  assert.deepEqual(res.map((s) => s.error.slot), [0, 1, 2]);
});

test('a recipe is used by at most one slot; the lower slot wins, deterministically', async () => {
  // Higher slots finish first: the result must not depend on timing.
  const delay = (ms) => new Promise((r) => setTimeout(r, ms));
  const reg = ['x', 'y'].map((id) => mkRecipe(id, 'open-wheel', 'easy', async (p) => { await delay(p.k % 7); return answers(10, id); }));
  const ch = custom({ mix: [3, 0, 0] });
  const runs = [];
  for (let i = 0; i < 3; i++) runs.push(await resolveSlots(ch, { src: fakeSrc(), registry: reg }));
  const sig = runs.map((r) => r.map((s) => (s.ok ? s.round.recipeId : 'RED')).join(','));
  assert.equal(new Set(sig).size, 1);
  const parts = sig[0].split(',');
  assert.equal(parts[2], 'RED');
  assert.deepEqual(new Set(parts.slice(0, 2)), new Set(['x', 'y']));
  await assert.rejects(resolveChallenge(ch, { src: fakeSrc(), registry: reg }), (e) => e.slot === 2);
});

test('lower slot gets its first choice even if a higher slot resolved it first', async () => {
  const delay = (ms) => new Promise((r) => setTimeout(r, ms));
  const ch = custom({ mix: [2, 0, 1] });
  const base = ['a', 'b'].map((id) => mkRecipe(id, 'open-wheel', 'easy'));
  const plan = planRounds(ch, base);
  const slowId = plan[0].candidates[0].recipe.id;
  let first = true;
  const reg = base.map((r) => ({ ...r, resolve: async () => {
    if (r.id === slowId && first) { first = false; await delay(40); }
    return answers(10, r.id);
  } }));
  const res = await resolveSlots(ch, { src: fakeSrc(), registry: reg });
  const ids = res.map((s) => (s.ok ? s.round.recipeId : 'RED'));
  const used = new Set();
  const expected = plan.map((s) => {
    const id = s.candidates.map((c) => c.recipe.id).find((x) => !used.has(x));
    if (id) used.add(id);
    return id ?? 'RED';
  });
  assert.equal(ids[0], slowId);
  assert.deepEqual(ids, expected);
});

test('onProgress reports each finished slot', async () => {
  const seen = [];
  await resolveChallenge(challengeFor({ date: '2026-12-11' }), { src: fakeSrc(), registry: FULL, onProgress: (p) => seen.push(p) });
  assert.equal(seen.length, 7);
  assert.deepEqual(seen.map((p) => p.done).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7]);
  assert.ok(seen.every((p) => p.total === 7 && typeof p.slot === 'number'));
});

// ---------- pipeline ----------
const one = (raw, extra) => ({ recipe: mkRecipe('p', 'open-wheel', 'easy', async () => raw, extra), params: {}, prompt: 'Name x' });

test('pipeline: dedupe by normalized answer, merge aliases, auto aliases', async () => {
  const raw = [
    { answer: 'Kimi Räikkönen', aliases: ['Iceman'], wiki: 'Kimi Räikkönen' },
    { answer: 'kimi raikkonen', aliases: ['Kimi'] },
    ...answers(9),
  ];
  const out = await resolveCandidate(one(raw), fakeSrc());
  assert.equal(out.answers.length, 10);
  const k = out.answers[0];
  assert.equal(k.answer, 'Kimi Räikkönen');
  assert.ok(k.aliases.includes('Iceman'));
  assert.ok(k.aliases.includes('Kimi'));
  assert.ok(k.aliases.includes('Räikkönen'));
  assert.equal(new Set(k.aliases).size, k.aliases.length);
  assert.equal(judge({ answers: out.answers }, 'raikkonen').answer.answer, 'Kimi Räikkönen');
});

test('pipeline: pageviews fill popularity, recipe popularity kept, tiers and gem assigned', async () => {
  const raw = answers(10).map((a, i) => (i === 0 ? { ...a, popularity: 5 } : a));
  const src = fakeSrc();
  const out = await resolveCandidate(one(raw), src);
  assert.equal(src.calls.pageviews.length, 1);
  assert.ok(!src.calls.pageviews[0].includes('Ans 0'));
  assert.equal(out.answers[0].popularity, 5);
  assert.equal(out.answers[0].tier, 'eleven');
  assert.equal(out.answers[1].popularity, 999);
  assert.equal(out.answers[1].tier, 'yellow');
  assert.ok(out.answers.every((a) => TIERS.some((t) => t.id === a.tier) && typeof a.points === 'number'));
  assert.deepEqual(out.gem, { answer: 'Ans Number0', fact: 'Ans 0 is a racing driver from the old days.' });
  // One summaries call for the gem and its two fallbacks (next-lowest answers).
  assert.equal(src.calls.summaries.length, 1);
  assert.equal(src.calls.summaries[0][0], 'Ans 0');
  assert.equal(src.calls.summaries[0].length, 3);
});

test('pipeline: answers without wiki or popularity stay unranked (purple)', async () => {
  const raw = [...answers(9), { answer: 'Nobody Known' }];
  const out = await resolveCandidate(one(raw), fakeSrc());
  const n = out.answers.find((a) => a.answer === 'Nobody Known');
  assert.equal(n.popularity, undefined);
  assert.equal(n.tier, 'purple');
});

test('pipeline: pageviews failure falls back to sitelinks, else unranked', async () => {
  const raw = answers(10).map((a, i) => (i < 9 ? { ...a, sitelinks: 50 - i } : a));
  const out = await resolveCandidate(one(raw), fakeSrc({ failPageviews: true }));
  assert.equal(out.answers[0].popularity, 50);
  assert.equal(out.answers[8].popularity, 42);
  assert.equal(out.answers[8].tier, 'eleven');
  assert.equal(out.answers[9].popularity, undefined);
  assert.equal(out.answers[9].tier, 'purple');
});

test('pipeline: pageviews failure and too few sitelinks fails the candidate', async () => {
  const raw = answers(10).map((a, i) => (i < 5 ? { ...a, sitelinks: 50 - i } : a));
  await assert.rejects(resolveCandidate(one(raw), fakeSrc({ failPageviews: true })), /rank/);
});

test('pipeline: partial pageviews (<80%) fall back to sitelinks for every answer', async () => {
  const raw = answers(10).map((a, i) => ({ ...a, sitelinks: 100 - i }));
  // only half the titles come back with data (absent from the map)
  const src = fakeSrc({ views: (t) => (Number(/(\d+)$/.exec(t)[1]) % 2 ? undefined : 5000) });
  const out = await resolveCandidate(one(raw), src);
  assert.deepEqual(out.answers.map((a) => a.popularity), raw.map((a) => a.sitelinks));
  assert.equal(out.gem.answer, 'Ans Number9');
});

test('pipeline: partial pageviews and no sitelinks fails the candidate (never all purple)', async () => {
  const src = fakeSrc({ views: (t) => (Number(/(\d+)$/.exec(t)[1]) < 5 ? 100 + Number(/(\d+)$/.exec(t)[1]) : undefined) });
  await assert.rejects(resolveCandidate(one(answers(10)), src), /rank/);
});

test('pipeline: >=80% pageviews keep pageviews; the rest stay unranked', async () => {
  const raw = answers(10).map((a, i) => ({ ...a, sitelinks: 100 - i }));
  const src = fakeSrc({ views: (t) => (t === 'Ans 3' ? undefined : 5000 - Number(/(\d+)$/.exec(t)[1])) });
  const out = await resolveCandidate(one(raw), src);
  assert.equal(out.answers[0].popularity, 5000);
  assert.equal(out.answers[3].popularity, undefined);
  assert.equal(out.answers[3].tier, 'purple');
});

test('pipeline: answers with no wiki page are left out of the coverage gate (textFallback recipes)', async () => {
  const raw = [...answers(7), { answer: 'Team Alpha' }, { answer: 'Team Bravo' }, { answer: 'Team Charlie' }];
  const out = await resolveCandidate(one(raw), fakeSrc());
  for (const n of ['Team Alpha', 'Team Bravo', 'Team Charlie']) assert.equal(out.answers.find((a) => a.answer === n).tier, 'purple');
  assert.equal(out.gem.answer, 'Ans Number6');
});

test('pipeline: the abort signal reaches pageviews', async () => {
  const src = fakeSrc();
  let got;
  const inner = src.wiki.pageviews;
  src.wiki.pageviews = async (titles, opts) => { got = opts?.signal; return inner(titles); };
  const ctl = new AbortController();
  await resolveCandidate(one(answers(10)), src, { signal: ctl.signal });
  assert.equal(got, ctl.signal);
});

test('pipeline: summary failure omits the fact but keeps the gem', async () => {
  const out = await resolveCandidate(one(answers(10)), fakeSrc({ failSummaries: true }));
  assert.equal(out.gem.answer, 'Ans Number9');
  assert.equal('fact' in out.gem, false);
});

test('pipeline: empty summary omits the fact', async () => {
  const src = fakeSrc();
  src.wiki.summaries = async (t) => new Map(t.map((x) => [x, '']));
  const out = await resolveCandidate(one(answers(10)), src);
  assert.deepEqual(out.gem, { answer: 'Ans Number9' });
});

test('pipeline: non-array resolve result is a failure', async () => {
  await assert.rejects(resolveCandidate(one(null), fakeSrc()));
});

// ---------- lap & share ----------
test('lapTime', () => {
  assert.equal(lapTime(700, 7, { refMs: 88000 }), 88000);
  assert.equal(lapTime(0, 7, { refMs: 88000 }), 110000);
  assert.equal(lapTime(350, 7, { refMs: 88000 }), 99000);
});

test('formatLap', () => {
  assert.equal(formatLap(91204), '1:31.204');
  assert.equal(formatLap(88000), '1:28.000');
  assert.equal(formatLap(390000), '6:30.000');
  assert.equal(formatLap(5007), '0:05.007');
});

test('shareText matches the spec layout', () => {
  const ch = challengeFor({ date: '2026-12-11' });
  const suzuka = TRACKS.find((t) => t.id === 'suzuka');
  const tiers = ['purple', 'green', 'yellow', 'barriers', 'green', 'oversteer', 'eleven'];
  const url = 'https://example.org/#r=abc';
  assert.equal(
    shareText({ challenge: ch, track: suzuka, lapMs: 91204, tiers, url }),
    'ElevenTenths 2026-12-11 · Suzuka 1:31.204\n🟪🟩🟨💥🟩🌀✨\nhttps://example.org/#r=abc',
  );
  assert.equal(
    shareText({ challenge: ch, track: suzuka, lapMs: 91204, tiers: [5, 3, 1, 0, 3, 2, 6] }),
    'ElevenTenths 2026-12-11 · Suzuka 1:31.204\n🟪🟩🟨💥🟩🌀✨',
  );
  const c = custom({});
  assert.match(shareText({ challenge: c, track: suzuka, lapMs: 91204, tiers: [0, 1, 2] }), /^ElevenTenths Challenge · Suzuka 1:31\.204\n💥🟨🌀$/);
  assert.match(shareText({ challenge: ch, lapMs: 91204, tiers: [0] }), new RegExp(`· ${ch.track.name} 1:31\\.204`));
});

test('pipeline: gem fact drops pronunciation guides but keeps dates', async () => {
  const src = fakeSrc();
  src.wiki.summaries = async (t) => new Map(t.map((x) => [x, 'Jochen Richard Mass (German pronunciation: [ˈjɔxn̩ maːs]; 30 September 1946 – 4 May 2025) was a German racing driver. More text.']));
  const out = await resolveCandidate(one(answers(10)), src);
  assert.equal(out.gem.fact, 'Jochen Richard Mass (30 September 1946 – 4 May 2025) was a German racing driver.');
  src.wiki.summaries = async (t) => new Map(t.map((x) => [x, 'Carlos Pace (Brazilian Portuguese pronunciation: [ʒoˈzɛ]) was a Brazilian Formula One driver from São Paulo.']));
  assert.equal((await resolveCandidate(one(answers(10)), src)).gem.fact, 'Carlos Pace was a Brazilian Formula One driver from São Paulo.');
});

// ---------- hardening ----------
test('challengeFor(null/undefined) returns null', () => {
  assert.equal(challengeFor(null), null);
  assert.equal(challengeFor(undefined), null);
  assert.ok(challengeFor({ date: '2026-12-11' }));
  assert.ok(challengeFor());
});

test('IPA filter is case-sensitive: "participant" text survives', async () => {
  const src = fakeSrc();
  src.wiki.summaries = async (t) => new Map(t.map((x) => [x, 'Al Smith (participant; IPA: [x]; 1950 – 2000) was an American racing driver.']));
  const out = await resolveCandidate(one(answers(10)), src);
  assert.equal(out.gem.fact, 'Al Smith (participant; 1950 – 2000) was an American racing driver.');
});

test('firstSentence does not split after initials or common abbreviations', () => {
  const fact = firstSentence;
  assert.equal(fact('He won the U.S. Grand Prix. More.'), 'He won the U.S. Grand Prix.');
  assert.equal(fact('J. Smith was a driver. More.'), 'J. Smith was a driver.');
  assert.equal(fact('Dan Gurney Jr. Racing was a team. More.'), 'Dan Gurney Jr. Racing was a team.');
  assert.equal(fact('He raced at Mt. Fuji vs. Suzuka in No. 5 car. Next.'), 'He raced at Mt. Fuji vs. Suzuka in No. 5 car.');
  assert.equal(fact('Plain one. Two.'), 'Plain one.');
});

test('dedupe fills wiki, popularity and sitelinks from later duplicates', async () => {
  const src = fakeSrc();
  const raw = [
    { answer: 'Lewis Hamilton' },
    { answer: 'lewis  hamilton', wiki: 'Lewis_Hamilton', popularity: 5000, sitelinks: 99 },
    ...answers(10),
  ];
  const out = await resolveCandidate(one(raw), src);
  const h = out.answers.find((a) => a.answer === 'Lewis Hamilton');
  assert.equal(h.wiki, 'Lewis_Hamilton');
  assert.equal(h.popularity, 5000);
  assert.equal(h.sitelinks, 99);
});

test('a timed-out candidate leaves no dangling work that touches the sources later', async () => {
  const src = fakeSrc();
  const reg = [
    mkRecipe('slow', 'open-wheel', 'easy', () => new Promise((r) => setTimeout(() => r(answers(12, 'Slow')), 60))),
    mkRecipe('fine', 'open-wheel', 'easy'),
  ];
  const ch = custom({ mix: [1, 1, 1], rounds: 3 });
  const res = await resolveSlots(ch, { src, registry: reg, timeoutMs: 20 });
  assert.equal(res[0].round.recipeId, 'fine');
  await new Promise((r) => setTimeout(r, 120));
  assert.ok(!src.calls.pageviews.some((b) => b.some((t) => t.startsWith('Slow'))));
  assert.ok(!src.calls.summaries.some((b) => b.some((t) => t.startsWith('Slow'))));
});

test('a timed-out recipe cannot keep issuing sequential source calls', async () => {
  const src = fakeSrc();
  let issued = 0;
  const slow = mkRecipe('slow', 'open-wheel', 'easy', async (params, s) => {
    for (let i = 0; i < 30; i++) {
      issued += 1;
      await s.wiki.summaries([`Slow ${i}`]);
      await new Promise((r) => setTimeout(r, 5));
    }
    return answers(12, 'Slow');
  });
  const reg = [slow, mkRecipe('fine', 'open-wheel', 'easy')];
  const res = await resolveSlots(custom({ mix: [1, 1, 1], rounds: 3 }), { src, registry: reg, timeoutMs: 25 });
  assert.equal(res[0].round.recipeId, 'fine');
  await new Promise((r) => setTimeout(r, 20));
  const atTimeout = issued;
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(issued, atTimeout);
  assert.ok(issued < 30);
});

test('ambiguous auto aliases are dropped; recipe aliases stay', async () => {
  const src = fakeSrc();
  const raw = [
    { answer: 'Need for Speed: Carbon', aliases: ['NFS'], popularity: 51 },
    { answer: 'Need for Speed: Rivals', aliases: ['NFS'], popularity: 51 },
    { answer: 'Need for Speed: Heat', popularity: 52 },
    { answer: 'Need for Speed: Payback', popularity: 53 },
    ...answers(8),
  ];
  const out = await resolveCandidate(one(raw), src);
  const a = (n) => out.answers.find((x) => x.answer === n);
  assert.ok(a('Need for Speed: Carbon').aliases.includes('NFS'));
  assert.ok(a('Need for Speed: Carbon').aliases.includes('Carbon'));
  const raw2 = [{ answer: 'Max Verstappen', popularity: 61 }, { answer: 'Jos Verstappen', popularity: 62 }, ...answers(8)];
  const o2 = await resolveCandidate(one(raw2), src);
  // single-token surnames stay shared; judge picks the most popular
  assert.ok(o2.answers.find((x) => x.answer === 'Max Verstappen').aliases.includes('Verstappen'));
  assert.ok(o2.answers.find((x) => x.answer === 'Jos Verstappen').aliases.includes('Verstappen'));
  const ver = o2.answers.map((x) => ({ ...x, popularity: x.answer === 'Max Verstappen' ? 9e9 : (x.popularity ?? 0) }));
  assert.equal(judge({ answers: ver }, 'Verstappen').answer.answer, 'Max Verstappen');
  const o3 = await resolveCandidate(one([{ answer: 'Max Verstappen', aliases: ['Verstappen'], popularity: 61 }, { answer: 'Jos Verstappen', popularity: 62 }, ...answers(8)]), src);
  assert.ok(o3.answers.find((x) => x.answer === 'Max Verstappen').aliases.includes('Verstappen'));
});

test('firstSentence trade-off: a sentence ending in a single capital is not split there', () => {
  assert.equal(firstSentence('It was Plan B. Then it ended. Done.'), 'It was Plan B. Then it ended.');
});

test('shared MULTI-word auto aliases are dropped, symmetric with recipe aliases', async () => {
  const src = fakeSrc();
  const out = await resolveCandidate(one([
    { answer: 'Need for Speed: Heat', popularity: 52 }, { answer: 'Need for Speed: Payback', popularity: 53 },
    { answer: 'Gran Turismo 3: A-Spec', aliases: ['Gran Turismo 3'], popularity: 54 }, { answer: 'Gran Turismo 3: Other', popularity: 55 },
    ...answers(8),
  ]), src);
  const al = (n) => out.answers.find((x) => x.answer === n).aliases;
  assert.ok(!al('Need for Speed: Heat').includes('Need for Speed'));
  assert.ok(al('Need for Speed: Heat').includes('Heat'));
  // recipe-supplied alias is kept; the other answer's identical auto alias is dropped
  assert.ok(al('Gran Turismo 3: A-Spec').includes('Gran Turismo 3'));
  assert.ok(!al('Gran Turismo 3: Other').includes('Gran Turismo 3'));
});

test('shared surname goes to the more popular answer (Schumacher, Hill)', async () => {
  const src = fakeSrc({ views: (t) => (t === 'Michael Schumacher' ? 900000 : t === 'Ralf Schumacher' ? 90000 : t === 'Damon Hill' ? 500000 : t === 'Graham Hill' ? 300000 : 100 + t.length) });
  const out = await resolveCandidate(one([
    { answer: 'Michael Schumacher', wiki: 'Michael Schumacher' }, { answer: 'Ralf Schumacher', wiki: 'Ralf Schumacher' },
    { answer: 'Damon Hill', wiki: 'Damon Hill' }, { answer: 'Graham Hill', wiki: 'Graham Hill' },
    ...answers(8),
  ]), src);
  assert.equal(judge({ answers: out.answers }, 'Schumacher').answer.answer, 'Michael Schumacher');
  assert.equal(judge({ answers: out.answers }, 'Hill').answer.answer, 'Damon Hill');
});

test('recipe surnameAliases:false drops the last-token auto alias only', async () => {
  const mk = (extra) => mkRecipe('sn', 'open-wheel', 'easy', async () => [
    ...answers(10, 'Pad'),
    { answer: 'Max Verstappen', wiki: 'Max Verstappen' },
  ], extra);
  const on = await resolveCandidate({ recipe: mk({}), params: {}, prompt: 'x' }, fakeSrc());
  const off = await resolveCandidate({ recipe: mk({ surnameAliases: false }), params: {}, prompt: 'x' }, fakeSrc());
  const al = (r) => r.answers.find((a) => a.answer === 'Max Verstappen').aliases;
  assert.ok(al(on).includes('Verstappen'));
  assert.ok(!al(off).includes('Verstappen'));
});

// Name-shaped fillers, so the set reads as people.
const PEOPLE = ['Ayrton Senna', 'Alain Prost', 'Niki Lauda', 'James Hunt', 'Jim Clark', 'Graham Hill', 'Jackie Stewart', 'Mika Hakkinen']
  .map((answer) => ({ answer, wiki: answer }));

test('"X Sr" / "X Snr" reach a plain "X", also when the round has "X Jr"; Jr still goes to Jr', async () => {
  const src = fakeSrc();
  const out = await resolveCandidate(one([{ answer: 'Dale Earnhardt', wiki: 'Dale Earnhardt' }, { answer: 'Nelson Piquet', wiki: 'Nelson Piquet' },
    { answer: 'Nelson Piquet Jr.', wiki: 'Nelson Piquet Jr.' }, ...PEOPLE]), src);
  const r = { answers: out.answers };
  assert.equal(judge(r, 'Dale Earnhardt Sr').answer.answer, 'Dale Earnhardt');
  assert.equal(judge(r, 'Dale Earnhardt Snr.').answer.answer, 'Dale Earnhardt');
  assert.equal(judge(r, 'Dale Earnhardt Jr').ok, false);
  assert.equal(judge(r, 'Nelson Piquet Sr').answer.answer, 'Nelson Piquet');
  assert.equal(judge(r, 'Nelson Piquet Snr').answer.answer, 'Nelson Piquet');
  assert.equal(judge(r, 'Nelson Piquet Jr').answer.answer, 'Nelson Piquet Jr.');
  assert.equal(judge(r, 'Nelson Piquet Jnr').answer.answer, 'Nelson Piquet Jr.');
});

test('people-only aliases: not for sets of things, nor for surnameAliases:false; a recipe can force them', async () => {
  const things = [{ answer: 'Gran Turismo Sport', wiki: 'Gran Turismo Sport' }, { answer: 'Circuit de la Sarthe', wiki: 'Circuit de la Sarthe' },
    { answer: 'Juan Pablo Montoya', wiki: 'Juan Pablo Montoya' }, ...answers(8)];
  const aliasesOf = (out, name) => out.answers.find((a) => a.answer === name).aliases;
  let out = await resolveCandidate(one(things), fakeSrc());
  assert.ok(!aliasesOf(out, 'Gran Turismo Sport').includes('Gran Turismo Sport Sr'));
  assert.ok(!aliasesOf(out, 'Juan Pablo Montoya').includes('Pablo Montoya')); // not a people set
  out = await resolveCandidate(one([{ answer: 'Juan Pablo Montoya', wiki: 'JPM' }, ...PEOPLE]), fakeSrc());
  assert.ok(aliasesOf(out, 'Juan Pablo Montoya').includes('Pablo Montoya'));
  assert.ok(aliasesOf(out, 'Juan Pablo Montoya').includes('Juan Pablo Montoya Sr'));
  out = await resolveCandidate(one([{ answer: 'Juan Pablo Montoya', wiki: 'JPM' }, ...PEOPLE], { surnameAliases: false }), fakeSrc());
  assert.ok(!aliasesOf(out, 'Juan Pablo Montoya').includes('Pablo Montoya'));
  out = await resolveCandidate(one(things, { people: true }), fakeSrc());
  assert.ok(aliasesOf(out, 'Juan Pablo Montoya').includes('Pablo Montoya'));
  assert.ok(!aliasesOf(out, 'Gran Turismo Sport').includes('Gran Turismo Sport Sr')); // still needs a name shape
});

// ---------- gem fact quality ----------
const factSrc = (facts, { resolved = {}, disambiguation = [] } = {}) => {
  const src = fakeSrc();
  src.wiki.summaries = async (titles) => {
    src.calls.summaries.push([...titles]);
    const m = new Map([...titles].map((t) => [t, facts[t] ?? '']));
    m.resolved = new Map([...titles].map((t) => [t, resolved[t] ?? t]));
    m.disambiguation = new Set(disambiguation);
    return m;
  };
  return src;
};

test('factOk: a gem fact needs 8+ words and a motorsport word', () => {
  assert.equal(factOk('Hans Rauch was a German Luftwaffe general during the Second World War.'), false);
  assert.equal(factOk('Olson was a racing car constructor.'), false);
  assert.equal(factOk('Illius Augustus Timmis was a British engineer who designed railway springs.'), false);
  assert.equal(factOk('Hans Rauch may refer to several people in rallying and racing history:'), false);
  assert.equal(factOk('Hans Rauch is an Austrian rally driver who competed in the European championship.'), true);
  assert.equal(factOk('Gran Turismo 4 is a 2004 racing video game developed by Polyphony Digital.'), true);
  assert.equal(factOk('The Michelin Pilot Sport is a tyre made for high performance road use.'), true);
  // Unicode boundaries, "engined", the added keywords, parentheses not counted.
  assert.equal(factOk('The Alpine A110 is a two-door coupé from Dieppe.'), true);
  assert.equal(factOk('The Matra MS80 was a Cosworth-engined Formula One car.'), true);
  assert.equal(factOk('Thruxton is a venue in Hampshire, England, used since 1968.'), true);
  assert.equal(factOk('The Ducati 916 is a sport bike made in Italy.'), true);
  assert.equal(factOk('Gordon Murray is a South African-born British designer.'), true);
  assert.equal(factOk('Hans Rauch (1 March 1899 – 22 August 1958) was a racing man.'), false);
});

test('gem fact: a namesake, short, redirected or disambiguation page falls to the next-lowest answer', async () => {
  // answers(10): popularity 1000 - i, so Ans 9 is the gem, then Ans 8, then Ans 7.
  const good = (t) => `${t} is an Austrian rally driver who raced in the European championship.`;
  let src = factSrc({ 'Ans 9': 'Ans 9 was a German Luftwaffe general during the Second World War.', 'Ans 8': good('Ans 8') });
  let out = await resolveCandidate(one(answers(10)), src);
  assert.deepEqual(out.gem, { answer: 'Ans Number8', fact: good('Ans 8') });
  assert.equal(out.answers.find((a) => a.answer === 'Ans Number8').tier, 'eleven');
  assert.notEqual(out.answers.find((a) => a.answer === 'Ans Number9').tier, 'eleven');
  assert.equal(out.answers.filter((a) => a.tier === 'eleven').length, 1);
  assert.equal(src.calls.summaries.length, 1);

  src = factSrc({ 'Ans 9': good('Ans 9'), 'Ans 8': good('Ans 8'), 'Ans 7': good('Ans 7') },
    { resolved: { 'Ans 9': 'Reynard Motorsport' }, disambiguation: ['Ans 8'] });
  out = await resolveCandidate(one(answers(10)), src);
  assert.deepEqual(out.gem, { answer: 'Ans Number7', fact: good('Ans 7') });

  // A redirect that only normalises the title (case, underscores) is the same page.
  src = factSrc({ 'Ans 9': good('Ans 9') }, { resolved: { 'Ans 9': 'Ans 9' } });
  out = await resolveCandidate(one(answers(10)), src);
  assert.equal(out.gem.answer, 'Ans Number9');
});

test('gem fact: after three bad facts the lowest answer ships as gem without a fact', async () => {
  const src = factSrc({ 'Ans 9': 'Olson was a racing car constructor.', 'Ans 8': 'A railway spring maker of some note in the north of England.' });
  const out = await resolveCandidate(one(answers(10)), src);
  assert.deepEqual(out.gem, { answer: 'Ans Number9' });
  assert.equal(out.answers.find((a) => a.answer === 'Ans Number9').tier, 'eleven');
  assert.deepEqual(src.calls.summaries, [['Ans 9', 'Ans 8', 'Ans 7']]);
});

test('assignTiers skipGem moves the gem to the next-lowest answer', () => {
  const raw = Array.from({ length: 10 }, (_, i) => ({ answer: `A${i}`, wiki: `A${i}`, popularity: 100 - i }));
  assert.equal(assignTiers(raw).find((a) => a.tier === 'eleven').answer, 'A9');
  assert.equal(assignTiers(raw, { skipGem: new Set([raw[9]]) }).find((a) => a.tier === 'eleven').answer, 'A8');
});

// ---------- shared wiki pages ----------
test('answers sharing one page: only the answer named after the page keeps the views', async () => {
  const src = fakeSrc();
  src.wiki.pageviews = async (titles) => {
    const m = new Map([...titles].map((t) => [t, t === 'Bugatti Circuit' || t === 'Circuit_de_la_Sarthe' ? 90000 : 1000 - Number(/(\d+)$/.exec(t)?.[1] ?? 0)]));
    m.resolved = new Map([...titles].map((t) => [t, t === 'Bugatti Circuit' ? 'Circuit de la Sarthe' : t.replace(/_/g, ' ')]));
    return m;
  };
  const raw = [{ answer: 'Bugatti Circuit', wiki: 'Bugatti Circuit' }, { answer: 'Circuit de la Sarthe', wiki: 'Circuit_de_la_Sarthe' }, ...answers(8)];
  const out = await resolveCandidate(one(raw), src);
  const bug = out.answers.find((a) => a.answer === 'Bugatti Circuit');
  const sar = out.answers.find((a) => a.answer === 'Circuit de la Sarthe');
  assert.equal(sar.popularity, 90000);
  assert.equal(sar.tier, 'yellow');
  assert.equal('popularity' in bug, false);
  // The loser scores what the keeper scores: never 10 + 85 for one page.
  assert.equal(bug.tier, 'yellow');
  assert.equal(bug.points, sar.points);
  assert.equal(bug.sharedPage, true);
  assert.notEqual(out.gem.answer, 'Bugatti Circuit');
});

test('a shared-page answer does not count against coverage', () => {
  // 10 answers, 2 of them lose their shared page: 8 of 8 eligible are ranked.
  const raw = Array.from({ length: 8 }, (_, i) => ({ answer: `A${i}`, wiki: `A${i}`, popularity: 100 - i }));
  raw.push({ answer: 'S1', wiki: 'S1', sharedPage: true }, { answer: 'S2', wiki: 'S2', sharedPage: true });
  const out = assignTiers(raw);
  assert.equal(out.find((a) => a.answer === 'S1').tier, 'purple');
  // 7 of 7 eligible passes the 80% gate; counting the 3 shared answers (7 of 10) would not.
  const raw2 = [...raw.slice(0, 7), { answer: 'S0', wiki: 'S0', sharedPage: true }, ...raw.slice(8)];
  assert.doesNotThrow(() => assignTiers(raw2));
  assert.throws(() => assignTiers(raw2.map(({ sharedPage, ...r }) => r)), RangeError);
});

test('two redirects to one page with neither named after it: the first keeps the views', async () => {
  const src = fakeSrc();
  src.wiki.pageviews = async (titles) => {
    const m = new Map([...titles].map((t) => [t, /^GT/.test(t) ? 50000 : 1000 - Number(/(\d+)$/.exec(t)?.[1] ?? 0)]));
    m.resolved = new Map([...titles].map((t) => [t, /^GT/.test(t) ? 'Gran Turismo (series)' : t]));
    return m;
  };
  const raw = [{ answer: 'GT for Boys', wiki: 'GT for Boys' }, { answer: 'GT Kids', wiki: 'GT Kids' }, ...answers(8)];
  const out = await resolveCandidate(one(raw), src);
  assert.equal(out.answers.find((a) => a.answer === 'GT for Boys').popularity, 50000);
  const kids = out.answers.find((a) => a.answer === 'GT Kids');
  assert.equal(kids.tier, out.answers.find((a) => a.answer === 'GT for Boys').tier);
});

test('a shared-page loser whose keeper is the gem gets purple, never a second gem', async () => {
  const src = fakeSrc();
  src.wiki.pageviews = async (titles) => {
    const m = new Map([...titles].map((t) => [t, /^Low/.test(t) ? 1 : 1000 - Number(/(\d+)$/.exec(t)?.[1] ?? 0)]));
    m.resolved = new Map([...titles].map((t) => [t, /^Low/.test(t) ? 'Low Page' : t]));
    return m;
  };
  const raw = [{ answer: 'Low Page', wiki: 'Low Page' }, { answer: 'Low Alias', wiki: 'Low Alias' }, ...answers(8)];
  const out = await resolveCandidate(one(raw), src);
  assert.equal(out.gem.answer, 'Low Page');
  assert.equal(out.answers.filter((a) => a.tier === 'eleven').length, 1);
  assert.equal(out.answers.find((a) => a.answer === 'Low Alias').tier, 'purple');
});

test('difficulty fallback prefers the nearest difficulty: deep falls to mid before easy', () => {
  const reg = [mkRecipe('ow-easy', 'open-wheel', 'easy'), mkRecipe('ow-mid', 'open-wheel', 'mid'), mkRecipe('ow-easy2', 'open-wheel', 'easy')];
  for (const seed of [1, 2, 3, 4, 5]) {
    const ch = challengeFor({ code: encodeChallenge({ kind: 'custom', seed, groups: ['open-wheel'], mix: [0, 0, 3], rounds: 3, timer: 25 }) });
    for (const s of planRounds(ch, reg)) assert.equal(s.candidates[0].recipe.id, 'ow-mid');
  }
});

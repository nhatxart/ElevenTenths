// Challenge planning (sync, seeded) and live resolution into scored rounds.
// Pure engine code: no DOM, no storage. `src` (from makeSources) is injected.
import { makeRng, deriveSeed } from './rng.mjs';
import { TIERS } from './tiers.mjs';
import { TRACKS } from './tracks.mjs';
import { decodeChallenge, encodeChallenge } from './codes.mjs';
import { normalize, autoAliases } from './match.mjs';
import { assignTiers, MIN_RANKED_SHARE } from './rarity.mjs';
import { RECIPES } from './recipes/index.mjs';

export const MIN_ANSWERS = 8;
export const MAX_ANSWERS = 600;
export const MAX_TRIES = 6; // candidates actually tried per slot before a red flag
export const RESOLVE_TIMEOUT_MS = 30000; // per candidate, whole pipeline

const DIFFS = ['easy', 'mid', 'deep'];
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

export class RedFlagError extends Error {
  constructor(slot, cause) {
    super(`red flag: no recipe resolved for slot ${slot}`);
    this.name = 'RedFlagError';
    this.slot = slot;
    if (cause) this.cause = cause;
  }
}

// ---------- challenge ----------

// `challengeFor()` (no argument) means today; an explicit null/undefined argument is invalid.
export function challengeFor(...args) {
  const opts = args.length ? args[0] : {};
  if (opts === null || opts === undefined) return null;
  const { date, code } = opts;
  let settings;
  if (code !== undefined && code !== null) {
    // Daily links are `#d=YYYY-MM-DD` (a bare date, not the `d.` code form).
    const m = typeof code === 'string' && /#d=\s*(\d{4}-\d{2}-\d{2})\s*$/.exec(code.trim());
    settings = decodeChallenge(m ? `d.${m[1]}` : code);
  } else settings = decodeChallenge(`d.${date ?? new Date().toISOString().slice(0, 10)}`);
  if (!settings) return null;
  const seed = settings.seed >>> 0;
  return {
    code: encodeChallenge(settings),
    settings,
    seed,
    track: makeRng(deriveSeed(seed, 'track')).pick(TRACKS),
  };
}

// ---------- planning ----------

const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

function candidateFor(recipe, seed, slot) {
  try {
    const params = recipe.params(makeRng(deriveSeed(seed, slot, recipe.id)));
    const prompt = recipe.prompt(params);
    if (typeof prompt !== 'string' || !prompt.trim()) return null;
    return { recipe, params, prompt };
  } catch {
    return null;
  }
}

// Dailies avoid recipes picked in the previous HISTORY_DAYS dailies. Each day's history is
// computed from the dates alone (no network): the days of a CHAIN_DAYS block, aligned to the
// Unix epoch, are planned in order, each with the real picks of the days before it. The
// first day of a block uses the history-free picks of the days before it, so the work per
// lap is bounded (at most HISTORY_DAYS + CHAIN_DAYS - 1 cheap day plans) and never recursive.
export const HISTORY_DAYS = 5;
const CHAIN_DAYS = 56;
const DAY_MS = 86400000;

const dayIndex = (date) => Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
const dateOf = (i) => new Date(i * DAY_MS).toISOString().slice(0, 10);

function sortedRecipes(registry) {
  return [...registry].filter((r) => r && typeof r.id === 'string').sort(byId);
}

// Weighted pick; `items` must be in a fixed order. Non-positive weights are never picked
// unless every weight is non-positive (then the pick is uniform).
function weightedPick(rng, items, weight) {
  const w = items.map((x) => Math.max(0, weight(x)));
  const sum = w.reduce((a, b) => a + b, 0);
  if (!(sum > 0)) return items[rng.int(items.length)];
  let r = rng.next() * sum;
  for (let i = 0; i < items.length; i++) {
    if (w[i] <= 0) continue;
    r -= w[i];
    if (r < 0) return items[i];
  }
  return items[w.findLastIndex((x) => x > 0)];
}

// Group per slot. Custom laps: a seeded shuffle of the chosen groups. Dailies: slots take
// groups in a seeded order, each group weighted by how many of its recipes of the slot's
// difficulty are fresh (not in `recent`), so every recipe of a difficulty is about equally
// likely, whatever the size of its group.
function slotGroups(seed, settings, difficulties, recipes, recent) {
  const rng = makeRng(deriveSeed(seed, 'groups'));
  if (settings.kind !== 'daily') {
    const groups = rng.shuffle(settings.groups);
    return difficulties.map((_, slot) => groups[slot % groups.length]);
  }
  const count = (g, d, fresh) => recipes.filter((r) => r.group === g && r.difficulty === d && (!fresh || !recent.has(r.id))).length;
  const out = new Array(difficulties.length);
  let left = [...settings.groups];
  for (const slot of rng.shuffle(difficulties.map((_, i) => i))) {
    if (!left.length) left = [...settings.groups];
    const d = difficulties[slot];
    const fresh = left.some((g) => count(g, d, true) > 0);
    const g = weightedPick(rng, left, (x) => count(x, d, fresh));
    out[slot] = g;
    left = left.filter((x) => x !== g);
  }
  return out;
}

// Recipe order per slot: the slot's group at the right difficulty, then other allowed groups
// at the right difficulty, then the slot's group at another difficulty. The requested mix
// thus outranks the group. Within each band, recipes in `recent` go last.
function orderSlots(challenge, recipes, recent) {
  const { seed, settings } = challenge;
  const difficulties = settings.mix.flatMap((n, i) => Array(n).fill(DIFFS[i]));
  const allowed = new Set(settings.groups);
  const groups = slotGroups(seed, settings, difficulties, recipes, recent);
  return difficulties.map((difficulty, slot) => {
    const group = groups[slot];
    const shuf = (list, tag) => {
      const s = makeRng(deriveSeed(seed, slot, tag)).shuffle(list);
      return recent.size ? [...s.filter((r) => !recent.has(r.id)), ...s.filter((r) => recent.has(r.id))] : s;
    };
    const ordered = [
      ...shuf(recipes.filter((r) => r.group === group && r.difficulty === difficulty), 'same'),
      ...shuf(recipes.filter((r) => r.group !== group && allowed.has(r.group) && r.difficulty === difficulty), 'other'),
      ...shuf(recipes.filter((r) => r.group === group && r.difficulty !== difficulty), 'group'),
    ];
    const seen = new Set();
    return { slot, difficulty, group, ordered: ordered.filter((r) => !seen.has(r.id) && seen.add(r.id)) };
  });
}

// The recipe id each slot of a lap tries first, after lower slots took theirs (as
// resolveSlots does when every source answers).
function firstPicks(challenge, recipes, recent) {
  const taken = [];
  for (const s of orderSlots(challenge, recipes, recent)) {
    for (const r of s.ordered) {
      if (taken.includes(r.id) || !candidateFor(r, challenge.seed, s.slot)) continue;
      taken.push(r.id);
      break;
    }
  }
  return taken;
}

const pickCache = new WeakMap(); // registry -> Map(key -> ids)

function dailyPicks(registry, recipes, idx, recent, key) {
  let m = pickCache.get(registry);
  if (!m) pickCache.set(registry, (m = new Map()));
  if (m.has(key)) return m.get(key);
  const ch = challengeFor({ date: dateOf(idx) });
  const ids = ch ? firstPicks(ch, recipes, recent) : [];
  if (m.size > 2000) m.clear();
  m.set(key, ids);
  return ids;
}

/** Recipe ids the previous `days` dailies picked first (see HISTORY_DAYS). */
export function recentDailyRecipes(date, registry = RECIPES, days = HISTORY_DAYS) {
  const idx = dayIndex(date);
  if (!(days > 0) || !Number.isFinite(idx)) return new Set();
  const recipes = sortedRecipes(registry);
  const start = idx - (((idx % CHAIN_DAYS) + CHAIN_DAYS) % CHAIN_DAYS);
  const hist = [];
  for (let i = start - days; i < start; i++) hist.push(dailyPicks(registry, recipes, i, new Set(), `${i}|0`));
  for (let i = start; i < idx; i++) {
    const recent = new Set(hist.slice(-days).flat());
    hist.push(dailyPicks(registry, recipes, i, recent, `${i}|${days}`));
  }
  return new Set(hist.slice(-days).flat());
}

export function planRounds(challenge, registry = RECIPES, { historyDays = HISTORY_DAYS } = {}) {
  const { seed, settings } = challenge;
  const recipes = sortedRecipes(registry);
  const recent = settings.kind === 'daily' ? recentDailyRecipes(settings.date, registry, historyDays) : new Set();
  return orderSlots(challenge, recipes, recent).map(({ slot, difficulty, group, ordered }) => {
    const candidates = [];
    for (const r of ordered) {
      const c = candidateFor(r, seed, slot);
      if (c) candidates.push(c);
    }
    return { slot, difficulty, group, candidates };
  });
}

// ---------- one candidate: resolve + score ----------

function dedupe(raw) {
  const out = [];
  const index = new Map();
  for (const r of raw) {
    if (!r || typeof r.answer !== 'string') continue;
    const answer = r.answer.trim();
    const key = normalize(answer);
    if (!key) continue;
    const aliases = Array.isArray(r.aliases) ? r.aliases.filter((a) => typeof a === 'string' && a.trim()) : [];
    if (index.has(key)) {
      const prev = index.get(key);
      prev.aliases.push(...aliases);
      if (!prev.wiki && r.wiki) prev.wiki = r.wiki;
      if (!isNum(prev.popularity) && isNum(r.popularity)) prev.popularity = r.popularity;
      if (!isNum(prev.sitelinks) && isNum(r.sitelinks)) prev.sitelinks = r.sitelinks;
      continue;
    }
    const a = { ...r, answer, aliases: [...aliases] };
    index.set(key, a);
    out.push(a);
  }
  return out;
}

// Drop pronunciation guides from parentheticals: "X (German pronunciation: [..]; 1946 – 2025)" → "X (1946 – 2025)".
function cleanParens(text) {
  return text
    .replace(/\(([^()]*)\)/g, (_, inner) => {
      const keep = inner.split(';').map((p) => p.trim()).filter((p) => p && !(/pronunciation|pronounced|\[|listen/i.test(p) || /\bIPA\b/.test(p)));
      return keep.length ? `(${keep.join('; ')})` : '';
    })
    .replace(/\s+([,.;])/g, '$1')
    .replace(/\s{2,}/g, ' ');
}

const ABBREV = new Set(['jr', 'sr', 'st', 'mt', 'vs', 'no']);

// Trade-off: a full stop after a single capital letter is treated as an initial ("J. Smith"),
// so a sentence that genuinely ends in one ("... Plan B. Next ...") is not split there.
export function firstSentence(text) {
  const t = cleanParens(String(text ?? '').replace(/\s+/g, ' ').trim()).trim();
  if (!t) return '';
  const re = /[.!?](?=\s+[A-Z0-9"“(]|$)/g;
  let m;
  while ((m = re.exec(t))) {
    if (m[0] === '.') {
      const word = /(?:^|[\s(])([A-Za-z.]*)$/.exec(t.slice(0, m.index))?.[1] ?? '';
      if (/^[A-Z]$/.test(word) || /(?:^|\.)[A-Z]$/.test(word) || ABBREV.has(word.toLowerCase())) continue;
    }
    return t.slice(0, m.index + 1).trim();
  }
  return t;
}

// Wrap the injected sources so that every call fails once `signal` aborts. A timed-out
// recipe then cannot keep issuing sequential requests or hold throttled host slots.
function guardSrc(obj, signal) {
  if (!signal || obj === null || typeof obj !== 'object') return obj;
  const out = Array.isArray(obj) ? [] : {};
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    if (typeof v === 'function') {
      out[k] = (...args) => {
        if (signal.aborted) throw new Error('cancelled');
        // pageviews makes many calls (batches × continuations): hand it the signal so it
        // can stop between them, not only at entry.
        if (k === 'pageviews') return v.call(obj, args[0], { ...(args[1] || {}), signal });
        return v.apply(obj, args);
      };
    } else if (v && typeof v === 'object' && !(v instanceof Map) && !(v instanceof Set)) out[k] = guardSrc(v, signal);
    else out[k] = v;
  }
  return out;
}

// Add auto aliases. A shared single-token alias (a surname) is kept: judge() resolves it to the
// most popular answer. A shared MULTI-word auto alias ("Need for Speed") is dropped, whether the
// other claimant got it from an auto alias, a recipe alias or its own name. Recipe aliases are
// never dropped.
// `surname === false` (recipe.surnameAliases === false) skips the last-token, given-name and "X Sr" aliases.
function addAutoAliases(answers, surname = true) {
  const names = answers.map((a) => normalize(a.answer));
  const nameSet = new Set(names);
  const autos = answers.map((a, i) => {
    const own = new Set([names[i], ...a.aliases.map(normalize)]);
    const list = autoAliases(a.answer, a.wiki, { surname });
    // "X Sr" / "X Snr" (same normalized form) for a plain "X", unless the round has "X Jr".
    const plain = a.answer.trim();
    if (surname && /\s/.test(plain) && !/\b(?:jr|jnr|sr|snr)\.?$/i.test(plain) && !nameSet.has(normalize(`${plain} Jr`))) {
      list.push(`${plain} Sr`);
    }
    return list.filter((x) => !own.has(normalize(x)));
  });
  const claims = new Map();
  const claim = (k, i) => { if (k) claims.set(k, (claims.get(k) ?? new Set()).add(i)); };
  answers.forEach((a, i) => {
    claim(names[i], i);
    for (const x of a.aliases) claim(normalize(x), i);
    for (const x of autos[i]) claim(normalize(x), i);
  });
  answers.forEach((a, i) => {
    const keep = autos[i].filter((x) => !/\s/.test(x.trim()) || claims.get(normalize(x)).size < 2);
    a.aliases = [...new Set([...a.aliases, ...keep])];
  });
}

// Wiki title as MediaWiki normalises it: spaces for underscores, first letter upper case.
const titleKey = (t) => {
  const x = String(t ?? '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  return x.charAt(0).toUpperCase() + x.slice(1);
};

// Answers whose wiki title resolves (after redirects) to the same page as another answer's.
// Per page, the answer whose own title is that page keeps the views (the first such, else
// the first answer); the others are returned and get no pageviews ("Bugatti Circuit" ->
// "Circuit de la Sarthe" next to "Circuit de la Sarthe" itself).
function sharedPageLosers(list, resolved) {
  const losers = new Set();
  if (!(resolved instanceof Map)) return losers;
  const byPage = new Map();
  for (const a of list) {
    const page = resolved.get(a.wiki);
    if (!page) continue;
    const k = titleKey(page);
    byPage.set(k, [...(byPage.get(k) ?? []), a]);
  }
  for (const [page, group] of byPage) {
    if (group.length < 2) continue;
    const keep = group.find((a) => titleKey(a.wiki) === page) ?? group[0];
    for (const a of group) if (a !== keep) losers.add(a);
  }
  return losers;
}

// Popularity for tiering. Recipe-supplied popularity is kept as is (so a set may hold
// recipe values next to the source chosen here). Every other answer gets 30-day
// pageviews. If pageviews fail or leave fewer than MIN_RANKED_SHARE of the lookup-able
// answers with a positive popularity, sitelinks are used instead for every answer that
// still needs one, when they cover more answers: those answers then share one scale,
// never pageviews for some and sitelinks for others. Answers with neither a wiki page nor
// a popularity are left out of the coverage count (they stay purple).
// On pageviews, an answer whose page is another answer's page (sharedPageLosers) gets no
// popularity and is marked `sharedPage`: it is unranked (purple) and, like an answer with
// no wiki page, left out of the coverage count.
// On the sitelinks fallback popularity equals sitelinks, so the oversteer regression in
// assignTiers has zero residuals and oversteer never fires: that is intended.
// assignTiers throws if coverage is still too low.
async function addPopularity(answers, src) {
  const need = answers.filter((a) => !isNum(a.popularity));
  const withWiki = need.filter((a) => a.wiki);
  let views = new Map();
  if (withWiki.length) {
    try { views = await src.wiki.pageviews([...new Set(withWiki.map((a) => a.wiki))]); } catch (e) {
      if (e?.message === 'cancelled') throw e;
      views = new Map();
    }
  }
  const losers = sharedPageLosers(withWiki, views?.resolved);
  const fromViews = (a) => (a.wiki && !losers.has(a) ? views.get(a.wiki) : undefined);
  const fromLinks = (a) => a.sitelinks;
  const given = answers.filter((a) => isNum(a.popularity) && a.popularity > 0).length;
  const eligible = (get) => answers.filter((a) => isNum(a.popularity) || (a.wiki && !(get === fromViews && losers.has(a)))).length;
  const covered = (get) => given + need.filter((a) => { const v = get(a); return isNum(v) && v > 0; }).length;
  let pick = fromViews;
  if (covered(fromViews) < MIN_RANKED_SHARE * eligible(fromViews) && covered(fromLinks) > covered(fromViews)) pick = fromLinks;
  for (const a of need) {
    const v = pick(a);
    if (isNum(v)) a.popularity = v;
    else if (pick === fromViews && losers.has(a)) a.sharedPage = true;
  }
  for (const a of answers) if (!isNum(a.popularity)) delete a.popularity;
}

// A gem fact must be about the answer as a motorsport subject: at least 8 words, with a
// motorsport word in it ("Hans Rauch was a Luftwaffe general" is a namesake, "Timmis
// designed railway springs" is not the racer).
const FACT_MIN_WORDS = 8;
const MOTORSPORT_RE = new RegExp(`\\b(?:${[
  'rac(?:e|es|ed|er|ers|ing)', 'drivers?', 'co-drivers?', 'riders?', 'cars?', 'circuits?', 'championships?', 'champions?',
  'teams?', 'motor\\w*', 'rall(?:y|ies|ye|ying)', 'grand prix', 'games?', 'simulators?', 'sim racing', 'engines?',
  'tyres?', 'tires?', 'speedways?', 'raceways?', 'tracks?', 'karts?', 'karting', 'formula', 'constructors?',
  'chassis', 'automobiles?', 'vehicles?', 'prototypes?', 'coupés?', 'coupes?', 'sedans?', 'saloons?', 'roadsters?',
  'supercars?', 'hypercars?', 'sports ?cars?', 'endurance', 'indycar', 'nascar', 'le mans', 'f1', 'wrc', 'motogp',
  'superbikes?', 'motocross', 'podiums?', 'pole position', 'laps?', 'hill ?climbs?', 'drag racing', 'autodromo', 'autódromo',
].join('|')})\\b`, 'i');

export function factOk(fact) {
  const t = String(fact ?? '').trim();
  return t.split(/\s+/).filter((w) => /\p{L}|\d/u.test(w)).length >= FACT_MIN_WORDS && MOTORSPORT_RE.test(t)
    && !/\bmay (?:also )?refer to\b/i.test(t);
}

// Up to GEM_TRIES gem candidates: the gem assignTiers picks, then the next-lowest ones.
const GEM_TRIES = 3;

/**
 * Resolve one planned candidate into `{ answers, gem? }`, or throw.
 * Pipeline: resolve → dedupe → size check → aliases → popularity → tiers → gem fact.
 * The gem's fact must come from the answer's own page (no disambiguation page, no
 * redirect to another title) and pass factOk. If it does not, the next-lowest answer
 * is tried as the gem (GEM_TRIES in all, one summaries call); if none has a good fact,
 * the first gem ships without one.
 */
export async function resolveCandidate({ recipe, params }, src, { signal } = {}) {
  const stop = () => { if (signal?.aborted) throw new Error('cancelled'); };
  const guarded = guardSrc(src, signal);
  const raw = await recipe.resolve(params, guarded);
  stop();
  if (!Array.isArray(raw)) throw new TypeError(`${recipe.id}: resolve must return an array`);
  const answers = dedupe(raw);
  const min = Number.isInteger(recipe.minAnswers) ? recipe.minAnswers : MIN_ANSWERS;
  if (answers.length < min || answers.length > MAX_ANSWERS) {
    throw new RangeError(`${recipe.id}: ${answers.length} answers (need ${min}-${MAX_ANSWERS})`);
  }
  addAutoAliases(answers, recipe.surnameAliases !== false);
  await addPopularity(answers, guarded);
  stop();

  // Gem candidates: each run of assignTiers with the earlier candidates excluded.
  const tries = [];
  const skip = new Set();
  for (let i = 0; i < GEM_TRIES; i++) {
    const tiered = assignTiers(answers, { skipGem: skip });
    const k = tiered.findIndex((a) => a.tier === 'eleven');
    if (k < 0) break;
    tries.push(tiered);
    if (!answers[k].wiki) break; // no page, no fact: nothing better to look up
    skip.add(answers[k]);
  }
  if (!tries.length) return { answers: assignTiers(answers) };
  const gemOf = (tiered) => tiered.find((a) => a.tier === 'eleven');
  const titles = [...new Set(tries.map(gemOf).map((g) => g.wiki).filter(Boolean))];
  let pages = null;
  if (titles.length) {
    try { pages = await guarded.wiki.summaries(titles); } catch { /* no fact */ }
  }
  const factFor = (g) => {
    if (!g.wiki || !(pages instanceof Map)) return '';
    const page = pages.resolved instanceof Map ? pages.resolved.get(g.wiki) : undefined;
    if (page && titleKey(page) !== titleKey(g.wiki)) return ''; // a redirect: another subject
    if (pages.disambiguation instanceof Set && pages.disambiguation.has(g.wiki)) return '';
    const fact = firstSentence(pages.get(g.wiki));
    return factOk(fact) ? fact : '';
  };
  for (const tiered of tries) {
    const g = gemOf(tiered);
    const fact = factFor(g);
    if (fact) return { answers: tiered, gem: { answer: g.answer, fact } };
  }
  return { answers: tries[0], gem: { answer: gemOf(tries[0]).answer } };
}

// Runs `fn(signal)` with a deadline. On timeout the signal aborts, so the abandoned
// pipeline stops before issuing any further source calls; its result is discarded
// (it only mutates its own local objects, never shared state).
function withTimeout(fn, ms) {
  const ctl = new AbortController();
  if (!(ms > 0) || ms === Infinity) return fn(ctl.signal);
  let timer;
  const t = new Promise((_, reject) => {
    timer = setTimeout(() => { ctl.abort(); reject(new Error(`timeout after ${ms} ms`)); }, ms);
  });
  return Promise.race([fn(ctl.signal), t]).finally(() => clearTimeout(timer));
}

// ---------- whole challenge ----------

/**
 * Resolve every slot in parallel. Never throws for a slot; returns
 * `[{ slot, ok:true, round } | { slot, ok:false, error:RedFlagError }]`.
 *
 * A recipe id is used by at most one slot. The lower slot always wins, so the
 * outcome is the same whatever order the fetches finish in: a slot only commits
 * to a candidate after every lower slot has settled. Candidates skipped because
 * a lower slot took that recipe do not count toward MAX_TRIES.
 */
export async function resolveSlots(challenge, { src, registry = RECIPES, onProgress, timeoutMs = RESOLVE_TIMEOUT_MS, maxTries = MAX_TRIES } = {}) {
  const plan = planRounds(challenge, registry);
  const total = plan.length;
  const chosen = new Array(total); // recipe id per settled slot (null on red flag)
  const settled = [];
  let done = 0;

  const lowerTaken = (slot, id) => chosen.slice(0, slot).includes(id);
  const lowerDone = (slot) => Promise.all(settled.slice(0, slot));

  async function run(s) {
    const failed = []; // recipe ids tried and failed
    let lastErr;
    const effectiveFailures = () => failed.filter((id) => !lowerTaken(s.slot, id)).length;
    for (const c of s.candidates) {
      if (failed.length >= maxTries) {
        await lowerDone(s.slot);
        if (effectiveFailures() >= maxTries) break;
      }
      if (lowerTaken(s.slot, c.recipe.id)) continue; // already known to be taken
      let res;
      try {
        res = await withTimeout((signal) => resolveCandidate(c, src, { signal }), timeoutMs);
      } catch (e) {
        lastErr = e;
        failed.push(c.recipe.id);
        continue;
      }
      await lowerDone(s.slot);
      if (lowerTaken(s.slot, c.recipe.id)) continue;
      return {
        slot: s.slot,
        ok: true,
        round: {
          index: s.slot,
          recipeId: c.recipe.id,
          group: c.recipe.group,
          series: c.recipe.series,
          difficulty: c.recipe.difficulty,
          prompt: c.prompt,
          answers: res.answers,
          ...(res.gem ? { gem: res.gem } : {}),
        },
      };
    }
    await lowerDone(s.slot);
    return { slot: s.slot, ok: false, error: new RedFlagError(s.slot, lastErr) };
  }

  for (const s of plan) {
    settled.push(
      run(s).then((r) => {
        chosen[s.slot] = r.ok ? r.round.recipeId : null;
        done += 1;
        try {
          onProgress?.({ slot: s.slot, done, total, ok: r.ok, recipeId: r.ok ? r.round.recipeId : undefined });
        } catch { /* progress callbacks never break resolution */ }
        return r;
      }),
    );
  }
  return Promise.all(settled);
}

/** Resolve all rounds, or throw RedFlagError for the lowest slot that failed. */
export async function resolveChallenge(challenge, opts = {}) {
  const results = await resolveSlots(challenge, opts);
  const bad = results.find((r) => !r.ok);
  if (bad) throw bad.error;
  return results.map((r) => r.round);
}

// ---------- lap & share ----------

export function lapTime(score, rounds, track) {
  const max = rounds * 100;
  const s = Math.min(Math.max(Number(score) || 0, 0), max);
  return Math.round(track.refMs * (1 + 0.25 * (1 - (max > 0 ? s / max : 0))));
}

export function formatLap(ms) {
  const t = Math.max(0, Math.round(ms));
  const m = Math.floor(t / 60000);
  const s = Math.floor((t % 60000) / 1000);
  const milli = t % 1000;
  return `${m}:${String(s).padStart(2, '0')}.${String(milli).padStart(3, '0')}`;
}

const tierOf = (t) => (typeof t === 'number' ? TIERS[t] : TIERS.find((x) => x.id === t));

export function shareText({ challenge, track = challenge?.track, lapMs, tiers = [], url }) {
  const label = challenge?.settings?.kind === 'daily' ? challenge.settings.date : 'Challenge';
  const row = tiers.map((t) => tierOf(t)?.emoji ?? TIERS[0].emoji).join('');
  const lines = [`ElevenTenths ${label} · ${track.name} ${formatLap(lapMs)}`, row];
  if (url) lines.push(url);
  return lines.join('\n');
}

# ElevenTenths Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a daily, open-answer, 8-bit racing trivia game ("Hot Lap"). Its answers and
rarity are resolved live from public data and never stored. It shares challenges and
results through URL codes, and deploys free as a static site.

**Architecture:** A headless ES-module engine (`src/engine`) turns a date or code into
challenge rounds. It resolves each round's answers through injectable live-data sources,
tiers them by popularity, and judges input. A framework-free browser UI (`src/ui`,
canvas at 320×180) and a terminal CLI (`cli/`) both sit on that engine. No backend, no
database, no build step.

**Tech Stack:** Vanilla JS (ES2022 modules), Node 22+ (`node:test`, global `fetch`),
Canvas 2D, Web Audio, Playwright (pre-installed) for UI checks. Zero runtime dependencies.

**Spec:** `docs/superpowers/specs/2026-12-11-eleventenths-design.md`

## Global Constraints
- No runtime dependencies. No bundler. Files load as native ES modules from the repo root.
- Engine files (`src/engine/**`) must not touch `window`, `document` or `localStorage`:
  they run in Node and in the browser. `fetch` is always injected.
- Node User-Agent: `ElevenTenths/0.1 (+https://github.com/nhatxart/ElevenTenths)`. In the
  browser, Wikimedia hosts get an `Api-User-Agent` header with the same value.
- Fetch timeout 8000 ms, 1 retry.
- Tier order, ids, points and emoji, fixed:
  `barriers 0 💥, yellow 10 🟨, oversteer 15 🌀, green 30 🟩, latebraker 60 💨, purple 85 🟪, eleven 100 ✨`
  (tier index = position in that list, 0–6).
- Defaults: 7 rounds, 3000 ms preview, 25 s timer, difficulty mix 2 easy / 3 mid / 2 deep.
- Daily boundary: UTC date. Recipe answer sets are valid only with 8–600 answers.
- Lap time: `lapMs = round(refMs × (1 + 0.25 × (1 − score / (rounds×100))))`.
- Original art and copy only. Never use the Krillion name, assets or sounds.
- License: GPL-3.0 (the repo's). Show attribution for Wikipedia (CC BY-SA), Wikidata
  (CC0), Jolpica and OpenF1 on the About screen.

## Review Focus
1. **A live source is down, slow or partial.** The round silently substitutes the next
   seeded candidate. If every candidate fails, show a "Red flag" retry screen, never a
   blank round (test in Task 5).
2. **Accented, partial or nickname input** ("raikkonen", "Checo", "Pérez",
   "  VERSTAPPEN "). It matches the intended answer, and an ambiguous surname gives the
   most popular match (Task 2).
3. **Mangled share codes pasted from chat** (truncated, trailing punctuation, spaces,
   unknown version). `decode*` returns `null` and never throws. The UI shows a friendly
   message (Tasks 1, 10).
4. **A lap started before midnight UTC and finished after it.** The result keeps the
   challenge it started with (Task 1: result codes embed the challenge code, never "today").
5. **Hot-seat players reuse a name, or two players give the same answer.** Results stay
   distinct per player slot, and the Collisions rule halves only when enabled (Task 10).

---

### Task 1: Scaffold, seeded RNG, tracks, codes

**Files:**
- Create: `package.json` (`"type":"module"`, scripts `test`, `start`, `smoke`, `preview`,
  `play`), `.gitignore`, `src/engine/rng.mjs`, `src/engine/tracks.mjs`,
  `src/engine/tiers.mjs`, `src/engine/codes.mjs`
- Test: `tests/codes.test.mjs`, `tests/rng.test.mjs`

**Interfaces:**
- Produces:
  - `hash32(str) → uint32` (FNV-1a)
  - `makeRng(seed:uint32) → { next():float[0,1), int(n), pick(arr), shuffle(arr) }` (mulberry32)
  - `deriveSeed(seed, ...parts) → uint32`
  - `TIERS: [{id,name,points,emoji,color,blurb}]`, `TIER_INDEX: {id→idx}`
  - `TRACKS: [{id,name,country,refMs}]`, 8 entries (cosmetic): suzuka 88000, spa 104000,
    monza 79500, nordschleife 390000, laguna 81000, lemans 204000, bathurst 121000,
    interlagos 70500
  - `GROUPS: ['open-wheel','endurance','gt-touring','two-wheels','rally','technical','sim-racing','tracks-events']`
  - `encodeChallenge(settings) → string`, `decodeChallenge(str) → settings|null`
  - `encodeResult(result) → string`, `decodeResult(str) → result|null`
  - Settings shape: `{ v:1, kind:'daily'|'custom', date?:'YYYY-MM-DD', seed:uint32, groups:string[], mix:[e,m,d], rounds:int, timer:int /*s, 0=untimed*/ }`
  - Result shape: `{ challenge:string, name:string, tiers:int[], answers?:string[] }`
- Code format: daily `d.YYYY-MM-DD`. Custom `c1.<seed base36>.<group bitmask base36>.<e><m><d>.<rounds>.<timer>`.
  Result `<challenge>~<base64url(name)>~<tier digits>[~<base64url(JSON answers)>]`.

- [ ] **Step 1: Write failing tests**: `rng` is deterministic for the same seed and
  differs across seeds; `shuffle` keeps its elements. Round-trip `encodeChallenge` →
  `decodeChallenge` for a daily and a custom code. `decodeChallenge('d.2026-12-11')`
  gives `{kind:'daily', date:'2026-12-11', seed:hash32('2026-12-11'), rounds:7, timer:25, mix:[2,3,2], groups:GROUPS}`.
  Round-trip a result with the name `Nhật 🏁` and answers. Each of these returns `null`
  and does not throw: `'d.2026-1'`, `'c9.x'`, `'garbage~~'`, `'d.2026-12-11~bad'`, a
  result with a tier digit of `9`, and a code with trailing `.` or whitespace or a
  surrounding URL (`https://x/#r=…` must be extracted).
- [ ] **Step 2:** `npm test` → FAIL (modules missing).
- [ ] **Step 3:** Implement. `decode*` trims, strips everything up to the last `#c=`,
  `#r=` or `#d=`, and validates every field. Names are capped at 12 code points.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(engine): seeded rng, tiers, tracks, share codes`.

### Task 2: Answer matching

**Files:** Create `src/engine/match.mjs`. Test: `tests/match.test.mjs`

**Interfaces:**
- Consumes: Answer shape `{ answer, aliases?:string[], wiki?, popularity?:number, tier, points }`
- Produces:
  - `normalize(s) → string` (NFKD, strip diacritics, lowercase, `&`→`and`, strip non-alphanumerics)
  - `autoAliases(answer, wiki?) → string[]`: the surname (last token, ≥4 chars), the
    wiki title without its parenthetical, and the answer without a parenthetical
  - `judge(round, input) → { ok, input, answer?:Answer, tier, points, corrected }`

- [ ] **Step 1: Failing tests** against a round with Max Verstappen (pop 900),
  Jos Verstappen (pop 50), Kimi Räikkönen and Sergio Pérez (alias "Checo"):
  - `'raikkonen'` matches Räikkönen with `corrected:false`
  - `'Checo'` → Pérez
  - `'  VERSTAPPEN '` → Max (more popular)
  - `'Jos Verstappen'` → Jos
  - `'Raikonnen'` → Räikkönen with `corrected:true`
  - `''` and `'   '` → `{ok:false, tier:'barriers', points:0}`
  - a 300-char string → `ok:false`, no throw
  - `'Max'` (3 chars, no typo allowance) → not matched unless it is an alias
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. Exact alias match first: among several matches pick the
  highest `popularity`. Then Levenshtein with an allowance of 0 (<4 chars), 1 (<8) or
  2; the lowest distance wins, then the highest popularity.
- [ ] **Step 4:** Run → PASS. **Step 5:** Commit `feat(engine): fuzzy answer matching`.

### Task 3: Rarity tiers

**Files:** Create `src/engine/rarity.mjs`. Test: `tests/rarity.test.mjs`

**Interfaces:**
- Produces: `assignTiers(raw: RawAnswer[]) → Answer[]`, where
  `RawAnswer = { answer, aliases?, wiki?, sitelinks?:number, popularity?:number }`.
  Output adds `tier` and `points`, keeps input order, and does not mutate the input.

- [ ] **Step 1: Failing tests:**
  - 20 answers with popularity 20..1 → yellow = 4 highest, green = 6, latebraker = 5,
    purple = 4, eleven = the 1 lowest that has `wiki`
  - answers without popularity → purple
  - 8 answers → every tier count ≥ 1 except oversteer
  - oversteer: given ≥10 answers with sitelinks where one top-40 % answer has 20× the
    popularity its sitelinks predict → that one is oversteer (at most 2 per set)
  - ties are ordered deterministically by `answer`
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement the percentile bands from the spec (yellow `ceil(.2n)`,
  green `round(.3n)`, latebraker `round(.25n)`, the rest purple, the lowest
  wiki-bearing one becomes eleven). Oversteer: least-squares fit of `ln(pop+1)` on
  `ln(sitelinks+1)`. Residual > ln(4) among the top 40 % qualifies; take the 2 largest.
- [ ] **Step 4:** PASS. **Step 5:** Commit `feat(engine): popularity-based rarity tiers`.

### Task 4: Live sources

**Files:** Create `src/engine/sources.mjs`. Test: `tests/sources.test.mjs` (stub fetch).
Create `scripts/probe.mjs` (prints live responses for manual checks).

**Interfaces:**
- Produces `makeSources({ fetch, env:'node'|'browser', timeoutMs=8000 }) → src`:
  - `src.json(url, {headers}) → any` (timeout and 1 retry; throws `SourceError{source,url,status}`)
  - `src.jolpica(path) → MRData` (base `https://api.jolpi.ca/ergast/f1/`, appends `.json`,
    follows `limit/offset` up to 1000 rows)
  - `src.openf1(path, query) → array`
  - `src.sparql(query) → bindings[]` (GET with `format=json`)
  - `src.wiki.categoryMembers(cat, {depth=0, limit=500}) → string[]` (titles, ns 0 only,
    drops `List of…`)
  - `src.wiki.pageviews(titles) → Map<title, views>` (batches of 50, `prop=pageviews`,
    `pvipdays=30`, follows redirects and maps back to the input titles)
  - `src.wiki.summaries(titles) → Map<title, firstSentence>` (`prop=extracts&exintro&explaintext&exsentences=1`, batches of 20)
  - `src.wiki.titleFromUrl(url) → title`
- [ ] **Step 1: Failing tests** with a stub `fetch` recording calls:
  - Wikimedia calls carry `User-Agent` in node and `Api-User-Agent` in browser
  - 120 titles → 3 pageview requests
  - a redirect is mapped back
  - a timeout rejects with `SourceError` after 1 retry (2 calls)
  - `titleFromUrl('http://en.wikipedia.org/wiki/Thierry_Boutsen') === 'Thierry Boutsen'`
    (percent-decoded)
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS, and
  `node scripts/probe.mjs` prints live Williams winners and pageviews.
- [ ] **Step 5:** Commit `feat(engine): live data sources`.

### Task 5: Recipe registry, planning, resolution, engine API

**Files:** Create `src/engine/recipes/index.mjs` (registry; imports every
`recipes/<group>/*.mjs`), `src/engine/recipes/open-wheel/f1-winner-for-team.mjs` (the
reference recipe), `src/engine/challenge.mjs`, `src/engine/index.mjs`,
`scripts/smoke.mjs`, `cli/preview.mjs`. Test: `tests/challenge.test.mjs`.

**Interfaces:**
- Recipe module default export:
  `{ id, group, series, difficulty:'easy'|'mid'|'deep', minAnswers=8, params(rng)→p, prompt(p)→string, resolve(p, src)→Promise<RawAnswer[]>, explain?(p)→string }`
- Produces (from `src/engine/index.mjs`):
  - `challengeFor({date}|{code}) → { code, settings, seed, track }` (`date` defaults to the
    current UTC date). The track comes from `makeRng(deriveSeed(seed,'track')).pick(TRACKS)`.
  - `planRounds(challenge, registry=RECIPES) → [{ slot, difficulty, group, candidates:[{recipe, params, prompt}] }]`
    (sync). Slots are sorted easy→deep. Distinct groups are assigned by seeded shuffle
    over `settings.groups` (reused only when exhausted). Candidates are the recipes for
    that group and difficulty in seeded order, then other groups as fallback. Params use
    `makeRng(deriveSeed(seed, slot, recipe.id))`.
  - `resolveChallenge(challenge, { src, onProgress? }) → Round[]`, where
    `Round = { index, recipeId, group, series, difficulty, prompt, answers: Answer[], gem?:{answer, fact} }`.
    Slots resolve in parallel and candidates in order until one passes (8–600 answers).
    Pipeline: dedupe by normalized answer → add `autoAliases` → pageviews for
    wiki titles → `assignTiers` → summary for the eleven answer. Throws
    `RedFlagError{slot}` when every candidate fails.
  - `judge` (re-export), `lapTime(score, rounds, track) → ms`, `formatLap(ms) → 'm:ss.mmm'`,
    `shareText({challenge, track, lapMs, tiers, url}) → string` (format in the spec §3)
  - `RECIPES` registry array
- [ ] **Step 1: Failing tests** with a fake registry and fake `src`:
  - same date → identical plans; different dates differ
  - slots are ordered easy→deep and use distinct groups
  - if a recipe throws or returns 3 answers, the next candidate is used
  - all candidates failing → `RedFlagError`
  - `lapTime(700,7,{refMs:88000}) === 88000`, `lapTime(0,7,…) === 110000`
  - `formatLap(91204) === '1:31.204'`
  - `shareText` matches the spec example layout
- [ ] **Step 2:** FAIL. **Step 3:** Implement, including the reference recipe (Jolpica
  `constructors/<id>/results/1/drivers`; params from a fixed list of ≥12 constructors
  with ≥8 distinct winners). `scripts/smoke.mjs [group|recipeId]` resolves every
  recipe live with 3 seeds each and prints `id, prompt, n answers, tier counts, gem`
  or the error. `cli/preview.mjs --date D|--code C [--answers]` prints the day.
- [ ] **Step 4:** `npm test` PASS. `npm run smoke -- f1-winner-for-team` prints a valid set.
- [ ] **Step 5:** Commit `feat(engine): challenge planning and live resolution`.

### Task 6: Recipe research (8 parallel agents, one per group)

**Files:** Create `src/engine/recipes/<group>/*.mjs` and `docs/research/<group>.md`.

Group briefs:
- **open-wheel:** F1 (Jolpica plus OpenF1 race control for incidents and penalties),
  IndyCar, F2 (Wikidata)
- **endurance:** WEC, Le Mans, IMSA/Daytona/Sebring, ELMS, ALMS
- **gt-touring:** DTM, GTWC, Nürburgring 24h, NLS, Spa 24h, Bathurst 12h
- **two-wheels:** MotoGP/500cc, SBK, Isle of Man TT
- **rally:** WRC events, champions, manufacturers, co-drivers, Dakar
- **technical:** aero, suspension, tyres, powertrain, vehicle dynamics (oversteer,
  understeer), data/telemetry, engineering terms (Wikipedia categories plus Wikidata)
- **sim-racing:** titles, studios, hardware brands, esports champions, sim-only tracks
- **tracks-events:** circuits by country or feature, corners, lap records, famous
  incidents, flags and rules, drivers across series

**Interfaces:** Consumes the recipe contract and `src` from Tasks 4–5. Produces ≥15
recipes per group (≥4 easy, ≥6 mid, ≥4 deep).

- [ ] **Step 1:** For each recipe, run `npm run smoke -- <recipeId>`. It must resolve
  with 8–600 answers for 3 seeds, and spot-checked answers must be factually correct for
  the prompt.
- [ ] **Step 2:** Prompts are unambiguous, start "Name a…/Name an…", and state any
  constraint (years, series) explicitly.
- [ ] **Step 3:** `docs/research/<group>.md` lists each recipe, its source, typical
  answer count, an example easy answer and gem, and known caveats.
- [ ] **Step 4:** `npm test` still passes (the registry test checks every recipe has
  the fields, a unique id and a valid group/difficulty).
- [ ] **Step 5:** Commit `feat(recipes): <group> recipes`.

### Task 7: CLI client

**Files:** Create `cli/play.mjs`. Test: `tests/cli.test.mjs` (spawns `--json` with a fake
registry through the `ELEVENTENTHS_FAKE=1` env var).

**Interfaces:** Consumes the engine API. JSON protocol (one JSON object per stdout line;
one answer per stdin line):
- `{"type":"start","code","track","rounds"}`
- `{"type":"round","index","total","prompt","series","difficulty"}`
- answer line → `{"type":"rejected","input","attemptsLeft"}` (3 attempts per round; an
  empty line passes), or
  `{"type":"reveal","index","input","tier","points","answer","corrected","fact","sample":{tierId:[answers…]}}`
- `{"type":"result","score","lapMs","lap","tiers","resultCode","share"}`

Flags: `--date`, `--code`, `--name`, `--json`. Interactive mode uses `readline` with a
visible countdown.
- [ ] **Steps:** failing test (a fake 2-round game: one right answer, one pass → result
  tiers `[x,0]`) → implement → PASS → commit `feat(cli): terminal and JSON clients`.

### Task 8: Pixel art, font and rendering

**Files:** Create `src/ui/render/palette.mjs`, `font.mjs` (5×7 bitmap glyphs A–Z 0–9
and punctuation), `sprites.mjs` (pixel matrices: open-wheel, prototype, GT, touring,
bike, rally car, AI car, tyre wall, flag, marshal, spark, smoke), `road.mjs`
(pseudo-3D road with curves per sector), `tracks-art.mjs` (8 outline polylines keyed by
`TRACKS` ids), `scene.mjs`, `effects.mjs` (one per tier: barriers spin and impact,
oversteer slide and smoke, yellow flag, green, latebraker overtake, purple flash,
eleven gold banner). Create `scripts/art-check.mjs` (Playwright screenshots of each
effect to `output/art/`).

**Interfaces:** Produces
`createScene(canvas, {track, series}) → { setSpeed(0..1), setSector(i,n), playTier(tierId) → Promise, setTowerColors(tierIds), destroy() }`.
Internal resolution 320×180, `image-rendering: pixelated`, original 16-colour palette,
respects `prefers-reduced-motion` and a `reducedMotion` option.
- [ ] **Steps:** build → `node scripts/art-check.mjs` writes 7 effect screenshots and
  8 track minimaps → review them visually → commit `feat(ui): 8-bit renderer and sprites`.

### Task 9: Audio

**Files:** Create `src/ui/audio.mjs`.

**Interfaces:** `createAudio() → { unlock(), engine(speed0..1), stopEngine(), tick(secondsLeft), tier(tierId), jingle('start'|'finish'), setMuted(bool), muted }`.
Web Audio square and triangle waves with no files. Nothing plays before `unlock()` (a
user gesture).
- [ ] **Steps:** implement → a Playwright check runs `OfflineAudioContext` renders of
  each tier sting with no clipping (peak < 1.0) → commit `feat(ui): chiptune audio`.

### Task 10: Game UI, sharing and party modes

**Files:** Create `index.html`, `styles.css`, `src/ui/app.mjs` (hash router + state),
`src/ui/storage.mjs`, and `src/ui/screens/`: `title.mjs`, `warmup.mjs`, `sector.mjs`,
`flag.mjs` (results and share), `builder.mjs` (build a challenge), `racenight.mjs`
(hot-seat), `tower.mjs` (timing tower), `garage.mjs` (stats), `settings.mjs`,
`about.mjs`. Create `scripts/ui-check.mjs`.

**Interfaces:**
- Consumes the engine API, `createScene`, `createAudio`, and the result and challenge codes.
- Routes: `#` (title), `#d=`, `#c=`, `#r=`, `#tower=<codes joined by ,>`, `#night`,
  `#build`, `#garage`, `#settings`, `#about`.
- `storage.mjs`:
  - `loadSettings / saveSettings` (`mute`, `reducedMotion`, `name`, `showAnswersInShare`)
  - `history.add(entry) / history.list()`, entry `{challenge, date, track, lapMs, tiers}`
  - `history.stats() → {streak, best, tierCounts, byGroup}`
  - `exportCode() / importCode(str)`
  - `friends.add(resultCode) / friends.list(challenge)` (results collected from opened
    `#r=` links)
  - `sessionCache.get / set(challengeCode)` for resolved rounds
- Sector flow: 3 s preview → input with timer → reject/retry → reveal (tier, points,
  fact, expandable answers by tier) → next. A daily is playable once per day; replays
  are practice and are not recorded.
- Race night: 2–8 players. Per sector: curtain "Pass to <name>" → that player's input,
  hidden from the others → after all have answered, a sector reveal of everyone →
  final podium plus one combined share text. Collisions toggle (identical matched
  answers halve the points for both).
- Errors: a `RedFlagError` or offline state shows a "Red flag" screen with Retry; an
  invalid code shows "That link looks damaged".

- [ ] **Step 1:** Implement the screens.
- [ ] **Step 2:** `scripts/ui-check.mjs` (Playwright, routes `fetch` to the recorded
  fixtures in `tests/fixtures/`):
  - plays a daily at 1280×800 and 390×844 (typing a known answer, a wrong one and a
    pass), reaches the flag screen and reads the share text
  - opens the `#r=` link from it in a new page, plays, and sees both rows in the tower
  - runs a 2-player race night with a collision
  - loads `#r=garbage` and sees the damaged-link message

  Screenshots go to `output/ui/`.
- [ ] **Step 3:** Run it → all checks pass. Review the screenshots.
- [ ] **Step 4:** Commit `feat(ui): game screens, sharing, race night, tower`.

### Task 11: Local run and free deploy

**Files:** Create `scripts/serve.mjs` (zero-dependency static server, port 5173,
correct MIME types for `.mjs`), `.github/workflows/pages.yml` (on push to `main`:
`npm test`, then upload the repo root with `actions/upload-pages-artifact` +
`actions/deploy-pages`), `.nojekyll`, `README.md` (play, run locally, deploy, share
codes, data sources and attribution, how to add a recipe).
- [ ] **Steps:** `npm start` serves the game, and `curl localhost:5173/` returns HTML →
  `npm test` passes → commit `chore: local server, Pages deploy, README`.

### Task 12: Beta test with personas and fix

**Files:** Create `docs/beta/<persona>.md` and `docs/beta/summary.md`.
- [ ] **Step 1:** Six agents play 3 different dates (plus one custom challenge each)
  through `cli/play.mjs --json`, answering in character only from knowledge that fits
  their persona (Rookie, Weekend fan, Sim racer, Paddock veteran, Race engineer, Pedant).
- [ ] **Step 2:** Each report covers: prompts that were unfair or ambiguous, correct
  answers that were rejected (and why), wrong answers that were accepted, tier fairness,
  facts learned, and a fun score from 1 to 10 at their level.
- [ ] **Step 3:** Triage into `docs/beta/summary.md`. Fix recipes, aliases and matching,
  dropping recipes that can't be fixed.
- [ ] **Step 4:** `npm test` and `npm run smoke` pass. Commit `fix: beta test findings`.

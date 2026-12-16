# ElevenTenths — design

Date: 2026-12-11 · Status: approved in conversation ("Start building")

## 1. Intent

A daily, open-answer racing trivia game in the spirit of Krillion's "rare answer"
format, with original 8-bit graphics. It is for the owner and their friends, who range
from people just getting into racing to veterans and race engineers.

Success means three things:
- **Test your racing knowledge.** Obscure correct answers score more.
- **Party game.** Friends play together on one device, or apart, and compare results.
- **Learn something.** Every answer reveal teaches one fact.

### Goals
- Seven open-answer prompts a day that are the same for everyone, plus custom challenges.
- Categories: F1, WEC, IMSA, DTM, GTWC, ELMS, ALMS, NLS, MotoGP, SBK, WRC (and others such
  as IndyCar), technical, sim racing, tracks, events, drivers, incidents and lap times.
- **No stored answer key.** Answers and rarity come from live public data at play time,
  so the content stays evergreen.
- **Headless core.** One engine module runs in the browser, in a terminal CLI and in test
  agents. It caches very little: the current challenge's resolved answers, for one session.
- Free: runs locally and deploys to GitHub Pages with no backend.

### Non-goals (v1)
- Accounts, servers, databases, global leaderboards, anti-cheat.
- AI or LLM judging at play time (no API keys, no cost).
- Recreating Krillion's name, art, sounds or look. Everything here is original.

### Anti-goals (a failure even if it technically works)
- Prompts that are ambiguous or factually wrong, or that reject correct answers.
- A game only experts enjoy. A rookie must always have a scoring answer available.
- Slow rounds. All network work happens before the timer starts.

## 2. Approaches considered
| | Approach | Trade-off | Decision |
|---|---|---|---|
| A | Static site; the engine fetches live public data in the browser | Free, no server, evergreen. Depends on public API uptime. Answers are visible in dev tools. | **Chosen.** The owner accepts the cheating risk among friends. |
| B | An LLM generates and judges rounds | Best coverage of fuzzy topics, but costs money, grades inconsistently and hallucinates | Rejected |
| C | A plus a Cloudflare Worker relay | Hides answers and caches for 24 h, but needs an account and a deploy step | Deferred. A can migrate to it later |

## 3. Game design: "Hot Lap"

The day's challenge is one qualifying lap of a pixel track. Each of the 7 prompts is a
sector (count configurable for custom challenges, 3–10). The player types answers. The
answer set for each prompt is fetched live, and every accepted answer gets a tier:

| Pts | Tier | Emoji | Meaning / effect |
|---|---|---|---|
| 0 | Into the Barriers | 💥 | miss or timeout. The car spins into the tyre wall and limps on |
| 10 | Yellow Sector | 🟨 | the obvious answer (most popular) |
| 15 | Oversteer | 🌀 | "too clever": the trendy pick everyone reaches for. The car slides sideways |
| 30 | Green Sector | 🟩 | solid |
| 60 | Late Braker | 💨 | uncommon. Overtakes an AI car |
| 85 | Purple Sector | 🟪 | deep cut. Purple flash |
| 100 | Eleven Tenths | ✨ | the gem: the least-known valid answer. Gold banner and a fact |

- **Timing:** a 3 s preview, then 25 s to answer (configurable: 15/25/40 s/untimed).
  A rejected answer can be retried while time remains. When time runs out, text left in
  the box is checked once.
- **Lap time:** `lap = trackRef × (1 + 0.25 × (1 − score/maxScore))`. A perfect run
  equals the track's reference time and 0 points is +25 %. `trackRef` is a cosmetic
  constant in the UI's track list (not trivia data).
- **Reveal:** after each sector, show the tier, the points, a one-line fact (Wikipedia
  summary sentence for the answer given, or for the gem), and an expandable list of
  answers grouped by tier. This is the learning moment.
- **Answer matching:** normalize case, accents and punctuation. Accept aliases (Wikidata
  altLabels, Jolpica surname or code, known nicknames supplied by the recipe) and allow
  typos by Levenshtein distance (0 for <4 chars, 1 for <8, else 2). An ambiguous surname
  ("Verstappen") resolves to the *more popular* match, so you can't farm points by being
  vague.
- **Day selection:** the date seed (UTC midnight; everyone shares one puzzle) picks 7
  recipes, sorted easy → deep: 2 easy, 3 mid, 2 deep, with at most one recipe per
  category group and one track of the day. If a recipe fails to resolve (fetch error, or
  fewer than 8 answers), the seed picks the next candidate in seeded order, so everyone
  still gets the same substitute.

### Party and sharing (as versatile as possible, no server)
Everything is encoded in the URL fragment (`#…`), so links work on GitHub Pages, on
`localhost` and offline-copied builds alike.

- **Daily:** `/#d=2026-12-11`, or the bare URL for today.
- **Custom challenge:** `/#c=CODE`. The code packs version, seed, category mask,
  difficulty mix, round count and timer. A "Build a challenge" screen creates it, and
  anyone who opens the link gets the identical prompts.
- **Result link:** `/#r=CODE`. Packs the challenge code, player name (≤12 chars),
  per-sector tier indices and an optional opt-in answer list. A friend who opens it sees
  "Nhat — 1:31.204 at Suzuka · race them", plays the same prompts, and then sees both
  results side by side. The web app appends `&k=<tag>` (a random per-lap tag, 4–16
  lowercase alphanumerics) so a player can recognise their own result; every decoder
  ignores anything after the first `&` following the code, and untagged codes stay valid.
- **Share text:**
  `ElevenTenths 2026-12-11 · Suzuka 1:31.204\n🟪🟩🟨💥🟩🌀✨\n<result link>`. It never
  spoils answers unless the player opts in.
- **Timing tower (compare):** paste any number of result links or codes, or collect them
  automatically when you open friends' result links. Shows a leaderboard by lap time with
  per-sector colours.
- **Race night (same device, hot-seat):** 2–8 named players. Each sector is played by
  each player in turn behind a "pass the device to X" curtain, then a sector reveal shows
  everyone's tiers, and a podium closes the night. Optional "Collisions" rule: if two
  players give the same answer in a sector, both lose half points.
- **Separate devices, same room:** everyone opens the same challenge link, plays at once,
  and pastes result links into a group chat or the timing tower.
- **CLI interop:** the terminal client produces and reads the same codes.

### Personal stats (local only)
`localStorage` holds settings plus a compact history list (date, challenge code, lap,
tiers, track). From it the game derives the streak, best laps, tier counts and strongest
or weakest category. History can be exported and imported as a code. No answers are
stored.

## 4. Data engine (headless)

### Recipes: the only content, written as code
```js
export default {
  id: 'f1-winner-for-team', group: 'open-wheel', series: 'F1',
  difficulty: 'easy' | 'mid' | 'deep',
  params(rng) { return rng.pick([{ id:'williams', name:'Williams' }, …]) }, // small fixed lists OK
  prompt: p => `Name a driver who won an F1 Grand Prix for ${p.name}`,
  async resolve(p, src) { /* query live sources */ return [{ answer, aliases, wiki }] },
}
```
Parameter lists (team names, circuits, years) are recipe inputs, not an answer key.

### Sources (all CORS-enabled, keyless; verified 2026-12-11)
| Source | Use |
|---|---|
| Jolpica F1 `api.jolpi.ca/ergast/f1` | F1 results, winners, poles, fastest laps, lap times, pit stops. Drivers include their Wikipedia URL |
| OpenF1 `api.openf1.org/v1` | 2023+ race control (flags, penalties, incidents), stints, laps |
| Wikidata SPARQL `query.wikidata.org` (+ `www.wikidata.org` API) | Other series: winners, champions, circuits, manufacturers, aliases, `wikibase:sitelinks` |
| Wikipedia MediaWiki API `en.wikipedia.org/w/api.php` | Category members (technical, sim racing, terms), summaries, **batch pageviews** (`prop=pageviews`, 50 titles/request) |
| Wikimedia REST pageviews `wikimedia.org` | Per-article monthly views (fallback) |

Node clients send `User-Agent: ElevenTenths/<ver> (+https://github.com/nhatxart/ElevenTenths)`.
Browsers send the `Api-User-Agent` header to Wikimedia hosts. Every fetch has an 8 s
timeout and one retry.

### Rarity: computed, never stored
1. Popularity = 30-day enwiki pageviews from the batched `prop=pageviews`, falling back to
   Wikidata sitelinks.
2. Rank answers by popularity, highest first. Top 20 % → Yellow. Next 30 % → Green.
   Next 25 % → Late Braker. The remaining bottom 25 % → Purple. The single
   least-popular answer that has a Wikipedia summary → Eleven Tenths.
3. **Oversteer**: answers in the top 40 % whose recent pageviews are far above what their
   sitelinks predict (trending hype). Up to 2 per set, only when sitelinks are available.
4. Answers with no popularity signal count as Purple.

Tiers may drift slightly from day to day as pageviews move. That's accepted, and it's
part of "evergreen".

### Cache
Resolved answers for the current challenge live in memory, mirrored to `sessionStorage`
under the challenge code (tens of KB at most) so a page reload doesn't refetch. Nothing
else is cached. The UI pre-resolves all rounds behind a "warming the tyres…" loader
before the lap starts.

### Public API of the engine (`src/engine/index.mjs`)
- `challengeFor({ date } | { code })` → `{ code, seed, settings, track }`
- `planRounds(challenge)` → the ordered candidate recipes with filled-in prompts (sync,
  no network)
- `resolveChallenge(challenge, { fetch })` → resolved rounds `[{ prompt, recipeId,
  answers:[{answer, aliases, tier, points, wiki, fact?}] }]`
- `judge(round, input)` → `{ ok, answer, tier, points, corrected }`
- `encodeResult` / `decodeResult` / `encodeChallenge` / `decodeChallenge`
- `lapTime(score, max, track)`, `shareText(result)`

`fetch` is injectable, so tests use recorded fixtures and agents use live data.

## 5. Presentation
- Canvas at a 320×180 internal resolution, scaled with `image-rendering: pixelated`.
  Original 16-colour palette.
- Main screen (sketch):
```
┌──────────────────────────────────────────────┐
│ SUZUKA ▸ S3/7   LAP 0:48.211   ▓▓▓▓▓░░ 14s  │  HUD
│        ~~~ pseudo-3D road, curves ~~~       │
│     [AI car]        ▄██▄  (player car)      │  scene: crash/slide/flash per tier
├──────────────────────────────────────────────┤
│ WEC · MID                                    │
│ Name a manufacturer that won Le Mans overall │  prompt card (HTML)
│ [ type your answer…              ] [ GO ]   │
└──────────────────────────────────────────────┘
 timing tower ▸ S1 🟪 S2 🟩 S3 …                 mini track map with car dot
```
- Sprites are generated from pixel matrices in code: cars per series (open-wheel,
  prototype, GT, touring, motorbike, rally car), AI cars, tyre walls, flags, marshals,
  sparks and smoke. There are 8 track outlines as polylines (cosmetic). The fonts are a
  hand-drawn 5×7 bitmap font in code for the canvas, plus an OFL pixel font (vendored,
  licence included) for HTML.
- Sound: synthesized with Web Audio square and triangle waves. Engine pitch follows
  speed. There are tier stings and countdown beeps, plus a mute toggle.
- Accessibility: tiers use symbols as well as colour, there's a reduced-motion setting,
  everything works by keyboard, and feedback is available as text.
- Screens: Title → (Daily | Build a challenge | Race night | Timing tower | Garage
  (stats) | Settings | About & sources). Then Warm-up → Sector ×N (preview → answer →
  reveal) → Chequered flag (lap, tower, share).

## 6. Repository layout
```
index.html, styles.css
src/engine/   seed, codes, match, rarity, sources/*, recipes/<group>/*.mjs, index
src/ui/       app, screens, render (canvas), sprites, tracks, font, audio, storage
cli/          play.mjs (interactive + --json for agents), preview.mjs (QA, spoilers)
tests/        node:test unit tests + recorded fixtures
scripts/      serve.mjs (zero-dep static server), smoke.mjs (resolve every recipe live)
docs/         specs, plans, research notes, beta-test reports
```
No build step and no runtime dependencies: native ES modules. `npm start` serves the
game locally (ES modules don't load over `file://`). Node 22+.

## 7. Process (agents)
1. **Research** (parallel, one agent per group): open-wheel (F1, IndyCar); endurance
   (WEC, IMSA, ELMS, ALMS, Le Mans); GT/touring (DTM, GTWC, NLS); two wheels (MotoGP,
   SBK); rally (WRC); technical; sim racing; tracks, events, drivers and incidents.
   Each delivers 15–25 recipes with **live-verified** queries, difficulty tags and
   answer-count checks.
2. **Build**: engine, UI and game, art, audio.
3. **Beta test**: persona agents play the real game via `cli/play.mjs --json`:
   - Rookie (Drive to Survive), Weekend fan (F1/MotoGP), Sim racer (iRacing/ACC)
   - Paddock veteran (WEC/NLS/WRC), Race engineer (technical)
   - Pedant (fact-checks accepted answers)

   They report unfair prompts, wrongly accepted or rejected answers, and fun at their
   level. Recipes that fail are fixed or dropped.
4. **Deploy**: GitHub Pages from the repo (Actions workflow publishing the repo root),
   plus local `npm start`.

## 8. Builder's calls (marked as mine)
- UTC midnight as the daily boundary.
- Percentile tier cut-offs and the Oversteer heuristic. Tune after beta.
- Lap-time formula and track reference times.
- Hot-seat "Collisions" rule is off by default.
- QR codes, a PWA/offline install and the relay (C) are deferred to later.

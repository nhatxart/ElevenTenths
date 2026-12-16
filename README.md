# ElevenTenths

**Hot Lap** is an original 8-bit racing trivia game. Every day there is one
qualifying lap made of 7 sectors. Each sector is an open question about motorsport
("Name a driver from Finland who has entered an F1 Grand Prix"). Type any correct
answer; the rarer the answer, the more it scores. Your points set your lap time.

It is free, has no accounts, no ads and no server. It runs entirely in your browser.

## How to play

1. Open the game and press start on the daily lap (the daily changes at 00:00 UTC).
2. Each sector shows its prompt for 3 seconds, then you have 25 seconds to answer.
   Accents, partial names and nicknames work ("raikkonen", "Checo"). A wrong answer
   can be retried while the clock runs.
3. Scoring tiers, rarest answers score most:

   | Tier | Points |
   |------|--------|
   | Barriers 💥 | 0 |
   | Yellow 🟨 | 10 |
   | Oversteer 🌀 | 15 |
   | Green 🟩 | 30 |
   | Late braker 💨 | 60 |
   | Purple 🟪 | 85 |
   | Eleven ✨ | 100 |

4. Your total sets your lap time: a perfect lap equals the track reference time, and
   zero points is 25% slower.

## Sharing and race night

- **Share your lap**: the result screen gives you a text block with your tier emoji
  and a link. Friends who open it race the same prompts, and their results appear in
  your timing tower.
- **Challenge a friend / build a challenge**: choose categories, sectors and timer,
  and send the link. Challenge and result codes are self-contained in the URL.
- **Race night**: 2 to 8 drivers on one device, passing it round each sector. An
  optional Collisions rule gives identical answers half points.

## No stored answer key

There is no answer database in this repository. Each question is a small "recipe"
that is turned into a question and a full answer set at play time from live public
data, so the answers are always current and nobody can read them out of the code.
The daily challenge is picked deterministically from the UTC date, so everyone gets
the same lap. If a data source is slow or down, the game quietly swaps in the next
candidate question; if everything fails you get a "Red flag" retry screen.

Data comes from:

- [Jolpica F1 API](https://github.com/jolpica/jolpica-f1) (F1 results)
- [OpenF1](https://openf1.org/) (race control data)
- [Wikidata](https://www.wikidata.org/) (structured data)
- [Wikipedia](https://en.wikipedia.org/) (categories, article text, pageviews for rarity)

## Run it locally

Needs Node 22 or newer. No install step, no dependencies.

```sh
npm start        # serves http://localhost:5173/
npm test         # runs the offline test suite
```

Open the URL the server prints (`http://localhost:5173/` by default; `--port N` picks
another port). The server listens on this computer only. To let friends on the same
Wi-Fi play from your machine, run `npm start -- --host 0.0.0.0`: it then also prints
the address to open on their phones, and serves the game to your whole network, so
stop it when you are done.

For an offline demo with canned data, add `?fixture=1` to the URL
(`http://localhost:5173/?fixture=1`). The prompts and answers are fake, and laps
played that way are saved in this browser's garage like any other, so use a private
window if you want to keep your real history clean. It only works from a local
checkout; see "Deploying" below.

## For agents: the CLI

The same engine runs in Node, so agents and scripts can play without a browser.
(In a proxied sandbox, prefix commands with `NODE_USE_ENV_PROXY=1`.)

```sh
npm run play -- --name Ada                 # today's lap in the terminal
npm run play -- --date 2026-12-11 --json   # JSON-lines machine interface
npm run play -- --code <challenge-code>    # a shared challenge
npm run preview -- --date 2026-12-11 --answers   # inspect a day's prompts and answer sets
npm run smoke -- open-wheel                # resolve recipes against live sources
```

## Adding a recipe

Recipes live in `src/engine/recipes/<group>/`. A recipe is one file exporting
`{ id, group, series, difficulty, params(rng), prompt(p), explain(p), resolve(p, src) }`,
where `resolve` returns 8 to 600 answers (`{ answer, aliases?, wiki? }`) fetched live
through `src`. Add the file, import it in that group's `index.mjs`, then run
`npm run smoke -- <recipe-id>` against the live sources and `npm test`.

## Deploying to GitHub Pages

The workflow in `.github/workflows/pages.yml` runs `npm test` on every push to
`main`, and if it passes publishes the site.

1. Push the repository to GitHub.
2. Go to **Settings, Pages, Source: GitHub Actions**.
3. Push to `main` (or run the workflow manually from the Actions tab).
4. After the first deploy, the site URL appears under Settings, Pages, normally
   `https://<owner>.github.io/<repo>/`.

The workflow publishes only `index.html`, `styles.css`, `src/` and `assets/`.
`tests/` (including the `?fixture=1` offline fixture), `cli/`, `scripts/` and `docs/`
are not deployed, so `?fixture=1` is a local-development feature only: on the
deployed site the parameter is harmless, and the game quietly uses live data.

## Credits and licences

- Code and pixel art: original, GPL-3.0 (see `LICENSE`).
- Wikipedia text and data: CC BY-SA 4.0.
- Wikidata: CC0.
- Jolpica F1 API and OpenF1: used as public data services, with thanks.
- Fonts [Press Start 2P](assets/fonts/PressStart2P-OFL.txt) and
  [VT323](assets/fonts/VT323-OFL.txt): SIL Open Font License 1.1.

ElevenTenths is an unofficial fan project and is not affiliated with any series,
team or rights holder.

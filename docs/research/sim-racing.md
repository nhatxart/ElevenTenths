# sim-racing recipes

Source for every recipe: Wikidata SPARQL (video games, Q7889, with genre racing video game
Q860750 or a subclass, English Wikipedia article required, ordered by sitelinks, LIMIT 590).
Shared helper: `src/engine/recipes/sim-racing/_helpers.mjs`. Publisher / developer / platform
are matched by English Wikipedia title (no hard-coded QIDs); series and genre use verified QIDs.

| id | difficulty | example prompt | typical n | easy answer / gem | caveats |
|---|---|---|---|---|---|
| sim-racing-game-in-series | easy | Name a video game in the Gran Turismo series | 11-24 (GT 11, Ridge Racer 15, Test Drive 16, F1 16, NFS 24) | Need for Speed Underground / Gran Turismo 5 Prologue | Series lists are Wikidata P179; GT lists only 11 titles so mainline games like Gran Turismo 7 may be missing |
| sim-racing-game-by-publisher | easy | Name a racing video game published by Sega | 31-72 | Mario Kart 8 (Nintendo) / Virtua Racing | Publisher P123 completeness varies; Nintendo query occasionally times out under load |
| sim-racing-game-for-platform | mid | Name a racing video game released for the PlayStation 2 | 57-246 | Gran Turismo 4 / Supercross, Whiteout | Platform P400 includes ports; slower platforms (Xbox 360, N64) were dropped as they flirted with the 8 s limit |
| sim-racing-game-by-developer | mid | Name a racing video game developed by Eutechnyx | 11-36 | Need for Speed titles (Criterion) / Suzuki Alstare Extreme Racing | Developers chosen only if verified at 8+ games; Codemasters is slow (about 8 s once) |
| sim-racing-game-by-genre | easy | Name an arcade racing game | 29-39 | Mario Kart (kart) / Smurfs Kart | Only kart and arcade racing have 8+ articled games; rally/futuristic genres were too thin in Wikidata |
| sim-racing-game-by-decade | mid | Name a racing video game first released in the 1990s | 95-212 | Need for Speed II / Wave Race | Sitelink floor (9, or 3 for the 1980s) keeps it under 600 and fast; 2000s is the slowest |
| sim-racing-game-sim-racing | deep | Name a video game classed as a sim racing title | 60 | Gran Turismo / X Motor Racing | Wikidata genre tag only covers about 60 titled games; iRacing, rFactor etc. may be missing |
| sim-racing-game-minor-series | deep | Name a video game in the F-Zero series | 9-11 | Asphalt 8 / F-Zero | Series with fewer than 8 articled entries were dropped |
| sim-racing-studio-racing-games | mid | Name a studio that has developed a well-documented racing video game | 17 (sitelinks >= 25) | Codemasters / Firemonkeys Studios | Developers of racing games with 25+ language editions |
| sim-racing-studio-sim-racing | deep | Name a studio that has developed a sim racing video game | 25 | Polyphony Digital / Ratbag Games | Depends on the same sim racing genre tag |

## Topics probed but not built
- Sim hardware brands, esports champions and GT Academy graduates: no usable Wikidata
  modelling found (labels and categories sparse), and the Wikipedia API rate-limited probing; dropped.
- Fictional tracks: not modelled in Wikidata in a queryable way.

## General caveats
- The Wikidata Query Service was heavily loaded by other agents; occasional timeouts or bad JSON
  appeared on single queries (transient, a re-run succeeds).

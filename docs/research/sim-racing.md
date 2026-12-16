# sim-racing recipes

Source for every recipe: Wikidata SPARQL (items with P31 video game Q7889 (or subclass) and
genre racing video game Q860750 (or subclass), P136; English Wikipedia article required;
ordered by sitelinks). P31 is required, otherwise franchise items ("Mario", "Need for Speed")
and hoaxes slip in. The English label is optional (Test Drive Unlimited has none): the
Wikipedia title is the answer and the label is an alias. Publisher / developer / platform are matched by English
Wikipedia title (no hard-coded QIDs); series and genre use verified QIDs.
Shared helper: `src/engine/recipes/sim-racing/_helpers.mjs`.

Noise control: games tagged first-person shooter or racing management are excluded in the
query; a short curated title blocklist removes known mis-tagged items (Rage, Batman titles,
Total Recall, Planet 51, Motorsport Manager, Kirby's Dream Buffet, Neighbours
from Hell, non-racing Star Wars games); per-param excludes handle Wikidata errors
(Crash Team Racing Nitro-Fueled is not Sega-published; Wikidata's own arcade platform data is trusted, so Tux Racer and Excitebike (both listed with the arcade platform) stay).

| id | diff | example prompt | typical n | easy answer / gem | caveats |
|---|---|---|---|---|---|
| sim-racing-game-in-series | easy | Name a video game in the Gran Turismo series | GT 9-10, Ridge Racer 15, Test Drive 16, Codemasters/EA F1 16, NFS 24 | Need for Speed: Most Wanted / Gran Turismo 5 Prologue | GT = Wikidata series plus racing games whose English title starts with "Gran Turismo", minus Tourist Trophy and Concept editions. Colin McRae Rally and Dirt added (14). "Codemasters/EA F1" is the Codemasters-era series item |
| sim-racing-game-by-publisher | easy | Name a racing video game published by Sega | Nintendo 51, Sega 69, Namco 31, THQ 37, Codemasters 39, EA 71 | Mario Kart 8 / Buggy Run | Publisher P123 completeness varies; Wikidata's wrong Sega credit for CTR Nitro-Fueled is excluded |
| sim-racing-game-for-platform | mid | Name a racing video game released for the PlayStation 2 | 57-297 | Gran Turismo 4 / Supercross | Platform P400 includes ports. Dropped Xbox 360, Wii (slow) and Commodore 64 (noisy) |
| sim-racing-game-by-developer | mid | Name a racing video game developed by Polyphony Digital | 11-36 | Gran Turismo 4 / Jambo! Safari | Eutechnyx dropped (slow); Codemasters can be slow under load |
| sim-racing-game-by-genre | easy | Name a kart racing game / Name a racing video game released in arcades | kart 29, arcade 120, off-road 14 | Mario Kart 8 / Wasteland Racers 2071 | "Arcade" = racing game with the arcade-cabinet platform (Out Run, Daytona USA, Sega Rally, Ridge Racer, Cruis'n USA) |
| sim-racing-game-by-decade | mid | Name a racing video game first released between 2000 and 2004 | 102-365 | Need for Speed: Underground / obscure indies | Earliest release date per game (ports and re-releases do not count). Seven fixed periods (1970-89, then 5-year blocks); no sitelink floor and no cut. Popularity comes from sitelinks to skip pageview batches |
| sim-racing-game-sim-racing | deep | Name a sim racing video game | about 127 | Gran Turismo 5 / Rennsport | Wikidata sim racing tag (Q1417032) plus the video games in Wikipedia's "Racing simulators" category (the genre's P910 main category), resolved by title in chunks of 40. Arcade releases (P400 arcade, or arcade racing genre Q95124454) excluded, plus WEC Le Mans by title (arcade, unmarked in Wikidata). Both sources required. Borderline category picks kept as Wikipedia files them: Project Gotham Racing, NFS: Shift, Sega GT |
| sim-racing-game-minor-series | deep | Name an installment of the Asphalt racing franchise | 9-11 | Asphalt 8 / Top Gear Pocket 2 | Wipeout (10), MotoGP (10) and Hot Wheels (12) added; Burnout (9) and Forza Motorsport (8) left out as too close to the floor |
| sim-racing-studio-racing-games | mid | Name a studio that has developed a racing video game | about 419 | Codemasters / obscure studios | Every developer credited on a racing game, no floor; popularity from sitelinks |
| sim-racing-studio-sim-racing | deep | Name a studio that has developed a sim racing video game | about 25 | Codemasters / Studio 397 | Developers (P178) of the sim game set above that are racing specialists: racing games at least half of their developed video games, or at least 3 sim racing games (MicroProse). Removes Sega, EA, EA Orlando, Konami, Feral, Namco, Atari Games. Studios with no English article (Reiza Studios, SimBin, Studio 397) are kept under their English label, without a wiki page |

## Round 1 additions
- Cancelled or unreleased games (P31 Q61475894 or a subclass) are excluded from every game query
  and from the sim studio game set (Gran Turismo for Boys).
- `wp` encodes titles as Wikidata stores sitelinks (', &, ?, # percent-encoded), so
  apostrophe titles such as Hard Drivin' resolve.
- Sim studios: the developer and count queries run in parallel; the count query is a flat
  join capped at 150 rows, and a developer with no count fails the candidate. Live: 25
  studios in 2.3-6.0 s with the category cached (previously 8-10 s).

## Short names (beta fix wave)
Every game and studio set gets aliases from `addShortAliases`: English Wikidata alt labels
(AMS2, ACC, Sega Rally) and names derived from the title by `shortNames`: initialism of an
all-word name of 3+ words (ISI, RBR, LFS), "<Series> <n>" -> initials + n (GT7, GP4, RF2/rF2),
a short code before a subtitle colon (R4), and the name without a legal suffix (Kunos, Papyrus,
Reiza; not when the leftover is a generic word such as London, Human, Ocean, Evolution, Rage, Vivid, Gaia, Juice). A derived alias is dropped when another answer in the set has or derives the same text
(NFS in a Need for Speed set), and bare generic alt labels ("Race") are dropped. Games whose
titles clash once the parenthetical is dropped (Forza Motorsport 2005/2023) keep their full
Wikipedia title. "SVG" (a beta probe) is Shane van Gisbergen in a Supercars prompt, not sim
racing.

## Topics probed but not built
- Sim hardware brands, esports champions and GT Academy graduates: no usable Wikidata modelling found.
- Fictional tracks: not modelled in Wikidata in a queryable way.

## General caveats
- WDQS was heavily loaded by other agents; occasional timeouts or bad JSON appeared on single queries.
- WDQS quirk: a query with a VALUES-bound ?article plus rdfs:label returns nothing, so labels are avoided.

## Engine flag
`surnameAliases: false` is not on the branch yet, so game-title recipes do not set it.

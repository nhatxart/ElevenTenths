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
| sim-racing-game-in-series | easy | Name a video game in the Gran Turismo series | GT 9-10, Ridge Racer 15, Test Drive 16, Codemasters/EA F1 16, NFS 24 | Need for Speed: Most Wanted / Gran Turismo 5 Prologue | GT = Wikidata series minus Tourist Trophy and Concept editions, plus GT5/6/7/Sport looked up by title. "Codemasters/EA F1" is the Codemasters-era series item |
| sim-racing-game-by-publisher | easy | Name a racing video game published by Sega | Nintendo 51, Sega 69, Namco 31, THQ 37, Codemasters 39, EA 71 | Mario Kart 8 / Buggy Run | Publisher P123 completeness varies; Wikidata's wrong Sega credit for CTR Nitro-Fueled is excluded |
| sim-racing-game-for-platform | mid | Name a racing video game released for the PlayStation 2 | 57-297 | Gran Turismo 4 / Supercross | Platform P400 includes ports. Dropped Xbox 360, Wii (slow) and Commodore 64 (noisy) |
| sim-racing-game-by-developer | mid | Name a racing video game developed by Polyphony Digital | 11-36 | Gran Turismo 4 / Jambo! Safari | Eutechnyx dropped (slow); Codemasters can be slow under load |
| sim-racing-game-by-genre | easy | Name a kart racing game / Name a racing video game released in arcades | kart 29, arcade 120 | Mario Kart 8 / Wasteland Racers 2071 | "Arcade" = racing game with the arcade-cabinet platform (Out Run, Daytona USA, Sega Rally, Ridge Racer, Cruis'n USA) |
| sim-racing-game-by-decade | mid | Name a racing video game first released between 2000 and 2004 | 102-365 | Need for Speed: Underground / obscure indies | Earliest release date per game (ports and re-releases do not count). Seven fixed periods (1970-89, then 5-year blocks); no sitelink floor and no cut. Popularity comes from sitelinks to skip pageview batches |
| sim-racing-game-sim-racing | deep | Name a sim racing video game | about 70 | Gran Turismo Sport / X Motor Racing | Wikidata sim racing tag plus a supplementary name list (rFactor, Project CARS (video game), Assetto Corsa, GT1-GT7, Automobilista 2, iRacing, Richard Burns Rally...) resolved live by Wikipedia title (percent-encoded); unresolved names are skipped. Automobilista 1 has no English article |
| sim-racing-game-minor-series | deep | Name an installment of the Asphalt racing franchise | 9-11 | Asphalt 8 / Top Gear Pocket 2 | Series with fewer than 8 articled entries dropped (Burnout, Wipeout, FlatOut, WRC, TrackMania, Forza, MotoGP) |
| sim-racing-studio-racing-games | mid | Name a studio that has developed a racing video game | about 419 | Codemasters / obscure studios | Every developer credited on a racing game, no floor; popularity from sitelinks |
| sim-racing-studio-sim-racing | deep | Name a studio that has developed a sim racing video game | about 28 | Polyphony Digital / Ratbag Games | Same sim racing tag plus the supplementary name list; Hella, Bill Gates and Neil Konzen excluded as mis-linked or non-studios |

## Topics probed but not built
- Sim hardware brands, esports champions and GT Academy graduates: no usable Wikidata modelling found.
- Fictional tracks: not modelled in Wikidata in a queryable way.

## General caveats
- WDQS was heavily loaded by other agents; occasional timeouts or bad JSON appeared on single queries.
- WDQS quirk: a query with a VALUES-bound ?article plus rdfs:label returns nothing, so labels are avoided.

## Engine flag
`surnameAliases: false` is not on the branch yet, so game-title recipes do not set it.

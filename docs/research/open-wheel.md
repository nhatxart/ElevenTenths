# open-wheel recipes (research notes, 2026-12-11)

Sources: Jolpica (Ergast-compatible F1 API) and Wikipedia categories. Jolpica 429s under bursts;
recipes retry with backoff (`_helpers.mjs`). OpenF1 and Wikidata recipes were not written (budget).

| id | diff | prompt example | source / query | typical n | easy answer | gem example | caveats |
|---|---|---|---|---|---|---|---|
| f1-winner-for-team | easy | Name a driver who won an F1 Grand Prix for McLaren | Jolpica `constructors/{id}/results/1/drivers` | 9-40 | Lewis Hamilton | (older one-win drivers) | existing; teams with >= 8 winners only |
| f1-winner-at-circuit | easy | ...won an F1 World Championship race at Monza | `circuits/{id}/results/1/drivers` | 17-41 | Ayrton Senna | one-off winners at Monza | 10 circuits verified |
| f1-world-champion | easy | ...won the F1 World Drivers' Championship | Wikipedia category "Formula One World Drivers' Champions" | 36 | Lewis Hamilton | Giuseppe Farina | category is current (includes Antonelli) |
| f1-driver-from-country | easy | Name a driver from Finland who has entered an F1 World Championship Grand Prix | category "<Demonym> Formula One drivers" | 9-100 | Kimi Raikkonen | Roelof Wunderink | includes non-qualifiers; 15 countries verified |
| f1-pole-sitter-at-circuit | mid | ...took pole position at Suzuka (1994 onwards) | `circuits/{id}/qualifying/1` | 9-18 | Michael Schumacher | one-pole drivers | qualifying data only from 1994 |
| f1-fastest-lap-at-circuit | mid | ...set the fastest race lap at Silverstone | `circuits/{id}/fastest/1/results` | 10-16 | Lewis Hamilton | 1950s-70s fastest-lap holders | fastest-lap coverage in older seasons varies |
| f1-podium-for-team | mid | ...finished on the podium ... for Williams | `constructors/{id}/results/{1,2,3}/drivers` | 16-59 | Nigel Mansell | single-podium drivers | 3-4 sequential calls (~1.5 s) |
| f1-constructor-race-winner | mid | Name a constructor (team) that has won an F1 World Championship Grand Prix | `results/1/constructors` | 47 | Ferrari | obscure 1950s-60s winners | engine-badged entries (e.g. Lotus-Climax) are separate answers |
| indycar-indy500-winner | mid | Name a driver who has won the Indianapolis 500 | category "Indianapolis 500 winners" | 77 | Helio Castroneves | Will Power-era / 1910s winners | category titles with "(racing driver)" are stripped |
| f1-win-from-grid-slot | deep | ...won an F1 Grand Prix after starting from P5 | `grid/{n}/results/1/drivers` | 20-36 | Lewis Hamilton | one-off winners | slots P3-P8 verified |
| f1-driver-for-both-teams | deep | ...started F1 Grands Prix for both Ferrari and McLaren | intersection of `constructors/{id}/drivers` | 9-13 | Fernando Alonso | minor drivers | 3 pairs verified; Ferrari-Lotus_F1 had only 1 shared so dropped |

## Notes
- Tier spread for Jolpica-backed recipes could not be confirmed: Wikipedia's pageview API returned 429
  for the whole verification window (shared sandbox IP), so every answer fell into the Purple tier and no
  gem fact was fetched. The category-based recipes got through intermittently and showed a full spread.
  Re-run `npm run smoke -- open-wheel` when Wikipedia is not throttling.
- Not done: OpenF1 race-control recipes (penalties/investigations), IndyCar champions, F2/F3 champions.

# open-wheel recipes (research notes, 2026-12-11)

Sources: Jolpica (Ergast-compatible F1 API) and Wikipedia categories. Jolpica 429s under bursts;
recipes retry with backoff (`_helpers.mjs`). OpenF1 is used by f1-penalised-driver-in-season.

| id | diff | prompt example | source / query | typical n | easy answer | gem example | caveats |
|---|---|---|---|---|---|---|---|
| f1-winner-for-team | easy | Name a driver who won an F1 Grand Prix for McLaren | Jolpica `constructors/{id}/results/1/drivers` | 9-40 | Lewis Hamilton | (older one-win drivers) | existing; teams with >= 8 winners only |
| f1-venue-grand-prix-winner | easy | ...won an F1 World Championship race at Monza | `circuits/{id}/results/1/drivers` | 17-41 (Monaco excluded: tracks-events) | Ayrton Senna | one-off winners at Monza | 10 circuits verified |
| f1-world-champion | easy | ...won the F1 World Drivers' Championship | Wikipedia category "Formula One World Drivers' Champions" | 36 | Lewis Hamilton | Giuseppe Farina | category is current (includes Antonelli) |
| f1-driver-from-country | easy | Name a driver from Finland who has entered an F1 World Championship Grand Prix | category "<Demonym> Formula One drivers" | 9-100 | Kimi Raikkonen | Roelof Wunderink | includes non-qualifiers; 15 countries verified |
| f1-pole-sitter-at-circuit | mid | ...took pole position at Suzuka (1994 onwards) | `circuits/{id}/qualifying/1`, plus `circuits/{id}/grid/1/results` for 1994+ races with no qualifying rows (2 calls, both required) | 9-18 | Michael Schumacher | one-pole drivers | Jolpica qualifying starts in 1994 and has gaps (Suzuka: none for 1996-99 and 2001, which dropped Jacques Villeneuve); grid 1 fills only those races, so a grid-penalty promotion never counts where qualifying exists |
| f1-fastest-lap-setter-at-circuit | deep | ...set the fastest race lap at Silverstone in an F1 Grand Prix since 2004 | `circuits/{id}/fastest/1/results`, season >= 2004 | 10-16 | Lewis Hamilton | one-off fastest-lap holders | Jolpica fastest-lap rank data only exists from 2004; a stray 1958/59 race is filtered out; deep since 2026-12-16 (fastest laps are rarely remembered; keeps the group at 3 deep after penalties moved to mid) |
| f1-podium-for-team | mid | ...finished on the podium ... for Williams | `constructors/{id}/results/{1,2,3}/drivers` | 16-59 | Nigel Mansell | single-podium drivers | 3 sequential calls (McLaren-Ford dropped) |
| f1-constructor-race-winner | mid | Name a constructor (team) that has won an F1 World Championship Grand Prix | `results/1/constructors` | 47 | Ferrari | obscure 1950s-60s winners | engine-badged entries (e.g. Lotus-Climax) are separate answers |
| indycar-indy500-winner | mid | Name a driver who has won the Indianapolis 500 | category "Indianapolis 500 winners" | 77 | Helio Castroneves | Will Power-era / 1910s winners | category titles with "(racing driver)" are stripped |
| f1-penalised-driver-in-season | mid | ...given a time, drive-through or stop-go penalty in an F1 session in 2024 | OpenF1 `race_control` (1 season-wide call, `PENALTY FOR CAR n (XXX)`), Jolpica `{year}/drivers` maps code to name/wiki | 19-21 | Lewis Hamilton | Zhou/Colapinto-type one-offs | 2023-25 only; time, drive-through and stop-go penalties from any session; grid-drop penalties are not in the feed; messages without a 3-letter code skipped; mid, not deep, because 19-21 of ~22 drivers qualify |
| f1-win-from-grid-slot | deep | ...won an F1 Grand Prix after starting from P5 | `grid/{n}/results/1/drivers` | 20-36 | Lewis Hamilton | one-off winners | slots P3-P8 verified |
| f1-driver-for-both-teams | deep | ...started F1 Grands Prix for both Ferrari and McLaren | intersection of `constructors/{id}/drivers` | 9-13 | Fernando Alonso | minor drivers | 3 pairs verified; Ferrari-Lotus_F1 had only 1 shared so dropped |

## Notes
- Tier spread for Jolpica-backed recipes could not be confirmed: Wikipedia's pageview API returned 429
  for the whole verification window (shared sandbox IP), so every answer fell into the Purple tier and no
  gem fact was fetched. The category-based recipes got through intermittently and showed a full spread.
  Re-run `npm run smoke -- open-wheel` when Wikipedia is not throttling.
- Indianapolis 500 rounds of 1950-60 (circuitId `indianapolis`, Jolpica counts them as championship rounds) are
  excluded from grid-slot and constructor-winner recipes. f1-winner-for-team is unaffected (checked: no listed team has an Indy win <= 1960).
- Jolpica links Tony Brooks to a disambiguation page; `_helpers.mjs` maps him to `Tony Brooks (racing driver)`. Other such links may exist.
- Ids renamed to avoid clashes with tracks-events (f1-winner-at-circuit, f1-fastest-lap-at-circuit).
- Not done: IndyCar/F2/F3 champions (Wikipedia category lookups were rate-limited).

Beta check (2026-12-16, Jolpica live): Kimi Antonelli is the 2026 World Champion (442 points after the last of 23 rounds) and Lewis Hamilton won the 2026 Barcelona Grand Prix for Ferrari, so both pool entries are correct. Every open-wheel and tracks recipe reads Jolpica `results`, `qualifying` or `grid`, which hold Grand Prix data only; sprint results sit under a separate `sprint` path that no recipe reads (a test checks this).

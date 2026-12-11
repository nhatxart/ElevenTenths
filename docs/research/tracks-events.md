# tracks-events recipes

Verified live 2026-12-11. 8 recipes after fix round 1 (3 easy, 3 mid, 2 deep; f1-winner-at-circuit and f1-fastest-lap-at-circuit were removed because open-wheel owns F1 results by circuit). Cross-series driver, corner and oval recipes were dropped: Wikipedia categories were sparse or rate-limited.
oval tracks and cross-series driver recipes were dropped (Wikipedia categories for these were sparse or rate-limited:
`24 Hours of Le Mans winning drivers` intersected with F1 drivers returned 1 hit; `Indianapolis 500 drivers` returned 0).

| id | diff | prompt example | source | typical n | easy answer | example gem | caveats |
|---|---|---|---|---|---|---|---|
| f1-monaco-winner | easy | Name a driver who has won the Monaco Grand Prix in the F1 World Championship | Jolpica circuits/monaco/results/1/drivers | 39 | Ayrton Senna | Maurice Trintignant | Shared 1950s drives count |
| f1-host-country | easy | Name a country that has hosted an F1 World Championship Grand Prix | Jolpica circuits, distinct country | 34 | Italy | a one-off host (e.g. Morocco) | Jolpica uses "UK"/"USA"/"UAE"; mapped to Wikipedia titles with aliases |
| f1-grand-prix-name | easy | Name a Grand Prix that has been a round of the F1 World Championship | Wikidata Formula One event class (1 call) + Jolpica calendars of previous and current year (2 calls) | 44 | Monaco Grand Prix | Sao Paulo Grand Prix | Wikidata class misses some old events (subset, all correct); 3 calls total, 0.2-6 s |
| f1-circuit-hosted-gp | mid | Name a circuit that has hosted an F1 World Championship Grand Prix | Jolpica circuits (1 call); locality alias only when unique and not a region | 78 | Silverstone Circuit | Ain-Diab Circuit | 78 circuits |
| track-circuit-in-country | mid | Name a motor racing track or circuit (any type) located in Australia | Wikidata Q2338524 + P17 minus stadiums, union Jolpica circuits of that country (2 parallel calls) | 13-350 | Silverstone Circuit (alias Silverstone) | Circuito di Siracusa | Includes kart/oval/street classes; Thruxton still missing (no usable class); up to ~6 s |
| track-street-circuit | mid | Name a street circuit that has hosted motor racing | Wikidata Q926439 | 120 | Monaco | West Palm Beach street circuit | Includes defunct and one-off street races |
| f1-pole-at-circuit | deep | Name a driver who started an F1 World Championship race from pole at Monza | Jolpica circuits/{id}/grid/1/drivers, 8 circuits | 18-42 | Michael Schumacher | n/a | Grid 1, not necessarily qualifying pole (penalties) |
| f1-red-flag-race | deep | Name an F1 Grand Prix weekend with a red flag in any session, from 2023 onwards | OpenF1 race_control flag=RED (all 241 rows are "RED FLAG", scope Track) joined to meetings; 2 parallel calls, years derived | 77 | 2024 Monaco Grand Prix | 2025 Belgian Grand Prix | Any session (practice, qualifying, sprint, race). Race-only had just 8 answers. OpenF1 may be incomplete |

Notes: smoke runs showed all-purple tiers when Wikipedia pageviews were rate limited (429); resolution falls back
cleanly, tiers are normal when the API answers.

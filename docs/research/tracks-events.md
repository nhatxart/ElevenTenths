# tracks-events recipes

Verified live 2026-12-11. 10 recipes: 3 easy, 4 mid, 3 deep. Scope was trimmed (budget); circuit corners,
oval tracks and cross-series driver recipes were dropped (Wikipedia categories for these were sparse or rate-limited:
`24 Hours of Le Mans winning drivers` intersected with F1 drivers returned 1 hit; `Indianapolis 500 drivers` returned 0).

| id | diff | prompt example | source | typical n | easy answer | example gem | caveats |
|---|---|---|---|---|---|---|---|
| f1-monaco-winner | easy | Name a driver who has won the Monaco Grand Prix in the F1 World Championship | Jolpica circuits/monaco/results/1/drivers | 39 | Ayrton Senna | Maurice Trintignant | Shared 1950s drives count |
| f1-host-country | easy | Name a country that has hosted an F1 World Championship Grand Prix | Jolpica circuits, distinct country | 34 | Italy | a one-off host (e.g. Morocco) | Jolpica uses "UK"/"USA"/"UAE"; mapped to Wikipedia titles with aliases |
| f1-grand-prix-name | easy | Name a Grand Prix that has been a round of the F1 World Championship | Jolpica races (first 1000) + 2020-2025 | 54 | Monaco Grand Prix | United States Grand Prix West | 11 sequential requests; 1.7-7.7 s; may exceed 8 s cold or 429. Some historic names lack a same-titled Wikipedia page |
| f1-winner-at-circuit | mid | Name a driver who won an F1 World Championship Grand Prix at Interlagos | Jolpica circuits/{id}/results/1/drivers, 17 circuits (>=10 winners each) | 12-41 | Lewis Hamilton | Carlos Pace | Circuit generations merge by Jolpica circuitId |
| f1-circuit-hosted-gp | mid | Name a circuit that has hosted an F1 World Championship Grand Prix | Jolpica circuits | 78 | Silverstone Circuit | Ain-Diab Circuit | 78 circuits |
| track-circuit-in-country | mid | Name a motorsport race track or circuit located in Australia | Wikidata Q2338524 (+subclasses) with P17, 12 countries | 17-361 | local famous circuit | Circuito di Siracusa | Includes karting/drag/oval classes; Italy was slow once (10 s) |
| track-street-circuit | mid | Name a street circuit that has hosted motor racing | Wikidata Q926439 | 120 | Monaco | West Palm Beach street circuit | Includes defunct and one-off street races |
| f1-pole-at-circuit | deep | Name a driver who started an F1 World Championship race from pole at Monza | Jolpica circuits/{id}/grid/1/drivers, 8 circuits | 18-42 | Michael Schumacher | n/a | Grid 1, not necessarily qualifying pole (penalties) |
| f1-fastest-lap-at-circuit | deep | Name a driver who set the fastest race lap in an F1 Grand Prix at Suzuka | Jolpica circuits/{id}/fastest/1/drivers, 8 circuits | 11-16 | Lewis Hamilton | n/a | Jolpica fastest-lap rank data is recorded from 2004 only; wording says "fastest race lap" |
| f1-red-flag-race | deep | Name an F1 Grand Prix whose race was red-flagged in the 2023, 2024 or 2025 seasons | OpenF1 race_control flag=RED joined to sessions/meetings | 8 | 2024 Monaco Grand Prix | 2025 Belgian Grand Prix | Exactly 8 (minimum allowed); OpenF1 coverage may be incomplete, set only grows. Answers are "<year> <GP name>" with bare-name aliases (shared by the two Sao Paulo entries) |

Notes: smoke runs showed all-purple tiers when Wikipedia pageviews were rate limited (429); resolution falls back
cleanly, tiers are normal when the API answers.

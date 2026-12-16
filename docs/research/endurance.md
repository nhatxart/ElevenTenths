# Endurance recipes

Modelling findings (verified live 2026-12): Wikidata is poor for endurance results. The
24 Hours of Le Mans editions (`P3450`) carry a winner (`P1346`) for only 45 of 95 editions and
list a single driver; Daytona, Sebring, ALMS, ELMS and WEC editions have almost no winners.
So recipes use English Wikipedia categories. Most read a category through the Wikidata Query
Service `mwapi` Generator (one SPARQL call returns category members plus Wikidata facts such as
citizenship `P27` and occupation `P106`=Formula One driver `Q10841764`). Two small car
categories use the plain Wikipedia API (`categoryMembers`) because their SPARQL join timed out.
Two-category intersections via `mwapi` timed out under load, so they are not used.

| id | difficulty | example prompt | source | typical n | easy answer / gem | caveats |
|---|---|---|---|---|---|---|
| lemans-overall-winning-driver | easy | Name a driver who has won the 24 Hours of Le Mans overall | Cat. "24 Hours of Le Mans winning drivers" + links of the winners navbox (catches recent winners such as Ryo Hirakawa) | 149 | Tom Kristensen, Fernando Alonso / Yifei Ye, Gerard de Courcelles | Overall winners only |
| lemans-winner-also-f1-driver | mid | Name a Formula One driver who also won the 24 Hours of Le Mans overall | winners + (occupation F1 driver OR Formula 1 Fandom page P6262) | 80 | Graham Hill, Fernando Alonso / Fritz Riess | Occupation alone missed Alonso, Kubica, de Vries |
| lemans-winner-by-nationality | mid | Name a German driver who has won the 24 Hours of Le Mans overall | winners + P27 or P1532 (FR, GB, DE, IT, US) | 12-43 | Jacky Ickx-style big names; e.g. Hans-Joachim Stuck / Fritz Riess | P27/P1532 incomplete (a few drivers are missed) |
| wec-driver | easy | Name a driver who has raced in the FIA World Endurance Championship (2012 onwards) | Cat. "FIA World Endurance Championship drivers" (popularity from sitelinks, no pageview calls) | 556 | Fernando Alonso, Jenson Button / Yuan Bo | Near the 600 cap (query LIMIT 700, so growth fails loudly); 2-20 s under WDQS load |
| wec-driver-by-nationality | mid | Name a Brazilian driver who has raced in the FIA World Endurance Championship | same + P27/P1532 (8 countries) | 19-90 | Pipo Derani / Will Owen | P27/P1532 incomplete |
| wec-driver-also-f1 | mid | Name a Formula One driver who has also raced in the FIA World Endurance Championship | same + F1 expression | 83 | Jenson Button / Vitantonio Liuzzi | |
| wec-team | mid | Name a team that has entered the FIA World Endurance Championship | Cat. "FIA World Endurance Championship teams" + stripped-name aliases | 73 | Porsche, Toyota, Corvette / W Racing Team | Aliases drop "Racing", "Sport", "GmbH", "in motorsport" and add the make (Nismo -> Nissan, AF Corse -> Ferrari, BMW M -> BMW ...); junk last tokens are blocked |
| wec-hypercar-model | mid | Name a car model built for the Hypercar class (LMH or LMDh) of the WEC era | Cats "Le Mans Hypercars" + "Le Mans Daytona h cars" (parallel), redirects resolved | 16 | Porsche 963, Toyota GR010 / Vanwall Vandervell 680 | Some listed models had not yet raced; redirect-only entries (Alpine A480 -> Rebellion R13) are excluded; aliases e.g. "Toyota GR010", "Glickenhaus 007"; "Hybrid" not accepted |
| lemans-prototype-car | deep | Name a Le Mans prototype car model (any era or class) | Cat. "Le Mans Prototypes" (Wikipedia API), redirects resolved | 158 | Audi R8 / Zytek 06S | Includes Group C, LMP3, LMGTP, IMSA-era prototypes by design; Wikipedia API can 429 (pageviews then missing) |
| group-c-car | deep | Name a car model built for Group C sports car racing (1982-1993) | Cat. "Group C cars" (Wikipedia API) | 98 | Porsche 962, Jaguar XJR-9 / WM P88 | "Jaguar XJR sportscars" overview page excluded |
| lemans-team | easy | Name a team that has entered the 24 Hours of Le Mans | Cat. "24 Hours of Le Mans teams" + stripped-name aliases | 233 | Porsche, Ferrari, Jaguar / RSR Racing | Make aliases (Audi via Joest, Ford via Ganassi, Mazda, Nissan, BMW...); Honda via Team Kunimitsu, Lamborghini via Iron Lynx; "X in motorsport" pages are shown as the make (Porsche, Jaguar, Alfa Romeo); Bentley is not accepted (no team page in either category, checked 2026-12-16); Tiga Race Cars and Surtees Racing Organisation are categorised Le Mans entrants (constructor-entrants), kept; popularity from sitelinks |
| alms-driver | deep | Name a driver who raced in the American Le Mans Series (1999-2013) | Cat. "American Le Mans Series drivers" | 410 | Allan McNish, Tom Kristensen / Scott Bradley | Includes non-drivers (e.g. Zak Brown) |
| elms-driver-by-nationality | deep | Name a Japanese driver who has raced in the European Le Mans Series | Cat. ELMS drivers + P27/P1532 (8 countries) | 18-135 | Thomas Erdos (BR) / Takeshi Kimura | P27/P1532 incomplete |
| daytona-24-driver-by-nationality | deep | Name a German driver who has raced in the 24 Hours of Daytona | Cat. Daytona 24 drivers + P27/P1532 (GB, IT, DE, FR) | 88-139 | Wolf Henzler / Tim Zimmermann | US excluded (coverage too thin) |
| sebring-12-driver-by-nationality | deep | Name a French driver who has raced in the 12 Hours of Sebring | Cat. Sebring drivers + P27/P1532 (GB, IT, DE, FR) | 76-146 | Wolfgang von Trips (DE) / Giovanni Anapoli | Same; slow under load |

Not done: manufacturers/cars that won Le Mans (no usable Wikidata or category; the Wikipedia
API was rate-limited when probing list-page parsing), Le Mans class winners, IMSA champions.

Caveat kept: nationality uses P1532 (country for sport) when present, else P27, and still misses a few percent of drivers. P1532 wins because it follows the racing licence (Rindt: P27 Germany, P1532 Austria). British also accepts England, Scotland, Wales and Northern Ireland, which P1532 often names (Jim Clark). The filter uses FILTER IN rather than a VALUES join, which was 18 s against WDQS for the home nations. A driver with several P1532 values, one outside the asked country, counts only where P27 agrees (checked 2026-12-16: Lotterer P27 DE, P1532 DE+JP; Tréluyer P27 FR, P1532 FR+JP). Navbox/redirect lookups fail the candidate loudly if the Wikipedia call fails (HTTP 429 happens under load).

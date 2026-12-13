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
| lemans-overall-winning-driver | easy | Name a driver who has won the 24 Hours of Le Mans overall | Cat. "24 Hours of Le Mans winning drivers" | 148 | Fernando Alonso / Yifei Ye, Yannick Dalmas | Category checked against the Wikipedia winners navbox: overall winners only |
| lemans-winner-also-f1-driver | easy | Name a Formula One driver who also won the 24 Hours of Le Mans overall | same + occupation F1 driver | 79 | Graham Hill / Fritz Riess | Occupation may include drivers who only entered F1 |
| lemans-winner-by-nationality | mid | Name a German driver who has won the 24 Hours of Le Mans overall | same + P27 (FR, GB, DE, IT, US) | 12-43 | Tom Kristensen-style names / Fritz Riess | P27 incomplete; historic states included |
| wec-driver | easy | Name a driver who has raced in the FIA World Endurance Championship (2012 onwards) | Cat. "FIA World Endurance Championship drivers" | 556 | Fernando Alonso / Zoel Amberg | Near the 600 cap, query limit 600; slow (2-20 s) under load |
| wec-driver-by-nationality | mid | Name a Brazilian driver who has raced in the FIA World Endurance Championship | same + P27 (8 countries) | 19-90 | Pipo Derani / Mike Skeen | P27 incomplete |
| wec-driver-also-f1 | mid | Name a Formula One driver who has also raced in the FIA World Endurance Championship | same + F1 occupation | 82 | Jenson Button / Jan Charouz | |
| wec-team | mid | Name a team or manufacturer that has entered the FIA World Endurance Championship | Cat. "FIA World Endurance Championship teams" | 73 | Porsche / W Racing Team | |
| wec-hypercar-model | mid | Name a car model built for the Hypercar class (LMH or LMDh) of the WEC era | Cats "Le Mans Hypercars" + "Le Mans Daytona h cars" | 17 | Porsche 963 / Vanwall Vandervell 680 | Small set; includes new models that have not raced yet; Alpine A480 gem fact comes from a redirect |
| lemans-prototype-car | deep | Name a car model built to Le Mans Prototype (LMP1, LMP2, LMP900 or LMP675) rules | Cat. "Le Mans Prototypes" (Wikipedia API) | 160 | Audi R8 / Zytek Z11SN | Includes some engines/variants; Wikipedia API can 429 |
| group-c-car | deep | Name a car model built for Group C sports car racing (1982-1993) | Cat. "Group C cars" (Wikipedia API) | 99 | Porsche 962 / WM P88 | |
| lemans-team | deep | Name a team or manufacturer that has entered the 24 Hours of Le Mans | Cat. "24 Hours of Le Mans teams" | 233 | Ferrari-type names / RSR Racing | |
| alms-driver | deep | Name a driver who raced in the American Le Mans Series (1999-2013) | Cat. "American Le Mans Series drivers" | 410 | Allan McNish / Scott Bradley | Includes non-drivers (e.g. Zak Brown) |
| elms-driver-by-nationality | deep | Name a Japanese driver who has raced in the European Le Mans Series | Cat. ELMS drivers + P27 (8 countries) | 18-135 | / Takeshi Kimura | P27 incomplete |
| daytona-24-driver-by-nationality | deep | Name a German driver who has raced in the 24 Hours of Daytona | Cat. Daytona 24 drivers + P27 (GB, IT, DE, FR) | 88-139 | / Wolf Henzler | US excluded (P27 coverage too thin) |
| sebring-12-driver-by-nationality | deep | Name a French driver who has raced in the 12 Hours of Sebring | Cat. Sebring drivers + P27 (GB, IT, DE, FR) | 76-146 | / Valentin Hasse-Clot | Same |

Not done: manufacturers/cars that won Le Mans (no usable Wikidata or category; the Wikipedia
API was rate-limited when probing list-page parsing), Le Mans class winners, IMSA champions.

# Rally recipes (group `rally`)

Verified live on 2026-12-11. Wikidata models rally *editions* (instance of Q101246533 "rally edition",
`P3450` = the event, `P1346` = winner), so most recipes are SPARQL over editions. Editions that list more
than one winner (class winners mixed in, e.g. 2021 Monte Carlo) are skipped by `rallyWinners` so class
winners are never accepted. Answers always come from the English Wikipedia article title.

Not built (data too thin on Wikidata): Pikes Peak winners (no edition items), World RX champions (only ~6 distinct
champions, most seasons have no winner), ERC champions (no season items), WRC manufacturers' champions (only
1970-72 stored), surface-based prompts (surface `P765` exists on few editions).

| id | diff | prompt example | source | typical n | easy answer / gem | caveats |
|---|---|---|---|---|---|---|
| rally-wrc-drivers-champion | easy | Name a driver who won the WRC drivers' title (FIA Cup for Drivers counts) | Wikidata `P1346` on seasons of WRC (Q7852) | 22 | Sebastien Loeb / Sandro Munari | 2025 champion (Evans) and 2021 not stored on season items; Munari and Alen included as FIA Cup winners (1977-78) |
| rally-monte-carlo-winner | easy | Name a driver who has won the Monte Carlo Rally outright | edition winners, Q725531 | 29 | Sebastien Ogier / Guy Monraisse | 2022+ editions and many 1950s-70s editions have no winner stored |
| rally-wrc-driver | easy | Name a driver who has competed in the World Rally Championship | Wikipedia category "World Rally Championship drivers" | ~390 | Sebastien Loeb | 393 answers in smoke when Wikipedia did not 429 (1 of 3 seeds ok) |
| rally-wrc-event-winner | mid | Name a driver who has won the Rally Finland (1000 Lakes) outright | edition winners; 9 rallies | 18-29 | Ari Vatanen / Rui Madeira | all eras incl. pre-WRC; winners lacking an English article dropped |
| rally-dakar-winner | mid | Name a driver or rider who won the Dakar Rally in any category | edition winners (multi-winner editions kept: one per class) | 32 | Stephane Peterhansel / Casey Currie | Old editions list only bike winners (car winners like Jacky Ickx missing); 2022, 2024-26 missing |
| rally-wrc-champion-codriver | mid | Name a co-driver who partnered a WRC drivers' champion | `P2095` of season winners | 21 | Daniel Elena / Timo Hantunen | Missing 2021+ co-drivers (Evans/Martin) |
| rally-group-b-car | mid | Name a car homologated for Group B rallying | Wikipedia category "Group B cars" | ~21 | Audi Quattro / Lada VFTS | Category fetched OK once (23 members); smoke blocked by 429. Includes road-car homologation specials (Ferrari F40, Porsche 959) |
| rally-wrc-event-winner-deep | deep | Name a driver who has won the Safari Rally outright | edition winners; Safari, NZ, Australia, Sardegna, Deutschland | 9-15 | Bjorn Waldegard / Joginder Singh | Deutschland only 9 answers |
| rally-monte-carlo-winner-pre-1980 | deep | Name a driver who won the Monte Carlo Rally outright before 1980 | edition winners, year from edition label | 12 | Sandro Munari / Guy Monraisse | Many pre-1980 editions have no winner stored, so valid answers are missing |
| rally-erc-event-winner | deep | Name a driver who has won the Rally Poland outright | edition winners; Rally Poland, Islas Canarias, Azores | 9-25 | Mikolaj Marczyk | Azores count borderline (9) |

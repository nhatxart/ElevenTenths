# Rally recipes (group `rally`)

Verified live on 2026-12-11/13. Fix round 1 moved the winner recipes onto the rally's own English
Wikipedia article: `_helpers.mjs` fetches it once (`action=parse`, cached per session; the engine's
429/Retry-After backoff is the only retry) and reads every table that has a `Driver`/`Winner`/`Rider`
(or `Co-driver`) header and a year in the first column. Rowspan/colspan are expanded; with a `Rank`
column only rank-1 rows count (Monte Carlo and Portugal list WRC-era podiums); "Wins | Driver" summary
tables are skipped. The first person in a crew cell is the driver. Unlinked winners are kept as
plain-text answers (no wiki title, so they rank as rare), which keeps the sets complete. Cancelled /
"Not held" rows and 1931-32 Monte Carlo small-car class winners are dropped.

Event winners are the union of that table and Wikidata edition winners (Q101246533, P3450, P1346,
single-winner editions only). Wikidata is optional (`catch -> []`); the page is required, so a page
failure makes the candidate fail and the round substitutes another recipe instead of serving a short set.

Round 2 hardening: `pageWinners` throws when it parses fewer than `min` winner rows (default 8; Dakar
and the champions table 40) or when the earliest parsed year is later than the recipe's `earliest`
(e.g. Monte Carlo 1911, Finland 1951), so a header change fails the candidate instead of silently
serving the partial Wikidata set; `columnItems` (title cars) throws below its minimum too. Linked titles
are resolved through one batched `action=query&redirects=1` call per 50 titles (cached per session) and
merged by canonical title ("Massimo Biasion" -> "Miki Biasion", "Maus"/"Maurice Gatsonides", "Mads
Ostberg" -> "Mads Østberg", "Markku Alen" -> "Markku Alén"). Plain-text names merge into a linked answer
when they normalize (diacritics ignored) to its name or a full-name alias; Wikidata labels and English
alt labels ("Chus Puras") are aliases; one hand alias covers "Eugenio" for "Genito Ortiz". Honorifics in
plain-text names ("Miss", "Col.", "Sir") move to an alias. Surname-first forms ("Singh Chatthe Jaspreet",
"Carpinteiro Albino") are left as written: reordering them is not safe in general.
Unit tests: `tests/rally-helpers.test.mjs`.

Namesake fixes: `TITLE_FIX` maps "Ian Duncan, Baron Duncan of Springbank" (Wikidata, Safari 1994) to
"Ian Duncan (rally driver)" (title verified to exist) and turns the "Roger Masson" link (a Swiss officer,
linked from the Tour de Corse co-driver column) into a plain-text answer.

Aliases (`nameAliases`): surname, particle + surname ("de Rooy"), and for "Carlos Sainz Sr." / "Franz
Wittmann, Sr." the name and surname without the suffix. A bare "Sr."/"Jr." is never an alias. The engine's
`autoAliases` (Task 5b) does not strip generational suffixes: it only takes the last token when it has
>= 4 characters, so "Sainz" is not derived from "Carlos Sainz Sr." by the engine.

Not built (data too thin): Pikes Peak, World RX champions, ERC champions, WRC manufacturers' champions,
surface prompts. Dropped in fix round 1: `rally-wrc-champion-codriver` (no complete live source for the
champion's co-driver by title season: the "List of World Rally Championship co-drivers" championships
column stops around 2016, Wikidata P2095 includes non-title partners and has no season qualifiers).

| id | diff | prompt example | source | typical n | easy answer / gem | caveats |
|---|---|---|---|---|---|---|
| rally-wrc-drivers-champion | easy | Name a driver who won the WRC drivers' title (FIA Cup for Drivers counts) | "World Rally Championship" champions table ∪ Wikidata P1346 on seasons | 24 | Sébastien Loeb / Sandro Munari | page lists Ogier 2025 and Evans 2026 |
| rally-monte-carlo-winner | easy | Name a driver who has won the Monte Carlo Rally outright | "Monte Carlo Rally" 1911-72 winners table + WRC-era podium tables (rank 1) ∪ Wikidata | 59 | Sébastien Ogier / Guy Monraisse | 1939 ex-aequo co-winner (Joseph Paul) not taken: first person per cell |
| rally-wrc-driver | easy | Name a notable driver who has started a World Rally Championship event | category "World Rally Championship drivers" | ~393 | Sébastien Loeb | "notable" = has an article in the category |
| rally-wrc-event-winner | mid | Name a driver who has won the Tour de Corse outright | article tables ∪ Wikidata; 9 rallies | 18-48 | Ari Vatanen / Rui Madeira | Catalunya's article starts in 1988, so its prompt says "since 1988" |
| rally-dakar-winner | mid | Name a driver or rider who won the Dakar Rally's car, bike, truck or quad category | "Dakar Rally" Cars/Bikes/Trucks and Quads tables, first crew member | 71 | Stéphane Peterhansel / Miloud Ataouat | SSV, T3, Classic and co-drivers deliberately excluded by the prompt; Wikidata not used (would add SSV winners) |
| rally-wrc-title-car | mid | Name a car model that a driver drove to the WRC drivers' title (1977 onwards) | Car column of the WRC champions table | 26 | Subaru Impreza 555 / Fiat 131 Abarth | only the first car of each season counts (1984: Quattro A2, not the Sport Quattro S1 listed after it); link titles such as "Mitsubishi Lancer Evolution" get the version text as alias; inner HF is optional ("Lancia Delta Integrale", "Delta Integrale"); "Lancia Delta Group A" and section links ("Fiat 131") are shown by the cell's car name; evolutions of one family (Delta HF Integrale / Integrale 16V, Quattro A1 / A2, 205 T16 / E2) are one answer; engine auto-alias "Rally1" matches both Rally1 cars (both correct) |
| rally-group-b-car | mid | Name a car homologated or built for Group B (1982-86) | category "Group B cars", F40 dropped, Austin Metro shown as MG Metro 6R4 | 20 | Audi Quattro / Lada VFTS | hand-written aliases (205 T16, 037, S1, 6R4...); road-car members whose Group B version has no page of its own are shown as Peugeot 205 T16, Opel Manta 400, Porsche 911 SC RS (page stays the road car) |
| rally-wrc-event-winner-deep | deep | Name a driver who has won the Safari Rally outright | article tables ∪ Wikidata; Safari (main table only), NZ, Australia, Sardegna, Deutschland | 11-41 | Björn Waldegård / Joginder Singh | Australia's article starts 1988; Sardegna 11 (complete, 2004-) |
| rally-monte-carlo-winner-pre-1980 | deep | Name a driver who won the Monte Carlo Rally outright before 1980 | as Monte Carlo, years < 1980 | 40 | Sandro Munari / Guy Monraisse | |
| rally-codriver-event-winner | deep | Name a co-driver who has won the Rally Finland (1000 Lakes) outright | Co-driver column of the article table; Finland, Safari, Corse, NZ, Australia, Sardegna | 13-46 | Daniel Elena / Juha Repo | many early co-drivers unlinked (plain text) |
| rally-erc-event-winner | deep | Name a driver who has won the Rally Poland outright | article tables ∪ Wikidata; Poland, Azores (Rallye Açores), Islas Canarias | 30-108 | Sobiesław Zasada / Genito Ortiz | Poland includes 1921-39 editions |

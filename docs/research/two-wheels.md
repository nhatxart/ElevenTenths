# Research notes: two-wheels

12 recipes (3 easy, 5 mid, 4 deep). All use English Wikipedia. Rider sets come from category membership via
`src.wiki.categoryMembers(cat, {depth: 0})`; the class-champion recipes (premier, Moto2, 250cc, 125cc, Moto3) additionally
union the "By season" table of the class champions list page (raw wikitext via `prop=revisions&rvsection=N`, section found by
its heading, rows read from `{{sortname}}` templates), filtered by era, so the newest champion (Manuel Gonzalez, Moto2 2026)
and category omissions (Locatelli, 125cc 2000) are covered. If the list page cannot be read, or covers < 90% of the era's
seasons, the recipe throws (candidate fails) rather than serving an incomplete set; the member title is the exact `wiki` title and the
answer is the title minus any "(motorcyclist)" style parenthetical. Nicknames (e.g. "The Doctor",
"Pecco", "Foggy", "Mike the Bike") are added as aliases in `_helpers.mjs`.

Why not Wikidata: season items (`P1346`) list the top three riders rather than only the champion,
`P1344` (participant in class) and `P2522` (victory) are populated for only a handful of riders, so
champions/participants cannot be enumerated reliably. Categories were checked live on 2026-12-11.

| id | difficulty | prompt | source | typical n | easy answer | example gem | caveats |
|---|---|---|---|---|---|---|---|
| motogp-premier-class-champion | easy | Name a rider who won the premier-class world title (500cc or MotoGP) | cats "500cc World Riders' Champions" + "MotoGP World Riders' Champions" | 30 | Valentino Rossi | Wayne Rainey / Libero Liberati | Category membership; 1949+ premier class only |
| motogp-rider-in-motogp-class | easy | Name a rider who has raced in the MotoGP class (2002 onwards) | cat "MotoGP World Championship riders" | 160 | Marc Marquez | Yukio Kagayama | Category may lag the latest season |
| motogp-gp-circuit | easy | Name a circuit that has hosted a motorcycle Grand Prix | cat "Grand Prix motorcycle circuits" | ~78 | Mugello, Assen | Clady Circuit | Hand-written venue/town alias map (Misano, Le Mans/Bugatti, Valencia, Mandalika, Catalunya/Montmelo, Portimao, COTA/Austin, Termas, Spielberg, Losail, Goiania, Spa) plus generic stripping. The category's miscategorised Adelaide Street Circuit (no motorcycle GP has run there; it is categorised for a proposed 2027 round) and its own list page are denied. **Gap: Balaton Park (2026 calendar) is not in the category and no cheap live source was found (calendar parse of the 670 KB season page times out); not included.** |
| motogp-moto2-champion | mid | Name a rider who has won the Moto2 World Championship (2010 onwards) | cat "Moto2 World Riders' Champions" | ~15 | Francesco Bagnaia | Tito Rabat | Small set (>= 8); 2026 champion Manuel Gonzalez comes from the list page |
| motogp-250cc-champion | mid | Name a rider who has won the 250cc World Championship (1949–2009) | cat "250cc World Riders' Champions" | 38 | Valentino Rossi | Werner Haas | |
| motogp-125cc-champion | mid | Name a rider who has won the 125cc World Championship (1949–2011) | cat "125cc World Riders' Champions" | 41 | Marc Marquez | Werner Haas | Includes 1949+ 125cc era |
| sbk-world-champion | mid | Name a rider who has won the Superbike World Championship | cat "Superbike World Riders' Champions" | 20 | Jonathan Rea | Troy Corser | |
| sbk-rider | mid | Name a rider who has competed in the Superbike World Championship | cat "Superbike World Championship riders" | ~295 | Troy Bayliss | Yunus Ercelik | "records" page filtered out |
| motogp-moto3-champion | deep | Name a rider who has won the Moto3 World Championship (2012 onwards) | cat "Moto3 World Riders' Champions" | ~15 | Pedro Acosta | Lorenzo Dalla Porta | Era filter 2012+ on the list page; category used as union |
| motogp-500cc-rider | deep | Name a rider who has competed in the 500cc Grand Prix World Championship | cat "500cc World Championship riders" | 319 | Giacomo Agostini | Yvon Duhamel | |
| motogp-moto2-rider | deep | Name a rider who has competed in the Moto2 World Championship | cat "Moto2 World Championship riders" | ~265 | Brad Binder | Zulfahmi Khairuddin | |
| iomtt-rider | deep | Name a rider who has competed at the Isle of Man TT | cat "Isle of Man TT riders" | 263 | Joey Dunlop | (varies; mostly Purple) | Includes non-riders-by-trade who raced a TT (e.g. W. O. Bentley) |

## Known issues
- Wikipedia 429s and slow responses in the shared sandbox caused some timeouts (8 s fetch limit) and
  zero-pageview (all-Purple) results when pageviews were throttled; this is environmental, not a recipe bug.
- Category membership is editorial: a handful of riders may be missing or extra.
- No manufacturer/race-winner recipes: Wikidata modelling is too sparse and category sets too small/messy.
- SBK champions use the category only (no cheap complete list parse); the 20 listed were checked complete on 2026-12-11.
- Aliases: nicknames and multi-word surnames (Dalla Porta, Di Meglio, de Puniet, van der Mark) in `_helpers.mjs`;
  "Sir ... , Nth Baronet" titles are normalised.

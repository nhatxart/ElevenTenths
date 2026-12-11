# Technical group research notes

Sources: Wikipedia category membership (`src.wiki.categoryMembers`, depth 0) with explicit
exclusion/allow-lists, and Jolpica constructor tables. Wikidata SPARQL was unusable in the
sandbox (timeouts), so no recipe depends on it. Tyre-manufacturer, aero-device and
transmission recipes were dropped: no clean category (Formula One tyres is empty; "Tire manufacturers"
is split into 30+ country subcategories; transmission category is mostly fluids/brands and lacks dual-clutch etc.).

| id | diff | prompt example | source / filter | typical n | easy answer | gem (seen) | caveats |
|---|---|---|---|---|---|---|---|
| tech-f1-engine-manufacturer | easy | Name a manufacturer that has supplied engines to Formula One teams | Cat. "Formula One engine manufacturers"; excludes teams/never-supplied (Acer, Aston Martin, Borgward, Cadillac, Jaguar, Lancia, BMW Sauber, PURE, Mercedes AMG HPP dup...) | 42 | Ferrari / Honda | Zakspeed | Supply claims for a few minor entries (Subaru, Playlife, TAG) are loose |
| tech-piston-engine-layout | easy | Name a piston engine cylinder layout... | Cats "V engines", "Straight engines", "Flat engines", "Piston engine configurations"; regex keeps layout pages only; aliases generated (V8, inline-four, boxer, flat six) | 49 | V8 / flat-six | X24 engine | Wikipedia has no "Inline-N" titles; handled via aliases |
| tech-motorsport-safety-device | easy | Name a safety device or system used in motorsport | Cat. "Safety in auto racing", allow-list of 10 devices | 10 | Halo / helmet | Tyre wall | Small set (10); category is tiny |
| tech-vehicle-dynamics-concept | mid | Name a car handling or vehicle dynamics concept... | Cat. "Vehicle dynamics" minus parent, Steering, Center of pressure | 17 | Downforce / oversteer | Wheelbase, Road-holding | Aliases oversteer/understeer/camber map to broader pages |
| tech-braking-term | mid | Name a brake type, braking system, brake component or braking term used on road cars | Cat. "Vehicle braking technologies" minus fluids, companies, aircraft, trucks, non-brake items | 28 | Disc brake / ABS | Vacuum servo | Air brake / engine-brake excluded, so those are not accepted |
| tech-f1-constructor-season-modern | mid | Name a constructor that entered the 2008 Formula One World Championship | Jolpica `{year}/constructors`, years 1990-2020 sampled | 10-13 | Ferrari | Toyota (disambig fact) | Jolpica URLs sometimes hit disambiguation pages (Toyota, Surtees), giving weak gem text; years 1990-2020 spot-checked with n>=10 |
| tech-f1-constructor-ever | mid | Name a chassis constructor that has entered the F1 World Championship (1950 to date) | Jolpica `constructors` | 214 | Ferrari | Zakspeed | Same disambiguation caveat |
| tech-suspension-term | deep | Name a car suspension design, component or suspension-geometry term | Cat. "Automotive suspension technologies" minus companies, model-specific systems, chassis/physics pages (28 exclusions) | 62 | MacPherson strut / anti-roll bar | Weissach axle, Strut | "Strut" gem fact is generic engineering |
| tech-f1-engine-model | deep | Name an engine family or model that has powered Formula One cars | Cat. "Formula One engines" minus parent | 74 | Cosworth DFV | Zakspeed 1500/4 | Titles are long; aliases cover the common ones only |
| tech-f1-constructor-season-classic | deep | Name a constructor that entered the 1961 Formula One World Championship | Jolpica `{year}/constructors`, years 1950-1979 sampled | 12-24 | Ferrari | Derrington | Jolpica constructor names include engine suffixes in some years (e.g. Lotus-Climax) |

Smoke (final): 10/10 recipes resolve, all 3 seeds each, 8-214 answers, tiers spread with one gem each
(run with a 429-retrying fetch wrapper because the shared Wikipedia proxy was rate limited).

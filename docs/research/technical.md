# Technical group research notes

Sources: Wikipedia category membership (`src.wiki.categoryMembers`, depth 0) with explicit exclusion
lists or title patterns, and Jolpica constructor tables. Wikidata SPARQL timed out in the sandbox, so
no recipe depends on it. Every recipe sets `surnameAliases: false` (engine flag: disables only the
last-token auto alias, so "engine", "angle", "India", "Bull" can never score on a non-person answer).
No stored answer keys: filters are deny-lists or generic title patterns applied to live category members;
the only hand-written data are aliases, a 3-entry constructor wiki-title override map and a few extra page titles
(Matra; Straight-twin/three engine; Body roll). Multi-category recipes fetch their categories in parallel through
the per-host throttle (`membersAll`), so none chains more than one sequential Wikipedia call. Engine: a bare stop word
("engine", "circuit", "racing"...) is never fuzzy-credited by `judge()` (exact matches still count).

| id | diff | prompt | source / filter | n | easy answer | gem (seen) | caveats |
|---|---|---|---|---|---|---|---|
| tech-f1-engine-manufacturer | easy | Name a manufacturer that has supplied engines to Formula One teams | Cat. "Formula One engine manufacturers" minus non-suppliers (Aston Martin, Cadillac, GM PU, BMW Sauber, Jaguar, Lancia, PURE, Acer Inc.), plus Matra page; short names (Asiatech, Bristol, Alta, Life, Hart) | 44 | Ferrari, Honda | Zakspeed | Audi has no page in this category; rebadges (Acer, Playlife, Petronas, TAG, Mugen) kept |
| tech-piston-engine-layout | easy | Name a piston engine cylinder layout, such as a flat, V or straight arrangement | 3 cats: "Piston engine configurations", "V engines", "Engines by cylinder layout"; layout regex; generated aliases (V8, inline-4, flat six/boxer, parallel twin); Straight-twin/three added as extra pages (only in "Straight engines") | 49 | V8, flat-six | X24 engine | "Rotary engine" is the rotating-cylinder piston page and is kept; "Wankel engine" denied and no alias mentions Wankel, so "wankel" earns nothing; bare "engine" rejected |
| tech-motorsport-safety-device | easy | Name a safety device, protective equipment item or track safety feature used in motorsport | Cats "Safety in auto racing" (deny-list: pace cars, 1955 Le Mans disaster, Safety in F1/NASCAR, Zero car), "Auto racing equipment", "Motorsport terminology", "Vehicle safety technologies" (safety title pattern) | 17 | Helmet, Halo | Tyre wall, Virtual safety car | Armco/guard rail, tecpro, aeroscreen, catch fence have no page in these cats |
| tech-aero-device | easy | Name an aerodynamic device, feature or concept used on racing cars | Cats "Motorsport terminology", "Auto racing equipment", "Formula One", aero title pattern; aliases wing/blown diffuser/DRS, venturi/skirts on Ground effect | 12 | Wing (Spoiler page), DRS | Undertray | No racing-aero category exists; no splitter page in these cats; F-duct redirects to a car page so is not accepted; small set |
| tech-vehicle-dynamics-concept | deep | Name a car handling, steering-geometry or tyre-grip concept | Cats "Vehicle dynamics", "Automotive steering technologies" (hardware deny-list), "Tires" (handling pattern) + Body roll page; Grip aliased to Road-holding | 32 | Oversteer, Camber | Wheelbase, Road-holding | Yaw, centre of gravity, ESC and LSD have no page in these cats; prompt is narrowed accordingly |
| tech-braking-term | mid | Name a car brake type, brake system, brake component or braking technique | Cats "Vehicle braking technologies" (deny-list: fluids, companies, trucks/air/exhaust brakes), "Brakes" (components), "Dynamic braking" (regenerative), "Driving techniques" (*braking), brake bias | 34 | Disc brake, ABS | Wheel cylinder | No carbon-ceramic page exists; caliper/rotor/master cylinder are aliases |
| tech-tyre-type | mid | Name a type or construction of tyre used in motorsport (not a brand or compound) | Cat. "Tires", titles ending tire/tyre + racing slick; deny-list of companies, non-tyre pages and non-motorsport tyres (aircraft, bicycle, airless, balloon, paddle, tubular, tundra, whitewall, low rolling resistance) and the orange-oil compound; tire/tyre spelling aliases | 9 | Slick, Rain tyre | Snow tire | Intermediates are aliases of Rain tyre (Wikipedia redirects "Intermediate tyre" to its section); a thin set (9, floor 8): if a page leaves the category the candidate fails and the engine substitutes |
| tech-f1-constructor-season-modern | mid | Name a constructor that entered the 2008 Formula One World Championship | Jolpica `{year}/constructors`, 18 sampled years 1982-2026 | 10-17 | Ferrari | Williams | 2-letter "RB" alias not generated. Wiki-title overrides for Toyota, Surtees, Lola (Jolpica pointed to disambiguation/wrong pages) |
| tech-suspension-term | deep | Name a car suspension layout, component or damper | Cat. "Automotive suspension technologies" + subcat "Shock absorbers" minus companies, model-specific systems, dynamics terms | 57 | MacPherson strut, Damper | Weissach axle | Pull-rod page covers push-rod too, so pushrod aliases map to it; geometry (camber/toe) is in the vehicle-dynamics recipe |
| tech-f1-engine-model | mid | Name an engine family or model that has powered Formula One cars | Cat. "Formula One engines"; "A / B" titles split into aliases; bare Cosworth / Cosworth V8 / Ford Cosworth go to DFV, Mercedes V8/V10 to FO, Honda V6 to the hybrid | 74 | Cosworth DFV | Zakspeed 1500/4 | Only engines with their own page (no Mugen-Honda MF-301, Climax FWMV, Ilmor, Ferrari 056); "Judd V8" is ambiguous (CV and EV) and not accepted |
| tech-f1-constructor-season-classic | deep | Name a constructor that entered the 1961 Formula One World Championship | Jolpica `{year}/constructors`, 12 sampled years 1950-1979 (1964-66 and 1969 dropped: 8-10 answers after merging); prompt adds "(incl. Indy 500)" for 1950-60 | 11-24 | Ferrari | Derrington | Engine-suffixed entries (Cooper-Climax) merged by wiki page |

Dropped: tech-f1-constructor-ever (team roll-call). No fair live source for tyre manufacturers, gearbox
terms, or data/telemetry terms (categories empty, split by country, or dominated by brands/fluids).
Sandbox note: Wikipedia returns many 429s; when pageviews fail the tiers come back flat for that run.


## Difficulty balance (beta fix wave, 2026-12-16; round 1)
At every difficulty, engineering recipes are at least as many as the constructor and engine
lists. Newcomer-level prompts (aero, safety, piston layout) stay easy, and the group keeps its
minimums (3 easy, 4 mid, 3 deep). Counts are engineering : lists.

| | original | after round 1 |
|---|---|---|
| easy | 3 : 1 (aero, safety, piston : engine manufacturer) | 3 : 1 (unchanged) |
| mid | 3 : 1 (braking, tyre, vehicle dynamics : constructors modern) | 2 : 2 (braking, tyre : constructors modern, engine model) |
| deep | 1 : 2 (suspension : constructors classic, engine model) | 2 : 1 (suspension, vehicle dynamics : constructors classic) |

Retagged: tech-f1-engine-model deep -> mid and tech-vehicle-dynamics-concept mid -> deep (slip
angle, caster, scrub radius, Ackermann). With 11 recipes (7 engineering, 4 lists) and those
minimums, a strict majority at every difficulty would need an implausible tag, so mid is a tie.

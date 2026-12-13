# Beta report: race-engineer

## 1. Persona

**Race engineer**: 15 years in F3, F2, LMP2 and GT3. Strong on vehicle dynamics, tyres, engines and F1 technical history. Has no patience for sloppy terminology.

| Code | Track | Score/700 | Lap | Tiers |
|---|---|---|---|---|
| d.2026-12-26 | Nordschleife | 455 | 7:04.125 | 🟪💨🟨🟩🟪✨🟪 |
| d.2026-12-27 | Nordschleife | 255 | 7:31.982 | 🟩🟪🟨🟩🟩💨🟨 |
| d.2026-12-28 | Circuit de la Sarthe | 290 | 3:53.871 | 🌀💨🟪🟩💨🟨🟩 |
| c1.o8n.y.133.7.25 (custom: technical+endurance, mix [1,3,3], seed 31415) | Monza | 255 | 1:32.135 | 🟨🟩🟨🟩🟪💨🟩 |

Total: 1255 / 2800.

**Coverage caveat:** of the 28 sectors only 3 were real engineering prompts: cylinder layout, and the tyre type prompt twice. The "technical" group in the custom run mostly produced F1 constructor-list prompts. No suspension, damper, aero or brake prompt came up, so I could not test damper/shock, pushrod/pullrod or toe-in/toe-out. Those synonyms are **still untested**.

## 2. Prompt-by-prompt log

Inputs marked (probe) were deliberate matcher tests.

### d.2026-12-26
1. DTM champion (1984+). "Volker Strycek" gave 🟪. Fair, he was the 1984 champion. The sample showed only a purple bucket, which looks like a single-tier display (see section 6).
2. F1 GP winner for Lotus. "Elio de Angelis" gave 💨. Fair. The set includes Moss and Siffert (Rob Walker Lotus entries), so it means "Lotus chassis", not works Team Lotus. Räikkönen (Lotus F1 Team, 2012–13) is apparently not in the 12 answers. The prompt should say which meaning it uses.
3. Tyre type/construction. "crossply" (probe, no hyphen) gave 🟨 and matched "Cross ply tyre". Good normalisation. The answer set is a mess of categories: see section 3.
4. British Le Mans overall winner. "Tandy" (probe, surname only) gave 🟩 and matched Nick Tandy. Good.
5. Group B car. "Citroen BX 4TC" (probe, no diacritic) gave 🟪. Good.
6. F1 GP since 2023 with a red flag. "Mexican Grand Prix" (probe) was rejected, then "Mexico City Grand Prix" gave ✨. The rejection is defensible because the event was renamed, but many fans still call it the Mexican GP.
7. Sim racing studio. "Papyrus" was rejected, then "Papyrus Design Group" gave 🟪. **"Papyrus" should match.** It is how everyone refers to the studio.

### d.2026-12-27
1. Piston engine cylinder layout. "boxer" (probe) gave 🟩 and matched "Flat engine". A good synonym match. Pedantically, a boxer is a subset of flat engines (a 180° V is flat but not a boxer), but accepting it is right for a game.
2. Production car under 7:10 at the Nordschleife. "Radical SR8" gave 🟪. "Radical SR8" and "Radical SR8 LM" are separate answers in different tiers (🟪 and ✨), and the gem for the SR8 LM is just the SR8 article.
3. F1 driver who won Le Mans overall. "Hulk" (probe, nickname) was rejected, which is acceptable. Then "Nico Hulkenberg" (no umlaut) gave 🟨. Good.
4. Suzuka pole (1994+). "Schumacher" (probe, ambiguous surname) gave 🟩 and silently matched Michael. Both Michael and Ralf are valid, so no harm here, but ambiguous surnames resolve without telling the player. **Jacques Villeneuve looks missing**: he took pole at the 1996 Japanese GP (and 1997). The set had exactly 10 answers with no Villeneuve.
5. Street circuit. "Pau" (probe) was rejected, then "Circuit de Pau-Ville" gave 🟩. "Pau" alone should probably match. The set includes Solitude, which is a closed public-road circuit, not a street circuit.
6. Sim racing studio (**same prompt as the day before**). "ISI" (probe) was rejected, then "Image Space Incorporated" gave 💨. "ISI" is the standard name in sim racing.
7. Rally Islas Canarias winner. "Sebastien Ogier" gave 🟨. A guess that matched. Fair.

### d.2026-12-28
1. Test Drive series game. "Test Drive Le Mans" gave 🌀 and matched "Le Mans 24 Hours" (the European title of the same game). Correct match.
2. MotoGP-class rider (2002+). "Makoto Tamada" gave 💨. Fair.
3. ATCC/V8/Supercars champion. "Robbie Francevic" gave 🟪. Fair, but see section 6 on Peter Brock.
4. Red Bull F1 podium. "Pierre Gasly" (probe, wrong answer) was correctly rejected. Then "Daniil Kvyat" gave 🟩. Isack Hadjar is in the set. His known podium is Zandvoort 2025 for **Racing Bulls**, which is not Red Bull Racing. If his 2026 Red Bull results include a podium he is valid; otherwise this is a wrong answer in the set (I could not verify this).
5. Brazilian WEC driver. "Andre Negrao" (no diacritics) gave 💨. Good.
6. Monte Carlo Rally winner before 1980. "Bjorn Waldegaard" (probe, Anglicised spelling) gave 🟨, matched Björn Waldegård, corrected=true. Good fuzzy matching.
7. F1 GP since 2023 with a red flag (**repeat of 26 Dec**). "Monaco" (probe) was rejected, but "Monaco GP" gave 🟩 (2024 Monaco GP). **This is inconsistent**: "Mexico City Grand Prix" without a year was accepted, "Monaco GP" was accepted, but "Monaco" alone was rejected.

### Custom c1.o8n.y.133.7.25
1. Team that entered Le Mans. "Joest" (probe) gave 🟨 and matched Joest Racing. Good.
2. Tyre type/construction (**third time this prompt appeared in 4 runs**). "slick" (probe) gave 🟩 and matched "Racing slick". Good.
3. Japanese WEC driver. "Kenta Yamashita" gave 🟨. **The set contains André Lotterer (German) and Benoît Tréluyer (French).**
4. Constructor in the 2002 F1 championship. "BAR" (probe, abbreviation) gave 🟩. Good. Williams was ✨ and Ferrari 💨.
5. French driver at the Sebring 12 Hours. "Stephane Sarrazin" gave 🟪. **The set contains Paul Frère, who was Belgian.** Tréluyer is shown 🌀 here, which is consistent with him being French and confirms the Japanese set is wrong.
6. Constructor in the 1967 F1 championship. "Eagle" gave 💨. Good. Naming is inconsistent: "LDS-Climax" includes the engine while every other entry is the bare marque.
7. ALMS driver (1999–2013). "Johnny O'Connell" gave 🟩 (apostrophe handled). Don and Dale Whittington appear; their careers were mainly 1980s IMSA, so their ALMS starts need checking (low confidence).

## 3. Unfair or ambiguous prompts

- **"Name a type or construction of tyre (not a brand)"**: from a race engineer's view this is the worst prompt. "Construction" means radial vs bias/cross-ply (plus belted-bias and tubeless). The answer set is a Wikipedia tyre category that mixes three different things:
  - application: aircraft, bicycle, motorcycle, off-road, paddle and snow tyres
  - compound: orange oil tyres, the gem, which is a rubber compound, not a type or construction
  - construction: cross-ply, airless, tubular, run-flat
  It also appeared 3 times in 4 runs.
- **"won an F1 GP for Lotus"**: it is unclear whether private Lotus chassis (Rob Walker, for Moss and Siffert) count and whether Lotus F1 Team (Räikkönen) counts. The set takes chassis-yes, 2012-team-no, which is the opposite of how most fans would read it.
- **"piston engine cylinder layout"**: the set contains "Rotary engine". The Wikipedia article is the Gnome-style rotating-crankcase radial, which is a legitimate piston layout. But a player typing "rotary" for a Wankel, which is not a piston engine, gets credit. In a technical category that teaches the wrong lesson.
- **"street circuit"**: Solitude is a closed public-road circuit. Street, public-road and temporary circuits need a clearer line.
- **Prompt repetition**: the sim racing studio prompt ran on 26 and 27 Dec, the red flag prompt on 26 and 28 Dec, and the tyre prompt on 26 Dec and in the custom run. For a daily game that repeats too often.

## 4. Correct answers rejected

| Input | Should match | Likely cause |
|---|---|---|
| `Papyrus` | Papyrus Design Group | No alias for the short company name |
| `ISI` | Image Space Incorporated | No acronym alias |
| `Pau` | Circuit de Pau-Ville | Short city name not aliased (borderline) |
| `Monaco` | 2024 Monaco Grand Prix | Bare event name fails, but "Monaco GP" and "Mexico City Grand Prix" pass. Inconsistent token handling |
| `Mexican Grand Prix` | 2023 Mexico City Grand Prix | Old event name not aliased (defensible) |
| *(missing from set)* Jacques Villeneuve | Suzuka pole 1996 | Data gap. Could not test because the round ended on the first answer |

## 5. Wrong answers accepted

I did not type these, because the rounds ended on accepted answers. They are wrong answers present in the shown sample sets, so they would be accepted:
- **André Lotterer** and **Benoît Tréluyer** in the "Japanese driver in WEC" set. They are German and French; it looks like a "raced in Japan / Super GT" link is being treated as nationality.
- **Paul Frère** in the "French driver at Sebring" set. He was Belgian.
- **Isack Hadjar** in the "Red Bull podium" set, if the source is his 2025 Racing Bulls podium (unverified).
- **Orange oil tires** as a "type or construction of tyre". It is a compound.
- **Feral Interactive**, **Konami** and **Sega** as "sim racing" studios. Feral ports games and does not develop them; Konami and Sega made arcade racers, not sims. The prompt says sim racing, so either loosen the wording to "racing game" or tighten the set.
- **BMW M1** as a Group B car: it was built and homologated for Group 4, though some ran under Group B rules later (borderline).
- **2025 Miami GP** in the red flag set: I do not recall a red flag there (low confidence, please verify).
- Also: "Schumacher" silently resolves to Michael. Not wrong in this case, but ambiguous surnames should either ask or pick the best-scoring valid match on purpose.

## 6. Tier fairness

Tiers often run opposite to fame, which makes the rarity system unconvincing to an expert:
- **Mark Webber** was ✨ for "Red Bull podium" despite about 40 podiums with them. Coulthard was 🟪 and Hadjar 🟨.
- **Peter Brock** was 🟪 for ATCC champion. He is the most famous Australian touring car driver. Lowndes and Whincup were 🟨.
- **Williams** was ✨ and **Ferrari** 💨 for 2002 constructors. In small closed sets the tiers look random.
- **Kunos Simulazioni** was 💨 while Konami and Sega were 🟨. Among sim racers Kunos is the obvious answer.
- **Mercedes-AMG One** (the Nordschleife record holder) was 🟪 and **Porsche 911 GT2 RS** 💨, while the Corvette ZR1X was 🟨.
- **Test Drive Unlimited** (the best-known title) was 💨.
- **Pedro Acosta** was 🟪 and Fermín Aldeguer 🟨.
- Recency bias: Will Brown (2025 Supercars champion) was ✨.
- Possible **single-tier set**: DTM champions (26 Dec R1) showed only a purple bucket in sampleByTier (Strycek, Stureson, Thiim). Either all 27 answers sit in one tier or the sample display is truncated. Please check.
- The 🌀 oversteer tier appears with no explanation (Albert Park, Adelaide, Paddy Hopkirk, Kamui Kobayashi, Lotterer). Its meaning is unclear to a player.

## 7. Facts learned

- Toyota Celica Twin-Cam Turbo (the Group B gem) is a good fact.
- Guy Monraisse won the 1958 Monte Carlo Rally in a Renault Dauphine with a 5-speed gearbox. A good gem.
- The Zhuhai Street Circuit fact (1993–95, before the permanent track) is good.
- Weak or redundant gems: Mark Webber, Williams, Fernando Rees, Will Brown and Scott Bradley are generic one-liners. The Radical SR8 LM gem is the Radical SR8 article text.
- Possibly wrong: the Felipe Massa gem says he races in IMSA "for Riley". Please check it is current.
- The Ninian Sanderson gem was fine. His place in the "F1 driver" set needs checking, because I am not sure he started a World Championship GP.

## 8. Fun score

**6/10** for an engineer. The matching is mostly good: diacritics, surname-only, "boxer" → flat, "slick", "crossply" and "BAR" all worked. The gems are fun. But the "technical" content is thin, and the tier inversions are hard to take seriously.

Top 3 improvements:
1. **Write real engineering prompts with curated answer sets and synonym tables**: suspension (double wishbone, MacPherson strut, pushrod, pullrod, multi-link), damper/shock absorber, toe-in/toe-out, camber, anti-dive, aero devices, brake materials. Keep application and compound out of "construction".
2. **Fix nationality and team filters**: the Japanese and French driver sets, and Racing Bulls vs Red Bull. Add short-name and acronym aliases: Papyrus, ISI, Pau, bare GP names.
3. **Rework the tier logic for small or closed sets**, and add a fame floor so that headline answers (Webber, Brock, Ferrari, Kunos) cannot land in the rarest tiers. Also reduce prompt repeats across consecutive days.

## 9. Infra notes

- No red flags and no HTTP 429s.
- Start times: 26 Dec 41 s, 27 Dec 29 s, 28 Dec 21 s, custom 26 s.
- All runs completed. Answer calls were instant.

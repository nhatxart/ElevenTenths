# Beta report: Pedant

## 1. Persona and runs

**Persona:** Pedant, a motorsport statistician and trivia obsessive who hunts for edge cases: wrong prompt wording, incomplete sets, alias exploits and fuzzy-match abuse. Most of my attempts were deliberate adversarial probes, so these scores are lower than my real knowledge would earn.

| Code | Track | Score/700 | Lap | Tiers |
|---|---|---|---|---|
| d.2026-12-29 | Suzuka | 405 | 1:37.271 | 🟪🟩🟪💨🌀✨🟩 |
| d.2026-12-30 | Mount Panorama | 215 | 2:21.959 | 🟩🟨💥💨🟩🟪💥 |
| d.2026-12-31 | Monza | 245 | 1:32.419 | 🟪💨💨🟨🟨🟨🟨 |
| c1.39u.73.124.7.25 (custom, all 8 groups, mix [1,2,4], seed 4242) | Spa-Francorchamps | 415 | 1:54.586 | 💨🟩💨🟪🟪🟨🟪 |

(P) marks a deliberate probe.

## 2. Prompt-by-prompt log

### d.2026-12-29 (Suzuka)
| # | Prompt | Answers | Tier | Comment |
|---|---|---|---|---|
| 1 | Piston engine cylinder layout | "piston" (P, rejected), "V13" (P, rejected), "W16" | 🟪 85 | The generic word and the fake layout were both rejected correctly. "Rotary engine" is in the set; that is fine for a WWI rotary but ambiguous with the Wankel, which is not a piston layout. |
| 2 | Kart racing game | "Mario Kart 9" (P) | 🟩 30 | **WRONG ACCEPT:** a game that does not exist was corrected to Mario Kart 8. |
| 3 | Constructor that won an F1 GP | "Toyota" (P, rejected), "Force India" (P, rejected), "Shadow" | 🟪 85 | The famous non-winners were rejected correctly. Red Bull and Renault are tiered purple, which is absurd. |
| 4 | Nürburgring 24h overall winner 1970–2026 | "Ralf Schumacher" (P, rejected), "Johannes Stuck" (P, rejected; his father won), "Marc Lieb" | 💨 60 | The sibling/son trap was handled well. |
| 5 | Track or circuit in Australia | "Pukekohe" (P, NZ, rejected), "Adelaide" (P) | 🌀 15 | The bare city was silently matched to the Adelaide Street Circuit, although Adelaide International Raceway is also in the set. Borderline. |
| 6 | Moto3 World Champion (2012+) | "Marc Marquez" (P, rejected; his brother Álex is the champion), "Romano Fenati" (P, rejected), "Dalla Porta" | ✨ 100 | Correct. The surname alone matched. The gem fact is bland. |
| 7 | Rally Poland outright winner | "Sebastien" (P, rejected), "Hayden Paddon" (rejected), "Kajetan Kajetanowicz" | 🟩 30 | The generic first name was rejected correctly. The gem (Hans Rauch) had no fact. |

### d.2026-12-30 (Mount Panorama)
| # | Prompt | Answers | Tier | Comment |
|---|---|---|---|---|
| 1 | Circuit that hosted a motorcycle GP | "Monaco" (P, rejected), "Bathurst" (P, rejected), "Opatija" | 🟩 30 | Correct rejections. **TT Circuit Assen, the Cathedral, is the eleven gem.** The Adelaide Street Circuit is in the set, but it never hosted a motorcycle GP. |
| 2 | Racing game published by Sega | "Gran Turismo" (P, rejected), "Daytona USA 3" (P) | 🟨 10 | **WRONG ACCEPT:** a game that does not exist was corrected to Daytona USA. Out Run is latebraker and Virtua Racing is eleven, both iconic. Crazy Taxi counts as a "racing game", which is debatable. |
| 3 | ATCC/Supercars champion (1960+) | "Leo Geoghegan" (P, sibling, rejected), "Todd Kelly" (P, sibling, rejected), "Pete Geoghegan" | 💥 0 | **CORRECT REJECTED:** Ian "Pete" Geoghegan won five ATCC titles (1964, 1966–69) and was universally known as Pete. Peter Brock is tiered purple. |
| 4 | French driver who won Le Mans overall | "Sebastien Loeb" (P, rejected), "Sebastien Bourdais" (P, class winner only, rejected), "Jean-Pierre Jaussaud" | 💨 60 | Good. The set has only 31 entries, which feels thin. |
| 5 | Car homologated or built for Group B | "Peugeot 206 T16" (P) | 🟩 30 | **WRONG ACCEPT:** corrected to "Peugeot 205". The 206 is a different, real car (it was the WRC car). The answer is stored as the road car "Peugeot 205", not the 205 T16. |
| 6 | Constructor that entered the 1961 F1 championship | "Brabham" (P, debuted 1962, rejected), "Lola" (P, debuted 1962, rejected), "Ferguson" | 🟪 85 | Good. The gem (Gilby) had no fact. |
| 7 | F1 GP (2023+) where the race or sprint was red-flagged | "Abu Dhabi Grand Prix" (P, rejected), "Grand Prix" (P, rejected), "2023 Brazilian Grand Prix" | 💥 0 | Rejected because the set has "2023 São Paulo Grand Prix". The rename is pedantically correct, but "Brazilian GP" is the near-universal colloquial name for the Interlagos race, so an alias is warranted. The gem had no fact. |

### d.2026-12-31 (Monza)
| # | Prompt | Answers | Tier | Comment |
|---|---|---|---|---|
| 1 | Circuit that hosted a motorcycle GP (**repeat of 12-30**) | "Ring" (P, rejected), "Circuit" (P, rejected), "Assen" | 🟪 85 | **Single-tier set this time:** every sample was purple and the gem was null. Yesterday the same prompt had Assen as eleven. Tiers are not stable. |
| 2 | Production car under 7:10 on the Nordschleife | "McLaren 570S" (P) | 💨 60 | **WRONG ACCEPT:** corrected to the McLaren 720S. The 570S is nowhere near 7:10. "Radical SR8" and "Radical SR8 LM" are separate entries, and the SR8 LM gem fact is the generic SR8 text. |
| 3 | Car handling, steering-geometry or tyre-grip concept | "Porsche Cayman GT4" (meant as a probe for round 2 but landed on round 3, rejected), "grip" (P) | 💨 60 | **WRONG ACCEPT (generic word):** the single word "grip" matched "Road-holding" for 60 points. "Understeer and oversteer" is purple and "Scrub radius" is yellow, which is inverted. "Traction control system" and "Active Yaw Control" are systems or products, not concepts. |
| 4 | Car model built for the Hypercar class (LMH/LMDh) | "Porsche 962" (P) | 🟨 10 | **WRONG ACCEPT:** the 1980s Group C car was corrected to the Porsche 963. Separately, the gem "Alpine A480" is a rebadged 2018 LMP1 Rebellion R13 that was grandfathered in, not built for Hypercar. Its gem fact text is about the Rebellion R13. |
| 5 | Circuit that hosted an F1 WC GP | "Circuit de la Sarthe" (P) | 🟨 10 | **WRONG ACCEPT (pedantic):** matched "Le Mans". The 1967 French GP ran on the Bugatti Circuit, not the 24-hour Circuit de la Sarthe. "Laguna Seca" then landed on round 6. |
| 6 | Installment of the Asphalt franchise | "Asphalt 10" (P) | 🟨 10 | **WRONG ACCEPT:** a game that does not exist was corrected to "Asphalt 8: Airborne", an odd choice of target. The gem (Asphalt: Injection) had no fact. |
| 7 | Rally Poland outright winner (**repeat of 12-29**) | "Colin McRae" (P, rejected), "Alister McRae" (P, sibling, rejected), "Thierry Neuville" | 🟨 10 | **The gem fact for Hans Rauch describes a Luftwaffe general.** This looks like a wrong-person match; on 12-29 the same gem had no fact. |

### Custom c1.39u.73.124.7.25 (Spa)
| # | Prompt | Answers | Tier | Comment |
|---|---|---|---|---|
| 1 | DTM champion (1984+) | "Kelvin van der Linde" (P, sibling of Sheldon, rejected), "Timo Schneider" (P) | 💨 60 | Corrected to Timo Scheider. This is a real common typo, but "Schneider" is the exact surname of another champion (Bernd). Borderline. |
| 2 | WSBK champion | "Noriyuki Haga" (P, famous non-champion, rejected), "Troy" (P, rejected), "Fred Merkel" | 🟩 30 | All 20 champions appear to be present. Troy Corser (two titles) is eleven, which is odd. The gem had no fact. |
| 3 | Circuit that hosted an F1 WC GP (**repeat of 12-31 prompt**) | "Brooklands" (P, rejected), "Montlhery" (P, rejected), "Pedralbes" | 💨 60 | Both pre-championship venues were rejected correctly. Aintree and Scandinavian Raceway changed tier between 12-31 and this run. |
| 4 | Driver penalised (time, drive-through or stop-go) in a 2024 F1 session | "Max" (P, rejected), "Mick Schumacher" (P, rejected), "Magnussen" | 🟪 85 | Kevin Magnussen was the most-penalised driver of 2024 (he served a race ban), yet he is tiered purple. |
| 5 | Co-driver who won Rally Finland | "Robert Reid" (P, rejected), "Phil Mills" (P, rejected), "Ilkka Kivimaki" | 🟪 85 | Accent-free spelling matched. Good. |
| 6 | F1 engine family or model | "V8" (P, rejected), "Cosworth DFW" (P) | 🟨 10 | **WRONG ACCEPT:** corrected to the Cosworth DFR. The DFW is a real, distinct engine (the 2.5 L Tasman variant of the DFV). |
| 7 | German driver who raced the Daytona 24 | "Michael Schumacher" (P, rejected), "Schumacher" (P, rejected), "Rolf Stommelen" | 🟪 85 | "Jochen Rindt" is in the set as German. He was born in Mainz but raced under an Austrian licence. |

## 3. Unfair or ambiguous prompts
- **Repeated prompts across consecutive days:** "Circuit that hosted a motorcycle Grand Prix" ran on both 12-30 and 12-31. "Rally Poland outright winner" ran on 12-29 and 12-31, with an identical answer set. "Circuit that hosted an F1 WC GP" ran on 12-31 and again in the custom lap.
- **Hypercar models:** the set includes the Alpine A480, which was not "built for" the class. The set also includes the Acura ARX-06, which is LMDh but has only raced in IMSA, not the WEC.
- **Group B:** answers are stored as generic road-car names ("Peugeot 205", "Mazda RX-7"), not the Group B variants. That widens the fuzzy-match target.
- **Car handling concepts:** the set mixes concepts with products and systems (Traction control system, Active Yaw Control, Tire model).
- **Motorcycle GP circuits:** the set includes the Adelaide Street Circuit, which never hosted a motorcycle GP as far as I know.
- **German Daytona drivers:** Jochen Rindt's nationality is ambiguous.
- **Red-flagged GPs:** "2025 Miami Grand Prix" is in the set. I do not recall a red flag there and would like it verified.
- **Rally Finland co-drivers:** Bernard Occelli and Denis Giraudet are in the set. I am not sure their drivers ever won Finland; worth verifying.

## 4. Correct answers rejected
1. **"Pete Geoghegan"** (ATCC champion, 12-30 R3) should match Ian "Pete" Geoghegan, five-time ATCC champion. It probably failed because the entry is stored as "Ian Geoghegan" with no nickname alias. Nicknames are not covered. (The set is 29 entries, so he may be missing altogether; I could not tell.)
2. **"2023 Brazilian Grand Prix"** (red-flagged GP, 12-30 R7) should match "2023 São Paulo Grand Prix". It failed because there is no alias between the colloquial and official names. This is borderline but player-hostile.

## 5. Wrong answers accepted (the main finding)
Fuzzy correction will map almost any near-miss model number or sequel number onto a real answer:
1. **"Mario Kart 9" → Mario Kart 8**, 🟩 30. The game does not exist.
2. **"Daytona USA 3" → Daytona USA**, 🟨 10. The game does not exist (Daytona USA 2 does).
3. **"Asphalt 10" → Asphalt 8: Airborne**, 🟨 10. The game does not exist, and the target is not even the nearest number.
4. **"McLaren 570S" → McLaren 720S**, 💨 60. This is a different car and far slower than 7:10.
5. **"Porsche 962" → Porsche 963**, 🟨 10. The 962 is a famous Group C car from 40 years earlier.
6. **"Peugeot 206 T16" → Peugeot 205**, 🟩 30. The 206 is a real, different car.
7. **"Cosworth DFW" → Cosworth DFR**, 🟨 10. The DFW is a real, distinct Cosworth engine.
8. **"grip" → Road-holding**, 💨 60. A single generic word earned a high tier.
9. **"Circuit de la Sarthe" → Le Mans**, 🟨 10. The F1 race was on the Bugatti Circuit. This one is pedantic, and the cause is the answer being stored as the bare place name "Le Mans".

Borderline: **"Adelaide" → Adelaide Street Circuit**, with two Adelaide circuits in the set. **"Timo Schneider" → Timo Scheider**, where Schneider is another champion's surname.

**Root cause hypothesis:** the edit-distance correction treats digits, and short alphanumeric model codes, like ordinary letters. One changed digit or letter in a model designation ("570S"/"720S", "962"/"963", "DFW"/"DFR", "206"/"205", "9"/"8") is a different object, not a typo. Suggested fix: disable fuzzy correction whenever the differing characters are digits, or the differing token is a short alphanumeric code. Correct only alphabetic name tokens of length 5 or more.

Positive: every famous non-answer and sibling probe was rejected correctly. That covered Toyota, Force India, Ralf Schumacher, Johannes Stuck, Marc Márquez, Leo Geoghegan, Todd Kelly, Loeb, Bourdais, Brabham and Lola (for 1961), Monaco and Bathurst (motorcycle GP), Kelvin van der Linde, Haga, Brooklands, Montlhéry, Mick and Michael Schumacher, McRae and Reid. Generic words were also rejected: piston, Sebastien, Ring, Circuit, Grand Prix, Troy, Max, V8, Schumacher.

## 6. Tier fairness
Tiers often appear inverted, or close to random, relative to fame:
- Red Bull and Renault are purple among F1 GP-winning constructors.
- TT Circuit Assen is eleven on 12-30 and Mugello is purple, while the Adelaide Street Circuit is yellow.
- Mario Kart Wii is latebraker and Super Mario Kart is purple, while Mario Kart: Double Dash and Super Circuit are yellow.
- Out Run is latebraker and Virtua Racing is eleven.
- Mount Panorama is latebraker, while Alice Springs Inland Dragway is yellow.
- Peter Brock is purple.
- Kevin Magnussen is purple for 2024 penalties.
- Troy Corser is eleven among WSBK champions.
- "Understeer and oversteer" is purple.
- The yellow samples are very often the alphabetically first entries (Alfa Romeo/Alpine/Benetton; Adelaide/Albert Park/COTA; Alice Springs/Adelaide/Amaroo). That suggests the default tier is being assigned in list order when popularity data is missing.
- **Single-tier set:** the motorcycle GP circuit prompt on 12-31 had every sample purple and no gem.
- **Unstable tiers:** the same prompt got different tiers on different days (Assen was eleven, then purple; Aintree and Scandinavian Raceway changed tier).

## 7. Facts learned
- Good: the Zeltweg air-base fact is apt, since the 1963–64 races ran on the airfield. The X24 engine, Woody Woodpecker Racing (Konami, GBC) and the Toyota Celica TCT Group B facts were also good.
- **Wrong person:** on 12-31 the gem fact for "Hans Rauch" (Rally Poland winner) describes a Luftwaffe general.
- **Wrong subject:** the "Alpine A480" fact describes the Rebellion R13 (redirect). The "Radical SR8 LM" fact describes the base SR8.
- **Missing facts:** Hans Rauch (12-29), Gilby, the 2023 Mexico City GP, Asphalt: Injection and Troy Corser.
- Bland: "Lorenzo Dalla Porta … is an Italian motorcycle racer"; "William Brown … is an Australian professional racing driver".

## 8. Fun score
**6/10** at my level. The sets are mostly broad and the famous-non-answer defence is solid, but the tiers feel arbitrary and the matcher can be gamed with nonexistent sequel numbers.

Top 3 improvements:
1. Stop fuzzy-correcting digits and short alphanumeric model codes (570S/720S, 962/963, DFW/DFR, Mario Kart 9).
2. Fix the tier assignment. Famous answers are landing in rare tiers, and single-tier or unstable tiers appear when popularity data fails.
3. Validate gem facts against the answer entity (wrong-person and redirect text), and avoid repeating prompts on consecutive days.

## 9. Infra notes
- All four `start` calls succeeded on the first try, with no red flags and no 429s. 12-29 took about 57 s; the others took roughly 30–90 s.
- One procedural slip of my own: I sent two answers in one command after the first answer completed a sector, so my "Porsche Cayman GT4" probe landed on the next prompt. The same thing happened with "Laguna Seca".

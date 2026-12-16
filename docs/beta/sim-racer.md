# Beta report: sim-racer

## 1. Persona

**Sim racer** (`sim-racer`). I play iRacing, ACC, rFactor 2, GT and Forza and know the sim lineage (Papyrus, GPL, ISI, Kunos, Polyphony). I know the real tracks very well from the sims, and real-world racing at moderate depth (GT3, the Ring, Spa).

| Run | Code | Track | Score | Lap | Tiers |
|---|---|---|---|---|---|
| Date 2026-12-20 | d.2026-12-20 | Spa-Francorchamps | 220/700 | 2:01.829 | 🟪🟨🌀🟩🟨💨🟨 |
| Date 2026-12-21 | d.2026-12-21 | Nordschleife | 255/700 | 7:31.982 | 🟪💨🟩🟨🟩🟨🟩 |
| Date 2026-12-22 | d.2026-12-22 | Laguna Seca | 290/700 | 1:32.861 | 🟨🟩🟩🟩🟩💨✨ |
| Custom (sim-racing, tracks-events, gt-touring; [2,3,2], seed 4242) | c1.39u.5g.232.7.25 | Spa-Francorchamps | 285/700 | 1:59.414 | 🟨💨🟪🟨💨🟩🟩 |
| Extra custom (sim-racing, gt-touring; [2,3,2], seed 777) | c1.ll.1w.232.7.25 | Circuit de la Sarthe | 140/700 | 4:04.800 | 🟩🟩🟨💨💥💥🟨 |

The extra custom run was not in the brief. I added it because the first four laps had no GT3 car prompt, and GT3 car names were a focus area.

## 2. Prompt-by-prompt log

Probes (deliberate variants that test the matcher) are marked **[probe]**.

### d.2026-12-20 (Spa)
1. *Monaco GP winner (F1, easy)*: "Jarno Trulli" scored 🟪. Fair. Graham Hill ("Mr Monaco", 5 wins) sits in latebraker, which is rarer than Button (green).
2. *Racing video game released in arcades (easy)*: "Sega Rally" was rejected **[probe, but a genuine common name]**. "Sega Rally Championship" scored 🟨. The short name everyone uses should match.
3. *Japanese driver in WEC (mid)*: "Ryo Hirakawa" scored 🌀. The set lists **André Lotterer** (German) as a yellow "Japanese" driver.
4. *Moto2 champion (mid)*: "Johann Zarco" scored 🟩. Fine. The same prompt appeared on 12-21 too.
5. *N24 winner 1970–1999 (mid)*: "Hans Stuck" was rejected **[probe]**. "Hans-Joachim Stuck" scored 🟨. The rejection is defensible, because Hans Stuck is the father's name. Lauda (1973) is correctly in the set.
6. *Rally Italia Sardegna winner (deep)*: "Dani Sordo" scored 💨. Fine. The gem, Hänninen, won the 2010 IRC round there, which counts but is debatable for "Rally Italia Sardegna".
7. *F1 engine family/model (deep)*: "DFV" **[probe abbreviation]** matched Cosworth DFV and scored 🟨. The abbreviation was handled well.

### d.2026-12-21 (Nordschleife)
1. *Monaco GP winner*: "Olivier Panis" scored 🟪. This is the **same prompt as 12-20 round 1**.
2. *F1 GP winner for Lotus (easy)*: "Elio De Angelis" scored 💨, and the capitalisation was handled. The set has only 12 names and no Räikkönen (2012–13 Lotus F1 Team wins). The constructor is arguably ambiguous, but players will try him. The gem (Innes Ireland) has **no fact**. Jim Clark is green.
3. *American Le Mans overall winner (mid)*: "Masten Gregory" scored 🟩. Good set (Shelby, the Whittingtons, Holbert, Cobb).
4. *Moto2 champion (mid)*: "Marquez" **[probe, surname only]** silently resolved to Marc Márquez and scored 🟨. Álex is also a Moto2 champion. Both are yellow, so there was no harm this time, but ambiguous surnames resolve without notice.
5. *Brake type/component/technique (mid)*: "trail braking" scored 🟩. Nice that a driving technique counts. Bare "Brake" is a yellow answer, which is too generic.
6. *Asphalt franchise installment (deep)*: "Asphalt 8" **[probe, number only]** matched Asphalt 8: Airborne and scored 🟨. Sequel numbers work.
7. *Rally Australia winner (deep)*: "Petter Solberg" scored 🟩. Fine.

### d.2026-12-22 (Laguna Seca)
1. *Le Mans entrant team (easy)*: "Joest" matched Joest Racing and scored 🟨. The short name was handled. The gem, Tokai University, did enter Le Mans, but its fact is a generic university blurb.
2. *Aero device/concept (easy)*: "Gurney flap" scored 🟩. The set has only 12 entries for a broad prompt: no rear wing, splitter or dive plane/canard as far as the samples show.
3. *WRC title-winning car (mid)*: "Delta Integrale" was rejected, "Lancia Delta Integrale" was rejected, and "Lancia Delta" matched **Lancia Delta HF 4WD** and scored 🟩. The Integrale, the most iconic WRC title car, appears to be missing.
4. *ATCC/Supercars champion (mid)*: "Craig Lowndes" scored 🟩. Fine. The tiers are recency-weighted (Feeney yellow, Whincup green).
5. *Circuit in France (mid)*: "Rouen-Les-Essarts" scored 🟩. The set has only 25 circuits, so Montlhéry, Nogaro, Albi and Lédenon may be missing. I could not probe this.
6. *Studio that developed a sim racing game (deep)*: "ISI" was rejected **[probe abbreviation]**. "Image Space Incorporated" scored 💨. The yellow samples are Sega, Electronic Arts and Konami.
7. *Raced F1 for both Ferrari and McLaren (deep)*: "Stefan Johansson" scored ✨. Good set (Ickx, Tambay, G. Villeneuve one-offs included).

### Custom c1.39u.5g.232.7.25 (Spa)
1. *Arcade racing game (easy)*: "Out Run" scored 🟨. This is the **same prompt as 12-20**.
2. *DTM champion (easy)*: "Laurent Aiello" **[probe, no accent]** matched Aïello and scored 💨.
3. *Country that hosted an F1 GP (easy)*: "Morocco" scored 🟪. **Bahrain is the ✨ gem**, Monaco and Austria are purple, and Italy is latebraker.
4. *Namco racing game (mid)*: "R4" was rejected **[probe]**, although the official title is "R4: Ridge Racer Type 4". "Ridge Racer Type 4" scored 🟨. The gem fact for "Motocross Go!" is **just the title**.
5. *Bathurst winner 2010–2026 (mid)*: "Alexandre Premat" **[probe, no accent]** scored 💨.
6. *F1 GP 2023+ with a red flag (deep)*: "2023 Dutch Grand Prix" scored 🟩. I am not sure the 2025 Miami and 2025 Belgian GPs were red-flagged in the race or sprint.
7. *Sim racing video game (deep)*: "AMS2" was rejected **[probe abbreviation]**. "rFactor 2" scored 🟩, but the display shows **"RFactor 2"** with the wrong capitalisation.

### Extra custom c1.ll.1w.232.7.25 (Le Mans)
1. *DTM champion*: "Ekstrom" **[probe, surname, no accent]** matched Mattias Ekström and scored 🟩. This is the same prompt as the previous custom run.
2. *Arcade racing game*: "Daytona USA 2" scored 🟩. This is the third time I got this prompt.
3. *ATCC/Supercars champion*: "SVG" was rejected **[probe nickname]**. "Peter Brock" scored 🟨. This is the same prompt as 12-22.
4. *Studio that developed a racing game (mid)*: "Kunos" was rejected **[probe short name]**. "Kunos Simulazioni" scored 💨. The gem (NetEase Games) has **no fact**.
5. *Bathurst 12 Hour winning car (mid)*: "AMG GT3" was rejected **[probe]**, "Mercedes-AMG GT3" was rejected, and "Audi R8 LMS" scored **💥**. The set contains "Mercedes-AMG GT3 Evo" and "Audi R8 LMS GT3".
6. *Studio that developed a sim racing game (deep)*: "Reiza" was rejected **[probe]**, "Reiza Studios" was rejected, and "SimBin" scored **💥**. This is the same prompt as 12-22. The gem (Motorsport Games) has **no fact**.
7. *Spa 24 Hours winner (deep)*: "Laurens Vanthoor" scored 🟨. Fine.

## 3. Unfair or ambiguous prompts
- **Sim studio prompt:** The set has 29 entries and is polluted by publishers and arcade houses (Sega, EA and Konami are yellow), while core sim studios are missing (Reiza Studios, SimBin/Sector3). For a sim player this is the most frustrating prompt: the "obvious" answers to an enthusiast score 0.
- **Bathurst 12 Hour car:** GT3 names need the exact Wikipedia article title. The same car is "Audi R8 LMS" to everyone, "Mercedes-AMG GT3" vs "… Evo", and so on. Mixing chassis codes ("BMW E90") with model names ("Toyota Supra") makes the expected granularity unclear.
- **WRC title car:** The granularity is unclear (Delta HF 4WD vs Integrale), and the Integrale seems to be absent.
- **Lotus GP winner:** Whether Lotus F1 Team (2012–15) counts is ambiguous. Räikkönen is not accepted.
- **Repetition:** Several prompts recur across consecutive days and custom codes: Monaco winners (20 & 21), Moto2 champions (20 & 21), the arcade game prompt (20 plus both customs), the sim studio prompt (22 plus custom2), Supercars champions (22 plus custom2) and DTM champions (both customs). The pool feels small fast for a daily player.
- **Brake prompt:** It accepts "Brake" itself, which is a zero-knowledge answer.

## 4. Correct answers rejected
| Input | Should match | Likely cause |
|---|---|---|
| `Sega Rally` | Sega Rally Championship (arcade, 1995) | no alias for the common short name |
| `ISI` | Image Space Incorporated | no abbreviation alias |
| `AMS2` | Automobilista 2 | no abbreviation alias. I could not check whether AMS2 is in the sim game set at all. |
| `Kunos` | Kunos Simulazioni | no alias that drops the company suffix (yet "Joest" matched Joest Racing) |
| `Reiza`, `Reiza Studios` | Reiza Studios (Automobilista, Game Stock Car) | missing from the sim studio set |
| `SimBin` | SimBin Studios / Sector3 (GTR, GT Legends, Race 07, RaceRoom) | missing from the sim studio set, or renamed. Race 07 is in the game set, but its studio is not accepted. |
| `Audi R8 LMS` | Audi R8 LMS GT3 | dropping the trailing "GT3" breaks the match, and "Audi R8 LMS" is the car's actual name |
| `AMG GT3`, `Mercedes-AMG GT3` | Mercedes-AMG GT3 Evo | the "Evo" suffix is required, and GT3 variants (Evo/Evo2) should fold |
| `Delta Integrale`, `Lancia Delta Integrale` | Lancia Delta HF Integrale (1988, 1989, 1991 titles) | appears to be missing from the set (only HF 4WD). "Lancia Delta" got the HF 4WD. |
| `R4` | R4: Ridge Racer Type 4 | the official title prefix was not indexed |
| `SVG` | Shane van Gisbergen | no nickname alias. The initials are universal in Supercars. |
| `Hans Stuck` | Hans-Joachim Stuck | borderline: it is defensible because the father is a different Hans Stuck, who did not win the N24 in 1970–99 |

## 5. Wrong answers accepted (in the answer set)
- **André Lotterer** is listed as a yellow answer for "Japanese driver in WEC". He is German. He raced in Japan for years, which probably caused the confusion.
- **Sega, Electronic Arts, Konami** are listed for "studio that developed a sim racing video game". These are publishers and arcade developers. Konami is not a sim racing developer by any normal definition.
- **"Vic Viper"** is in the arcade racing game set. I know it as the Gradius ship, not a racing game. This is unverified, so please check it.
- **"Race Drivin'"** is in the sim game set. It is an Atari arcade title, so this is borderline (Hard Drivin' was pitched as a "sim").
- **"Brake"** is accepted as a "brake type/component". It is a tautology.
- **"Marquez"** silently became Marc Márquez when Álex also qualifies. This is harmless here but worth a disambiguation rule.
- These are unsure: "Rebaque" as a Le Mans entrant, "2025 Miami GP" and "2025 Belgian GP" as red-flagged races, and "Oliver Solberg" as a Sardegna outright winner (possible for 2026, which I cannot verify).

## 6. Tier fairness
- **F1 host countries:** Bahrain is ✨ (rarest), Monaco and Austria are 🟪, and Italy is 💨, while India is 🟨. Famous answers scored as rare. This is the worst tiering I saw.
- **Monaco winners:** Graham Hill (5 wins) is latebraker while Button and Coulthard are green.
- **WRC title cars:** Citroën DS3 WRC is ✨, and the Xsara WRC and Peugeot 206 WRC are 🟪 (Loeb and Grönholm era cars), while the Audi Quattro A2 is green.
- **Sim games:** Project CARS is 💨. **Sim studios:** Papyrus is 🟪 while Konami is 🟨. Popularity outside sim racing drives the tiers, not sim relevance.
- **N24 1970–99:** "Prince Ferfried of Hohenzollern" is green, so an obscure name scored as common.
- **Japanese WEC:** Kazuki Nakajima (3× Le Mans winner) is green while the non-Japanese Lotterer is yellow.
- There were no single-tier sets. Most sets spread nicely across 5–6 tiers.

## 7. Facts learned
- Good: Price Cobb (Le Mans 1990), Ingvar Carlsson's two 1989 WRC wins, the Aston Martin RB6 engine in the set, Louis Rigal, X Motor Racing (Exotypos, Russia, 2007) and the Asphalt: Injection Vita release.
- **Broken or empty:** The gem facts are missing for Innes Ireland (Lotus), NetEase Games and Motorsport Games. "Motocross Go!" has the title only.
- **Off-topic:** The Tokai University fact is a university blurb with no Le Mans link. The Bahrain and Morocco-style country facts are geography, not racing.

## 8. Fun score: 6/10
The real-racing prompts (Le Mans, rally, Ferrari/McLaren, DTM) are a joy. The accent-free and surname matching is great (Aiello, Premat, Ekstrom, De Angelis, DFV, Joest, Asphalt 8). But the actual sim racing content is the weakest part for this persona: polluted studio sets, missing Reiza and SimBin, and no abbreviations.

Top 3 improvements:
1. **Aliases for sim and GT3 names:** ISI, AMS2, ACC, GT7, rF2, Kunos, SimBin→Sector3, SVG and the like. Also fold GT3 suffixes and variants: "Audi R8 LMS" = "… GT3", "Mercedes-AMG GT3" = "… Evo".
2. **Clean the sim studio set:** Drop publishers and arcade houses (Sega, EA, Konami, Nintendo), and add Reiza Studios, SimBin/Sector3, Studio 397, Slightly Mad Studios and iRacing.com Motorsport Simulations.
3. **Reduce prompt repeats across days, and fix tiering on small or famous sets:** host countries, Monaco winners and Loeb-era cars.

## 9. Infra notes
- 12-20 start: **2 red flags** ("no recipe resolved for slot 5", timeout after 30000 ms). The first retry took ~95 s and also failed. The third try succeeded after I played 12-21 in between (14.5 s, probably cache-warm). There were no explicit 429s.
- Start times: 12-21 60 s, 12-22 68 s, custom 99 s, custom2 40 s.
- I did not read `.rounds.json` or any resolver or recipe code at any point.
- I could not test these focus items because no prompt allowed them: GT7, ACC, rF2 as abbreviations (rF2 only in long form, "rFactor 2", which matched), platform names, and Gran Turismo sequel numbers. GT7 appears in the sim game set, so arcade pollution there looks limited (GT for Boys and Race Drivin' are the oddities).

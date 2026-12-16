# Beta report: weekend-fan

## 1. Persona and runs

**Persona:** a casual but keen fan. I've watched every F1 weekend for ten years and MotoGP sometimes, and I know the Le Mans and Bathurst highlights. No engineering or sim depth.

| Code | Track | Score/700 | Lap | Tiers |
|---|---|---|---|---|
| d.2026-12-17 | Mount Panorama | 70 | 2:28.225 | 🟨🟨🟨🟨🟨🟨🟨 |
| d.2026-12-18 | Circuit de la Sarthe | 300 | 3:53.143 | 🟩💨✨🟩🟨💨🟨 |
| d.2026-12-19 | Suzuka | 180 | 1:44.343 | ✨🟨🟩🟨🟨🟨🟨 |
| c1.39u.b.331.7.25 (custom: open-wheel, two-wheels, endurance; mix [3,3,1]; seed 4242) | Spa-Francorchamps | 130 | 2:05.171 | 🟨🟩🟩🟨🟩🟨🟨 |

## 2. Prompt-by-prompt log

Probes are inputs I typed on purpose to test the matcher (a surname only, a nickname, no accents, an alternate name). They are marked (probe).

### d.2026-12-17 (Mount Panorama), 70
| # | Prompt | Answer(s) | Tier | Comment |
|---|---|---|---|---|
| 1 | Moto3 champion (2012+) [deep] | Pedro Acosta | 🟨 | Fair. But Izan Guevara got green, the same tier as Joan Mir (a MotoGP champion), and Brad Binder (a MotoGP winner) got latebraker. That feels upside down. |
| 2 | DTM champion (1984+) [easy] | Paul di Resta | 🟨 | Fair. Bernd Schneider and Ekström got green while Rockenfeller got yellow, which feels backwards. |
| 3 | US track [mid] | COTA (probe: acronym) | 🟨 | The acronym matched. Fine. |
| 4 | PS2 racing game [mid] | Gran Turismo 4 | 🟨 | Fair. The Sonic Riders gem is fun. |
| 5 | Group B car [mid] | Audi Quattro | 🟨 | Fair for the Quattro. But the Escort RS1700T (never raced) got yellow, while the Delta S4 and RS200 got latebraker. That is inverted. |
| 6 | 1950 F1 constructor (incl. Indy) [deep] | Alfa Romeo | 🟨 | Fair. The gem fact "Olson was a racing car constructor." says nothing. |
| 7 | ALMS driver [deep] | Allan McNish | 🟨 | Fair. But the gem is **Lucas di Grassi**, a former F1 driver and Formula E champion. Famous scored as rarest. |

### d.2026-12-18 (Circuit de la Sarthe), 300
| # | Prompt | Answer(s) | Tier | Comment |
|---|---|---|---|---|
| 1 | Austrian F1 driver [easy] | Christian Klien | 🟩 | Fair for Klien. Gerhard Berger was in green with Helmut Koinigg; Berger should be yellow. |
| 2 | Premier-class bike champion [easy] | Schwantz (probe: surname only) | 💨 | The surname matched. 60 is generous but defensible. |
| 3 | Racing game 1970–89 [mid] | Outrun (probe: spacing) | ✨ | It matched "Out Run", but **Out Run scored as the gem**. It is one of the most famous arcade racers ever. The gem also had **no fact**. |
| 4 | N24 winner 2000–2026 [mid] | Timo Bernhard | 🟩 | Fair. The samples include Altfrid Heger and Volker Strycek, who I think of as 1980s/90s winners (see §3). |
| 5 | Australian track [mid] | Bathurst (probe: common name) | 🟨 | Matched Mount Panorama Circuit. Good. |
| 6 | Suspension layout/component [deep] | pushrod | 💨 | **It matched "Pull-rod suspension"**, which is the opposite layout. Probably via a redirect. The "Timmis system" gem is about railway springs. |
| 7 | Rally Australia winner [deep] | Sebastien Loeb (probe: no accent) | 🟨 | The accent-free spelling matched. Fair. |

### d.2026-12-19 (Suzuka), 180
| # | Prompt | Answer(s) | Tier | Comment |
|---|---|---|---|---|
| 1 | Barcelona F1 winner [easy] | Pastor Maldonado | ✨ | It's a one-off winner, so a gem is defensible. But every F1 fan knows this trivia. |
| 2 | 250cc champion [mid] | Max Biaggi | 🟨 | Fair. The "telephone technician" gem fact (Mario Lega) is fun. |
| 3 | Group B car [mid] | Peugeot 205 T16 | 🟩 | It matched the road car article "Peugeot 205". **The prompt and answer set are identical to 12-17 R5**, two days earlier. |
| 4 | N24 winner 1970–99 [mid] | Hans Stuck → Hans-Joachim Stuck | ❌ then 🟨 | "Hans Stuck" was rejected. That is the common English name for H-J Stuck, though his father has the same name. Prince Ferfried of Hohenzollern got green, which is too common for someone that obscure. The gem fact says Oestreich is "currently competing in TCR International Series", which is stale. |
| 5 | Brazilian track [mid] | Interlagos (probe: common name) | 🟨 | Matched Autódromo José Carlos Pace. Good. |
| 6 | Sim racing studio [deep] | Codemasters | 🟨 | Fair. |
| 7 | British driver at Daytona 24 [deep] | Lando Norris | 🟨 | Fair. But the gem is **Dario Franchitti**: three Indy 500 wins, four IndyCar titles, and a Daytona 24 win. Bob Evans got yellow, which may be name-collision traffic. |

### Custom c1.39u.b.331.7.25 (Spa), 130
| # | Prompt | Answer(s) | Tier | Comment |
|---|---|---|---|---|
| 1 | WEC driver [easy] | Kamui Kobayashi | 🟨 | Fair. The Shinji Nakano gem had **no fact**. |
| 2 | Monza F1 winner [easy] | Gasly (probe: surname only) | 🟩 | Matched. Antonelli is listed as yellow; I can't verify a Monza win, as it would be after my knowledge. |
| 3 | Motorcycle GP circuit [easy] | Phillip Island | 🟩 | Fair. But **TT Circuit Assen got latebraker**, and Assen is the most famous bike track there is. Adelaide Street Circuit got yellow; I don't believe it ever hosted a bike GP (see §3). |
| 4 | Swiss WEC driver [mid] | Sebastien Buemi (probe: no accent) | 🟨 | Fair. The oversteer tier showed up for the first time. |
| 5 | F1 race-winning constructor [mid] | Jordan | 🟩 | Fair. "Cooper" and "Cooper-Maserati" are listed as separate answers, which is inconsistent. |
| 6 | WSBK champion [mid] | Foggy (probe: nickname) | 🟨 | The nickname matched. Troy Bayliss got latebraker, which is too rare for a three-time champion and Ducati icon. |
| 7 | ALMS driver [deep] | Tom Kristensen | 🟨 | **Same prompt, answer set and gem (di Grassi) as 12-17 R7.** |

## 3. Unfair or ambiguous prompts
- **Repeats:** the Group B prompt was on 12-17 R5 and again on 12-19 R3. The ALMS prompt was on 12-17 R7 and again in the custom R7. Each repeat had identical samples and gems. Over three days this feels stale.
- **N24 date ranges may leak:** Altfrid Heger shows up in both the 1970–99 set and the 2000–2026 set. Volker Strycek (whom I associate with the 1984 win) is in the 2000–2026 set. I'm not 100% sure, so please check the year filter.
- **Bike GP circuits:** Adelaide Street Circuit is listed, and I don't believe it hosted a motorcycle GP. Low–medium confidence.
- **Suspension "any layout, component or damper"** is very broad. It includes "Axle" and a railway spring system (Timmis).
- **Hans Stuck** really is ambiguous between father and son. The rejection is defensible, but it should come with a hint.

## 4. Correct answers rejected
- `Hans Stuck` on "N24 winner 1970–99" should match Hans-Joachim Stuck, who won in 1970 and 1998 and is widely called "Hans Stuck" in English. It probably failed because the father has his own article named "Hans Stuck". Suggestion: accept it when only one of the two is in the answer set.

## 5. Wrong answers accepted
- `pushrod` matched **Pull-rod suspension**. Push-rod and pull-rod are opposite layouts, so it should match a push-rod entry or be rejected. The cause is probably a Wikipedia redirect or shared article. At minimum, the label shown is wrong.
- Borderline: `Peugeot 205 T16` matched the road car "Peugeot 205". It's acceptable, but the display name should be the T16.

## 6. Tier fairness (focus area after the rarity fix)
Better, but not fixed. Most mid-size sets (15–60 answers) look sensible: Lauda, Rossi, Loeb, Ferrari and Interlagos are yellow, and real unknowns are purple or gem. But there are still clear **famous-as-rare inversions**:
- **Out Run → ✨ eleven** (game set, 156 answers)
- **Dario Franchitti → ✨ eleven** (Daytona British drivers, 139 answers)
- **Lucas di Grassi → ✨ eleven** (ALMS, 410 answers), seen twice
- **TT Circuit Assen → 💨**, **Troy Bayliss → 💨**, **Lancia Delta S4 / Ford RS200 → 💨**, **Brad Binder → 💨**
- Obscure-as-common: **Ford Escort RS1700T → 🟨**, **Bob Evans → 🟨** (maybe the restaurant chain's traffic), **Prince Ferfried of Hohenzollern → 🟩**, **Helmut Koinigg → 🟩** (the same tier as Berger), Izan Guevara 🟩 (the same tier as Joan Mir).
- Pattern: the worst inversions are in the **big sets (139–410 answers)**. Also, the samples in those sets are suspiciously alphabetical (all W, or D/E, or A/C). I suspect the rarity scores there come from a partial or alphabetical window.
- No set had every answer in a single tier. The oversteer tier showed up only once in 28 sectors.

## 7. Facts learned
- Good: Mario Lega (250cc champion) was also a telephone technician. Sonic Riders: Zero Gravity counts as a PS2 racer. The Toyota Celica TCT was a Group B car. Ingvar Carlsson won two WRC rounds in 1989. Visual Sciences was founded by a former DMA Design employee.
- Empty or boring: "Olson was a racing car constructor." Also flat one-liners for Per Stureson, Karl Oppitzhauser and Christian Mamerow ("is a German racing driver").
- Missing facts: Out Run (12-18 R3) and Shinji Nakano (custom R1).
- Stale: Markus Oestreich is "currently competing in the TCR International Series", which ended in 2017.
- Off-topic: the Timmis system is a railway spring design. The Eagle-Weslake fact describes All American Racers (acceptable).

## 8. Fun score: 6/10
Free-text answers with surname, nickname and acronym matching (Schwantz, Foggy, COTA, Bathurst, Interlagos) feel great. As a casual fan, though, I mostly score yellow; one run was all 7 yellow. Gems feel random when they are famous people.
1. Fix rarity in big answer sets (Out Run, Franchitti, di Grassi, Assen), and make the reveal samples representative rather than alphabetical.
2. Stop repeating prompts within a few days, and don't reuse daily prompts in a custom challenge.
3. Raise gem fact quality: skip facts that are missing, one-line ("X is a racing driver") or stale, and choose a more interesting sentence.

## 9. Infra notes
- No red flags and no 429s on any start.
- Start times: 12-17 and 12-18 were well under the 300 s timeout (not timed precisely), 12-19 took 74 s, and the custom took 63 s.
- Each run printed the node `UNDICI-EHPA` experimental warning, which is harmless.

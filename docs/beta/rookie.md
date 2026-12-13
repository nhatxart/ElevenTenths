# Beta report: rookie

## 1. Persona

**Rookie.** I got into F1 through a streaming docuseries about a year ago. I know current F1 drivers and teams, Senna, Schumacher, Hamilton, and Le Mans by name. I know almost nothing about rally, bikes, GT, sim racing or engineering.

| Code | Track | Score /700 | Lap | Tiers |
|---|---|---|---|---|
| d.2026-12-14 | Interlagos | 155 | 1:24.222 | 🟩🟨🟨🟨🟪🟨💥 |
| d.2026-12-15 | Interlagos | 205 | 1:22.963 | 🟨🟪🟨💨🟨💥🟩 |
| d.2026-12-16 | Laguna Seca | 265 | 1:33.584 | 🟩💨💨🟨🟪🟨🟨 |
| c1.39u.3l.421.7.25 (custom: open-wheel + tracks-events, mix [4,2,1], seed 4242) | Spa-Francorchamps | 380 | 1:55.886 | 🟨✨🟨🟩🟪💨🟪 |

## 2. Prompt-by-prompt log

Probes are deliberate matcher tests. They are marked **(probe)**.

### d.2026-12-14 (Interlagos)

| # | Prompt | Answer(s) | Tier | Comment |
|---|---|---|---|---|
| 1 | Name a video game in the Need for Speed series (easy) | Need for Speed Most Wanted | 🟩 30 | The missing colon was fine. Underground and Underground 2, among the most famous NFS games, scored purple, while Hot Pursuit 2 and High Stakes scored yellow. |
| 2 | WRC drivers' title winner (easy) | Sebastien Loeb **(probe: no accent)** | 🟨 10 | Fair. Loeb is the one rally name I know. |
| 3 | Circuit that hosted an F1 World Championship GP (mid) | Imola **(probe: town name)** | 🟨 10 | Matched Autodromo Enzo e Dino Ferrari, which is good. But Ain Diab and Aintree scored yellow, the same tier as Imola. |
| 4 | Fastest race lap at Interlagos in F1 since 2004 (mid) | Max Verstappen | 🟨 10 | Fair, a good newcomer prompt. |
| 5 | Car handling, steering-geometry or tyre-grip concept (mid) | understeer | 🟪 85 | Too generous. "Understeer and oversteer" is the most basic handling term (the game even names a tier after it), yet it scored purple. Ackermann steering geometry scored yellow. The gem was "Wheelbase". |
| 6 | Le Mans prototype car model, any era or class (deep) | Ferrari / Ferrari 499P / Porsche 919 | rejected / **rejected** / 🟨 10 | The 499P (an LMH that won Le Mans in 2023, 2024 and 2025) was **rejected**. The 919 was a stretch for my persona, a half-remembered name. The gem fact was for the wrong car (see section 7). |
| 7 | Team that won the Nürburgring 24h overall more than once (deep) | BMW / Porsche / pass | 💥 | Rejecting the manufacturers was fair under "team". I had no chance as a rookie. |

### d.2026-12-15 (Interlagos again)

| # | Prompt | Answer(s) | Tier | Comment |
|---|---|---|---|---|
| 1 | Car manufacturer that won the Spa 24 Hours overall (easy) | Mercedes **(probe: short name)** | 🟨 10 | Matched Mercedes-Benz. Fair. |
| 2 | Rider who raced in the MotoGP class, 2002 onwards (easy) | Rossi **(probe: surname only)** | 🟪 85 | **Single-tier set:** all 160 riders were purple and there was no gem. Valentino Rossi scored 85, which is absurd. |
| 3 | Racing game developed by Polyphony Digital (mid) | Gran Turismo | 🟨 10 | Fair. I knew it from the movie. The gem (GT HD Concept) had no fact. |
| 4 | Circuit that hosted an F1 World Championship GP (mid) | Miami **(probe: city)** | 💨 60 | The same prompt as yesterday. Miami is on the current calendar and was talked about a lot, so 60 is generous. The tiers changed from yesterday (Ain Diab and Aintree went from yellow to green). |
| 5 | Driver who finished on the podium in an F1 GP for Ferrari (mid) | Carlos Sainz | 🟨 10 | Fair. Barrichello scored purple, which is too high for a famous Ferrari driver. A sample read "Juan Fangio" (the "Manuel" is missing). |
| 6 | Car model built for Group C, 1982–1993 (deep) | Jaguar / Porsche / pass | 💥 | Rejecting the makes was fair. Way beyond me. |
| 7 | Driver who won the Monte Carlo Rally outright before 1980 (deep) | Sandro Munari | 🟩 30 | **I learned this from yesterday's gem fact!** That was a genuinely satisfying moment. |

### d.2026-12-16 (Laguna Seca)

| # | Prompt | Answer(s) | Tier | Comment |
|---|---|---|---|---|
| 1 | Car manufacturer that won the Spa 24 Hours overall (easy) | Audi | 🟩 30 | **The same prompt as yesterday's round 1**, with the same answer set and the same gem. I answered from memory. |
| 2 | Rider who raced in the MotoGP class, 2002 onwards (easy) | Marc Marquez **(probe: no accent)** | 💨 60 | **The same prompt as yesterday's round 2.** Yesterday the set was single-tier with no gem. Today it is fully tiered with a gem (Kagayama). Márquez scored 60 while Bagnaia scored yellow. |
| 3 | Street circuit that hosted motor racing (mid) | Las Vegas **(probe: city)** | 💨 60 | Matched Las Vegas Strip Circuit. Monaco scored oversteer (15), but the Bucharest Ring and Moulay El Hassan scored yellow. |
| 4 | Car model for the Hypercar class, LMH or LMDh (mid) | Ferrari 499P | 🟨 10 | Accepted here, which confirms the 12-14 rejection was a data gap. The gem was Alpine A480, but its fact is for the Rebellion R13. |
| 5 | Type or construction of tyre, not a brand (mid) | slicks **(probe: plural)** | 🟪 85 | Matched Racing slick. **Single-tier set** (all purple, no gem). "Slicks" is the first thing any F1 fan would say. |
| 6 | Driver who won an F1 GP after starting P6 (deep) | Lewis Hamilton | 🟨 10 | It was a guess. Fair. The gem (Carlos Pace) had no fact, which is a missed chance: Interlagos is named after him. |
| 7 | Installment of the Top Gear racing franchise (deep) | Top Gear | 🟨 10 | Typing the franchise name scores, because it matches the 1992 game. As a newcomer I only knew Top Gear as the TV show. |

### Custom c1.39u.3l.421.7.25 (Spa)

| # | Prompt | Answer(s) | Tier | Comment |
|---|---|---|---|---|
| 1 | F1 World Drivers' Champion (easy) | Senna **(probe: surname only)** | 🟨 10 | Fair. The sample list shows **"Kimi Antonelli" as a champion** (see section 5). |
| 2 | Country that hosted an F1 World Championship GP (easy) | Qatar | ✨ 100 | A current calendar country was the gem, and its gem fact is "Qatar is a country in West Asia." India scored yellow and Bahrain purple. The tiers look like general country fame, not motorsport rarity. |
| 3 | Driver who won an F1 GP for Ferrari (easy) | Leclerc **(probe: surname only)** | 🟨 10 | Fair. **Lewis Hamilton is listed as a Ferrari GP winner** (see section 5). The gem (Tony Brooks) had no fact. |
| 4 | Grand Prix that was a round of the F1 World Championship (easy) | Dutch GP **(probe: abbreviation)** | 🟩 30 | "GP" was accepted, which is nice. The Monaco and Italian GPs scored latebraker (60) and the US and Spanish GPs scored purple, which is far too rare. |
| 5 | Constructor that won an F1 World Championship GP (mid) | Red Bull | 🟪 85 | **Single-tier set**, all purple. Red Bull scored 85. |
| 6 | Street circuit that hosted motor racing (mid) | Singapore **(probe: city)** | 💨 60 | Matched Marina Bay. The prompt repeats 12-16. Monaco moved from oversteer to yellow, and the gem was the same. |
| 7 | Driver given a time, drive-through or stop-go penalty in F1 in 2024 (deep) | Norris **(probe: surname only)** | 🟪 85 | I remembered Austria 2024. **Single-tier set** again, so "deep" meant nothing. |

## 3. Unfair or ambiguous prompts

- **"Name a Le Mans prototype car model (any era or class)"** (12-14 R6): "any era or class" invites current Hypercars, but the Ferrari 499P was rejected. The prompt promises more than the data covers.
- **"Name an installment of the Top Gear racing franchise"** (12-16 R7): a newcomer reads "Top Gear" as the TV show. Also, typing the franchise name itself earns points, so the prompt gives away an answer.
- **"Name a team that has won the Nürburgring 24 Hours overall more than once"** (12-14 R7): "team" versus manufacturer is unclear. BMW and Porsche were rejected while Alpina, a manufacturer/tuner, counts. The prompt could say "(entrant/team, not manufacturer)".
- **Repeated prompts across days:** "circuit that hosted an F1 GP" ran on 12-14 and 12-15. Spa 24h manufacturers and MotoGP riders were rounds 1 and 2 on both 12-15 and 12-16, with identical sets and gems. "Street circuit" ran on 12-16 and in the custom lap. Interlagos was the track on 12-14 and 12-15. Players who come back daily get free memory points, and the game feels stale.
- **The engineering and racing-game prompts in daily laps** were fine for a rookie at "mid", as long as the concept is common (understeer, slicks).

## 4. Correct answers rejected

1. **`Ferrari 499P`** for "Le Mans prototype car model (any era or class)" (d.2026-12-14 R6). It should match the Ferrari 499P, an LMH prototype and three-time overall Le Mans winner. The same input was accepted for the Hypercar prompt on 12-16. Likely cause: the LMP recipe's source (a category or list) covers LMP1/LMP2/older prototypes but not LMH/LMDh. Toyota GR010, Porsche 963 and the others are probably missing too.

(Rejections I consider fair: Ferrari, BMW, Porsche and Jaguar, given as makes where a model or team was asked for.)

## 5. Wrong answers accepted (in the answer pools)

I did not get any wrong answer accepted myself. The pools shown in the reveals contain doubtful entries:
1. **"Kimi Antonelli"** in the World Drivers' Champions pool (custom R1). To my knowledge he has never won the title. If the 2026 title went to someone else, this is wrong data, perhaps from a "current season leader" or a Jolpica standings-without-season-end issue. **Please verify.** Anyone could type "Antonelli" and score.
2. **"Lewis Hamilton"** in the "won an F1 GP for Ferrari" pool (custom R3). As far as I know he has won a Sprint for Ferrari (China 2025) but no Grand Prix. Sprint results may be leaking into the GP-wins recipe. **Please verify** against the 2026 season.
3. **"Alpine A480"** in the Hypercar (LMH/LMDh) pool (12-16 R4), where it was the gem. It was a rebadged LMP1 Rebellion R13, allowed in under a grandfather rule, not an LMH or LMDh car. This is debatable, but a purist would object.
4. **"Ford GT41"** in the Hypercar pool. I could not confirm this is a real Hypercar model. Worth checking.

## 6. Tier fairness

The scoring is the weakest part for a newcomer. The most famous answers often score high:
- **Single-tier sets (every answer in one tier, no gem):** MotoGP riders on 12-15 (but not on 12-16, the same set), tyre types on 12-16, F1 race-winning constructors in the custom lap, and 2024 F1 penalties in the custom lap. All of them were purple. Valentino Rossi, Red Bull and "slicks" each scored 85.
- **Famous scored as rare:** Understeer/oversteer 🟪, NFS Underground 🟪, Barrichello 🟪, Márquez 💨, the Monaco GP and Italian GP 💨, the US and Spanish GPs 🟪, Miami and Las Vegas 💨, and Qatar ✨ (gem!).
- **Obscure scored as common:** Ain Diab and Aintree 🟨, Ackermann steering geometry 🟨, Acura ARX-01 and Alba AR3 🟨, the Bucharest Ring 🟨, Gran Turismo for Boys 🟨, NFS High Stakes 🟨.
- **Tiers are not stable:** the same set re-resolved on a different day produced different tiers. Examples: F1 circuits (12-14 vs 12-15), MotoGP riders (single-tier vs tiered), and Monaco in the street-circuit set (🌀 vs 🟨).
- **Alphabetical bias suspected:** the gem is very often the alphabetically last answer: Zolder, Zytek 06S, Zakspeed, Zeltweg, Zhuhai Street Circuit, Wheelbase, WM P88, Wolfgang von Trips, V-Rally 2. Large sets also show yellow samples that are A-names (Acura, Alba, Aston Martin; Adelaide, Ain Diab, Aintree). This looks like a sort or tie-break fallback when popularity data is missing.
- **Country tiers** look like general Wikipedia fame (UK, US and India are common; Qatar is the gem), not "how many people would name this as an F1 host".

## 7. Facts learned

Good ones:
- Sandro Munari ("Il Drago"). I then used him to score in the next day's Monte Carlo Rally round. Best moment of the test.
- Guy Monraisse won the 1958 Monte Carlo Rally in a modified Renault Dauphine.
- The United States GP West was Long Beach, 1976–83.
- Zhuhai had a street circuit in 1993–95.
- V-Rally 2 was sold as "Need for Speed V-Rally 2" in North America, a fun quirk.
- Top Gear Pocket 2 = Top Gear Rally 2 in Europe.
- Bignan was a 1918–31 Paris car maker that won at Spa.

Broken or weak:
- **The Zytek 06S gem fact describes the Reynard 02S** (it follows a redirect). The fact names a different car, which confused me.
- **The Alpine A480 gem fact describes the Rebellion R13** (same redirect problem).
- **No fact at all:** Gran Turismo HD Concept, Carlos Pace, Tony Brooks. Pace is a real missed chance: Interlagos is named after him, and the lap was at Interlagos-adjacent prompts.
- **Generic facts:** "Qatar is a country in West Asia", and "Wheelbase is the distance between the wheels". Neither teaches anything about racing.
- The Zeltweg fact is about the air base. It is technically right (the circuit was on the airfield), but the fact never says so.
- The WM P88 fact says "to compete in the 24 Hours of Le Mans that year" without naming the year (a cut-off sentence).
- The Farina fact omits that he was the first-ever F1 World Champion, which is the most interesting fact about him.
- The Felipe Massa fact is fine but says nothing about Interlagos (he won there twice).

## 8. Fun score: 6/10 (at rookie level)

It was approachable. Most "easy" prompts were answerable from Drive to Survive knowledge, the matcher was forgiving (accents, surnames, city names, "GP", plurals), and learning Munari and then using it the next day was great. The deep rounds (Nürburgring teams, Group C, LMP) were brick walls for me, which is expected. The scoring is what made it feel random: I couldn't tell why Rossi was worth 85 and Senna 10.

Top 3 improvements:
1. **Fix the tiering fallbacks.** Single-tier sets and alphabetical gems make the rarity system meaningless exactly where newcomers notice it (Rossi, Red Bull, Qatar). If popularity data fails, retry, or mark the round "unranked" rather than giving everything purple.
2. **Gem facts must be about the gem and about racing.** Detect redirect mismatches (Zytek/Reynard, A480/R13), supply a fact when it is missing, and prefer a motorsport sentence over the first sentence of the article ("Qatar is a country").
3. **Avoid repeats across consecutive days** (the same prompt sets and tracks), and **make prompt scope match the data** (include LMH/LMDh in "any era" LMP; check that sprint results don't leak into GP wins and that the championship list is correct).

## 9. Infra notes

- No red flags and no HTTP 429s in any run. Every `start` succeeded on the first try.
- Start times: 12-14 23 s, 12-15 53 s, 12-16 29 s, custom 28 s.
- Every command prints an `[UNDICI-EHPA] EnvHttpProxyAgent is experimental` warning on stderr. It is harmless.
- Persona-honesty note: the "Porsche 919" answer (12-14 R6) is a stretch for this persona. On 12-16 R1 I answered from memory of the 12-15 reveal, which a real returning player would also do.

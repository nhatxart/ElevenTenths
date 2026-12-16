# Beta report: paddock-veteran

## 1. Persona and runs

**Persona:** a retired motorsport journalist who has covered F1, Le Mans, WRC, the TT, touring cars and IndyCar since the 1970s. Strong on history, weaker on the last 3–4 seasons.

| Code | Track | Score/700 | Lap | Tiers |
|---|---|---|---|---|
| d.2026-12-23 | Laguna Seca | 380 | 1:30.257 | 🟪💨🟪🟨🟩🟨✨ |
| d.2026-12-24 | Laguna Seca | 475 | 1:27.509 | 🟩🟪🟩🟪🟪💨✨ |
| d.2026-12-25 | Circuit de la Sarthe | 410 | 3:45.129 | 🟪💨💨🟩🟪🟩💨 |
| c1.f82.u.124.7.25 (custom: rally, gt-touring, endurance, two-wheels; mix [1,2,4]) | Nordschleife | 395 | 7:12.482 | 💨💨🟪🟨🟪🟪🟨 |

Lap times include my thinking time between answers, so the long custom lap reflects that, not the game.

## 2. Prompt-by-prompt log

### d.2026-12-23 (Laguna Seca)
1. **F1, easy: a country that has hosted a World Championship GP.** "Morocco" scored 🟪 85. Good: Ain-Diab 1958 rewarded as rare. India came out 🟨 (most common) despite only 3 races, while Bahrain was the ✨ gem. That tiering is odd.
2. **WRC, mid: a car model driven to the drivers' title (1977 on).** "Opel Ascona 400" scored 💨 60. Fair. The pool includes **Audi Sport Quattro S1** (🟩), which never won a drivers' title: the 1984 title came mostly in the A2, and the S1/E2 arrived in 1985, the year Salonen won in the 205 T16. "Lancia Delta Group A" is an awkward label. Lancia Stratos HF for 1977 is fine only if the FIA Cup counts, and the prompt implies it does.
3. **WEC, mid: a Hypercar-class (LMH/LMDh) model.** "Glickenhaus 007" scored 🟪 85 (matched Glickenhaus SCG 007 LMH). A good, lenient match. The tiers are sensible.
4. **Engineering, mid: a type or construction of tyre (not a brand).** "crossply" scored 🟨 10 (matched Cross ply tyre). The pool is generic tyre types (aircraft, bicycle, paddle, snow, orange-oil) rather than motorsport ones. See section 3.
5. **Spa 24 Hours, easy: a manufacturer that has won overall.** "Rover" was rejected. That is probably correct: I misremembered, since 1984 was the TWR Jaguar XJ-S. "Jaguar" then scored 🟩 30. Bignan as the gem is a lovely period answer.
6. **Racing games, deep: a Top Gear franchise installment.** "Top Gear Rally" scored 🟨 10. Fine. Note that the gem fact says Top Gear Pocket 2 was sold in Europe as "Top Gear Rally 2", which also appears in the pool as a separate (N64) entry. That could confuse players.
7. **F1, deep: a driver who raced for both Ferrari and McLaren.** "Johansson" (surname probe) scored ✨ 100 (matched Stefan Johansson). An excellent deep prompt that rewards knowledge (Ickx's one McLaren race in 1973, Tambay, Scheckter). There are 13 answers. I'd check that Dan Gurney (Ferrari 1959, McLaren 1970) and Chris Amon are among them; I couldn't see the full list.

### d.2026-12-24 (Laguna Seca)
1. **Le Mans, easy: a team that has entered.** "Ecurie Ecosse" scored 🟩 30. Fine. 233 answers. Zakspeed and Surtees Racing Organisation are 🟨 (most common), which seems unlikely for Le Mans entries. Tiga Race Cars is a constructor rather than a team.
2. **DTM, easy: a drivers' champion (1984 on).** "Volker Strycek" scored 🟪 85. Excellent. Per Stureson (1985) as the gem is a great deep cut. Klaus Ludwig (3 titles) at 💨 while Paul di Resta sits at 🟨 is a little inverted.
3. **Engineering, mid: tyre type (the SAME prompt as 12-23).** "slick" scored 🟩 30 (matched Racing slick). The same sample set and gem as the day before.
4. **F1, mid: fastest lap at Interlagos since 2004.** "Juan Pablo Montoya" scored 🟪 85. Fair.
5. **MotoGP, mid: a Moto2 champion (2010 on).** "Toni Elias" (accent-free probe) scored 🟪 85 (matched Toni Elías). The accent folding works.
6. **WRC, easy: a drivers' champion (FIA Cup counts).** "Markku Alen" (accent-free probe) scored 💨 60. Good. Sandro Munari as the gem is perfect (the 1977 FIA Cup). Its gem fact gives a death date of 27 February 2026, which I can't verify.
7. **F1, deep: a pole-sitter at Silverstone.** "Froilan Gonzalez" was **rejected**, then "José Froilán González" scored ✨ 100. See section 4: this is a serious matcher gap for the name he is universally known by.

### d.2026-12-25 (Circuit de la Sarthe)
1. **SBK, mid: a World Superbike champion.** "Fred Merkel" scored 🟪 85. Good. Raymond Roche as the gem (1990) is a good choice.
2. **Racing games, easy: a Codemasters game.** "Colin McRae Rally" scored 💨 60. The original that started it all is rarer than F1 2010 (🟩). That's fine for a rarity game, though the many near-identical "F1 20xx" titles bloat the pool to 55.
3. **Engineering, mid: tyre type (the SAME prompt for the THIRD day running).** "intermediate" was **rejected**, then "wet tyre" scored 💨 60 (matched Rain tyre). See sections 3 and 4.
4. **Bathurst 1000, mid: a winner 1963–1989.** "Harry Firth" scored 🟩 30. Good set: Barry Mulholland (the 1968 co-winner) as the gem is a fine piece of trivia. Peter Brock and Allan Moffat at 🟨 is correct. I did not get to probe "Brocky" or "Peter Perfect".
5. **WEC, mid: a Hypercar model (a repeat of 12-23).** "Isotta Fraschini" (brand-only probe) was rejected, which is reasonable for a "model" prompt. "Isotta Fraschini Tipo 6" then scored 🟪 85. The pool and gem are identical to 12-23.
6. **F1, deep: a driver given a time, drive-through or stop-go penalty in 2023.** "Esteban Ocon" scored 🟩 30. With 19 answers out of about 22 drivers, this is barely "deep". It is a current-season grind with no expertise reward.
7. **F1, deep: a pole-sitter at Suzuka.** "Ralf Schumacher" (2005) scored 💨 60. Good. Berger as the gem (1987/1991) is nice.

### Custom c1.f82.u.124.7.25 (Nordschleife)
1. **Dakar, mid: a category winner.** "Rene Metge" (accent-free) scored 💨 60. Good set, with a well-written gem fact (Patronelli).
2. **MotoGP, mid: a 250cc champion 1949–2009.** "Kork Ballington" scored 💨 60. A good historic set (Ubbiali, Provini, Haas, Mario Lega).
3. **WEC, mid: a team that has entered.** "Strakka Racing" scored 🟪 85. **"Porsche in motorsport"** appears as an answer (🌀). That is an article title, not a team. It should be "Porsche Motorsport" or "Porsche Penske Motorsport".
4. **Bathurst 12 Hour, deep: an overall winner (since 1991).** "Mika Salo" (2014 Maranello Ferrari) scored 🟨 10. The pool lists Alan Jones at 🟨; I don't recall him winning the 12 Hour, so it's worth checking. A former F1 driver scoring 10 on a deep prompt is fair enough.
5. **Rally, deep: an outright winner of Rally Islas Canarias.** "Luis Monzon" scored 🟪 85. A great deep prompt that rewards European-championship knowledge. The Genito Ortiz gem gives a death date of 4 June 2026, which I can't verify.
6. **MotoGP, easy: a circuit that has hosted a motorcycle GP.** "Opatija" scored 🟪 85. **Adelaide Street Circuit** is in the pool at 🟨. As far as I know it never hosted a motorcycle GP (the Australian bike GP ran at Phillip Island and Eastern Creek). See section 5.
7. **Sebring, deep: a German driver who raced the 12 Hours.** "Huschke von Hanstein" was rejected; I believe he raced Porsches there in the 1950s but am not certain. "Hans Herrmann" (the 1968 winner) then scored 🟨 10. The pool leans modern (Wittmann, Götz, Krütten).

## 3. Unfair or ambiguous prompts
- **"Name a type or construction of tyre" appeared on 3 consecutive dates (12-23, 12-24, 12-25)** with an identical pool and gem, and the Hypercar prompt repeated on 12-23 and 12-25. Daily variety is broken for these slots.
- **The tyre pool is not motorsport-flavoured.** It contains aircraft, bicycle, paddle, balloon and orange-oil tyres, yet rejects "intermediate". For a racing game, slick, intermediate, wet, radial and bias-ply should be the core.
- **"Penalised in F1 in 2023" is labelled deep** but almost the whole grid is valid. It rewards nothing.
- **The custom mix was not honoured.** I requested [1,2,4] (easy, mid, deep) but got 1 easy, 3 mid, 3 deep.

## 4. Correct answers rejected
1. **"Froilan Gonzalez"** should match José Froilán González. "Froilán González" is the name he raced under and the name every history book uses; only the "José" and the accents are missing. Accent folding works elsewhere (Elias, Alen, Metge, Monzon), so the matcher probably requires the full multi-part name, or the drop-a-leading-given-name variant isn't generated. **Most severe matcher issue in my runs.**
2. **"intermediate"** should match a racing intermediate tyre. This is a standard motorsport tyre type; it's either missing from the pool or there's no alias.
3. **"Huschke von Hanstein"** (Sebring, Germans) is possibly correct (1950s Porsche entries) but I'm not certain. Treat this as low confidence.
- Not an issue: "Rover" (Spa winner) was rightly rejected (my error), and "Isotta Fraschini" was rightly rejected for a "model" prompt.

## 5. Wrong answers accepted (seen in pools, not typed by me)
1. **Audi Sport Quattro S1** in the WRC title-winning car pool. The S1 never won a drivers' title.
2. **Adelaide Street Circuit** in the motorcycle-GP circuit pool, at 🟨 (the most common tier). I believe this is wrong, perhaps confused with the F1 Australian GP.
3. **"Porsche in motorsport"** in the WEC teams pool. This is a Wikipedia article title, not a team.
4. **Alan Jones** in the Bathurst 12 Hour winners pool. This is doubtful; please verify.
5. **Tiga Race Cars and Surtees Racing Organisation** among Le Mans "teams". They're plausible as entrants but look like constructor-category bleed.

## 6. Tier fairness
- Generally good: deep historic cuts (Strycek, Stureson, Mulholland, Munari, Ubbiali, Bignan, Monzón) land in 🟪/💨/✨, and that is satisfying for a veteran.
- Inversions: India 🟨 versus Bahrain ✨ (hosting countries); Zakspeed and Surtees 🟨 at Le Mans; Klaus Ludwig 💨 versus di Resta 🟨 (DTM); Adelaide 🟨 for bikes. Kimi Antonelli appears at 🟨 in the Interlagos fastest-lap, Silverstone pole and Suzuka pole pools. I can't verify those recent entries, but if they're real they suggest current-driver popularity drives 🟨 regardless of era.
- No single-tier sets were seen. 🌀 oversteer appeared only in the custom run.

## 7. Facts learned
- Good gems: Per Stureson (1985 DTM champion), Barry Mulholland (1968 Bathurst co-winner), Sandro Munari "Il Drago", Bignan (a 1920s Spa winner), Mario Lega, 750cc Grand Prix (Codemasters 1989), Circuit de Meyrin, and the Patronelli quads.
- Weak gems: the Bahrain fact is a generic country description; the Tokai University fact is generic about the university, not its Le Mans entry; Vanwall Vandervell 680 and Orange oil tires each repeated twice.
- Unverifiable for me: Munari's 2026 death date and Genito Ortiz's 2026 death date.
- No disambiguation text or broken facts were seen.

## 8. Fun score: 8/10
The historic prompts (Ferrari plus McLaren, DTM champions, Bathurst 1963–89, 250cc champions, Canarias, Silverstone and Suzuka poles) are a joy and really do reward deep recall.

Top 3 improvements:
1. Stop the same prompt repeating on consecutive days (tyres 3 days in a row, Hypercar twice).
2. Generate partial-name aliases for multi-part names (Froilán González, and by extension the "Peter Brock"/"Gentleman Jim" style common names), and add motorsport aliases to the tyre pool (intermediate, wet, radial, bias-ply).
3. Clean pools of entries that aren't the asked-for entity (Audi S1 as a title car, Adelaide for bikes, "Porsche in motorsport"). Make "deep" mean deep (2023 penalties), and honour the custom mix.

## 9. Infra notes
- 12-23 start: about 86 s, OK first time.
- 12-24 and 12-25 starts: OK first time (each roughly 1–2 min).
- Custom start: attempt 1 hit a red flag at slot 3 (HTTP 429 on the "24 Hours of Spa" page parse, about 152 s); attempt 2 hit a red flag at slot 5 (HTTP 429 on the MotoGP riders category, about 148 s); attempt 3 succeeded in about 92 s.
- The challenge.mjs line number in the stack traces changed between attempts (319 to 332), so code was being edited while I played.

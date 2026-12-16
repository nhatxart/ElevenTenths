# Beta test summary (Task 12)

Six persona testers played 3 dailies and 1 custom challenge each through
`scripts/beta-session.mjs`, against live data. They did not read the answers
while playing. The individual reports sit next to this file.

| Persona | Fun | Notes |
|---|---|---|
| Rookie | 6 | Easy prompts are approachable and the matcher is forgiving; scoring felt random (pre-fix tiers) |
| Weekend fan | 6 | Tiers fair on small sets, still inverted on large ones |
| Sim racer | 6 | GT3 model names and sim abbreviations rejected; studio set polluted |
| Race engineer | 6 | Very few real engineering prompts; tyre set is generic |
| Paddock veteran | 8 | Deep historic prompts reward real recall |
| Pedant | – | Every generic-word, sibling and famous-non-answer probe was rejected correctly |

## Already fixed during the beta

- **Rarity tiers** (599eec0, 6452099). The MediaWiki pageviews API returns a `continue` token for part of each batch. The old code ignored it and scored the missing titles as 0, so ranks fell back to alphabetical order. The visible symptoms were A-names in yellow, the alphabetically last answer as the gem, famous answers scored as rare, and all-purple sets.
  - Continuation is now followed.
  - Missing data is no longer treated as 0, and sitelinks are used as a fallback.
  - Sets that are under 80% ranked are swapped for another candidate.
  - Ties are broken by a hash, and the gem comes from the bottom tie group.
- **Fuzzy matching across numbers and codes** (ca5f8f1, 94fc057, d40355e). Near misses such as 570S→720S, 962→963, DFW→DFR, Mario Kart 9→8, Daytona USA 3, Asphalt 10, Jr→Sr and a wrong year are now rejected. Typos in words are still corrected. ø/ł and similar letters are folded to plain letters, and roman numerals II–XX are read as numbers.
- **Beta harness.** It now lists sample answers by popularity, not in source order. Some "alphabetical tiers" reports in the first wave came from that.

## Fix wave (triage)

### Engine
1. **Repetition (4 of 6 testers).** The same recipe and parameters came up on consecutive days (tyre type 3 days running, Hypercar, Group B, arcade games). Over a year, use is uneven: from 12 to 51 picks per recipe. `planRounds` should deterministically avoid recipes used in the previous N dailies.
2. **Custom difficulty mix not honoured.** A requested [1,2,4] produced 1/3/3, because candidates of another difficulty in the same group come before candidates of the right difficulty in other groups.
3. **Gem facts.**
   - Homonyms: Hans Rauch, the rally driver, got a Luftwaffe general's fact.
   - Facts that describe a different car (redirects such as Zytek 06S → Reynard).
   - Empty one-liners ("X was a racing car constructor"), out-of-date facts, missing facts.
   - Proposed rule: take the gem fact only from a page that is about motorsport (by category or keyword check). Otherwise drop the fact, or choose another gem.
4. **Partial names.** "Froilan Gonzalez" was rejected for "José Froilán González". Add an auto alias that drops the leading given name when a name has 3 or more tokens. Also accept "Dale Earnhardt Sr" for a plain "Dale Earnhardt".
5. **Answers that share one wiki page** (Bugatti Circuit = Circuit de la Sarthe; "Gran Turismo for Boys" is a redirect). Keep only one popularity per page.

### Recipe data, by group
- **Endurance / IMSA.** Nationality sets contain the wrong people: Lotterer and Tréluyer in the "Japanese" set, Frère in the "French" set, Binnie in the "British" set. Bentley/Honda/Lamborghini team aliases. "Porsche in motorsport" listed as a team name.
- **Open-wheel.** Rindt listed as German. Check that Antonelli and Hamilton entries reflect real 2025–26 data, not sprints. Villeneuve missing from Suzuka pole. "2023 penalties" labelled deep when nearly the whole grid qualifies. F1 host-country tiers (Bahrain ✨, India 🟨).
- **Tracks/events.** Adelaide Street Circuit in the motorcycle GP set. Solitude listed as a street circuit. "Monaco", "Pau" and "Mexican Grand Prix" short forms rejected.
- **Sim racing.** The studio set is polluted (Sega, EA, Konami, Feral) and is missing Reiza and SimBin. Abbreviations are rejected: ISI, AMS2, Kunos, SVG, R4, Papyrus. Arcade titles appear in the sim sets.
- **GT/touring.** GT3 model aliases: "Audi R8 LMS", "AMG GT3", "Mercedes-AMG GT3". Group B answers stored under road-car names (Peugeot 205). Peter Brock tiered purple.
- **Rally.** Delta Integrale missing from the title cars. Audi Sport Quattro S1 listed as a title car. Rally Finland co-driver doubts.
- **Technical.** Tyre type set includes aircraft, bicycle and orange-oil tyres, and lacks intermediates. Restrict it to motorsport tyres or drop the recipe. Rotary engine sits in the piston-layout set. The technical group rarely picks real engineering prompts.

### Deferred
- **Live rate limits.** On a cold cache, en.wikipedia.org returns 429 to the shared sandbox IP, which can red-flag a slot. A player's browser makes its own requests, so this is expected to be rare there. A daily pageviews cache is the follow-up if it isn't.

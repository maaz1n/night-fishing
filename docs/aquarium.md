# Night Museum aquarium

Sketch three different species to open the Little Tank. The third sketch counts immediately. Older saves use the same rule and start with an empty aquarium. Only a new catch can become a resident.

**Keep** opens the destination picker. The sketch, payment, study and story credit are already recorded. Back returns to the catch card. Replacing a resident releases it permanently after confirmation. A fish keeps its size, name, personality, moonlight, catch date, weather and lifetime statistics when moved. Holding tanks earn nothing and do not count toward requests or reputation.

When all destinations are full, **Buy & keep** purchases the next holding tank upgrade and puts the catch in one of its four new spaces. The three levels cost 150, 900 and 5,000 coins, the same as in the museum shop. All existing residents stay where they are.

Tap a resident to manage it. **Move** takes it to a tank with space. **Swap** trades places with a fish in a full one, including the holding tanks. Search by species or nickname and sort by catch order, name, appeal, length or quality. Each tank remembers its search, sort and page during a museum visit.

## Tickets

One point of appeal attracts one visitor per hour. Admission starts at two coins. The till keeps fractional coins between collections. The crab pot runs separately.

- Common, uncommon, rare and legendary fish contribute 2, 5, 12 and 20 points.
- Quality uses the position in the species' size range before rounding to centimetres. Fine starts at 50%, Exceptional at 80% and Trophy at 95%. Trophies earn 1.5 times the appeal and moonlit fish earn double. Both can apply.
- Within each tank, the strongest specimen of a kind earns full appeal, the second half, the third a third and so on. Silver Sprats, Reed Minnows, Window Sprats, Glass Herring and Lantern Smelt earn full appeal for the first three.
- Exhibit percentages add together. At least two distinct kinds can earn +15% for all different and +20% for one home water. Matching scenery adds 15% even for one fish. All eight kinds from a single water earn another 40%.
- Food gives +10% for one hour. There is no penalty for skipping it. Lighting adds 15% per level and a premium frame adds 25%. Advertising increases visitor numbers by 20% per level.
- Each ticket booth level adds one coin to admission. Each gift shop level adds 25% of admission to the total earned per visitor.
- Returning after a break credits up to eight hours, plus four per caretaker level. The feeding bonus applies only for the portion of that time when food was active. If the device clock was more than that far ahead and has been corrected, tickets start again from the corrected time.

Three different ordinary common fish from Lantern Cove in matching scenery earn 18 coins per hour before upgrades. Replacing one with an ordinary Harbour Master brings that to 72 coins per hour.

## Reputation

The museum remembers the most different species ever on public display at once. Stars and rewards are permanent. A message announces each new star and what it opens, inside the museum or on the water. Each visitor request requires a single exhibit, has no deadline and pays once.

| Stars | Species | Lifetime visitors | Requests | Unlock |
| --- | ---: | ---: | ---: | --- |
| 1 | 0 | 0 | 0 | Basic exhibits |
| 2 | 3 | 0 | 0 | Requests and gift shop |
| 3 | 8 | 100 | 1 | Fireflies |
| 4 | 16 | 500 | 2 | Premium frames for 5,000 coins per exhibit |
| 5 | 24 | 2,000 | 4 | Crown of stars and gilded boat paint |

## Verification

Run `node --test tests/*.test.mjs` and `REDUCED_MOTION=1 node --test tests/*.test.mjs` from the project root. Aquarium tests use a simulated clock. The chapter tests run seeded trips through the ferry story.

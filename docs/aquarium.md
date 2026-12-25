# Night Museum aquarium

Sketch three different species to open the Little Tank. The third sketch counts immediately. Older saves use the same rule and start with an empty aquarium. Only a new catch can become a resident.

The museum buys a sketch of every catch as it lands, so **Release fish** and **Keep in aquarium** pay the same. The card shows the total, including any bonus for a first sketch or finished study, with the reasons for extra pay on one line below. The fish’s note shows on the first catch and stays in the sketchbook. Its appeal is on the **Keep in aquarium** button. Releasing a resident later pays nothing.

**Keep in aquarium** opens the destination picker. The sketch, payment, study and story credit are already recorded. Back returns to the catch card. Replacing a resident releases it permanently after confirmation. Every choice shows what it would do to the whole museum's income, and says when it completes a set. The best home comes first. A fish keeps its size, name, personality, moonlight, catch date, weather and lifetime statistics when moved. Holding tanks earn nothing and do not count toward requests or reputation.

When all destinations are full, **Buy & keep** purchases the next holding tank upgrade and puts the catch in one of its four new spaces. The three levels cost 150, 900 and 5,000 coins, the same as in the museum shop. All existing residents stay where they are.

Tap a resident to manage it. **Move** takes it to a tank with space. **Swap** trades places with a fish in a full one, including the holding tanks. Search by species or nickname and sort by catch order, name, appeal, length or quality, or by the best change to income when choosing whom to replace or swap. Each tank remembers its search, sort and page during a museum visit.

## Looking around

- The museum opens on a gallery of live exhibits. Swipe or use the dots. **Show first** in an exhibit puts it at the front.
- Tap a fish in an exhibit to read its placard, or the water to drop food there. **Watch** fills the screen.
- Favourites get a heart, are mentioned more by visitors and are never moved by **Arrange**.
- Each exhibit shows the eight kinds of the water it is closest to completing. Outlines are missing, and open the sketchbook. The sketchbook says what is on display and where.
- An exhibit suggests the one change that would help it most: scenery, a fish in the holding tanks, or the kinds missing from a set.
- Up to three ornaments fit in an exhibit, and only change how it looks. A fourth replaces the oldest.
- The third level of the research desk opens **Arrange**, which finds everyone a better home. It never releases a fish or lowers income, and can be undone until you leave the page.

## Swimming

`js/swim.js` moves the residents and `js/aquarium-art.js` draws them. It has no effect on income and nothing about it is saved.

- Each fish picks a place with room around it, swims there, slows down and rests. It steers around the others and stays behind the glass. Tails and legs keep time with the speed.
- `STYLES` sets how each kind moves. Rays glide, jellyfish pulse up and sink, squid and nautilus jet backwards, and the octopus hovers. The crab, flounder and goby stay on the sand. Two or more of the same schooling species travel together.
- Fish keep their places when others arrive or leave, and while going between the gallery, an exhibit and **Watch**.
- Fish lean into a climb or a dive, brake and whip round to turn, and beat their tails wider and faster at speed. At rest they paddle with their fins, blink and breathe. Crabs, jellyfish and octopuses face the glass and never turn round.
- `drawFish` takes these as an optional pose. Without one it draws the fish as fishing and the sketchbook show it.
- A handful of food is fourteen pieces. Each fish swims to a piece of its own and bites it, up to four times a handful and less in a full exhibit. The crab, flounder and goby wait for what sinks. Leftovers fade from the sand. This is only for show: feeding gives the same bonus whether or not anything is eaten.
- A tapped fish turns to the finger and stays close by while its placard is open. It still comes for food.
- Personalities, in `NATURES`: curious fish visit the glass and notice food first. Dreamy ones drift and rest for longer. Playful ones dart, chase others and twirl when tapped. Shy ones keep to the plants, back away from a tap and come late to meals. Fish in a school swim as one, whatever their personality.
- Movement runs in steps of a sixtieth of a second, so it is the same at any frame rate. After a long gap the fish carry on from where they were.
- With reduced motion everyone holds a well spaced place.

## Tickets

One point of appeal attracts one visitor per hour. Admission starts at two coins. The till keeps fractional coins between collections. The crab pot runs separately.

- Common, uncommon, rare and legendary fish contribute 2, 5, 12 and 20 points.
- Quality uses the position in the species' size range before rounding to centimetres. Fine starts at 50%, Exceptional at 80% and Trophy at 95%. Trophies earn 1.5 times the appeal and moonlit fish earn double. Both can apply.
- Copies of a kind count across the whole museum. The most valuable one earns in full, the second half, the third a third and so on. Silver Sprats, Reed Minnows, Window Sprats, Glass Herring and Lantern Smelt earn in full for the first three. Holding tanks do not count.
- Bonuses belong to the fish that qualify and add together. The best of each kind in an exhibit with at least two kinds earns +15%. Fish sharing a home water with another kind there earn +20%. Fish from the water of the scenery earn +15%. All eight kinds of one water earn +40%.
- Because of these two rules, one more fish on display never lowers the museum's income.
- Food gives 10% more visitors for one hour. There is no penalty for skipping it, and **Feed all** feeds every exhibit. Lighting adds 15% per level and a premium frame adds 25%. Advertising increases visitor numbers by 20% per level.
- Each ticket booth level adds one coin to admission. Each gift shop level adds 25% of admission to the total earned per visitor.
- Returning after a break credits up to eight hours, plus four per caretaker level. The feeding bonus applies only for the portion of that time when food was active. If the device clock was more than that far ahead and has been corrected, tickets start again from the corrected time.

Three different ordinary common fish from Lantern Cove in matching scenery earn 18 coins per hour before upgrades. Replacing one with an ordinary Harbour Master brings that to 72 coins per hour.

## Reputation

The museum remembers the most different species ever on public display at once. Stars and rewards are permanent. A message announces each new star and what it opens, inside the museum or on the water. Each standing request requires a single exhibit, has no deadline and pays once.

From two stars, two more visitors are always at the door. Their requests use species already sketched, need at least one fish kept after they asked, and never expire. Meeting one brings the next. Every third offers an extra place in an exhibit, up to three each, and every third an ornament until all four have been given. **Ask somebody else** changes the request and keeps the present. Both sorts count towards stars. Bea only asks in chapter two.

| Stars | Species | Lifetime visitors | Requests | Unlock |
| --- | ---: | ---: | ---: | --- |
| 1 | 0 | 0 | 0 | Basic exhibits |
| 2 | 3 | 0 | 0 | Requests and gift shop |
| 3 | 8 | 100 | 1 | Fireflies |
| 4 | 16 | 500 | 2 | Premium frames for 5,000 coins per exhibit |
| 5 | 24 | 2,000 | 4 | Crown of stars and gilded boat paint |

## Verification

Run `node --test tests/*.test.mjs` and `REDUCED_MOTION=1 node --test tests/*.test.mjs` from the project root. Aquarium tests use a simulated clock. The chapter tests run seeded trips through the ferry story.

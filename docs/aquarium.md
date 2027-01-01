# Night Museum aquarium

Sketch three different species to open the Little Tank. The third sketch counts immediately. Older saves use the same rule and start with an empty aquarium. Only a new catch can become a resident.

The museum buys a sketch of every catch as it lands, so **Release fish** and **Keep in aquarium** pay the same. The card shows the total, including any bonus for a first sketch or finished study, with the reasons for extra pay on one line below. The fish’s note shows on the first catch and stays in the sketchbook. The keep button shows its appeal. Releasing a resident later pays nothing.

When one exhibit with space offers the highest increase in coins per hour, the catch card offers **Keep in [tank name]**. The shortcut never replaces a fish or sends one to holding. **Choose another tank** opens the full picker. With just one tank, **Replace…** appears only if a resident of the same species can be replaced. If the top exhibits tie at the displayed precision or all exhibits are full, **Keep in aquarium** opens the picker directly.

The sketch, payment and study are already recorded. **‹ Catch** returns to the catch card. The picker puts the highest hourly income first, preferring an open space on a tie. Replacements are grouped by tank and sorted by income, with the best replacement first. The first resident is selected initially. Tap a card to compare the museum’s hourly income before and after replacement and see whether the catch completes a set. The comparison leaves out food and posters, which wear off. **Release and replace** permanently releases the selected resident immediately without another prompt. A fish keeps its size, name, personality, moonlight, catch date, weather and lifetime statistics when moved. Holding tanks earn nothing and do not count toward requests or reputation.

When all destinations are full, open **Add 4 holding spaces** to see the price and your balance. **Buy & keep** purchases the next holding tank upgrade and puts the catch in one of its four new spaces. The three levels cost 150, 900 and 5,000 coins, the same as in the museum shop. All existing residents stay where they are.

## Moving fish and using holding

Buy holding space under **Museum → Upgrades → Facilities** or when keeping a catch. The first time, **View holding tank** opens the list. After that, look for **Holding** beside **Fish** in the museum. The count shows how many spaces are occupied. Holding stays separate from the exhibits you swipe through.

- From **Holding**, tap **Put on display** under a fish. Exhibits with room come first. Tap **Move** beside its new home.
- From an exhibit with room, tap **Add fish from holding** and choose a fish to move it straight in. This button appears when you have fish in holding.
- For a full tank, tap **Swap…** and choose a fish to trade places. Review both destinations and the change in museum income before food and posters. **Swap fish** confirms the trade. Both fish stay in the museum. Suggested swaps use the same confirmation.
- To move a fish into holding, tap it in the water or in **Fish**, then choose **Move** and the holding tanks. The same sheet offers a favourite heart, **Rename** and **More details**, including catch history, lifetime earnings and a confirmed release option.

For lists of five or more fish, search by species or nickname and sort by catch order, name, appeal, length or quality. When adding, replacing or swapping fish, you can also sort by the best change to income. Each tank remembers its search, sort and page during a museum visit.

## Looking around

- Swipe between live tanks or tap the dots. The star beside a tank’s name puts it first. Tap the museum rating for progress toward the next star, or either hourly income for a ticket breakdown.
- Tap the water to feed the current tank. The fullscreen icon enlarges it and keeps fish and water taps active.
- In fullscreen every exhibit is wider than the screen, from two and a half screens for the Little Tank to four and a half for the largest, so fish swim in and out of view. Swipe, drag, use the arrows at the sides or the arrow keys to look around. It opens where most of the fish are.
- In fullscreen the canvas is two screens wide and scrolls along with the tank, so the browser can slide it smoothly by itself while the next picture is being painted. Never tie the picture to the scroll position: a pan would then be only as smooth as the painting. The lake is not drawn while a tank covers it.
- The gallery shows the same tank from end to end, zoomed out. Fish, scenery and visitors keep their places and proportions when it opens.
- **Upgrades** groups new exhibits under **Tanks** and museum improvements under **Facilities**. **Decorate** holds scenery, ornaments and the premium frame.
- **Requests** puts claimable rewards first. Completed standing requests are folded away. Introductory hints are remembered in the save.
- Visitors talk only in fullscreen, in a speech bubble over the head of somebody in view. The bubble follows them as the tank is panned. The gallery stays quiet.
- They talk about a fish that is in view too, and with two or more people there somebody may answer. When one of the two is a child, the child speaks first. Nothing comes round again during a visit until the other lines have been used.
- Favourites get a heart, are mentioned more by visitors and are never moved by **Arrange**.
- Tap the water name and count to see the eight kinds in the closest set. Outlines mark missing species. Tap a species to open the sketchbook. The sketchbook says what is on display and where.
- An exhibit suggests the one change that would help it most: scenery, a fish in the holding tanks, or the kinds missing from a set.
- Up to three ornaments fit in an exhibit, and only change how it looks. A fourth replaces the oldest.
- The third level of the research desk opens **Arrange**, which improves income without counting food or posters. The receipt shows the change in the displayed hourly rate, including both. If they make that rate stay level or drop, it also shows the gain once they wear off. Arrange never releases a fish and can be undone until you leave the page.

## Swimming

`js/swim.js` moves the residents and `js/aquarium-art.js` draws them. It has no effect on income and nothing about it is saved.

- Each fish picks a place with room around it, swims there, slows down and rests. It steers around the others and stays behind the glass. Tails and legs keep time with the speed.
- `STYLES` sets how each kind moves. Rays glide, jellyfish pulse up and sink, squid and nautilus jet backwards, and the octopus hovers. The crab, flounder and goby stay on the sand. Two or more of the same schooling species travel together.
- Fish keep their places when others arrive or leave, and while going between the gallery and fullscreen.
- A wide exhibit gives everyone more room. Speed and size go by the part on the screen, so fish shrink less in a full one and swim no faster.
- Fish lean into a climb or a dive, brake to turn, and beat their tails wider and faster at speed. At rest they paddle with their fins, blink and breathe. Crabs, jellyfish and octopuses face the glass and never turn round.
- A turning fish shows its face: the head leads, the body bends and the tail follows. `turn.js` wraps the side view from `drawFish` round a rounded body to draw this, only while a fish is turning. `LUMPS` gives the thickness of each kind, `SUPPLE` how far it bends. Rays are seen from above, so they swing round flat.
- `drawFish` takes these as an optional pose. Without one it draws the fish as fishing and the sketchbook show it. `finery.js` has the parts of the few fish that look like what they are named after, such as the Teapot Puffer. `creatures.js` draws the eels, jellyfish and turtles.
- A handful of food is fourteen pieces. Each fish swims to a piece of its own and bites it, up to four times a handful and less in a full exhibit. The crab, flounder and goby wait for what sinks. Leftovers fade from the sand. This is only for show: feeding gives the same bonus whether or not anything is eaten.
- A tapped fish turns to the finger and stays close by while its placard is open. It still comes for food.
- Personalities, in `NATURES`: curious fish visit the glass and notice food first. Dreamy ones drift and rest for longer. Playful ones dart, chase others and twirl when tapped. Shy ones keep to the plants, back away from a tap and come late to meals. Fish in a school swim as one, whatever their personality.
- Movement runs in steps of a sixtieth of a second, so it is the same at any frame rate. Between two steps everyone keeps going the way they were. After a long gap the fish carry on from where they were.
- With reduced motion everyone holds a well spaced place.
- The Nothing looks like whatever is behind it. See [myths.md](myths.md).

Each resident keeps the shade and markings it had in the water, from `look` in the save. Fish kept before looks were saved take theirs from `uid`.

## Scenery

`js/tank-scenes.js` draws what stands behind the fish, one scene for each water, with the brushes in `js/tank-brush.js`. The names are the waters', so a scene should be recognisable at a glance, though it need not copy the fishing screen.

| Water          | Scene                                                                | What moves                                    |
| -------------- | -------------------------------------------------------------------- | --------------------------------------------- |
| Lantern Cove   | Under the pier, with moored boats, an anchor and a crab pot          | Lanterns swing                                |
| Reed Marsh     | Reeds, willow roots, a mossy log and the underside of lily pads      | Fireflies above the surface, pads and milfoil |
| Glass Lake     | A flooded valley: drowned pines, a fence and a village far off       | Moonlight ripples on the lake bed             |
| Ember Reef     | A reef wall falling away, pinnacles beyond and many kinds of coral   | Sea fans lean, anemones wave                  |
| The Long Deep  | A trench, whale bones and vents                                      | Smoke, sea pens and glowing specks            |
| Moonflower Bay | A drowned garden with flowering vines, a colonnade and the moon      | Blooms open and close, petals fall            |
| Sunken City    | Towers, a bridge, paving and things left behind                      | Lamps flicker                                 |
| Aurora Sound   | Ice overhead, icebergs and dark rock                                 | Two ribbons of aurora, anemones, ice crystals |

- Light comes from the upper left. The furthest things are out of focus, and haze lies between one distance and the next.
- A phone in fullscreen shows only a slice of a scene, so every stretch of it needs something to look at.
- Moonlight ripples over the sand in every water but the Long Deep.
- The fish stay the brightest things in the tank, and nothing is drawn in front of them. Scenery further off is hazier.
- Things are placed by a share of the width and sized by the smaller side, so nothing stretches in fullscreen. In an exhibit several screens wide they grow a little to fill it.
- Parts that stand still are painted once for each canvas and size. Light, plants and specks are drawn about 30 times a second, and only copied in between. Plants outside the part on the screen are skipped.
- The fish are drawn up to 120 times a second, or less often where that takes too long. In fullscreen those well off the screen are left out until the tank is panned.
- Ornaments are in `js/ornaments.js`, drawn with the same brushes and light. The parts that stand still are painted once for each size, like the scenery.
- Ornaments stand on the sand at 27%, 50% and 74% of the width. Keep tall scenery on the floor away from those places.

## Tickets

One point of appeal attracts one visitor every five hours, or two an hour while its kind has a [poster](#posters) up. Admission starts at two coins. The till keeps fractional coins between collections. The crab pot runs separately.

- Common, uncommon, rare and legendary fish contribute 2, 5, 12 and 20 points.
- Quality uses the position in the species' size range. Fine starts at 50%, Exceptional at 80% and Trophy at 95%. Trophies go by the rounded length, as in the [sketchbook](sketchbook.md), and the others by the size before rounding. Trophies earn 1.5 times the appeal and moonlit fish earn double. Both can apply.
- Copies of a kind count across the whole museum. The most valuable one earns in full, the second half, the third a third and so on. Silver Sprats, Reed Minnows, Window Sprats, Glass Herring and Lantern Smelt earn in full for the first three. Holding tanks do not count.
- Bonuses belong to the fish that qualify and add together. The best of each kind in an exhibit with at least two kinds earns +15%. Fish sharing a home water with another kind there earn +20%. Fish from the water of the scenery earn +15%. All eight kinds of one water earn +40%.
- Because of these two rules, one more fish on display never lowers the museum's income.
- Food gives 10% more visitors for one hour. There is no penalty for skipping it, and **Feed all** feeds every exhibit. Lighting adds 15% per level and a premium frame adds 25%. Advertising increases visitor numbers by 20% per level.
- Each ticket booth level adds one coin to admission. Each gift shop level adds 25% of admission to the total earned per visitor.
- Returning after a break credits up to eight hours, plus four per caretaker level. Food and posters count only for the part of that time when they were active. If the device clock was more than that far ahead and has been corrected, tickets start again from the corrected time.

Three different ordinary common fish from Lantern Cove in matching scenery earn 3.6 coins per hour before upgrades, or 36 with a poster up for each. Replacing one with an ordinary Harbour Master brings that to 14.4 or 144 coins per hour. Amounts under 100 show one decimal, so that a single fish still makes a visible difference.

## Posters

The museum pins up the sketches it buys, and people come to see the fish on them. Posters are there to make fishing the way to earn, and the museum something to come home to. Before them a full museum earned more during one night away than hours of fishing.

- Catching a kind that is on display puts its poster up for four hours. Each further catch adds four, up to twelve from now. Releasing the catch or keeping it makes no difference.
- The kind has to be on display before the catch, so taking a resident's place never earns a crowd. There is never a reason to replace a fish with another of its kind for a poster.
- A poster counts for every fish of its kind on display. They draw twice their full worth, and a fifth of it without one. `CROWD` and `REGULARS` in `js/aquarium.js` set these.
- The time runs on while the player is away and while the fish is in holding.
- The catch card names the resident people ask for: a favourite, then one with a name, then the one with the most appeal. A resident's placard says how long its poster has left, and the museum how many are up.
- The museum explains posters once, on a visit after the first hints.
- `posters` in the save has the time each one comes down. In a save from before there were any, the time away until then is paid in full.

## Reputation

The museum remembers the most different species ever on public display at once. Stars and rewards are permanent. A message announces each new star and what it opens, inside the museum or on the water. Each standing request requires a single exhibit, has no deadline and pays once.

From two stars, two more visitors are always at the door. Their requests use species already sketched, need at least one fish kept after they asked, and never expire. Meeting one brings the next. Every third offers an extra place in an exhibit, up to three each, and every third an ornament until all four have been given. **Ask somebody else** changes the request and keeps the present. Both sorts count towards stars.

One request shows on the water, under the name of the place, and opens **Requests** when the line is in. A reward waiting at the museum comes first, then a request that a fish from this water would bring closer, then any other with the name of a water to try. It gives up its place to a drifting bottle. The catch card says when a fish would help with a request and which exhibit to keep it in. A kind that is already in the exhibit does not count as help, unless nothing there is newly caught. The rules are in `helps` and `wanted` in `js/aquarium.js`, and the words in `js/visitors.js`.

The two people at the door are never the same person, and each asks and says thank you in their own words. `people` in `js/visitors.js` has a line for each person and kind of request. What is said at the glass is in `js/small-talk.js`. A new kind of fish needs an entry in `ABOUT` there: one remark and one exchange, both true wherever the fish is and whatever it is doing.

| Stars | Species | Lifetime visitors | Requests | Unlock |
| --- | ---: | ---: | ---: | --- |
| 1 | 0 | 0 | 0 | Basic exhibits |
| 2 | 3 | 0 | 0 | Requests and gift shop |
| 3 | 8 | 100 | 1 | Fireflies |
| 4 | 16 | 500 | 2 | Premium frames for 5,000 coins per exhibit |
| 5 | 24 | 2,000 | 4 | Crown of stars and gilded boat paint |

## Verification

Run `node --test tests/*.test.mjs` and `REDUCED_MOTION=1 node --test tests/*.test.mjs` from the project root. Aquarium tests use a simulated clock. The ferry tests run seeded trips along the ferry route.

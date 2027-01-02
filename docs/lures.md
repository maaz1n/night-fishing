# Lures and discoveries

Lures are kept for good once bought, work in every water, and only one can be on the line at a time. The bare hook is a choice like any lure. Nothing in the story, the waters or the museum needs a lure.

| Lure | Effect | How to get it |
| --- | --- | --- |
| Painted feather | 2.5 times as many of the two smallest kinds in each water | First catch |
| Silver minnow | Twice as many of the two largest kinds, leaving out the legend | 180 coins, once Reed Marsh is open |
| Glass beetle | Twice as many kinds not yet sketched | 500 coins, once Glass Lake is open |
| Storm fly | In the rain, 2.5 times as many uncommon and rare fish | 1,200 coins, once Ember Reef is open |
| Glow worm | Fish notice the hook from 60% further off in the deepest third of a water | 2,000 coins, once The Long Deep is open |
| Herring spoon | Bites come 50% sooner, and the longest wait is shorter | 2,500 coins, with the ferry route's gear |
| Rag shrimp | Three times as many odd creatures | 3,500 coins, with the ferry route's gear |
| Moon spinner | Moonlit fish come twice as often | 6,000 coins, with the ferry route's gear |

- The effects change which fish come, never what a legend needs, and the Attraction upgrade works the same with any lure.
- Saves have always had `own` and `wear.bait`, and the three ferry lures keep their ids. Older saves with a catch or an opened bottle get the feather on load.
- **Tackle** has a tab in Gear from the first lure there is to have. Each lure is marked new until it has been looked at there (`lseen` in the save), and Gear has a dot until then. Tools have their own section once the ferry route is open.
- With at least one lure, a button under Settings changes lures while the line is up. Buying and reading about them is only in Gear. A tap on the water closes the list without lowering the line.
- The lure on the line is drawn just above the hook, and moves in its own way. With reduced motion it is still.

The rules are in `js/lures.js`, the list is `LURES` in `js/data.js`, and the menu is in `js/gear.js`.

## Discoveries made with lures

Each water has one hidden kind that only comes to one lure, at its own depth and in its own part of the water. They are `HIDDEN` in `js/data.js`, kept out of `FISH`, so the sketchbook's 64, the waters' prices and pages, the story and the museum's sets are all unchanged. `BY` has them, so the catch card, marks, aquarium and backups treat them like any other kind. They fight like rare fish and pay half as much again.

| Water | Hidden kind | Lure | Depth | Its way of fishing | Weather |
| --- | --- | --- | --- | --- | --- |
| Lantern Cove | Sunset Guppy | Painted feather | 3 to 8 m | Close to the shore | Glowing tide |
| Reed Marsh | Mossback Carp | Silver minnow | 8 to 20 m | Lifting beside a rustle | Mist |
| Glass Lake | Mirrorfin | Glass beetle | 12 to 28 m | Keeping still | Falling stars |
| Ember Reef | Thunder Tang | Storm fly | 14 to 32 m | In a current | Rain |
| The Long Deep | Ghost Lanternfish | Glow worm | 45 to 65 m | Brightening the light | Glowing tide |
| Moonflower Bay | Petal Lionfish | Rag shrimp | 8 to 24 m | Under an open flower | Rain |
| Sunken City | Clockwork Koi | Herring spoon | 16 to 40 m | Up through a lit window | Mist |
| Aurora Sound | Starlight Ribbonfish | Moon spinner | 30 to 70 m | Staying in the ribbon | Falling stars |

- Whenever a fish starts to come to the hook, with the right lure at the right depth, the hidden kind may come instead: 8% of the time, 12% in its weather, 16% just after the water's own way of fishing, and 25% with both.
- Until it is sketched it always comes within 20 tries. `hunt` in the save counts them.
- If it gets away it swims off and does not come back to the hook. It leaves `hunt` as it was, so if it was the promised one, the next fish to come is too. Landing it clears the count.
- It is never stocked, never forced to bite and never comes moonlit without its lure. Once sketched, it can come moonlit to its lure, and leaves if the lure is changed.
- Before it is landed it shows only as a shimmer, a chime the first time each night, and a violet mark on the brass sounder. The first catch card says **New discovery**.
- The first time the feather goes on, a golden tail heads into the Lantern Cove shallows and takes no bait (`peek` in the save).

In a simulation of 160 bites in each water with the right lure, already sketched and with no promise, the hidden kind was between 7% and 18% of them. `tests/lures.test.mjs` keeps it between 3% and 35%.

### In the sketchbook

The sketchbook groups all ten extra fish under **Discoveries** (`DISCOVERIES` in `js/data.js`). Each water has one that comes to a lure. At first there is an outline and a line about it. Once four kinds in that water are sketched it gives the depth and a clue, and once its lure is in the tackle box it names the lure. The marks are the same three, but they do not count toward finishing a water.

### Rewards

| Discoveries made with lures | Reward |
| --- | --- |
| Two | Mother-of-pearl paint |
| Four | Constellation lantern |
| Six | Treasure chest ornament for the museum |
| All eight | Golden rod |
| Every mark on all eight | Celestial trim |

Each comes once, when the boat is idle and nothing else is open, after any finished water. The boat things are `DECOR` with `hidden`. The rod has a slot of its own, `wear.rod`.

At the museum all ten discoveries have 16 appeal, between a rare fish and a legend. They never complete a set or spoil one. A seventh standing request, **Hidden wonders**, asks for two of them together and appears once one is on display.

## Fishing with a bare hook

Two more fish come only to the bare hook. Each turns its water's own way of fishing around, and can be met once the hidden kind of that water has been sketched. They are `DAYLIGHT` in `js/data.js`, kept out of `FISH` and `HIDDEN`, so the sketchbook's 64, the eight hidden kinds and their rewards, and finished waters are all unchanged. Their `hid` is `hook`, so in everything else they are treated as hidden kinds are: what they pay, their appeal, their shimmer and their mark on the sounder.

| Water | Fish | Depth | How it comes | Weather |
| --- | --- | --- | --- | --- |
| Moonflower Bay | Daybreak Bream | 4 to 16 m | Be under a flower as it shuts | Mist |
| Aurora Sound | Midnight Sunfin | 12 to 30 m | Keep still in the dark, away from the ribbon, for seven seconds | Clear |

- **Daybreak Bream.** A flower turns the color of a sunrise for its last nine seconds, if the hook is bare and the bream could be there. Stop under it any time before it shuts, and stay. Stopping under it before it turns brings the usual fish, as ever. Until a flower shuts the other fish leave a bare hook alone beside it, or one of them would nearly always take it first.
- **Midnight Sunfin.** With the ribbon at least 4 m off, small suns light up under the hook, one each second. Moving the hook puts them out, and they wait 8 seconds before they start again. The ribbon keeps away while they are up. After the seventh, the next go is 24 seconds later, or 75 once it is sketched.
- Each proper try brings it 34% of the time, and always by the fifth. Once sketched it is 20%. Its weather makes that half as much again. `hunt` in the save counts the tries, and one that gets away leaves the count as it was.
- Nothing else brings them, except that a sketched one can come moonlit to the bare hook.
- Once a bare-hook fish unlocks, its depth and clue appear in the same **Discoveries** section. After the catch both sketches sit side by side. The bare hook in Gear says that something wants no lure.
- Landing both earns a **Sundial** ornament for the museum, once.

In a simulation of somebody who knows what to do, with 20 seconds for each other fish that bites, half had the bream within 2 minutes and the sunfin within 3, and the longest took 15. `tests/daylight.test.mjs` keeps the middle one under 10 minutes and the longest under 28.

The rules are in `js/daylight.js`, which `js/voyage.js` asks, and the drawings are in `js/day-art.js`.

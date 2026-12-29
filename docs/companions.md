# Companions

One animal can sit in the bow. It is bought under **Gear › Boat › Companion**, and it is only company: it changes no fish, coin, letter or page.

| Who | Cost | |
| --- | --- | --- |
| Harbour cat | 80 | |
| Night duck | 500 | |
| Marsh frog | 900 | Croaks in the rain |
| Young otter | 2,400 | Chirps at dolphins |
| Small owl | 6,000, with the ferry route's gear | Looks toward rare, legendary and moonlit fish near the boat |

## What they notice

One thing at a time, and the first of these that is happening:

| | Cat | Duck | Frog | Otter | Owl |
| --- | --- | --- | --- | --- | --- |
| A pat | Leans in and purrs | Wiggles and quacks | Croaks | Wriggles and squeaks | Shuts its eyes and hoots |
| A fish landed | Crouches and watches it | Flaps | Hops | Stands bolt upright | Stretches up, wide-eyed |
| A fish lost | Turns its back | Tilts its head | Shuts its eyes | Peers over the bow | A slow blink |
| A bite, or a fish on | Crouches | Looks down | Looks down | Leans out | Looks down |
| Something passing, or a bottle | Sits up to watch | Stretches, and answers geese | Turns to look | Stands to look | Follows it round |
| Rain | Hunches, ears flat | Stretches up and shakes its tail | Sits tall and croaks | Rolls on its back | Fluffs up |
| Falling stars | They all look up | | | | |
| Rowing | They all face the way the boat goes | | | | |
| Nothing | Washes | Preens | Looks about | Rolls a pebble | Looks right behind it |

- After 35 seconds of nothing they may fall asleep.
- They look at something passing for 11 seconds in every 18, and at a new bottle for 7.
- A catch lasts until its card is closed and a couple of seconds after. A loss out of sight of the boat is forgotten after 12 seconds.
- While the line is up, a tap on the companion is a pat. Holding there for a quarter of a second lowers the line, and so does a tap anywhere else.
- In Gear, one says hello when it is chosen.
- With reduced motion they still change how they sit, but nothing hops, wags or flaps.
- On postcards and in Waters they are always at rest. The journal sketches show the encounters without boat decorations or companions.

## Code

- `js/companion.js`: the moods, what sets them off, voices and patting. `MOODS` has a line for each mood of each animal
- `js/companion-art.js`: the drawings. A pose is a few numbers, listed at the top, and each animal does what it can with them

To add one, give it an entry in `DECOR` in `js/data.js`, a line for each mood in `MOODS`, a voice in `VOICE` and a drawing in `ANIMALS`.

They have dice of their own. Using `Math.random` would change which fish come, and `tests/companion.test.mjs` checks that a trip goes the same with any of them or nobody.

Only which one is aboard is saved, as `wear.friend`. The mood is `G.mate`, and starts again with each visit.

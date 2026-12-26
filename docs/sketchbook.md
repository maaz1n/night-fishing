# Sketchbook marks

Each kind in the sketchbook has three marks to earn, in any order. Nothing in the story, the waters or the museum needs them.

| Mark | How |
| --- | --- |
| Studied | Catch it 10 times, which finishes the third study |
| Trophy | Catch one in the top 5% of its size range |
| Moonlit | Catch one moonlit |

Legends never come up moonlit, so they have two marks and each water has 23.

- The marks are worked out from `n`, `best` and `m` in the save, so older saves already have the ones they earned.
- `best` is a whole number of centimetres. The trophy mark goes by the shortest length a trophy can round to, so for a small fish it can come slightly before the museum's Trophy quality. It never comes after it.
- After the second study of a kind, one in five of them is trophy size until its mark is earned. Without this a trophy is about 1 fish in 30, and finishing a page could take over 50 catches. With it, half of all pages take 10 catches and nine in ten take 12, not counting moonlight.

## Finishing a water

All the marks in a water earn coins, 1,400 times what the water multiplies prices by, and a lantern glass in that water's own colour. `finished` in the save lists the waters already rewarded. The reward comes when the boat is idle and nothing else is open, one water at a time.

The rules are in `js/mastery.js`, the glasses are in `DECOR` in `js/data.js`, and their colours are in `LAMP` in `js/boat-art.js`, which also draws every lantern and most of the boat's trims.

The hidden kinds have the same three marks, shown under each water, but they do not count toward finishing it. See [lures.md](lures.md).

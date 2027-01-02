# Sketchbook marks

Moonlit, Journal and Myths each get an illustrated bookmark as they open. A dot marks new pages and the count stays visible. Finds stays beside the water tabs.

Open **Water progress** for a breakdown of the marks, the reward, optional clean catches and the museum count for that water. The **Discoveries · all waters** row counts the ten extra fish across the whole sketchbook. Water progress stays open when changing waters or coming back from a sketch. Each fish’s own page says where it is on display.

Each kind in the sketchbook has three marks to earn, in any order. Nothing in the story, the waters or the museum needs them.

| Mark | How |
| --- | --- |
| Studied | Catch it 10 times, which finishes the third study |
| Trophy | Catch one in the top 5% of its size range |
| Moonlit | Catch one moonlit |

Legends never come up moonlit, so they have two marks and each water has 23.

- The marks are worked out from `n`, `best` and `m` in the save, so older saves already have the ones they earned.
- `best` is a whole number of centimetres. A trophy is the shortest length the top 5% can round to, or longer. The catch card, the mark and the museum's Trophy quality all go by that, so they never disagree. It makes trophies a little less rare for the smallest kinds, which only have a few lengths to be.
- After the second study of a kind, one in five of them is trophy size until its mark is earned. Without this a trophy is about 1 fish in 30, and finishing a page could take over 50 catches. With it, half of all pages take 10 catches and nine in ten take 12, not counting moonlight.
- A fish in the water is drawn from 15% under to 15% over its kind's usual length, by where it is in its size range, so a trophy can be picked out before it bites. The size is `sizeOf` in `js/fish.js`. Sketches do not change size.
- No two fish are quite alike. Each has a number, `look`, that sets its shade and its markings: how many bands it has, whether its spots are few and large or many and small, whether its stripe is whole, broken or double, and so on. Its outline never changes. Plain kinds, such as the Silver Sprat, may have a dark back, flecks, saddles or spots of their own. Each Tile Bream has its own tiles. Kinds whose markings are what they are named for, such as the Penny Wrasse and the Clockface Puffer, only change their shade. It earns nothing and is not a mark. Legends always look the same, and sketches show the kind as it usually is. It is in `js/looks.js`.

## What size is worth

A bigger one of its kind pays more. The card only shows the length and the total, to keep it simple.

| Size | How far up its range | Pay, against the smallest |
| --- | --- | --- |
| Ordinary | Under 50% | 1 to 1.35 times |
| Fine | From 50% | 1.35 to 1.56 times |
| Exceptional | From 80% | 2 to 2.1 times |
| Trophy | The top 5% | 3.2 to 3.4 times |

The rules are `gradeOf` and `sizePay` in `js/mastery.js`.

### Held up

A catch with some news is held up before its card: it comes close, a line measures it, and a paper tag says the biggest piece of news. It stays for about 4 seconds, 3 of them with the tag up, or until a tap. Every other catch goes straight to its card.

- The news is a new kind, a first trophy, a first moonlit sketch, or a new longest one from the fourth catch of a kind on. There is one headline. If more than one of these is true, a first trophy comes before the rest, except for a new discovery or myth.
- The line passes a mark for the longest one before it and takes its color there.
- The win notes play as the tag lands, with two high ones after them for a first trophy or a new longest one. The coins are paid and saved before any of it.
- A tap goes to the card once the fish has been swung in. Before that it is most likely left over from reeling, and does nothing. With reduced motion, and for the very first catch, there is only the card. The card does not mention a new longest one.

This is `js/reveal.js`. `newsOf` decides what is news.

## The Moonlit Sketchbook

Moonlit sketches have a book of their own, at the top of Sketches once Glass Lake is open, which is when moonlit fish start to come. It has a page for each water.

- It holds the 56 ordinary kinds. Discoveries appear together below them once sketched in the regular book. The moonlit count for all ten discoveries is separate. Legends are not in it.
- A kind drawn but not yet caught moonlit shows a stronger outline and its depth, or its lure or bare hook for a discovery. Moonlit fish only come from kinds already sketched, so the rest have faint outlines and say to sketch them first.
- It is another view of `m` in the save, so older saves have it filled in already. `mw` is 0 until the player opens that fish's moonlit sketch, then 1. Older ones have no `mw` and are not marked new.
- The book opens at the first new sketch. A dot marks each water with unread sketches. Looking through a water leaves these marks in place until the individual sketches have been opened.
- Each moonlit fish has a note of its own. The arrow in the header and the button at the foot of the page both return to where the player left off.
- A moonlit fish looks like pearl. Its kind's own colors are made lighter and richer, the colors inside a pearl slide along it as it swims, light falls on whatever faces up, and a soft glow follows its outline. It is all worked out from the ordinary fish in `js/moonlight.js`, so a new kind needs nothing extra. `BRIGHT` and `REACH` there set how strong the glow is and how far it goes. It is the same in the water, the tanks, the sketchbook and on postcards.
- The Moonlit mark stays in the main sketchbook, because it counts toward finishing a water. The fish's page there leads to the moonlit sketch.

It is `UI.moonlit` and `UI.pale` in `js/ui.js`, and its counts are in `js/mastery.js`.

## Clean catch

A fourth mark, kept apart from the other three. It is for landing a kind with a **steady hand** and a **good read** together, the same two things that already raise the pay:

- Steady hand: the line was in the green for at least 55% of the fight. Leaps do not count, and nor does waiting for the turtle in Moonflower Bay to come out of its shell and taking up the line again.
- Good read: the right answer to the fish for at least 80% of the time it was making a move, with more than 0.8 seconds of moves.

`c` in the save counts them for each kind. Older saves start with none, because the game did not record it before. It does not count toward finishing a water or toward the Celestial trim reward for discoveries made with lures, so nothing already finished opens again.

With a simulated player on Normal, one who reacts in a quarter of a second makes a clean catch about 87% of the time, and one who takes 0.4 seconds about 38%. Small fish hooked near the surface can come in before they have made enough moves.

## Finishing a water

All the marks in a water earn coins, 1,400 times what the water multiplies prices by, and a lantern glass in that water's own colour. `finished` in the save lists the waters already rewarded. The reward comes when the boat is idle and nothing else is open, one water at a time.

The rules are in `js/mastery.js`, the glasses are in `DECOR` in `js/data.js`, and their colours are in `LAMP` in `js/boat-art.js`, which also draws every lantern and most of the boat's trims.

Each water has one **Discoveries** section below its eight regular fish. Discoveries earn the same three marks without affecting water completion. See [lures.md](lures.md). The myths have a book of their own. See [myths.md](myths.md).

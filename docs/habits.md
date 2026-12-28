# Clues and habits

The first few kinds in a water come easily. The last few have to be worked out. So far this covers Lantern Cove and Reed Marsh. The other waters work as before: the sketchbook gives a depth, and anything may bite there.

- **Common kinds** are unchanged. The sketchbook gives their depth.
- **Uncommon kinds** bite as before, but the sketchbook has a clue about where they live instead of a depth.
- **Rare kinds and legends** also have a habit. They swim about, but take no hook until it is met.

Once a kind has been caught, its page gives the depth and it bites like any other. A rare kind's habit goes on working after that. Kinds already in an older save are not affected.

| Kind | What it wants |
| --- | --- |
| Patchwork Flounder | Rest the hook for 2 seconds within 3 m of the bottom, in its own water, then lift it a little |
| Teapot Puffer | Lift the hook beside a rustle at 12 m or deeper, in its own water |
| The Harbour Master | In the rain, hang the hook within 1.6 m of its depth and keep it still for 7 seconds |
| Grandmother Pike | In the mist, lift the hook twice within 2.5 m of her depth, no more than 9 seconds apart |

## Rare kinds

- Doing the right thing brings the flounder 20% of the time and the puffer 25%, more with a lure that favours them. Until it is caught, the sixth try always brings it. `hunt` in the save counts the tries, as it does for hidden kinds.
- If it gets away the count stays as it was, so one that was promised is still promised.
- When the flounder does not come, a message says that something shifted in the sand.
- One that is near a hook it does not want says so, at most every 45 seconds.

## Legends

- The first time one is seen, it only goes by. That puts a clue on its page. It has to be on the screen for two and a half seconds.
- After that it can be caught whenever its weather comes. Nothing else takes the hook while it is making up its mind, and once its habit is met it always comes.
- Until it is caught, the message about it does not give a depth, and nor does Bea's letter.
- Until it is caught, its weather comes at least every second time the weather changes.

## Plainer clues

`signs` in the save counts how often a kind has been met and not caught. After three, its page says plainly what to do. Catching it clears the count.

## Opening the next water

Glass Lake needs 11 sketches instead of 12. The first two waters have 12 common and uncommon kinds between them, so nobody needs a rare one or a legend to move on.

## How long it takes

In a simulation with the right depths, the right habits and good reactions, all eight kinds took about 10 minutes in Lantern Cove and 13 in Reed Marsh (medians). They took 6 and 11 before. Someone who has to work out the clues will take longer. A player who never tries the habits still gets the six easier kinds in about 5 minutes, but never the rare one.

The clues and rules are in `js/habits.js`. The tests are in `tests/habits.test.mjs`.

# Clues and habits

The first few kinds in a water come easily. The last few have to be worked out.

- **Common kinds** are unchanged. The sketchbook gives their depth.
- **Uncommon kinds** bite as before, but the sketchbook has a clue about where they live instead of a depth.
- **Rare kinds and legends** only come to their water's own way of fishing until they have been caught.

Once a kind has been caught, its page gives the depth and it bites like any other. Kinds already in an older save are not affected.

## One way for each water

Players should not have to read much, so there is one thing to learn in each water. A line about it shows on the way in, and it is under **Sketches → Water progress**. The rare kind and the legend both come to it.

| Water | Its way | Rare kind | Legend |
| --- | --- | --- | --- |
| Lantern Cove | Stop in the right place | Patchwork Flounder, at the bottom | The Harbour Master |
| Reed Marsh | Lift the hook beside a rustle | Teapot Puffer | Grandmother Pike, for a lift near her |
| Glass Lake | Keep still | Crystal Sturgeon | The Winter Queen |
| Ember Reef | Stop in a current | Lace Ray, in the deepest one | The Sunken Sun, in the deepest one |
| The Long Deep | Lift the hook to brighten it | Star Ray | The Moon's Twin |
| Moonflower Bay | Wait under an open flower | Lacewing Skate | The Lamplighter |
| Sunken City | Rise through a lit window | Porcelain Catfish | The Bell Keeper |
| Aurora Sound | Stay in the ribbon | Ribbon Oarfish | The Ferryman |

Clues are a sentence long and say where to go more than what to do.

## Rare kinds

- It has to be done at the kind's own depth, over its own sea bed.
- It brings the rare kind 25% of the time, and always by the sixth try. In Lantern Cove, Glass Lake and Ember Reef, where every fish that comes is a try, it is 14% and the tenth. A lure that favours the kind helps. `hunt` in the save counts the tries, as it does for hidden kinds.
- If it gets away the count stays as it was, so one that was promised is still promised.

## Legends

- The first time one is seen, for two and a half seconds, it only goes by. That puts a clue on its page. `signs` in the save remembers it.
- After that it can be caught whenever its weather comes, and it comes to the right thing, though not always at once (see below).
- The Harbour Master, the Winter Queen and the Sunken Sun want a hook within 2.5 m of their depth that hangs still for 5 seconds. They stop while they look, and nothing else takes the hook.
- Grandmother Pike and the Moon's Twin come to one lift within 4 m of their depth.
- The Lamplighter, the Bell Keeper and the Ferryman come when a flower, a window or the ribbon is used within 8 m of their depth. Windows light up beside the Bell Keeper, and the Ferryman brings the ribbon with it.
- Its weather comes at least every second time the weather changes.
- Nothing announces it, before or after it has been caught. The only message is the one the first time it is seen, which comes once. There is none when it arrives, when it takes an interest in the hook or when it turns away, and a lift, flower, window or ribbon that it answers looks and sounds as it always does.
- It does not shine until it is on the line, even if its kind glows, and the dark of the Long Deep hides it. It has the same mark as any other fish on the brass sounder. What gives it away is its weather, its size, the gap other fish leave around it, and that it slows down beside a hook it likes.
- Even won over, it takes the hook 35% of the time. Otherwise it turns away at the last moment and keeps its distance for 18 seconds, and a lift it turns away from brings nothing else. It never turns away more than twice, so the third time is sure. `hunt` in the save counts the times, as it does for rare kinds, so this carries over to its next weather.

## Opening the next water

Each water has six common and uncommon kinds. The number of sketches each water needs, from Glass Lake on, is one less than all of those before it, so nobody needs a rare kind or a legend to move on.

## How long it takes

In a simulation, a player with good reactions who did only what each water's line says took a median of 7 to 12 minutes to catch all eight kinds in a water, with a few runs over 20. The first six took 3 to 6. Most of the rest goes on the legend, whose weather has to come twice. Those figures are from before a legend could turn away, which adds up to two waits of 18 seconds and another go at its way. Someone who never used the way of a water did not catch its rare kind or its legend, unless by drifting into a flower's light or the ribbon.

The clues and rules are in `js/habits.js`. The tests are in `tests/habits.test.mjs`.

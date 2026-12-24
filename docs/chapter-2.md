# Night Fishing · Chapter 2 — The Last Ferry

**Built** · 3 waters · 24 new species including 3 legends · 9 letters · 12 finds · 1 playable ending

## The first minute back

Once Bea and Ansel have written together, Bea's next letter opens on its own, with a ferry ticket inside. The museum's model ferry lit up by itself, and she has seen its lights out on Moonflower Bay. The ferry stopped running before she was born.

The letter offers **Row there** and **Later**. The trip is free, and stays available in Letters and Waters. The first flower opens within a few seconds of arriving, with a small procession of lights beneath it.

## Who gets in

- The chapter opens when both of the museum's replies have arrived (`S.sent > 2`). A full first book is not needed.
- Anyone who has reached The Long Deep sees an unreadable ferry ticket in Waters, which points back to Bea's letters without giving away the ending.
- The first book keeps its own **40** and the second has its own **24**. Neither counts towards the other.

## The waters

| Water | Depth | How to see the procession | What opens next |
| --- | --- | --- | --- |
| Moonflower Bay | 40 m | Stop just under an open flower and wait in its light | Four kinds and the ninth light open Sunken City |
| Sunken City | 62 m | Go down past a lit window, then raise back through its light | Four kinds and the stop under the landing bell open Aurora Sound |
| Aurora Sound | 110 m | Follow the drifting ribbon for a few seconds | Five kinds and the lights scattering at the lantern unlock the crossing |

The sketches and sighting can happen in either order. The first successful technique pauses fishing for six seconds. A sketch goes to Bea and Ansel at the end of the scene. An approaching legend or moonlit fish stays on the line. If the sighting completes the stop, the next letter opens when the player returns to the surface, even with an empty hook. Waters records the sighting and shows what remains to do.

Passage costs no coins. Each water has six common and uncommon kinds within reach of a 55 m line, which anyone who has met The Moon's Twin already owns, so the story never needs an upgrade, a rare fish or a legend. A legend not yet sketched brings its weather by the second change of weather in a visit.

Species, depths and notes are in `js/data.js`. Besides fish there are a crab, two turtles, an octopus and a nautilus. Two new things can happen on the line:

- **Shell** (turtles): rest the line until it looks out.
- **Ink** (octopus): keep a steady line while the gauge is hard to see.

## Gear

- Two further upgrades for each piece of gear. Line goes to 92 m, then 110 m.
- One lure at a time: herring spoon (faster bites), rag shrimp (more odd creatures), moon spinner (more moonlit fish).
- Brass sounder: a strip showing what is at every depth, with kinds not yet sketched in gold.
- Sinking lantern: hangs at any depth, where fish gather and bite sooner.
- For the boat: small owl, flower lantern, aurora paint.

## Finds

Twelve things from the ferry, four in each water, all within 55 m. A glint in the weed says how deep. Stop beside it and it catches on the hook, then comes up like a fish that only drags. If the line goes, it drifts back into the weed. All twelve earn a little brass bell. After that the weed holds purses of coins.

The whistle, clock and log offer optional clues. The ship's bell in the Sound is smaller than the landing bell that still hangs at Harbour Steps.

## Letters

The nine letters are in `js/letters.js`. They are worked out from progress (`ferryN()`), not from bottles or a saved count, so none can be missed or delivered twice.

## Endings

- **The crossing.** After the eighth letter, *Dim the lantern* appears while idle in Aurora Sound. It can be skipped or repeated, and has a still version for reduced motion. It is only marked as seen at the end, so closing the game midway offers it again. It gives the ferry window lantern and the last letter.
- **The route chart.** For sketching all 24. It stays available under Waters.

## Code

- `js/voyage.js`: how the three waters behave, finds, the hanging lantern, the crossing
- `js/voyage-art.js`: everything painted for them
- `js/relics.js`: the finds and their drawings

Saves stay at version 1. Chapter two uses `art`, `sights`, `cross` and `full2`. The fields `open` and `loc` now go past 5. Old five-sketch unlocks carry over as `"legacy"` sightings. The first time the player watches the new scene, that entry becomes `1`.

## Gameplay simulations

Run the following from the project root with a recent Node.js version. The tests use the real fishing loop with simulated controls, storage and canvas. They run 12 seeded trips by default. Set `PLAYTHROUGHS=100` to run a longer batch.

```sh
node tests/chapter-2.test.mjs
REDUCED_MOTION=1 node tests/chapter-2.test.mjs
```

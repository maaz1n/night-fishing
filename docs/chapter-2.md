# Night Fishing · The Last Ferry

**Built** · 3 waters · 24 new species including 3 legends · 9 letters · 12 finds · 1 playable ending

## Who gets in

Anyone. The three waters follow The Long Deep in the same list and are bought the same way, with sketches and coins. Letters never block progress. The whole book counts towards one total of **64**.

- The game says once when a player has the sketches and coins for the next water. The message goes when they set off. Waters scrolls to it.
- The last gear upgrades, tools, boat items and museum exhibit go on sale with Moonflower Bay, or with Bea's invitation if that comes first.

## The story

The ferry letters start once both of the museum's replies have arrived (`S.sent > 2`). When all fifteen bottles, both museum notes and The Moon's Twin are in, the game offers once to send them. After that the button waits under Letters.

Bea's first ferry letter then opens on its own, with a ticket inside. The museum's model ferry lit up by itself, and she has seen its lights out on Moonflower Bay.

- The ticket covers Moonflower Bay, whatever is in the book. The letter offers **Row there** and **Later**.
- A player who has already paid gets the 4,000 coins back.
- A player who has gone ahead gets every letter they have earned so far at once, under Letters.

## The waters

| Water | Sketches | Price | Depth | How to see the procession | What brings the next letter |
| --- | --- | --- | --- | --- | --- |
| Moonflower Bay | 29 | 4,000 | 40 m | Stop just under an open flower and wait in its light | Four kinds and the ninth light |
| Sunken City | 35 | 13,000 | 62 m | Go down past a lit window, then raise back through its light | Four kinds and the stop under the landing bell |
| Aurora Sound | 41 | 16,000 | 110 m | Follow the drifting ribbon for a few seconds | Five kinds and the lights scattering at the lantern, which also unlock the crossing |

Sightings are optional: they only move the story on. The sketches and sighting can happen in either order. The first successful technique pauses fishing for six seconds. Once the ferry letters have started, the sketch goes to Bea and Ansel at the end of the scene. An approaching legend or moonlit fish stays on the line. If the sighting brings a letter, it opens when the player returns to the surface, even with an empty hook. Waters records the sighting, and Letters shows what brings the next one.

No price needs a rare fish or a legend. Those have to be won over first, as [habits.md](habits.md) explains. Each water has six common and uncommon kinds within reach of a 55 m line, which anyone who has met The Moon's Twin already owns, so the story's own goals never need an upgrade, a rare fish or a legend. A legend not yet sketched brings its weather by the second change of weather in a visit.

The boat rows between the shore and deep water, as it does everywhere, and the depths in the table are at the deep end. Moonflower Bay slopes gently, Sunken City goes down in a step, and Aurora Sound falls away fastest of all. Flowers, windows and finds only appear where the hook can reach, wherever the boat is. The landing bell stands at the deep end. In `js/data.js`, `slope` is the shape of the sea bed and `homes` is how deep the sea bed has to be for each kind. Rowing is in `js/game.js` and the sea bed in `js/scene.js`. They stay where they are as the boat rows, so a hook has to be in a flower's or a window's light, or beside a find, for it to answer.

Species, depths and notes are in `js/data.js`. Besides fish there are a crab, two turtles, an octopus and a nautilus. Two new things can happen on the line:

- **Shell** (turtles): rest the line until it looks out.
- **Ink** (octopus): keep a steady line while the gauge is hard to see.

## Gear

- Two further upgrades for each piece of gear. Line goes to 92 m, then 110 m.
- One lure at a time: herring spoon (faster bites), rag shrimp (more odd creatures), moon spinner (more moonlit fish).
- Brass sounder: a strip showing what is at every depth, with kinds not yet sketched in gold. It only shows what is near the boat.
- Sinking lantern: hangs at any depth, where fish gather and bite sooner.
- For the boat: small owl, flower lantern, aurora paint.

## Finds

Twelve things from the ferry, four in each water, all within 55 m. A glint in the weed says how deep. Stop beside it and it catches on the hook, then comes up like a fish that only drags. If the line goes, it drifts back into the weed. All twelve earn a little brass bell. After that the weed holds purses of coins.

The whistle, clock and log offer optional clues. The ship's bell in the Sound is smaller than the landing bell that still hangs at Harbour Steps.

## Letters

The nine letters are in `js/letters.js`. They are worked out from progress (`ferryN()`), not from bottles or a saved count, so none can be missed or delivered twice.

## Endings

- **The crossing.** After the eighth letter, *Dim the lantern* appears while idle in Aurora Sound. It can be skipped or repeated, and has a still version for reduced motion. It is only marked as seen at the end, so closing the game midway offers it again. It gives the ferry window lantern and the last letter.
- **The route chart.** For sketching all 24, with or without the letters. It stays available under Waters.

## Code

- `js/voyage.js`: how the three waters behave, finds, the hanging lantern, the crossing
- `js/voyage-art.js`: everything painted for them
- `js/relics.js`: the finds and their drawings

Saves stay at version 1. The ferry route uses `art`, `sights`, `cross`, `full2` and `ticket`. Saves from before the waters had a price keep every water they have opened. If the story had already reached the ticket, it still covers all three stops (`"route"`), under the old goals or the new sketch counts, whichever comes first. The fields `open` and `loc` now go past 5. Old five-sketch unlocks carry over as `"legacy"` sightings. The first time the player watches the new scene, that entry becomes `1`.

## Gameplay simulations

Run the following from the project root with a recent Node.js version. The tests use the real fishing loop with simulated controls, storage and canvas. They run 12 seeded trips by default. Set `PLAYTHROUGHS=100` to run a longer batch.

```sh
node tests/chapter-2.test.mjs
REDUCED_MOTION=1 node tests/chapter-2.test.mjs
```

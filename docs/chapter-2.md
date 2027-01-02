# Night Fishing · The Last Ferry

**Built** · 3 waters · 24 new species including 3 legends · 4 comics · 12 finds · 1 playable ending

## Who gets in

Anyone. The three waters follow The Long Deep in the same list and are bought the same way, with sketches and coins. The whole book counts towards one total of **64**.

- The game says once when a player has the sketches and coins for the next water. The message goes when they set off. Waters scrolls to it.
- The last gear upgrades, tools, boat items and museum exhibit go on sale with Moonflower Bay, or with a ferry ticket from an older save.

Each new water continues [the fisherman’s story](opening.md). You can skip every comic and still earn the crossing.

## The waters

| Water | Sketches | Price | Depth | How to see the procession | What counts toward the crossing |
| --- | --- | --- | --- | --- | --- |
| Moonflower Bay | 29 | 4,000 | 40 m | Stop just under an open flower and wait in its light | Four kinds and the ninth light |
| Sunken City | 35 | 13,000 | 62 m | Go down past a lit window, then raise back through its light | Four kinds and the stop under the landing bell |
| Aurora Sound | 41 | 16,000 | 110 m | Follow the drifting ribbon for a few seconds | Five kinds and the lights scattering at the lantern, which also unlock the crossing |

Sightings are optional. The sketches and sighting can happen in either order. The first successful technique pauses fishing for six seconds. An approaching legend or moonlit fish stays on the line. **Sketches → Finds** shows which sketches and sightings remain for the crossing.

No price needs a rare fish or a legend. Those have to be won over first, as [habits.md](habits.md) explains. Each water has six common and uncommon kinds within reach of a 55 m line, so completing the crossing goals with that line never requires a rare fish or a legend. A legend not yet sketched brings its weather by the second change of weather in a visit.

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

Twelve things from the ferry, four in each water, all within 55 m. They lie on the sea bed, caught in the weed. A message says how deep one is and whether it is nearer the shore or further out, and specks of light rise from it to the surface. The hint at the bottom keeps saying which way it is until it is caught. Let go of the arrow close to it and the boat comes to rest over it. Then let the line down to the bottom. It works loose from the weed, then comes up like a fish that only drags. If the line goes, it sinks back to where it lay, and the line has to move before it will catch again. All twelve earn a little brass bell. After that the weed holds purses of coins.

Each find is put where the sea bed is at a depth of its own that the line can reach, in view if there is such a place and as near as possible if not. Level ground comes first. Where there is only steep rock, as on the harbour wall, it is caught in weed hanging from the rock.

The weed is different everywhere: flowering vines in Moonflower Bay, bladder wrack in Sunken City, and in Aurora Sound frosted kelp down to 36 m, then pale feathers that glow in the colours of the sky.

The whistle, clock and log offer optional clues. The ship's bell in the Sound is smaller than the landing bell that still hangs at Harbour Steps.

## Endings

- **The crossing.** After meeting the goals at all three stops, *Dim the lantern* appears while idle in Aurora Sound. It can be skipped or repeated, and has a still version for reduced motion. It is only marked as seen at the end, so closing the game midway offers it again. It gives the ferry window lantern. The first time, it leads into the comic where the little fish is home.
- **The route chart.** For sketching all 24. It stays available under Waters.

## Code

- `js/voyage.js`: how the three waters behave, finds, the hanging lantern, the crossing
- `js/voyage-art.js`: everything painted for them
- `js/relics.js`: the finds and their drawings
- `js/snags.js`: where the finds lie, and the weed they are caught in

Saves stay at version 1. The ferry route uses `art`, `sights`, `cross`, `full2` and `ticket`. Saves from before the waters had a price keep every water they have opened. A bay ticket still covers Moonflower Bay. An outstanding ticket on a paid passage refunds that fare once. The oldest tickets cover all three stops (`"route"`), under the old goals or the new sketch counts, whichever comes first. The fields `open` and `loc` now go past 5. Old five-sketch unlocks carry over as `"legacy"` sightings. The first time the player watches the new scene, that entry becomes `1`.

## Gameplay simulations

Run the following from the project root with a recent Node.js version. The tests use the real fishing loop with simulated controls, storage and canvas. They run 12 seeded trips by default. Set `PLAYTHROUGHS=100` to run a longer batch.

```sh
node tests/chapter-2.test.mjs
REDUCED_MOTION=1 node tests/chapter-2.test.mjs
```

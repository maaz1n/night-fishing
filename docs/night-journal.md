# The Night Journal

Now and then something passes the boat. It pays nothing, no other part of the game asks for it, and the museum does not want it. The first time each one is seen, it gets an ink and watercolour sketch in the Night Journal. Open it from the illustrated bookmark at the top of Sketches.

| What | Waters | More often in | Joining in |
| --- | --- | --- | --- |
| Geese, coming down | Lantern Cove, Reed Marsh, Glass Lake, Aurora Sound | | Leave the oars alone until they go |
| Dolphins | Lantern Cove, Ember Reef, Moonflower Bay | | Row, and they come along |
| The other lantern | Everywhere but The Long Deep and Aurora Sound | | **Signal back** |
| A turtle and her young | Ember Reef, Moonflower Bay | | |
| The night the sea lit up (jellyfish) | Ember Reef, The Long Deep, Moonflower Bay | Glowing tide | |
| What went under the boat (a whale) | The Long Deep, Aurora Sound | | |
| The ship on the horizon | The Long Deep, Sunken City, Aurora Sound | Mist | |

## When they come

- The first is due after 100 seconds on the water, once five fish have been caught. After that there are three and a half to five and a half minutes between them. Time in menus does not count.
- One not yet in the journal is three times as likely, and so is one in its own weather.
- The turtle, the jellyfish and the whale are under the water, so they can also come while the line is down, level with the hook. They need some depth under the boat. The others are at the surface and wait for the line to come up.
- None comes while a legend or a moonlit fish is about. Geese stay away in rain and under falling stars. The other fisher does not come while a bottle is floating, or to the two waters where Bea and Ansel already are.

## Being seen

- A page is written after six seconds in view.
- Until then it waits while it is out of sight or a page is open, so lowering the line does not lose it. After 75 seconds out of sight it goes, and something else comes within a minute and a half.
- While it waits, nothing stops in mid-air: if the top of the water is still on the screen the dolphins swim on, and the geese and the other fisher settle first.
- Joining in adds a line to the page, on any visit. Until then the page has a hint of what they were hoping for. Nothing else depends on it.
- Only a faint silhouette appears until the encounter has been seen. The newest sketch comes first, with the place and date of the first sighting.

With reduced motion the whale, the turtles, the jellyfish and the ship fade in, stay where they are and fade out.

## Code

- `js/passing.js`: the list, when they come, how they move and the journal's rules
- `js/passing-art.js` draws encounters on the water and silhouettes on empty pages.
- `js/journal-art.js` draws the seven static sketches on the written pages.
- The journal itself is `UI.journal` in `js/ui.js`

`journal` in the save has an entry for each page: `n` times seen, `loc` and `at` for where and when it was first seen, `more` once joining in has added a line, and `read`. Saves from before it start with an empty one.

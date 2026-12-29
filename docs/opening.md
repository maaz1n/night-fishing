# The fisherman’s story

Each water has a four-panel comic. A fisherman who has drawn every boat in Lantern Cove goes out to sketch fish for the Night Museum. On the way he meets a lost golden fish and helps it look for its family.

Each comic is the trip to a new water. It starts with something that happened in the water before and ends as he arrives, so the player finds out what is there by fishing. The [crossing](chapter-2.md) brings the family together. One last comic follows it, in which he draws the little fish one last time and sees a light beyond the ice.

- **Start fishing** shows the opening on a new save. Finishing or skipping records the first night. Leaving halfway through offers it again next time.
- **Waters** shows a comic when you buy passage to a new water. The fare, destination and gifts are saved together before the first panel. Return trips use the usual fade.
- Tap the page or **Next** to advance. **Skip** or Escape returns to fishing. With reduced motion the whole page appears at once.
- The last frame opens onto the live game. **Story** replays any unlocked page, including those unlocked in older saves. When you replay a different water, a still view of that place fills the last frame and the boat stays put. **Settings** also replays the opening.
- Your first catch earns the painted feather. Glass Lake earns moon glass, and The Long Deep earns the two-moon flag. Existing saves get any missing gifts on load. Drifting bottles only hold coins.

## Continuing the story

The reunion finishes the little fish’s journey. The source of the red light is open for the next trip. The crossing and its comic are optional, so the next water’s comic should start in Aurora Sound and show the light again for anyone who hasn’t seen it.

For each new water, append a `page` to `journeys` in `js/story.js` in water order. Lantern Cove already has its opening in `js/intro.js`. Keep existing waters in place so saves still point to the right pages.

- Give the page a title and four colours for the sky, horizon, shallows and deep water.
- Start in the water before and name it in the first caption. Name the new water in the last. Don’t show anything the player is meant to discover there.
- Draw a wide view and two details with the pens in `js/sketches.js`. Each drawing gets a short caption and a description for screen readers. Set the fourth entry of a detail to `true` to show the surface.
- Give the fourth frame a caption and description. The game supplies the view, including during replay.

The Story menu and replay use the unlocked water count. The comic after the crossing is `homecoming`. It unlocks with `S.cross` and stays after Aurora Sound in the list. The ferry’s three stops are listed separately in `FERRY_STOPS` in `js/data.js`. Adding a water leaves the old crossing, chart and tickets intact.

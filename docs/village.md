# Lantern Cove · A midnight supper

**Stage two proposal for Night Fishing.** Every catch helps build a little village, even a familiar fish you release. The first thing to look forward to is a midnight supper. After that, the people you bring together leave their mark on the shore.

[Play the standalone prototype](lantern-cove.html) by opening the HTML file locally in a browser. Move the bench, pick a plot, invite a neighbour and plant the garden. Go fishing once and see who found your seat. The prototype starts with the cottage repaired, simulates three catches per trip and lets you try every pairing immediately. Reloading resets it. It never reads or changes a game save.

## From the boat to the village

**Keep fishing side-on.** The moon, the distant hills and the water below the boat stay in view. From Lantern Cove, a lit window, a new roof or a fish kite tells you something has changed at home.

**Come ashore in an isometric view.** The cottage sits at the back, the workshops face the paths, and the pier and boat are closest to the player. A longer path leads west to a lily pond. Follow the fence east to a lighthouse. Both ends are quiet places to explore. The workshops, garden and pier stay together in the middle so a quick visit takes no camera work.

### Looking around

Open at **1.2×** with both plots in reach. Keep the angle steady and let the player choose how close to get.

- Drag with one finger or the mouse to look around. Pinch to zoom around the spot between your fingers. The view stops at the map edges.
- Use **−** and **+** for one-handed zoom from **1× to 1.8×**. **Fit** shows the whole island in one tap. Keep the controls below the map so they never cover a plot.
- With the map focused, use the arrow keys to pan, **+** and **−** to zoom, and **0** to fit. A mouse wheel zooms around the pointer.
- Keep the framing when someone places the bench, takes a trip or invites a guest. **Start over** restores the opening view. Moving the camera never changes the village.

Start with one movable bench. Try the west path, the water’s edge or the garden. A neighbour can pause there between errands, then join everyone at the table for supper. The seat stays where the player put it. If players remember who sat there, try more small choices along the paths, such as a lantern or a flower box.

## Four isometric drafts of the same shore

These pictures show the whole island at **Fit** from one playthrough with the bench at the water’s edge. The catch counts below are proposed milestones for the full game.

| 12 catches · Choose a plot | 15 catches · Come home to sprouts |
| --- | --- |
| [![Two empty workshop plots between the lily pond and lighthouse, with the fisherman on the waterside bench](village/home.png)](village/home.png) | [![The baker takes the waterside seat while moonflowers sprout and a timber frame rises on the east plot](village/workshop.png)](village/workshop.png) |
| The fisherman has spent years drawing everyone else's boats. Now there's a light in the window for him. Who would he like next door? | Pick the baker for the west plot and plant moonflowers. Three catches later the second frame is up, and someone has found a favourite bench. |

### 18 catches · The first supper

The baker writes from across the path.

> I'm up before the sun every day. It'd be nice if somebody else was lit.

Open the post office on the east plot and give the first moonflowers to the postman. He folds paper lanterns to match the blooms. Tonight all three seats are taken.

![The baker, fisherman and postman share cake under paper lanterns on the pier](village/supper.png)

### 48 catches and beyond · A place that remembers

Invite the artist over on other nights. The postman and baker put breakfast under cover by the bakery. The artist makes a glasshouse with the baker and a fish kite with the postman. Even the pink sail recalls a basket of strawberries. The baker still comes down to the same bench.

![The same shore with a bread shelter, glasshouse, fish kite, ripe moonflowers and a berry-dyed sail](village/village.png)

## Three ways to spend a break

- **Thirty seconds.** Cast once anywhere, release the catch and go. Save the catch and its contribution together. A plank, roof tile or shoot appears at home. No claim step.
- **Two minutes.** Fish, come ashore, tap a ripe bed and pick someone to surprise. Their response changes the scene. One tap returns to the same water, spot and rig.
- **A longer visit.** Swap the workshops, move the bench, try another sail or take a postcard of the village. Decorating is free and reversible. No build timers.

Leave the title, Waters and catch cards as they are. In Lantern Cove, tap the lit cottage on the shore. Give it a matching **Home** entry in the existing in-game menu so it is also reachable from distant waters and with a keyboard. Visiting home never moves the boat or costs a fare. On the shore screen, tap a place to see its one current choice or a simple count like *Roof · 4/6*. The scene itself shows what's ready. A folded note waits under the lamp. No red badges.

## Progress at the player's pace

These are starting values for playtests. There is no daily reset. Count every landed fish once, including repeats, releases and fish caught elsewhere. The Night Museum is already paying for sketches. The neighbours pitch in while you're out drawing. Players keep their coins for travel and gear.

| Lifetime catches | Visible change | Choice waiting at home |
| --- | --- | --- |
| 3 | A lamp in the empty cottage | None. Let the early aquarium moment breathe. |
| 6 | Mended steps and a painted front door | Pick a door colour or keep fishing. |
| 12 | The first workshop is ready | Pick a plot, invite someone and plant a bed. |
| 15 | A timber frame on the other plot | A first note from the new neighbour. |
| 18 | A second roof and a table on the pier | Choose the other neighbour. Hold supper when you like. |
| 24 | The pair's first project can be built | Place it at home. A spare chair appears for visiting friends. |
| 36 and 48 | The other two shared projects can be built | Pick the next guests and decide where their gifts belong. |

At 36 catches you can build any two distinct pair projects you've discovered. Never ask someone who crossed a threshold away from home to repeat those catches. At 100 catches on an old save, the cottage and both workshop sites are ready, with all three project spaces available. Show the next choice when the player taps a spot. Avoid a queue of old pop-ups.

The garden runs alongside this. Pick strawberries or moonflowers. At three further catches, sprouts appear. At six, the bed is ready and stays ready. It regrows after you give a bunch away. Nothing spoils or needs watering. The first planting can use growth earned since catch 12 so late arrivals can join supper immediately. Later harvests are optional. There is always a plain supper available once both neighbours are invited.

## Give people things to do together

Reuse the voices of the [museum visitors](../js/visitors.js). A place at the table is an invitation, never an eviction. In the game, let a third guest visit for supper without replacing a shop. The prototype swaps shop art as a quick way to preview the other layouts.

| Supper guests | What happens | What they make | A detail for the next visit |
| --- | --- | --- | --- |
| Baker and postman | The postman compares the icing to a boot again. | A bread shelter beside the path | A bun in a paper bag for the last boat home. Sometimes a boot print in the flour. |
| Artist and baker | Each portrait on the cake lasts about thirty seconds. | A stained-glass greenhouse | A cutting of lemon thyme grows up the glass. The bakery window takes on its colours. |
| Artist and postman | A postcard travels the length of the table. | A fish kite above the roof | Choose a fish you've sketched for its shape. The wind turns it when you row past. |

Let a gift be a small experiment. Strawberries given to the baker become jam buns. The artist dyes your sail with them. The postman makes pennants. Moonflowers lead to a pot of blooms, a painted sail or paper lanterns. Keep every discovered look. Tap the boat, railing or basket to switch it back. No wrong gifts or friendship penalties.

The first time two people eat together, offer their plan. Later suppers can be ordinary. One night the postman is already eating before the boat comes in. Another time the baker has put out an extra plate. Use a recently drawn fish in the icing, kite or card when possible. Let the player recognise a catch they released.

## Build order

1. **Connect the two views.** Light the cottage window on the fishing shore. Open Home to the isometric village and return to the exact fishing spot. Let players place the bench and see a neighbour use it after a trip.
2. **Reach the first supper.** Add the two workshop sites, three neighbours, one garden bed and six gifts. Make it possible to sit down together even if the player skips gardening. Save the scene as a [postcard](postcards.md).
3. **Give the next visit a purpose.** Add guest invitations, the three pair scenes and their shared projects. Let players preview placements at fixed spots, undo moves and bring back a favourite look for free.

Keep the first build on one shore. Shops need no inventory or new currency. Choosing a friend changes the story and scenery while fishing odds stay the same.

## Where to expand after playtesting

**If people come back to decorate**, give the cottage a room. Hang a favourite sketch, put a study on the desk and let an owned harbour cat occupy the sill. Bring a visual detail home from each new water, such as a reed blind from Reed Marsh. Leave room for the player's favourite early look.

**If people come back for the neighbours**, give the night nurse a quiet seat near the water. After a shift, the nurse and baker set up a tray for the first ferry. The artist paints a dawn sky on the underside of its shelter for people who sleep through sunrise. Build one new relationship at a time. A whole extra district can wait.

## Integration and playtest checks

- Derive construction from the saved catch total incremented in [land()](../js/game.js). Store placements, unlocked and active looks, supper discoveries, planted crop and its baseline catch total in the [save](../js/state.js). Validate them on [import](../js/backup.js). Reopening a catch card or importing a backup must never award a second catch.
- Save one layout for both views, including the bench location and which workshop occupies each plot. Redraw the [side-on shore](../js/scene.js) when the skyline changes. Show the smaller details in the isometric view. Keep every interaction out of the casting area while a line is in the water.
- On a narrow phone, try both plots and all three bench spots with one thumb. Check that the lanterns leave faces visible at supper, that the garden stays clear of the glasshouse, and that the same neighbour never appears in two places.
- Drag from a plot without selecting it, then tap it after zooming. Check the touch targets stay aligned and easy to hit. Pan from the pond to the lighthouse at maximum zoom, then tap **Fit** and check that every landmark is visible.
- Try a release-only player, someone who never opens Home, an old save, a mid-project restart and a week away. Each should keep all earned progress. Verify the game remains fully playable with Home ignored.
- Start a playtest just before the first workshop. Give someone two minutes, then let them leave. On their next visit, ask what they remember changing and what they'd like to do next. Watch whether they notice the building from the boat, choose a neighbour for a reason, and return voluntarily after supper.
- If the most common answer is “I need six more fish,” improve the preview of the thing or person waiting at home before tuning catch counts. If the garden feels like homework, try a permanently flowering bed that offers a free cutting whenever someone drops by.

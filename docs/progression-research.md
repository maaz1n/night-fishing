# A reason to come back after two minutes

The first stage is in the game. The second stage has a [design and standalone prototype](village.md).

**Start with the return screen and the catch card.** Help players remember where they were going and see what the fish they just caught contributed. A later experiment could give players a home in Lantern Cove that grows with their fishing trips.

## Where a short trip could feel unfinished before the changes

The [opening](../js/intro.js) gives the fisherman a lovely reason to go out. He has drawn every boat in Lantern Cove, and the Night Museum wants sketches of fish. The [story](opening.md) eventually gives him a little fish to help home. There is a destination worth reaching.

On returning, a player might see *4 of 64 fish in your book*. The more useful fact is one menu away in Waters. With 120 coins saved, **one more distinct regular fish opens Reed Marsh**. A fifth Silver Sprat earns money but leaves the player one species short.

That sprat still matters. The [catch logic](../js/game.js) saves it immediately. At catches four and ten the player earns a study bonus. Between those milestones the [individual fish page](../js/ui.js) shows how close the next study is. The catch card generally leaves the player to find that out.

The [aquarium](aquarium.md#reputation) already offers a good model. Visitors ask for something specific, the game points out a helpful catch, and the request waits as long as needed. Players who release every fish miss much of that experience. [Water mastery](sketchbook.md#finishing-a-water) is a much longer commitment. Even perfect luck takes at least 80 catches in one water for the eight Studied marks alone, and moonlit fish start at Glass Lake.

## What happens in Lantern Cove

I ran the fishing logic from revision `03d1513` with the [seeded test setup](../tests/chapter-2.test.mjs). After two minutes of fishing, 21 of 200 simulated boats could leave for Reed Marsh, 176 had the fare but needed more species, and three lacked the fare. Among the 179 still working toward passage, 31 caught fish in the next two minutes without adding a single regular species to the book.

I replayed the same starts with one change. After two minutes, if passage was still locked and Dusk Mackerel was missing, the pilot followed its [existing clue](../js/habits.js), rowing far out and lowering the starter line all the way until it caught one or qualified for passage.

| Boats eligible for Reed Marsh by minute four | Usual pattern | With the clue |
| --- | ---: | ---: |
| Start with the boat stationary, 100 runs | 66 | 89 |
| Start with a rowing pattern, 100 runs | 78 | 89 |
| Total, 200 runs per strategy | 144 | 178 |

This tests whether a specific action helps with the current fishing rules. It cannot tell us whether people notice the clue, follow it, enjoy it, or return. The two patterns reuse seeds and the windows are consecutive parts of a continuous trip. These are scripted scenarios, not independent player sessions.

<details>
<summary>Simulation details</summary>

Use fresh Normal saves, seeds 1–100 for each pattern, a 390 × 800 viewport, the bare hook and starting gear. Start on the water after the opening. Step at 30 frames per second for 240 seconds. Cycle target depths of 2, 5, 8 and 10 m, capped by reach. Either stay at the starting point or take four casts at the middle, two at 25% and two at 80% of the way out, then repeat. Use the bite and reeling logic from the test pilot in `fishStop`. Let catch reveals play, close each card after two seconds, release everything, ignore bottles and spend nothing. Check `canPass(1)` and `seen()` at 120 and 240 seconds. In the second strategy, use 85% of the way out and 10 m for the conditional casts. Headless runs omit rendering, reading time beyond the fixed pauses and player mistakes outside the pilot's behaviour.

</details>

## First stage — progress toward the next water

After the first catch, the title shows the next destination and sketch progress, such as *Reed Marsh · 4/5 sketches*. The fare appears in Waters. When the boat can travel, the title says *Ready to set off*. Once all waters are open, the title leaves this space clear.

Waters keeps compact counts. Fishing techniques live under **Sketches → Water progress** and the optional crossing checklist is under **Sketches → Finds**.

Ordinary repeat catches show how close the next study is. First catches, completed studies and helpful museum requests keep their own moment. No extra tap.

## Possible second stage — a home on the shore

[Try the isometric prototype](lantern-cove.html) or see [four stages of the village](village.md#four-isometric-drafts-of-the-same-shore).

Keep the side view while fishing. A few trips mend the steps and light the cottage window. Come ashore to an isometric village. Pan from the lily pond to the lighthouse, zoom in on the garden or tap **Fit** to see the whole island. Put a bench by the garden, go fishing and come home to find the baker sitting there.

Let any landed fish help with the current project, including a repeat the player releases. Keep the work automatic so a short visit can end with the last catch. Nothing wilts, no bills come due, and there is no need to check in every day. The first shared milestone is supper on the pier. Later, each pair of neighbours has an idea for something to build together.

## Earlier alternative — The Museum Window

The opening already shows a round window glowing across the harbour. Imagine the museum writing after the first repeat catch.

> We kept both drawings. Look closely at the window next time you row home.

The player is making a stained-glass panorama for the Night Museum. Every fish landed adds a piece, including repeats, released fish and catches after the last study. The player can fish anywhere. A cheap common fish counts as much as a legend. No need to own a tank, spend coins or sign in on a particular day.

For the first prototype, draw just one scene. The first catch lights the boat's lantern. By catch five its reflection reaches the water. By twelve a shoal appears beneath the boat, and the window glows on the returning title screen. Each catch fills a visible piece between those milestones. Make the finished scene available as a [postcard](postcards.md). Show a small preview in the museum and use the same quiet line on the catch card, never a second progress panel.

If people want to see the next picture, let them choose its subject, perhaps a reed bed full of fireflies or a whale passing under the boat. Over time the windows form one continuous night at sea. Keep the first scene short and tune later ones from real play. Avoid making the fastest shallow catch the best way to earn power by keeping the reward visual. For existing saves, the saved lifetime catch count can credit the first scene immediately. Do not ask returning players to start over.

The risk is that a picture filled by totals alone feels like busywork. Watch whether people return to look at it, remember a detail or want to choose the next subject. If they only remember the number, keep the simpler study feedback and invest in the places and fish they already care about.

## What the research supports

- [Ryan, Rigby and Przybylski's four studies](https://www.rochester.edu/warner/lida/wp-content/uploads/2022/11/02bfe513dd59366750000000.pdf) connect feeling capable and having choices with enjoyment in games. Give players a useful lead and the freedom to ignore it.
- [Harkin and colleagues' meta-analysis of 138 randomized studies](https://pubmed.ncbi.nlm.nih.gov/26479070/) found that monitoring progress improved goal attainment on average. This is general motivation research. It supports trying visible progress but gives no estimate of game retention.
- [Experiments with one or two goals in games](https://www.sciencedirect.com/science/article/pii/S1071581917301015) found that a backup goal could improve perceived performance even when performance did not improve. Some players stopped earlier after reaching it. Leaving satisfied is a good outcome for a game played while waiting.
- [A survey of 178 players about engagement rewards](https://research-portal.uu.nl/en/publications/daily-quests-or-daily-pests-the-benefits-and-pitfalls-of-engageme/) found both motivation and feelings of obligation or fear of missing out. Avoid streak resets and expiring goals here.
- [Animal Crossing's Nook Miles](https://play.nintendo.com/news-tips/tips-tricks/animal-crossing-new-horizons-discover-tips/) give ordinary actions like catching fish a second purpose. [Usagi Shima](https://usagishima.net/presskit/) lets players see their choices in a changing island and the visitors it attracts. These are useful design examples. Neither establishes what will work for this audience.

## How to decide

Compare the current game with the return hint and repeat-catch feedback first. Give players a phone for two minutes, interrupt them naturally, then bring them back after a gap. Include a save one species short of Reed Marsh, a player who prefers releasing fish and a late save with studies already finished.

Ask *What changed because you played?*, *What would you like to do next?* and *Did it feel easy to stop?* Observe whether players can act on their answer without searching menus. If they know what to do but still find a trip full of repeats disappointing, test a single cottage project against the simpler version.

For a longer trial, let players return voluntarily over a week without reminders. Look for more people recalling a specific gain after a short trip and coming back of their own accord, with calmness and ease of stopping preserved. Longer sessions alone would tell us little about success while waiting.

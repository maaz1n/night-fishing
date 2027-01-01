# Fish in open water

`js/roam.js` moves the fish that nobody has on the line, in the waters you fish. The aquarium has its own, `js/swim.js`, as a tank has walls and keeps the same fish. The two share how fast each kind turns and how far it leans.

- `dir` is the way a fish means to go. It slows down, comes round and sets off again, and `turn.js` draws the turn as in the aquarium. Crabs, jellyfish and octopuses face us and never turn. A fish on the line goes where that takes it.
- A fish that leaves the hook swims back to its own depth, no more steeply than it can swim, and leans into the climb or dive.
- It turns a little before the end of the water it lives in, or before the sea bed.
- On Ember Reef the current carries fish along and lets go of them near the end of their water. There they face the stream and work their way back up for a while before it has them again.

## Room between them

Each water is `ROOM` times wider than one that would look full, with the same fish spread out over all of it. Fish are only kept around the boat, so `span` and `popN` in `scene.js` both go by `ROOM`: a wider water alone would be just as crowded to look at. Water that never had more than a few keeps them. Fish notice the hook from a little further off to make up for it, so they bite as soon as they would in a full one.

## Each in its own way

`mood` has them swim for a while, rest and swim on, and now and then dart. `MOVES` has the rest, by the `move` in the aquarium's `STYLES`:

- Fish, eels, rays, turtles and sea ponies glide. Rays rise and fall as they go, eels weave, and turtles go by strokes.
- Jellyfish pulse upward and then sink.
- Squid and nautilus go in bursts, backwards, and turn to come to the hook. An octopus goes in bursts too.
- Crabs, gobies and flounders live on the sand, with short trips and long stops, and lie the way it slopes. A goby or flounder can come up for a hook.

They steer around each other, mostly up or down. Legends, moonlit fish and those on their way out never stop.

## What they notice

- **The lamp.** Each fish has `bold`, from 0 to 1. Once the hook has hung still for a second, the bold come and hang about at the edge of the light until they have seen enough. The shy keep out of it.
- **The hook.** A fish has a look before it comes (`notice` and `stalk`). Common and bold ones come straight in. Rarer and shyer ones stop short of it for a moment, and some go right past first. If the hook is moved while one is on its way, it follows for 2.4 to 5 m up or down, the bold and common for longest, and then turns back for its own depth. Only the One That Got Away follows it anywhere.
- **A fight.** When a fish is hooked, makes a move or gets away, those nearby start away from it, and soon settle. It does not make them any harder to catch. This and the darts are left out with reduced motion.
- **A legend.** Everyone makes way for it, so a gap among the small fish can show it is near.

## Schools

The kinds in `schooling` come three to six together: Silver Sprat, Reed Minnow, Window Sprat, Lantern Smelt and Glass Herring.

- One leads, and the others keep a place near it. A turn runs through the school. If the leader is hooked or bolts, another takes over.
- One that has strayed, or came alone to the hook, swims to a school of its kind if there is one with room.
- Bites work as before: the hook takes one fish, and the rest swim on.
- `heedless` keeps the kinds that bite in the same proportions as if there were no schools. In a water with few fish a school takes up the room of one, so it does not push out other kinds. Where there are many, as in Aurora Sound, everyone in it counts and fewer schools come. `crowd` in `scene.js` does the counting. Changes here can change how soon fish bite and which ones, so compare both before and after.

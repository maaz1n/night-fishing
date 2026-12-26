# Fish in open water

`js/roam.js` moves the fish that nobody has on the line, in the waters you fish. The aquarium has its own, `js/swim.js`, as a tank has walls and keeps the same fish. The two share how fast each kind turns and how far it leans.

- `dir` is the way a fish means to go. It slows down, comes round and sets off again, and `turn.js` draws the turn as in the aquarium. Crabs, jellyfish and octopuses face us and never turn. A fish on the line goes where that takes it.
- A fish that leaves the hook swims back to its own depth, no more steeply than it can swim, and leans into the climb or dive.
- It turns a little before the end of the water it lives in, or before the sea bed.
- On Ember Reef the current carries fish along and lets go of them near the end of their water. There they face the stream and work their way back up for a while before it has them again.

## Schools

The kinds in `schooling` come three to six together: Silver Sprat, Reed Minnow, Window Sprat, Lantern Smelt and Glass Herring.

- One leads, and the others keep a place near it. A turn runs through the school. If the leader is hooked or bolts, another takes over.
- One that has strayed, or came alone to the hook, swims to a school of its kind if there is one with room.
- Bites work as before: the hook takes one fish, and the rest swim on.
- In a water with few fish a school takes up the room of one, so it does not push out other kinds. Where there are many, as in Aurora Sound, everyone in it counts and fewer schools come. `crowd` in `scene.js` does the counting. Changes here can change how soon fish bite and which ones, so compare both before and after.

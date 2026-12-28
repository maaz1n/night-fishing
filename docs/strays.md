# Strays

Two kinds that belong to no water and need no lure. Nobody has to be lucky to catch them, only to notice something and do the right thing. Nothing in the story, the waters or the museum needs them.

They are `STRAYS` in `js/data.js`, kept out of `FISH` and `HIDDEN`, so the sketchbook's 64, the eight hidden kinds and their rewards, finished waters and the museum's sets are all unchanged. `BY` has them, so the catch card, marks, aquarium and backups treat them like any other kind. They have no `w` there. One in the water is given the `w` of the water it is met in, for its pay and its postcard.

| Stray | Length | Depth | Pay, against a rare fish |
| --- | --- | --- | --- |
| The Traveller | 45 to 80 cm | 6 to 24 m | Half as much again |
| The Follower | 170 to 260 cm | 10 to 30 m | Three times |

They have the Studied and Trophy marks and the clean catch. They never come moonlit, and there is only one of each, so they always look the same. At the museum they have 16 appeal, as hidden kinds do.

## The Traveller

A round young fish in a straw hat, carrying a paper lantern. From far off only the lantern shows.

- It is in one water at a time, out of those the player can reach, and stays for four hours. It starts once Reed Marsh is open. `road` in the save has the water, and from when and until when it is there.
- In that water it goes by after about 40 seconds, with a message that does not say how deep. It stays for 80 seconds, and comes again a minute or two after that.
- A hook hung still within about 5 m of it is enough. It comes ahead of the other fish.
- Once caught it is on its way for a quarter of an hour, and then it is somewhere else. It goes first to waters it has not written from.
- It writes a card from each water it is caught in (`post` in the save). They are on its page in the sketchbook, with one more after all eight.
- Visitors to the museum, in fullscreen, say which water it is in.

## The Follower

Sometimes a dark shape with one bright eye comes up behind the fish being reeled in.

- Keep reeling and it drops back, and gives up after nine seconds or near the surface. Stop, and it comes into the light, opens its mouth and swallows the fish, hook and all. Then it is the one on the line.
- The first fish is really gone. It is not counted or paid for.
- Short taps do not bring it on, and nor does letting go for a move that wants a loose line. It takes nearly half a second without reeling before it takes an interest, and about a second more to bite.
- While it follows, the fish pulls back, so it comes in more slowly, and it cannot shake the hook loose.
- It only comes for an ordinary fish that is already in the sketchbook, small enough to swallow and hooked at 10 m or deeper. It leaves a first trophy, hidden kinds, legends, moonlit fish and finds alone. It never comes in a player's first 12 catches.
- `prowl` in the save counts down such fish until it comes: 7 at first, then 4 to 7 until it has been caught, and 12 to 22 after that.
- If it gets away it does not come back for another go.
- It is not on the brass sounder until it is on the line.
- With reduced motion it glides in instead of lunging.

With a simulated player who takes a quarter of a second to react, on every level and with early and late gear, it never ate a fish that was being reeled in properly, and always ate one that was left to hang.

## In the sketchbook

**Strays** is a book of its own at the top of Sketches, once a second water is open. Each has an empty place with an outline and one line, which says nothing about where or how. The rest is for the player, and people at the museum, to work out.

Who they are and where the Traveller is are in `js/strays.js`, what they do on the water is in `js/prowl.js`, and how they look is in `js/stray-art.js`.

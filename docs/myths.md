# Myths

Four kinds that belong to no water and need no lure. Seeing one is rare. Catching it then takes no luck, only noticing something and doing the right thing, or keeping at it. Nothing in the story, the waters or the museum needs them.

They are `MYTHS` in `js/data.js`, kept out of `FISH` and `HIDDEN`, so the sketchbook's 64, the eight hidden kinds and their rewards, finished waters and the museum's sets are all unchanged. `BY` has them, so the catch card, marks, aquarium and backups treat them like any other kind. They have no `w` there. One in the water is given the `w` of the water it is met in, for its pay and its postcard.

| Myth | Length | Depth | Pay, against a rare fish |
| --- | --- | --- | --- |
| The Traveller | 45 to 80 cm | 6 to 24 m | Half as much again |
| The Follower | 170 to 260 cm | 10 to 30 m | Three times |
| The Nothing | 25 to 45 cm | 3 to 26 m | Twice |
| The One That Got Away | 160 to 240 cm | 8 m or deeper | Two and a half times |

They have the Studied and Trophy marks and the clean catch. They never come moonlit, and there is only one of each, so they always look the same. At the museum they have 16 appeal, as hidden kinds do.

## Whose turn it is

All four share one clock, `turn` in the save, which counts catches.

- The first can come after 45 catches. After one has been met there is none for 35 to 50 more, whether or not it was caught.
- Then it is the turn of one of them, and only that one can come. Everyone has a turn before anyone has another, and the One That Got Away has two in each round until it has been landed.
- One that is not met within 25 catches lets another have a turn, and has its own later in the round. After the Traveller or the Nothing, which are each in one water, that is one that can come anywhere.
- Where the Traveller and the Nothing are is only given away while it is their turn: by visitors to the museum, and by the eye in the list of waters.
- The Traveller has been met once it is in the picture, the Follower once it comes up, and the Nothing once its eye opens. The One That Got Away has to have been on the line, so it comes back if the line was only brought up.

In a simulation in the real game, players who take a third of a second or more to react and misread three moves in ten, but who know what each myth wants, met one 1.7 to 2 times an hour, the first after 29 to 52 minutes. Myths were 1% of what they caught. In 6.5 hours all ten of them had landed at least three, and four had landed all four, after 4.6 to 5.3 hours.

## The Traveller

A round young fish in a straw hat, carrying a paper lantern. From far off only the lantern shows.

- It is in one water at a time, out of those the player can reach, and stays for four hours. It starts once Reed Marsh is open. `road` in the save has the water, and from when and until when it is there.
- When it is its turn it goes by in that water after about 40 seconds, with a message that does not say how deep. It stays for 80 seconds, and comes again a minute or two after that if it was not seen.
- A hook hung still within about 5 m of it is enough. It comes ahead of the other fish.
- Once caught it is on its way for a quarter of an hour, and then it is somewhere else. It goes first to waters it has not written from.
- It writes a card from each water it is caught in (`post` in the save). They are on its page in the sketchbook, with one more after all eight.
- Visitors to the museum, in fullscreen, say which water it is in while it is its turn.

## The Follower

Sometimes a dark shape with one bright eye comes up behind the fish being reeled in.

- Keep reeling and it drops back, and gives up after nine seconds or near the surface. Stop, and it comes into the light, opens its mouth and swallows the fish, hook and all. Then it is the one on the line.
- The first fish is really gone. It is not counted or paid for.
- Short taps do not bring it on, and nor does letting go for a move that wants a loose line. It takes nearly half a second without reeling before it takes an interest, and about a second more to bite.
- While it follows, the fish pulls back, so it comes in more slowly, and it cannot shake the hook loose.
- It only comes for an ordinary fish that is already in the sketchbook, small enough to swallow and hooked at 10 m or deeper. It leaves a first trophy, hidden kinds, legends, moonlit fish and finds alone.
- When it is its turn it comes to the first such fish.
- If it gets away it does not come back for another go.
- It is not on the brass sounder until it is on the line.
- With reduced motion it glides in instead of lunging.

With a simulated player who takes a quarter of a second to react, on every level and with early and late gear, it never ate a fish that was being reeled in properly, and always ate one that was left to hang.

## The Nothing

A plain round fish that looks like whatever is behind it. Only a faint edge shows, and an eye now and then.

- It is in one water at a time and stays for four hours, as the Traveller does. `nook` in the save has the water. It keeps to the six waters with something to look like, so it is never in The Long Deep or Aurora Sound. It starts once a second water is open.
- While it is its turn, an eye blinks in the picture of its water in the list of waters.
- When it is its turn, and the line has been down and still for about 8 seconds, it is there, near the hook and to one side. No message says so.
- Hang the hook level with it, within 1.4 m, and leave it still. The eye opens and watches. After three seconds it comes out and bites. Nothing else takes the hook while it watches.
- Move the hook and it goes back to hiding. After three such frights it goes somewhere else. Otherwise it stays while other fish are brought in.
- On the hook it tries on what it wore in other waters, all wrong for this one, and then gives up and shows its own colours.
- Each water it is caught in adds a disguise to its page (`worn` in the save), with one more line after all six. Then it is on its way for a quarter of an hour, and goes first to waters where it has not been caught.
- It is not on the brass sounder until it is on the line.
- With reduced motion it does not try on the wrong disguises.

It copies the picture behind it about once a second, a few pixels out of line, so it is always a little late when it moves. `js/hiding.js` does this for the water and the tanks. `nooks` there finds the busiest parts of the picture, because on plain water there is nothing to look like.

### In a tank

- It rests where there is most to look like, and is a moment late when it swims.
- New scenery or a new ornament takes it four seconds to notice. Until then it wears the old one.
- Now and then it looks like the fish beside it for five seconds, or nearly.
- It shows its own colours when it is tapped or fed, and for eight seconds when it is picked from the **Fish** list, so that it can be found.
- It gets used to people. After a week it spends up to 45% of its rests as itself.

## The One That Got Away

An old, heavy fish with a scarred back and other people's hooks in it. It gets away three times, and keeps your hook each time. The fourth time it can be landed.

| Try | What happens |
| --- | --- |
| First | Only a dark shape shows. One long run, and the line goes. |
| Second | It comes halfway up, its face in the light and your first hook in its lip, and then it leaves. |
| Third | It comes right up to the boat, and leaves. |
| Fourth | All three hooks in its lip are yours. The hardest fight outside the legends, and one that can be won. |

- It comes in any water, to a hook at 8 m or deeper.
- The sign is that every other fish near the hook clears off. Then something glints in the dark. It goes round the line once and bites. There is no trick to it, and moving the hook does not put it off. If the bite is missed it comes round again, and if the line is brought up it comes to the next one.
- The first three times nothing the player does makes the line snap or go slack for good, and no message tells them what they did wrong. The second and third time it is their reeling that brings it up. Only the hook is lost. This is `G.part`, in `js/got-away.js`.
- Pull too hard on one of those and the line slips instead: it runs out a little over half a second. On Easy it does the same with every fish.
- When it runs it turns round where there is room for it, levels out near the bottom and follows it, and keeps going until it is out of the picture.
- While it is about, a legend does not stop to look at the hook, and a lift does not bring anything else.
- After that it is a fight like any other. Each time it gets away from then on (`more` in `one` in the save) it starts more tired and tires sooner, up to four times over.
- On Easy it gets away three times as well, and then it cannot.
- The hooks it has kept are in `one` too (`hooks`), with the water and the time. Its page lists them. So does its place in Myths before it is landed, and the outline there has them in its lip. The feathered fly in its back was there before.
- There is only one, so it does not come in different sizes. It is a little bigger each time it has been landed, and a trophy from about the fifth time.
- Its page has its real length and the length people tell, which grows by a third each time it is landed, until it is longer than the harbour.
- Visitors to the museum talk about it, and what the other fish do, until it is landed.
- In a tank it is slow, and the others make way for it.
- It is not on the brass sounder until it is on the line.

With a simulated player who takes a third of a second to react and misreads three moves in ten, on Normal, it was landed 57 to 83% of the time the first time that was possible, against 68 to 93% for the Traveller and the Follower and 3 to 48% for the legend Grandmother Pike. After getting away four more times it was landed 85 to 100% of the time.

## In the sketchbook

**Myths** is a book of its own at the top of Sketches, once a second water is open. Each has an empty place with a question mark and one line, which says nothing about where or how. The rest is for the player, and people at the museum, to work out.

Once a myth has been met, its outline takes the place of the question mark, whether or not it was hooked. `signs` in the save remembers it until it is caught.

| Myth | Met when |
| --- | --- |
| The Traveller | It is in the picture, even if only its lantern shows. The message that it is going by is not enough. |
| The Follower | It comes up behind a fish on the line |
| The Nothing | Its eye opens to watch the hook |
| The One That Got Away | It first swims into the picture. A save that has lost it a hook has met it. |

Who they are, whose turn it is and where they are is in `js/myths.js`, what they do on the water is in `js/prowl.js` and `js/got-away.js`, how the Nothing hides is in `js/hiding.js`, and how they look is in `js/myth-art.js`.

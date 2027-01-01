import { BY } from "./data.js";
import { pick } from "./util.js";
import { schooling } from "./visitors.js";

/* ---------- What people at the glass say about the fish ---------- */
// A line is said by one person. A pair is an exchange: somebody speaks and somebody else answers.
// When one of the two is a child, the child speaks first.
// {The} and {the} are the kind of fish, {name} is the name it was given.

// Two entries for every kind. They have to be true wherever the fish is and whatever it is doing.
export const ABOUT = {
  sprat: [
    "It looks as if it had friends a minute ago.",
    ["Is it lost?", "It's only waiting to be told where to go."],
  ],
  perch: [
    "That's the sort that follows our boat home.",
    ["Why does it like lamps so much?", "Why do you?"],
  ],
  goby: [
    "I'd been looking at that stone for a while. Then it blinked.",
    ["That's just a pebble.", "Look at the pebbles. Now look for the one with eyes."],
  ],
  bream: [
    "My aunt has a pan that exact colour.",
    ["It's very thin.", "Only when it looks at you."],
  ],
  wrasse: [
    "I'd like a coat in that colour. Both of those colours.",
    ["It was bluer last week.", "It was a clearer night last week."],
  ],
  mack: [
    "That one has somewhere to be.",
    ["Where's it going?", "The other end. Then back again."],
  ],
  flound: [
    "Look at that stitching.",
    ["Both its eyes are on the same side.", "Handy, if you're always lying down."],
  ],
  master: ["Stand up straight. He might look over.", ["Should we bow?", "I already did."]],
  minnow: [
    "You could keep one in a thimble. You shouldn't.",
    ["Is that all of it?", "That's all of it."],
  ],
  carp: [
    "I could watch that all day. I think it could watch me.",
    ["Is it going slowly on purpose?", "It's never seen the need for anything else."],
  ],
  tetra: ["Somebody's left a light on.", ["Is it a fly or a fish?", "It hasn't decided."]],
  bass: [
    "That's my brother's face before breakfast.",
    ["It looks cross.", "You'd be cross. Somebody woke it up."],
  ],
  beel: ["I've had shoelaces like that.", ["Can it undo itself?", "Give it a minute."]],
  whisk: [
    "It has better whiskers than my grandfather.",
    ["Is it a cat?", "Best not mention it to the cat."],
  ],
  tea: [
    "Nobody say anything about its shape.",
    ["Does it pour?", "Not if you ask it like that."],
  ],
  gran: [
    "I feel I should have wiped my feet.",
    ["I think she knows what I did.", "She does. Say sorry."],
  ],
  roach: [
    "It makes me want my scarf.",
    ["Is it made of snow?", "It would have melted by now."],
  ],
  trout: [
    "I can see right through it. I hope it can't do the same to me.",
    ["What did it have for supper?", "Look closely and you'll see."],
  ],
  char: ["It looks warm. I don't believe it.", ["Is it hot?", "Only to look at."]],
  gray: [
    "All right, all right. It's a very nice fin.",
    ["Why is its fin so big?", "So that you'd ask."],
  ],
  ribbon: [
    "I think it just wrote my name.",
    ["What does it say?", "I never could read joined-up writing."],
  ],
  salmon: [
    "There's a bit of sky on that one.",
    ["How far did it swim?", "Further than we walked, and nobody carried it."],
  ],
  sturg: [
    "I'd need good boots for that.",
    ["Are those mountains on its back?", "Small ones. You'd be up and down by lunch."],
  ],
  queen: ["I wish I'd worn my good coat.", ["Is that a real crown?", "I wouldn't ask her."]],
  damsel: [
    "Small, isn't it? Don't tell it that.",
    ["I think it wants us to go away.", "Fair enough. It was here first."],
  ],
  tang: [
    "Don't let it near the tablecloth.",
    ["Would it come off on your hands?", "That's what happened to my best shirt."],
  ],
  parrot: [
    "My uncle chews like that.",
    ["What does it eat?", "The reef. It always has seconds."],
  ],
  jelly: ["You'd never need a night light.", ["Where's its face?", "It manages without."]],
  pony: [
    "It won't be told. I can see that from here.",
    ["Can I ride it?", "You'd have to be a prawn."],
  ],
  button: [
    "Somebody's sewn those eyes on very neatly.",
    ["What's it stuffed with?", "Water. And worry."],
  ],
  lace: [
    "I'm afraid to breathe on it.",
    ["Could you make one like that?", "I could make you a square."],
  ],
  sun: [
    "So this is where it goes.",
    ["Is it morning?", "Not yet. That's only the fish."],
  ],
  hatch: [
    "I dropped a coin that looked just like that.",
    ["There's nothing of it!", "There is from the side."],
  ],
  thread: [
    "It's been going past ever since I got here.",
    ["Where does it end?", "I'll let you know."],
  ],
  ghost: [
    "I'm not saying I believe in them. But look.",
    ["Is it haunted?", "I think it's the one doing the haunting."],
  ],
  velvet: [
    "I waved. It waved back rather a lot.",
    ["Which hand do I shake?", "Start at one end."],
  ],
  lamp: [
    "That's my sort of evening. A light and a bit of patience.",
    ["What's its lamp for?", "Fishing. Same as everybody."],
  ],
  dragon: [
    "Listen. No, listen properly.",
    ["Did you hear a bell?", "That's it, turning round."],
  ],
  star: [
    "I found the Plough. It's upside down.",
    ["Which stars are those?", "Nobody's been there yet."],
  ],
  twin: [
    "I went outside to check. There's still one up there.",
    ["Is that the moon?", "No. But they know each other."],
  ],
  window: [
    "I think there's somebody reading in there.",
    ["Who lives in it?", "Somebody who forgot to draw the curtains."],
  ],
  petal: [
    "I hummed a bit. I think it liked it.",
    ["Does it like singing?", "It likes humming. It was clear about that."],
  ],
  geel: ["I nearly watered that.", ["Is it a plant?", "It would be so pleased you asked."]],
  biscuit: [
    "I should have had my supper first.",
    ["Is it a real biscuit?", "No. Put your milk down."],
  ],
  teacup: [
    "Not a drop spilled. I couldn't do that.",
    ["Where's its saucer?", "It's still saving up."],
  ],
  lily: [
    "I don't think anybody's told it about the flower.",
    ["There's a flower on its back!", "Shh. It knows."],
  ],
  skate: [
    "You could press it in a book.",
    ["Did it fall off a tree?", "I'd like to see the tree."],
  ],
  lampl: [
    "Our street could do with that one.",
    ["What if it takes a night off?", "I don't think it ever has."],
  ],
  tile: [
    "There's a floor like that at the post office.",
    ["Is it the same on the other side?", "Nearly. Don't mention it."],
  ],
  penny: [
    "Heads. I said tails.",
    ["What's on the other side?", "I've been here an hour and I couldn't tell you."],
  ],
  arch: [
    "After you. No, after you.",
    ["What's it waiting for?", "Somebody to go through first."],
  ],
  dust: [
    "I know that look. That's a Monday look.",
    ["Is it cleaning?", "It's only just finished. Don't drop anything."],
  ],
  keyhole: [
    "Has anybody checked the lid?",
    ["How do they keep it in?", "They don't. It's decided to stay."],
  ],
  clock: [
    "It's wrong, but I wouldn't tell it.",
    ["What time does it say?", "The same as last week."],
  ],
  porc: [
    "Keep your elbows in.",
    ["Who mended it?", "Somebody who couldn't bear to throw it out."],
  ],
  bellk: ["I'll whisper, if you don't mind.", ["What's it listening for?", "The ferry."]],
  dace: ["That hat suits it.", ["Why doesn't it melt?", "Nobody's asked it to."]],
  smelt: [
    "I've stood in that queue.",
    ["What's it waiting for?", "It never asked, and now it's too late to."],
  ],
  glass: [
    "There's a fish in there, if you're patient.",
    ["I can't see it.", "That's how you know it's there."],
  ],
  cod: [
    "That's the colour it goes just before they light the lamps.",
    ["What colour is that?", "Nearly dark."],
  ],
  scarf: [
    "I had one like that. I left it on a bench.",
    ["Is it warm?", "It's from up north, so I doubt it."],
  ],
  naut: [
    "I asked it the way here. That's why I'm late.",
    ["Does it always go backwards?", "It likes to see where it's been."],
  ],
  oar: [
    "Let me know when you see the tail.",
    ["Is that one fish or two?", "One. Just not all at once."],
  ],
  ferry: [
    "I feel I should have a ticket.",
    ["Where does it take them?", "Across. Then it goes back for the others."],
  ],
  guppy: [
    "Who left the sunset in there?",
    ["Does it know it's night?", "Let's not be the ones to tell it."],
  ],
  mossback: [
    "I think that one needs weeding.",
    ["Is that moss?", "It sat down one spring and lost track."],
  ],
  mirror: [
    "My hair's a mess. Thank you, fish.",
    ["There's me!", "There's a fish there too. Look past yourself."],
  ],
  thunder: [
    "My hair's standing up. Is yours?",
    ["Is it going to rain?", "Only in there."],
  ],
  lantfish: [
    "It's like a little street with all its lamps lit.",
    ["Where are those lights going?", "Wherever the fish is."],
  ],
  lion: ["Don't pick it.", ["Is that a flower?", "It's got a face, so I'd say not."]],
  koi: ["I set my watch by that one.", ["Who winds it up?", "I've never seen anybody do it."]],
  daybreak: [
    "I'd better be getting home. Oh. It's only the fish.",
    ["Is it breakfast time?", "For that one it is."],
  ],
  midnight: [
    "Seven suns, and it still looks tired.",
    ["When does it sleep?", "I don't think anybody's told it to."],
  ],
  traveller: [
    "It's dressed for rain. In there.",
    ["Where's it going?", "It hasn't said. It'll write."],
  ],
  follower: [
    "I've moved twice. It's still looking at me.",
    ["Is it hungry?", "Keep hold of my hand."],
  ],
  nothing: [
    "I came all this way to see Nothing, and I'd come again.",
    ["This one's empty.", "The sign says Nothing. So it's right."],
  ],
  gotaway: [
    "I was told it was bigger. It's looking at me as if I said that aloud.",
    ["Do the hooks hurt?", "I think they're medals."],
  ],
  starlit: [
    "I've slept under a sky like that.",
    ["It's got stars on it!", "Count them, and we'll stay until you've finished."],
  ],
};

const NATURE = {
  Curious: [
    "{The} is looking right at us.",
    "I think {the} is counting my buttons.",
    ["What does it want?", "It's wondering the same about you."],
    ["It keeps staring.", "So do you."],
  ],
  Dreamy: [
    "{The} has no idea we're here.",
    "{The} has the right idea.",
    ["What's it thinking about?", "Nothing at all. Isn't it lovely?"],
    ["Is it asleep?", "Not quite. Nor am I."],
  ],
  Playful: [
    "{The} wants to race me.",
    "{The} went round twice, just to show off.",
    ["It's showing off.", "Clap, then. It's only polite."],
    ["Does it ever get tired?", "I was going to ask you that."],
  ],
  Shy: [
    "Shh. {The} came out.",
    "Don't point. It'll go back in.",
    ["Can it see us?", "Pretend you're reading the label."],
    ["Doesn't it like people?", "It does. From over there."],
  ],
};
const NAMED = [
  "That one's called {name}.",
  "Good evening, {name}.",
  "I came back to see {name}.",
  "{name} looks well.",
  ["Which one's {name}?", "That one. You can tell by the face."],
  ["Hello, {name}!", "It says hello."],
  ["Who called it {name}?", "Somebody who'd met it."],
];
const FAVOURITE = [
  "If I could only see one, it would be that one.",
  ["Why does everybody look at that one?", "Somebody here loves it. You can tell."],
];
const MOONLIT = [
  "Is it glowing, or is that the moon?",
  "Either my eyes have gone funny or that fish has.",
  ["Why is it shining?", "It stayed out under the moon too long."],
];
const TROPHY = [
  "I didn't know they grew that big.",
  "The biggest one I ever saw was half that.",
  ["Is that a big one?", "It's never missed a supper."],
];
const LEGEND = [
  "{The}. So it's true.",
  "My grandmother used to tell me about {the}. I thought she'd made it up.",
  ["Is that really {the}?", "Yes. I've gone all quiet."],
];
const HIDDEN = [
  "I've never even heard of {the}.",
  "Where did they find that one?",
  "It isn't in any of my books.",
  ["What's that one?", "I was hoping you'd know."],
];
// What people have heard about the myths: where the Traveller was last seen, in {water}, and why
// nobody should dawdle with a fish on the line
const SEEN = [
  "There's a light going about in {water}. Nobody's holding it.",
  "My cousin rows in {water}. She says somebody down there has a hat on.",
  ["Do fish carry lamps?", "One does. It's in {water} at the moment, I heard."],
  ["Where do fish go on holiday?", "{Water}, this week. One was seen with a hat."],
];
// The Nothing was last not seen in {empty}.
const EMPTY = [
  "I had a good look round {empty}. There was Nothing there.",
  "My uncle swears there's more of {empty} than there used to be.",
  ["Did you see anything in {empty}?", "Nothing. It blinked."],
  ["What's the best thing to do if something stares at your hook?", "Hold still. Stare back."],
];
const BEHIND = [
  "Bring them in quickly, my father used to say. He never said why.",
  "I stopped for a rest with one on the line. Only once.",
  ["Why does he keep looking behind him?", "Something had his supper, years ago. Hook and all."],
];
// What people say of the One That Got Away, until it has been landed
const ESCAPED = [
  "When all the others clear off at once, that's when to hold on to your rod.",
  "My brother had it right up to the boat. He tells it every supper.",
  ["How big was it?", "How long have you got?"],
  ["Did your dad ever catch it?", "Three times nearly. He says it was getting tired."],
];
const TOGETHER = [
  "How do they all know when to turn?",
  ["Which one's in charge?", "They've been wondering that too."],
  ["How many are there?", "I keep getting nearly to the end."],
];
const ALONE = [
  "It's got the whole place to itself.",
  ["Is it lonely?", "It's got us."],
];
const SUPPER = [
  "I came at the right time. It's supper.",
  "Now I'm hungry.",
  ["What are they eating?", "It doesn't say. They seem pleased with it."],
  ["Can I have some?", "You didn't like it last time."],
];
// With no fish in view
const NOBODY = [
  "They've all gone round the other side.",
  "I'll wait. I've got nowhere to be.",
  "It's nice water, though.",
  ["Where is everybody?", "Give them a minute. They know we're here."],
  ["It's empty.", "It's resting."],
];
const ANYBODY = [
  "I only came in out of the rain. That was Tuesday.",
  ["Five more minutes?", "That's what you said an hour ago."],
  ["Can we take one home?", "Where would it sleep?"],
  ["Do fish sleep?", "Not while you're tapping on the glass."],
  ["Do they know it's night?", "It's always a bit night in there."],
];
const CHILD = [
  "I'm allowed to stay up.",
  "I can hold my breath as long as a fish. Watch.",
  "I'm going to be one when I'm bigger.",
  "I've picked mine. You can have the others.",
];
const GROWN = [
  "I come here after work. It's quieter than my house.",
  "My feet hurt. I'm not leaving.",
  "I only meant to stay for one.",
  "I tell them about my day. They're very good about it.",
];

const the = (n) => (/^(The |Grandmother)/.test(n) ? n : "The " + n);
const fill = (line, p, water, empty) => {
  const The = p && the(BY[p.id].name),
    words = {
      ...(p && { The, the: The.replace(/^The/, "the"), name: p.name }),
      ...(water && { Water: water, water: water.replace(/^The/, "the") }),
      ...(empty && { empty }),
    };
  return line.replace(/\{(\w+)\}/g, (_, k) => words[k]);
};

/* What somebody at the glass says next, as one line or two. `p` is a fish they can see, if there is
   one, and `near` is everybody in view, as true for a child. `alone` is for the only fish in the
   exhibit, `school` for how many of its kind are in view and `supper` for food in the water. `water` is
   where the Traveller is, if anybody has heard, `empty` is where the Nothing is, and `behind` is for
   people who know of the Follower. `gone` is for the One That Got Away, while it still does.
   `said` remembers what has been said, so nothing comes round again until the rest has. */
export function smallTalk(p, near, said, { alone = false, school = 0, supper = false, water = "", empty = "", behind = false, gone = false } = {}) {
  const topics = [];
  // Several shares make a subject likelier.
  const add = (lines, shares = 1) => {
    for (let k = 0; k < shares; k++) topics.push(lines);
  };
  if (p) {
    const f = BY[p.id];
    add(ABOUT[p.id], 3);
    add(NATURE[p.personality]);
    if (p.name) add(NAMED, 2);
    if (p.fav) add(FAVOURITE);
    if (p.lit) add(MOONLIT, 2);
    if (p.grade === 3) add(TROPHY);
    if (f.r === 3) add(LEGEND);
    if (f.hid || f.myth) add(HIDDEN, 2);
    if (school > 2 && schooling(p.id)) add(TOGETHER, 2);
    if (alone) add(ALONE);
    if (supper) add(SUPPER, 2);
    if (water) add(SEEN, 2);
    if (empty) add(EMPTY);
    if (behind) add(BEHIND);
    if (gone) add(ESCAPED);
    add(ANYBODY);
    if (near.includes(true)) add(CHILD);
    if (near.includes(false)) add(GROWN);
  } else add(NOBODY);

  // An exchange needs somebody to answer.
  const key = (line) => String(line),
    can = topics.map((lines) => lines.filter((l) => typeof l === "string" || near.length > 1)),
    fresh = can.map((lines) => lines.filter((l) => !said.includes(key(l)))).filter((l) => l.length);
  const line = fresh.length
    ? pick(pick(fresh))
    : can.flat().sort((a, b) => said.indexOf(key(a)) - said.indexOf(key(b)))[0];
  if (said.includes(key(line))) said.splice(said.indexOf(key(line)), 1);
  said.push(key(line));

  const people = near.map((child, j) => ({ child, j })),
    suits = (v) => (v.child ? !GROWN.includes(line) : !CHILD.includes(line)),
    first = pick(people.filter(suits));
  if (typeof line === "string") return [{ by: first.j, text: fill(line, p, water, empty) }];
  const second = pick(people.filter((v) => v !== first)),
    [asks, replies] = second.child && !first.child ? [second, first] : [first, second];
  return [
    { by: asks.j, text: fill(line[0], p, water, empty) },
    { by: replies.j, text: fill(line[1], p, water, empty) },
  ];
}
// How long a line stays up, in seconds: long enough to read twice
export const reading = (text) => Math.min(7, 2.6 + text.length * 0.065);

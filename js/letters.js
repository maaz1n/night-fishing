import { BY, WATERS } from "./data.js";
import { S } from "./state.js";
import { TAU, seenIn, reunited } from "./util.js";
import { drawFish } from "./fish.js";

/* ---------- Letters ---------- */
// Bea's bottles, three for each water. The last one is for whoever finds the boat.
const LETTERS = [
  {
    t: "The left side leaks",
    pic: "boat",
    gift: "feather",
    x: `Dear A.,

I still have our little boat at Lantern Cove. The left side leaks, so I've taken your old seat on the right. You always did know where to sit.

I don't know where you live these days, so I'm posting this the way we did as children. A bottle, a cork, a bit of candle wax and a good throw from the pier.

You always found my letters. I hope you haven't lost the knack.

I owe you an apology. It's a long one, so I'm going to send it in pieces.

Your big sister,
Bea`,
  },
  {
    t: "What you saw",
    pic: "reflection",
    x: `Dear A.,

You were nine the night you came home soaked to the ears. You said you'd seen a second moon under the boat.

I said it was the reflection of the one in the sky.

"Then how come it looked at me?" you said.

You drew what you'd seen on the back of a flour bag. It was the best thing you ever drew.

I was eleven. I wanted the older children to like me, so I showed them your drawing. And I laughed first.

Bea`,
  },
  {
    t: "The early boat",
    pic: "fish:master",
    tip: "master",
    x: `Dear A.,

You stopped drawing after I laughed at you.

Eight years later, when you were seventeen, you left home on the early boat. I found the old flour bag on my bed. You hadn't left a note. Just your drawing of the second moon.

I've kept it all these years. Now I'm going to look for your moon.

Remember that great fish, the Harbour Master? You said he comes up to look at the rain.

I sat out in the rain all night. You were right about him.

Bea`,
  },
  {
    t: "Hungry all week",
    pic: "fish:tetra",
    x: `Dear A.,

I've come to Reed Marsh to look for your moon. So far the only things that glow here are the fireflies and one small fish who thinks he's a firefly.

I've started a sketchbook of my own. I draw like someone falling downstairs.

Trouble is, to draw a fish you have to look at it properly. By the time you've got the little face right, you can't very well eat it.

So I let them all go. I've been hungry all week.

Bea`,
  },
  {
    t: "A good listener",
    pic: "fish:gran",
    tip: "gran",
    x: `Dear A.,

The mist settled over Reed Marsh tonight and a pike as long as the boat came up alongside me, like a neighbour at a fence.

I've been practising what I'll say when I see you again. Tonight I tried it out on the pike.

I told her how my little brother trusted me with a drawing and I made everybody laugh at him.

She stayed till I'd finished. I think she'd heard worse.

Bea`,
  },
  {
    t: "The crooked tail",
    pic: "ticket",
    x: `Dear A.,

A reed cutter showed me his ticket to the Night Museum, up the coast. They buy drawings of fish there. Imagine getting paid for what you used to do on the kitchen table.

In the corner of his ticket was a tiny fish with the same crooked tail you used to draw.

"Who drew that?" I asked.

"The keeper," he said. "He does one on every ticket."

Lots of people must draw crooked tails.

I asked if I could keep this one.

Bea`,
  },
  {
    t: "Four letters, burnt",
    pic: "lamp",
    gift: "moonglass",
    x: `Dear A.,

I keep wondering if you drew that little fish on the museum ticket.

I wrote four letters to the Night Museum. I burnt every one before I could post it.

How do you begin? "Dear Keeper, are you by any chance my brother? We haven't spoken in thirty-two years."

So I've gone up to Glass Lake instead. A farmer took the boat up on his hay cart. He asked what was wrong with the sea.

I've tucked the spare lantern glass in with this letter. It makes the light as pale as the moon you drew.

Bea`,
  },
  {
    t: "The wrong sort of night",
    pic: "fish:queen",
    tip: "queen",
    x: `Dear A.,

I've spent weeks looking for your second moon on nights when the real moon is at its brightest.

Last night I saw a shower of shooting stars over Glass Lake. A great white fish with a fin like a crown rose to the surface as if she'd come up to watch.

What if your moon comes up for the falling stars too?

What was the sky like the night you saw it? I know you told me. I was too busy laughing to listen.

Bea`,
  },
  {
    t: "Not creases",
    pic: "bag",
    x: `Dear A.,

Today I got out the flour bag. I've looked at your drawing a hundred times, but never with a sketchbook of my own beside me.

There are little lines across the sky, just above the boat. All these years I thought they were creases in the bag.

They're shooting stars.

You saw the second moon on a night when the stars were falling.

You'd drawn everything I needed to know. I just never looked closely enough.

Bea`,
  },
  {
    t: "Checking something",
    pic: "fish:sun",
    tip: "sun",
    x: `Dear A.,

I'm out at Ember Reef waiting for another night of falling stars. When people ask why, I say I'm checking something.

It's a long story to tell someone who's only come over to borrow a bucket.

Tonight the whole tide was glowing. For a moment I thought I'd found your moon. Then a great orange fish rose through the glow like a sunrise that had lost its way.

I was so pleased to see that fish I forgot to be disappointed.

I think you'd have liked me this year.

Bea`,
  },
  {
    t: "Crossed out",
    pic: "card",
    x: `Dear A.,

A sailor at Ember Reef gave me a postcard from the Night Museum. On the back, the keeper had written a list of fish he'd like people to draw for him.

He'd crossed out the last line so lightly I could still read it.

"A second moon, if there is such a thing."

I know one little boy who used to call it that.

I've read that line so often the ink is going.

Bea`,
  },
  {
    t: "Empty-handed",
    pic: "flag",
    gift: "flag",
    x: `Dear A.,

You're the keeper of the Night Museum, aren't you?

The crooked little fish on the ticket. The second moon on your wish list. It has to be you.

I've finally found my little brother, and here I am, still sitting in a boat.

I can't come empty-handed. I want to bring you a drawing of your moon so you'll know I believed you enough to go looking.

I've tucked our old flag in with this letter. You sewed it the week after you saw your moon. One moon up, one moon down. I told you it was a mistake.

Bea`,
  },
  {
    t: "Good company",
    pic: "waves",
    x: `Dear A.,

I've rowed out to the Long Deep. There's no bottom out here, or I haven't enough string.

Every night I lower the lamp into the water, lay my sketchbook on my knees and wait for the first shooting star.

I used to fill the quiet by practising my apology to you. These days I let the quiet keep me company.

It turns out the apology is quite short.

Bea`,
  },
  {
    t: "It looked at me",
    pic: "twin",
    tip: "twin",
    x: `Dear Ansel,

I saw your second moon tonight.

Stars were falling all over the Long Deep. I'd let out more than fifty metres of line when the water went pale under the boat, as if someone had lit a lamp in a cellar.

Then that great round fish turned and looked straight at me. Exactly as you said.

I reached for my pencil. Forty years since you came home soaked to the ears, and I'd left my pencil on the pier.

I sat there with my sketchbook open and laughed until I cried. I wasn't laughing at you this time.

Bea`,
  },
  {
    t: "The round window",
    pic: "window",
    x: `To whoever finds this one,

If you're fishing from the boat I left at the pier, sit on the right. The left side leaks.

My knees are done with boats. I run the bakery at Lantern Cove now. The round window. The last light in the harbour to go out.

I've tried three times to tell my brother Ansel I saw his second moon. I get to the door of the Night Museum and think, what if he doesn't want to see me?

When the stars fall over the Long Deep, look for that round fish below fifty metres. Would you draw it for Ansel and send it to the museum with my letters?

He'll say he doesn't mind either way. He minds.

Bea`,
  },
];
const NOTES = [
  {
    t: "A personal question",
    pic: "seal",
    x: `To the person in the small boat,

Thank you for the fish sketches you've been sending to the Night Museum. I've hung them by the window, where the light is kind to them.

May I ask you something rather personal? Where did you get your boat?

There's often a little spot of lantern oil on the left edge of your paper. My drawings used to come out like that. The lantern hung on the left and I always sat on the right.

The other seat was usually wet.

A., Night Keeper`,
  },
  {
    t: "Please carry on",
    pic: "seal",
    x: `To the person in the small boat,

Forgive me for asking where you got your boat. It reminded me of the one my sister and I shared.

We fell out over a drawing I made when I was nine. It was a fish so round and pale I called it the second moon.

When I left home at seventeen, I was too proud to write first. Then it had been a year, and then it had been thirty-two.

I still put that fish on every wish list I write for the museum. Then I feel foolish and cross it off.

Please carry on sending your sketches. Your last one was excellent.

A., Night Keeper`,
  },
];
const ENDS = [
  {
    t: "By the window",
    pic: "seal",
    x: `To the person in the small boat,

Your parcel came. I read Bea's letters standing up, still in my coat. Then I sat on the museum floor and read them all again.

Then I unrolled your drawing of the second moon.

That is its face. That is exactly its face.

I've hung it by the window. Here's the label.

Seen by Ansel, aged nine.
Seen by Beatrice, aged fifty-one.
Drawn by a friend.

I'm closing the museum for a few days. I've never done that before. I'm going to Lantern Cove to look for my sister's bakery. She says I'll know it by the round window.

Ansel

P.S. I threw this bottle in from the museum steps. I haven't lost the knack.`,
  },
  {
    t: "From both of us",
    pic: "two",
    x: `To you, from both of us,

Ansel walked into my bakery at five in the morning, hat in hand. After thirty-two years, the first thing my brother said to me was that he'd noticed the light was on.

I was up to my elbows in flour. I said, "I was wrong."

He said, "I know. Is that bread?"

We've found another boat. This one leaks on the right, so Ansel sits on the left. Most evenings we go out together. He draws the fish and I hold the lamp and tell him the tail is crooked.

If you see a second light on Lantern Cove, that's us. Come alongside.

Bea and Ansel`,
  },
];
/* The Last Ferry. These do not drift: each is waiting under Letters as soon as when() is true, in order.
   Someone who rows ahead of the story gets them all once Bea and Ansel have written together.
   from: a for Ansel, b for Bea. go: the water it is about. hint: what brings the next one */
const routeReady = (w) => !!S.sights[w] && seenIn(w) >= WATERS[w].goal;
function routeHint(w) {
  const water = WATERS[w],
    n = water.goal - seenIn(w);
  const sketches = n > 0 ? `Sketch ${n} more ${n === 1 ? "kind" : "kinds"} in ${water.name}.` : "";
  return [sketches, !S.sights[w] && water.task].filter(Boolean).join(" ");
}
const FERRY = [
  {
    t: "The model",
    from: "b",
    pic: "ferry",
    go: 5,
    when: () => reunited(),
    x: `Dear you,

We took the old ferry out of the museum yesterday. Ansel says I ought to say it was a model.

It has eight little windows on each side. When we put it down by the lamp, every one of them lit up.

I used to see those lights when I was small, going across Moonflower Bay after bedtime. Last night I shut the bakery, looked out over the water, and there they went.

I told Ansel. He didn't laugh. He got out a pencil and asked me what time.

The ferry stopped running before I was born.

There's a ticket in with this. It says Moonflower Bay on it, and it hasn't been punched. My knees are done with boats, but yours look all right.

Bea`,
  },
  {
    t: "Count the windows",
    from: "a",
    pic: "windows",
    hint: "after two kinds from Moonflower Bay",
    when: () => seenIn(5) >= 2,
    x: `To our friend in the small boat,

Bea is certain of what she saw. I have learned to take that seriously.

I have been through the museum's papers. The night ferry crossed Moonflower Bay at ten past eleven every evening. It had eight windows a side, evenly spaced. The company was very proud of the spacing.

I have a favour to ask. Under the open flowers, where your line goes bright, would you mind counting the gaps as well as the lights?

A boat's windows stay where they are put. If the gaps change, it is not a boat.

I haven't said this to Bea. She has already ironed something to wear.

Ansel`,
  },
  {
    t: "One too many",
    from: "b",
    pic: "nine",
    go: 6,
    get hint() {
      return routeHint(5);
    },
    when: () => routeReady(5),
    x: `Dear you,

I showed Ansel the row of eight in your sketch, and the little mark off on its own.

"A spot of ink," he said.

So I got him up at eleven and we stood on the pier in our coats. At ten past, there they were. Eight in a row and your spot of ink bringing up the rear.

Then the ninth one stopped. All by itself. It turned round and went back the way it had come, as if it had left the gas on.

Ansel hasn't said a word about spacing since.

On the back of your ticket there's a second stop, in very small print. Harbour Steps. Nobody lives there now. The sea came up one winter and they moved the whole town up the hill.

Mind the chimneys.

Bea`,
  },
  {
    t: "The old steps",
    from: "a",
    pic: "steps",
    hint: "when you reach Sunken City",
    when: () => S.open > 6,
    x: `To our friend in the small boat,

I enclose a drawing of the ferry landing at Harbour Steps, copied from a photograph. You will be floating a good way above it.

The landing bell hung at the bottom of the steps. In fog they rang it so the ferry could find its way in. If the bell is still there I would dearly like to know what lives under it. Something will. Something always does.

You may notice lamps in the windows. There is no one to light them. I have two theories, and Bea has asked me to stop telling them to customers.

Ansel`,
  },
  {
    t: "A complaint",
    from: "b",
    pic: "card",
    hint: "after two kinds from Sunken City",
    when: () => seenIn(6) >= 2,
    x: `Dear you,

Ansel's found a box of old letters to the ferry company. Most of them are about the tea. I've copied one out for you.

"Sirs, last night's crossing was held up for eleven minutes in the middle of the Sound. The captain put out the lamps and stopped the engine. When I asked the reason he said, 'We're letting them by.' I asked, letting whom by? He told me to look over the side.

"I did look over the side. I should like it noted that I was late for my sister's.

"I should also like to know if it happens every night, as I am thinking of coming again."

I read that last bit to Ansel twice.

Bea`,
  },
  {
    t: "The timetable",
    from: "a",
    pic: "clock",
    go: 7,
    get hint() {
      return routeHint(6);
    },
    when: () => routeReady(6),
    x: `To our friend in the small boat,

I have propped your drawing of the lights under the landing bell against my teapot. I keep looking at it and letting the tea go cold.

They waited under that bell. So did the ferry, two minutes every night. I looked it up.

Here is the odd thing. The winter the bell broke, the ferry still found its way through the fog. In the margin of the timetable the captain wrote, in quite a good hand, "Usual guide."

I have here a list of everybody the company ever paid. No guide.

Bea says I ought to look at the front of the procession.

There is one more stop on the ticket, under the northern lights. Aurora Sound. It is a long row. Take a scarf.

Ansel`,
  },
  {
    t: "No passengers",
    from: "b",
    pic: "two",
    hint: "when you reach Aurora Sound",
    when: () => S.open > 7,
    x: `Dear you,

Surprise. If you look to your right, that's us.

I know what I said about my knees. Ansel put a cushion in.

We've been out here three nights now. We can see the lights coming down the Sound from miles away. We take it in turns to lean over and look for the one in front. So far we've seen my scarf.

There's a green ribbon under the water. It goes up and down like a bit of loose knitting. I think we lose them somewhere along there.

Will you follow it a little way with your hook? I'd like to know where they go.

Bea`,
  },
  {
    t: "Leave a gap",
    from: "a",
    pic: "lampoff",
    get hint() {
      return routeHint(7);
    },
    when: () => routeReady(7),
    x: `To our friend in the small boat,

"The captain put out the lamps and stopped the engine."

It was in the complaint all along. I read it aloud myself, in a funny voice.

In your drawing they come right up to the edge of your light. Then they scatter. Bea took one look and said, "We're parked in the road."

Suppose they steer by the light of the one in front. How would they find it with both our lamps burning?

So we should like to try it as the captain did. When you are ready, bring in your line and dim your lantern. We will put ours out when we see yours go.

You needn't draw anything. I am told it can be nice just to look.

Ansel`,
  },
  {
    t: "The return ticket",
    from: "b",
    pic: "crossing",
    gift: "pane",
    hint: "after the lamps go down",
    when: () => !!S.cross,
    x: `Dear you,

I've two drawings of the same night here on the bakery wall.

I drew one and Ansel drew the other. Mine's all fish. It's got the big one in front, taking its time, and every little window behind it, and the one who went back. The tails are straight, before you ask.

Ansel's hasn't a single fish in it. It's three people in two boats, all leaning over the same side. He's got your hat just right.

I asked him where the fish were. He said, "I'll remember the fish."

When I was small I thought there must be somebody in there. All those windows lit up. I used to wave.

I expect they thought it was very good manners.

We've had a lantern made for you, with a ferry window in it. The ticket still works, too. Ansel punched it himself, both sides. That means return.

Bea`,
  },
];
const ferryN = () => {
  const i = FERRY.findIndex((l) => !l.when());
  return i < 0 ? FERRY.length : i;
};
const ITEM = (id) => ({ L: LETTERS, M: NOTES, E: ENDS, F: FERRY })[id[0]][+id.slice(1)],
  NOTE_AT = [6, 11];
// everything found so far, in reading order
function found() {
  const o = [];
  for (let i = 0; i < S.letters; i++) {
    o.push("L" + i);
    NOTE_AT.forEach((n, k) => {
      if (n === i + 1 && S.mus > k) o.push("M" + k);
    });
  }
  for (let k = 0; k < 2; k++) if (S.sent >= k + 2) o.push("E" + k);
  for (let k = 0; k < ferryN(); k++) o.push("F" + k);
  return o;
}
const unread = () => found().filter((id) => !S.lr.includes(id)).length;
const canSend = () =>
  !S.sent && S.letters >= LETTERS.length && S.mus >= NOTE_AT.length && !!S.sp.twin;
const nextLetter = () =>
  S.sent === 1
    ? "E0"
    : S.sent === 2
      ? "E1"
      : S.letters < LETTERS.length && ((S.letters / 3) | 0) < S.open
        ? "L" + S.letters
        : null;
function doodle(cv, k) {
  const r = Math.min(devicePixelRatio || 1, 3),
    w = cv.clientWidth || 300,
    h = cv.clientHeight || 110;
  cv.width = w * r;
  cv.height = h * r;
  const c = cv.getContext("2d");
  c.scale(r, r);
  c.translate(w / 2, h / 2);
  c.strokeStyle = "#3b4a78";
  c.fillStyle = "#3b4a78";
  c.lineWidth = 2.2;
  c.lineCap = c.lineJoin = "round";
  const P = (...a) => {
      c.beginPath();
      a.forEach((p, i) =>
        i ? (p.length > 2 ? c.quadraticCurveTo(...p) : c.lineTo(...p)) : c.moveTo(...p),
      );
      c.stroke();
    },
    O = (x, y, q, f) => {
      c.beginPath();
      c.arc(x, y, q, 0, TAU);
      f ? c.fill() : c.stroke();
    },
    wv = (y, a, b) => {
      c.beginPath();
      for (let x = a; x <= b; x += 4)
        x === a
          ? c.moveTo(x, y + Math.sin(x * 0.16) * 2.4)
          : c.lineTo(x, y + Math.sin(x * 0.16) * 2.4);
      c.stroke();
    };
  const bt = (x, y, s, n) => {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    P([-44, -6], [0, 2, 44, -8], [36, 14, 24, 14], [-28, 14], [-40, 12, -44, -6]);
    for (let i = 0; i < n; i++) {
      const px = n > 1 ? -12 + i * 24 : 12;
      O(px, -26, 6);
      P([px - 8, -3], [px - 7, -19, px, -19], [px + 7, -19, px + 8, -3]);
    }
    P([-34, -6], [-34, -38], [-27, -38]);
    c.strokeRect(-31, -36, 8, 11);
    c.restore();
  };
  if (k.startsWith("fish:")) {
    const f = BY[k.slice(5)],
      L = Math.min(170, 96 / ((f.o.h || 0.3) * 2.3 + 0.12));
    c.globalAlpha = 0.9;
    S.sp[f.id] ? drawFish(c, f, L, 0.3, "paper") : drawFish(c, f, L, 0.3, "flat", "#8a9cbb");
  } else if (k === "boat") {
    bt(0, 8, 1.15, 1);
    wv(26, -110, 110);
  } else if (k === "two") {
    bt(0, 8, 1.15, 2);
    wv(26, -110, 110);
    O(84, -30, 11);
  } else if (k === "reflection" || k === "twin") {
    O(0, -28, 15);
    wv(-2, -100, 100);
    O(0, 28, 17);
    O(6, 24, 2.4, 1);
    if (k === "twin") {
      for (let i = 0; i < 5; i++)
        P([-70 + i * 32, -44 + (i % 2) * 9], [-79 + i * 32, -37 + (i % 2) * 9]);
    }
  } else if (k === "ticket" || k === "card") {
    c.save();
    c.rotate(-0.05);
    c.strokeRect(-68, -36, 136, 72);
    if (k === "ticket") {
      c.setLineDash([4, 5]);
      P([36, -36], [36, 36]);
      c.setLineDash([]);
      for (let i = 0; i < 3; i++) P([-54, -18 + i * 14], [-4 - i * 12, -18 + i * 14]);
      c.translate(6, 20);
      P([-10, 0], [0, -9, 14, 0], [0, 9, -10, 0], [-19, -7], [-17, 5], [-10, 0]);
    } else {
      for (let i = 0; i < 4; i++) P([-54, -22 + i * 12], [30 - i * 13, -22 + i * 12]);
      P([-54, 26], [24, 26]);
      c.lineWidth = 1.3;
      P([-58, 29], [-10, 22], [30, 27]);
    }
    c.restore();
  } else if (k === "ferry" || k === "nine" || k === "windows") {
    const n = k === "nine" ? 9 : 8;
    if (k === "ferry") {
      P([-92, 14], [92, 14], [78, 36], [-78, 36], [-92, 14]);
      c.strokeRect(-74, -14, 148, 28);
      c.strokeRect(-20, -30, 40, 16);
      P([24, -14], [24, -44], [38, -44], [38, -14]);
      wv(42, -110, 110);
    } else P([-100, 20], [100, 20]);
    for (let i = 0; i < n; i++) {
      const last = n === 9 && i === 8,
        x =
          k === "ferry" ? -68 + i * 17.8 : n === 9 ? -98 + i * 20 + (last ? 20 : 0) : -86 + i * 22,
        y = k === "ferry" ? -8 : last ? -14 : -8,
        s = k === "ferry" ? 11 : 14;
      c.strokeRect(x, y, s, s + 2);
      P([x + s / 2, y], [x + s / 2, y + s + 2]);
      if (last) P([x - 2, y - 12], [x + 6, y - 22, x + 14, y - 12], [x + 7, y - 13]);
    }
    if (k === "windows")
      for (let i = 0; i < 7; i++) {
        const x = -68 + i * 22;
        P([x, 28], [x + 4, 34], [x + 8, 28]);
      }
  } else if (k === "steps") {
    P(
      [-100, -34],
      [-60, -34],
      [-60, -16],
      [-26, -16],
      [-26, 2],
      [8, 2],
      [8, 20],
      [42, 20],
      [42, 40],
      [100, 40],
    );
    P([62, 40], [62, -30], [92, -30]);
    P([80, -30], [80, -22]);
    P([68, 0], [73, -4, 73, -12], [74, -22, 80, -22], [86, -22, 87, -12], [87, -4, 92, 0], [68, 0]);
    O(80, 4, 3, 1);
    wv(-44, -40, 100);
  } else if (k === "clock") {
    O(-46, 0, 36);
    for (let i = 0; i < 12; i++)
      O(-46 + Math.sin(i * 0.5236) * 29, -Math.cos(i * 0.5236) * 29, 1.6, 1);
    P([-46, 0], [-54, -17]);
    P([-46, 0], [-23, -13]);
    for (let i = 0; i < 4; i++) {
      P([14, -27 + i * 18], [54, -27 + i * 18]);
      P(
        [70, -27 + i * 18],
        [84, -32 + i * 18, 94, -27 + i * 18],
        [84, -21 + i * 18, 70, -27 + i * 18],
        [63, -32 + i * 18],
      );
    }
  } else if (k === "lampoff") {
    c.strokeRect(-15, -16, 30, 38);
    P([-20, 22], [20, 22]);
    P([-18, -16], [-10, -27], [10, -27], [18, -16]);
    P([-9, -27], [0, -46, 9, -27]);
    P([0, 12], [1, 6, -2, 2]);
    P([-2, -4], [6, -9, 0, -14]);
    wv(40, -104, 104);
    for (const x of [-92, -72, -52, 52, 72, 92]) c.strokeRect(x - 5, 22, 9, 10);
  } else if (k === "crossing") {
    bt(-46, -26, 0.62, 1);
    bt(44, -26, 0.62, 2);
    wv(-14, -112, 112);
    P([62, 26], [30, 10, 6, 2], [4, 18, -26, 26], [4, 34, 6, 50], [30, 42, 62, 26]);
    O(47, 23, 1.8, 1);
    P([-26, 26], [-46, 28, -58, 22]);
    for (let i = 0; i < 4; i++) c.strokeRect(-106 + i * 13, 8 + (i % 2) * 3, 7, 8);
    for (let i = 0; i < 4; i++) c.strokeRect(-110 + i * 13, 32 + (i % 2) * 3, 7, 8);
  } else if (k === "lamp") {
    c.strokeRect(-15, -20, 30, 42);
    P([-20, 22], [20, 22]);
    P([-18, -20], [-10, -31], [10, -31], [18, -20]);
    P([-9, -31], [0, -50, 9, -31]);
    P([0, 12], [-9, 2, 0, -11], [9, 2, 0, 12]);
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8 + 0.39;
      P([Math.cos(a) * 40, Math.sin(a) * 34], [Math.cos(a) * 50, Math.sin(a) * 42]);
    }
  } else if (k === "bag") {
    P([-44, -42], [-48, 44], [46, 46], [43, -40], [20, -45, 0, -41], [-22, -37, -44, -42]);
    O(0, 16, 17);
    O(6, 12, 2.4, 1);
    wv(-8, -34, 34);
    for (let i = 0; i < 7; i++)
      P([-30 + i * 10, -32 + (i % 3) * 5], [-36 + i * 10, -26 + (i % 3) * 5]);
  } else if (k === "flag") {
    P([-46, -46], [-46, 48]);
    P(
      [-46, -42],
      [-10, -52, 20, -40],
      [40, -32, 58, -38],
      [54, -10, 58, 14],
      [40, 20, 20, 12],
      [-10, 2, -46, 10],
    );
    O(4, -28, 8);
    O(4, -6, 8);
    c.lineWidth = 1.3;
    P([-30, -17], [36, -15]);
  } else if (k === "waves") {
    for (let i = 0; i < 4; i++) wv(-30 + i * 18, -100 + i * 18, 100 - i * 18);
    P([0, -52], [0, 38]);
    O(0, 43, 4, 1);
  } else if (k === "window") {
    P([-54, 46], [-54, -12], [0, -48], [54, -12], [54, 46]);
    O(0, 6, 21);
    P([-21, 6], [21, 6]);
    P([0, -15], [0, 27]);
    P([30, -29], [30, -44], [40, -44], [40, -22]);
    P([35, -48], [30, -55, 38, -58]);
    P([-54, 46], [54, 46]);
  } else if (k === "seal") {
    O(0, 0, 34);
    O(0, 0, 28);
    wv(3, -24, 24);
    O(0, -11, 7);
    O(0, 16, 7);
  }
}

export { ITEM, NOTE_AT, FERRY, ferryN, routeReady, routeHint, found, unread, canSend, nextLetter, doodle };

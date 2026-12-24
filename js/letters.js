import { BY } from "./data.js";
import { S } from "./state.js";
import { TAU } from "./util.js";
import { drawFish } from "./fish.js";

/* ---------- Letters ---------- */
// Bea's bottles, three for each water. The last one is for whoever finds the boat.
const LETTERS = [
  {
    t: "The left side leaks",
    pic: "boat",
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
const ITEM = (id) => ({ L: LETTERS, M: NOTES, E: ENDS })[id[0]][+id.slice(1)],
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
  return o;
}
const unread = () => found().filter((id) => !S.lr.includes(id)).length;
const canSend = () => !S.sent && S.letters >= LETTERS.length && S.mus >= NOTE_AT.length && !!S.sp.twin;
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

export { ITEM, NOTE_AT, found, unread, canSend, nextLetter, doodle };

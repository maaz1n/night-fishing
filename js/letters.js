import { BY } from "./data.js";
import { S } from "./state.js";
import { TAU } from "./util.js";
import { drawFish } from "./fish.js";

/* ---------- Letters ---------- */
// Bea's letters to her brother, three for each water. pic: small drawing, tip: what the letter teaches about fishing, gift: something for the boat.
const LETTERS = [
  {
    t: "The left side leaks",
    pic: "boat",
    x: `A.,

I still have the boat. She leaks on the left, so I sit on the right, which means your seat is always dry. I don't know why I'm telling you that.

We used to post letters this way, remember? A cork, candle wax and a good throw from the pier. You always found mine. I'm hoping you haven't lost the knack.

I owe you an apology. It's a long one, so I'm going to send it in pieces.

Bea`,
  },
  {
    t: "What you saw",
    pic: "twin",
    x: `A.,

First piece.

You were nine. You came home soaked to the ears and said there was a second moon, down under the boat, and that it had looked at you.

You drew it on the back of a flour bag. It was the best thing you ever drew.

I was eleven, and I wanted the big children to like me. So I showed it to them, and I laughed first.

Bea`,
  },
  {
    t: "The early boat",
    pic: "fish:master",
    tip: "master",
    x: `A.,

You stopped drawing after that. Then you were seventeen, and you took the early boat, and left the flour bag on my bed with nothing written on it.

So I've decided. I'm going to find your moon. If it's real, then I was wrong, and I'll say so to everybody, starting with you.

I began with something easy. You always said the old Harbour Master comes up to look at the rain. I sat out in it all night. You were right about him, too.

Bea`,
  },
  {
    t: "Hungry all week",
    pic: "fish:tetra",
    x: `A.,

I've brought the boat to the marsh. Nothing glows here but the fireflies, and one small fish who thinks he is one.

I've started a sketchbook. I draw like someone falling downstairs. But I see now why you did it. To draw a thing you have to look at it, and once you've looked at it properly you can't very well eat it.

So I let it go. I let them all go. I've been hungry all week.

Bea`,
  },
  {
    t: "A good listener",
    pic: "fish:gran",
    tip: "gran",
    x: `A.,

Met a pike as long as the boat. It was misty, and she came up alongside like a neighbour at a fence.

I told her the whole story. The flour bag, the laughing, all of it. I think she had heard worse.

I've been practising saying it out loud, you see. It's easier on a pike.

Bea`,
  },
  {
    t: "The crooked tail",
    pic: "ticket",
    x: `A.,

A reed cutter tells me there's a museum up the coast that only opens at night, and that it buys drawings of fish. Drawings! He showed me his ticket.

Somebody had drawn a tiny fish in the corner of it, for no reason at all. It had the same crooked tail you always gave them.

Lots of people must draw crooked tails.

I asked if I could keep the ticket.

Bea`,
  },
  {
    t: "Four letters, burnt",
    pic: "lamp",
    gift: "moonglass",
    x: `A.,

I wrote to the museum. I wrote four times, in fact, and burnt all four, because "are you my brother" is a strange thing to ask a building.

So I've gone up to the lake instead. She came by hay cart. The farmer asked what was wrong with the sea.

I'm putting in the spare glass for the lantern. It turns the light the colour of the thing you drew. I've had it for years and never dared to use it. Somebody should.

Bea`,
  },
  {
    t: "The wrong sort of night",
    pic: "fish:queen",
    tip: "queen",
    x: `A.,

I've had it backwards. All this time I've been looking on clear nights, when the moon is bright.

But last night the stars were coming down, and something rose to see them. Not yours. A white one, with a fin like a crown.

What if yours does the same? What was the sky doing, that night?

You told us. I know you told us. I was too busy laughing to listen.

Bea`,
  },
  {
    t: "Not creases",
    pic: "bag",
    x: `A.,

I got out the flour bag. I've looked at it a hundred times, but never as someone who draws.

There are little scratches all along the top. I always took them for creases.

They aren't creases. You drew the sky. You drew it falling.

You had told us everything, and nobody looked.

Bea`,
  },
  {
    t: "Checking something",
    pic: "fish:sun",
    tip: "sun",
    x: `A.,

I am a grown woman with bad knees, living on a reef on account of a flour bag. When people ask what I do, I say I'm checking something.

Tonight the whole tide was glowing, and a great orange fish came up through it like a sunrise that had lost its way. I thought, here it is. It wasn't.

I was so pleased to see it that I forgot to be disappointed. I think you'd have liked me, this year.

Bea`,
  },
  {
    t: "Crossed out",
    pic: "card",
    x: `A.,

A sailor here had a postcard from the museum. On the back, the keeper had made a list of fish he would like to see, if anyone happened to find them. Very polite. No deadline.

At the bottom was one more, crossed out, but so lightly that you could still read it.

"A second moon, if there is such a thing."

I've read it so often the ink is going.

Bea`,
  },
  {
    t: "Empty-handed",
    pic: "flag",
    gift: "flag",
    x: `A.,

I know it's you. I've had the address since spring, and I find I can't come empty-handed.

It isn't enough to be sorry I didn't believe you. Anyone can be sorry. I want to be able to say that I went and looked.

I'm putting in the flag from her mast. You sewed it when you were eight. One moon up, one moon down. I told you it was a mistake.

Bea`,
  },
  {
    t: "Good company",
    pic: "waves",
    x: `A.,

There's no bottom out here, or I haven't enough string. Every night I put the lamp in the water and wait.

I used to think quiet was what you were left with when nobody was talking to you. It isn't. It's good company, once you stop arguing with it.

I've given up rehearsing the apology. It turns out to be quite short.

Bea`,
  },
  {
    t: "It looked at me",
    pic: "twin",
    tip: "twin",
    x: `Ansel,

It's real.

Stars coming down everywhere, my line out past fifty metres, and the water went pale under the boat, as if someone had lit a lamp in a cellar. Then it turned, and it had an eye, and it looked at me. Exactly as you said.

And I had no pencil. Forty years, and I'd left it on the pier.

I sat there with my hands empty and laughed until I cried. I wasn't laughing at you, this time.

Bea`,
  },
  {
    t: "The round window",
    pic: "window",
    x: `To whoever finds this one,

My knees are done with boats. I've left her at the pier with the lantern filled. If you're the one who has her now, sit on the right.

I've taken over the bakery at Lantern Cove. The round window. It's the last light in the harbour to go out.

All my letters are in the water, and the sea can post them or not. But if you are ever out past fifty metres when the stars are falling, and you do happen to have a pencil, would you draw it for my brother?

He's at the night museum. He'll say he doesn't mind either way. He minds.

Bea`,
  },
];
const NOTES = [
  {
    t: "A personal question",
    pic: "seal",
    x: `To the person in the small boat,

Thank you for your sketches. They have been hung by the window, where the light is kind to them.

Forgive a personal question. There is often a little lantern oil on the left of your pages and never any on the right, as though you always sit on the same side of the boat. I knew a boat like that once.

May I ask where you got her?

A., Night Keeper`,
  },
  {
    t: "Please carry on",
    pic: "seal",
    x: `To the person in the small boat,

I shouldn't have asked. Let me at least tell you why I did.

I had a sister. I say had. I expect she is perfectly well. We fell out over a drawing when we were small, and I was proud, and then it had been a year, and then it had been thirty.

There is one fish I ask everyone for. Then I feel foolish, and cross it out.

Please carry on. Your last one was excellent.

A., Night Keeper`,
  },
];
const ENDS = [
  {
    t: "By the window",
    pic: "seal",
    x: `To the person in the small boat,

Your parcel came. I read the letters standing up, in my coat. Then I sat down on the floor of the long room and read them again.

Then I unrolled your drawing.

That is its face. That is exactly its face.

I have hung it where the light is best. The label says: Seen by Ansel, aged nine. Seen by Beatrice, aged fifty-one. Drawn by a friend.

I am closing the museum for a few days, which I have never done before. There is a window I have to see about.

Ansel

I threw this in from the museum steps. I haven't lost the knack.`,
  },
  {
    t: "From both of us",
    pic: "two",
    x: `To you, from both of us,

He came in at five in the morning with his hat in his hands and said he had noticed the light was on.

I was flour to the elbows. I said, "I was wrong." He said, "I know. Is that bread?"

We've found another boat. This one leaks on the right, so he sits on the left. We go out most evenings. He draws, and I hold the lamp and tell him the tail is crooked.

If you see a second light on the cove, that's us. Come alongside.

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
const canSend = () => !S.sent && S.letters >= LETTERS.length && S.mus >= 2 && !!S.sp.twin;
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
  } else if (k === "twin") {
    O(0, -28, 15);
    wv(-2, -100, 100);
    O(0, 28, 17);
    O(6, 24, 2.4, 1);
    for (let i = 0; i < 5; i++)
      P([-70 + i * 32, -44 + (i % 2) * 9], [-79 + i * 32, -37 + (i % 2) * 9]);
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

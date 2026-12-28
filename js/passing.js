import { PPM, WATERS } from "./data.js";
import { S, G } from "./state.js";
import { save } from "./save.js";
import { R, clamp, lerp, pick, reunited, calm } from "./util.js";
import { A } from "./audio.js";
import { W, H, SURF, US, floorAt, span } from "./scene.js";
import { splash } from "./game.js";
import { toast, UI } from "./ui.js";
import { guest } from "./strays.js";

/* ---------- Things that pass by ---------- */
// Now and then something goes past the boat. None of it pays, and none of it can be missed by
// fishing: it waits while it is out of sight. The rules are in docs/night-journal.md.

/* id
   at: the waters it keeps to, and wx: the weather it likes
   deep: under the water, so it can come while the line is down. The number is how deep the sea has
     to be under the boat, and level is how far down the screen it goes by. Everything else is on the surface and waits for the line to come up
   time: how long it takes to go by, in seconds
   rest: when it has settled, in seconds. One that is still in sight gets this far before it waits
   say: said once, as it comes
   name, text: its page in the Night Journal, and hint: what the page says until then
   more: a line added for joining in, and nudge: what stands there until it is */
const PASSING = [
  {
    id: "geese",
    at: [0, 1, 2, 7],
    time: 40,
    rest: 10,
    say: "Geese are coming down",
    name: "Geese, coming down",
    text: "A whole flock, all talking, and then all quiet. They folded up and slept where they sat, and the breeze turned them slowly round.",
    hint: "Still water, somewhere to rest.",
    more: "I kept the oars in. They left when they were ready, and not before.",
    nudge: "They went up again as soon as the oars moved.",
  },
  {
    id: "dolphins",
    at: [0, 3, 5],
    time: 34,
    say: "Something is blowing, close by",
    name: "Dolphins",
    text: "They came out of the dark one after another to look at the lantern. I heard them breathe before I saw them.",
    hint: "Warm water, and company on the way out.",
    more: "I rowed, and they came too. The smallest one jumped twice as often as it needed to.",
    nudge: "They kept looking back at the oars.",
  },
  {
    id: "fisher",
    at: [0, 1, 2, 3, 5, 6],
    time: 42,
    rest: 9.5,
    say: "Another lantern is out tonight",
    name: "The other lantern",
    text: "Somebody rowed by, a little way off. They stopped, and covered their lantern twice.",
    hint: "You are not the only one out here.",
    more: "I covered mine twice back. They answered with three. That was the whole conversation, and it was a good one.",
    nudge: "They waited a while for an answer.",
  },
  {
    id: "turtle",
    at: [3, 5],
    deep: 11,
    level: 0.3,
    time: 32,
    say: "A turtle, and somebody behind her",
    name: "A turtle and her young",
    text: "Nine behind her, each about the size of a coin. The last one kept stopping to look at things. She slowed down until it caught up.",
    hint: "Warm water, not too far out.",
  },
  {
    id: "jellies",
    at: [3, 4, 5],
    wx: "glow",
    deep: 11,
    level: 0.5,
    time: 42,
    say: "The water is lighting up",
    name: "The night the sea lit up",
    text: "I stopped counting at two hundred. They went under the boat for a long time, brightening and dimming, and none of them in any hurry.",
    hint: "Warm or deep water. More often when the tide is glowing.",
  },
  {
    id: "whale",
    at: [4, 7],
    deep: 17,
    level: 0.42,
    time: 30,
    say: "The boat lifts, a little",
    name: "What went under the boat",
    text: "I thought it was the bottom, until it moved. It took a long time to go by. Then it was only water again.",
    hint: "Open sea, a long way down.",
  },
  {
    id: "ship",
    at: [4, 6, 7],
    wx: "mist",
    time: 46,
    say: "There is a ship on the horizon",
    name: "The ship on the horizon",
    text: "Three masts, one green light, and nobody at the wheel. I could see the stars through the sails.",
    hint: "Open water, right out on the horizon. More often in mist.",
  },
];
const PASS = Object.fromEntries(PASSING.map((k) => [k.id, k]));

const FROM = 5, // catches before the first, once fishing itself is familiar
  SEEN = 6, // seconds in view before it goes in the journal
  PATIENCE = 75; // seconds it waits out of sight

/* ----- the Night Journal ----- */
const written = () => PASSING.filter((k) => S.journal[k.id]),
  journalOpen = () => S.caught >= FROM || written().length > 0,
  unreadPages = () => written().filter((k) => !S.journal[k.id].read).length;
function write(k) {
  const e = S.journal[k.id];
  if (e) e.n++;
  else S.journal[k.id] = { n: 1, loc: S.loc, at: Date.now(), more: 0, read: 0 };
  save();
  UI.refresh();
}
// Joining in adds a line to the page
function addLine(p) {
  if (!p.noted || S.journal[p.id].more) return;
  Object.assign(S.journal[p.id], { more: 1, read: 0 });
  p.line = true;
  save();
  UI.refresh();
}

/* ----- which one, and when ----- */
// Bea and Ansel already keep these two waters company. A bottle floats where the other boat would stop
const befriended = () => reunited() && (S.loc === 0 || S.loc === 7);
const fits = (k) =>
  k.at.includes(S.loc) &&
  (!k.deep || floorAt(G.hx) >= k.deep) &&
  !(k.id === "fisher" && (befriended() || G.bottle)) &&
  !(k.id === "geese" && ["rain", "meteors"].includes(G.wx));
function choosePassing() {
  const c = PASSING.filter(fits),
    w = c.map((k) => (S.journal[k.id] ? 1 : 3) * (k.wx && k.wx === G.wx ? 3 : 1));
  let x = Math.random() * w.reduce((a, b) => a + b, 0);
  return c.find((_, i) => (x -= w[i]) <= 0) || null;
}
const ready = (k) => G.mode === "idle" || (!!k.deep && G.mode === "wait");

function startPassing(id) {
  const k = PASS[id],
    dir = Math.random() < 0.5 ? 1 : -1,
    p = { id, t: 0, dir, ox: 0, seen: 0, away: 0, noted: false };
  if (k.deep) {
    // level with the hook if it is down, or else just under the boat
    const room = (H - SURF) / PPM,
      low = floorAt(G.hx) - 4;
    p.d = clamp(G.mode === "wait" ? G.hook + 2.5 : room * k.level, 2.4, Math.max(2.4, low));
  }
  G.pass = p;
  ({ geese: flock, dolphins: pod, fisher: () => (p.dir = -1) })[id]?.(p);
  chime(id);
  UI.say = k.say;
  UI.sayT = 4.5;
  return p;
}
function clearPassing() {
  // one that was cut short comes again before long
  if (G.pass && !G.pass.noted) G.passT = R(50, 90);
  G.pass = G.passNext = null;
  G.wink = 0;
}
function endPassing() {
  const p = G.pass,
    first = p.noted && S.journal[p.id].n === 1;
  G.pass = null;
  G.wink = 0;
  G.passT = p.noted ? R(210, 330) : R(50, 90);
  if (first) toast(`<b>${PASS[p.id].name}</b><br>A new page in your Night Journal.`, 5000);
  else if (p.line) toast(`<b>${PASS[p.id].name}</b><br>A new line in your Night Journal.`, 5000);
}
// Whether it could be seen just now
function inView(p) {
  const sy = SURF - G.cam;
  if (!PASS[p.id].deep) return sy > SURF * 0.5;
  const y = sy + p.d * PPM;
  return y > 30 && y < H - 50;
}
// Whether any of something at the surface is still on the screen, seen or not
const showing = () => SURF - G.cam > -60;

const move = (p, dt) =>
  ({ geese: flockStep, dolphins: podStep, fisher: fisherStep, whale: whaleStep, turtle: turtleStep })[p.id]?.(p, dt);
function passStep(dt) {
  if (S.caught < FROM || G.mode === "title" || G.mode === "cross") return;
  const p = G.pass;
  if (!p) {
    if (UI.open || G.fading || !["idle", "wait"].includes(G.mode)) return;
    if ((G.passT -= dt) > 0 || G.fish.some(guest)) return;
    if (G.passNext && !fits(PASS[G.passNext])) G.passNext = null;
    if (!G.passNext) G.passNext = choosePassing()?.id || null;
    if (!G.passNext || !ready(PASS[G.passNext])) return;
    const id = G.passNext;
    G.passNext = null;
    startPassing(id);
    return;
  }
  if (UI.open) return;
  // Until it has been seen, it waits for the player to look
  if (!p.noted && !inView(p)) {
    if ((p.away += dt) > PATIENCE) return endPassing();
    // but nothing stops in mid-air at the top of the screen: dolphins swim on, and the rest settle
    if (PASS[p.id].deep || !showing()) return;
    if (p.id === "dolphins") move(p, dt);
    else if (p.t < PASS[p.id].rest) {
      p.t += dt;
      move(p, dt);
    }
    return;
  }
  p.t += dt;
  // it keeps near the boat, however far that has rowed
  p.ox *= 1 - Math.min(1, dt * 0.3);
  if (inView(p) && p.t > 3) p.seen += dt;
  if (!p.noted && p.seen >= SEEN) {
    p.noted = true;
    write(PASS[p.id]);
  }
  move(p, dt);
  if (p.t >= PASS[p.id].time) endPassing();
}
// The boat has rowed, so what is in the water goes by. The ship is a long way off
function rowPast(dx) {
  const p = G.pass;
  if (!p || p.id === "dolphins") return;
  p.ox -= dx * (p.id === "ship" ? 0.25 : p.id === "fisher" ? 0.6 : 1);
}
// 0 to 1 through the whole of it
const along = (p) => clamp(p.t / PASS[p.id].time, 0, 1);

/* ----- geese ----- */
const DOWN = 7, // seconds until the last is on the water
  UP = 33; // when the first one leaves
function flock(p) {
  // a place on the water for each, clear of the boat
  const from = G.hx - 158 * US,
    to = G.hx + 34 * US,
    left = Math.max(0, from),
    right = Math.max(1, W - to - 6),
    n = clamp(Math.round((left + right) / (23 * US)), 7, 13),
    nLeft = Math.round((n * left) / (left + right)),
    spot = (i) =>
      i < nLeft ? ((i + 0.5) / nLeft) * from : to + ((i - nLeft + 0.5) / (n - nLeft)) * right;
  p.birds = Array.from({ length: n }, (_, i) => ({
    x: spot(i) + R(-3, 3),
    s: R(0.66, 0.84),
    dir: Math.random() < 0.7 ? p.dir : -p.dir,
    down: 2.2 + ((i * 5) % 11) * 0.42 + R(0, 0.3), // when it touches the water
    up: UP + ((i * 7) % 11) * 0.3,
    p: R(0, 9),
    wet: false,
    gone: false,
  }));
}
function flockStep(p, dt) {
  if (!p.scared && p.t > 3 && p.t < UP && Math.abs(G.vx) > 0.025) {
    p.scared = true;
    p.t = Math.max(p.t, DOWN);
    for (const b of p.birds) b.up = p.t + R(0.05, 1.1);
    honk(4);
  }
  for (const b of p.birds) {
    if (!b.wet && p.t >= b.down) {
      b.wet = true;
      const x = b.x + p.ox;
      splash(x, 1);
      G.parts.push({ x, y: 3, vx: 0, vy: 0, l: 1.4, r: 0, k: "o" });
    }
    if (!b.gone && p.t >= b.up) {
      b.gone = true;
      splash(b.x + p.ox, 1);
      if (Math.random() < 0.4) honk(1);
    }
  }
  if (p.scared && p.t > Math.max(...p.birds.map((b) => b.up)) + 5) p.t = PASS.geese.time;
  else if (!p.scared && p.t >= UP) addLine(p);
}

/* ----- dolphins ----- */
const AIR = 1.05, // seconds in the air
  DIP = 1.5, // and under it
  LONG = 66, // from nose to tail, for a grown one, and how far it goes in each leap or dive
  REACH = 118,
  AHEAD = LONG / 2 / REACH, // how much sooner its nose gets anywhere than its middle does
  // it turns round while all of it is under the water
  TURN = [1 + AHEAD + 0.02, 2 - AHEAD - 0.02];
// Which way it faces: 1 or -1, and between them while it comes round
const facing = (o) =>
  o.from === o.dir || o.q >= TURN[1]
    ? o.dir
    : o.from * Math.cos(clamp((o.q - TURN[0]) / (TURN[1] - TURN[0]), 0, 1) * Math.PI);
function pod(p) {
  p.rowed = 0;
  p.pod = Array.from({ length: 5 }, (_, i) => ({
    // they come in from one side, in a loose line
    x: p.dir > 0 ? -60 - i * 62 : W + 60 + i * 62,
    dir: p.dir,
    from: p.dir, // the way it faced before it last turned
    q: 1 + ((i * 0.37) % 1), // 0 to 1 in the air, 1 to 2 in the water
    s: [1, 0.94, 0.62, 1.04, 0.9][i],
    slot: [-120, 70, -30, 150, 20][i] * US,
  }));
}
function podStep(p, dt) {
  const rowing = Math.abs(G.vx) > 0.03 && G.row,
    leaving = p.t > PASS.dolphins.time - 7,
    water = G.vx * span(); // how fast the sea goes by
  if (rowing && p.t > 3) {
    p.rowed += dt;
    // for as long as somebody keeps rowing, within reason
    if (p.rowed < 14 && p.t > PASS.dolphins.time - 9) p.t = PASS.dolphins.time - 9;
    if (p.rowed > 2.5) addLine(p);
  }
  for (const o of p.pod) {
    const was = o.q,
      gets = (q) => was < q && o.q >= q;
    // under the water it hurries, most of all if it has to come round to follow the boat
    const hurry = !rowing ? 1 : !leaving && o.dir * G.row < 0 ? 2.2 : 1.5;
    o.q += dt / (o.q < 1 ? AIR * (0.75 + o.s * 0.25) : DIP / hurry);
    if (gets(TURN[0])) {
      const off = o.x - G.hx;
      o.from = o.dir;
      if (rowing) o.dir = Math.sign(G.row);
      else if (leaving) o.dir = p.dir;
      else if (Math.abs(off) > 125 * US) o.dir = -Math.sign(off);
    }
    const face = facing(o),
      // the water breaks where its nose is
      nose = o.x + face * (LONG / 2) * o.s * US,
      seen = nose > -30 && nose < W + 30;
    if (seen && gets(2 - AHEAD)) splash(nose, 1);
    else if (seen && gets(1 - AHEAD)) {
      splash(nose, 2);
      G.parts.push({ x: nose, y: 3, vx: 0, vy: 0, l: 1.4, r: 0, k: "o" });
      if (Math.random() < 0.3) A.note(R(1500, 1900), { to: R(2100, 2600), d: 0.14, g: 0.018 });
    }
    if (o.q >= 2) {
      o.q -= 2;
      o.from = o.dir;
    }
    // always nose first through the water, even while the boat goes the other way
    let v = face * Math.max(88, 20 - water * Math.sign(face));
    if (rowing && !leaving) {
      // level with the boat, once it has come round. It makes up what it lost mostly under the water
      const way = Math.sign(G.row),
        fast = 130 + 150 * Math.max(0, -Math.sin(o.q * Math.PI)),
        level = clamp((G.hx + o.slot - o.x) * way * 1.4, 15 - water * way, fast);
      v = lerp(v, way * level, clamp(face * way, 0, 1));
    }
    o.x += v * dt;
  }
}

/* ----- the other fisher ----- */
const STOP = 9, // they have rowed in
  ASK = 10.5, // they signal
  GO = 29; // and they are off again, past the boat and away
// Lanterns covered and uncovered: how dark one is, t seconds into n signals
const winks = (t, n) => {
  const u = t / 0.95;
  return u < 0 || u >= n || u % 1 > 0.55 ? 0 : Math.min(1, Math.sin(((u % 1) / 0.55) * Math.PI) * 2);
};
const fisherX = (p) => {
  const ease = (u) => u * u * (3 - 2 * u),
    stop = W * 0.83,
    t = calm ? clamp(p.t, STOP, GO) : p.t;
  return (
    p.ox +
    (t < STOP
      ? lerp(W + 70, stop, ease(t / STOP))
      : t < GO
        ? stop
        : lerp(stop, -70, ease((t - GO) / (PASS.fisher.time - GO))))
  );
};
const rowingOff = (p) => p.t < STOP - 0.8 || p.t > GO;
const canSignal = () => {
  const p = G.pass;
  return !!p && p.id === "fisher" && G.mode === "idle" && !p.answered && p.t > ASK + 2 && p.t < GO;
};
function signal() {
  if (!canSignal()) return;
  const p = G.pass;
  // time for them to answer, and to sit a moment
  p.t = Math.min(p.t, GO - 7);
  p.answered = p.t;
  UI.say = "";
  UI.sayT = 0.2;
}
function fisherStep(p, dt) {
  const at = (x) => p.t - dt < x && p.t >= x,
    knock = (from, n, f) => {
      for (let i = 0; i < n; i++)
        if (at(from + i * 0.95)) A.note(f, { a: 0.02, d: 0.6, g: 0.05, type: "triangle" });
    };
  knock(ASK, 2, 392);
  p.dark = winks(p.t - ASK, 2);
  G.wink = 0;
  if (p.answered == null) return;
  const t = p.answered;
  G.wink = winks(p.t - t - 0.1, 2);
  p.dark = Math.max(p.dark, winks(p.t - t - 2.6, 3));
  knock(t + 0.1, 2, 294);
  knock(t + 2.6, 3, 392);
  if (at(t + 5.4)) {
    addLine(p);
    UI.say = "Good night, whoever you are";
    UI.sayT = 3.5;
  }
}

/* ----- under the boat ----- */
// How high the whale lifts the boat, in pixels
const heave = () => {
  const p = G.pass;
  return p && p.id === "whale" && !calm ? Math.sin(clamp((along(p) - 0.18) / 0.6, 0, 1) * Math.PI) * 5 : 0;
};
function whaleStep(p, dt) {
  const at = (x) => p.t - dt < x && p.t >= x;
  if (at(9)) A.note(110, { to: 165, a: 0.8, d: 3.4, g: 0.09 });
  if (at(18)) A.note(147, { to: 87, a: 0.6, d: 4.2, g: 0.08 });
  if (Math.random() < dt * 2)
    G.parts.push({
      x: R(0, W),
      y: p.d * PPM + R(-30, 50),
      vx: R(-6, 6),
      vy: R(-34, -16),
      l: R(1, 1.8),
      r: R(1, 2.6),
      k: "b",
    });
}
function turtleStep(p, dt) {
  for (let i = 0; i < 5; i++)
    if (p.t - dt < 5 + i * 4.5 && p.t >= 5 + i * 4.5) tune([i % 5, (i + 2) % 5], 0.035);
}

/* ----- sound ----- */
// A few notes from the water's own scale
function tune(steps, g = 0.045, o = {}) {
  const w = WATERS[S.loc];
  steps.forEach((k, i) =>
    A.note(w.root * 4 * Math.pow(2, w.scale[k] / 12), { t: i * 0.22, a: 0.04, d: 1.5, g, ...o }),
  );
}
function honk(n) {
  for (let i = 0; i < n; i++) {
    const f = pick([415, 466, 523]);
    A.note(f, { t: i * R(0.16, 0.3), to: f * 0.84, a: 0.02, d: 0.16, g: 0.035, type: "triangle" });
  }
}
function chime(id) {
  if (id === "geese") honk(6);
  else if (id === "whale") A.note(73, { to: 98, a: 1, d: 4, g: 0.13 });
  else if (id === "ship") {
    A.note(220, { a: 0.02, d: 4, g: 0.05 });
    A.note(442, { a: 0.02, d: 2.6, g: 0.018 });
    A.note(220, { t: 2.4, a: 0.02, d: 4, g: 0.035 });
  } else if (id === "dolphins") {
    A.note(1500, { to: 2300, d: 0.14, g: 0.03 });
    A.note(1700, { t: 0.2, to: 2500, d: 0.12, g: 0.026 });
  } else tune(id === "jellies" ? [0, 2, 4, 3, 1] : [0, 2, 4]);
}

export {
  PASSING,
  PASS,
  FROM,
  written,
  journalOpen,
  unreadPages,
  startPassing,
  clearPassing,
  passStep,
  rowPast,
  along,
  LONG,
  REACH,
  facing,
  fisherX,
  rowingOff,
  canSignal,
  signal,
  heave,
};

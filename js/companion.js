import { S, G } from "./state.js";
import { clamp, calm, rng } from "./util.js";
import { A, buzz } from "./audio.js";
import { W, SURF, US } from "./scene.js";
import { PASS, along, fisherX } from "./passing.js";
import { UI } from "./ui.js";
import { REST } from "./companion-art.js";

/* ---------- What the companion makes of it all ---------- */
// It watches and it is company. Nothing here changes a fish, a coin or the save. What each one does
// is in docs/companions.md, and how it is drawn is in companion-art.js.

// Its own dice, so having one along does not change which fish come
const dice = rng(7919),
  R = (a, b) => a + dice() * (b - a);

/* How each one takes things, as changes to its pose at rest.
   pat, catch, lost: being patted, a fish landed, a fish gone
   keen: a bite, or a fish on the line. pass: something going by, or a bottle
   rain, stars, under: the weather, and lights in the water. row: under way
   fuss, nap: what it gets up to when nothing is happening
   hello: when it is looked at in Gear */
const MOODS = {
  cat: {
    pat: { look: -0.8, lift: 0.5, eye: 0, puff: 1, wag: 0.25 },
    catch: { low: 0.55, eye: 1.4, wag: 1 },
    lost: { dir: -1, look: -0.6, tip: -0.7, eye: 0.45, ears: 0.35 },
    keen: { low: 0.35, eye: 1.3, wag: 0.5 },
    pass: { lift: 0.7, eye: 1.35 },
    rain: { low: 0.6, ears: 1, eye: 0.5, tip: 0.4 },
    stars: { look: 0.5, tip: -1, lift: 0.4, eye: 1.3 },
    under: { look: 0.8, tip: 1, eye: 1.3 },
    row: { look: 0.5, tip: -0.3, ears: 0.3 },
    fuss: { act: 1, tip: 0.6, eye: 0 },
    nap: { low: 1, eye: 0 },
    hello: { lift: 1, eye: 1.2, wag: 0.8 },
  },
  duck: {
    pat: { puff: 1, eye: 0, look: -0.6, tip: 0.3 },
    catch: { wag: 1, lift: 1, eye: 1.2 },
    lost: { ears: 1, look: 0.5, tip: 0.3 },
    keen: { tip: 0.7, eye: 1.2 },
    pass: { lift: 0.6, eye: 1.2 },
    rain: { lift: 1, tip: -0.6, puff: 0.7, eye: 0.6 },
    stars: { ears: -0.8, tip: -0.8, lift: 0.4 },
    under: { ears: 0.4, tip: 0.7 },
    row: { lift: 0.35, look: 0.8 },
    fuss: { act: 1, eye: 0.6 },
    nap: { low: 1, eye: 0 },
    hello: { wag: 1, lift: 1 },
  },
  owl: {
    pat: { eye: 0, tip: -0.5, puff: 0.6, look: -0.5 },
    catch: { eye: 1.5, lift: 1 },
    lost: { eye: 0, tip: 0.8, low: 0.3 },
    keen: { eye: 1.3, tip: 0.7 },
    pass: { eye: 1.3, lift: 0.4 },
    rain: { puff: 1, low: 0.5, eye: 0.5, ears: 1 },
    stars: { tip: -1, look: 0.4, lift: 0.5, eye: 1.3 },
    under: { tip: 1, look: 0.6, eye: 1.2 },
    row: { look: 0.5, ears: 0.6, eye: 0.7 },
    fuss: { act: 1 },
    nap: { low: 1, eye: 0, puff: 0.3 },
    hello: { eye: 1.5, lift: 1, look: -0.6 },
  },
  otter: {
    pat: { wag: 1, eye: 0, look: -0.7, lift: 0.25 },
    catch: { lift: 1, eye: 1.3 },
    lost: { look: 1, tip: 0.75, ears: 0.6 },
    keen: { lift: 0.35, look: 0.8, tip: 0.8, eye: 1.2 },
    pass: { lift: 0.9, eye: 1.2 },
    rain: { roll: 1, wag: 1, eye: 0 },
    stars: { lift: 0.7, tip: -1, look: 0.4, eye: 1.2 },
    under: { look: 0.7, tip: 0.6, eye: 1.3 },
    row: { look: 1, tip: -0.4, ears: 1, eye: 0.7 },
    fuss: { act: 1, tip: 0.5 },
    nap: { low: 1, eye: 0 },
    hello: { lift: 1, eye: 1.2, wag: 0.5 },
  },
  frog: {
    pat: { act: 1, eye: 0, look: -0.5 },
    catch: { wag: 1, eye: 1.1, lift: 0.4 },
    lost: { eye: 0, low: 0.6 },
    keen: { tip: 0.7, look: 0.6, low: 0.3 },
    pass: { lift: 0.5 },
    rain: { lift: 1, tip: -0.5 },
    stars: { lift: 0.7, tip: -1 },
    under: { tip: 1, look: 0.8 },
    row: { low: 0.4, look: 0.4 },
    fuss: { lift: 0.8, look: -0.9 },
    nap: { low: 1, eye: 0 },
    hello: { wag: 1, lift: 0.4 },
  },
};

/* ----- its voice ----- */
const VOICE = {
  cat(g) {
    A.note(620, { to: 880, a: 0.05, d: 0.16, g });
    for (let i = 0; i < 9; i++) A.note(150, { t: 0.3 + i * 0.075, to: 120, a: 0.01, d: 0.05, g: g * 0.8, type: "triangle" });
  },
  duck(g) {
    for (const t of [0, 0.17]) A.note(350, { t, to: 250, a: 0.012, d: 0.1, g: g * 0.6, type: "sawtooth" });
  },
  owl(g) {
    A.note(392, { a: 0.05, d: 0.16, g });
    A.note(370, { t: 0.28, to: 345, a: 0.07, d: 0.5, g });
  },
  otter(g) {
    for (const t of [0, 0.12, 0.24]) A.note(1350, { t, to: 1850, a: 0.01, d: 0.07, g: g * 0.7 });
  },
  frog(g) {
    for (let i = 0; i < 6; i++) A.note(205 + i * 4, { t: i * 0.042, to: 170, a: 0.006, d: 0.03, g, type: "triangle" });
  },
};

/* ----- where it is ----- */
const PAT = 24; // how close a tap has to be, before the boat is scaled to the screen
const spot = () => [G.hx - 28 * US, SURF - 24 * US];
// whether the boat is in the picture
const inSight = () => G.cam < SURF * 0.9;
const underCompanion = (x, y) => {
  const [a, b] = spot();
  return !!MOODS[S.wear.friend] && x != null && G.cam < 20 && Math.hypot(x - a, y - b) < PAT * US;
};

/* ----- what it is looking at ----- */
// Where something going by is, as [x, how far below the surface], or nothing if it is not there yet
function passAt(p) {
  const near = (list, x) =>
    list.map(x).filter((v) => v > 0 && v < W).sort((a, b) => Math.abs(a - G.hx) - Math.abs(b - G.hx))[0];
  let x;
  if (p.id === "fisher") x = fisherX(p);
  else if (p.id === "geese") x = near(p.birds.filter((b) => !b.gone), (b) => b.x + p.ox);
  else if (p.id === "dolphins") x = near(p.pod, (o) => o.x);
  else {
    const u = along(p);
    x = (p.dir > 0 ? u : 1 - u) * W + p.ox;
  }
  if (x == null || x < 0 || x > W) return null;
  return [x, PASS[p.id].deep ? 60 : p.id === "ship" ? -30 : -8];
}
const rareFish = () =>
  G.fish.find((o) => (o.f.r > 1 || o.lit) && o.x > -40 && o.x < W + 40);

/* ----- moods ----- */
// Which way they are rowing, even with the boat up against the end of its run, or 0
const heading = () =>
  Math.abs(G.vx) > 0.02 ? Math.sign(G.vx) : G.mode === "idle" && !UI.open && !G.fading ? Math.sign(G.row) : 0;
const newMate = (id) => ({
  id,
  mood: "rest",
  pose: { ...REST },
  idle: "rest",
  idleT: R(2, 4), // until it does something else
  quiet: 0, // how long nothing has happened
  pat: 0,
  news: null, // a catch or a loss, how much longer it matters and how old it is
  newsT: 0,
  age: 0,
  bottle: null, // the bottle it has seen, and for how long
  seen: 0,
  voice: 0,
  croak: 0,
});
function react(what) {
  if (!G.mate) return;
  Object.assign(G.mate, { news: what, newsT: what === "catch" ? 2.2 : 2.6, age: 0 });
}
function pat() {
  if (!G.mate) return;
  G.mate.pat = 1.7;
  VOICE[G.mate.id](0.05);
  buzz(35);
}
function moodNow(m) {
  if (m.pat > 0) return "pat";
  if (m.news) return m.news;
  if (G.mode === "cross") return "under";
  if (G.mode === "bite" || G.mode === "reel") return "keen";
  // it looks for a while, and then it has seen it
  if (G.pass && G.pass.t > 2 && G.pass.t % 18 < 11 && passAt(G.pass)) return "pass";
  if (G.bottle && G.bottle.x < W && m.seen < 7) return "pass";
  if (G.wxA > 0.4 && G.wxK === "rain") return "rain";
  if (G.wxA > 0.4 && G.wxK === "meteors") return "stars";
  if (heading()) return "row";
  return m.idle;
}
function target(m, mood) {
  const T = { ...REST, ...MOODS[m.id][mood] },
    way = heading(),
    face = ([x, y], turn) => {
      const [a] = spot();
      T.look = clamp((x - a) / (70 * US), -1, 1);
      T.tip = clamp((y + 16) / 50, -1, 1);
      if (turn && Math.abs(x - a) > 16) T.dir = Math.sign(x - a);
    };
  if (mood === "catch" && G.landing?.show) face([G.landing.x, G.landing.y ?? 0]);
  else if (mood === "pass") {
    const at = G.pass && passAt(G.pass);
    if (at) face(at, true);
    else if (G.bottle) face([G.bottle.x, -4], true);
  } else if (m.id === "owl" && ["rest", "fuss", "row", "rain", "nap"].includes(mood)) {
    const o = rareFish();
    if (o) {
      face([o.x, 40]);
      Object.assign(T, { eye: 1.2, act: 0, low: 0 });
    }
  }
  // it faces the way the boat is going, and looks at things over its shoulder
  if (way) {
    T.dir = way;
    if (mood === "row") T.look = Math.abs(T.look) * way;
    // the otter is long enough to be in the way of the oars when it turns round
    if (way < 0 && m.id === "otter") T.lift = Math.max(T.lift, 0.7);
  }
  if (m.croak > 0) T.act = 1;
  if (calm) T.wag = 0;
  return T;
}
function ease(m, T, dt, rate) {
  for (const k in T) m.pose[k] += (T[k] - m.pose[k]) * Math.min(1, dt * (k === "dir" ? 10 : rate));
}
function companionStep(dt) {
  const id = S.wear.friend;
  if (!MOODS[id]) {
    G.mate = null;
    return;
  }
  if (G.mate?.id !== id) G.mate = newMate(id);
  const m = G.mate,
    busy = !!UI.open || G.mode === "card";
  m.pat = Math.max(0, m.pat - dt);
  m.croak = Math.max(0, m.croak - dt);
  // Old news is no news, and none of it is wasted while a card is up or the boat is out of sight
  if (m.news && !busy) {
    m.age += dt;
    if (inSight()) m.newsT -= dt;
    if (m.newsT <= 0 || m.age > 12) m.news = null;
  }
  if (m.bottle !== G.bottle) Object.assign(m, { bottle: G.bottle, seen: 0 });
  else if (m.bottle && m.bottle.x < W && !busy) m.seen += dt;

  const mood = moodNow(m);
  if (mood !== m.idle) Object.assign(m, { idle: "rest", idleT: R(2, 5), quiet: 0 });
  else {
    m.quiet += dt;
    if ((m.idleT -= dt) <= 0) {
      m.idle = m.idle !== "rest" ? "rest" : m.quiet > 35 && dice() < 0.5 ? "nap" : "fuss";
      m.idleT = { rest: R(4, 9), fuss: R(3, 5.5), nap: R(14, 24) }[m.idle];
    }
  }
  if (mood !== m.mood) {
    m.mood = mood;
    m.voice =
      mood === "pass" && ((id === "duck" && G.pass?.id === "geese") || (id === "otter" && G.pass?.id === "dolphins"))
        ? 1
        : mood === "rain" && id === "frog"
          ? R(1, 3)
          : 0;
  }
  if (m.voice > 0 && (m.voice -= dt) <= 0) {
    if (!busy && inSight()) VOICE[id](0.03);
    if (id === "frog") {
      m.croak = 0.7;
      m.voice = R(5, 11);
    }
  }
  ease(m, target(m, mood), dt, mood === "nap" ? 2 : 7);
}
// The pose of the one on the boat now
const posed = () => (G.mate && G.mate.id === S.wear.friend ? G.mate.pose : REST);

/* ----- in Gear ----- */
// One being looked at says hello, and settles down again
const greeting = (id) => (MOODS[id] ? { id, t: 0, pose: { ...REST } } : null);
function greet(m, dt) {
  m.t += dt;
  const T = { ...REST, ...(m.t < 1.9 && MOODS[m.id].hello) };
  if (calm) T.wag = 0;
  ease(m, T, dt, 7);
}

export { MOODS, companionStep, react, pat, underCompanion, posed, greeting, greet };

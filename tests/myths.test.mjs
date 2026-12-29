// The myths. Run with node --test tests/myths.test.mjs. No browser, audio or storage.
import assert from "node:assert/strict";
import test from "node:test";

const noop = () => {};
const canvas = new Proxy({}, { get: (o, k) => o[k] ?? (() => canvas) });
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    innerHTML: "", style: {}, dataset: {}, children: [],
    classList: { toggle: noop, add: noop, remove: noop, contains: () => true },
    append: noop, remove: noop, replaceChildren: noop, focus: noop, setAttribute: noop, getContext: () => canvas,
    getBoundingClientRect: () => ({ width: 390, height: 800 }),
    querySelector: element, querySelectorAll: () => [],
  });
  return elements.get(id);
}
Object.assign(globalThis, {
  document: { getElementById: element, createElement: element, querySelector: element },
  matchMedia: () => ({ matches: false }), devicePixelRatio: 1, setTimeout: noop, requestAnimationFrame: noop,
});
Object.defineProperty(globalThis, "localStorage", { value: { getItem: () => null, setItem: noop } });

const state = await import("../js/state.js");
const { G } = state;
const { UI } = await import("../js/ui.js");
const game = await import("../js/game.js");
const scene = await import("../js/scene.js");
const myths = await import("../js/myths.js");
const { appeal, values } = await import("../js/aquarium.js");
const { marksOf, progress, PALE } = await import("../js/mastery.js");
const { ABOUT, smallTalk } = await import("../js/small-talk.js");
const { catchWords } = await import("../js/postcard.js");
const { rng, seen, complete } = await import("../js/util.js");
const { BY, FISH, HIDDEN, MYTHS, WATERS, styleOf } = await import("../js/data.js");
const initial = structuredClone(G);
let cards = [];
UI.card = (e) => cards.push(e);

function start(loc = 0, seed = 1) {
  Math.random = rng(seed);
  state.resetSave();
  const s = state.S;
  Object.assign(s, { letters: 9, open: 8, sent: 3, loc, caught: 60, sound: false, music: false, vibrate: false });
  Object.assign(s.up, { line: 7, lure: 4, reel: 4, lamp: 4 });
  Object.assign(G, structuredClone(initial), { mode: "idle", note: null, fading: null });
  UI.open = null;
  UI.sayT = 0;
  cards = [];
  scene.resize();
  scene.enterWater(loc, true);
  // nothing else goes by
  Object.assign(G, { wxT: 1e6, moonT: 1e6, passT: 1e6, bottleT: 1e6 });
  return s;
}
const tick = (seconds, each) => {
  for (let i = 0; i < seconds * 60; i++) {
    each?.();
    game.step(1 / 60);
  }
};
// It is this one's turn.
const turn = (who) => ({ wait: 0, who, late: 0, bag: [] });
const about = (id) => G.fish.find((o) => o.f.id === id);
// Puts a fish on the line, and the Follower behind it if there is reason for it to come
function hook(id, { depth = 14, q = 0.4, turn = true, known = true } = {}) {
  const s = state.S;
  if (known) s.sp[id] = { n: 1, best: 10, w: 1 };
  if (turn) s.turn = { wait: 0, who: "follower", late: 0, bag: [] };
  G.at = 0.8;
  const o = scene.addFish(false, depth, BY[id]);
  Object.assign(o, { st: "come", at: true, q });
  Object.assign(G, { mode: "wait", hook: depth, cur: o });
  game.setHook();
  return o;
}
// The line stays in the green and the fish makes no moves, so only the reeling matters.
const steady = (hold) => () => {
  if (G.mode !== "reel" || G.tail?.bite) return;
  Object.assign(G, { hold, ten: 0.6, tugT: 9 });
};
function land() {
  tick(40, () => {
    if (G.mode === "reel") Object.assign(G, { hold: G.ten < 0.65, sta: 0, tugT: 9 });
  });
}

test("myths are kept apart from everything that is counted", () => {
  start();
  assert.equal(FISH.length, 64);
  assert.equal(HIDDEN.length, 8);
  for (const f of MYTHS) {
    assert.equal(BY[f.id], f);
    assert.ok(!FISH.includes(f) && !HIDDEN.includes(f) && !PALE.includes(f));
    assert.deepEqual(marksOf(f), ["studied", "trophy"]);
    assert.ok(f.wants && f.lives && f.note && styleOf(f).t);
    assert.notEqual(styleOf(f), styleOf({ id: "none" }));
    assert.equal(ABOUT[f.id].length, 2);
    // every water is deep enough for them
    for (const w of WATERS) assert.ok(w.floor > f.d0 + 6);
  }
  for (const f of MYTHS) state.S.sp[f.id] = { n: 12, best: f.c1, w: 1 };
  assert.equal(seen(), 0);
  assert.ok(!complete());
  assert.ok(WATERS.every((_, w) => progress(w).every((p) => p.n === 0)));
});

test("they share one clock, and take turns", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = start(0, seed),
      met = [];
    let quiet = 0;
    for (let k = 0; k < 44; k++) myths.oneFewer();
    assert.ok(MYTHS.every((f) => !myths.turnOf(f.id)), "none in the first 44 catches");
    for (let k = 0; k < 10; k++) {
      while (!s.turn.who) myths.oneFewer(), quiet++;
      if (k) assert.ok(quiet >= 35 && quiet <= 50, `${quiet}`);
      assert.equal(MYTHS.filter((f) => myths.turnOf(f.id)).length, 1);
      met.push(s.turn.who);
      myths.endTurn();
      quiet = 0;
      assert.ok(MYTHS.every((f) => !myths.turnOf(f.id)));
    }
    // each of them in the first five, and the One That Got Away twice until it has been landed
    for (const five of [met.slice(0, 5), met.slice(5)])
      assert.deepEqual([...five].sort(), ["follower", "gotaway", "gotaway", "nothing", "traveller"]);
    s.sp.gotaway = { n: 1, best: 200, w: 1 };
    s.turn.bag = [];
    const four = [0, 1, 2, 3].map(() => {
      while (!s.turn.who) myths.oneFewer();
      const { who } = s.turn;
      myths.endTurn();
      return who;
    });
    assert.equal(new Set(four).size, 4);
  }
});

test("one that nobody finds lets another have a turn, and waits for the next", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = start(0, seed);
    s.turn = { wait: 0, who: "traveller", late: 0, bag: ["nothing", "follower"] };
    for (let k = 0; k < 24; k++) myths.oneFewer();
    assert.ok(myths.turnOf("traveller"));
    myths.oneFewer();
    assert.ok(myths.turnOf("follower"), "one that comes anywhere, before another that does not");
    assert.deepEqual(s.turn.bag, ["nothing", "traveller"]);
    // however long nobody meets any of them, every other one can come anywhere
    const had = [];
    for (let k = 0; k < 20; k++) {
      had.push(["follower", "gotaway"].includes(s.turn.who));
      for (let c = 0; c < 25; c++) myths.oneFewer();
    }
    assert.ok(had.every((free, k) => free || had[k + 1] !== false), had.join());
    assert.ok(s.turn.bag.length < 8, `${s.turn.bag}`);
    // in the first water there are only two that can come
    s.open = 1;
    s.turn = { wait: 1, who: "", late: 0, bag: [] };
    for (let k = 0; k < 500; k++) myths.oneFewer(), assert.ok(["follower", "gotaway"].includes(s.turn.who));
    assert.ok(s.turn.bag.length < 8, `${s.turn.bag}`);
  }
});

test("each has had its turn once it has been met, whether or not it is caught", () => {
  let s = start(5);
  s.road = { w: 5, from: 0, till: Date.now() + 1e8 };
  s.turn = turn("traveller");
  G.roadT = 0;
  tick(0.1);
  assert.ok(myths.turnOf("traveller"), "not while it is out of sight");
  const o = about("traveller");
  tick(1, () => {
    Object.assign(G, { mode: "wait", hook: 14, cur: null, wait: 0 });
    Object.assign(o, { d: 14, x: 200 });
  });
  tick(3, () => Object.assign(G, { mode: "wait", hook: 14, cur: null, wait: 0 }));
  assert.ok(G.fish.includes(o) && s.turn.wait >= 35);
  // and it does not come by again
  G.roadT = 0;
  G.fish = [];
  tick(120);
  assert.ok(!about("traveller"));
  s = start(2);
  hook("roach");
  assert.ok(myths.turnOf("follower"), "not until it shows itself");
  tick(1.6, steady(true));
  assert.ok(about("follower") && s.turn.wait >= 35);
});

test("at the museum they draw a crowd and leave sets alone", () => {
  start();
  const eight = FISH.filter((f) => f.w === 0).map((f, i) => ({ id: f.id, cm: 10, grade: 0, tank: 0, uid: i + 1 })),
    extra = MYTHS.map((f, i) => ({ id: f.id, cm: 100, grade: 0, tank: 0, uid: 20 + i })),
    tanks = { 0: { habitat: 0, fed: 0, decor: [] } },
    v = values([...eight, ...extra], tanks);
  for (const p of eight) assert.ok(v.get(p).bonuses.some(([k]) => k === "Complete set"));
  for (const p of extra) {
    assert.equal(appeal(p), 16);
    assert.deepEqual(v.get(p).bonuses.map(([k]) => k), ["Variety"]);
  }
});

test("the Traveller is in one water at a time, and moves on", () => {
  const s = start();
  let saved = 0;
  const at = (now) => myths.whereabouts(() => saved++, now);
  s.open = 1;
  assert.equal(at(1e9), null);
  s.open = 8;
  const first = at(1e9);
  assert.ok(first >= 0 && first < 8);
  assert.equal(saved, 1);
  for (let h = 0; h < 4; h += 0.5) assert.equal(at(1e9 + h * 36e5), first);
  assert.equal(saved, 1);
  assert.notEqual(at(1e9 + 4 * 36e5), first);
  // a clock put back by a year does not keep it anywhere
  at(1e9 - 365 * 864e5);
  assert.equal(saved, 3);
  // it only goes where the player can
  s.open = 2;
  for (let k = 0; k < 20; k++) assert.ok(at(1e10 + k * 1e8) < 2);
});

test("in the right water it comes by itself, and nowhere else", () => {
  for (const here of [true, false]) {
    const s = start(2);
    s.road = { w: here ? 2 : 3, from: 0, till: Date.now() + 1e8 };
    s.turn = turn("traveller");
    tick(60);
    const o = about("traveller");
    assert.equal(!!o, here);
    if (!here) continue;
    assert.equal(o.f.w, 2);
    assert.ok(o.d < scene.floorAt(o.x));
    // it goes on its way in the end
    tick(140);
    assert.ok(!G.fish.includes(o));
  }
});

test("a line hung near it is all it takes", () => {
  let bit = 0;
  for (let seed = 1; seed < 9; seed++) {
    const s = start(5, seed);
    s.road = { w: 5, from: 0, till: Date.now() + 1e8 };
    s.turn = turn("traveller");
    G.roadT = 0;
    tick(0.1);
    const o = about("traveller");
    let took = false;
    tick(60, () => {
      took ||= G.mode === "bite" && G.cur === o;
      if (G.mode === "bite") return;
      G.mode = "wait";
      G.hook = Math.min(o.d, scene.floorAt(G.hx) - 1);
    });
    bit += took;
    G.mode = "idle";
  }
  assert.equal(bit, 8);
});

test("it writes once from each water, and goes to the ones it has not written from", () => {
  const s = start();
  const order = [];
  for (let k = 0; k < 9; k++) {
    s.loc = s.road.w = k ? (s.road.w >= 0 ? s.road.w : 0) : 0;
    const card = myths.meetTraveller();
    if (card) order.push(card.w);
    assert.equal(myths.whereabouts(noop), null); // on its way
    assert.notEqual(s.road.w, s.loc);
  }
  assert.deepEqual([...order].sort(), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.equal(myths.cards().length, 8);
  assert.ok(myths.CARDS.every((c) => c.length > 20) && myths.CARDS.length === WATERS.length);
});

test("landing the Traveller pays by the water, and brings its card", () => {
  const s = start(3);
  const o = scene.addFish(false, 12, { ...BY.traveller, w: 3 });
  Object.assign(G, { mode: "wait", hook: 12, cur: o });
  game.setHook();
  land();
  assert.equal(cards.length, 1);
  assert.equal(cards[0].postcard.w, 3);
  assert.deepEqual(s.post, [3]);
  assert.equal(s.sp.traveller.n, 1);
  assert.ok(cards[0].pay > 30 * WATERS[3].mult);
  assert.match(catchWords(cards[0], 0).lines[1], new RegExp(WATERS[3].name));
});

test("keep reeling and the Follower gives up", () => {
  start(2);
  const o = hook("roach");
  let shown = false;
  tick(12, () => {
    steady(true)();
    G.hook = Math.max(G.hook, 9);
    shown ||= !!about("follower");
  });
  assert.ok(shown);
  assert.equal(G.tail, null);
  assert.equal(G.cur, o);
  assert.ok(!about("follower") || about("follower").leave);
});

test("stop, and it eats the fish and is on the line instead", () => {
  const s = start(2);
  const o = hook("roach");
  tick(1.6, steady(true));
  assert.equal(about("follower")?.st, "trail");
  assert.equal(G.cur, o);
  tick(6, steady(false));
  assert.equal(G.cur?.f.id, "follower");
  assert.equal(G.mode, "reel");
  assert.equal(G.cur.st, "hooked");
  assert.ok(!G.fish.includes(o));
  assert.equal(G.tail, null);
  const coins = s.coins;
  land();
  // the first fish is gone: nothing is counted or paid for it
  assert.equal(cards.length, 1);
  assert.equal(cards[0].f.id, "follower");
  assert.equal(cards[0].ate, BY.roach.name);
  assert.equal(s.sp.roach.n, 1);
  assert.equal(s.sp.follower.n, 1);
  assert.ok(s.coins - coins > 3 * 34 * WATERS[2].mult);
});

test("letting a running fish run does not feed it to the Follower", () => {
  start(2);
  const o = hook("roach");
  let n = 0;
  tick(8, () => {
    // half its time spent running, and reeled in between
    const run = (n += 1 / 60) % 2 < 1;
    Object.assign(G, { ph: run ? "run" : null, phT: 1, tugT: 9, hold: !run, ten: 0.6 });
    G.hook = Math.max(G.hook, 9);
  });
  assert.equal(G.cur, o);
});

test("it never takes what would be a sad loss, and never comes before its turn", () => {
  const comes = (id, opts, change) => {
    start(2);
    change?.(state.S);
    hook(id, opts);
    return !!G.tail;
  };
  assert.ok(comes("roach"));
  assert.ok(!comes("roach", { known: false }), "a new kind");
  assert.ok(!comes("roach", { q: 0.99 }), "a first trophy");
  assert.ok(!comes("roach", { depth: 6 }), "near the surface");
  assert.ok(!comes("sturg"), "too big to swallow");
  assert.ok(!comes("mirror"), "a hidden kind");
  assert.ok(!comes("roach", { turn: false }), "not yet");
});

test("if the fish is lost, the Follower goes too", () => {
  start(2);
  hook("roach");
  tick(1.6, steady(true));
  const o = about("follower");
  tick(0.1, () => {
    if (G.mode === "reel") Object.assign(G, { hold: true, ten: 1, strain: 99 });
  });
  assert.notEqual(G.mode, "reel");
  assert.equal(G.tail, null);
  assert.ok(o.leave && o.st === "swim");
  tick(60);
  assert.ok(!G.fish.includes(o));
});

test("visitors say where the Traveller is, and stop warning of the Follower once it is caught", () => {
  const s = start();
  s.road = { w: 4, from: 0, till: Date.now() + 1e8 };
  s.turn = turn("traveller");
  const hear = () => {
    const all = new Set();
    for (let k = 0, said = []; k < 400; k++)
      for (const { text } of smallTalk({ id: "perch", personality: "Shy" }, [true, false], said, myths.rumours(noop)))
        all.add(text);
    return [...all].join("\n");
  };
  let talk = hear();
  assert.match(talk, /in the Long Deep/);
  assert.match(talk, /The Long Deep, this week/);
  assert.match(talk, /He never said why/);
  assert.doesNotMatch(talk, /undefined|[{}]/);
  s.sp.follower = { n: 1, best: 200, w: 1 };
  s.turn.who = "follower";
  assert.doesNotMatch(hear(), /Long Deep/);
  s.turn.who = "traveller";
  s.road.from = Date.now() + 6e4;
  talk = hear();
  assert.doesNotMatch(talk, /Long Deep|He never said why/);
});

test("each has a question mark in the sketchbook until it has been met, and then an outline", () => {
  const s = start(),
    places = () => {
      UI.myths(element("body"));
      return element("body").innerHTML.split('<div class="grid">')[1].split(/(?=<(?:div|button) class="fishb)/);
    };
  assert.equal(places().length, MYTHS.length);
  for (const place of places()) {
    assert.match(place, /class="unmet"[^>]*>\?</);
    assert.doesNotMatch(place, /<canvas/);
  }
  MYTHS.forEach((f, i) => {
    s.signs[f.id] = 1;
    assert.match(places()[i], new RegExp(`data-myth="${f.id}"`));
    assert.match(places()[i], /Not yet caught/);
    assert.equal(places().filter((p) => /unmet/.test(p)).length, MYTHS.length - i - 1);
  });
  // a save from before this, in which it already has a hook
  s.signs = {};
  s.one.hooks = [{ w: 0, at: 1e12 }];
  assert.ok(myths.met(BY.gotaway));
  assert.match(places()[3], /data-myth="gotaway".*Not yet landed/);
  // and one that has been caught
  s.sp.nothing = { n: 1, best: 30, w: 1 };
  assert.match(places()[2], /data-myth="nothing".*The Nothing/);
});

test("the Traveller has been met once it is in the picture, and the Follower once it comes up", () => {
  const s = start(5);
  s.road = { w: 5, from: 0, till: Date.now() + 1e8 };
  s.turn = turn("traveller");
  G.roadT = 0;
  tick(0.1);
  const o = about("traveller");
  // the message alone is not enough
  G.cam = 0;
  Object.assign(o, { d: 24, x: 200 });
  tick(0.5);
  assert.ok(!myths.met(BY.traveller));
  tick(5, () => {
    Object.assign(G, { mode: "wait", hook: 14, cur: null, wait: 0 });
    Object.assign(o, { d: 14, x: 200 });
  });
  assert.ok(s.signs.traveller);
  start(2);
  hook("roach");
  assert.ok(!myths.met(BY.follower));
  tick(1.6, steady(true));
  assert.ok(about("follower") && myths.met(BY.follower));
});

test("older saves are given what the myths need",  () => {
  start();
  const old = JSON.parse(JSON.stringify(state.S));
  delete old.road;
  delete old.post;
  delete old.turn;
  old.prowl = 3; // from when each had a count of its own
  assert.ok(state.adopt(old));
  assert.deepEqual([state.S.road.w, state.S.post, state.S.turn.wait], [-1, [], 45]);
  assert.ok(!("prowl" in state.S));
});

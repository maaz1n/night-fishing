// The Nothing. Run with node --test tests/hiding.test.mjs. No browser, audio or storage.
import assert from "node:assert/strict";
import test from "node:test";

const noop = () => {};
const canvas = new Proxy({}, { get: (o, k) => o[k] ?? (() => canvas) });
const elements = new Map();
function element(id) {
  if (!elements.has(id))
    elements.set(id, {
      innerHTML: "",
      style: {},
      dataset: {},
      children: [],
      classList: { toggle: noop, add: noop, remove: noop, contains: () => true },
      append: noop,
      remove: noop,
      replaceChildren: noop,
      focus: noop,
      setAttribute: noop,
      getContext: () => canvas,
      getBoundingClientRect: () => ({ width: 390, height: 800 }),
      querySelector: element,
      querySelectorAll: () => [],
    });
  return elements.get(id);
}
Object.assign(globalThis, {
  document: { getElementById: element, createElement: element, querySelector: element },
  matchMedia: () => ({ matches: false }),
  devicePixelRatio: 1,
  setTimeout: noop,
  requestAnimationFrame: noop,
});
Object.defineProperty(globalThis, "localStorage", {
  value: { getItem: () => null, setItem: noop },
});

const state = await import("../js/state.js");
const { G } = state;
const { UI } = await import("../js/ui.js");
const game = await import("../js/game.js");
const scene = await import("../js/scene.js");
const myths = await import("../js/myths.js");
const prowl = await import("../js/prowl.js");
const { nooks } = await import("../js/hiding.js");
const { DISGUISE } = await import("../js/myth-art.js");
const { newLife, swim, dropFood, greet } = await import("../js/swim.js");
const { smallTalk } = await import("../js/small-talk.js");
const { rng } = await import("../js/util.js");
const { BY, WATERS } = await import("../js/data.js");
const initial = structuredClone(G);
let cards = [];
UI.card = (e) => cards.push(e);
const DAY = 864e5;

function start(loc = 6, seed = 1) {
  Math.random = rng(seed);
  state.resetSave();
  const s = state.S;
  Object.assign(s, {
    letters: 9,
    open: 8,
    sent: 3,
    loc,
    caught: 60,
    sound: false,
    music: false,
    vibrate: false,
  });
  Object.assign(s.up, { line: 7, lure: 4, reel: 4, lamp: 4 });
  s.nook = { w: loc, from: 0, till: Date.now() + 1e8 };
  s.turn = { wait: 0, who: "nothing", late: 0, bag: [] };
  Object.assign(G, structuredClone(initial), { mode: "idle", note: null, fading: null });
  UI.open = null;
  UI.sayT = 0;
  cards = [];
  scene.resize();
  scene.enterWater(loc, true);
  Object.assign(G, { wxT: 1e6, moonT: 1e6, passT: 1e6, bottleT: 1e6, roadT: 1e6 });
  return s;
}
const tick = (seconds, each) => {
  for (let i = 0; i < seconds * 60; i++) {
    if (each?.() === false) return;
    game.step(1 / 60);
  }
};
// The line hangs still, and nothing has come to it yet.
const still = (depth) => () => Object.assign(G, { mode: "wait", hook: depth, cur: null, wait: 0 });
// The picture is painted by render.js, which would have found this place.
function found(d = 15, x = G.hk + 130) {
  tick(1.5, still(14));
  G.spot = { x, d };
  tick(0.05, still(14));
  return prowl.hiding();
}

test("it looks for somewhere to hide only in the water it is in, once the line has hung still", () => {
  for (const [here, turn] of [[true, true], [false, true], [true, false]]) {
    const s = start();
    if (!here) s.nook.w = 1;
    if (!turn) s.turn.who = "follower";
    tick(7, still(14));
    assert.ok(!G.seek);
    let seek = false;
    tick(8, () => {
      still(14)();
      seek ||= G.seek;
    });
    assert.equal(seek, here && turn);
    assert.equal(prowl.hiding(), undefined);
  }
});

test("while it hides it keeps still, does not bite and is in nobody's way", () => {
  start();
  const o = found(18);
  const { x, d } = o;
  assert.ok(!myths.guest(o));
  tick(30, still(14));
  assert.ok(G.fish.includes(o));
  assert.deepEqual([o.x, o.d, o.st], [x, d, "hide"]);
  // It blinks now and then.
  let open = 0;
  tick(20, () => {
    still(14)();
    open += o.open > 0.8;
  });
  assert.ok(open > 30 && open < 60 * 6, `${open}`);
});

test("a still hook level with it is more than it can stand", () => {
  for (let seed = 1; seed < 7; seed++) {
    const s = start(6, seed),
      o = found(15);
    tick(1, () => Object.assign(G, { hook: 15.4 }));
    assert.ok(o.open > 0.9, "it watches the hook");
    tick(25, () => {
      if (G.mode === "bite") return false;
    });
    assert.equal(G.mode, "bite");
    assert.equal(G.cur, o);
    game.setHook();
    assert.equal(o.show, 0);
    tick(3, () => Object.assign(G, { hold: G.ten < 0.6, tugT: 9 }));
    assert.equal(o.show, 1, "it has given up");
    tick(40, () => {
      if (G.mode === "reel") Object.assign(G, { hold: G.ten < 0.65, sta: 0, tugT: 9 });
    });
    assert.equal(cards.length, 1);
    assert.equal(cards[0].guise.w, 6);
    assert.deepEqual(s.worn, [6]);
    assert.equal(s.sp.nothing.n, 1);
    assert.notEqual(s.nook.w, 6);
    assert.equal(myths.hideout(noop), null); // on its way
  }
});

test("it has been met once it opens its eye to watch the hook", () => {
  start();
  found(18);
  tick(5, still(14));
  assert.ok(!myths.met(BY.nothing));
  tick(1, still(18));
  assert.ok(myths.met(BY.nothing));
  assert.ok(!state.S.sp.nothing);
});

test("if the hook keeps moving it goes somewhere else", () => {
  start();
  const o = found(15);
  for (let k = 0; k < 3; k++) {
    tick(1.4, still(15.2));
    assert.ok(o.nerve > 0.6, `${k}`);
    G.up = true;
    tick(0.1);
    assert.equal(o.nerve, 0);
    G.up = false;
  }
  assert.ok(o.going);
  tick(1.5, still(14));
  assert.ok(!G.fish.includes(o));
});

test("it is still there after another fish has been brought in", () => {
  start();
  const o = found(18);
  tick(25, () => Object.assign(G, { mode: "idle", hook: 0, cam: 0 }));
  assert.ok(G.fish.includes(o));
  tick(80, () => Object.assign(G, { mode: "idle", hook: 0, cam: 0 }));
  assert.ok(!G.fish.includes(o));
});

test("if it gets away it hides again as it goes", () => {
  start();
  const o = found(15);
  tick(25, () => {
    if (G.mode === "bite") return false;
    G.hook = 15.3;
  });
  game.setHook();
  tick(3, () => Object.assign(G, { hold: G.ten < 0.6, tugT: 9 }));
  tick(1, () => {
    if (G.mode === "reel") Object.assign(G, { hold: true, ten: 1, strain: 99 });
  });
  assert.notEqual(G.mode, "reel");
  assert.ok(o.leave && o.show < 0.5);
  tick(60);
  assert.ok(!G.fish.includes(o));
});

test("it has a disguise in every water with something to look like, and nowhere else", () => {
  const s = start();
  const places = WATERS.map((_, w) => w).filter((w) => myths.WORN[w]);
  assert.deepEqual(places, [0, 1, 2, 3, 5, 6]);
  assert.equal(myths.HIDEOUTS, 6);
  for (const w of WATERS.keys())
    assert.equal(typeof DISGUISE[w], myths.WORN[w] ? "function" : "undefined");
  // It goes to the ones it has not been caught in first.
  const met = [];
  for (let k = 0; k < 7; k++) {
    s.loc = s.nook.w;
    const guise = myths.meetNothing();
    if (guise) met.push(guise.w);
  }
  assert.deepEqual([...met].sort(), places);
  // It only goes where the player can.
  s.open = 2;
  for (let k = 0; k < 20; k++) assert.ok(myths.hideout(noop, 1e13 + k * 1e8) < 2);
  s.open = 1;
  assert.equal(myths.hideout(noop), null);
});

test("it finds the busiest places in a picture, and only where it can go", () => {
  // stripes from 200 to 280 across, and nothing anywhere else
  const [W, H] = [384, 400];
  const small = { width: 0, height: 0 };
  const q = {
    drawImage: noop,
    getImageData: (x, y, w, h) => {
      const data = new Uint8ClampedArray(w * h * 4);
      for (let i = 0; i < w * h; i++) {
        const at = ((i % w) + 0.5) * (W / w),
          v = at > 200 && at < 280 && i % 2 ? 160 : 60;
        data.set([v, v, v, 255], i * 4);
      }
      return { data };
    },
  };
  small.getContext = () => q;
  const make = document.createElement;
  document.createElement = () => small;
  const all = nooks({}, W, H, 76, (x, y) => y > 100 && y < 300);
  document.createElement = make;
  assert.ok(all.length > 1);
  assert.ok(all[0].x > 200 && all[0].x < 280 && all[0].busy > 20);
  assert.ok(all.every(({ y }) => y > 100 && y < 300));
  assert.deepEqual(
    all,
    [...all].sort((a, b) => b.busy - a.busy),
  );
});

test("in a tank it goes from one hiding place to the next, and comes out for food and company", () => {
  const p = { id: "nothing", uid: 1, personality: "Playful", caught: Date.now() },
    bodies = [{ p, f: BY.nothing, length: 100 }],
    life = newLife();
  life.nooks = [
    { x: 0.2, y: 0.7 },
    { x: 0.6, y: 0.5 },
    { x: 0.8, y: 0.75 },
  ];
  let t = 0;
  const run = (s, each) => {
    for (let i = 0; i < s * 20; i++) {
      swim(life, bodies, 975, 700, (t += 0.05), false, 390);
      each?.(life.fish.get(1));
    }
  };
  const off = (s) =>
    Math.min(...life.nooks.map((n) => Math.hypot(n.x * 975 - s.x, n.y * 700 - s.y)));
  run(0.1);
  const s = life.fish.get(1);
  assert.ok(off(s) < 40, "it starts in one");
  const met = new Set();
  let resting = 0,
    n = 0;
  run(240, () => {
    n++;
    if (s.goal || off(s) > 45) return;
    resting++;
    met.add(life.nooks.findIndex((k) => Math.hypot(k.x * 975 - s.x, k.y * 700 - s.y) < 46));
    assert.ok(!s.bare, "it is still shy");
  });
  assert.equal(met.size, 3);
  assert.ok(resting / n > 0.45, `${resting / n}`);
  dropFood(life, 0.5, 0.2, 2.5);
  let fed = false;
  run(8, () => (fed ||= s.feeding));
  assert.ok(fed);
  run(20);
  greet(life, p, 0.5);
  run(1);
  assert.ok(s.picked);
});

test("after a week it sometimes forgets to hide", () => {
  const share = (days) => {
    const p = { id: "nothing", uid: 1, personality: "Shy", caught: Date.now() - days * DAY },
      life = newLife();
    life.nooks = [
      { x: 0.2, y: 0.7 },
      { x: 0.6, y: 0.5 },
      { x: 0.8, y: 0.75 },
    ];
    let bare = 0;
    for (let i = 0; i < 40000; i++) {
      swim(life, [{ p, f: BY.nothing, length: 100 }], 975, 700, i * 0.1, false, 390);
      bare += !!life.fish.get(1).bare;
    }
    return bare / 40000;
  };
  assert.equal(share(0), 0);
  const [early, late] = [share(2), share(30)];
  assert.ok(early > 0.02 && early < late, `${early} ${late}`);
  assert.ok(late > 0.3 && late < 0.6, `${late}`);
});

test("visitors have heard where there is Nothing", () => {
  const s = start();
  s.nook = { w: 2, from: 0, till: Date.now() + 1e8 };
  const all = new Set();
  for (let k = 0, said = []; k < 500; k++)
    for (const { text } of smallTalk(
      { id: "nothing", personality: "Shy" },
      [true, false],
      said,
      myths.rumours(noop),
    ))
      all.add(text);
  const talk = [...all].join("\n");
  assert.match(talk, /Glass Lake\. There was Nothing there/);
  assert.match(talk, /The sign says Nothing/);
  assert.doesNotMatch(talk, /undefined|[{}]/);
  s.turn.who = "follower";
  assert.equal(myths.rumours(noop).empty, undefined, "nobody has, until it is its turn");
});

test("older saves are given what it needs", () => {
  start();
  const old = JSON.parse(JSON.stringify(state.S));
  delete old.nook;
  delete old.worn;
  assert.ok(state.adopt(old));
  assert.deepEqual([state.S.nook.w, state.S.worn], [-1, []]);
});

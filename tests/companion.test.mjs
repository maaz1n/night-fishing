// The companion in the bow: what it reacts to, patting it, and that it changes nothing else.
// Run with node --test tests/companion.test.mjs, and again with REDUCED_MOTION=1.
import assert from "node:assert/strict";
import test from "node:test";

const noop = () => {};
// a canvas that keeps a list of everything drawn on it
let drawn = null;
const canvas = new Proxy({}, {
  get: (o, k) => o[k] ?? ((...a) => (drawn?.push([k, ...a.map((v) => (typeof v === "number" ? v : typeof v))]), canvas)),
  set: (o, k, v) => ((o[k] = v), drawn?.push([k, typeof v === "object" ? "" : v]), true),
});
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    innerHTML: "", style: {}, dataset: {}, children: [], clientWidth: 350, clientHeight: 150,
    classList: { toggle: noop, add: noop, remove: noop, contains: () => false },
    append: noop, remove: noop, replaceChildren: noop, focus: noop, setAttribute: noop, getContext: () => canvas,
    getBoundingClientRect: () => ({ width: 390, height: 800 }), contains: () => false,
    querySelector: element, querySelectorAll: () => [],
  });
  return elements.get(id);
}
const calm = !!process.env.REDUCED_MOTION;
let saved;
Object.assign(globalThis, {
  document: { getElementById: element, createElement: element, querySelector: element },
  matchMedia: () => ({ matches: calm }),
  devicePixelRatio: 1, setTimeout: noop, requestAnimationFrame: noop,
});
Object.defineProperty(globalThis, "localStorage", {
  value: { getItem: () => null, setItem: (_, v) => { saved = JSON.parse(v); } },
});

const state = await import("../js/state.js");
const { G } = state;
const { UI } = await import("../js/ui.js");
const game = await import("../js/game.js");
const scene = await import("../js/scene.js");
const { boat, render } = await import("../js/render.js");
const { MOODS, posed } = await import("../js/companion.js");
const { REST, ANIMALS } = await import("../js/companion-art.js");
const { startPassing } = await import("../js/passing.js");
const { BY, DECOR } = await import("../js/data.js");
const { rng } = await import("../js/util.js");
const initial = structuredClone(G);
const IDS = DECOR.filter((d) => d.slot === "friend").map((d) => d.id);

UI.card = () => { UI.open = "card"; };
const closeCard = () => {
  if (G.landing?.show) game.press(); // it may still be held up
  UI.open = null;
  G.mode = "idle";
};
function start(friend, seed = 1) {
  Math.random = rng(seed);
  state.resetSave();
  const s = Object.assign(state.S, {
    caught: 60, open: 8, told: 8, sound: false, music: false, vibrate: false,
    own: friend ? [friend] : [], wear: friend ? { friend } : {},
  });
  Object.assign(s.up, { line: 4, reel: 4, lure: 3, lamp: 3 });
  Object.assign(G, structuredClone(initial), { mode: "idle", up: false, fading: null, px: null });
  UI.open = null;
  UI.sayT = 0;
  scene.resize();
  scene.enterWater(0, true);
  return s;
}
// nothing else drifts in
const hush = () => Object.assign(G, { moonT: 1e5, bottleT: 1e5, wxT: 1e5, passT: 1e5, fish: [] });
const tick = (seconds, each = noop) => {
  for (let i = 0; i < seconds * 30; i++) {
    each();
    game.step(1 / 30);
  }
};
const pose = () => ({ ...posed() });
const gap = (a, b) => Math.max(...Object.keys(REST).map((k) => Math.abs(a[k] - b[k])));
function hooked(d = 3) {
  const o = scene.addFish(false, d, BY.perch);
  Object.assign(o, { st: "come", at: true, q: 0.5, x: G.hk });
  Object.assign(G, { mode: "wait", hook: d, fish: [o], cur: o, nibLeft: 0 });
  game.setHook();
}
const spot = [() => G.hx - 28 * scene.US, () => scene.SURF - 24 * scene.US];
function down(dx = 0, dy = 0) {
  G.px = spot[0]() + dx;
  G.py = spot[1]() + dy;
  game.press();
}

test("every companion in the shop has a drawing and all the moods, in order of price", () => {
  assert.deepEqual([...IDS].sort(), Object.keys(ANIMALS).sort());
  assert.deepEqual([...IDS].sort(), Object.keys(MOODS).sort());
  const names = Object.keys(MOODS.cat).sort();
  for (const id of IDS) {
    assert.deepEqual(Object.keys(MOODS[id]).sort(), names, id);
    for (const [mood, p] of Object.entries(MOODS[id]))
      for (const k in p) assert.ok(k in REST, `${id} ${mood} ${k}`);
  }
  const costs = DECOR.filter((d) => d.slot === "friend").map((d) => d.cost);
  assert.deepEqual(costs, [...costs].sort((a, b) => a - b));
  assert.equal(DECOR.find((d) => d.id === "otter").cost, 2400);
  assert.equal(DECOR.find((d) => d.id === "frog").cost, 900);
});

const happenings = {
  rain: () => Object.assign(G, { wx: "rain", wxA: 1 }),
  stars: () => Object.assign(G, { wx: "meteors", wxA: 1 }),
  row: () => (G.row = 1),
  keen: () => hooked(),
  pass: () => startPassing("fisher"),
  // a fish too slack for too long
  lost: () => {
    hooked();
    for (let i = 0; i < 3000 && G.mode === "reel"; i++) game.step(1 / 30);
    assert.equal(G.mode, "wait");
    game.bringUp();
  },
  catch: () => {
    hooked(1);
    Object.assign(G, { sta: 0.01, ten: 0.6 });
    for (let i = 0; i < 3000 && G.mode === "reel"; i++) {
      G.hold = G.ten < 0.6;
      game.step(1 / 30);
    }
    assert.equal(G.mode, "card");
  },
};
const over = {
  rain: () => Object.assign(G, { wx: "clear", wxA: 0 }),
  stars: () => Object.assign(G, { wx: "clear", wxA: 0 }),
  row: () => (G.row = 0),
  keen: () => Object.assign(G, { mode: "idle", cur: null, hook: 0, fish: [] }),
  pass: () => (G.pass = null),
  catch: closeCard,
};
for (const [mood, begin] of Object.entries(happenings))
  test(`each of them takes ${mood} in its own way, and settles again`, () => {
    for (const id of IDS) {
      start(id);
      hush();
      G.t = 0;
      if (mood === "pass") state.S.journal.fisher = { n: 1, loc: 0, at: 0, more: 1, read: 1 };
      tick(1);
      const before = pose();
      begin();
      hushFish(mood);
      tick(mood === "pass" ? 8 : 0.9);
      assert.equal(G.mate.mood, mood, id);
      assert.ok(gap(pose(), before) > 0.3, `${id} hardly moves for ${mood}`);
      over[mood]?.();
      hush();
      for (let i = 0; i < 300 && G.mate.mood === mood; i++) game.step(1 / 30);
      assert.notEqual(G.mate.mood, mood, `${id} goes on about ${mood}`);
    }
  });
function hushFish(mood) {
  if (mood !== "keen" && mood !== "catch") G.fish = [];
}

test("the reaction to a catch waits for the card, and is still there when it closes", () => {
  start("otter");
  hush();
  happenings.catch();
  tick(20);
  assert.equal(UI.open, "card");
  closeCard();
  tick(0.5);
  assert.equal(G.mate.mood, "catch");
  assert.ok(posed().lift > 0.9);
  tick(3);
  assert.notEqual(G.mate.mood, "catch");
});

test("a loss far below is forgotten by the time the boat is back in sight", () => {
  start("cat");
  scene.enterWater(4, true);
  hush();
  G.mode = "wait";
  G.hook = 30;
  G.at = 1;
  G.cam = 900;
  G.mate = null;
  tick(0.1);
  Object.assign(G.mate, { news: "lost", newsT: 2, age: 0 });
  tick(6);
  assert.equal(G.mate.news, "lost");
  tick(8);
  assert.equal(G.mate.news, null);
});

test("left alone they find something to do, and in the end fall asleep", () => {
  for (const id of IDS) {
    start(id);
    const had = new Set();
    tick(240, () => {
      hush();
      had.add(G.mate?.mood);
    });
    for (const m of ["rest", "fuss", "nap"]) assert.ok(had.has(m), `${id} never ${m}s`);
  }
});

test("they face the way the boat rows, and the owl looks toward rare fish", () => {
  for (const id of IDS)
    for (const way of [-1, 1]) {
      start(id);
      hush();
      tick(1.5, () => (G.row = way));
      assert.ok(posed().dir * way > 0.9, id);
      // and still do when there is no further to go
      G.at = way < 0 ? 0 : 1;
      tick(1.5, () => (G.row = way));
      assert.equal(G.vx, 0);
      assert.equal(G.mate.mood, "row", id);
      assert.ok(posed().dir * way > 0.9, id);
    }
  for (const side of [-1, 1]) {
    start("owl");
    hush();
    const o = scene.addFish(false, 4, BY.perch);
    G.fish = [Object.assign(o, { lit: true, life: 99, v: 0 })];
    tick(1.5, () => (o.x = G.hx + side * 130));
    assert.ok(posed().look * side > 0.6);
  }
});

test("a tap is a pat, a hold lowers the line, and a tap anywhere else is as before", () => {
  for (const id of IDS) {
    start(id);
    hush();
    tick(0.2);
    down();
    tick(0.1);
    assert.equal(G.mode, "idle");
    game.release();
    assert.equal(G.mode, "idle");
    assert.equal(G.hook, 0);
    tick(0.5);
    assert.equal(G.mate.mood, "pat");
    assert.ok(gap(posed(), REST) > 0.3);
    tick(2);
    assert.notEqual(G.mate.mood, "pat");
    // a hold
    down();
    tick(0.4);
    assert.equal(G.mode, "lower");
    tick(1);
    assert.ok(G.hook > 3);
    game.release();
    assert.equal(G.mode, "wait");
    assert.equal(G.mate.pat, 0);
  }
  const lowers = (dx, dy) => {
    down(dx, dy);
    assert.equal(G.mode, "lower");
    game.release();
  };
  for (const [dx, dy] of [[40, 0], [-40, 0], [0, 60], [0, -60]]) {
    start("cat");
    hush();
    tick(0.2);
    lowers(dx, dy);
  }
  // nobody there, or no finger
  start();
  lowers(0, 0);
  start("cat");
  G.px = null;
  game.press();
  assert.equal(G.mode, "lower");
});

test("a finger left on it does not lower the line under a page or in another water", () => {
  start("cat");
  hush();
  tick(0.2);
  down();
  UI.open = "map";
  tick(1);
  assert.equal(G.mode, "idle");
  UI.open = null;
  tick(1);
  assert.equal(G.mode, "idle");
  game.release();
  assert.equal(G.mate.pat, 0);
  down();
  scene.enterWater(1, true);
  tick(1);
  assert.equal(G.mode, "idle");
});

// Fish the way a player would, for a few minutes
function trip(friend) {
  const s = start(friend, 7),
    log = [];
  let n = 0;
  Object.assign(G, { passT: 20, bottleT: 1e5 });
  for (let i = 0; i < 30 * 420; i++) {
    if (G.mode === "card" && UI.open === "card") {
      log.push([i, s.coins]);
      closeCard();
    } else if (G.mode === "idle") {
      if (i % 400 < 60) G.row = ++n % 3 ? 1 : -1;
      else {
        G.row = 0;
        G.px = null;
        game.press();
      }
    } else if (G.mode === "lower" && G.hook > 6) game.release();
    else if (G.mode === "bite") game.press();
    else if (G.mode === "reel") G.hold = G.ph !== "run" && G.ten < 0.6;
    game.step(1 / 30);
    if (i % 90 === 0) render();
  }
  return { log, coins: s.coins, sp: s.sp, journal: Object.keys(s.journal), fish: G.fish.map((o) => [o.f.id, o.x, o.d]) };
}
test("a whole trip goes the same with any of them along, or nobody", () => {
  const alone = trip(null);
  assert.ok(alone.log.length > 5, `${alone.log.length} fish`);
  for (const id of IDS) assert.deepEqual(trip(id), alone, id);
});

test("in a picture they are always at rest, whatever is going on", () => {
  const paint = () => {
    drawn = [];
    boat(canvas, 100, 0.6, state.S.wear, 0.6, 60);
    const all = JSON.stringify(drawn);
    drawn = null;
    return all;
  };
  for (const id of IDS) {
    start(id);
    hush();
    tick(1);
    const still = paint();
    G.mate.pose = { ...REST, ...MOODS[id].catch, dir: -1 };
    const o = scene.addFish(false, 4, BY.perch);
    G.fish = [Object.assign(o, { lit: true, x: G.hx + 90 })];
    assert.equal(paint(), still, id);
  }
});

test("with reduced motion the poses change but nothing hops, wags or flaps", () => {
  for (const id of IDS) {
    start(id);
    hush();
    tick(0.2);
    let wag = 0;
    G.mate.news = "catch";
    G.mate.newsT = 2;
    tick(1.5, () => (wag = Math.max(wag, posed().wag)));
    assert.ok(gap(posed(), REST) > 0.3);
    if (calm) assert.equal(wag, 0);
    else if (MOODS[id].catch.wag) assert.ok(wag > 0.5);
  }
});

test("only who is aboard is saved", () => {
  const s = start("cat");
  hush();
  tick(3);
  assert.deepEqual(Object.keys(s).filter((k) => /mate|mood|pat/i.test(k)), []);
  // a save from before there were moods, or from after a companion has gone
  assert.ok(state.adopt({ v: 1, own: ["duck"], wear: { friend: "duck" } }));
  assert.equal(state.S.wear.friend, "duck");
  tick(1);
  assert.equal(G.mate.id, "duck");
  state.S.wear = { friend: "heron" };
  tick(1);
  assert.equal(G.mate, null);
  render();
});

test("in Gear one says hello, and the newcomers can be bought", () => {
  const s = start();
  s.coins = 900;
  s.open = 1;
  const menu = element("gear");
  menu.querySelector = (q) => q === ".boat-preview canvas" && !menu.innerHTML.includes("boat-preview") ? null : element(q);
  UI.shop({ firstElementChild: menu });
  const click = (dataset) => menu.onclick({ target: { closest: () => ({ dataset }) } });
  click({ tab: "Boat" });
  click({ slot: "friend" });
  assert.match(menu.innerHTML, /Marsh frog.*Young otter/s);
  assert.doesNotMatch(menu.innerHTML, /Small owl/);
  const frame = () => {
    drawn = [];
    UI.gear();
    const all = JSON.stringify(drawn.filter(([k]) => k === "ellipse"));
    drawn = null;
    return all;
  };
  click({ preview: "frog" });
  assert.doesNotMatch(menu.innerHTML, /Tap to pat/);
  element(".boat-preview canvas").dataset = {};
  const first = frame();
  for (let i = 0; i < 20; i++) {
    G.t += 1 / 30;
    UI.gear();
  }
  if (!calm) assert.notEqual(frame(), first);
  click({ equip: "" });
  assert.equal(saved.coins, 0);
  assert.equal(saved.wear.friend, "frog");
  assert.match(menu.innerHTML, /Tap to pat/);
  click({ preview: "otter" });
  click({ equip: "" });
  assert.equal(s.wear.friend, "frog");
});

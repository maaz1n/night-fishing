// Run with node --test tests/slope.test.mjs. No server, audio or player storage.
import assert from "node:assert/strict";
import test from "node:test";

let now = 0;
const noop = () => {};
const canvas = new Proxy({}, { get: (o, k) => o[k] ?? (() => canvas) });
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    style: {}, children: [], classList: { toggle: noop, add: noop, remove: noop },
    append: noop, remove: noop, replaceChildren: noop, focus: noop, getContext: () => canvas,
    getBoundingClientRect: () => ({ width: 390, height: 800 }),
    querySelector: element, querySelectorAll: () => [],
  });
  return elements.get(id);
}
Object.assign(globalThis, {
  document: { getElementById: element, createElement: element, querySelector: element },
  matchMedia: () => ({ matches: false }),
  devicePixelRatio: 1, setTimeout: noop, requestAnimationFrame: noop,
});
performance.now = () => now;
Object.defineProperty(globalThis, "localStorage", { value: { getItem: () => null, setItem: noop } });

const state = await import("../js/state.js");
const { G } = state;
const { UI } = await import("../js/ui.js");
const game = await import("../js/game.js");
const scene = await import("../js/scene.js");
const { render } = await import("../js/render.js");
const voyage = await import("../js/voyage.js");
const { FISH, HIDDEN, DAYLIGHT, WATERS, LINE } = await import("../js/data.js");
const { rng } = await import("../js/util.js");
const initial = structuredClone(G);
const ALL = WATERS.map((_, i) => i);

function start(seed = 1, loc = 3) {
  Math.random = rng(seed);
  state.resetSave();
  Object.assign(state.S, { caught: 45, open: 8, loc, told: 9, sound: false, music: false });
  Object.assign(state.S.up, { line: 7, lure: 3, reel: 3, lamp: 3 });
  Object.assign(G, structuredClone(initial), { mode: "idle", up: false, fading: null });
  UI.open = null;
  UI.sayT = 0;
  scene.resize();
  scene.enterWater(loc, true);
}
function tick(seconds, each = noop) {
  for (let i = 0; i < seconds * 30; i++) {
    now += 1000 / 30;
    game.step(1 / 30);
    each();
  }
}
// Put the boat somewhere, with the fish that would be there.
function anchor(at) {
  G.at = at;
  G.fish = [];
  scene.stock(true);
}

// every kind, the hidden ones and the fish of the day too
const kindsOf = (loc) => [...FISH, ...HIDDEN, ...DAYLIGHT].filter((f) => f.w === loc);
// each test that covers every water reports on them one by one
function each(name, fn) {
  test(name, async (t) => {
    for (const loc of ALL) await t.test(WATERS[loc].name, () => fn(loc));
  });
}

each("the sea bed only gets deeper on the way out, and every kind has water it can live in", (loc) => {
  start(1, loc);
  const { slope, homes, floor } = WATERS[loc];
  assert.equal(slope.at(-1)[1], floor);
  let last = 0;
  for (let at = 0; at <= 1; at += 0.02) {
    G.at = at;
    const d = scene.floorAt(G.hx);
    assert.ok(d >= last && d <= floor);
    last = d;
  }
  assert.ok(floor - last < 0.1, `${last}`);
  assert.deepEqual(Object.keys(homes).sort(), kindsOf(loc).map((f) => f.id).sort());
  for (const f of kindsOf(loc)) {
    const [near, far = Infinity] = homes[f.id];
    assert.ok(near < far && far > f.d0 + 0.8 && near <= floor - 0.5, f.id);
    // every sketch can be made: somewhere it lives is deep enough for it, and for the hook to follow
    G.at = 1;
    const deepest = Math.min(floor, far);
    assert.ok(deepest - 0.8 > f.d0, f.id);
  }
});

// the ferry route starts gently again with Moonflower Bay, and ends deepest of all
test("each new water falls away sooner and further than the last", () => {
  const rest = [0, 1, 2, 3, 4, 7];
  for (let i = 1; i < rest.length; i++) {
    const at = (w, u) => (start(1, w), (G.at = u), scene.floorAt(G.hx));
    for (const u of [0, 0.5, 1]) assert.ok(at(rest[i], u) >= at(rest[i - 1], u), `${rest[i]} ${u}`);
  }
});

test("holding an arrow rows the boat from one end to the other in about twelve seconds", () => {
  start();
  G.row = -1;
  tick(8);
  assert.equal(G.at, 0);
  assert.equal(G.vx, 0);
  G.row = 1;
  let t = 0;
  while (G.at < 1 && t < 20) {
    tick(0.1);
    t += 0.1;
  }
  assert.ok(t > 10 && t < 13, `${t}`);
  G.row = 0;
  tick(1);
  assert.equal(G.at, 1);
});

// There used to be over thirty in view at once in Moonflower Bay and Aurora Sound.
each("there is room between the fish, and always a few about", (loc) => {
  let of = 0;
  for (const at of [0, 0.25, 0.5, 0.75, 1]) {
    let seen = 0, n = 0;
    for (let seed = 1; seed <= 4; seed++) {
      start(seed, loc);
      anchor(at);
      tick(10, () => {
        // the busiest screenful, from the surface down
        const ds = G.fish.filter((o) => o.x > 0 && o.x < scene.W).map((o) => o.d);
        seen += Math.max(0, ...ds.map((top) => ds.filter((d) => d >= top && d < top + scene.H / 30).length));
        n++;
      });
    }
    assert.ok(seen / n > 1.5 && seen / n < 24, `${seen / n} at ${at}`);
    of += seen / n / 5;
  }
  assert.ok(of < 18, `${of}`);
});

test("the boat only rows with the line up and nothing open, and everything goes by together", () => {
  for (const set of [() => (G.mode = "wait", G.hook = 6), () => (G.mode = "idle", UI.open = "map")]) {
    start();
    set();
    G.row = 1;
    tick(0.5);
    assert.equal(G.at, 0.5);
  }
  start();
  const fish = scene.addFish(false, 10, FISH.find((f) => f.id === "parrot"));
  Object.assign(fish, { v: 0, x: 200, back: 9 });
  G.fish = [fish]; // with nobody to make way for
  G.row = 1;
  tick(1);
  assert.ok(Math.abs(fish.x - (200 - (G.at - 0.5) * scene.span())) < 1e-6);
  assert.ok(G.at > 0.5);
});

each("each kind is only seen where it lives, and the two ends hold different fish", (loc) => {
  const seenAt = (at) => {
    const n = {};
    for (let seed = 1; seed < 5; seed++) {
      start(seed, loc);
      anchor(at);
      tick(15, () => G.fish.forEach((o) => {
        if (o.x < 0 || o.x > scene.W) return;
        n[o.f.id] = (n[o.f.id] || 0) + 1;
      }));
    }
    return n;
  };
  const shore = seenAt(0), deep = seenAt(1), homes = WATERS[loc].homes;
  assert.ok(Object.keys(shore).length > 0 && Object.keys(deep).length > 3);
  for (const f of kindsOf(loc)) {
    const [near, far = Infinity] = homes[f.id];
    // the right edge of the screen is a little deeper than the boat, and the left one shallower
    G.at = 0;
    if (near > scene.floorAt(scene.W + 20)) assert.ok(!shore[f.id], `${f.id} by the shore`);
    G.at = 1;
    if (far < scene.floorAt(-20)) assert.ok(!deep[f.id], `${f.id} in the deep`);
  }
});

// the top of it used to be Tile Bream and nothing else
test("wherever the boat is in Sunken City, more than one kind lives at each depth", () => {
  start(1, 6);
  for (let at = 0; at <= 1; at += 0.05) {
    G.at = at;
    const low = Math.min(56, scene.floorAt(G.hx) - 0.8);
    for (let d = 6; d < low; d += 1) {
      const kinds = FISH.filter(
        (f) => f.w === 6 && f.r < 3 && d >= f.d0 && d <= f.d1 && !scene.homeward(f, G.hx),
      );
      assert.ok(kinds.length > 1, `${d} m at ${at.toFixed(2)}: ${kinds.map((f) => f.id)}`);
    }
  }
});

each("neither the hook nor a fish ends up inside the sea bed", (loc) => {
  for (let seed = 1; seed <= 5; seed++) {
    start(seed, loc);
    anchor((seed - 1) / 4);
    G.mode = "wait";
    G.hook = 2;
    G.hold = true;
    G.holdT = 1;
    const check = () => {
      // it can be a frame behind the line as that runs out
      assert.ok(G.hook <= scene.floorAt(G.hk) + 0.05, `hook ${G.hook} at ${G.at}`);
      for (const o of G.fish)
        if (!["hooked", "come"].includes(o.st))
          assert.ok(o.d <= scene.floorAt(o.x) - (scene.walks(o.f) ? 0.15 : 0.45), `${o.f.id} ${o.d}`);
      if (G.mode === "bite") game.press();
    };
    tick(30, check);
    if (UI.open) UI.close();
    Object.assign(G, { mode: "idle", hook: 0, hold: false, cur: null, row: seed % 2 ? 1 : -1 });
    G.fish = G.fish.filter((o) => o.st === "swim");
    tick(8, check);
    render();
  }
});

each("a fish comes along at any depth, anywhere", (loc) => {
  for (const at of [0, 0.25, 0.5, 0.75, 1]) {
    for (let k = 0; k < 6; k++) {
      start(k + 1, loc);
      anchor(at);
      // the ferry waters' own finds and lights are tested with the ferry
      G.wayT = G.relicT = 999;
      G.mode = "wait";
      G.hook = 2 + ((scene.reach() - 2) * k) / 5;
      let t = 0;
      while (G.mode === "wait" && t < 60) {
        tick(0.2);
        t += 0.2;
        if (G.mode === "watch") break;
      }
      assert.ok(["bite", "watch"].includes(G.mode), `nothing bit ${G.hook} m down at ${at}`);
    }
  }
});

each("the legend waits in its own water until the boat gets there", (loc) => {
  start(1, loc);
  anchor(0);
  scene.setWx(WATERS[loc].legend);
  const big = G.fish.find((o) => o.legend);
  tick(12);
  assert.ok(G.fish.includes(big) && big.x > scene.W);
  G.row = 1;
  let seen = 0;
  tick(30, () => {
    if (big.x > 0 && big.x < scene.W) seen++;
  });
  assert.ok(G.fish.includes(big) && seen > 60, `${seen}`);
  scene.setWx("clear");
  tick(90);
  assert.ok(!G.fish.includes(big));
});

test("every water can be started with the line it is reached with", () => {
  start(1, 0);
  state.S.up.line = 0;
  assert.ok(scene.reach() >= 8 && scene.reach() <= LINE[0]);
});

test("rustles, flowers and windows turn up where the hook can reach, wherever the boat is", () => {
  const got = { 1: 0, 5: 0, 6: 0 };
  for (const loc of [1, 5, 6])
    for (const at of [0, 0.3, 0.6, 1])
      for (let seed = 1; seed <= 4; seed++) {
        start(seed, loc);
        anchor(at);
        G.fish = [];
        G.mode = "wait";
        G.hook = Math.min(scene.reach(), 3 + seed * 5);
        G.rusT = G.wayT = 0;
        G.relicT = 999;
        tick(0.1);
        const it = G.rus || G.bloom || G.win;
        assert.ok(it, `${loc} ${at}`);
        assert.ok(it.d < scene.reach(), `${loc} ${at} ${it.d}`);
        if (loc === 1) assert.ok(it.d < scene.floorAt(game.stands().find((s) => s.k === it.k).x));
        if (loc === 5) assert.ok(it.d < scene.floorAt(it.x) && it.x > -20 && it.x < scene.W + 20);
        if (loc === 6) assert.ok(it.d < scene.floorAt(voyage.houseX(it.n)));
        got[loc]++;
        render();
      }
  assert.deepEqual(got, { 1: 16, 5: 16, 6: 16 });
});

test("a fish fades in and out of the reeds, and never changes all at once", () => {
  start(1, 1);
  anchor(0.6);
  const { x } = game.stands().find((s) => s.x > 60),
    o = scene.addFish(true, 4, FISH.find((f) => f.id === "tetra"), x - 120);
  G.fish = [o];
  Object.assign(o, { dir: 1, v: 30 });
  let last, most = 0;
  const watch = () => {
    if (last !== undefined) assert.ok(Math.abs(o.cover - last) < 0.07, `${last} ${o.cover}`);
    most = Math.max(most, (last = o.cover));
  };
  tick(4, watch);
  assert.ok(most > 0.9);
  // one that turns to the hook while hidden
  Object.assign(o, { x, v: 0, vx: 0 });
  tick(2);
  last = o.cover;
  assert.ok(last > 0.9);
  o.st = "come";
  G.hook = 4;
  tick(3, watch);
  assert.ok(o.cover < 0.05);
});

test("the hanging lantern comes up with the sea bed as the boat rows in", () => {
  start(1, 6);
  G.at = 1;
  G.hang = { d: 40, a: 1 };
  G.row = -1;
  tick(14);
  assert.equal(G.at, 0);
  assert.ok(G.hang.d < scene.floorAt(G.hx));
});

// Let the wanted light open near the hook, and hand it over
function lit(loc, seed) {
  start(seed, loc);
  G.fish = [];
  G.wayT = 0;
  tick(1);
  return G.bloom || G.win;
}
test("lights, finds and the lit shoal stay where they are in the water as the boat rows by", () => {
  for (const loc of [5, 6])
    for (const way of [-1, 1]) {
      const it = lit(loc, 3);
      G.relic = { id: "r_coins", d: 9, l: 99, s: 1, x: G.hk + 13 };
      G.parade = { t: 0, d: 6, x: 0 };
      const at = () => [
          G.relic.x,
          G.parade.x,
          ...(loc === 5 ? [it.x, it.px] : [voyage.houseX(it.n)]),
        ],
        was = at(),
        from = scene.offset(),
        r = it.r;
      G.row = way;
      tick(1.5);
      const gone = scene.offset() - from;
      assert.ok(Math.abs(gone) > 80);
      at().forEach((x, i) => assert.ok(Math.abs(was[i] - gone - x) < 1e-6, `${loc} ${i}`));
      assert.equal(it.r, r);
    }
});

test("a flower, a window or a find only answers a hook that is in its light", () => {
  for (const [loc, away] of [[5, 200], [6, 0], [7, 120]])
    for (const near of [true, false]) {
      const it = lit(loc, 3);
      G.fish = [];
      G.wayT = G.relicT = 999;
      G.mode = "wait";
      G.hook = loc < 7 ? it.d + 1.5 : 8;
      if (loc === 5) it.px = G.hk + (near ? 0 : away);
      if (loc === 6) {
        // a boat on the far side of the house is in the dark
        if (!near) it.n += it.s ? -2 : 2;
        assert.equal(voyage.beam(it, G.hk) > 0, near);
      }
      if (loc === 7) {
        G.rib = { b: 30, d: 30, p: 0 };
        G.relic = { id: "r_coins", d: 8, l: 99, s: 1, x: G.hk + (near ? 13 : away) };
      }
      const tip = voyage.wayTip();
      assert.equal(/row to it/.test(tip), !near, tip);
      if (loc === 6) {
        tick(0.1);
        game.raiseOn();
      }
      tick(1.6);
      assert.equal(loc === 7 ? !G.relic : !!it.done, near, `${loc} ${near}`);
      render();
    }
});

test("nothing lights up while the boat is rowing, and what is left behind goes out", () => {
  start(1, 5);
  G.row = 1;
  tick(0.5);
  G.wayT = G.relicT = 0;
  tick(2);
  assert.ok(!G.bloom && !G.relic);
  G.row = 0;
  tick(3);
  assert.ok(G.bloom && G.relic);
  G.row = -1;
  tick(8);
  assert.ok(!G.bloom && !G.relic);
});

test("a bottle stays in the water as the boat rows, but is never lost", () => {
  start(1, 0);
  for (const way of [1, -1, 1]) {
    G.bottle = { x: 320, to: 320 };
    G.row = way;
    tick(0.7);
    const x = G.bottle.x;
    assert.ok((320 - x) * way > 25);
    G.row = 0;
    tick(1);
    const rest = G.bottle.x;
    tick(0.5);
    assert.ok(Math.abs(rest - G.bottle.x) < 12);
    G.row = way;
    tick(9);
    G.row = 0;
    tick(25);
    assert.ok(G.bottle.x > 10 && G.bottle.x < scene.W - 10, `${G.bottle.x}`);
    assert.ok(G.bottle.x < 60 || G.bottle.x > G.hx + 30, `${G.bottle.x}`);
    G.at = 0.5;
  }
});

test("the rower puts the rod down for the oars, sits facing back, and picks it up again to fish", () => {
  for (const way of [-1, 1]) {
    start();
    assert.equal(G.oar, 0);
    G.row = way;
    tick(1);
    assert.ok(G.oar > 0.95);
    assert.ok(G.face * way < -0.95);
    // the blade is under water while it is pulled, and clear of it on the way back
    let pulled = 0, back = 0, last = game.stroke();
    tick(2.6, () => {
      const s = game.stroke(), y = game.LOCK[1] + s.blade[1];
      if (s.x > last.x) {
        pulled++;
        assert.ok(y > 8, `${y}`);
      } else if (Math.abs(s.x) < 0.5) {
        back++;
        assert.ok(y < 4, `${y}`);
      }
      last = s;
      render();
    });
    assert.ok(pulled > 20 && back > 8);
    // straight into a cast
    G.row = 0;
    G.cool = 0;
    game.press();
    tick(0.7);
    assert.equal(G.mode, "lower");
    assert.ok(G.oar < 0.05 && G.face > 0.95);
  }
});

test("a hook that a current holds against the reef hangs still, clear of the rock", () => {
  for (const at of [0.44, 0.47, 0.5]) for (const up of [0.7, 1.4, 2]) {
    start(3);
    anchor(at);
    G.mode = "wait";
    G.hook = scene.reach() - up;
    if (game.current(G.hook) > -0.3) continue;
    let was = null, held = 0;
    for (let i = 0; i < 120 * 6; i++) {
      G.fish = [];
      G.cur = null;
      G.wait = 0;
      now += 1000 / 120;
      game.step(1 / 120);
      assert.ok(G.drift === 0 || scene.floorAt(G.hk) >= G.hook + 0.6 - 1e-6);
      if (i > 360) {
        if (was !== null) assert.ok(Math.abs(G.hk - was) < 0.1, `it jumped ${G.hk - was} at ${at}, ${up}`);
        if (G.drift < 0) held++;
      }
      was = G.hk;
    }
    assert.ok(held > 300, "the current pushes it in");
  }
});

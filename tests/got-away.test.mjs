// The One That Got Away. Run with node --test tests/got-away.test.mjs. No browser, audio or storage.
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
let stored = null;
Object.assign(globalThis, {
  document: { getElementById: element, createElement: element, querySelector: element },
  matchMedia: () => ({ matches: false }), devicePixelRatio: 1, setTimeout: noop, requestAnimationFrame: noop,
});
Object.defineProperty(globalThis, "localStorage", {
  value: { getItem: () => null, setItem: (_, v) => (stored = JSON.parse(v)) },
});

const state = await import("../js/state.js");
const { G } = state;
const { UI } = await import("../js/ui.js");
const game = await import("../js/game.js");
const scene = await import("../js/scene.js");
const myths = await import("../js/myths.js");
const { smallTalk } = await import("../js/small-talk.js");
const { rng } = await import("../js/util.js");
const { BY, FISH, LEVELS, WATERS } = await import("../js/data.js");
const initial = structuredClone(G);
let cards = [];
UI.card = (e) => cards.push(e);

// hooks: how many it has taken already
function start({ loc = 0, seed = 1, level = "normal", hooks = 0, wait = 0, landed = 0 } = {}) {
  Math.random = rng(seed);
  state.resetSave();
  const s = state.S;
  Object.assign(s, { letters: 9, open: 8, sent: 3, mus: 99, loc, caught: 60, coins: 500, level, sound: false, music: false, vibrate: false });
  Object.assign(s.up, { line: 7, lure: 4, reel: 4, lamp: 4 });
  s.turn = { wait, who: wait ? "" : "gotaway", late: 0, bag: wait ? ["gotaway"] : [] };
  s.one = { hooks: Array.from({ length: hooks }, (_, w) => ({ w, at: 1e12 })), more: 0 };
  if (landed) s.sp.gotaway = { n: landed, best: 200, w: 1 };
  Object.assign(G, structuredClone(initial), { mode: "idle", note: null, fading: null });
  UI.open = null;
  UI.sayT = 0;
  cards = [];
  scene.resize();
  scene.enterWater(loc, true);
  G.at = 0.8;
  // nothing else goes by
  Object.assign(G, { wxT: 1e6, moonT: 1e6, passT: 1e6, bottleT: 1e6, roadT: 1e6, nookT: 1e6, relicT: 1e6 });
  return s;
}
// Every frame until it returns true, for this long at most. Returns how long that took, or null.
function until(done, seconds, each) {
  for (let i = 0; i < seconds * 60; i++) {
    if (done()) return i / 60;
    each?.();
    game.step(1 / 60);
  }
  return done() ? seconds : null;
}
const it = () => G.fish.find((o) => o.f.id === "gotaway");
const wait = (depth = 14) => Object.assign(G, { mode: "wait", hook: depth, wait: 0, hold: false });
const bites = (depth) => {
  wait(depth);
  return until(() => G.mode === "bite" && G.cur?.f.id === "gotaway", 25);
};
// Somebody who takes a quarter of a second to see what is going on
function angler() {
  const past = [];
  return () => {
    past.push([G.ph, G.ten]);
    const [k, ten] = past.length > 15 ? past.shift() : [null, 0.5];
    if (G.mode !== "reel") return;
    if (k === "run") G.hold = false;
    else if (ten < 0.64) G.hold = true;
    else if (ten > 0.72) G.hold = false;
  };
}
const over = () => G.mode !== "reel";

test("it comes after a number of catches, and only to a hook that is deep enough", () => {
  const s = start({ wait: 6 });
  wait();
  until(() => false, 6);
  assert.ok(!it());
  for (let k = 0; k < 9; k++) myths.oneFewer();
  assert.ok(myths.turnOf("gotaway"));
  start();
  wait(6);
  until(() => false, 6);
  assert.ok(!it(), "too near the surface");
  start();
  wait(9);
  until(() => false, 1);
  assert.ok(it());
});

test("the others clear off, and it goes round the line and bites, in every water", () => {
  for (const loc of WATERS.keys()) {
    start({ loc, seed: loc + 1 });
    wait();
    assert.ok(until(it, 2) != null);
    assert.match(UI.say, /cleared off/);
    const o = it(),
      sides = new Set();
    let near = 0;
    const took = until(() => G.mode === "bite", 25, () => {
      sides.add(o.x < G.hk);
      assert.ok(o.d < scene.floorAt(o.x) + 0.01);
      if (G.visit?.t > 3) near = Math.max(near, G.fish.filter((q) => q !== o && Math.hypot(q.x - G.hk, (q.d - G.hook) * 30) < 60).length);
    });
    assert.ok(took > 4 && took < 17, `${loc} ${took}`);
    assert.equal(G.cur, o);
    assert.equal(sides.size, 2);
    assert.ok(near <= 2, `${loc} ${near}`);
  }
});

test("moving the hook does not put it off, and a bite nobody answers is not its last", () => {
  start({ seed: 4 });
  wait();
  until(() => G.visit?.t > 3, 9);
  game.raiseOn();
  until(() => G.hook < 11, 5);
  game.raiseOff();
  // nor does moving it from under its nose
  assert.ok(until(() => G.cur?.at, 25) != null);
  game.raiseOn();
  until(() => false, 0.8);
  game.raiseOff();
  assert.ok(until(() => G.mode === "bite", 25) != null);
  const o = it();
  assert.ok(until(() => G.mode === "wait", 4) != null);
  assert.ok(until(() => G.mode === "bite", 25) != null);
  assert.equal(G.cur, o);
});

test("a legend does not come to look while it is about, nor does a lift bring anything else", () => {
  for (const loc of WATERS.keys()) {
    const s = start({ loc, seed: loc + 2 }),
      legend = FISH.find((f) => f.w === loc && f.r === 3);
    s.signs[legend.id] = 1;
    wait();
    assert.ok(until(() => G.visit?.t > 1, 9) != null);
    const o = it(),
      other = scene.addFish(false, G.hook, legend);
    Object.assign(other, { legend: true, spied: true, x: G.hk + 60 });
    game.raiseOn();
    until(() => false, 0.6);
    game.raiseOff();
    assert.ok(until(() => G.mode === "bite", 25, () => {
      assert.ok(!G.cur || G.cur === o, `${loc}`);
      assert.doesNotMatch(UI.say, /stopped to look|Here it comes\./);
    }) != null, `${loc}`);
    assert.equal(G.cur, o);
  }
});

test("it has been met once it swims into the picture, hooked or not", () => {
  const s = start();
  wait();
  until(it, 2);
  assert.ok(!myths.met(BY.gotaway));
  assert.ok(until(() => myths.met(BY.gotaway), 9) != null);
  assert.ok(it().x > 0 && it().x < scene.W);
  assert.equal(s.one.hooks.length, 0);
  assert.equal(stored.signs.gotaway, 1);
});

test("bring the line up and it goes, and comes back to the next one", () => {
  const s = start();
  for (const mode of ["wait", "bite"]) {
    wait();
    until(() => (mode === "bite" ? G.mode === mode : G.visit?.t > 3), 25);
    game.bringUp();
    const o = it();
    assert.ok(until(() => !G.fish.includes(o), 60) != null);
    assert.equal(G.visit, null);
    assert.equal(s.one.hooks.length, 0);
    assert.ok(myths.turnOf("gotaway"), "it is still its turn");
  }
  assert.ok(bites() != null);
});

test("it gets away three times whatever anybody does, and comes further up each time", () => {
  const hands = {
    good: angler,
    tight: () => () => (G.hold = Math.floor(G.t * 4) % 4 !== 0),
  };
  for (const level of Object.keys(LEVELS))
    for (const [name, make] of Object.entries(hands)) {
      const s = start({ level, seed: 3 }),
        said = [],
        top = [];
      for (let n = 0; n < 3; n++) {
        s.turn = { wait: 0, who: "gotaway", late: 0, bag: [] };
        assert.ok(bites() != null);
        game.setHook();
        const from = G.hook;
        let high = from;
        assert.ok(until(over, 170, ((hand) => () => (hand(), (high = Math.min(high, G.hook)), assert.ok(!/snapped|threw|shook/.test(UI.say))))(make())) != null, `${level} ${name} ${n}`);
        top.push(high / from);
        said.push(UI.say);
        assert.equal(s.one.hooks.length, n + 1);
        assert.equal(stored.one.hooks.length, n + 1);
        assert.ok(s.turn.wait >= 35 && s.turn.wait <= 50);
        assert.equal(G.mode, "raise");
        assert.ok(until(() => !it(), 60) != null, "it leaves");
      }
      assert.deepEqual(said, ["The line is gone. So is the hook.", "It has two of yours now.", "It will be back. So will you."]);
      assert.ok(top[0] > 0.7 && top[1] < 0.55 && top[1] > 0.4 && top[2] < 0.25, top.join());
      // nothing is lost but the hooks
      assert.equal(cards.length, 0);
      assert.equal(s.coins, 500);
      assert.equal(s.caught, 60);
    }
});

test("it never jumps, and keeps off the bottom and the rocks, all the way out of the picture", () => {
  // holds on too long now and then, so the line slips
  const heavy = () => (G.hold = Math.floor(G.t * 1.2) % 5 !== 0);
  let slips = 0;
  for (const loc of WATERS.keys())
    for (let hooks = 0; hooks < 3; hooks++) {
      start({ loc, hooks, seed: 3 });
      assert.ok(bites(Math.min(29, scene.reach())) != null);
      game.setHook();
      const at = `${loc} ${hooks}`;
      let was = null,
        ten = G.ten,
        slipping = false,
        away = false;
      until(() => !it(), 90, () => {
        const o = it();
        if (was) {
          const far = Math.hypot(o.x - was.x, (o.d - was.d) * 30);
          assert.ok(far < 14, `${at} moved ${far}`);
          assert.ok(Math.abs(o.rot - was.rot) < 0.2, `${at} turned ${was.rot} to ${o.rot}`);
        }
        if (G.mode === "reel") assert.ok(Math.abs(G.ten - ten) < 0.1, `${at} line ${ten} to ${G.ten}`);
        if (G.slip > 0 && !slipping) slips++;
        if (G.part?.go || o.st === "away") assert.ok(o.d < scene.floorAt(o.x) - 1, `${at} in the ground`);
        away ||= o.st === "away";
        was = { x: o.x, d: o.d, rot: o.rot };
        ten = G.ten;
        slipping = G.slip > 0;
        heavy();
      });
      assert.ok(away, at);
    }
  assert.ok(slips > 5, `${slips}`);
});

test("the fourth time it can be landed", () => {
  for (const level of ["easy", "normal"]) {
    const s = start({ level, hooks: 3 });
    assert.ok(bites() != null);
    game.setHook();
    assert.equal(G.part, null);
    until(() => cards.length > 0, 120, angler());
    assert.equal(cards[0]?.f.id, "gotaway");
    assert.ok(cards[0].isNew && cards[0].pay > 2 * 34);
    assert.equal(s.one.hooks.length, 3);
    assert.ok(s.turn.wait >= 35 && s.turn.wait <= 50);
  }
});

test("lose the fourth and it is more tired the next time", () => {
  const s = start({ hooks: 3 });
  const tired = [];
  for (let k = 0; k < 3; k++) {
    s.turn = { wait: 0, who: "gotaway", late: 0, bag: [] };
    assert.ok(bites() != null);
    game.setHook();
    tired.push(G.sta);
    Object.assign(G, { ten: 1, hold: true, strain: 99 });
    assert.ok(until(over, 3) != null);
    assert.match(UI.say, /snapped/);
    assert.equal(s.one.more, k + 1);
    assert.equal(s.one.hooks.length, 3);
    until(() => !it(), 60);
  }
  assert.ok(tired[0] > tired[1] && tired[1] > tired[2]);
});

test("once landed it still comes, bigger, and the story grows faster", () => {
  const size = (landed) => {
    start({ hooks: 3, landed });
    wait();
    until(it, 3);
    return it().q;
  };
  assert.ok(size(0) < size(2) && size(2) < size(5));
  const s = start({ hooks: 3, landed: 1 }),
    tell = (n) => parseFloat(myths.told({ n, best: 200 }));
  assert.ok(tell(1) > 2 && tell(2) > tell(1) && tell(6) > tell(2));
  assert.equal(myths.told({ n: 40, best: 200 }), "longer than the harbour");
  bites();
  game.setHook();
  until(() => cards.length > 0, 120, angler());
  assert.match(cards[0].tale.text, /museum/);
  assert.equal(s.sp.gotaway.n, 2);
});

test("people talk about it until it has been landed", () => {
  const hear = (landed) => {
    start({ landed });
    const all = new Set();
    for (let k = 0, said = []; k < 400; k++)
      for (const { text } of smallTalk({ id: "perch", personality: "Shy" }, [true, false], said, myths.rumours(noop))) all.add(text);
    return [...all].join("\n");
  };
  assert.match(hear(0), /hold on to your rod/);
  assert.doesNotMatch(hear(1), /hold on to your rod/);
});

test("older saves are given what it needs", () => {
  start();
  for (const one of [undefined, {}, { wait: 2 }]) {
    const old = { ...JSON.parse(JSON.stringify(state.S)), one };
    assert.ok(state.adopt(old));
    assert.deepEqual(state.S.one, { hooks: [], more: 0 });
  }
  assert.ok(BY.gotaway.myth);
});

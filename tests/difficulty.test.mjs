// Run with node --test tests/difficulty.test.mjs. No server, audio or player storage.
import assert from "node:assert/strict";
import test from "node:test";

let now = 0, stored = null;
const noop = () => {};
const canvas = new Proxy({}, { get: (o, k) => o[k] ?? (() => canvas) });
const elements = new Map();
function element(id) {
  if (!elements.has(id)) {
    const attrs = {};
    elements.set(id, {
      style: {}, dataset: {}, children: [], attrs, classList: { toggle: noop, add: noop, remove: noop },
      setAttribute: (k, v) => { attrs[k] = String(v); },
      append: noop, replaceChildren: noop, focus: noop, getContext: () => canvas,
      getBoundingClientRect: () => ({ width: 390, height: 800 }),
      querySelector: element,
      // the difficulty buttons, read back from the markup
      querySelectorAll(q) {
        if (q !== "[data-level]") return [];
        return [...this.innerHTML.matchAll(/data-level="(\w+)" aria-pressed="(\w+)"/g)].map((m) => {
          const b = element("level-" + m[1]);
          b.dataset.level = m[1];
          b.attrs["aria-pressed"] = m[2];
          return b;
        });
      },
      get firstChild() { return element(id + ">first"); },
    });
  }
  return elements.get(id);
}
Object.assign(globalThis, {
  document: { getElementById: element, createElement: element, querySelector: element },
  matchMedia: () => ({ matches: false }),
  devicePixelRatio: 1, setTimeout: noop, requestAnimationFrame: noop,
});
performance.now = () => now;
Object.defineProperty(globalThis, "localStorage", {
  value: { getItem: () => null, setItem: (_, value) => { stored = JSON.parse(value); } },
});

const state = await import("../js/state.js");
const { G } = state;
const { UI } = await import("../js/ui.js");
const game = await import("../js/game.js");
const scene = await import("../js/scene.js");
const { BY, LEVELS, styleOf } = await import("../js/data.js");
const { rng } = await import("../js/util.js");
const initial = structuredClone(G);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

// A fish at the hook, about to bite.
function start(level) {
  Math.random = rng(1);
  state.resetSave();
  Object.assign(state.S, { caught: 45, sound: false, music: false });
  if (level) state.S.level = level;
  Object.assign(G, structuredClone(initial));
  UI.open = null;
  scene.resize();
  scene.enterWater(0, true);
  const fish = scene.addFish(false, 8, BY.sprat);
  Object.assign(fish, { st: "come", at: true, q: 0.5 });
  Object.assign(G, { mode: "wait", hook: 8, fish: [fish], cur: fish, nibLeft: 0, nibT: 0 });
}
function tick() {
  now += 1000 / 60;
  game.step(1 / 60);
}
// Seconds until the bite is over, one way or the other.
function biteTime() {
  tick();
  assert.equal(G.mode, "bite");
  let t = 0;
  while (G.mode === "bite") {
    tick();
    t += 1 / 60;
  }
  return t;
}

test("new, old and damaged saves play at Normal, and a chosen level is kept", () => {
  start();
  assert.equal(state.S.level, "normal");
  const old = structuredClone(state.S);
  delete old.level;
  for (const save of [old, ...["impossible", "toString", null, 3].map((level) => ({ ...old, level }))]) {
    state.S.level = "hard";
    state.adopt(save);
    assert.equal(state.S.level, "normal");
  }
  state.adopt({ ...old, level: "hard" });
  assert.equal(state.S.level, "hard");
});

test("saves with the old Easy hook or Calm line switch on move to Easy", () => {
  start();
  const old = structuredClone(state.S);
  for (const on of [{ gentle: true, calm: false }, { gentle: false, calm: true }]) {
    state.adopt({ ...old, level: "hard", ...on });
    assert.equal(state.S.level, "easy");
    assert.ok(!("gentle" in state.S) && !("calm" in state.S));
    // a level picked afterwards is kept
    state.adopt({ ...structuredClone(state.S), level: "hard" });
    assert.equal(state.S.level, "hard");
  }
  state.adopt({ ...old, level: "hard", gentle: false, calm: false });
  assert.equal(state.S.level, "hard");
});

test("Normal keeps the original numbers", () => {
  const { bite, pull, give, stamina } = LEVELS.normal;
  assert.deepEqual([bite, pull, give, stamina], [2.3, 1, 1, 1]);
  start();
  near(game.snapAt(), 0.8);
  near(game.slackAt(), 2);
  state.S.caught = 0;
  near(game.snapAt(), 0.8 * 1.8);
  near(game.slackAt(), 3.2);
});

test("each level changes the bite, the pull, the line and the fish's stamina", () => {
  const got = {};
  for (const level of Object.keys(LEVELS)) {
    start(level);
    const t = biteTime();
    assert.equal(G.mode, level === "easy" ? "reel" : "wait");
    assert.ok(Math.abs(t - LEVELS[level].bite) < 0.05, `${level} ${t}`);

    start(level);
    game.setHook();
    G.hold = true;
    const ten = G.ten;
    tick();
    got[level] = { pull: G.ten - ten, tired: 1 - G.sta, snap: game.snapAt(), slack: game.slackAt() };
  }
  const { easy, normal, hard } = got;
  assert.ok(easy.pull < normal.pull && normal.pull < hard.pull);
  for (const k of ["tired", "snap", "slack"])
    assert.ok(easy[k] > normal[k] && normal[k] > hard[k], k);
});

test("Easy never loses a fish, and the line slips when it is too tight", () => {
  for (const hold of [true, false]) {
    start("easy");
    game.setHook();
    let slipped = false;
    for (let i = 0; i < 60 * 20 && G.mode === "reel"; i++) {
      G.hold = hold;
      tick();
      slipped ||= G.slip > 0;
    }
    assert.ok(["reel", "card"].includes(G.mode), G.mode);
    assert.equal(slipped, hold);
  }
});

// A fish on the line that has just begun a move, with nothing else about to happen.
function fighting(level, id, move) {
  start(level);
  Object.assign(G.cur, { f: BY[id] });
  G.hook = 8;
  game.setHook();
  Object.assign(G, { seq: [move], q: 0, tugT: 0, ten: 0.5 });
  tick();
  assert.equal(G.ph, move);
}

test("on Hard a misread move slips the hook, and the last slip loses the fish", () => {
  fighting("hard", "sprat", "run");
  const [marks] = LEVELS.hard.slips;
  assert.equal(game.slipsAt(), marks);
  let t = 0;
  while (G.mode === "reel" && t < 10) {
    Object.assign(G, { hold: true, ten: 0.6, strain: 0 }); // never too tight
    const { slips } = G;
    tick();
    t += 1 / 60;
    if (G.slips > slips && G.mode === "reel") assert.match(UI.say, /^The hook slipped\. Let go when it runs/);
  }
  assert.equal(G.mode, "wait");
  assert.equal(G.cur, null);
  assert.match(UI.say, /^It threw the hook\. Let go when it runs/);
  assert.equal(state.S.away, 1);
});

test("a move read in time never slips the hook, and only Hard has slips", () => {
  fighting("hard", "sprat", "run");
  for (let t = 0; t < LEVELS.hard.late - 0.05; t += 1 / 60) {
    Object.assign(G, { hold: true, ten: 0.6, strain: 0 });
    tick();
  }
  G.hold = false;
  while (G.ph) tick();
  assert.equal(G.slips, 0);
  for (const level of ["easy", "normal"]) {
    fighting(level, "sprat", "run");
    for (let i = 0; i < 120; i++) {
      Object.assign(G, { hold: true, ten: 0.6, strain: 0 });
      tick();
    }
    assert.equal(G.slips, 0);
    assert.equal(game.slipsAt(), 0);
    assert.equal(G.mode, "reel");
  }
});

test("a better reel helps the line less on Hard", () => {
  const gain = (level) => {
    start(level);
    const before = game.snapAt();
    state.S.up.reel = 7;
    return game.snapAt() - before;
  };
  assert.ok(gain("hard") < gain("normal") * 0.3);
  const tighten = (level, reel) => {
    fighting(level, "sprat", "run");
    state.S.up.reel = reel;
    G.hold = true;
    const { ten } = G;
    tick();
    return G.ten - ten;
  };
  assert.ok(tighten("hard", 7) > tighten("normal", 7) * 1.4);
});

test("only rare fish and legends on Hard mix up their moves and find a second wind", () => {
  const usual = styleOf(BY.twin).seq.join();
  for (const [level, id, wild] of [
    ["hard", "twin", true],
    ["normal", "twin", false],
    ["easy", "twin", false],
    ["hard", "sprat", false],
  ]) {
    start(level);
    G.cur.f = BY[id];
    game.setHook();
    const orders = new Set();
    for (let i = 0; i < 20; i++) {
      Object.assign(G.cur, { st: "come" });
      game.setHook();
      orders.add(G.seq.join());
      assert.deepEqual([...G.seq].sort(), [...styleOf(BY[id]).seq].sort());
    }
    assert.equal(orders.size > 1, wild, `${level} ${id}`);
    if (id === "twin" && !wild) assert.deepEqual([...orders], [usual]);
    // tired out and nearly at the boat
    Object.assign(G, { sta: 0, hook: G.hookedAt * 0.44, ten: 0.6 });
    tick();
    assert.equal(G.sta > 0.5, wild, `${level} ${id}`);
    // it only happens once
    G.sta = 0;
    tick();
    assert.equal(G.sta, 0);
  }
});

test("a level picked in Settings is saved and survives starting over", () => {
  start();
  G.mode = "idle";
  UI.show("set");
  assert.equal(element("level-normal").attrs["aria-pressed"], "true");
  element("level-hard").onclick();
  assert.equal(stored.level, "hard");
  assert.equal(element("level-hard").attrs["aria-pressed"], "true");
  assert.equal(element("level-normal").attrs["aria-pressed"], "false");
  assert.equal(element("lvT").textContent, LEVELS.hard.text);
  state.S.coins = 500;
  element("rs").firstChild.onclick();
  element("rY").onclick();
  assert.equal(state.S.coins, 0);
  assert.equal(stored.level, "hard");
});

// The Moonlit Sketchbook.
import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";

let saved;
const noop = () => {};
const canvas = new Proxy({}, { get: (o, k) => o[k] ?? (() => canvas) });
const elements = new Map();
function element(id) {
  if (!elements.has(id)) {
    const on = new Set();
    elements.set(id, {
      style: {}, children: [], dataset: {},
      classList: {
        toggle: (k, v) => (v ? on.add(k) : on.delete(k)), add: (k) => on.add(k),
        remove: (k) => on.delete(k), contains: (k) => on.has(k),
      },
      append: noop, remove: noop, replaceChildren: noop, focus: noop, getContext: () => canvas,
      getBoundingClientRect: () => ({ width: 390, height: 800 }),
      querySelector: element, querySelectorAll: () => [],
      addEventListener: noop, scrollBy: noop, closest: () => null, offsetLeft: 0, clientWidth: 390,
    });
  }
  return elements.get(id);
}
Object.assign(globalThis, {
  document: { getElementById: element, createElement: element, querySelector: element },
  matchMedia: () => ({ matches: false }),
  devicePixelRatio: 1, setTimeout: noop, requestAnimationFrame: noop,
});
Object.defineProperty(globalThis, "localStorage", {
  value: { getItem: () => null, setItem: (_, value) => { saved = JSON.parse(value); } },
});

const state = await import("../js/state.js");
const { G } = state;
const { UI } = await import("../js/ui.js");
const game = await import("../js/game.js");
const scene = await import("../js/scene.js");
const mastery = await import("../js/mastery.js");
const { BY, HIDDEN, litOf } = await import("../js/data.js");
const { rng } = await import("../js/util.js");
const initial = structuredClone(G);
let S;

beforeEach(() => {
  Math.random = rng(5);
  state.resetSave();
  S = state.S;
  Object.assign(G, structuredClone(initial), { mode: "idle", note: null, fading: null });
  Object.assign(UI, { open: null, sayT: 0, wish: "", wishAt: null, leafed: null });
  Object.assign(S, { caught: 50, rowed: 1, raised: 1, sound: false, music: false });
  scene.resize();
  scene.enterWater(0, true);
});
const page = (f, more = {}) => (S.sp[f.id] = { n: 10, best: f.c1, m: f.r < 3 ? 1 : 0, w: 1, ...more });
const tick = (n = 1) => { while (n--) game.step(1 / 30); };
function land(f, q) {
  UI.open = null;
  G.mode = "reel";
  G.cur = { f, q, x: 0, d: 0 };
  G.fish = [G.cur];
  Object.assign(G, { hook: 0.4, hookedAt: 5, ten: 0.6, sta: 0, reelT: 1, ph: null, tugT: 9, strain: 0, slack: 0 });
  tick();
  assert.equal(G.mode, "card");
  while (G.landing?.show) tick(); // until it has been swung in
}

test("moonlit sketches have a book of their own", () => {
  const body = () => element("body").innerHTML;
  page(BY.perch, { m: 0 });
  UI.show("book");
  assert.doesNotMatch(body(), /Moonlit Sketchbook/, "not before moonlit fish can come");
  UI.close();
  S.open = 3;
  assert.equal(mastery.PALE.length, 56);
  land(litOf(BY.perch), 0.2);
  UI.close();
  land(litOf(BY.perch), 0.2);
  UI.close();
  assert.deepEqual([S.sp.perch.m, S.sp.perch.mw], [2, 0]);
  UI.show("book");
  assert.match(body(), /Moonlit Sketchbook<span class="n">New/);
  UI.tab = 1;
  element("toMoonlit").onclick();
  assert.equal(UI.open, "moonlit");
  assert.equal(UI.tab, 0, "it opens where the new one is");
  assert.match(body(), /1 of 56 fish/);
  assert.match(body(), /Lantern Perch<\/b><span>New\. Caught 2 times/);
  assert.ok(!body().includes(BY.master.name) && !body().includes("undefined"));
  assert.equal(saved.sp.perch.mw, 1);
  UI.re();
  assert.doesNotMatch(body(), /New\./);
  UI.close();
  UI.show("book");
  assert.match(body(), /Moonlit Sketchbook<span class="">1 of 56/);
  UI.close();
});

test("a moonlit sketch goes back to the page it was opened from", () => {
  S.open = 3;
  page(BY.perch, { m: 3 }); // as in a save from before the book
  assert.deepEqual(mastery.paleNew(), []);
  UI.show("moonlit");
  for (const from of ["moonlit", "one"]) {
    element("body").scrollTop = 240;
    UI.toPale("perch", from);
    assert.equal(element("body").scrollTop, 0);
    assert.equal(element("sh").textContent, "Moonlit Lantern Perch");
    assert.match(element("body").innerHTML, /3 times/);
    element(".wide").onclick();
    assert.equal(UI.open, from);
    assert.equal(element("body").scrollTop, 240, "where it was left");
  }
  assert.match(element("body").innerHTML, /See the sketch/);
  UI.close();
});

test("a hidden kind is in the moonlit book once sketched, and counted apart", () => {
  S.open = 3;
  const hf = HIDDEN.find((f) => f.w === 0),
    html = () => (UI.show("moonlit"), UI.close(), element("body").innerHTML);
  assert.ok(!html().includes("Hidden discovery"));
  page(hf, { m: 0 });
  assert.match(html(), new RegExp(`${hf.name}</b><span>Comes to the`));
  S.sp[hf.id].m = 1;
  assert.match(html(), /0 of 56 fish drawn by moonlight, and 1 of 8 hidden kinds/);
});

test("the sketchbook comes back to where it was after looking at a fish", () => {
  page(BY.perch);
  const B = element("body"), fish = element("fish"), all = B.querySelectorAll;
  fish.dataset = { f: "perch" };
  B.querySelectorAll = (q) => (q === "button.fishb" ? [fish] : []);
  try {
    UI.show("book");
    B.scrollTop = 420;
    fish.onclick();
    assert.deepEqual([UI.open, B.scrollTop], ["one", 0]);
    element(".wide").onclick();
    assert.deepEqual([UI.open, B.scrollTop], ["book", 420]);
  } finally {
    B.querySelectorAll = all;
    UI.close();
  }
});

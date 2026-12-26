// The opening page. Run with node --test tests/intro.test.mjs. No browser, audio or storage.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const noop = () => {};
const canvas = new Proxy({}, { get: (o, k) => o[k] ?? (() => canvas) });
const elements = new Map();
function element(id) {
  if (!elements.has(id)) {
    const on = new Set();
    elements.set(id, {
      innerHTML: "", textContent: "", style: {}, dataset: {}, children: [], hidden: true,
      classList: { add: (k) => on.add(k), remove: (k) => on.delete(k), toggle: noop, contains: (k) => on.has(k) },
      append: noop, remove: noop, focus: noop, blur: noop, setAttribute: noop, getContext: () => canvas,
      clientWidth: 176, clientHeight: 236, offsetHeight: 56,
      getAnimations: () => [], closest: () => null,
      // an animation that is over as soon as something waits for it
      animate: () => ({ cancel: noop, set onfinish(f) { f(); } }),
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 800 }),
      querySelector: element, querySelectorAll: () => [],
    });
  }
  return elements.get(id);
}
let stored = null;
Object.assign(globalThis, {
  document: { getElementById: element, createElement: element, querySelector: element, fonts: { check: () => true, load: async () => {} } },
  matchMedia: () => ({ matches: !!process.env.REDUCED_MOTION }),
  ResizeObserver: class { observe() {} disconnect() {} },
  devicePixelRatio: 1, setTimeout: noop, requestAnimationFrame: noop,
});
Object.defineProperty(globalThis, "localStorage", { value: { getItem: () => null, setItem: (k, v) => (stored = v) } });
let clock = 1000;
performance.now = () => clock;

const state = await import("../js/state.js");
const { G } = state;
const { UI } = await import("../js/ui.js");
const { tell, tellOnce, finish, newcomer } = await import("../js/intro.js");
element("strip").children = ["p0", "p1", "p2", "p3"].map(element);
const tap = (wait = 1000) => {
  clock += wait;
  element("intro").onclick({ target: { closest: () => null } });
};
const calm = !!process.env.REDUCED_MOTION;

test("the opening is told once, and a double tap turns one panel", () => {
  state.resetSave();
  let done = 0;
  assert.ok(newcomer());
  tellOnce(() => done++);
  assert.equal(UI.open, "intro");
  if (!calm) {
    tap();
    tap(50);
    assert.ok(element("p1").classList.contains("on"));
    assert.ok(!element("p2").classList.contains("on"), "the second tap came too soon");
    tap();
    tap();
  }
  assert.ok(element("p3").classList.contains("on"));
  assert.equal(done, 0);
  assert.equal(stored, null, "nothing is saved until it is over");
  tap();
  tap();
  assert.equal(done, 1);
  assert.equal(UI.open, null);
  assert.ok(stored);
  assert.ok(!newcomer());
});

test("it can be skipped, and seen again without changing the save", () => {
  state.resetSave();
  let done = 0;
  tellOnce(() => done++);
  finish();
  finish();
  assert.equal(done, 1);
  assert.ok(!newcomer());
  const rev = state.S.rev;
  tell();
  finish();
  assert.equal(state.S.rev, rev);
  assert.equal(UI.open, null);
});

test("a second tap on the last panel does not cast before the game is in view", () => {
  tell();
  if (!calm) for (let n = 0; n < 3; n++) tap();
  G.mode = "idle";
  tap();
  assert.equal(UI.open, null);
  assert.ok(calm ? G.cool > 0 : G.cool > 1.5);
});

test("nobody with a save is shown it", () => {
  state.adopt({ v: 1, rev: 3 });
  assert.ok(!newcomer());
  state.adopt({ v: 1, caught: 1 });
  assert.ok(!newcomer());
});

test("the artist sees the offer and gets permission before pushing off, without spoiling the letters", () => {
  tell();
  if (!calm) for (let n = 0; n < 3; n++) tap();
  const story = element("tale").textContent;
  assert.match(story, /every boat in Lantern Cove.*We buy sketches of fish.*Take her out whenever you like.*The left side leaks.*you went fishing/);
  assert.doesNotMatch(story, /Bea|Ansel|brother|sister|second moon|bakery/i);
  finish();
});

test("the first sketch shows the museum's full payment and leaves release available", async () => {
  const { BY } = await import("../js/data.js");
  state.resetSave();
  state.S.caught = 1;
  state.S.sp.sprat = { n: 1, best: 12 };
  const card = element("card"),
    fish = { f: BY.sprat, cm: 12, q: 0.5, pay: 5, bonus: 8, bt: "First sketch", isNew: true };
  UI.card(fish);
  assert.match(card.innerHTML, /Your first sketch/);
  assert.match(card.innerHTML, /Night Museum paid you .*13 coins/);
  assert.match(card.innerHTML, /Release and keep fishing/);
  clock += 500;
  card.querySelector("button").onclick();
  assert.equal(UI.open, null);
  state.S.caught++;
  UI.card({ ...fish, isNew: false, bonus: 0 });
  assert.doesNotMatch(card.innerHTML, /first-sketch|Your first sketch|Night Museum paid/);
  assert.match(card.innerHTML, /You earned.*[+]5/);
  UI.close();
});

test("the wet seat is noticed on first reading, outside Bea’s letter", () => {
  state.resetSave();
  state.S.letters = 1;
  const body = element("body");
  UI.letter(body, { id: "L0" });
  assert.match(body.innerHTML, /You glance at the wet seat beside you/);
  assert.doesNotMatch(body.querySelector(".ltr p").textContent, /You glance/);
  UI.letter(body, { id: "L0" });
  assert.doesNotMatch(body.innerHTML, /You glance/);
});

test("every script is there offline", () => {
  const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
  for (const f of readdirSync(new URL("../js", import.meta.url))) assert.ok(sw.includes(`"js/${f}"`), f);
});

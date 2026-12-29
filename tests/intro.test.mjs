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
const { chapters, homecoming, tell, tellOnce, finish, newcomer } = await import("../js/intro.js");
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

test("the artist takes their own boat out to draw fish", () => {
  tell();
  if (!calm) for (let n = 0; n < 3; n++) tap();
  const story = element("tale").textContent;
  assert.match(story, /You’d drawn every boat in Lantern Cove.*Then you saw a notice.*We buy sketches of fish.*a leaky old boat.*you went fishing/);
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

test("all unlocked pages can be replayed without travelling, spending or earning anything", async () => {
  const { WATERS } = await import("../js/data.js");
  state.adopt({ v: 1, caught: 12, open: 3, loc: 1, rev: 4 });
  const body = element("body");
  // Settings leads to the list, and the arrow leads back.
  element("rs").firstChild = element("restart");
  G.mode = "idle";
  UI.show("set");
  element("story").onclick();
  assert.equal(UI.open, "story");
  assert.equal(element("bBack").hidden, false);
  element("bBack").onclick();
  assert.equal(UI.open, "set");
  assert.equal(element("bBack").hidden, true);
  UI.close();
  UI.story(body);
  assert.equal(body.innerHTML.match(/data-story=/g).length, 3);
  tell(3);
  assert.equal(UI.open, null);
  state.adopt({ v: 1, caught: 80, open: WATERS.length, loc: WATERS.length - 1, rev: 11 });
  const before = structuredClone(state.S);
  assert.equal(chapters.length, WATERS.length);
  const stories = new Set();
  for (const [i, chapter] of chapters.entries()) {
    assert.equal(chapter.panels.length, 4);
    tell(i);
    if (!calm) for (let n = 0; n < 3; n++) tap();
    const text = element("tale").textContent;
    for (const p of chapter.panels) assert.ok(p.see && text.includes(p.say));
    stories.add(text);
    tap();
    assert.equal(UI.open, null);
  }
  assert.equal(stories.size, WATERS.length);
  // Each journey starts in the water before and ends at the new one.
  for (let i = 1; i < chapters.length; i++) {
    const [first, , , last] = chapters[i].panels.map((p) => p.say);
    assert.ok(first.includes(WATERS[i - 1].name.replace("The ", "")), first);
    assert.ok(last.includes(WATERS[i].name.replace("The ", "")), last);
  }
  tell(7, undefined, homecoming);
  if (!calm) for (let n = 0; n < 3; n++) tap();
  assert.ok(element("tale").textContent.includes(homecoming.panels[3].say));
  tap();
  assert.deepEqual(state.S, before);
});

test("every script is there offline", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
  for (const f of readdirSync(new URL("../js", import.meta.url))) {
    assert.ok(sw.includes(`"js/${f}"`), f);
    assert.ok(html.includes(`"js/${f}"`), f);
  }
  assert.doesNotMatch(sw + html, /js\/letters\.js|data-open="(mail|story)"/);
});

// The Moonlit Sketchbook.
import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";

let saved, focused, scrolled;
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
      append: noop, remove: noop, replaceChildren: noop, getContext: () => canvas,
      focus: () => { focused = id; },
      scrollIntoView: () => { scrolled = id; },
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
  saved = focused = scrolled = null;
  Math.random = rng(5);
  state.resetSave();
  S = state.S;
  Object.assign(G, structuredClone(initial), { mode: "idle", fading: null });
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
  assert.match(body(), /class="bookmark dot" aria-label="Moonlit Sketchbook, 1 of 56, new"/);
  UI.tab = 1;
  element("toMoonlit").onclick();
  assert.equal(UI.open, "moonlit");
  assert.equal(UI.tab, 0, "it opens where the new one is");
  assert.match(body(), /1 of 56 fish/);
  assert.match(body(), /Lantern Perch<\/b><span><strong class="fresh">New<\/strong> Caught 2 times/);
  assert.ok(!body().includes(BY.master.name) && !body().includes("undefined"));
  assert.equal(S.sp.perch.mw, 0);
  UI.re();
  assert.match(body(), /class="fresh"/);
  UI.toPale("perch", "moonlit");
  assert.equal(saved.sp.perch.mw, 1);
  element("bBack").onclick();
  assert.doesNotMatch(body(), /class="fresh"/);
  UI.close();
  UI.show("book");
  assert.match(body(), /class="bookmark" aria-label="Moonlit Sketchbook, 1 of 56"/);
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
    assert.equal(focused, from === "moonlit" ? '[data-f="perch"]' : "#toPale");
  }
  assert.match(element("body").innerHTML, /See the sketch/);
  UI.close();
});

test("discoveries enter the moonlit book once sketched and share one grid and count", () => {
  S.open = 3;
  const hf = HIDDEN.find((f) => f.w === 0),
    html = () => (UI.show("moonlit"), UI.close(), element("body").innerHTML);
  assert.doesNotMatch(html(), /Discoveries/);
  page(hf, { m: 0 });
  assert.match(html(), new RegExp(`${hf.name}</b><span>Comes to the`));
  S.sp[hf.id].m = 1;
  assert.match(html(), /0 of 56 fish drawn by moonlight, and 1 of 10 discoveries/);
  S.open = 6;
  UI.tab = 5;
  page(BY.lion);
  assert.doesNotMatch(html(), /daybreak/);
  page(BY.daybreak, { m: 0 });
  const pair = html();
  assert.equal(pair.match(/class="hid-rule"/g).length, 1);
  assert.match(pair, /Discoveries<\/span>.*data-pale="lion".*data-pale="daybreak".*Comes to the bare hook/s);
  assert.match(pair, /2 of 10 discoveries/);
  S.sp.daybreak.m = 1;
  assert.match(html(), /0 of 56 fish drawn by moonlight, and 3 of 10 discoveries/);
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
    assert.equal(focused, '[data-f="perch"]');
  } finally {
    B.querySelectorAll = all;
    UI.close();
  }
});

test("the Moonlit Sketchbook returns to Finds without reading another water", () => {
  S.open = 8;
  page(BY.sprat, { m: 0, w: 0 });
  page(BY.guppy, { mw: 0 });
  page(BY.starlit, { mw: 0 });
  const B = element("body");
  UI.show("book", 99);
  B.scrollTop = 38;
  element("toMoonlit").onclick();
  assert.equal(UI.tab, 0);
  assert.equal(scrolled, '[data-f="guppy"]');
  assert.equal(focused, scrolled);
  assert.match(B.innerHTML, /Lantern Cove, new sketches/);
  assert.match(B.innerHTML, /Aurora Sound, new sketches/);
  assert.match(B.innerHTML, /fishb blank sketched/);
  assert.match(B.innerHTML, /fishb blank"/);
  assert.equal(element("bBack").hidden, false);
  B.scrollTop = 470;
  UI.toPale("guppy", "moonlit");
  element("bBack").onclick();
  assert.equal(B.scrollTop, 470);
  assert.doesNotMatch(B.innerHTML, /Lantern Cove, new sketches/);
  assert.match(B.innerHTML, /Aurora Sound, new sketches/);
  assert.equal(saved.sp.starlit.mw, 0);
  element("toBook").onclick();
  assert.deepEqual([UI.open, UI.tab, B.scrollTop, focused], ["book", 99, 38, "#toMoonlit"]);
  assert.equal(element("bBack").hidden, true);
  assert.equal(S.sp.sprat.w, 0);
  UI.close();
});

test("reading a sketch from the ordinary fish page clears only that fish's badge", () => {
  S.open = 3;
  page(BY.perch, { mw: 0 });
  page(BY.guppy, { mw: 0 });
  UI.fid = "perch";
  UI.show("one");
  element("toPale").onclick();
  assert.equal(saved.sp.perch.mw, 1);
  assert.deepEqual(mastery.paleNew(), [BY.guppy]);
  UI.close();
});

test("each moonlit kind has a note of its own", () => {
  const kinds = [...mastery.PALE, ...HIDDEN];
  const notes = kinds.map((f) => litOf(f).note);
  assert.equal(new Set(notes).size, kinds.length);
  kinds.forEach((f, i) => assert.ok(notes[i] && notes[i] !== f.note, f.id));
});

test("resizing refits the art and recentres the tab without rebuilding the page", () => {
  S.open = 3;
  page(BY.perch, { mw: 0 });
  const B = element("body"), all = B.querySelectorAll;
  const cv = element("moonlitCanvas"), strip = element(".tabs"), tab = element("[aria-pressed=true]");
  Object.assign(cv, { clientWidth: 276, clientHeight: 84, dataset: { pale: "perch" } });
  Object.assign(tab, { offsetLeft: 420, offsetWidth: 100 });
  B.querySelectorAll = (q) => q === "[data-pale]" ? [cv] : [];
  try {
    UI.show("moonlit");
    assert.equal(cv.width, 276);
    const scroll = strip.scrollLeft;
    cv.clientWidth = 153;
    strip.clientWidth = 320;
    B.scrollTop = 70;
    UI.paintBook(B);
    assert.deepEqual([cv.width, cv.height], [153, 84]);
    assert.equal(strip.scrollLeft, scroll + 35);
    assert.equal(B.scrollTop, 70);
    assert.equal(S.sp.perch.mw, 0);
  } finally {
    B.querySelectorAll = all;
    UI.close();
  }
});

test("bookmarks stay one tap away and the water total excludes clean and hidden marks", () => {
  S.open = 8;
  page(BY.perch, { c: 1 });
  page(BY.guppy, { c: 1 });
  const B = element("body");
  UI.show("book");
  assert.deepEqual([...B.innerHTML.matchAll(/id="to(\w+)" class="bookmark/g)].map(m => m[1]), ["Moonlit", "Journal", "Myths"]);
  assert.match(B.innerHTML, /<details class="water-progress">/);
  assert.match(B.innerHTML, /Water progress<\/b><span>3 \/ 23/);
  assert.match(B.innerHTML, /Clean catches · optional<b>1 \/ 8/);
  const details = element(".water-progress");
  Object.assign(details, { isConnected: true, open: true });
  details.ontoggle();
  element("toJournal").onclick();
  element("bBack").onclick();
  assert.match(B.innerHTML, /<details class="water-progress" open>/);
  UI.close();
  UI.show("book", 99);
  assert.doesNotMatch(B.innerHTML, /water-progress/);
  UI.close();
});

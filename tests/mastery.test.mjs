// Finishing the sketchbook, and the museum's requests on the water.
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
      setAttribute: noop, append: noop, remove: noop, replaceChildren: noop, focus: noop, getContext: () => canvas,
      getBoundingClientRect: () => ({ width: 390, height: 800 }),
      querySelector: element, querySelectorAll: (q) => [element(q + "1"), element(q + "2")],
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
const aquarium = await import("../js/aquarium.js");
const { askShort, askWhere } = await import("../js/visitors.js");
const mastery = await import("../js/mastery.js");
const { newsOf, heldFor, tagAt } = await import("../js/reveal.js");
const { A } = await import("../js/audio.js");
const { FISH, HIDDEN, BY, WATERS, litOf } = await import("../js/data.js");
const { rng } = await import("../js/util.js");
const { readFileSync } = await import("node:fs");
const initial = structuredClone(G);
let S;

beforeEach(() => {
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
const fill = (w) => FISH.filter((f) => f.w === w).forEach((f) => page(f));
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

test("each mark is earned on its own terms", () => {
  const f = BY.perch;
  assert.deepEqual(mastery.marksOf(f), ["studied", "trophy", "moonlit"]);
  assert.deepEqual(mastery.marksOf(BY.master), ["studied", "trophy"]);
  const marks = () => mastery.marksOf(f).filter((k) => mastery.has(f, k));
  assert.deepEqual(marks(), []);
  S.sp.perch = { n: 9, best: mastery.trophyCm(f) - 1 };
  assert.deepEqual(marks(), []);
  S.sp.perch.n = 10;
  assert.deepEqual(marks(), ["studied"]);
  S.sp.perch.best++;
  assert.deepEqual(marks(), ["studied", "trophy"]);
  S.sp.perch.m = 1;
  assert.deepEqual(marks(), ["studied", "trophy", "moonlit"]);
});

test("a trophy at the museum is always a trophy in the book, and every kind can have one", () => {
  for (const f of FISH) {
    const cm = Math.round(f.c0 + (f.c1 - f.c0) * 0.95);
    assert.equal(aquarium.specimen(f, cm, 0.95, "clear").grade, 3);
    assert.ok(cm >= mastery.trophyCm(f) && mastery.trophyCm(f) <= f.c1, f.id);
  }
});

test("landing a trophy says so once", () => {
  const cards = [], real = UI.card;
  UI.card = (e) => cards.push(e);
  try {
    land(BY.perch, 0.5);
    land(BY.perch, 0.99);
    land(BY.perch, 0.99);
    land(litOf(BY.perch), 0.2);
  } finally {
    UI.card = real;
  }
  assert.deepEqual(cards.map((e) => e.trophy), [false, true, false, false]);
  assert.ok(mastery.has(BY.perch, "moonlit"));
});

test("bigger fish of a kind pay more, and the big ones a good deal more", () => {
  const cards = [], real = UI.card, f = BY.star; // dear enough that rounding does not matter
  UI.card = (e) => cards.push(e);
  Object.assign(G, { wx: "clear" });
  try {
    for (const q of [0, 0.5, 0.79, 0.8, 0.94, 1]) {
      Object.assign(G, { zone: 0, zoneT: 10, rd: 0, rdT: 0 });
      land(f, q);
    }
  } finally {
    UI.card = real;
  }
  const least = cards[0].pay,
    times = cards.map((e) => e.pay / least);
  [1, 1.35, 1.56, 1.96, 2.08, 3.41].forEach((n, i) => assert.ok(Math.abs(times[i] - n) < 0.05, `${i}: ${times[i]}`));
  for (let i = 1; i < times.length; i++) assert.ok(times[i] > times[i - 1]);
});

test("the card, the book and the museum agree on what a trophy is", () => {
  for (const f of Object.values(BY))
    for (let q = 0; q <= 1; q += 0.01) {
      const cm = Math.round(f.c0 + (f.c1 - f.c0) * q),
        trophy = cm >= mastery.trophyCm(f);
      assert.equal(mastery.gradeOf(f, cm, q) === 3, trophy, f.id);
      assert.equal(aquarium.specimen(f, cm, q, "clear").grade === 3, trophy, f.id);
      if (q >= 0.95) assert.ok(trophy, f.id);
    }
});

test("a clean catch needs a steady hand and a good read, and is told of once", () => {
  const cards = [], real = UI.card, f = BY.perch;
  UI.card = (e) => cards.push(e);
  const bring = (zone, rd, rdT = 2) => {
    // how the fight has gone, just before it ends
    Object.assign(G, { zone: zone * 10, zoneT: 10, rd: rd * rdT, rdT });
    land(f, 0.5);
  };
  try {
    bring(0.9, 0.2); // the line was good and the moves were not
    bring(0.2, 1);
    bring(0.9, 1, 0.3); // it hardly fought
    assert.equal(S.sp.perch.c, undefined);
    assert.ok(!mastery.has(f, "clean"));
    bring(0.9, 1);
    bring(0.9, 1);
  } finally {
    UI.card = real;
  }
  assert.deepEqual(cards.map((e) => e.clean), [false, false, false, true, true]);
  assert.deepEqual(cards.map((e) => e.cleanNew), [false, false, false, true, false]);
  assert.equal(S.sp.perch.c, 2);
  assert.equal(mastery.cleanIn(0), 1);
});

test("clean catches are kept apart from finishing a water", () => {
  fill(0);
  assert.ok(!mastery.has(BY.perch, "clean"));
  assert.ok(mastery.mastered(0));
  assert.ok(!mastery.marksOf(BY.perch).includes("clean"));
  assert.equal(mastery.progress(0).length, 3);
});

test("big ones turn up more often after the second study, until there is a trophy", () => {
  const f = BY.bream;
  scene.enterWater(0, true);
  G.at = 1;
  const share = () => {
    let big = 0, all = 0;
    for (let i = 0; i < 4000; i++) {
      G.fish = [];
      const o = scene.addFish(false, 10, f);
      if (!o) continue;
      all++;
      big += o.q >= 0.95;
    }
    assert.ok(all > 3000);
    return big / all;
  };
  S.sp.bream = { n: 3, best: 30 };
  const before = share();
  S.sp.bream.n = 4;
  const helped = share();
  S.sp.bream.best = mastery.trophyCm(f);
  const after = share();
  assert.ok(before < 0.06 && after < 0.06, `${before} ${after}`);
  assert.ok(helped > 0.17 && helped < 0.29, `${helped}`);
});

test("a finished water is rewarded once, and one mark short is not enough", () => {
  fill(0);
  S.sp.goby.m = 0;
  tick();
  assert.equal(UI.open, null);
  assert.deepEqual(S.finished, []);
  S.sp.goby.m = 1;
  S.rev++;
  const { coins, glass } = mastery.prize(0);
  tick();
  assert.equal(UI.open, "bound");
  assert.ok(element("body").innerHTML.includes("all but the Harbour Master by moonlight"));
  assert.deepEqual(S.finished, [0]);
  assert.equal(S.coins, coins);
  assert.ok(S.own.includes(glass.id));
  assert.deepEqual(saved.finished, [0]);
  UI.open = null;
  S.rev++;
  tick(5);
  assert.equal(UI.open, null);
  assert.equal(S.coins, coins);
  assert.equal(mastery.reward(0), false);
});

test("an older save is rewarded for what it had already done, one water at a time", () => {
  fill(0);
  fill(1);
  const old = JSON.parse(JSON.stringify(S));
  delete old.finished;
  assert.ok(state.adopt(old));
  S = state.S;
  assert.deepEqual(S.finished, []);
  tick();
  assert.deepEqual(S.finished, [0]);
  UI.open = null;
  tick(3);
  assert.deepEqual(S.finished, [0, 1]);
  UI.open = null;
  tick(3);
  assert.equal(UI.open, null);
});

test("every water has a glass of its own that the lantern can show", () => {
  const art = readFileSync(new URL("../js/boat-art.js", import.meta.url), "utf8"),
    seen = new Set();
  WATERS.forEach((_, w) => {
    const { coins, glass } = mastery.prize(w);
    assert.ok(Number.isInteger(coins) && coins > 0);
    assert.equal(glass.slot, "lamp");
    const colour = art.match(new RegExp(`\\b${glass.id}: "([\\d,]+)"`))?.[1];
    assert.ok(colour && !seen.has(colour), glass.id);
    seen.add(colour);
  });
});

/* ----- requests ----- */
const wish = (more) => ({ t: "one", id: "perch", n: 1, grade: 0, who: "s", line: 0, pay: 50, after: 0, gift: 0, ...more });
function museum(...asks) {
  for (const f of FISH.filter((f) => f.w < 2)) S.sp[f.id] = { n: 1, best: f.c0, w: 1 };
  S.open = 2;
  Object.assign(S.aquarium, { rank: 2, told: 2, asks });
}
const catchOf = (id, more) => ({ ...aquarium.specimen(BY[id], BY[id].c0, 0.1, "clear"), ...more });

test("the water shows the request it can help with", () => {
  museum(wish({ id: "tea" }), wish({ id: "perch", grade: 1 }));
  let w = aquarium.wanted(0);
  assert.equal(w.ask.id, "perch");
  assert.equal(askShort(w.ask), "Lantern Perch");
  assert.equal(askWhere(w.ask, w.kinds, 0), "Here, 2 to 10 m. Fine or better");
  w = aquarium.wanted(1);
  assert.equal(w.ask.id, "tea");
  // Neither is from here, so it says where to go.
  w = aquarium.wanted(4);
  assert.equal(askWhere(w.ask, w.kinds, 4), "Try Reed Marsh");
});

test("a kind already on display does not count as help", () => {
  museum(wish({ t: "water", w: 0, n: 4, id: undefined }), wish({ id: "tea" }));
  const [ask] = S.aquarium.asks;
  assert.equal(askShort(ask), "four kinds from Lantern Cove");
  assert.ok(aquarium.keep(catchOf("sprat"), 0));
  // The first new catch counts for being new, and a second sprat adds nothing.
  assert.equal(aquarium.helps(ask, catchOf("sprat")), undefined);
  assert.equal(aquarium.helps(ask, catchOf("perch")), 0);
  assert.equal(aquarium.helps(ask, catchOf("minnow")), undefined);
  assert.ok(!aquarium.wanted(0).kinds.some((f) => f.id === "sprat"));
});

test("a catch is matched to a request and the exhibit that needs it", () => {
  museum(wish({ t: "water", w: 0, n: 3, id: undefined }), wish({ id: "tea" }));
  S.aquarium.tanks[1] = { habitat: 0, fed: 0, decor: [] };
  aquarium.keep(catchOf("sprat"), 1);
  aquarium.keep(catchOf("goby"), 1);
  assert.equal(aquarium.askedFor(catchOf("perch")).tank, 1);
  assert.equal(aquarium.askedFor(catchOf("minnow")), undefined);
  assert.equal(aquarium.claimable(), 0);
  aquarium.keep(catchOf("perch"), 1);
  assert.equal(aquarium.claimable(), 1);
  assert.equal(aquarium.askedFor(catchOf("bream")), undefined);
});

test("the label follows the request, the water, the line and the bottle", () => {
  const E = element("ask"), off = () => E.classList.contains("off");
  tick();
  assert.ok(off(), "no requests before two stars");
  museum(wish({ id: "perch" }), wish({ id: "tea" }));
  G.bottle = null;
  G.bottleT = 1e6;
  S.rev++;
  tick();
  assert.ok(!off());
  assert.match(E.innerHTML, /Wanted: Lantern Perch.*Here, 2 to 10 m/);
  assert.ok(!E.classList.contains("still"));
  G.mode = "wait";
  tick();
  assert.ok(!off() && E.classList.contains("still"), "it can be read but not opened");
  G.mode = "idle";
  G.cur = null;
  G.hook = 0;
  G.bottle = { x: 300, to: 300 };
  tick();
  assert.ok(off(), "a bottle takes its place");
  G.bottle = null;
  S.loc = 1;
  tick();
  assert.match(E.innerHTML, /Wanted: /);
  assert.ok(E.innerHTML.includes(BY.tea.name));
  aquarium.keep(catchOf("tea"), 0);
  S.rev++;
  tick();
  assert.match(E.innerHTML, /Request met/);
});

test("every sort of request reads well in a label", () => {
  museum();
  S.open = 8;
  for (const f of FISH) S.sp[f.id] = { n: 1, best: f.c0, w: 1 };
  S.aquarium.levels.space = 3;
  const sorts = new Set();
  for (let i = 0; i < 400; i++) {
    S.aquarium.asks = [];
    for (const ask of aquarium.openAsks()) {
      sorts.add(ask.t);
      const e = aquarium.wanted(i % 8);
      assert.doesNotMatch(askShort(ask), /undefined|NaN/);
      assert.ok(askShort(ask).length < 40, askShort(ask));
      assert.ok(e.kinds.length, JSON.stringify(e.ask));
      assert.doesNotMatch(askWhere(e.ask, e.kinds, i % 8), /undefined/);
    }
  }
  assert.equal(sorts.size, 9);
});

test("a catch puts up a poster only for a fish that was already on display", () => {
  const cards = [], real = UI.card;
  UI.card = (e) => cards.push(e);
  for (const id of ["perch", "goby", "sprat"]) page(BY[id]);
  try {
    land(BY.perch, 0.4);
    const p = aquarium.specimen(BY.perch, 20, 0.4, "clear");
    assert.ok(aquarium.keep(p, 0));
    assert.equal(aquarium.postersUp(), 0, "nothing for the fish just kept");
    land(BY.goby, 0.4);
    assert.equal(aquarium.postersUp(), 0);
    land(litOf(BY.perch), 0.4);
    assert.deepEqual(cards.map((e) => e.star), [null, null, p]);
    assert.ok(saved.aquarium.posters.perch > Date.now());
  } finally {
    UI.card = real;
  }
});

test("a catch with some news is held up with one headline, and any other is not", () => {
  const cm = (f, q) => Math.round(f.c0 + (f.c1 - f.c0) * q),
    usual = { f: BY.perch, cm: 30, was: 33, n: 9 },
    record = { ...usual, was: 27, rec: true };
  assert.equal(newsOf(usual), null);
  assert.equal(newsOf({ ...usual, cleanNew: true }), null);
  assert.equal(newsOf({ ...record, n: 3 }), null);
  assert.deepEqual([newsOf(record).tag, newsOf(record).sub], ["Your largest yet", "3 cm longer"]);
  const trophy = newsOf({ ...record, trophy: true });
  assert.deepEqual([trophy.tag, trophy.sub, trophy.was], ["First trophy of its kind", "3 cm longer than your best", 27]);
  assert.equal(newsOf({ ...usual, litNew: true }).tag, "First moonlit sketch of its kind");
  const first = { f: BY.perch, cm: 30, n: 1, isNew: true };
  assert.deepEqual([newsOf(first).tag, newsOf(first).sub, newsOf(first).was], ["New in your sketchbook", "", 0]);
  const both = newsOf({ ...first, trophy: true });
  assert.deepEqual([both.tag, both.sub], ["First trophy of its kind", "New in your sketchbook"]);
  for (const f of [HIDDEN[0], BY.daybreak, BY.midnight]) assert.equal(newsOf({ ...first, f }).tag, "New discovery");
  // the very first catch has a card of its own
  S.caught = 1;
  assert.equal(newsOf(first), null);
  // and it is really so on the water, from the sizes alone
  S.caught = 50;
  S.sp.bream = { n: 5, best: cm(BY.bream, 0.5), w: 1 };
  assert.equal(held(BY.bream, 0.2).news, null);
  assert.equal(held(BY.bream, 0.7).news.tag, "Your largest yet");
  assert.equal(held(BY.bream, 0.99).news.tag, "First trophy of its kind");
  assert.equal(held(BY.bream, 0.99).news, null);
});
// lands one and leaves it on its way to the boat
function held(f, q) {
  G.landing = null;
  UI.open = null;
  G.mode = "reel";
  G.cur = { f, q, x: 0, d: 0 };
  G.fish = [G.cur];
  Object.assign(G, { hook: 0.4, hookedAt: 5, ten: 0.6, sta: 0, reelT: 1, ph: null, tugT: 9, strain: 0, slack: 0 });
  tick();
  return G.landing;
}

test("one held up is cheered as its headline lands, and a tap goes to the card", () => {
  const card = UI.card, win = A.win, log = [];
  UI.card = () => log.push("card");
  A.win = () => log.push("cheer");
  try {
    let q = held(BY.bream, 0.6);
    const coins = S.coins;
    assert.ok(coins > 0);
    while (q.t < q.long + tagAt(q.news) - 0.05) tick();
    assert.deepEqual(log, []);
    while (q.t < q.long + tagAt(q.news)) tick();
    assert.deepEqual(log, ["cheer"]);
    while (q.show) tick();
    assert.deepEqual(log, ["cheer", "card"]);
    assert.ok(q.t - q.long - heldFor(q.news) < 0.04);
    tick(20);
    assert.equal(G.landing, null);
    assert.equal(S.coins, coins);
    // as it comes up, as it is measured, and once the headline is there
    for (const part of [0.9, 1.5, 2.6]) {
      log.length = 0;
      delete S.sp.bream;
      q = held(BY.bream, 0.6);
      while (q.t < 0.5) tick();
      game.press(); // left over from reeling it in
      assert.deepEqual(log, []);
      while (q.t < part) tick();
      game.press();
      assert.deepEqual(log, ["cheer", "card"], `${part}`);
      assert.ok(q.cut > q.long);
      tick(20);
      assert.equal(G.landing, null);
      assert.equal(log.length, 2);
    }
  } finally {
    UI.card = card;
    A.win = win;
  }
});

test("an ordinary catch shows progress until the next study without crowding out news", () => {
  const card = element("card");
  const catchCard = (n, more = {}) => {
    page(BY.sprat, { n });
    UI.card({ f: BY.sprat, n, cm: 10, q: 0.3, pay: 6, bonus: 0, ...more });
    UI.close();
    return card.innerHTML;
  };
  assert.match(catchCard(3), /Second study · 3 of 4/);
  assert.equal(card.innerHTML.match(/<i class="f">/g).length, 3);
  assert.match(catchCard(5), /Third study · 5 of 10/);
  for (const n of [1, 4, 10, 11]) assert.doesNotMatch(catchCard(n), /class="study"/);
  assert.doesNotMatch(catchCard(6, { trophy: true }), /class="study"/);
  museum(wish({ id: "sprat" }), wish({ id: "perch" }));
  assert.match(catchCard(7), /is hoping to see/);
  assert.doesNotMatch(card.innerHTML, /class="study"/);
});

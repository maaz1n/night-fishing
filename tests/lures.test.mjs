// Lures and the hidden kinds. Run with node --test tests/lures.test.mjs. No browser, audio or storage.
import assert from "node:assert/strict";
import test from "node:test";

let saved;
const noop = () => {};
const canvas = new Proxy({}, { get: (o, k) => o[k] ?? (() => canvas) });
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    innerHTML: "", style: {}, children: [], classList: { toggle: noop, add: noop, remove: noop, contains: () => true },
    append: noop, remove: noop, replaceChildren: noop, focus: noop, setAttribute: noop, getContext: () => canvas,
    getBoundingClientRect: () => ({ width: 390, height: 800 }),
    querySelector: element, querySelectorAll: () => [],
  });
  return elements.get(id);
}
Object.assign(globalThis, {
  document: { getElementById: element, createElement: element, querySelector: element },
  matchMedia: () => ({ matches: false }), devicePixelRatio: 1, setTimeout: noop, requestAnimationFrame: noop,
});
Object.defineProperty(globalThis, "localStorage", {
  value: { getItem: () => null, setItem: (_, value) => { saved = JSON.parse(value); } },
});

const state = await import("../js/state.js");
const { G } = state;
const { UI } = await import("../js/ui.js");
const game = await import("../js/game.js");
const scene = await import("../js/scene.js");
const lures = await import("../js/lures.js");
const { appeal } = await import("../js/aquarium.js");
const { has, progress } = await import("../js/mastery.js");
const { seen, seenIn, rng } = await import("../js/util.js");
const { FISH, HIDDEN, LURES, BY, WATERS, DECOR, litOf } = await import("../js/data.js");
const initial = structuredClone(G);

function start(loc = 0, seed = 1) {
  Math.random = rng(seed);
  state.resetSave();
  const s = state.S;
  Object.assign(s, { coins: 0, letters: 1, open: 8, sent: 3, loc, caught: 60, sound: false, music: false, vibrate: false });
  Object.assign(s.up, { line: 7, lure: 4, reel: 4, lamp: 4 });
  Object.assign(G, structuredClone(initial), { mode: "idle", up: false, note: null, fading: null });
  UI.open = null;
  UI.sayT = 0;
  scene.resize();
  scene.enterWater(loc, true);
  return s;
}
const tick = (frames = 1) => {
  for (let i = 0; i < frames; i++) game.step(1 / 30);
};
// Somewhere the boat can sit for this hidden kind: its home, with room under the hook
function berth(f) {
  const [near, far = Infinity] = WATERS[f.w].homes[f.id],
    d = (f.d0 + f.d1) / 2;
  for (let at = 0; at <= 1; at += 0.01) {
    G.at = at;
    const floor = scene.floorAt(G.hx);
    if (floor >= near && floor <= far && floor > d + 2) return d;
  }
  assert.fail(`nowhere to fish for ${f.id}`);
}
// Fish at one depth until n fish have bitten, and say what they were
function bites(n, d) {
  const got = [];
  G.mode = "wait";
  G.hook = d;
  G.wait = 0;
  for (let k = 0; k < 60000 && got.length < n; k++) {
    tick();
    G.hook = d;
    if (G.mode === "bite") {
      got.push(G.cur);
      G.cur.st = "flee";
      G.cur.shy = 9;
      G.cur = null;
      G.mode = "wait";
      G.wait = 0;
    }
    if (G.mode === "watch") G.mode = "wait";
  }
  return got;
}

test("every hidden kind is drawn, lives in its own water and has a lure of its own", () => {
  assert.equal(HIDDEN.length, WATERS.length);
  assert.equal(FISH.length, 64);
  assert.deepEqual(HIDDEN.map((f) => f.w), WATERS.map((_, w) => w));
  assert.deepEqual(new Set(HIDDEN.map((f) => f.hid)).size, 8);
  for (const f of HIDDEN) {
    assert.ok(LURES.some((l) => l.id === f.hid), f.id);
    assert.equal(BY[f.id], f);
    assert.ok(f.d1 > f.d0 && f.d1 <= WATERS[f.w].floor, f.id);
    assert.ok(f.hint && f.clue && f.note, f.id);
    assert.ok(["clear", "rain", "mist", "meteors", "glow"].includes(f.wx), f.id);
  }
});

test("each lure leans towards the kinds it says it does", () => {
  const s = start(0);
  G.at = 0.2; // near the shore, where the small ones live as well as the big ones
  const count = (bait, d = 6, n = 4000) => {
    s.wear.bait = bait;
    const c = {};
    for (let i = 0; i < n; i++) {
      const f = scene.choose(d, true);
      c[f.id] = (c[f.id] || 0) + 1;
    }
    return c;
  };
  // how much more often one kind comes than another that the lure does nothing for
  const odds = (c, id, than) => c[id] / c[than];
  const plain = count(null),
    feather = count("feather");
  for (const id of lures.SMALL[0]) assert.ok(odds(feather, id, "perch") > 2 * odds(plain, id, "perch"), id);
  assert.ok(lures.LARGE[0].includes("mack"));
  G.at = 0.7; // the mackerel keeps to deeper water
  assert.ok(odds(count("silver", 12), "mack", "goby") > 1.6 * odds(count(null, 12), "mack", "goby"));
  G.at = 0.2;
  // the glass beetle favours kinds not yet sketched
  s.sp = Object.fromEntries(FISH.filter((f) => f.w === 0 && f.id !== "goby").map((f) => [f.id, { n: 1 }]));
  assert.ok(odds(count("beetle"), "goby", "perch") > 1.6 * odds(count(null), "goby", "perch"));
  // the storm fly only does anything in the rain
  const rare = (c) => FISH.filter((f) => f.w === 0 && f.r).reduce((n, f) => n + (c[f.id] || 0), 0);
  G.at = 0.7;
  G.wx = "clear";
  const dry = rare(count("stormfly", 12)), bare = rare(count(null, 12));
  assert.ok(Math.abs(dry - bare) < bare * 0.25);
  G.wx = "rain";
  assert.ok(rare(count("stormfly", 12)) > rare(count(null, 12)) * 1.5);
  // the glow worm reaches further, but only in the deepest third
  s.wear.bait = "glowworm";
  G.hook = 5;
  assert.equal(lures.lureReach(), 1);
  G.hook = 15;
  assert.equal(lures.lureReach(), 1.6);
});

test("no hidden kind is ever met without its lure, by any way a fish can come", () => {
  for (const f of HIDDEN) {
    const s = start(f.w, 7);
    const d = berth(f);
    for (const bait of [null, LURES.find((l) => l.id !== f.hid).id]) {
      s.wear.bait = bait;
      const got = bites(40, d);
      assert.ok(got.length >= 20, `${f.id} ${got.length}`);
      assert.ok(got.every((o) => !o.f.hid), f.id);
      // moonlit fish, the fallback bite and stocking the water all leave it out too
      for (let i = 0; i < 200; i++) assert.ok(!scene.choose(d, true).hid);
      s.sp[f.id] = { n: 1, best: f.c0 };
      for (let i = 0; i < 30; i++) {
        G.fish = [];
        scene.comeMoonlit();
        assert.ok(G.fish.every((o) => !o.f.hid));
      }
      delete s.sp[f.id];
      assert.ok(G.fish.every((o) => !o.f.hid), f.id);
    }
  }
});

test("with its lure at its depth, the hidden kind comes within twenty tries until it is sketched", () => {
  const f = HIDDEN[1],
    s = start(f.w);
  s.wear.bait = f.hid;
  G.hook = berth(f);
  const fish = () => scene.addFish(false, G.hook, BY.carp);
  Math.random = () => 0.99; // no luck at all
  for (let i = 1; i < lures.PITY; i++) {
    game.lureIn(fish());
    assert.ok(!G.cur.f.hid, `try ${i}`);
    assert.equal(s.hunt[f.id], i);
  }
  game.lureIn(fish());
  assert.equal(G.cur.f, f);
  // if it gets away it is still promised
  game.lureIn(fish());
  assert.equal(G.cur.f, f);
  assert.equal(s.hunt[f.id], lures.PITY - 1);
  // out of its depth, nothing counts
  G.hook = f.d1 + 3;
  game.lureIn(fish());
  assert.ok(!G.cur.f.hid);
  assert.equal(s.hunt[f.id], lures.PITY - 1);
  // once sketched there is no promise, only the chance
  G.hook = berth(f);
  s.sp[f.id] = { n: 1, best: f.c0 };
  for (let i = 0; i < 60; i++) game.lureIn(fish());
  assert.ok(!G.cur.f.hid);
  assert.equal(lures.hiddenChance(f, false), 0.08);
  assert.equal(lures.hiddenChance(f, true), 0.16);
  G.wx = f.wx;
  assert.equal(lures.hiddenChance(f, true), 0.25);
});

// Balance: how often the hidden kind bites in each water, with its lure, at its depth
test("in every water the right lure brings its hidden kind now and then, and the others still bite", () => {
  for (const f of HIDDEN) {
    const s = start(f.w, 11);
    s.sp[f.id] = { n: 1, best: f.c0 }; // no twenty-try promise
    s.wear.bait = f.hid;
    const got = bites(160, berth(f)),
      share = got.filter((o) => o.f === f).length / got.length;
    assert.ok(got.length >= 120, `${f.id}: ${got.length} bites`);
    if (process.env.SHARES) console.log(f.id, got.length, (share * 100).toFixed(1) + "%");
    assert.ok(share > 0.03 && share < 0.35, `${f.id}: ${(share * 100).toFixed(1)}%`);
  }
});

test("hidden kinds are kept out of the sketchbook's sixty-four and the waters' pages", () => {
  const s = start(0);
  for (const f of HIDDEN) s.sp[f.id] = { n: 12, best: f.c1, m: 1 };
  assert.equal(seen(), 0);
  assert.equal(seenIn(0), 0);
  assert.deepEqual(progress(0).map((p) => p.of), [8, 8, 7]);
  assert.equal(lures.hiddenFound(), 8);
  assert.ok(has(HIDDEN[0], "moonlit"));
  // they draw a crowd at the museum
  assert.ok(appeal({ id: "guppy" }) > appeal({ id: "flound" }));
  assert.ok(appeal({ id: "guppy" }) < appeal({ id: "master" }));
});

// Bring a fish in from the reel, as tests/mastery.test.mjs does, and return its card
function land(f, q) {
  let card;
  const was = UI.card;
  UI.card = (e) => (card = e);
  UI.open = null;
  G.mode = "reel";
  G.cur = { f, q, x: 0, d: 0 };
  G.fish = [G.cur];
  Object.assign(G, { hook: 0.4, hookedAt: 5, ten: 0.6, sta: 0, reelT: 1, ph: null, tugT: 9, strain: 0, slack: 0, zone: 0, zoneT: 0 });
  tick();
  while (G.landing?.show) tick(); // until it has been swung in
  UI.card = was;
  assert.equal(G.mode, "card");
  return card;
}
test("a hidden catch is new to the book, says so, and pays half as much again as a rare fish", () => {
  const s = start(2);
  G.wx = "clear";
  const rare = land(BY.sturg, 0.5),
    hidden = land(BY.mirror, 0.5);
  assert.ok(Math.abs(hidden.pay - rare.pay * 1.5) <= 1);
  assert.ok(hidden.isNew);
  assert.ok(Math.abs(hidden.bonus - rare.bonus * 1.5) <= 1);
  assert.deepEqual(s.sp.mirror, { n: 1, best: Math.round(22 + 24 * 0.5), w: 0 });
  UI.card(hidden);
  assert.match(element("card").innerHTML, /Hidden discovery/);
  assert.match(element("card").innerHTML, /class="kindh">Hidden/);
  UI.close();
});

test("rewards for hidden discoveries come once each, in order", () => {
  const s = start(0);
  const find = (n) => HIDDEN.slice(0, n).forEach((f) => (s.sp[f.id] = { n: 1, best: f.c0 }));
  assert.equal(lures.hiddenPrize(), null);
  find(2);
  assert.equal(lures.hiddenPrize().id, "pearl");
  assert.equal(lures.hiddenPrize(), null);
  find(5);
  assert.equal(lures.hiddenPrize().id, "stars");
  find(6);
  assert.ok(lures.hiddenPrize().chest);
  assert.ok(s.aquarium.gifts.includes(lures.CHEST));
  assert.equal(lures.hiddenPrize(), null);
  find(8);
  assert.equal(lures.hiddenPrize().id, "gold");
  assert.equal(lures.hiddenPrize(), null);
  for (const f of HIDDEN) s.sp[f.id] = { n: 10, best: f.c1, m: 1 };
  assert.equal(lures.hiddenPrize().id, "celest");
  assert.equal(lures.hiddenPrize(), null);
  assert.deepEqual(s.own, ["pearl", "stars", "gold", "celest"]);
  for (const id of s.own) assert.ok(DECOR.find((d) => d.id === id).gift);
});

test("the first bottle has a feather in it, and older saves that opened it get one", () => {
  const s = start(0);
  Object.assign(s, { letters: 0, open: 1, caught: 3, sent: 0 });
  G.bottle = { x: 300, to: 300 };
  const show = UI.show;
  UI.show = noop;
  game.takeBottle();
  UI.show = show;
  assert.deepEqual(s.own, ["feather"]);
  assert.ok(lures.tackleOpen());
  assert.deepEqual(lures.unseen().map((l) => l.id), ["feather"]);
  state.adopt({ v: 1, letters: 4, own: ["cat"], wear: { bait: "spoon" } });
  assert.deepEqual(state.S.own, ["cat", "feather"]);
  assert.equal(state.S.wear.bait, "spoon");
  state.adopt({ v: 1, letters: 0, own: [] });
  assert.deepEqual(state.S.own, []);
  assert.ok(!lures.tackleOpen());
});

test("the first feather earns a glimpse of a golden tail heading for the shallows, which takes no bait", () => {
  const s = start(0);
  s.own.push("feather");
  lures.useLure("feather");
  assert.equal(s.peek, 1);
  G.fish = [];
  tick();
  assert.equal(s.peek, 2);
  const o = G.fish.find((q) => q.peek);
  assert.equal(o.f.id, "guppy");
  assert.equal(o.dir, -1);
  assert.ok(o.leave);
  // fishing right beside it, it never bites
  G.fish = [o];
  G.mode = "wait";
  G.hook = o.d;
  G.wait = 0;
  for (let i = 0; i < 60; i++) {
    tick();
    assert.notEqual(G.cur, o);
  }
  // only once
  lures.useLure(null);
  lures.useLure("feather");
  assert.equal(s.peek, 2);
});

test("a hidden kind, once sketched, can come moonlit to its own lure", () => {
  const f = HIDDEN[0],
    s = start(0);
  berth(f);
  for (const k of FISH.filter((k) => k.w === 0)) s.sp[k.id] = { n: 1, best: k.c0, m: 1 };
  s.sp[f.id] = { n: 1, best: f.c0 };
  s.wear.bait = f.hid;
  let met = 0;
  for (let i = 0; i < 40; i++) {
    G.fish = [];
    scene.comeMoonlit();
    if (G.fish.some((o) => o.f.id === f.id && o.lit)) met++;
  }
  assert.ok(met > 5, `${met}`);
  // with another lure on, or none, it loses interest, and the rest stay
  while (!G.fish.some((o) => o.f.hid)) scene.comeMoonlit();
  const other = scene.addFish(false, 5, BY.perch);
  lures.useLure(f.hid);
  assert.ok(G.fish.every((o) => !o.leave));
  lures.useLure(null);
  assert.ok(G.fish.every((o) => !!o.leave === !!o.f.hid));
  assert.ok(!other.leave);
  assert.equal(litOf(f).hid, f.hid);
});

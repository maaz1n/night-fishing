// The two fish of the day. Run with node --test tests/daylight.test.mjs. No browser, audio or storage.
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
const { TRIES, SUNS, SHUT, BLUSH, dayOpen } = await import("../js/daylight.js");
const { has, progress } = await import("../js/mastery.js");
const { seen, rng } = await import("../js/util.js");
const { FISH, HIDDEN, DAYLIGHT, LURES, BY, WATERS, litOf } = await import("../js/data.js");
const initial = structuredClone(G);
const [BREAM, SUNFIN] = DAYLIGHT;
const sketch = (f, more) => (state.S.sp[f.id] = { n: 1, best: f.c0, ...more });

// In one of their waters with a bare hook, that water's hidden kind sketched, over deep enough water
function start(f, seed = 1, open = true) {
  Math.random = rng(seed);
  state.resetSave();
  const s = state.S;
  Object.assign(s, { coins: 0, open: 8, loc: f.w, caught: 60, sound: false, music: false, vibrate: false });
  Object.assign(s.up, { line: 7, lure: 4, reel: 4, lamp: 4 });
  for (const w of [5, 6, 7]) s.play[w] = 1;
  Object.assign(G, structuredClone(initial), { mode: "idle", up: false, fading: null });
  UI.open = null;
  UI.say = "";
  UI.sayT = 0;
  scene.resize();
  scene.enterWater(f.w, true);
  if (open) sketch(HIDDEN.find((h) => h.w === f.w));
  G.at = 1;
  Object.assign(G, { mode: "wait", hook: (f.d0 + f.d1) / 2, wait: 0, fish: [], wx: "rain" });
  game.step(1 / 30); // the ribbon is there from the first frame
  return s;
}
const tick = (dt = 1 / 30) => game.step(dt);
// Under a flower with this many seconds left, until it has shut. Says what it brought.
function flower(left) {
  const d = (BREAM.d0 + BREAM.d1) / 2;
  Object.assign(G, { mode: "wait", hook: d, cur: null, fish: [], wait: 0, ring: 0 });
  G.bloom = { d: d - 2, x: G.hx, px: G.hx, l: left, a: 1, k: 0 };
  const b = G.bloom;
  let dawn = 0;
  for (let t = 0; t < left + 0.5 && !b.done && G.bloom; t += 1 / 30) {
    G.wait = 0;
    tick();
    dawn = Math.max(dawn, b.dawn || 0);
  }
  const got = G.cur;
  if (got) got.st = "flee";
  G.bloom = null;
  return { f: got?.f, dawn, done: b.done, l: b.l };
}
// Keep the hook still in the dark for so long, with the ribbon somewhere else
function dark(seconds, each = () => {}) {
  Object.assign(G, { mode: "wait", cur: null, fish: [], wait: 0, sunT: 0 });
  for (let t = 0; t < seconds; t += 1 / 30) {
    G.rib.b = G.rib.d = 70;
    G.wait = 0;
    each(t);
    tick();
    if (G.cur) return G.cur.f;
  }
  return null;
}

test("both are drawn, have a home, and are kept out of every count", () => {
  assert.deepEqual(DAYLIGHT.map((f) => [f.id, f.w]), [["daybreak", 5], ["midnight", 7]]);
  const s = start(BREAM, 1, false);
  for (const f of DAYLIGHT) {
    assert.equal(BY[f.id], f);
    assert.ok(!FISH.includes(f) && !HIDDEN.includes(f));
    assert.ok(WATERS[f.w].homes[f.id] && f.d1 > f.d0 && f.d1 < WATERS[f.w].floor);
    assert.ok(f.hint && f.clue && f.note && f.day && f.hid);
    assert.ok(!LURES.some((l) => l.id === f.hid));
    sketch(f, { n: 12, m: 1 });
  }
  assert.equal(seen(), 0);
  assert.equal(lures.hiddenFound(), 0);
  assert.deepEqual(progress(5).map((p) => p.n), [0, 0, 0]);
  assert.ok(has(BREAM, "moonlit"));
  // no reward that is for the eight, and the sundial once
  assert.ok(lures.hiddenPrize().sundial);
  assert.ok(s.aquarium.gifts.includes(lures.SUNDIAL));
  assert.equal(lures.hiddenPrize(), null);
  s.aquarium.gifts.length = 0;
  delete s.sp.midnight;
  assert.equal(lures.hiddenPrize(), null);
});

test("the Daybreak Bream comes as a flower shuts, and not as it opens", () => {
  start(BREAM);
  Math.random = () => 0.01; // as lucky as can be
  const late = flower(4);
  assert.equal(late.f, BREAM);
  assert.ok(late.dawn > 0.9);
  assert.ok(late.l <= SHUT + 0.05, `${late.l}`);
  // arriving as it opens brings the usual ones, as it always has
  const early = flower(14);
  assert.ok(early.done && early.f !== BREAM);
  assert.equal(early.dawn, 0);
});

test("seven small suns bring the Midnight Sunfin to a hook that keeps still in the dark", () => {
  start(SUNFIN);
  Math.random = () => 0.01;
  let most = 0;
  assert.equal(dark(12, () => (most = Math.max(most, Math.ceil(G.suns)))), SUNFIN);
  assert.equal(most, SUNS);
  // moving the hook puts them out
  start(SUNFIN);
  Math.random = () => 0.01;
  dark(4);
  assert.ok(G.suns > 2, `${G.suns}`);
  G.hold = true;
  for (let i = 0; i < 6; i++) tick();
  G.hold = false;
  assert.equal(G.suns, 0);
  assert.ok(G.sunT > 0);
  // and none rise near the ribbon
  start(SUNFIN);
  Object.assign(G, { cur: null, fish: [], suns: 0, sunT: 0 });
  for (let t = 0; t < 12; t += 1 / 30) {
    Object.assign(G.rib, { b: G.hook, p: 0 }); // which is just out of it
    G.wait = 0;
    tick();
    assert.equal(G.suns, 0);
  }
});

test("each comes by the fifth proper try, and is still promised if it gets away", () => {
  for (const [f, go] of [[BREAM, () => flower(4).f], [SUNFIN, () => dark(12, (t) => t > 9 && (G.sunT = 9))]]) {
    const s = start(f);
    Math.random = () => 0.99; // no luck at all
    for (let i = 1; i < TRIES; i++) {
      assert.notEqual(go(), f, `${f.id} ${i}`);
      assert.equal(s.hunt[f.id], i);
    }
    assert.equal(go(), f);
    assert.equal(go(), f);
    // once sketched there is only the chance
    sketch(f);
    assert.notEqual(go(), f);
  }
});

test("neither comes to a lure, or before its water's hidden kind, or at the wrong depth", () => {
  for (const [f, go] of [[BREAM, () => flower(4)], [SUNFIN, () => ({ f: dark(12) })]]) {
    const s = start(f, 3);
    Math.random = () => 0.01;
    for (const l of LURES) {
      s.wear.bait = l.id;
      const got = go();
      assert.ok(got.f !== f && !got.dawn && !G.suns, `${f.id} ${l.id}`);
    }
    start(f, 3, false);
    Math.random = () => 0.01;
    assert.ok(!dayOpen(f));
    const got = go();
    assert.ok(got.f !== f && !got.dawn && !G.suns, f.id);
  }
  start(SUNFIN);
  Math.random = () => 0.01;
  G.hook = SUNFIN.d1 + 3;
  assert.notEqual(dark(12), SUNFIN);
});

test("no other way of fishing brings them, except moonlit to a bare hook", () => {
  for (const f of DAYLIGHT) {
    const s = start(f, 5);
    sketch(f);
    for (let i = 0; i < 300; i++) assert.ok(!scene.choose(G.hook, true).hid);
    const met = (bait) => {
      s.wear.bait = bait;
      let n = 0;
      for (let i = 0; i < 300; i++) {
        G.fish = [];
        scene.comeMoonlit();
        n += G.fish.some((o) => o.f.id === f.id && o.lit);
      }
      return n;
    };
    assert.ok(met(null) > 5, f.id);
    assert.equal(met("feather"), 0);
    s.wear.bait = null;
    while (!G.fish.some((o) => o.f.hid)) scene.comeMoonlit();
    lures.useLure("feather");
    assert.ok(G.fish.filter((o) => o.f.hid).every((o) => o.leave));
    assert.equal(litOf(f).hid, f.hid);
    delete s.sp[f.id];
    assert.equal(met(null), 0);
  }
});

test("the sketchbook reveals the bare-hook clue, then shows both discoveries in one grid", () => {
  const s = start(BREAM, 1, false),
    page = () => {
      G.mode = "idle";
      UI.show("book", 5);
      UI.tab = 5;
      const html = element("body").innerHTML;
      UI.close();
      return html;
    };
  const had = page();
  assert.match(had, /data-h="lion"/);
  assert.doesNotMatch(had, /daybreak|Bare hook/);
  assert.ok(!had.includes(BREAM.clue));
  sketch(HIDDEN[5]);
  const open = page();
  assert.match(open, /data-f="lion".*data-h="daybreak"/s);
  assert.match(open, /Discoveries · all waters<b>1 \/ 10/);
  assert.ok(open.includes(BREAM.clue) && open.includes("Bare hook"));
  assert.ok(!open.includes(BREAM.name));
  sketch(BREAM);
  const both = page();
  assert.match(both, /Discoveries · all waters<b>2 \/ 10/);
  assert.match(both, /Water progress<\/b><span>0 \/ 23/);
  assert.equal(both.match(/class="hid-rule"/g).length, 1);
  assert.match(both, /Discoveries<\/span><\/h3><div class="grid"><button class="fishb" data-f="lion".*?<\/button><button class="fishb" data-f="daybreak"/s);
  assert.ok(both.includes(BREAM.name));
  assert.doesNotMatch(both, /hid-mystery|fish of the day/i);
  assert.equal(s.sp.daybreak.w, 1);
  assert.equal(s.sp.midnight, undefined);
});

test("older saves load, and can meet them at once where the hidden kind is sketched", async () => {
  const { pack, unpack } = await import("../js/backup.js");
  state.adopt({ v: 1, open: 8, sp: { lion: { n: 1, best: 20 } } });
  assert.ok(dayOpen(BREAM) && !dayOpen(SUNFIN));
  for (const f of DAYLIGHT) sketch(f);
  assert.ok(lures.hiddenPrize().sundial);
  const { save } = unpack(pack());
  assert.ok(save.sp.daybreak && save.sp.midnight);
  assert.ok(save.aquarium.gifts.includes(lures.SUNDIAL));
});

// How long each takes somebody who knows what to do, with bites and the next cast in between
test("each takes a few minutes of trying", () => {
  const runs = 24,
    minutes = { daybreak: [], midnight: [] };
  for (let seed = 1; seed <= runs; seed++)
    for (const f of DAYLIGHT) {
      start(f, seed * 7);
      let t = 0;
      const dt = 1 / 20;
      for (; t < 1800; t += dt) {
        if (f === BREAM) {
          // wait above a flower until it turns, then go down under it
          const b = G.bloom;
          const to = !b || b.done ? 8 : b.dawn > 0 ? b.d + 1.7 : Math.max(2, b.d - 2.5);
          G.hook += Math.max(-2.2 * dt, Math.min(2.2 * dt, to - G.hook));
        } else if (!G.suns && !G.sunT && Math.abs(G.rib.d - G.hook) < 5)
          G.hook += G.hook > 21 ? -2 * dt : 2 * dt;
        tick(dt);
        if (G.mode === "bite") {
          const got = G.cur.f;
          G.cur.st = "flee";
          G.cur = null;
          G.mode = "wait";
          if (got === f) break;
          t += 20; // that one has to be reeled in
          G.wait = 0;
          if (G.bloom) G.bloom.l -= 20;
        }
        if (G.mode === "watch") G.mode = "wait";
      }
      minutes[f.id].push(t / 60);
    }
  for (const [id, m] of Object.entries(minutes)) {
    m.sort((a, b) => a - b);
    const mid = m[runs / 2];
    if (process.env.SHARES) console.log(id, "median", mid.toFixed(1), "longest", m.at(-1).toFixed(1), "min");
    assert.ok(mid > 0.5 && mid < 10, `${id} ${mid.toFixed(1)}`);
    assert.ok(m.at(-1) < 28, `${id} ${m.at(-1).toFixed(1)}`);
  }
});

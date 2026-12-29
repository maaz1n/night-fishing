// Things that pass by, and the Night Journal. Run with node --test tests/night-journal.test.mjs.
// No browser, audio or storage.
import assert from "node:assert/strict";
import test from "node:test";

const noop = () => {};
const canvas = new Proxy({}, { get: (o, k) => o[k] ?? (() => canvas) });
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    innerHTML: "", style: {}, dataset: {}, children: [],
    classList: { set: new Set(), toggle(k, on) { on ? this.set.add(k) : this.set.delete(k); }, add: noop, remove: noop, contains: () => true },
    append: noop, remove: noop, replaceChildren: noop, focus: noop, setAttribute: noop, getContext: () => canvas,
    getBoundingClientRect: () => ({ width: 390, height: 800 }),
    querySelector: element, querySelectorAll: () => [],
  });
  return elements.get(id);
}
Object.assign(globalThis, {
  document: { getElementById: element, createElement: element, querySelector: element },
  matchMedia: () => ({ matches: !!process.env.REDUCED_MOTION }),
  devicePixelRatio: 1, setTimeout: noop, requestAnimationFrame: noop,
});
Object.defineProperty(globalThis, "localStorage", { value: { getItem: () => null, setItem: noop } });

const state = await import("../js/state.js");
const { G } = state;
const { UI } = await import("../js/ui.js");
const game = await import("../js/game.js");
const scene = await import("../js/scene.js");
const { render } = await import("../js/render.js");
const { pack, unpack } = await import("../js/backup.js");
const { rng } = await import("../js/util.js");
const { WATERS } = await import("../js/data.js");
const { PASSING, PASS, FROM, startPassing, canSignal, signal, facing, fisherX, LONG, REACH } = await import("../js/passing.js");
const initial = structuredClone(G);

function start(loc = 0, seed = 1) {
  Math.random = rng(seed);
  state.resetSave();
  const s = state.S;
  Object.assign(s, { open: 8, letters: 1, loc, caught: 60, told: 8, offered: true, sound: false, music: false, vibrate: false });
  Object.assign(s.up, { line: 7, lamp: 4 });
  Object.assign(G, structuredClone(initial), { mode: "idle", up: false, note: null, fading: null });
  UI.open = null;
  UI.sayT = 0;
  scene.resize();
  scene.enterWater(loc, true);
  // nothing else drifts in while these run
  G.moonT = G.bottleT = G.wxT = 1e5;
  return s;
}
const tick = (seconds, each = noop) => {
  for (let i = 0; i < seconds * 30; i++) {
    each();
    game.step(1 / 30);
  }
};
// Until it has gone, with a look at it now and then
function watch(each = noop) {
  let n = 0;
  while (G.pass && n < 6000) {
    each();
    game.step(1 / 30);
    if (n++ % 40 === 0) render();
  }
  assert.equal(G.pass, null);
}

test("each one can be watched in every water it keeps to, and pays nothing", () => {
  for (const k of PASSING)
    for (const loc of k.at) {
      const s = start(loc),
        { coins, earned } = s;
      startPassing(k.id);
      watch();
      const e = s.journal[k.id];
      assert.equal(e.n, 1, `${k.id} in ${WATERS[loc].name}`);
      assert.equal(e.loc, loc);
      assert.deepEqual([s.coins, s.earned], [coins, earned]);
      assert.ok(G.passT > 200);
    }
});

test("every water has something to see", () => {
  WATERS.forEach((w, i) => assert.ok(PASSING.filter((k) => k.at.includes(i)).length > 1, w.name));
});

test("they start after a few catches, and the whole journal can be filled by waiting", () => {
  const s = start(0);
  s.caught = FROM - 1;
  tick(200);
  assert.equal(G.pass, null);
  s.caught = FROM;
  tick(110);
  assert.ok(G.pass);
  for (let round = 0; round < 12 && Object.keys(s.journal).length < PASSING.length; round++)
    for (const loc of [0, 3, 4, 6]) {
      scene.enterWater(loc, true);
      G.wxT = G.bottleT = G.moonT = 1e5;
      G.passT = 1;
      tick(60);
    }
  assert.equal(Object.keys(s.journal).length, PASSING.length);
});

test("what is at the surface waits for the line to come up", () => {
  const s = start(6);
  G.mode = "wait";
  G.hook = 20;
  G.passT = 0.1;
  const hold = () => Object.assign(G, { mode: "wait", hook: 20, cur: null, wait: 0 });
  tick(5, hold);
  assert.ok(G.passNext);
  assert.equal(G.pass, null);
  Object.assign(G, { mode: "idle", hook: 0 });
  tick(1);
  assert.ok(G.pass);
  assert.deepEqual(s.journal, {});
});

test("one that has not been seen waits, and comes back sooner if it has to go", () => {
  const s = start(4);
  startPassing("ship");
  tick(2);
  const hold = () => Object.assign(G, { mode: "wait", hook: 40, cur: null, wait: 0 });
  tick(4, hold);
  const { t } = G.pass;
  tick(40, hold);
  assert.equal(G.pass.t, t);
  Object.assign(G, { mode: "idle", hook: 0 });
  tick(12);
  assert.ok(s.journal.ship);

  start(4);
  startPassing("ship");
  tick(82, hold);
  assert.equal(G.pass, null);
  assert.deepEqual(state.S.journal, {});
  assert.ok(G.passT < 91);
});

test("an open page stops the clock", () => {
  start(2);
  startPassing("geese");
  tick(5);
  const { t } = G.pass;
  UI.open = "book";
  tick(200);
  UI.open = null;
  assert.equal(G.pass.t, t);
});

test("signalling back is answered, and adds a line", () => {
  const s = start(1);
  startPassing("fisher");
  assert.equal(canSignal(), false);
  tick(14);
  UI.tick(0);
  assert.ok(!element("signal").classList.set.has("away"));
  let dark = 0;
  signal();
  assert.equal(canSignal(), false);
  watch(() => (dark = Math.max(dark, G.wink)));
  assert.ok(dark > 0.9);
  assert.equal(G.wink, 0);
  assert.equal(s.journal.fisher.more, 1);
  // Answered at the last moment, they still have time to reply
  start(1);
  startPassing("fisher");
  tick(28.8);
  signal();
  watch();
  assert.equal(state.S.journal.fisher.more, 1);
});

test("geese stay until they are ready, unless the oars go in", () => {
  const s = start(2);
  startPassing("geese");
  watch();
  assert.equal(s.journal.geese.more, 1);
  start(2);
  startPassing("geese");
  tick(14);
  const before = G.pass.t;
  G.row = 1;
  tick(1);
  G.row = 0;
  assert.ok(G.pass.scared);
  watch();
  assert.ok(before < 20);
  assert.equal(state.S.journal.geese.more, 0);
});

test("dolphins come along with a boat that rows", () => {
  const s = start(3);
  startPassing("dolphins");
  tick(10);
  assert.equal(s.journal.dolphins.more, 0);
  G.row = 1;
  tick(4);
  assert.ok(G.pass.pod.every((o) => Math.abs(o.x - G.hx) < 260));
  G.row = 0;
  watch();
  assert.equal(s.journal.dolphins.more, 1);
  // Rowing for ever does not keep them for ever
  start(3);
  startPassing("dolphins");
  G.row = 1;
  tick(90, () => (G.at = 0.5));
  assert.equal(G.pass, null);
});

// The line is down and the boat is at the very top of the screen
const lowered = () => Object.assign(G, { mode: "wait", hook: 10, cur: null, wait: 0 });

test("dolphins swim on while the boat is at the top of the screen", () => {
  const s = start(3);
  startPassing("dolphins");
  tick(5);
  tick(4, lowered);
  const sy = scene.SURF - G.cam;
  assert.ok(sy > 0 && sy < scene.SURF * 0.5, `the surface is at ${sy}`);
  const { t } = G.pass;
  for (let i = 0; i < 20; i++) {
    const was = G.pass.pod.map((o) => [o.x, o.q]);
    tick(0.5, lowered);
    G.pass.pod.forEach((o, j) => assert.ok(o.x !== was[j][0] && o.q !== was[j][1]));
  }
  // it still waits to be seen
  assert.equal(G.pass.t, t);
  assert.deepEqual(s.journal, {});
});

test("geese and the other fisher settle before they wait", () => {
  start(0);
  startPassing("geese");
  tick(4);
  assert.ok(G.pass.birds.some((b) => !b.wet));
  tick(12, lowered);
  assert.ok(G.pass.birds.every((b) => b.wet && !b.gone));
  start(3);
  startPassing("fisher");
  tick(4);
  tick(12, lowered);
  const x = fisherX(G.pass);
  tick(3, lowered);
  assert.equal(fisherX(G.pass), x);
  assert.ok(Math.abs(x - scene.W * 0.83) < 1);
});

test("dolphins turn round under the water, and never swim tail first", () => {
  let turns = 0;
  const ways = [() => 0, (t) => (t > 8 && t < 12 ? 1 : 0), (t) => (t > 6 ? (Math.floor(t / 3) % 2 ? 1 : -1) : 0)];
  for (const seed of [1, 2, 3, 4])
    for (const way of ways) {
      start(3, seed);
      const p = startPassing("dolphins");
      while (G.pass === p) {
        const was = p.pod.map((o) => ({ x: o.x, face: facing(o) })),
          at = G.at;
        G.row = way(p.t);
        game.step(1 / 60);
        const water = (G.at - at) * scene.span();
        p.pod.forEach((o, i) => {
          const face = facing(o);
          assert.ok(Math.abs(face - was[i].face) < 0.25, "it comes round a little at a time");
          if (Math.abs(face) < 1) {
            // nose and tail are both under
            const reach = LONG / 2 / REACH;
            assert.ok(o.q - reach > 1 && o.q + reach < 2, `turning at ${o.q}`);
          }
          if (was[i].face * face < 0) turns++;
          if (Math.abs(face) === 1 && was[i].face === face)
            assert.ok((o.x - was[i].x + water) * face > 0, `tail first at ${p.t}`);
        });
      }
    }
  G.row = 0;
  assert.ok(turns > 20);
});

test("the water splashes where a dolphin's nose goes through it", () => {
  start(3);
  const p = startPassing("dolphins"),
    o = p.pod[0];
  p.pod = [o];
  tick(3);
  let rings = 0;
  for (let i = 0; i < 60 * 8; i++) {
    const had = new Set(G.parts);
    game.step(1 / 60);
    const ring = G.parts.find((r) => r.k === "o" && !had.has(r));
    if (!ring) continue;
    rings++;
    assert.ok(Math.abs(ring.x - o.x) > 20 && (ring.x - o.x) * o.dir > 0);
    assert.ok(o.q > 0.7 && o.q < 0.76, `it went in at ${o.q}`);
  }
  assert.ok(rings > 1);
});

test("the other fisher keeps clear of a bottle, and of Bea and Ansel", () => {
  const picks = () => {
    const got = new Set();
    for (let i = 0; i < 60; i++) {
      G.passT = 0;
      tick(0.1);
      got.add(G.pass.id);
      G.pass = null;
    }
    return got;
  };
  const s = start(0);
  assert.ok(picks().has("fisher"));
  G.bottle = { x: 300, to: 300 };
  assert.ok(!picks().has("fisher"));
  G.bottle = null;
  s.sent = 3;
  assert.ok(!picks().has("fisher"));
  // and a bottle waits for them
  start(1);
  startPassing("fisher");
  G.bottleT = 1;
  tick(20);
  assert.equal(G.bottle, null);
  watch();
  tick(2);
  assert.ok(G.bottle);
});

test("rowing to another water leaves it behind", () => {
  start(4);
  startPassing("whale");
  tick(2);
  scene.enterWater(5, true);
  assert.equal(G.pass, null);
  render();
});

test("the journal shows pages, outlines and what is new", () => {
  const s = start(0);
  UI.show("journal");
  const empty = element("body").innerHTML;
  assert.equal(empty.match(/data-blank=/g).length, PASSING.length);
  assert.doesNotMatch(empty, /Not yet seen|Still water, somewhere to rest|journal-sketch/);
  UI.close();
  startPassing("dolphins");
  watch();
  assert.equal(s.journal.dolphins.read, 0);
  UI.show("book");
  assert.match(element("body").innerHTML, /class="bookmark dot" aria-label="Night Journal, 1 of 7, new"/);
  UI.close();
  UI.show("journal");
  const html = element("body").innerHTML;
  assert.ok(html.includes(PASS.dolphins.text) && html.includes(PASS.dolphins.nudge));
  assert.ok(!html.includes(PASS.dolphins.more) && !html.includes(PASS.whale.name));
  assert.ok(!html.includes("undefined") && !html.includes("Invalid"));
  assert.equal(s.journal.dolphins.read, 1);
  assert.equal(html.match(/data-blank=/g).length, PASSING.length - 1);
  assert.match(html, /class="journal-sketch"/);
  UI.close();
  UI.show("book");
  assert.match(element("body").innerHTML, /class="bookmark" aria-label="Night Journal, 1 of 7"/);
  UI.close();
});

test("every discovered encounter has a static sketch and its own journal entry", () => {
  const s = start();
  for (const [i, k] of PASSING.entries())
    s.journal[k.id] = { loc: k.at[0], at: Date.now() + i, n: 1, more: 1, read: 1 };
  UI.show("journal");
  const html = element("body").innerHTML;
  assert.equal(html.match(/class="journal-sketch"/g).length, PASSING.length);
  assert.doesNotMatch(html, /data-blank|<canvas|undefined|Empty pages/);
  for (const k of PASSING) {
    assert.ok(html.includes(k.text));
    assert.ok(html.includes('id="lines-' + k.id + '"'));
    if (k.more) assert.ok(html.includes(k.more));
  }
  for (const [entry] of html.matchAll(/<article[^]*?<\/article>/g))
    assert.doesNotMatch(entry, /<button|onclick|role="button"/);
  UI.close();
});

test("a copy of the save carries the journal, and a damaged one is refused", () => {
  const s = start(4);
  startPassing("whale");
  watch();
  assert.deepEqual(unpack(pack()).save.journal, s.journal);
  const altered = (change) => {
    const o = JSON.parse(pack());
    change(o.save);
    return JSON.stringify(o);
  };
  assert.ok(unpack(altered((s) => delete s.journal)));
  for (const change of [
    (s) => (s.journal = []),
    (s) => (s.journal.whale = 1),
    (s) => (s.journal.whale.loc = 12),
    (s) => (s.journal.whale.at = "today"),
  ])
    assert.equal(unpack(altered(change)), null, String(change));
  state.adopt({ v: 1, caught: 9 });
  assert.deepEqual(state.S.journal, {});
});

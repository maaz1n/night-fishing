// Run with node --test tests/roam.test.mjs. No server, audio or player storage.
import assert from "node:assert/strict";
import test from "node:test";

let now = 0;
const noop = () => {};
const canvas = new Proxy({}, { get: (o, k) => o[k] ?? (() => canvas) });
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    style: {}, children: [], classList: { toggle: noop, add: noop, remove: noop },
    append: noop, remove: noop, replaceChildren: noop, focus: noop, getContext: () => canvas,
    getBoundingClientRect: () => ({ width: 390, height: 800 }),
    querySelector: element, querySelectorAll: () => [],
  });
  return elements.get(id);
}
Object.assign(globalThis, {
  document: { getElementById: element, createElement: element, querySelector: element },
  matchMedia: () => ({ matches: false }),
  devicePixelRatio: 1, setTimeout: noop, requestAnimationFrame: noop,
});
performance.now = () => now;
Object.defineProperty(globalThis, "localStorage", { value: { getItem: () => null, setItem: noop } });

const state = await import("../js/state.js");
const { G } = state;
const { UI } = await import("../js/ui.js");
const game = await import("../js/game.js");
const scene = await import("../js/scene.js");
const { FISH, HIDDEN, WATERS, LINE } = await import("../js/data.js");
const { rng } = await import("../js/util.js");
const initial = structuredClone(G);

function start(seed, loc) {
  Math.random = rng(seed);
  state.resetSave();
  Object.assign(state.S, { caught: 45, open: 8, loc, offered: true, told: 9, sound: false, music: false });
  Object.assign(state.S.up, { line: 7, lure: 3, reel: 3, lamp: 3 });
  Object.assign(G, structuredClone(initial), { mode: "idle", up: false, note: null, fading: null });
  UI.open = null;
  UI.sayT = 0;
  scene.resize();
  scene.enterWater(loc, true);
  Object.assign(G, { moonT: 1e5, wxT: 1e5, passT: 1e5, bottleT: 1e5 });
}
function tick(seconds, each = noop, fps = 30) {
  for (let i = 0; i < seconds * fps; i++) {
    now += 1000 / fps;
    game.step(1 / fps);
    each(i);
  }
}
const kind = (id) => FISH.find((f) => f.id === id);
// One fish and nothing else, in the middle of the screen
function alone(loc, id, d, set = {}) {
  start(1, loc);
  const o = scene.addFish(false, d, kind(id));
  G.fish = [Object.assign(o, { x: 195, dir: 1, v: 24, a: 1 }, set)];
  return o;
}
const SCHOOLS = [[0, "sprat"], [1, "minnow"], [5, "window"], [7, "smelt"], [7, "glass"]];
const schoolsOf = () => new Set(G.fish.filter((o) => o.school).map((o) => o.school));

test("fish on the reef are not turned back and forth by the current", () => {
  let turns = 0, seen = 0, rode = 0;
  for (let seed = 1; seed <= 4; seed++) {
    start(seed, 3);
    const was = new Map();
    tick(40, () => {
      for (const o of G.fish) {
        if (was.has(o) && was.get(o) !== o.dir) turns++;
        was.set(o, o.dir);
        seen += 1 / 30;
        if (Math.abs(o.vx) > 40) rode++;
      }
    });
  }
  // it used to be more than twenty a minute for each of them
  assert.ok(turns / (seen / 60) < 8, `${turns / (seen / 60)}`);
  assert.ok(rode > 0, "the current still carries them");
});

test("a turn slows it down first, and the head leads the tail", () => {
  for (const fps of [30, 60, 120]) {
    const o = alone(0, "perch", 5);
    tick(1, noop, fps);
    assert.ok(o.vx > 20 && o.head === 0);
    o.dir = -1;
    let led = 0, most = 0, took = 0, vx = o.vx, head = o.head;
    tick(3, () => {
      led = Math.max(led, o.head - o.tail);
      most = Math.max(most, Math.abs(o.head - head), Math.abs(o.vx - vx) / 24);
      if (o.head < Math.PI - 0.1) took += 1 / fps;
      [vx, head] = [o.vx, o.head];
      assert.ok(o.head > -0.01 && o.head < Math.PI + 0.01);
    }, fps);
    assert.ok(led > 0.3, `${led}`);
    assert.ok(most < 0.2 * (60 / fps) + 0.02, `${fps}: ${most}`);
    assert.ok(took > 0.3 && took < 1.5, `${took}`);
    assert.ok(o.vx < -20);
  }
});

test("one that gives up on the hook swims back to its depth, leaning into it", () => {
  for (const [dir, deep] of [[1, 5], [-1, 5], [1, -4], [-1, -4]]) {
    const o = alone(2, "trout", 9, { dir });
    const from = o.d + deep;
    o.d = from;
    let last = o.d, lean = 0;
    tick(1.5, () => {
      assert.ok(Math.abs(o.d - last) * 30 < 0.65, "no faster than it can swim");
      last = o.d;
      if (Math.abs(o.rot) > Math.abs(lean)) lean = o.rot;
    });
    assert.ok(Math.abs(lean) > 0.1);
    // nose up on the way up, whichever way it faces
    assert.equal(o.dir, dir);
    assert.equal(Math.sign(lean), -Math.sign(deep) * dir);
    tick(20);
    assert.ok(Math.abs(o.d - o.home) < 0.6);
  }
});

test("small fish come in schools that stay together and turn together", () => {
  for (const [loc, id] of SCHOOLS) {
    let met = 0, together = 0, of = 0;
    for (let seed = 1; seed <= 8; seed++) {
      start(seed, loc);
      for (const g of schoolsOf()) {
        const all = G.fish.filter((o) => o.school === g);
        if (all[0].f.id !== id) continue;
        met++;
        assert.ok(all.length <= scene.SCHOOL[1], `${id} ${all.length}`);
        assert.ok(all.every((o) => o.f.id === id));
      }
      tick(20, (i) => {
        if (i % 10) return;
        for (const g of schoolsOf()) {
          const l = g.lead;
          if (l?.f.id !== id) continue;
          for (const o of G.fish) {
            if (o.school !== g || o === l || o.far) continue;
            of++;
            if (o.dir === l.dir && Math.abs(o.x - l.x) < o.f.px * 5) together++;
          }
        }
      });
    }
    assert.ok(met > 0, id);
    assert.ok(together / of > 0.85, `${id} ${together / of}`);
  }
});

test("a school goes on when its leader is gone, and one that is alone joins it", () => {
  start(1, 0);
  G.fish = [];
  const make = (x, school, ox) =>
    Object.assign(scene.addFish(false, 5, kind("sprat")), { x, dir: 1, v: 20, a: 1, school, ox, od: 0 });
  const g = {}, [a, b, c] = [make(200, g, 0), make(180, g, -20), make(160, g, -40)];
  tick(0.5);
  assert.equal(g.lead, a);
  G.fish.splice(G.fish.indexOf(a), 1);
  const at = b.x;
  tick(0.5);
  assert.ok(g.lead === b || g.lead === c);
  assert.ok(Math.abs(b.x - at) < 15, "nobody jumps");
  const d = make(60);
  delete d.school;
  tick(12);
  assert.equal(d.school, g);
  assert.ok(!d.far && Math.abs(d.x - g.lead.x) < 120);
});

test("schools do not crowd the water or leave it empty of others", () => {
  for (let loc = 0; loc < 8; loc++) {
    start(3, loc);
    const n = scene.popN();
    let most = 0, others = 0, k = 0;
    tick(30, () => {
      most = Math.max(most, G.fish.length);
      others += G.fish.filter((o) => !o.school).length;
      k++;
    });
    assert.ok(most <= Math.max(n * 1.35, n + 24), `${loc}: ${most} for ${n}`);
    assert.ok(others / k >= n * 0.35, `${loc}: ${others / k} of ${n}`);
  }
});

test("a crab keeps to the sea bed and nothing in the water moves in jumps", () => {
  for (let loc = 0; loc < 8; loc++) {
    start(5, loc);
    const was = new Map();
    tick(20, () => {
      for (const o of G.fish) {
        const p = was.get(o);
        if (p && o.st === "swim") {
          assert.ok(Math.abs(o.x - p[0]) < 5, `${o.f.id} across ${o.x - p[0]}`);
          assert.ok(Math.abs(o.d - p[1]) < 0.12, `${o.f.id} down ${o.d - p[1]}`);
        }
        was.set(o, [o.x, o.d]);
        if (o.f.form === "crab") assert.ok(Math.abs(o.d - scene.floorAt(o.x)) < 1.2);
      }
    });
  }
});

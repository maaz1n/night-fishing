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
const { notice } = await import("../js/roam.js");
const { FISH, HIDDEN, WATERS, LINE } = await import("../js/data.js");
const { rng } = await import("../js/util.js");
const initial = structuredClone(G);

function start(seed, loc) {
  Math.random = rng(seed);
  state.resetSave();
  Object.assign(state.S, { caught: 45, open: 8, loc, told: 9, sound: false, music: false });
  Object.assign(state.S.up, { line: 7, lure: 3, reel: 3, lamp: 3 });
  Object.assign(G, structuredClone(initial), { mode: "idle", up: false, fading: null });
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
  // in the middle of a long swim
  G.fish = [Object.assign(o, { x: 195, dir: 1, v: 24, a: 1, act: "go", spell: 1e3, bold: 0.5 }, set)];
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
    tick(2, noop, fps);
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
    tick(20, () => (o.x = 195)); // it takes a new depth if it goes out of sight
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
    let n, most = 0, others = 0, k = 0;
    for (let seed = 1; seed <= 6; seed++) {
      start(seed, loc);
      n = scene.popN();
      tick(20, () => {
        most = Math.max(most, G.fish.length);
        others += G.fish.filter((o) => !o.school).length;
        k++;
      });
    }
    assert.ok(most <= Math.max(n * 1.35, n * 4), `${loc}: ${most} for ${n}`);
    assert.ok(others / k >= n * 0.3, `${loc}: ${others / k} of ${n}`);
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

test("gobies, flounders and crabs live on the sand, rest there and make short trips", () => {
  for (const [loc, id] of [[0, "goby"], [0, "flound"], [5, "biscuit"]]) {
    let rest = 0, went = 0, k = 0;
    for (let seed = 1; seed <= 6; seed++) {
      start(seed, loc);
      G.at = 0.8;
      G.fish = [];
      const o = Object.assign(scene.addFish(false, 15, kind(id)), { x: 195, dir: 1 });
      o.d = scene.floorAt(o.x) - 6;
      G.fish = [o];
      tick(6);
      const at = o.x;
      tick(20, () => {
        if (o.x < 0 || o.x > scene.W) return;
        assert.ok(Math.abs(scene.floorAt(o.x) - o.d) < 0.9, `${id} ${scene.floorAt(o.x) - o.d}`);
        k++;
        if (Math.abs(o.vx) < 1) rest++;
        went = Math.max(went, Math.abs(o.x - at));
      });
    }
    assert.ok(rest / k > 0.3 && rest / k < 0.95, `${id} rests ${rest / k}`);
    assert.ok(went > 15, `${id} ${went}`);
  }
});

test("jellyfish pulse up and sink, squid go backwards in bursts, and others stop for a rest", () => {
  const watch = (loc, id, d, set) => {
    const o = alone(loc, id, d, { spell: 2, ...set }), l = [];
    G.at = 0.8;
    tick(40, () => {
      if (o.x > 0 && o.x < scene.W) l.push({ d: o.d, vd: o.vd, vx: o.vx, head: o.head, dir: o.dir, act: o.act });
    });
    return l;
  };
  const jelly = watch(5, "teacup", 14, { v: 6 });
  assert.ok(Math.max(...jelly.map((s) => s.d)) - Math.min(...jelly.map((s) => s.d)) > 1.5);
  assert.ok(jelly.some((s) => s.vd < -0.6) && jelly.some((s) => s.vd > 0.1));
  const squid = watch(4, "velvet", 20, {});
  const fast = squid.filter((s) => Math.abs(s.vx) > 35);
  assert.ok(fast.length > 5 && squid.some((s) => Math.abs(s.vx) < 6));
  // it faces the way it came from
  assert.ok(fast.every((s) => Math.sign(Math.cos(s.head)) === -Math.sign(s.vx)));
  const perch = watch(0, "perch", 6, {});
  assert.ok(perch.some((s) => s.act === "rest" && Math.abs(s.vx) < 5));
  assert.ok(perch.some((s) => s.act === "go" && Math.abs(s.vx) > 20));
});

// The hook hangs still, and nothing bites
function hang(loc, d) {
  Object.assign(G, { mode: "wait", hook: d, hung: 2 });
  G.wait = -1e6;
}
test("the bold gather at the edge of the lamp, and the shy keep out of it", () => {
  const near = { 0.95: 0, 0.5: 0, 0.05: 0 };
  for (const bold of Object.keys(near).map(Number))
    for (const x of [40, 90, 330]) {
      const o = alone(2, "trout", 10, { x, bold, dir: x < 200 ? 1 : -1, shy: 1e3 });
      hang(2, 10);
      state.S.up.lamp = 0;
      const r = game.lampR();
      tick(12, () => {
        if (Math.hypot(o.x - G.hk, (o.d - G.hook) * 30) < r * 1.05) near[bold]++;
      });
    }
  assert.ok(near[0.95] > near[0.5] && near[0.5] > near[0.05], JSON.stringify(near));
});

test("a fish on the line frightens its neighbours, who settle and can still be caught", () => {
  const o = alone(2, "trout", 10);
  const [near, far] = [40, 175].map((x) => {
    const q = scene.addFish(false, 10, kind("trout"));
    return Object.assign(q, { x: G.hk - x, dir: 1, v: 20, act: "go", spell: 1e3, bold: 0.5 });
  });
  tick(0.5);
  Object.assign(o, { st: "come", at: true, x: G.hk });
  Object.assign(G, { mode: "wait", hook: 10, cur: o, nibLeft: 0 });
  game.setHook();
  assert.ok(near.fright > 0 && !(far.fright > 0) && !(o.fright > 0));
  const x = near.x;
  tick(0.7);
  assert.ok(near.x < x - 15 && near.dir === -1);
  assert.equal(near.shy, 0);
  assert.equal(near.st, "swim");
});

test("small fish make way for a legend, which does not move over for them", () => {
  const big = FISH.find((f) => f.w === 2 && f.r === 3);
  const pass = (legend) => {
    const o = alone(2, "trout", 14, { x: 250, dir: -1, v: 10 });
    const q = scene.addFish(false, 14, big);
    Object.assign(q, { x: 120, dir: 1, v: 16, legend, back: 99 });
    if (!legend) G.fish = [o];
    let off = 0;
    tick(5, () => (off = Math.max(off, Math.abs(o.d - 14))));
    return off;
  };
  assert.ok(pass(true) > pass(false) + 0.5);
});

test("fish have a look before they bite, the rare and shy for longest, and all of them get there", () => {
  const time = (id, loc, bold) => {
    let sum = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const o = alone(loc, id, 20, { bold, dir: seed % 2 ? 1 : -1 });
      G.at = 0.8; // where it is deeper than that
      // its nose starts as far from the hook, whatever its size
      o.x = G.hk - 110 - o.f.px / 2;
      Math.random = rng(seed);
      Object.assign(G, { mode: "wait", hook: 20, wait: 0, cur: o });
      o.st = "come";
      o.at = false;
      notice(o);
      let t = 0;
      while (!o.at && t < 14) {
        tick(1 / 30);
        t += 1 / 30;
      }
      assert.ok(o.at, `${id} never came`);
      sum += t;
    }
    return sum / 12;
  };
  const quick = time("trout", 2, 1), shy = time("trout", 2, 0), rare = time("sturg", 2, 0.2);
  assert.ok(quick < shy, `${quick} ${shy}`);
  assert.ok(rare > quick + 0.5 && rare < 9, `${quick} ${rare}`);
});

test("nobody dithers while the hook hangs in the water", () => {
  for (const loc of [0, 2, 4, 7]) {
    start(2, loc);
    let turns = 0, seen = 0;
    const was = new Map();
    hang(loc, 7);
    G.fish.forEach((o) => (o.shy = 1e3));
    tick(40, () => {
      for (const o of G.fish) {
        o.shy = 1e3;
        if (was.has(o) && was.get(o) !== o.dir) turns++;
        was.set(o, o.dir);
        seen += 1 / 30;
      }
    });
    assert.ok(turns / (seen / 60) < 12, `${loc}: ${turns / (seen / 60)}`);
  }
});

test("a fish follows a hook that moves for a few metres, and then goes back to its own depth", () => {
  for (const up of [true, false])
    for (const bold of [0, 1]) {
      const o = alone(2, "trout", 20, { x: 110, bold });
      G.at = 0.8; // where it is deeper than that
      Object.assign(G, { mode: "wait", hook: 20, wait: 0, cur: o });
      Object.assign(o, { st: "come", at: false });
      notice(o);
      let led = 0;
      const follow = () => {
        if (G.cur === o) led = Math.abs(G.hook - 20);
        G.fish = [o];
      };
      if (up) game.raiseOn();
      else Object.assign(G, { hold: true, holdT: 0.2 });
      tick(5, follow);
      assert.ok(Math.abs(G.hook - 20) > 10, "the hook went on");
      assert.ok(led > 2 && led < 5.5, `${led}`);
      assert.equal(o.st, "swim");
      game.raiseOff();
      G.hold = false;
      tick(12, () => (G.fish = [o], o.x = 195, G.wait = 0));
      assert.ok(Math.abs(o.d - o.home) < 1.5, `${o.d}`);
    }
});

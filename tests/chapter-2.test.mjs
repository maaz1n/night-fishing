// Run with node --test tests/chapter-2.test.mjs. No server, audio or player storage.
import assert from "node:assert/strict";
import test from "node:test";

let width = 390, height = 800, now = 0, saved;
const noop = () => {};
const canvas = new Proxy({}, { get: (o, k) => o[k] ?? (() => canvas) });
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    style: {}, hidden: true, children: [], setAttribute: noop, animate: () => ({ cancel: noop, set onfinish(f) { f(); } }), classList: { toggle: noop, add: noop, remove: noop },
    append: noop, remove: noop, replaceChildren: noop, focus: noop, getContext: () => canvas,
    getBoundingClientRect: () => ({ width, height }),
    querySelector: element, querySelectorAll: () => [],
  });
  return elements.get(id);
}
Object.assign(globalThis, {
  document: { getElementById: element, createElement: element, querySelector: element, fonts: { load: async () => {} } },
  ResizeObserver: class { observe() {} disconnect() {} },
  matchMedia: () => ({ matches: !!process.env.REDUCED_MOTION }),
  devicePixelRatio: 1, setTimeout: noop, requestAnimationFrame: noop,
});
performance.now = () => now;
Object.defineProperty(globalThis, "localStorage", {
  value: { getItem: () => null, setItem: (_, value) => { saved = JSON.parse(value); } },
});

const state = await import("../js/state.js");
const { G } = state;
const { UI } = await import("../js/ui.js");
const game = await import("../js/game.js");
const voyage = await import("../js/voyage.js");
const scene = await import("../js/scene.js");
const art = await import("../js/voyage-art.js");
const { render } = await import("../js/render.js");
const { seenIn, seen, rng, calm, complete } = await import("../js/util.js");
const { routeReady } = voyage;
const { RELICS, RBY } = await import("../js/relics.js");
const { lay, LIFT, weedAt } = await import("../js/snags.js");
const { finish, chapters, homecoming } = await import("../js/intro.js");
element("strip").children = ["p0", "p1", "p2", "p3"].map(element);
const { FISH, BY, WATERS } = await import("../js/data.js");
const initial = structuredClone(G);

function start(seed = 1) {
  Math.random = rng(seed);
  state.resetSave();
  const s = state.S;
  Object.assign(s, { coins: 1e6, open: 5, loc: 4, caught: 45, sound: false, music: false });
  Object.assign(s.up, { line: 4, lure: 4, reel: 4, lamp: 4 });
  for (const f of FISH.filter(f => f.w < 5 && (f.r < 3 || f.id === "twin"))) s.sp[f.id] = { n: 1 };
  Object.assign(G, structuredClone(initial), { mode: "idle", up: false, fading: null });
  UI.open = null;
  UI.sayT = 0;
  width = 390;
  height = 800;
  scene.resize();
  scene.enterWater(4, true);
  return s;
}
function tick(frames = 1) {
  for (let i = 0; i < frames; i++) {
    now += 1000 / 30;
    game.step(1 / 30);
  }
}
function sail(w) {
  assert.ok(voyage.canPass(w));
  const before = state.S.coins, cost = voyage.fare(w);
  UI.sail(w);
  assert.equal(UI.open, "intro");
  assert.ok(element("tale").textContent.includes(chapters[w].panels[0].say));
  assert.equal(saved.loc, w);
  assert.equal(saved.open, w + 1);
  finish();
  assert.equal(UI.open, null);
  assert.equal(state.S.coins, before - cost);
}
function sketch(w, count, s = state.S) {
  for (const f of FISH.filter(f => f.w === w).slice(0, count)) s.sp[f.id] = { n: 1 };
}
function trigger(w, d) {
  G.mode = "wait";
  G.hook = d;
  if (w === 5) G.bloom = { d: d - 1, x: G.hx + 90, px: G.hx, l: 12, a: 1, k: 0.99 };
  if (w === 6) {
    G.win = { d, lo: true, l: 12, a: 1, s: 0, n: Math.floor((G.hx + scene.offset()) / width - 0.2), r: width * 1.4 };
    game.raiseOn();
  }
  if (w === 7) {
    G.rib = { b: d - 2, d, p: 0 };
    G.ride = 0.999;
  }
  tick();
  assert.equal(G.mode, "watch");
}

test("each purchase shows its comic once and skipping keeps the unlock and gear", () => {
  const s = start();
  s.open = 1;
  s.coins = WATERS.reduce((sum, w) => sum + w.cost, 0);
  for (let w = 1; w < WATERS.length; w++) {
    const { need, cost, name } = WATERS[w];
    s.sp = {};
    for (const f of FISH.slice(0, need - 1)) s.sp[f.id] = { n: 1 };
    assert.equal(voyage.canPass(w), false);
    UI.show("map");
    assert.ok(element("body").innerHTML.includes(`${need - 1}/${need} to unlock`));
    UI.sail(w);
    assert.equal(s.open, w);
    s.sp[FISH[need - 1].id] = { n: 1 };
    const coins = s.coins;
    s.coins = cost - 1;
    assert.equal(voyage.canPass(w), false);
    s.coins = coins;
    // It is announced once.
    assert.ok(s.told < w);
    tick();
    assert.equal(s.told, w);
    // The message goes when the player sets off.
    let removed = 0;
    assert.ok(UI.news);
    UI.news = { remove: () => removed++ };
    sail(w);
    assert.equal(removed, 1);
    assert.equal(UI.news, null);
    assert.equal(s.loc, w);
    assert.ok(WATERS[w].name === name && s.open === w + 1);
  }
  assert.equal(s.coins, 0);
  assert.equal(voyage.canPass(WATERS.length), false);
  UI.show("map");
  assert.ok(!element("body").innerHTML.includes("undefined"));
  UI.close();
  assert.deepEqual(saved.own, ["feather", "moonglass", "flag"]);
  assert.equal(voyage.canCross(), false);
  UI.sail(2);
  assert.equal(UI.open, null);
  assert.equal(G.fading.to, 2);
  assert.equal(s.coins, 0);
});
test("each price can be met without a legend", () => {
  for (const w of [5, 6, 7])
    assert.ok(FISH.filter((f) => f.w < w && f.r < 3).length >= WATERS[w].need);
});
test("bottles give coins without opening a page", () => {
  const s = start(), before = s.coins;
  G.bottle = { x: 0 };
  game.takeBottle();
  assert.equal(G.bottle, null);
  assert.ok(saved.coins > before);
  assert.equal(UI.open, null);
});

test("fishing opens waters independently of the optional crossing", () => {
  const s = start();
  for (const w of [5, 6, 7]) {
    sail(w);
    sketch(w, 8);
    assert.equal(routeReady(w), false);
    assert.equal(voyage.canPass(w + 1), w < 7);
    assert.equal(voyage.canCross(), false);
    UI.show("map");
    assert.doesNotMatch(element("body").innerHTML, /The crossing|changeGoal/);
    UI.close();
    UI.show("book", 99);
    assert.ok(element("body").innerHTML.includes(WATERS[w].task));
    UI.close();
    trigger(w, 10.5);
    tick(90);
    render();
    assert.ok(!s.sights[w]);
    tick(91);
    assert.equal(saved.sights[w], 1);
    assert.ok(routeReady(w));
    game.bringUp();
    tick(60);
    assert.equal(UI.open, null);
  }
  assert.ok(voyage.canCross());
});

test("a later water continues the story without changing the ferry route", () => {
  const s = start();
  const next = WATERS.length;
  Object.assign(s, { open: next, loc: 7, ticket: "route", sights: { 5: 1, 6: 1, 7: 1 } });
  for (const w of [5, 6, 7]) sketch(w, 8);
  WATERS.push({ ...WATERS[0], name: "Test inlet", cost: 1234, need: 1 });
  FISH.push({ id: "testfish", w: next, r: 0 });
  chapters.push({ ...chapters[1], title: "A new page" });
  try {
    assert.ok(voyage.canCross());
    assert.ok(complete(true));
    assert.equal(voyage.fare(next), 1234);
    assert.ok(voyage.canPass(next));
    const body = element("body");
    UI.story(body);
    assert.match(body.innerHTML, /Unlock Test inlet/);
    assert.doesNotMatch(body.innerHTML, /A new page/);
    s.open++;
    UI.story(body);
    assert.match(body.innerHTML, /A new page/);
    assert.match(body.innerHTML, /Make the crossing in Aurora Sound/);
    assert.doesNotMatch(body.innerHTML, /After the crossing/);
    s.cross = 1;
    UI.story(body);
    assert.match(body.innerHTML, /8 · Aurora Sound.*9 · After the crossing.*10 · Test inlet/s);
    assert.doesNotMatch(body.innerHTML, /Make the crossing/);
    UI.map(body);
    assert.doesNotMatch(body.innerHTML, /undefined|NaN/);
  } finally {
    chapters.pop();
    FISH.pop();
    WATERS.pop();
  }
});

test("old saves retain tickets, gear, crossing replay and any fare in transit", () => {
  const s = start();
  Object.assign(s, { sent: 3, letters: 15, lr: ["L0"], mus: 2, offered: true, coins: 0, sp: {} });
  delete s.sights;
  delete s.ticket;
  for (const w of [5, 6, 7]) {
    s.open = w + 1;
    sketch(w, 5, s);
    state.adopt(s);
    if (w < 7) assert.ok(voyage.canPass(w + 1));
    assert.equal(state.S.ticket, "route");
    assert.equal(state.S.coins, 0);
    for (const key of ["letters", "lr", "mus", "sent", "offered"]) assert.ok(!(key in state.S));
  }
  state.adopt({ ...s, loc: 7, cross: 1, own: ["pane"], sights: {} });
  assert.ok(voyage.canCross());
  voyage.startCross();
  voyage.endCross();
  assert.deepEqual(state.S.own, ["pane", "feather", "moonglass", "flag"]);
  assert.equal(UI.open, null);
  state.adopt({ ...s, sent: 2, ticket: "" });
  assert.equal(state.S.coins, WATERS[5].cost);
  state.adopt(state.S);
  assert.equal(state.S.coins, WATERS[5].cost);
  state.adopt({ ...s, ticket: "bay", open: 5, sp: {} });
  assert.equal(voyage.fare(5), 0);
  assert.ok(voyage.canPass(5));
  assert.equal(voyage.fare(6), WATERS[6].cost);
});

test("special fish stay on approach through a discovery and overlapping weed", () => {
  for (const [w, id, d] of [[5, "lampl", 22], [6, "bellk", 46.5], [7, "ferry", 74]]) {
    for (const flag of ["legend", "lit"]) {
      const s = start();
      s.up.line = 5;
      scene.enterWater(w, true);
      G.at = 1; // out in deep water
      const fish = scene.addFish(false, d, BY[id]);
      fish.x = G.hk - 130;
      fish[flag] = true;
      G.hook = d; // it notices the hook where it is going to be used
      game.lureIn(fish);
      G.relic = { id: "r_coins", d, l: 10, x: G.hk + 13 };
      trigger(w, d);
      tick(180);
      assert.equal(G.cur, fish);
      assert.equal(fish.st, "come");
      for (let i = 0; i < 210 && G.mode !== "bite"; i++) tick();
      assert.equal(G.mode, "bite");
      assert.equal(UI.hintNow, "Tap!");
      assert.equal(G.cur, fish);
    }
  }
});

test("a dropped find sinks back where it lay and requires another move to hook", () => {
  for (const d of [7, 39.4]) {
    start();
    sail(5);
    G.at = 1; // out in deep water
    G.mode = "wait";
    G.hook = d;
    const x = G.hk + 13;
    G.relic = { id: "r_punch", d, l: 110, x };
    tick(30);
    assert.equal(G.mode, "reel");
    tick(75);
    assert.equal(G.mode, "wait");
    assert.equal(G.relic.id, "r_punch");
    assert.equal(G.relic.d, d);
    assert.equal(G.relic.x, x);
    // Isolate the weed from incidental bites while moving back to it.
    G.fish = [];
    tick(35);
    assert.equal(G.mode, "wait");
    assert.ok(G.relic.off && !G.relic.k);
    game.raiseOn();
    for (let i = 0; i < 20 && G.relic.off; i++) tick();
    game.release();
    tick(40);
    assert.equal(G.mode, "reel");
    assert.equal(G.cur.f.id, "r_punch");
  }
});

test("every find has a place on the sea bed that the boat and the line can get to", () => {
  const s = start();
  for (const w of [5, 6, 7]) {
    scene.enterWater(w, true);
    for (const line of [4, 5, 7])
      for (const at of [0, 0.5, 1])
        for (const f of [...RELICS.filter((r) => r.w === w), RBY.r_coins]) {
          s.up.line = line;
          G.at = at;
          const p = lay(f),
            to = at + (p.x - G.hx) / scene.span();
          assert.ok(p.d >= f.d0 && p.d <= f.d1, `${f.id} ${p.d}`);
          assert.ok(Math.abs(scene.floorAt(p.x - p.out) + (p.out ? LIFT : -LIFT) - p.d) < 1e-9, f.id);
          assert.ok(to >= 0 && to <= 1, `${f.id} ${to}`);
          G.at = to;
          assert.ok(scene.reach() >= p.d - 1e-9, f.id);
        }
  }
  // with a line that does not reach the bottom anywhere, there is nothing to be had
  s.up.line = 0;
  G.at = 0.5;
  assert.equal(lay(RBY.r_coins), null);
  G.relicT = G.wayT = 0;
  tick(3);
  assert.ok(!G.relic && G.relicT > 30);
});

// Out in this water with a find about to turn up, and no fish to get in the way
function hunt(w, at, seed, only) {
  const s = start(seed);
  s.up.line = 5;
  s.open = w + 1;
  s.sights[w] = 1;
  if (only) for (const r of RELICS) if (r.id !== only) s.art[r.id] = 1;
  scene.resize();
  scene.enterWater(w, true);
  G.at = at;
  G.wayT = 1e6;
  G.relicT = 0;
  alone(3);
  assert.ok(G.relic, `${w} ${at}`);
  return G.relic;
}
function alone(frames) {
  for (let i = 0; i < frames; i++) {
    G.fish = G.fish.filter((o) => o.f.relic);
    if (G.cur && !G.cur.f.relic) G.cur = null;
    tick();
  }
}
// Row until it is under the boat, and let go of the arrow a little late
function rowTo(r, late = 5) {
  const way = Math.sign(r.x - G.hx);
  for (let i = 0; i < 900 && (r.x - G.hx) * way > 0; i++) {
    G.row = way;
    alone(1);
  }
  alone(late);
  G.row = 0;
  alone(90);
}
// Hold until the line will go no further
function toBottom() {
  game.press();
  for (let i = 0; i < 900 && G.hook < scene.reach() - 0.05; i++) alone(1);
  alone(5);
  game.release();
}

test("a find is caught by rowing to it and letting the line down to the bottom", () => {
  for (const wide of [390, 620])
    for (const w of [5, 6, 7])
      for (const at of [0, 0.5, 1])
        for (const only of [undefined, ...RELICS.filter((r) => r.w === w).map((r) => r.id)]) {
          const seed = Math.round(at * 10) + w;
          hunt(w, at, seed, only);
          width = wide;
          scene.resize();
          const r = G.relic,
            what = `${r.id} ${wide} ${at}`;
          // the resize is no reason to lose it
          assert.ok(Math.abs(scene.floorAt(r.x - r.out) + (r.out ? LIFT : -LIFT) - r.d) < 1e-6, what);
          rowTo(r);
          assert.equal(G.relic, r, `${what} was given up`);
          assert.ok(Math.abs(r.x - G.hx) < 4, `${what} is ${r.x - G.hx} away`);
          assert.match(voyage.findTip(), /below/);
          toBottom();
          alone(45);
          render();
          assert.equal(G.cur?.f.id, r.id, `${what} ${r.d} ${G.hook}`);
          assert.ok(G.nest && !G.relic);
        }
});

test("a find says which way it is, and does not catch a line that is already down", () => {
  for (const w of [5, 6, 7])
    for (const at of [0, 1]) {
      const r = hunt(w, at, 3);
      assert.match(voyage.findTip(), at ? /nearer the shore/ : /further out|below/);
      assert.ok(at || voyage.findTip().includes(`${Math.round(r.d)}\u00a0m`));
    }
  // "below" is only said where the line can be let straight down to it, without rowing at all
  for (const at of [0.41, 0.42, 0.43, 0.44, 0.45, 0.46, 0.47, 0.48]) {
    const r = hunt(6, at, 4, "r_scope"),
      below = /below/.test(voyage.findTip());
    toBottom();
    alone(45);
    if (below) assert.equal(G.cur?.f.id, r.id, `${at}`);
  }
  for (const w of [5, 6, 7])
    for (let seed = 1; seed < 12; seed++) {
      hunt(w, 0.3, seed);
      G.relic = null;
      G.mode = "wait";
      G.hook = scene.reach();
      G.relicT = 0;
      alone(60);
      assert.ok(G.relic && !G.snag && !G.cur, `${w} ${seed}`);
    }
});

test("a find that is only half out of the weed settles again, and keeps its place beside the boat", () => {
  const r = hunt(6, 0.4, 2, "r_scope");
  rowTo(r);
  toBottom();
  while (!(r.k > 0.4)) alone(1);
  game.bringUp();
  alone(60);
  assert.ok(!r.k && !G.snag);
  while (G.mode !== "idle") alone(1);
  const from = r.x - r.to.x;
  G.row = 1;
  alone(20);
  assert.ok(Math.abs(r.x - r.to.x - from) < 1e-6);
});

test("a boat over a find can be rowed away from it, and never sets off by itself", () => {
  for (const way of [-1, 1]) {
    const r = hunt(5, 0.5, 2);
    rowTo(r);
    assert.ok(Math.abs(r.x - G.hx) < 4);
    for (let i = 0; i < 12; i++) {
      G.row = way;
      alone(8);
      G.row = 0;
      alone(8);
    }
    alone(60);
    assert.ok((G.hx - r.x) * way > 70, `${way} ${G.hx - r.x}`);
  }
  // long after the last stroke, one turning up close by does not pull at the boat
  const r = hunt(5, 0.5, 2);
  G.relic = null;
  G.row = 1;
  alone(30);
  G.row = 0;
  alone(120);
  const at = G.at;
  G.relic = { ...r, x: G.hx + 30, l: 99, far: 500 };
  alone(60);
  assert.ok(Math.abs(G.at - at) * scene.span() < 0.5, `${(G.at - at) * scene.span()}`);
});

test("each water has its own weed, and Aurora Sound another one where it is dark", () => {
  const s = start();
  const kinds = [[5, 20], [6, 20], [7, 20], [7, 50]].map(([w, d]) => ((s.loc = w), weedAt(d)));
  assert.equal(new Set(kinds).size, 4);
});

// Play using line controls only. The pilot aims by depth and responds to visible cues.
function fishStop(w) {
  const depths = [[2, 10, 20, 37, 8, 14, 18, 35], [4, 11, 22, 37, 52, 17, 27, 33],
    [5, 14, 25, 37, 51, 31, 47, 20]][w - 5];
  let cast = 0, target, scenes = 0;
  const s = state.S;
  const startTime = G.t;
  while (G.t - startTime < 600) {
    if (G.landing?.news && G.landing.t > G.landing.long) game.press(); // no need to see it held up
    if (UI.open === "card") {
      tick(12);
      element("button").onclick();
    } else if (G.mode === "idle" && G.cool <= 0) {
      if (routeReady(w)) break;
      if (!s.sights[w]) {
        if (w === 5 && G.bloom && !G.bloom.done) target = G.bloom.d + 1.7;
        else if (w === 6 && G.win && !G.win.done) target = G.win.d + 1.6;
        else if (w === 7 && G.rib) target = G.rib.d;
        else { tick(); continue; }
      } else {
        // small ones by the shore, and big ones as far out as they need
        target ??= depths[cast++ % depths.length];
        G.row = scene.reach() < target + 1 && G.at < 1 ? 1 : target < 8 && G.at > 0.2 ? -1 : 0;
        if (G.row) { tick(); continue; }
      }
      game.press();
    } else if (G.mode === "lower" && G.hook >= Math.min(target, scene.reach())) {
      game.release();
      target = undefined;
    }
    else if (G.mode === "wait" && !s.sights[w]) {
      if (w === 6 && G.win?.lo && !G.up) game.raiseOn();
      if (w === 7) {
        if (G.hook > G.rib.d + 1) game.raiseOn();
        else if (G.hook < G.rib.d - 1) game.press();
        else game.release();
      }
    } else if (G.mode === "watch" && G.watch === 0) {
      scenes++;
      assert.ok(!routeReady(w));
      render();
    } else if (G.mode === "bite") game.press();
    else if (G.mode === "reel") {
      if (G.ph === "rush" || (!["shell", "puff", "beat", "run"].includes(G.ph) && G.ten < 0.64))
        game.press();
      else game.release();
    }
    tick();
  }
  assert.equal(scenes, 1);
  assert.equal(G.mode, "idle");
  assert.equal(seenIn(w), [4, 4, 5][w - 5]);
  assert.equal(s.sights[w], 1);
  assert.ok(routeReady(w));
}
const runs = Number(process.env.PLAYTHROUGHS || 12);
test(`${runs} seeded 55 m playthroughs through the crossing`, () => {
  for (let seed = 1; seed <= runs; seed++) {
    const s = start(seed), before = seen();
    for (const w of [5, 6, 7]) {
      sail(w);
      fishStop(w);
    }
    assert.equal(seen(), before + 13);
    assert.equal(s.up.line, 4);
    assert.ok(voyage.canCross());
    voyage.startCross();
    tick(600);
    assert.equal(saved.cross, 0);
    tick(280);
    assert.equal(s.cross, 1);
    assert.equal(saved.cross, 1);
    // The little fish is home, and that page is told once.
    assert.equal(UI.open, "intro");
    assert.ok(element("tale").textContent.includes(homecoming.panels[0].say));
    finish();
    assert.equal(UI.open, null);
    assert.deepEqual(s.own, ["feather", "moonglass", "flag", "pane"]);
    voyage.startCross();
    voyage.endCross();
    assert.deepEqual(s.own, ["feather", "moonglass", "flag", "pane"]);
    assert.equal(UI.open, null);
  }
});

test("the ferry route can be finished on Easy and Hard", () => {
  for (const level of ["easy", "hard"])
    for (let seed = 1; seed <= 3; seed++) {
      start(seed).level = level;
      for (const w of [5, 6, 7]) {
        sail(w);
        fishStop(w);
      }
      assert.equal(state.S.level, level);
      assert.ok(voyage.canCross());
    }
});

// Record the fish positions sent to canvas, including which way they face.
function positions(paint) {
  const points = [];
  const c = Object.create(canvas);
  c.translate = (x, y) => points.push({ x, y, dir: 1 });
  c.scale = (x) => {
    if (x < 0) points.at(-1).dir = -1;
  };
  paint(c);
  return points.filter(p => p.y > 1); // Ignore local transforms inside the fish drawing.
}
test("eight evenly spaced windows and a separate ninth that turns", () => {
  start();
  scene.enterWater(5, true);
  G.parade = { t: 4.5, d: 5, x: 0 };
  const row = positions(c => art.wayFront(c, 0, 0));
  assert.equal(row.length, 8);
  assert.ok(row.every((p, i) => p.x === row[0].x - 24 * i));
  G.watch = 3.3;
  const before = positions(art.sighting).at(-1);
  G.watch = 4.7;
  const after = positions(art.sighting).at(-1);
  assert.equal(before.dir, 1);
  assert.equal(after.dir, -1);
  assert.ok(calm ? before.x === after.x : before.x > after.x);
});
test("the crossing rescuer turns back, meets its companion and leaves alongside it", () => {
  start();
  for ([width, height] of [[320, 568], [360, 640], [390, 844], [410, 800], [430, 932], [620, 800]]) {
    scene.resize();
    // The crossing camera lifts the surface by 12% of the viewport.
    const surface = scene.SURF - height * 0.12;
    const at = (t) => {
      G.cross = t;
      return positions(c => art.shoal(c, surface, t));
    };
    const captionTop = height - 84 - 2 * 30;
    if (calm) {
      const rows = at(14.8);
      assert.equal(rows.length, 16);
      assert.ok(rows.every(p => p.y > surface && p.y + 14 < captionTop));
    }
    const pair = (t) => {
      const fish = at(t).slice(-2);
      assert.ok(fish.every(p => p.y > surface && p.y + 19 < captionTop), String(width));
      return fish;
    };
    const turn = pair(20.6);
    const back = pair(21.5);
    const together = pair(22.8);
    const last = pair(23.5);
    assert.equal(turn[1].dir, -1);
    assert.equal(back[1].dir, -1);
    assert.equal(together[1].dir, 1);
    if (calm) {
      assert.equal(turn[1].x, last[1].x);
    } else {
      assert.ok(turn[1].x - back[1].x > width * 0.09, String(width));
      assert.ok(last[1].x > together[1].x);
      assert.ok(last[0].x > together[0].x);
      assert.ok(Math.abs(last[1].x - last[0].x - 30) < 0.01);
    }
  }
});

test("the harbour shoal waits at the bell and the Sound shoal breaks ranks", () => {
  start();
  function rowAt(t) {
    G.watch = t;
    return positions(art.sighting).slice(-8);
  }
  scene.enterWater(6, true);
  const city = rowAt(2.7);
  assert.ok(city[0].y > city[7].y);
  assert.equal(city[0].x, width * 0.73);
  assert.deepEqual(rowAt(3.3), city);
  scene.enterWater(7, true);
  const sound = rowAt(2.7);
  assert.ok(sound.every(p => p.y === sound[0].y && p.dir === 1));
  assert.deepEqual(rowAt(3.3), sound);
  const scatter = rowAt(4.2);
  assert.ok(scatter.every(p => p.dir === -1));
  if (!calm) {
    assert.ok(scatter[0].y < sound[0].y);
    assert.ok(scatter[7].y > sound[7].y);
  }
});

test("the title follows the next passage regardless of old goal preferences", () => {
  start();
  state.resetSave();
  const title = element("nextWater"), detail = element("prog"), body = element("body");
  UI.refresh();
  assert.equal(title.textContent + detail.textContent, "");
  sketch(0, 4);
  for (const goal of ["off", "sprat", "ask0"]) {
    state.adopt({ ...state.S, caught: 4, coins: 150, goal });
    UI.refresh();
    assert.equal(title.textContent, "Reed Marsh");
    assert.equal(detail.textContent, "4/5 sketches");
    assert.ok(!("goal" in state.S));
  }
  UI.show("map");
  assert.match(body.innerHTML, /4\/8 sketched/);
  assert.match(body.innerHTML, /4\/5 to unlock/);
  assert.doesNotMatch(body.innerHTML, /changeGoal|goal-note/);
  UI.close();
  element("rs").firstChild = element("restart");
  UI.show("set");
  assert.doesNotMatch(body.innerHTML, /changeGoal|Title screen goal/);
  UI.close();

  const s = state.S;
  s.coins = 80;
  sketch(0, 6);
  UI.refresh();
  assert.equal(detail.textContent, "5/5 sketches");
  s.coins = 120;
  UI.refresh();
  assert.equal(detail.textContent, "Ready to set off");
  sail(1);
  assert.equal(title.textContent, "Glass Lake");
  assert.equal(detail.textContent, "6/11 sketches");
});

test("the title honours tickets and stops showing progress once every water is open", () => {
  const s = start(), title = element("nextWater"), detail = element("prog");
  Object.assign(s, { ticket: "bay", coins: 0, sp: {} });
  UI.refresh();
  assert.equal(title.textContent, "Moonflower Bay");
  assert.equal(detail.textContent, "Ready to set off");
  s.open = WATERS.length;
  for (const cross of [0, 1]) {
    s.cross = cross;
    UI.refresh();
    assert.equal(title.textContent + detail.textContent, "");
  }
});

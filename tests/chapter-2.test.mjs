// Run with node --test tests/chapter-2.test.mjs. No server, audio or player storage.
import assert from "node:assert/strict";
import test from "node:test";

let width = 390, height = 800, now = 0, saved;
const noop = () => {};
const canvas = new Proxy({}, { get: (o, k) => o[k] ?? (() => canvas) });
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    style: {}, children: [], classList: { toggle: noop, add: noop, remove: noop },
    append: noop, remove: noop, replaceChildren: noop, focus: noop, getContext: () => canvas,
    getBoundingClientRect: () => ({ width, height }),
    querySelector: element, querySelectorAll: () => [],
  });
  return elements.get(id);
}
Object.assign(globalThis, {
  document: { getElementById: element, createElement: element, querySelector: element },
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
const { seenIn, seen, rng, calm } = await import("../js/util.js");
const { ferryN, routeHint, routeReady, found, canSend } = await import("../js/letters.js");
const { FISH, BY, WATERS } = await import("../js/data.js");
const initial = structuredClone(G);

function start(seed = 1) {
  Math.random = rng(seed);
  state.resetSave();
  const s = state.S;
  Object.assign(s, { sent: 3, ticket: "bay", coins: 1e6, letters: 15, mus: 2, open: 5, loc: 4, caught: 45, sound: false, music: false });
  Object.assign(s.up, { line: 4, lure: 4, reel: 4, lamp: 4 });
  for (const f of FISH.filter(f => f.w < 5 && (f.r < 3 || f.id === "twin"))) s.sp[f.id] = { n: 1 };
  Object.assign(G, structuredClone(initial), { mode: "idle", up: false, note: null, fading: null });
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
  assert.equal(G.fading.to, w);
  G.fading = null; // Skip the screen fade.
  scene.enterWater(w);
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

// A player who has never opened a bottle.
function unread(kinds) {
  const s = start();
  Object.assign(s, { sent: 0, ticket: "", letters: 0, mus: 0, sp: {} });
  for (const f of FISH.slice(0, kinds)) s.sp[f.id] = { n: 1 };
  return s;
}
test("every water is bought with sketches and coins, without reading a letter", () => {
  const s = unread(0);
  s.open = 1;
  s.coins = WATERS.reduce((sum, w) => sum + w.cost, 0);
  for (let w = 1; w < WATERS.length; w++) {
    const { need, cost, name } = WATERS[w];
    s.sp = {};
    for (const f of FISH.slice(0, need - 1)) s.sp[f.id] = { n: 1 };
    assert.equal(voyage.canPass(w), false);
    UI.show("map");
    assert.ok(element("body").innerHTML.includes(`Needs ${need} fish in your book. You have ${need - 1}.`));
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
  assert.equal(ferryN(), 0);
  assert.equal(voyage.canCross(), false);
});
test("each price can be met without a legend", () => {
  for (const w of [5, 6, 7])
    assert.ok(FISH.filter((f) => f.w < w && f.r < 3).length >= WATERS[w].need);
});
test("the ferry story catches up with a player who went ahead, and pays back the fare", () => {
  const s = unread(64);
  Object.assign(s, { sent: 2, letters: 15, mus: 2, open: 8, loc: 7, coins: 10, sights: { 5: 1, 6: 1, 7: 1 } });
  assert.equal(ferryN(), 0);
  G.bottle = { x: 0 };
  game.takeBottle();
  assert.equal(s.sent, 3);
  assert.equal(s.ticket, "refund");
  assert.equal(s.coins, 10 + WATERS[5].cost);
  UI.close();
  UI.invite();
  assert.equal(UI.lt.id, "F0");
  assert.ok(element("body").innerHTML.includes("paid back"));
  UI.close();
  assert.equal(ferryN(), 8);
  assert.ok(voyage.canCross());
});
test("Bea's ticket covers Moonflower Bay only, whatever is in the book", () => {
  const s = unread(27);
  Object.assign(s, { sent: 2, letters: 15, mus: 2, coins: 0 });
  assert.equal(voyage.canPass(5), false);
  G.bottle = { x: 0 };
  game.takeBottle();
  UI.close();
  assert.equal(s.ticket, "bay");
  sail(5);
  assert.equal(s.coins, 0);
  assert.equal(voyage.fare(6), WATERS[6].cost);
  assert.equal(voyage.canPass(6), false);
});
test("sending the letters is offered once, whichever part comes last", () => {
  for (const last of ["twin", "note", "letter"]) {
    const s = unread(30);
    Object.assign(s, { letters: 15, mus: 2 });
    s.sp.twin = { n: 1 };
    if (last === "twin") delete s.sp.twin;
    if (last === "note") s.mus = 1;
    if (last === "letter") s.letters = 14;
    tick();
    assert.equal(UI.open, null);
    s.sp.twin = { n: 1 };
    s.mus = 2;
    s.letters = 15;
    assert.ok(canSend());
    tick();
    assert.equal(UI.open, "send");
    element("later").onclick();
    tick();
    assert.equal(UI.open, null);
    assert.equal(s.sent, 0);
    UI.show("send");
    element("send").onclick();
    assert.equal(s.sent, 1);
    assert.equal(UI.open, null);
  }
});
test("fishing alone opens the next water, and sightings bring the letters", () => {
  const s = start();
  for (const w of [5, 6, 7]) {
    sail(w);
    sketch(w, 8);
    assert.equal(routeReady(w), false);
    assert.equal(voyage.canPass(w + 1), w < 7);
    assert.equal(voyage.canCross(), false);
    assert.equal(ferryN(), [2, 5, 7][w - 5]);
    assert.ok(routeHint(w).includes(WATERS[w].task));
    trigger(w, 10.5);
    tick(90);
    render();
    assert.ok(!s.sights[w]);
    assert.equal(routeReady(w), false);
    tick(91);
    assert.equal(saved.sights[w], 1);
    assert.equal(routeHint(w), "");
    game.bringUp();
    tick(60);
    assert.equal(UI.open, "letter");
    assert.equal(UI.lt.id, ["F2", "F5", "F7"][w - 5]);
    UI.close();
  }
  assert.ok(voyage.canCross());
});

test("existing saves keep passage, mail, and replay, including tickets earned but unused", () => {
  const s = start();
  delete s.sights;
  delete s.ticket;
  s.sp = {};
  s.coins = 0;
  for (const w of [5, 6, 7]) {
    s.open = w + 1;
    sketch(w, 5, s);
    state.adopt(s);
    assert.equal(ferryN(), [3, 6, 8][w - 5]);
    if (w < 7) assert.ok(voyage.canPass(w + 1));
    assert.equal(state.S.ticket, "route");
    assert.equal(state.S.coins, 0);
  }
  state.adopt({ ...s, loc: 7, cross: 1, own: ["pane"] });
  assert.equal(ferryN(), 9);
  assert.ok(voyage.canCross());
  voyage.startCross();
  voyage.endCross();
  // the feather is every bottle reader's since the lures came
  assert.deepEqual(state.S.own, ["pane", "feather"]);
  assert.equal(UI.open, null);
  const fresh = start();
  fresh.sp = {};
  sketch(5, 5);
  state.adopt({ ...fresh, open: 6 });
  assert.equal(ferryN(), 2);
  assert.equal(voyage.canPass(6), false);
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
      game.lureIn(fish);
      G.relic = { id: "r_coins", d, l: 10, s: 1, x: G.hk + 13 };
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

test("a dropped find stays within reach and requires another move to hook", () => {
  for (const d of [7, 39.4]) {
    start();
    sail(5);
    G.at = 1; // out in deep water
    G.mode = "wait";
    G.hook = d;
    G.relic = { id: "r_punch", d, l: 110, s: 1, x: G.hk + 13 };
    tick(30);
    assert.equal(G.mode, "reel");
    tick(75);
    assert.equal(G.mode, "wait");
    const target = G.relic.d;
    // Isolate the weed from incidental bites while moving back to it.
    G.fish = [];
    assert.ok(target <= scene.reach() && Math.abs(target - G.hook) > 1.2);
    tick(35);
    assert.equal(G.mode, "wait");
    assert.equal(G.relic.id, "r_punch");
    if (target < G.hook) game.raiseOn();
    else game.press();
    for (let i = 0; i < 60 && Math.abs(target - G.hook) > 0.4; i++) tick();
    game.release();
    tick(30);
    assert.equal(G.mode, "reel");
    assert.equal(G.cur.f.id, "r_punch");
  }
});

// Play using line controls only. The pilot aims by depth and responds to visible cues.
function fishStop(w) {
  const depths = [[2, 10, 20, 37, 8, 14, 18, 35], [4, 11, 22, 37, 52, 17, 27, 33],
    [5, 14, 25, 37, 51, 31, 47, 20]][w - 5];
  let cast = 0, target, scenes = 0;
  const s = state.S;
  const startTime = G.t;
  while (G.t - startTime < 600) {
    if (UI.open === "letter") UI.close();
    if (UI.open === "card") {
      tick(12);
      element("button").onclick();
    } else if (G.mode === "idle" && !G.note && G.cool <= 0) {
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
test(`${runs} seeded 55 m playthroughs from the invitation through the final letter`, () => {
  for (let seed = 1; seed <= runs; seed++) {
    const s = start(seed), before = seen();
    assert.equal(ferryN(), 1);
    UI.invite();
    assert.equal(UI.lt.id, "F0");
    for (const w of [5, 6, 7]) {
      sail(w);
      fishStop(w);
    }
    assert.equal(seen(), before + 13);
    assert.equal(s.up.line, 4);
    assert.equal(ferryN(), 8);
    voyage.startCross();
    tick(600);
    assert.equal(saved.cross, 0);
    tick(280);
    assert.equal(s.cross, 1);
    assert.equal(UI.lt.id, "F8");
    assert.equal(found().filter(id => id.startsWith("F")).length, 9);
    assert.deepEqual(s.own, ["pane"]);
    UI.close();
    voyage.startCross();
    voyage.endCross();
    assert.deepEqual(s.own, ["pane"]);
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

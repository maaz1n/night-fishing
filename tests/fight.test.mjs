// Run with node --test tests/fight.test.mjs. No server, audio or player storage.
import assert from "node:assert/strict";
import test from "node:test";

let now = 0;
const noop = () => {};
const canvas = new Proxy({}, { get: (o, k) => o[k] ?? (() => canvas) });
const elements = new Map();
function element(id) {
  if (!elements.has(id))
    elements.set(id, {
      style: {}, dataset: {}, children: [], classList: { toggle: noop, add: noop, remove: noop },
      setAttribute: noop, append: noop, replaceChildren: noop, focus: noop, getContext: () => canvas,
      getBoundingClientRect: () => ({ width: 390, height: 800 }),
      querySelector: element, querySelectorAll: () => [],
      get firstChild() { return element(id + ">first"); },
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
const { BY, FISH, LEVELS, leapsOf } = await import("../js/data.js");
const { rng } = await import("../js/util.js");
const { coil, drawFish, mouth, sizeOf, longOf } = await import("../js/fish.js");
const initial = structuredClone(G);
UI.card = noop;

// A fish on the line
function hook(id, level = "normal") {
  Math.random = rng(1);
  state.resetSave();
  Object.assign(state.S, { caught: 45, sound: false, music: false, level });
  Object.assign(G, structuredClone(initial));
  UI.open = null;
  scene.resize();
  scene.enterWater(0, true);
  const o = scene.addFish(false, 8, BY[id]);
  Object.assign(o, { st: "come", at: true, q: 0.5 });
  Object.assign(G, { mode: "wait", hook: 8, fish: [o], cur: o, nibLeft: 0 });
  game.setHook();
  return o;
}
function tick(set) {
  Object.assign(G, set);
  now += 1000 / 60;
  game.step(1 / 60);
}
const rest = { tugT: 99, ph: null, ten: 0.6, hook: 8 };

test("a nibble dies away in the same time on any screen", () => {
  for (const mode of ["wait", "watch"])
    for (const rate of [30, 60, 90, 120]) {
      hook("bream");
      if (mode === "watch") state.S.loc = 5; // only the ferry route has anything to watch
      Object.assign(G, { mode, cur: null, fish: [], nib: 1, watch: 0 });
      let time = 0;
      while (G.nib > 0 && time < 1) {
        game.step(1 / rate);
        time += 1 / rate;
      }
      assert.ok(Math.abs(time - 1 / 3.6) <= 1 / rate, `${mode} at ${rate} a second took ${time}`);
    }
});
test("the tail speeds up for a run and slows down after it, and never skips", () => {
  const o = hook("bream");
  o.p = 90; // long enough about for a skip to show
  delete o.beat;
  tick(rest);
  const rates = [];
  for (let i = 0; i < 240; i++) {
    const was = o.beat;
    tick(i > 60 && i < 150 ? { ph: "run", phT: 1, ten: 0.6, hook: 8 } : rest);
    rates.push((o.beat - was) * 60);
  }
  assert.ok(Math.min(...rates) > 0 && Math.max(...rates) < 2.6);
  assert.ok(rates[149] > rates[59] * 1.4 && rates[149] > rates[239] * 1.4);
  for (let i = 1; i < rates.length; i++) assert.ok(Math.abs(rates[i] - rates[i - 1]) < 0.3);
});

test("a tired fish swims weakly, hangs from the line and droops its eyes", () => {
  const o = hook("bream");
  for (let i = 0; i < 90; i++) tick({ ...rest, sta: 1 });
  const fresh = { ...o.pose, rot: Math.abs(o.rot) };
  for (let i = 0; i < 90; i++) tick({ ...rest, sta: 0.05 });
  assert.ok(o.pose.power < fresh.power * 0.7);
  assert.ok(o.pose.blink > fresh.blink + 0.2);
  assert.ok(Math.abs(o.rot) > fresh.rot);
});

test("the fish shows that a move is coming before it makes it", () => {
  const o = hook("bream");
  for (let i = 0; i < 60; i++) tick(rest);
  const still = o.rot * o.dir;
  assert.equal(game.brewing(), 0);
  Object.assign(G, { seq: ["run"], q: 0, tugT: 0.5 });
  while (G.tugT > 0.03) tick({ ten: 0.6 });
  assert.equal(G.ph, null);
  assert.ok(G.told && game.brewing() > 0.9);
  assert.ok(o.rot * o.dir > still + 0.15, "it levels out before it runs");
});

test("an eel twists by bending its body, and hardly swings", () => {
  const o = hook("ribbon");
  for (let i = 0; i < 60; i++) tick(rest);
  assert.ok(o.pose.writhe < 0.01);
  let was = o.rot,
    { writhe } = o.pose;
  for (let i = 0; i < 180; i++) {
    tick(i < 120 ? { ...rest, ph: "twist", phT: 1 } : rest);
    assert.ok(Math.abs(o.rot - was) < 0.05, "it does not jerk about");
    assert.ok(Math.abs(o.pose.writhe - writhe) < 0.12, "it bends and straightens little by little");
    was = o.rot;
    ({ writhe } = o.pose);
    if (i === 119) assert.ok(writhe > 0.95);
  }
  assert.ok(writhe < 0.01);
});

test("a twisting eel keeps its length, its head on the hook and its body in its picture", () => {
  for (const f of Object.values(BY).filter((f) => f.form === "eel"))
    for (let t = 0; t < 5; t += 0.1) {
      const { spine, thick } = coil(f.o, t, 1, { writhe: 1 });
      assert.ok(Math.hypot(spine(0)[0] - 0.5, ...spine(0).slice(1)) < 1e-9);
      let long = 0;
      for (let u = 0; u < 0.995; u += 0.01) {
        const [x, y] = spine(u),
          [x1, y1] = spine(u + 0.01);
        long += Math.hypot(x1 - x, y1 - y);
        assert.ok(Math.abs(y) + thick(u) * 1.85 < 0.36, `${f.id} at ${u}: ${y}`);
      }
      assert.ok(Math.abs(long - 1) < 0.02, `${long}`);
    }
});

test("an eel without a pose is drawn as it swims", () => {
  for (const f of Object.values(BY).filter((f) => f.form === "eel"))
    for (const pose of [null, undefined, { power: 0.5, turn: 0, blink: 0, gulp: 0 }]) {
      assert.deepEqual(coil(f.o, 1, 1, pose).spine(0.5), [0, 0, 0]);
      drawFish(canvas, f, 60, 1, "paper", null, pose);
    }
});

test("an eel lost in the middle of a twist straightens little by little, even as it turns round", () => {
  let rounds = 0;
  for (const side of [1, -1]) {
    const o = hook("ribbon");
    for (let i = 0; i < 60; i++) tick({ ...rest, ph: "twist", phT: 1, side });
    tick({ hold: true, ten: 1, strain: 9, side });
    assert.equal(o.st, "flee");
    let was = null;
    for (let i = 0; i < 60; i++) {
      tick({ hold: false });
      const { wave, spine } = coil(o.f.o, o.beat, 1, o.pose),
        // how high its body is at each of these places
        now = [0.2, 0.4, 0.6, 0.8, 1].map((u) => spine(u)[1] + Math.cos(spine(u)[2]) * wave(u));
      if (was) now.forEach((y, n) => assert.ok(Math.abs(y - was[n]) < 0.07, `${side} at ${i}: ${y - was[n]}`));
      was = now;
      if (o.pose.round && o.pose.writhe > 0.1) rounds++;
    }
    assert.ok(o.pose.writhe < 0.01);
  }
  assert.ok(rounds > 0, "one of them had to turn round");
});

test("the sign fades once a move is known, and comes back when it is misread", () => {
  hook("bream");
  const at = (n, set) => {
    state.S.moves = { run: n };
    Object.assign(G, { seq: ["run"], q: 0, sta: 1, miss: 0, ...set });
    return game.sign()?.a;
  };
  const soon = { ph: null, tugT: 0.2 }, on = { ph: "run" };
  assert.equal(at(0, soon), 0.5);
  assert.equal(at(0, on), 1);
  assert.equal(at(20, soon), 0);
  assert.ok(at(20, on) < 0.4);
  assert.ok(at(5, on) < 1 && at(5, on) > at(20, on));
  assert.equal(at(20, { ...on, miss: 0.4 }), 1);
  state.S.level = "hard";
  assert.ok(at(20, soon) > 0.1 && at(20, soon) < 0.25, "a faint warning is left on Hard");
  assert.equal(at(0, soon), 0.5);
  state.S.level = "easy";
  assert.equal(at(20, on), 1);
  assert.equal(at(20, soon), 0.5);
});

test("the rod bends with the line, and whips back when it snaps", () => {
  hook("bream");
  for (let i = 0; i < 60; i++) tick({ ...rest, ten: 0.2 });
  const easy = G.bend;
  for (let i = 0; i < 60; i++) tick({ ...rest, ten: 0.8 });
  assert.ok(G.bend > easy + 0.3);
  tick({ hold: true, ten: 1, strain: 9 });
  assert.ok(G.snapped);
  let least = 1;
  for (let i = 0; i < 90; i++) {
    tick();
    least = Math.min(least, G.bend);
  }
  assert.ok(least < -0.05 && Math.abs(G.bend) < 0.02);
});

// Bring a fish near enough to the boat to leap, and stop as it goes
function leaping(id, level) {
  const o = hook(id, level);
  Object.assign(G, { hook: 4, tugT: 9, ten: 0.6 });
  for (let i = 0; i < 90 && G.ph !== "leap"; i++) tick({ hold: false });
  assert.equal(G.ph, "leap");
  return o;
}

test("a leaper warns, leaves the water and goes back in, and tires if the line is loose", () => {
  const o = hook("mack");
  Object.assign(G, { hook: 4, tugT: 9, ten: 0.6, sta: 0 });
  tick({ hold: true });
  assert.equal(G.next, "leap");
  let warned = 0;
  for (; G.ph !== "leap"; warned++) tick({ hold: true, ten: 0.6 });
  assert.equal(game.sign().k, "leap");
  assert.ok(warned > 25 && G.hook >= 1.6, "there is time to see it coming");
  const { sta } = G;
  let top = 9;
  for (; G.ph === "leap"; ) {
    tick({ hold: false });
    top = Math.min(top, o.d);
    assert.equal(G.mode, "reel");
  }
  assert.ok(top < -0.8, `${top}`);
  assert.ok(G.hook > 3 && G.air === 0 && G.free > 0 && G.sta < sta - 0.15);
  // and then it comes in
  for (let i = 0; i < 1200 && G.mode === "reel"; i++) tick({ hold: !G.ph && G.ten < 0.66 });
  assert.equal(G.mode, "card");
  assert.equal(G.leapt, 1);
});

test("legends leap twice, and fish that do not leap or were hooked by the surface never do", () => {
  for (const [id, deep, n] of [["gran", 8, 2], ["mack", 8, 1], ["bream", 8, 0], ["mack", 4, 0]]) {
    hook(id);
    Object.assign(G, { hook: deep, hookedAt: deep });
    for (let i = 0; i < 60 * 90 && G.mode === "reel"; i++)
      tick({ hold: !G.ph && G.ten < 0.66, strain: 0, slack: 0 });
    assert.equal(G.mode, "card");
    assert.equal(G.leapt, n, id);
  }
  assert.equal(leapsOf(BY.queen), 2);
  assert.equal(leapsOf({ ...BY.mack, relic: true }), 0);
});

test("holding on through a leap costs a slip on Hard, and one lost in the air falls back in", () => {
  leaping("mack", "hard");
  for (let i = 0; i < 50; i++) tick({ hold: true, ten: 0.6, strain: 0 });
  assert.ok(G.slips > 0);
  const o = leaping("mack", "normal");
  while (o.d > -0.8) tick({ hold: false });
  tick({ hold: true, ten: 1, strain: 9 });
  assert.ok(G.snapped && G.air === 0 && o.st === "flee" && o.d < -0.5);
  const x = o.x;
  for (let i = 0; i < 60; i++) tick();
  assert.ok(o.d > 0.3 && Math.abs(o.x - x) > 60);
});

test("a catch is paid for at once, and its card waits until it is swung in or for a tap", () => {
  for (const tap of [false, true]) {
    let cards = 0;
    UI.card = () => cards++;
    hook("bream");
    state.S.sp.bream = { n: 5, best: 45, w: 1 }; // nothing new about it
    G.hook = 0.4;
    tick({ hold: true });
    assert.equal(G.mode, "card");
    assert.equal(state.S.caught, 46);
    assert.equal(cards, 0);
    let t = 0;
    for (; !cards && t < 120; t++) {
      tick();
      if (tap) game.press();
    }
    assert.ok(tap ? t < 35 : t > 35 && t < 60, `${t}`);
    game.press();
    for (let i = 0; i < 60; i++) tick();
    assert.equal(cards, 1);
    assert.equal(G.landing, null);
    UI.card = noop;
  }
});

test("a big one is drawn bigger, in the water, on the hook and on its way to the boat", () => {
  const small = sizeOf({ f: BY.perch, q: 0 }),
    big = sizeOf({ f: BY.perch, q: 1 });
  assert.ok(small < BY.perch.px && big > BY.perch.px && big / small > 1.3 && big / small < 1.4);
  assert.equal(sizeOf({ f: { px: 40, relic: true }, q: 0.3 }), 40);
  for (const q of [0, 1]) {
    const o = hook("perch");
    Object.assign(o, { q, rot: 0, long: undefined });
    tick(rest);
    assert.equal(longOf(o), sizeOf(o));
    // the hook stays in its mouth, whatever its size
    const [a, b] = mouth(o.f).map((k) => k * longOf(o)),
      x = o.x + a * o.dir * Math.cos(o.rot) - b * Math.sin(o.rot);
    assert.ok(Math.abs(x - (G.hk + (G.jx || 0))) < 1e-6);
    tick({ ...rest, hook: 0.1, ten: 0.6, hold: true });
    for (let i = 0; i < 600 && !G.landing; i++) tick({ hook: Math.min(G.hook, 0.1), tugT: 99, ten: 0.6, hold: true });
    assert.equal(G.landing.size, sizeOf(o));
  }
});

test("a fish that turns out bigger at the hook grows into it, and does not jump", () => {
  const o = hook("perch");
  o.q = 0;
  o.long = undefined;
  tick(rest);
  o.q = 1;
  let last = longOf(o);
  for (let i = 0; i < 180; i++) {
    tick(rest);
    assert.ok(longOf(o) >= last && longOf(o) - last < 0.6);
    last = longOf(o);
  }
  assert.ok(sizeOf(o) - last < 0.1);
});

test("waiting for a shell to open is not held against a steady hand", () => {
  hook("lily");
  for (let i = 0; i < 90; i++) tick(rest);
  const was = [G.zone, G.zoneT];
  assert.ok(was[1] > 0.5);
  for (let i = 0; i < 60; i++) tick({ ph: "shell", phT: 5, hold: false, ten: 0.2, slack: 0, hook: 8 });
  assert.deepEqual([G.zone, G.zoneT], was);
  // it has just looked out, and the line is still slack
  tick({ ph: null, tugT: 9, free: 1, ten: 0.3 });
  assert.deepEqual([G.zone, G.zoneT], was);
  tick({ free: 0, ten: 0.3 });
  assert.ok(G.zoneT > was[1] && G.zone === was[0], "but not for long");
  for (let i = 0; i < 30; i++) tick(rest);
  assert.ok(G.zoneT > was[1] + 0.4);
});

test("every fish can be fought at every level, and its pose stays within bounds", () => {
  for (const level of Object.keys(LEVELS))
    for (const f of FISH) {
      const o = hook(f.id, level);
      for (let i = 0; i < 60 * 90 && G.mode === "reel"; i++) {
        const k = G.ph,
          go = k === "rush" || (["dig", "ink", "twist"].includes(k) || !k ? G.ten < 0.66 : false);
        tick({ hold: go });
        const { power, gulp, blink } = o.pose;
        for (const v of [power, gulp, blink, G.bend, o.beat, o.rot, G.crank]) assert.ok(Number.isFinite(v), f.id);
        assert.ok(power >= 0 && power < 1.3 && gulp >= 0 && gulp <= 1 && blink >= 0 && blink < 0.8, f.id);
      }
      assert.equal(G.mode, "card", `${f.id} on ${level}`);
    }
});

// Run with node --test tests/looks.test.mjs. No server, audio or player storage.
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
const { render } = await import("../js/render.js");
const { drawFish } = await import("../js/fish.js");
const { dress, lookOf, residentLook } = await import("../js/looks.js");
const { keep, specimen } = await import("../js/aquarium.js");
const { pack, unpack } = await import("../js/backup.js");
const { BY, FISH, HIDDEN, litOf } = await import("../js/data.js");
const { asCatch, RELICS } = await import("../js/relics.js");
const { rng } = await import("../js/util.js");
const initial = structuredClone(G);

function start() {
  Math.random = rng(3);
  state.resetSave();
  Object.assign(state.S, { caught: 45, sound: false, music: false });
  for (const f of FISH.slice(0, 3)) state.S.sp[f.id] = { n: 1, best: f.c0 };
  Object.assign(G, structuredClone(initial));
  UI.open = null;
  scene.resize();
  scene.enterWater(0, true);
}
const rgb = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
const apart = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));

test("a look is the same every time, differs from the next one, and stays close to its kind", () => {
  for (const kind of [...FISH, ...HIDDEN].filter((f) => f.r < 3))
    for (const f of [kind, litOf(kind)]) {
      const all = Array.from({ length: 40 }, (_, i) => dress(f, 1 + i * 7919));
      assert.deepEqual(all[5], dress(f, 1 + 5 * 7919));
      assert.ok(new Set(all.map((d) => d.o.f)).size > 20, f.id);
      for (const { id, name, px, o } of all) {
        assert.deepEqual([id, name, px, o.h, o.pat], [f.id, f.name, f.px, f.o.h, f.o.pat]);
        for (const k of ["c", "b", "f", "a"]) {
          if (!f.o[k]) continue;
          assert.match(o[k], /^#[0-9a-f]{6}$/);
          // markings may also fade a little into its side
          if (f.o[k].length === 7 && k !== "a") assert.ok(apart(o[k], f.o[k]) < 75, `${f.id} ${k} ${f.o[k]} ${o[k]}`);
        }
      }
      drawFish(canvas, all[1], 60, 1, "color", null, { power: 1, turn: 0.5, gulp: 0.5, blink: 0.5 });
    }
});

test("legends, what the ferry left and the sketchbook's own drawings never change", () => {
  for (const f of FISH.filter((f) => f.r === 3)) assert.equal(dress(f, 99), f);
  assert.equal(dress(asCatch(RELICS[0].id), 99).look, undefined);
  assert.equal(dress(BY.perch, 0), BY.perch);
});

test("a fish looks the same in the water, on its card, in a tank and after a restore", () => {
  start();
  const o = scene.addFish(false, 8, BY.goby);
  Object.assign(o, { st: "come", at: true, q: 0.5 });
  Object.assign(G, { mode: "wait", hook: 8, fish: [o], cur: o, nibLeft: 0 });
  let card;
  UI.card = (e) => (card = e);
  game.setHook();
  render();
  for (let i = 0; i < 1200 && !card; i++) {
    if (G.mode === "reel") Object.assign(G, { hook: Math.min(G.hook, 0.1), tugT: 99, ten: 0.6, hold: true });
    now += 1000 / 60;
    game.step(1 / 60);
    render();
  }
  assert.equal(card.f.look, o.look);
  const p = specimen(card.f, card.cm, card.q, card.weather);
  assert.ok(keep(p, 0));
  assert.deepEqual(residentLook(p), card.f);
  const copy = unpack(pack()).save.aquarium.fish[0];
  assert.notEqual(copy, p);
  assert.deepEqual(residentLook(copy), card.f);
});

test("fish kept before looks were saved each have one, and keep it", () => {
  const old = (uid) => ({ id: "perch", cm: 20, uid, tank: 0 });
  assert.deepEqual(residentLook(old(1)), residentLook(old(1)));
  assert.notDeepEqual(residentLook(old(1)).o, residentLook(old(2)).o);
  // a damaged one is drawn as its kind is
  assert.equal(residentLook({ ...old(1), look: "odd" }), BY.perch);
  assert.equal(lookOf({ ...old(1), look: "odd" }), 0);
});

// Everything drawn, in order, with its colors left out
function drawn(f, mode) {
  const log = [],
    pen = new Proxy({ globalAlpha: 1 }, {
      get: (o, k) =>
        k in o ? o[k]
        : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop: noop })
        : (...a) => void log.push([k, ...a]),
      set: (o, k, v) => {
        if (typeof v === "number") log.push([k, v]);
        o[k] = v;
        return true;
      },
    });
  drawFish(pen, f, 60, 1, mode, mode === "flat" ? "#000000" : null, { power: 0.5, turn: 0, gulp: 0, blink: 0 });
  return JSON.stringify(log);
}
// These only change their shade: the plain ones, and the ones whose markings are what they are named for.
const SHADE_ONLY = "sprat bream roach whisk lamp tea tetra penny window clock tile ghost pony lace".split(" ");

test("markings differ from one fish to the next, hold still, and never change its outline", () => {
  for (const f of [...FISH, ...HIDDEN]) {
    const [a, b] = [dress(f, 11), dress(f, 7919)];
    assert.equal(drawn(a, "color"), drawn(a, "color"), f.id);
    assert.equal(drawn(a, "flat"), drawn(f, "flat"), f.id);
    assert.equal(drawn(a, "flat"), drawn(b, "flat"), f.id);
    const same = drawn(a, "color") === drawn(b, "color");
    assert.equal(same, f.r === 3 || SHADE_ONLY.includes(f.id), f.id);
  }
});

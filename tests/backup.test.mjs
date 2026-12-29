// Run with node --test tests/backup.test.mjs. No server, audio or player storage.
import assert from "node:assert/strict";
import test from "node:test";

let stored = null, full = false;
const buzzes = [], toasts = [], noop = () => {};
const canvas = new Proxy({}, { get: (o, k) => o[k] ?? (() => canvas) });
const elements = new Map();
const make = () => ({
  style: {}, dataset: {}, children: [], classList: { toggle: noop, add: noop, remove: noop },
  setAttribute: noop, append: noop, replaceChildren: noop, focus: noop, remove: noop,
  getContext: () => canvas, getBoundingClientRect: () => ({ width: 390, height: 800 }),
  querySelector: element, querySelectorAll: () => [], click: noop, firstChild: {},
});
function element(id) {
  if (!elements.has(id)) elements.set(id, make());
  return elements.get(id);
}
Object.assign(globalThis, {
  document: {
    getElementById: element, querySelector: element,
    createElement: () => { const e = make(); toasts.push(e); return e; },
  },
  matchMedia: () => ({ matches: false }),
  devicePixelRatio: 1, setTimeout: noop, requestAnimationFrame: noop,
});
Object.defineProperty(globalThis, "navigator", { value: { vibrate: (p) => buzzes.push(p) } });
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: () => null,
    setItem: (_, value) => {
      if (full) throw new Error("QuotaExceededError");
      stored = JSON.parse(value);
    },
  },
});

const state = await import("../js/state.js");
const { G } = state;
const { UI } = await import("../js/ui.js");
const saves = await import("../js/save.js");
const { pack, unpack } = await import("../js/backup.js");
const { buzz } = await import("../js/audio.js");
const { resize } = await import("../js/scene.js");
const { FISH, BY } = await import("../js/data.js");
const { specimen } = await import("../js/aquarium.js");
resize();

// A game with something in every part of the save
function played() {
  state.resetSave();
  const s = state.S;
  Object.assign(s, {
    coins: 4321, earned: 9000, caught: 70, open: 7, loc: 5, letters: 15, mus: 2, sent: 3, epoch: 2,
    rev: 90, own: ["cat", "spoon", "feather"], wear: { friend: "cat", bait: null }, lr: ["L0", "F0"],
    ticket: "refund", sights: { 5: 1, 6: "legacy" }, art: { r_bell: 1 }, cross: 1, full: true, raised: 1,
  });
  for (const f of FISH.slice(0, 44)) s.sp[f.id] = { n: 2, best: f.c0, w: 1 };
  s.up.line = 7;
  s.aquarium.tanks[1] = { habitat: 1, fed: 0, decor: [1, 9] };
  s.aquarium.serial = 2;
  s.aquarium.lastAsk = "one";
  s.aquarium.posters = { sprat: Date.now() + 1e6 };
  s.aquarium.fish = [0, 1].map((tank) =>
    Object.assign(specimen(BY.sprat, 9, 0.6, "rain"), { uid: tank + 1, tank, name: `Zoë <3 "Bo"` }),
  );
  G.mode = "idle";
  UI.open = null;
  return s;
}
const altered = (change) => {
  const o = JSON.parse(pack());
  change(o.save, o);
  return JSON.stringify(o);
};

test("a copy brings back everything, and outranks what it replaces", () => {
  const copy = (played(), pack()),
    was = structuredClone(state.S);
  state.resetSave();
  Object.assign(state.S, { epoch: 5, coins: 3 });
  saves.restore(unpack(copy).save);
  const { epoch, last, aquarium, ...rest } = state.S,
    { epoch: _, last: __, aquarium: old, ...before } = was;
  assert.deepEqual(rest, before);
  assert.deepEqual(aquarium.fish.map((p) => p.name), old.fish.map((p) => p.name));
  assert.equal(epoch, 6);
  assert.ok(saves.ahead(state.S, { epoch: 5, rev: 1e6 }));
  assert.equal(stored.coins, 4321);
});

test("a new game and a copy from an older version can be restored", () => {
  state.resetSave();
  assert.ok(unpack(pack()));
  played();
  const old = unpack(altered((s) => {
    for (const k of ["vibrate", "level", "ticket", "sights", "aquarium", "told"]) delete s[k];
  }));
  saves.restore(old.save);
  assert.equal(state.S.vibrate, true);
  assert.equal(state.S.level, "normal");
  assert.deepEqual(state.S.aquarium.fish, []);
});

test("files that are damaged, unsafe or something else are refused", () => {
  played();
  assert.ok(unpack(altered(noop)));
  for (const text of ["", "null", "[]", "{}", "not json", pack().slice(0, -40), JSON.stringify(state.S)])
    assert.equal(unpack(text), null, text.slice(0, 20));
  const html = "<img src=x onerror=alert(1)>";
  for (const change of [
    (s, o) => (o.game = "chess"),
    (s, o) => delete o.save,
    (s) => (s.v = 2),
    (s) => (s.sp = null),
    (s) => (s.sp.kraken = { n: 1, best: 1 }),
    (s) => (s.coins = "9"),
    (s) => (s.coins = null),
    (s) => (s.up.line = 99),
    (s) => (s.loc = 7),
    (s) => (s.open = 40),
    (s) => (s.aquarium.fish[0].id = "kraken"),
    (s) => (s.aquarium.fish[0].tank = 6),
    (s) => (s.aquarium.fish[0].personality = html),
    (s) => (s.aquarium.tanks = []),
    (s) => (s.post = [8]),
    (s) => (s.post = ["<b>"]),
    (s) => (s.road = { w: "1" }),
    (s) => (s.worn = ["6"]),
    (s) => (s.nook = { w: "1" }),
    (s) => (s.one = { more: "1" }),
    (s) => (s.turn = { wait: "1" }),
    (s) => (s.turn = { who: "kraken" }),
    (s) => (s.turn = { bag: ["kraken"] }),
    (s) => (s.one = { hooks: [{ w: 9, at: 1 }] }),
    (s) => (s.one = { hooks: [{ w: 1, at: "now" }] }),
    (s) => (s.one = { hooks: Array(4).fill({ w: 1, at: 1 }) }),
    (s) => (s.aquarium.posters = { kraken: 1 }),
    (s) => (s.aquarium.posters = { sprat: "soon" }),
    (s) => (s.wear.lamp = html),
    (s) => (s.play[html] = 1),
  ])
    assert.equal(unpack(altered(change)), null, String(change));
});

test("Settings restores a file only once it is confirmed", async () => {
  const text = (played(), pack()),
    pickFile = (t) => element("bkF").onchange({ target: { files: [{ text: async () => t }] } });
  state.resetSave();
  UI.show("set");
  await pickFile("junk");
  assert.match(element("bkT").textContent, /not a copy/);
  await pickFile(text);
  assert.match(element("bk").innerHTML, /44 of 64 fish and 4,321 coins/);
  assert.equal(state.S.coins, 0);
  element("bkY").onclick();
  assert.equal(state.S.coins, 4321);
  assert.equal(UI.open, null);
});

test("the player is told once when the browser will not save", () => {
  played();
  state.S.offered = true;
  full = true;
  toasts.length = 0;
  const warnings = () => toasts.filter((t) => /not saving/.test(t.innerHTML)).length;
  saves.save();
  UI.tick(0.1);
  UI.tick(0.1);
  assert.equal(warnings(), 1);
  UI.show("set");
  assert.match(element("body").innerHTML, /not saving your progress/);
  full = false;
  saves.save();
  assert.equal(saves.saveFailed, false);
});

test("vibration has its own switch and does not need sound", () => {
  played();
  buzzes.length = 0;
  state.S.sound = false;
  buzz(25);
  assert.deepEqual(buzzes, [25]);
  Object.assign(state.S, { sound: true, vibrate: false });
  buzz(25);
  assert.deepEqual(buzzes, [25]);
});

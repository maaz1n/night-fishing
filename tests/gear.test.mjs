// Exercise the shop's own handlers without a browser, audio or player storage.
import assert from "node:assert/strict";
import test from "node:test";

const noop = () => {};
const context = new Proxy({}, { get: (o, k) => o[k] ?? (() => context) });
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    innerHTML: "", style: {}, classList: { add: noop, toggle: noop },
    getContext: () => context, getBoundingClientRect: () => ({ width: 390, height: 800 }),
    querySelector: element, contains: () => false,
  });
  return elements.get(id);
}
let saved;
Object.assign(globalThis, {
  document: { getElementById: element, createElement: element, querySelector: element },
  matchMedia: () => ({ matches: true }), devicePixelRatio: 1,
});
Object.defineProperty(globalThis, "localStorage", {
  value: { getItem: () => null, setItem: (_, data) => { saved = JSON.parse(data); } },
});

const state = await import("../js/state.js");
const { UI } = await import("../js/ui.js");
const { canUpgrade } = await import("../js/gear.js");
const scene = await import("../js/scene.js");
const menu = element("gear");
menu.querySelector = (q) => q === "canvas" && !menu.innerHTML.includes("<canvas") ? null : element(q);
function open() {
  UI.shop({ firstElementChild: menu });
  return menu.innerHTML;
}
function start(data = {}) {
  state.resetSave();
  saved = null;
  const s = Object.assign(state.S, { sound: false, vibrate: false, music: false }, data);
  scene.resize();
  scene.enterWater(0, true);
  open();
  return s;
}
function press(dataset) {
  const [key, value] = Object.entries(dataset)[0];
  assert.ok(menu.innerHTML.includes(value ? `data-${key}="${value}"` : "data-" + key));
  menu.onclick({ target: { closest: () => ({ dataset }) } });
}

test("upgrades compare actual values, check the balance and distinguish the ferry gate from the last level", () => {
  const s = start({ coins: 35 });
  assert.doesNotMatch(menu.innerHTML, /data-tab="Tackle"/);
  assert.match(menu.innerHTML, /Attraction/);
  assert.match(menu.innerHTML, /10 m.*18 m/);
  assert.match(menu.innerHTML, /0.*40.*coins\/h/);
  assert.equal(canUpgrade(), true);
  press({ up: "line" });
  assert.equal(s.up.line, 0);
  press({ up: "lure" });
  assert.equal(saved.up.lure, 1);
  assert.equal(saved.coins, 0);
  assert.equal(canUpgrade(), false);
  Object.assign(s.up, { line: 5, reel: 5, lure: 5, lamp: 5, pot: 4 });
  s.coins = 24000;
  assert.match(open(), /More on the ferry route/);
  assert.equal(canUpgrade(), false);
  s.sent = 3;
  assert.equal(canUpgrade(), true);
  assert.match(open(), /75 m.*92 m/);
  press({ up: "line" });
  press({ up: "line" });
  assert.equal(saved.coins, 0);
  assert.match(menu.innerHTML, /110 m/);
  assert.match(menu.innerHTML, /Finished/);
  assert.doesNotMatch(menu.innerHTML, /data-up="line"/);
});

test("previewing is free, earned items stay gated and each boat slot has a free default", () => {
  const s = start({ coins: 150, own: ["glass2"], wear: { lamp: "glass2" } });
  const before = structuredClone(s);
  press({ tab: "Boat" });
  assert.doesNotMatch(menu.innerHTML, /Aurora paint|Gilded hull/);
  press({ preview: "red" });
  assert.match(menu.innerHTML, /Preview/);
  press({ slot: "lamp" });
  assert.match(menu.innerHTML, /Lake glass.*Earned/);
  assert.doesNotMatch(menu.innerHTML, /Harbour glass/);
  press({ preview: "mint" });
  press({ equip: "" }); // too expensive, even if the disabled button is triggered
  assert.deepEqual(s, before);
  press({ slot: "paint" });
  press({ preview: "red" });
  press({ equip: "" });
  assert.equal(saved.coins, 0);
  assert.deepEqual(saved.wear, { lamp: "glass2", paint: "red" });
  press({ preview: "" });
  press({ equip: "" });
  assert.equal(saved.wear.paint, null);
  press({ preview: "red" });
  press({ equip: "" });
  assert.deepEqual(saved.own, ["glass2", "red"]);
  assert.equal(saved.coins, 0);
  assert.equal(saved.wear.paint, "red");
});

test("tackle unlocks with the bay and swapping lures leaves both tools equipped", () => {
  start({ open: 6, coins: 15000 });
  press({ tab: "Tackle" });
  for (const tool of ["spoon", "sounder", "sinker", "rag", "spoon"]) press({ tool });
  assert.equal(saved.coins, 0);
  assert.deepEqual(saved.wear, { bait: "spoon", sonar: "sounder", hang: "sinker" });
  press({ tool: "spoon" });
  assert.equal(saved.wear.bait, null);
  assert.equal(saved.own.length, 4);
});

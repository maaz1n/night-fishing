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
    querySelector: element, querySelectorAll: () => [], contains: () => false,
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
menu.querySelector = (q) => q === ".boat-preview canvas" && !menu.innerHTML.includes("boat-preview") ? null : element(q);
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

test("lures come with the first bottle and the waters, and each lure is looked at before it stops being new", () => {
  start({ coins: 0 });
  assert.doesNotMatch(menu.innerHTML, /data-tab="Tackle"/);
  const s = start({ open: 2, coins: 500, own: ["feather"] });
  assert.match(menu.innerHTML, /data-tab="Tackle" aria-pressed="false" class=" dot"/);
  press({ tab: "Tackle" });
  // the bare hook is first, and is what is on the line
  assert.match(menu.innerHTML, /Bare hook/);
  assert.match(menu.innerHTML, /Lures <small>1 of 8/);
  assert.doesNotMatch(menu.innerHTML, /Brass sounder/);
  // the glass beetle is not sold yet, and says where it will be
  press({ lure: "beetle" });
  assert.match(menu.innerHTML, /Sold once you can reach Glass Lake/);
  assert.doesNotMatch(menu.innerHTML, /data-lureuse/);
  menu.onclick({ target: { closest: () => ({ dataset: { lureuse: "" } }) } });
  assert.equal(s.own.includes("beetle"), false);
  press({ lure: "silver" });
  assert.match(menu.innerHTML, /Something in Reed Marsh will only come to this/);
  press({ lureuse: "" });
  assert.equal(saved.coins, 320);
  assert.equal(saved.wear.bait, "silver");
  assert.deepEqual(saved.lseen, ["silver"]);
  press({ lure: "feather" });
  press({ lureuse: "" });
  assert.equal(saved.wear.bait, "feather");
  assert.equal(saved.peek, 1);
  assert.equal(saved.coins, 320);
  press({ lure: "" });
  press({ lureuse: "" });
  assert.equal(saved.wear.bait, null);
  assert.doesNotMatch(menu.innerHTML, /class=" dot"/);
});

test("the second half of a double tap does not put away what the first half put on", (t) => {
  let now = 1000;
  t.mock.method(performance, "now", () => now);
  const s = start({ open: 6, coins: 5000 });
  press({ tab: "Tackle" });
  press({ lure: "silver" });
  press({ lureuse: "" });
  now += 150;
  press({ lureuse: "" });
  assert.equal(s.wear.bait, "silver");
  assert.equal(s.coins, 4820);
  now += 500;
  press({ lureuse: "" });
  assert.equal(s.wear.bait, null);
  press({ tool: "sounder" });
  now += 150;
  press({ tool: "sounder" });
  assert.equal(s.wear.sonar, "sounder");
  now += 500;
  press({ tool: "sounder" });
  assert.equal(s.wear.sonar, null);
  assert.equal(s.coins, 820);
});

test("route tackle: swapping lures leaves both tools equipped", (t) => {
  let now = 1000;
  t.mock.method(performance, "now", () => now);
  start({ open: 6, coins: 15000 });
  press({ tab: "Tackle" });
  const lure = (id) => (press({ lure: id }), press({ lureuse: "" }));
  lure("spoon");
  press({ tool: "sounder" });
  press({ tool: "sinker" });
  lure("rag");
  lure("spoon");
  assert.equal(saved.coins, 0);
  assert.deepEqual(saved.wear, { bait: "spoon", sonar: "sounder", hang: "sinker" });
  now += 500;
  press({ lureuse: "" });
  assert.equal(saved.wear.bait, null);
  assert.equal(saved.own.length, 4);
});

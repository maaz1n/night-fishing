// Postcards: what is written on them, and how they reach the player.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

let coarse = false, refuse = null;
const shared = [], clicked = [], noop = () => {};
globalThis.matchMedia = (q) => ({ matches: q.includes("coarse") && coarse });
Object.defineProperty(globalThis, "localStorage", { value: { getItem: () => null, setItem: noop } });
Object.defineProperty(globalThis, "navigator", {
  value: {
    canShare: ({ files }) => files.length === 1,
    share: async (o) => {
      if (refuse) throw Object.assign(new Error(), { name: refuse });
      shared.push(o.files[0].name);
    },
  },
});
globalThis.document = { createElement: () => ({ click() { clicked.push(this.download); } }) };

const { catchWords, tankWords } = await import("../js/postcard.js");
const { handOver, canShare, today } = await import("../js/share.js");
const { BY, FISH, HIDDEN, DAYLIGHT, WX, litOf } = await import("../js/data.js");
const at = new Date(2026, 11, 26, 22).getTime();

test("a catch says what, how long, where, in what weather and when", () => {
  const f = BY.perch;
  assert.deepEqual(catchWords({ f, cm: 23, weather: "clear" }, at), {
    title: "Lantern Perch",
    lines: ["23 cm", "Lantern Cove, 26 December 2026"],
  });
  assert.deepEqual(catchWords({ f: litOf(f), cm: 34, weather: "rain", trophy: true, clean: true }, at), {
    title: "Moonlit Lantern Perch",
    lines: ["34 cm, a trophy, a clean catch", "Lantern Cove in the rain, 26 December 2026"],
  });
  for (const f of [...FISH, ...HIDDEN, ...DAYLIGHT])
    for (const weather of Object.keys(WX)) {
      const { title, lines } = catchWords({ f, cm: f.c1, weather }, at);
      assert.doesNotMatch([title, ...lines].join(), /undefined|false|NaN/);
      assert.equal(/ (in|under|on) /.test(lines[1]), weather !== "clear");
    }
});

test("a tank says how many live there", () => {
  assert.equal(tankWords("Little Tank", 1, at).lines[0], "1 resident at the Night Museum");
  assert.equal(tankWords("Little Tank", 3, at).lines[0], "3 residents at the Night Museum");
});

test("a file goes to the share sheet on a phone and to the downloads elsewhere", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const file = new File(["x"], "card.jpg", { type: "image/jpeg" });
  assert.equal(canShare(file), false);
  assert.equal(await handOver(file), "card.jpg");
  assert.deepEqual([clicked, shared], [["card.jpg"], []]);
  coarse = true;
  assert.equal(canShare(file), true);
  assert.equal(await handOver(file), "");
  assert.deepEqual([clicked, shared], [["card.jpg"], ["card.jpg"]]);
  // changing your mind is not a reason to download it
  refuse = "AbortError";
  assert.equal(await handOver(file), "");
  assert.equal(clicked.length, 1);
  // but a share sheet that will not open is
  refuse = "NotAllowedError";
  assert.equal(await handOver(file), "card.jpg");
  assert.equal(clicked.length, 2);
  assert.equal(today(new Date(2026, 0, 5)), "2026-01-05");
});

test("every script can be had offline and is loaded with the page", () => {
  const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8"),
    page = read("index.html"),
    worker = read("sw.js");
  for (const f of readdirSync(new URL("../js/", import.meta.url))) {
    assert.ok(worker.includes(`"js/${f}"`), `${f} is not in sw.js`);
    assert.ok(page.includes(`href="js/${f}"`), `${f} is not in index.html`);
  }
});

// Fish that are put together from ready-made pictures.
import assert from "node:assert/strict";
import test from "node:test";

// A canvas that writes down all that is done to it
function canvas() {
  const log = [],
    own = { globalAlpha: 1, globalCompositeOperation: "source-over" };
  const short = (v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 + 0 : typeof v === "object" ? "-" : v);
  const context = new Proxy(own, {
    get: (o, k) =>
      k in o
        ? o[k]
        : (...args) => {
            log.push([k, ...args.map(short)].join());
            return { addColorStop: (at, color) => log.push(`stop,${short(at)},${color}`) };
          },
    set: (o, k, v) => {
      log.push(`${String(k)}=${short(v)}`);
      o[k] = v;
      return true;
    },
  });
  return { width: 0, height: 0, log, getContext: () => context };
}
Object.assign(globalThis, {
  document: { getElementById: () => null, createElement: canvas },
  matchMedia: () => ({ matches: false }), devicePixelRatio: 1, requestAnimationFrame: () => {},
});

const { FISH, HIDDEN, DAYLIGHT } = await import("../js/data.js");
const { drawFish, keepsStill, paintSolid } = await import("../js/fish.js");
const { dress } = await import("../js/looks.js");
const { ready } = await import("../js/turn-gl.js");

const still = [...FISH, ...HIDDEN, ...DAYLIGHT].filter(keepsStill);

test("nothing about these kinds moves but what the pictures allow for", () => {
  assert.ok(still.length > 30, `${still.length}`);
  // The tail beats 6 times and the fins 5 times in this long, so it is all back where it was. Anything
  // that moves in some other time would be somewhere else.
  const round = Math.PI * 2;
  for (const f of still)
    for (const mode of ["paper", "flat"]) {
      const drawn = [0.3, 0.3 + round, 1.1].map((t) => {
        const c = canvas();
        drawFish(c.getContext(), dress(f, 99), 60, t, mode, "#123456");
        return c.log;
      });
      assert.deepEqual(drawn[1], drawn[0], f.id);
      assert.notDeepEqual(drawn[2], drawn[0], f.id);
    }
});

test("a fish is painted whole at first, then from pictures that are made once", () => {
  const f = dress(still[0], 7),
    paint = (L, t = 0.3, pose) => {
      const c = canvas();
      paintSolid(c.getContext(), f, L, 2, t, "paper", null, pose, 50, 40);
      return c.log.filter((s) => s.startsWith("drawImage")).length;
    };
  assert.equal(paint(60), 0);
  assert.equal(paint(60), 2); // its tail and its body
  // A new size starts over, and so does not make pictures for a fish that is still growing.
  assert.equal(paint(61), 0);
  assert.equal(paint(62), 0);
  assert.equal(paint(62), 2);
  // One that has been on the line moves in ways that no picture has.
  assert.equal(paint(62, 0.3, { power: 1, turn: 0, blink: 0, gulp: 0 }), 0);
  const made = [],
    create = document.createElement;
  document.createElement = () => (made.push(1), create());
  for (let t = 0; t < 20; t += 0.05) paint(62, t);
  document.createElement = create;
  assert.ok(made.length <= 5, `${made.length} more pictures`);
});

test("a shape made from pictures gets its color, and the sheet is left as it was", () => {
  const f = dress(still[0], 8),
    c = canvas(),
    q = c.getContext();
  for (let i = 0; i < 2; i++) paintSolid(q, f, 60, 2, 0.3, "flat", "#123456", undefined, 50, 40);
  assert.ok(c.log.includes("globalCompositeOperation=source-atop"));
  assert.ok(c.log.includes("fillStyle=#123456"));
  assert.equal(q.globalCompositeOperation, "source-over");
});

test("there is no harm in having no graphics chip", () => assert.equal(ready(), false));

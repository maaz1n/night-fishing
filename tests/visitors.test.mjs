import test from "node:test";
import assert from "node:assert/strict";

globalThis.matchMedia = () => ({ matches: !!process.env.REDUCED_MOTION });
globalThis.localStorage ??= { getItem: () => null };
globalThis.document = { getElementById: () => null };

const { atTheGlass } = await import("../js/aquarium-art.js");
const { bubble } = await import("../js/visitors.js");

test("a speech bubble points at whoever is talking and stays on the screen", () => {
  for (const seen of [320, 390, 844])
    for (const width of [110, 250])
      for (let x = 24; x <= seen - 24; x += 7) {
        const { left, tail } = bubble(x, width, seen);
        assert.equal(left + tail, x);
        assert.ok(tail >= 12 && tail <= width - 12, `${seen} ${width} ${x}`);
        assert.ok(left >= 4 && left + width <= seen - 4, `${seen} ${width} ${x}`);
      }
  // Somebody panned out of view takes the bubble along.
  assert.ok(bubble(-300, 200, 390).left + 200 < 0);
  assert.ok(bubble(700, 200, 390).left > 390);
});

test("visitors move with the tank when it is panned", () => {
  for (const t of [0, 40, 9000]) {
    const from = atTheGlass(5, 1170, 844, 390, 0, t),
      to = atTheGlass(5, 1170, 844, 390, 200, t);
    from.forEach((v, j) => {
      assert.ok(Math.abs(v.x - to[j].x - 200) < 1e-9);
      assert.equal(v.top, to[j].top);
      assert.ok(v.top < v.y && v.stay >= 0 && v.stay <= 1);
      if (v.stay === 1) assert.ok(v.top > 844 * 0.7 && v.top < 844);
    });
  }
});

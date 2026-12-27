import test from "node:test";
import assert from "node:assert/strict";

// A canvas that notices broken numbers and anything left switched on.
function context(canvas) {
  const state = { depth: 0, calls: 0, globalAlpha: 1, dash: [] };
  return new Proxy(state, {
    get(o, key) {
      if (key === "canvas") return canvas;
      if (key in o) return o[key];
      return (...args) => {
        o.calls++;
        for (const n of args.flat())
          if (typeof n === "number") assert.ok(Number.isFinite(n), `${String(key)}(${args})`);
        if (key === "save") o.depth++;
        if (key === "restore") o.depth--;
        if (key === "setLineDash" && !o.depth) o.dash = args[0];
        if (["ellipse", "arc"].includes(key)) assert.ok(args[2] >= 0, `${key}(${args})`);
        if (key === "createRadialGradient" || key === "createLinearGradient")
          return {
            addColorStop: (at, color) => {
              assert.ok(at >= 0 && at <= 1);
              assert.match(color, /^(#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|rgb\(\d+,\d+,\d+\)|transparent)$/);
            },
          };
      };
    },
    set(o, key, value) {
      if (typeof value === "string") assert.doesNotMatch(value, /NaN|undefined/, String(key));
      if (typeof value === "number") assert.ok(Number.isFinite(value), String(key));
      o[key] = value;
      return true;
    },
  });
}
let made = 0;
const canvas = (width = 300, height = 150) => {
  const cv = { width, height };
  const c = context(cv);
  cv.getContext = () => c;
  return cv;
};
globalThis.matchMedia = () => ({ matches: false });
globalThis.document = { getElementById: () => null, createElement: () => (made++, canvas()) };

const { ground, paintScene, sceneOf } = await import("../js/tank-scenes.js");
const { WATERS } = await import("../js/data.js");
const SIZES = [
  [106, 66],
  [350, 220],
  [390, 844],
  [620, 300],
];

test("every water has a scene of its own that draws cleanly at any size", () => {
  const names = WATERS.map((_, habitat) => sceneOf({ habitat }));
  assert.equal(new Set(names).size, WATERS.length);
  for (const name of names)
    for (const [w, h] of SIZES)
      for (const t of [0, 7.3, 86400]) {
        const c = canvas(w * 2, h * 2).getContext();
        paintScene(c, name, w, h, t, 2);
        assert.ok(c.calls > 40, name);
        assert.equal(c.depth, 0, name);
        assert.equal(c.globalAlpha, 1, name);
        assert.equal(c.dash.length, 0, name);
      }
});

test("the parts that stand still are painted once, until the tank changes", () => {
  const c = canvas(700, 440).getContext();
  paintScene(c, "cove", 350, 220, 0, 2);
  const after = made;
  paintScene(c, "cove", 350, 220, 1, 2);
  assert.equal(made, after);
  paintScene(c, "reef", 350, 220, 2, 2);
  assert.ok(made > after);
});

test("the sand reaches everything that rests on it", () => {
  // Crabs walk at 0.93 and crumbs settle from 0.9 of the height.
  for (const [w, h] of SIZES)
    for (let q = 0; q <= 1; q += 0.05) {
      const y = ground(w, h, w * q) / h;
      assert.ok(y > 0.84 && y <= 0.9, `${q}: ${y}`);
    }
});

test("a scene several screens wide keeps its size and draws cleanly", () => {
  for (let habitat = 0; habitat < WATERS.length; habitat++)
    for (const wide of [1.25, 4.5]) {
      const c = canvas(780, 1688).getContext();
      paintScene(c, sceneOf({ habitat }), 390 * wide, 844, 7, 2, 390);
      assert.equal(c.depth, 0);
      assert.equal(c.globalAlpha, 1);
    }
});

test("a window onto a wide scene skips the plants outside it", () => {
  for (let habitat = 0; habitat < WATERS.length; habitat++) {
    const name = sceneOf({ habitat }),
      calls = (left, view) => {
        const c = canvas(780, 1688).getContext();
        paintScene(c, name, 1755, 844, 7, 2, 390, left, view);
        const first = c.calls;
        paintScene(c, name, 1755, 844, 7, 2, 390, left, view);
        assert.equal(c.depth, 0, name);
        return c.calls - first;
      };
    assert.ok(calls(700, 390) < calls(0, 1755), name);
  }
});

test("the gallery shows the same tank as fullscreen, zoomed out", async () => {
  globalThis.devicePixelRatio = 2;
  const { paintTank, fishAt } = await import("../js/aquarium-art.js");
  const { newLife } = await import("../js/swim.js");
  const on = (width, height) =>
    Object.assign(canvas(), { getBoundingClientRect: () => ({ width, height }) });
  const tank = { habitat: 0, decor: [1, 8], premium: true },
    fish = ["perch", "sprat", "bream"].map((id, k) => ({
      id,
      uid: k + 1,
      grade: 1,
      personality: "Curious",
    })),
    life = newLife(),
    wide = 2.5,
    small = on(350, 220),
    full = on(390, 844);
  const near = paintTank(full, tank, fish, 0, { life, wide }),
    far = paintTank(small, tank, fish, 0, { life, wide, screen: 390 });
  assert.deepEqual([small.width, small.height], [700, 440]);
  for (const s of near) {
    const same = far.find((o) => o.p === s.p);
    assert.ok(Math.abs(same.x - s.x) < 1e-6, "in the same place along the tank");
    assert.equal(same.length, s.length);
    assert.ok(same.x < 390 * wide);
  }
  // A finger is as wide on the small picture as in fullscreen.
  const zoom = 350 / (390 * wide),
    [first] = far;
  assert.ok(fishAt([first], first.x + 24 / zoom, first.y, zoom));
  assert.ok(!fishAt([first], first.x + 30 / zoom, first.y, zoom));
});

test("fullscreen can paint more than the screen without moving anything or framing it", async () => {
  globalThis.devicePixelRatio = 2;
  const { paintTank } = await import("../js/aquarium-art.js");
  const { newLife } = await import("../js/swim.js");
  const on = (width) =>
    Object.assign(canvas(), { getBoundingClientRect: () => ({ width, height: 844 }) });
  const tank = { habitat: 0, decor: [1], premium: true },
    fish = [{ id: "perch", uid: 1, grade: 1, personality: "Curious" }],
    view = { life: newLife(), wide: 2.5, people: 3 },
    paint = (cv, more) => {
      const [{ x, y, length }] = paintTank(cv, tank, fish, 0, { ...view, ...more });
      // where the visitors stand along the tank
      const stand = view.life.visitors.map((v) => v.x + more.left);
      return [x, y, length, ...stand].map((n) => Math.round(n * 1e6) / 1e6);
    };
  assert.deepEqual(
    paint(on(780), { left: 100, screen: 390, near: true, frame: false }),
    paint(on(390), { left: 295 }),
  );
  // The frame belongs to the screen, so it is not on a canvas that scrolls.
  const strokes = (frame) => {
    const cv = on(780), c = cv.getContext();
    let gold = 0;
    cv.getContext = () => new Proxy(c, {
      get: (o, k) => o[k],
      set: (o, k, v) => ((gold += v === "#e7c584"), (o[k] = v), true),
    });
    paint(cv, { left: 100, screen: 390, near: true, frame });
    return gold;
  };
  assert.deepEqual([strokes(true), strokes(false)], [1, 0]);
});

// The light of the moon on the water and below it.
import assert from "node:assert/strict";
import test from "node:test";

// A canvas that notices broken numbers and keeps a list of the shapes and pictures put on it
function canvas() {
  const saved = [],
    drawn = [],
    picture = { width: 0, height: 0, saved, drawn, getContext: () => context };
  const context = new Proxy(
    { canvas: picture, globalAlpha: 1, globalCompositeOperation: "source-over" },
    {
      get: (o, k) => {
        if (k in o) return o[k];
        return (...args) => {
          for (const n of args) if (typeof n === "number") assert.ok(Number.isFinite(n), `${String(k)}(${args})`);
          if (k === "save") saved.push({ ...o });
          if (k === "restore") Object.assign(o, saved.pop());
          if (k === "ellipse") drawn.push([o.fillStyle, o.globalAlpha, ...args.slice(0, 4)]);
          if (k === "drawImage") drawn.push([o.globalAlpha, ...args]);
          return { addColorStop() {} };
        };
      },
      set: (o, k, v) => {
        if (k === "globalAlpha") assert.ok(v >= 0 && v <= 1, `globalAlpha ${v}`);
        o[k] = v;
        return true;
      },
    },
  );
  return picture;
}
Object.assign(globalThis, {
  document: { getElementById: () => null, createElement: canvas },
  matchMedia: () => ({ matches: false }),
});
const { WATERS } = await import("../js/data.js");
const { moonBeams, moonPath } = await import("../js/moonbeams.js");

test("every water has moonlight of its own that draws cleanly", () => {
  const seen = new Set();
  WATERS.forEach((w, loc) => {
    const [path, light, strength] = w.moon;
    for (const color of [path, light]) assert.match(color, /^#[0-9a-f]{6}$/);
    assert.ok(strength > 0 && strength < 1.5);
    seen.add(path + light);
    for (const t of [0, 3.7, 900])
      for (const u of [0.85, 1.3]) {
        const view = canvas(),
          c = view.getContext("2d");
        moonBeams(c, loc, 300, 350, { t, u, off: -400 });
        assert.equal(view.drawn.length, 1, "the beams go on in one piece");
        moonPath(c, loc, 300, 350, { t, u, off: -400 });
        assert.ok(view.drawn.some(([color]) => color === path));
        assert.equal(view.saved.length, 0);
        assert.equal(c.globalAlpha, 1);
        assert.equal(c.globalCompositeOperation, "source-over");
      }
  });
  assert.equal(seen.size, WATERS.length);
});

test("the path keeps under the moon and spreads toward us", () => {
  const view = canvas();
  moonPath(view.getContext("2d"), 0, 300, 350, { t: 5 });
  const glints = view.drawn.map(([, , x, y]) => [Math.abs(x - 300), y - 350]),
    reach = (from, to) => Math.max(...glints.filter(([, y]) => y >= from && y < to).map(([x]) => x));
  assert.ok(reach(-5, 15) < reach(40, 70));
  assert.ok(reach(-5, 70) < 50);
});

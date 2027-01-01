// How a moonlit fish looks.
import assert from "node:assert/strict";
import test from "node:test";

const noop = () => {};
// A canvas that notices broken numbers and anything left switched on
function canvas() {
  const saved = [];
  const picture = { width: 0, height: 0, saved, drawn: [], getContext: () => context };
  const context = new Proxy(
    { canvas: picture, globalAlpha: 1, globalCompositeOperation: "source-over", shadowBlur: 0 },
    {
      get: (o, k) => {
        if (k in o) return o[k];
        if (k === "getTransform") return () => ({ a: 2, b: 0, c: 0, d: 2 });
        return (...args) => {
          for (const n of args) if (typeof n === "number") assert.ok(Number.isFinite(n), `${String(k)}(${args})`);
          if (k === "save") saved.push({ ...o });
          if (k === "restore") Object.assign(o, saved.pop());
          if (k === "drawImage") picture.drawn.push([args[0], o.globalAlpha, o.globalCompositeOperation]);
          return { addColorStop: (at, color) => assert.ok(at >= 0 && at <= 1 && !/NaN/.test(color)) };
        };
      },
      set: (o, k, v) => {
        if (typeof v === "number") assert.ok(Number.isFinite(v), String(k));
        if (typeof v === "string") assert.doesNotMatch(v, /NaN|undefined/, String(k));
        o[k] = v;
        return true;
      },
    },
  );
  return picture;
}
Object.assign(globalThis, {
  document: { getElementById: () => null, createElement: canvas },
  matchMedia: () => ({ matches: false }), devicePixelRatio: 1, requestAnimationFrame: noop,
});

const { FISH, HIDDEN, DAYLIGHT, litOf } = await import("../js/data.js");
const { drawFish } = await import("../js/fish.js");
const { dress } = await import("../js/looks.js");
const KINDS = [...FISH, ...HIDDEN, ...DAYLIGHT].filter((f) => f.r < 3);
const lightness = (color) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return (r * 0.3 + g * 0.59 + b * 0.11) / 255;
};

test("every kind is light and rich in color by moonlight, and keeps its shape", () => {
  for (const f of KINDS) {
    const { o } = litOf(f);
    for (const k of ["c", "b", "f", "a"]) assert.match(o[k], /^#[\da-f]{6}$/, `${f.id} ${k}`);
    assert.ok(lightness(o.c) > 0.68 && lightness(o.c) < 0.82, `${f.id} ${o.c}`);
    for (const k of ["c", "f"]) {
      const v = [1, 3, 5].map((i) => parseInt(o[k].slice(i, i + 2), 16));
      assert.ok(Math.max(...v) - Math.min(...v) > 70, `${f.id} ${k} ${o[k]} is gray`);
    }
    // its fins and markings can be told from its side
    const apart = [1, 3, 5].map((i) => Math.abs(parseInt(o.f.slice(i, i + 2), 16) - parseInt(o.c.slice(i, i + 2), 16)));
    assert.ok(Math.max(...apart) > 40, `${f.id} ${o.f} on ${o.c}`);
    assert.ok(Math.abs(lightness(o.a) - lightness(o.c)) > 0.08, f.id);
    for (const k of Object.keys(f.o)) if (!["c", "b", "f", "a", "glow"].includes(k)) assert.deepEqual(o[k], f.o[k]);
  }
});

test("every kind can be drawn by moonlight and leaves the canvas as it was", () => {
  for (const f of KINDS)
    for (const mode of ["color", "paper", "flat"])
      for (const pose of [undefined, { power: 1.25, turn: 1, blink: 1, gulp: 1 }]) {
        const picture = canvas(), c = picture.getContext();
        c.globalAlpha = 0.8;
        drawFish(c, dress(litOf(f), 1234), 80, 2.3, mode, "#123456", pose);
        assert.equal(picture.saved.length, 0, f.id);
        assert.equal(c.globalAlpha, 0.8, f.id);
        assert.equal(c.globalCompositeOperation, "source-over", f.id);
        // the light around it, the fish and the light on it, or only the fish for a picture that is
        // still to be bent
        assert.equal(picture.drawn.length, { color: 3, paper: 1, flat: 0 }[mode], `${f.id} ${mode}`);
      }
});

test("nothing that sticks out of its plain shape is cut off", () => {
  // Its picture may only be kept in by itself, never by the plain shape, which has no beak, eyes on
  // stalks or light from a lamp.
  const made = [], { createElement } = document;
  document.createElement = () => (made.push(canvas()), made.at(-1));
  try {
    for (const mode of ["color", "paper"]) {
      const picture = canvas();
      drawFish(picture.getContext(), litOf(FISH.find((f) => f.o.beak)), 80, 0.3, mode);
      const side = picture.drawn[mode === "color" ? 1 : 0][0];
      assert.ok(side.drawn.length);
      for (const [, , how] of side.drawn) assert.notEqual(how, "destination-in", mode);
    }
  } finally {
    document.createElement = createElement;
  }
});

test("the light on a moonlit fish fades with it", () => {
  const at = (alpha) => {
    const picture = canvas(), c = picture.getContext();
    c.globalAlpha = alpha;
    drawFish(c, litOf(KINDS[0]), 80, 0.3, "color");
    return picture.drawn.map(([, a]) => a);
  };
  const whole = at(1), half = at(0.5);
  whole.forEach((a, i) => assert.ok(Math.abs(half[i] - a / 2) < 1e-9));
});

import { WATERS } from "./data.js";
import { calm, clamp, lerp, rng, TAU } from "./util.js";
import { fade, painting } from "./tank-brush.js";

/* ---------- The moon on the water ---------- */
// Each water has its own light: `moon` in WATERS has the color of the path on the surface, the color
// of the beams below it, and how strong those are.

// The height of the surface
export const wave = (x, t) => Math.sin(x * 0.03 + t * 1.1) * 1.7 + Math.sin(x * 0.071 - t * 0.8) * 1.1;

// One beam with soft edges, twice as wide at its foot. It starts in the warm color of the moon and
// takes on the color of the water. Painted once for each water, then stretched.
const beams = [];
const beam = (loc) =>
  (beams[loc] ??= painting(64, 128, (c) => {
    const [path, light] = WATERS[loc].moon,
      soft = 16;
    c.fillStyle = "#fff";
    c.globalAlpha = 1.6 / soft;
    for (let k = 1; k <= soft; k++) {
      const half = (31 * k) / soft;
      c.beginPath();
      c.moveTo(32 - half / 2, 0);
      c.lineTo(32 + half / 2, 0);
      c.lineTo(32 + half, 128);
      c.lineTo(32 - half, 128);
      c.fill();
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-in";
    c.fillStyle = fade(c, 0, 0, 0, 128, [0, path], [0.35, light], [1, light]);
    c.fillRect(0, 0, 64, 128);
    c.globalCompositeOperation = "destination-in";
    c.fillStyle = fade(c, 0, 0, 0, 128, [0, "#fff"], [0.4, "#ffffff8c"], [0.75, "#ffffff2e"], [1, "#fff0"]);
    c.fillRect(0, 0, 64, 128);
  }));

// Where each beam starts, how wide and how long it is, and how bright. Wide ones are faint.
const COUNT = 10,
  SHAFTS = (() => {
    const r = rng(61);
    return Array.from({ length: COUNT }, (_, i) => {
      const thin = i % 3 ? r() : 0;
      return {
        at: (i + 0.5 + (r() - 0.5) * 0.7) / COUNT - 0.5,
        wide: lerp(104, 22, thin) * (0.85 + r() * 0.3),
        long: 0.6 + r() * 0.4,
        bright: lerp(0.12, 0.27, thin),
        p: r() * TAU,
      };
    });
  })();
// Light has no edges to lose, so the beams are put together on a small canvas and stretched. This is
// how far that goes to the left and right of the moon, and how many of its dots make up one unit.
const LEFT = 310,
  RIGHT = 180,
  FINE = 0.5;
let small;
// Moonlight going down from the surface at y, below a moon at x. `tall` is how far down it reaches, `u`
// the scale across, and `off` how far the water has gone by.
export function moonBeams(c, loc, x, y, { t = 0, u = 1, tall = 460, strength = 1, off = 0 } = {}) {
  if (calm) t = 0;
  const picture = beam(loc),
    power = strength * WATERS[loc].moon[2],
    wide = Math.ceil((LEFT + RIGHT) * u * FINE),
    high = Math.ceil(tall * FINE);
  small ??= document.createElement("canvas");
  if (small.width !== wide || small.height !== high) {
    small.width = wide;
    small.height = high;
  }
  const s = small.getContext("2d");
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.clearRect(0, 0, wide, high);
  s.globalCompositeOperation = "lighter";
  SHAFTS.forEach((q, i) => {
    // Neighbors slide across each other, and a beam is brightest under the crest of a wave
    const top = (q.at * 200 + (i % 2 ? 1 : -1) * Math.sin(t * 0.21 + q.p) * 13) * u,
      crest = clamp(0.5 + wave(x + top + off, t) / 4.4, 0, 1),
      lean = ((q.at * 70 - 92) * u) / tall;
    s.globalAlpha = clamp(power * q.bright * (0.3 + 0.95 * crest), 0, 1);
    // They spread out a little as they go down
    s.setTransform(FINE, 0, lean * FINE, FINE, (top + LEFT * u) * FINE, 0);
    s.drawImage(picture, (-q.wide * u) / 2, 0, q.wide * u, tall * q.long);
  });
  c.save();
  c.globalCompositeOperation = "lighter";
  c.drawImage(small, x - LEFT * u, y, wide / FINE, high / FINE);
  c.restore();
}

// Short strokes in rows, crowded together far away and further apart toward us
const ROWS = 12,
  GLINTS = (() => {
    const r = rng(29),
      all = [];
    for (let k = 0; k < ROWS; k++) {
      const near = k / (ROWS - 1),
        n = 3 + (k % 2);
      for (let i = 0; i < n; i++)
        all.push({
          near,
          x: ((i + 0.5 + (r() - 0.5) * 0.8) / n - 0.5) * 2 * lerp(11, 36, near),
          y: 3 + near ** 1.3 * 56 + (r() - 0.5) * 3 * near,
          half: lerp(4, 7.5, near) * (0.6 + r() * 0.8),
          thick: lerp(0.65, 1.25, near),
          p: r() * TAU,
          v: 0.9 + r() * 1.1,
        });
    }
    return all;
  })();
// The path of the moon on the water, from the surface at y toward us
export function moonPath(c, loc, x, y, { t = 0, u = 1, tall = 1, strength = 1, off = 0 } = {}) {
  if (calm) t = 0;
  c.save();
  c.fillStyle = WATERS[loc].moon[0];
  for (const q of GLINTS) {
    const lit = 0.5 + 0.5 * Math.sin(t * q.v + q.p + off * 0.02),
      // the middle of the path is the brightest
      mid = 1 - 0.55 * Math.min(1, Math.abs(q.x) / 40);
    c.globalAlpha = clamp(strength * mid * (1 - q.near * 0.7) * (0.2 + 0.75 * lit * lit), 0, 1);
    c.beginPath();
    c.ellipse(
      x + (q.x + Math.sin(t * 0.7 + q.near * 5) * 3 * q.near) * u,
      y + q.y * tall + wave(x + q.x + off, t) * (1 - q.near) * tall,
      q.half * (0.55 + 0.45 * lit) * u,
      q.thick * tall ** 0.5,
      0,
      0,
      TAU,
    );
    c.fill();
  }
  // a few catch the moon full on
  c.fillStyle = "#fffdf2";
  for (let i = 4; i < GLINTS.length; i += 7) {
    const q = GLINTS[i],
      lit = Math.max(0, Math.sin(t * 0.8 + q.p * 3 + off * 0.02)) ** 6;
    if (lit < 0.02) continue;
    c.globalAlpha = clamp(strength * lit * 0.8, 0, 1);
    c.beginPath();
    c.ellipse(x + q.x * u, y + q.y * tall, 4.2 * lit * u, 1.1 * tall ** 0.5, 0, 0, TAU);
    c.fill();
  }
  c.restore();
}

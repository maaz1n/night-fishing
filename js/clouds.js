import { WATERS } from "./data.js";
import { clamp, hex, lerp, rng } from "./util.js";

/* ---------- The clouds of a clear night ---------- */
// Flat shapes in the colors of the sky they are in, like the hills below them. There are two kinds:
// drifts, high up and lit from the horizon, and banks, which stand on the horizon like one more
// range of hills. The clouds that bring rain are in skies.js.

// drifts: where across the sky, where down it, half the length, and the height. One with no place
// down the sky lies at the foot of the moon. heads: how many it swells into. round: 0 for smooth
// swells, 1 for round heads. glow: what lights them, when it is not the horizon.
// mist: the same as drifts, but thinner.
// far, near: the two banks. low: where they stand. heaps: where across, half the length, and the
// height. tone: how much of the hills' color they take, or of a tint of their own.
// Places and lengths are parts of the sky, and heights are for a sky 350 tall.
const CLOUDS = [
  // Lantern Cove
  {
    glow: "#c795a6",
    drifts: [
      [0.2, 0.32, 0.24, 14],
      [0.82, null, 0.26],
      [0.36, 0.57, 0.28, 16],
    ],
    far: { low: 0.8, tone: 0.24, heaps: [[0.1, 0.34, 52], [0.62, 0.3, 40], [1.02, 0.28, 60]] },
  },
  // Reed Marsh
  {
    drifts: [
      [0.26, 0.36, 0.26, 13],
      [0.84, null, 0.24],
    ],
    mist: [
      [0.6, 0.68, 0.34, 8],
      [0.42, 0.76, 0.36, 9],
      [0.62, 0.84, 0.3, 8],
    ],
  },
  // Glass Lake, where they keep below the lights
  {
    heads: 1,
    drifts: [
      [0.24, 0.53, 0.18, 12],
      [0.74, 0.58, 0.2, 12],
    ],
    far: { low: 0.76, tone: 0.3, heaps: [[0.05, 0.28, 48], [0.62, 0.3, 44], [1, 0.24, 46]] },
  },
  // Ember Reef
  {
    drifts: [
      [0.8, null, 0.27],
      [0.24, 0.42, 0.22, 10],
    ],
    tint: "#a8527f",
    far: { low: 0.86, tone: 0.4, heaps: [[0.04, 0.3, 66], [0.5, 0.26, 42], [0.98, 0.3, 74]] },
    near: { low: 0.94, tone: 0.55, heaps: [[0.3, 0.28, 46], [0.72, 0.26, 40]] },
  },
  // The Long Deep, with nothing else on its horizon. The near bank reaches past both sides, as
  // land does, because it slides by with the boat
  {
    drifts: [
      [0.74, null, 0.28],
      [0.18, 0.42, 0.22, 11],
    ],
    far: { low: 0.9, tone: 0.42, heaps: [[0.08, 0.34, 58], [0.56, 0.3, 40], [1, 0.3, 66]] },
    near: {
      low: 0.98,
      tone: 0.62,
      heaps: [[0.32, 0.34, 38], [0.82, 0.34, 34], [-0.18, 0.3, 40], [1.28, 0.3, 44]],
    },
  },
  // Moonflower Bay
  {
    round: 1,
    drifts: [
      [0.16, 0.34, 0.12, 17],
      [0.36, 0.41, 0.09, 12],
      [0.84, null, 0.13],
      [0.56, 0.56, 0.1, 13],
      [0.2, 0.6, 0.12, 14],
    ],
    far: { low: 0.82, tone: 0.2, heaps: [[0.06, 0.32, 58], [0.56, 0.28, 48], [1, 0.3, 66]] },
  },
  // Sunken City
  {
    glow: "#b59aa6",
    drifts: [
      [0.14, 0.34, 0.22, 13],
      [0.3, 0.375, 0.16, 8],
      [0.86, null, 0.22],
      [0.66, 0.52, 0.16, 8],
      [0.5, 0.63, 0.24, 13],
      [0.86, 0.68, 0.18, 8],
    ],
  },
  // Aurora Sound, where the lights fill the rest of the sky
  {
    far: { low: 0.88, tone: 0.32, heaps: [[0.06, 0.28, 40], [0.5, 0.32, 50], [0.96, 0.28, 44]] },
    near: { low: 0.96, tone: 0.5, heaps: [[0.32, 0.26, 38], [0.7, 0.26, 36]] },
  },
];

const blend = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)),
  css = (color, a) => `rgba(${color.map(Math.round).join()},${a})`,
  // the color of the sky this far down it, as paintSky lays it on
  skyAt = (loc, y) => {
    const [top, middle, low] = WATERS[loc].sky.map(hex);
    return y < 0.62
      ? blend(top, middle, Math.max(0, y) / 0.62)
      : blend(middle, low, (Math.min(1, y) - 0.62) / 0.38);
  };

// Adds one cloud to the path: level beneath, swelling on top, and nothing at either end.
// sag: how far it hangs down in the middle, as a part of its height
function outline(c, x, y, long, high, { heads, round, sag, seed }) {
  const r = rng(seed * 7919 + 3);
  // the first few from a seed are too much like the seed before's
  for (let i = 0; i < 5; i++) r();
  const peak = 0.3 + r() * 0.4,
    // where each head is, how wide, and how tall
    swells = Array.from({ length: heads }, (_, i) => {
      const t = (i + 0.5 + (r() - 0.5) * 0.5) / heads,
        up = t < peak ? t / peak : (1 - t) / (1 - peak);
      return [t, (0.72 + r() * 0.35) / heads, (0.3 + 0.7 * up ** 0.8) * (0.78 + r() * 0.3)];
    }),
    top = (t) => {
      let head = 0,
        swell = 0;
      for (const [at, wide, tall] of swells) {
        const d = (t - at) / wide;
        if (Math.abs(d) < 1) head = Math.max(head, tall * Math.sqrt(1 - d * d));
        swell += tall * Math.exp(-d * d * 1.5) * 0.8;
      }
      return lerp(swell, head, round) * clamp(Math.min(t, 1 - t) / 0.16, 0, 1) ** 0.6;
    },
    n = Math.ceil(long / 1.2);
  c.moveTo(x - long, y);
  for (let i = 1; i < n; i++) c.lineTo(x + ((2 * i) / n - 1) * long, y - high * top(i / n));
  c.lineTo(x + long, y);
  const hang = y + high * sag * 1.5;
  c.bezierCurveTo(x + long * 0.5, hang, x - long * 0.5, hang, x - long, y);
}
// It melts into the sky above, and catches the glow of the horizon beneath. Returns what
// traces its outline
function drift(c, loc, x, y, long, high, SURF, a, seed) {
  const { glow, heads = 4, round = 0 } = CLOUDS[loc],
    down = y / SURF,
    here = skyAt(loc, down),
    light = hex(glow || WATERS[loc].sky[2]),
    // less of the glow reaches the high ones
    lit = (loc === 4 ? 0.6 : 0.42) * lerp(0.6, 1.05, down),
    trace = (c) => outline(c, x, y, long, high, { heads, round, sag: 0.1, seed }),
    g = c.createLinearGradient(0, y - high, 0, y + high * 0.15);
  g.addColorStop(0, css(blend(here, light, lit * 0.35), a * 0.75));
  g.addColorStop(1, css(blend(here, light, lit), a));
  c.fillStyle = g;
  c.beginPath();
  trace(c);
  c.fill();
  return trace;
}
// All of a bank is one shape, so that nothing shows where two heaps meet. Its foot is lost in haze.
// Returns what traces its outline
function bank(c, loc, W, SURF, { low, tone, heaps }, heads, seed) {
  const k = SURF / 350,
    high = Math.max(...heaps.map((h) => h[2])) * k,
    y = low * SURF + high * 0.22,
    body = blend(
      skyAt(loc, low - high / SURF),
      hex(CLOUDS[loc].tint || WATERS[loc].hill[0]),
      tone,
    ),
    foot = blend(body, skyAt(loc, low), 0.55),
    trace = (c) =>
      heaps.forEach(([x, long, tall], i) =>
        outline(c, x * W, y, long * W, tall * k * 1.18, {
          heads,
          round: 0.85,
          sag: 0,
          seed: seed + i,
        }),
      ),
    g = c.createLinearGradient(0, y - high, 0, y);
  g.addColorStop(0, css(body, 1));
  g.addColorStop(0.5, css(blend(body, foot, 0.5), 0.9));
  g.addColorStop(1, css(foot, 0));
  c.fillStyle = g;
  c.beginPath();
  trace(c);
  c.fill();
  return trace;
}
const nearBank = (c, loc, W, SURF) => bank(c, loc, W, SURF, CLOUDS[loc].near, 7, loc * 10 + 4);
// moon: where it is, and how big. Returns a test of whether a place in the sky is behind a cloud
function paintClouds(c, loc, W, SURF, moon) {
  const { drifts = [], mist = [], far, near } = CLOUDS[loc],
    k = SURF / 350,
    traces = [];
  if (far) traces.push(bank(c, loc, W, SURF, far, 6, loc * 10 + 1));
  // the Long Deep's goes with the shore
  if (near && loc !== 4) traces.push(nearBank(c, loc, W, SURF));
  [...drifts, ...mist].forEach(([x, y, long, high], i) => {
    // Sized by the moon, which does not shrink with the sky, so that it never shows beneath. The
    // big one over the Long Deep is sunk in its cloud, and the others sit on top.
    const foot = y === null,
      [down, tall] = loc === 4 ? [1.03, 0.36] : [1.48, 0.46];
    traces.push(
      drift(
        c,
        loc,
        x * W,
        foot ? moon.y + moon.r * down : y * SURF,
        long * W,
        foot ? moon.r * tall : high * k,
        SURF,
        i < drifts.length ? 1 : 0.8,
        loc * 10 + i + 1,
      ),
    );
  });
  // all of them in one path, on a canvas of its own that nothing else draws on or scales
  const all = document.createElement("canvas").getContext("2d");
  all.beginPath();
  for (const trace of traces) trace(all);
  return (x, y) => all.isPointInPath(x, y);
}

export { paintClouds, nearBank };

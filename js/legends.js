import { TAU } from "./util.js";
import { thread, wash } from "./finery.js";

/* ---------- The great fish ---------- */
// Five of the legends, each dressed for its story. drawFish calls these in place of its own parts,
// as it does the ones in finery.js. `over` comes last of all, on top of the eye.

const INK = "#1a1d38",
  GOLD = "#e9c46a",
  WHITE = { C: () => "#fff" },
  DARK = { C: () => INK };
const oval = (c, x, y, a, b = a, turn = 0) => {
  c.moveTo(x + Math.cos(turn) * a, y + Math.sin(turn) * a);
  c.ellipse(x, y, a, b, turn, 0, TAU);
};
const gillAt = (c, x, r, gulp) => {
  c.beginPath();
  c.arc(x - r, 0, r * (1 + 0.1 * gulp), -0.9, 0.9);
  thread(c, INK, 0.012, 0.35);
};
// A mouth from its corner to its lip, which opens when it breathes
const smile = (c, from, mid, to, gulp) => {
  c.beginPath();
  c.moveTo(...from);
  c.quadraticCurveTo(mid[0], mid[1] + gulp * 0.045, ...to);
  if (gulp > 0.02) wash(c, DARK, "", 0.7);
  thread(c, INK, 0.012, 0.6);
};

// A side fin with a trim, which shows on clothes of its own color
const paddle = (c, k, color, trim) => {
  const { h, w } = k;
  c.beginPath();
  c.moveTo(0.13, h * 0.12);
  c.quadraticCurveTo(0.02, h * 0.2 + w * 0.03, -0.03, h * 0.5 + w * 0.05);
  c.quadraticCurveTo(0.1, h * 0.55, 0.13, h * 0.12);
  c.closePath();
  wash(c, k, color, 1);
  if (k.flat) return;
  thread(c, trim, 0.008);
  c.beginPath();
  for (const u of [0.25, 0.5, 0.75]) {
    c.moveTo(0.12, h * 0.15);
    c.lineTo(0.005 + u * 0.05, h * (0.36 + u * 0.13) + w * 0.03);
  }
  thread(c, INK, 0.006, 0.25);
};

/* ----- outlines of their own ----- */
// Each is two lists of curves from the nose to the tail: over the back, and under the belly. `dy` is how
// far down to draw it.
const trace = (c, [over, under], dy = 0) => {
  const to = (...points) => c.bezierCurveTo(...points.flatMap(([x, y]) => [x, y + dy])),
    [nose] = over[0],
    end = under.at(-1)[3];
  c.moveTo(nose[0], nose[1] + dy);
  for (const [, a, b, next] of over) to(a, b, next);
  c.lineTo(end[0], end[1] + dy);
  for (const [start, a, b] of [...under].reverse()) to(b, a, start);
  c.closePath();
};
// Light along its back or shade under its belly: all of it but what the same shape covers, moved
const rimLight = (c, edges, color, alpha, dy) => {
  c.beginPath();
  c.rect(-1, -1, 2, 2);
  trace(c, edges, dy);
  const whole = c.globalAlpha;
  c.globalAlpha = whole * alpha;
  c.fillStyle = color;
  c.fill("evenodd");
  c.globalAlpha = whole;
};

/* ----- The Sunken Sun ----- */
// An ocean sunfish: round, with a tall fin above and below, and a frill where its tail would be. Those
// stand for the rays, and light falls across its side from one place.
const SUNFISH = [
    [
      [[0.5, 0.005], [0.5, -0.06], [0.45, -0.125], [0.37, -0.19]],
      [[0.37, -0.19], [0.27, -0.27], [0.13, -0.31], [0.01, -0.3]],
      [[0.01, -0.3], [-0.11, -0.29], [-0.22, -0.2], [-0.255, -0.13]],
    ],
    [
      [[0.5, 0.005], [0.505, 0.05], [0.46, 0.115], [0.38, 0.18]],
      [[0.38, 0.18], [0.28, 0.265], [0.13, 0.305], [0.01, 0.295]],
      [[0.01, 0.295], [-0.11, 0.285], [-0.22, 0.2], [-0.255, 0.13]],
    ],
  ],
  WINE = "#8c2f4a",
  SHINE = [0, 0.02]; // where the light on it comes from
// The one above at -1, or the one below at 1
function tallFin(c, k, m) {
  const tip = k.w * 0.022 * m;
  c.beginPath();
  c.moveTo(0.05, m * 0.26);
  c.bezierCurveTo(0.01, m * 0.39, -0.03, m * 0.5, -0.115 + tip, m * 0.565);
  c.bezierCurveTo(-0.165 + tip, m * 0.55, -0.135, m * 0.4, -0.165, m * 0.2);
  c.closePath();
  wash(c, k, "f", 1);
  if (k.flat) return;
  c.save();
  c.clip();
  c.beginPath();
  c.moveTo(0.01, m * 0.24);
  c.bezierCurveTo(-0.02, m * 0.37, -0.055, m * 0.45, -0.115 + tip, m * 0.53);
  c.bezierCurveTo(-0.13, m * 0.42, -0.105, m * 0.34, -0.12, m * 0.2);
  c.closePath();
  wash(c, k, "c", 1);
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    c.moveTo(0.03 - i * 0.036, m * (0.25 - i * 0.01));
    c.lineTo(-0.09 + tip - i * 0.012, m * (0.58 - i * 0.004));
  }
  thread(c, WINE, 0.006, 0.35);
  c.restore();
}
const sun = {
  eye: [0.355, -0.06, 0.042],
  edges: SUNFISH,
  body(c) {
    c.beginPath();
    trace(c, SUNFISH);
  },
  tail(c, k) {
    // A spot on the frill: -1 at the bottom to 1 at the top, and how far out
    const at = (u, far) => {
        const a = Math.PI + u * 0.86;
        return [0.23 + Math.cos(a) * far * 1.05, Math.sin(a) * far * 0.86];
      },
      n = 9;
    c.beginPath();
    c.moveTo(0.25, 0.19);
    c.lineTo(...at(-1, 0.3));
    for (let i = 0; i < n; i++) {
      const u = (2 * i) / n - 1,
        v = u + 2 / n,
        middle = u + 1 / n,
        far = 0.392 - Math.abs(middle) * 0.02 + Math.sin(k.t * 2 + i) * 0.004;
      c.bezierCurveTo(
        ...at(u * 0.8 + middle * 0.2, far),
        ...at(v * 0.8 + middle * 0.2, far),
        ...at(v, 0.352),
      );
    }
    c.lineTo(0.25, -0.19);
    c.closePath();
    wash(c, k, "f", 1);
    if (k.flat) return;
    c.save();
    c.clip();
    c.beginPath();
    for (let i = 0; i <= 24; i++) c.lineTo(...at(-1.1 + (2.2 * i) / 24, 0.345));
    c.lineTo(0.33, -0.3);
    c.lineTo(0.33, 0.3);
    c.closePath();
    wash(c, k, "c", 0.5);
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const u = (2 * i + 1) / n - 1;
      c.moveTo(...at(u, 0.28));
      c.lineTo(...at(u, 0.385));
    }
    thread(c, WINE, 0.007, 0.4);
    c.restore();
  },
  fins(c, k) {
    tallFin(c, k, -1);
    tallFin(c, k, 1);
  },
  coat(c, k) {
    const [x, y] = SHINE,
      spot = (far, a) => [x + Math.cos(a) * far * 1.1, y + Math.sin(a) * far];
    for (const [r, alpha] of [
      [0.33, 0.09],
      [0.25, 0.17],
      [0.17, 0.25],
      [0.095, 0.3],
    ]) {
      c.beginPath();
      oval(c, x, y, r * 1.12, r);
      wash(c, k, "b", alpha);
    }
    // beams, as they fall through moving water
    c.beginPath();
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU + 0.1 + Math.sin(k.t * 0.5 + i) * 0.012,
        wide = i % 2 ? 0.035 : 0.05;
      c.moveTo(...spot(0.03, a));
      c.lineTo(...spot(0.62, a - wide));
      c.lineTo(...spot(0.62, a + wide));
      c.closePath();
    }
    wash(c, k, "a", 0.27);
    // pale marks on its back, as real ones have
    c.beginPath();
    for (const mark of [
      [0.13, -0.235, 0.03, 0.012, 0.3],
      [0.22, -0.2, 0.018, 0.009, 0.5],
      [0.03, -0.25, 0.02, 0.01, 0],
      [-0.07, -0.225, 0.026, 0.011, -0.5],
      [-0.145, -0.165, 0.016, 0.008, -0.8],
      [-0.02, -0.185, 0.013, 0.007, -0.2],
      [0.08, -0.19, 0.012, 0.007, 0.2],
      [-0.185, -0.1, 0.014, 0.008, -1],
    ])
      oval(c, ...mark);
    wash(c, k, "a", 0.75);
    // a pale belly, with an edge like water
    c.beginPath();
    c.moveTo(0.63, 0.085);
    for (let i = 0; i < 11; i++) {
      const to = 0.53 - i * 0.09,
        low = to < 0.23 ? 0.15 : 0.13;
      c.quadraticCurveTo(to + 0.045, low + (i % 2 ? 0.019 : -0.009), to, low);
    }
    c.lineTo(-0.4, 0.6);
    c.lineTo(0.63, 0.6);
    c.closePath();
    wash(c, k, "a", 0.5);
    rimLight(c, SUNFISH, "#fff", 0.16, 0.014);
    rimLight(c, SUNFISH, WINE, 0.16, -0.016);
  },
  face(c, k) {
    // a gill no bigger than a slit
    c.beginPath();
    oval(c, 0.245, 0, 0.011, 0.024 + 0.006 * k.gulp, 0.1);
    wash(c, { C: () => WINE }, "", 0.6);
    // and a small round mouth that never quite shuts
    c.beginPath();
    oval(c, 0.482, 0.007, 0.016, 0.014 + 0.014 * k.gulp);
    wash(c, { C: () => WINE }, "", 0.85);
    // a warm cheek
    c.beginPath();
    oval(c, 0.38, 0.035, 0.032, 0.018);
    wash(c, k, "f", 0.35);
  },
  side(c, k) {
    c.beginPath();
    c.moveTo(0.22, 0.03);
    c.bezierCurveTo(0.2, -0.03, 0.12, -0.045, 0.085, 0);
    c.bezierCurveTo(0.07, 0.05, 0.14, 0.1, 0.22, 0.03);
    c.closePath();
    wash(c, k, "f", 1);
    if (k.flat) return;
    c.beginPath();
    for (const end of [
      [0.118, -0.013],
      [0.1, 0.005],
      [0.1, 0.027],
      [0.115, 0.046],
      [0.138, 0.055],
    ]) {
      c.moveTo(0.212, 0.027);
      c.lineTo(...end);
    }
    thread(c, k.o.a, 0.006, 0.55);
  },
  over(c, k) {
    if (k.flat) return;
    // Its eye is half shut. It has been a long day.
    const [x, y, r] = sun.eye;
    c.beginPath();
    c.arc(x, y, r * 1.08, Math.PI * 1.02, Math.PI * 1.98);
    c.quadraticCurveTo(x, y - r * 0.65, x - r * 1.08, y - r * 0.06);
    wash(c, k, "c", 1);
    c.beginPath();
    c.moveTo(x - r * 1.1, y - r * 0.02);
    c.quadraticCurveTo(x, y - r * 0.65, x + r * 1.1, y - r * 0.02);
    thread(c, WINE, 0.009, 0.8);
  },
};

/* ----- The Moon's Twin ----- */
// Its body is a circle.
const ORB = { x: 0.11, y: 0, r: 0.385 };
const orb = (c, dx = 0, dy = 0) => {
  c.moveTo(ORB.x + dx + ORB.r, ORB.y + dy);
  c.arc(ORB.x + dx, ORB.y + dy, ORB.r, 0, TAU);
};
// All of it but what another one covers, which leaves a crescent
const crescent = (c, k, color, alpha, dx, dy) => {
  c.beginPath();
  c.rect(-1, -1, 2, 2);
  orb(c, dx, dy);
  const whole = c.globalAlpha;
  c.globalAlpha = whole * alpha;
  c.fillStyle = color;
  c.fill("evenodd");
  c.globalAlpha = whole;
};
const orbBody = (c) => {
  c.beginPath();
  orb(c);
};
// Long thin clouds, from the middle of each: across, down, half as long, half as deep
const clouds = (c, k, list, alpha) => {
  c.beginPath();
  list.forEach(([x, y, a, b], i) => oval(c, x + Math.sin(k.t * 0.7 + i) * 0.008, y, a, b));
  wash(c, k, "f", alpha);
};
const star = (c, x, y, r) => {
  const n = r * 0.24;
  c.moveTo(x, y - r);
  for (const [dx, dy] of [
    [n, -n],
    [r, 0],
    [n, n],
    [0, r],
    [-n, n],
    [-r, 0],
    [-n, -n],
  ])
    c.lineTo(x + dx, y + dy);
  c.closePath();
};
const moon = {
  eye: [0.31, -0.11, 0.047],
  body: orbBody,
  tail(c, k) {
    // a new moon of its own, with the horns behind
    const horn = 1.05,
      hollow = Math.asin((0.19 * Math.sin(horn)) / 0.168),
      x = -0.13 - 0.19 * Math.cos(horn) + 0.168 * Math.cos(hollow);
    c.beginPath();
    c.arc(-0.13, 0, 0.19, -(Math.PI - horn), Math.PI - horn);
    c.arc(x, 0, 0.168, Math.PI - hollow, -(Math.PI - hollow), true);
    c.closePath();
    wash(c, k, "f", 1);
    if (k.flat) return;
    c.beginPath();
    c.arc(-0.13, 0, 0.165, -1.75, 1.75);
    thread(c, k.o.b, 0.012, 0.6);
  },
  fins(c, k) {
    // Clouds stream off its back and from under it.
    clouds(
      c,
      k,
      [
        [-0.02, -0.4, 0.16, 0.036],
        [-0.13, -0.355, 0.17, 0.04],
        [-0.22, -0.29, 0.15, 0.03],
        [0.06, -0.44, 0.08, 0.026],
        [-0.03, 0.385, 0.14, 0.032],
        [-0.15, 0.335, 0.15, 0.034],
      ],
      1,
    );
    if (k.flat) return;
    c.beginPath();
    for (const [x, y, long] of [
      [-0.27, -0.362, 0.17],
      [-0.34, -0.292, 0.12],
      [-0.27, 0.332, 0.14],
    ]) {
      c.moveTo(x, y);
      c.lineTo(x + long, y);
    }
    thread(c, k.o.b, 0.01, 0.6);
  },
  coat(c, k) {
    // Its far side is in shadow, in two steps.
    crescent(c, k, k.o.f, 0.5, 0.05, -0.035);
    crescent(c, k, k.o.f, 0.35, 0.115, -0.065);
    crescent(c, k, "#fff", 0.5, -0.02, 0.03);
    for (const [x, y, r] of [
      [-0.045, -0.17, 0.078],
      [0.13, -0.265, 0.043],
      [-0.165, -0.03, 0.05],
      [0.075, -0.075, 0.034],
      [0.03, 0.2, 0.062],
      [0.21, 0.225, 0.034],
      [-0.12, 0.135, 0.032],
      [0.32, 0.17, 0.02],
      [0.245, -0.2, 0.018],
    ]) {
      c.beginPath();
      oval(c, x, y, r);
      wash(c, k, "a", 0.9);
      // lit on the far lip, and dark under the near one
      c.beginPath();
      c.arc(x, y, r * 0.96, -0.5, 1.9);
      thread(c, "#fff", r * 0.16, 0.85);
      c.beginPath();
      c.arc(x, y, r * 0.86, 2.6, 5);
      thread(c, INK, r * 0.16, 0.16);
    }
  },
  face(c, k) {
    gillAt(c, 0.238, 0.16, k.gulp);
    smile(c, [0.475, 0.035], [0.43, 0.075], [0.39, 0.04], k.gulp);
    c.beginPath();
    oval(c, 0.335, 0.006, 0.034, 0.02);
    wash(c, k, "f", 0.6);
  },
  side(c, k) {
    clouds(
      c,
      k,
      [
        [0.06, 0.09, 0.1, 0.026],
        [0.01, 0.125, 0.1, 0.026],
        [-0.05, 0.158, 0.075, 0.018],
      ],
      1,
    );
    if (k.flat) return;
    c.beginPath();
    c.moveTo(-0.05, 0.122);
    c.lineTo(0.05, 0.122);
    thread(c, k.o.b, 0.01, 0.7);
  },
  over(c, k) {
    if (k.flat) return;
    // A few stars came down with it.
    c.beginPath();
    for (const [i, x, y, r] of [
      [0, -0.3, -0.42, 0.03],
      [1, -0.41, -0.23, 0.02],
      [2, -0.33, 0.44, 0.022],
      [3, 0.29, -0.455, 0.02],
    ])
      star(c, x, y, r * (0.85 + 0.2 * Math.sin(k.t * 1.7 + i * 2)));
    wash(c, k, "a", 1);
  },
};

/* ----- The Harbour Master ----- */
const master = {
  coat(c, k) {
    const { h } = k;
    // a heavy coat, open at the collar
    c.beginPath();
    c.moveTo(0.17, -0.4);
    c.quadraticCurveTo(0.27, 0, 0.12, 0.4);
    c.lineTo(-0.6, 0.4);
    c.lineTo(-0.6, -0.4);
    c.closePath();
    wash(c, k, "f", 0.72);
    c.beginPath();
    c.moveTo(0.17, -0.4);
    c.quadraticCurveTo(0.27, 0, 0.12, 0.4);
    thread(c, k.o.a, 0.014);
    // where it buttons up, and rings round the cuff to show his rank
    c.beginPath();
    c.moveTo(0.19, h * 0.42);
    c.quadraticCurveTo(-0.05, h * 0.62, -0.215, h * 0.3);
    thread(c, INK, 0.009, 0.4);
    c.beginPath();
    for (const x of [-0.218, -0.248, -0.278]) {
      c.moveTo(x, -0.2);
      c.quadraticCurveTo(x + 0.018, 0, x, 0.2);
    }
    thread(c, k.o.a, 0.012);
    c.beginPath();
    for (let i = 0; i < 4; i++)
      for (const [dy, lift] of [
        [-0.034, 0],
        [0.034, 0.004],
      ])
        oval(c, 0.125 - i * 0.082, h * (0.5 - (i - 1) ** 2 * 0.018) + dy - lift, 0.0125);
    wash(c, k, "a", 1);
  },
  side: (c, k) => paddle(c, k, "f", k.o.a),
  top(c, k) {
    // his cap
    c.save();
    c.translate(0.25, -k.h * 0.79);
    c.rotate(0.3);
    c.beginPath();
    c.moveTo(-0.098, -0.02);
    c.bezierCurveTo(-0.165, -0.06, -0.13, -0.118, -0.03, -0.12);
    c.bezierCurveTo(0.05, -0.128, 0.125, -0.118, 0.118, -0.07);
    c.quadraticCurveTo(0.112, -0.035, 0.085, -0.016);
    c.closePath();
    c.fillStyle = k.flat ? k.C("f") : "#f4f1fa";
    c.fill();
    if (!k.flat) {
      thread(c, INK, 0.006, 0.25);
      c.beginPath();
      c.moveTo(-0.125, -0.058);
      c.quadraticCurveTo(0, -0.038, 0.116, -0.062);
      thread(c, INK, 0.008, 0.16);
    }
    c.fillStyle = k.flat ? k.C("f") : INK;
    c.beginPath();
    c.moveTo(-0.1, -0.026);
    c.quadraticCurveTo(0, -0.012, 0.088, -0.024);
    c.lineTo(0.088, 0.02);
    c.quadraticCurveTo(0, 0.03, -0.1, 0.022);
    c.fill();
    c.beginPath();
    c.moveTo(0.03, 0.006);
    c.quadraticCurveTo(0.13, -0.008, 0.185, 0.034);
    c.quadraticCurveTo(0.12, 0.034, 0.03, 0.03);
    c.fill();
    if (!k.flat) {
      c.beginPath();
      c.moveTo(-0.098, 0.01);
      c.quadraticCurveTo(0, 0.02, 0.09, 0.008);
      thread(c, k.o.a, 0.009);
      // an anchor
      c.beginPath();
      c.moveTo(0.04, -0.064);
      c.lineTo(0.04, -0.018);
      c.moveTo(0.024, -0.054);
      c.lineTo(0.056, -0.054);
      c.moveTo(0.018, -0.034);
      c.quadraticCurveTo(0.04, 0.002, 0.062, -0.034);
      thread(c, INK, 0.018, 0.9);
      thread(c, k.o.a, 0.01);
      c.beginPath();
      oval(c, 0.04, -0.073, 0.009);
      thread(c, k.o.a, 0.007);
    }
    c.restore();
  },
  over(c, k) {
    if (k.flat) return;
    c.beginPath();
    c.moveTo(0.262, -0.098);
    c.quadraticCurveTo(0.31, -0.128, 0.358, -0.092);
    thread(c, "#f4f1fa", 0.022);
  },
};

/* ----- Grandmother Pike ----- */
// Old, but not dressed up: a round mark about her eye, and looped edges to her fins.
// Her outline, as curves from the tip of her lower jaw to her tail: over her back, and under her
// belly. She has the flat bill of a pike, which the body most fish share cannot have.
const PIKE = [
  [
    [[0.53, 0.017], [0.524, 0.004], [0.513, 0], [0.505, -0.004]],
    [[0.505, -0.004], [0.508, -0.02], [0.492, -0.028], [0.465, -0.032]],
    [[0.465, -0.032], [0.415, -0.039], [0.365, -0.058], [0.318, -0.076]],
    [[0.318, -0.076], [0.25, -0.102], [0.15, -0.125], [0.02, -0.125]],
    [[0.02, -0.125], [-0.13, -0.125], [-0.22, -0.07], [-0.33, -0.04]],
  ],
  [
    [[0.53, 0.017], [0.532, 0.046], [0.46, 0.051], [0.4, 0.063]],
    [[0.4, 0.063], [0.3, 0.084], [0.19, 0.1275], [0.03, 0.1275]],
    [[0.03, 0.1275], [-0.12, 0.1275], [-0.22, 0.062], [-0.33, 0.04]],
  ],
];
// The fin on her back at -1, or the one below at 1. Its far edge is `n` loops, from its tip to its
// heel, with a pale line inside them and a dot in each.
function loopedFin(c, k, side, { root, tip, bow, heel, end, n }) {
  const between = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u),
    far = (u) => between(between(tip, bow, u), between(bow, heel, u), u),
    // part of the way from her body to the far edge
    at = (u, out) => between(between(root, end, u), far(u), out),
    path = () => {
      c.beginPath();
      c.moveTo(...root);
      c.quadraticCurveTo(
        (root[0] + tip[0]) / 2 + 0.03,
        (root[1] + tip[1]) / 2 + side * 0.03,
        ...tip,
      );
      for (let i = 0; i < n; i++) {
        const [ax, ay] = far(i / n),
          [bx, by] = far((i + 1) / n);
        c.quadraticCurveTo(
          (ax + bx) / 2 + side * (by - ay) * 0.75,
          (ay + by) / 2 - side * (bx - ax) * 0.75,
          bx,
          by,
        );
      }
      c.quadraticCurveTo((heel[0] + end[0]) / 2 + 0.01, (heel[1] + end[1]) / 2, ...end);
      c.closePath();
    };
  path();
  wash(c, k, "f", 1);
  if (k.flat) return;
  c.save();
  c.clip();
  c.beginPath();
  for (let i = 0; i < 9; i++) {
    c.moveTo(...at(i / 8, 0));
    c.lineTo(...at(i / 8, 1.1));
  }
  thread(c, INK, 0.0055, 0.2);
  c.beginPath();
  for (let i = 0; i < 17; i++) c.lineTo(...at(i / 16, 0.8));
  thread(c, k.o.a, 0.006, 0.85);
  c.beginPath();
  for (let i = 0; i < n; i++) oval(c, ...at((i + 0.5) / n, 0.93), 0.007);
  wash(c, k, "a", 0.95);
  c.restore();
}
const grandmother = {
  eye: [0.296, -0.04, 0.027],
  edges: PIKE,
  body(c) {
    c.beginPath();
    trace(c, PIKE);
  },
  tail(c, k) {
    // where the loops meet, from the top to the middle
    const ends = [
        [-0.226, 0.135],
        [-0.205, 0.094],
        [-0.178, 0.056],
        [-0.16, 0.019],
      ],
      loops = [...ends.map(([x, y]) => [x, -y]), ...ends.reverse()];
    c.beginPath();
    c.moveTo(0.04, -0.034);
    c.bezierCurveTo(-0.05, -0.045, -0.11, -0.13, -0.19, -0.168);
    c.quadraticCurveTo(-0.232, -0.175, ...loops[0]);
    for (let i = 1; i < loops.length; i++) {
      const [ax, ay] = loops[i - 1],
        [bx, by] = loops[i];
      c.quadraticCurveTo((ax + bx) / 2 - 0.03, (ay + by) / 2, bx, by);
    }
    c.quadraticCurveTo(-0.232, 0.175, -0.19, 0.168);
    c.bezierCurveTo(-0.11, 0.13, -0.05, 0.045, 0.04, 0.034);
    c.closePath();
    wash(c, k, "f", 1);
    if (k.flat) return;
    c.save();
    c.clip();
    c.beginPath();
    for (let i = -4; i <= 4; i++) {
      c.moveTo(0.02, i * 0.006);
      c.quadraticCurveTo(-0.08, i * 0.016, -0.26, i * 0.042);
    }
    thread(c, INK, 0.0055, 0.2);
    c.beginPath();
    c.moveTo(-0.225, -0.17);
    c.quadraticCurveTo(-0.087, 0, -0.225, 0.17);
    thread(c, k.o.a, 0.006, 0.85);
    c.beginPath();
    for (let i = 1; i < loops.length; i++)
      oval(c, (loops[i - 1][0] + loops[i][0]) / 2 + 0.002, (loops[i - 1][1] + loops[i][1]) / 2, 0.007);
    wash(c, k, "a", 0.95);
    c.restore();
  },
  fins(c, k) {
    const stir = k.w * 0.008;
    loopedFin(c, k, -1, {
      root: [-0.02, -0.09],
      tip: [-0.085, -0.205 + stir],
      bow: [-0.2, -0.235],
      heel: [-0.255, -0.125 + stir],
      end: [-0.24, -0.03],
      n: 6,
    });
    loopedFin(c, k, 1, {
      root: [-0.07, 0.085],
      tip: [-0.13, 0.185 - stir],
      bow: [-0.22, 0.205],
      heel: [-0.265, 0.115 - stir],
      end: [-0.24, 0.03],
      n: 5,
    });
  },
  coat(c, k) {
    c.beginPath();
    c.moveTo(0.6, 0.012);
    c.lineTo(0.42, 0.018);
    c.bezierCurveTo(0.25, 0.05, 0, 0.065, -0.36, 0.012);
    c.lineTo(-0.36, 0.5);
    c.lineTo(0.6, 0.5);
    c.closePath();
    wash(c, k, "b", 1);
    // the shadows of reeds down her side, which is how a pike hides
    c.beginPath();
    for (let i = 0; i < 12; i++) {
      const x = 0.2 - i * 0.045,
        tip = x - 0.035 - (i % 3) * 0.008,
        low = 0.03 + ((i * 7) % 5) * 0.012 - Math.abs(i - 4) * 0.004,
        middle = (low - 0.16) / 2 + 0.01;
      c.moveTo(x - 0.0115, -0.16);
      c.quadraticCurveTo((x + tip) / 2 - 0.01, middle, tip, low);
      c.quadraticCurveTo((x + tip) / 2 + 0.013, middle, x + 0.0115, -0.16);
    }
    wash(c, { C: () => "#1b4526" }, "", 0.34);
    c.beginPath();
    for (let i = 0; i < 11; i++)
      oval(c, 0.172 - i * 0.045, -0.035 + ((i * 5) % 3) * 0.014, 0.011, 0.005, 0.3);
    wash(c, k, "a", 0.9);
    rimLight(c, PIKE, "#fff", 0.15, 0.013);
    rimLight(c, PIKE, INK, 0.11, -0.014);
  },
  face(c, k) {
    const { gulp } = k,
      [x, y, r] = grandmother.eye;
    gillAt(c, 0.23, 0.085, gulp);
    // a long mouth, turned up at its corner
    c.beginPath();
    c.moveTo(0.516, 0.008);
    c.bezierCurveTo(0.46, 0.012 + gulp * 0.04, 0.395, 0.034 + gulp * 0.03, 0.347, 0.011);
    if (gulp > 0.02) wash(c, DARK, "", 0.7);
    thread(c, INK, 0.011, 0.6);
    c.beginPath();
    oval(c, 0.462, -0.018, 0.006, 0.0035, 0.1);
    wash(c, DARK, "", 0.5);
    // The round mark is clear like glass inside, and two more lead back to those on her side.
    c.beginPath();
    c.arc(x, y, r * 1.62, 0, TAU);
    wash(c, WHITE, "", 0.2);
    thread(c, GOLD, 0.0088);
    c.beginPath();
    oval(c, 0.236, -0.046, 0.0085, 0.0042, 0.1);
    oval(c, 0.208, -0.041, 0.0085, 0.0042, 0.2);
    wash(c, { C: () => GOLD }, "", 1);
  },
  side(c, k) {
    c.beginPath();
    c.moveTo(0.135, 0.022);
    c.bezierCurveTo(0.06, 0.022, -0.01, 0.04, -0.018, 0.075);
    c.bezierCurveTo(-0.018, 0.11, 0.05, 0.105, 0.08, 0.085);
    c.quadraticCurveTo(0.12, 0.06, 0.135, 0.022);
    c.closePath();
    wash(c, k, "f", 1);
    if (k.flat) return;
    c.beginPath();
    for (const end of [
      [0, 0.058],
      [-0.004, 0.078],
      [0.02, 0.092],
      [0.055, 0.092],
    ]) {
      c.moveTo(0.122, 0.034);
      c.lineTo(...end);
    }
    thread(c, INK, 0.0055, 0.22);
    c.beginPath();
    c.moveTo(0.022, 0.04);
    c.quadraticCurveTo(0, 0.07, 0.04, 0.097);
    thread(c, k.o.a, 0.006, 0.8);
  },
  over(c, k) {
    if (k.flat) return;
    // Her lids are a little heavy.
    const [x, y, r] = grandmother.eye;
    c.beginPath();
    c.arc(x, y, r * 1.06, Math.PI * 1.08, Math.PI * 1.95);
    c.quadraticCurveTo(x, y - r * 0.95, x - r * 1.02, y - r * 0.26);
    c.closePath();
    wash(c, k, "c", 1);
    c.beginPath();
    c.moveTo(x - r * 1.06, y - r * 0.18);
    c.quadraticCurveTo(x, y - r, x + r * 1.04, y - r * 0.2);
    thread(c, INK, 0.0075, 0.5);
    // light on the glass
    c.beginPath();
    c.arc(x, y, r * 1.34, 3.5, 4.35);
    thread(c, "#fff", 0.006, 0.75);
  },
};

/* ----- The Ferryman ----- */
// A light in a small round glass
const lamp = (c, k, x, y, r) => {
  if (!k.flat) {
    const g = c.createRadialGradient(x, y, 0, x, y, r * 3.6);
    g.addColorStop(0, k.o.a + "c0");
    g.addColorStop(0.4, k.o.a + "50");
    g.addColorStop(1, k.o.a + "00");
    c.fillStyle = g;
    c.fillRect(x - r * 3.6, y - r * 3.6, r * 7.2, r * 7.2);
  }
  c.beginPath();
  oval(c, x, y, r);
  c.fillStyle = k.C("a");
  c.fill();
  if (k.flat) return;
  thread(c, k.o.f, r * 0.34);
  c.beginPath();
  oval(c, x, y, r * 0.42);
  c.fillStyle = "#fffdf0";
  c.fill();
};
// Seen from above, a ray and a ferry at once. `high` and `low` are how far out each wing reaches.
function drawFerry(c, k, high, low) {
  const { o, t, w } = k,
    wingOf = (m, tip) => {
      // from the bow, round one wing, to the stern
      c.bezierCurveTo(0.405, m * 0.055, 0.37, m * 0.1, 0.3, m * 0.12);
      c.bezierCurveTo(0.2, m * 0.15, 0.12, m * tip * 0.78, -0.09, m * tip);
      c.bezierCurveTo(-0.045, m * tip * 0.72, -0.11, m * 0.17, -0.2, m * 0.125);
      c.quadraticCurveTo(-0.27, m * 0.09, -0.285, m * 0.028);
    },
    hull = () => {
      c.beginPath();
      c.moveTo(0.4, 0);
      wingOf(-1, high);
      c.lineTo(-0.285, 0.028);
      // the other wing, drawn back to the bow
      c.quadraticCurveTo(-0.27, 0.09, -0.2, 0.125);
      c.bezierCurveTo(-0.11, 0.17, -0.045, low * 0.72, -0.09, low);
      c.bezierCurveTo(0.12, low * 0.78, 0.2, 0.15, 0.3, 0.12);
      c.bezierCurveTo(0.37, 0.1, 0.405, 0.055, 0.4, 0);
      c.closePath();
    };
  // a line out behind, with a lantern on the end for whoever comes last
  const end = [-0.475, w * 0.1];
  c.beginPath();
  c.moveTo(-0.24, 0);
  c.quadraticCurveTo(-0.38, 0.03 + w * 0.05, ...end);
  thread(c, k.C("f"), 0.018);
  // two arms at the bow, and the lamps they carry
  c.beginPath();
  for (const m of [-1, 1]) {
    c.moveTo(0.315, m * 0.085);
    c.quadraticCurveTo(0.4, m * 0.125, 0.455, m * (0.085 + w * 0.006));
  }
  thread(c, k.C("f"), 0.04);
  c.fillStyle = k.C("c");
  hull();
  c.fill();
  if (!k.flat) {
    const whole = c.globalAlpha;
    c.save();
    c.clip();
    // the wash from its bow, spreading down both wings
    c.beginPath();
    for (let i = 0; i < 5; i++)
      for (const [m, tip] of [
        [-1, high],
        [1, low],
      ]) {
        const x = 0.2 - i * 0.075;
        c.moveTo(x, m * 0.1);
        c.quadraticCurveTo(x - 0.05, m * tip * 0.62, x - 0.19, m * tip * 1.02);
      }
    thread(c, "#a9c1ff", 0.008, 0.3);
    // a rail round the edge
    hull();
    thread(c, "#a9c1ff", 0.026, 0.32);
    // the decks, one on top of the other
    for (const [x, long, wide, alpha] of [
      [-0.215, 0.44, 0.092, 0.1],
      [-0.15, 0.3, 0.05, 0.12],
    ]) {
      c.beginPath();
      c.roundRect(x, -wide, long, wide * 2, wide * 0.7);
      wash(c, WHITE, "", alpha);
    }
    c.restore();
    // lit windows, down both sides of each deck and out along the wings
    const pane = (x, y, a, b, n) => {
      c.globalAlpha = whole * (0.84 + 0.16 * Math.sin(t * 1.6 + n));
      c.beginPath();
      c.roundRect(x - a / 2, y - b / 2, a, b, 0.005);
      c.fill();
    };
    c.fillStyle = o.a;
    for (const m of [-1, 1]) {
      for (let i = 0; i < 8; i++) pane(0.165 - i * 0.047, m * 0.072, 0.026, 0.024, i + m);
      for (let i = 0; i < 4; i++) pane(0.095 - i * 0.05, m * 0.033, 0.026, 0.017, i * 2 + m);
      for (let i = 0; i < 4; i++)
        pane(0.09 - i * 0.052, m * (0.122 + i * 0.026), 0.021, 0.021, i * 3 + m);
    }
    c.globalAlpha = whole;
    // the funnel, seen from above
    c.beginPath();
    oval(c, -0.115, 0, 0.03);
    c.fillStyle = o.f;
    c.fill();
    thread(c, o.a, 0.009);
    c.beginPath();
    oval(c, -0.115, 0, 0.012);
    wash(c, DARK, "", 0.8);
    // a mouth at the bow
    c.beginPath();
    c.moveTo(0.372, -0.032);
    c.quadraticCurveTo(0.392 + k.gulp * 0.01, 0, 0.372, 0.032);
    thread(c, "#a9c1ff", 0.01, 0.6);
  }
  for (const m of [-1, 1]) lamp(c, k, 0.465, m * (0.08 + w * 0.006), 0.024);
  lamp(c, k, ...end, 0.024);
  k.eye(0.29, -0.076, 0.029);
  k.eye(0.29, 0.076, 0.029);
}

const LEGENDS = { sun, moon, master, grandmother };
export { LEGENDS, ORB, drawFerry, trace, rimLight };

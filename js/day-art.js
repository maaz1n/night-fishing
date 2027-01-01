import { trace, rimLight } from "./legends.js";
import { thread, wash } from "./finery.js";
import { TAU } from "./util.js";

/* ---------- The two fish of the day ---------- */
// drawFish calls these in place of its own parts, as it does for those in finery.js. Each has the sun in the
// fin on its back. How they are caught is in daylight.js.
const INK = "#1a1d38",
  WINE = "#8c2f4a";
const paint = (c, color, alpha = 1) => wash(c, { C: () => color }, "", alpha);
const oval = (c, x, y, a, b = a) => {
  c.moveTo(x + a, y);
  c.ellipse(x, y, a, b, 0, 0, TAU);
};
const between = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
// The rays that hold a fin up, fanned from one line to another
const rays = (c, [a, b], [d, e], n, color, alpha) => {
  c.beginPath();
  for (let i = 0; i < n; i++) {
    c.moveTo(...between(a, b, i / (n - 1)));
    c.lineTo(...between(d, e, i / (n - 1)));
  }
  thread(c, color, 0.006, alpha);
};
// A fin, and what is on it, which is kept inside it
const finOf = (c, k, path, inside) => {
  c.beginPath();
  path();
  c.closePath();
  wash(c, k, "f", 1);
  if (k.flat || !inside) return;
  c.save();
  c.clip();
  inside();
  c.restore();
};
const gill = (c, x, y, r, gulp, alpha) => {
  c.beginPath();
  c.arc(x - r, y, r * (1 + 0.08 * gulp), -0.85, 0.85);
  thread(c, INK, 0.012, alpha);
};
// A mouth from its lip to its corner, which opens when it breathes
const smile = (c, lip, mid, corner, gulp) => {
  c.beginPath();
  c.moveTo(...lip);
  c.quadraticCurveTo(mid[0], mid[1] + gulp * 0.045, ...corner);
  if (gulp > 0.02) paint(c, INK, 0.7);
  thread(c, INK, 0.011, 0.6);
};
const paddle = (c, k, x, y, line) =>
  finOf(
    c,
    k,
    () => {
      c.moveTo(x, y);
      c.bezierCurveTo(x - 0.08, y - 0.005, x - 0.14, y + 0.03, x - 0.175, y + 0.095);
      c.bezierCurveTo(x - 0.11, y + 0.11, x - 0.025, y + 0.085, x, y);
    },
    () => rays(c, [[x, y], [x, y]], [[x - 0.19, y + 0.055], [x - 0.08, y + 0.125]], 6, line, 0.3),
  );
// Everything below a line from its face to its tail
const belly = (c, k, [nose, a, b, tail], alpha) => {
  c.beginPath();
  c.moveTo(0.6, nose);
  c.bezierCurveTo(0.3, a, 0, b, -0.4, tail);
  c.lineTo(-0.4, 0.5);
  c.lineTo(0.6, 0.5);
  c.closePath();
  wash(c, k, "a", alpha);
};

/* ----- Daybreak Bream ----- */
// The sun is only just up over its back, and there are hills in the mist along its side.
const BREAM = [
  [
    [[0.5, 0.045], [0.49, -0.02], [0.43, -0.085], [0.33, -0.125]],
    [[0.33, -0.125], [0.21, -0.175], [0.07, -0.185], [-0.05, -0.155]],
    [[-0.05, -0.155], [-0.18, -0.12], [-0.24, -0.02], [-0.34, -0.005]],
  ],
  [
    [[0.5, 0.045], [0.5, 0.095], [0.43, 0.165], [0.33, 0.205]],
    [[0.33, 0.205], [0.2, 0.255], [0.05, 0.26], [-0.06, 0.225]],
    [[-0.06, 0.225], [-0.18, 0.185], [-0.25, 0.085], [-0.34, 0.075]],
  ],
];
const SUN = { x: 0.035, y: -0.065, r: 0.3, n: 13 }; // and how many rays it has
// A way out from the middle of it, from its first ray at 0 to its last at 1
const sunAt = (u, far) => {
  const a = Math.PI * (1.1 + 0.8 * u);
  return [SUN.x + Math.cos(a) * SUN.r * far, SUN.y + Math.sin(a) * SUN.r * far];
};
const daybreak = {
  eye: [0.335, -0.01, 0.043],
  edges: BREAM,
  body(c) {
    c.beginPath();
    trace(c, BREAM);
  },
  tail(c, k) {
    c.translate(0, 0.035);
    finOf(
      c,
      k,
      () => {
        c.moveTo(0.04, -0.04);
        c.bezierCurveTo(-0.05, -0.05, -0.1, -0.15, -0.21, -0.18);
        c.bezierCurveTo(-0.215, -0.1, -0.165, -0.04, -0.165, 0);
        c.bezierCurveTo(-0.165, 0.04, -0.215, 0.1, -0.21, 0.18);
        c.bezierCurveTo(-0.1, 0.15, -0.05, 0.05, 0.04, 0.04);
      },
      () => {
        c.beginPath();
        oval(c, 0.04, 0, 0.2, 0.15);
        wash(c, k, "b", 0.55);
        rays(c, [[0.02, -0.03], [0.02, 0.03]], [[-0.24, -0.2], [-0.24, 0.2]], 11, WINE, 0.25);
      },
    );
  },
  fins(c, k) {
    const { x, y, r, n } = SUN,
      stir = k.w * 0.008;
    finOf(
      c,
      k,
      () => {
        // a point at the end of each ray
        c.moveTo(...sunAt(0, 0.9));
        for (let i = 0; i < n; i++) {
          const tip = 1.03 + Math.sin(k.t * 1.8 + i * 1.1) * 0.015;
          c.quadraticCurveTo(...sunAt((i + 0.37) / n, 0.9), ...sunAt((i + 0.5) / n - 0.008, tip));
          c.quadraticCurveTo(...sunAt((i + 0.63) / n, 0.9), ...sunAt((i + 1) / n, 0.9));
        }
        c.lineTo(x + r * 0.7, y + 0.02);
        c.lineTo(x - r * 0.7, y + 0.02);
      },
      () => {
        for (const [far, color, alpha] of [
          [0.94, "b", 0.28],
          [0.78, "b", 0.45],
          [0.6, "b", 0.85],
          [0.56, "a", 0.75],
          [0.41, "a", 1],
        ]) {
          c.beginPath();
          oval(c, x, y, r * far);
          wash(c, k, color, alpha);
        }
        c.beginPath();
        for (let i = 0; i < n; i++) {
          c.moveTo(...sunAt((i + 0.5) / n, 0.57));
          c.lineTo(...sunAt((i + 0.5) / n - 0.012, 1.1));
        }
        thread(c, WINE, 0.0065, 0.28);
      },
    );
    const lines = () => rays(c, [[0.24, 0.16], [-0.2, 0.1]], [[0.12, 0.36], [-0.25, 0.34]], 17, WINE, 0.25);
    finOf(
      c,
      k,
      () => {
        c.moveTo(0, 0.22);
        c.bezierCurveTo(-0.05, 0.3, -0.12, 0.315, -0.185, 0.3 - stir);
        c.quadraticCurveTo(-0.175, 0.22, -0.215, 0.12);
      },
      lines,
    );
    finOf(
      c,
      k,
      () => {
        c.moveTo(0.24, 0.215);
        c.quadraticCurveTo(0.2, 0.31, 0.09, 0.335 - stir);
        c.quadraticCurveTo(0.1, 0.27, 0.12, 0.22);
      },
      lines,
    );
  },
  coat(c, k) {
    belly(c, k, [0.06, 0.13, 0.14, 0.04], 0.5);
    // one hill behind the other, and no two fish with the same view
    for (const [y, high, from] of [
      [-0.065, 0.022, 0],
      [-0.015, 0.018, 2],
      [0.03, 0.014, 4],
    ]) {
      const along = from + k.off(1.6),
        tall = high * k.vary(1, 0.7, 1.35);
      c.beginPath();
      c.moveTo(-0.5, 0.6);
      for (let x = -0.5; x < 0.61; x += 0.022)
        c.lineTo(x, y + (Math.sin(x * 17 + along) + Math.sin(x * 31 + along * 2) * 0.4) * tall);
      c.lineTo(0.6, 0.6);
      c.closePath();
      wash(c, k, "a", 0.13);
    }
    c.beginPath();
    for (const [x, y] of [
      [0.13, 0.055],
      [0.1, 0],
      [0.07, 0.085],
      [0.04, 0.03],
      [-0.02, 0.065],
      [-0.03, 0.005],
      [-0.09, 0.035],
      [-0.1, 0.085],
      [-0.15, 0.01],
      [-0.2, 0.035],
    ]) {
      c.moveTo(x, y);
      c.arc(x - 0.016, y, 0.016, 0, Math.PI);
    }
    thread(c, "#fff", 0.006, 0.6);
    // the first light, along its back under the sun
    c.save();
    c.beginPath();
    c.rect(-0.21, -0.3, 0.49, 0.5);
    c.clip();
    rimLight(c, BREAM, k.o.b, 1, 0.016);
    c.restore();
    rimLight(c, BREAM, "#fff", 0.3, 0.008);
    rimLight(c, BREAM, INK, 0.09, -0.015);
  },
  face(c, k) {
    gill(c, 0.262, 0.03, 0.14, k.gulp, 0.3);
    smile(c, [0.487, 0.062], [0.45, 0.087], [0.415, 0.068], k.gulp);
    // a warm cheek
    c.beginPath();
    oval(c, 0.375, 0.06, 0.03, 0.017);
    wash(c, k, "f", 0.5);
  },
  side: (c, k) => paddle(c, k, 0.205, 0.08, WINE),
};

/* ----- Midnight Sunfin ----- */
// A grayling. Real ones have rows of spots on that fin. Here they are one sun, hour by hour, which dips and
// never sets.
const GRAYLING = [
  [
    [[0.5, 0.03], [0.48, -0.01], [0.41, -0.045], [0.32, -0.068]],
    [[0.32, -0.068], [0.2, -0.1], [0.06, -0.102], [-0.06, -0.08]],
    [[-0.06, -0.08], [-0.17, -0.06], [-0.25, -0.012], [-0.34, 0]],
  ],
  [
    [[0.5, 0.03], [0.49, 0.06], [0.42, 0.098], [0.33, 0.12]],
    [[0.33, 0.12], [0.2, 0.155], [0.05, 0.158], [-0.06, 0.135]],
    [[-0.06, 0.135], [-0.18, 0.11], [-0.25, 0.062], [-0.34, 0.056]],
  ],
];
// The edge of its fin, from the front to the back
const CREST = [
  [0.08, -0.325],
  [0.01, -0.343],
  [-0.065, -0.348],
  [-0.14, -0.338],
  [-0.21, -0.312],
  [-0.265, -0.268],
];
// All of the fin below a line that is this high at its ends
const sky = (c, k, y, alpha) => {
  c.beginPath();
  c.moveTo(0.4, 0.1);
  c.lineTo(0.4, y);
  c.bezierCurveTo(0.2, y - 0.08, -0.1, y - 0.09, -0.4, y);
  c.lineTo(-0.4, 0.1);
  c.closePath();
  wash(c, k, "b", alpha);
};
const midnight = {
  eye: [0.36, -0.005, 0.033],
  edges: GRAYLING,
  body(c) {
    c.beginPath();
    trace(c, GRAYLING);
  },
  tail(c, k) {
    c.translate(0, 0.028);
    finOf(
      c,
      k,
      () => {
        c.moveTo(0.04, -0.026);
        c.bezierCurveTo(-0.06, -0.035, -0.12, -0.12, -0.23, -0.16);
        c.quadraticCurveTo(-0.17, -0.05, -0.13, 0);
        c.quadraticCurveTo(-0.17, 0.05, -0.23, 0.16);
        c.bezierCurveTo(-0.12, 0.12, -0.06, 0.035, 0.04, 0.026);
      },
      () => {
        c.beginPath();
        oval(c, 0.02, 0, 0.17, 0.12);
        wash(c, k, "c", 0.6);
        rays(c, [[0.02, -0.02], [0.02, 0.02]], [[-0.25, -0.18], [-0.25, 0.18]], 10, INK, 0.25);
      },
    );
  },
  fins(c, k) {
    const stir = k.w * 0.012;
    finOf(
      c,
      k,
      () => {
        c.moveTo(0.245, -0.07);
        c.bezierCurveTo(0.22, -0.2, 0.17, -0.3, CREST[0][0], CREST[0][1] + stir * 0.4);
        for (let i = 1; i < CREST.length; i++) {
          const [ax, ay] = CREST[i - 1],
            [bx, by] = CREST[i];
          c.quadraticCurveTo(
            (ax + bx) / 2 - 0.004,
            (ay + by) / 2 - 0.03 + stir * 0.6,
            bx,
            by + stir * (0.4 + i * 0.15),
          );
        }
        c.bezierCurveTo(-0.235, -0.18, -0.19, -0.12, -0.19, -0.03);
      },
      () => {
        // a sky that is never quite dark
        sky(c, k, -0.16, 0.5);
        sky(c, k, -0.1, 0.8);
        rays(c, [[0.21, -0.06], [-0.18, -0.04]], [[0.09, -0.39], [-0.3, -0.32]], 12, INK, 0.2);
        // Each hour is a little brighter when it is its turn.
        const now = (k.t * 0.5) % 7;
        for (let i = 0; i < 7; i++) {
          const u = (i - 3) / 3,
            x = -0.028 - u * 0.16,
            y = -0.158 - u * u * (u < 0 ? 0.075 : 0.105),
            on = Math.max(0, 1 - Math.abs(now - i - 0.5)),
            r = 0.0215 + 0.004 * on;
          c.beginPath();
          oval(c, x, y, r * 1.65);
          wash(c, k, "a", 0.3 + 0.2 * on);
          c.beginPath();
          oval(c, x, y, r);
          wash(c, k, "a", 1);
        }
      },
    );
    const lines = () => rays(c, [[0.22, 0.1], [-0.2, 0.06]], [[0.12, 0.3], [-0.25, 0.28]], 18, INK, 0.22);
    finOf(
      c,
      k,
      () => {
        c.moveTo(-0.02, 0.135);
        c.bezierCurveTo(-0.06, 0.2, -0.12, 0.225, -0.19, 0.225 - stir);
        c.quadraticCurveTo(-0.175, 0.16, -0.215, 0.08);
      },
      lines,
    );
    finOf(
      c,
      k,
      () => {
        c.moveTo(0.17, 0.14);
        c.quadraticCurveTo(0.12, 0.225, 0.025, 0.25 - stir);
        c.quadraticCurveTo(0.04, 0.19, 0.06, 0.14);
      },
      lines,
    );
    // the small soft one near its tail
    finOf(c, k, () => {
      c.moveTo(-0.235, -0.02);
      c.quadraticCurveTo(-0.255, -0.085, -0.3, -0.085);
      c.quadraticCurveTo(-0.28, -0.045, -0.285, 0);
    });
  },
  coat(c, k) {
    belly(c, k, [0.04, 0.07, 0.085, 0.03], 0.5);
    // rows of scales, pale on its back and dark below
    for (const [from, to, color, alpha] of [
      [0, 3, "#fff", 0.35],
      [3, 7, INK, 0.14],
    ]) {
      c.beginPath();
      for (let row = from; row < to; row++)
        for (let i = 0; i < 15; i++) {
          const x = 0.225 - i * 0.034 - (row % 2) * 0.017,
            y = -0.062 + row * 0.023;
          c.moveTo(x, y - 0.0085);
          c.quadraticCurveTo(x - 0.016, y, x, y + 0.0085);
        }
      thread(c, color, 0.005, alpha);
    }
    // a long low light
    c.beginPath();
    c.moveTo(0.27, -0.05);
    c.bezierCurveTo(0.1, -0.085, -0.1, -0.06, -0.33, 0.01);
    c.bezierCurveTo(-0.1, -0.035, 0.1, -0.055, 0.27, -0.05);
    wash(c, k, "a", 0.85);
    c.beginPath();
    for (const [x, y, size] of [
      [0.235, -0.025, 0.0085],
      [0.205, 0.005, 0.007],
      [0.19, -0.035, 0.006],
      [0.165, -0.01, 0.0075],
      [0.225, 0.03, 0.006],
      [0.135, -0.032, 0.0055],
      [0.15, 0.022, 0.005],
    ])
      oval(c, x + k.off(0.012), y + k.off(0.01), size * k.vary(1, 0.7, 1.4));
    paint(c, INK, 0.6);
    rimLight(c, GRAYLING, "#fff", 0.25, 0.009);
    rimLight(c, GRAYLING, INK, 0.13, -0.012);
  },
  face(c, k) {
    gill(c, 0.3, 0.02, 0.09, k.gulp, 0.4);
    smile(c, [0.487, 0.042], [0.455, 0.06], [0.425, 0.046], k.gulp);
  },
  side: (c, k) => paddle(c, k, 0.235, 0.05, INK),
  over(c, k) {
    if (k.flat) return;
    // It has been up for a long time.
    const [x, y, r] = midnight.eye;
    c.beginPath();
    c.arc(x, y, r * 1.08, Math.PI * 1.02, Math.PI * 1.98);
    c.quadraticCurveTo(x, y - r * 0.91, x - r * 1.08, y - r * 0.06);
    wash(c, k, "c", 1);
    c.beginPath();
    c.moveTo(x - r * 1.1, y - r * 0.02);
    c.quadraticCurveTo(x, y - r * 0.91, x + r * 1.1, y - r * 0.02);
    thread(c, INK, 0.009, 0.7);
  },
};
export const DAY_ART = { daybreak, midnight };

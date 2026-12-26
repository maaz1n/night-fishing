import { TAU } from "./util.js";
import { thread, wash } from "./finery.js";

/* ---------- The great fish ---------- */
// Five of the legends, each dressed for its story. drawFish calls these in place of its own parts,
// as it does the ones in finery.js. `over` comes last of all, on top of the eye.

const INK = "#1a1d38",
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

/* ----- round bodies, for the sun and the moon ----- */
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

/* ----- The Sunken Sun ----- */
// One tongue of flame, from where it grows. Its tip leans to one side.
function flame(c, x, y, angle, long, wide, lean) {
  const at = (far, off) => [
    x + Math.cos(angle) * far - Math.sin(angle) * off,
    y + Math.sin(angle) * far + Math.cos(angle) * off,
  ];
  c.moveTo(...at(0, -wide));
  c.quadraticCurveTo(...at(long * 0.45, -wide * 0.75), ...at(long, lean));
  c.quadraticCurveTo(...at(long * 0.55, wide * 0.55), ...at(0, wide));
  c.closePath();
}
const rim = (c, angle, long, wide, lean) =>
  flame(
    c,
    ORB.x + Math.cos(angle) * (ORB.r - 0.025),
    ORB.y + Math.sin(angle) * (ORB.r - 0.025),
    angle,
    long + 0.025,
    wide,
    lean,
  );
const sun = {
  eye: [0.31, -0.095, 0.048],
  body: orbBody,
  tail(c, k) {
    for (const [color, size] of [
      ["f", 1],
      ["b", 0.56],
    ]) {
      if (k.flat && size < 1) continue;
      c.fillStyle = k.C(color);
      c.beginPath();
      for (const i of [-2, 2, -1, 1, 0])
        flame(
          c,
          0.08,
          i * 0.012,
          Math.PI - i * 0.4 + k.w * 0.05,
          (0.33 - Math.abs(i) * 0.02) * size,
          0.07 * size,
          i * 0.03 * size,
        );
      c.fill();
    }
  },
  fins(c, k) {
    // Its rays, long and short by turns. They leave its face and its tail alone.
    const stir = (i) => Math.sin(k.t * 1.8 + i * 1.7) * 0.012;
    c.fillStyle = k.C("f");
    c.beginPath();
    for (let i = 0; i < 6; i++)
      for (const m of [-1, 1])
        rim(c, m * (0.86 + i * 0.36), 0.125 + stir(i) - Math.abs(i - 2) * 0.006, 0.062, m * 0.03);
    c.fill();
    c.fillStyle = k.C("b");
    c.beginPath();
    for (let i = 0; i < 7; i++)
      for (const m of [-1, 1]) rim(c, m * (0.68 + i * 0.36), 0.07 + stir(i + 3), 0.042, m * 0.014);
    c.fill();
  },
  coat(c, k) {
    crescent(c, k, "#fff", 0.2, -0.012, 0.055);
    // It is half under already: the water starts below its mouth, and breaks it into bands.
    const wave = (y, size) => {
      for (let x = -0.3; x < 0.55; x += 0.085) {
        c.quadraticCurveTo(x + 0.021, y - size, x + 0.0425, y);
        c.quadraticCurveTo(x + 0.064, y + size, x + 0.085, y);
      }
    };
    c.fillStyle = k.o.b;
    c.beginPath();
    c.moveTo(-0.3, 0.6);
    c.lineTo(-0.3, 0.105);
    wave(0.105, 0.016);
    c.lineTo(0.55, 0.6);
    c.fill();
    c.fillStyle = k.o.c;
    for (const [y, deep] of [
      [0.15, 0.014],
      [0.2, 0.023],
      [0.258, 0.034],
      [0.325, 0.06],
    ]) {
      c.beginPath();
      c.moveTo(-0.3, y + deep);
      c.lineTo(-0.3, y);
      wave(y, 0.01);
      c.lineTo(0.55, y + deep);
      c.fill();
    }
  },
  face(c, k) {
    gillAt(c, 0.235, 0.16, k.gulp);
    smile(c, [0.475, 0.028], [0.43, 0.068], [0.39, 0.036], k.gulp);
    // a warm cheek
    c.beginPath();
    oval(c, 0.335, 0.012, 0.036, 0.022);
    wash(c, k, "f", 0.4);
  },
  side: (c, k) => paddle(c, k, "f", k.o.b),
  over(c, k) {
    if (k.flat) return;
    // Its eye is half shut. It has been a long day.
    const [x, y, r] = sun.eye;
    c.beginPath();
    c.arc(x, y, r * 1.08, Math.PI * 0.98, Math.PI * 2.02);
    c.quadraticCurveTo(x, y - r * 0.62, x - r * 1.08, y + r * 0.06);
    wash(c, k, "c", 1);
    c.beginPath();
    c.moveTo(x - r * 1.12, y + r * 0.04);
    c.quadraticCurveTo(x, y - r * 0.62, x + r * 1.12, y + r * 0.04);
    thread(c, k.o.f, 0.012);
  },
};

/* ----- The Moon's Twin ----- */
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
    if (!k.flat) {
      // a gold shoulder, with a fringe, over his fin
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        c.moveTo(0.085 + i * 0.018, 0.028);
        c.lineTo(0.077 + i * 0.019, 0.056);
      }
      thread(c, k.o.a, 0.009);
      c.beginPath();
      oval(c, 0.13, 0.018, 0.058, 0.02, 0.06);
      wash(c, k, "a", 1);
      thread(c, INK, 0.006, 0.3);
    }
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
    // whiskers he has had longer than the pier
    const droop = k.w * 0.008 + k.gulp * 0.012;
    c.beginPath();
    c.moveTo(0.488, 0.012);
    c.bezierCurveTo(0.45, -0.012, 0.4, 0.006, 0.365, 0.05);
    c.quadraticCurveTo(0.335, 0.088, 0.285, 0.085 + droop);
    c.quadraticCurveTo(0.315, 0.128 + droop, 0.375, 0.115 + droop);
    c.quadraticCurveTo(0.46, 0.098, 0.488, 0.012);
    c.fillStyle = k.flat ? k.C("f") : "#f4f1fa";
    c.fill();
    if (k.flat) return;
    thread(c, INK, 0.006, 0.3);
    c.beginPath();
    c.moveTo(0.462, 0.026);
    c.quadraticCurveTo(0.42, 0.04, 0.37, 0.09 + droop);
    c.moveTo(0.448, 0.055);
    c.quadraticCurveTo(0.42, 0.075, 0.39, 0.1 + droop);
    thread(c, INK, 0.006, 0.22);
    c.beginPath();
    c.moveTo(0.262, -0.098);
    c.quadraticCurveTo(0.31, -0.128, 0.358, -0.092);
    thread(c, "#f4f1fa", 0.022);
  },
};

/* ----- Grandmother Pike ----- */
// The edge of her shawl, from her neck at 0 down to its point and up again to her back at 1
const hem = (u) => {
  const n = 1 - u;
  return [
    n ** 3 * 0.16 + 3 * n * n * u * 0.19 - 3 * n * u * u * 0.17 - u ** 3 * 0.18,
    -0.2 * (n ** 3 + u ** 3) + 3 * n * u * 0.16,
  ];
};
const grandmother = {
  side: (c, k) => paddle(c, k, "f", k.o.b),
  eye: [0.292, -0.043, 0.029],
  coat(c, k) {
    const { h } = k;
    // pale dashes in rows, as pike have
    c.beginPath();
    for (let row = 0; row < 4; row++)
      for (let i = 0; i < 11; i++) {
        const x = 0.235 - i * 0.053 - (row % 2) * 0.026,
          y = -h * 0.66 + row * h * 0.25 + Math.max(0, -x - 0.05) * (0.22 - row * 0.09);
        oval(c, x, y, 0.014, 0.0055, 0.12);
      }
    wash(c, k, "a", 0.85);
    // her shawl
    const edge = () => {
      c.beginPath();
      for (let i = 0; i <= 24; i++) c.lineTo(...hem(i / 24));
    };
    edge();
    c.closePath();
    c.fillStyle = k.o.f;
    c.fill();
    c.save();
    c.clip();
    // knitted in diamonds, with a flower in every other one
    c.beginPath();
    for (let i = -6; i < 7; i++) {
      c.moveTo(i * 0.056 - 0.2, -0.2);
      c.lineTo(i * 0.056 + 0.2, 0.2);
      c.moveTo(i * 0.056 + 0.2, -0.2);
      c.lineTo(i * 0.056 - 0.2, 0.2);
    }
    thread(c, k.o.b, 0.006, 0.5);
    c.beginPath();
    for (let i = -4; i < 5; i++)
      for (let j = -3; j < 3; j++) oval(c, i * 0.056, 0.028 + j * 0.056, 0.0085);
    wash(c, k, "b", 0.8);
    c.restore();
    edge();
    thread(c, k.o.b, 0.01);
  },
  face(c, k) {
    gillAt(c, 0.236, 0.07, k.gulp);
    // a long jaw, and a knowing smile at the end of it
    smile(c, [nose(k) - 0.028, 0.017], [0.42, 0.035], [0.355, 0.012], k.gulp);
    c.beginPath();
    oval(c, 0.345, -0.006, 0.02, 0.011);
    wash(c, k, "f", 0.35);
  },
  top(c, k) {
    // the fringe of her shawl
    if (!k.flat) {
      c.beginPath();
      for (let i = 0; i < 14; i++) {
        const [x, y] = hem(0.24 + i * 0.041);
        c.moveTo(x, y - 0.004);
        c.lineTo(x - 0.004 + k.w * 0.006, y + 0.026);
      }
      thread(c, k.o.f, 0.009);
    }
    // her hair is up, with a reed through it
    const y = -k.h * 0.8;
    c.beginPath();
    c.moveTo(0.075, y - 0.092);
    c.lineTo(0.235, y - 0.008);
    thread(c, k.C("c"), 0.011);
    c.beginPath();
    c.moveTo(0.048, y - 0.106);
    c.lineTo(0.092, y - 0.083);
    thread(c, k.flat ? k.C("f") : "#6b442f", 0.028);
    c.beginPath();
    oval(c, 0.205, y + 0.002, 0.07, 0.034, 0.2);
    oval(c, 0.158, y - 0.038, 0.041, 0.037);
    c.fillStyle = k.flat ? k.C("f") : "#f2f0e6";
    c.fill();
    if (k.flat) return;
    c.beginPath();
    c.arc(0.158, y - 0.038, 0.022, 0.4, 4.6);
    c.moveTo(0.2, y - 0.02);
    c.quadraticCurveTo(0.235, y - 0.012, 0.258, y + 0.016);
    c.moveTo(0.17, y + 0.005);
    c.quadraticCurveTo(0.205, y + 0.002, 0.23, y + 0.018);
    thread(c, INK, 0.006, 0.25);
  },
  over(c, k) {
    if (k.flat) return;
    // small round glasses
    const [x, y, r] = grandmother.eye;
    c.beginPath();
    c.arc(x, y, r * 1.5, 0, TAU);
    wash(c, WHITE, "", 0.16);
    c.moveTo(x - r * 1.5, y);
    c.quadraticCurveTo(x - 0.075, y - 0.012, x - 0.098, y + 0.008);
    c.moveTo(x + r * 1.5, y - 0.004);
    c.quadraticCurveTo(x + r * 1.85, y - 0.018, x + r * 2.1, y - 0.004);
    thread(c, INK, 0.013, 0.45);
    thread(c, "#e9c46a", 0.008);
  },
};
const nose = (k) => 0.5 + (k.o.bill || 0) * 0.06;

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
export { LEGENDS, ORB, drawFerry };

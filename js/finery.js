import { rng, TAU } from "./util.js";

/* ---------- Fish that are dressed up ---------- */
// The few that look like what they are named after. drawFish calls these in place of its own
// parts, with the canvas already scaled to a fish one long. `k` holds what it knows: the colors
// `o`, `C` to pick one of them, `flat` for a plain shape in one color, `t` and the slow sway `w`.

// Fill with one color, partly see-through unless it is only a shape
const wash = (c, k, color, alpha) => {
  const whole = c.globalAlpha;
  c.fillStyle = k.C(color);
  if (!k.flat) c.globalAlpha = whole * alpha;
  c.fill();
  c.globalAlpha = whole;
};
const thread = (c, color, width, alpha = 1) => {
  const whole = c.globalAlpha;
  c.strokeStyle = color;
  c.lineWidth = width;
  c.globalAlpha = whole * alpha;
  c.stroke();
  c.globalAlpha = whole;
};

/* ----- Teapot Puffer ----- */
// A round pot, a spout for a mouth, a lid on its back and a handle for a tail
const POT = { x: 0.02, y: 0.035, rx: 0.3, ry: 0.285 };
function potBody(c) {
  c.beginPath();
  c.ellipse(POT.x, POT.y, POT.rx, POT.ry, 0, 0, TAU);
  // the spout
  c.moveTo(0.24, -0.02);
  c.bezierCurveTo(0.36, 0.03, 0.38, -0.05, 0.455, -0.085);
  c.quadraticCurveTo(0.5, -0.06, 0.53, -0.005);
  c.bezierCurveTo(0.44, 0.03, 0.44, 0.19, 0.2, 0.24);
  c.closePath();
}
const pot = {
  eye: [0.2, -0.055, 0.047],
  tail(c, k) {
    // It is looped like a handle, with the fin at the far side.
    c.beginPath();
    c.moveTo(-0.155, -0.06);
    c.quadraticCurveTo(-0.23, -0.07, -0.29, -0.135);
    c.quadraticCurveTo(-0.25, 0, -0.29, 0.135);
    c.quadraticCurveTo(-0.23, 0.07, -0.155, 0.06);
    c.fill();
    c.strokeStyle = k.C("f");
    c.lineWidth = 0.048;
    c.beginPath();
    c.moveTo(0.06, -0.13);
    c.bezierCurveTo(-0.08, -0.23, -0.18, -0.15, -0.18, -0.01);
    c.bezierCurveTo(-0.18, 0.13, -0.08, 0.19, 0.06, 0.16);
    c.stroke();
  },
  fins(c) {
    // short prickles, kept away from its face
    c.beginPath();
    for (const a of [0.95, 1.25, 1.57, 1.89, 2.2, 3.75, 4]) {
      const at = (turn, far) =>
        c.lineTo(
          POT.x + Math.cos(a + turn) * POT.rx * far,
          POT.y + Math.sin(a + turn) * POT.ry * far,
        );
      c.moveTo(POT.x, POT.y);
      at(-0.09, 0.98);
      at(0, 1.17);
      at(0.09, 0.98);
    }
    c.fill();
  },
  body: potBody,
  coat(c, k) {
    // pale clay below, where the glaze ran down and stopped
    c.fillStyle = k.o.b;
    c.beginPath();
    c.moveTo(0.6, 0.12);
    c.lineTo(0.3, 0.12);
    for (const [x, y, low] of [
      [0.19, 0.1, 0.19],
      [0.09, 0.12, 0.17],
      [-0.03, 0.1, 0.23],
      [-0.13, 0.12, 0.17],
      [-0.3, 0.08, 0.2],
    ])
      c.quadraticCurveTo(x + 0.05, low, x, y);
    c.lineTo(-0.3, 0.5);
    c.lineTo(0.6, 0.5);
    c.fill();
    // a painted ring of dots. Other pots have two, or a wave, or leaves.
    const painted = k.count(0, 0, 3),
      n = k.count(7, 5, 9),
      size = k.vary(0.013, 0.011, 0.018),
      ring = (u) => [-0.225 + u * 0.318, -0.075 + Math.sin(u * 0.75 * Math.PI) * 0.03];
    c.fillStyle = k.o.b;
    if (painted < 2)
      for (let row = 0; row <= painted; row++)
        for (let i = 0; i < n; i++) {
          const [x, y] = ring(i / (n - 1));
          c.beginPath();
          c.arc(x, y + row * 0.055, size * (row ? 0.7 : 1), 0, TAU);
          c.fill();
        }
    else if (painted === 2) {
      c.beginPath();
      for (let i = 0; i <= 48; i++) {
        const [x, y] = ring(i / 48);
        c.lineTo(x, y + 0.026 * Math.sin((i / 48) * n * Math.PI));
      }
      thread(c, k.o.b, size * 1.2);
    } else
      for (let i = 0; i < n; i++) {
        const [x, y] = ring(i / (n - 1));
        c.beginPath();
        c.ellipse(x, y, 0.032, 0.012, i % 2 ? 0.9 : -0.9, 0, TAU);
        c.fill();
      }
    // where the light catches it
    const whole = c.globalAlpha;
    c.globalAlpha = whole * 0.4;
    c.fillStyle = "#fff";
    c.beginPath();
    c.ellipse(-0.15, -0.15, 0.055, 0.022, -0.65, 0, TAU);
    c.fill();
    c.globalAlpha = whole;
  },
  face(c, k) {
    // the lip of the spout, which opens when it breathes
    c.fillStyle = k.o.a;
    c.beginPath();
    c.ellipse(0.491, -0.046, 0.05, 0.014 + 0.014 * k.gulp, 0.83, 0, TAU);
    c.fill();
    // a frown and a warm cheek, as it is easily offended
    c.beginPath();
    c.moveTo(0.155, -0.128);
    c.lineTo(0.245, -0.105);
    thread(c, k.o.a, 0.016);
    c.fillStyle = k.o.f;
    const whole = c.globalAlpha;
    c.globalAlpha = whole * 0.45;
    c.beginPath();
    c.ellipse(0.17, 0.035, 0.035, 0.022, 0, 0, TAU);
    c.fill();
    c.globalAlpha = whole;
  },
  top(c, k) {
    // the lid
    c.fillStyle = k.C("f");
    c.beginPath();
    c.moveTo(-0.155, -0.2);
    c.bezierCurveTo(-0.12, -0.33, 0.16, -0.33, 0.195, -0.2);
    c.quadraticCurveTo(0.02, -0.25, -0.155, -0.2);
    c.fill();
    c.beginPath();
    c.ellipse(0.02, -0.335, 0.04, 0.034, 0, 0, TAU);
    c.fill();
    if (k.flat) return;
    c.beginPath();
    c.moveTo(-0.165, -0.198);
    c.quadraticCurveTo(0.02, -0.25, 0.205, -0.198);
    thread(c, k.o.a, 0.018);
    c.beginPath();
    c.moveTo(-0.075, -0.265);
    c.quadraticCurveTo(-0.04, -0.287, 0, -0.289);
    thread(c, k.o.b, 0.014, 0.6);
  },
};

/* ----- Petal Lionfish ----- */
// One petal, with a notch at the tip, from where it grows
function petal(c, k, x, y, angle, long, wide) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(long * 0.3, -wide * 0.25, long * 0.6, -wide * 1.15, long, -wide * 0.42);
  c.quadraticCurveTo(long * 0.95, -wide * 0.1, long * 0.9, 0);
  c.quadraticCurveTo(long * 0.95, wide * 0.1, long, wide * 0.42);
  c.bezierCurveTo(long * 0.6, wide * 1.15, long * 0.3, wide * 0.25, 0, 0);
  c.fillStyle = k.C("f");
  c.fill();
  if (!k.flat) {
    thread(c, k.o.b, 0.009, 0.75);
    // darker towards the heart of the flower
    c.beginPath();
    c.moveTo(long * 0.12, 0);
    c.lineTo(long * 0.66, 0);
    c.moveTo(long * 0.2, -wide * 0.06);
    c.lineTo(long * 0.52, -wide * 0.34);
    c.moveTo(long * 0.2, wide * 0.06);
    c.lineTo(long * 0.52, wide * 0.34);
    thread(c, k.o.a, 0.012, 0.6);
  }
  c.restore();
}
const petals = {
  tail(c, k) {
    for (const i of [-2, 2, -1, 1, 0])
      petal(c, k, 0.02, i * 0.008, Math.PI + i * 0.43, 0.27 - Math.abs(i) * 0.02, 0.085);
  },
  fins(c, k) {
    const { h, w } = k;
    // along the back, each a little behind the one before
    for (let i = 5; i >= 0; i--)
      petal(
        c,
        k,
        0.19 - i * 0.075,
        -h * (0.62 + 0.18 * Math.sin((i / 4.4) * Math.PI)),
        -1.28 - i * 0.2 + w * 0.05 * (1 + i * 0.3),
        0.255 - Math.abs(i - 2) * 0.018,
        0.066,
      );
    for (let i = 2; i >= 0; i--)
      petal(c, k, -0.04 - i * 0.06, h * (0.66 - i * 0.14), 1.95 + i * 0.27 - w * 0.06, 0.2, 0.06);
  },
  side(c, k) {
    const { h, w } = k;
    for (const [i, long] of [
      [3, 0.21],
      [0, 0.2],
      [2, 0.24],
      [1, 0.235],
    ])
      petal(c, k, 0.115, h * 0.16, 1.6 + i * 0.42 + w * 0.07 * (i - 1), long, 0.075);
    if (k.flat) return;
    c.fillStyle = k.o.b;
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.arc(0.105 + Math.cos(i * 1.26) * 0.02, h * 0.17 + Math.sin(i * 1.26) * 0.02, 0.009, 0, TAU);
      c.fill();
    }
  },
};

/* ----- Petalfin ----- */
// Its fins are one flower. They fold back when it is in a hurry, and open again as it calms down.
function bloom(c, k, x, y, angle, long, wide) {
  const at = (far, off) => [
      x + Math.cos(angle) * far * long - Math.sin(angle) * off * wide,
      y + Math.sin(angle) * far * long + Math.cos(angle) * off * wide,
    ],
    shape = (size) => {
      c.beginPath();
      c.moveTo(x, y);
      c.bezierCurveTo(...at(0.25 * size, -0.5 * size), ...at(0.7 * size, -1.35 * size), ...at(size, 0));
      c.bezierCurveTo(...at(0.7 * size, 1.35 * size), ...at(0.25 * size, 0.5 * size), x, y);
    };
  shape(1);
  c.fillStyle = k.C("f");
  c.fill();
  if (k.flat) return;
  thread(c, k.o.b, 0.007, 0.7);
  // paler towards the heart
  shape(0.62);
  wash(c, k, "a", 0.42);
  c.beginPath();
  for (const off of [-0.34, 0, 0.34]) {
    c.moveTo(...at(0.12, off * 0.2));
    c.quadraticCurveTo(...at(0.5, off), ...at(0.82, off * 0.8));
  }
  thread(c, k.o.b, 0.006, 0.55);
}
const blossom = {
  tail(c, k) {
    const open = 1 - 0.5 * Math.min(1, k.power);
    for (const i of [-1, 1, 0])
      bloom(c, k, 0.04, i * 0.012, Math.PI - i * 0.62 * open, i ? 0.29 : 0.25, 0.11);
  },
  fins(c, k) {
    const { h, w } = k,
      fold = 0.55 * Math.min(1, k.power);
    for (let i = 2; i >= 0; i--)
      bloom(
        c,
        k,
        0.09 - i * 0.075,
        -h * (0.6 - i * 0.06),
        -1.35 - i * 0.42 - fold * (1 - i * 0.2) + w * 0.05,
        0.19 - i * 0.008,
        0.115,
      );
    for (let i = 1; i >= 0; i--)
      bloom(c, k, -0.04 - i * 0.09, h * (0.6 - i * 0.2), 1.95 + i * 0.35 + fold * 0.6, 0.15, 0.075);
  },
  side(c, k) {
    const { h, w } = k;
    bloom(c, k, 0.13, h * 0.12, 2.75 + w * 0.06, 0.15, 0.045);
    bloom(c, k, 0.13, h * 0.12, 2.2 + w * 0.08, 0.17, 0.05);
  },
};

/* ----- The Winter Queen ----- */
// A fin of ice: ribs from its root out to sharp tips, with the ice curving in between them.
// `root` runs from the first rib to the last.
function icicles(c, k, root, tips, sag, alpha) {
  const from = (i) => {
    const u = i / (tips.length - 1);
    return [0, 1].map((n) => root[0][n] + (root[1][n] - root[0][n]) * u);
  };
  c.beginPath();
  c.moveTo(...root[0]);
  c.lineTo(...tips[0]);
  for (let i = 1; i < tips.length; i++) {
    const a = tips[i - 1],
      b = tips[i],
      base = from(i - 0.5),
      x = (a[0] + b[0]) / 2,
      y = (a[1] + b[1]) / 2;
    c.quadraticCurveTo(x + (base[0] - x) * sag, y + (base[1] - y) * sag, ...b);
  }
  c.lineTo(...root[1]);
  c.closePath();
  wash(c, k, "f", alpha);
  if (k.flat) return;
  c.beginPath();
  tips.forEach((tip, i) => {
    c.moveTo(...from(i));
    c.lineTo(...tip);
  });
  thread(c, k.o.b, 0.008, 0.75);
}
// A snowflake with six arms, which a small one has no room to branch
function flake(c, x, y, r, plain) {
  for (let i = 0; i < 6; i++) {
    const a = 0.2 + (i * TAU) / 6,
      at = (far, turn) => [x + Math.cos(a + turn) * r * far, y + Math.sin(a + turn) * r * far];
    c.moveTo(x, y);
    c.lineTo(...at(1, 0));
    if (plain) continue;
    c.moveTo(...at(0.9, 0.36));
    c.lineTo(...at(0.52, 0));
    c.lineTo(...at(0.9, -0.36));
  }
}
const ice = {
  tail(c, k) {
    // a long train, one layer over another
    const s = k.w * 0.16,
      layer = (size, alpha) =>
        icicles(
          c,
          k,
          [
            [0.02, -0.035],
            [0.02, 0.035],
          ],
          [
            [-0.17, -0.2],
            [-0.29, -0.215],
            [-0.36, -0.13],
            [-0.375, 0],
            [-0.36, 0.13],
            [-0.29, 0.215],
            [-0.17, 0.2],
          ].map(([x, y]) => [x * size, (y - s * x) * size]),
          0.16,
          alpha,
        );
    layer(1, 0.6);
    layer(0.6, 0.9);
  },
  fins(c, k) {
    const { h, w } = k,
      stir = (list) => list.map(([x, y], i) => [x - w * 0.005 * i, y + w * 0.006 * i]);
    // down her back like a cape
    icicles(
      c,
      k,
      [
        [0.13, -h * 0.75],
        [-0.27, -h * 0.25],
      ],
      stir([
        [0.05, -h - 0.13],
        [-0.045, -h - 0.155],
        [-0.14, -h - 0.14],
        [-0.23, -h - 0.095],
        [-0.31, -h - 0.02],
        [-0.36, -h * 0.72],
      ]),
      0.2,
      0.8,
    );
    icicles(
      c,
      k,
      [
        [-0.03, h * 0.65],
        [-0.27, h * 0.2],
      ],
      stir([
        [-0.13, h + 0.08],
        [-0.215, h + 0.065],
        [-0.29, h + 0.01],
        [-0.34, h * 0.66],
      ]),
      0.2,
      0.8,
    );
  },
  coat(c, k) {
    // snow that settled on her
    const { h } = k;
    c.beginPath();
    flake(c, 0.045, -h * 0.4, 0.062);
    flake(c, -0.095, -h * 0.26, 0.044);
    flake(c, -0.2, -h * 0.14, 0.03, true);
    thread(c, k.o.a, 0.0095, 0.75);
  },
  side(c, k) {
    const { h, w } = k;
    icicles(
      c,
      k,
      [
        [0.125, h * 0.14],
        [0.13, h * 0.24],
      ],
      [
        [-0.075, h * 0.36 + w * 0.02],
        [-0.12, h * 0.66 + w * 0.03],
        [-0.085, h * 0.93 + w * 0.03],
        [-0.005, h * 1.02 + w * 0.02],
      ],
      0.16,
      1,
    );
  },
  top(c, k) {
    // the crown: five spires on a band that sits on her brow
    const h = k.h;
    c.save();
    c.translate(0.235, -h * 0.83);
    c.rotate(0.2);
    c.beginPath();
    c.moveTo(-0.085, 0.022);
    c.lineTo(-0.115, -0.085);
    c.lineTo(-0.058, -0.035);
    c.lineTo(-0.056, -0.128);
    c.lineTo(-0.018, -0.045);
    c.lineTo(0.004, -0.165);
    c.lineTo(0.024, -0.045);
    c.lineTo(0.064, -0.125);
    c.lineTo(0.062, -0.034);
    c.lineTo(0.118, -0.078);
    c.lineTo(0.085, 0.022);
    c.quadraticCurveTo(0, 0.002, -0.085, 0.022);
    c.closePath();
    c.fillStyle = k.C("b");
    c.fill();
    if (!k.flat) {
      thread(c, k.o.a, 0.01);
      c.beginPath();
      c.moveTo(-0.09, -0.004);
      c.quadraticCurveTo(0, -0.024, 0.09, -0.004);
      thread(c, k.o.a, 0.01);
      // a cold stone at the front of each spire
      c.fillStyle = k.o.a;
      for (const [x, y, r] of [
        [0.003, -0.052, 0.016],
        [-0.05, -0.043, 0.01],
        [0.055, -0.041, 0.01],
      ]) {
        c.beginPath();
        c.moveTo(x, y - r * 1.4);
        c.lineTo(x + r, y);
        c.lineTo(x, y + r * 1.4);
        c.lineTo(x - r, y);
        c.fill();
      }
    }
    c.restore();
  },
};

/* ----- Lace Ray ----- */
// Points round the edge of one wing, from its nose to its tail, and where each thread begins
const RIM = 13;
function wing(side, tip) {
  const points = [];
  for (let i = 0; i <= RIM; i++) {
    let x, y;
    if (i < 7) {
      const u = i / 6.5,
        n = 1 - u;
      x = n ** 3 * 0.42 + 3 * n * n * u * 0.37 + 3 * n * u * u * 0.26 + u ** 3 * 0.05;
      y = 3 * n * n * u * 0.1 + 3 * n * u * u * 0.2 + u ** 3 * tip;
    } else {
      const u = (i - 6.5) / (RIM - 6.5),
        n = 1 - u;
      x = n * n * 0.05 - 2 * n * u * 0.09 - u * u * 0.27;
      y = n * n * tip + 2 * n * u * 0.19 + u * u * 0.03;
    }
    points.push([x, side * y, 0.33 - (i / RIM) * 0.56]);
  }
  // `v` is how far out: 0 at the edge of the solid back and 1 at the edge of the wing
  return (i, v) => {
    const [x, y, root] = points[i],
      // the back is wide enough for the eyes
      back = Math.min(1, Math.max(0.36, i < 7 ? 0.092 / Math.abs(y || 1) : 0)),
      u = back + (1 - back) * v;
    return [root + (x - root) * u, y * u];
  };
}
// A row of loops across the wing, each bulging outwards
function loops(c, at, v, bulge, first = 0) {
  for (let i = first; i < RIM; i++) {
    const a = at(i, v),
      b = at(i + 1, v),
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      s = a[1] + b[1] < 0 ? -1 : 1;
    c.quadraticCurveTo(
      (a[0] + b[0]) / 2 + s * dy * bulge,
      (a[1] + b[1]) / 2 - s * dx * bulge,
      b[0],
      b[1],
    );
  }
}
function drawLace(c, k, high, low) {
  const wings = [wing(-1, high), wing(1, low)];
  // a loose end of thread, which was never tied off
  c.beginPath();
  c.moveTo(-0.24, 0);
  c.bezierCurveTo(-0.36, 0.05 + k.w * 0.05, -0.42, -0.06, -0.49, -0.02 + k.w * 0.06);
  c.bezierCurveTo(-0.55, 0.02 + k.w * 0.06, -0.5, 0.075, -0.465, 0.035 + k.w * 0.06);
  c.strokeStyle = k.C("a");
  c.lineWidth = 0.013;
  c.stroke();
  // the cloth, thin enough to see through
  for (const at of wings) {
    c.beginPath();
    c.moveTo(...at(0, 1));
    loops(c, at, 1, 0.6);
    c.lineTo(-0.26, 0);
    c.closePath();
    wash(c, k, "c", 0.8);
  }
  if (k.flat) return;
  // the solid back
  c.beginPath();
  c.moveTo(0.42, 0);
  for (const [at, turn] of [
    [wings[0], 0],
    [wings[1], RIM],
  ])
    for (let i = 0; i <= RIM; i++) c.lineTo(...at(Math.abs(turn - i), 0));
  c.closePath();
  c.fillStyle = k.o.c;
  c.fill();
  c.beginPath();
  for (const at of wings) {
    for (let i = 1; i < RIM; i++) {
      c.moveTo(...at(i, 0));
      c.lineTo(...at(i, 1));
    }
    c.moveTo(...at(1, 0.52));
    loops(c, at, 0.52, 0.5, 1);
  }
  thread(c, k.o.a, 0.0065, 0.75);
  c.beginPath();
  for (const at of wings) {
    c.moveTo(...at(0, 1));
    loops(c, at, 1, 0.6);
    c.moveTo(...at(1, 0));
    loops(c, at, 0, 0.4, 1);
  }
  thread(c, k.o.a, 0.011);
  // The head is plain, so that its face is easy to find.
  c.beginPath();
  c.ellipse(0.29, 0, 0.133, 0.094, 0, 0, TAU);
  c.fill();
  // knots between the threads, and a flower worked in the middle of the back
  c.fillStyle = k.o.b;
  c.beginPath();
  for (const at of wings)
    for (let i = 3; i < RIM - 1; i++) {
      const a = at(i, 0.8),
        b = at(i + 1, 0.8);
      c.moveTo((a[0] + b[0]) / 2 + 0.01, (a[1] + b[1]) / 2);
      c.arc((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.01, 0, TAU);
    }
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    c.moveTo(0.1, 0);
    c.ellipse(0.1 + Math.cos(a) * 0.036, Math.sin(a) * 0.036, 0.026, 0.012, a, 0, TAU);
  }
  for (let i = 0; i < 5; i++) {
    c.moveTo(-0.0 - i * 0.045, 0);
    c.arc(-0.01 - i * 0.045, 0, 0.011 - i * 0.0012, 0, TAU);
  }
  c.fill();
}

/* ----- Starlight Ribbonfish ----- */
// The stars that make the boat, and the lines that join them. A star is how far down the ribbon
// it is, how far from the middle to its edge, and its size.
const BOAT = [
    [0.25, 0.2, 0.019],
    [0.3, 0.76, 0.015],
    [0.45, 0.76, 0.015],
    [0.5, 0.2, 0.019],
    [0.375, 0.2, 0.012],
    [0.375, -0.84, 0.025],
    [0.475, -0.04, 0.014],
    [0.295, -0.04, 0.012],
  ],
  JOINED = [
    [0, 1, 2, 3, 0],
    [4, 5, 6, 4],
    [5, 7, 4],
  ];
const SKY = (() => {
  const r = rng(77),
    stars = [];
  while (stars.length < 26) {
    const u = 0.14 + r() * 0.78,
      v = r() * 1.4 - 0.7;
    // The boat has the water to itself, and no star crowds another.
    if (
      (u < 0.22 || u > 0.53) &&
      stars.every((s) => Math.hypot(u - s[0], (v - s[1]) * 0.05) > 0.026)
    )
      stars.push([u, v, 0.0035 + r() * 0.0055]);
  }
  return stars;
})();
function drawStars(c, k, at) {
  c.fillStyle = k.o.a;
  c.beginPath();
  const bright = k.vary(1, 0.6, 1.35);
  for (const [u, v, size] of SKY) {
    const [x, y] = at(u + k.off(0.02), v + k.off(0.12)),
      r = size * bright * (1 + k.off(0.35));
    c.moveTo(x + r, y);
    c.arc(x, y, r, 0, TAU);
  }
  c.fill();
  const stars = BOAT.map(([u, v]) => at(u, v));
  c.beginPath();
  for (const line of JOINED)
    line.forEach((n, i) => (i ? c.lineTo(...stars[n]) : c.moveTo(...stars[n])));
  thread(c, k.o.a, 0.006, 0.7);
  c.beginPath();
  BOAT.forEach(([, , size], i) => {
    const [x, y] = stars[i],
      r = size * (0.92 + 0.12 * Math.sin(k.t * 1.7 + i * 2)),
      n = r * 0.24;
    c.moveTo(x, y - r);
    c.lineTo(x + n, y - n);
    c.lineTo(x + r, y);
    c.lineTo(x + n, y + n);
    c.lineTo(x, y + r);
    c.lineTo(x - n, y + n);
    c.lineTo(x - r, y);
    c.lineTo(x - n, y - n);
    c.closePath();
  });
  c.fill();
}

const FINERY = { pot, petals, blossom, ice };
export { FINERY, POT, drawLace, drawStars, thread, wash };

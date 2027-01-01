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

/* ----- what the rays share ----- */
// Each is seen from above. `high` and `low` are how far out its two wings reach.
const INK = "#1a1d38";
const dot = (c, x, y, r) => {
  c.moveTo(x + r, y);
  c.arc(x, y, r, 0, TAU);
};
// Light along one side of a body, and shade along the other. It is clipped to the body already, and
// `body` draws its outline a little way down.
function shade(c, body, light = "#fff", most = 0.18) {
  const whole = c.globalAlpha;
  for (const [down, color, alpha] of [
    [0.02, light, most],
    [-0.018, INK, 0.14],
  ]) {
    c.beginPath();
    c.rect(-1, -1, 2, 2);
    body(down);
    c.globalAlpha = whole * alpha;
    c.fillStyle = color;
    c.fill("evenodd");
  }
  c.globalAlpha = whole;
}
// Wings a little darker than its back, which runs from its nose to its tail
function backAndWings(c, k, dark) {
  c.beginPath();
  c.rect(-1, -1, 2, 2);
  wash(c, k, "f", dark);
  c.beginPath();
  c.moveTo(0.5, 0);
  c.bezierCurveTo(0.36, -0.15, 0.1, -0.13, -0.3, -0.012);
  c.lineTo(-0.3, 0.012);
  c.bezierCurveTo(0.1, 0.13, 0.36, 0.15, 0.5, 0);
  c.fillStyle = k.o.c;
  c.fill();
}
// Two small fins beside its tail
function hindFins(c) {
  for (const m of [-1, 1]) {
    c.moveTo(-0.19, m * 0.02);
    c.quadraticCurveTo(-0.24, m * 0.085, -0.305, m * 0.072);
    c.quadraticCurveTo(-0.285, m * 0.03, -0.25, m * 0.01);
    c.closePath();
  }
}
// A blush beside each eye, and a mouth at `x`
function rayFace(c, k, x, blush = "#f08fb0", deep = 0.4) {
  const whole = c.globalAlpha;
  c.beginPath();
  for (const m of [-1, 1]) dot(c, 0.325, m * 0.066, 0.015);
  c.globalAlpha = whole * deep;
  c.fillStyle = blush;
  c.fill();
  c.globalAlpha = whole;
  c.beginPath();
  c.moveTo(x, -0.024);
  c.quadraticCurveTo(x + 0.022 + k.gulp * 0.01, 0, x, 0.024);
  thread(c, INK, 0.0085, 0.6);
}
// One wing, from its nose round the tip to its tail. `tip` is how far out it reaches.
const wing = (m, tip) => [
  [0.42, 0],
  [0.42, m * 0.055, 0.37, m * 0.085, 0.3, m * 0.105],
  [0.19, m * 0.137, 0.13, m * tip, 0.015, m * tip],
  [-0.085, m * tip, -0.1, m * 0.115, -0.265, m * 0.026],
];
function rayBody(c, wings, down = 0) {
  for (const [[x, y], ...bends] of wings) {
    c.moveTo(x, y + down);
    for (const [a, b, d, e, f, g] of bends) c.bezierCurveTo(a, b + down, d, e + down, f, g + down);
    c.lineTo(-0.265, down);
    c.closePath();
  }
}
// Places along the edge of a wing behind its head, evenly spaced: each with the way out from there
function hem([, [, , , , x, y], ...bends], m) {
  const line = [[x, y, 0]];
  for (const [a, b, d, e, f, g] of bends) {
    for (let i = 1; i <= 16; i++) {
      const u = i / 16,
        n = 1 - u,
        at = (p, q, r, s) => n ** 3 * p + 3 * n * n * u * q + 3 * n * u * u * r + u ** 3 * s,
        [px, py, far] = line.at(-1),
        nx = at(x, a, d, f),
        ny = at(y, b, e, g);
      line.push([nx, ny, far + Math.hypot(nx - px, ny - py)]);
    }
    [x, y] = [f, g];
  }
  const long = line.at(-1)[2];
  // `out` is how far past the edge, or inside it if it is less than nothing
  return (u, out) => {
    const far = u * long;
    let i = 1;
    while (i < line.length - 1 && line[i][2] < far) i++;
    const [ax, ay, a] = line[i - 1],
      [bx, by, b] = line[i],
      part = (far - a) / (b - a),
      size = (m * out) / (b - a);
    return [ax + (bx - ax) * part + (by - ay) * size, ay + (by - ay) * part - (bx - ax) * size];
  };
}
/* ----- Lace Ray ----- */
// A plain ray in one piece, with a strip of lace sewn round its wings
const HEM = 15, // loops of lace along one wing
  TRIM = 0.05; // how far they reach past the wing
function drawLace(c, k, high, low) {
  const wings = [wing(-1, high - TRIM), wing(1, low - TRIM)],
    edges = wings.map((points, i) => hem(points, i ? 1 : -1)),
    // the lace is narrow where it starts and ends
    deep = (u) => TRIM * Math.min(1, 0.3 + 2.6 * Math.sin(Math.PI * u) ** 1.2),
    sway = k.w * 0.06;
  // a loose end of thread past its tail, which was never tied off
  c.beginPath();
  c.moveTo(-0.4, sway * 0.6);
  c.bezierCurveTo(-0.46, -0.03 + sway, -0.5, -0.03 + sway, -0.525, 0.005 + sway);
  c.bezierCurveTo(-0.545, 0.045 + sway, -0.49, 0.055 + sway, -0.49, 0.022 + sway);
  thread(c, k.C("b"), 0.0095);
  c.beginPath();
  c.moveTo(-0.22, -0.022);
  c.quadraticCurveTo(-0.34, 0.012 + sway * 0.3, -0.425, sway * 0.6 - 0.004);
  c.lineTo(-0.425, sway * 0.6 + 0.004);
  c.quadraticCurveTo(-0.34, 0.034 + sway * 0.3, -0.22, 0.022);
  c.closePath();
  hindFins(c);
  wash(c, k, "f", 1);
  // the lace, with the water showing through its holes
  c.beginPath();
  for (const at of edges) {
    c.moveTo(...at(0, -0.02));
    c.lineTo(...at(0, 0));
    for (let i = 0; i < HEM; i++) {
      const [a, b] = [i / HEM, (i + 1) / HEM],
        most = deep((a + b) / 2);
      c.bezierCurveTo(...at(a, most * 1.12), ...at(b, most * 1.12), ...at(b, most * 0.42));
    }
    for (let i = HEM; i >= 0; i--) c.lineTo(...at(i / HEM, -0.02));
    c.closePath();
    for (let i = 0; i < HEM; i++) {
      const u = (i + 0.5) / HEM,
        most = deep(u);
      if (most > TRIM * 0.7) dot(c, ...at(u, most * 0.47), most * 0.2);
    }
  }
  c.fillStyle = k.C("b");
  c.fill("evenodd");
  c.fillStyle = k.C("c");
  c.beginPath();
  rayBody(c, wings);
  c.fill();
  if (k.flat) return;
  c.save();
  c.clip();
  backAndWings(c, k, 0.55);
  // the rays in them
  c.beginPath();
  for (const at of edges)
    for (let i = 2; i < HEM - 1; i++) {
      const [x, y] = at(i / HEM, -0.03),
        root = 0.2 - (i / HEM) * 0.36;
      c.moveTo(root + (x - root) * 0.42, y * 0.42);
      c.quadraticCurveTo(root + (x - root) * 0.75, y * 0.68, x, y);
    }
  thread(c, INK, 0.006, 0.24);
  shade(c, (down) => rayBody(c, wings, down));
  c.restore();
  // the stitches that hold the lace on
  c.beginPath();
  for (const at of edges)
    for (let i = 1; i < HEM * 2 - 1; i++) {
      const u = (i + 0.5) / (HEM * 2);
      c.moveTo(...at(u - 0.008, -0.017));
      c.lineTo(...at(u + 0.008, -0.017));
    }
  thread(c, k.o.a, 0.0065, 0.75);
  // a flower worked in the middle of its back, and knots down to its tail
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * TAU) / 8,
      [x, y] = [Math.cos(a), Math.sin(a)];
    c.moveTo(0.06 + x * 0.016, y * 0.016);
    c.ellipse(0.06 + x * 0.037, y * 0.037, 0.021, 0.0115, a, 0, TAU);
  }
  for (let i = 0; i < 5; i++) dot(c, -0.035 - i * 0.041, 0, 0.0105 - i * 0.0014);
  wash(c, k, "b", 0.85);
  rayFace(c, k, 0.374);
}

/* ----- Star Ray ----- */
// Two shapes on its chart, one on each wing, and the lines that join them: a fish, and a hook
const CHART = [
    [0.14, -0.137, 0.022],
    [0.077, -0.18, 0.014],
    [0.005, -0.137, 0.016],
    [0.077, -0.096, 0.013],
    [-0.042, -0.17, 0.015],
    [-0.042, -0.106, 0.013],
    [0.06, 0.082, 0.022],
    [0.06, 0.158, 0.013],
    [0.03, 0.203, 0.015],
    [-0.02, 0.2, 0.014],
    [-0.046, 0.15, 0.018],
    [-0.012, 0.143, 0.011],
  ],
  LINES = [
    [0, 1, 2, 3, 0],
    [2, 4, 5, 2],
    [6, 7, 8, 9, 10, 11],
  ],
  charts = new WeakMap();
// The chart one of them carries: the stars in the two shapes, and the small ones about them
function chartOf(k) {
  if (!charts.has(k.o)) {
    const r = rng(77 + Math.round(k.off(2 ** 20))),
      // a clear night or a hazy one
      many = k.count(34, 16, 64),
      bright = k.dressed ? Math.min(1.5, Math.max(0.8, 36 / many)) : 1,
      big = CHART.map(([x, y, size]) => [x + k.off(0.009), y + k.off(0.009), size]),
      small = [];
    for (let i = 0; i < 600 && small.length < many; i++) {
      const x = -0.23 + r() * 0.48,
        y = -0.25 + r() * 0.5,
        far = Math.abs(y),
        room = (x > 0 ? 0.25 - x * 0.6 : 0.25 * (1 + x / 0.265) ** 1.5) - 0.01;
      // inside its edge, off its face and its spine, and clear of the rest
      if (far > room || far < 0.022 || (x > 0.17 && far < 0.1)) continue;
      const clear = (stars, most) => stars.every(([a, b]) => Math.hypot(a - x, b - y) > most);
      if (clear(big, 0.036) && clear(small, 0.027))
        small.push([x, y, (0.0035 + r() * 0.005) * bright]);
    }
    charts.set(k.o, { big, small });
  }
  return charts.get(k.o);
}
// A star with four points
const spark = (c, x, y, r) => {
  const n = r * 0.24;
  c.moveTo(x, y - r);
  c.lineTo(x + n, y - n);
  c.lineTo(x + r, y);
  c.lineTo(x + n, y + n);
  c.lineTo(x, y + r);
  c.lineTo(x - n, y + n);
  c.lineTo(x - r, y);
  c.lineTo(x - n, y - n);
  c.closePath();
};
function drawStarRay(c, k, high, low) {
  const wings = [
      [-1, high],
      [1, low],
    ].map(([m, tip]) => [
      [0.42, 0],
      [0.42, m * 0.055, 0.37, m * 0.085, 0.3, m * 0.108],
      [0.2, m * 0.145, 0.12, m * tip * 0.72, 0.03, m * tip * 0.97],
      [0.01, m * tip * 1.01, -0.025, m * tip * 1.01, -0.03, m * tip * 0.93],
      [-0.055, m * tip * 0.6, -0.13, m * 0.095, -0.265, m * 0.026],
    ]),
    // its stars go up and down with its wings
    at = ([x, y]) => [x, (y * (y < 0 ? high : low)) / 0.3],
    end = [-0.5, k.w * 0.09];
  c.beginPath();
  c.moveTo(-0.22, -0.024);
  c.quadraticCurveTo(-0.36, 0.008 + k.w * 0.04, end[0], end[1] - 0.004);
  c.lineTo(end[0], end[1] + 0.004);
  c.quadraticCurveTo(-0.36, 0.034 + k.w * 0.04, -0.22, 0.024);
  c.closePath();
  hindFins(c);
  wash(c, k, "f", 1);
  c.beginPath();
  rayBody(c, wings);
  c.fillStyle = k.C("c");
  c.fill();
  if (!k.flat) {
    const { big, small } = chartOf(k);
    c.save();
    c.clip();
    backAndWings(c, k, 0.6);
    // the rings of a chart
    c.beginPath();
    for (const r of [0.13, 0.215, 0.3]) {
      c.moveTo(0.02 + r, 0);
      c.arc(0.02, 0, r, 0, TAU);
    }
    thread(c, k.o.b, 0.005, 0.3);
    shade(c, (down) => rayBody(c, wings, down), k.o.b, 0.4);
    c.restore();
    c.beginPath();
    for (const star of small) {
      const [x, y] = at(star);
      dot(c, x, y, star[2]);
    }
    wash(c, k, "a", 0.75);
    c.beginPath();
    for (const line of LINES)
      line.forEach((n, i) => (i ? c.lineTo(...at(big[n])) : c.moveTo(...at(big[n]))));
    thread(c, k.o.a, 0.0055, 0.5);
    c.beginPath();
    big.forEach((star, i) => spark(c, ...at(star), star[2] * (0.94 + 0.12 * Math.sin(k.t * 1.7 + i * 2))));
    // and a few down its back
    for (let i = 0; i < 5; i++) dot(c, 0.1 - i * 0.065, 0, 0.0085 - i * 0.001);
    wash(c, k, "a", 1);
    rayFace(c, k, 0.374);
  }
  // one more on the end of its tail, to steer by
  c.beginPath();
  spark(c, ...end, 0.034);
  wash(c, k, "a", 1);
}

/* ----- Lacewing Skate ----- */
// A leaf with its stem for a tail. Small teeth round its edge point back along it.
const TEETH = 12;
function leaf(c, edges, down = 0) {
  for (const at of edges) {
    const to = (u, out) => {
      const [x, y] = at(u, out);
      return [x, y + down];
    };
    c.moveTo(0.44, down);
    c.quadraticCurveTo(0.4, to(0, 0)[1] * 0.62 + down * 0.38, ...to(0, 0));
    for (let i = 0; i < TEETH; i++) {
      const [a, b] = [i / TEETH, (i + 1) / TEETH],
        out = 0.017 * Math.min(1, 3 * Math.sin(Math.PI * b));
      c.quadraticCurveTo(...to((a + b) / 2, out), ...to(b, out));
      c.lineTo(...to(b, 0));
    }
    c.lineTo(-0.285, down);
    c.closePath();
  }
}
function drawSkate(c, k, high, low) {
  const edges = [
      [-1, high - 0.017],
      [1, low - 0.017],
    ].map(([m, wide]) =>
      hem(
        [
          [0.44, 0],
          [0, 0, 0, 0, 0.33, m * 0.1],
          [0.24, m * 0.175, 0.15, m * wide, 0.01, m * wide],
          [-0.13, m * wide, -0.19, m * 0.115, -0.285, m * 0.014],
        ],
        m,
      ),
    ),
    sway = k.w * 0.09;
  // the stem, a little thicker where it was picked
  c.beginPath();
  c.moveTo(-0.24, -0.018);
  c.quadraticCurveTo(-0.4, 0.014 + k.w * 0.05, -0.515, sway - 0.014);
  c.lineTo(-0.52, sway + 0.014);
  c.quadraticCurveTo(-0.4, 0.038 + k.w * 0.05, -0.24, 0.018);
  c.closePath();
  hindFins(c);
  wash(c, k, "f", 1);
  c.beginPath();
  leaf(c, edges);
  c.fillStyle = k.C("c");
  c.fill();
  if (k.flat) return;
  const whole = c.globalAlpha,
    veins = k.count(7, 5, 9),
    fine = k.vary(0.0085, 0.0065, 0.012) * Math.min(1, 7 / veins);
  c.save();
  c.clip();
  // darker at its edge, and bright in the middle where the lamp is behind it
  c.beginPath();
  c.rect(-1, -1, 2, 2);
  wash(c, k, "f", 0.34);
  const lamp = c.createRadialGradient(0.03, 0, 0, 0.03, 0, 0.3);
  lamp.addColorStop(0, k.o.b + "a8");
  lamp.addColorStop(0.45, k.o.b + "55");
  lamp.addColorStop(1, k.o.b + "00");
  c.fillStyle = lamp;
  c.fillRect(-0.3, -0.35, 0.7, 0.7);
  // its veins, and a net of finer ones between them like the wing of a lacewing
  for (const at of edges) {
    const lines = Array.from({ length: veins }, (_, i) => {
      const x = 0.235 - (i * 0.43) / veins + k.off(0.008),
        [ex, ey] = at(0.24 + (0.7 * (i + 0.5)) / veins, -0.004),
        mid = [x - (x - ex) * 0.3, ey * 0.56];
      return {
        from: [x, 0],
        mid,
        to: [ex, ey],
        on: (u) => [0, 1].map((n) => (1 - u) ** 2 * (n ? 0 : x) + 2 * u * (1 - u) * mid[n] + u * u * (n ? ey : ex)),
      };
    });
    c.beginPath();
    for (let i = 1; i < veins; i++)
      for (const u of [0.36, 0.58, 0.8]) {
        const a = lines[i - 1].on(u + 0.05 + k.off(0.03)),
          b = lines[i].on(u - 0.05 + k.off(0.03)),
          out = lines[i].on(u + 0.07),
          mid = [(a[0] + b[0]) / 2, (a[1] + out[1]) / 2];
        c.moveTo(...a);
        c.lineTo(...mid);
        c.lineTo(...b);
      }
    thread(c, k.o.f, 0.0045, 0.5);
    c.beginPath();
    for (const { from, mid, to } of lines) {
      c.moveTo(...from);
      c.quadraticCurveTo(...mid, ...to);
    }
    thread(c, k.o.f, fine, 0.8);
  }
  shade(c, (down) => leaf(c, edges, down));
  c.restore();
  c.globalAlpha = whole;
  // the vein down its middle, from the stem
  c.beginPath();
  c.moveTo(-0.29, -0.0115);
  c.lineTo(0.25, -0.002);
  c.lineTo(0.25, 0.002);
  c.lineTo(-0.29, 0.0115);
  c.closePath();
  wash(c, k, "f", 1);
  rayFace(c, k, 0.376, "#f58a7c", 0.62);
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
  BOAT.forEach(([, , size], i) =>
    spark(c, ...stars[i], size * (0.92 + 0.12 * Math.sin(k.t * 1.7 + i * 2))),
  );
  c.fill();
}

const FINERY = { pot, petals, blossom, ice };
export { FINERY, POT, drawLace, drawSkate, drawStarRay, drawStars, thread, wash };

import { thread } from "./finery.js";

/* ---------- The body most fish share, and its fins ---------- */
// drawFish calls these with the canvas already scaled to a fish one long. `o` is how a kind looks
// and `k` holds what drawFish knows, as in finery.js.
const INK = "#1a1d38";
// The two curves of its outline, from the nose to the tail: over the back at -1, under the belly at 1
// `cut` makes it deeper or shallower than its height says: its back near the head and further
// along, then its belly. `waist` moves the deepest part towards the head or the tail.
const PLAIN = [1.12, 1.22, 1.04, 1.14];
const flank = (o, side) => {
  const cheek = o.cheek || (o.bill ? 0.36 : 0.42),
    waist = o.waist ?? -0.04,
    [a, b, d, e] = o.cut || PLAIN,
    stalk = o.stalk || 0.045;
  return side < 0
    ? [
        [noseOf(o), 0.005],
        [cheek, -o.h * a],
        [waist, -o.h * b],
        [-0.32, -stalk],
      ]
    : [
        [noseOf(o), 0.005],
        [cheek, o.h * d],
        [waist, o.h * e],
        [-0.32, stalk],
      ];
};
const noseOf = (o) => 0.5 + (o.bill || 0) * 0.06;
// over and under: how much of its height to keep above and below, for a slimmer one inside it
const outline = (c, o, over = 1, under = 1) => {
  const [nose, a, b, tail] = flank(o, -1),
    [, d, e, low] = flank(o, 1);
  c.moveTo(...nose);
  c.bezierCurveTo(a[0], a[1] * over, b[0], b[1] * over, ...tail);
  c.lineTo(...low);
  c.bezierCurveTo(e[0], e[1] * under, d[0], d[1] * under, ...nose);
  c.closePath();
};
const onCurve = ([a, b, d, e], t) => {
  const u = 1 - t;
  return [0, 1].map(
    (k) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * d[k] + t ** 3 * e[k],
  );
};
// Where its edge is at x: its back at -1, its belly at 1. The outline never changes, so each place is
// looked for once.
const edges = new WeakMap();
const edgeAt = (o, x, side) => {
  let known = edges.get(o);
  if (!known) edges.set(o, (known = [new Map(), new Map()]));
  known = known[side < 0 ? 0 : 1];
  if (!known.has(x)) known.set(x, findEdge(o, x, side));
  return known.get(x);
};
const findEdge = (o, x, side) => {
  const curve = flank(o, side);
  let a = 0,
    b = 1;
  for (let i = 0; i < 12; i++) {
    const t = (a + b) / 2;
    onCurve(curve, t)[0] > x ? (a = t) : (b = t);
  }
  return onCurve(curve, a)[1];
};
const backAt = (o, x) => edgeAt(o, x, -1);
// Lines on a fin have to show on a dark one too.
const rayColor = (color) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return r * 0.3 + g * 0.59 + b * 0.11 < 95 ? "#dfe6ff" : INK;
};
// Fill a fin and draw the rays that hold it up, fanned from one line to another. A small fish has
// no room for them.
const fin = (c, k, path, [ax, ay, bx, by], [dx, dy, ex, ey], n) => {
  c.fillStyle = k.C("f");
  c.beginPath();
  path();
  c.fill();
  if (k.flat || !k.rays) return;
  c.save();
  c.clip();
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    c.moveTo(ax + (bx - ax) * u, ay + (by - ay) * u);
    c.lineTo(dx + (ex - dx) * u, dy + (ey - dy) * u);
  }
  thread(c, rayColor(k.o.f), 0.0055, 0.19);
  c.restore();
};
// Its tail, from where it joins the body. `th` is how far it spreads.
function drawTail(c, o, th) {
  if (o.tail === "fork") {
    c.moveTo(0.03, -0.03);
    c.quadraticCurveTo(-0.08, -0.04, -0.2, -th);
    c.quadraticCurveTo(-0.13, 0, -0.2, th);
    c.quadraticCurveTo(-0.08, 0.04, 0.03, 0.03);
  } else if (o.tail === "lyre") {
    c.moveTo(0.03, -0.04);
    c.bezierCurveTo(-0.05, -0.05, -0.1, -th, -0.27, -th * 1.15);
    c.quadraticCurveTo(-0.1, -th * 0.3, -0.12, 0);
    c.quadraticCurveTo(-0.1, th * 0.3, -0.27, th * 1.15);
    c.bezierCurveTo(-0.1, th, -0.05, 0.05, 0.03, 0.04);
  } else if (o.tail === "shark") {
    c.moveTo(0.03, -0.03);
    c.lineTo(-0.22, -0.2);
    c.quadraticCurveTo(-0.1, -0.02, -0.14, 0.09);
    c.quadraticCurveTo(-0.05, 0.03, 0.03, 0.03);
  } else if (o.tail === "round") {
    c.moveTo(0.04, -0.04);
    c.bezierCurveTo(-0.05, -0.12, -0.19, -0.13, -0.19, 0);
    c.bezierCurveTo(-0.19, 0.13, -0.05, 0.12, 0.04, 0.04);
  } else if (o.tail === "veil") {
    // a fan far bigger than the fish, frilled at the edge
    c.moveTo(0.03, -0.04);
    c.quadraticCurveTo(-0.1, -th * 0.9, -0.38, -th * 2);
    for (let i = 1; i <= 4; i++) {
      const y = -th * 2 + i * th;
      c.quadraticCurveTo(-0.58, y - th * 0.5, -0.42 - (i % 2) * 0.05, y);
    }
    c.quadraticCurveTo(-0.1, th * 0.9, 0.03, 0.04);
  } else if (o.tail === "moon") {
    // thin and curved, for a fish that never stops
    c.moveTo(0.04, -0.028);
    c.quadraticCurveTo(-0.12, -0.05, -0.25, -th * 1.3);
    c.quadraticCurveTo(-0.1, -0.02, -0.25, th * 1.3);
    c.quadraticCurveTo(-0.12, 0.05, 0.04, 0.028);
  } else if (o.tail === "notch") {
    c.moveTo(0.03, -0.04);
    c.quadraticCurveTo(-0.08, -0.06, -0.18, -th * 0.86);
    c.quadraticCurveTo(-0.215, -th * 0.5, -0.155, 0);
    c.quadraticCurveTo(-0.215, th * 0.5, -0.18, th * 0.86);
    c.quadraticCurveTo(-0.08, 0.06, 0.03, 0.04);
  } else if (o.tail === "swallow") {
    c.moveTo(0.03, -0.035);
    c.quadraticCurveTo(-0.1, -0.05, -0.28, -th * 1.15);
    c.quadraticCurveTo(-0.17, -0.06, -0.075, 0);
    c.quadraticCurveTo(-0.17, 0.06, -0.28, th * 1.15);
    c.quadraticCurveTo(-0.1, 0.05, 0.03, 0.035);
  } else if (o.tail === "shard") {
    // broken glass
    c.moveTo(0.03, -0.035);
    for (const [x, y] of [
      [-0.17, -1.35],
      [-0.255, -0.75],
      [-0.15, -0.25],
      [-0.28, 0.12],
      [-0.17, 0.4],
      [-0.225, 1.2],
    ])
      c.lineTo(x, y * th);
    c.lineTo(0.03, 0.035);
  } else if (o.tail === "bolt") {
    // two forks of lightning
    c.moveTo(0.03, -0.04);
    for (const [x, y] of [
      [-0.11, -0.62],
      [-0.085, -0.8],
      [-0.27, -1.2],
      [-0.175, -0.68],
      [-0.2, -0.52],
      [-0.075, 0],
      [-0.2, 0.52],
      [-0.175, 0.68],
      [-0.27, 1.2],
      [-0.085, 0.8],
      [-0.11, 0.62],
    ])
      c.lineTo(x, y * th);
    c.lineTo(0.03, 0.04);
  } else {
    c.moveTo(0.03, -0.04);
    c.quadraticCurveTo(-0.08, -0.06, -0.17, -th * 0.8);
    c.quadraticCurveTo(-0.22, 0, -0.17, th * 0.8);
    c.quadraticCurveTo(-0.08, 0.06, 0.03, 0.04);
  }
}
// The fins on its back and under its belly
function drawFins(c, k) {
  const { o, h, w } = k;
  if (o.ears) pricked(c, k);
  if (o.dors === "spike") {
    fin(
      c,
      k,
      () => {
        c.moveTo(0.22, -h * 0.62);
        for (let i = 0; i < 5; i++) {
          const x = 0.16 - i * 0.085;
          c.lineTo(x, -h - 0.09 + i * 0.012 + w * 0.01);
          c.lineTo(x - 0.035, -h * 0.8 + i * 0.012);
        }
        c.lineTo(-0.24, -h * 0.25);
      },
      [0.15, -h * 0.6, -0.19, -h * 0.6],
      [0.16, -h - 0.09, -0.18, -h - 0.042],
      5,
    );
    under(c, k);
  } else if (o.dors === "sail") {
    fin(
      c,
      k,
      () => {
        c.moveTo(0.2, -h * 0.6);
        c.bezierCurveTo(0.14, -h - 0.22, -0.12, -h - 0.2, -0.2, -h * 0.8 - 0.06 + w * 0.02);
        c.lineTo(-0.16, -h * 0.4);
      },
      [0.13, -h * 0.6, -0.13, -h * 0.5],
      [0.12, -h - 0.22, -0.24, -h - 0.12],
      8,
    );
    under(c, k);
  } else if (o.dors === "long") {
    fin(
      c,
      k,
      () => {
        c.moveTo(0.2, -h * 0.62);
        c.quadraticCurveTo(0.08, -h - 0.1, -0.1, -h * 0.86 - 0.06);
        c.lineTo(-0.26, -h * 0.45 - 0.06 + w * 0.015);
        c.lineTo(-0.24, -h * 0.1);
      },
      [0.13, -h * 0.6, -0.2, -h * 0.2],
      [0.1, -h - 0.1, -0.31, -h * 0.5 - 0.09],
      10,
    );
    fin(
      c,
      k,
      () => {
        c.moveTo(0, h * 0.6);
        c.lineTo(-0.22, h * 0.5 + 0.09 - w * 0.015);
        c.lineTo(-0.24, h * 0.1);
      },
      [-0.03, h * 0.5, -0.2, h * 0.2],
      [-0.12, h * 0.6 + 0.09, -0.25, h * 0.5 + 0.09],
      5,
    );
  } else if (o.back) {
    for (const m of [-1, 1])
      fin(
        c,
        k,
        () => {
          c.moveTo(-0.1, m * h * 0.6);
          c.lineTo(-0.22, m * (h + 0.07));
          c.lineTo(-0.26, m * h * 0.2);
        },
        [-0.1, m * h * 0.5, -0.22, m * h * 0.3],
        [-0.19, m * (h + 0.09), -0.26, m * (h + 0.05)],
        5,
      );
  } else if (o.dors === "low") {
    // a low fin with a soft edge, and a small one near the tail
    fin(
      c,
      k,
      () => {
        c.moveTo(0.16, -h * 0.68);
        c.quadraticCurveTo(0.08, -h - 0.075, -0.02, -h * 0.94 - 0.045);
        c.quadraticCurveTo(-0.08, -h * 0.84 - 0.045, -0.125, -h * 0.7 - 0.05 + w * 0.01);
        c.quadraticCurveTo(-0.105, -h * 0.62, -0.12, -h * 0.4);
      },
      [0.12, -h * 0.6, -0.1, -h * 0.5],
      [0.07, -h - 0.075, -0.15, -h * 0.76 - 0.05],
      7,
    );
    c.beginPath();
    c.moveTo(-0.185, -h * 0.25);
    c.quadraticCurveTo(-0.215, -h * 0.42 - 0.07, -0.275, -h * 0.28 - 0.065 + w * 0.008);
    c.quadraticCurveTo(-0.25, -h * 0.2 - 0.02, -0.255, -h * 0.1);
    c.fill();
    under(c, k);
  } else if (o.dors) DORSALS[o.dors](c, k);
  else {
    fin(
      c,
      k,
      () => {
        c.moveTo(0.09, -h * 0.7);
        c.quadraticCurveTo(0.03, -h * 0.95 - 0.045, -0.06, -h - 0.08 + w * 0.01);
        c.quadraticCurveTo(-0.055, -h * 0.86, -0.1, -h * 0.55);
      },
      [0.06, -h * 0.6, -0.08, -h * 0.5],
      [-0.02, -h - 0.09, -0.09, -h - 0.06],
      5,
    );
    under(c, k);
  }
}
// The one under its belly, on those without a long one
function under(c, k) {
  const { o } = k,
    low = (x) => edgeAt(o, x, 1),
    tip = low(-0.17) + 0.058;
  fin(
    c,
    k,
    () => {
      c.moveTo(-0.05, low(-0.05) * 0.8);
      c.quadraticCurveTo(-0.1, low(-0.1) + 0.02, -0.18, tip);
      c.quadraticCurveTo(-0.155, tip - 0.04, -0.175, low(-0.175) * 0.5);
    },
    [-0.07, low(-0.07) * 0.7, -0.16, low(-0.16) * 0.7],
    [-0.13, tip + 0.01, -0.19, tip - 0.01],
    4,
  );
}
// A fin on its back from one place to another, with its tip at a third
function crest(c, k, from, to, tip, rise, n = 5, soft = 0.35) {
  const { o } = k,
    top = backAt(o, tip) - rise + k.w * 0.01,
    a = backAt(o, from) * 0.8,
    b = backAt(o, to) * 0.6;
  fin(
    c,
    k,
    () => {
      c.moveTo(from, a);
      c.quadraticCurveTo(from + (tip - from) * soft, top + rise * soft * 0.4, tip, top);
      c.quadraticCurveTo(to + (tip - to) * 0.5, top + rise * 0.7, to, b);
    },
    [from - 0.02, a, to + 0.02, b],
    [tip + 0.04, top - 0.01, tip - 0.02, top],
    n,
  );
}
// The small soft one some have near the tail
function nub(c, k) {
  const y = backAt(k.o, -0.23);
  c.fillStyle = k.C("f");
  c.beginPath();
  c.moveTo(-0.185, y * 0.7);
  c.quadraticCurveTo(-0.215, y - 0.052, -0.275, y - 0.03 + k.w * 0.008);
  c.quadraticCurveTo(-0.25, y - 0.005, -0.255, y * 0.4);
  c.fill();
}
// The ears of a cat
function pricked(c, k) {
  c.beginPath();
  for (const [x, lean] of [
    [0.29, 0.012],
    [0.195, -0.018],
  ]) {
    const y = backAt(k.o, x);
    c.moveTo(x + 0.04, y + 0.03);
    c.quadraticCurveTo(x + 0.03 + lean, y - 0.045, x + lean, y - 0.082);
    c.quadraticCurveTo(x - 0.03 + lean, y - 0.04, x - 0.045, y + 0.03);
  }
  c.fillStyle = k.C("f");
  c.fill();
}
// The kinds of fin that only one or two have
const DORSALS = {
  // Two apart from each other, and a row of small ones down to the tail
  twin(c, k) {
    const { o } = k;
    crest(c, k, 0.14, -0.0, 0.05, 0.095);
    crest(c, k, -0.06, -0.15, -0.12, 0.06, 4);
    under(c, k);
    if (!o.finlets) return;
    c.beginPath();
    for (let i = 0; i < 4; i++)
      for (const side of [-1, 1]) {
        const x = -0.185 - i * 0.034,
          y = edgeAt(o, x, side);
        c.moveTo(x + 0.014, y - side * 0.012);
        c.lineTo(x - 0.022, y + side * 0.026);
        c.lineTo(x - 0.012, y - side * 0.012);
      }
    c.fill();
  },
  // Small, and as far back as a herring's
  far(c, k) {
    crest(c, k, -0.0, -0.12, -0.09, 0.062, 4);
    nub(c, k);
    under(c, k);
  },
  // A tall one, and a long one below that trails like a skirt
  skirt(c, k) {
    const { o, w } = k,
      low = (x) => edgeAt(o, x, 1);
    crest(c, k, 0.1, -0.06, -0.05, 0.085);
    nub(c, k);
    fin(
      c,
      k,
      () => {
        c.moveTo(0.06, low(0.06) * 0.8);
        c.quadraticCurveTo(0.01, low(0) + 0.06, -0.05, low(-0.05) + 0.062);
        c.quadraticCurveTo(-0.14, low(-0.14) + 0.03, -0.275, 0.115 - w * 0.015);
        c.lineTo(-0.265, 0.03);
      },
      [0.03, low(0.03) * 0.8, -0.24, 0.04],
      [-0.03, low(-0.05) + 0.09, -0.31, 0.12],
      9,
    );
  },
  // One spiny and one soft, joined
  bass(c, k) {
    const { o, w } = k,
      up = (x, rise) => backAt(o, x) - rise;
    fin(
      c,
      k,
      () => {
        c.moveTo(0.2, up(0.2, -0.03));
        for (let i = 0; i < 4; i++) {
          const x = 0.15 - i * 0.055;
          c.lineTo(x, up(x, 0.085 - Math.abs(i - 1) * 0.012));
          c.lineTo(x - 0.026, up(x - 0.026, 0.028));
        }
        c.quadraticCurveTo(-0.1, up(-0.1, 0.12), -0.185, up(-0.185, 0.095) + w * 0.01);
        c.quadraticCurveTo(-0.215, up(-0.21, 0.03), -0.2, up(-0.2, -0.04));
      },
      [0.13, up(0.13, 0), -0.18, up(-0.18, 0)],
      [0.15, up(0.15, 0.09), -0.21, up(-0.21, 0.1)],
      8,
    );
    under(c, k);
  },
  // A roof over the lit window, with a chimney
  gable(c, k) {
    const { o } = k,
      ridge = backAt(o, 0) - 0.095;
    c.fillStyle = k.C("f");
    c.beginPath();
    c.rect(-0.095, ridge - 0.012, 0.036, 0.1);
    c.fill();
    fin(
      c,
      k,
      () => {
        c.moveTo(0.17, backAt(o, 0.17) + 0.012);
        c.lineTo(0, ridge);
        c.lineTo(-0.17, backAt(o, -0.17) + 0.012);
      },
      [0.1, ridge + 0.06, -0.1, ridge + 0.06],
      [0.1, ridge + 0.06, -0.1, ridge + 0.06],
      2,
    );
    under(c, k);
  },
  // Three peaks, with snow on them
  peaks(c, k) {
    const { o } = k,
      tops = [
        [0.105, 0.055],
        [0.005, 0.105],
        [-0.1, 0.065],
      ].map(([x, rise]) => [x, backAt(o, x) - rise]);
    c.fillStyle = k.C("f");
    c.beginPath();
    c.moveTo(0.175, backAt(o, 0.17) + 0.02);
    tops.forEach(([x, y], i) => {
      c.lineTo(x, y);
      const dip = x - [0.045, 0.06, 0.09][i];
      c.lineTo(dip, backAt(o, dip) - (i < 2 ? 0.022 : -0.03));
    });
    c.fill();
    if (!k.flat) {
      c.fillStyle = k.C("a");
      c.beginPath();
      for (const [x, y] of tops) {
        c.moveTo(x, y);
        c.lineTo(x + 0.03, y + 0.03);
        c.lineTo(x + 0.01, y + 0.025);
        c.lineTo(x - 0.004, y + 0.038);
        c.lineTo(x - 0.022, y + 0.026);
      }
      c.fill();
    }
    under(c, k);
  },
  // Broken glass again
  shard(c, k) {
    const { o } = k,
      up = (x, rise) => backAt(o, x) - rise,
      splinter = (points) => {
        c.fillStyle = k.C("f");
        c.beginPath();
        points.forEach((p) => c.lineTo(...p));
        c.closePath();
        c.fill();
        if (k.flat || !k.rays) return;
        // where the light changes across it
        c.save();
        c.clip();
        c.beginPath();
        c.moveTo(...points[0]);
        c.lineTo(...points[2]);
        c.lineTo(...points.at(-1));
        thread(c, "#fff", 0.007, 0.5);
        c.restore();
      };
    splinter([
      [0.16, up(0.16, -0.03)],
      [0.1, up(0.1, 0.05)],
      [0.0, up(0.0, 0.125)],
      [-0.03, up(-0.03, 0.045)],
      [-0.13, up(-0.13, 0.085)],
      [-0.12, up(-0.12, -0.03)],
    ]);
    const low = (x, drop) => edgeAt(o, x, 1) + drop;
    splinter([
      [0.02, low(0.02, -0.03)],
      [-0.06, low(-0.06, 0.03)],
      [-0.17, low(-0.17, 0.09)],
      [-0.17, low(-0.17, -0.03)],
    ]);
  },
  // Lightning along its back, and under it
  bolt(c, k) {
    const { o } = k;
    c.fillStyle = k.C("f");
    for (const side of [-1, 1]) {
      const at = (x, far) => [x, edgeAt(o, x, side) + side * far];
      c.beginPath();
      for (const p of side < 0
        ? [
            at(0.2, -0.03),
            at(0.07, 0.115),
            at(0.075, 0.045),
            at(-0.06, 0.125),
            at(-0.05, 0.055),
            at(-0.22, 0.11),
            at(-0.18, -0.03),
          ]
        : [at(0.03, -0.03), at(-0.09, 0.09), at(-0.085, 0.03), at(-0.23, 0.09), at(-0.18, -0.03)])
        c.lineTo(...p);
      c.fill();
    }
  },
  // The two bells of an alarm clock, and the hammer between them
  bells(c, k) {
    const { o } = k;
    for (const [x, turn] of [
      [0.105, 0.42],
      [-0.105, -0.5],
    ]) {
      c.save();
      c.translate(x, backAt(o, x));
      c.rotate(turn);
      c.fillStyle = k.C("f");
      c.beginPath();
      c.rect(-0.01, -0.04, 0.02, 0.06);
      c.arc(0, -0.03, 0.064, Math.PI, 0);
      c.fill();
      c.beginPath();
      c.arc(0, -0.095, 0.013, 0, Math.PI * 2);
      c.fill();
      if (!k.flat) {
        c.beginPath();
        c.arc(0, -0.03, 0.047, Math.PI * 1.12, Math.PI * 1.45);
        thread(c, "#fff", 0.01, 0.4);
      }
      c.restore();
    }
    const y = backAt(o, 0);
    c.beginPath();
    c.moveTo(0, y + 0.02);
    c.lineTo(k.w * 0.03, y - 0.07);
    thread(c, k.C("f"), 0.014);
    c.beginPath();
    c.arc(k.w * 0.03, y - 0.074, 0.017, 0, Math.PI * 2);
    c.fillStyle = k.C("f");
    c.fill();
    under(c, k);
  },
  // Moss in clumps, and what has come up in it
  grown(c, k) {
    const { o, w } = k,
      top = (x) => backAt(o, x);
    // stems first, each with two leaves
    c.beginPath();
    for (const [x, long, lean] of [
      [0.09, 0.09, 0.01],
      [-0.02, 0.105, -0.012],
      [-0.12, 0.1, -0.03],
    ]) {
      const y = top(x),
        tip = lean + w * 0.016;
      c.moveTo(x, y);
      c.quadraticCurveTo(x, y - long * 0.6, x + tip, y - long);
    }
    thread(c, k.C("f"), 0.011);
    c.fillStyle = k.C("f");
    c.beginPath();
    for (const [x, long] of [
      [0.09, 0.062],
      [-0.02, 0.075],
      [-0.125, 0.072],
    ])
      for (const m of [-1, 1]) {
        const y = top(x) - long;
        c.moveTo(x, y);
        c.quadraticCurveTo(x + m * 0.012, y - 0.03, x + m * 0.045, y - 0.03);
        c.quadraticCurveTo(x + m * 0.035, y + 0.002, x, y);
      }
    c.fill();
    c.fillStyle = k.C("a");
    c.beginPath();
    for (const [x, r] of [
      [0.21, 0.032],
      [0.15, 0.046],
      [0.075, 0.04],
      [0.005, 0.05],
      [-0.07, 0.042],
      [-0.14, 0.046],
      [-0.205, 0.032],
    ]) {
      c.moveTo(x + r, top(x) + 0.012);
      c.arc(x, top(x) + 0.012, r, 0, Math.PI * 2);
    }
    c.fill();
    under(c, k);
  },
};

// The beak of a parrotfish, in two halves that open when it breathes. In place of a mouth
function drawBeak(c, k) {
  const { o, gulp } = k;
  for (const m of [1, -1]) {
    c.save();
    c.translate(0.41, 0.02);
    c.rotate(m * (0.02 + gulp * 0.16));
    c.beginPath();
    if (m < 0) {
      c.moveTo(-0.004, 0.006);
      c.quadraticCurveTo(0.0, -0.055, 0.05, -0.075);
      c.bezierCurveTo(0.105, -0.06, 0.128, -0.01, 0.108, 0.034);
      c.quadraticCurveTo(0.09, 0.006, -0.004, 0.006);
    } else {
      c.moveTo(-0.004, 0.006);
      c.quadraticCurveTo(0.06, 0.0, 0.094, 0.016);
      c.quadraticCurveTo(0.082, 0.062, 0.03, 0.062);
      c.quadraticCurveTo(0.004, 0.05, -0.004, 0.006);
    }
    c.closePath();
    c.fillStyle = o.a;
    c.fill();
    thread(c, INK, 0.007, 0.4);
    c.restore();
  }
  c.beginPath();
  c.moveTo(0.452, -0.03);
  c.quadraticCurveTo(0.482, -0.032, 0.5, -0.008);
  thread(c, "#fff", 0.011, 0.7);
}
// The jaws of an old salmon, which hook towards each other. The lower one drops when it breathes.
function drawKype(c, k) {
  const { o, C, flat, gulp } = k,
    // where the snout leaves the brow, and which way the brow slopes there
    brow = 0.395,
    top = backAt(o, brow),
    slope = (backAt(o, brow + 0.01) - backAt(o, brow - 0.01)) / 0.02,
    snout = () => {
      c.beginPath();
      c.moveTo(brow, top);
      c.bezierCurveTo(brow + 0.06, top + 0.06 * slope, 0.538, -0.022, 0.531, 0.03);
    },
    low = edgeAt(o, 0.36, 1),
    whole = c.globalAlpha,
    // the same light and shade as on its body, carried on to the tip
    tint = (color, alpha) => {
      c.fillStyle = color;
      c.globalAlpha = whole * alpha;
      c.fill();
      c.globalAlpha = whole;
    };
  c.save();
  c.translate(0.385, 0.04);
  c.rotate(gulp * 0.16);
  c.translate(-0.385, -0.04);
  c.beginPath();
  c.moveTo(0.375, 0.036);
  c.quadraticCurveTo(0.44, 0.05, 0.487, 0.042);
  c.quadraticCurveTo(0.5, 0.036, 0.506, 0.03);
  c.quadraticCurveTo(0.53, 0.05, 0.5, 0.074);
  c.quadraticCurveTo(0.45, low - 0.006, 0.36, low);
  c.closePath();
  c.fillStyle = C("b");
  c.fill();
  if (!flat) {
    c.beginPath();
    c.moveTo(0.36, low * 0.86);
    c.quadraticCurveTo(0.45, low * 0.86 - 0.006, 0.517, 0.05);
    c.quadraticCurveTo(0.514, 0.064, 0.5, 0.074);
    c.quadraticCurveTo(0.45, low - 0.006, 0.36, low);
    tint(INK, 0.09);
  }
  c.restore();
  snout();
  c.quadraticCurveTo(0.52, 0.024, 0.497, 0.026);
  c.quadraticCurveTo(0.44, 0.04, 0.375, 0.036);
  c.closePath();
  c.fillStyle = C("c");
  c.fill();
  if (flat) return;
  snout();
  c.bezierCurveTo(0.53, -0.005, 0.46, top * 0.42, brow, top * 0.84);
  tint("#fff", 0.17);
  c.beginPath();
  c.moveTo(0.522, 0.027);
  c.quadraticCurveTo(0.515, 0.023, 0.497, 0.026);
  c.quadraticCurveTo(0.44, 0.04, 0.375, 0.036);
  thread(c, INK, 0.012, 0.6);
}
// The northern lights along its side: curtains that hang in folds, green at the hem and violet
// further up. They stir slowly.
function drawCurtains(c, k) {
  const { o, h, t } = k;
  for (const [from, to, y, rise, slow, alpha] of [
    [0.15, -0.36, -0.52, 0.5, 0.5, 0.5],
    [0.235, -0.36, -0.02, 0.85, 0.8, 1],
  ]) {
    const start = k.off(3),
      deep = k.vary(0.13, 0.05, 0.22),
      hem = (x) =>
        h * (y + deep * Math.sin(x * 21 + t * slow + start) + 0.05 * Math.sin(x * 47 - t * slow * 1.4)) +
        // it closes in with the body towards the tail
        Math.max(0, -0.12 - x) * -y * 0.1,
      whole = c.globalAlpha,
      n = 36,
      at = (i) => from + ((to - from) * i) / n,
      g = c.createLinearGradient(0, h * (y + 0.1), 0, h * (y - rise));
    g.addColorStop(0, o.a + "d0");
    g.addColorStop(0.35, o.a + "70");
    g.addColorStop(0.7, o.f + "80");
    g.addColorStop(1, o.f + "00");
    c.globalAlpha = whole * alpha;
    c.fillStyle = g;
    c.beginPath();
    for (let i = 0; i <= n; i++) c.lineTo(at(i), hem(at(i)));
    c.lineTo(to, -h * 1.4);
    // its near end leans back, along the gill
    c.lineTo(from - 0.13, -h * 1.4);
    c.quadraticCurveTo(from + 0.02, h * (y - 0.6), from, hem(from));
    c.fill();
    c.beginPath();
    for (let i = 0; i <= n; i++) c.lineTo(at(i), hem(at(i)));
    thread(c, o.a, 0.013);
    c.globalAlpha = whole;
  }
}
// A small bell on a long whisker. It swings, and shines a little.
function drawChime(c, k) {
  const { o, C, flat, lit, t, w } = k,
    swing = Math.sin(t * 2.6) * 0.16 + w * 0.1,
    x = 0.4 + swing * 0.06,
    y = 0.135;
  c.beginPath();
  c.moveTo(0.44, 0.04);
  c.bezierCurveTo(0.5, 0.075, 0.42, 0.09, x, y);
  thread(c, C("f"), 0.013);
  if (!flat) {
    const g = c.createRadialGradient(x, y + 0.04, 0, x, y + 0.04, 0.11);
    // The markings of a moonlit one are too dark to glow.
    const shine = lit ? o.b : o.a;
    g.addColorStop(0, shine + "90");
    g.addColorStop(1, shine + "00");
    c.fillStyle = g;
    c.fillRect(x - 0.11, y - 0.07, 0.22, 0.22);
  }
  c.save();
  c.translate(x, y);
  c.rotate(swing);
  c.fillStyle = C("f");
  c.beginPath();
  c.arc(Math.sin(t * 2.6 - 0.6) * 0.008, 0.078, 0.012, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = C("a");
  c.beginPath();
  c.moveTo(0, -0.008);
  c.bezierCurveTo(0.036, -0.004, 0.024, 0.04, 0.046, 0.068);
  c.quadraticCurveTo(0, 0.08, -0.046, 0.068);
  c.bezierCurveTo(-0.024, 0.04, -0.036, -0.004, 0, -0.008);
  c.fill();
  if (!flat) {
    c.beginPath();
    c.moveTo(-0.034, 0.054);
    c.quadraticCurveTo(0, 0.064, 0.034, 0.054);
    thread(c, o.f, 0.007, 0.8);
    c.beginPath();
    c.moveTo(-0.014, 0.012);
    c.lineTo(-0.017, 0.038);
    thread(c, "#fff", 0.008, 0.8);
  }
  c.restore();
}

export {
  backAt,
  drawBeak,
  drawChime,
  drawCurtains,
  drawFins,
  drawKype,
  drawTail,
  fin,
  flank,
  noseOf,
  onCurve,
  outline,
};

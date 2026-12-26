import { clamp, mix, rng, TAU } from "./util.js";
import { thread, wash } from "./finery.js";

/* ---------- One of each: pony, squid, crab, octopus, nautilus and flounder ---------- */
// drawFish calls these as it does the ones in creatures.js, with the canvas already scaled to a
// creature one long and what it knows in `k`.

const INK = "#1a1d38",
  BRASS = "#d9b765",
  DARK = { C: () => INK };
const oval = (c, x, y, a, b = a, turn = 0) => {
  c.moveTo(x + Math.cos(turn) * a, y + Math.sin(turn) * a);
  c.ellipse(x, y, a, b, turn, 0, TAU);
};
const fill = (c, color) => {
  c.fillStyle = color;
  c.fill();
};
const curve = (a, b, d, e, n = 14) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      u = 1 - t;
    return [0, 1].map(
      (k) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * d[k] + t ** 3 * e[k],
    );
  });
// The two sides of a line of points. `wide` is half its thickness at each, from 0 to 1 along it.
const sides = (points, wide) => {
  const last = points.length - 1,
    out = (m) =>
      points.map(([x, y], i) => {
        const [ax, ay] = points[Math.max(0, i - 1)],
          [bx, by] = points[Math.min(last, i + 1)],
          long = Math.hypot(bx - ax, by - ay) || 1,
          r = wide(i / last) * m;
        return [x - ((by - ay) / long) * r, y + ((bx - ax) / long) * r];
      });
  return [out(-1), out(1)];
};
const limb = (c, points, wide) => {
  const [a, b] = sides(points, wide),
    [x, y] = points.at(-1),
    end = Math.max(0.002, wide(1));
  // Each point pulls the edge towards it, so the curve has no corners.
  const along = (side) => {
    for (let i = 1; i < side.length - 1; i++) {
      const [px, py] = side[i],
        [qx, qy] = side[i + 1];
      c.quadraticCurveTo(px, py, (px + qx) / 2, (py + qy) / 2);
    }
    c.lineTo(...side.at(-1));
  };
  c.moveTo(...a[0]);
  along(a);
  b.reverse();
  c.lineTo(...b[0]);
  along(b);
  c.closePath();
  c.moveTo(x + end, y);
  c.arc(x, y, end, 0, TAU);
};
const grin = (c, k, x, y, wide, deep) => {
  c.beginPath();
  c.moveTo(x - wide, y);
  c.quadraticCurveTo(x, y + deep + k.gulp * 0.03, x + wide, y);
  if (k.gulp > 0.02) wash(c, DARK, "", 0.7);
  thread(c, INK, 0.012, 0.6);
};
const blush = (c, k, color, spots) => {
  c.beginPath();
  for (const [x, y] of spots) oval(c, x, y, 0.026, 0.016);
  wash(c, k, color, 0.45);
};

/* ----- Sea Pony ----- */
// Down its back from the neck, and on round the curl of its tail
const SPINE = [
  ...curve([0.0, -0.27], [-0.14, -0.1], [0.1, 0.04], [-0.005, 0.2], 16),
  ...curve([-0.005, 0.2], [-0.035, 0.26], [-0.022, 0.31], [-0.01, 0.35], 6).slice(1),
  ...Array.from({ length: 22 }, (_, i) => {
    const u = (i + 1) / 22,
      a = Math.PI - u * TAU * 1.4,
      r = 0.088 * (1 - u * 0.78);
    return [0.078 + Math.cos(a) * r, 0.35 + Math.sin(a) * r];
  }),
];
const girth = (u) =>
  u < 0.36
    ? 0.058 + 0.044 * Math.sin((u / 0.36) * Math.PI * 0.92)
    : 0.0665 * (1 - (u - 0.36) / 0.64) ** 1.5 + 0.01;
const [BEHIND, AHEAD] = (() => {
  const [a, b] = sides(SPINE, girth);
  return a[4][0] < b[4][0] ? [a, b] : [b, a];
})();
function drawPony(c, k) {
  const { o, C, flat, t, w, pose } = k,
    across = (i, v) => [0, 1].map((n) => BEHIND[i][n] + (AHEAD[i][n] - BEHIND[i][n]) * v);
  // The fin on its back does all the work, so it never rests.
  const flutter = pose ? Math.sin(t * 21) * 0.5 : w,
    root = [
      [-0.085, -0.08],
      [-0.05, 0.075],
    ],
    tips = [
      [-0.17, -0.105 + flutter * 0.03],
      [-0.225, -0.05 + flutter * 0.045],
      [-0.232, 0.02 + flutter * 0.05],
      [-0.185, 0.085 + flutter * 0.03],
    ];
  c.beginPath();
  c.moveTo(...root[0]);
  c.lineTo(...tips[0]);
  for (let i = 1; i < 4; i++)
    c.quadraticCurveTo(
      (tips[i - 1][0] + tips[i][0]) / 2 + 0.012,
      (tips[i - 1][1] + tips[i][1]) / 2,
      ...tips[i],
    );
  c.lineTo(...root[1]);
  c.closePath();
  fill(c, C("f"));
  if (!flat) {
    c.beginPath();
    for (let i = 0; i < 7; i++) {
      const u = i / 6,
        n = Math.min(2, Math.floor(u * 3)),
        v = u * 3 - n;
      const x = -0.08 + u * 0.03,
        y = -0.07 + u * 0.14;
      c.moveTo(x, y);
      c.lineTo(
        x + (tips[n][0] + (tips[n + 1][0] - tips[n][0]) * v - x) * 0.86,
        y + (tips[n][1] + (tips[n + 1][1] - tips[n][1]) * v - y) * 0.86,
      );
    }
    thread(c, INK, 0.006, 0.22);
  }
  // small knobs where its rings meet its back
  c.beginPath();
  for (let i = 2; i < 34; i += 2) {
    const [x, y] = BEHIND[i],
      r = 0.017 - i * 0.00034;
    oval(c, x, y, r);
  }
  fill(c, C("f"));
  c.beginPath();
  limb(c, SPINE, girth);
  fill(c, C("c"));
  if (!flat) {
    // a pale front, and a ring for every knob
    c.beginPath();
    for (let i = 1; i < 30; i++) c.lineTo(...across(i, 0.6));
    for (let i = 29; i > 0; i--) c.lineTo(...across(i, 1));
    fill(c, o.b);
    c.beginPath();
    for (let i = 2; i < 36; i += 2) {
      c.moveTo(...across(i, 0));
      c.quadraticCurveTo(...across(Math.min(i + 1, 37), 0.55), ...across(i, 1));
    }
    thread(c, o.a, 0.008, 0.6);
  }
  // a crown, as all of them have
  c.beginPath();
  c.moveTo(-0.075, -0.335);
  for (const [x, y, a, b] of [
    [-0.115, -0.42, -0.055, -0.39],
    [-0.065, -0.475, -0.02, -0.405],
    [0.005, -0.5, 0.03, -0.41],
    [0.07, -0.475, 0.085, -0.375],
  ]) {
    c.lineTo(x, y);
    c.lineTo(a, b);
  }
  fill(c, C("f"));
  // its head, and a snout that widens at the end
  c.beginPath();
  c.moveTo(-0.085, -0.29);
  c.bezierCurveTo(-0.11, -0.4, 0.05, -0.45, 0.115, -0.365);
  c.quadraticCurveTo(0.14, -0.325, 0.225, -0.302);
  c.quadraticCurveTo(0.262, -0.305, 0.272, -0.28);
  c.quadraticCurveTo(0.278, -0.245, 0.25, -0.232);
  c.quadraticCurveTo(0.226, -0.24, 0.205, -0.25);
  c.quadraticCurveTo(0.12, -0.25, 0.075, -0.225);
  c.bezierCurveTo(0.01, -0.2, -0.07, -0.21, -0.085, -0.29);
  c.closePath();
  fill(c, C("c"));
  if (!flat) {
    c.beginPath();
    c.moveTo(0.262, -0.252);
    c.quadraticCurveTo(0.25, -0.246 + k.gulp * 0.012, 0.236, -0.258);
    thread(c, INK, 0.01, 0.6);
    c.beginPath();
    for (const x of [0.15, 0.172, 0.194]) {
      c.moveTo(x, -0.318 + (x - 0.15) * 0.3);
      c.lineTo(x - 0.006, -0.262);
    }
    thread(c, o.a, 0.008, 0.5);
    blush(c, k, "f", [[0.09, -0.268]]);
    c.beginPath();
    c.moveTo(-0.052, -0.37);
    c.quadraticCurveTo(0.0, -0.408, 0.062, -0.388);
    thread(c, o.b, 0.014, 0.7);
  }
  // a small fin behind its cheek
  c.beginPath();
  c.moveTo(-0.005, -0.275);
  c.quadraticCurveTo(-0.05, -0.31 + flutter * 0.02, -0.075, -0.27 + flutter * 0.02);
  c.quadraticCurveTo(-0.065, -0.225, -0.005, -0.255);
  wash(c, k, "f", 0.9);
  k.eye(0.045, -0.33, 0.036);
}

/* ----- Velvet Squid ----- */
// A white glove, for shaking hands
function glove(c, k, x, y, turn) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.beginPath();
  c.moveTo(-0.022, -0.018);
  c.bezierCurveTo(0.0, -0.036, 0.045, -0.034, 0.052, -0.006);
  c.bezierCurveTo(0.054, 0.018, 0.02, 0.026, -0.022, 0.018);
  c.closePath();
  c.moveTo(0.0, -0.022);
  c.quadraticCurveTo(0.006, -0.052, 0.024, -0.046);
  c.quadraticCurveTo(0.03, -0.03, 0.022, -0.018);
  c.closePath();
  fill(c, k.flat ? k.C("f") : "#fdf8f4");
  if (!k.flat) {
    thread(c, INK, 0.005, 0.3);
    c.beginPath();
    c.moveTo(0.05, -0.006);
    c.lineTo(0.026, -0.004);
    c.moveTo(0.044, 0.01);
    c.lineTo(0.024, 0.008);
    thread(c, INK, 0.005, 0.3);
    c.beginPath();
    c.moveTo(-0.02, -0.022);
    c.lineTo(-0.02, 0.022);
    thread(c, k.o.a, 0.012);
  }
  c.restore();
}
// More spots, for a squid with small ones
const SPRINKLED = [
  [-0.41, -0.02, 0.008],
  [-0.34, 0.045, 0.01],
  [-0.27, 0.005, 0.009],
  [-0.25, -0.075, 0.009],
  [-0.2, 0.0, 0.008],
  [-0.13, -0.075, 0.01],
  [-0.1, 0.095, 0.009],
  [-0.11, 0.045, 0.008],
  [-0.03, 0.01, 0.01],
];
function drawSquid(c, k) {
  const { o, C, flat, t, w, power, pose } = k,
    trail = pose ? 1 - 0.5 * Math.min(1, power) : 1;
  if (pose) c.scale(1 + 0.07 * power, 1 - 0.09 * power);
  // its arms, and two longer ones that are always ready to be polite
  const arm = (i, long, wide, spread) => {
    const y = i * 0.024,
      sway = Math.sin(t * 3 + i * 1.3);
    return curve(
      [0.13, y],
      [0.22, y + (i * 0.012 + sway * 0.015) * trail],
      [0.13 + long * 0.7, (i * spread + sway * 0.03) * trail],
      [0.13 + long, (i * spread * 1.12 + Math.sin(t * 3 + i * 1.3 + 1) * 0.03) * trail],
      10,
    );
  };
  c.beginPath();
  for (const i of [-3, -2, -1, 0, 1, 2, 3])
    limb(c, arm(i, 0.265 - Math.abs(i) * 0.022, 1, 0.042), (u) => 0.021 * (1 - u * 0.78));
  fill(c, C("f"));
  for (const i of [-1, 1]) {
    const reach = arm(i * 2.1, 0.325, 1, 0.068),
      [ax, ay] = reach.at(-2),
      [bx, by] = reach.at(-1);
    c.beginPath();
    limb(c, reach, () => 0.0115);
    fill(c, C("f"));
    glove(c, k, bx, by, Math.atan2(by - ay, bx - ax));
  }
  // two soft fins at the far end
  for (const m of [-1, 1]) {
    const lift = w * 0.05;
    c.beginPath();
    c.moveTo(-0.5, 0);
    c.bezierCurveTo(-0.46, m * (0.13 + lift), -0.36, m * (0.225 + lift), -0.275, m * (0.19 + lift));
    c.quadraticCurveTo(-0.22, m * 0.15, -0.19, m * 0.08);
    c.closePath();
    fill(c, C("f"));
    if (flat) continue;
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const u = i / 5;
      c.moveTo(-0.42 + u * 0.18, m * 0.05);
      c.lineTo(-0.455 + u * 0.215, m * (0.105 + Math.sin(u * 2.4 + 0.3) * 0.1 + lift));
    }
    thread(c, "#ffd9e4", 0.006, 0.28);
  }
  const mantle = () => {
    c.beginPath();
    c.moveTo(-0.5, 0);
    c.bezierCurveTo(-0.32, -0.17, 0.0, -0.155, 0.17, -0.085);
    c.quadraticCurveTo(0.225, 0, 0.17, 0.085);
    c.bezierCurveTo(0.0, 0.155, -0.32, 0.17, -0.5, 0);
    c.closePath();
  };
  mantle();
  fill(c, C("c"));
  if (!flat) {
    c.save();
    c.clip();
    // the nap of the velvet: light along the top, dark below
    c.beginPath();
    c.moveTo(-0.5, 0.02);
    c.bezierCurveTo(-0.3, 0.12, 0.0, 0.1, 0.2, 0.04);
    c.lineTo(0.2, 0.3);
    c.lineTo(-0.5, 0.3);
    wash(c, k, "f", 0.4);
    c.beginPath();
    c.moveTo(-0.42, -0.045);
    c.bezierCurveTo(-0.28, -0.12, -0.12, -0.12, -0.02, -0.098);
    c.bezierCurveTo(-0.12, -0.082, -0.28, -0.075, -0.42, -0.045);
    wash(c, k, "b", 0.6);
    // where its coat ends and its head begins
    c.beginPath();
    c.moveTo(0.022, -0.2);
    c.quadraticCurveTo(0.06, 0, 0.022, 0.2);
    thread(c, k.o.f, 0.016, 0.9);
    c.restore();
    const spot = k.vary(1, 0.7, 2),
      // the more there are the smaller they are
      extra = k.dressed && spot < 1.3 ? SPRINKLED : [];
    c.beginPath();
    for (const [x, y, r] of [
      ...extra,
      [-0.37, 0.01, 0.01],
      [-0.3, -0.03, 0.014],
      [-0.235, 0.03, 0.012],
      [-0.19, -0.045, 0.011],
      [-0.12, 0.0, 0.015],
      [-0.07, 0.06, 0.01],
      [-0.055, -0.055, 0.011],
      [-0.3, 0.06, 0.009],
      [-0.165, 0.08, 0.01],
    ])
      oval(c, x + k.off(0.018), y + k.off(0.014), r * spot * (1 + k.off(0.25)));
    wash(c, k, "a", 0.95);
    // a bow tie
    c.beginPath();
    for (const m of [-1, 1]) {
      c.moveTo(0.043, 0.095);
      c.quadraticCurveTo(0.043 + m * 0.02, 0.07, 0.043 + m * 0.052, 0.062);
      c.quadraticCurveTo(0.043 + m * 0.06, 0.095, 0.043 + m * 0.052, 0.128);
      c.quadraticCurveTo(0.043 + m * 0.02, 0.12, 0.043, 0.095);
    }
    wash(c, k, "a", 1);
    thread(c, INK, 0.005, 0.3);
    c.beginPath();
    oval(c, 0.043, 0.095, 0.014, 0.017);
    fill(c, o.b);
    thread(c, INK, 0.005, 0.3);
    grin(c, k, 0.145, 0.03, 0.02, 0.02);
    blush(c, k, "b", [[0.098, 0.04]]);
  }
  k.eye(0.1, -0.02, 0.042);
}

/* ----- Biscuit Crab ----- */
// A round biscuit with a crimped edge, and a bite out of one side of it
const BAKED = (() => {
  const points = [],
    n = 26;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      b = ((i + 1) / n) * TAU,
      mid = (a + b) / 2;
    if (a > 0.62 && b < 1.36) continue;
    points.push([a, mid, b]);
  }
  return points;
})();
const rimOf = (a, far) => [Math.cos(a) * 0.285 * far, 0.04 + Math.sin(a) * 0.195 * far];
function biscuit(c) {
  c.beginPath();
  // it starts just after the bite and ends just before it
  const from = BAKED.findIndex(([a], i) => i && a - BAKED[i - 1][2] > 0.1),
    round = [...BAKED.slice(from), ...BAKED.slice(0, from)];
  c.moveTo(...rimOf(round[0][0], 1));
  for (const [, mid, b] of round) c.quadraticCurveTo(...rimOf(mid, 1.09), ...rimOf(b, 1));
  // three small teeth
  for (const [x, y, ex, ey] of [
    [0.19, 0.105, 0.165, 0.145],
    [0.13, 0.115, 0.115, 0.17],
    [0.062, 0.16, ...rimOf(round[0][0], 1)],
  ])
    c.quadraticCurveTo(x, y, ex, ey);
  c.closePath();
}
function drawCrab(c, k) {
  const { o, C, flat, t, gulp } = k,
    s = Math.sin(t * 7);
  // three legs to a side, with a pointed foot on each
  c.beginPath();
  for (const m of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const step = Math.sin(t * 7 + i * 2 + m) * 0.025,
        knee = [m * (0.375 + i * 0.012 - (i === 2) * 0.05), 0.0 + i * 0.078 + step],
        foot = [m * (0.455 - i * 0.05), 0.205 + i * 0.038 + step];
      limb(c, [[m * 0.2, 0.06 + i * 0.03], knee], (u) => 0.025 - u * 0.004);
      limb(c, [knee, foot], (u) => 0.021 - u * 0.016);
    }
  fill(c, C("f"));
  for (const m of [-1, 1]) {
    c.beginPath();
    limb(
      c,
      curve(
        [m * 0.2, -0.02],
        [m * 0.36, -0.03],
        [m * 0.4, -0.08],
        [m * 0.345, -0.16 + s * m * 0.012],
        8,
      ),
      (u) => 0.024 + u * 0.006,
    );
    fill(c, C("f"));
    // It snips now and then.
    c.save();
    c.translate(m * 0.345, -0.2 + s * m * 0.012);
    c.scale(m, 1);
    c.rotate(-0.12);
    c.beginPath();
    c.moveTo(-0.05, 0.05);
    c.bezierCurveTo(-0.115, 0.01, -0.11, -0.11, -0.03, -0.142);
    c.quadraticCurveTo(-0.045, -0.08, 0.0, -0.03);
    c.lineTo(0.055, 0.03);
    c.quadraticCurveTo(0.01, 0.075, -0.05, 0.05);
    fill(c, C("f"));
    if (!flat) {
      c.beginPath();
      c.moveTo(-0.082, -0.01);
      c.quadraticCurveTo(-0.088, -0.065, -0.058, -0.1);
      thread(c, o.b, 0.013, 0.55);
    }
    c.translate(0.03, 0.02);
    c.rotate(0.12 - gulp * 0.45 + 0.1);
    c.beginPath();
    c.moveTo(-0.045, 0.005);
    c.quadraticCurveTo(-0.005, -0.045, 0.012, -0.125);
    c.bezierCurveTo(0.075, -0.09, 0.075, -0.01, 0.025, 0.03);
    c.closePath();
    fill(c, C("f"));
    c.restore();
  }
  // its eyes, up on stalks
  c.beginPath();
  for (const m of [-1, 1])
    limb(
      c,
      [
        [m * 0.075, -0.08],
        [m * 0.09, -0.21],
      ],
      (u) => 0.017 - u * 0.005,
    );
  fill(c, C("f"));
  biscuit(c);
  fill(c, C("c"));
  if (!flat) {
    c.save();
    c.clip();
    // slightly burnt at the edges, in two steps
    biscuit(c);
    thread(c, o.f, 0.085, 0.28);
    thread(c, o.f, 0.04, 0.5);
    c.beginPath();
    c.ellipse(-0.045, -0.02, 0.17, 0.085, -0.12, 0, TAU);
    wash(c, k, "b", 0.6);
    c.restore();
    // a ring pressed into it, and holes in rows
    const hole = k.vary(0.0125, 0.008, 0.021),
      gone = k.count(9, 0, 8);
    c.beginPath();
    for (const [x, y] of [
      [-0.075, -0.065],
      [0.0, -0.075],
      [0.075, -0.065],
      [-0.15, -0.012],
      [0.15, -0.012],
      [-0.195, 0.055],
      [0.195, 0.045],
      [-0.165, 0.12],
      [-0.095, 0.168],
    ].filter((_, i) => i !== gone && i !== gone + 4))
      oval(c, x + k.off(0.011), y + k.off(0.009), hole);
    wash(c, k, "a", 0.9);
    // sugar on top
    c.beginPath();
    for (const [sx, sy, lie] of [
      [-0.11, -0.04, 0.5],
      [0.04, -0.035, -0.6],
      [-0.03, -0.045, 1.2],
      [0.115, 0.0, 0.2],
      [-0.2, 0.0, -0.3],
      [0.11, -0.05, 0.9],
    ]) {
      const x = sx + k.off(0.025),
        y = sy + k.off(0.018),
        a = lie + k.off(1.5);
      c.moveTo(x - Math.cos(a) * 0.009, y - Math.sin(a) * 0.009);
      c.lineTo(x + Math.cos(a) * 0.009, y + Math.sin(a) * 0.009);
    }
    thread(c, "#fffdf0", 0.009, 0.9);
    grin(c, k, -0.01, 0.075, 0.042, 0.042);
    blush(c, k, "f", [
      [-0.09, 0.062],
      [0.07, 0.062],
    ]);
    // It leaves crumbs.
    c.beginPath();
    for (const [i, x, y, r] of [
      [0, 0.15, 0.225, 0.014],
      [1, 0.195, 0.268, 0.009],
      [2, 0.105, 0.285, 0.01],
      [3, 0.16, 0.32, 0.007],
    ])
      oval(c, x, y + Math.sin(t * 2 + i) * 0.006, r, r * 0.8, i);
    wash(c, k, "c", 1);
  }
  k.eye(-0.09, -0.22, 0.038);
  k.eye(0.09, -0.22, 0.038);
}

/* ----- Keyhole Octopus ----- */
function drawOcto(c, k) {
  const { o, C, flat, t, power, pose } = k,
    // A jet stretches the head and draws the arms together.
    trail = pose ? 1 - 0.45 * Math.min(1, power) : 1;
  if (pose) c.scale(1 - 0.06 * power, 1 + 0.08 * power);
  const arms = [-3, -1.9, -0.75, 0.75, 1.9].map((n, i) => {
    const u = n / 3,
      m = Math.sign(u),
      sway = Math.sin(t * 2.4 + i * 1.1) * 0.03 * trail,
      far = u * 0.4 * trail + sway,
      down = 0.4 - Math.abs(u) * 0.12;
    return [
      ...curve(
        [u * 0.13, 0.0],
        [u * 0.2, 0.15],
        [u * 0.19 * trail + sway, down - 0.06],
        [far, down],
        10,
      ),
      // the tip curls up
      ...curve(
        [far, down],
        [far + m * 0.045, down + 0.012],
        [far + m * 0.062, down - 0.045],
        [far + m * 0.028, down - 0.05],
        6,
      ).slice(1),
    ];
  });
  const thin = (u) => 0.037 * (1 - u * 0.8);
  // the back ones first, a little darker
  for (const [i, dark] of [
    [2, 1],
    [3, 1],
    [1, 0],
    [4, 0],
    [0, 0],
  ]) {
    c.beginPath();
    limb(c, arms[i], thin);
    fill(c, C("f"));
    if (flat) continue;
    if (dark) wash(c, DARK, "", 0.14);
    // suckers down the inside
    const inside = sides(arms[i], (u) => thin(u) * 0.42)[arms[i].at(-1)[0] < 0 ? 0 : 1];
    c.beginPath();
    for (let n = 3; n < 15; n++) oval(c, ...inside[n], thin(n / 16) * 0.3);
    wash(c, k, "b", dark ? 0.55 : 0.8);
  }
  // One arm holds up the key to somewhere.
  const lift = Math.sin(t * 1.7) * 0.012,
    held = curve([0.11, 0.0], [0.24, 0.17], [0.43, 0.1], [0.335, -0.045 + lift], 14);
  c.save();
  c.translate(0.335, -0.09 + lift);
  c.rotate(0.22 + lift * 3);
  c.beginPath();
  c.arc(0, 0.045, 0.036, 0, TAU);
  c.moveTo(0, 0.01);
  c.lineTo(0, -0.115);
  c.moveTo(0, -0.106);
  c.lineTo(0.04, -0.106);
  c.moveTo(0, -0.07);
  c.lineTo(0.03, -0.07);
  thread(c, flat ? C("f") : BRASS, 0.02);
  c.restore();
  c.beginPath();
  limb(c, held, (u) => 0.036 * (1 - u * 0.62));
  oval(c, 0.32, -0.045 + lift, 0.03, 0.016, -0.3);
  fill(c, C("f"));
  if (!flat) {
    const inside = sides(held, (u) => 0.014 * (1 - u * 0.6))[0];
    c.beginPath();
    for (let n = 4; n < 14; n++) oval(c, ...inside[n], 0.0105 - n * 0.0004);
    wash(c, k, "b", 0.8);
  }
  const head = () => {
    c.beginPath();
    c.moveTo(-0.185, 0.085);
    c.bezierCurveTo(-0.17, -0.06, -0.3, -0.18, -0.2, -0.34);
    c.bezierCurveTo(-0.1, -0.48, 0.12, -0.48, 0.21, -0.34);
    c.bezierCurveTo(0.3, -0.18, 0.17, -0.06, 0.185, 0.085);
    // the skin between its arms
    c.quadraticCurveTo(0.12, 0.07, 0.09, 0.12);
    c.quadraticCurveTo(0.045, 0.075, 0, 0.125);
    c.quadraticCurveTo(-0.045, 0.075, -0.09, 0.12);
    c.quadraticCurveTo(-0.12, 0.07, -0.185, 0.085);
    c.closePath();
  };
  head();
  fill(c, C("c"));
  if (!flat) {
    c.save();
    c.clip();
    c.beginPath();
    c.moveTo(0.12, -0.5);
    c.bezierCurveTo(0.24, -0.25, 0.1, -0.08, 0.13, 0.15);
    c.lineTo(0.4, 0.15);
    c.lineTo(0.4, -0.5);
    wash(c, k, "f", 0.32);
    c.restore();
    c.beginPath();
    oval(c, -0.1, -0.35, 0.07, 0.034, -0.55);
    wash(c, k, "b", 0.55);
    const spot = k.vary(1, 0.7, 1.9);
    c.beginPath();
    for (const [x, y, r] of [
      ...(k.dressed && spot < 1.3
        ? [
            [-0.06, -0.395, 0.011],
            [0.15, -0.33, 0.01],
            [0.13, -0.245, 0.009],
            [-0.12, -0.24, 0.011],
            [-0.09, -0.18, 0.009],
            [-0.15, -0.31, 0.009],
            [0.15, -0.165, 0.01],
          ]
        : []),
      [-0.175, -0.24, 0.015],
      [-0.15, -0.17, 0.011],
      [-0.195, -0.29, 0.01],
      [0.17, -0.2, 0.014],
      [0.185, -0.28, 0.011],
      [0.145, -0.13, 0.01],
      [0.12, -0.385, 0.011],
      [-0.135, -0.105, 0.009],
    ])
      oval(c, x + k.off(0.01), y + k.off(0.018), r * spot * (1 + k.off(0.2)));
    wash(c, k, "a", 0.9);
    // the lock it is named for: a brass plate, two screws and the hole
    c.beginPath();
    c.moveTo(0.022, -0.355);
    c.bezierCurveTo(0.08, -0.36, 0.098, -0.3, 0.075, -0.255);
    c.bezierCurveTo(0.062, -0.215, 0.085, -0.18, 0.022, -0.142);
    c.bezierCurveTo(-0.041, -0.18, -0.018, -0.215, -0.031, -0.255);
    c.bezierCurveTo(-0.054, -0.3, -0.036, -0.36, 0.022, -0.355);
    c.closePath();
    fill(c, BRASS);
    thread(c, INK, 0.007, 0.35);
    c.beginPath();
    oval(c, 0.022, -0.334, 0.007);
    oval(c, 0.022, -0.166, 0.007);
    wash(c, DARK, "", 0.4);
    c.beginPath();
    oval(c, 0.022, -0.276, 0.027);
    c.moveTo(0.022, -0.276);
    c.lineTo(0.044, -0.194);
    c.lineTo(0.0, -0.194);
    c.closePath();
    fill(c, "#4a2230");
    grin(c, k, 0.005, 0.012, 0.024, 0.024);
    blush(c, k, "b", [
      [-0.118, 0.008],
      [0.128, 0.008],
    ]);
  }
  k.eye(-0.075, -0.045, 0.044);
  k.eye(0.085, -0.045, 0.044);
}

/* ----- Compass Nautilus ----- */
const SHELL = [-0.06, 0];
// How far its shell has wound in, from the mouth of it at 0
const wind = (u, size = 1) => {
  const a = 0.35 - u * TAU * 1.18,
    r = 0.335 * Math.exp(-u * 1.28) * size;
  return [SHELL[0] + Math.cos(a) * r, SHELL[1] + Math.sin(a) * r];
};
function drawNaut(c, k) {
  const { o, C, flat, t, power, pose } = k,
    stir = pose ? 0.6 + power : 1;
  // ever so many arms
  const arms = Array.from({ length: 8 }, (_, i) => {
    const y = 0.035 + i * 0.019,
      sway = Math.sin(t * 3 + i) * 0.022 * stir;
    return curve(
      [0.19, y],
      [0.29, y - 0.02 + i * 0.006],
      [0.36, 0.0 + i * 0.026 + sway * 0.5],
      [0.45 - Math.abs(i - 2) * 0.017, -0.005 + i * 0.037 + sway],
      8,
    );
  });
  arms.forEach((arm, i) => {
    c.beginPath();
    limb(c, arm, (u) => 0.016 * (1 - u * 0.7));
    fill(c, C("f"));
    if (!flat && i % 2) wash(c, DARK, "", 0.13);
  });
  c.beginPath();
  c.ellipse(0.19, 0.065, 0.115, 0.13, 0.4, 0, TAU);
  fill(c, C("f"));
  const shell = () => {
    c.beginPath();
    c.moveTo(0.275, -0.03);
    c.bezierCurveTo(0.26, -0.36, -0.12, -0.44, -0.3, -0.2);
    c.bezierCurveTo(-0.46, 0.04, -0.3, 0.33, -0.04, 0.33);
    c.bezierCurveTo(0.12, 0.33, 0.185, 0.2, 0.13, 0.085);
    c.quadraticCurveTo(0.2, 0.045, 0.275, -0.03);
    c.closePath();
  };
  shell();
  fill(c, C("c"));
  if (!flat) {
    c.save();
    c.clip();
    // paler where it is newest
    c.beginPath();
    c.moveTo(0.3, -0.04);
    c.bezierCurveTo(0.08, 0.05, 0.12, 0.26, -0.14, 0.36);
    c.lineTo(0.3, 0.4);
    wash(c, k, "b", 0.65);
    // flames of color, each widest at the edge
    const n = k.count(9, 6, 13),
      gap = 4.23 / n;
    for (let i = 0; i < n; i++) {
      const a = 2.25 + i * gap,
        wide = (gap - 0.47) * 0.55 + k.off(0.05),
        at = (turn, far) => [SHELL[0] + Math.cos(a + turn) * far, Math.sin(a + turn) * far];
      c.beginPath();
      c.moveTo(...at(0, 0.165));
      c.quadraticCurveTo(...at(0.07, 0.27), ...at(0.13, 0.42));
      c.lineTo(...at(0.37 + wide, 0.42));
      c.quadraticCurveTo(...at(0.2 + wide / 2, 0.27), ...at(0, 0.165));
      fill(c, o.a);
    }
    // shade underneath, light on top
    c.beginPath();
    c.rect(-1, -1, 2, 2);
    c.ellipse(-0.04, -0.045, 0.35, 0.36, 0, 0, TAU);
    const whole = c.globalAlpha;
    c.globalAlpha = whole * 0.14;
    c.fillStyle = INK;
    c.fill("evenodd");
    c.globalAlpha = whole;
    c.beginPath();
    c.arc(-0.07, -0.01, 0.305, 3.5, 4.5);
    thread(c, "#fff", 0.022, 0.5);
    c.restore();
    // the line where one turn meets the next
    c.beginPath();
    for (let i = 0; i <= 30; i++) c.lineTo(...wind(0.42 + (i / 30) * 0.58));
    thread(c, o.a, 0.01, 0.55);
    // a compass where it winds in
    c.beginPath();
    oval(c, ...SHELL, 0.132);
    fill(c, "#fff8e6");
    thread(c, BRASS, 0.016);
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      c.moveTo(SHELL[0] + Math.cos(a) * 0.116, Math.sin(a) * 0.116);
      c.lineTo(
        SHELL[0] + Math.cos(a) * (i % 4 ? 0.107 : 0.098),
        Math.sin(a) * (i % 4 ? 0.107 : 0.098),
      );
    }
    thread(c, INK, 0.006, 0.5);
    c.save();
    c.translate(...SHELL);
    c.rotate(Math.sin(t * 0.8) * 0.5);
    for (const [long, wide, turn] of [
      [0.06, 0.016, TAU / 8],
      [0.1, 0.022, 0],
    ])
      for (let i = 0; i < 4; i++) {
        c.save();
        c.rotate(turn + (i * TAU) / 4);
        // each point is light on one side and dark on the other
        for (const m of [-1, 1]) {
          c.beginPath();
          c.moveTo(0, -long);
          c.lineTo(m * wide, -wide);
          c.lineTo(0, 0);
          fill(c, !turn && !i ? (m < 0 ? "#d9524f" : "#a83a3f") : m < 0 ? "#7f93cf" : "#3f4f86");
        }
        c.restore();
      }
    c.beginPath();
    oval(c, 0, 0, 0.015);
    fill(c, BRASS);
    c.restore();
  }
  // a leathery hood over its eye
  c.beginPath();
  c.moveTo(0.13, 0.09);
  c.bezierCurveTo(0.12, 0.0, 0.2, -0.075, 0.275, -0.075);
  c.quadraticCurveTo(0.335, -0.03, 0.33, 0.035);
  c.quadraticCurveTo(0.24, 0.02, 0.13, 0.09);
  fill(c, C("f"));
  if (!flat) {
    wash(c, DARK, "", 0.12);
    c.beginPath();
    for (const [x, y, r] of [
      [0.265, -0.045, 0.01],
      [0.3, -0.015, 0.009],
      [0.225, -0.035, 0.008],
    ])
      oval(c, x, y, r);
    wash(c, k, "c", 0.7);
    grin(c, k, 0.235, 0.115, 0.022, 0.02);
    blush(c, k, "a", [[0.175, 0.115]]);
  }
  k.eye(0.215, 0.05, 0.038);
}

/* ----- Patchwork Flounder ----- */
// Seen from above. Its upper edge from the snout to the tail; the lower one is the same.
const EDGE = [
    ...curve([0.425, 0], [0.385, -0.085], [0.26, -0.208], [0.06, -0.208], 22),
    ...curve([0.06, -0.208], [-0.13, -0.208], [-0.2, -0.05], [-0.31, -0.042], 22).slice(1),
  ],
  // which way is out at each of those points
  OUTWARD = EDGE.map((_, i) => {
    const [ax, ay] = EDGE[Math.max(0, i - 1)],
      [bx, by] = EDGE[Math.min(EDGE.length - 1, i + 1)],
      long = Math.hypot(bx - ax, by - ay);
    return [(ay - by) / long, (bx - ax) / long];
  }),
  THREAD = "#c9705e",
  COTTON = "#fff4dc";
// Its cloth and thread fade in moonlight.
const dye = (k, color) => (k.lit ? mix(color, "#eef3ff", 0.62) : color);
const flounderBody = (c, down = 0) => {
  EDGE.forEach(([x, y], i) => (i ? c.lineTo(x, y + down) : c.moveTo(x, y + down)));
  c.quadraticCurveTo(-0.352, down, -0.31, 0.042 + down);
  for (let i = EDGE.length - 1; i >= 0; i--) c.lineTo(EDGE[i][0], down - EDGE[i][1]);
  c.closePath();
};
// The fin down one side, as the root and tip of each ray. A ripple runs along it.
const frill = (k, m) =>
  Array.from({ length: 17 }, (_, n) => {
    const i = 9 + n * 2,
      [x, y] = EDGE[i],
      [nx, ny] = OUTWARD[i],
      ripple = Math.min(1, n / 3) * Math.sin(k.t * 5 - n * 0.95 + m) * 0.0042 * (1 + k.stroke),
      far = 0.078 * Math.sin(Math.PI * (0.012 + (n / 16) * 0.988)) ** 0.62 + 0.003 + ripple;
    return [
      [x, -m * y],
      [x + nx * far - far * 0.32, -m * (y + ny * far)],
    ];
  });
// Short stitches across a line of points
const stitch = (c, points, color, half) => {
  c.beginPath();
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1],
      [bx, by] = points[i],
      long = Math.hypot(bx - ax, by - ay),
      n = Math.max(1, Math.round(long / 0.021)),
      dx = (bx - ax) / long,
      dy = (by - ay) / long;
    for (let j = 0; j < n; j++) {
      const far = ((j + 0.5) / n) * long,
        x = ax + dx * far,
        y = ay + dy * far;
      c.moveTo(x - dy * half - dx * 0.002, y + dx * half - dy * 0.002);
      c.lineTo(x + dy * half + dx * 0.002, y - dx * half + dy * 0.002);
    }
  }
  thread(c, color, 0.0065, 0.95);
};
// A piece of cloth, with its pattern drawn from the middle of it
const cloth = (c, k, points, color, pattern) => {
  const edge = () => {
    c.beginPath();
    for (const p of points) c.lineTo(...p);
    c.closePath();
  };
  edge();
  fill(c, dye(k, color));
  c.save();
  c.clip();
  pattern();
  c.restore();
  edge();
  thread(c, INK, 0.005, 0.25);
};
// Stripes this far apart, up and down or across
const stripes = (c, gap, width, alpha, across) => {
  c.beginPath();
  for (let i = -5; i < 6; i++) {
    c.moveTo(...(across ? [-0.13, i * gap] : [i * gap, -0.13]));
    c.lineTo(...(across ? [0.13, i * gap] : [i * gap, 0.13]));
  }
  thread(c, COTTON, width, alpha);
};
const patch = (c, k, [x, y, w, h, turn], color, pattern) => {
  const points = [
    [-w, -h * 0.94],
    [w * 0.95, -h],
    [w, h * 0.93],
    [-w * 0.92, h],
  ];
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  cloth(c, k, points, color, pattern);
  stitch(c, [...points, points[0]], COTTON, 0.0095);
  c.restore();
};
function drawFlounder(c, k) {
  const { o, C, flat, t, w, gulp, pose } = k,
    tail = (u, far) => {
      const a = Math.PI + (u - 0.5) * 1.25;
      return [-0.27 + Math.cos(a) * far, Math.sin(a) * far + w * 0.217 * far];
    };
  // its tail, a fan of seven rays
  c.beginPath();
  c.moveTo(-0.27, -0.036);
  c.lineTo(...tail(1, 0.216));
  for (let i = 6; i >= 0; i--)
    c.quadraticCurveTo(...tail((i + 0.5) / 7, 0.241), ...tail(i / 7, i ? 0.225 : 0.216));
  c.lineTo(-0.27, 0.036);
  c.closePath();
  fill(c, C("f"));
  const fins = [-1, 1].map((m) => frill(k, m));
  for (const rays of fins) {
    c.beginPath();
    c.moveTo(...rays[0][0]);
    c.lineTo(...rays[0][1]);
    for (let i = 1; i < rays.length; i++) {
      const [ax, ay] = rays[i - 1][1],
        [bx, by] = rays[i][1];
      c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + Math.sign(by) * 0.012, bx, by);
    }
    c.lineTo(...rays.at(-1)[0]);
    c.closePath();
    fill(c, C("f"));
  }
  if (!flat && k.rays) {
    c.beginPath();
    for (let i = 1; i < 7; i++) {
      c.moveTo(...tail(i / 7, 0.05));
      c.lineTo(...tail(i / 7, 0.2));
    }
    for (const [[ax, ay], [bx, by]] of fins.flat()) {
      c.moveTo(ax, ay);
      c.lineTo(ax + (bx - ax) * 0.86, ay + (by - ay) * 0.86);
    }
    thread(c, INK, 0.006, 0.22);
  }
  c.beginPath();
  flounderBody(c);
  fill(c, C("c"));
  if (!flat) {
    c.save();
    c.clip();
    // speckles and pale rings, to match the sea bed
    const r = rng(77 + Math.round(k.off(2 ** 20)));
    const specks = k.count(46, 16, 70),
      coarse = k.dressed ? clamp(44 / specks, 0.8, 2.2) : 1;
    c.beginPath();
    for (let i = 0; i < specks; i++)
      oval(c, -0.26 + r() * 0.44, -0.19 + r() * 0.38, (0.004 + r() * 0.009) * coarse);
    wash(c, k, "f", k.vary(0.42, 0.42, 0.75));
    c.beginPath();
    for (const [x, y, size] of [
      [-0.02, 0.15, 0.022],
      [-0.2, 0.05, 0.02],
      [-0.11, 0.1, 0.017],
      [0.13, -0.155, 0.017],
      [-0.235, -0.02, 0.013],
    ])
      oval(c, x + k.off(0.014), y + k.off(0.012), size * k.vary(1, 0.7, 1.6));
    wash(c, k, "b", 0.35);
    thread(c, o.b, 0.009, 0.95);
    // light along one side of it, and shade along the other
    const whole = c.globalAlpha;
    for (const [down, color, alpha] of [
      [0.022, "#fff", 0.2],
      [-0.02, INK, 0.12],
    ]) {
      c.beginPath();
      c.rect(-1, -1, 2, 2);
      flounderBody(c, down);
      c.globalAlpha = whole * alpha;
      c.fillStyle = color;
      c.fill("evenodd");
    }
    c.globalAlpha = whole;
    c.restore();
    // two old patches
    patch(c, k, [0.1, 0.145, 0.055, 0.042, 0.14], "#7d86b5", () => stripes(c, 0.024, 0.008, 0.6));
    patch(c, k, [-0.17, -0.045, 0.05, 0.044, -0.1], "#d9b765", () => {
      c.beginPath();
      for (let i = -2; i < 3; i++)
        for (let j = -2; j < 3; j++) oval(c, i * 0.03 + (j & 1) * 0.015, j * 0.026, 0.0068);
      wash(c, { C: () => COTTON }, "", 0.8);
    });
    // a hole in its fin, darned
    c.save();
    c.translate(-0.1, 0.19);
    c.rotate(0.35);
    c.beginPath();
    oval(c, 0, 0, 0.038, 0.03);
    fill(c, dye(k, THREAD));
    c.beginPath();
    for (let i = -4; i < 5; i++) {
      const long = Math.sqrt(1 - (i / 4.6) ** 2);
      c.moveTo(i * 0.0085, -0.034 * long);
      c.lineTo(i * 0.0085, 0.034 * long);
      if (Math.abs(i) > 3) continue;
      c.moveTo(-0.042 * long, i * 0.0078);
      c.lineTo(0.042 * long, i * 0.0078);
    }
    thread(c, COTTON, 0.0038, 0.85);
    c.restore();
    // the newest patch, sewn all round but for one corner, which is still up
    const from = [-0.082, -0.05],
      to = [-0.03, 0.01],
      sewn = [from, [-0.09, -0.165], [0.075, -0.17], [0.09, 0], to];
    c.beginPath();
    oval(c, -0.045, -0.012, 0.055, 0.03, 0.75);
    wash(c, DARK, "", 0.18);
    cloth(c, k, sewn, "#6fa08e", () => {
      c.translate(0, -0.08);
      stripes(c, 0.03, 0.015, 0.33);
      stripes(c, 0.03, 0.015, 0.33, true);
    });
    c.beginPath();
    c.moveTo(...to);
    c.lineTo(...from);
    c.quadraticCurveTo(-0.025, -0.06, -0.012, -0.055 + w * 0.008);
    c.quadraticCurveTo(-0.02, -0.02, ...to);
    fill(c, dye(k, "#a9cbbb"));
    thread(c, INK, 0.006, 0.3);
    stitch(c, sewn, dye(k, THREAD), 0.011);
  }
  // the end of the thread, left for next time
  const sway = w * 0.02;
  c.beginPath();
  c.moveTo(-0.082, -0.055);
  c.bezierCurveTo(-0.16, -0.12, -0.13, -0.27 + sway, -0.21, -0.255 + sway);
  c.bezierCurveTo(-0.285, -0.24 + sway, -0.265, -0.165 + sway, -0.222, -0.188 + sway);
  thread(c, flat ? C("f") : dye(k, THREAD), 0.0095);
  // the small fin on its side
  const lift = w * 0.02 + (pose ? Math.sin(t * 7) * 0.012 : 0);
  c.beginPath();
  c.moveTo(0.15, 0.028);
  c.quadraticCurveTo(0.06, -0.012 + lift, -0.005, 0.03 + lift);
  c.quadraticCurveTo(0, 0.085 + lift, 0.06, 0.09 + lift);
  c.quadraticCurveTo(0.12, 0.08, 0.15, 0.028);
  c.closePath();
  fill(c, C("f"));
  if (flat) return;
  for (const [x, y] of [
    [0.018, 0.036],
    [0.022, 0.056],
    [0.045, 0.074],
  ]) {
    c.moveTo(0.13, 0.034);
    c.lineTo(x, y + lift);
  }
  thread(c, INK, 0.006, 0.25);
  // its gill, and a mouth that is a little crooked
  c.beginPath();
  c.moveTo(0.218, -0.128);
  c.quadraticCurveTo(0.158 - gulp * 0.01, 0, 0.21, 0.122);
  thread(c, INK, 0.012, 0.34);
  c.beginPath();
  c.moveTo(0.414, 0.02);
  c.quadraticCurveTo(0.392 + gulp * 0.01, 0.062 + gulp * 0.03, 0.338, 0.056);
  if (gulp > 0.02) wash(c, DARK, "", 0.7);
  thread(c, INK, 0.012, 0.6);
  c.beginPath();
  oval(c, 0.278, 0.068, 0.026, 0.017, -0.2);
  wash(c, { C: () => dye(k, THREAD) }, "", 0.5);
  // Both its eyes are on the side that faces up.
  c.beginPath();
  oval(c, 0.262, -0.068, 0.05);
  oval(c, 0.318, 0, 0.043);
  wash(c, k, "f", 0.55);
  k.eye(0.262, -0.068, 0.038);
  k.eye(0.32, 0, 0.032);
}

export { drawCrab, drawFlounder, drawNaut, drawOcto, drawPony, drawSquid };

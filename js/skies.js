import { WATERS } from "./data.js";
import { TAU, calm, clamp, lerp, mix, rng } from "./util.js";
import { boat } from "./render.js";

/* ---------- The sky and the land over each water ---------- */
// loc: which water. W: how wide the view is. SURF: where the water starts. Sizes are for a view
// about 390 wide, so a wider one shows more of the shore.

const startOf = (loc) => rng(loc * 7919 + 17);
// The sky with its moon. Returns where across the moon is.
function paintSky(c, loc, W, SURF, US, r) {
  const w = WATERS[loc];
  const g = c.createLinearGradient(0, 0, 0, SURF);
  g.addColorStop(0, w.sky[0]);
  g.addColorStop(0.62, w.sky[1]);
  g.addColorStop(1, w.sky[2]);
  c.fillStyle = g;
  c.fillRect(0, 0, W, SURF + 4);
  // painted cloud strokes. Ember Reef has clouds of its own, in front of the moon
  for (let i = 0; i < 7 && loc !== 3; i++) {
    c.globalAlpha = 0.07;
    c.fillStyle = "#fff";
    c.beginPath();
    c.ellipse(r() * W, SURF * (0.35 + r() * 0.5), W * (0.15 + r() * 0.25), 4 + r() * 9, 0, 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;
  // moon
  const mr = (loc === 4 ? 44 : 27) * US,
    mx = W * (loc === 4 ? 0.7 : 0.77),
    my = SURF * (loc === 4 ? 0.46 : 0.36);
  const mg = c.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 4);
  mg.addColorStop(0, "rgba(246,227,168,.34)");
  mg.addColorStop(1, "rgba(246,227,168,0)");
  c.fillStyle = mg;
  c.fillRect(0, 0, W, SURF);
  c.fillStyle = "#f8ebc0";
  c.beginPath();
  c.arc(mx, my, mr, 0, TAU);
  c.fill();
  c.fillStyle = "#e9d59c";
  [
    [-0.3, -0.2, 0.22],
    [0.25, 0.2, 0.28],
    [0.2, -0.4, 0.13],
    [-0.25, 0.45, 0.14],
  ].forEach((p) => {
    c.beginPath();
    c.arc(mx + p[0] * mr, my + p[1] * mr, p[2] * mr, 0, TAU);
    c.fill();
  });
  if (loc === 3) emberClouds(c, W, SURF);
  return mx;
}
/* ----- the clouds over Ember Reef ----- */
const clear = (color, a) => mix(color, color, 0).replace("rgb", "rgba").replace(")", `,${a})`);
// A heap of cloud with its foot lost in the haze, and a lit edge on the side of the moon
function heap(c, x, y, long, high, foot, [lit, body, shade], seed) {
  const r = rng(seed),
    n = Math.max(6, Math.round(long / 13)),
    puffs = [],
    // every puff, moved and sized by a part of itself
    trace = (dx, dy, wide, tall) => {
      c.beginPath();
      for (const [u, v, q] of puffs) {
        c.moveTo(u + q * (dx + wide), v + q * dy);
        c.ellipse(u + q * dx, v + q * dy, q * wide, q * tall, 0, 0, TAU);
      }
    };
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      up = Math.sin(Math.PI * (0.06 + t * 0.88)) ** 1.25 * (0.6 + r() * 0.5),
      // never so small that it stands apart from the next
      q = Math.max(high * (0.2 + 0.2 * up + r() * 0.07), (long / n) * 1.15),
      u = (t * 2 - 1) * long;
    puffs.push([x + u, y - up * high * 0.72, q]);
    if (up > 0.5) puffs.push([x + u * 0.9 + (r() - 0.5) * 8, y - up * high * 0.3, q * 1.35]);
  }
  const edge = c.createLinearGradient(0, y - high, 0, y + foot),
    fill = c.createLinearGradient(0, y - high * 0.9, 0, y + foot);
  edge.addColorStop(0, lit);
  edge.addColorStop(0.55, clear(lit, 0.9));
  edge.addColorStop(1, clear(lit, 0));
  fill.addColorStop(0, body);
  fill.addColorStop(0.6, clear(shade, 0.8));
  fill.addColorStop(1, clear(shade, 0));
  c.save();
  trace(0, 0, 1.12, 1);
  c.rect(x - long * 0.96, y - high * 0.12, long * 1.92, high * 0.2);
  c.clip();
  c.fillStyle = edge;
  c.fillRect(x - long * 2, y - high * 2, long * 4, high * 2 + foot);
  // the shaded part is the same shape, a little down and away from the light
  trace(-0.2, 0.3, 1.08, 0.98);
  c.fillStyle = fill;
  c.fill();
  c.restore();
}
// A thin cloud high up: level beneath, a few soft swells on top, and nothing at either end
function wisp(c, x, y, long, high, light, dark, a, seed) {
  const r = rng(seed),
    turn = r() * TAU,
    f = 5 + r() * 3,
    g = c.createLinearGradient(0, y - high, 0, y + high * 0.25);
  g.addColorStop(0, clear(dark, a));
  g.addColorStop(1, clear(light, a));
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x - long, y);
  for (let i = 1; i < 40; i++) {
    const t = i / 40,
      swell = 0.62 + 0.24 * Math.sin(t * f + turn) + 0.16 * Math.sin(t * f * 2.3 + turn * 2);
    c.lineTo(x + (t * 2 - 1) * long, y - high * Math.sin(Math.PI * t) ** 0.9 * swell);
  }
  c.lineTo(x + long, y);
  c.quadraticCurveTo(x, y + high * 0.42, x - long, y);
  c.fill();
}
function emberClouds(c, W, SURF) {
  const k = SURF / 350,
    far = ["#cb8099", "#ac648f", "#d9868c"],
    near = ["#dd949d", "#97528c", "#cb777f"];
  for (const [x, y, long, high, foot, colors, seed] of [
    [0.02, 0.8, 0.2, 62, 26, far, 2],
    [0.5, 0.84, 0.17, 36, 26, far, 9],
    [1, 0.8, 0.2, 56, 26, far, 6],
    [0.27, 0.86, 0.21, 58, 24, near, 4],
    [0.76, 0.87, 0.2, 50, 24, near, 12],
    [0.55, 0.9, 0.12, 22, 24, near, 5],
  ])
    heap(c, x * W, y * SURF, long * W, high * k, foot * k, colors, seed);
  // one of these crosses the foot of the moon
  wisp(c, W * 0.72, SURF * 0.45, W * 0.27, 9 * k, "#e7a9b0", "#8c5a94", 0.55, 3);
  wisp(c, W * 0.2, SURF * 0.5, W * 0.24, 7 * k, "#c98aa8", "#7c4c8e", 0.4, 6);
}
/* ----- the palms of Ember Reef ----- */
// Each leaf: which way it grows in half turns, how long it is, and how far its tip drops
const LEAVES = [
  [-1.13, 0.86, 0.42],
  [0.13, 0.86, 0.42],
  [-0.99, 1, 0.42],
  [-0.01, 1, 0.42],
  [-0.84, 1, 0.3],
  [-0.16, 1, 0.3],
  [-0.68, 0.84, 0.2],
  [-0.33, 0.84, 0.2],
  [-0.52, 0.62, 0.1],
];
// A point on a curve from a to b, pulled towards m
const bent = (a, m, b, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * m + t * t * b;
// An arching leaf, smooth above and cut into fingers below
function frond(c, x, y, a, long, fall) {
  const mx = x + Math.cos(a) * long * 0.55,
    my = y + Math.sin(a) * long * 0.62,
    ex = x + Math.cos(a) * long,
    ey = y + (Math.sin(a) * 0.55 + fall) * long,
    side = Math.cos(a) < 0 ? -1 : 1,
    // where the rib is, and which way it is heading
    rib = (t) => [
      bent(x, mx, ex, t),
      bent(y, my, ey, t),
      Math.atan2((1 - t) * (my - y) + t * (ey - my), (1 - t) * (mx - x) + t * (ex - mx)),
    ];
  c.beginPath();
  c.moveTo(x, y);
  for (let i = 1; i <= 14; i++) {
    const [u, v, q] = rib(i / 14),
      w = long * 0.05 * Math.sin((Math.PI * i) / 14) * side;
    c.lineTo(u + Math.sin(q) * w, v - Math.cos(q) * w);
  }
  for (let i = 8; i >= 0; i--) {
    const t = (i + 0.4) / 9,
      [u, v, q] = rib(t),
      [u2, v2] = rib(t - 0.03),
      deep = long * 0.24 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1)),
      dx = Math.cos(q + side * 1.05) * deep,
      dy = Math.sin(q + side * 1.05) * deep;
    c.lineTo(u + dx, v + dy);
    c.lineTo(u2 + dx * 0.22, v2 + dy * 0.22);
  }
  c.fill();
}
// h: how tall. l: how far it leans. long: the length of its leaves
function palm(c, x, y, h, l, long, seed) {
  const r = rng(seed),
    u = x + l,
    v = y - h,
    // the trunk narrows as it climbs
    side = (t, way) =>
      c.lineTo(
        bent(x, x + l * 0.12, u, t) + way * lerp(4.2, 1.9, clamp(t * 1.5, 0, 1) ** 0.6),
        bent(y, y - h * 0.55, v, t),
      );
  c.beginPath();
  for (let i = 0; i <= 18; i++) side(i / 18, -1);
  for (let i = 18; i >= 0; i--) side(i / 18, 1);
  c.fill();
  for (const [a, size, fall] of LEAVES)
    frond(
      c,
      u,
      v,
      (a + (r() - 0.5) * 0.07) * Math.PI,
      long * size * (0.94 + r() * 0.12),
      fall + r() * 0.12,
    );
  // coconuts
  for (const [dx, dy] of [
    [-3, 3],
    [2.6, 3.4],
    [0, 5],
  ]) {
    c.beginPath();
    c.arc(u + dx, v + dy, 2.5, 0, TAU);
    c.fill();
  }
}
function emberReef(c, W, w, base, ridge) {
  ridge(w.hill[0], 10, 6, 0.012);
  c.fillStyle = w.hill[1];
  const isle = (x, wide, high) => {
    c.beginPath();
    c.moveTo(x - wide, base);
    c.bezierCurveTo(
      x - wide * 0.62,
      base - high * 0.5,
      x - wide * 0.5,
      base - high,
      x - wide * 0.05,
      base - high,
    );
    c.bezierCurveTo(
      x + wide * 0.45,
      base - high,
      x + wide * 0.55,
      base - high * 0.35,
      x + wide,
      base,
    );
    c.fill();
  };
  isle(W * 0.08, 96, 21);
  palm(c, W * 0.03, base - 17, 56, -14, 33, 5);
  // shorter on a postcard, where there is less sky for it
  palm(c, W * 0.07, base - 18, Math.min(84, base * 0.6), 20, 38, 8);
  palm(c, W * 0.135, base - 16, 46, 11, 28, 3);
  isle(W * 0.95, 76, 16);
  palm(c, W * 0.93, base - 13, 66, -18, 35, 11);
  palm(c, W * 0.98, base - 13, 43, 9, 28, 2);
  // one more on each side, for when the boat rows that way
  isle(W * -0.16, 40, 10);
  palm(c, W * -0.16, base - 6, 58, 12, 33, 4);
  isle(W * 1.18, 40, 10);
  palm(c, W * 1.18, base - 6, 62, -10, 34, 6);
}
// The old willow in the marsh, about 110 wide and 104 tall. fall: how far each of its nine curtains
// hangs, from 0 to 1
function willow(c, x, base, fall, hill) {
  const far = mix(hill[0], hill[1], 0.12),
    near = mix(hill[0], hill[1], 0.42),
    lit = mix(hill[0], "#a9d8b4", 0.2),
    r = rng(23);
  c.save();
  c.translate(x, base);
  // a curtain of thin branches, hanging from u, v and swung a little outward
  const curtain = (u, v, wide, long, color) => {
    const n = Math.round(wide / 2.1);
    c.strokeStyle = color;
    for (let i = 0; i <= n; i++) {
      const k = i / n - 0.5,
        a = u + k * wide,
        l = long * (1 - k * k * 1.5) * (0.78 + r() * 0.3),
        out = (u * 0.1 + k * 5) * (l / 60);
      c.lineWidth = 1.9;
      c.beginPath();
      // no two begin at the same height
      c.moveTo(a, v + ((i * 5) % 7) - 3 + k * k * 14);
      c.quadraticCurveTo(a + out * 1.3, v + l * 0.45, a + out, v + l * 0.8);
      c.stroke();
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(a + out, v + l * 0.78);
      c.lineTo(a + out * 0.9, v + l);
      c.stroke();
    }
  };
  const mound = (u, v, rx, ry, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(u, v, rx, ry, u * 0.016, 0, TAU);
    c.fill();
  };
  c.lineCap = "round";
  // the curtains on the far side
  curtain(-30, -72, 15, 44 + fall[0] * 12, far);
  curtain(-3, -80, 12, 36 + fall[1] * 10, far);
  curtain(28, -70, 15, 42 + fall[2] * 12, far);
  // the trunk leans, then forks
  c.fillStyle = near;
  c.beginPath();
  c.moveTo(-9, 0);
  c.quadraticCurveTo(-3, -8, -4, -24);
  c.quadraticCurveTo(-6, -42, -24, -66);
  c.lineTo(-19, -69);
  c.quadraticCurveTo(-5, -54, 0, -45);
  c.quadraticCurveTo(4, -60, 3, -80);
  c.lineTo(8, -80);
  c.quadraticCurveTo(10, -62, 6, -46);
  c.quadraticCurveTo(14, -58, 27, -66);
  c.lineTo(30, -62);
  c.quadraticCurveTo(12, -46, 7, -28);
  c.quadraticCurveTo(6, -10, 13, 0);
  c.fill();
  // the crown, a scatter of leafy tufts with the moon on top of them
  const tufts = [
    [-45, -66, 9, 6],
    [-35, -76, 11, 7],
    [-22, -85, 12, 8],
    [-7, -93, 12, 8],
    [8, -96, 11, 7],
    [22, -87, 12, 8],
    [35, -78, 11, 7],
    [46, -68, 9, 6],
    [-12, -80, 13, 8],
    [12, -83, 13, 8],
  ];
  for (const [u, v, rx, ry] of tufts) mound(u, v, rx, ry, lit);
  for (const [u, v, rx, ry] of tufts) mound(u - 0.6, v + 1.6, rx, ry, far);
  // and the near ones, which leave the trunk in sight
  curtain(-49, -66, 8, 46 + fall[3] * 14, near);
  curtain(-36, -75, 9, 30 + fall[4] * 14, near);
  curtain(-20, -84, 9, 22 + fall[5] * 12, near);
  curtain(1, -92, 7, 16 + fall[6] * 8, near);
  curtain(20, -86, 9, 26 + fall[7] * 14, near);
  curtain(35, -76, 8, 32 + fall[8] * 14, near);
  curtain(49, -67, 8, 47 + fall[0] * 14, near);
  c.restore();
}
// The land, from a quarter of a view off to the left to the same on the right
function paintShore(c, loc, W, SURF, r) {
  const w = WATERS[loc];
  const west = -W * 0.25,
    east = W * 1.25,
    any = () => west + r() * (east - west);
  const base = SURF + 3,
    ridge = (col, h, amp, f, jag) => {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(west, base);
      for (let x = west; x <= east + 6; x += 6) {
        let y = Math.sin(x * f + h) * amp + Math.sin(x * f * 2.3 + h * 2) * amp * 0.45;
        if (jag)
          y =
            (Math.abs(((x * f * 0.35 + h) % 2) - 1) * 2 - 1) * amp * 1.5 +
            Math.abs(((x * f * 0.9 + h) % 2) - 1) * amp * 0.7;
        c.lineTo(x, base - h - y);
      }
      c.lineTo(east, base);
      c.fill();
    };
  if (loc === 0) {
    ridge(w.hill[0], 44, 16, 0.013);
    ridge(w.hill[1], 17, 9, 0.022);
    c.fillStyle = w.hill[1];
    const lx = W * 0.13;
    c.beginPath();
    c.moveTo(lx - 6, base - 24);
    c.lineTo(lx - 4, base - 72);
    c.lineTo(lx + 4, base - 72);
    c.lineTo(lx + 6, base - 24);
    c.fill();
    c.fillRect(lx - 6, base - 76, 12, 4);
    c.fillStyle = "#ffdf9a";
    c.fillRect(lx - 3, base - 83, 6, 7);
    c.fillStyle = w.hill[1];
    c.beginPath();
    c.moveTo(lx - 6, base - 83);
    c.lineTo(lx, base - 90);
    c.lineTo(lx + 6, base - 83);
    c.fill();
    for (let i = 0; i < 9; i++) {
      const x = W * (0.52 + i * 0.052),
        hh = 10 + r() * 9;
      c.fillStyle = w.hill[1];
      c.fillRect(x, base - 14 - hh, 15, hh + 12);
      c.beginPath();
      c.moveTo(x - 2, base - 14 - hh);
      c.lineTo(x + 7.5, base - 22 - hh);
      c.lineTo(x + 17, base - 14 - hh);
      c.fill();
      if (r() > 0.3) {
        c.fillStyle = "#ffd58a";
        c.fillRect(x + 4 + r() * 4, base - 9 - hh, 3.5, 4);
      }
    }
  }
  if (loc === 0) {
    const x = W * 0.735;
    c.fillStyle = "#232650";
    c.fillRect(x, base - 40, 25, 40);
    c.beginPath();
    c.moveTo(x - 3, base - 40);
    c.lineTo(x + 12.5, base - 53);
    c.lineTo(x + 28, base - 40);
    c.fill();
    c.fillRect(x + 18, base - 57, 4, 12);
    const bg2 = c.createRadialGradient(x + 12.5, base - 28, 2, x + 12.5, base - 28, 26);
    bg2.addColorStop(0, "rgba(255,205,120,.55)");
    bg2.addColorStop(1, "rgba(255,205,120,0)");
    c.fillStyle = bg2;
    c.fillRect(x - 14, base - 55, 53, 54);
    c.fillStyle = "#ffdc93";
    c.beginPath();
    c.arc(x + 12.5, base - 28, 5.5, 0, TAU);
    c.fill();
    c.strokeStyle = "#232650";
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(x + 7, base - 28);
    c.lineTo(x + 18, base - 28);
    c.moveTo(x + 12.5, base - 33.5);
    c.lineTo(x + 12.5, base - 22.5);
    c.stroke();
    c.fillStyle = "#fff";
    [
      [20, 64, 3],
      [23, 71, 4.2],
      [21, 80, 5.4],
    ].forEach((p) => {
      c.globalAlpha = 0.13;
      c.beginPath();
      c.arc(x + p[0], base - p[1], p[2], 0, TAU);
      c.fill();
    });
    c.globalAlpha = 1;
  }
  if (loc === 1) {
    ridge(w.hill[0], 22, 8, 0.02);
    willow(
      c,
      W * 0.14,
      base,
      Array.from({ length: 9 }, () => r()),
      w.hill,
    );
    ridge(w.hill[1], 7, 3, 0.05);
    c.strokeStyle = w.hill[1];
    c.lineCap = "round";
    for (let i = 0; i < 90; i++) {
      const x = r() < 0.6 ? lerp(west, W * 0.24, r()) : W * (0.72 + r() * 0.3),
        hh = 26 + r() * 54;
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(x, base);
      c.quadraticCurveTo(x + 2, base - hh * 0.6, x + (r() - 0.5) * 14, base - hh);
      c.stroke();
      if (r() > 0.55) {
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(x + (r() - 0.5) * 4, base - hh);
        c.lineTo(x, base - hh + 11);
        c.stroke();
      }
    }
  }
  if (loc === 2) {
    const peak = (x, h, wd, col, snow) => {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(x - wd, base);
      c.lineTo(x, base - h);
      c.lineTo(x + wd, base);
      c.fill();
      if (snow) {
        c.fillStyle = "#dfeaf6";
        c.beginPath();
        c.moveTo(x, base - h);
        c.lineTo(x + wd * 0.26, base - h * 0.74);
        c.lineTo(x + wd * 0.1, base - h * 0.79);
        c.lineTo(x, base - h * 0.68);
        c.lineTo(x - wd * 0.11, base - h * 0.78);
        c.lineTo(x - wd * 0.25, base - h * 0.75);
        c.fill();
      }
    };
    peak(W * -0.18, 96, 104, w.hill[0], 1);
    peak(W * 1.22, 74, 100, w.hill[0], 1);
    peak(W * 0.12, 104, 110, w.hill[0], 1);
    peak(W * 0.55, 82, 96, w.hill[0], 1);
    peak(W * 0.95, 122, 120, w.hill[0], 1);
    peak(W * 0.34, 128, 104, mix(w.hill[0], w.hill[1], 0.4), 1);
    ridge(w.hill[1], 12, 5, 0.03);
    c.fillStyle = w.hill[1];
    for (let i = 0; i < 69; i++) {
      const x = any(),
        hh = 14 + r() * 22;
      c.beginPath();
      c.moveTo(x - hh * 0.24, base - 8);
      c.lineTo(x, base - 8 - hh);
      c.lineTo(x + hh * 0.24, base - 8);
      c.fill();
    }
  }
  if (loc === 3) emberReef(c, W, w, base, ridge);
  if (loc === 4) {
    c.globalAlpha = 0.55;
    for (let i = 0; i < 8; i++) {
      c.fillStyle = w.hill[i % 2];
      const x = any(),
        y = base - 14 - r() * 34;
      for (let k = 0; k < 5; k++) {
        c.beginPath();
        c.ellipse(x + k * 22 - 44, y - (2 - Math.abs(k - 2)) * 5, 26, 10, 0, 0, TAU);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }
  if (loc === 5) moonflowerBay(c, W, w, r, base, ridge);
  if (loc === 6) sunkenCity(c, W, w, any, r, base, ridge);
  if (loc === 7) auroraSound(c, W, w, base, ridge);
}
function moonflowerBay(c, W, w, r, base, ridge) {
  ridge(w.hill[0], 38, 14, 0.012);
  ridge(w.hill[1], 15, 8, 0.02);
  // blossom trees on both arms of the bay
  for (let i = 0; i < 13; i++) {
    const x = i < 7 ? W * (0.01 + i * 0.045) : W * (0.68 + (i - 7) * 0.058),
      h = 24 + r() * 20;
    c.fillStyle = w.hill[1];
    c.fillRect(x - 1.5, base - 14 - h, 3, h);
    for (let k = 0; k < 4; k++) {
      c.fillStyle = mix("#8a5a94", "#e79fbf", r() * 0.8);
      c.beginPath();
      c.arc(x + (k - 1.5) * 6, base - 16 - h - (k % 2) * 6, 7 + r() * 5, 0, TAU);
      c.fill();
    }
  }
  // the old pier, and its one lamp
  c.strokeStyle = "#2a2150";
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(W * 0.3, base - 12);
  c.lineTo(W * 0.43, base - 12);
  for (let i = 0; i < 4; i++) {
    c.moveTo(W * (0.31 + i * 0.037), base - 12);
    c.lineTo(W * (0.31 + i * 0.037), base);
  }
  c.moveTo(W * 0.425, base - 12);
  c.lineTo(W * 0.425, base - 30);
  c.stroke();
  c.fillStyle = "#ffd98a";
  c.beginPath();
  c.arc(W * 0.425, base - 32, 3, 0, TAU);
  c.fill();
}
function sunkenCity(c, W, w, any, r, base, ridge) {
  // the town they moved up the hill
  ridge(w.hill[0], 62, 16, 0.009);
  for (let i = 0; i < 33; i++) {
    const x = any(),
      y = base - 34 - r() * 34;
    c.fillStyle = "#39426a";
    c.fillRect(x, y, 9, 9);
    c.beginPath();
    c.moveTo(x - 2, y);
    c.lineTo(x + 4.5, y - 6);
    c.lineTo(x + 11, y);
    c.fill();
    if (r() > 0.35) {
      c.fillStyle = "#ffd08a";
      c.fillRect(x + 3, y + 3, 2.6, 3);
    }
  }
  // and what still stands out of the water
  c.fillStyle = w.hill[1];
  const roof = (x, wd, h) => {
    c.beginPath();
    c.moveTo(x - wd, base);
    c.lineTo(x, base - h);
    c.lineTo(x + wd, base);
    c.fill();
  };
  roof(W * -0.16, 42, 30);
  roof(W * 0.1, 46, 34);
  roof(W * 0.86, 38, 26);
  roof(W * 0.98, 40, 38);
  [
    [0.135, 44],
    [0.05, 36],
    [0.89, 36],
    [0.63, 15],
  ].forEach(([x, h]) => {
    c.fillRect(W * x, base - h, 11, h);
    c.fillRect(W * x - 2, base - h - 3, 15, 4);
  });
  // clock tower, stopped at ten past eleven
  const tx = W * 0.31;
  c.fillRect(tx - 13, base - 88, 26, 88);
  c.fillRect(tx - 16, base - 92, 32, 5);
  c.beginPath();
  c.moveTo(tx - 15, base - 92);
  c.lineTo(tx, base - 124);
  c.lineTo(tx + 15, base - 92);
  c.fill();
  c.fillStyle = "#f3dfae";
  c.beginPath();
  c.arc(tx, base - 72, 8.5, 0, TAU);
  c.fill();
  c.strokeStyle = "#262e52";
  c.lineWidth = 1.5;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(tx - 2, base - 76.2);
  c.lineTo(tx, base - 72);
  c.lineTo(tx + 5.6, base - 75);
  c.stroke();
}
function auroraSound(c, W, w, base, ridge) {
  const peak = (x, h, wd, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x - wd, base);
    c.lineTo(x - wd * 0.3, base - h * 0.72);
    c.lineTo(x, base - h);
    c.lineTo(x + wd * 0.36, base - h * 0.6);
    c.lineTo(x + wd, base);
    c.fill();
    c.fillStyle = "#cfe2ee";
    c.beginPath();
    c.moveTo(x, base - h);
    c.lineTo(x + wd * 0.25, base - h * 0.72);
    c.lineTo(x + wd * 0.08, base - h * 0.76);
    c.lineTo(x - wd * 0.04, base - h * 0.64);
    c.lineTo(x - wd * 0.14, base - h * 0.78);
    c.lineTo(x - wd * 0.26, base - h * 0.74);
    c.fill();
  };
  peak(W * 1.24, 58, 90, mix(w.hill[0], w.hill[1], 0.4));
  peak(W * -0.2, 110, 120, w.hill[0]);
  peak(W * 0.02, 96, 120, w.hill[0]);
  peak(W * 0.98, 118, 130, w.hill[0]);
  peak(W * 0.76, 66, 90, mix(w.hill[0], w.hill[1], 0.4));
  peak(W * 0.22, 60, 84, mix(w.hill[0], w.hill[1], 0.5));
  ridge(w.hill[1], 9, 4, 0.03);
}
// The lights over Glass Lake and Aurora Sound
function northern(c, loc, W, SURF, t, a = 1) {
  if (loc !== 2 && loc !== 7) return;
  c.globalCompositeOperation = "lighter";
  for (let k = 0; k < (loc === 7 ? 5 : 3); k++) {
    c.globalAlpha = (loc === 7 ? 0.1 : 0.13) * a;
    c.fillStyle = ["#6af0a8", "#5fd8c8", "#b98bff", "#58e6a0", "#ef8fc4"][k];
    c.beginPath();
    for (let x = -14; x <= W + 28; x += 14)
      c.lineTo(x, SURF * (0.2 + k * 0.07) + Math.sin(x * 0.012 + t * 0.25 + k) * 20);
    for (let x = W + 28; x >= -28; x -= 14)
      c.lineTo(x, SURF * (0.36 + k * 0.07) + Math.sin(x * 0.012 + t * 0.25 + k + 0.5) * 26);
    c.fill();
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";
}

/* ----- rain ----- */
// How far down the sky the clouds reach
const LOW = 0.42;
// Two banks of cloud for a water, painted once for each size of view: the far one pale, the near
// one dark. Each joins up with itself, to drift for ever.
let banks = null;
function cloudBanks(loc, W, SURF, DPR) {
  const key = [loc, W, SURF, DPR].join();
  if (banks?.key === key) return banks;
  const { sky } = WATERS[loc],
    r = rng(loc * 31 + 5),
    wide = Math.round(W * 1.5),
    tall = Math.ceil(SURF * (LOW + 0.12));
  const bank = (rows, light, dark) => {
    const cv = document.createElement("canvas");
    cv.width = wide * DPR;
    cv.height = tall * DPR;
    const c = cv.getContext("2d");
    c.scale(DPR, DPR);
    for (const [y, n, size] of rows)
      for (let i = 0; i < n; i++) {
        const x = ((i + r() * 0.7) / n) * wide,
          base = SURF * (y + (r() - 0.5) * 0.07),
          long = size * (0.8 + r() * 0.5),
          lumps = Array.from({ length: 6 }, (_, k) => [
            (k / 5 - 0.5) * long * 1.5,
            long * (0.13 + 0.17 * Math.sin((0.12 + k * 0.152) * Math.PI) + r() * 0.05),
          ]),
          g = c.createLinearGradient(0, base - long * 0.42, 0, base + 5);
        g.addColorStop(0, light);
        g.addColorStop(1, dark);
        c.fillStyle = g;
        for (const at of [x - wide, x, x + wide]) {
          if (at < -long * 1.2 || at > wide + long * 1.2) continue;
          c.beginPath();
          // round on top and nearly flat underneath
          c.ellipse(at, base - long * 0.05, long * 0.92, long * 0.09, 0, 0, TAU);
          for (const [dx, high] of lumps) {
            c.moveTo(at + dx + high * 1.35, base - long * 0.06);
            c.ellipse(at + dx, base - long * 0.06, high * 1.35, high, 0, 0, Math.PI, true);
          }
          c.fill();
        }
      }
    return cv;
  };
  banks = {
    key,
    wide,
    tall,
    far: bank(
      [
        [0.2, 5, W * 0.3],
        [LOW - 0.03, 5, W * 0.24],
      ],
      mix(sky[1], "#9aa3c4", 0.42),
      mix(sky[1], "#5d6690", 0.5),
    ),
    near: bank(
      [
        [0.04, 6, W * 0.32],
        [0.2, 5, W * 0.33],
        [0.31, 4, W * 0.28],
      ],
      mix(sky[0], "#7f88ad", 0.42),
      mix(sky[0], "#2b3154", 0.62),
    ),
  };
  return banks;
}
// a: how far the rain has come in
function rainClouds(c, loc, W, SURF, DPR, t, a) {
  const b = cloudBanks(loc, W, SURF, DPR),
    { sky } = WATERS[loc],
    // the stars and the moon dim behind it all
    g = c.createLinearGradient(0, 0, 0, SURF);
  g.addColorStop(0, mix(sky[0], "#2b3154", 0.5));
  g.addColorStop(1, mix(sky[1], "#4a5178", 0.5));
  c.globalAlpha = 0.5 * a;
  c.fillStyle = g;
  c.fillRect(0, 0, W, SURF);
  for (const [bank, speed, solid] of [
    [b.far, 2.2, 0.7],
    [b.near, 4, 0.94],
  ]) {
    // they come down from above as they gather
    // on whole screen dots, which is quicker to draw
    const x = calm ? 0 : -Math.round(((t * speed) % b.wide) * DPR) / DPR;
    c.globalAlpha = solid * a;
    for (const at of [x, x + b.wide])
      if (at < W) c.drawImage(bank, at, -(1 - a) * SURF * 0.16, b.wide, b.tall);
  }
  c.globalAlpha = 1;
}

/* ----- a small picture of a water, for the Waters menu ----- */
// wear: what the boat is wearing, to show it moored there. far: a water still out of reach, seen
// through mist.
function paintPlace(canvas, loc, { wear, far } = {}) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  const d = Math.min(devicePixelRatio || 1, 2),
    k = h / 188,
    W = w / k,
    SURF = 146,
    r = startOf(loc),
    water = WATERS[loc],
    c = canvas.getContext("2d");
  canvas.width = Math.round(w * d);
  canvas.height = Math.round(h * d);
  c.scale(d * k, d * k);
  const moon = paintSky(c, loc, W, SURF, 1, r);
  northern(c, loc, W, SURF, 2);
  paintShore(c, loc, W, SURF, r);
  c.fillStyle = "#fff";
  for (let i = 0; i < 46; i++) {
    c.globalAlpha = 0.25 + 0.5 * r();
    c.fillRect(r() * W, r() * SURF * 0.5, 1.7, 1.7);
  }
  const spark = { 1: "#f4f08a", 3: "#ffd0a0", 5: "#ffd3ea" }[loc];
  if (spark)
    for (let i = 0; i < 13; i++) {
      const x = r() * W,
        y = SURF - 12 - r() * 62;
      c.fillStyle = spark;
      c.globalAlpha = 0.2;
      c.beginPath();
      c.arc(x, y, 6, 0, TAU);
      c.fill();
      c.globalAlpha = 0.9;
      c.beginPath();
      c.arc(x, y, 1.9, 0, TAU);
      c.fill();
    }
  c.globalAlpha = 1;
  const g = c.createLinearGradient(0, SURF, 0, 188);
  g.addColorStop(0, water.water[0]);
  g.addColorStop(1, water.water[1]);
  c.fillStyle = g;
  c.fillRect(0, SURF, W, 60);
  c.fillStyle = "#d9e6ff";
  c.globalAlpha = 0.3;
  c.fillRect(0, SURF, W, 1.4);
  if (wear) {
    c.globalAlpha = 1;
    boat(c, SURF + 2, 0.6, wear, 1, W * 0.47);
  }
  // the moon on the water
  c.fillStyle = "#f9efcb";
  for (let i = 0; i < 6; i++) {
    const long = 40 - i * 4 + r() * 12;
    c.globalAlpha = 0.5 - i * 0.06;
    c.fillRect(moon - long / 2 + (r() - 0.5) * 12, SURF + 6 + i * 6, long, 1.8);
  }
  c.globalAlpha = 1;
  if (far) {
    c.fillStyle = "rgba(214,225,236,.56)";
    c.fillRect(0, 0, W, 188);
  }
}

export { startOf, paintSky, paintShore, northern, LOW, rainClouds, paintPlace };

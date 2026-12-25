import { WATERS } from "./data.js";
import { mix, rng, TAU } from "./util.js";

/* ---------- Tank scenery ---------- */
// What stands behind the residents, one scene for each water. Everything here is soft and a little
// hazy so the fish stay the brightest things in the tank.
//
// A scene has up to four parts, from the back to the front:
//   back   the far view, painted once
//   live   plants and lights that move
//   floor  what lies on the sand, painted once (rooted scenes put it behind the sand)
//   glint  light that moves over the sand
// Each gets s: the size w and h, a unit u, the time t and the water's palette. Things are placed by a
// share of the width and sized by u, so nothing stretches when the tank fills a tall screen.
const HOMES = ["cove", "marsh", "lake", "reef", "deep", "bay", "city", "sound"];
export const sceneOf = (tank) => HOMES[tank.habitat];

/* ----- shared strokes ----- */
const oval = (c, x, y, a, b, color, turn = 0) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, a, b, turn, 0, TAU);
  c.fill();
};
const shape = (c, color, ...points) => {
  c.fillStyle = color;
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.fill();
};
const line = (c, color, width, ...points) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.stroke();
};
const curve = (c, color, width, x0, y0, x1, y1, x2, y2) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x0, y0);
  c.quadraticCurveTo(x1, y1, x2, y2);
  c.stroke();
};
// color is #rrggbb, strength from 0 to 1
const glow = (c, x, y, r, color, strength) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(
    0,
    color +
      Math.round(strength * 255)
        .toString(16)
        .padStart(2, "0"),
  );
  g.addColorStop(1, color + "00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};
// The top of the sand. It stays above where crabs walk and crumbs land.
export const ground = (w, h, x) => {
  const q = x / w;
  return h * (0.892 + 0.008 * Math.sin(q * 5.2) - 0.1 * (q - 0.5) ** 2);
};
const sand = (c, s, color) => {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, s.h);
  for (let x = 0; x < s.w + 5; x += 5) c.lineTo(x, ground(s.w, s.h, x));
  c.lineTo(s.w + 5, s.h);
  c.fill();
};
// A far bank, higher towards the sides
const bank = (c, s, color, top, rise, k) => {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, s.h);
  for (let x = 0; x < s.w + 6; x += 6) {
    const q = x / s.w,
      y = Math.sin(q * 6 + k) * 0.6 + Math.sin(q * 13 + k * 2) * 0.25 + (2 * q - 1) ** 2 * 1.5;
    c.lineTo(x, s.h * top - rise * s.u * y);
  }
  c.lineTo(s.w + 6, s.h);
  c.fill();
};
const leaf = (c, color, x, y, long, wide, lean) => {
  const tip = x + lean;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x - wide / 2, y);
  c.bezierCurveTo(x - wide, y - long * 0.4, x - wide * 0.8, y - long * 0.7, tip, y - long);
  c.bezierCurveTo(x + wide * 0.9, y - long * 0.65, x + wide, y - long * 0.4, x + wide / 2, y);
  c.fill();
};
// A clump of leaves around q, swaying together
function clump(c, s, colors, q, count, long, wide = 6.5) {
  const { w, h, u, t } = s,
    rand = rng(Math.round(q * 997) + count);
  for (let k = 0; k < count; k++) {
    const x = w * q + (k - (count - 1) / 2) * wide * 1.15 * u + (rand() - 0.5) * wide * u,
      size = long * u * (0.55 + rand() * 0.6) * (h > w ? 1.25 : 1),
      sway = Math.sin(t * 0.7 + k * 0.7 + q * 9) * long * 0.08 + (rand() - 0.5) * long * 0.2;
    leaf(c, colors[k % colors.length], x, ground(w, h, x) + 8 * u, size, wide * u, sway * u);
  }
}
function branch(c, x, y, long, angle, width, forks, rand) {
  const ex = x + Math.cos(angle) * long,
    ey = y + Math.sin(angle) * long;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(
    x + Math.cos(angle) * long * 0.5 + (rand() - 0.5) * long * 0.2,
    y + Math.sin(angle) * long * 0.6,
    ex,
    ey,
  );
  c.stroke();
  if (forks)
    for (const side of [-1, 1])
      branch(
        c,
        ex,
        ey,
        long * (0.62 + rand() * 0.22),
        angle + side * (0.28 + rand() * 0.3),
        width * 0.76,
        forks - 1,
        rand,
      );
}
const coral = (c, color, x, y, long, width, forks, rand, lean = 0) => {
  c.strokeStyle = color;
  c.lineCap = "round";
  branch(c, x, y, long, lean - Math.PI / 2, width, forks, rand);
};
const rock = (c, x, y, size, color, light) => {
  oval(c, x, y, size, size * 0.62, color);
  oval(c, x - size * 0.2, y - size * 0.24, size * 0.55, size * 0.2, light);
};
// Stones in the sand
function stones(c, s, count, color, size = 1) {
  const rand = rng(77);
  for (let k = 0; k < count; k++) {
    const x = rand() * s.w,
      a = (1 + rand() * 2.4) * s.u * size,
      y = ground(s.w, s.h, x) + 5 * s.u + rand() * s.h * 0.09;
    oval(c, x, y, a, a * 0.55, mix(s.water.bed, color, 0.12 + rand() * 0.25));
  }
}

/* ----- the scenes ----- */
// Lantern Cove: under the pier
const PIER = [0.6, 0.78, 0.95];
const cove = {
  back(c, s) {
    const { w, h, u, water } = s,
      rand = rng(41),
      near = mix(water.sil, water.silD, 0.45),
      far = mix(water.water[0], water.water[1], 0.55),
      gap = w * 0.135;
    bank(c, s, mix(water.water[0], water.water[1], 0.62), 0.8, 16, 1);
    for (const front of [0, 1]) {
      const x0 = w * 0.55 - (front ? 0 : 13 * u),
        post = (front ? 8 : 5) * u;
      c.fillStyle = front ? near : far;
      for (let k = 0; k < 4; k++) c.fillRect(x0 + k * gap, 0, post, h);
      if (!front) continue;
      c.fillRect(x0 - 12 * u, 0, w, 7 * u);
      for (let k = 0; k < 3; k++) {
        const a = x0 + k * gap + post / 2,
          b = a + gap;
        line(c, near, 3 * u, [a, 24 * u], [b, 24 * u + gap * 0.8]);
        line(c, near, 3 * u, [a, 24 * u + gap * 0.8], [b, 24 * u]);
      }
      // mussels, up to where the tide leaves them
      for (let k = 0; k < 4; k++)
        for (let j = 0; j < 11; j++)
          oval(
            c,
            x0 + k * gap + rand() * post,
            h * 0.88 - rand() ** 1.6 * 70 * u,
            1.7 * u,
            2.4 * u,
            mix(water.silD, "#8fb0c4", rand() * 0.16),
          );
    }
    bank(c, s, mix(water.silD, water.water[1], 0.45), 0.87, 10, 3);
    // the anchor and its chain
    const iron = mix(water.sil, "#8ea3c8", 0.42);
    c.save();
    c.translate(w * 0.17, h * 0.88);
    c.rotate(0.2);
    line(c, iron, 5 * u, [0, -38 * u], [0, 0]);
    line(c, iron, 5 * u, [-12 * u, -30 * u], [12 * u, -30 * u]);
    curve(c, iron, 5 * u, -20 * u, -13 * u, -13 * u, 3 * u, 0, 3 * u);
    curve(c, iron, 5 * u, 20 * u, -13 * u, 13 * u, 3 * u, 0, 3 * u);
    c.lineWidth = 3 * u;
    c.beginPath();
    c.arc(0, -44 * u, 5 * u, 0, TAU);
    c.stroke();
    c.restore();
    c.setLineDash([4 * u, 4.5 * u]);
    curve(c, iron, 2 * u, w * 0.17 + 9 * u, h * 0.88 - 49 * u, w * 0.26, h * 0.6, w * 0.29, 0);
    c.setLineDash([]);
  },
  live(c, s) {
    const { w, u, t } = s;
    PIER.forEach((q, k) => {
      const swing = Math.sin(t * 0.6 + k * 1.7) * 0.12;
      c.save();
      c.translate(w * q + 5 * u, 6 * u);
      c.rotate(swing);
      glow(c, 0, 13 * u, (46 + 3 * Math.sin(t * 1.7 + k * 2)) * u, "#ffc878", 0.36);
      line(c, "#0d1a3c", 1.4 * u, [0, 0], [0, 7 * u]);
      c.fillStyle = "#0d1a3c";
      c.fillRect(-4 * u, 6 * u, 8 * u, 2.5 * u);
      c.fillRect(-4 * u, 17 * u, 8 * u, 2 * u);
      oval(c, 0, 12.8 * u, 3.6 * u, 4.6 * u, "#f3cd8a");
      c.restore();
    });
    clump(c, s, ["#2b5874", "#34707f"], 0.035, 8, 84);
    clump(c, s, ["#34707f", "#3b7f88"], 0.1, 5, 56);
    clump(c, s, ["#2b5874", "#34707f"], 0.37, 4, 30);
    clump(c, s, ["#34707f", "#2b5874"], 0.97, 7, 72);
  },
  floor(c, s) {
    const rand = rng(7);
    for (const q of [0.05, 0.4, 0.62, 0.9, 0.97]) {
      const size = (10 + rand() * 13) * s.u;
      rock(
        c,
        s.w * q,
        ground(s.w, s.h, s.w * q) + 3 * s.u,
        size,
        mix(s.water.bed, "#7f90b8", 0.16 + rand() * 0.12),
        "#ffffff10",
      );
    }
    stones(c, s, 26, "#b9c6dc");
  },
};

// Reed Marsh: roots, reeds and the underside of lily pads
const PADS = [
  [0.1, 25],
  [0.25, 18],
  [0.47, 28],
  [0.63, 16],
  [0.88, 27],
];
const marsh = {
  back(c, s) {
    const { w, h, u, water } = s,
      rand = rng(23);
    // reeds further off, standing right up through the surface
    for (const [count, tint, wide] of [
      [46, 0.72, 2.6],
      [30, 0.4, 3.8],
    ])
      for (let k = 0; k < count; k++) {
        const edge = rand() ** 1.5 * 0.42,
          x = w * (k % 2 ? edge : 1 - edge),
          lean = (rand() - 0.5) * 22 * u;
        const color = mix(water.silD, water.water[1], tint);
        curve(c, color, (wide + rand() * 1.5) * u, x, h, x - lean * 0.2, h * 0.5, x + lean, -5);
      }
    bank(c, s, mix(water.silD, water.water[1], 0.35), 0.86, 9, 2);
    // an old willow's roots reach in from the right
    const bark = mix(water.sil, "#6b5a45", 0.36),
      top = h * 0.88 - Math.min(h * 0.5, 150 * u);
    c.fillStyle = bark;
    c.beginPath();
    c.moveTo(w, top - 26 * u);
    c.quadraticCurveTo(w - 34 * u, top - 14 * u, w - 40 * u, top + 16 * u);
    c.quadraticCurveTo(w - 20 * u, top + 24 * u, w, top + 40 * u);
    c.fill();
    for (const [reach, high, thick] of [
      [112, 30, 5],
      [84, 6, 8],
      [58, 34, 6],
      [40, 4, 10],
      [16, 30, 8],
    ])
      curve(
        c,
        bark,
        thick * u,
        w - 14 * u,
        top + 4 * u,
        w - reach * 0.95 * u,
        top + high * u,
        w - reach * u,
        h * 0.92,
      );
  },
  live(c, s) {
    const { w, h, u, t } = s;
    PADS.forEach(([q, size], k) => {
      const x = w * q + Math.sin(t * 0.3 + k * 2) * 3 * u,
        low = h * 0.88,
        foot = w * q + (k % 2 ? 16 : -14) * u,
        sway = Math.sin(t * 0.4 + k) * 9 * u;
      curve(c, "#3f77596b", 1.8 * u, x, 3 * u, x + sway, h * 0.45, foot, low);
      oval(c, x, 2 * u, size * u, 5 * u, k % 2 ? "#3a6f50" : "#457f59");
      oval(c, x, 0.5 * u, size * 0.8 * u, 3 * u, "#5c9668");
    });
    // fireflies above the water
    for (let k = 0; k < 5; k++) {
      const on = Math.max(0, Math.sin(t * 0.8 + k * 2.4)),
        x = w * (0.17 + k * 0.16) + Math.sin(t * 0.35 + k * 3) * 10 * u;
      glow(c, x, 8 * u, 17 * u, "#e9f58a", 0.12 + on * 0.42);
    }
    clump(c, s, ["#2f6a54", "#3b7a59", "#275a4a"], 0.05, 9, 128, 4.6);
    clump(c, s, ["#3b7a59", "#2f6a54"], 0.17, 4, 70, 4.6);
    clump(c, s, ["#2f6a54", "#275a4a", "#3b7a59"], 0.95, 8, 104, 4.6);
  },
  floor(c, s) {
    const { w, h, u, water } = s,
      x = w * 0.39,
      y = ground(w, h, x),
      bark = mix(water.bed, "#8a7452", 0.42);
    // a sunken log
    c.save();
    c.translate(x, y);
    c.rotate(0.07);
    c.fillStyle = bark;
    c.beginPath();
    c.roundRect(-30 * u, -9 * u, 60 * u, 15 * u, 6 * u);
    c.fill();
    line(c, bark, 5 * u, [6 * u, -5 * u], [13 * u, -16 * u]);
    line(c, "#0b242633", 1.3 * u, [-20 * u, -3 * u], [12 * u, -3 * u]);
    line(c, "#0b242633", 1.3 * u, [-10 * u, 1.5 * u], [17 * u, 1.5 * u]);
    oval(c, 28 * u, -1.5 * u, 4 * u, 7.2 * u, mix(water.bed, "#b89f70", 0.5));
    oval(c, 28 * u, -1.5 * u, 2 * u, 3.8 * u, bark);
    for (const dx of [-22, -14, -3]) oval(c, dx * u, -9 * u, 7 * u, 2.6 * u, "#3f7a55");
    c.restore();
    stones(c, s, 34, "#a8b07a", 0.8);
  },
};

// Glass Lake: drowned pines and pale boulders in clear water
const lake = {
  clear: true,
  back(c, s) {
    const { w, h, u, water } = s,
      rand = rng(64);
    bank(c, s, mix(water.water[0], water.water[1], 0.35), 0.68, 26, 4);
    const pine = (q, tall, color) => {
      const x = w * q,
        base = h * 0.9,
        size = Math.min(h * 0.72, 230 * u) * tall,
        lean = (rand() - 0.5) * 10 * u;
      shape(c, color, [x - size * 0.022, base], [x + lean, base - size], [x + size * 0.022, base]);
      for (let k = 0; k < 11; k++) {
        const up = 0.2 + k * 0.068,
          y = base - size * up,
          at = x + lean * up,
          long = size * 0.2 * (1.08 - up) * (0.65 + rand() * 0.5);
        for (const side of [-1, 1])
          if (rand() > 0.16)
            curve(
              c,
              color,
              Math.max(0.6, size * 0.011 * (1.2 - up)),
              at,
              y,
              at + side * long * 0.6,
              y - long * 0.04,
              at + side * long,
              y + long * 0.34,
            );
      }
    };
    const far = mix(water.water[0], water.water[1], 0.62),
      near = mix(water.silD, water.water[1], 0.62);
    for (const [q, tall] of [
      [0.27, 0.74],
      [0.4, 0.56],
      [0.55, 0.8],
      [0.69, 0.6],
    ])
      pine(q, tall, far);
    bank(c, s, mix(water.silD, water.water[1], 0.32), 0.86, 11, 1);
    pine(0.11, 1.04, near);
    pine(0.86, 0.92, near);
    pine(0.97, 0.66, near);
  },
  live(c, s) {
    clump(c, s, ["#3f7f92", "#34688a"], 0.2, 5, 32, 4.6);
    clump(c, s, ["#34688a", "#3f7f92"], 0.67, 4, 26, 4.6);
  },
  floor(c, s) {
    const { w, h, u, water } = s;
    for (const [q, size, tint] of [
      [0.13, 25, 0.36],
      [0.035, 36, 0.27],
      [0.86, 30, 0.38],
      [0.975, 41, 0.28],
      [0.39, 11, 0.36],
      [0.62, 13, 0.32],
    ])
      rock(
        c,
        w * q,
        ground(w, h, w * q) + 2 * u,
        size * u,
        mix(water.bed, "#b4cade", tint),
        "#ffffff1c",
      );
    stones(c, s, 60, "#c9dcea", 1.3);
  },
  glint(c, s) {
    // moonlight rippling over the lake bed
    const { w, h, u, t } = s;
    c.save();
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x < w + 9; x += 9) c.lineTo(x, ground(w, h, x) + 2 * u);
    c.lineTo(w + 9, h);
    c.clip();
    c.strokeStyle = "#d9f2ff30";
    c.lineCap = "round";
    for (let row = 0; row < 4; row++) {
      const y = h * (0.905 + row * 0.027),
        near = 1 + row * 0.35;
      c.lineWidth = 0.9 * u * near;
      c.setLineDash([17 * u * near, 13 * u * near, 7 * u * near, 21 * u * near]);
      c.lineDashOffset = (row * 23 + Math.sin(t * 0.13 + row) * 16) * u;
      c.beginPath();
      for (let x = 0; x < w + 7; x += 7) {
        const a = x / u;
        c.lineTo(
          x,
          y +
            (Math.sin(a * 0.1 + t * 0.6 + row * 2) * 2.6 +
              Math.sin(a * 0.17 - t * 0.45 + row) * 2) *
              u,
        );
      }
      c.stroke();
    }
    c.restore();
  },
};

// Ember Reef: a reef wall falling away into blue
const reef = {
  rooted: true,
  back(c, s) {
    const { w, h, u, water } = s,
      rand = rng(12),
      far = mix(water.water[0], water.water[1], 0.5),
      near = mix("#4a3b78", water.water[1], 0.45),
      up = (k) => h * 0.9 - k * Math.min(h * 0.72, 230 * u);
    c.fillStyle = far;
    c.beginPath();
    c.moveTo(0, up(0.86));
    c.bezierCurveTo(w * 0.12, up(0.92), w * 0.16, up(0.62), w * 0.27, up(0.54));
    c.bezierCurveTo(w * 0.36, up(0.46), w * 0.34, up(0.2), w * 0.52, up(0.1));
    c.lineTo(w, up(0.1));
    c.lineTo(w, h);
    c.lineTo(0, h);
    c.fill();
    for (const [q, k] of [
      [0.02, 0.86],
      [0.08, 0.84],
      [0.13, 0.74],
      [0.18, 0.61],
      [0.24, 0.55],
      [0.29, 0.5],
      [0.33, 0.36],
    ])
      coral(c, far, w * q, up(k) + 3 * u, 9 * u, 4 * u, 2, rand, (rand() - 0.5) * 0.5);
    c.fillStyle = near;
    c.beginPath();
    c.moveTo(w, up(0.56));
    c.bezierCurveTo(w * 0.86, up(0.56), w * 0.88, up(0.32), w * 0.74, up(0.25));
    c.bezierCurveTo(w * 0.6, up(0.16), w * 0.4, up(0.1), 0, up(0.18));
    c.lineTo(0, h);
    c.lineTo(w, h);
    c.fill();
    for (const [q, k] of [
      [0.74, 0.24],
      [0.8, 0.29],
      [0.86, 0.4],
      [0.92, 0.51],
      [0.98, 0.55],
    ])
      coral(c, near, w * q, up(k) + 3 * u, 11 * u, 5 * u, 2, rand, (rand() - 0.5) * 0.5);
  },
  live(c, s) {
    const { w, h, u, t } = s;
    clump(c, s, ["#6a4488", "#7a4a94"], 0.02, 5, 74);
    clump(c, s, ["#3f8790", "#4f9a9a"], 0.985, 5, 60);
    // sea fans lean with the current
    [
      [0.13, 18, "#c4607a", 5],
      [0.86, 21, "#d6806a", 9],
    ].forEach(([q, size, color, seed], k) =>
      coral(
        c,
        color,
        w * q,
        ground(w, h, w * q) + 5 * u,
        size * u,
        size * 0.33 * u,
        4,
        rng(seed),
        Math.sin(t * 0.6 + k * 2) * 0.05,
      ),
    );
  },
  floor(c, s) {
    const { w, h, u } = s,
      at = (q, size, draw) => {
        c.save();
        c.translate(w * q, ground(w, h, w * q) + 5 * u);
        c.scale(size * u, size * u);
        draw();
        c.restore();
      };
    const table = (color, top) => {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(-4, 0);
      c.quadraticCurveTo(-3, -20, -26, -28);
      c.lineTo(26, -28);
      c.quadraticCurveTo(3, -20, 5, 0);
      c.fill();
      oval(c, 0, -29, 28, 4.6, top);
    };
    const tubes = (color, mouth) => {
      for (const [x, tall] of [
        [-9, 30],
        [9, 24],
        [0, 42],
      ]) {
        c.fillStyle = color;
        c.beginPath();
        c.roundRect(x - 5.5, -tall, 11, tall + 4, 4);
        c.fill();
        oval(c, x, 1 - tall, 5.5, 2.6, mouth);
      }
    };
    const brain = (color, groove) => {
      c.beginPath();
      c.ellipse(0, 0, 21, 17, 0, Math.PI, 0);
      c.clip();
      c.fillStyle = color;
      c.fillRect(-22, -18, 44, 20);
      c.strokeStyle = groove;
      c.lineWidth = 1.6;
      for (let k = 1; k < 5; k++) {
        c.beginPath();
        for (let a = Math.PI; a < TAU + 0.1; a += 0.1) {
          const r = k * 4.4 + Math.sin(a * 9 + k) * 1.2;
          c.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r);
        }
        c.stroke();
      }
    };
    at(0.23, 0.9, () => table("#7f5492", "#a372ab"));
    at(0.045, 0.95, () => tubes("#c18d5a", "#6d434f"));
    at(0.745, 0.72, () => tubes("#a9699a", "#543163"));
    at(0.37, 0.72, () => brain("#47838e", "#6cacac"));
    at(0.965, 1.05, () => brain("#b07848", "#d59f69"));
    at(0.63, 0.55, () => brain("#93507a", "#bf7f98"));
  },
};

// The Long Deep: a trench, old bones and warm vents
const VENTS = [
  [0.8, 58, 11],
  [0.89, 84, 14],
  [0.97, 46, 12],
];
const deep = {
  dark: true,
  back(c, s) {
    const { w, h, u, water } = s,
      rand = rng(88);
    // the walls of the trench close in, one behind the other
    [
      [0.38, mix(water.water[0], water.water[1], 0.62)],
      [0.24, mix(water.silD, water.water[1], 0.66)],
      [0.12, mix(water.sil, water.silD, 0.24)],
    ].forEach(([reach, color], k) => {
      for (const side of [0, 1]) {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(side ? w : 0, 0);
        for (let y = 0; y <= 10; y++) {
          const ledge = (rand() - 0.5) * 0.07 + (y / 10) ** 2 * 0.13,
            q = Math.max(0.01, reach * (0.55 + (0.35 * y) / 10) + ledge);
          c.lineTo(w * (side ? 1 - q : q), (h * y) / 10 + rand() * 8 * u * k);
        }
        c.lineTo(side ? w : 0, h);
        c.fill();
      }
    });
    bank(c, s, mix(water.bed, water.water[1], 0.4), 0.88, 7, 2);
    // Somebody very large came to rest here
    const bone = mix(water.bed, "#aab6da", 0.4),
      y = h * 0.905;
    curve(c, bone, 6 * u, w * 0.2, y - 9 * u, w * 0.4, y - 34 * u, w * 0.66, y - 3 * u);
    for (let k = 0; k < 7; k++) {
      const x = w * (0.3 + k * 0.047),
        tall = (58 - Math.abs(k - 2.4) * 8) * u;
      curve(c, bone, 3.6 * u, x, y - 14 * u, x - 13 * u, y - tall * 0.95, x + 14 * u, y - tall);
    }
    c.save();
    c.translate(w * 0.17, y - 9 * u);
    c.rotate(0.12);
    c.fillStyle = bone;
    c.beginPath();
    c.moveTo(20 * u, -13 * u);
    c.quadraticCurveTo(2 * u, -21 * u, -14 * u, -7 * u);
    c.quadraticCurveTo(-32 * u, 1 * u, -46 * u, 5 * u);
    c.quadraticCurveTo(-20 * u, 11 * u, 18 * u, 9 * u);
    c.fill();
    oval(c, 4 * u, -4 * u, 4 * u, 3.4 * u, mix(water.sil, water.bed, 0.4));
    c.restore();
  },
  live(c, s) {
    const { w, h, u, t } = s;
    // warm smoke from the vents
    VENTS.forEach(([q, tall], k) => {
      const x = w * q,
        y = ground(w, h, x) - tall * u;
      for (let j = 0; j < 9; j++) {
        const age = (j / 9 + t * 0.055 + k * 0.3) % 1,
          wide = (9 + age * 26) * u;
        c.globalAlpha = Math.min(1, age * 6) * (1 - age) * 0.5;
        c.drawImage(
          smoke(),
          x + Math.sin(age * 5 + t * 0.3 + k) * 9 * u * age - wide,
          y - age * 82 * u - wide,
          wide * 2,
          wide * 2,
        );
      }
      c.globalAlpha = 1;
      glow(c, x, y, 22 * u, "#ff9f78", 0.3 + 0.06 * Math.sin(t * 1.1 + k * 2));
    });
    const rand = rng(303);
    for (let k = 0; k < 16; k++) {
      const x = w * rand() + Math.sin(t * 0.2 + k) * 8 * u,
        y = h * (0.12 + 0.72 * rand()) + Math.cos(t * 0.17 + k * 2) * 6 * u,
        on = 0.25 + 0.75 * Math.max(0, Math.sin(t * 0.55 + k * 1.9));
      glow(c, x, y, 7 * u, "#79dff0", on * 0.42);
      oval(c, x, y, 0.9 * u, 0.9 * u, k % 3 ? "#8feaf0a0" : "#c9b2ffa0");
    }
  },
  floor(c, s) {
    const { w, h, u, water } = s;
    for (const [q, tall, wide] of VENTS) {
      const x = w * q,
        y = ground(w, h, x) + 6 * u,
        top = y - (tall + 6) * u,
        color = mix(water.bed, "#6a5f8c", 0.32);
      shape(
        c,
        color,
        [x - wide * u, y],
        [x - wide * 0.62 * u, y - tall * 0.45 * u],
        [x - wide * 0.66 * u, y - tall * 0.6 * u],
        [x - wide * 0.36 * u, top],
        [x + wide * 0.36 * u, top],
        [x + wide * 0.56 * u, y - tall * 0.5 * u],
        [x + wide * u, y],
      );
      oval(c, x, top, wide * 0.36 * u, 1.8 * u, "#c98078");
    }
    for (const [q, size] of [
      [0.05, 17],
      [0.61, 9],
      [0.73, 11],
    ])
      rock(
        c,
        w * q,
        ground(w, h, w * q) + 4 * u,
        size * u,
        mix(water.bed, "#7a86bd", 0.18),
        "#ffffff0c",
      );
    // tube worms keep warm around the vents
    for (let k = 0; k < 9; k++) {
      const x = w * (0.835 + (k % 5) * 0.024) + (k % 2) * 3 * u,
        y = ground(w, h, x) + 5 * u,
        tall = (11 + ((k * 7) % 11)) * u;
      line(c, "#8d8fb6", 2.4 * u, [x, y], [x + (k % 3) - 1, y - tall]);
      oval(c, x + (k % 3) - 1, y - tall - 1.5 * u, 2 * u, 3.4 * u, "#b9586e");
    }
    stones(c, s, 24, "#8f9bd0");
  },
};

// Moonflower Bay: vines in bloom
const bloom = (c, x, y, r, open, turn) => {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  // Shut, the petals hang together like a bell. Open, they lie all the way round.
  for (const [count, size, color] of [
    [7, 1, "#b8749f"],
    [7, 0.76, "#d793b8"],
  ])
    for (let k = 0; k < count; k++) {
      c.save();
      c.rotate(Math.PI / 2 + ((k - 3) / 3.5) * Math.PI * (0.16 + 0.84 * open));
      oval(c, r * 0.5 * size, 0, r * 0.52 * size, r * (0.15 + 0.08 * open), color);
      c.restore();
    }
  oval(c, 0, 0, r * 0.18, r * 0.18, "#f0dca0");
  c.restore();
};
const VINES = [
  [0.07, 1, [0.2, 0.47, 0.72]],
  [0.93, -1, [0.12, 0.36, 0.62]],
];
const bay = {
  back(c, s) {
    const { w, h, u, water } = s,
      rand = rng(17),
      far = mix(water.water[0], water.water[1], 0.6),
      near = mix(water.silD, water.water[1], 0.5);
    bank(c, s, far, 0.76, 22, 5);
    // garlands further off, hanging from the surface
    for (let k = 0; k < 15; k++) {
      const q = (k + rand() * 0.7) / 15,
        middle = 1 - Math.abs(2 * q - 1),
        long = Math.min(h * 0.8, 240 * u) * (0.72 - middle * 0.5) * (0.6 + rand() * 0.6),
        x = w * q,
        lean = (rand() - 0.5) * 14 * u,
        color = k % 2 ? far : near;
      curve(c, color, 2 * u, x, 0, x + lean, long * 0.5, x + lean * 0.4, long);
      for (let y = 12 * u, j = 0; y < long; y += 12 * u, j++) {
        const along = y / long;
        oval(
          c,
          x + lean * 1.2 * along * (1 - along * 0.6) + (j % 2 ? 5 : -5) * u,
          y,
          6 * u,
          2.4 * u,
          color,
          j % 2 ? 0.5 : -0.5,
        );
      }
      oval(c, x + lean * 0.4, long + 4 * u, 3.6 * u, 6 * u, mix("#a8709f", water.water[1], 0.42));
    }
    bank(c, s, near, 0.87, 9, 2);
  },
  live(c, s) {
    const { w, h, u, t } = s,
      foot = h * 0.92;
    VINES.forEach(([q, side, flowers], v) => {
      const at = (y) => w * q + Math.sin(y / (46 * u) + t * 0.35 + v * 2) * 7 * u;
      c.strokeStyle = "#3f7a72";
      c.lineWidth = 3 * u;
      c.lineCap = "round";
      c.beginPath();
      for (let y = -4; y < foot; y += 8 * u) c.lineTo(at(y), y);
      c.stroke();
      for (let y = 10 * u, k = 0; y < foot; y += 21 * u, k++) {
        const to = k % 2 ? 1 : -1,
          turn = to * (0.45 + 0.08 * Math.sin(t * 0.6 + k));
        oval(
          c,
          at(y) + to * 9 * u,
          y + 4 * u,
          10 * u,
          3.6 * u,
          k % 2 ? "#3f7a72" : "#54907c",
          turn,
        );
      }
      flowers.forEach((share, k) => {
        const y = foot * share,
          open = 0.5 + 0.5 * Math.sin(t * 0.17 + k * 2.1 + v * 1.3),
          x = at(y) + side * 13 * u;
        glow(c, x, y, 34 * u, "#ffc4e0", 0.1 + 0.24 * open);
        curve(c, "#3f7a72", 2 * u, at(y - 8 * u), y - 8 * u, x, y - 10 * u, x, y);
        bloom(c, x, y, 13 * u, open, Math.sin(t * 0.5 + k) * 0.08);
      });
    });
    // petals coming down
    for (let k = 0; k < 7; k++) {
      const fall = (k * 0.37 + t * 0.016) % 1;
      c.globalAlpha = Math.min(1, fall * 8, (1 - fall) * 8) * 0.55;
      oval(
        c,
        w * ((k * 0.31 + 0.12) % 1) + Math.sin(t * 0.5 + k * 2) * 12 * u,
        h * 0.9 * fall,
        3.6 * u,
        1.8 * u,
        "#e3a3c4",
        Math.sin(t * 0.6 + k) * 0.8,
      );
    }
    c.globalAlpha = 1;
    clump(c, s, ["#46608f", "#3f7a80"], 0.02, 5, 44);
    clump(c, s, ["#3f7a80", "#46608f"], 0.98, 5, 48);
  },
  floor(c, s) {
    const { w, h, u, water } = s,
      rand = rng(52);
    for (const [q, size] of [
      [0.12, 15],
      [0.63, 10],
      [0.9, 18],
    ])
      rock(
        c,
        w * q,
        ground(w, h, w * q) + 4 * u,
        size * u,
        mix(water.bed, "#8a86bd", 0.22),
        "#ffffff10",
      );
    stones(c, s, 18, "#b9a6dc");
    for (let k = 0; k < 24; k++) {
      const x = w * rand();
      oval(
        c,
        x,
        ground(w, h, x) + 4 * u + rand() * h * 0.08,
        3.6 * u,
        1.7 * u,
        mix("#d58fb8", water.bed, rand() * 0.55),
        rand() * 3,
      );
    }
  },
};

// Sunken City: somebody still lights the lamps
const rise = (s, k) => s.h * 0.9 - k * Math.min(s.h * 0.72, 250 * s.u);
const LAMPS = [
  [0.2, 0.46, 1],
  [0.83, 0.42, 1],
  [0.055, 0.56, 1.3],
  [0.015, 0.34, 1.3],
  [0.965, 0.36, 1.3],
];
const city = {
  back(c, s) {
    const { w, h, u, water } = s;
    const tower = (q, width, k, color, roof) => {
      const x = w * q,
        half = (width * u) / 2,
        top = rise(s, k);
      c.fillStyle = color;
      c.fillRect(x - half, top, half * 2, h - top);
      c.fillRect(x - half - 3 * u, top, half * 2 + 6 * u, 5 * u);
      if (roof === "dome") {
        c.beginPath();
        c.ellipse(x, top + 1, half * 0.96, half, 0, Math.PI, 0);
        c.fill();
        c.fillRect(x - 1.2 * u, top - half - 9 * u, 2.4 * u, 10 * u);
      } else if (roof === "spire")
        shape(
          c,
          color,
          [x - half - 3 * u, top + 1],
          [x, top - half * 2.3],
          [x + half + 3 * u, top + 1],
        );
      else
        shape(
          c,
          color,
          [x - half, top + 1],
          [x - half, top - 14 * u],
          [x - half * 0.3, top - 5 * u],
          [x + half * 0.2, top - 10 * u],
          [x + half, top + 1],
        );
    };
    const far = mix(water.water[0], water.water[1], 0.42),
      middle = mix(water.silD, water.water[1], 0.56),
      near = mix(water.sil, water.silD, 0.24);
    tower(0.35, 26, 0.62, far, "spire");
    tower(0.47, 40, 0.42, far, "dome");
    tower(0.62, 20, 0.72, far, "spire");
    tower(0.72, 34, 0.4, far, "broken");
    tower(0.2, 34, 0.58, middle, "dome");
    tower(0.83, 32, 0.64, middle, "spire");
    // the bridge between them
    const x0 = w * 0.2,
      span = (w * 0.63) / 4,
      deck = rise(s, 0.29),
      a = span * 0.39,
      crown = Math.min(a * 0.85, (h * 0.88 - deck) * 0.6);
    c.fillStyle = middle;
    c.fillRect(x0, deck - 4 * u, span * 4, 4 * u + 1);
    c.beginPath();
    c.rect(x0, deck, span * 4, h - deck);
    for (let k = 0; k < 4; k++) {
      const x = x0 + span * (k + 0.5);
      c.moveTo(x + a, h);
      c.lineTo(x + a, deck + 7 * u + crown);
      c.ellipse(x, deck + 7 * u + crown, a, crown, 0, 0, Math.PI, true);
      c.lineTo(x - a, h);
      c.closePath();
    }
    c.fill("evenodd");
    tower(0.03, 48, 0.72, near, "broken");
    tower(0.98, 44, 0.52, near, "dome");
    const pane = (q, k, size, color) => {
      const x = w * q,
        y = rise(s, k),
        r = 3.6 * u * size;
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(x - r, y);
      c.arc(x, y - r * 1.9, r, Math.PI, 0);
      c.lineTo(x + r, y);
      c.fill();
    };
    const dark = mix(water.sil, water.water[2], 0.3),
      faint = mix("#ffd98a", water.water[1], 0.55);
    pane(0.2, 0.36, 1, dark);
    pane(0.83, 0.54, 1, dark);
    pane(0.015, 0.56, 1.3, dark);
    pane(0.055, 0.34, 1.3, dark);
    pane(0.35, 0.5, 0.7, faint);
    pane(0.62, 0.58, 0.7, faint);
    pane(0.47, 0.34, 0.8, mix(water.water[1], water.water[2], 0.3));
    for (const [q, k, size] of LAMPS) pane(q, k, size, "#eec681");
  },
  live(c, s) {
    LAMPS.forEach(([q, k, size], j) => {
      // a flame behind the glass, never quite still
      const flame = 0.8 + 0.12 * Math.sin(s.t * 1.3 + j * 2) + 0.08 * Math.sin(s.t * 3.7 + j * 5);
      glow(c, s.w * q, rise(s, k) - 6 * s.u, 22 * size * s.u, "#ffd98a", 0.42 * flame);
    });
    clump(c, s, ["#2a6470", "#347678"], 0.12, 5, 44);
    clump(c, s, ["#347678", "#2a6470"], 0.9, 6, 48);
    clump(c, s, ["#2a6470"], 0.62, 3, 20);
  },
  floor(c, s) {
    const { w, h, u, water } = s;
    // paving, larger towards the glass
    c.save();
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x < w + 5; x += 5) c.lineTo(x, ground(w, h, x) + 5 * u);
    c.lineTo(w + 5, h);
    c.clip();
    const away = h * 0.66,
      spread = (y) => (y - away) / (h - away);
    for (let y = h * 0.88, row = 0; y < h; row++) {
      const tall = (3 + row * 1.7) * u,
        low = y + tall,
        wide = 58 * u,
        side = (k, y) => w / 2 + (k + (row % 2) / 2) * wide * spread(y);
      for (let k = Math.floor(-w / wide / 1.2) - 1; side(k, low) < w; k++)
        shape(
          c,
          mix(water.bed, "#8aa8b6", 0.05 + ((k * 7 + row * 5 + 990) % 4) * 0.03),
          [side(k, y) + 1.2 * u, y],
          [side(k + 1, y) - 1.2 * u, y],
          [side(k + 1, low) - 1.2 * u, low],
          [side(k, low) + 1.2 * u, low],
        );
      y = low + 1.8 * u;
    }
    c.restore();
    // a fallen column
    const x = w * 0.385,
      stone = mix(water.bed, "#8fb0b8", 0.36),
      edge = mix(water.bed, "#a9c6c8", 0.46);
    c.save();
    c.translate(x, ground(w, h, x) + 4 * u);
    c.rotate(-0.08);
    c.fillStyle = stone;
    c.fillRect(-25 * u, -11 * u, 50 * u, 12 * u);
    c.fillStyle = edge;
    for (let k = 0; k < 3; k++) c.fillRect(-25 * u, (k * 3.9 - 9.5) * u, 50 * u, 1.2 * u);
    c.fillRect(-31 * u, -14 * u, 6.5 * u, 18 * u);
    oval(c, 25 * u, -5 * u, 3.4 * u, 6 * u, edge);
    c.restore();
  },
};

// Aurora Sound: ice overhead and the sky come down to look
const sound = {
  back(c, s) {
    const { w, h, u, water } = s,
      rand = rng(119);
    bank(c, s, mix(water.water[0], water.water[1], 0.68), 0.78, 26, 0.5);
    // stacks of dark rock
    for (const [q, tall, wide, tint] of [
      [0.2, 74, 40, 0.62],
      [0.8, 96, 44, 0.62],
      [0.03, 134, 54, 0.2],
      [0.97, 116, 60, 0.2],
    ]) {
      const x = w * q,
        base = h * 0.92,
        color = mix(water.silD, water.sil, 0.25),
        points = [[x - wide * u, base]];
      for (let k = 1; k < 5; k++)
        points.push([
          x - wide * (1 - k * 0.19) * u,
          base - tall * (k * 0.24 - 0.08 + rand() * 0.06) * u,
        ]);
      points.push([x + wide * 0.14 * u, base - tall * u]);
      for (let k = 4; k; k--)
        points.push([
          x + wide * (1 - k * 0.17) * u,
          base - tall * (k * 0.22 - 0.1 + rand() * 0.08) * u,
        ]);
      points.push([x + wide * u, base]);
      c.globalAlpha = 1 - tint;
      shape(c, color, ...points);
      c.globalAlpha = 1;
    }
    // the underside of the ice, with an open lead where the light comes in
    const deepness = (q) => (Math.abs(q - 0.4) / 0.6) ** 1.3;
    for (const [low, color, step] of [
      [46, mix(water.water[0], "#a9d3e4", 0.16), 0.085],
      [27, mix(water.water[0], "#c4e4ee", 0.38), 0.062],
    ]) {
      const points = [[0, 0]];
      for (let q = 0; q < 1 + step; q += step)
        points.push(
          [w * q, (4 + low * deepness(q) * (0.55 + rand() * 0.5)) * u],
          [w * (q + step * 0.55), (3 + low * deepness(q) * (0.2 + rand() * 0.35)) * u],
        );
      points.push([w * 1.2, 0]);
      shape(c, color, ...points);
    }
  },
  live(c, s) {
    const { w, h, u, t } = s,
      tall = Math.min(h * 0.4, 92 * u);
    // one ribbon, folded across the water
    for (let x = 0; x < w; x += 4) {
      const a = x / u,
        fold = Math.sin(a * 0.021 + t * 0.19) + 0.5 * Math.sin(a * 0.047 - t * 0.13),
        bright = 0.5 + 0.5 * Math.sin(a * 0.036 - t * 0.27 + fold);
      c.globalAlpha = 0.13 + 0.25 * bright;
      c.drawImage(
        aurora(),
        x,
        h * 0.2 + fold * 13 * u - tall * 0.3 * bright,
        4,
        tall * (0.8 + 0.4 * bright),
      );
    }
    c.globalAlpha = 1;
    clump(c, s, ["#2b5878", "#346d86"], 0.1, 5, 52);
    clump(c, s, ["#346d86", "#2b5878"], 0.92, 6, 58);
  },
  floor(c, s) {
    const { w, h, u, water } = s;
    for (const [q, size] of [
      [0.05, 24],
      [0.16, 13],
      [0.62, 12],
      [0.95, 27],
      [0.84, 12],
    ]) {
      const x = w * q,
        y = ground(w, h, x) + 5 * u,
        r = size * u;
      shape(
        c,
        mix(water.bed, water.sil, 0.35),
        [x - r, y],
        [x - r * 0.72, y - r * 0.55],
        [x - r * 0.1, y - r * 0.86],
        [x + r * 0.6, y - r * 0.62],
        [x + r, y],
      );
      // frost where the light falls
      shape(
        c,
        mix(water.bed, "#c4e4ee", 0.42),
        [x - r * 0.72, y - r * 0.55],
        [x - r * 0.1, y - r * 0.86],
        [x + r * 0.6, y - r * 0.62],
        [x - r * 0.05, y - r * 0.62],
      );
    }
    stones(c, s, 34, "#b9d6e4");
  },
};
const SCENES = { cove, marsh, lake, reef, deep, bay, city, sound };

/* ----- putting them together ----- */
function painting(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"));
  return canvas;
}
const once = (make) => {
  let made;
  return () => (made ??= make());
};
// Soft lights and smoke to stamp, which is cheaper than making gradients for every frame
const smoke = once(() => painting(48, 48, (c) => glow(c, 24, 24, 24, "#7484c0", 0.55)));
const aurora = once(() =>
  painting(1, 64, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, "#a58be000");
    g.addColorStop(0.35, "#8f9ae0a0");
    g.addColorStop(0.72, "#7ff0cce0");
    g.addColorStop(1, "#7ff0cc00");
    c.fillStyle = g;
    c.fillRect(0, 0, 1, 64);
  }),
);
const moonbeam = once(() =>
  painting(32, 64, (c) => {
    const across = c.createLinearGradient(0, 0, 32, 0),
      down = c.createLinearGradient(0, 0, 0, 64);
    for (const [at, a] of [
      [0, "00"],
      [0.4, "ff"],
      [0.6, "ff"],
      [1, "00"],
    ])
      across.addColorStop(at, "#e6f5ff" + a);
    down.addColorStop(0, "#fff");
    down.addColorStop(1, "#fff0");
    c.fillStyle = across;
    c.fillRect(0, 0, 32, 64);
    c.globalCompositeOperation = "destination-in";
    c.fillStyle = down;
    c.fillRect(0, 0, 32, 64);
  }),
);
// The parts that never move are kept with the canvas they were painted for, and go when it does.
const kept = new WeakMap();
function stills(c, name, s, scale) {
  const key = [name, s.w, s.h, scale].join();
  let own = kept.get(c.canvas);
  if (own?.key === key) return own;
  const { water, w, h, u } = s,
    scene = SCENES[name],
    // Whole screen pixels, so putting a layer back is a plain copy
    snap = (n) => Math.round(n * scale) / scale,
    layer = (x, y, wide, tall, draw) => ({
      x,
      y,
      wide: snap(wide),
      tall: snap(tall),
      picture: painting(Math.round(wide * scale), Math.round(tall * scale), (c) => {
        c.scale(scale, scale);
        c.translate(-x, -y);
        draw(c);
      }),
    }),
    margin = snap(10 * u),
    top = snap(Math.max(0, h * 0.87 - 104 * u));
  own = {
    key,
    back: layer(0, 0, w, h, (c) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      water.water.forEach((color, i) => g.addColorStop([0, 0.55, 1][i], color));
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      glow(c, w * 0.32, 0, w * 0.68, water.sky[2], scene.dark ? 0.16 : 0.36);
      scene.back(c, s);
    }),
    // Moonlight, all falling the same way. A little wider than the tank, to have room to drift.
    beams: layer(-margin, 0, w + margin * 2, h * 0.86, (c) => {
      const rand = rng(61);
      for (let k = 0; k < 6; k++) {
        c.save();
        c.transform(1, 0, (-0.17 * w) / h, 1, w * (0.02 + k * 0.17), 0);
        c.drawImage(moonbeam(), 0, 0, (26 + rand() * 46) * u, h * 0.86);
        c.restore();
      }
    }),
    floor: layer(0, top, w, h - top, (c) => {
      const g = c.createLinearGradient(0, h * 0.86, 0, h);
      g.addColorStop(0, mix(water.bed, water.sky[2], scene.dark ? 0.08 : 0.15));
      g.addColorStop(1, mix(water.bed, water.water[2], 0.35));
      if (scene.rooted) scene.floor(c, s);
      sand(c, s, g);
      if (scene.rooted) stones(c, s, 26, "#c9b6dc");
      else scene.floor(c, s);
    }),
  };
  kept.set(c.canvas, own);
  return own;
}

// Paint a whole scene, ready for ornaments and fish. The canvas is already scaled. When only part of
// the width is on the screen, `seen` is how much. Things grow a little to fill the longer view.
export function paintScene(c, name, w, h, t, scale, seen = w) {
  const scene = SCENES[name],
    s = {
      w,
      h,
      t,
      u: Math.min(h, Math.sqrt(w * seen) * 0.9) / 220,
      water: WATERS[HOMES.indexOf(name)],
    },
    { back, beams, floor } = stills(c, name, s, scale),
    rand = rng(500 + HOMES.indexOf(name));
  const put = ({ picture, x, y, wide, tall }, drift = 0) =>
    c.drawImage(picture, x + Math.round(drift * scale) / scale, y, wide, tall);
  put(back);
  // Two copies that slide across each other, so the light shimmers
  for (const side of [-1, 1]) {
    c.globalAlpha = (scene.dark ? 0.018 : 0.045) * (1 + side * 0.4 * Math.sin(t * 0.26));
    put(beams, side * Math.sin(t * 0.21 + side) * 7 * s.u);
  }
  c.globalAlpha = 1;
  scene.live(c, s);
  const speck = Math.min(1.4, s.u);
  for (let k = 0; k < ((scene.clear ? 20 : 38) * w) / seen; k++) {
    const size = rand() * 1.5 + 0.4,
      x = rand() * w + Math.sin(t * 0.45 + k) * 4,
      y = h - ((rand() * h + t * size * 4) % h);
    oval(c, x, y, size * speck, size * speck, "#def7ff40");
  }
  put(floor);
  scene.glint?.(c, s);
}

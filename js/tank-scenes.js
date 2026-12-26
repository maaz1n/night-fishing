import { WATERS } from "./data.js";
import { rng, TAU } from "./util.js";
import {
  bank,
  bankTop,
  blend,
  clump,
  coral,
  curve,
  distant,
  fade,
  form,
  glow,
  grass,
  ground,
  haze,
  inView,
  kelp,
  line,
  masonry,
  oval,
  overSand,
  painting,
  post,
  ring,
  ripplelight,
  rock,
  rope,
  sand,
  shadow,
  shape,
  stones,
  veil,
} from "./tank-brush.js";

/* ---------- Tank scenery ---------- */
// What stands behind the residents, one scene for each water. Everything here is soft and a little
// hazy so the fish stay the brightest things in the tank.
//
// A scene has up to three parts, from the back to the front:
//   back   the far view, painted once
//   live   plants and lights that move
//   floor  what lies on the sand, painted once (rooted scenes put it behind the sand)
// and `ripples`, how strongly moonlight ripples over the sand.
// Each part gets s: the size w and h, a unit u, the time t and the water's palette. Things are
// placed by a share of the width and sized by u, so nothing stretches when the tank fills a tall
// screen. A phone shows about 120 to 160 units of the width at a time, so every such stretch needs
// something to look at.
const HOMES = ["cove", "marsh", "lake", "reef", "deep", "bay", "city", "sound"];
export const sceneOf = (tank) => HOMES[tank.habitat];
export { ground };

const LIGHT = "#e2f0ff",
  DARK = "#040a1e";
// Paint something standing on the sand at a share of the width, with its foot at 0, 0
const stand = (c, s, q, down, turn, draw, size = 1) => {
  c.save();
  c.translate(s.w * q, ground(s.w, s.h, s.w * q) + down * s.u);
  c.rotate(turn);
  c.scale(s.u * size, s.u * size);
  draw();
  c.restore();
};

/* ----- small things on the sand ----- */
const scallop = (c, s, q, down, size, color, turn = 0) =>
  stand(
    c,
    s,
    q,
    down,
    turn,
    () => {
      oval(c, 0.8, 0.8, 5.4, 2.2, veil(DARK, 0.28));
      form(
        c,
        fade(c, -4, -6, 4, 1, [0, blend(color, LIGHT, 0.3)], [1, blend(color, DARK, 0.25)]),
        () => {
          c.moveTo(-1.2, 1);
          c.quadraticCurveTo(-6.4, -2, -4.6, -5);
          c.quadraticCurveTo(0, -9.4, 4.6, -5);
          c.quadraticCurveTo(6.4, -2, 1.2, 1);
        },
        () => {
          for (let k = -3; k < 4; k++)
            line(c, veil(DARK, 0.2), 0.4, [0, 1], [k * 1.75, -8 + Math.abs(k) * 0.9]);
          ring(c, 0, 1, 4.6, 5, veil(LIGHT, 0.16), 0.5);
        },
      );
    },
    size,
  );
const starfish = (c, s, q, down, size, color, turn = 0) =>
  stand(
    c,
    s,
    q,
    down,
    0,
    () => {
      c.scale(1, 0.6);
      c.rotate(turn);
      const arms = (r, deep) =>
        Array.from({ length: 10 }, (_, k) => {
          const a = (k / 10) * TAU,
            far = k % 2 ? r * deep : r;
          return [Math.cos(a) * far, Math.sin(a) * far];
        });
      c.lineJoin = "round";
      for (const [dx, tint, r] of [
        [0.9, veil(DARK, 0.3), 6.4],
        [0, blend(color, DARK, 0.18), 6.2],
        [-0.3, color, 5.2],
      ]) {
        c.fillStyle = c.strokeStyle = tint;
        c.lineWidth = 1.7;
        c.beginPath();
        for (const [x, y] of arms(r, 0.42)) c.lineTo(x + dx, y + dx);
        c.closePath();
        c.fill();
        if (dx < 0.9) c.stroke();
      }
      for (let k = 0; k < 5; k++)
        for (let j = 0; j < 4; j++) {
          const a = (k / 5) * TAU;
          oval(
            c,
            Math.cos(a) * (1 + j * 1.35),
            Math.sin(a) * (1 + j * 1.35),
            0.4,
            0.4,
            veil(LIGHT, 0.34),
          );
        }
    },
    size,
  );
const whelk = (c, s, q, down, size, color, turn = 0) =>
  stand(
    c,
    s,
    q,
    down,
    turn,
    () => {
      oval(c, 0.6, 0.6, 5.6, 1.8, veil(DARK, 0.28));
      for (let k = 0; k < 5; k++) {
        const r = 3.1 - k * 0.6;
        oval(c, -2.4 + k * 1.75, -r * 0.66, r * 0.8, r, blend(color, k % 2 ? LIGHT : DARK, 0.12));
        curve(
          c,
          veil(DARK, 0.25),
          0.4,
          -1.7 + k * 1.75,
          -r * 1.5,
          -1.2 + k * 1.75,
          -r * 0.7,
          -1.7 + k * 1.75,
          r * 0.1,
        );
      }
      oval(c, -3.4, -1.1, 1, 1.7, blend(color, DARK, 0.55), 0.3);
      oval(c, -1.6, -3.7, 1.4, 0.5, veil(LIGHT, 0.3), -0.3);
    },
    size,
  );

/* ----- the scenes ----- */
// Lantern Cove: under the pier
const PIER = [0.6, 0.78, 0.95];
// The underside of a rowing boat, floating
const hull = (c, x, size, color, u) => {
  c.save();
  c.translate(x, 0);
  c.scale(size * u, size * u);
  form(
    c,
    fade(c, 0, 0, 0, 13, [0, blend(color, LIGHT, 0.16)], [1, blend(color, DARK, 0.4)]),
    () => {
      c.moveTo(-36, -3);
      c.bezierCurveTo(-29, 7, -17, 12, 0, 12);
      c.bezierCurveTo(16, 12, 26, 10, 31, -3);
    },
    () => {
      for (let k = 0; k < 4; k++)
        for (const [dy, tint] of [
          [0, veil(DARK, 0.34)],
          [0.7, veil(LIGHT, 0.1)],
        ])
          curve(c, tint, 0.6, -36 + k * 2, -3 + dy, -2, 4 + k * 5.4 + dy, 31 - k, -3 + dy);
    },
  );
  shape(c, blend(color, DARK, 0.5), [-24, 9], [22, 10.6], [25, 14], [-14, 13.6]);
  shape(c, blend(color, DARK, 0.35), [27, 0], [33, -2], [35, 13], [28, 12]);
  c.restore();
};
// A chain. `along` gives the place this share of the way up it, where it is lost in the water.
const chain = (c, u, along, links, iron, around) => {
  for (let k = 0; k <= links; k++) {
    const [x, y] = along(k / links),
      [nx, ny] = along(k / links + 0.01),
      turn = Math.atan2(ny - y, nx - x),
      dim = blend(iron, around, (k / links) * 0.6);
    if (k % 2) ring(c, x, y, 3.5 * u, 2 * u, dim, 1.2 * u, turn);
    else oval(c, x, y, 3.3 * u, 0.85 * u, blend(dim, LIGHT, 0.1), turn);
  }
};
// An anchor, with the bottom of its arms at 0, 7 and its ring at 0, -49
const anchor = (c, iron, rand) => {
  const metal = fade(
    c,
    -20,
    -40,
    20,
    6,
    [0, blend(iron, LIGHT, 0.22)],
    [0.55, iron],
    [1, blend(iron, DARK, 0.4)],
  );
  ring(c, 0, -49, 5, 5, blend(iron, DARK, 0.2), 2.6);
  ring(c, -0.4, -49.4, 5, 5, veil(LIGHT, 0.16), 0.7);
  shape(c, metal, [-2, -44], [2, -44], [3.6, 2], [-3.6, 2]);
  // stock
  shape(c, blend("#5b4a4c", iron, 0.4), [-16, -38], [16, -38], [14, -33.6], [-14, -33.6]);
  line(c, veil(LIGHT, 0.18), 0.7, [-15, -37.4], [15, -37.4]);
  // arms and flukes
  form(c, metal, () => {
    c.moveTo(-23, -17);
    c.quadraticCurveTo(-17, 6, 0, 7);
    c.quadraticCurveTo(17, 6, 23, -17);
    c.quadraticCurveTo(14, -1, 0, -1.6);
    c.quadraticCurveTo(-14, -1, -23, -17);
  });
  for (const side of [-1, 1])
    shape(
      c,
      blend(iron, LIGHT, side < 0 ? 0.2 : 0.1),
      [side * 24, -21],
      [side * 27.6, -8.6],
      [side * 13, -9],
    );
  for (let k = 0; k < 24; k++)
    oval(
      c,
      (rand() - 0.5) * 5,
      -42 + rand() * 44,
      0.4 + rand() * 0.9,
      0.4 + rand() * 0.7,
      veil(k % 3 ? "#a5654a" : "#cfe0ea", 0.38),
    );
};
// A lantern hanging from 0, 0
const hung = (c) => {
  line(c, "#0d1a3c", 1, [0, 0], [0, 4]);
  ring(c, 0, 5.4, 2, 1.8, "#0d1a3c", 0.8);
  shape(c, "#13214a", [-1.6, 6.4], [1.6, 6.4], [5, 10], [-5, 10]);
  oval(c, 0, 14.6, 4, 5, "#e8a95e");
  oval(c, 0, 14.8, 2.9, 3.9, "#f7cf88");
  oval(c, 0, 15.6, 1.3, 2.3, "#fff0cc");
  c.strokeStyle = "#0d1a3cc0";
  c.lineWidth = 0.6;
  c.beginPath();
  c.ellipse(0, 14.6, 4.2, 5, 0, 0, TAU);
  c.moveTo(0, 9.6);
  c.lineTo(0, 19.6);
  c.moveTo(-4.1, 14.6);
  c.lineTo(4.1, 14.6);
  c.stroke();
  shape(c, "#13214a", [-3.6, 18.8], [3.6, 18.8], [4.4, 21], [-4.4, 21]);
};
// A crab pot standing at 0, 0, and the rope it was let down on
const crabPot = (c, bed) => {
  const slat = blend(bed, "#a08a72", 0.5),
    deep = blend(slat, DARK, 0.45);
  oval(c, 1, 0.6, 19, 3.4, veil(DARK, 0.34));
  form(
    c,
    veil(DARK, 0.42),
    () => {
      c.moveTo(-16, 0);
      c.lineTo(-16, -7);
      c.bezierCurveTo(-15, -21, 15, -21, 16, -7);
      c.lineTo(16, 0);
    },
    () => {
      c.strokeStyle = veil("#c4cfe0", 0.2);
      c.lineWidth = 0.45;
      c.beginPath();
      for (let k = -12; k < 13; k++) {
        c.moveTo(k * 3 - 12, 0);
        c.lineTo(k * 3 + 10, -22);
        c.moveTo(k * 3 + 12, 0);
        c.lineTo(k * 3 - 10, -22);
      }
      c.stroke();
    },
  );
  for (const x of [-16, 0, 16]) line(c, x ? slat : deep, 1.9, [x, 0], [x, x ? -7 : -17]);
  c.strokeStyle = slat;
  c.lineWidth = 1.9;
  c.beginPath();
  c.moveTo(-16, -7);
  c.bezierCurveTo(-15, -21, 15, -21, 16, -7);
  c.stroke();
  ring(c, 0, -7.4, 4, 4, blend(slat, LIGHT, 0.1), 1.1);
  for (const y of [0, -7.4]) line(c, slat, 2, [-17, y], [y ? -5 : 17, y]);
  line(c, slat, 2, [5, -7.4], [17, -7.4]);
  line(c, veil(LIGHT, 0.2), 0.5, [-16, -0.7], [16, -0.7]);
  rope(c, "#94876f", 1.3, 15, -9, 24, -14, 25, 0);
  for (let k = 0; k < 3; k++)
    ring(c, 27, 0.6 - k * 0.9, 6 - k, 2 - k * 0.3, blend("#94876f", bed, 0.25), 1.2);
};
const cove = {
  ripples: 0.55,
  back(c, s) {
    const { w, h, u, water } = s,
      rand = rng(41),
      near = blend(water.sil, water.silD, 0.4),
      far = blend(water.water[0], water.water[1], 0.55),
      gap = w * 0.135,
      left = w * 0.55;
    distant(c, s, 1.5, (c) => {
      // the harbour going on into the dark: more posts, and boats at their moorings
      const tint = blend(water.water[0], water.water[1], 0.42);
      for (let k = 0; k < 9; k++) {
        const x = w * (0.02 + k * 0.058);
        c.fillStyle = veil(tint, 0.75 - k * 0.05);
        c.fillRect(x, 0, (4 - k * 0.2) * u, h);
      }
      c.fillStyle = veil(tint, 0.7);
      c.fillRect(0, 0, w * 0.5, 5 * u);
      hull(c, w * 0.17, 0.8, tint, u);
      hull(c, w * 0.49, 0.62, tint, u);
    });
    bank(c, s, blend(water.water[0], water.water[1], 0.62), 0.8, 16, 1);
    haze(c, s, 0.35);
    // the back of the pier
    for (let k = 0; k < 4; k++) {
      const x = left - 13 * u + k * gap;
      c.fillStyle = fade(
        c,
        x,
        0,
        x + 5 * u,
        0,
        [0, blend(far, LIGHT, 0.12)],
        [1, blend(far, DARK, 0.18)],
      );
      c.fillRect(x, 0, 5 * u, h);
      line(c, far, 2 * u, [x + 2 * u, h * 0.52], [x + gap, h * 0.3]);
    }
    haze(c, s, 0.4);
    // lamplight coming down through the water
    distant(c, s, 5, (c) => {
      for (const q of PIER)
        for (const wide of [16, 27, 38]) {
          const x = w * q + 5 * u;
          shape(
            c,
            fade(c, 0, 10 * u, 0, h * 0.7, [0, "#ffc8781c"], [0.4, "#ffc8780c"], [1, "#ffc87800"]),
            [x - 5 * u, 10 * u],
            [x + 5 * u, 10 * u],
            [x + wide * u, h * 0.7],
            [x - wide * u, h * 0.7],
          );
        }
    });
    // cross-braces, bolted on
    for (let k = 0; k < 4; k++) {
      const a = left + k * gap + 4 * u,
        b = a + gap;
      for (const [from, to] of [
        [24 * u + gap * 0.8, 24 * u],
        [24 * u, 24 * u + gap * 0.8],
      ]) {
        line(c, blend(near, DARK, 0.3), 4 * u, [a, from], [b, to]);
        line(c, blend(near, LIGHT, 0.12), 1.3 * u, [a, from - 1.2 * u], [b, to - 1.2 * u]);
      }
    }
    for (let k = 0; k < 4; k++) {
      const x = left + k * gap;
      post(c, s, x, 0, h, 9 * u, near, k + 3);
      for (const y of [24 * u, 24 * u + gap * 0.8]) {
        oval(c, x + 4.5 * u, y, 1.7 * u, 1.7 * u, veil(DARK, 0.5));
        oval(c, x + 4.1 * u, y - 0.4 * u, 1 * u, 1 * u, blend(water.silD, LIGHT, 0.25));
      }
      // an old mooring rope, wound round and round
      if (k === 0 || k === 2)
        for (let j = 0; j < 5; j++)
          rope(
            c,
            "#8d8271",
            2.2 * u,
            x - 0.6 * u,
            h * 0.4 + j * 2.3 * u,
            x + 5 * u,
            h * 0.4 + (j * 2.3 + 1.6) * u,
            x + 9.6 * u,
            h * 0.4 + (j * 2.3 - 0.3) * u,
          );
      if (k === 0)
        rope(
          c,
          "#8d8271",
          1.8 * u,
          x + 6 * u,
          h * 0.4 + 11 * u,
          x + 11 * u,
          h * 0.4 + 24 * u,
          x + 7 * u,
          h * 0.4 + 36 * u,
        );
      // weed, then mussels, up to where the tide leaves them
      for (let j = 0; j < 9; j++) {
        const y = h * 0.86 - rand() * 105 * u,
          a = x + (j % 2 ? 9 : 0) * u,
          out = (j % 2 ? 1 : -1) * (3 + rand() * 4) * u;
        curve(
          c,
          blend("#2f6a6c", near, 0.35 + rand() * 0.3),
          (1 + rand()) * u,
          a,
          y,
          a + out,
          y + 3 * u,
          a + out * 0.8,
          y + (9 + rand() * 9) * u,
        );
      }
      for (let j = 0; j < 46; j++) {
        const up = rand() ** 1.7,
          a = x + (rand() * 11 - 1) * u,
          y = h * 0.9 - up * 82 * u,
          turn = rand() * 2 - 1,
          tint = blend(water.silD, j % 4 ? "#1a2350" : "#8fb0c4", 0.3 + rand() * 0.25);
        oval(c, a + 0.4 * u, y + 0.5 * u, 1.5 * u, 2.4 * u, veil(DARK, 0.35), turn);
        oval(c, a, y, 1.4 * u, 2.3 * u, tint, turn);
        oval(c, a - 0.5 * u, y - 0.6 * u, 0.35 * u, 1.1 * u, veil(LIGHT, 0.26), turn);
      }
    }
    // the deck, with moonlight between the boards
    form(
      c,
      fade(c, 0, 0, 0, 9 * u, [0, blend(near, LIGHT, 0.05)], [1, blend(near, DARK, 0.45)]),
      () => c.rect(left - 13 * u, 0, w, 8 * u),
      () => {
        for (let x = left - 13 * u; x < w; x += 11 * u) {
          c.fillStyle = veil("#c9d6ff", 0.2);
          c.fillRect(x, 0, 0.9 * u, 4.6 * u);
          c.fillStyle = veil(DARK, 0.3);
          c.fillRect(x + 0.9 * u, 0, 1.4 * u, 4.6 * u);
        }
        c.fillStyle = veil(LIGHT, 0.09);
        c.fillRect(0, 4.8 * u, w, 0.7 * u);
      },
    );
    // the little boat, waiting with its lantern lit
    const boat = w * 0.4;
    glow(c, boat - 24 * u, 6 * u, 48 * u, "#ffc878", 0.32);
    hull(c, boat, 1, blend(water.silD, "#7a5a52", 0.42), u);
    rope(c, "#8d8271", 1.4 * u, boat + 28 * u, 3 * u, boat + 42 * u, 40 * u, left + u, 27 * u);
    bank(c, s, blend(water.silD, water.water[1], 0.45), 0.87, 10, 3);
    // the anchor and its chain
    const iron = blend(water.sil, "#93a3c0", 0.5),
      ax = w * 0.17,
      ay = h * 0.85,
      ends = [
        [ax + 10 * u, ay - 53 * u],
        [w * 0.265, h * 0.6],
        [w * 0.29, 0],
      ],
      along = (k) =>
        [0, 1].map(
          (i) => (1 - k) ** 2 * ends[0][i] + 2 * k * (1 - k) * ends[1][i] + k * k * ends[2][i],
        );
    chain(c, u, along, Math.round(h / (5.2 * u)), iron, water.water[0]);
    c.save();
    c.translate(ax, ay);
    c.rotate(0.2);
    c.scale(u, u);
    anchor(c, iron, rand);
    c.restore();
  },
  live(c, s) {
    const { w, u, t } = s;
    PIER.forEach((q, k) => {
      if (!inView(s, q, 70)) return;
      const swing = Math.sin(t * 0.6 + k * 1.7) * 0.12;
      c.save();
      c.translate(w * q + 5 * u, 6 * u);
      c.rotate(swing);
      glow(c, 0, 13 * u, (58 + 3 * Math.sin(t * 1.7 + k * 2)) * u, "#ffc878", 0.52);
      c.scale(u, u);
      hung(c);
      c.restore();
    });
    kelp(c, s, 0.012, 128, "#33707e", 3);
    kelp(c, s, 0.075, 98, "#2f6680", 8);
    clump(c, s, ["#2b5874", "#34707f"], 0.035, 7, 62);
    clump(c, s, ["#34707f", "#3b7f88"], 0.095, 4, 36);
    grass(c, s, ["#2b5874", "#3b7f88"], 0.295, 18, 14, 24);
    clump(c, s, ["#2b5874", "#34707f"], 0.37, 4, 30);
    grass(c, s, ["#2b5874", "#34707f"], 0.7, 22, 18, 24);
    kelp(c, s, 0.985, 104, "#33707e", 5);
    clump(c, s, ["#34707f", "#2b5874"], 0.965, 6, 60);
  },
  floor(c, s) {
    const { water } = s,
      stone = (tint) => blend(water.bed, "#7f90b8", tint);
    [
      [0.05, 19, 0.3],
      [0.085, 10, 0.24],
      [0.4, 17, 0.26],
      [0.435, 8, 0.32],
      [0.875, 13, 0.24],
      [0.91, 20, 0.3],
      [0.985, 15, 0.26],
    ].forEach(([q, size, tint], k) =>
      rock(
        c,
        s,
        s.w * q,
        ground(s.w, s.h, s.w * q) + (3 + (k % 2) * 3) * s.u,
        size * s.u,
        stone(tint),
        {
          growth: k % 3 === 1 ? undefined : "#2f6672",
          seed: k,
        },
      ),
    );
    stones(c, s, 24, "#b9c6dc");
    // a crab pot, and the rope it was let down on
    stand(c, s, 0.635, 6, -0.04, () => crabPot(c, water.bed));
    scallop(c, s, 0.15, 9, 0.9, "#a98fa6", -0.3);
    scallop(c, s, 0.335, 13, 1.1, "#8f9cc0", 0.35);
    starfish(c, s, 0.215, 13, 1.05, "#b06a72", 0.4);
    whelk(c, s, 0.47, 13, 1, "#a7a0b8", 0.2);
    starfish(c, s, 0.575, 14, 0.85, "#a8787a", 1.1);
    scallop(c, s, 0.83, 13, 0.95, "#a98fa6", 0.2);
  },
};

// Reed Marsh: roots, reeds and the underside of lily pads
const PADS = [
  [0.1, 25],
  [0.18, 13],
  [0.25, 18],
  [0.47, 28],
  [0.545, 14],
  [0.63, 16],
  [0.88, 27],
];
const reed = (c, s, x, lean, wide, color, seed) => {
  const { h, u } = s,
    rand = rng(seed),
    at = (k) => x - lean * 0.4 * k * (1 - k) + lean * k * k,
    joints = 2 + rand() * 2.4;
  curve(c, blend(color, DARK, 0.16), wide, x, h, x - lean * 0.2, h * 0.5, x + lean, -5);
  curve(
    c,
    blend(color, LIGHT, 0.09),
    wide * 0.36,
    x - wide * 0.2,
    h,
    x - lean * 0.2 - wide * 0.2,
    h * 0.5,
    x + lean - wide * 0.2,
    -5,
  );
  for (let k = 0; k < joints; k++) {
    const up = (k + 0.3 + rand() * 0.4) / joints,
      y = h - up * (h + 5);
    line(c, blend(color, DARK, 0.26), 0.6 * u, [at(up) - wide * 0.3, y], [at(up) + wide * 0.3, y]);
    if (rand() > 0.45) {
      // a blade that has let go of the stem
      const side = rand() > 0.5 ? 1 : -1;
      curve(
        c,
        color,
        wide * 0.42,
        at(up),
        y,
        at(up) + side * 6 * u,
        y - 24 * u,
        at(up) + side * 15 * u,
        y - (26 + rand() * 16) * u,
      );
    }
  }
};
// A root, thick where it leaves the bank and thin where it goes into the mud
const root = (c, u, x0, y0, x1, y1, x2, y2, thick, color) => {
  const steps = 22,
    edge = [[], []];
  for (let k = 0; k <= steps; k++) {
    const q = k / steps,
      x = (1 - q) ** 2 * x0 + 2 * q * (1 - q) * x1 + q * q * x2,
      y = (1 - q) ** 2 * y0 + 2 * q * (1 - q) * y1 + q * q * y2,
      dx = 2 * (1 - q) * (x1 - x0) + 2 * q * (x2 - x1),
      dy = 2 * (1 - q) * (y1 - y0) + 2 * q * (y2 - y1),
      long = Math.hypot(dx, dy) || 1,
      half = (thick * (1.05 - q * 0.62) + Math.sin(q * 17 + thick) * 0.5) * 0.5 * u;
    edge[0].push([x - (dy / long) * half, y + (dx / long) * half]);
    edge[1].unshift([x + (dy / long) * half, y - (dx / long) * half]);
  }
  form(c, color, [...edge[0], ...edge[1]], () => {
    for (let k = 0; k < 4; k++) {
      const off = (k - 1.5) * thick * 0.24 * u;
      curve(
        c,
        k ? veil(DARK, 0.22) : veil(LIGHT, 0.13),
        0.7 * u,
        x0,
        y0 + off,
        x1 + off,
        y1 + off,
        x2 + off,
        y2,
      );
    }
  });
  line(c, veil(LIGHT, 0.09), 0.8 * u, ...edge[1].slice(2));
};
// Feathery milfoil with its foot at x, y
const milfoil = (c, u, t, x, y, tall, color, k) => {
  const bend = (v) => (Math.sin(t * 0.6 + k - v * 2) * 5 + (k % 2 ? 6 : -6)) * v * v * u;
  c.strokeStyle = color;
  c.lineWidth = 0.95 * u;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x, y);
  for (let v = 0; v <= 1.001; v += 0.1) c.lineTo(x + bend(v), y - tall * v * u);
  for (let v = 0.12; v < 1; v += 0.055) {
    const a = x + bend(v),
      b = y - tall * v * u,
      out = (8.4 - v * 5) * u;
    c.moveTo(a - out, b - out * 0.62);
    c.quadraticCurveTo(a - out * 0.4, b + 0.6 * u, a, b);
    c.quadraticCurveTo(a + out * 0.4, b + 0.6 * u, a + out, b - out * 0.62);
  }
  c.stroke();
};
// A willow leaf lying at 0, 0
const fallen = (c, tint) => {
  oval(c, 0.5, 0.7, 4, 1.5, veil(DARK, 0.22));
  form(c, tint, () => {
    c.moveTo(-4.4, 0);
    c.quadraticCurveTo(0, -2.8, 4.4, 0);
    c.quadraticCurveTo(0, 2.4, -4.4, 0);
  });
  line(c, veil(LIGHT, 0.18), 0.35, [-5.4, 0], [3.8, 0]);
};
// A sunken log lying at 0, 0, with moss on it and shelves of fungus
const log = (c, bark, bed, rand) => {
  oval(c, 3, 6, 38, 4, veil(DARK, 0.36));
  form(c, fade(c, 0, -5, 0, 12, [0, blend(bark, LIGHT, 0.12)], [0.4, blend(bark, DARK, 0.5)]), [
    [4, -6],
    [15, -21],
    [19, -19],
    [12, -5],
  ]);
  form(
    c,
    fade(
      c,
      0,
      -11,
      0,
      7,
      [0, blend(bark, LIGHT, 0.16)],
      [0.4, bark],
      [1, blend(bark, DARK, 0.55)],
    ),
    () => c.roundRect(-34, -11, 68, 18, 7),
    () => {
      for (let k = 0; k < 26; k++) {
        const y = -10 + rand() * 16,
          x = -34 + rand() * 48,
          long = 8 + rand() * 22;
        curve(
          c,
          k % 4 ? veil(DARK, 0.3) : veil(LIGHT, 0.12),
          0.7,
          x,
          y,
          x + long / 2,
          y + rand() * 2 - 1,
          x + long,
          y,
        );
      }
      oval(c, -12, -1, 3.4, 2, veil(DARK, 0.4));
      ring(c, -12, -1, 5, 3.1, veil(DARK, 0.25), 0.6);
    },
  );
  oval(c, 32, -2, 4.6, 8.8, blend(bed, "#b89f70", 0.62));
  for (const r of [0.75, 0.52, 0.3])
    ring(c, 32, -2, 4.6 * r, 8.8 * r, veil("#4c3a22", 0.5), 0.5);
  line(c, veil("#3a2a18", 0.5), 0.5, [32, -2], [35, -7]);
  // moss, and shelves of fungus
  for (let k = 0; k < 90; k++) {
    const x = -31 + rand() * 40;
    oval(
      c,
      x,
      -11 + rand() ** 2 * 5,
      1.1 + rand() * 1.8,
      0.8 + rand(),
      blend("#4a8a5c", k % 3 ? "#1d3c37" : "#b8d89a", rand() * 0.34),
    );
  }
  for (const [x, y, r] of [
    [18, -3, 4.4],
    [23, 1.5, 3.4],
    [13, 1.4, 2.8],
  ]) {
    oval(c, x, y + 1, r, r * 0.42, veil(DARK, 0.36));
    oval(c, x, y, r, r * 0.4, blend(bed, "#d0b98c", 0.6));
    oval(c, x, y - 0.2, r * 0.6, r * 0.2, veil(LIGHT, 0.18));
  }
};
const marsh = {
  ripples: 0.28,
  back(c, s) {
    const { w, h, u, water } = s,
      rand = rng(23);
    const stems = (c, count, tint, wide) => {
      for (let k = 0; k < count; k++) {
        const edge = rand() ** 1.5 * 0.42,
          x = w * (k % 2 ? edge : 1 - edge),
          lean = (rand() - 0.5) * 22 * u,
          color = blend(water.silD, water.water[1], tint + rand() * 0.12);
        reed(c, s, x, lean, (wide + rand() * 1.5) * u, color, k + count);
      }
    };
    // reeds further off, standing right up through the surface
    distant(c, s, 1.4, (c) => {
      for (let k = 0; k < 60; k++) {
        const x = w * rand(),
          lean = (rand() - 0.5) * 16 * u;
        curve(
          c,
          blend(water.water[0], water.water[1], 0.35 + rand() * 0.25),
          (1.6 + rand() * 1.6) * u,
          x,
          h,
          x,
          h / 2,
          x + lean,
          -5,
        );
      }
    });
    haze(c, s, 0.5, 0.1);
    stems(c, 46, 0.66, 2.4);
    haze(c, s, 0.55, 0);
    stems(c, 28, 0.3, 3.6);
    bank(c, s, blend(water.silD, water.water[1], 0.35), 0.86, 9, 2);
    // an old willow's roots reach in from the right
    const bark = blend(water.sil, "#7a664c", 0.46),
      top = h * 0.88 - Math.min(h * 0.5, 150 * u);
    for (const [reach, high, thick] of [
      [98, 12, 6],
      [70, 40, 5],
      [28, 20, 7],
    ])
      root(
        c,
        u,
        w - 10 * u,
        top + 6 * u,
        w - reach * 0.9 * u,
        top + high * u,
        w - reach * u,
        h * 0.92,
        thick,
        blend(bark, water.water[1], 0.5),
      );
    form(
      c,
      fade(
        c,
        w - 40 * u,
        top - 26 * u,
        w,
        top + 40 * u,
        [0, blend(bark, LIGHT, 0.13)],
        [1, blend(bark, DARK, 0.4)],
      ),
      () => {
        c.moveTo(w, top - 30 * u);
        c.quadraticCurveTo(w - 34 * u, top - 16 * u, w - 42 * u, top + 14 * u);
        c.quadraticCurveTo(w - 20 * u, top + 28 * u, w, top + 46 * u);
      },
      () => {
        for (let k = 0; k < 13; k++)
          curve(
            c,
            k % 3 ? veil(DARK, 0.25) : veil(LIGHT, 0.09),
            0.9 * u,
            w,
            top + (k * 6 - 32) * u,
            w - 26 * u,
            top + (k * 4 - 18) * u,
            w - 44 * u,
            top + (k * 3 - 4) * u,
          );
      },
    );
    for (const [reach, high, thick] of [
      [118, 30, 7],
      [84, 6, 10],
      [58, 34, 8],
      [40, 4, 12],
      [14, 30, 10],
    ])
      root(
        c,
        u,
        w - 14 * u,
        top + 4 * u,
        w - reach * 0.95 * u,
        top + high * u,
        w - reach * u,
        h * 0.92,
        thick,
        bark,
      );
    // fine rootlets, still looking for the mud
    for (let k = 0; k < 26; k++) {
      const x = w - rand() * 92 * u,
        y = top + ((w - x) / u) * 0.36 * u + (8 + rand() * 22) * u,
        long = (16 + rand() * 38) * u;
      curve(
        c,
        blend(bark, water.water[1], 0.25),
        0.7 * u,
        x,
        y,
        x + (rand() - 0.5) * 16 * u,
        y + long * 0.5,
        x + (rand() - 0.5) * 12 * u,
        y + long,
      );
    }
    for (let k = 0; k < 16; k++)
      oval(
        c,
        w - rand() ** 1.5 * 40 * u,
        top + (rand() * 26 - 22) * u,
        (3 + rand() * 4) * u,
        (1.4 + rand() * 1.6) * u,
        veil("#5c9668", 0.4),
        -0.5,
      );
  },
  live(c, s) {
    const { w, h, u, t } = s;
    // duckweed, from below
    const weed = rng(66);
    c.fillStyle = "#4f8c5c";
    c.beginPath();
    for (let k = 0; k < (w / u) * 0.34; k++) {
      const x = weed() ** 0.9 * w + Math.sin(t * 0.3 + k) * 1.5 * u,
        r = (0.8 + weed() * 1.2) * u;
      c.moveTo(x + r, r * 0.6);
      c.ellipse(x, r * 0.6, r, r * 0.55, 0, 0, TAU);
    }
    c.fill();
    PADS.forEach(([q, size], k) => {
      const x = w * q + Math.sin(t * 0.3 + k * 2) * 3 * u,
        low = h * 0.88,
        foot = w * q + (k % 2 ? 11 : -14) * u,
        sway = Math.sin(t * 0.4 + k) * 9 * u;
      if (!inView(s, q, size + 20)) return;
      curve(c, "#2f5f4a90", 2.2 * u, x, 3 * u, x + sway, h * 0.45, foot, low);
      curve(c, "#6fae7a58", 0.8 * u, x - 0.6 * u, 3 * u, x + sway - 0.6 * u, h * 0.45, foot, low);
      c.save();
      c.translate(x, 1.5 * u);
      c.rotate(Math.sin(t * 0.5 + k * 1.3) * 0.02);
      c.scale(size * u, size * u);
      oval(c, 0, 0.05, 1, 0.24, k % 2 ? "#2d5b43" : "#346a4b");
      oval(c, 0, 0, 0.95, 0.19, k % 2 ? "#437c56" : "#4d8a5e");
      c.strokeStyle = "#8cc48c50";
      c.lineWidth = 0.022;
      c.beginPath();
      for (let j = 0; j < 9; j++) {
        const a = (j / 9) * TAU + k;
        c.moveTo(0, 0.05);
        c.lineTo(Math.cos(a) * 0.93, Math.sin(a) * 0.185);
      }
      c.stroke();
      oval(c, 0, 0.06, 0.11, 0.05, "#6fae7a");
      c.restore();
      // a few hairs of root under each
      c.strokeStyle = "#6f9a6a48";
      c.lineWidth = 0.6 * u;
      c.beginPath();
      for (let j = -2; j < 3; j++) {
        const a = x + j * size * 0.2 * u;
        c.moveTo(a, 5 * u);
        c.quadraticCurveTo(
          a + sway * 0.2,
          12 * u,
          a + sway * 0.4 + j * u,
          (15 + ((j * j * 7 + k * 3) % 9)) * u,
        );
      }
      c.stroke();
    });
    // fireflies above the water
    for (let k = 0; k < 7; k++) {
      const on = Math.max(0, Math.sin(t * 0.8 + k * 2.4)),
        x = w * (0.06 + k * 0.145) + Math.sin(t * 0.35 + k * 3) * 10 * u;
      glow(c, x, 8 * u, 20 * u, "#e9f58a", 0.14 + on * 0.56);
    }
    clump(c, s, ["#2f6a54", "#3b7a59", "#275a4a"], 0.05, 9, 128, 4.6);
    clump(c, s, ["#3b7a59", "#2f6a54"], 0.17, 4, 70, 4.6);
    // feathery milfoil
    for (const [q, tall, k] of [
      [0.225, 58, 1],
      [0.262, 40, 2],
      [0.575, 50, 3],
      [0.605, 70, 4],
      [0.635, 38, 5],
      [0.8, 46, 6],
    ]) {
      if (!inView(s, q, 16)) continue;
      const x = w * q;
      milfoil(c, u, t, x, ground(w, h, x) + 4 * u, tall, k % 2 ? "#4a8a62" : "#3a7558", k);
    }
    grass(c, s, ["#2f6a54", "#4a8a5e"], 0.33, 16, 16, 26);
    grass(c, s, ["#2f6a54", "#3b7a59"], 0.7, 24, 24, 34);
    clump(c, s, ["#2f6a54", "#275a4a", "#3b7a59"], 0.95, 8, 104, 4.6);
  },
  floor(c, s) {
    const { w, h, u, water } = s,
      rand = rng(5);
    [
      [0.025, 14],
      [0.2, 9],
      [0.565, 12],
      [0.6, 7],
      [0.83, 10],
      [0.98, 15],
    ].forEach(([q, size], k) =>
      rock(c, s, w * q, ground(w, h, w * q) + 4 * u, size * u, blend(water.bed, "#7f8a68", 0.3), {
        growth: "#4a7f55",
        seed: k,
      }),
    );
    stones(c, s, 22, "#a8b07a", 0.85);
    // leaves that fell in last autumn
    for (let k = 0; k < (w / u) * 0.11; k++) {
      const q = rand();
      stand(c, s, q, 5 + rand() * 20, rand() * 3, () => {
        const tint = blend(k % 3 ? "#8a7444" : "#7a5a3c", water.bed, 0.25 + rand() * 0.3);
        fallen(c, tint);
      });
    }
    // a sunken log
    const bark = blend(water.bed, "#8a7452", 0.5);
    stand(c, s, 0.39, 1, 0.07, () => log(c, bark, water.bed, rand));
    whelk(c, s, 0.31, 13, 0.9, "#8f8258", 0.1);
    whelk(c, s, 0.66, 11, 0.8, "#8f8258", -0.2);
    scallop(c, s, 0.52, 14, 0.8, "#7d8a76", 0.4);
    scallop(c, s, 0.13, 13, 0.75, "#7d8a76", -0.4);
  },
};

// A drowned pine, bare but for the weed on it, with its foot at x
const pine = (c, u, x, base, size, color, rand, weed = 0.75) => {
  const lean = (rand() - 0.5) * 10 * u,
    lit = blend(color, LIGHT, 0.12),
    dim = blend(color, DARK, 0.2);
  shape(c, dim, [x - size * 0.024, base], [x + lean, base - size], [x + size * 0.024, base]);
  shape(c, lit, [x - size * 0.022, base], [x + lean, base - size], [x - size * 0.006, base]);
  for (let k = 0; k < 19; k++) {
    const up = 0.16 + k * 0.043 + rand() * 0.012,
      y = base - size * up,
      at = x + lean * up,
      full = size * 0.2 * (1.08 - up) * (0.6 + rand() * 0.6);
    for (const side of [-1, 1]) {
      // some have snapped off short
      const long = rand() > 0.2 ? full : full * 0.22,
        thick = Math.max(0.5, size * 0.0095 * (1.2 - up)),
        ex = at + side * long,
        ey = y + long * 0.34;
      curve(
        c,
        side < 0 ? lit : dim,
        thick,
        at,
        y,
        at + side * long * 0.6,
        y - long * 0.04,
        ex,
        ey,
      );
      for (let j = 1; j < 5; j++) {
        const v = j / 5,
          tx = at + side * long * (1.2 * v * (1 - v) + v * v),
          ty = y + long * (0.34 * v * v - 0.08 * v * (1 - v)),
          hang = long * (0.1 + rand() * 0.2);
        curve(
          c,
          color,
          thick * 0.5,
          tx,
          ty,
          tx + side * hang * 0.4,
          ty + hang * 0.3,
          tx + side * hang * 0.5,
          ty + hang,
        );
      }
      // and some trail weed
      if (rand() > 0.72)
        for (let j = 0; j < 3; j++) {
          const tx = at + side * long * (0.45 + j * 0.2),
            drop = size * (0.035 + rand() * 0.05);
          curve(
            c,
            veil(blend("#4f8f96", color, 0.4), weed),
            thick * 0.7,
            tx,
            y + long * 0.1,
            tx + 2 * u,
            y + drop * 0.6,
            tx - u,
            y + long * 0.1 + drop,
          );
        }
    }
  }
};
// A fence with two gaps in it. `at` gives the place of each post, and `slope` the ground there.
const fence = (c, u, at, slope, wood, rand) => {
  let last;
  for (let k = 0; k < 11; k++) {
    const x = at(k),
      y = slope(x) + 5 * u,
      lean = (rand() - 0.5) * 5 * u,
      tall = (k === 6 ? 7 : 16 + rand() * 4) * u;
    if (last && k !== 6 && k !== 7)
      for (const up of [0.8, 0.45])
        line(
          c,
          blend(wood, DARK, 0.2),
          1.2 * u,
          [last[0] + last[2] * up, last[1] - last[3] * up],
          [x + lean * up, y - tall * up + (k === 9 && up > 0.5 ? 7 * u : 0)],
        );
    line(c, wood, 2.1 * u, [x, y], [x + lean, y - tall]);
    line(c, veil(LIGHT, 0.14), 0.6 * u, [x - 0.6 * u, y], [x + lean - 0.6 * u, y - tall]);
    last = [x, y, lean, tall];
  }
};
// Glass Lake: a flooded valley, drowned pines and pale boulders in clear water
const lake = {
  clear: true,
  ripples: 1,
  back(c, s) {
    const { w, h, u, water } = s,
      rand = rng(64),
      far = blend(water.water[0], water.water[1], 0.62),
      near = blend(water.silD, water.water[1], 0.55);
    const tree = (q, tall, color) =>
      pine(c, u, w * q, h * 0.9, Math.min(h * 0.72, 230 * u) * tall, color, rand);
    // what is left of the village, a long way down the valley
    distant(c, s, 1.1, (c) => {
      const ridge = bankTop(s, 0.68, 26, 4),
        wall = blend(water.water[0], water.water[1], 0.52);
      bank(c, s, blend(water.water[0], water.water[1], 0.35), 0.68, 26, 4);
      for (const [q, wide, tall, tower] of [
        [0.32, 24, 13, 0],
        [0.375, 15, 11, 0],
        [0.44, 20, 14, 0],
        [0.485, 11, 34, 1],
        [0.62, 24, 12, 0],
      ]) {
        const x = w * q,
          y = ridge(x) + 9 * u,
          a = wide * u,
          b = tall * u;
        c.fillStyle = wall;
        c.fillRect(x - a / 2, y - b, a, b + 3 * u);
        shape(
          c,
          blend(wall, DARK, 0.16),
          [x - a * 0.62, y - b],
          [x + (tower ? 0 : -a * 0.3), y - b - (tower ? 17 : 9) * u],
          [x + (tower ? 0 : a * 0.3), y - b - (tower ? 17 : 9) * u],
          [x + a * 0.62, y - b],
        );
        c.fillStyle = blend(wall, DARK, 0.3);
        for (const dx of tower ? [0] : [-0.24, 0.2])
          c.fillRect(x + dx * a - 1.3 * u, y - b * 0.74, 2.6 * u, 3.6 * u);
        if (!tower) c.fillRect(x + a * 0.16, y - b - 13 * u, 3 * u, 8 * u);
      }
      for (let k = 0; k < 26; k++) {
        const x = w * rand(),
          y = ridge(x) + 4 * u,
          tall = (16 + rand() * 22) * u;
        shape(c, wall, [x - tall * 0.13, y], [x, y - tall], [x + tall * 0.13, y]);
      }
    });
    haze(c, s, 0.4);
    for (const [q, tall] of [
      [0.27, 0.74],
      [0.335, 0.42],
      [0.4, 0.56],
      [0.55, 0.8],
      [0.6, 0.46],
      [0.69, 0.6],
      [0.755, 0.44],
    ])
      tree(q, tall, far);
    haze(c, s, 0.3, 0.45);
    bank(c, s, blend(water.silD, water.water[1], 0.32), 0.86, 11, 1);
    // a fence that used to keep the sheep in
    const slope = bankTop(s, 0.86, 11, 1),
      wood = blend(water.silD, "#8fa6bd", 0.24);
    fence(c, u, (k) => w * (0.33 + k * 0.034), slope, wood, rand);
    tree(0.11, 1.04, near);
    tree(0.86, 0.92, near);
    tree(0.97, 0.66, near);
  },
  live(c, s) {
    clump(c, s, ["#3f7f92", "#34688a"], 0.2, 5, 36, 4.6);
    grass(c, s, ["#34688a", "#4a8fa0"], 0.255, 20, 18, 24);
    grass(c, s, ["#34688a", "#4a8fa0"], 0.46, 22, 18, 20);
    clump(c, s, ["#34688a", "#3f7f92"], 0.67, 4, 30, 4.6);
    grass(c, s, ["#34688a", "#4a8fa0"], 0.71, 18, 16, 24);
    clump(c, s, ["#34688a", "#3f7f92"], 0.925, 4, 44, 4.6);
  },
  floor(c, s) {
    const { w, h, u, water } = s;
    [
      [0.17, 15, 0.42],
      [0.13, 27, 0.4],
      [0.035, 38, 0.32],
      [0.075, 13, 0.46],
      [0.82, 13, 0.46],
      [0.86, 31, 0.42],
      [0.975, 43, 0.33],
      [0.925, 15, 0.46],
      [0.36, 8, 0.4],
      [0.39, 14, 0.42],
      [0.62, 16, 0.38],
      [0.645, 7, 0.46],
    ].forEach(([q, size, tint], k) =>
      rock(
        c,
        s,
        w * q,
        ground(w, h, w * q) + (2 + (k % 3) * 2) * u,
        size * u,
        blend(water.bed, "#b4cade", tint),
        {
          growth: size > 25 ? "#4b8794" : undefined,
          seed: k,
        },
      ),
    );
    stones(c, s, 52, "#c9dcea", 1.35);
    // a branch that came down
    stand(c, s, 0.54, 12, 0.04, () => {
      const wood = blend(water.bed, "#a9b6c4", 0.4);
      oval(c, 0, 1.4, 24, 1.8, veil(DARK, 0.3));
      for (const [tint, off, thin] of [
        [blend(wood, DARK, 0.35), 0, 1],
        [blend(wood, LIGHT, 0.1), -0.5, 0.45],
      ]) {
        curve(c, tint, 3 * thin, -24, off, 0, -4 + off, 24, -1 + off);
        curve(c, tint, 1.7 * thin, -6, -2 + off, 2, -8 + off, 10, -12 + off);
        curve(c, tint, 1.4 * thin, 8, -2 + off, 14, -6 + off, 22, -8 + off);
        curve(c, tint, 1.2 * thin, 4, -7 + off, 4, -11 + off, 2, -14 + off);
      }
    });
  },
};

// Ember Reef: a reef wall falling away into blue
// The height of a slope at q, through [q, height] points
const slope = (points) => (q) => {
  const k = Math.max(
      1,
      points.findIndex(([at]) => at >= q),
    ),
    [a, low] = points[k - 1],
    [b, high] = points[k],
    v = (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, (q - a) / (b - a))))) / 2;
  return (
    low +
    (high - low) * (v * 0.5 + 0.5 * ((q - a) / (b - a))) +
    Math.sin(q * 71) * 0.008 +
    Math.sin(q * 173) * 0.005
  );
};
const REEF_FAR = slope([
    [0, 0.88],
    [0.08, 0.85],
    [0.13, 0.75],
    [0.18, 0.62],
    [0.24, 0.56],
    [0.29, 0.5],
    [0.34, 0.33],
    [0.41, 0.17],
    [0.52, 0.11],
    [1, 0.1],
  ]),
  REEF_NEAR = slope([
    [0, 0.21],
    [0.2, 0.16],
    [0.4, 0.13],
    [0.6, 0.18],
    [0.74, 0.26],
    [0.8, 0.31],
    [0.86, 0.41],
    [0.92, 0.51],
    [1, 0.57],
  ]);
// Things that grow on a reef, drawn small enough to do in dozens
const table = (c, color) => {
  form(
    c,
    fade(c, -10, 0, 10, 0, [0, blend(color, LIGHT, 0.06)], [1, blend(color, DARK, 0.42)]),
    () => {
      c.moveTo(-4, 4);
      c.quadraticCurveTo(-3, -20, -26, -27);
      c.lineTo(26, -27);
      c.quadraticCurveTo(3, -20, 5, 4);
    },
    () => {
      for (let k = -7; k < 8; k++)
        curve(c, veil(DARK, 0.24), 0.7, k * 0.5, 4, k * 0.7, -18, k * 3.8, -28);
    },
  );
  oval(c, 0.6, -27.4, 28, 4.6, blend(color, DARK, 0.3));
  oval(c, 0, -28.8, 28, 4.4, blend(color, LIGHT, 0.2));
  for (let k = 0; k < 74; k++) {
    // knuckles all over the top
    const a = k * 2.4,
      r = Math.sqrt(k / 74);
    oval(
      c,
      Math.cos(a) * r * 26.5,
      -29.2 + Math.sin(a) * r * 3.8,
      1.25,
      0.9,
      veil(k % 3 ? LIGHT : DARK, k % 3 ? 0.17 : 0.15),
    );
  }
};
const tubes = (
  c,
  color,
  mouth,
  many = [
    [-9, 30, 5.5],
    [9, 24, 5],
    [0, 42, 6],
    [15.5, 13, 3.6],
    [-15, 14, 3.8],
  ],
) => {
  for (const [x, tall, r] of many) {
    form(
      c,
      fade(
        c,
        x - r,
        0,
        x + r,
        0,
        [0, blend(color, LIGHT, 0.08)],
        [0.28, blend(color, LIGHT, 0.2)],
        [0.6, color],
        [1, blend(color, DARK, 0.44)],
      ),
      () => {
        c.moveTo(x - r * 0.72, 5);
        c.quadraticCurveTo(x - r * 1.2, -tall * 0.5, x - r, -tall);
        c.lineTo(x + r, -tall);
        c.quadraticCurveTo(x + r * 1.1, -tall * 0.5, x + r * 0.72, 5);
      },
      () => {
        for (let y = -tall + 3; y < 4; y += 3.2)
          for (let j = -2; j < 3; j++)
            oval(c, x + j * r * 0.44 + ((y | 0) % 2) * 0.6, y, 0.5, 0.85, veil(DARK, 0.2));
      },
    );
    oval(c, x, -tall, r * 1.05, r * 0.46, blend(color, LIGHT, 0.32));
    oval(c, x + 0.2, -tall + 0.2, r * 0.76, r * 0.31, mouth);
  }
};
const brain = (c, color, groove) =>
  form(
    c,
    fade(
      c,
      -12,
      -17,
      14,
      4,
      [0, blend(color, LIGHT, 0.22)],
      [0.5, color],
      [1, blend(color, DARK, 0.5)],
    ),
    () => c.ellipse(0, 0, 21, 17, 0, Math.PI, 0),
    () => {
      const wind = (color, width, off) => {
        c.strokeStyle = color;
        c.lineWidth = width;
        for (let k = 1; k < 8; k++) {
          c.beginPath();
          for (let a = Math.PI; a < TAU + 0.05; a += 0.06) {
            const r = k * 2.7 + Math.sin(a * (7 + k) + k * 2) * 0.95 + off;
            c.lineTo(Math.cos(a) * r * 1.16, Math.sin(a) * r);
          }
          c.stroke();
        }
      };
      wind(veil(DARK, 0.3), 1.1, 0.5);
      wind(veil(groove, 0.75), 0.8, -0.2);
      glow(c, -8, -12, 11, LIGHT, 0.2);
    },
  );
const barrel = (c, color) =>
  form(
    c,
    fade(
      c,
      -16,
      0,
      16,
      0,
      [0, blend(color, LIGHT, 0.05)],
      [0.3, blend(color, LIGHT, 0.16)],
      [1, blend(color, DARK, 0.5)],
    ),
    () => {
      c.moveTo(-9, 5);
      c.bezierCurveTo(-20, -8, -17, -26, -13, -33);
      c.quadraticCurveTo(0, -37, 13, -33);
      c.bezierCurveTo(17, -26, 20, -8, 9, 5);
    },
    () => {
      for (let k = -6; k < 7; k++) {
        curve(c, veil(DARK, 0.26), 1.1, k * 1.5, 5, k * 3.4, -14, k * 2.15, -35);
        curve(c, veil(LIGHT, 0.13), 0.7, k * 1.5 - 0.8, 5, k * 3.4 - 1, -14, k * 2.15 - 0.8, -35);
      }
      oval(c, 0, -32.6, 13, 3.4, blend(color, LIGHT, 0.28));
      oval(c, 0.3, -32.2, 10, 2.4, blend(color, DARK, 0.66));
    },
  );
const cabbage = (c, color) => {
  // leafy plates, one cupped inside another
  for (const [y, r, tint] of [
    [-15, 17, blend(color, DARK, 0.34)],
    [-10, 20, blend(color, DARK, 0.16)],
    [-4.5, 17, color],
  ]) {
    const edge = (off) => {
      for (let k = 0; k <= 26; k++) {
        const a = Math.PI + (k / 26) * Math.PI;
        c.lineTo(Math.cos(a) * r, y + Math.sin(a) * (4 + off) + Math.sin(k * 1.9 + r) * 1.1);
      }
    };
    form(
      c,
      tint,
      () => {
        edge(0);
        c.quadraticCurveTo(r * 0.5, y + 12, 0, 7);
        c.quadraticCurveTo(-r * 0.5, y + 12, -r, y);
      },
      () => {
        for (let k = -7; k < 8; k++) line(c, veil(DARK, 0.15), 0.6, [0, 9], [k * r * 0.17, y - 6]);
      },
    );
    c.strokeStyle = blend(color, LIGHT, 0.36);
    c.lineWidth = 0.9;
    c.beginPath();
    edge(0);
    c.stroke();
  }
};
const urchin = (c) => {
  for (let k = 0; k < 34; k++) {
    const a = Math.PI + (k / 33) * Math.PI + Math.sin(k * 7) * 0.05,
      far = 8.4 + Math.sin(k * 5) * 1.8;
    line(
      c,
      k % 3 ? "#1c1740" : "#5f558f",
      0.55,
      [Math.cos(a) * 3, -2 + Math.sin(a) * 3],
      [Math.cos(a) * far, -2 + Math.sin(a) * far],
    );
  }
  oval(c, 0, -2, 4.2, 3.7, "#1f1a45");
  oval(c, -1.2, -3.6, 1.3, 0.7, veil(LIGHT, 0.26));
};
const reef = {
  rooted: true,
  ripples: 0.8,
  back(c, s) {
    const { w, h, u, water } = s,
      rand = rng(12),
      far = blend(water.water[0], water.water[1], 0.5),
      near = blend("#54407f", water.water[1], 0.4),
      up = (k) => h * 0.9 - k * Math.min(h * 0.72, 230 * u);
    distant(c, s, 1.5, (c) => {
      // pinnacles out in the blue
      for (const [q, tall, wide, tint] of [
        [0.44, 0.62, 26, 0.24],
        [0.6, 0.78, 32, 0.34],
        [0.73, 0.52, 40, 0.42],
        [0.93, 0.86, 36, 0.4],
      ]) {
        const x = w * q,
          a = wide * u,
          top = up(tall),
          points = [[x - a * 1.5, h]];
        // ragged with coral all the way up
        for (let k = 1; k < 15; k++)
          points.push([
            x - a * (1.35 - k * 0.075) + (rand() - 0.5) * 11 * u,
            h - ((h - top) * k) / 15.5,
          ]);
        points.push([x - a * 0.12, top - 2 * u], [x + a * 0.1, top + 4 * u]);
        for (let k = 14; k; k--)
          points.push([
            x + a * (1.35 - k * 0.07) + (rand() - 0.5) * 11 * u,
            h - ((h - top) * k) / 16.5,
          ]);
        points.push([x + a * 1.5, h]);
        const color = blend(water.water[0], water.water[1], tint);
        form(
          c,
          fade(c, 0, top, 0, h * 0.8, [0, veil(color, 0.6)], [0.9, veil(color, 0.04)]),
          points,
        );
      }
    });
    haze(c, s, 0.3, 0.2);
    const slab = (height, color, thick, tints, seed) => {
      const own = rng(seed),
        rim = () => {
          for (let x = 0; x < w + 3; x += 3) c.lineTo(x, up(height(x / w)));
        };
      // bushes along the edge first, so that they stand behind it
      for (let q = 0.01; q < 1; q += (0.012 + own() * 0.02) * (thick > 1 ? 1.25 : 1)) {
        if (height(q) < 0.17 && thick === 1) continue;
        const tint = blend(tints[Math.floor(own() * tints.length)], color, 0.5 + own() * 0.28),
          y = up(height(q)) + 3 * u,
          kind = own();
        if (kind < 0.55)
          coral(
            c,
            tint,
            w * q,
            y,
            (5 + own() * 5) * thick * u,
            2.6 * thick * u,
            2,
            Math.floor(own() * 99) + 1,
            (own() - 0.5) * 0.7,
          );
        else if (kind < 0.8)
          oval(c, w * q, y, (4 + own() * 6) * thick * u, (4 + own() * 3) * thick * u, tint);
        else {
          c.save();
          c.translate(w * q, y);
          c.scale(0.24 * thick * u, 0.24 * thick * u);
          (own() > 0.5 ? table : tubes)(c, tint, blend(tint, DARK, 0.6));
          c.restore();
        }
      }
      form(
        c,
        fade(
          c,
          0,
          up(0.8),
          0,
          h * 0.92,
          [0, blend(color, LIGHT, 0.1)],
          [0.5, color],
          [1, blend(color, DARK, 0.24)],
        ),
        () => {
          rim();
          c.lineTo(w + 3, h);
          c.lineTo(0, h);
          c.closePath();
        },
      );
      // shelves and knobs of coral down the face
      for (let k = 0; k < (w / u) * 1.6; k++) {
        const q = own(),
          a = (1.6 + own() ** 2 * 7) * thick * u,
          top =
            Math.max(...[-a, 0, a].map((x) => up(height(Math.max(0, Math.min(1, q + x / w)))))) +
            a * 0.4,
          y = top + own() * (h * 0.92 - top),
          tint = blend(tints[k % tints.length], color, 0.7 + own() * 0.22);
        if (top > h * 0.87 && thick === 1) continue;
        oval(c, w * q + a * 0.1, y + a * 0.34, a, a * 0.4, veil(DARK, 0.15));
        if (k % 3 === 0) {
          oval(c, w * q, y, a, a * 0.36, tint);
          oval(c, w * q - a * 0.1, y - a * 0.08, a * 0.82, a * 0.17, veil(LIGHT, 0.06));
        } else
          for (let j = 0; j < 4; j++)
            oval(
              c,
              w * q + (own() - 0.5) * a * 1.5,
              y + (own() - 0.4) * a * 0.7,
              a * 0.3,
              a * 0.28,
              blend(tint, j % 2 ? LIGHT : DARK, 0.08),
            );
      }
      c.strokeStyle = veil(LIGHT, 0.11);
      c.lineWidth = u;
      c.beginPath();
      rim();
      c.stroke();
    };
    slab(REEF_FAR, far, 1, ["#4aa3a8", "#8a6fb0", "#c07a8a", "#5a8fc0"], 31);
    haze(c, s, 0.42, 0.15);
    slab(REEF_NEAR, near, 1.35, ["#c4607a", "#d6956a", "#8a62b8", "#4f9aa8", "#b05f9a"], 47);
    haze(c, s, 0.16, 0.5);
  },
  live(c, s) {
    const { w, h, u, t } = s;
    kelp(c, s, 0.012, 88, "#7a4a94", 4);
    clump(c, s, ["#6a4488", "#7a4a94"], 0.02, 5, 60);
    clump(c, s, ["#3f8790", "#4f9a9a"], 0.985, 5, 60);
    grass(c, s, ["#3f8790", "#5aa8a4"], 0.44, 20, 20, 17);
    grass(c, s, ["#6a4488", "#8a5aa4"], 0.685, 16, 16, 19);
    // sea fans lean with the current
    [
      [0.13, 18, "#c4607a", 5],
      [0.86, 21, "#d6806a", 9],
      [0.575, 9, "#b0568c", 14],
    ].forEach(([q, size, color, seed], k) => {
      if (inView(s, q, size * 3))
        coral(
          c,
          color,
          w * q,
          ground(w, h, w * q) + 5 * u,
          size * u,
          size * 0.27 * u,
          4,
          seed,
          Math.sin(t * 0.6 + k * 2) * 0.05,
        );
    });
    // anemones
    for (const [q, r, color, tip] of [
      [0.315, 10, "#9a5284", "#d58fb0"],
      [0.8, 12, "#4a8794", "#8fc8c0"],
    ]) {
      if (!inView(s, q, r * 2.4)) continue;
      const x = w * q,
        y = ground(w, h, x) + 3 * u;
      oval(c, x, y, r * 0.8 * u, r * 0.7 * u, blend(color, DARK, 0.4));
      c.lineCap = "round";
      for (const row of [0, 1]) {
        const ends = [];
        c.strokeStyle = blend(color, row ? LIGHT : DARK, 0.14);
        c.lineWidth = 1.7 * u;
        c.beginPath();
        for (let k = 0; k < 13; k++) {
          const v = (k / 12) * 2 - 1,
            a = -Math.PI / 2 + v * (row ? 1.15 : 1.4),
            long = r * (1.45 - row * 0.35 - Math.abs(v) * 0.25 + Math.sin(k * 5) * 0.12) * u,
            wave = Math.sin(t * 0.9 + k * 0.7 + row) * 2.4 * u,
            ex = x + v * r * 0.5 * u + Math.cos(a) * long + wave,
            ey = y - r * 0.3 * u + Math.sin(a) * long;
          c.moveTo(x + v * r * 0.5 * u, y - r * 0.3 * u);
          c.quadraticCurveTo(
            x + v * r * 0.6 * u - wave * 0.4,
            y - r * 0.4 * u + Math.sin(a) * long * 0.6,
            ex,
            ey,
          );
          ends.push([ex, ey]);
        }
        c.stroke();
        c.fillStyle = tip;
        c.beginPath();
        for (const [ex, ey] of ends) {
          c.moveTo(ex + 0.85 * u, ey);
          c.arc(ex, ey, 0.85 * u, 0, TAU);
        }
        c.fill();
      }
    }
  },
  floor(c, s) {
    const { w, h, u } = s,
      at = (q, size, draw) => stand(c, s, q, 5, 0, draw, size);
    // a thicket of staghorn behind, then the big heads
    for (const [q, size, color, seed] of [
      [0.185, 11, "#8a6aa8", 21],
      [0.21, 8, "#7a5f9c", 22],
      [0.415, 8, "#b87a6a", 23],
      [0.44, 6, "#c98a72", 24],
      [0.605, 7, "#7f6fb0", 25],
      [0.7, 9, "#5f8fa8", 26],
      [0.905, 12, "#9a6a9c", 27],
    ])
      coral(c, color, w * q, ground(w, h, w * q) + 5 * u, size * u, size * 0.3 * u, 3, seed);
    at(0.085, 0.8, () => barrel(c, "#9a5f6c"));
    at(0.23, 0.92, () => table(c, "#8a5c9c"));
    at(0.268, 0.5, () => table(c, "#a06a8c"));
    at(0.045, 0.95, () => tubes(c, "#c18d5a", "#5d3543"));
    at(0.36, 0.78, () => brain(c, "#47838e", "#7fbcb8"));
    at(0.395, 0.42, () => brain(c, "#6a7fa8", "#a0b4d4"));
    at(0.475, 0.62, () => cabbage(c, "#5f8f78"));
    at(0.53, 0.5, () => cabbage(c, "#a07a4f"));
    at(0.63, 0.58, () => brain(c, "#93507a", "#cf8fa8"));
    at(0.65, 0.5, () => barrel(c, "#8a5a80"));
    at(0.745, 0.76, () => tubes(c, "#a9699a", "#46285a"));
    at(0.93, 0.9, () => table(c, "#5f7fae"));
    at(0.965, 1.05, () => brain(c, "#b07848", "#e0b078"));
    at(0.555, 0.75, () => urchin(c));
    at(0.295, 0.62, () => urchin(c));
    at(0.83, 0.8, () => urchin(c));
  },
  onSand(c, s) {
    starfish(c, s, 0.17, 13, 1.1, "#d0705c", 0.2);
    starfish(c, s, 0.7, 15, 1, "#5f8fc4", 0.9);
    scallop(c, s, 0.42, 13, 1.1, "#d6a08a", 0.3);
    scallop(c, s, 0.9, 12, 1, "#c98fae", -0.3);
    whelk(c, s, 0.59, 12, 1, "#d8b48c", 0.15);
    whelk(c, s, 0.1, 15, 0.9, "#c9a0b8", -0.2);
  },
};

// The Long Deep: a trench, old bones and warm vents
const VENTS = [
  [0.8, 58, 11],
  [0.89, 84, 14],
  [0.97, 46, 12],
];
const PENS = [
  [0.035, 26, "#7fe6f0"],
  [0.075, 18, "#b7a4ff"],
  [0.105, 23, "#7fe6f0"],
  [0.595, 15, "#7fe6f0"],
  [0.655, 25, "#b7a4ff"],
  [0.69, 17, "#7fe6f0"],
  [0.725, 21, "#b7a4ff"],
];
// The bones of a whale, lying along the bottom at y from a tenth to two thirds of the width w.
// `around` is the colour of the water, and `hollow` of the eye.
const bones = (c, w, u, y, bone, around, hollow) => {
  const shade = blend(bone, DARK, 0.42),
    pale = blend(bone, LIGHT, 0.2),
    spine = (k) => {
      const a = w * 0.2,
        b = w * 0.4,
        d = w * 0.68;
      return [
        (1 - k) ** 2 * a + 2 * k * (1 - k) * b + k * k * d,
        (1 - k) ** 2 * (y - 11 * u) + 2 * k * (1 - k) * (y - 38 * u) + k * k * (y - 3 * u),
      ];
    };
  const rib = (k, front) => {
    const [x, b] = spine(0.17 + k * 0.066),
      tall = (62 - Math.abs(k - 2.6) * 7.4) * u * (front ? 1 : 0.92),
      off = front ? 0 : 7 * u,
      thick = (front ? 3.8 : 3) * u;
    // from the spine up and over, thinner towards the tip
    const curveOf = (d, color, width) => {
      c.strokeStyle = color;
      c.lineCap = "round";
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(x + off + d, b);
      c.bezierCurveTo(
        x + off - 15 * u + d,
        b - tall * 0.5,
        x + off - 9 * u + d,
        b - tall * 0.98,
        x + off + 13 * u + d,
        b - tall,
      );
      c.stroke();
    };
    const tint = front ? bone : blend(shade, around, 0.35);
    curveOf(0.6 * u, front ? shade : blend(tint, DARK, 0.2), thick);
    curveOf(0, tint, thick * 0.78);
    if (front) curveOf(-0.8 * u, veil(pale, 0.8), thick * 0.24);
  };
  for (let k = 0; k < 9; k++) rib(k, false);
  for (let k = 0; k < 44; k++) {
    // closer together as they get smaller
    const v = 1 - (1 - k / 44) ** 1.45,
      [x, b] = spine(v),
      [nx, ny] = spine(v + 0.01),
      turn = Math.atan2(ny - b, nx - x),
      r = (4.9 - v * 3.7) * u;
    // each bone of the back, with its spur
    c.save();
    c.translate(x, b);
    c.rotate(turn);
    shape(
      c,
      shade,
      [-r * 0.5, 0],
      [r * 0.1, -r * (2.3 - v * 0.8)],
      [r * 0.7, -r * (2.2 - v * 0.8)],
      [r * 0.6, 0],
    );
    form(c, fade(c, 0, -r, 0, r, [0, pale], [0.45, bone], [1, shade]), () =>
      c.roundRect(-r * 0.84, -r * 0.8, r * 1.68, r * 1.6, r * 0.5),
    );
    c.restore();
  }
  for (let k = 0; k < 9; k++) rib(k, true);
  c.save();
  c.translate(w * 0.17, y - 11 * u);
  c.rotate(0.1);
  c.scale(u * 1.12, u * 1.12);
  // lower jaw, then the skull
  form(c, fade(c, 0, 4, 0, 14, [0, bone], [1, shade]), () => {
    c.moveTo(16, 6);
    c.quadraticCurveTo(-14, 15, -48, 10.5);
    c.quadraticCurveTo(-18, 18.6, 16, 13);
  });
  form(
    c,
    fade(c, 0, -20, 0, 11, [0, pale], [0.45, bone], [1, shade]),
    () => {
      c.moveTo(20, -13);
      c.bezierCurveTo(12, -23, -2, -21, -12, -9);
      c.quadraticCurveTo(-28, 0, -50, 4.6);
      c.quadraticCurveTo(-26, 8.6, -8, 7);
      c.quadraticCurveTo(4, 9.6, 19, 7);
      c.quadraticCurveTo(24, -3, 20, -13);
    },
    () => {
      curve(c, veil(DARK, 0.3), 0.8, -48, 5, -24, 2, -8, -5);
      curve(c, veil(DARK, 0.2), 0.7, 14, -16, 10, -6, 17, 6);
      for (let k = 0; k < 9; k++)
        line(c, veil(DARK, 0.15), 0.5, [-40 + k * 4, 5.8 - k * 0.2], [-39 + k * 4, 8]);
      oval(c, -13, -3.4, 4.6, 1.4, veil(DARK, 0.4), -0.5);
    },
  );
  oval(c, 5, -4, 4.8, 4, blend(hollow, DARK, 0.4));
  c.strokeStyle = veil(pale, 0.55);
  c.lineWidth = 0.8;
  c.beginPath();
  c.arc(5, -4, 4.9, Math.PI * 0.8, Math.PI * 1.9);
  c.stroke();
  c.restore();
};
// Warm smoke from a vent with its mouth at x, y. k sets each one off at its own time.
const fumes = (c, u, t, x, y, k) => {
  for (let j = 0; j < 9; j++) {
    const age = (j / 9 + t * 0.055 + k * 0.3) % 1,
      wide = (7 + age * 27) * u;
    c.globalAlpha = Math.min(1, age * 6) * (1 - age) * 0.56;
    c.drawImage(
      smoke(),
      x + Math.sin(age * 5 + t * 0.3 + k) * 11 * u * age - wide,
      y - age * 92 * u - wide,
      wide * 2,
      wide * 2,
    );
  }
  c.globalAlpha = 1;
  glow(c, x, y, 28 * u, "#ff9f78", 0.4 + 0.07 * Math.sin(t * 1.1 + k * 2));
};
// A sea pen with its foot at x, y. It lights up from the foot to the tip.
const seaPen = (c, u, t, x, y, tall, color, k) => {
  const lean = Math.sin(t * 0.4 + k) * 3 * u,
    body = blend(color, "#1a2150", 0.66);
  c.strokeStyle = body;
  c.lineWidth = 0.9 * u;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x, y - tall * 0.6 * u, x + lean, y - tall * u);
  const beads = [];
  for (let v = 0.3; v < 0.98; v += 0.09)
    for (const side of [-1, 1]) {
      const a = x + lean * v * v,
        b = y - tall * v * u,
        out = Math.sin((v - 0.16) * 3.5) * tall * 0.24 * u;
      c.moveTo(a, b);
      c.quadraticCurveTo(a + side * out * 0.7, b, a + side * out, b - out * 0.7);
      beads.push([a + side * out, b - out * 0.7, v]);
    }
  c.stroke();
  const wave = (t * 0.16 + k * 0.29) % 1.6;
  glow(
    c,
    x + lean * 0.4,
    y - tall * 0.62 * u,
    tall * 0.8 * u,
    color,
    0.1 + 0.16 * Math.max(0, 1 - Math.abs(wave - 0.65) * 2.4),
  );
  for (const [a, b, v] of beads)
    oval(
      c,
      a,
      b,
      0.8 * u,
      0.8 * u,
      veil(color, 0.34 + 0.6 * Math.max(0, 1 - Math.abs(wave - v) * 4.5)),
    );
};
// A chimney of rock over a hot spring, with its foot at x, y
const vent = (c, u, x, y, tall, wide, color, rand) => {
  const top = y - (tall + 6) * u,
    left = [],
    right = [];
  for (let k = 0; k <= 9; k++) {
    const v = k / 9,
      half = wide * (0.36 + 0.64 * (1 - v) ** 1.6) * u;
    left.push([x - half * (0.86 + rand() * 0.3), y - (y - top) * v]);
    right.unshift([x + half * (0.86 + rand() * 0.3), y - (y - top) * v]);
  }
  left[9] = [x - wide * 0.38 * u, top];
  right[0] = [x + wide * 0.38 * u, top];
  shadow(c, x, y - u, wide * 1.2 * u, u);
  form(
    c,
    fade(
      c,
      x - wide * u,
      0,
      x + wide * u,
      0,
      [0, blend(color, LIGHT, 0.08)],
      [0.3, blend(color, LIGHT, 0.13)],
      [0.6, blend(color, DARK, 0.2)],
      [1, blend(color, DARK, 0.55)],
    ),
    [...left, ...right],
    () => {
      for (let k = 0; k < tall * 0.9; k++) {
        const a = x + (rand() * 2 - 1) * wide * u,
          b = top + rand() * (y - top),
          r = (1 + rand() * 2.6) * u;
        oval(c, a + 0.4 * u, b + r * 0.5, r, r * 0.6, veil(DARK, 0.25));
        oval(c, a, b, r, r * 0.55, veil(k % 4 ? LIGHT : "#e0a070", 0.075));
      }
      // heat showing through the cracks
      for (let k = 0; k < 3; k++) {
        const a = x + (rand() - 0.5) * wide * 0.7 * u,
          b = top + (4 + k * tall * 0.17) * u,
          points = [[a, b]];
        for (let j = 1; j < 5; j++)
          points.push([a + (rand() - 0.5) * 4 * u, b + j * tall * 0.05 * u]);
        line(c, "#ff8a5a30", 2.6 * u, ...points);
        line(c, "#ffb08a90", 0.7 * u, ...points);
      }
      c.fillStyle = fade(
        c,
        0,
        top,
        0,
        top + tall * 0.42 * u,
        [0, "#ff9f7850"],
        [1, "#ff9f7800"],
      );
      c.fillRect(x - wide * u, top, wide * 2 * u, tall * u);
    },
  );
  oval(c, x, top, wide * 0.42 * u, 2.3 * u, blend(color, "#e09078", 0.5));
  oval(c, x, top + 0.2 * u, wide * 0.29 * u, 1.4 * u, "#ffb594");
};
const tubeWorm = (c, u, x, y, tall, lean) => {
  const tip = x + lean;
  curve(c, "#5f6494", 2.5 * u, x, y, x, y - tall * 0.6, tip, y - tall);
  curve(
    c,
    "#a6a8cc",
    1.2 * u,
    x - 0.5 * u,
    y,
    x - 0.5 * u,
    y - tall * 0.6,
    tip - 0.5 * u,
    y - tall,
  );
  oval(c, tip, y - tall - 2 * u, 2 * u, 3.6 * u, "#8f3f58", lean / (30 * u));
  oval(c, tip - 0.5 * u, y - tall - 2.4 * u, 1.1 * u, 2.7 * u, "#d06f80", lean / (30 * u));
};
const deep = {
  dark: true,
  back(c, s) {
    const { w, h, u, water } = s,
      rand = rng(88);
    // the walls of the trench close in, one behind the other
    const wall = (c, reach, color, near) => {
      for (const side of [0, 1]) {
        const across = (q) => w * (side ? 1 - q : q),
          edge = [],
          steps = 18;
        for (let y = 0; y <= steps; y++) {
          const v = y / steps,
            ledge = (rand() - 0.5) * 0.06 + v ** 2 * 0.13,
            q = Math.max(0.012, reach * (0.55 + 0.35 * v) + ledge),
            b = h * v + rand() * 7 * u;
          // a shelf, then the cliff below it, cut back
          edge.push([across(q), b], [across(q - 0.008 - rand() * 0.02), b + (4 + rand() * 6) * u]);
        }
        const inner = side ? -1 : 1;
        form(
          c,
          fade(
            c,
            across(0),
            0,
            across(reach + 0.1),
            0,
            [0, blend(color, DARK, 0.3)],
            [1, blend(color, LIGHT, 0.045 + near * 0.012)],
          ),
          [[across(0), -9], ...edge.map((p, k) => (k ? p : [p[0], -9])), [across(0), h]],
          () => {
            // beds of rock
            for (let k = 0; k < 40; k++) {
              const y = h * rand(),
                x = across(rand() * (reach + 0.1)),
                long = (14 + rand() * 46) * u,
                tilt = (rand() - 0.5) * 6 * u;
              line(
                c,
                veil(DARK, 0.2),
                (0.7 + rand()) * u,
                [x - long / 2, y],
                [x, y + tilt],
                [x + long / 2, y + tilt * 0.4],
              );
              line(
                c,
                veil(LIGHT, 0.035),
                0.7 * u,
                [x - long / 2, y + 1.3 * u],
                [x, y + tilt + 1.3 * u],
                [x + long / 2, y + tilt * 0.4 + 1.3 * u],
              );
            }
            for (let k = 0; k + 2 < edge.length; k += 2) {
              const [x, y] = edge[k],
                [, low] = edge[k + 1],
                [nx, ny] = edge[k + 2],
                back = inner * (16 + rand() * 40) * u;
              shape(
                c,
                veil(DARK, 0.2),
                [x, y],
                [x - back, y + 3 * u],
                [x - back * 0.8, low + 14 * u],
                [edge[k + 1][0], low],
              );
              shape(
                c,
                veil(LIGHT, 0.024),
                [edge[k + 1][0], low],
                [x - back * 0.8, low + 14 * u],
                [nx - back * 0.7, ny],
                [nx, ny],
              );
            }
          },
        );
        for (let k = 0; k + 1 < edge.length; k += 2) {
          const [x, y] = edge[k];
          line(
            c,
            veil("#8fa6f0", 0.12 + near * 0.03),
            0.9 * u,
            [x, y],
            [x - inner * (7 + rand() * 12) * u, y + u],
          );
          // what lives on the shelves
          if (near && rand() > 0.72)
            for (let j = 0, many = 2 + rand() * 6; j < many; j++) {
              const a = x - inner * (2 + j * 2.2 + rand() * 2) * u,
                tall = (3 + rand() ** 2 * 13) * u;
              curve(
                c,
                blend(color, "#7f8fd8", 0.24),
                0.8 * u,
                a,
                y + u,
                a + inner * u,
                y - tall * 0.5,
                a + inner * 2 * u,
                y - tall,
              );
              if (j % 2)
                oval(c, a + inner * 2 * u, y - tall, 0.9 * u, 0.9 * u, veil("#8feaf0", 0.55));
            }
        }
      }
    };
    distant(c, s, 1.3, (c) => wall(c, 0.38, blend(water.water[0], water.water[1], 0.62), 0));
    haze(c, s, 0.3, 0.2);
    wall(c, 0.24, blend(water.silD, water.water[1], 0.66), 1);
    haze(c, s, 0.3, 0.3);
    wall(c, 0.12, blend(water.sil, water.silD, 0.24), 2);
    bank(c, s, blend(water.bed, water.water[1], 0.4), 0.88, 7, 2);
    // Somebody very large came to rest here
    bones(c, w, u, h * 0.905, blend(water.bed, "#b4bfe0", 0.46), water.water[1], water.sil);
  },
  live(c, s) {
    const { w, h, u, t } = s;
    // warm smoke from the vents
    VENTS.forEach(([q, tall], k) => {
      if (!inView(s, q, 50)) return;
      const x = w * q,
        y = ground(w, h, x) - tall * u;
      fumes(c, u, t, x, y, k);
    });
    PENS.forEach(([q, tall, color], k) => {
      if (!inView(s, q, tall)) return;
      const x = w * q,
        y = ground(w, h, x) + 4 * u;
      seaPen(c, u, t, x, y, tall, color, k);
    });
    const rand = rng(303);
    for (let k = 0; k < 22; k++) {
      const x = w * rand() + Math.sin(t * 0.2 + k) * 8 * u,
        y = h * (0.08 + 0.76 * rand()) + Math.cos(t * 0.17 + k * 2) * 6 * u,
        on = 0.25 + 0.75 * Math.max(0, Math.sin(t * 0.55 + k * 1.9));
      glow(c, x, y, (6 + (k % 4) * 2) * u, k % 3 ? "#79dff0" : "#b7a4ff", on * 0.55);
      oval(c, x, y, 0.8 * u, 0.8 * u, k % 3 ? "#c4f6faa0" : "#dccfffa0");
    }
  },
  floor(c, s) {
    const { w, h, u, water } = s,
      rand = rng(19);
    for (const [q, tall, wide] of VENTS) {
      const x = w * q,
        y = ground(w, h, x) + 6 * u;
      vent(c, u, x, y, tall, wide, blend(water.bed, "#7a6a98", 0.42), rand);
    }
    [
      [0.055, 20],
      [0.09, 9],
      [0.615, 11],
      [0.71, 13],
      [0.745, 8],
      [0.455, 7],
    ].forEach(([q, size], k) =>
      rock(c, s, w * q, ground(w, h, w * q) + 4 * u, size * u, blend(water.bed, "#7a86bd", 0.24), {
        seed: k,
      }),
    );
    // tube worms keep warm around the vents
    for (let k = 0; k < 26; k++) {
      const x = w * (0.832 + (k % 2) * 0.085) + (rand() - 0.5) * 30 * u,
        y = ground(w, h, x) + (3 + rand() * 4) * u,
        tall = (9 + rand() * 17) * u,
        lean = (rand() - 0.5) * 7 * u;
      tubeWorm(c, u, x, y, tall, lean);
    }
    stones(c, s, 22, "#8f9bd0");
    // nodules of ore, and brittle stars
    for (let k = 0; k < (w / u) * 0.09; k++) {
      const x = w * rand(),
        y = ground(w, h, x) + (8 + rand() * 18) * u,
        r = (1.6 + rand() * 2) * u;
      oval(c, x + r * 0.2, y + r * 0.5, r * 1.1, r * 0.5, veil(DARK, 0.4));
      oval(c, x, y, r, r * 0.76, blend(water.bed, DARK, 0.4));
      oval(c, x - r * 0.3, y - r * 0.32, r * 0.4, r * 0.18, veil("#9fb4ff", 0.35));
    }
    for (const [q, down, color] of [
      [0.27, 14, "#7a6a9a"],
      [0.53, 16, "#8a6078"],
      [0.66, 13, "#7a6a9a"],
    ])
      stand(c, s, q, down, 0, () => {
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * TAU + q * 9,
            bend = a + 0.6;
          curve(
            c,
            color,
            1,
            0,
            0,
            Math.cos(a) * 6,
            Math.sin(a) * 2.6,
            Math.cos(bend) * 11,
            Math.sin(bend) * 4.4,
          );
        }
        oval(c, 0, 0, 2, 1.3, blend(color, LIGHT, 0.2));
      });
  },
};

// Moonflower Bay: a drowned garden with its vines in bloom
const petal = (c, long, wide, color, rib) => {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(long * 0.3, -wide * 1.1, long * 0.8, -wide * 1.15, long, 0);
  c.bezierCurveTo(long * 0.8, wide * 1.15, long * 0.3, wide * 1.1, 0, 0);
  c.fill();
  c.strokeStyle = rib;
  c.lineWidth = wide * 0.16;
  c.beginPath();
  c.moveTo(long * 0.12, 0);
  c.lineTo(long * 0.8, 0);
  c.stroke();
};
const bloom = (c, x, y, r, open, turn) => {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  // Shut, the petals hang together like a bell. Open, they lie all the way round.
  for (const [count, size, color, rib, offset] of [
    [8, 1.08, "#a8668f", "#e6b4cc40", 0],
    [8, 0.88, "#cf88b0", "#fbe0ec66", 0.5],
    [6, 0.6, "#eab4cf", "#ffffff70", 0.2],
  ])
    for (let k = 0; k < count; k++) {
      c.save();
      c.rotate(
        Math.PI / 2 +
          ((k + offset - (count - 1) / 2) / (count / 2)) * Math.PI * (0.15 + 0.85 * open),
      );
      petal(c, r * size, r * (0.17 + 0.09 * open) * size, color, rib);
      c.restore();
    }
  oval(c, 0, 0, r * 0.2, r * 0.2, "#d9a860");
  for (let k = 0; k < 7; k++)
    oval(
      c,
      Math.cos(k * 0.9) * r * 0.16,
      Math.sin(k * 0.9) * r * 0.16,
      r * 0.055,
      r * 0.055,
      "#fff0b8",
    );
  c.restore();
};
// A small moonflower that seeded itself, with its foot at x, y. `light` is how brightly it shines.
const seedling = (c, u, x, y, tall, r, lean, open, light) => {
  curve(c, "#3f7a72", 1.1 * u, x, y, x, y - tall * 0.6 * u, x + lean, y - tall * u);
  for (const to of [0.5, Math.PI - 0.5]) {
    c.save();
    c.translate(x + lean * 0.12, y - tall * 0.34 * u);
    c.rotate(-to);
    petal(c, 8 * u, 1.8 * u, "#4c8877", "#d8f4e430");
    c.restore();
  }
  glow(c, x + lean, y - tall * u, 17 * u, "#ffc4e0", light);
  bloom(c, x + lean, y - tall * u, r * u, open, Math.PI + lean / (14 * u));
};
// A garden urn on its side at 0, 0, spilling what it grew
const urn = (c, stone) => {
  oval(c, 0, 0.6, 24, 3.4, veil(DARK, 0.36));
  c.rotate(0.14);
  form(
    c,
    fade(
      c,
      0,
      -20,
      0,
      2,
      [0, blend(stone, LIGHT, 0.22)],
      [0.45, stone],
      [1, blend(stone, DARK, 0.5)],
    ),
    () => {
      c.moveTo(-15, -19);
      c.quadraticCurveTo(-9, -16, -4, -19);
      c.quadraticCurveTo(9, -22, 14, -12);
      c.lineTo(20, -12);
      c.lineTo(22, -17);
      c.lineTo(25, -17);
      c.lineTo(25, -1);
      c.lineTo(22, -1);
      c.lineTo(20, -7);
      c.lineTo(14, -7);
      c.quadraticCurveTo(9, 2, -4, 0);
      c.quadraticCurveTo(-9, -3, -15, 0);
    },
    () => {
      for (let k = 0; k < 6; k++)
        curve(c, veil(DARK, 0.2), 0.6, -9, -17 + k * 3, 3, -21 + k * 4.6, 14, -11 + k * 0.6);
      line(c, veil(DARK, 0.3), 1, [-10, -20], [-10, 2]);
      line(c, veil(LIGHT, 0.2), 0.7, [-11.2, -20], [-11.2, 2]);
      line(c, veil(DARK, 0.36), 0.7, [4, -20], [6, -14], [3, -10], [7, -5]);
    },
  );
  oval(c, -15, -9.5, 3.4, 9.6, blend(stone, LIGHT, 0.1));
  oval(c, -15.4, -9.5, 2.4, 7.9, blend(stone, DARK, 0.66));
  for (let k = 0; k < 11; k++) {
    c.save();
    c.translate(-17 - k * 0.8, -6 + k * 0.55);
    c.rotate(Math.PI - 0.7 + k * 0.17);
    petal(c, 8 + (k % 3) * 2, 2, k % 2 ? "#4c8877" : "#3b7070", veil(LIGHT, 0.16));
    c.restore();
  }
};
const VINES = [
  [0.07, 1, [0.2, 0.47, 0.72]],
  [0.93, -1, [0.12, 0.36, 0.62]],
];
const bay = {
  ripples: 0.6,
  back(c, s) {
    const { w, h, u, water } = s,
      rand = rng(17),
      far = blend(water.water[0], water.water[1], 0.6),
      near = blend(water.silD, water.water[1], 0.5);
    // the moon, through the surface
    distant(c, s, 2, (c) => {
      const x = w * 0.37;
      glow(c, x, 0, 150 * u, "#ffd6e2", 0.34);
      for (let k = 0; k < 9; k++)
        oval(
          c,
          x + Math.sin(k * 2.4) * k * 1.3 * u,
          (2 + k * 5.4) * u,
          (30 - k * 2.6 + Math.sin(k * 3) * 3) * u,
          2.5 * u,
          veil("#ffe9ec", 0.44 - k * 0.042),
        );
    });
    // a colonnade, sunk to its knees
    distant(c, s, 0.9, (c) => {
      const stone = blend(water.water[0], "#b9a9d0", 0.12),
        deck = h * 0.8 - 74 * u,
        shade = blend(stone, water.water[1], 0.4);
      bank(c, s, blend(far, water.water[1], 0.1), 0.72, 14, 2);
      for (let k = 0; k < 6; k++) {
        const x = w * (0.27 + k * 0.092),
          broken = k === 4,
          top = broken ? deck + 26 * u : deck;
        c.fillStyle = fade(
          c,
          x - 4 * u,
          0,
          x + 4 * u,
          0,
          [0, blend(stone, LIGHT, 0.1)],
          [1, shade],
        );
        c.fillRect(x - 3.4 * u, top, 6.8 * u, h - top);
        if (!broken) {
          c.fillRect(x - 5.6 * u, deck - 1 * u, 11.2 * u, 3 * u);
          c.fillRect(x - 4.6 * u, deck + 2 * u, 9.2 * u, 2 * u);
        }
        if (k < 5 && k !== 3 && k !== 4) {
          const next = w * (0.27 + (k + 1) * 0.092),
            half = (next - x) / 2;
          c.strokeStyle = stone;
          c.lineWidth = 6 * u;
          c.beginPath();
          c.ellipse(x + half, deck, half, half * 0.78, 0, Math.PI, 0);
          c.stroke();
        }
      }
      // ivy over the arches
      for (let k = 0; k < 170; k++) {
        // over the tops of the arches, and trailing down the pillars
        const bay = Math.floor(rand() * 3),
          a = Math.PI * (1 + rand()),
          half = w * 0.046,
          trail = k % 3 === 0,
          x = trail
            ? w * (0.27 + bay * 0.092) + (rand() - 0.5) * 9 * u
            : w * (0.27 + bay * 0.092) + half * (1 + Math.cos(a)) + (rand() - 0.5) * 5 * u,
          y = trail
            ? deck + rand() ** 1.6 * 50 * u
            : deck + Math.sin(a) * half * 0.8 - rand() * 4 * u;
        oval(
          c,
          x,
          y,
          (2 + rand() * 2.5) * u,
          (1.4 + rand() * 1.6) * u,
          veil(k % 7 ? "#336f76" : "#c890b8", 0.6),
          rand() * 3,
        );
      }
    });
    bank(c, s, far, 0.79, 18, 5);
    haze(c, s, 0.34, 0.4);
    // garlands further off, hanging from the surface
    for (let k = 0; k < 26; k++) {
      const q = (k + rand() * 0.7) / 26,
        middle = 1 - Math.abs(2 * q - 1),
        long = Math.min(h * 0.8, 240 * u) * (0.74 - middle * 0.5) * (0.45 + rand() * 0.72),
        x = w * q,
        lean = (rand() - 0.5) * 16 * u,
        back = k % 3 !== 1,
        color = back ? blend(far, water.water[0], 0.2) : near,
        size = back ? 0.8 : 1.1,
        at = (v) => x + 2 * v * (1 - v) * lean + v * v * lean * 0.4;
      curve(
        c,
        blend(color, DARK, 0.12),
        1.4 * size * u,
        x,
        0,
        x + lean,
        long * 0.5,
        x + lean * 0.4,
        long,
      );
      for (let y = 7 * u, j = 0; y < long; y += 6.6 * size * u, j++) {
        const side = j % 2 ? 1 : -1,
          r = (7.4 - (y / long) * 2.6) * size * u;
        c.save();
        c.translate(at(y / long), y);
        c.rotate(side > 0 ? 0.55 : Math.PI - 0.55);
        petal(
          c,
          r * 1.35,
          r * 0.34,
          side > 0 ? blend(color, DARK, 0.12) : blend(color, LIGHT, 0.06),
          veil(LIGHT, 0.14),
        );
        c.restore();
      }
      const bud = blend("#b0749f", water.water[1], back ? 0.52 : 0.3),
        bx = x + lean * 0.4,
        by = long + 3 * u;
      for (const [dx, turn] of [
        [-1.5, 0.22],
        [1.5, -0.22],
        [0, 0],
      ])
        oval(
          c,
          bx + dx * size * u,
          by + 2 * u,
          2.3 * size * u,
          5.6 * size * u,
          blend(bud, dx ? DARK : LIGHT, 0.12),
          turn,
        );
      oval(c, bx, by - 2.6 * size * u, 2.6 * size * u, 1.6 * size * u, color);
    }
    bank(c, s, near, 0.87, 9, 2);
  },
  live(c, s) {
    const { w, h, u, t } = s,
      foot = h * 0.92;
    VINES.forEach(([q, side, flowers], v) => {
      if (!inView(s, q, 70)) return;
      const at = (y) => w * q + Math.sin(y / (46 * u) + t * 0.35 + v * 2) * 7 * u,
        twin = (y) => at(y) + Math.sin(y / (13 * u) + v) * 3 * u;
      for (const [path, color, width] of [
        [twin, "#2d5c60", 1.6],
        [at, "#326660", 3.4],
        [(y) => at(y) - 0.7 * u, "#5a9a86", 1],
      ]) {
        c.strokeStyle = color;
        c.lineWidth = width * u;
        c.lineCap = "round";
        c.beginPath();
        for (let y = -4; y < foot; y += 6 * u) c.lineTo(path(y), y);
        c.stroke();
      }
      for (let y = 10 * u, k = 0; y < foot; y += 13 * u, k++) {
        const to = k % 2 ? 1 : -1,
          turn = 0.45 + 0.08 * Math.sin(t * 0.6 + k) + (k % 3) * 0.12,
          size = (17 + (k % 4) * 2.4) * u;
        c.save();
        c.translate(at(y), y);
        c.rotate(to > 0 ? turn : Math.PI - turn);
        petal(c, size, size * 0.24, ["#3f7a72", "#4c8877", "#356a6a"][k % 3], "#d8f4e436");
        c.restore();
        // tendrils
        if (k % 5 === 2) {
          c.strokeStyle = "#5a9a86";
          c.lineWidth = 0.7 * u;
          c.beginPath();
          for (let j = 0; j < 14; j++)
            c.lineTo(
              at(y) - to * (j * 1.1 + Math.cos(j * 0.8) * j * 0.18) * u,
              y + (j * 0.7 + Math.sin(j * 0.8) * j * 0.24) * u,
            );
          c.stroke();
        }
      }
      flowers.forEach((share, k) => {
        const y = foot * share,
          open = 0.5 + 0.5 * Math.sin(t * 0.17 + k * 2.1 + v * 1.3),
          x = at(y) + side * 13 * u;
        glow(c, x, y, 46 * u, "#ffc4e0", 0.16 + 0.34 * open);
        curve(c, "#3f7a72", 1.8 * u, at(y - 8 * u), y - 8 * u, x, y - 10 * u, x, y);
        bloom(c, x, y, 14 * u, open, Math.sin(t * 0.5 + k) * 0.08);
      });
    });
    // petals coming down
    for (let k = 0; k < 11; k++) {
      const fall = (k * 0.37 + t * 0.016) % 1;
      c.save();
      c.globalAlpha = Math.min(1, fall * 8, (1 - fall) * 8) * 0.62;
      c.translate(w * ((k * 0.31 + 0.12) % 1) + Math.sin(t * 0.5 + k * 2) * 12 * u, h * 0.9 * fall);
      c.rotate(Math.sin(t * 0.6 + k) * 0.8);
      c.scale(1, 0.55 + 0.45 * Math.sin(t * 0.8 + k * 1.7));
      petal(c, 7.6 * u, 2.3 * u, "#e3a3c4", "#fff0f640");
      c.restore();
    }
    clump(c, s, ["#46608f", "#3f7a80"], 0.02, 5, 44);
    grass(c, s, ["#46608f", "#4f8a8c"], 0.17, 24, 22, 26);
    grass(c, s, ["#46608f", "#4f8a8c"], 0.42, 26, 22, 20);
    grass(c, s, ["#3f7a80", "#5a70a4"], 0.83, 22, 20, 28);
    clump(c, s, ["#3f7a80", "#46608f"], 0.98, 5, 48);
    // moonflowers that have seeded themselves along the bed
    [
      [0.155, 25, 6],
      [0.19, 17, 5],
      [0.4, 15, 5],
      [0.44, 21, 5.5],
      [0.6, 19, 5],
      [0.82, 22, 6],
      [0.855, 14, 4.6],
    ].forEach(([q, tall, r], k) => {
      if (!inView(s, q, 24)) return;
      const x = w * q,
        y = ground(w, h, x) + 4 * u,
        lean = (Math.sin(t * 0.5 + k * 1.4) * 2 + (k % 2 ? 3 : -3)) * u,
        open = 0.45 + 0.4 * Math.sin(t * 0.17 + k * 1.7);
      seedling(c, u, x, y, tall, r, lean, open, 0.12 + 0.2 * open);
    });
  },
  floor(c, s) {
    const { w, h, u, water } = s,
      rand = rng(52);
    [
      [0.12, 16],
      [0.095, 8],
      [0.38, 9],
      [0.87, 11],
      [0.9, 19],
      [0.955, 9],
    ].forEach(([q, size], k) =>
      rock(c, s, w * q, ground(w, h, w * q) + 4 * u, size * u, blend(water.bed, "#8a86bd", 0.32), {
        growth: k % 2 ? undefined : "#4a8080",
        seed: k,
      }),
    );
    stones(c, s, 16, "#b9a6dc");
    // a garden urn on its side, spilling what it grew
    const stone = blend(water.bed, "#c0b4dc", 0.42);
    stand(c, s, 0.635, 7, 0, () => urn(c, stone));
    // two flagstones of the old path
    for (const [q, turn] of [
      [0.47, 0.03],
      [0.545, -0.04],
    ])
      stand(c, s, q, 13, turn, () => {
        shape(c, veil(DARK, 0.34), [-15, 3], [13, 3.4], [17, -2.4], [-10, -3]);
        shape(
          c,
          blend(water.bed, "#a9a0cc", 0.3),
          [-15, 1.4],
          [12.6, 1.8],
          [16.6, -4],
          [-10.4, -4.4],
        );
        line(c, veil(LIGHT, 0.2), 0.6, [-10.4, -4.2], [16, -3.8]);
        line(c, veil(DARK, 0.3), 0.5, [2, -4], [4, -1], [1, 1.6]);
      });
    for (let k = 0; k < (w / u) * 0.13; k++)
      stand(c, s, rand(), 5 + rand() * 22, rand() * 6, () => {
        const tint = blend("#d58fb8", water.bed, rand() * 0.5);
        c.scale(1, 0.62);
        oval(c, 3.4, 1, 3.6, 1.6, veil(DARK, 0.25));
        petal(c, 7, 2.2, tint, veil(LIGHT, 0.25));
      });
    scallop(c, s, 0.28, 15, 1, "#c4a0c8", 0.3);
    whelk(c, s, 0.73, 16, 0.9, "#b8a0c8", 0.1);
    starfish(c, s, 0.34, 17, 0.9, "#a878b0", 0.7);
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
  ripples: 0.5,
  back(c, s) {
    const { w, h, u, water } = s,
      rand = rng(93);
    const tower = (c, q, width, k, color, roof, detail) => {
      const x = w * q,
        half = (width * u) / 2,
        top = rise(s, k),
        round = fade(
          c,
          x - half,
          0,
          x + half,
          0,
          [0, blend(color, LIGHT, 0.07)],
          [0.24, blend(color, LIGHT, 0.12)],
          [0.6, color],
          [1, blend(color, DARK, 0.3)],
        ),
        band = (y, out, tall) => {
          c.fillStyle = round;
          c.fillRect(x - half - out * u, y, half * 2 + out * 2 * u, tall * u);
          c.fillStyle = veil(LIGHT, 0.1);
          c.fillRect(x - half - out * u, y, half * 2 + out * 2 * u, 0.8 * u);
          c.fillStyle = veil(DARK, 0.24);
          c.fillRect(x - half - out * u, y + tall * u, half * 2 + out * 2 * u, 1.4 * u);
        };
      if (roof === "dome") {
        c.fillStyle = blend(color, DARK, 0.1);
        c.fillRect(x - 1.1 * u, top - half - 13 * u, 2.2 * u, 14 * u);
        oval(c, x, top - half - 5 * u, 2.4 * u, 2.4 * u, color);
        form(
          c,
          fade(
            c,
            x - half * 0.7,
            top - half,
            x + half,
            top,
            [0, blend(color, LIGHT, 0.18)],
            [0.5, color],
            [1, blend(color, DARK, 0.32)],
          ),
          () => c.ellipse(x, top + 1, half * 0.96, half, 0, Math.PI, 0),
          () => {
            for (let j = -3; j < 4; j++) {
              c.strokeStyle = veil(DARK, 0.16 * detail);
              c.lineWidth = 0.9 * u;
              c.beginPath();
              c.ellipse(
                x,
                top + 1,
                Math.abs(j) * half * 0.27 + 0.1,
                half,
                0,
                j < 0 ? Math.PI : Math.PI * 1.5,
                j < 0 ? Math.PI * 1.5 : TAU,
              );
              c.stroke();
            }
          },
        );
      } else if (roof === "spire")
        form(
          c,
          fade(
            c,
            x - half,
            0,
            x + half,
            0,
            [0, blend(color, LIGHT, 0.15)],
            [0.45, color],
            [1, blend(color, DARK, 0.36)],
          ),
          [
            [x - half - 4 * u, top + 1],
            [x, top - half * 2.5],
            [x + half + 4 * u, top + 1],
          ],
          () => {
            // slates
            for (let y = top, row = 0; y > top - half * 2.5; y -= 4.4 * u, row++)
              for (let a = x - half * 1.3 + (row % 2) * 2.4 * u; a < x + half * 1.3; a += 4.8 * u) {
                c.strokeStyle = veil(DARK, 0.17 * detail);
                c.lineWidth = 0.7 * u;
                c.beginPath();
                c.arc(a, y - 2.2 * u, 2.4 * u, 0, Math.PI);
                c.stroke();
              }
          },
        );
      const body = [[x - half, h]];
      if (roof === "broken")
        for (const [a, b] of [
          [-1, 14],
          [-0.72, 15],
          [-0.7, 9],
          [-0.42, 8],
          [-0.4, 3],
          [0, 2],
          [0.02, 7],
          [0.34, 8],
          [0.36, 12],
          [0.62, 11],
          [0.64, 4],
          [1, 3],
        ])
          body.push([x + a * half, top - b * u]);
      else body.push([x - half, top], [x + half, top]);
      body.push([x + half, h]);
      form(c, round, body, () => {
        masonry(
          c,
          s,
          x - half,
          top - 16 * u,
          half * 2,
          h - top + 16 * u,
          6.4 * u,
          detail,
          Math.round(q * 100) + 1,
        );
        // cracks, and stains under the ledge
        for (let j = 0; j < 7 * detail; j++) {
          const a = x + (rand() * 2 - 1) * half;
          c.fillStyle = fade(
            c,
            0,
            top,
            0,
            top + (20 + rand() * 60) * u,
            [0, veil(DARK, 0.18 * detail)],
            [1, veil(DARK, 0)],
          );
          c.fillRect(a, top, (1 + rand() * 4) * u, 80 * u);
        }
      });
      if (roof !== "broken") band(top - 1 * u, 3, 5);
      band(top + (h - top) * 0.34, 1.4, 2.6);
      if (detail > 0.7) band(top + (h - top) * 0.68, 1.4, 2.6);
      // weed trailing from the ledges
      for (let j = 0; j < 12 * detail; j++) {
        const a = x + (rand() * 2 - 1) * (half + 2 * u),
          b = rand() > 0.5 ? top + 4 * u : top + (h - top) * 0.34 + 2 * u,
          long = (8 + rand() * 24) * u;
        curve(
          c,
          veil(blend("#357a72", color, 0.3), 0.7),
          (0.9 + rand()) * u,
          a,
          b,
          a + 2 * u,
          b + long * 0.5,
          a - u,
          b + long,
        );
      }
    };
    const farther = blend(water.water[0], water.water[1], 0.24),
      far = blend(water.water[0], water.water[1], 0.42),
      middle = blend(water.silD, water.water[1], 0.52),
      near = blend(water.sil, water.silD, 0.3);
    // roofs beyond roofs
    distant(c, s, 1.4, (c) => {
      for (const [q, width, k, roof] of [
        [0.1, 22, 0.8, "spire"],
        [0.27, 30, 0.5, "dome"],
        [0.41, 16, 0.74, "spire"],
        [0.55, 44, 0.54, "dome"],
        [0.67, 18, 0.5, "broken"],
        [0.77, 20, 0.82, "spire"],
        [0.91, 34, 0.6, "dome"],
      ])
        tower(c, q, width, k, farther, roof, 0.1);
      for (let k = 0; k < 24; k++) {
        const x = (w * k) / 23,
          a = (12 + rand() * 12) * u,
          top = rise(s, 0.2 + rand() * 0.13);
        shape(c, farther, [x - a, h], [x - a, top], [x, top - 9 * u], [x + a, top], [x + a, h]);
        if (k % 3 === 1) oval(c, x, top + 8 * u, 1.4 * u, 2 * u, "#ffd98a80");
      }
    });
    haze(c, s, 0.5, 0.25);
    tower(c, 0.35, 26, 0.62, far, "spire", 0.4);
    tower(c, 0.47, 40, 0.42, far, "dome", 0.4);
    tower(c, 0.62, 20, 0.72, far, "spire", 0.4);
    tower(c, 0.72, 34, 0.4, far, "broken", 0.4);
    haze(c, s, 0.4, 0.35);
    // the bridge between them
    const x0 = w * 0.2,
      span = (w * 0.63) / 4,
      deck = rise(s, 0.29),
      a = span * 0.39,
      crown = Math.min(a * 0.85, (h * 0.88 - deck) * 0.6),
      spring = deck + 7 * u + crown;
    form(
      c,
      fade(
        c,
        0,
        deck,
        0,
        h * 0.9,
        [0, blend(middle, LIGHT, 0.09)],
        [0.3, middle],
        [1, blend(middle, DARK, 0.2)],
      ),
      () => {
        c.moveTo(x0, h);
        c.lineTo(x0, deck);
        c.lineTo(x0 + span * 4, deck);
        c.lineTo(x0 + span * 4, h);
        for (let k = 3; k >= 0; k--) {
          const x = x0 + span * (k + 0.5);
          c.lineTo(x + a, h);
          c.lineTo(x + a, spring);
          c.ellipse(x, spring, a, crown, 0, 0, Math.PI, true);
          c.lineTo(x - a, h);
        }
        c.closePath();
      },
      () => masonry(c, s, x0, deck, span * 4, h - deck, 6.4 * u, 0.75, 61),
    );
    for (let k = 0; k < 4; k++) {
      const x = x0 + span * (k + 0.5);
      // wedges round each arch
      for (let j = 0; j <= 14; j++) {
        const v = Math.PI + (j / 14) * Math.PI,
          out = 6 * u;
        line(
          c,
          veil(DARK, 0.26),
          0.7 * u,
          [x + Math.cos(v) * a, spring + Math.sin(v) * crown],
          [x + Math.cos(v) * (a + out), spring + Math.sin(v) * (crown + out)],
        );
      }
      c.strokeStyle = veil(LIGHT, 0.1);
      c.lineWidth = 0.9 * u;
      c.beginPath();
      c.ellipse(x, spring, a + 6 * u, crown + 6 * u, 0, Math.PI, 0);
      c.stroke();
      for (let j = 0; j < 7; j++) {
        const at = x + (rand() * 2 - 1) * a * 0.9,
          from = spring - Math.sqrt(1 - ((at - x) / a) ** 2) * crown,
          long = (6 + rand() * 26) * u;
        curve(
          c,
          veil("#357a72", 0.6),
          (0.8 + rand()) * u,
          at,
          from,
          at + 2 * u,
          from + long * 0.5,
          at - u,
          from + long,
        );
      }
    }
    // its parapet, with a gap where something came down
    for (let x = x0 + 4 * u, k = 0; x < x0 + span * 4; x += 7 * u, k++) {
      if (k > 34 && k < 39) continue;
      form(c, blend(middle, k % 2 ? LIGHT : DARK, 0.06), () =>
        c.ellipse(x, deck - 5 * u, 1.7 * u, 4 * u, 0, 0, TAU),
      );
      c.fillStyle = blend(middle, LIGHT, 0.12);
      c.fillRect(x - 3.7 * u, deck - 11 * u, 7.4 * u, 2.6 * u);
    }
    c.fillStyle = blend(middle, LIGHT, 0.14);
    c.fillRect(x0, deck - 2 * u, span * 4, 2.6 * u);
    c.fillStyle = veil(DARK, 0.25);
    c.fillRect(x0, deck + 0.6 * u, span * 4, 1.4 * u);
    tower(c, 0.2, 34, 0.58, middle, "dome", 0.8);
    tower(c, 0.83, 32, 0.64, middle, "spire", 0.8);
    haze(c, s, 0.2, 0.5);
    tower(c, 0.03, 48, 0.72, near, "broken", 1.1);
    tower(c, 0.98, 44, 0.52, near, "dome", 1.1);
    const pane = (q, k, size, color, lit) => {
      const x = w * q,
        y = rise(s, k),
        r = 3.6 * u * size,
        arch = (out) => {
          c.moveTo(x - r * out, y);
          c.lineTo(x - r * out, y - r * 1.9);
          c.arc(x, y - r * 1.9, r * out, Math.PI, 0);
          c.lineTo(x + r * out, y);
          c.closePath();
        };
      form(c, veil(lit ? "#c49a62" : LIGHT, lit ? 0.55 : 0.12), () => arch(1.42));
      form(
        c,
        lit ? fade(c, 0, y - r * 3, 0, y, [0, "#d9a05c"], [0.6, "#f7d28c"], [1, "#fff0c4"]) : color,
        () => arch(1),
        () => {
          if (lit) return;
          shape(
            c,
            veil(DARK, 0.35),
            [x - r, y - r * 3],
            [x + r, y - r * 3],
            [x + r, y - r * 2.4],
            [x - r * 0.4, y - r * 2.2],
            [x - r * 0.5, y],
            [x - r, y],
          );
        },
      );
      line(
        c,
        veil(lit ? "#6a4630" : LIGHT, lit ? 0.85 : 0.12),
        0.7 * u * size,
        [x, y],
        [x, y - r * 2.8],
      );
      line(
        c,
        veil(lit ? "#6a4630" : LIGHT, lit ? 0.85 : 0.12),
        0.7 * u * size,
        [x - r, y - r * 1.5],
        [x + r, y - r * 1.5],
      );
      c.fillStyle = blend(lit ? "#a08058" : near, LIGHT, 0.14);
      c.fillRect(x - r * 1.6, y, r * 3.2, 1.7 * u * size);
    };
    const dark = blend(water.sil, water.water[2], 0.3),
      faint = blend("#ffd98a", water.water[1], 0.5);
    pane(0.2, 0.36, 1, dark);
    pane(0.83, 0.54, 1, dark);
    pane(0.015, 0.56, 1.3, dark);
    pane(0.055, 0.34, 1.3, dark);
    pane(0.99, 0.2, 1.3, dark);
    pane(0.35, 0.5, 0.7, faint);
    pane(0.62, 0.58, 0.7, faint);
    pane(0.47, 0.34, 0.8, blend(water.water[1], water.water[2], 0.3));
    for (const [q, k, size] of LAMPS) {
      // light spilling down the wall
      glow(c, w * q, rise(s, k) + 4 * u, 30 * size * u, "#ffd98a", 0.2);
      pane(q, k, size, "", true);
    }
  },
  live(c, s) {
    LAMPS.forEach(([q, k, size], j) => {
      if (!inView(s, q, 50)) return;
      // a flame behind the glass, never quite still
      const flame = 0.8 + 0.12 * Math.sin(s.t * 1.3 + j * 2) + 0.08 * Math.sin(s.t * 3.7 + j * 5);
      glow(c, s.w * q, rise(s, k) - 6 * s.u, 34 * size * s.u, "#ffd98a", 0.5 * flame);
    });
    clump(c, s, ["#2a6470", "#347678"], 0.12, 5, 48);
    kelp(c, s, 0.09, 74, "#347678", 6);
    grass(c, s, ["#2a6470", "#3f8a86"], 0.27, 18, 14, 20);
    grass(c, s, ["#2a6470", "#3f8a86"], 0.47, 14, 10, 15);
    clump(c, s, ["#347678", "#2a6470"], 0.9, 6, 48);
    kelp(c, s, 0.925, 88, "#2f6f78", 2);
    clump(c, s, ["#2a6470", "#347678"], 0.62, 4, 24);
  },
  floor(c, s) {
    const { w, h, u, water } = s,
      rand = rng(29);
    // paving, larger towards the glass
    form(
      c,
      veil(blend(water.bed, DARK, 0.35), 0.62),
      () => overSand(c, s, 5 * u),
      () => {
        const away = h * 0.66,
          spread = (y) => (y - away) / (h - away);
        for (let y = h * 0.88, row = 0; y < h; row++) {
          const tall = (3 + row * 1.7) * u,
            low = y + tall,
            wide = 34 * u,
            near = spread(low),
            side = (k, y) => w / 2 + (k + (row % 2) / 2) * wide * spread(y);
          for (let k = Math.floor(-w / wide / 1.2) - 1; side(k, low) < w; k++) {
            const lost = rand(),
              left = side(k, y) + 0.9 * u,
              right = side(k + 1, y) - 0.9 * u,
              lowLeft = side(k, low) + 0.9 * u,
              lowRight = side(k + 1, low) - 0.9 * u;
            if (lost < 0.05) continue;
            shape(
              c,
              blend(water.bed, lost > 0.55 ? "#9ab4c0" : "#6f8fa4", 0.1 + rand() * 0.16),
              [left, y],
              [right, y],
              [lowRight, low],
              [lowLeft, low],
            );
            line(c, veil(LIGHT, 0.14), 0.7 * u * near, [left, y + 0.4 * u], [right, y + 0.4 * u]);
            line(
              c,
              veil(DARK, 0.28),
              0.8 * u * near,
              [lowLeft, low - 0.3 * u],
              [lowRight, low - 0.3 * u],
            );
            if (lost > 0.82) {
              const x = left + (right - left) * (0.2 + rand() * 0.6);
              line(
                c,
                veil(DARK, 0.36),
                0.6 * u,
                [x, y],
                [x + 3 * u, y + tall * 0.4],
                [x - u, y + tall * 0.65],
                [x + 2 * u, low],
              );
            }
            if (lost > 0.4 && lost < 0.52)
              oval(c, lowLeft, low, 4 * u * near, 1.6 * u * near, veil("#3f8a78", 0.42));
          }
          y = low + 1.3 * u;
        }
        // sand that has drifted over it
        for (let k = 0; k < (w / u) * 0.05; k++) {
          const x = rand() * w,
            y = ground(w, h, x) + rand() * h * 0.1;
          oval(
            c,
            x,
            y,
            (14 + rand() * 22) * u,
            (1.8 + rand() * 2.6) * u,
            veil(blend(water.bed, "#a9b4c0", 0.2), 0.5),
          );
        }
      },
    );
    // a fallen column
    const stone = blend(water.bed, "#a4c0c6", 0.42);
    const drum = (from, to) =>
      form(
        c,
        fade(
          c,
          0,
          -12,
          0,
          2,
          [0, blend(stone, LIGHT, 0.24)],
          [0.4, stone],
          [1, blend(stone, DARK, 0.55)],
        ),
        () => c.rect(from, -12, to - from, 14),
        () => {
          for (let k = 0; k < 7; k++) {
            const y = -11.4 + k * 2;
            line(c, veil(DARK, 0.24), 0.8, [from, y], [to, y]);
            line(c, veil(LIGHT, 0.13), 0.5, [from, y + 0.8], [to, y + 0.8]);
          }
          for (let k = 0; k < 14; k++)
            oval(
              c,
              from + rand() * (to - from),
              -12 + rand() * 4,
              1.6 + rand() * 1.6,
              0.9,
              veil("#4a9080", 0.5),
            );
        },
      );
    stand(c, s, 0.385, 4, -0.06, () => {
      oval(c, 0, 2.4, 40, 3, veil(DARK, 0.36));
      drum(-24, 4);
      line(c, veil(DARK, 0.5), 1, [4, -12], [5, -8], [3.4, -4], [4.6, 2]);
      drum(6, 26);
      oval(c, 26, -5, 3.2, 7, blend(stone, LIGHT, 0.16));
      ring(c, 26, -5, 2, 4.6, veil(DARK, 0.2), 0.6);
      // the capital, with its scrolls
      form(c, fade(c, 0, -16, 0, 6, [0, blend(stone, LIGHT, 0.26)], [1, blend(stone, DARK, 0.4)]), [
        [-24, -13],
        [-29, -16],
        [-29, 6],
        [-24, 3],
      ]);
      form(
        c,
        fade(c, 0, -17, 0, 7, [0, blend(stone, LIGHT, 0.2)], [1, blend(stone, DARK, 0.5)]),
        () => c.rect(-33, -17, 4, 24),
      );
      for (const y of [-14, 4]) {
        oval(c, -27, y, 3.4, 3.4, blend(stone, LIGHT, 0.06));
        for (const r of [2.3, 1.1]) ring(c, -27, y, r, r, veil(DARK, 0.32), 0.6);
      }
    });
    // jars nobody came back for
    const clay = blend(water.bed, "#b8805c", 0.5);
    const jar = () => {
      c.strokeStyle = blend(clay, DARK, 0.15);
      c.lineWidth = 1.4;
      for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(side * 2.4, -24);
        c.bezierCurveTo(side * 9, -25, side * 9, -19, side * 6, -16);
        c.stroke();
      }
      form(
        c,
        fade(
          c,
          -8,
          0,
          9,
          0,
          [0, blend(clay, LIGHT, 0.1)],
          [0.25, blend(clay, LIGHT, 0.2)],
          [1, blend(clay, DARK, 0.5)],
        ),
        () => {
          c.moveTo(-3.6, -28);
          c.lineTo(3.6, -28);
          c.lineTo(2.6, -22);
          c.bezierCurveTo(12, -18, 9, -4, 2.4, 1);
          c.lineTo(-2.4, 1);
          c.bezierCurveTo(-9, -4, -12, -18, -2.6, -22);
        },
        () => {
          for (const y of [-15, -12.4]) curve(c, veil(DARK, 0.3), 0.8, -10, y, 0, y + 2.4, 10, y);
          for (let k = -4; k < 5; k++)
            line(c, veil(DARK, 0.25), 0.6, [k * 2.3 - 1, -14], [k * 2.3 + 0.2, -12]);
          for (let k = 0; k < 9; k++)
            oval(c, -7 + rand() * 14, -20 + rand() * 20, 0.9, 0.6, veil(LIGHT, 0.2));
        },
      );
      oval(c, 0, -28, 3.7, 1.1, blend(clay, DARK, 0.5));
    };
    stand(c, s, 0.155, 6, 0, () => oval(c, 2, 0, 10, 2, veil(DARK, 0.36)));
    stand(c, s, 0.155, 6, 0.09, jar, 0.9);
    stand(c, s, 0.655, 5, 0, () => oval(c, 11, 1, 15, 2.4, veil(DARK, 0.36)));
    stand(c, s, 0.655, 0, 1.44, jar, 0.82);
    for (const [q, size, seed] of [
      [0.3, 5, 1],
      [0.445, 6, 2],
      [0.56, 7, 3],
      [0.585, 4, 4],
      [0.84, 8, 5],
      [0.865, 5, 6],
    ])
      rock(c, s, w * q, ground(w, h, w * q) + 6 * u, size * u, blend(water.bed, "#a4c0c6", 0.34), {
        seed,
        flat: 0.8,
      });
    starfish(c, s, 0.23, 18, 0.9, "#a87a70", 0.5);
    whelk(c, s, 0.73, 19, 0.9, "#a7a8a0", 0.1);
  },
};

// A stack of dark rock standing at x, split into steps by the frost. The fainter it is, the lower
// its strength.
const stack = (c, u, x, base, tall, wide, color, strength, rand) => {
  const left = [[x - wide * u, base]],
    right = [];
  for (let k = 1; k < 7; k++) {
    // steps, where the frost has split it
    const y = base - tall * (k * 0.155 - 0.04 + rand() * 0.05) * u,
      a = x - wide * (1 - k * 0.125) * u;
    left.push([a, y], [a + wide * 0.07 * u, y - 2.4 * u]);
  }
  left.push(
    [x + wide * 0.02 * u, base - tall * u],
    [x + wide * 0.2 * u, base - tall * 0.985 * u],
  );
  for (let k = 6; k; k--) {
    const y = base - tall * (k * 0.145 - 0.06 + rand() * 0.06) * u,
      a = x + wide * (1 - k * 0.115) * u;
    right.push([a - wide * 0.05 * u, y - 3 * u], [a, y]);
  }
  right.push([x + wide * u, base]);
  form(
    c,
    fade(
      c,
      x - wide * u,
      0,
      x + wide * u,
      0,
      [0, blend(color, LIGHT, 0.1)],
      [0.45, color],
      [1, blend(color, DARK, 0.36)],
    ),
    [...left, ...right],
    () => {
      shape(
        c,
        veil(DARK, 0.2 * strength),
        [x + wide * 0.12 * u, base - tall * 1.1 * u],
        [x + wide * 0.02 * u, base - tall * 0.55 * u],
        [x + wide * 0.34 * u, base],
        [x + wide * 1.1 * u, base],
        [x + wide * u, base - tall * u],
      );
      for (let k = 0; k < tall * 0.42; k++) {
        const a = x + (rand() * 2 - 1) * wide * u,
          b = base - rand() * tall * u,
          long = (5 + rand() * 20) * u;
        line(
          c,
          veil(DARK, 0.26 * strength),
          (0.5 + rand() * 0.8) * u,
          [a, b],
          [a + long * 0.3, b + long * 0.24],
          [a + long * 0.26, b + long],
        );
        line(
          c,
          veil(LIGHT, 0.07 * strength),
          0.5 * u,
          [a - 0.9 * u, b],
          [a + long * 0.3 - 0.9 * u, b + long * 0.24],
          [a + long * 0.26 - 0.9 * u, b + long],
        );
      }
      // coral and lichen in the cracks
      for (let k = 0; k < tall * 0.3; k++)
        oval(
          c,
          x + (rand() * 2 - 1) * wide * u,
          base - rand() ** 1.5 * tall * 0.8 * u,
          (0.8 + rand() * 1.8) * u,
          (0.7 + rand() * 1.2) * u,
          veil(k % 3 ? "#5fa0a8" : "#a07fb8", 0.32 * strength),
        );
    },
  );
  for (let k = 1; k + 1 < left.length; k += 2)
    line(c, veil("#d4eef6", 0.3 * strength), 0.9 * u, left[k], left[k + 1], [
      left[k + 1][0] + wide * 0.05 * u,
      left[k + 1][1] + 2 * u,
    ]);
  line(
    c,
    veil("#d4eef6", 0.36 * strength),
    1 * u,
    left[left.length - 2],
    left[left.length - 1],
  );
};
// A plumose anemone with its foot at x, y. `around` is the colour of the water.
const plume = (c, u, t, x, y, high, color, around, k) => {
  const sway = Math.sin(t * 0.45 + k * 1.3) * 2.2 * u,
    top = y - high * u,
    r = (4 + high * 0.17) * u,
    stem = blend(color, around, 0.42);
  curve(c, blend(stem, DARK, 0.2), high * 0.27 * u, x, y, x, y - high * 0.5 * u, x + sway, top);
  curve(
    c,
    blend(stem, LIGHT, 0.12),
    high * 0.09 * u,
    x - 0.8 * u,
    y,
    x - 0.8 * u,
    y - high * 0.5 * u,
    x + sway - 0.8 * u,
    top,
  );
  c.strokeStyle = veil(color, 0.62);
  c.lineWidth = 0.55 * u;
  c.lineCap = "round";
  c.beginPath();
  for (let j = 0; j < 30; j++) {
    const a = Math.PI * (1 + (j + 0.5) / 30) + Math.sin(t * 0.6 + j) * 0.04,
      far = r * (j % 2 ? 1.12 : 0.8);
    c.moveTo(x + sway + Math.cos(a) * r * 0.2, top);
    c.quadraticCurveTo(
      x + sway + Math.cos(a) * far * 0.9,
      top + Math.sin(a) * far * 0.5,
      x + sway + Math.cos(a) * far * 1.2,
      top + Math.sin(a) * far,
    );
  }
  c.stroke();
  oval(c, x + sway, top, r * 0.62, r * 0.26, veil(blend(color, LIGHT, 0.2), 0.8));
};
// A boulder with frost on it where the light falls
const frosted = (c, u, x, y, r, color, frost, seed, rand) => {
  rock(c, { u }, x, y, r, color, {
    seed,
    flat: 0.84,
  });
  // frost where the light falls
  form(c, veil(frost, 0.9), () => {
    const top = Array.from({ length: 9 }, (_, j) => {
      const a = Math.PI * (1.16 + (j / 8) * 0.62);
      return [x + Math.cos(a) * r * 0.97, y + Math.sin(a) * r * 0.84 * 0.99];
    });
    const under = Array.from({ length: 9 }, (_, j) => {
      const a = Math.PI * (1.78 - (j / 8) * 0.62);
      return [x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84 * (0.62 + rand() * 0.24)];
    });
    for (const [a, b] of [...top, ...under]) c.lineTo(a, b);
    c.closePath();
  });
};
// A lump of clear ice with its foot at 0, 0
const iceLump = (c, size, around) => {
  oval(c, 0.4, 1.6, size * 1.1, size * 0.24, veil(DARK, 0.3));
  shape(
    c,
    veil("#a8d4e4", 0.62),
    [-size, 1],
    [-size * 0.8, -size * 0.7],
    [-size * 0.1, -size],
    [size * 0.8, -size * 0.66],
    [size, 1],
  );
  shape(
    c,
    veil(LIGHT, 0.42),
    [-size * 0.8, -size * 0.7],
    [-size * 0.1, -size],
    [size * 0.8, -size * 0.66],
    [size * 0.05, -size * 0.45],
  );
  shape(
    c,
    veil(around, 0.34),
    [size * 0.05, -size * 0.45],
    [size * 0.8, -size * 0.66],
    [size, 1],
    [size * 0.2, 1],
  );
  oval(c, -size * 0.4, -size * 0.1, size * 0.13, size * 0.1, veil(DARK, 0.3));
};
// Aurora Sound: ice overhead and the sky come down to look
const sound = {
  ripples: 0.5,
  back(c, s) {
    const { w, h, u, water } = s,
      rand = rng(119);
    // the feet of icebergs, far off
    distant(c, s, 1.5, (c) => {
      for (const [q, tall, wide] of [
        [0.14, 0.42, 62],
        [0.6, 0.3, 50],
        [0.77, 0.52, 70],
      ]) {
        const x = w * q,
          deepest = Math.min(h * tall, 170 * tall * u * 1.4),
          points = [[x - wide * u, -9]];
        for (let k = 1; k < 5; k++)
          points.push([x - wide * (1 - k * 0.2) * u, deepest * (k * 0.22 + rand() * 0.08)]);
        points.push([x + wide * 0.1 * u, deepest]);
        for (let k = 4; k; k--)
          points.push([x + wide * (1 - k * 0.17) * u, deepest * (k * 0.2 + rand() * 0.08)]);
        points.push([x + wide * u, -9]);
        form(
          c,
          fade(
            c,
            0,
            0,
            0,
            deepest,
            [0, veil("#b4dcea", 0.26)],
            [1, veil(blend(water.water[0], "#b4dcea", 0.2), 0.03)],
          ),
          points,
          () =>
            shape(
              c,
              veil(LIGHT, 0.045),
              [x - wide * 0.5 * u, -9],
              [x - wide * 0.1 * u, deepest * 0.5],
              [x + wide * 0.1 * u, deepest],
              [x - wide * 1.1 * u, deepest],
              [x - wide * 1.1 * u, -9],
            ),
        );
      }
    });
    bank(c, s, blend(water.water[0], water.water[1], 0.68), 0.78, 26, 0.5);
    haze(c, s, 0.3);
    // stacks of dark rock
    for (const [q, tall, wide, tint] of [
      [0.2, 74, 40, 0.62],
      [0.8, 96, 44, 0.62],
      [0.5, 42, 38, 0.7],
      [0.03, 134, 54, 0.12],
      [0.97, 116, 60, 0.12],
    ]) {
      const color = blend(
        blend(water.silD, water.sil, 0.3),
        blend(water.water[0], water.water[1], 0.62),
        tint,
      );
      stack(c, u, w * q, h * 0.92, tall, wide, color, 1 - tint, rand);
    }
    // the underside of the ice, with an open lead where the light comes in
    const deepness = (q) => (Math.abs(q - 0.4) / 0.6) ** 1.3;
    glow(c, w * 0.4, 0, 110 * u, "#c8f4ee", 0.3);
    for (const [low, color, step, tint] of [
      [58, blend(water.water[0], "#a9d3e4", 0.16), 0.06, 0.5],
      [40, blend(water.water[0], "#b8dcea", 0.28), 0.048, 0.8],
      [24, blend(water.water[0], "#cdeaf2", 0.46), 0.036, 1],
    ]) {
      const edge = [];
      for (let q = 0; q < 1 + step; q += step)
        edge.push(
          [w * q, (4 + low * deepness(q) * (0.55 + rand() * 0.5)) * u],
          [w * (q + step * 0.55), (3 + low * deepness(q) * (0.2 + rand() * 0.35)) * u],
        );
      form(
        c,
        fade(
          c,
          0,
          0,
          0,
          low * u,
          [0, veil(blend(color, LIGHT, 0.3), 0.95)],
          [1, veil(color, 0.82)],
        ),
        [[0, -9], ...edge, [w * 1.2, -9]],
        () => {
          // planes in the ice
          for (let k = 0; k + 2 < edge.length; k += 2) {
            const [x, y] = edge[k],
              [lx, ly] = edge[k + 1],
              [nx, ny] = edge[k + 2];
            shape(
              c,
              veil(LIGHT, 0.13 * tint),
              [x, y],
              [lx, ly],
              [(x + lx) / 2 + 3 * u, -9],
              [x - 5 * u, -9],
            );
            shape(
              c,
              veil(water.water[1], 0.17 * tint),
              [lx, ly],
              [nx, ny],
              [nx - 4 * u, -9],
              [(x + lx) / 2 + 3 * u, -9],
            );
            line(
              c,
              veil(LIGHT, 0.22 * tint),
              0.7 * u,
              [x, y],
              [x + 2 * u, y * 0.4],
              [x - 2 * u, -2],
            );
          }
          for (let k = 0; k < (w / u) * 0.3 * tint; k++) {
            // air caught in it
            const x = rand() * w,
              r = (0.4 + rand() * 1.1) * u;
            ring(c, x, rand() * low * 0.6 * u, r, r, veil(LIGHT, 0.32), 0.35 * u);
          }
        },
      );
      line(c, veil(LIGHT, 0.32 * tint), 0.8 * u, ...edge);
    }
    // icicles
    for (let k = 0; k < (w / u) * 0.12; k++) {
      const q = rand(),
        deepest = deepness(q),
        x = w * q,
        y = 13 * deepest * u,
        long = (6 + rand() * 30) * deepest * u,
        half = (0.8 + rand() * 1.6) * u;
      if (deepest < 0.12) continue;
      shape(c, veil("#c4e4ee", 0.5), [x - half, y], [x + half, y], [x + half * 0.2, y + long]);
      line(c, veil(LIGHT, 0.45), 0.4 * u, [x - half * 0.5, y], [x, y + long * 0.8]);
    }
  },
  live(c, s) {
    const { w, h, u, t } = s,
      tall = Math.min(h * 0.4, 92 * u);
    // ribbons, folded across the water, the further one fainter
    for (const [strength, up, size, speed, off] of [
      [0.5, -0.07, 0.72, 0.8, 40],
      [1, 0, 1, 1, 0],
    ])
      for (let x = Math.floor(s.left / 4) * 4; x < s.left + s.view; x += 4) {
        const a = x / u + off,
          fold =
            Math.sin(a * 0.021 * speed + t * 0.19 * speed) + 0.5 * Math.sin(a * 0.047 - t * 0.13),
          bright = 0.5 + 0.5 * Math.sin(a * 0.036 - t * 0.27 + fold),
          // rays, finer than the folds
          ray = 0.5 + 0.5 * Math.sin(a * 0.31 + fold * 5 + t * 0.4) * Math.sin(a * 0.13 - t * 0.22),
          high = tall * size * (0.74 + 0.36 * bright + 0.24 * ray);
        c.globalAlpha = (0.11 + 0.26 * bright + 0.13 * ray * bright) * strength;
        c.drawImage(
          aurora(),
          x,
          h * (0.2 + up) + tall * size * 1.05 + fold * 13 * u - high,
          4,
          high,
        );
      }
    c.globalAlpha = 1;
    // ice crystals turning as they sink
    const own = rng(212);
    c.strokeStyle = "#dff6ff";
    c.lineWidth = 0.45 * u;
    for (let k = 0; k < (w / u) * 0.04; k++) {
      const v = (own() + t * 0.007 * (0.6 + own())) % 1,
        x = own() * w + Math.sin(t * 0.3 + k) * 6 * u,
        r = (0.7 + own()) * u,
        turn = t * 0.2 + k;
      c.globalAlpha =
        (0.14 + 0.3 * Math.abs(Math.sin(t * 0.7 + k * 1.9))) * Math.min(1, v * 9, (1 - v) * 9);
      c.beginPath();
      for (let j = 0; j < 3; j++) {
        const a = turn + (j / 3) * Math.PI;
        c.moveTo(x - Math.cos(a) * r, h * 0.88 * v - Math.sin(a) * r);
        c.lineTo(x + Math.cos(a) * r, h * 0.88 * v + Math.sin(a) * r);
      }
      c.stroke();
    }
    c.globalAlpha = 1;
    kelp(c, s, 0.075, 92, "#2f6a80", 7);
    clump(c, s, ["#2b5878", "#346d86"], 0.1, 5, 52);
    grass(c, s, ["#2b5878", "#4a8a9c"], 0.24, 20, 18, 20);
    grass(c, s, ["#2b5878", "#4a8a9c"], 0.46, 18, 14, 16);
    grass(c, s, ["#2b5878", "#4a8a9c"], 0.7, 20, 18, 22);
    kelp(c, s, 0.895, 78, "#2f6a80", 9);
    clump(c, s, ["#346d86", "#2b5878"], 0.92, 6, 58);
    // plumose anemones, pale and slow
    [
      [0.18, 19, "#c9a6c8"],
      [0.195, 13, "#d8d0e4"],
      [0.405, 14, "#d8d0e4"],
      [0.585, 17, "#d8d0e4"],
      [0.6, 24, "#c9a6c8"],
      [0.652, 12, "#d8d0e4"],
      [0.855, 21, "#d8d0e4"],
    ].forEach(([q, high, color], k) => {
      if (!inView(s, q, 20)) return;
      const x = w * q,
        y = ground(w, h, x) + 4 * u;
      plume(c, u, t, x, y, high, color, s.water.water[1], k);
    });
  },
  floor(c, s) {
    const { w, h, u, water } = s,
      rand = rng(37);
    [
      [0.05, 25],
      [0.16, 13],
      [0.135, 7],
      [0.39, 8],
      [0.62, 13],
      [0.645, 7],
      [0.84, 12],
      [0.95, 28],
      [0.89, 8],
    ].forEach(([q, size], k) => {
      const x = w * q,
        y = ground(w, h, x) + 5 * u,
        r = size * u;
      frosted(
        c,
        u,
        x,
        y,
        r,
        blend(water.bed, k % 2 ? water.silD : water.sil, 0.42),
        blend(water.bed, "#d4eef6", 0.62),
        k,
        rand,
      );
    });
    stones(c, s, 28, "#b9d6e4");
    // lumps of ice that sank with the stones frozen into them
    for (const [q, down, size, turn] of [
      [0.31, 12, 7, 0.2],
      [0.335, 17, 4.4, -0.3],
      [0.555, 15, 6, 0.1],
      [0.79, 14, 7.4, -0.15],
    ])
      stand(c, s, q, down, turn, () => iceLump(c, size, water.water[1]));
    starfish(c, s, 0.21, 14, 1.05, "#b0708c", 0.3);
    starfish(c, s, 0.69, 18, 1.15, "#8a7ac0", 1);
    scallop(c, s, 0.44, 16, 1, "#a9bcd0", -0.3);
    whelk(c, s, 0.08, 20, 1, "#a9bcd0", 0.1);
  },
};
const SCENES = { cove, marsh, lake, reef, deep, bay, city, sound };
// The sea beds in the fishing scene have the same things on them
export {
  anchor,
  barrel,
  bloom,
  bones,
  brain,
  chain,
  crabPot,
  fallen,
  fence,
  frosted,
  fumes,
  hung,
  iceLump,
  log,
  milfoil,
  petal,
  pine,
  plume,
  root,
  scallop,
  seaPen,
  seedling,
  stack,
  starfish,
  table,
  tubes,
  tubeWorm,
  urn,
  vent,
  whelk,
};

/* ----- putting them together ----- */
const once = (make) => {
  let made;
  return () => (made ??= make());
};
// Soft lights and smoke to stamp, which is cheaper than making gradients for every frame
const smoke = once(() => painting(48, 48, (c) => glow(c, 24, 24, 24, "#7484c0", 0.85)));
const aurora = once(() =>
  painting(1, 64, (c) => {
    c.fillStyle = fade(
      c,
      0,
      0,
      0,
      64,
      [0, "#a58be000"],
      [0.35, "#8f9ae0a0"],
      [0.72, "#7ff0cce0"],
      [1, "#7ff0cc00"],
    );
    c.fillRect(0, 0, 1, 64);
  }),
);
const moonbeam = once(() =>
  painting(32, 64, (c) => {
    c.fillStyle = fade(
      c,
      0,
      0,
      32,
      0,
      [0, "#e6f5ff00"],
      [0.4, "#e6f5ffff"],
      [0.6, "#e6f5ffff"],
      [1, "#e6f5ff00"],
    );
    c.fillRect(0, 0, 32, 64);
    c.globalCompositeOperation = "destination-in";
    c.fillStyle = fade(c, 0, 0, 0, 64, [0, "#fff"], [1, "#fff0"]);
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
      picture: painting(wide * scale, tall * scale, (c) => {
        c.scale(scale, scale);
        c.translate(-x, -y);
        draw(c);
      }),
    }),
    // Light has no edges to lose, so it is painted small and stretched
    small = scale / 3,
    light = (y, tall, make) =>
      layer(-margin, y, w + margin * 2, tall, (c) =>
        c.drawImage(make((w + margin * 2) * small, tall * small), -margin, y, w + margin * 2, tall),
      ),
    margin = snap(10 * u),
    top = snap(Math.max(0, h * 0.87 - 104 * u)),
    shore = snap(ground(w, h, 0) - 2 * u);
  own = {
    key,
    back: layer(0, 0, w, h, (c) => {
      c.fillStyle = fade(c, 0, 0, 0, h, ...water.water.map((color, i) => [[0, 0.55, 1][i], color]));
      c.fillRect(0, 0, w, h);
      glow(c, w * 0.32, 0, w * 0.68, water.sky[2], scene.dark ? 0.2 : 0.46);
      scene.back(c, s);
    }),
    // Moonlight, all falling the same way. A little wider than the tank, to have room to drift.
    beams: light(0, h * 0.86, (wide, tall) =>
      painting(wide, tall, (c) => {
        c.scale(small, small);
        const rand = rng(61);
        for (let k = 0; k < 11; k++) {
          c.save();
          c.globalAlpha = 0.45 + rand() * 0.55;
          c.transform(1, 0, (-0.17 * w) / h, 1, w * (0.01 + k * 0.098 + rand() * 0.03), 0);
          c.drawImage(moonbeam(), 0, 0, (10 + rand() ** 2 * 62) * u, h * (0.5 + rand() * 0.36));
          c.restore();
        }
      }),
    ),
    // The same light where it meets the sand, and under the surface
    ripples:
      scene.ripples &&
      light(shore, h - shore, (wide, tall) => ripplelight(wide, tall, 21 * u * small, "#d9f2ff")),
    surface:
      scene.ripples &&
      light(0, 20 * u, (wide, tall) =>
        ripplelight(wide, tall, 26 * u * small, "#e6f7ff", "bottom"),
      ),
    floor: layer(0, top, w, h - top, (c) => {
      const g = fade(
        c,
        0,
        h * 0.86,
        0,
        h,
        [0, blend(water.bed, water.sky[2], scene.dark ? 0.1 : 0.2)],
        [1, blend(water.bed, water.water[2], 0.35)],
      );
      if (scene.rooted) scene.floor(c, s);
      sand(c, s, g);
      if (scene.rooted) {
        stones(c, s, 24, "#c9b6dc");
        scene.onSand?.(c, s);
      } else scene.floor(c, s);
    }),
  };
  kept.set(c.canvas, own);
  return own;
}

// Paint a whole scene, ready for ornaments and fish. The canvas is already scaled. When only part of
// the width is on the screen, `seen` is how much. Things grow a little to fill the longer view.
// The canvas shows `view` of the width from `left`. Plants outside it are skipped.
export function paintScene(c, name, w, h, t, scale, seen = w, left = 0, view = w) {
  const scene = SCENES[name],
    s = {
      w,
      h,
      t,
      left,
      view,
      u: Math.min(h, Math.sqrt(w * seen) * 0.9) / 220,
      water: WATERS[HOMES.indexOf(name)],
    },
    { back, beams, ripples, surface, floor } = stills(c, name, s, scale),
    rand = rng(500 + HOMES.indexOf(name));
  const put = ({ picture, x, y, wide, tall }, drift = 0) =>
    c.drawImage(picture, x + Math.round(drift * scale) / scale, y, wide, tall);
  // Two copies that slide across each other, so the light shimmers
  const shimmer = (layer, strength, reach) => {
    for (const side of [-1, 1]) {
      c.globalAlpha = strength * (1 + side * 0.4 * Math.sin(t * 0.26));
      put(layer, side * Math.sin(t * 0.21 + side) * reach * s.u);
    }
    c.globalAlpha = 1;
  };
  put(back);
  if (surface) shimmer(surface, 0.14, 9);
  shimmer(beams, scene.dark ? 0.022 : 0.06, 7);
  scene.live(c, s);
  const speck = Math.min(1.4, s.u);
  for (let k = 0; k < ((scene.clear ? 20 : 38) * w) / seen; k++) {
    const size = rand() * 1.5 + 0.4,
      x = rand() * w + Math.sin(t * 0.45 + k) * 4,
      y = h - ((rand() * h + t * size * 4) % h);
    oval(c, x, y, size * speck, size * speck, "#def7ff40");
  }
  put(floor);
  if (ripples) shimmer(ripples, 0.24 * scene.ripples, 8);
}

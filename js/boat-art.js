import { TAU, lerp, mix } from "./util.js";

/* ---------- The boat's lanterns and trims ---------- */
// The colour each lantern throws on the air around it
const LAMP = {
  amber: "255,205,120",
  rose: "255,160,180",
  mint: "160,240,200",
  moonglass: "214,226,255",
  flower: "255,158,208",
  pane: "255,216,120",
  stars: "200,214,255",
  // for finishing each water's pages
  glass0: "255,176,96",
  glass1: "214,240,110",
  glass2: "130,214,255",
  glass3: "255,122,92",
  glass4: "130,140,255",
  glass5: "208,146,255",
  glass6: "104,226,212",
  glass7: "110,255,160",
};
const IRON = "#3a2a35",
  BRASS = "#c2924c",
  WHITE = "#fffbe8";

/* ----- brushes ----- */
// points as [x, y] for a straight side, or [cx, cy, x, y] for a curved one
function shape(c, start, ...to) {
  c.beginPath();
  c.moveTo(...start);
  for (const p of to) p.length > 2 ? c.quadraticCurveTo(...p) : c.lineTo(...p);
}
// the same outline on both sides of the middle, from the top down
function both(c, start, ...to) {
  shape(c, start, ...to);
  const from = [start, ...to].map((p) => p.slice(-2));
  for (let i = to.length - 1; i >= 0; i--) {
    const [x, y] = from[i],
      p = to[i];
    p.length > 2 ? c.quadraticCurveTo(-p[0], p[1], -x, y) : c.lineTo(-x, y);
  }
  c.closePath();
}
const fill = (c, color) => {
  c.fillStyle = color;
  c.fill();
};
const line = (c, color, width) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
};
const box = (c, x, y, w, h, r, color) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  fill(c, color);
};
const dot = (c, x, y, r, color) => {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  fill(c, color);
};
// a soft light with no edge
function halo(c, x, y, r, rgb, a) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function star(c, x, y, r, turn, points = 5, waist = 0.5) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = turn - TAU / 4 + (i * Math.PI) / points,
      k = i % 2 ? r * waist : r;
    c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  c.closePath();
}

/* ----- lanterns ----- */
// Each hangs from 0, 0, about 17 wide and 28 tall. b: how far the light is up, from 0 to 1
const glassy = (color, b) => mix("#39405c", color, 0.2 + 0.8 * b);
// glass lit from inside, brightest at y
function lit(c, b, y, pale, main, deep, r = 12) {
  const g = c.createRadialGradient(0, y, 1, 0, y, r);
  g.addColorStop(0, glassy(pale, b));
  g.addColorStop(0.5, glassy(main, b));
  g.addColorStop(1, glassy(deep, b));
  c.fillStyle = g;
  c.fill();
}
function flame(c, b, t, y, h) {
  const lean = Math.sin(t * 5.3) * 0.5,
    tall = h * (1 + Math.sin(t * 7) * 0.05);
  c.save();
  c.globalAlpha *= b;
  c.transform(1, 0, -lean / h, 1, (lean * y) / h, 0);
  both(
    c,
    [0, y - tall],
    [h * 0.42, y - tall * 0.35, h * 0.3, y - h * 0.08],
    [h * 0.12, y + h * 0.1, 0, y + h * 0.1],
  );
  fill(c, WHITE);
  c.restore();
}
const ring = (c, color = IRON) => {
  c.beginPath();
  c.arc(0, 2, 1.9, 0, TAU);
  line(c, color, 1.2);
};

const LANTERNS = {
  // a storm lantern
  amber(c, b, t) {
    ring(c);
    shape(c, [-7, 21], [-8.6, 4, 0, 4], [8.6, 4, 7, 21]);
    line(c, IRON, 1.1);
    both(c, [0, 8], [4, 8], [8.4, 14, 4.4, 22], [0, 22]);
    lit(c, b, 16, "#fff0c0", "#ffcd78", "#e89a48");
    flame(c, b, t, 19, 8);
    both(c, [0, 4], [3, 4, 3.4, 6.4], [6, 7, 6.4, 9], [0, 9]);
    fill(c, IRON);
    both(c, [0, 21], [6, 21], [8, 22, 8, 27], [0, 27]);
    fill(c, IRON);
    box(c, -6.4, 23, 12.8, 1.3, 0.6, "#6b5160");
  },
  // a frosted globe, ribbed like a bud
  rose(c, b) {
    ring(c, BRASS);
    c.beginPath();
    c.ellipse(0, 16, 8.4, 8.6, 0, 0, TAU);
    lit(c, b, 16, "#fff0f0", "#ffb4c2", "#e77d98", 10);
    for (const k of [3, 6]) {
      c.beginPath();
      c.ellipse(0, 16, k, 8.4, 0, 0, TAU);
      line(c, "rgba(196,84,118,.42)", 0.8);
    }
    both(c, [0, 4], [2.4, 4], [4.6, 8.6], [0, 8.6]);
    fill(c, BRASS);
    both(c, [0, 24], [3.4, 24], [2, 27], [0, 28.4]);
    fill(c, BRASS);
  },
  // tall and slim under a pointed roof
  mint(c, b, t) {
    ring(c);
    both(c, [0, 10], [4.6, 10], [6, 25], [0, 25]);
    lit(c, b, 18, "#effff4", "#a0f0c8", "#4fb793");
    flame(c, b, t, 22, 7);
    shape(c, [-2.2, 10], [-2.8, 25]);
    c.moveTo(2.2, 10);
    c.lineTo(2.8, 25);
    line(c, "rgba(38,74,72,.55)", 0.9);
    both(c, [0, 3.4], [2.4, 8, 7.4, 10.4], [0, 10.4]);
    fill(c, "#2f5a58");
    both(c, [0, 24.4], [6.8, 24.4], [7.4, 27], [0, 27]);
    fill(c, "#2f5a58");
  },
  // a small full moon, held in a silver crescent
  moonglass(c, b) {
    ring(c, "#aab4cf");
    c.beginPath();
    c.arc(0, 16, 8.4, 0, TAU);
    lit(c, b, 15, "#ffffff", "#e3eaff", "#a9b9e6", 11);
    for (const [x, y, r] of [
      [-2.6, 13, 2.1],
      [2.8, 18.4, 2.6],
      [-3.4, 19.4, 1.3],
      [2.4, 11.6, 1.1],
    ])
      dot(c, x, y, r, "rgba(140,158,208,.42)");
    c.beginPath();
    c.arc(0, 16, 9.2, -TAU * 0.2204, TAU * 0.2204, true);
    c.arc(3.4, 16, 9.2, TAU * 0.2796, -TAU * 0.2796);
    c.closePath();
    fill(c, "#8f9cc4");
    box(c, -1.8, 3.6, 3.6, 4.4, 1, "#8f9cc4");
  },
  // a hanging moonflower, open while the light is up
  flower(c, b, t) {
    const o = 0.35 + 0.65 * b,
      w = 9.4 * o,
      y = lerp(26, 21, b);
    ring(c, "#5f8a5a");
    if (b > 0.3) {
      c.beginPath();
      c.ellipse(0, y, w * 0.9, 3 * o, 0, 0, TAU);
      fill(c, "#ffe9f2");
      flame(c, b, t, y + 3.4, 6);
    }
    // the petals round the mouth, then the trumpet they open from
    const petal = (x, wide, long, color) => {
      shape(
        c,
        [x * 0.2 - 1.6, 6],
        [x * 0.55 - wide, y - 7, x - wide, y - 1],
        [x - wide * 0.4, y + long, x, y + long],
        [x + wide * 0.4, y + long, x + wide, y - 1],
        [x * 0.55 + wide, y - 7, x * 0.2 + 1.6, 6],
      );
      fill(c, glassy(color, 0.4 + 0.6 * b));
    };
    petal(-w * 0.74, 3 * o, 1.6, "#cf7fae");
    petal(w * 0.74, 3 * o, 1.6, "#cf7fae");
    petal(-w * 0.36, 3.2 * o, 1, "#e79cc4");
    petal(w * 0.36, 3.2 * o, 1, "#e79cc4");
    petal(0, 3.2 * o, 0.2, "#ffc4de");
    both(c, [0, 4], [2.6, 4, 4, 9], [1.6, 8, 0, 10.8]);
    fill(c, "#5f8a5a");
  },
  // one window off the ferry
  pane(c, b, t) {
    ring(c, BRASS);
    shape(c, [-6, 9], [0, 3.6], [6, 9]);
    line(c, BRASS, 1.2);
    box(c, -8.6, 8.4, 17.2, 17.2, 2.6, "#6d4a31");
    c.beginPath();
    c.roundRect(-6.6, 10.4, 13.2, 13.2, 1.4);
    lit(c, b, 17, "#fff6cf", "#ffd878", "#eda64a", 10);
    flame(c, b * 0.8, t, 20, 7);
    c.fillStyle = "#6d4a31";
    c.fillRect(-0.7, 10, 1.4, 14);
    c.fillRect(-7, 16.3, 14, 1.4);
    c.beginPath();
    c.roundRect(-7.9, 9.1, 15.8, 15.8, 2);
    line(c, BRASS, 0.8);
    box(c, -9, 25, 18, 2, 1, BRASS);
  },
  // tin, pricked all over
  stars(c, b, t) {
    ring(c, "#7f8bb0");
    both(c, [0, 3.4], [2, 5], [7.8, 11], [7.4, 26], [0, 26]);
    fill(c, "#27305a");
    both(c, [0, 3.4], [2, 5], [8.6, 11], [0, 11]);
    fill(c, "#4d5b94");
    shape(c, [-7, 12], [-6.7, 25]);
    line(c, "#5b6aa6", 1);
    box(c, -8.4, 25, 16.8, 2.2, 1, "#4d5b94");
    HOLES.forEach(([x, y, r], i) => {
      const k = b * (0.8 + 0.2 * Math.sin(t * 1.7 + i * 2.3));
      halo(c, x, y, r * 3.4, LAMP.stars, 0.5 * k);
      c.globalAlpha = k;
      if (r > 1) {
        star(c, x, y, r * 1.7, 0, 4, 0.36);
        fill(c, "#ffffff");
      } else dot(c, x, y, r, "#f4f7ff");
      c.globalAlpha = 1;
    });
  },
  // Harbour glass: a small house with somebody in
  glass0(c, b) {
    ring(c);
    box(c, 2.8, 4.6, 2.8, 6, 0.4, "#5a3a3a");
    c.beginPath();
    c.rect(-6.8, 12, 13.6, 13.6);
    lit(c, b, 19, "#fff0c8", "#ffb866", "#d9793e");
    c.fillStyle = "rgba(94,48,40,.8)";
    c.fillRect(-0.6, 13, 1.2, 12.6);
    c.fillRect(-6.8, 18.6, 13.6, 1.2);
    both(c, [0, 4], [9, 12.6], [7.6, 13.6], [0, 13.6]);
    fill(c, "#7b4440");
    dot(c, 0, 10, 1.5, glassy("#ffe2a0", b));
    box(c, -7.8, 25, 15.6, 2.2, 0.8, "#5a3a3a");
  },
  // Firefly glass: a jar of them
  glass1(c, b, t) {
    shape(c, [-5, 8], [-6, 2, 0, 2], [6, 2, 5, 8]);
    line(c, "#8d8a7a", 1);
    both(c, [0, 8], [4.6, 8], [5, 10, 7.6, 11], [8.4, 12, 8.2, 25], [8, 27.4, 5, 27.4], [0, 27.4]);
    lit(c, b, 20, "#d9ec8c", "#8fae5a", "#4f7550", 13);
    for (let i = 0; i < 5; i++) {
      const x = Math.sin(t * (0.5 + i * 0.07) + i * 2.4) * 4.8,
        y = 18.4 + Math.cos(t * (0.4 + i * 0.06) + i * 1.9) * 5.6,
        k = b * (0.6 + 0.4 * Math.sin(t * 1.9 + i * 1.7));
      halo(c, x, y, 4, "240,255,150", 0.8 * k);
      c.globalAlpha = k;
      dot(c, x, y, 1.15, "#fdffd8");
      c.globalAlpha = 1;
    }
    shape(c, [-5.8, 14], [-6.4, 19, -5.8, 24]);
    line(c, "rgba(244,255,226,.5)", 1);
    box(c, -5.6, 6.4, 11.2, 2.8, 0.8, "#8d8a7a");
  },
  // Lake glass: one still drop
  glass2(c, b) {
    ring(c, "#8fb4cc");
    both(c, [0, 4], [1.6, 10, 5.8, 14.6], [9.6, 19.4, 6.6, 24], [4, 27.6, 0, 27.6]);
    lit(c, b, 17, "#f2fcff", "#8fdcff", "#3f94d0", 13);
    c.save();
    c.clip();
    c.fillStyle = "rgba(38,110,176,.5)";
    c.fillRect(-10, 20, 20, 9);
    c.restore();
    shape(c, [-7.2, 20], [7.2, 20]);
    c.globalAlpha = 0.25 + 0.55 * b;
    line(c, "#f0fcff", 0.8);
    c.globalAlpha = 1;
    dot(c, 0, 16.2, 2.2, glassy("#ffffff", b));
    c.globalAlpha = 0.7 * b;
    box(c, -1.7, 21.6, 3.4, 0.9, 0.4, "#ffffff");
    box(c, -1.1, 23.6, 2.2, 0.8, 0.4, "#ffffff");
    c.globalAlpha = 1;
  },
  // Ember glass: coals in an iron basket
  glass3(c, b, t) {
    shape(c, [-7.6, 13], [0, 2], [7.6, 13]);
    line(c, IRON, 1.2);
    both(c, [0, 12], [7.6, 12], [7.4, 22, 3.6, 26], [0, 26]);
    lit(c, b, 17, "#ffb070", "#f0603c", "#7d2a30", 12);
    [
      [-4.2, 13, 3],
      [3.8, 13.2, 3.1],
      [-0.2, 11.6, 3.3],
      [-2.4, 17.6, 3],
      [2.8, 18.2, 2.8],
      [0, 22.4, 2.5],
    ].forEach(([x, y, r], i) => {
      dot(c, x, y, r, glassy("#8e2f30", b));
      dot(c, x, y - 0.3, r * 0.78, glassy("#f0603c", b));
      c.globalAlpha = b * (0.55 + 0.45 * Math.sin(t * 1.3 + i * 1.9));
      dot(c, x, y - 0.5, r * 0.55, "#ffd08a");
      c.globalAlpha = 1;
    });
    for (const x of [-4.4, 0, 4.4]) {
      shape(c, [x * 1.6, 13], [x * 1.5, 21, x * 0.7, 26]);
      line(c, IRON, 1.1);
    }
    box(c, -8.6, 12.4, 17.2, 1.8, 0.9, IRON);
    box(c, -4.4, 25.2, 8.8, 2.2, 1, IRON);
  },
  // Deep glass: a net float, darker the further down it goes
  glass4(c, b) {
    ring(c, "#b99d74");
    c.beginPath();
    c.arc(0, 16, 8.8, 0, TAU);
    const g = c.createLinearGradient(0, 7, 0, 25);
    g.addColorStop(0, glassy("#dbe3ff", b));
    g.addColorStop(0.45, glassy("#8492ff", b));
    g.addColorStop(1, glassy("#252a78", b));
    fill(c, g);
    c.save();
    c.clip();
    c.beginPath();
    for (let i = -2; i <= 2; i++)
      for (const s of [-1, 1]) {
        c.moveTo(i * 6 - s * 10, 6);
        c.quadraticCurveTo(i * 6.6, 16, i * 6 + s * 10, 26);
      }
    line(c, "#b99d74", 0.7);
    c.restore();
    c.beginPath();
    c.arc(0, 16, 8.8, 0, TAU);
    line(c, "#b99d74", 1);
    both(c, [0, 3.6], [1.6, 3.6], [3.2, 8], [0, 8.4]);
    fill(c, "#b99d74");
    shape(c, [0, 24.6], [0, 29]);
    line(c, "#b99d74", 1.6);
  },
  // Petal glass: a bud, about to open
  glass5(c, b) {
    ring(c, "#6b8a5c");
    both(c, [0, 6], [5, 7, 7.4, 13], [8.6, 20, 0, 28.6]);
    lit(c, b, 18, "#f6e6ff", "#d29cff", "#8a55c4", 13);
    for (const s of [-1, 1]) {
      shape(c, [s * 3, 7], [s * 11, 17, s * 0.6, 28.4], [s * 4.6, 18, s * 3, 7]);
      fill(c, glassy("#a56be0", 0.3 + 0.7 * b));
    }
    both(c, [0, 9], [5.4, 15, 0, 27]);
    fill(c, glassy("#e8c8ff", 0.3 + 0.7 * b));
    for (const s of [-1, 0, 1]) {
      shape(c, [s * 2 - 1.8, 5.6], [s * 5 - 1, 9, s * 6.4, 13], [s * 5 + 1.4, 8, s * 2 + 1.8, 5.6]);
      fill(c, "#6b8a5c");
    }
    box(c, -2.2, 3.8, 4.4, 3, 1.4, "#6b8a5c");
  },
  // City glass: a leaded window under a round arch
  glass6(c, b) {
    const arch = (k) =>
      both(c, [0, 5.6 + k], [6 - k * 0.8, 5.6 + k, 8 - k, 13], [8 - k, 27 - k], [0, 27 - k]);
    ring(c, "#5f9a90");
    arch(0);
    fill(c, "#3d6f6d");
    arch(1.5);
    lit(c, b, 17, "#e4fff8", "#68e2d4", "#2f9a9c", 13);
    c.save();
    c.clip();
    c.beginPath();
    for (let i = -1; i <= 3; i++)
      for (const s of [-1, 1]) {
        c.moveTo(-8, 7 + i * 6.4 + s * 5);
        c.lineTo(8, 7 + i * 6.4 - s * 5);
      }
    line(c, "rgba(28,74,78,.75)", 0.8);
    c.restore();
    box(c, -9, 25.6, 18, 2.2, 0.8, "#5f9a90");
  },
  // Aurora glass: curtains of light in a tall case
  glass7(c, b, t) {
    ring(c, "#9fb6c4");
    c.beginPath();
    c.roundRect(-6.4, 7.6, 12.8, 18, 1.6);
    const g = c.createLinearGradient(0, 7, 0, 26);
    g.addColorStop(0, glassy("#4b3f8e", b));
    g.addColorStop(1, glassy("#1f5a6c", b));
    fill(c, g);
    c.save();
    c.clip();
    // soft bands, one above another, each wider strokes under a narrow bright one
    [
      [11.6, "#a57bff"],
      [15.4, "#ff9fce"],
      [20, "#6effa0"],
    ].forEach(([y, color], i) => {
      const bend = Math.sin(t * 0.5 + i * 1.1) * 2.4;
      for (const [wide, a] of [
        [6, 0.28],
        [3.6, 0.45],
        [1.5, 0.9],
      ]) {
        c.beginPath();
        c.moveTo(-8, y + 1.6 - bend * 0.5);
        c.bezierCurveTo(-3, y - 4 - bend, 3, y + 4 + bend, 8, y - 1.6 + bend * 0.5);
        c.globalAlpha = a * (0.25 + 0.75 * b);
        line(c, glassy(color, b), wide);
      }
    });
    c.globalAlpha = 1;
    c.restore();
    both(c, [0, 4], [3, 4, 8, 8.4], [0, 8.4]);
    fill(c, "#7d96a8");
    box(c, -7.8, 25, 15.6, 2.2, 0.8, "#7d96a8");
  },
};
// where the tin is pricked: x, y, size
const HOLES = [
  [-4.8, 14, 0.75],
  [-1.6, 13.4, 1.15],
  [2, 15, 0.75],
  [5, 13.6, 0.7],
  [4.2, 18, 1.2],
  [0.2, 18.6, 0.75],
  [-4, 18.4, 0.75],
  [-5.4, 22.4, 0.65],
  [-1.8, 22, 1.05],
  [2.4, 22.8, 0.75],
  [5.4, 22, 0.6],
  [-2, 8.4, 0.6],
  [2.2, 8.8, 0.6],
];
// The stars those holes throw on the night around it: angle, distance, size
const CAST = [
  [0.2, 30, 1.9],
  [0.95, 58, 1.2],
  [1.5, 27, 1.1],
  [2.3, 34, 1.5],
  [2.85, 64, 1.9],
  [3.35, 25, 1.2],
  [3.8, 46, 2.1],
  [4.25, 72, 1.3],
  [4.6, 29, 1.7],
  [5.05, 54, 1.4],
  [5.5, 35, 1.2],
  [5.85, 68, 1.9],
];
// where the lantern hangs on the pole, and the middle of its light
const HOOK = [-41, -65],
  LIGHT = [-41, -48];

const drawLantern = (c, id, t, dark = 0) => (LANTERNS[id] || LANTERNS.amber)(c, 1 - dark, t);

// The light behind everything on the boat. dark: how far the lantern is dimmed or covered
function lanternGlow(c, id, t, dark) {
  const [x, y] = LIGHT,
    // Aurora glass is green, and not only green
    rgb =
      id === "glass7"
        ? [110, 255, 160]
            .map((v, i) =>
              Math.round(lerp(v, [164, 170, 255][i], 0.14 + 0.14 * Math.sin(t * 0.35))),
            )
            .join()
        : LAMP[id] || LAMP.amber,
    // tin lets less of it out
    k = (id === "stars" ? 0.72 : 1) * (1 - dark),
    f = (id === "glass2" ? 0.93 : 0.92 + Math.sin(t * 7) * 0.03 + Math.sin(t * 3.1) * 0.04) * k,
    g = c.createRadialGradient(x, y, 3, x, y, 120);
  g.addColorStop(0, `rgba(${rgb},${0.5 * f})`);
  g.addColorStop(0.35, `rgba(${rgb},${0.16 * k})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(-170, -170, 250, 250);
  if (id !== "stars" || k < 0.02) return;
  CAST.forEach(([a, far, r], i) => {
    const turn = a + t * 0.04;
    c.globalAlpha = k * (1 - far / 95) * (0.85 + 0.35 * Math.sin(t * 1.1 + i * 2));
    star(c, x + Math.cos(turn) * far, y + Math.sin(turn) * far, r * 1.5, 0.2, 4, 0.36);
    fill(c, "#eef2ff");
  });
  c.globalAlpha = 1;
}
function lanternPole(c, id, t, dark, level) {
  c.lineCap = "round";
  shape(c, [-52, -8], [-52, -60], [-52, -68, -45, -68], [-41, -68, HOOK[0], HOOK[1]]);
  line(c, IRON, 2.5);
  c.save();
  c.translate(...HOOK);
  // it hangs straight while the boat leans
  c.rotate(Math.sin(t * 1.1 - 0.8) * 0.03 - level);
  drawLantern(c, id, t, dark);
  c.restore();
}

// One lantern on a scrap of night, for its row in Gear
function paintLantern(canvas, id) {
  const w = 36,
    h = 42,
    c = canvas.getContext("2d"),
    k = Math.min(3, devicePixelRatio || 1);
  canvas.width = w * k;
  canvas.height = h * k;
  c.scale(k, k);
  c.fillStyle = "#26305e";
  c.fillRect(0, 0, w, h);
  halo(c, w / 2, 23, 28, LAMP[id], 0.55);
  c.lineCap = "round";
  c.translate(w / 2, 5);
  c.scale(1.12, 1.12);
  drawLantern(c, id, 1);
}

/* ----- trims ----- */
// a point on the rail, from the stern at 0 to the bow at 1
const rail = (u) => {
  const v = 1 - u;
  return [-66 * v * v + 70 * u * u, -13 * v * v - 12 * u * v - 17 * u * u];
};
// A cord pinned along the rail in loops. Returns the point at each half loop
function loops(c, n, drop) {
  const at = [];
  c.beginPath();
  for (let i = 0; i <= n; i++) {
    const [x, y] = rail(lerp(0.03, 0.97, i / n));
    if (!i) c.moveTo(x, y + 1);
    else {
      const [px, py] = at[at.length - 1],
        mx = (px + x) / 2,
        my = (py + y + 1) / 2 + drop;
      c.quadraticCurveTo(mx, my + drop, x, y + 1);
      at.push([mx, my]);
    }
    at.push([x, y + 1]);
  }
  return at;
}
function lemonTree(c, t) {
  const sway = Math.sin(t * 0.9) * 0.5;
  shape(c, [-19.5, -18], [-20, -27, -19 + sway, -35]);
  line(c, "#5a3d33", 2.6);
  shape(c, [-19.4, -29], [-22, -32, -24 + sway, -35]);
  line(c, "#5a3d33", 1.6);
  const leaves = [
    [-26, -37, 6.4],
    [-12.4, -37, 6.6],
    [-19, -34.6, 6.6],
    [-23.4, -43.6, 6.8],
    [-14.6, -44, 6.6],
    [-19, -48.6, 6],
  ];
  for (const [x, y, r] of leaves) dot(c, x + sway, y + 0.8, r, "#356a4c");
  for (const [x, y, r] of leaves) dot(c, x - 1 + sway, y - 0.8, r * 0.8, "#4f8f5c");
  // the side towards the lantern
  c.beginPath();
  for (const [x, y, a] of [
    [-29, -39, -0.5],
    [-25.6, -36, 0.3],
    [-26.4, -46, -0.7],
    [-22, -43, 0.2],
    [-20.6, -51, -0.4],
    [-16, -46.4, 0.4],
    [-20.4, -36.6, -0.2],
    [-13, -39.4, 0.5],
  ]) {
    const px = x + sway;
    c.moveTo(px + Math.cos(a) * 2.3, y + Math.sin(a) * 2.3);
    c.ellipse(px, y, 2.3, 1.05, a, 0, TAU);
  }
  fill(c, "#86bd74");
  for (const [x, y] of [
    [-24, -40],
    [-16.4, -48],
    [-15.4, -38.4],
    [-28.6, -34.6],
    [-20.6, -32.8],
  ]) {
    c.beginPath();
    c.ellipse(x + sway, y, 1.9, 2.5, 0.25, 0, TAU);
    fill(c, "#f2c93f");
    dot(c, x - 0.6 + sway, y - 0.8, 0.8, "#fff0a0");
  }
  shape(c, [-26, -19], [-13, -19], [-14.6, -8], [-24.4, -8]);
  fill(c, "#b5654a");
  shape(c, [-26, -19], [-22.6, -19], [-22, -8], [-24.4, -8]);
  fill(c, "#d08362");
  box(c, -27.2, -21.4, 15.4, 3.6, 1, "#c4735a");
}
function flag(c, t) {
  shape(c, [-52, -62], [-52, -98]);
  line(c, IRON, 2.2);
  dot(c, -52, -99, 1.8, BRASS);
  const f1 = Math.sin(t * 2.2) * 3,
    f2 = Math.sin(t * 2.2 + 1) * 3,
    // how far the cloth is lifted, k of the way out from the pole
    lift = (k) => 2 * k * (1 - k) * f1 + k * k * f2,
    cloth = (a, b, inset = 0) => {
      const x0 = -52 - inset,
        x1 = -87 + inset;
      shape(c, [x0, a + inset], [-69, a - 1 + inset + f1, x1, a + 2 + inset + f2]);
      c.lineTo(x1, b + 1 - inset + f2);
      c.quadraticCurveTo(-69, b - 2 - inset + f1, x0, b - inset);
      c.closePath();
    };
  cloth(-97, -72);
  fill(c, "#31437c");
  // the sea it is sewn over
  cloth(-84.6, -72);
  fill(c, "#25346a");
  // a fold that runs along it
  const g = c.createLinearGradient(-52, 0, -87, 0),
    fold = 0.5 + 0.22 * Math.sin(t * 2.2);
  g.addColorStop(0, "rgba(12,18,48,.35)");
  g.addColorStop(fold - 0.2, "rgba(150,170,230,0)");
  g.addColorStop(fold, "rgba(150,170,230,.28)");
  g.addColorStop(fold + 0.2, "rgba(12,18,48,.22)");
  g.addColorStop(1, "rgba(12,18,48,0)");
  cloth(-97, -72);
  fill(c, g);
  c.setLineDash([1.8, 1.6]);
  cloth(-97, -72, 1.7);
  line(c, "rgba(246,227,168,.55)", 0.6);
  c.setLineDash([]);
  shape(c, [-52, -84.6], [-69, -85.6 + f1, -87, -82.6 + f2]);
  line(c, "#cfd9f4", 0.9);
  // one moon up, one moon down
  const y = lift(0.5);
  dot(c, -69.4, -90.4 + y, 3.7, "#f8e7b0");
  dot(c, -70.4, -91.2 + y, 0.8, "#dcc486");
  dot(c, -68, -89.2 + y, 0.6, "#dcc486");
  dot(c, -69.4, -78.6 + y, 3.7, "#b9c0c4");
  c.fillStyle = "#25346a";
  c.fillRect(-74, -79.4 + y, 9.2, 0.7);
  c.fillRect(-74, -77.2 + y, 9.2, 0.7);
}
const BULBS = [
  ["#ffd98a", "255,205,120"],
  ["#ffa9b8", "255,140,165"],
  ["#a4f2d4", "130,240,200"],
];
function stringLights(c, t) {
  loops(c, 5, 4.4);
  line(c, "#232544", 1.1);
  for (let i = 0; i < 10; i++) {
    // two bulbs to a loop
    const n = i >> 1,
      k = i % 2 ? 0.74 : 0.26,
      a = rail(lerp(0.03, 0.97, n / 5)),
      b = rail(lerp(0.03, 0.97, (n + 1) / 5)),
      x = lerp(a[0], b[0], k),
      y = lerp(a[1], b[1], k) + 1 + 4 * k * (1 - k) * 4.4,
      [color, rgb] = BULBS[i % 3],
      on = 0.8 + 0.2 * Math.sin(t * 1.4 + i * 1.7);
    halo(c, x, y + 3.6, 9, rgb, 0.55 * on);
    box(c, x - 1.1, y - 0.4, 2.2, 1.8, 0.4, "#232544");
    c.beginPath();
    c.ellipse(x, y + 3.6, 2.1, 2.7, 0, 0, TAU);
    fill(c, mix("#5b5a70", color, on));
    dot(c, x - 0.4, y + 3.8, 0.9, WHITE);
  }
}
// little stars, sewn onto a length of rope
function starRope(c, t) {
  const at = loops(c, 5, 3.2);
  line(c, "#4a4468", 2.6);
  line(c, "#e2cf9c", 1.6);
  c.setLineDash([0.8, 1.6]);
  line(c, "#9c8458", 1.6);
  c.setLineDash([]);
  at.forEach(([x, y], i) => {
    // the ones at the pins are big and gold, with a small silver one in each loop
    const big = i % 2 === 0,
      r = big ? 4.7 : 2.7,
      on = 0.75 + 0.25 * Math.sin(t * 1.5 + i * 2.1),
      turn = Math.sin(t * 0.8 + i * 1.3) * 0.16,
      cy = y + (big ? 2.6 : 2);
    halo(c, x, cy, r * 2.1, big ? "255,226,140" : "205,218,255", 0.45 * on);
    star(c, x, cy + 0.5, r + 0.7, turn);
    fill(c, "rgba(48,36,66,.5)");
    star(c, x, cy, r, turn);
    c.lineJoin = "round";
    fill(c, big ? "#ffdf86" : "#d3defc");
    c.globalAlpha = on;
    star(c, x, cy, r * 0.55, turn);
    fill(c, WHITE);
    c.globalAlpha = 1;
  });
}

export {
  LAMP,
  drawLantern,
  paintLantern,
  lanternGlow,
  lanternPole,
  lemonTree,
  flag,
  stringLights,
  starRope,
};

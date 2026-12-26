import { BY } from "./data.js";
import { S } from "./state.js";
import { TAU, rng } from "./util.js";
import { drawFish, fitFish } from "./fish.js";

/* ---------- The drawings at the top of the letters ---------- */
// Pen and ink with a little watercolour, about 300 wide and 128 tall round 0, 0. Bea's hand
// shakes. Ansel's does not.
const INK = "#3b4a78",
  SEA = "#8fb4d6",
  NIGHT = "#7f8fc4",
  GOLD = "#f3cd6c",
  PALE = "#f8ebb8",
  WOOD = "#b98a63",
  RED = "#d4705c",
  STONE = "#b9c1cf",
  CREAM = "#f6ecd2",
  GREEN = "#7fb79a";
const ANSEL = ["hung", "seal", "label", "windows", "steps", "clock", "lampoff"];

// The pens and brushes. A path is a list of points, [x, y] straight on or [cx, cy, x, y] round a
// curve.
function kit(c, shake) {
  const r = rng(41),
    off = () => (r() - 0.5) * 2 * shake,
    trace = (pts, steady) => {
      c.beginPath();
      let x = 0,
        y = 0;
      pts.forEach((p, i) => {
        const [a, b] = p.slice(-2);
        if (!i) c.moveTo(a, b);
        else if (p.length > 2) c.quadraticCurveTo(...p);
        else if (steady) c.lineTo(a, b);
        else c.quadraticCurveTo((x + a) / 2 + off(), (y + b) / 2 + off(), a, b);
        x = a;
        y = b;
      });
    },
    ink = (pts, w = 1.7, color = INK) => {
      trace(pts);
      c.strokeStyle = color;
      c.lineWidth = w;
      c.stroke();
    },
    // colour never quite keeps inside the lines
    tint = (color, pts, a = 0.6) => {
      c.save();
      c.translate(1.4, 1.2);
      trace(pts, true);
      c.globalAlpha *= a;
      c.fillStyle = color;
      c.fill();
      c.restore();
    },
    shape = (color, pts, w, a) => {
      if (color) tint(color, pts, a);
      ink([...pts, pts[0].slice(-2)], w);
    },
    ring = (x, y, rx, ry = rx, color, w = 1.7, a = 0.6) => {
      const turn = off() * 0.2;
      if (color) {
        c.save();
        c.globalAlpha *= a;
        c.fillStyle = color;
        c.beginPath();
        c.ellipse(x + 1.2, y + 1, rx, ry, 0, 0, TAU);
        c.fill();
        c.restore();
      }
      if (!w) return;
      c.strokeStyle = INK;
      c.lineWidth = w;
      c.beginPath();
      // the ends of the line pass each other
      c.ellipse(x, y, rx, ry, turn, 0.2, TAU + 0.2 + shake * 0.12);
      c.stroke();
    },
    dot = (x, y, q, color = INK) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, q, 0, TAU);
      c.fill();
    },
    // a pool of colour with no edge
    pool = (x, y, rx, ry, color, a = 0.5) => {
      c.save();
      c.translate(x, y);
      c.scale(rx, ry);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, color);
      g.addColorStop(0.45, color + "88");
      g.addColorStop(1, color + "00");
      c.globalAlpha *= a;
      c.fillStyle = g;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    },
    wave = (y, x0, x1, w = 1.6, high = 2.2) => {
      c.beginPath();
      for (let x = x0; x <= x1; x += 4) c.lineTo(x, y + Math.sin(x * 0.16) * high);
      c.strokeStyle = INK;
      c.lineWidth = w;
      c.stroke();
    },
    // the sea under a line of waves, fading out at both ends and below
    sea = (y, x0 = -138, x1 = 138, deep = 34, color = SEA) => {
      c.save();
      c.beginPath();
      for (let x = x0; x <= x1; x += 4) c.lineTo(x, y + Math.sin(x * 0.16) * 2.2);
      c.lineTo(x1, y + deep);
      c.lineTo(x0, y + deep);
      c.clip();
      pool((x0 + x1) / 2, y + 2, (x1 - x0) * 0.54, deep, color, 0.75);
      c.restore();
      wave(y, x0, x1);
      for (const [a, b, d] of [
        [0.12, 0.26, 8],
        [0.58, 0.76, 10],
        [0.34, 0.45, 15],
      ])
        wave(y + d, x0 + (x1 - x0) * a, x0 + (x1 - x0) * b, 1, 1.3);
    },
    hatch = (x, y, w, h, n = 6, a = 0.5) => {
      c.save();
      c.globalAlpha *= a;
      for (let i = 0; i < n; i++) {
        const u = x + ((i + 0.5) / n) * w;
        ink(
          [
            [u + h * 0.18, y],
            [u - h * 0.18, y + h],
          ],
          0.9,
        );
      }
      c.restore();
    },
    text = (s, x, y, size, font = '"Patrick Hand"', align = "center") => {
      c.fillStyle = INK;
      c.font = `${size}px ${font}, cursive`;
      c.textAlign = align;
      c.fillText(s, x, y);
    },
    // writing too small to read
    words = (x, y, long, a = 0.75) => {
      c.save();
      c.globalAlpha *= a;
      c.beginPath();
      for (let u = 0; u < long; u += 1.6)
        c.lineTo(x + u, y + Math.sin(u * 1.9) * 1.5 * (0.5 + 0.5 * Math.sin(u * 0.55 + y)));
      c.strokeStyle = INK;
      c.lineWidth = 1;
      c.stroke();
      c.restore();
    },
    falling = (list, long = 15) => {
      for (const [x, y] of list) {
        ink(
          [
            [x + long, y - long * 0.55],
            [x, y],
          ],
          1.3,
        );
        star(x - 1, y + 0.5, 3.4);
      }
    },
    star = (x, y, q, color = GOLD) => {
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * TAU) / 10 - TAU / 4,
          k = i % 2 ? q * 0.45 : q;
        c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
      }
      c.closePath();
      c.fillStyle = color;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 0.9;
      c.stroke();
    },
    moon = (x, y, q) => {
      pool(x, y, q * 2.1, q * 2.1, GOLD, 0.45);
      ring(x, y, q, q, PALE, 1.7, 1);
      ring(x - q * 0.3, y - q * 0.2, q * 0.2, q * 0.17, null, 0.9);
      ring(x + q * 0.28, y + q * 0.3, q * 0.26, q * 0.22, null, 0.9);
    },
    // the little fish with the crooked tail that Ansel puts on everything
    fishlet = (x, y, s, color) => {
      const p = (u, v) => [x + u * s, y + v * s],
        body = [p(13, 0), [...p(3, -9), ...p(-9, 0)], [...p(3, 9), ...p(13, 0)]];
      if (color) tint(color, body, 0.7);
      ink(body, 1.4);
      ink([p(-9, 0), p(-18, -8), p(-15, 0.5), p(-21, 5), p(-9, 0)], 1.4);
      dot(...p(7, -1.4), 1.1 * Math.max(1, s * 0.8));
    },
    // the second moon, from the side
    second = (x, y, q, a = 1) => {
      pool(x, y, q * 1.9, q * 1.7, PALE, 0.9 * a);
      tint("#9fb0de", [
        [x - q * 0.9, y],
        [x - q * 1.45, y - q * 0.42],
        [x - q * 1.3, y],
        [x - q * 1.45, y + q * 0.42],
      ]);
      ink([
        [x - q * 0.96, y - 2],
        [x - q * 1.45, y - q * 0.42],
        [x - q * 1.28, y],
        [x - q * 1.45, y + q * 0.42],
        [x - q * 0.96, y + 2],
      ]);
      ring(x, y, q, q * 0.98, PALE, 1.7, 1);
      ring(x - q * 0.4, y - q * 0.35, q * 0.17, q * 0.14, null, 0.9);
      ring(x - q * 0.35, y + q * 0.4, q * 0.23, q * 0.19, null, 0.9);
      dot(x + q * 0.42, y - q * 0.18, Math.max(1.7, q * 0.13));
      ink(
        [
          [x + q * 0.55, y + q * 0.28],
          [x + q * 0.72, y + q * 0.36, x + q * 0.86, y + q * 0.2],
        ],
        1.3,
      );
    };
  return {
    c,
    r,
    ink,
    tint,
    shape,
    ring,
    dot,
    pool,
    wave,
    sea,
    hatch,
    text,
    words,
    falling,
    star,
    moon,
    fishlet,
    second,
  };
}

/* ----- people and boats ----- */
// Sitting, with the seat at x, y. lean: how far over the side. who: a for Ansel, b for Bea, y for
// you, k for a child
function person(d, x, y, who, lean = 0) {
  const { c, tint, ink, ring, dot } = d,
    coat = { a: "#8d6a9c", b: "#5f9a92", y: "#5a70ac", k: RED }[who],
    small = who === "k" ? 0.78 : 1,
    body = [
      [-9, 0],
      [-9, -20, -1, -21],
      [8, -20, 9, 0],
    ];
  c.save();
  c.translate(x, y);
  c.rotate(lean);
  c.scale(small, small);
  tint(coat, body, 0.75);
  ink(body, 1.6);
  ring(0, -28, 6.4, 6.6, "#f0c9ab", 1.6, 0.9);
  if (who === "a") {
    // white hair, and a cap
    tint(
      "#6d7694",
      [
        [-7, -31],
        [0, -40, 7, -31],
      ],
      0.9,
    );
    ink(
      [
        [-7.5, -31],
        [0, -41, 7.5, -31],
        [11, -30.5],
      ],
      1.5,
    );
  } else if (who === "b") {
    tint(
      "#8a6a52",
      [
        [-7, -28],
        [-7, -37, 0, -36],
        [7, -36, 6.6, -30],
        [0, -33, -7, -28],
      ],
      0.9,
    );
    ink(
      [
        [-6.6, -27],
        [-7, -37, 0, -36],
        [7, -36, 6.6, -29],
      ],
      1.4,
    );
    ring(-4, -38, 3.4, 3, "#8a6a52", 1.4, 0.9);
  } else if (who === "y") {
    tint(
      GOLD,
      [
        [-12, -31],
        [12, -31],
        [6, -32],
        [0, -42, -6, -32],
      ],
      0.9,
    );
    ink(
      [
        [-12, -31],
        [0, -29, 12, -31],
      ],
      1.5,
    );
    ink(
      [
        [-6, -32],
        [0, -43, 6, -32],
      ],
      1.5,
    );
  } else {
    ink(
      [
        [-5, -34],
        [-2, -38, 0, -34],
        [3, -38, 5, -33],
      ],
      1.4,
    );
  }
  dot(3.6, -28.5, 0.9);
  c.restore();
}
// people: [seat, who, lean] each. lamp: how bright its lantern is, from 0 to 1
function rowboat(d, x, y, s, people, lamp = 1) {
  const { c, shape, ink, tint, pool } = d;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  if (lamp) pool(-38, -31, 34, 32, GOLD, 0.8 * lamp);
  ink(
    [
      [-45, -5],
      [-45, -44],
      [-44, -49, -38, -47],
    ],
    1.9,
  );
  shape(
    lamp ? GOLD : STONE,
    [
      [-42, -40],
      [-34, -40],
      [-33, -26],
      [-43, -26],
    ],
    1.4,
    0.9,
  );
  ink(
    [
      [-44, -40],
      [-38, -47],
      [-32, -40],
    ],
    1.4,
  );
  // the people, down as far as the rail
  c.save();
  c.beginPath();
  c.moveTo(-90, -90);
  c.lineTo(-54, -8);
  c.quadraticCurveTo(0, -1, 56, -11);
  c.lineTo(90, -90);
  c.clip();
  for (const [u, who, lean] of people) person(d, u, -4, who, lean);
  c.restore();
  const hull = [
    [-54, -8],
    [0, -1, 56, -11],
    [48, 12, 36, 14],
    [-36, 14],
    [-50, 10, -54, -8],
  ];
  tint(WOOD, hull, 0.7);
  ink(hull, 1.8);
  ink(
    [
      [-50, 1],
      [0, 8, 51, -1],
    ],
    1,
  );
  c.restore();
}

/* ----- the drawings ----- */
const SKETCHES = {
  // her seat on the right, his on the left with the water coming in
  boat(d) {
    const { ink, tint, sea, moon, shape, dot } = d;
    moon(98, -38, 13);
    rowboat(d, -6, 12, 1.12, [[18, "b"]]);
    sea(27);
    for (const [x, y] of [
      [-73, 0],
      [-80, 9],
      [-70, 11],
    ]) {
      tint(
        SEA,
        [
          [x, y - 5],
          [x + 4, y + 2, x, y + 3],
          [x - 4, y + 2, x, y - 5],
        ],
        1,
      );
      ink(
        [
          [x, y - 5],
          [x + 4, y + 2, x, y + 3],
          [x - 4, y + 2, x, y - 5],
        ],
        1.1,
      );
    }
    // a letter in a bottle, on its way
    d.c.save();
    d.c.translate(102, 24);
    d.c.rotate(-0.5);
    shape(
      "#a9d3c0",
      [
        [-15, -6],
        [8, -6],
        [12, -3],
        [19, -3],
        [19, 3],
        [12, 3],
        [8, 6],
        [-15, 6],
      ],
      1.5,
      0.8,
    );
    shape(
      CREAM,
      [
        [-10, -3],
        [4, -3],
        [4, 3],
        [-10, 3],
      ],
      1.1,
      1,
    );
    dot(21, 0, 2.6, WOOD);
    d.c.restore();
    d.wave(31, 84, 122, 1.4);
  },
  // the moon, the boy, and what was under the boat
  reflection(d) {
    d.moon(86, -40, 14);
    rowboat(d, -4, -8, 0.82, [[26, "k", 0.42]]);
    d.sea(3, -138, 138, 62, NIGHT);
    d.second(22, 37, 18);
    d.ink(
      [
        [48, 20],
        [56, 17],
      ],
      1.1,
    );
    d.ink(
      [
        [-14, 21],
        [-22, 18],
      ],
      1.1,
    );
  },
  ticket(d) {
    const { c, shape, ink, text, ring, fishlet, words } = d;
    c.rotate(-0.06);
    shape(
      CREAM,
      [
        [-92, -42],
        [92, -42],
        [92, -8],
        [84, 0, 92, 8],
        [92, 42],
        [-92, 42],
        [-92, 8],
        [-84, 0, -92, -8],
      ],
      1.8,
      1,
    );
    c.setLineDash([3.5, 4]);
    ink(
      [
        [52, -40],
        [52, 40],
      ],
      1.3,
    );
    c.setLineDash([]);
    text("The Night Museum", -19, -19, 14.5, '"Averia Serif Libre"');
    ink(
      [
        [-78, -11],
        [38, -11],
      ],
      0.9,
    );
    text("Admit one", -46, 8, 14);
    words(-76, 20, 46);
    words(-76, 29, 36);
    fishlet(20, 20, 1.15, SEA);
    c.save();
    c.translate(72, 0);
    c.rotate(-TAU / 4);
    text("No. 41", 0, 5, 14);
    c.restore();
  },
  // the fourth letter to the keeper, and the lamp it was lit from
  lamp(d) {
    const { shape, ink, tint, pool, words, ring, c } = d;
    pool(-58, -4, 66, 58, GOLD, 0.7);
    shape(
      PALE,
      [
        [-71, -24],
        [-45, -24],
        [-41, 24],
        [-75, 24],
      ],
      1.8,
      1,
    );
    shape(
      WOOD,
      [
        [-78, 24],
        [-38, 24],
        [-36, 33],
        [-80, 33],
      ],
      1.8,
    );
    shape(
      WOOD,
      [
        [-76, -24],
        [-58, -40],
        [-40, -24],
      ],
      1.8,
    );
    ink(
      [
        [-66, -34],
        [-58, -58, -50, -34],
      ],
      1.6,
    );
    tint(
      GOLD,
      [
        [-58, -12],
        [-48, 6, -58, 16],
        [-68, 6, -58, -12],
      ],
      1,
    );
    ink(
      [
        [-58, -12],
        [-48, 6, -58, 16],
        [-68, 6, -58, -12],
      ],
      1.5,
    );
    // a dish of ashes with the last of them alight
    c.save();
    c.translate(46, 10);
    c.rotate(0.16);
    shape(
      CREAM,
      [
        [-26, -28],
        [14, -32],
        [20, -14, 12, -6],
        [18, 2, 8, 12],
        [-24, 12],
      ],
      1.7,
      1,
    );
    words(-20, -20, 28);
    words(-20, -12, 26);
    words(-20, -4, 22);
    c.restore();
    for (const [x, y, s] of [
      [66, -12, 1],
      [62, 6, 1.25],
      [56, -26, 0.7],
    ]) {
      const f = [
        [x, y + 9 * s],
        [x - 9 * s, y, x - 1 * s, y - 14 * s],
        [x + 2 * s, y - 6 * s, x + 5 * s, y - 7 * s],
        [x + 9 * s, y + 3 * s, x, y + 9 * s],
      ];
      tint("#ee9a52", f, 0.95);
      ink(f, 1.4);
    }
    shape(
      STONE,
      [
        [4, 26],
        [96, 26],
        [84, 38, 66, 38],
        [34, 38],
        [16, 38, 4, 26],
      ],
      1.8,
    );
    for (const [x, y] of [
      [92, -8],
      [104, 4],
      [86, -34],
    ])
      ink(
        [
          [x, y],
          [x + 4, y - 3],
          [x + 7, y + 1],
          [x + 2, y + 3],
          [x, y],
        ],
        1.2,
      );
    ink(
      [
        [74, -34],
        [66, -44, 76, -50],
        [84, -56, 76, -62],
      ],
      1.1,
    );
  },
  // his drawing from when he was nine
  bag(d) {
    const { c, shape, ink, tint, wave, text, ring, dot, falling } = d;
    shape(
      "#eadfc6",
      [
        [-58, -46],
        [-44, -52, -28, -47],
        [0, -53, 30, -48],
        [46, -52, 60, -46],
        [54, 0, 62, 54],
        [0, 60, -62, 54],
        [-54, 0, -58, -46],
      ],
      1.9,
      1,
    );
    ink(
      [
        [-56, -39],
        [0, -43, 57, -39],
      ],
      1,
    );
    for (let i = 0; i < 11; i++)
      ink(
        [
          [-50 + i * 10, -44],
          [-47 + i * 10, -39],
        ],
        1.1,
      );
    c.save();
    c.globalAlpha = 0.28;
    text("FLOUR", 0, 51, 15, '"Averia Serif Libre"');
    c.restore();
    falling(
      [
        [-38, -21],
        [-12, -26],
        [16, -20],
        [38, -26],
      ],
      11,
    );
    // a boat of three lines and a boy of five
    ink(
      [
        [-22, -4],
        [22, -4],
        [14, 6],
        [-14, 6],
        [-22, -4],
      ],
      1.6,
    );
    ring(4, -17, 3.6, 3.6, null, 1.4);
    ink(
      [
        [4, -13],
        [4, -4],
      ],
      1.4,
    );
    ink(
      [
        [-2, -10],
        [4, -11],
        [11, -7],
      ],
      1.3,
    );
    wave(9, -48, 48, 1.4);
    tint(
      PALE,
      [
        [-15, 27],
        [-15, 12, 0, 12],
        [15, 12, 15, 27],
        [15, 42, 0, 42],
        [-15, 42, -15, 27],
      ],
      1,
    );
    ring(0, 27, 15, 14.5, null, 1.8);
    ink(
      [
        [-14, 24],
        [-25, 17],
        [-22, 27],
        [-26, 36],
        [-14, 31],
      ],
      1.5,
    );
    dot(6, 23, 2.2);
    ink(
      [
        [4, 32],
        [8, 35, 12, 31],
      ],
      1.3,
    );
  },
  // the keeper's list of wants
  card(d) {
    const { c, shape, ink, words, text, ring, wave, moon } = d;
    c.rotate(-0.05);
    shape(
      CREAM,
      [
        [-104, -50],
        [104, -50],
        [104, 50],
        [-104, 50],
      ],
      1.8,
      1,
    );
    ink(
      [
        [20, -40],
        [20, 40],
      ],
      1.2,
    );
    for (const [i, long] of [86, 70, 92, 62].entries()) {
      ring(-91, -33 + i * 14, 1.7, 1.7, null, 1.1);
      words(-83, -33 + i * 14, long);
    }
    c.save();
    c.globalAlpha = 0.7;
    text("a second moon,", -83, 27, 14.5, undefined, "left");
    text("if there is such a thing", -83, 41, 11.5, undefined, "left");
    c.restore();
    ink(
      [
        [-87, 24],
        [-40, 20],
        [8, 23],
      ],
      1.2,
    );
    ink(
      [
        [-87, 38],
        [-30, 34],
        [17, 38],
      ],
      1.2,
    );
    // the stamp, and three lines for where it was going
    shape(
      "#a9b8e0",
      [
        [70, -42],
        [96, -42],
        [96, -10],
        [70, -10],
      ],
      1.4,
      0.8,
    );
    moon(83, -28, 6.5);
    wave(-16, 72, 95, 1.1, 1.3);
    ring(58, -28, 11, 11, null, 1);
    for (let i = 0; i < 3; i++)
      ink(
        [
          [36, -34 + i * 5.5],
          [66, -34 + i * 5.5],
        ],
        0.9,
      );
    words(34, 8, 58);
    words(34, 21, 46);
    words(34, 34, 52);
  },
  flag(d) {
    const { ink, shape, tint, ring, c, dot } = d;
    ink(
      [
        [-66, -56],
        [-66, 60],
      ],
      2.6,
    );
    dot(-66, -58, 3.4, GOLD);
    const cloth = [
      [-65, -50],
      [-20, -62, 14, -48],
      [48, -36, 78, -46],
      [72, -16, 80, 14],
      [48, 24, 14, 12],
      [-20, -2, -65, 12],
    ];
    shape("#6f86c2", cloth, 1.9, 0.85);
    tint(
      "#4b61a3",
      [
        [-65, -18],
        [-20, -32, 14, -18],
        [48, -6, 76, -16],
        [74, 0, 80, 14],
        [48, 24, 14, 12],
        [-20, -2, -65, 12],
      ],
      0.6,
    );
    ring(4, -36, 10, 10, PALE, 1.7, 1);
    ring(4, -4, 10, 10, "#dfe6ee", 1.7, 1);
    ink(
      [
        [-58, -20],
        [-20, -32, 14, -18],
        [46, -7, 71, -14],
      ],
      1.5,
      "#eef2fb",
    );
    ink(
      [
        [-4, -5],
        [12, -3],
      ],
      1.2,
    );
    ink(
      [
        [-2, 0],
        [10, 2],
      ],
      1.2,
    );
    // the stitches of somebody who was nine
    c.setLineDash([4, 3.5]);
    ink(
      [
        [-59, -43],
        [-20, -55, 14, -42],
        [46, -30, 71, -38],
        [67, -14, 73, 7],
        [46, 16, 16, 5],
        [-20, -9, -59, 5],
      ],
      1.2,
      "#eef2fb",
    );
    c.setLineDash([]);
  },
  // the lamp let down on its string
  waves(d) {
    const { c, pool, ink, wave, shape } = d;
    rowboat(d, 0, -32, 0.62, [[8, "b"]], 0);
    d.sea(-22, -140, 140, 86, NIGHT);
    ink(
      [
        [24, -36],
        [30, -30],
        [30, 26],
      ],
      1.2,
    );
    pool(30, 37, 38, 28, GOLD, 1);
    shape(
      PALE,
      [
        [24, 29],
        [36, 29],
        [37, 45],
        [23, 45],
      ],
      1.5,
      1,
    );
    ink(
      [
        [22, 29],
        [30, 22],
        [38, 29],
      ],
      1.5,
    );
    c.globalAlpha = 0.6;
    wave(2, -112, -34, 1.2);
    wave(14, 70, 122, 1.2);
    wave(24, -86, -26, 1.1);
    wave(42, 82, 112, 1);
    wave(48, -66, -34, 1);
  },
  // full face
  twin(d) {
    const { c, ring, dot, ink, tint, pool } = d;
    d.falling([
      [-112, -32],
      [-74, -46],
      [-58, -26],
      [48, -44],
      [84, -30],
      [112, -48],
    ]);
    rowboat(d, 0, -27, 0.56, [[-4, "b", 0.12]]);
    d.sea(-18, -140, 140, 82, NIGHT);
    pool(0, 26, 58, 40, PALE, 1);
    for (const m of [-1, 1]) {
      const fin = [
        [m * 27, 20],
        [m * 46, 12, m * 44, 30],
        [m * 38, 36, m * 26, 32],
      ];
      tint("#a9b9e2", fin, 0.8);
      ink(fin, 1.5);
    }
    ring(0, 26, 29, 28, PALE, 1.9, 1);
    ring(-15, 42, 4.5, 3.6, null, 1);
    ring(13, 9, 5, 3.8, null, 1);
    ring(17, 40, 3, 2.4, null, 1);
    for (const m of [-1, 1]) {
      ring(m * 10, 22, 5, 5.4, "#ffffff", 1.5, 1);
      dot(m * 9, 21, 2.9);
      dot(m * 9 + 1, 20, 0.9, "#ffffff");
    }
    ink(
      [
        [-6, 35],
        [0, 40, 6, 35],
      ],
      1.6,
    );
    c.globalAlpha = 1;
  },
  // the last light in the harbour to go out
  window(d) {
    const { shape, ink, ring, pool, moon, tint, hatch, c, text } = d;
    moon(-104, -36, 11);
    ink(
      [
        [-140, 50],
        [140, 50],
      ],
      1.7,
    );
    shape(
      CREAM,
      [
        [-52, 50],
        [-52, -10],
        [52, -10],
        [52, 50],
      ],
      1.9,
      0.9,
    );
    shape(
      "#9a86ad",
      [
        [-62, -8],
        [-38, -46],
        [38, -46],
        [62, -8],
      ],
      1.9,
      0.75,
    );
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 8 - j; i++) {
        const x = -46 + j * 6 + i * 12.6,
          y = -14 - j * 11;
        ink(
          [
            [x, y],
            [x + 4, y + 4, x + 9, y],
          ],
          0.9,
        );
      }
    shape(
      "#b8a08e",
      [
        [26, -46],
        [26, -60],
        [38, -60],
        [38, -46],
      ],
      1.7,
    );
    ink(
      [
        [32, -62],
        [24, -66, 32, -70],
      ],
      1,
    );
    pool(-14, 20, 44, 38, GOLD, 0.95);
    ring(-14, 19, 20, 20, GOLD, 2, 0.95);
    ring(-14, 19, 23.5, 23.5, null, 1.2);
    ink(
      [
        [-34, 19],
        [6, 19],
      ],
      1.5,
    );
    ink(
      [
        [-14, -1],
        [-14, 39],
      ],
      1.5,
    );
    // loaves on the sill
    for (const x of [-24, -6]) {
      tint(
        WOOD,
        [
          [x - 6, 30],
          [x, 22, x + 6, 30],
        ],
        1,
      );
      ink(
        [
          [x - 6, 30],
          [x, 22, x + 6, 30],
          [x - 6, 30],
        ],
        1.2,
      );
    }
    shape(
      "#7f97b8",
      [
        [22, 50],
        [22, 14],
        [32, 6, 42, 14],
        [42, 50],
      ],
      1.7,
      0.7,
    );
    ring(38, 33, 1.4, 1.4, GOLD, 1);
    // a sign with a loaf on it
    ink(
      [
        [52, -2],
        [76, -2],
      ],
      1.6,
    );
    ink(
      [
        [70, -2],
        [70, 4],
      ],
      1,
    );
    shape(
      CREAM,
      [
        [58, 4],
        [82, 4],
        [82, 22],
        [58, 22],
      ],
      1.5,
      1,
    );
    ink(
      [
        [63, 16],
        [70, 7, 77, 16],
        [63, 16],
      ],
      1.3,
    );
    d.wave(56, 66, 138, 1.3);
    d.wave(56, -138, -66, 1.3);
    c.globalAlpha = 1;
  },
  // your sketches, where the light is kind to them
  hung(d) {
    const { shape, ink, moon, tint, c, fishlet, pool, ring } = d;
    shape(
      "#7486bd",
      [
        [-34, -52],
        [34, -52],
        [34, 26],
        [-34, 26],
      ],
      1.9,
      0.75,
    );
    moon(12, -26, 10);
    ink(
      [
        [0, -52],
        [0, 26],
      ],
      1.7,
    );
    ink(
      [
        [-34, -13],
        [34, -13],
      ],
      1.7,
    );
    shape(
      WOOD,
      [
        [-42, 26],
        [42, 26],
        [42, 33],
        [-42, 33],
      ],
      1.7,
    );
    for (const m of [-1, 1]) {
      const cloth = [
        [m * 46, -58],
        [m * 28, -58],
        [m * 30, -20, m * 44, 4],
        [m * 48, 4],
        [m * 46, -58],
      ];
      tint(RED, cloth, 0.6);
      ink(cloth, 1.5);
    }
    ink(
      [
        [-52, -58],
        [52, -58],
      ],
      2.2,
    );
    // moonlight on the floor and across the wall
    pool(0, 52, 92, 14, PALE, 0.7);
    const frame = (x, y, w, h, tilt, color) => {
      c.save();
      c.translate(x, y);
      ink(
        [
          [-w * 0.3, -h / 2],
          [0, -h / 2 - 9],
          [w * 0.3, -h / 2],
        ],
        1,
      );
      c.rotate(tilt);
      shape(
        WOOD,
        [
          [-w / 2, -h / 2],
          [w / 2, -h / 2],
          [w / 2, h / 2],
          [-w / 2, h / 2],
        ],
        1.7,
        0.75,
      );
      const p = [
        [-w / 2 + 4, -h / 2 + 4],
        [w / 2 - 4, -h / 2 + 4],
        [w / 2 - 4, h / 2 - 4],
        [-w / 2 + 4, h / 2 - 4],
      ];
      tint("#ffffff", p, 1);
      ink([...p, p[0]], 1);
      fishlet(2, 0, w / 52, color);
      c.restore();
    };
    frame(-98, -26, 56, 38, -0.03, SEA);
    frame(-88, 28, 46, 32, 0.03, GREEN);
    frame(96, -8, 60, 44, 0.02, RED);
  },
  // the museum's crest
  seal(d) {
    const { c, shape, ring, wave, dot, text, pool, star, tint, ink } = d;
    pool(0, -8, 80, 62, NIGHT, 0.4);
    const edge = Array.from({ length: 48 }, (_, i) => {
      const a = (i * TAU) / 48,
        q = i % 2 ? 49 : 52;
      return [Math.cos(a) * q, -8 + Math.sin(a) * q];
    });
    shape("#dfe6f4", edge, 1.4, 1);
    ring(0, -8, 45, 45, "#8fa0d2", 1.8, 0.75);
    ring(0, -8, 41.5, 41.5, null, 1);
    ring(0, -27, 11, 11, PALE, 1.7, 1);
    c.save();
    c.beginPath();
    c.arc(0, -8, 41, 0, TAU);
    c.clip();
    tint(
      "#5d73b4",
      [
        [-44, -9],
        [44, -9],
        [44, 40],
        [-44, 40],
      ],
      0.6,
    );
    wave(-9, -44, 44, 1.6);
    c.restore();
    ring(0, 10, 11.5, 11.5, "#e9efff", 1.7, 1);
    dot(4.6, 7.6, 1.8);
    ink(
      [
        [3, 14],
        [6, 16, 9, 13],
      ],
      1.1,
    );
    for (const [x, y] of [
      [-26, -27],
      [26, -27],
      [-18, -39],
      [18, -39],
    ])
      star(x, y, 3.2);
    const ribbon = [
      [-78, 32],
      [-52, 36],
      [-52, 30],
      [52, 30],
      [52, 36],
      [78, 32],
      [70, 42],
      [78, 54],
      [52, 52],
      [52, 50],
      [-52, 50],
      [-52, 52],
      [-78, 54],
      [-70, 42],
    ];
    c.save();
    c.fillStyle = "#e9eef0";
    c.beginPath();
    ribbon.forEach((p) => c.lineTo(...p));
    c.fill();
    c.restore();
    shape(CREAM, ribbon, 1.7, 1);
    ink(
      [
        [-52, 30],
        [-52, 50],
      ],
      1.2,
    );
    ink(
      [
        [52, 30],
        [52, 50],
      ],
      1.2,
    );
    text("The Night Museum", 0, 44, 11, '"Averia Serif Libre"');
  },
  // by the window, with its label
  label(d) {
    const { c, shape, ink, moon, tint, words, second, falling, wave } = d;
    c.translate(21, -2);
    shape(
      "#7486bd",
      [
        [-126, -52],
        [-74, -52],
        [-74, 26],
        [-126, 26],
      ],
      1.8,
      0.75,
    );
    moon(-88, -30, 8);
    ink(
      [
        [-100, -52],
        [-100, 26],
      ],
      1.5,
    );
    ink(
      [
        [-126, -13],
        [-74, -13],
      ],
      1.5,
    );
    shape(
      WOOD,
      [
        [-132, 26],
        [-68, 26],
        [-68, 32],
        [-132, 32],
      ],
      1.6,
    );
    ink(
      [
        [-6, -52],
        [22, -62],
        [50, -52],
      ],
      1,
    );
    shape(
      WOOD,
      [
        [-42, -52],
        [88, -52],
        [88, 28],
        [-42, 28],
      ],
      1.9,
      0.8,
    );
    c.fillStyle = "#f6f1e2";
    c.fillRect(-34, -44, 114, 64);
    ink(
      [
        [-34, -44],
        [80, -44],
        [80, 20],
        [-34, 20],
        [-34, -44],
      ],
      1.2,
    );
    c.save();
    c.beginPath();
    c.rect(-33, -43, 112, 62);
    c.clip();
    tint(
      "#a4b4de",
      [
        [-36, -22],
        [82, -22],
        [82, 22],
        [-36, 22],
      ],
      0.75,
    );
    wave(-22, -36, 82, 1.4);
    falling(
      [
        [-18, -30],
        [8, -34],
        [38, -30],
        [58, -34],
      ],
      9,
    );
    second(24, 0, 15);
    c.restore();
    shape(
      "#ffffff",
      [
        [-8, 34],
        [54, 34],
        [54, 56],
        [-8, 56],
      ],
      1.4,
      1,
    );
    words(-2, 39.5, 40, 0.9);
    words(-2, 45, 46, 0.9);
    words(-2, 50.5, 34, 0.9);
  },
  // one draws and one holds the lamp. It leaks on the right.
  two(d) {
    const { c, moon, shape, ink, tint, pool, sea } = d;
    moon(-100, -42, 11);
    // the harbour, with the round window still lit
    tint(
      "#a79cc4",
      [
        [62, 26],
        [84, 8, 104, 12],
        [126, 4, 140, 12],
        [140, 26],
      ],
      0.7,
    );
    ink(
      [
        [62, 26],
        [84, 8, 104, 12],
        [126, 4, 140, 12],
      ],
      1.3,
    );
    shape(
      CREAM,
      [
        [98, 14],
        [98, 0],
        [107, -8],
        [116, 0],
        [116, 14],
      ],
      1.3,
      1,
    );
    d.ring(107, 5, 3.4, 3.4, GOLD, 1.2, 1);
    rowboat(
      d,
      -8,
      12,
      1.12,
      [
        [-14, "a", 0.05],
        [22, "b", -0.04],
      ],
      0,
    );
    // his sketchbook
    c.save();
    c.translate(-8, -11);
    c.rotate(-0.25);
    shape(
      "#ffffff",
      [
        [-9, -7],
        [9, -7],
        [9, 6],
        [-9, 6],
      ],
      1.3,
      1,
    );
    d.fishlet(1, -0.5, 0.36);
    c.restore();
    // her arm, and the lamp
    pool(46, -30, 36, 34, GOLD, 0.95);
    ink(
      [
        [22, -9],
        [36, -12, 44, -26],
      ],
      2.2,
    );
    shape(
      GOLD,
      [
        [40, -26],
        [50, -26],
        [51, -11],
        [39, -11],
      ],
      1.4,
      1,
    );
    ink(
      [
        [38, -26],
        [45, -34],
        [52, -26],
      ],
      1.4,
    );
    sea(27);
    for (const [x, y] of [
      [52, 12],
      [58, 18],
    ]) {
      const drop = [
        [x, y - 5],
        [x + 4, y + 2, x, y + 3],
        [x - 4, y + 2, x, y - 5],
      ];
      tint(SEA, drop, 1);
      ink(drop, 1.1);
    }
  },
  // the model from the museum, put down by the lamp
  ferry(d) {
    const { shape, ink, pool, ring, tint } = d;
    pool(104, 0, 42, 52, GOLD, 0.9);
    ink(
      [
        [-140, 46],
        [140, 46],
      ],
      1.8,
    );
    tint(
      WOOD,
      [
        [-140, 46],
        [140, 46],
        [132, 60],
        [-132, 60],
      ],
      0.45,
    );
    shape(
      WOOD,
      [
        [-54, 46],
        [-48, 32],
        [-38, 32],
        [-34, 46],
      ],
      1.6,
    );
    shape(
      WOOD,
      [
        [14, 46],
        [20, 32],
        [30, 32],
        [36, 46],
      ],
      1.6,
    );
    shape(
      "#6f86b8",
      [
        [-104, 10],
        [84, 10],
        [70, 34],
        [-86, 34],
      ],
      2,
      0.85,
    );
    ink(
      [
        [-100, 17],
        [80, 17],
      ],
      1.1,
    );
    shape(
      CREAM,
      [
        [-86, 10],
        [-86, -16],
        [64, -16],
        [64, 10],
      ],
      1.9,
      1,
    );
    for (let i = 0; i < 8; i++) {
      const x = -79 + i * 17.6;
      pool(x + 6, -4, 13, 13, GOLD, 0.8);
      shape(
        GOLD,
        [
          [x, -11],
          [x + 11.5, -11],
          [x + 11.5, 3],
          [x, 3],
        ],
        1.4,
        1,
      );
      ink(
        [
          [x + 5.75, -11],
          [x + 5.75, 3],
        ],
        1.1,
      );
    }
    ink(
      [
        [-92, -16],
        [70, -16],
      ],
      2,
    );
    shape(
      CREAM,
      [
        [-50, -16],
        [-46, -31],
        [2, -31],
        [6, -16],
      ],
      1.7,
      1,
    );
    for (let i = 0; i < 3; i++) ring(-34 + i * 14, -23.5, 3, 3, GOLD, 1.1, 0.9);
    shape(
      RED,
      [
        [18, -16],
        [16, -48],
        [32, -48],
        [32, -16],
      ],
      1.8,
      0.8,
    );
    ink(
      [
        [16.5, -40],
        [32, -40],
      ],
      1.4,
    );
    ink(
      [
        [-74, -16],
        [-74, -46],
      ],
      1.4,
    );
    shape(
      GREEN,
      [
        [-74, -46],
        [-58, -42],
        [-74, -37],
      ],
      1.2,
    );
    // the lamp
    shape(
      PALE,
      [
        [95, -14],
        [113, -14],
        [116, 22],
        [92, 22],
      ],
      1.7,
      1,
    );
    shape(
      WOOD,
      [
        [89, 22],
        [119, 22],
        [122, 46],
        [86, 46],
      ],
      1.7,
    );
    ink(
      [
        [90, -14],
        [104, -30],
        [118, -14],
        [90, -14],
      ],
      1.7,
    );
    tint(
      GOLD,
      [
        [104, -4],
        [111, 8, 104, 15],
        [97, 8, 104, -4],
      ],
      1,
    );
    ink(
      [
        [104, -4],
        [111, 8, 104, 15],
        [97, 8, 104, -4],
      ],
      1.3,
    );
  },
  // eight lights, and the seven gaps he would like counted
  windows(d) {
    const { c, shape, ink, pool, tint, text } = d;
    // the flower over them, and your line
    for (const [a, long] of [
      [-1.25, 26],
      [-0.62, 30],
      [0, 32],
      [0.62, 30],
      [1.25, 26],
    ]) {
      c.save();
      c.translate(0, -62);
      c.rotate(-a);
      tint(
        "#e6a3c6",
        [
          [0, 0],
          [-11, long * 0.5, 0, long],
          [11, long * 0.5, 0, 0],
        ],
        0.75,
      );
      ink(
        [
          [0, 0],
          [-11, long * 0.5, 0, long],
          [11, long * 0.5, 0, 0],
        ],
        1.4,
      );
      c.restore();
    }
    pool(0, 0, 128, 40, PALE, 0.8);
    for (let i = 0; i < 8; i++) {
      const x = -119 + i * 32;
      pool(x + 7, 7, 15, 16, GOLD, 0.8);
      shape(
        GOLD,
        [
          [x, -1],
          [x + 14, -1],
          [x + 14, 15],
          [x, 15],
        ],
        1.7,
        1,
      );
      ink(
        [
          [x + 7, -1],
          [x + 7, 15],
        ],
        1.2,
      );
      ink(
        [
          [x, 7],
          [x + 14, 7],
        ],
        1.2,
      );
      if (i > 6) continue;
      // measured like something the company was proud of
      ink(
        [
          [x + 15, 28],
          [x + 31, 28],
        ],
        1.1,
      );
      ink(
        [
          [x + 15, 24],
          [x + 15, 32],
        ],
        1.1,
      );
      ink(
        [
          [x + 31, 24],
          [x + 31, 32],
        ],
        1.1,
      );
      text(i === 3 ? "?" : String(i + 1), x + 23, 45, 13);
    }
  },
  // eight, and the one that went back
  nine(d) {
    const { shape, ink, pool, sea, moon, tint, c } = d;
    moon(106, -42, 11);
    d.sea(16, -140, 140, 46, NIGHT);
    for (let i = 0; i < 9; i++) {
      const last = i === 8,
        x = last ? -52 : -14 + i * 17.6,
        y = last ? 30 : 34 + Math.sin(i * 1.3) * 2;
      pool(x + 5.5, y + 6, 12, 12, GOLD, 0.95);
      shape(
        GOLD,
        [
          [x, y],
          [x + 11, y],
          [x + 11, y + 13],
          [x, y + 13],
        ],
        1.4,
        1,
      );
      ink(
        [
          [x + 5.5, y],
          [x + 5.5, y + 13],
        ],
        1,
      );
    }
    ink(
      [
        [-22, 28],
        [-32, 18, -46, 24],
      ],
      1.4,
    );
    ink(
      [
        [-39, 18],
        [-47, 24],
        [-38, 28],
      ],
      1.4,
    );
    // the two of them on the pier in their coats
    shape(
      WOOD,
      [
        [-140, 0],
        [-66, 0],
        [-66, 7],
        [-140, 7],
      ],
      1.7,
    );
    for (const x of [-130, -102, -74])
      shape(
        WOOD,
        [
          [x, 7],
          [x + 6, 7],
          [x + 6, 42],
          [x, 42],
        ],
        1.4,
      );
    for (const [x, who] of [
      [-108, "a"],
      [-86, "b"],
    ]) {
      const coat = [
        [x - 9, 0],
        [x - 6, -24, x, -25],
        [x + 6, -24, x + 9, 0],
      ];
      c.save();
      c.translate(0, -4);
      person(d, x, 0, who);
      c.restore();
      tint(who === "a" ? "#8d6a9c" : "#5f9a92", coat, 0.6);
      ink(
        [
          [x, -22],
          [x, -1],
        ],
        1,
      );
    }
  },
  // copied from a photograph
  steps(d) {
    const { c, shape, ink, hatch, pool, dot, wave, tint } = d;
    pool(20, 40, 130, 26, SEA, 0.7);
    let x = -132,
      y = -30;
    const top = [];
    for (let i = 0; i < 6; i++) {
      top.push([x, y], [x + 25, y]);
      // the top of the step, then the front in shadow
      shape(
        "#d5dbe5",
        [
          [x, y],
          [x + 25, y],
          [x + 35, y - 9],
          [x + 10, y - 9],
        ],
        1.4,
        0.9,
      );
      shape(
        STONE,
        [
          [x + 25, y],
          [x + 35, y - 9],
          [x + 35, y + 4],
          [x + 25, y + 13],
        ],
        1.4,
        0.9,
      );
      hatch(x + 26, y + 1, 8, 9, 3, 0.6);
      x += 25;
      y += 13;
    }
    shape("#c6cdd9", [...top, [18, y], [18, 54], [-132, 54]], 1.7, 0.7);
    for (const [u, v] of [
      [-118, -8],
      [-92, 14],
      [-112, 34],
      [-66, 34],
      [-44, 44],
      [-82, 46],
    ])
      ink(
        [
          [u, v],
          [u + 17, v],
          [u + 17, v + 8],
        ],
        0.9,
      );
    // the landing, and its bell in a small wooden frame
    shape(
      "#d5dbe5",
      [
        [18, 48],
        [28, 39],
        [118, 39],
        [108, 48],
      ],
      1.6,
      0.9,
    );
    shape(
      STONE,
      [
        [18, 48],
        [108, 48],
        [108, 56],
        [18, 56],
      ],
      1.5,
    );
    for (const u of [52, 100])
      shape(
        WOOD,
        [
          [u, 43],
          [u, -30],
          [u + 5, -30],
          [u + 5, 43],
        ],
        1.5,
      );
    shape(
      "#8d8fae",
      [
        [42, -28],
        [79, -50],
        [115, -28],
      ],
      1.8,
      0.85,
    );
    ink(
      [
        [79, -28],
        [79, -18],
      ],
      1.6,
    );
    const bell = [
      [62, 12],
      [68, 6, 68, -6],
      [69, -18, 79, -18],
      [89, -18, 90, -6],
      [90, 6, 96, 12],
    ];
    tint(GOLD, bell, 0.9);
    ink([...bell, [62, 12]], 1.8);
    ink(
      [
        [65, 7],
        [93, 7],
      ],
      1.1,
    );
    dot(79, 16, 3);
    ink(
      [
        [79, 18],
        [80, 32],
      ],
      1.2,
    );
    // the fog it was rung in
    c.globalAlpha = 0.45;
    wave(-44, -140, -40, 1.1, 1.6);
    wave(-50, -20, 34, 1.1, 1.6);
    wave(-8, 118, 144, 1.1, 1.6);
    wave(61, -120, 130, 1.4);
  },
  // most of them were about the tea
  complaint(d) {
    const { c, shape, ink, words, text, ring, tint, pool } = d;
    c.save();
    c.translate(-34, 2);
    c.rotate(-0.05);
    shape(
      "#fffaf0",
      [
        [-66, -58],
        [62, -58],
        [62, 58],
        [-66, 58],
      ],
      1.7,
      1,
    );
    text("Sirs,", -56, -40, 15, undefined, "left");
    for (const [i, long] of [108, 102, 110, 96, 106, 64].entries()) words(-56, -30 + i * 11, long);
    ink(
      [
        [2, 44],
        [10, 34, 14, 44],
        [20, 36, 26, 44],
        [38, 38, 50, 42],
      ],
      1.4,
    );
    // what the company thought of it
    c.save();
    c.translate(28, 28);
    c.rotate(-0.22);
    c.globalAlpha = 0.75;
    c.strokeStyle = c.fillStyle = RED;
    c.lineWidth = 1.8;
    c.strokeRect(-34, -10, 68, 19);
    c.font = '700 12px "Averia Serif Libre", serif';
    c.textAlign = "center";
    c.fillText("RECEIVED", 0, 4);
    c.restore();
    c.restore();
    // the tea
    pool(86, 40, 50, 12, "#a9b4cc", 0.6);
    ring(86, 38, 38, 8, "#e8eef6", 1.7, 1);
    const cup = [
      [58, 2],
      [60, 34, 78, 37],
      [94, 37],
      [112, 34, 114, 2],
    ];
    tint("#ffffff", cup, 1);
    tint(
      "#9fb4dc",
      [
        [59, 12],
        [113, 12],
        [111, 20],
        [61, 20],
      ],
      0.7,
    );
    ink(cup, 1.8);
    ring(86, 2, 28, 6.5, "#a8683f", 1.7, 0.85);
    ink(
      [
        [113, 8],
        [130, 6, 126, 20],
        [122, 28, 108, 26],
      ],
      1.8,
    );
    for (const x of [76, 92])
      ink(
        [
          [x, -10],
          [x - 7, -18, x, -26],
          [x + 7, -34, x, -42],
        ],
        1.1,
      );
  },
  // two minutes every night, and a note in the margin
  clock(d) {
    const { c, shape, ink, ring, words, text, fishlet, dot } = d;
    ink(
      [
        [-136, -56],
        [-74, -56],
      ],
      3,
    );
    ink(
      [
        [-134, -60],
        [-134, -30],
      ],
      3,
    );
    ink(
      [
        [-134, -34],
        [-126, -52, -106, -55],
      ],
      1.4,
    );
    ink(
      [
        [-84, -56],
        [-84, -46],
      ],
      1.6,
    );
    ring(-84, -2, 43, 43, "#7f97a8", 2, 0.8);
    ring(-84, -2, 36, 36, "#fdf7e6", 1.6, 1);
    for (let i = 0; i < 12; i++) {
      const u = (i * TAU) / 12,
        a = i % 3 ? 29 : 26;
      ink(
        [
          [-84 + Math.sin(u) * a, -2 - Math.cos(u) * a],
          [-84 + Math.sin(u) * 32, -2 - Math.cos(u) * 32],
        ],
        i % 3 ? 1.1 : 2,
      );
    }
    ink(
      [
        [-84, -2],
        [-91.5, -18],
      ],
      2.6,
    );
    ink(
      [
        [-84, -2],
        [-60, -16],
      ],
      1.9,
    );
    dot(-84, -2, 2.6, GOLD);
    c.save();
    c.translate(52, 2);
    c.rotate(0.03);
    shape(
      CREAM,
      [
        [-72, -58],
        [80, -58],
        [80, 58],
        [-72, 58],
      ],
      1.7,
      1,
    );
    text("The Night Ferry", 4, -42, 14, '"Averia Serif Libre"');
    ink(
      [
        [-64, -35],
        [72, -35],
      ],
      1.2,
    );
    ink(
      [
        [12, -35],
        [12, 50],
      ],
      0.9,
    );
    // with two rows left clear for the note
    for (const [a, b] of [
      [-35, -3],
      [25, 50],
    ])
      ink(
        [
          [40, a],
          [40, b],
        ],
        0.9,
      );
    for (let i = 0; i < 6; i++) {
      const y = -24 + i * 14;
      words(-62, y, 48 + ((i * 17) % 20));
      ink(
        [
          [-64, y + 7],
          [i === 2 ? 12 : 72, y + 7],
        ],
        0.5,
      );
      if (i === 2 || i === 3) continue;
      words(18, y, 16);
      words(46, y, 20);
    }
    text("Usual guide.", 42, 9, 11.5);
    fishlet(44, 17, 0.6, GOLD);
    c.restore();
  },
  // three nights out, with a cushion
  scarf(d) {
    const { c, ink, tint, sea, star } = d;
    for (const [y, color, a] of [
      [-50, "#8fd8b4", 0.8],
      [-38, "#a7a0dc", 0.6],
      [-28, "#8fd8b4", 0.45],
    ]) {
      const band = [
        [-140, y + 4],
        [-90, y - 18, -40, y],
        [10, y + 18, 60, y - 4],
        [100, y - 20, 140, y],
        [140, y + 9],
        [100, y - 8, 60, y + 9],
        [10, y + 30, -40, y + 12],
        [-90, y - 4, -140, y + 14],
      ];
      tint(color, band, a * 0.7);
    }
    for (const [x, y] of [
      [-116, -20],
      [-78, -58],
      [104, -28],
      [124, -56],
    ])
      star(x, y, 2.8);
    rowboat(d, -14, 8, 1.1, [
      [-14, "a", -0.05],
      [27, "b", 0.5],
    ]);
    sea(22, -140, 140, 43, NIGHT);
    // the end of it is in the water
    const scarf = [
      [27, -14],
      [46, -14, 50, 6],
      [54, 22, 48, 34],
      [55, 36],
      [62, 20, 57, 2],
      [50, -22, 30, -21],
    ];
    tint(RED, scarf, 0.95);
    ink([...scarf, scarf[0]], 1.5);
    for (let i = 0; i < 3; i++)
      ink(
        [
          [49 + i * 2.5, 35],
          [48 + i * 3, 41],
        ],
        1.1,
      );
    ink(
      [
        [50, 8],
        [57, 5],
      ],
      1.1,
    );
    ink(
      [
        [52, 17],
        [60, 15],
      ],
      1.1,
    );
    // the green ribbon, like a bit of loose knitting
    c.lineCap = "butt";
    for (const [w, a] of [
      [11, 0.35],
      [5, 0.7],
    ]) {
      c.globalAlpha = a;
      c.strokeStyle = "#6fcfa0";
      c.lineWidth = w;
      c.beginPath();
      for (let x = -138; x <= 138; x += 4) c.lineTo(x, 50 + Math.sin(x * 0.05) * 6);
      c.stroke();
    }
    c.globalAlpha = 1;
  },
  // both lamps out, and room for them to pass
  lampoff(d) {
    const { c, pool, shape, ink, tint, wave } = d;
    pool(0, -4, 142, 61, "#5d6ba3", 0.8);
    shape(
      "#aeb8d2",
      [
        [-15, -20],
        [15, -20],
        [19, 20],
        [-19, 20],
      ],
      1.9,
      0.8,
    );
    shape(
      "#7a82a4",
      [
        [-23, 20],
        [23, 20],
        [25, 29],
        [-25, 29],
      ],
      1.8,
      0.9,
    );
    shape(
      "#7a82a4",
      [
        [-21, -20],
        [0, -36],
        [21, -20],
      ],
      1.8,
      0.9,
    );
    ink(
      [
        [-9, -29],
        [0, -56, 9, -29],
      ],
      1.6,
    );
    ink(
      [
        [0, 20],
        [0, 9],
      ],
      1.8,
    );
    // the last of the smoke
    ink(
      [
        [0, 6],
        [-6, 0, 0, -6],
        [6, -11, 1, -16],
      ],
      1.2,
    );
    // the lights come up to the edge of the dark on one side and go on from the other
    wave(38, -142, 142, 1.5);
    for (const x of [-134, -112, -90, -68, 57, 79, 101, 123]) {
      const y = 46 + Math.sin(x) * 1.5;
      pool(x + 5, y + 6, 13, 13, GOLD, 1);
      shape(
        GOLD,
        [
          [x, y],
          [x + 11, y],
          [x + 11, y + 12],
          [x, y + 12],
        ],
        1.4,
        1,
      );
      ink(
        [
          [x + 5.5, y],
          [x + 5.5, y + 12],
        ],
        1,
      );
    }
    c.setLineDash([3, 5]);
    ink(
      [
        [-50, 52],
        [50, 52],
      ],
      1.2,
    );
    c.setLineDash([]);
  },
  // Hers is all fish. His hasn't a single one in it.
  crossing(d) {
    const { c, shape, ink, pool, tint, wave, dot, fishlet } = d;
    const sheet = (x, tilt, pin, draw) => {
      c.save();
      c.translate(x, 2);
      c.rotate(tilt);
      pool(3, 4, 84, 66, "#a9b4cc", 0.5);
      c.fillStyle = "#fffdf5";
      c.fillRect(-68, -52, 136, 104);
      ink(
        [
          [-68, -52],
          [68, -52],
          [68, 52],
          [-68, 52],
          [-68, -52],
        ],
        1.5,
      );
      c.save();
      c.beginPath();
      c.rect(-67, -51, 134, 102);
      c.clip();
      draw();
      c.restore();
      dot(0, -49, 3.6, pin);
      c.restore();
    };
    sheet(-75, -0.035, RED, () => {
      tint(
        NIGHT,
        [
          [-70, -54],
          [70, -54],
          [70, 54],
          [-70, 54],
        ],
        0.4,
      );
      // the big one in front, taking its time
      const body = [
        [58, -14],
        [38, -40, -8, -18],
        [-20, -14],
        [-8, 8],
        [38, 14, 58, -14],
      ];
      tint("#4f66ac", body, 0.95);
      ink(body, 1.7);
      tint(
        "#4f66ac",
        [
          [-18, -13],
          [-38, -28],
          [-34, -6],
          [-38, 14],
          [-12, 1],
        ],
        0.95,
      );
      ink(
        [
          [-18, -13],
          [-38, -28],
          [-34, -6],
          [-38, 14],
          [-12, 3],
        ],
        1.7,
      );
      for (let i = 0; i < 4; i++) {
        pool(3 + i * 11, -11, 8, 8, GOLD, 0.8);
        shape(
          GOLD,
          [
            [0 + i * 11, -15],
            [6 + i * 11, -15],
            [6 + i * 11, -7],
            [0 + i * 11, -7],
          ],
          1,
          1,
        );
      }
      dot(47, -17, 2);
      // every little window behind it, and the one who went back
      for (const [x, y] of [
        [-54, 24],
        [-34, 30],
        [-14, 26],
        [6, 32],
        [26, 27],
      ]) {
        fishlet(x + 4, y, 0.62, GOLD);
      }
      c.save();
      c.translate(48, 42);
      c.scale(-1, 1);
      fishlet(0, 0, 0.62, GOLD);
      c.restore();
    });
    sheet(75, 0.04, "#6f86c2", () => {
      const night = [
        [-70, 14],
        [70, 14],
        [70, 54],
        [-70, 54],
      ];
      tint(NIGHT, night, 0.55);
      rowboat(d, -35, 4, 0.52, [[14, "y", 0.4]], 0);
      rowboat(
        d,
        34,
        4,
        0.52,
        [
          [-6, "a", 0.36],
          [22, "b", 0.42],
        ],
        0,
      );
      wave(12, -70, 70, 1.4);
      for (const y of [24, 34, 43]) wave(y, -46 + y, 6 + y, 0.9, 1.3);
      d.star(-48, -36, 2.6);
      d.star(8, -40, 2.6);
      d.star(52, -34, 2.6);
    });
  },
};
// What was going on round each fish when she drew it
const ROUND = {
  master(d) {
    d.sea(-47, -138, 138, 90);
    for (let i = 0; i < 17; i++) {
      const x = -132 + i * 16.5,
        y = -64 + ((i * 7) % 5) * 2;
      d.ink(
        [
          [x + 2, y],
          [x - 1, y + 9],
        ],
        1.1,
      );
    }
  },
  tetra(d) {
    d.pool(0, 10, 150, 60, "#a9cfae", 0.6);
    for (const [x, h] of [
      [-128, 92],
      [-117, 70],
      [-106, 104],
      [112, 100],
      [122, 78],
      [133, 94],
    ]) {
      d.ink(
        [
          [x, 62],
          [x + 5, 62 - h / 2, x - 2, 62 - h],
        ],
        1.8,
        "#5f8a6a",
      );
      d.shape(
        "#a07a55",
        [
          [x - 5, 62 - h],
          [x - 2, 54 - h],
          [x + 1, 62 - h],
          [x, 76 - h],
          [x - 4, 76 - h],
        ],
        1.1,
        0.8,
      );
    }
    for (const [x, y] of [
      [-86, -44],
      [-62, 40],
      [82, -40],
      [94, 26],
      [-92, 6],
    ]) {
      d.pool(x, y, 12, 12, GOLD, 1);
      d.dot(x, y, 1.8, "#c99a2e");
    }
  },
  gran(d) {
    d.pool(0, 0, 150, 60, "#b8c9c4", 0.7);
    d.c.globalAlpha = 0.5;
    for (const [y, a, b] of [
      [-50, -130, -20],
      [-42, 16, 118],
      [-28, -138, -98],
      [44, -120, 8],
      [52, 34, 136],
      [30, 104, 140],
    ])
      d.wave(y, a, b, 1.2, 1.7);
  },
  queen(d) {
    d.pool(0, 4, 150, 62, "#a9bbe6", 0.6);
    d.falling([
      [-124, -36],
      [-134, 16],
      [92, -44],
      [118, -20],
      [104, 22],
    ]);
  },
  sun(d) {
    d.pool(0, 0, 150, 64, "#8fded2", 0.75);
    for (let i = 0; i < 26; i++) {
      const x = -134 + ((i * 97) % 268),
        y = -52 + ((i * 41) % 106);
      if (Math.abs(x) > 56) d.dot(x, y, 1.2 + (i % 3) * 0.6, i % 2 ? "#4fb8aa" : "#ffffff");
    }
    d.wave(-54, -138, -60, 1.3);
    d.wave(-54, 62, 138, 1.3);
  },
};

function draw(cv, k) {
  const q = Math.min(devicePixelRatio || 1, 3),
    w = cv.clientWidth || 300,
    h = cv.clientHeight || 136,
    s = Math.min(w / 292, h / 132);
  cv.width = w * q;
  cv.height = h * q;
  const c = cv.getContext("2d");
  c.scale(q, q);
  c.translate(w / 2, h / 2);
  c.scale(s, s);
  c.lineCap = c.lineJoin = "round";
  const d = kit(c, ANSEL.includes(k) ? 0.35 : 1.1);
  if (!k.startsWith("fish:")) return SKETCHES[k](d);
  const f = BY[k.slice(5)],
    L = Math.min(170, 100 / ((f.o.h || 0.3) * 2.3 + 0.12));
  c.save();
  ROUND[f.id]?.(d);
  c.restore();
  c.globalAlpha = 0.94;
  S.sp[f.id] ? drawFish(c, f, L, 0.3, "paper") : drawFish(c, f, L, 0.3, "flat", "#8a9cbb");
}
function doodle(cv, k) {
  draw(cv, k);
  // again once the handwriting has arrived, if this is the first letter of the visit
  const hand = '14px "Patrick Hand"';
  if (document.fonts && !document.fonts.check(hand))
    document.fonts.load(hand).then(() => cv.isConnected && draw(cv, k));
}

// The first entry in your book. Use the catch's own silhouette and markings, in the
// same pose and at the same scale as paintInto so the ink meets the fish as it appears.
function firstSketch(cv, f) {
  const r = Math.min(devicePixelRatio || 1, 3),
    w = cv.clientWidth,
    h = cv.clientHeight,
    { L, x, y } = fitFish(f, w, h),
    c = cv.getContext("2d");
  cv.width = w * r;
  cv.height = h * r;
  c.scale(r, r);
  c.translate(w / 2 + x, h / 2 + y);
  // A slightly uneven pen line around the edges, then a wash and fine pencil shading.
  for (const [dx, dy] of [[-1.8, 0], [1.5, 0], [0, -1.6], [0, 2]]) {
    c.save();
    c.translate(dx, dy);
    drawFish(c, f, L, 0.3, "flat", INK);
    c.restore();
  }
  drawFish(c, f, L, 0.3, "flat", "#fff9e8");
  c.globalAlpha = 0.68;
  drawFish(c, f, L, 0.3, "paper");
  c.globalCompositeOperation = "source-atop";
  kit(c, 1).hatch(-L, -h / 2, L * 2, h, Math.ceil(L / 2), 0.36);
}

export { doodle, kit, person, rowboat, firstSketch };

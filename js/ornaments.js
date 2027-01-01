import { rng, TAU } from "./util.js";
import {
  blend,
  blob,
  curve,
  fade,
  form,
  glow,
  line,
  oval,
  painting,
  ring,
  rock,
  shadow,
  shape,
  veil,
} from "./tank-brush.js";

/* ---------- Ornaments for the tanks ---------- */
// Each stands on the sand at 0,0 and is about 60 wide and no more than 60 tall. Moonlight comes
// from the upper left, as it does for the scenery. `still` is painted once for each size, and
// `live` every frame. `lit` is the color of the light around it, and how strong that is.

const LIGHT = "#e2f0ff",
  DARK = "#040a1e",
  ONE = { u: 1 }; // the size of a scene, for brushes that ask
const up = (color, k) => blend(color, LIGHT, k),
  down = (color, k) => blend(color, DARK, k);
// Round from left to right, like a post
const rounded = (c, color, left, right) =>
  fade(
    c,
    left,
    0,
    right,
    0,
    [0, up(color, 0.1)],
    [0.28, up(color, 0.34)],
    [0.62, color],
    [1, down(color, 0.45)],
  );
// Round like a ball
const ball = (c, color, x, y, r, bright = 0.6) => {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.05);
  g.addColorStop(0, up(color, bright));
  g.addColorStop(0.5, color);
  g.addColorStop(1, down(color, 0.4));
  return g;
};
// Sand that has drifted against the foot of something
const drift = (c, sand, x, y, wide, tall) => {
  c.fillStyle = fade(
    c,
    0,
    y - tall,
    0,
    y + 2.5,
    [0, up(sand, 0.1)],
    [0.5, sand],
    [1, veil(sand, 0)],
  );
  c.beginPath();
  c.moveTo(x - wide, y + 2.5);
  c.bezierCurveTo(
    x - wide * 0.72,
    y - tall * 0.3,
    x - wide * 0.4,
    y - tall,
    x - wide * 0.05,
    y - tall,
  );
  c.bezierCurveTo(x + wide * 0.35, y - tall, x + wide * 0.7, y - tall * 0.1, x + wide, y + 2.5);
  c.fill();
};
// A star with `n` points
const star = (c, x, y, r, color, n = 5, waist = 0.45, turn = 0) =>
  shape(
    c,
    color,
    ...Array.from({ length: n * 2 }, (_, i) => {
      const a = turn - Math.PI / 2 + (i * Math.PI) / n,
        far = i % 2 ? r * waist : r;
      return [x + Math.cos(a) * far, y + Math.sin(a) * far];
    }),
  );
// Light that falls on the sand below a lamp
const pool = (c, y, r, color, strength) => {
  c.save();
  c.translate(0, y);
  c.scale(1, 0.14);
  glow(c, 0, 0, r, color, strength);
  c.restore();
};
// A glint that comes and goes, each at its own time
const glint = (c, t, k, x, y, r, color = "#ffffff") => {
  const shine = Math.max(0, Math.sin(t * 0.9 + k * 2.3)) ** 3;
  if (shine > 0.03) star(c, x, y, r * (0.5 + shine * 0.5), veil(color, shine * 0.9), 4, 0.2);
};

/* ----- shells ----- */
// A fan shell on its hinge at x, y
function scallop(c, x, y, r, turn, color, ribs = 8) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  const at = (i, far) => {
    const a = -Math.PI / 2 + (i / ribs - 0.5) * 2.5;
    return [Math.cos(a) * r * far, Math.sin(a) * r * far];
  };
  // the ears beside the hinge
  form(c, down(color, 0.22), [
    [-r * 0.34, -r * 0.24],
    [-r * 0.24, r * 0.05],
    [r * 0.24, r * 0.05],
    [r * 0.34, -r * 0.24],
  ]);
  const g = c.createRadialGradient(-r * 0.2, -r * 0.55, 0, 0, -r * 0.3, r);
  g.addColorStop(0, up(color, 0.45));
  g.addColorStop(0.6, color);
  g.addColorStop(1, down(color, 0.24));
  form(
    c,
    g,
    () => {
      c.moveTo(0, 0);
      c.lineTo(...at(0, 0.94));
      for (let i = 0; i < ribs; i++) c.quadraticCurveTo(...at(i + 0.5, 1.13), ...at(i + 1, 0.94));
      c.closePath();
    },
    () => {
      for (const [far, k] of [
        [0.45, 0.1],
        [0.68, 0.13],
        [0.86, 0.12],
      ]) {
        c.strokeStyle = veil("#b0563f", k + 0.08);
        c.lineWidth = r * 0.07;
        c.beginPath();
        c.arc(0, 0, r * far, 0, TAU);
        c.stroke();
      }
      for (let i = 0; i <= ribs; i++) {
        line(c, veil("#8a3f3a", 0.4), r * 0.045, [0, 0], at(i, 1.1));
        if (i < ribs) line(c, veil(LIGHT, 0.32), r * 0.05, at(i + 0.42, 0.3), at(i + 0.42, 0.98));
      }
    },
  );
  c.restore();
}
// A pointed shell on its side, wound round and round
function whelk(c, x, y, size, turn, color) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(size, size);
  for (let i = 6; i >= 0; i--) {
    const far = 13.5 * (1 - 0.78 ** i),
      r = 5.6 * 0.74 ** i;
    c.save();
    c.translate(far, 0);
    c.rotate(0.22);
    oval(c, 0, 0, r * 0.72, r, ball(c, i % 2 ? color : up(color, 0.12), 0, 0, r));
    curve(c, veil("#8a4a3a", 0.35), 0.5, r * 0.5, -r * 0.7, r * 0.95, 0, r * 0.45, r * 0.75);
    c.restore();
  }
  // the way in
  oval(c, -1.6, 1.4, 2.4, 4, "#c9736a", 0.5);
  oval(c, -1.3, 1.6, 1.5, 3, "#6d3340", 0.5);
  curve(c, veil("#fff3e6", 0.8), 0.7, -4, 0.2, -3.6, 5.2, 0.4, 5.2);
  c.restore();
}

/* ----- sea glass ----- */
// One worn piece of glass: a rough shape with its edges rubbed round, and a dull, milky face.
// Light goes in at the top and gathers at the far side.
function pebble(c, x, y, wide, tall, turn, color, seed) {
  const rand = rng(seed * 57),
    corners = 4 + (seed % 2),
    points = [];
  for (let i = 0; i < corners; i++) {
    const a = ((i + 0.5 + (rand() - 0.5) * 0.4) * TAU) / corners;
    // two points to a corner keep it from rounding off into an egg
    for (const off of [-0.24, 0.24])
      points.push([Math.cos(a + off) * wide * 1.24, Math.sin(a + off) * tall * 1.24]);
  }
  // colored light on the sand behind it
  c.save();
  c.translate(x + wide * 0.6, Math.max(y + tall * 0.8, 1.4));
  c.scale(1, 0.24);
  glow(c, 0, 0, wide * 1.7, color, 0.6);
  c.restore();
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  form(
    c,
    fade(
      c,
      -wide,
      -tall,
      wide,
      tall,
      [0, veil(blend(color, "#ffffff", 0.42), 0.94)],
      [0.4, veil(down(color, 0.12), 0.88)],
      [0.72, veil(color, 0.88)],
      [1, veil(blend(color, "#ffffff", 0.3), 0.94)],
    ),
    () => blob(c, points),
    () => {
      oval(
        c,
        wide * 0.3,
        tall * 0.36,
        wide * 0.5,
        tall * 0.36,
        veil(blend(color, "#ffffff", 0.5), 0.3),
      );
      oval(
        c,
        wide * 0.4,
        tall * 0.44,
        wide * 0.3,
        tall * 0.2,
        veil(blend(color, "#ffffff", 0.7), 0.34),
      );
      for (let k = 0; k < wide * 3; k++)
        oval(
          c,
          (rand() * 2 - 1) * wide,
          (rand() * 2 - 1) * tall,
          0.35,
          0.3,
          veil(k % 3 ? "#ffffff" : DARK, 0.2),
        );
      // worn white along the edge
      c.beginPath();
      blob(c, points);
      c.strokeStyle = veil("#ffffff", 0.34);
      c.lineWidth = 1.3;
      c.stroke();
    },
  );
  c.restore();
}

/* ----- pearls ----- */
function pearl(c, x, y, r) {
  oval(c, x + r * 0.25, y + r * 0.92, r * 1.05, r * 0.24, veil(DARK, 0.3));
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.35, "#fff4e2");
  g.addColorStop(0.72, "#e6cfd6");
  g.addColorStop(0.9, "#a9a6c9");
  g.addColorStop(1, "#c9cbe4");
  oval(c, x, y, r, r, g);
  oval(c, x - r * 0.34, y - r * 0.4, r * 0.24, r * 0.17, "#ffffff", -0.6);
}

/* ----- gold ----- */
const GOLD = "#dca644";
const gilt = (c, x0, y0, x1, y1) =>
  fade(
    c,
    x0,
    y0,
    x1,
    y1,
    [0, "#f3cd74"],
    [0.24, "#fff0bd"],
    [0.5, GOLD],
    [0.82, "#97612f"],
    [1, "#b98338"],
  );
const coin = (c, x, y, r, turn = 0) => {
  oval(c, x, y + 0.8, r, r * 0.45, "#8a5a2a", turn);
  oval(c, x, y, r, r * 0.45, "#f3c95f", turn);
  oval(c, x - r * 0.12, y - r * 0.05, r * 0.62, r * 0.25, "#ffe9a6", turn);
};

/* ----- the moon ----- */
// A crescent of radius r with its hollow to the right
function crescent(c, r, hollow, off) {
  const x = (off * off + r * r - hollow * hollow) / (2 * off),
    y = Math.sqrt(r * r - x * x),
    a = Math.atan2(y, x),
    b = Math.atan2(y, x - off);
  c.arc(0, 0, r, a, TAU - a);
  c.arc(off, 0, hollow, TAU - b, b, true);
  c.closePath();
}

/* ----- wood ----- */
const plank = (c, color, width, ...points) => {
  line(c, down(color, 0.35), width, ...points);
  line(c, color, width * 0.72, ...points.map(([x, y]) => [x - width * 0.08, y - width * 0.1]));
  line(
    c,
    veil(LIGHT, 0.3),
    width * 0.18,
    ...points.map(([x, y]) => [x - width * 0.2, y - width * 0.26]),
  );
};

// The boat's rail, near side and far side, from the bow at 0 to the stern at 1
const between = (a, b, c, u) => (1 - u) ** 2 * a + 2 * u * (1 - u) * b + u * u * c,
  near = (u) => [between(-35, -4, 29, u), between(-21, -6, -15, u)],
  far = (u) => [between(-35, -2, 31, u), between(-21, -18, -21, u)],
  keel = (u) => [between(-30, -16, 24, u), between(-12, 10, 0, u)];
const run = (of, from = 0, to = 1) =>
  Array.from({ length: 13 }, (_, i) => of(from + ((to - from) * i) / 12));

/* ----- each of them, by its number ----- */
const LANTERNS = [
  { x: -16, y: -39.5, wide: 6.4, tall: 6.2, color: "#ff9d63" },
  { x: 0, y: -36, wide: 5.2, tall: 7.6, color: "#ffd27c" },
  { x: 16, y: -39.5, wide: 7, tall: 5.2, color: "#f47f86" },
];
const DOMES = [
  [-16, -5, 12.5],
  [17.5, -4.5, 11],
  [1.5, -12, 19.5],
];
// The stars on the coral, wound outwards from a spot that faces us on each dome
const POLYPS = DOMES.flatMap(([x, y, r], step) =>
  Array.from({ length: Math.round(r * r * 0.24) }, (_, k) => {
    const a = k * 2.39996,
      far = Math.sin(Math.min(1, Math.sqrt((k + 0.5) / (r * r * 0.17))) * 1.5),
      u = Math.cos(a) * far,
      v = Math.sin(a) * far;
    return {
      x: x + u * r,
      y: y - (v * 0.86 + 0.14) * r,
      r: 2.45 - far * far * 1.2,
      bend: 1 - far * far,
      step,
    };
  }).filter((p) => p.bend > 0.06 && p.y < 2),
);

const ORNAMENTS = {
  // Shells
  1: {
    lit: ["#ffcdab", 0.16],
    still(c, sand) {
      shadow(c, 0, 3, 24, 1);
      scallop(c, -4, 1.5, 21, -0.2, "#f7b894", 9);
      drift(c, sand, -6, 3, 14, 2.6);
      whelk(c, 13, -2.2, 1, 0.12, "#f3d3b0");
      scallop(c, -20, 3.4, 8, -0.75, "#e9959a", 6);
      drift(c, sand, 14, 4.6, 15, 1.8);
      oval(c, 4, 4.4, 1.6, 1.1, "#f7e4cf");
      oval(c, 25, 4, 1.3, 0.9, "#f0b7a4");
    },
  },
  // Sea glass
  2: {
    lit: ["#81efe6", 0.22],
    still(c, sand) {
      shadow(c, 0, 3, 23, 1);
      pebble(c, -7, -8.5, 6.5, 9.5, -0.35, "#4fc3b0", 1);
      pebble(c, 7, -7.5, 7.5, 8, 0.4, "#3f7fd2", 2);
      pebble(c, -17, -2, 6.6, 4.6, 0.12, "#86c96d", 3);
      pebble(c, 18.5, -1.4, 5.6, 4, -0.15, "#e2a24c", 4);
      pebble(c, 0, -2.6, 7.4, 5.2, -0.06, "#8ff0e4", 5);
      pebble(c, 10.5, 0.9, 4, 2.8, 0.1, "#ef9fb0", 6);
      pebble(c, -9.5, 1.7, 3.4, 2.4, 0, "#dff5ff", 7);
      drift(c, sand, 4, 5.4, 24, 1.4);
    },
    live(c, t) {
      glint(c, t, 0, -10.5, -14, 4);
      glint(c, t, 1, 4, -12.5, 3.6);
      glint(c, t, 2, -3.5, -5.2, 3.4);
      glint(c, t, 3, 16, -3.4, 3);
    },
  },
  // Pearls
  3: {
    lit: ["#fff3da", 0.24],
    still(c, sand) {
      shadow(c, 0, 3, 23, 1);
      // the upper half of the oyster, standing open behind
      c.save();
      c.translate(0, -3);
      const rim = (k) => () => {
        c.moveTo(-19 * k, 0);
        for (let i = 0; i < 7; i++) {
          const at = (n, far) => {
            const a = Math.PI + (n / 7) * Math.PI;
            return [Math.cos(a) * 21 * k * far, Math.sin(a) * 25 * k * far];
          };
          c.quadraticCurveTo(...at(i + 0.5, 1.1), ...at(i + 1, 0.96));
        }
        c.closePath();
      };
      form(c, fade(c, -18, -24, 18, 0, [0, "#8d93b8"], [1, "#454a75"]), rim(1.06));
      form(
        c,
        fade(c, -14, -22, 14, 0, [0, "#f3e6f0"], [0.5, "#c5bfe0"], [1, "#7f86b8"]),
        rim(0.94),
        () => {
          for (let i = 1; i < 5; i++)
            ring(
              c,
              0,
              1,
              21 * (i / 5),
              25 * (i / 5),
              veil(i % 2 ? "#ffd9e4" : "#a8d8e8", 0.3),
              2.2,
            );
        },
      );
      c.restore();
      // the lower half, like a dish
      form(
        c,
        fade(c, 0, -6, 0, 6, [0, "#7d83aa"], [1, "#3c4068"]),
        () => {
          c.moveTo(-23, -4);
          c.bezierCurveTo(-20, 7, 20, 7, 23, -4);
          c.closePath();
        },
        () => {
          for (const k of [0.62, 0.82])
            curve(c, veil(DARK, 0.25), 0.8, -23 * k, -3, 0, 11 * k, 23 * k, -3);
        },
      );
      oval(c, 0, -4, 23, 4.6, "#9aa0c6");
      oval(
        c,
        0,
        -3.8,
        21,
        3.6,
        fade(c, -20, 0, 20, 0, [0, "#f1e2ec"], [0.6, "#bdb7da"], [1, "#8389bb"]),
      );
      pearl(c, 0, -10, 8);
      drift(c, sand, -2, 5, 27, 2);
      pearl(c, -17.5, 1.6, 3.4);
      pearl(c, 20, 2.6, 2.8);
      pearl(c, 26, 3.6, 1.9);
    },
    live(c, t) {
      glint(c, t, 0, -2.8, -13.2, 5);
      glint(c, t, 2, -18.6, 0.2, 2.8);
    },
  },
  // Golden arch
  4: {
    lit: ["#ffd587", 0.2],
    still(c, sand) {
      shadow(c, -21, 2.6, 9, 1);
      shadow(c, 21, 2.6, 9, 1);
      const arch = (dx) => () => {
        c.moveTo(-26 + dx, -26);
        c.arc(dx, -26, 26, Math.PI, TAU);
        c.lineTo(17 + dx, -26);
        c.arc(dx, -26, 17, TAU, Math.PI, true);
        c.closePath();
      };
      // the inside of the arch, turned a little away
      form(c, "#6f4526", arch(2.6));
      form(c, gilt(c, -26, -48, 26, -20), arch(0), () => {
        for (let i = 1; i < 12; i++) {
          const a = Math.PI + (i / 12) * Math.PI,
            far = (r) => [Math.cos(a) * r, -26 + Math.sin(a) * r];
          line(c, veil("#6b3f1c", 0.5), 0.7, far(16), far(27));
        }
        ring(c, 0, -26, 23.6, 23.6, veil("#fff3c4", 0.55), 0.9);
        ring(c, 0, -26, 19.2, 19.2, veil("#6b3f1c", 0.45), 0.9);
      });
      for (const x of [-21.5, 21.5]) {
        c.fillStyle = "#6f4526";
        c.fillRect(x + 1, -24, 6, 26);
        c.fillStyle = gilt(c, x - 4.5, 0, x + 4.5, 0);
        c.fillRect(x - 4, -23, 8, 25);
        for (const k of [-1.6, 0.6, 2.6])
          line(c, veil("#6b3f1c", 0.38), 0.6, [x + k, -21], [x + k, -2]);
        for (const [y, wide, tall] of [
          [-27, 6.4, 2.2],
          [-24.8, 5.2, 1.8],
          [-1.6, 5.4, 1.8],
          [0.2, 6.6, 3],
        ]) {
          c.fillStyle = gilt(c, x - wide, 0, x + wide, 0);
          c.fillRect(x - wide, y, wide * 2, tall);
          c.fillStyle = veil("#5a3418", 0.35);
          c.fillRect(x - wide, y + tall - 0.6, wide * 2, 0.6);
        }
      }
      // the keystone, with a star cut into it
      form(c, gilt(c, -6, -54, 6, -42), [
        [-6, -55],
        [6, -55],
        [4.2, -42],
        [-4.2, -42],
      ]);
      star(c, 0, -48.6, 3.8, "#8a5a2a");
      star(c, -0.3, -49, 3.2, "#fff3c9");
      drift(c, sand, -23, 4, 13, 3.4);
      drift(c, sand, 22, 4, 12, 2.4);
    },
    live(c, t) {
      glint(c, t, 0, -17.5, -44, 4.4, "#fff6d8");
      glint(c, t, 1, -23, -25.6, 3.4, "#fff6d8");
      glint(c, t, 2, 10, -49, 3.4, "#fff6d8");
    },
  },
  // Star coral
  5: {
    lit: ["#ff9885", 0.18],
    still(c, sand) {
      DOMES.forEach(([x, y, r], step) => {
        const color = ["#c9606f", "#d4705f", "#ec8574"][step];
        form(
          c,
          ball(c, color, x, y - r * 0.1, r * 1.15, 0.3),
          () => {
            c.moveTo(x - r * 0.86, 5);
            c.bezierCurveTo(
              x - r * 1.2,
              y - r * 0.2,
              x - r * 0.86,
              y - r * 0.98,
              x - r * 0.08,
              y - r,
            );
            c.bezierCurveTo(x + r * 0.8, y - r * 1.02, x + r * 1.2, y - r * 0.24, x + r * 0.86, 5);
          },
          () => {
            for (const p of POLYPS) {
              if (p.step !== step) continue;
              oval(c, p.x, p.y, p.r * 1.12, p.r * 1.04, veil("#7c2f4c", 0.36));
              star(c, p.x, p.y, p.r, veil("#ffe3c4", 0.42 + p.bend * 0.45), 6, 0.4, p.x);
            }
            // darker away from the moon and near the sand
            c.fillStyle = fade(
              c,
              x + r * 0.1,
              0,
              x + r,
              0,
              [0, veil(DARK, 0)],
              [1, veil(DARK, 0.34)],
            );
            c.fillRect(x - r * 1.2, y - r * 1.1, r * 2.4, r * 3);
            c.fillStyle = fade(c, 0, -9, 0, 5, [0, veil(DARK, 0)], [1, veil(DARK, 0.42)]);
            c.fillRect(x - r * 1.2, -9, r * 2.4, 14);
          },
        );
      });
      drift(c, sand, -10, 5, 22, 3);
      drift(c, sand, 17, 5, 16, 3.4);
    },
    live(c, t) {
      // a few open at a time, and shine
      POLYPS.forEach((p, k) => {
        // Only on the dome in front, where nothing hides them.
        if (p.step !== 2 || k % 7 !== 3) return;
        const open = Math.max(0, Math.sin(t * 0.7 + k * 1.7)) ** 2;
        if (open > 0.05) star(c, p.x, p.y, p.r * 1.15, veil("#fff6da", open * 0.9), 6, 0.4, p.x);
      });
    },
  },
  // Silver moon
  6: {
    lit: ["#d5edff", 0.3],
    still(c, sand) {
      shadow(c, 0, 3, 17, 1);
      // a stepped stone to stand on
      for (const [y, wide, tall] of [
        [-1.6, 14, 5],
        [-6, 9.5, 4.6],
      ]) {
        c.fillStyle = rounded(c, "#6f7ba6", -wide, wide);
        c.fillRect(-wide, y, wide * 2, tall);
        c.fillStyle = veil(LIGHT, 0.45);
        c.fillRect(-wide, y, wide * 2, 0.9);
      }
      c.save();
      c.translate(-1, -29.5);
      c.rotate(-0.5);
      c.beginPath();
      c.translate(1.4, 1.2);
      form(c, "#5f6e9c", () => crescent(c, 23, 18.6, 9.5));
      c.translate(-1.4, -1.2);
      form(
        c,
        fade(
          c,
          -20,
          -14,
          6,
          20,
          [0, "#ffffff"],
          [0.35, "#dbe9fb"],
          [0.7, "#a9bcdf"],
          [1, "#7f92c0"],
        ),
        () => crescent(c, 23, 18.6, 9.5),
        () => {
          for (const [x, y, r] of [
            [-16.5, -2, 2.5],
            [-13.5, 8.5, 1.9],
            [-14, -10, 1.5],
            [-6, 16.5, 1.6],
            [-18.5, 5, 1],
          ]) {
            oval(c, x, y, r, r, veil("#7486b8", 0.5));
            oval(c, x + r * 0.22, y + r * 0.24, r * 0.76, r * 0.74, veil("#e9f2ff", 0.6));
          }
          c.beginPath();
          crescent(c, 23, 18.6, 9.5);
          c.strokeStyle = veil("#ffffff", 0.65);
          c.lineWidth = 1.6;
          c.stroke();
        },
      );
      c.restore();
      drift(c, sand, -4, 5, 20, 3);
    },
    live(c, t) {
      // a small star on a thread from the upper horn
      const sway = Math.sin(t * 0.8) * 0.1;
      c.save();
      c.translate(3.9, -51.6);
      c.rotate(sway);
      line(c, veil("#d5edff", 0.7), 0.6, [0, 0], [0, 14]);
      star(c, 0, 18, 4.6, "#8fa3cf");
      star(c, -0.3, 17.7, 4, "#f3f8ff");
      c.restore();
      glint(c, t, 1, -20, -35, 4);
    },
  },
  // Crown of stars
  7: {
    lit: ["#ffe791", 0.26],
    still(c, sand) {
      shadow(c, 0, 3, 24, 1);
      c.save();
      c.rotate(-0.07);
      const tips = [
          [-27, -27],
          [-14.5, -33],
          [0, -36],
          [14.5, -33],
          [27, -27],
        ],
        front = (x, y) => y + 5 * Math.sqrt(Math.max(0, 1 - (x / 21) ** 2));
      // the far side of the band, seen over the near one
      oval(c, 0, -10, 21, 5.4, "#7a4c22");
      for (const [x, y] of [
        [-9, -29],
        [9, -29],
      ]) {
        shape(c, "#a06c30", [x * 0.4 - 5, -13], [x, y], [x * 1.5 + 5, -13]);
        oval(c, x, y, 1.7, 1.7, "#d8ac58");
      }
      form(
        c,
        gilt(c, -24, 0, 26, 0),
        () => {
          c.moveTo(-20, front(-20, -1));
          c.lineTo(...tips[0]);
          for (let i = 1; i < 5; i++) {
            const x = (i - 2.5) * 10.4;
            c.quadraticCurveTo(x - 1.5, front(x, -14), x, front(x, -15));
            c.quadraticCurveTo(x + 1.5, front(x, -14), ...tips[i]);
          }
          c.lineTo(20, front(20, -1));
          c.bezierCurveTo(12, 5.4, -12, 5.4, -20, front(-20, -1));
        },
        () => {
          for (const [y, color, width] of [
            [-9.4, veil("#6b3f1c", 0.5), 0.9],
            [-10.4, veil("#fff6cf", 0.8), 0.9],
            [-1.6, veil("#6b3f1c", 0.45), 0.9],
          ])
            line(
              c,
              color,
              width,
              ...Array.from({ length: 15 }, (_, i) => [(i - 7) * 3.1, front((i - 7) * 3, y)]),
            );
        },
      );
      // stones round the band
      for (const [x, color, r] of [
        [-15.5, "#e0637a", 1.9],
        [-8, "#6fc7e8", 1.7],
        [0, "#7d8cf0", 2.7],
        [8, "#6fc7e8", 1.7],
        [15.5, "#e0637a", 1.9],
      ]) {
        const y = front(x, -5.6);
        oval(c, x, y, r * 1.35, r * 1.35, "#8a5a2a");
        oval(c, x, y, r, r, ball(c, color, x, y, r, 0.8));
      }
      for (const [x, y] of tips) {
        star(c, x + 0.5, y - 0.5, 5.6, "#9a6a34");
        star(c, x, y - 1, 5.2, "#fff0b0");
        star(c, x - 0.3, y - 1.3, 2.7, "#ffffff");
      }
      c.restore();
      drift(c, sand, -8, 5.4, 26, 3.4);
      drift(c, sand, 15, 5.4, 17, 2.4);
    },
    live(c, t) {
      for (let k = 0; k < 5; k++) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 1.1 + k * 1.9);
        glow(
          c,
          [-29, -17, -2.6, 12.2, 25][k],
          [-26, -33, -37, -35, -30][k],
          9,
          "#fff0b0",
          pulse * 0.5,
        );
      }
      glint(c, t, 1, -0.8, -3.2, 3.6);
      glint(c, t, 3, -16, -2.6, 3);
      glint(c, t, 5, 14.6, -4.6, 3);
    },
  },
  // Little lighthouse
  9: {
    lit: ["#ffe9a8", 0.12],
    still(c, sand) {
      rock(c, ONE, 9, 1.5, 12, "#55608c", { seed: 5, flat: 0.55 });
      rock(c, ONE, -9, 2, 11, "#606b97", { seed: 2, flat: 0.5, growth: "#4c8f7c" });
      const wide = (y) => 6 + 4.6 * ((y + 37) / 37) ** 1.5;
      const tower = () => {
        c.moveTo(-6, -37);
        for (let y = -37; y <= 0; y += 3) c.lineTo(-wide(y), y);
        c.quadraticCurveTo(0, 3.4, wide(0), 0);
        for (let y = -1; y >= -37; y -= 3) c.lineTo(wide(y), y);
        c.closePath();
      };
      form(c, "#eef2f6", tower, () => {
        for (const y of [-27, -11]) {
          c.fillStyle = "#cf5a50";
          c.beginPath();
          c.moveTo(-14, y);
          c.quadraticCurveTo(0, y + 2.4, 14, y);
          c.lineTo(14, y + 8);
          c.quadraticCurveTo(0, y + 10.4, -14, y + 8);
          c.fill();
        }
        for (const y of [-33, -19, -5])
          curve(c, veil("#5b6690", 0.16), 0.5, -12, y, 0, y + 2.2, 12, y);
        c.fillStyle = fade(
          c,
          -10,
          0,
          10,
          0,
          [0, veil("#26305c", 0.22)],
          [0.26, veil("#ffffff", 0.1)],
          [0.5, veil("#26305c", 0.08)],
          [1, veil("#1a2350", 0.62)],
        );
        c.fillRect(-14, -38, 28, 42);
      });
      // a door and two windows
      form(c, "#5a3d3a", () => {
        c.moveTo(-3, 1.6);
        c.lineTo(-3, -3.6);
        c.arc(0, -3.6, 3, Math.PI, TAU);
        c.lineTo(3, 1.6);
      });
      oval(c, 1.7, -1.4, 0.5, 0.5, "#ffd98a");
      for (const [x, y] of [
        [-0.8, -15.5],
        [0.8, -31.4],
      ]) {
        c.fillStyle = "#4a3f5c";
        c.fillRect(x - 1.8, y - 2.5, 3.6, 5);
        c.fillStyle = "#ffe2a0";
        c.fillRect(x - 1.2, y - 1.9, 2.4, 3.8);
      }
      // the gallery
      c.fillStyle = rounded(c, "#4b5380", -9, 9);
      c.fillRect(-9, -39, 18, 2.4);
      shape(c, "#2f3560", [-7, -36.6], [7, -36.6], [5.6, -34.6], [-5.6, -34.6]);
      // the lamp room
      c.fillStyle = "#ffeeb8";
      c.fillRect(-4.8, -48, 9.6, 9);
      glow(c, 0, -43.6, 7, "#ffffff", 0.9);
      for (const x of [-4.8, -1.6, 1.6, 4.8]) line(c, "#3a4270", 0.8, [x, -48], [x, -39]);
      for (let x = -8.4; x <= 8.5; x += 2.8) line(c, "#6a74a4", 0.6, [x, -42.6], [x, -39]);
      line(c, "#8b95c2", 0.8, [-8.6, -42.6], [8.6, -42.6]);
      form(c, fade(c, -6, 0, 6, 0, [0, "#e47a6c"], [0.4, "#cf5a50"], [1, "#6d2f3c"]), () => {
        c.moveTo(-6.6, -47.6);
        c.bezierCurveTo(-5.6, -53, -2.4, -54.5, 0, -54.8);
        c.bezierCurveTo(2.4, -54.5, 5.6, -53, 6.6, -47.6);
        c.closePath();
      });
      line(c, "#8b95c2", 0.8, [0, -54.6], [0, -59]);
      oval(c, 0, -56, 1.2, 1.2, "#c9d2ee");
      rock(c, ONE, -2, 4.2, 6, "#6b76a2", { seed: 8, flat: 0.5 });
      drift(c, sand, 12, 5, 17, 3);
      drift(c, sand, -14, 5, 14, 2.4);
    },
    live(c, t) {
      glow(c, 0, -43.6, 26 + 2 * Math.sin(t * 1.3), "#ffe9a8", 0.5);
      // Its beam goes round, so it is long when it points along the glass and short otherwise.
      const turn = Math.cos(t * 0.45);
      for (const side of [-1, 1]) {
        const reach = side * turn * 62,
          strength = 0.26 * Math.abs(turn);
        if (Math.abs(reach) < 8) continue;
        shape(
          c,
          fade(c, 0, 0, reach, 0, [0, veil("#fff0bd", strength)], [1, veil("#fff0bd", 0)]),
          [side * turn * 4, -45],
          [reach, -53],
          [reach, -35],
          [side * turn * 4, -42],
        );
      }
    },
  },
  // Rowing boat
  10: {
    lit: ["#c98f6a", 0.12],
    still(c, sand) {
      shadow(c, 0, 3.4, 31, 1);
      c.save();
      c.translate(0, 1);
      c.rotate(-0.1);
      // inside it: the far wall, its ribs, the floor and two seats
      form(c, "#4d3130", [...run(near), ...run(far, 1, 0)], () => {
        for (let u = 0.12; u < 1; u += 0.12) {
          const [x, y] = far(u);
          line(c, "#7c533f", 1.3, [x, y], [x - 1.5, y + 9]);
        }
      });
      for (const u of [0.38, 0.68]) {
        const [x0, y0] = far(u),
          [x1, y1] = near(u - 0.02);
        plank(c, "#a8744f", 4, [x0, y0 + 2.6], [x1, y1 + 1.4]);
      }
      plank(c, "#a87a55", 1.8, ...run(far));
      // the near side: planks laid one over another, the top one painted
      form(c, "#8a5a40", [...run(near), ...run(keel, 1, 0)], () => {
        const row = (k) => run((u) => near(u).map((v, i) => v + (keel(u)[i] - v) * k));
        shape(c, "#5f9aa0", ...row(0), ...row(0.27).reverse());
        for (const k of [0.27, 0.52, 0.77]) {
          line(c, veil(DARK, 0.42), 1.1, ...row(k));
          line(c, veil(LIGHT, 0.2), 0.6, ...row(k + 0.05));
        }
        const rand = rng(41);
        for (let k = 0; k < 26; k++) {
          const u = 0.08 + rand() * 0.86,
            v = 0.32 + rand() * 0.62,
            [x, y] = near(u).map((n, i) => n + (keel(u)[i] - n) * v);
          line(c, veil(DARK, 0.18), 0.5, [x, y], [x + 2 + rand() * 4, y + 0.3]);
        }
        // where paint has come off
        for (const [u, v] of [
          [0.22, 0.13],
          [0.57, 0.18],
          [0.84, 0.1],
        ]) {
          const [x, y] = near(u).map((n, i) => n + (keel(u)[i] - n) * v);
          oval(c, x, y, 2.2, 0.8, "#8a6a55", 0.1);
        }
        c.fillStyle = fade(c, 0, -12, 0, 6, [0, veil(DARK, 0)], [1, veil(DARK, 0.45)]);
        c.fillRect(-40, -24, 80, 34);
      });
      plank(c, "#c08c62", 2.4, ...run(near));
      plank(c, "#c08c62", 2.6, [-35, -22.4], [-30.5, -11.5]);
      // an oar over the side
      plank(c, "#d3a274", 1.7, [-7, -22], [24, 2.6]);
      form(c, fade(c, 20, 0, 32, 8, [0, "#e0b487"], [1, "#94664a"]), () => {
        c.moveTo(21.5, 0.8);
        c.quadraticCurveTo(28, 1.6, 33, 7.4);
        c.quadraticCurveTo(31.6, 9.4, 29.6, 9.4);
        c.quadraticCurveTo(23.4, 6.6, 21, 2.4);
      });
      c.restore();
      drift(c, sand, -14, 5.4, 25, 5);
      drift(c, sand, 12, 6, 22, 3);
    },
  },
  // Paper lanterns
  11: {
    lit: ["#ffb07a", 0.1],
    still(c, sand) {
      for (const [side, lean] of [
        [-28, -1],
        [28, 1],
      ]) {
        shadow(c, side, 2.6, 6, 1);
        const at = (y) => side + (lean * -y) / 34;
        plank(c, "#a58d63", 2.6, [at(3), 3], [at(-51), -51]);
        for (const y of [-9, -21, -33, -45]) {
          line(c, "#5e4c38", 0.8, [at(y) - 1.3, y], [at(y) + 1.2, y]);
          line(c, veil(LIGHT, 0.4), 0.5, [at(y) - 1.2, y + 0.8], [at(y) + 0.6, y + 0.8]);
        }
        line(c, "#d9c79c", 0.7, [at(-47.6) - 1.5, -47], [at(-47.6) + 1.5, -48.2]);
        drift(c, sand, side, 4.6, 9, 3.4);
      }
      curve(c, "#cdb88c", 0.9, -29.4, -47.6, 0, -42.4, 29.4, -47.6);
    },
    live(c, t) {
      pool(c, 3, 34, "#ffb07a", 0.5);
      LANTERNS.forEach(({ x, y, wide, tall, color }, k) => {
        glow(c, x, y, 19, color, 0.4 + 0.05 * Math.sin(t * 1.7 + k * 2));
        c.save();
        // It hangs from the string.
        const top = -45 - (x / 29) ** 2 * 2.4;
        c.translate(x, top);
        c.rotate(Math.sin(t * 0.9 + k * 1.3) * 0.07);
        const mid = y - top;
        line(c, "#cdb88c", 0.7, [0, 0], [0, mid - tall]);
        const g = c.createRadialGradient(0, mid + tall * 0.15, 0, 0, mid, Math.max(wide, tall));
        g.addColorStop(0, "#fff8dc");
        g.addColorStop(0.45, up(color, 0.12));
        g.addColorStop(1, down(color, 0.24));
        oval(c, 0, mid, wide, tall, g);
        // paper stretched over thin hoops
        for (const v of [-0.6, -0.2, 0.2, 0.6]) {
          const half = wide * Math.sqrt(1 - v * v);
          curve(
            c,
            veil("#7c3b34", 0.3),
            0.5,
            -half,
            mid + v * tall,
            0,
            mid + v * tall + 1.5,
            half,
            mid + v * tall,
          );
        }
        c.fillStyle = "#4b3a48";
        c.fillRect(-wide * 0.42, mid - tall - 0.8, wide * 0.84, 1.7);
        c.fillRect(-wide * 0.42, mid + tall - 0.9, wide * 0.84, 1.7);
        line(c, down(color, 0.12), 1.1, [0, mid + tall + 0.8], [0, mid + tall + 5]);
        c.restore();
      });
    },
  },
  // Stone lantern
  12: {
    lit: ["#ffe6a0", 0.1],
    still(c, sand) {
      const stone = "#8d99bd",
        slab = (y, top, low, tall, tone = stone) => {
          form(c, rounded(c, tone, -Math.max(top, low), Math.max(top, low)), [
            [-top, y],
            [top, y],
            [low, y + tall],
            [-low, y + tall],
          ]);
          line(c, veil(LIGHT, 0.4), 0.7, [-top + 0.4, y + 0.4], [top * 0.5, y + 0.4]);
        };
      shadow(c, 0, 3, 18, 1);
      slab(-1.6, 13, 14.5, 5.4, down(stone, 0.1));
      slab(-5, 9, 10.4, 3.6);
      // the post
      form(c, rounded(c, stone, -5, 5), () => {
        c.moveTo(-5.4, -4.6);
        c.quadraticCurveTo(-3.4, -12, -4.8, -20);
        c.lineTo(4.8, -20);
        c.quadraticCurveTo(3.4, -12, 5.4, -4.6);
      });
      slab(-13.6, 5.2, 5.2, 2.4);
      slab(-24, 11.6, 7, 4.4);
      // the light, behind a round window and two narrow ones
      slab(-36, 8, 8.6, 12);
      oval(c, 0, -30, 4.7, 4.7, "#4f5a84");
      oval(c, 0, -30, 3.9, 3.9, "#ffe6a0");
      line(c, "#56618c", 0.9, [0, -34], [0, -26]);
      line(c, "#56618c", 0.9, [-4, -30], [4, -30]);
      for (const x of [-6.7, 6.7]) {
        c.fillStyle = "#e9c987";
        c.fillRect(x - 0.6, -33, 1.2, 6);
      }
      // the roof, turned up at the corners
      form(
        c,
        fade(c, -16, -48, 14, -34, [0, up(stone, 0.36)], [0.5, stone], [1, down(stone, 0.45)]),
        () => {
          c.moveTo(-20.5, -39.4);
          c.quadraticCurveTo(-9, -40, -3.4, -49);
          c.lineTo(3.4, -49);
          c.quadraticCurveTo(9, -40, 20.5, -39.4);
          c.quadraticCurveTo(16, -34.4, 11, -35);
          c.quadraticCurveTo(0, -33.6, -11, -35);
          c.quadraticCurveTo(-16, -34.4, -20.5, -39.4);
        },
        () => {
          for (const x of [-8, 0, 8])
            curve(c, veil(DARK, 0.2), 0.7, x * 0.3, -49, x * 0.55, -41, x * 1.4, -34);
          c.fillStyle = fade(c, 0, -38, 0, -34, [0, veil(DARK, 0)], [1, veil(DARK, 0.4)]);
          c.fillRect(-22, -38, 44, 5);
        },
      );
      const rand = rng(12);
      // moss where the rain would gather
      for (let k = 0; k < 34; k++) {
        const u = rand(),
          x = -19 + u * 17,
          y = -39.6 - 9 * Math.max(0, (u - 0.32) / 0.68) ** 1.7;
        oval(
          c,
          x,
          y + rand() * 1.4,
          1 + rand() * 0.9,
          0.8 + rand() * 0.5,
          blend("#4c8a68", LIGHT, rand() * 0.2),
        );
      }
      for (let k = 0; k < 9; k++)
        oval(c, -13 + rand() * 9, -1.4 + rand(), 1.3, 0.8, blend("#4c8a68", LIGHT, rand() * 0.2));
      for (let k = 0; k < 40; k++)
        oval(
          c,
          (rand() * 2 - 1) * 4.6,
          -20 + rand() * 20,
          0.4,
          0.35,
          veil(k % 2 ? LIGHT : DARK, 0.25),
        );
      // the jewel on top
      form(c, ball(c, stone, 0, -52, 4), () => {
        c.moveTo(-2.6, -49);
        c.bezierCurveTo(-5, -53, -1.4, -54, 0, -57.4);
        c.bezierCurveTo(1.4, -54, 5, -53, 2.6, -49);
        c.closePath();
      });
      drift(c, sand, -8, 5.4, 18, 3.4);
      drift(c, sand, 11, 5.4, 13, 2.4);
    },
    live(c, t) {
      const flicker = 0.42 + 0.05 * Math.sin(t * 2.1) + 0.04 * Math.sin(t * 5.3);
      glow(c, 0, -30, 25, "#ffe0a0", flicker);
      pool(c, 3.6, 30, "#ffe0a0", flicker);
    },
  },
  // Treasure chest
  13: {
    lit: ["#ffd36b", 0.2],
    still(c, sand) {
      const wood = "#8a5636",
        brass = "#d3a24e";
      shadow(c, 0, 3, 24, 1);
      // the lid, open towards the back
      form(c, down(wood, 0.35), () => {
        c.moveTo(-20.5, -19);
        c.lineTo(-21.5, -31);
        c.bezierCurveTo(-19, -41, 19, -41, 21.5, -31);
        c.lineTo(20.5, -19);
      });
      form(
        c,
        fade(c, 0, -37, 0, -19, [0, "#6a3347"], [1, "#3a1c31"]),
        () => {
          c.moveTo(-17.5, -19);
          c.lineTo(-18.4, -30.4);
          c.bezierCurveTo(-16, -37.6, 16, -37.6, 18.4, -30.4);
          c.lineTo(17.5, -19);
        },
        () => glow(c, 0, -19, 19, "#ffc75e", 0.55),
      );
      c.strokeStyle = brass;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(-20.4, -20);
      c.lineTo(-21.3, -31);
      c.bezierCurveTo(-19, -40.6, 19, -40.6, 21.3, -31);
      c.lineTo(20.4, -20);
      c.stroke();
      // what is in it
      form(c, "#b9812f", () => {
        c.moveTo(-18, -14);
        c.bezierCurveTo(-15, -22, -6, -26.5, 1, -26);
        c.bezierCurveTo(9, -25.5, 15, -21, 18, -14);
      });
      const rand = rng(13);
      for (let row = 0; row < 5; row++)
        for (let k = 0; k < 9 - row; k++) {
          const x = (k - (8 - row) / 2) * 4.1 + rand() * 1.6 - 0.8;
          coin(c, x, -23.8 + row * 2.1 + (x / 17) ** 2 * 5, 2.7, rand() - 0.5);
        }
      shape(c, "#5fd0c4", [-9, -26.6], [-6, -28.4], [-3, -26.6], [-3.8, -23.4], [-8.2, -23.4]);
      shape(c, "#c5fff2", [-8, -26.4], [-6, -27.6], [-5.2, -26.4], [-6.6, -24.2]);
      pearl(c, 6.5, -26, 2.6);
      oval(c, 11.5, -21.6, 2.2, 2.2, ball(c, "#e0637a", 11.5, -21.6, 2.2, 0.7));
      // the box
      form(
        c,
        fade(c, -20, 0, 20, 0, [0, up(wood, 0.16)], [0.4, wood], [1, down(wood, 0.42)]),
        [
          [-20.5, -17],
          [20.5, -17],
          [19, 3],
          [-19, 3],
        ],
        () => {
          for (const y of [-10.6, -4.2]) {
            line(c, veil(DARK, 0.45), 0.9, [-21, y], [21, y]);
            line(c, veil(LIGHT, 0.16), 0.6, [-21, y + 0.9], [21, y + 0.9]);
          }
          for (let k = 0; k < 22; k++) {
            const x = -19 + rand() * 36,
              y = -16 + rand() * 18;
            line(c, veil(DARK, 0.2), 0.5, [x, y], [x + 2 + rand() * 4, y + 0.2]);
          }
          c.fillStyle = veil(DARK, 0.28);
          c.fillRect(-21, -15.6, 42, 1.6);
        },
      );
      for (const x of [-15.4, 15.4]) {
        c.fillStyle = gilt(c, x - 3, 0, x + 3, 0);
        c.fillRect(x - 2.2, -17, 4.4, 20);
        for (const y of [-13, -7.4, -1.6]) {
          oval(c, x, y, 0.8, 0.8, "#6b4320");
          oval(c, x - 0.2, y - 0.2, 0.45, 0.45, "#fff0bd");
        }
      }
      c.fillStyle = gilt(c, -21, -18, 21, -15);
      c.fillRect(-21.2, -18, 42.4, 2.4);
      // the lock
      form(c, gilt(c, -4, -16, 4, -7), () => {
        c.moveTo(-4, -16.4);
        c.lineTo(4, -16.4);
        c.lineTo(4, -10.4);
        c.quadraticCurveTo(0, -5.6, -4, -10.4);
      });
      oval(c, 0, -12.8, 1.1, 1.1, "#3f2714");
      shape(c, "#3f2714", [-0.5, -12.6], [0.5, -12.6], [0.9, -9.4], [-0.9, -9.4]);
      // a string of pearls over the edge
      for (let i = 0; i < 12; i++) {
        const u = i / 11,
          x = -13.4 + u * 9.6,
          y = -18.8 + Math.sin(u * Math.PI) * 8;
        oval(c, x, y, 1.2, 1.2, "#b7a9c4");
        oval(c, x - 0.2, y - 0.2, 0.9, 0.9, "#fff4e6");
      }
      drift(c, sand, -13, 5.4, 19, 4.4);
      drift(c, sand, 14, 5.6, 17, 2.6);
      coin(c, 26, 3.4, 2.7, 0.1);
      coin(c, -26, 4, 2.4, -0.2);
      coin(c, 22, 5, 2.5, -0.1);
    },
    live(c, t) {
      glow(c, 0, -24, 24, "#ffd36b", 0.24 + 0.05 * Math.sin(t * 1.1));
      glint(c, t, 0, -11, -23, 4.4, "#fff6d8");
      glint(c, t, 1, 3.5, -25.4, 4, "#fff6d8");
      glint(c, t, 2, 13, -18.6, 3.4, "#fff6d8");
    },
  },  // Sundial
  14: {
    lit: ["#ffc98a", 0.2],
    still(c, sand) {
      const stone = "#8f93b4",
        brass = "#cf9a4c";
      shadow(c, 0, 3, 21, 1);
      // two steps and a pillar
      for (const [y, wide, tall] of [
        [3, 18, 4.5],
        [-1.5, 13.5, 4],
      ]) {
        c.fillStyle = rounded(c, stone, -wide, wide);
        c.beginPath();
        c.roundRect(-wide, y - tall, wide * 2, tall, 1.2);
        c.fill();
        line(c, veil(LIGHT, 0.35), 0.7, [-wide + 1, y - tall + 0.5], [wide - 1, y - tall + 0.5]);
      }
      form(c, rounded(c, stone, -8, 8), () => {
        c.moveTo(-8, -5.5);
        c.quadraticCurveTo(-4.6, -9, -4.8, -17);
        c.quadraticCurveTo(-4.8, -24, -8.5, -27);
        c.lineTo(8.5, -27);
        c.quadraticCurveTo(4.8, -24, 4.8, -17);
        c.quadraticCurveTo(4.6, -9, 8, -5.5);
      });
      // the dial, seen a little from above
      oval(c, 0, -28, 21, 7.4, down(brass, 0.4));
      oval(c, 0, -29.6, 21, 7.4, gilt(c, -21, -34, 21, -26));
      oval(c, 0, -29.6, 17.6, 5.9, up(stone, 0.22));
      // the hours: pink where the day begins, and dark at the other end
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.06 + i * 0.11),
          x = Math.cos(a),
          y = Math.sin(a);
        line(c, blend("#4a4180", "#e0736f", i / 8), 1.2, [x * 12.6, -29.6 + y * 4.1], [x * 16.4, -29.6 + y * 5.4]);
      }
      // the arm, and its shadow
      shape(c, veil(DARK, 0.4), [-1, -30.6], [13, -28.6], [2, -28.4]);
      form(c, gilt(c, -7, -48, 6, -28), () => {
        c.moveTo(-8.5, -30.4);
        c.lineTo(7.5, -48);
        c.quadraticCurveTo(4.6, -38, 7, -29);
        c.closePath();
      });
      line(c, "#fff0bd", 0.8, [-8, -31], [7.2, -47.4]);
      drift(c, sand, -11, 5.6, 16, 3.8);
      drift(c, sand, 13, 5.6, 14, 2.6);
    },
    live(c, t) {
      // Seven small suns go over it, and there is always one up.
      for (let i = 0; i < 7; i++) {
        const u = (i - 3) / 3,
          on = Math.max(0, 1 - Math.abs(((t * 0.4) % 7) - i - 0.5)),
          x = u * 24,
          y = -56 + u * u * 15;
        oval(c, x, y, 1.1, 1.1, veil("#ffe6a8", 0.45));
        if (on < 0.03) continue;
        glow(c, x, y, 11, "#ffc98a", 0.5 * on);
        oval(c, x, y, 1.2 + on * 1.4, 1.2 + on * 1.4, veil("#fff3b0", on));
      }
    },
  },
};

// The parts that stand still, for each kind, size and color of sand
const kept = new Map();
const ROOM = { left: 48, top: 66, wide: 96, tall: 82 };
function picture(n, dots, sand) {
  const key = `${n} ${dots} ${sand}`;
  if (!kept.has(key)) {
    // A window that keeps changing size must not keep them all.
    if (kept.size > 60) kept.clear();
    kept.set(
      key,
      painting(ROOM.wide * dots, ROOM.tall * dots, (c) => {
        c.scale(dots, dots);
        c.translate(ROOM.left, ROOM.top);
        ORNAMENTS[n].still(c, sand);
      }),
    );
  }
  return kept.get(key);
}

// One ornament on the sand, where the canvas has its 0,0. `dots` is how many there are to one of
// its units, and `water` the water whose scenery it stands in.
export function paintOrnament(c, n, t, water, dots) {
  const { lit, live } = ORNAMENTS[n];
  glow(c, 0, -12, 54, ...lit);
  c.drawImage(
    picture(n, dots, blend(water.bed, water.sky[2], 0.16)),
    -ROOM.left,
    -ROOM.top,
    ROOM.wide,
    ROOM.tall,
  );
  live?.(c, t);
}

import { rng, TAU } from "./util.js";

/* ---------- Brushes for tank scenery ---------- */
// Moonlight comes from the upper left, so that side of everything is lighter.
// Colours are #rrggbb. `s` is the size of the scene, as in tank-scenes.js.

const channels = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
const pair = (n) =>
  Math.round(Math.max(0, Math.min(255, n)))
    .toString(16)
    .padStart(2, "0");
// Like mix() in util.js, but the answer can be blended again
export const blend = (a, b, t) => {
  const to = channels(b);
  return (
    "#" +
    channels(a)
      .map((v, i) => pair(v + (to[i] - v) * t))
      .join("")
  );
};
// The same colour, see-through. Strength goes from 0 to 1.
export const veil = (color, strength) => color + pair(strength * 255);

const LIGHT = "#e2f0ff",
  DARK = "#040a1e";

/* ----- strokes ----- */
export const oval = (c, x, y, a, b, color, turn = 0) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, a, b, turn, 0, TAU);
  c.fill();
};
export const ring = (c, x, y, a, b, color, width, turn = 0) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.ellipse(x, y, a, b, turn, 0, TAU);
  c.stroke();
};
export const shape = (c, color, ...points) => {
  c.fillStyle = color;
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.fill();
};
export const line = (c, color, width, ...points) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.stroke();
};
export const curve = (c, color, width, x0, y0, x1, y1, x2, y2) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x0, y0);
  c.quadraticCurveTo(x1, y1, x2, y2);
  c.stroke();
};
export const glow = (c, x, y, r, color, strength) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, veil(color, strength));
  g.addColorStop(0.4, veil(color, strength * 0.42));
  g.addColorStop(1, veil(color, 0));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};
// A straight gradient. Stops are [place, color].
export const fade = (c, x0, y0, x1, y1, ...stops) => {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
};
// A smooth closed outline around points
export const blob = (c, points) => {
  const n = points.length,
    middle = (k) => {
      const [a, b] = points[k % n],
        [x, y] = points[(k + 1) % n];
      return [(a + x) / 2, (b + y) / 2];
    };
  c.moveTo(...middle(n - 1));
  points.forEach((p, k) => c.quadraticCurveTo(...p, ...middle(k)));
  c.closePath();
};
// Fill an outline, then paint light and marks that stay inside it. The outline is a list of
// points, or a function that draws one.
export const form = (c, fill, outline, inside) => {
  c.save();
  c.beginPath();
  if (typeof outline === "function") outline();
  else for (const [x, y] of outline) c.lineTo(x, y);
  c.fillStyle = fill;
  c.fill();
  if (inside) {
    c.clip();
    inside();
  }
  c.restore();
};
export function painting(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  draw(canvas.getContext("2d"));
  return canvas;
}
// Out of focus, for the furthest things: painted small, then stretched back over the scene.
export const distant = (c, s, softness, draw) => {
  const { w, h, u } = s,
    small = 1 / (softness * u),
    picture = painting(w * small, h * small, (far) => {
      far.scale(small, small);
      draw(far);
    });
  c.imageSmoothingQuality = "high";
  c.drawImage(picture, 0, 0, w, h);
};
// Water between the eye and whatever is already painted, thicker towards the bottom
export const haze = (c, s, strength, top = 0.3) => {
  const color = blend(s.water.water[0], s.water.water[1], 0.6);
  c.fillStyle = fade(
    c,
    0,
    s.h * top,
    0,
    s.h * 0.92,
    [0, veil(color, 0)],
    [1, veil(color, strength)],
  );
  c.fillRect(0, s.h * top, s.w, s.h * (1 - top));
};

/* ----- the ground ----- */
// The top of the sand. It stays above where crabs walk and crumbs land.
export const ground = (w, h, x) => {
  const q = x / w;
  return h * (0.892 + 0.008 * Math.sin(q * 5.2) - 0.1 * (q - 0.5) ** 2);
};
export const overSand = (c, s, down = 0) => {
  c.moveTo(0, s.h);
  for (let x = 0; x < s.w + 5; x += 5) c.lineTo(x, ground(s.w, s.h, x) + down);
  c.lineTo(s.w + 5, s.h);
  c.closePath();
};
export const sand = (c, s, color) => {
  const { w, h, u } = s,
    rand = rng(271);
  form(c, color, () => overSand(c, s));
  // Everything below keeps inside the sand by itself. Clipping this many marks is slow.
  // ridges the water has left, closer together further off
  for (let row = 0; row < 9; row++) {
    const share = ((row + 0.6) / 9) ** 1.35,
      near = 0.45 + share;
    for (let x = -30 * u * rand(); x < w; x += (30 + rand() * 80) * u * near) {
      const long = (12 + rand() * 24) * u * near,
        y = ground(w, h, x) + h * 0.12 * share + (6 + rand() * 2) * u * near,
        bow = (2 + rand() * 3) * u * near;
      curve(c, veil(DARK, 0.09), 1.5 * u * near, x, y, x + long / 2, y - bow, x + long, y);
      const up = y - 1.1 * u * near;
      curve(c, veil(LIGHT, 0.06), 0.9 * u * near, x, up, x + long / 2, up - bow, x + long, up);
    }
  }
  // grains
  for (let k = 0; k < (w / u) * 1.7; k++) {
    const x = rand() * w,
      y = ground(w, h, x) + u + rand() * h * 0.13,
      size = (0.3 + rand() * 0.55) * u;
    c.fillStyle = k % 3 ? veil(LIGHT, 0.07 + rand() * 0.16) : veil(DARK, 0.25);
    c.fillRect(x, y, size, size * 0.8);
  }
  // moonlight along the edge
  c.strokeStyle = veil(LIGHT, 0.13);
  c.lineWidth = 1.1 * u;
  c.beginPath();
  for (let x = 0; x < w + 5; x += 5) c.lineTo(x, ground(w, h, x) + 0.6 * u);
  c.stroke();
};
export const bankTop = (s, top, rise, k) => (x) => {
  const q = x / s.w,
    y =
      Math.sin(q * 6 + k) * 0.6 +
      Math.sin(q * 13 + k * 2) * 0.25 +
      Math.sin(q * 41 + k * 5) * 0.07 +
      Math.sin(q * 97 + k) * 0.03 +
      (2 * q - 1) ** 2 * 1.5;
  return s.h * top - rise * s.u * y;
};
// A far bank, higher towards the sides. It has humps and hollows, and a light along its edge.
export const bank = (c, s, color, top, rise, k) => {
  const { w, h, u } = s,
    at = bankTop(s, top, rise, k),
    rand = rng(Math.round(k * 31 + top * 100)),
    along = (down = 0) => {
      for (let x = 0; x < w + 4; x += 4) c.lineTo(x, at(x) + down);
    };
  form(
    c,
    fade(
      c,
      0,
      h * top - rise * 2 * u,
      0,
      h * 0.93,
      [0, blend(color, LIGHT, 0.07)],
      [1, blend(color, DARK, 0.16)],
    ),
    () => {
      c.moveTo(0, h);
      along();
      c.lineTo(w + 4, h);
      c.closePath();
    },
  );
  for (let j = 0; j < (w / u) * 0.16; j++) {
    const x = rand() * w,
      wide = (10 + rand() * 30) * u,
      y = Math.max(at(x - wide), at(x), at(x + wide)) + (3 + rand() ** 1.4 * 60) * u + wide * 0.1;
    oval(c, x + wide * 0.25, y + 2.4 * u, wide, wide * 0.17, veil(DARK, 0.07), 0.08);
    oval(c, x, y, wide * 0.8, wide * 0.1, veil(LIGHT, 0.035), 0.05);
  }
  c.strokeStyle = veil(LIGHT, 0.1);
  c.lineWidth = 0.9 * u;
  c.beginPath();
  along(0.5 * u);
  c.stroke();
};

/* ----- stone, wood and rope ----- */
const shadow = (c, x, y, a, u) => {
  oval(c, x + a * 0.08, y, a * 1.12, a * 0.2 + u, veil(DARK, 0.2));
  oval(c, x + a * 0.04, y, a * 0.98, a * 0.13 + u * 0.5, veil(DARK, 0.26));
};
export { shadow };
// A boulder resting at x, y. `growth` is the colour of the weed on top, if there is any.
export function rock(c, s, x, y, size, color, { growth, seed = 1, flat = 0.72 } = {}) {
  const { u } = s,
    rand = rng(Math.round(x / u) + seed * 37),
    points = [];
  for (let k = 0; k < 13; k++) {
    const a = Math.PI + (k / 12) * Math.PI,
      far = 0.9 + rand() * 0.2;
    points.push([x + Math.cos(a) * size * far, y + Math.sin(a) * size * flat * far]);
  }
  points.push(
    [x + size * 0.86, y + size * 0.16],
    [x, y + size * 0.24],
    [x - size * 0.86, y + size * 0.16],
  );
  shadow(c, x, y + size * 0.14, size, u);
  const top = y - size * flat;
  form(
    c,
    fade(
      c,
      x - size * 0.5,
      top,
      x + size * 0.45,
      y + size * 0.2,
      [0, blend(color, LIGHT, 0.26)],
      [0.42, color],
      [1, blend(color, DARK, 0.5)],
    ),
    () => blob(c, points),
    () => {
      // broken faces
      const ridge = [x + (rand() - 0.35) * size * 0.4, y - size * flat * (0.5 + rand() * 0.2)];
      shape(
        c,
        veil(DARK, 0.17),
        [x + size * 0.2, top - u],
        ridge,
        [x + size * 0.34, y + size * 0.3],
        [x + size * 1.3, y + size * 0.3],
        [x + size * 1.3, top],
      );
      shape(c, veil(LIGHT, 0.055), [x - size * 0.5, top - size * 0.1], ridge, [
        x + size * 0.2,
        top - u,
      ]);
      shape(
        c,
        veil(DARK, 0.1),
        [x - size * 1.2, y - size * 0.1],
        [x - size * 0.4, y - size * 0.16],
        ridge,
        [x + size * 0.34, y + size * 0.4],
        [x - size, y + size * 0.4],
      );
      for (let k = 0; k < 2 + size / (9 * u); k++) {
        const a = x + (rand() - 0.6) * size * 1.3,
          b = y - rand() * size * flat * 0.8;
        line(
          c,
          veil(DARK, 0.2),
          0.55 * u,
          [a, b],
          [a + size * 0.12, b + size * 0.13],
          [a + size * (0.1 + rand() * 0.16), b + size * 0.3],
        );
      }
      for (let k = 0; k < Math.min(90, (size / u) * 2.6); k++) {
        const dot = (0.3 + rand() * 0.8) * u;
        oval(
          c,
          x + (rand() * 2 - 1) * size,
          y - rand() * size * flat * 1.05,
          dot,
          dot * 0.7,
          k % 2 ? veil(LIGHT, 0.09) : veil(DARK, 0.16),
        );
      }
      if (growth)
        for (let k = 0; k < (size / u) * 3; k++) {
          const a = -0.12 - rand() * 2.7,
            in_ = 1.02 - rand() ** 2 * 0.3;
          oval(
            c,
            x + Math.cos(a) * size * in_,
            y + Math.sin(a) * size * flat * in_,
            (0.8 + rand() * 1.5) * u,
            (0.6 + rand()) * u,
            blend(growth, k % 3 ? DARK : LIGHT, 0.12 + rand() * 0.12),
          );
        }
    },
  );
}
// Pebbles in the sand, in loose drifts
export function stones(c, s, count, color, size = 1) {
  const { w, h, u, water } = s,
    rand = rng(77);
  for (let k = 0; k < (count * w) / (300 * u); k++) {
    const drift = rand() * w;
    for (let j = 0; j < 1 + rand() * 3.4; j++) {
      const x = drift + (rand() - 0.5) * 26 * u,
        down = rand(),
        a = (0.7 + rand() * 2.1) * u * size * (0.65 + down * 0.6),
        y = ground(w, h, x) + 4 * u + down * h * 0.095,
        tint = blend(water.bed, color, 0.12 + rand() * 0.3),
        turn = (rand() - 0.5) * 0.5;
      oval(c, x + a * 0.2, y + a * 0.34, a * 1.06, a * 0.5, veil(DARK, 0.24), turn);
      oval(c, x, y, a, a * 0.62, tint, turn);
      oval(c, x - a * 0.24, y - a * 0.2, a * 0.5, a * 0.2, veil(LIGHT, 0.17), turn);
    }
  }
}
// A timber standing from top to bottom, with its grain
export function post(c, s, x, top, bottom, wide, color, seed = 1) {
  const { u } = s,
    rand = rng(seed * 53);
  form(
    c,
    fade(
      c,
      x,
      0,
      x + wide,
      0,
      [0, blend(color, LIGHT, 0.1)],
      [0.2, blend(color, LIGHT, 0.17)],
      [0.55, color],
      [1, blend(color, DARK, 0.42)],
    ),
    () => c.rect(x, top, wide, bottom - top),
    () => {
      for (let k = 0; k < wide / u + 1; k++) {
        const at = x + rand() * wide,
          long = (bottom - top) * (0.15 + rand() * 0.6),
          from = top + rand() * (bottom - top - long);
        curve(
          c,
          k % 3 ? veil(DARK, 0.2) : veil(LIGHT, 0.07),
          0.55 * u,
          at,
          from,
          at + (rand() - 0.5) * 2.4 * u,
          from + long / 2,
          at,
          from + long,
        );
      }
      for (let k = 0; k < (bottom - top) / (75 * u); k++) {
        const kx = x + wide * (0.25 + rand() * 0.5),
          ky = top + rand() * (bottom - top);
        oval(c, kx, ky, wide * 0.14, wide * 0.24, veil(DARK, 0.26));
        ring(c, kx, ky, wide * 0.24, wide * 0.4, veil(DARK, 0.15), 0.5 * u);
      }
    },
  );
}
// Rope along a curve, with its twist
export const rope = (c, color, width, x0, y0, x1, y1, x2, y2) => {
  curve(c, blend(color, DARK, 0.3), width, x0, y0, x1, y1, x2, y2);
  c.save();
  c.setLineDash([width * 0.55, width * 0.9]);
  c.lineCap = "butt";
  c.strokeStyle = blend(color, LIGHT, 0.12);
  c.lineWidth = width * 0.62;
  c.beginPath();
  c.moveTo(x0, y0);
  c.quadraticCurveTo(x1, y1, x2, y2);
  c.stroke();
  c.setLineDash([]);
  c.restore();
};
// Courses of cut stone over a box. Meant to be painted inside a form.
export function masonry(c, s, x, y, wide, tall, course, strength, seed = 1) {
  const { u } = s,
    rand = rng(seed * 97),
    joint = 0.6 * u;
  for (let row = 0, b = y; b < y + tall; row++, b += course)
    for (let a = x - (row % 2 ? course : 0); a < x + wide;) {
      const long = course * (1.7 + rand() * 0.7),
        worn = rand();
      c.fillStyle =
        worn > 0.52
          ? veil(LIGHT, (worn - 0.5) * 0.2 * strength)
          : veil(DARK, worn * 0.36 * strength);
      c.fillRect(a, b, long - joint, course - joint);
      c.fillStyle = veil(LIGHT, 0.07 * strength);
      c.fillRect(a, b, long - joint, joint * 0.7);
      a += long;
    }
}

/* ----- what grows ----- */
// Whether something around q shows on the screen, when the canvas is a window onto a wide tank
export const inView = (s, q, reach) =>
  s.w * q + reach * s.u > s.left && s.w * q - reach * s.u < s.left + s.view;
// A leaf from x, y with a lit half and a rib. It bends with `lean`.
export const leaf = (c, color, x, y, long, wide, lean) => {
  const tip = x + lean,
    top = y - long;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x - wide / 2, y);
  c.bezierCurveTo(x - wide, y - long * 0.4, x - wide * 0.8, y - long * 0.7, tip, top);
  c.bezierCurveTo(x + wide * 0.9, y - long * 0.65, x + wide, y - long * 0.4, x + wide / 2, y);
  c.fill();
  c.fillStyle = "#04102030";
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x, y - long * 0.55, tip, top);
  c.bezierCurveTo(x + wide * 0.9, y - long * 0.65, x + wide, y - long * 0.4, x + wide / 2, y);
  c.fill();
  c.strokeStyle = "#dff6ff24";
  c.lineWidth = wide * 0.09;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x, y - long * 0.55, tip, top);
  c.stroke();
};
// A clump of leaves around q, swaying together, with a hazier row behind
export function clump(c, s, colors, q, count, long, wide = 6.5) {
  if (!inView(s, q, count * wide * 0.7 + long * 0.5)) return;
  const { w, h, u, t, water } = s,
    rand = rng(Math.round(q * 997) + count);
  for (const back of [1, 0])
    for (let k = 0; k < count + back; k++) {
      const x = w * q + (k - (count - 1 + back) / 2) * wide * 1.15 * u + (rand() - 0.5) * wide * u,
        size = long * u * (0.5 + rand() * 0.6 + back * 0.12) * (h > w ? 1.25 : 1),
        sway =
          Math.sin(t * 0.7 + k * 0.7 + q * 9 - back) * long * 0.08 + (rand() - 0.5) * long * 0.24,
        color = colors[k % colors.length];
      leaf(
        c,
        back ? blend(color, water.water[1], 0.5) : color,
        x,
        ground(w, h, x) + 8 * u,
        size,
        wide * u * (back ? 0.85 : 1),
        sway * u,
      );
    }
}
// Thin grass, all in one stroke for each shade
export function grass(c, s, colors, q, spread, count, long) {
  if (!inView(s, q, spread + long * 0.5)) return;
  const { w, h, u, t } = s,
    rand = rng(Math.round(q * 1009) + count);
  c.lineCap = "round";
  colors.forEach((color, j) => {
    c.strokeStyle = color;
    c.lineWidth = (1.5 - j * 0.3) * u;
    c.beginPath();
    for (let k = 0; k < count; k++) {
      const x = w * q + (rand() + rand() - 1) * spread * u,
        y = ground(w, h, x) + 3 * u,
        tall = long * u * (0.45 + rand() * 0.6),
        lean = ((rand() - 0.5) * 0.5 + Math.sin(t * 0.8 + x / (40 * u)) * 0.13) * tall;
      c.moveTo(x, y);
      c.quadraticCurveTo(x + lean * 0.15, y - tall * 0.6, x + lean, y - tall);
    }
    c.stroke();
  });
}
// Kelp: a stem that sways more the higher it gets, with a float at the foot of each blade
export function kelp(c, s, q, long, color, seed = 1) {
  if (!inView(s, q, 60)) return;
  const { w, h, u, t, water } = s,
    x = w * q,
    y = ground(w, h, x) + 5 * u;
  frond(c, u, t, x, y, Math.min(long * u, y - 26 * u), color, water.water[1], seed);
}
// One plant of it, with its foot at x, y. `around` is the colour of the water.
export function frond(c, u, t, x, y, tall, color, around, seed = 1) {
  const rand = rng(seed * 71),
    lean = (rand() - 0.4) * 16,
    at = (k) =>
      x +
      (lean * k * k +
        Math.sin(t * 0.55 + seed - k * 2.6) * (2 + 7 * k) * k +
        Math.sin(k * 9 + seed) * 2.4 * k) *
        u,
    dark = blend(color, around, 0.42),
    count = Math.max(4, Math.round(tall / (6.4 * u)));
  c.strokeStyle = dark;
  c.lineWidth = 1.7 * u;
  c.lineCap = "round";
  c.beginPath();
  for (let k = 0; k <= 1.001; k += 0.05) c.lineTo(at(k), y - tall * k);
  c.stroke();
  for (let j = 1; j <= count; j++) {
    const k = j / count,
      side = j % 2 ? 1 : -1,
      a = at(k),
      b = y - tall * k,
      size = (21 + rand() * 10) * (1.08 - k * 0.55) * u,
      droop = (0.16 + 0.12 * Math.sin(t * 0.7 + j * 0.8 + seed) + rand() * 0.22) * size,
      ex = a + side * size,
      ey = b - size * 0.62 + droop,
      fat = size * 0.085;
    c.fillStyle = j % 3 ? color : dark;
    c.beginPath();
    c.moveTo(a, b);
    c.bezierCurveTo(
      a + side * size * 0.3,
      b - size * 0.42 - fat,
      a + side * size * 0.7,
      ey - fat * 1.4,
      ex,
      ey,
    );
    c.bezierCurveTo(
      a + side * size * 0.66,
      ey + fat * 1.5,
      a + side * size * 0.36,
      b - size * 0.05 + fat,
      a,
      b,
    );
    c.fill();
    oval(
      c,
      a + side * 1.5 * u,
      b - 0.9 * u,
      1.3 * u,
      0.95 * u,
      blend(color, LIGHT, 0.1),
      side * -0.6,
    );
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
// Coral, lit from one side: the same branches again, thinner and lighter
export const coral = (c, color, x, y, long, width, forks, seed, lean = 0) => {
  c.lineCap = "round";
  for (const [tint, off, thin] of [
    [blend(color, DARK, 0.3), 0, 1],
    [color, -0.1, 0.72],
    [blend(color, LIGHT, 0.3), -0.24, 0.22],
  ]) {
    c.strokeStyle = tint;
    branch(
      c,
      x + off * width,
      y + off * width * 0.6,
      long,
      lean - Math.PI / 2,
      width * thin,
      forks,
      rng(seed),
    );
  }
};
// A net of light, as ripples throw it on the sand: a sheet of light with soft holes worn in it.
// It is seen at a slant, and fades out towards `far`, the top edge or the bottom one.
export const ripplelight = (wide, tall, cell, color, far = "top") =>
  painting(wide, tall, (c) => {
    const rand = rng(404),
      rows = Math.max(3, Math.round((tall / cell) * 3.2)),
      slant = (k) => (far === "top" ? k ** 1.5 : 1 - (1 - k) ** 1.5),
      spread = (k) => 0.62 + 0.38 * (far === "top" ? k : 1 - k),
      columns = Math.ceil(wide / cell / 0.62 / 2) + 1,
      corners = [];
    for (let j = 0; j <= rows + 1; j++)
      for (let i = -columns; i <= columns; i++) {
        const k = Math.min(1.2, (j + (rand() - 0.5) * 0.7) / rows);
        corners.push([
          wide / 2 + (i + (j % 2) / 2 + (rand() - 0.5) * 0.7) * cell * spread(k),
          tall * (k < 0 ? k : slant(Math.min(1, k)) + Math.max(0, k - 1)),
        ]);
      }
    c.fillStyle = color;
    c.fillRect(0, 0, wide, tall);
    c.globalCompositeOperation = "destination-out";
    const across = columns * 2 + 1;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i < across - 1; i++) {
        const cellOf = [
            corners[j * across + i],
            corners[j * across + i + 1],
            corners[(j + 1) * across + i + 1],
            corners[(j + 1) * across + i],
          ],
          x = cellOf.reduce((a, p) => a + p[0], 0) / 4,
          y = cellOf.reduce((a, p) => a + p[1], 0) / 4;
        for (const [size, strength] of [
          [1.34, 0.5],
          [1.22, 0.6],
          [1.08, 0.75],
          [0.9, 0.9],
        ]) {
          c.fillStyle = veil("#000000", strength);
          c.beginPath();
          blob(
            c,
            cellOf.map(([a, b]) => [x + (a - x) * size, y + (b - y) * size]),
          );
          c.fill();
        }
      }
    c.globalCompositeOperation = "destination-in";
    c.fillStyle = fade(
      c,
      0,
      0,
      0,
      tall,
      ...(far === "top"
        ? [
            [0, "#0000"],
            [0.35, "#000f"],
            [1, "#000f"],
          ]
        : [
            [0, "#000f"],
            [1, "#0000"],
          ]),
    );
    c.fillRect(0, 0, wide, tall);
  });

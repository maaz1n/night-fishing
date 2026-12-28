import { clamp } from "./util.js";
import { coil, drawFish, halo } from "./fish.js";
import { shine, solidOf } from "./moonlight.js";
import { flank } from "./fins.js";
import { POT } from "./finery.js";
import { ORB } from "./legends.js";
import { MYTH_ART } from "./myth-art.js";

/* ---------- A fish on its way round ---------- */
// drawFish only knows a fish from the side. Here that picture is wrapped round a rounded body,
// and the body is bent, so a turning fish shows its face and the tail follows the head.
// Angles: 0 faces right, half a turn faces left and halfway between it looks out of the glass.

// How much of the picture is used, for a length of one: this far to each side, and up and down
// with room for the fins
const WIDE = 0.68;
const tall = (f) =>
  f.form === "fish"
    ? Math.max(0.3, f.o.h + 0.27)
    : { eel: 0.36, squid: 0.34, naut: 0.5 }[f.form] || 0.6;
// Dots to a length of one. A picture is made at the next size up and then drawn smaller.
const SIZES = [40, 56, 80, 112, 160, 224, 320];
// Twice as many across, so edges stay smooth when the picture is squeezed
const FINE = 2;
// How far the tail lags behind the head. A shell does not bend.
const SUPPLE = { fish: 1, eel: 1.25, squid: 0.5, turtle: 0.25, pony: 0.3, naut: 0.15 };
// How flat a ray lies, from 0 for seen edge on to 1 for seen from right above
const PLATE = 0.6;
// So little of a turn that the plain side view looks the same
const STRAIGHT = 0.05;
// What is further away is a little darker, which tells the head from the tail behind it.
const DEPTH = 0.42;

// How thick a body is, as rounded lumps: x, y, half the length, half the height, half the
// thickness, and half the height below the middle where that is different
const LUMPS = {
  sun: [[ORB.x, ORB.y, ORB.r, ORB.r, 0.27]],
  moon: [[ORB.x, ORB.y, ORB.r, ORB.r, 0.33]],
  pot: [
    [POT.x, POT.y, POT.rx, POT.ry, 0.27],
    // the spout, then the lid and its knob
    ...tube([0.2, 0.11], [0.38, 0.12], [0.4, 0], [0.49, -0.045], 0.05),
    [POT.x, -0.215, 0.175, 0.085, 0.16],
    [POT.x, -0.335, 0.04, 0.034, 0.038],
  ],
  turtle: [
    [-0.02, 0.05, 0.36, 0.31, 0.25, 0.09],
    [0.27, 0.015, 0.12, 0.05, 0.055],
    [0.38, 0, 0.115, 0.085, 0.08],
  ],
  naut: [
    [-0.07, -0.03, 0.34, 0.37, 0.19],
    [0.13, 0.06, 0.2, 0.15, 0.13],
  ],
  squid: [
    [-0.17, 0, 0.35, 0.13, 0.12],
    [0.08, 0, 0.13, 0.09, 0.09],
  ],
  pony: [
    [0, -0.32, 0.15, 0.1, 0.09],
    // the snout
    ...[0.12, 0.16, 0.2, 0.24].map((x) => [x, -0.3 + (x - 0.1) * 0.27, 0.035, 0.03, 0.028]),
    // down the body and the curled tail
    ...tube([0.02, -0.2], [-0.12, -0.05], [0.08, 0.08], [0, 0.22], 0.085),
    ...tube([0, 0.2], [-0.05, 0.42], [0.14, 0.46], [0.13, 0.36], 0.035),
  ],
};
// What some wear on their heads
const HATS = {
  master: [[0.25, -0.27, 0.15, 0.08, 0.1]],
  grandmother: [[0.19, -0.135, 0.085, 0.055, 0.05]],
  traveller: [[0.2, -0.19, 0.24, 0.1, 0.17]],
};
function tube(a, b, c, d, r) {
  return Array.from({ length: 9 }, (_, i) => [...along(a, b, c, d, i / 8), r, r, r]);
}
// A point on a curve
function along(a, b, c, d, t) {
  const u = 1 - t;
  return [0, 1].map(
    (k) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k],
  );
}

// A turtle has flippers this far out to both sides, with nothing in between.
const paired = (x, y) => (x > -0.4 ? 0.18 * clamp((y - 0.06) / 0.07, 0, 1) : 0);

const lumpy = (lumps) => (x) => (y) => {
  let most = 0;
  for (const [cx, cy, rx, ry, rz, low = ry] of lumps) {
    const d = 1 - ((x - cx) / rx) ** 2 - ((y - cy) / (y > cy ? low : ry)) ** 2;
    if (d > 0) most = Math.max(most, rz * Math.sqrt(d));
  }
  return most;
};
// Half the thickness at a spot on the picture
function shape(f) {
  const o = f.o;
  if (f.form === "fish" && !LUMPS[o.fine]) {
    // The same outline drawFish fills
    const edge = (curve) => {
        const points = Array.from({ length: 65 }, (_, i) => along(...curve, i / 64));
        return (x) => {
          const i = points.findIndex((p) => p[0] <= x);
          if (i < 1) return null;
          const [a, b] = [points[i - 1], points[i]];
          return a[1] + ((b[1] - a[1]) * (a[0] - x)) / (a[0] - b[0] || 1);
        };
      },
      top = edge(flank(o, -1)),
      low = edge(flank(o, 1)),
      hat = lumpy(HATS[o.fine] || []),
      // Tall fish are flat and slender ones round. One covered in spines is a ball.
      round = o.spine ? 0.85 : Math.min(0.8, 0.13 / (o.h * 0.9));
    return (x) => {
      const a = top(x),
        b = low(x);
      if (a === null || b === null) return hat(x);
      const middle = (a + b) / 2,
        half = (b - a) / 2;
      const worn = hat(x);
      return (y) =>
        Math.max(worn(y), round * Math.sqrt(Math.max(0, half * half - (y - middle) ** 2)));
    };
  }
  if (f.form === "eel") {
    const { thick } = coil(o, 0, 1);
    // Measured from the middle of its back, wherever the wave has that
    return (x) => {
      const r = x > 0.512 || x < -0.5 ? 0 : thick(Math.max(0, 0.5 - x));
      return (y) => Math.sqrt(Math.max(0, r * r - y * y));
    };
  }
  const lumps = [...(LUMPS[o.fine] || LUMPS[f.form] || [])];
  if (o.bell)
    lumps.push([-0.02, 0.08, 0.38, 0.44, 0.25, 0.08], [-0.02, -0.38, 0.047, 0.047, 0.045]);
  if (o.bloom) lumps.push([-0.08, -0.24, 0.1, 0.075, 0.075]);
  const body = lumpy(lumps);
  return (x) => (y) => {
    let most = body(x)(y);
    // A bundle of arms, which comes together at the tips
    if (["naut", "squid"].includes(f.form))
      most = Math.max(
        most,
        0.06 * clamp((x - 0.1) / 0.1, 0, 1) * clamp((0.48 - x) / 0.22, 0.15, 1),
      );
    return most;
  };
}

// The thickness of every dot of a picture, once for each kind and size: of the body alone, and
// with what stands out to both sides
const thickness = new Map();
function solid(f, k, W, H) {
  const high = H / 2 / k,
    key = f.id + k;
  let maps = thickness.get(key);
  if (!maps) {
    const body = new Float32Array(W * H),
      at = shape(f);
    for (let i = 0; i < W; i++) {
      const column = at((i + 0.5) / (k * FINE) - WIDE);
      for (let j = 0; j < H; j++) body[j * W + i] = column((j + 0.5) / k - high);
    }
    const out =
      f.form === "turtle"
        ? body.map((t, n) => {
            const x = ((n % W) + 0.5) / (k * FINE) - WIDE;
            return Math.max(t, paired(x, (Math.floor(n / W) + 0.5) / k - high));
          })
        : body;
    maps = { body, out };
    thickness.set(key, maps);
  }
  return maps;
}

// Three canvases for each size: the picture, what becomes of it, and the shape of that. Small fish stay cheap this way,
// as drawing from a canvas costs as much as all of it.
const desks = new Map();
const canvas = (k) => {
  const cv = document.createElement("canvas");
  cv.width = Math.round(2 * WIDE * k) * FINE;
  cv.height = Math.round(0.85 * k) * 2;
  return cv.getContext("2d", { willReadFrequently: true });
};

// Where each slice of the body is, from the tail at 0 to the nose: across, and towards the glass
export function bend(form, head, tail, n, step) {
  const supple = SUPPLE[form] ?? 1,
    end = head - (head - tail) * supple,
    x = new Float32Array(n + 1),
    z = new Float32Array(n + 1),
    angle = new Float32Array(n + 1);
  let mx = 0,
    count = 0,
    front = -Infinity;
  for (let i = 0; i <= n; i++) {
    const u = (i + 0.5) * step - WIDE,
      e = clamp(u + 0.5, 0, 1);
    angle[i] = end + (head - end) * e * e * (3 - 2 * e);
    if (i) {
      const a = (angle[i] + angle[i - 1]) / 2;
      x[i] = x[i - 1] + Math.cos(a) * step;
      z[i] = z[i - 1] + Math.sin(a) * step;
    }
    if (Math.abs(u) <= 0.5) {
      mx += x[i];
      count++;
      front = Math.max(front, z[i]);
    }
  }
  // It goes round its own middle.
  mx /= count;
  for (let i = 0; i <= n; i++) {
    x[i] -= mx;
    z[i] -= front;
  }
  return { x, z, angle };
}

// How far its nose is to the right of its middle, for a length of one
export const noseAt = (form, head, tail) => bend(form, head, tail, 34, 0.04).x[29];

// Paint what the glass shows of a picture W by H once it is wrapped and bent. Both are RGBA.
export function wrap(from, to, W, H, scale, { body, out }, { x, z, angle }, sway) {
  const depth = new Float32Array(W),
    cos = Float32Array.from(angle, Math.cos),
    sin = Float32Array.from(angle, Math.sin),
    middle = W / 2 - 0.5;
  // From a to b, across one row, in the color of dot p
  const span = (line, p, alpha, a, b, near, light) => {
    const first = Math.max(0, Math.ceil(Math.min(a, b) * scale + middle)),
      last = Math.min(W, Math.ceil(Math.max(a, b) * scale + middle));
    for (let j = first; j < last; j++) {
      const q = (line + j) * 4,
        under = to[q + 3],
        over = !under || near > depth[j];
      if (over) depth[j] = near;
      else if (under === 255) continue;
      // Where the upper one is not solid, the lower one shows through.
      const top = (over ? alpha : under) / 255,
        low = ((over ? under : alpha) / 255) * (1 - top),
        mine = (over ? top : low) / (top + low);
      for (let n = 0; n < 3; n++)
        to[q + n] = Math.round(from[p + n] * light * mine + to[q + n] * (1 - mine));
      to[q + 3] = Math.round((top + low) * 255);
    }
  };
  for (let row = 0; row < H; row++) {
    const line = row * W,
      // An eel's thickness is measured from the middle of its back.
      at = (map, i) => {
        const lift = sway ? row - sway[i] : row;
        return lift >= 0 && lift < H ? map[lift * W + i] : 0;
      };
    depth.fill(-Infinity);
    for (let i = 0; i < W; i++) {
      const p = (line + i) * 4,
        alpha = from[p + 3];
      if (!alpha) continue;
      const light = 1 - DEPTH * clamp(-z[i], 0, 0.6),
        t = at(out, i),
        ends = i + 1 === W || !from[p + 7],
        starts = !i || !from[p - 1];
      const next = ends ? 0 : at(out, i + 1);
      for (let flank = 1; flank >= -1; flank -= 2) {
        const a = x[i] - flank * sin[i] * t,
          b = ends ? a + cos[i] / scale : x[i + 1] - flank * sin[i + 1] * next;
        // The other flanks are turned away from the glass.
        if ((b - a) * flank > 0) span(line, p, alpha, a, b, z[i] + flank * cos[i] * t, light);
      }
      if (ends || starts) {
        // Close the body between its two flanks. The very edge is faint, so look further in.
        let n = i;
        const inward = ends ? -1 : 1;
        for (let d = 1; d <= 2 * EDGE; d++) {
          const m = i + inward * d;
          if (m < 0 || m >= W || !from[(line + m) * 4 + 3]) break;
          if (from[(line + m) * 4 + 3] > from[(line + n) * 4 + 3]) n = m;
        }
        const half = Math.abs(sin[n] * at(body, n));
        const q = (line + n) * 4;
        span(line, q, from[q + 3], x[n] - half, x[n] + half, z[n], light);
      }
    }
  }
}
const EDGE = 2;

// Whether it is far enough round for that to show
export const turning = (head, tail) => Math.max(Math.sin(head), Math.sin(tail)) >= STRAIGHT;

// Draw a fish whose head and tail point where they do. `dots` is how many there are to a pixel.
// In dark water it is a shape in one color with some of its own showing: `shade` has that color
// (col) and how solid the shape (under) and the fish (over) are. One that is painted some other way brings
// its own `paint`, which is given a canvas, a length, and what to leave out or paint by itself.
export function drawTurning(c, f, L, t, pose, head, tail, dots = 1, shade = null) {
  const paint = shade?.paint || ((q, l, mode, part) => drawFish(q, f, l, t, mode, null, part ? { ...pose, part } : pose)),
    under = shade?.under || 0;
  if (!turning(head, tail) || f.form === "ray") {
    c.save();
    if (f.form === "ray") {
      // Seen from above and a little to one side, so it goes round on the spot like a plate.
      const cos = Math.cos(head),
        sin = Math.sin(head);
      c.transform(cos, sin * PLATE, -sin / PLATE, cos, 0, 0);
    } else if (Math.cos(head) < 0) c.scale(-1, 1);
    if (under) {
      c.globalAlpha = under;
      drawFish(c, f, L, t, "flat", shade.col, pose);
    }
    if (shade) c.globalAlpha = shade.over;
    paint(c, L, "color");
    c.restore();
    return;
  }
  const k = SIZES.find((n) => n >= L * dots) || SIZES.at(-1),
    W = Math.round(2 * WIDE * k) * FINE,
    H = Math.round(tall(f) * k) * 2;
  if (!desks.has(k)) desks.set(k, [canvas(k), canvas(k), canvas(k)]);
  const [side, sheet, dark] = desks.get(k);
  side.setTransform(1, 0, 0, 1, 0, 0);
  side.clearRect(0, 0, W, H);
  side.setTransform(FINE, 0, 0, 1, W / 2, H / 2);
  // What it has only one of would come out on both its sides, so that is painted afterwards.
  const loose = MYTH_ART[f.o.fine]?.loose;
  paint(side, k, "paper", loose ? "bare" : undefined);
  const from = side.getImageData(0, 0, W, H),
    to = sheet.createImageData(W, H);
  let sway;
  if (f.form === "eel") {
    const { wave } = coil(f.o, t, pose ? 0.45 + 0.65 * pose.power : 1);
    sway = Int16Array.from({ length: W }, (_, i) =>
      Math.round(wave(clamp(0.5 - ((i + 0.5) / (k * FINE) - WIDE), 0, 1)) * k),
    );
  }
  const bent = bend(f.form, head, tail, W, 1 / (k * FINE));
  const thick = solid(f, k, W, H);
  wrap(from.data, to.data, W, H, k * FINE, thick, bent, sway);
  // A taller fish may have been here before, and its last row must not show at the edge.
  sheet.clearRect(0, 0, W, sheet.canvas.height);
  sheet.putImageData(to, 0, 0);
  const w = (W / FINE / k) * L,
    h = (H / k) * L;
  if (under) {
    dark.globalCompositeOperation = "copy";
    dark.drawImage(sheet.canvas, 0, 0);
    dark.globalCompositeOperation = "source-in";
    dark.fillStyle = shade.col;
    dark.fillRect(0, 0, W, H);
    c.globalAlpha = under;
    c.drawImage(dark.canvas, 0, 0, W, H, -w / 2, -h / 2, w, h);
  }
  if (shade) c.globalAlpha = shade.over;
  // Moonlight falls on it from above, whichever way it faces.
  if (f.lit) {
    const lamp = f.o.lure || f.o.chime;
    return shine(c, sheet.canvas, W, H, w, h, L, lamp ? solidOf(sheet.canvas, W, H) : undefined);
  }
  // The light around it stays as it is. Only the fish goes round.
  halo(c, f, L);
  c.drawImage(sheet.canvas, 0, 0, W, H, -w / 2, -h / 2, w, h);
  if (loose) paint(c, L, "paper", { spot: spotOn(bent, thick.body, W, H, k) });
}
// Where a spot on the picture is now, and how wide something there looks. `side` is 1 for the side we see when it
// faces right, -1 for the other and 0 for the middle. `yaw` is how far it sticks out sideways when it faces us.
export const spotOn = ({ x, angle }, body, W, H, k) => (u, v, side, yaw) => {
  const i = clamp(Math.round((u + WIDE) * k * FINE), 0, W - 1),
    row = clamp(Math.round(v * k + H / 2), 0, H - 1),
    sin = Math.sin(angle[i]);
  return [x[i] - side * sin * body[row * W + i], Math.cos(angle[i] + yaw * sin)];
};

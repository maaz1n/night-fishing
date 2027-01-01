import { clamp } from "./util.js";
import { coil, drawFish, halo, tall } from "./fish.js";
import { shine, solidOf } from "./moonlight.js";
import { flank } from "./fins.js";
import { POT } from "./finery.js";
import { LEGENDS, ORB } from "./legends.js";
import { MYTH_ART } from "./myth-art.js";
import { bendAll, ready } from "./turn-gl.js";

/* ---------- A fish on its way round ---------- */
// drawFish only knows a fish from the side. Here that picture is wrapped round a rounded body,
// and the body is bent, so a turning fish shows its face and the tail follows the head.
// Angles: 0 faces right, half a turn faces left and halfway between it looks out of the glass.

// How much of the picture is used, for a length of one: this far to each side
export const WIDE = 0.68;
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
export const DEPTH = 0.42;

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
export function shape(f) {
  const o = f.o;
  if (f.form === "fish" && !LUMPS[o.fine]) {
    // The same outline drawFish fills: what all share, or the curves of a kind with its own
    const [over, under] = LEGENDS[o.fine]?.edges || [[flank(o, -1)], [flank(o, 1)]],
      edge = (curves) => {
        const points = curves.flatMap((curve) =>
          Array.from({ length: 65 }, (_, i) => along(...curve, i / 64)),
        );
        return (x) => {
          const i = points.findIndex((p) => p[0] <= x);
          if (i < 1) return null;
          const [a, b] = [points[i - 1], points[i]];
          return a[1] + ((b[1] - a[1]) * (a[0] - x)) / (a[0] - b[0] || 1);
        };
      },
      top = edge(over),
      low = edge(under),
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
const canvas = (k, read = true) => {
  const cv = document.createElement("canvas");
  cv.width = Math.round(2 * WIDE * k) * FINE;
  cv.height = Math.round(0.85 * k) * 2;
  return cv.getContext("2d", { willReadFrequently: read });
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

// Worked out for every dot across, and kept so that they are not made anew for every fish
let lines = { wide: 0 };
const linesFor = (W) => {
  if (lines.wide < W)
    lines = {
      wide: W,
      depth: new Float32Array(W),
      cos: new Float32Array(W + 1),
      sin: new Float32Array(W + 1),
      light: new Float64Array(W),
    };
  return lines;
};
// Paint what the glass shows of a picture W by H once it is wrapped and bent. Both are RGBA.
// This runs for every dot of every fish on its way round, so it is written to be quick.
export function wrap(from, to, W, H, scale, { body, out }, { x, z, angle }, sway) {
  const { depth, cos, sin, light } = linesFor(W),
    middle = W / 2 - 0.5;
  for (let i = 0; i <= W; i++) {
    cos[i] = Math.cos(angle[i]);
    sin[i] = Math.sin(angle[i]);
  }
  for (let i = 0; i < W; i++) light[i] = 1 - DEPTH * clamp(-z[i], 0, 0.6);
  // From a to b, across one row, in the color of dot p
  const span = (line, p, alpha, a, b, near, lit) => {
    const lo = (a < b ? a : b) * scale + middle,
      hi = (a < b ? b : a) * scale + middle,
      first = lo <= 0 ? 0 : Math.ceil(lo),
      last = hi >= W ? W : Math.ceil(hi);
    for (let j = first; j < last; j++) {
      const q = (line + j) * 4,
        under = to[q + 3],
        over = under === 0 || near > depth[j];
      if (over) depth[j] = near;
      else if (under === 255) continue;
      if (under === 0 || (over && alpha === 255)) {
        // Nothing shows through, as for nearly every dot
        to[q] = (from[p] * lit + 0.5) | 0;
        to[q + 1] = (from[p + 1] * lit + 0.5) | 0;
        to[q + 2] = (from[p + 2] * lit + 0.5) | 0;
        to[q + 3] = alpha;
        continue;
      }
      // Where the upper one is not solid, the lower one shows through.
      const top = (over ? alpha : under) / 255,
        low = ((over ? under : alpha) / 255) * (1 - top),
        mine = (over ? top : low) / (top + low);
      for (let n = 0; n < 3; n++)
        to[q + n] = Math.round(from[p + n] * lit * mine + to[q + n] * (1 - mine));
      to[q + 3] = Math.round((top + low) * 255);
    }
  };
  for (let row = 0; row < H; row++) {
    const line = row * W;
    let start = 0,
      stop = W;
    while (start < W && !from[(line + start) * 4 + 3]) start++;
    if (start === W) continue;
    while (!from[(line + stop - 1) * 4 + 3]) stop--;
    // An eel's thickness is measured from the middle of its back.
    const at = (map, i) => {
      const lift = sway ? row - sway[i] : row;
      return lift >= 0 && lift < H ? map[lift * W + i] : 0;
    };
    depth.fill(-Infinity, 0, W);
    for (let i = start; i < stop; i++) {
      const p = (line + i) * 4,
        alpha = from[p + 3];
      if (!alpha) continue;
      const lit = light[i],
        t = sway ? at(out, i) : out[line + i],
        ends = i + 1 === W || !from[p + 7],
        starts = !i || !from[p - 1],
        next = ends ? 0 : sway ? at(out, i + 1) : out[line + i + 1],
        aside = sin[i] * t,
        beside = sin[i + 1] * next,
        toward = cos[i] * t,
        // the flank we would see if it faced right, then the other. One turned away from the glass is left out.
        a = x[i] - aside,
        b = ends ? a + cos[i] / scale : x[i + 1] - beside,
        a2 = x[i] + aside,
        b2 = ends ? a2 + cos[i] / scale : x[i + 1] + beside;
      if (b > a) span(line, p, alpha, a, b, z[i] + toward, lit);
      if (b2 < a2) span(line, p, alpha, a2, b2, z[i] - toward, lit);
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
        span(line, q, from[q + 3], x[n] - half, x[n] + half, z[n], lit);
      }
    }
  }
}
const EDGE = 2;

// Whether it is far enough round for that to show
export const turning = (head, tail) => Math.max(Math.sin(head), Math.sin(tail)) >= STRAIGHT;

const brush = (f, t, pose) => (q, l, mode, part) =>
    drawFish(q, f, l, t, mode, null, part ? { ...pose, part } : pose),
  sizeFor = (L, dots) => SIZES.find((n) => n >= L * dots) || SIZES.at(-1),
  desk = (k) => {
    if (!desks.has(k)) desks.set(k, [canvas(k), canvas(k), canvas(k)]);
    return desks.get(k);
  };
// Wrap and bend one, on a `sheet` of its own if it has one
function bendOne(f, k, t, pose, head, tail, paint, sheet = desk(k)[1]) {
  const W = Math.round(2 * WIDE * k) * FINE,
    H = Math.round(tall(f) * k) * 2,
    [side] = desk(k);
  side.setTransform(1, 0, 0, 1, 0, 0);
  side.clearRect(0, 0, W, H);
  side.setTransform(FINE, 0, 0, 1, W / 2, H / 2);
  // What it has only one of would come out on both its sides, so that is painted afterwards.
  paint(side, k, "paper", MYTH_ART[f.o.fine]?.loose ? "bare" : undefined);
  const from = side.getImageData(0, 0, W, H),
    to = side.createImageData(W, H);
  let sway;
  if (f.form === "eel") {
    const { wave } = coil(f.o, t, pose ? 0.45 + 0.65 * pose.power : 1);
    sway = Int16Array.from({ length: W }, (_, i) =>
      Math.round(wave(clamp(0.5 - ((i + 0.5) / (k * FINE) - WIDE), 0, 1)) * k),
    );
  }
  const bent = bend(f.form, head, tail, W, 1 / (k * FINE));
  wrap(from.data, to.data, W, H, k * FINE, solid(f, k, W, H), bent, sway);
  // A taller fish may have been here before, and its last row must not show at the edge.
  sheet.clearRect(0, 0, W, sheet.canvas.height);
  sheet.putImageData(to, 0, 0);
  return { k, W, H, sheet, bent };
}

/* ----- many at once ----- */
// Whether the graphics chip can do it: a plain body with one outline, and no light or anything else that is
// painted on afterwards
export const smooth = (f) =>
  !f.lit && (f.form === "eel" || (f.form === "fish" && !LUMPS[f.o.fine])) && !MYTH_ART[f.o.fine]?.loose;
// Bending one takes a slow phone several milliseconds, and in a tank there may be nine on their way
// round. So each keeps its last picture, and only as many are bent anew as there is time for: those in
// sight first, and of those the one that has waited longest. They all still move every time.
const SPARE = 9; // milliseconds
// `all` is { who, f, L, t, pose, head, tail, seen } for each one on its way round, and `kept` a Map that
// holds their pictures from one painting to the next. The graphics chip does all it can, every time. For the
// rest, a picture younger than `fresh` milliseconds will do as it is, and `rough` is how fine they are.
export function freshen(kept, all, dots, { spare = SPARE, fresh = 0, rough = 1 } = {}) {
  const chip = ready() ? all.filter(({ f }) => smooth(f)) : [];
  bendSome(kept, all.filter((o) => !chip.includes(o)), dots * rough, spare, fresh);
  if (!chip.length) return;
  bendAll(chip, dots);
  for (const o of chip) kept.set(o.who, o);
}
function bendSome(kept, all, dots, spare, fresh) {
  const start = performance.now(),
    here = new Set(all.map((o) => o.who)),
    free = [];
  for (const [who, own] of kept)
    if (!here.has(who)) {
      if (own.sheet) free.push(own);
      kept.delete(who);
    }
  const waiting = all.map((o) => {
    const k = sizeFor(o.L, dots),
      own = kept.get(o.who);
    return { ...o, k, own, first: !own || own.k !== k || own.f !== o.f };
  });
  waiting.sort((a, b) => b.first - a.first || b.seen - a.seen || (a.own?.at || 0) - (b.own?.at || 0));
  let done = 0;
  for (const o of waiting) {
    // One that has just begun has no picture yet
    if (!o.first && done && performance.now() - start > spare) break;
    if (!o.first && start - o.own.at < fresh) break;
    let sheet = o.own?.k === o.k ? o.own.sheet : null;
    if (!sheet) {
      const n = free.findIndex((own) => own.k === o.k);
      sheet = n < 0 ? canvas(o.k, false) : free.splice(n, 1)[0].sheet;
    }
    const own = bendOne(o.f, o.k, o.t, o.pose, o.head, o.tail, brush(o.f, o.t, o.pose), sheet);
    kept.set(o.who, Object.assign(own, { f: o.f, at: start }));
    if (!o.first) done++;
  }
}
// Draw a fish whose head and tail point where they do. `dots` is how many there are to a pixel.
// In dark water it is a shape in one color with some of its own showing: `shade` has that color
// (col) and how solid the shape (under) and the fish (over) are. One that is painted some other way brings
// its own `paint`, which is given a canvas, a length, and what to leave out or paint by itself.
// `kept` is the picture freshen() keeps of it, if there is one.
export function drawTurning(c, f, L, t, pose, head, tail, dots = 1, shade = null, kept = null) {
  const paint = shade?.paint || brush(f, t, pose),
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
  if (kept?.place) {
    const put = ({ canvas, x, y, w, h }) =>
      c.drawImage(canvas, x, y, w, h, -w / 2 / kept.dots, -h / 2 / kept.dots, w / kept.dots, h / kept.dots);
    if (under && kept.dark) {
      c.globalAlpha = under;
      put(kept.dark);
    }
    if (shade) c.globalAlpha = shade.over;
    halo(c, f, L);
    return put(kept.place);
  }
  const { k, W, H, sheet, bent } = kept || bendOne(f, sizeFor(L, dots), t, pose, head, tail, paint),
    dark = desk(k)[2],
    loose = MYTH_ART[f.o.fine]?.loose;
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
  if (loose) paint(c, L, "paper", { spot: spotOn(bent, solid(f, k, W, H).body, W, H, k) });
}
// Where a spot on the picture is now, and how wide something there looks. `side` is 1 for the side we see when it
// faces right, -1 for the other and 0 for the middle. `yaw` is how far it sticks out sideways when it faces us.
export const spotOn = ({ x, angle }, body, W, H, k) => (u, v, side, yaw) => {
  const i = clamp(Math.round((u + WIDE) * k * FINE), 0, W - 1),
    row = clamp(Math.round(v * k + H / 2), 0, H - 1),
    sin = Math.sin(angle[i]);
  return [x[i] - side * sin * body[row * W + i], Math.cos(angle[i] + yaw * sin)];
};

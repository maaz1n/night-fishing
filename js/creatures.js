import { clamp, TAU } from "./util.js";
import { drawStars, thread, wash } from "./finery.js";

/* ---------- Eels, jellyfish and turtles ---------- */
// drawFish calls these with the canvas already scaled to a creature one long. `k` holds what it
// knows: the colors `o`, `C` to pick one of them, `flat` for a plain shape in one color, the time
// `t`, the slow sway `w`, how wide its strokes are, its pose, and how to draw an `eye`.

const INK = "#1a1d38",
  oval = (c, x, y, a, b, turn = 0) => c.ellipse(x, y, a, b, turn, 0, TAU),
  dot = (c, x, y, a, b = a, turn = 0) => {
    c.beginPath();
    oval(c, x, y, a, b, turn);
    c.fill();
  };
// A leaf or a petal from where it grows, `long` and `wide`
const leaf = (c, x, y, angle, long, wide) => {
  const at = (far, off) => [
    x + Math.cos(angle) * long * far - Math.sin(angle) * wide * off,
    y + Math.sin(angle) * long * far + Math.cos(angle) * wide * off,
  ];
  c.moveTo(x, y);
  c.quadraticCurveTo(...at(0.45, -1), ...at(1, 0));
  c.quadraticCurveTo(...at(0.45, 1), x, y);
};

/* ----- eels ----- */
// What each kind has on its sides. `at` gives a point: how far down it, and across from its back
// at -1 to its belly at 1. `at.lean` is how far its body is turned there. `edge` is how far out the fin on
// its back reaches.
const MARKS = {
  // Bramble Eel: thorns down its back and a trailing stem
  bramble(c, k, at, edge) {
    c.fillStyle = k.C("f");
    c.beginPath();
    for (let i = 0; i < 11; i++) {
      const u = 0.17 + i * 0.066,
        [x, y] = at(u, -edge(u) * 0.86),
        size = 0.03 - i * 0.0014,
        cos = Math.cos(at.lean(u)) * size,
        sin = Math.sin(at.lean(u)) * size,
        to = (a, b) => [x + a * cos + b * sin, y - a * sin + b * cos];
      c.moveTo(...to(0.6, 0));
      c.lineTo(...to(-0.75, -1));
      c.lineTo(...to(-0.55, 0.1));
    }
    c.fill();
    if (k.flat) return;
    const start = k.off(3),
      bends = k.vary(34, 20, 50),
      stem = (u) => at(u, -0.12 + 0.3 * Math.sin(u * bends + start));
    c.beginPath();
    for (let u = 0.15; u < 0.86; u += 0.012) c.lineTo(...stem(u));
    thread(c, k.o.a, 0.008, 0.85);
    c.beginPath();
    for (let i = 0; i < 9; i++) {
      const u = 0.19 + i * 0.072;
      leaf(c, ...stem(u), (i % 2 ? 2.5 : -2.5) - at.lean(u), 0.032, 0.013);
    }
    wash(c, k, "a", 0.95);
  },
  // Ribbon Eel: a bright jaw, and nostrils like two small leaves
  ribbon(c, k, at) {
    c.fillStyle = k.C("f");
    c.beginPath();
    leaf(c, ...at(0.012, -0.5), -1.25, 0.05, 0.014);
    leaf(c, ...at(0.006, -0.3), -0.55, 0.045, 0.014);
    c.fill();
    if (k.flat) return;
    const jaw = k.vary(0.15, 0.09, 0.26),
      line = k.vary(-0.12, -0.4, 0.1);
    c.beginPath();
    c.moveTo(...at(0.004, 0.25));
    for (let u = 0.02; u < jaw; u += 0.02) c.lineTo(...at(u, 0.4 + u * 2));
    for (let u = jaw; u > 0; u -= 0.01) c.lineTo(...at(u, 1));
    c.fill();
    c.beginPath();
    for (let u = 0.12; u < 0.94; u += 0.02) c.lineTo(...at(u, line));
    thread(c, k.o.b, k.vary(0.009, 0.006, 0.022), 0.7);
  },
  // Thread Eel: one long running stitch
  stitch(c, k, at) {
    if (k.flat) return;
    // small neat ones, or long loose ones
    const n = k.count(24, 12, 30),
      long = 0.816 / n;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const u = 0.14 + i * long;
      // sewn by hand
      c.moveTo(...at(u, -0.15 + k.off(0.22)));
      c.lineTo(...at(u + long * 0.59, -0.15 + k.off(0.22)));
    }
    thread(c, k.o.a, Math.min(long * 0.33, k.vary(0.011, 0.009, 0.018)));
  },
  // Garden Eel: leaves all the way down, so it can pass for a stem
  stem(c, k, at) {
    const leaves = (side) => {
      c.beginPath();
      for (let i = 0; i < 9; i++) {
        const u = 0.2 + i * 0.085 + (side > 0 ? 0.042 : 0);
        leaf(
          c,
          ...at(u, side * 0.7),
          Math.PI - at.lean(u) + side * -0.75 + k.w * 0.12,
          0.085 - i * 0.003,
          0.026,
        );
      }
      c.fillStyle = k.C("f");
      c.fill();
    };
    leaves(-1);
    leaves(1);
    // a bud at the end of it
    c.beginPath();
    for (const turn of [-0.5, 0.5, 0]) leaf(c, ...at(0.99, 0), Math.PI - at.lean(1) + turn, 0.06, 0.022);
    wash(c, k, "a", 1);
    if (k.flat) return;
    c.fillStyle = k.o.a;
    const n = k.count(9, 4, 16),
      size = k.vary(0.008, 0.006, 0.014);
    for (let i = 0; i < n; i++)
      dot(c, ...at(0.15 + (i * 0.765) / n, -0.3 + k.off(0.25)), size);
  },
  // Archway Eel: a row of arches, as on a bridge
  arches(c, k, at) {
    if (k.flat) return;
    // a few wide spans, or a lot of narrow ones
    const n = k.count(9, 5, 13),
      wide = 0.261 / n,
      tall = k.vary(0.55, 0.35, 0.8);
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const u = 0.126 + wide + (i * 0.738) / n;
      c.moveTo(...at(u - wide, 0.35));
      for (let n = 0; n <= 8; n++) {
        const a = Math.PI * (1 - n / 8);
        c.lineTo(...at(u + Math.cos(a) * wide, -0.02 - Math.sin(a) * tall));
      }
      c.lineTo(...at(u + wide, 0.35));
    }
    const whole = c.globalAlpha;
    c.fillStyle = k.o.f;
    c.globalAlpha = whole * 0.6;
    c.fill();
    c.globalAlpha = whole;
    thread(c, k.o.a, 0.009);
  },
  // Scarf Eel: woven stripes, and a fringe at the end
  scarf(c, k, at) {
    c.save();
    c.translate(...at(0.97, 0));
    c.rotate(-at.lean(0.97));
    c.strokeStyle = k.C("f");
    c.lineWidth = 0.011;
    c.beginPath();
    for (let i = -2; i <= 2; i++) {
      c.moveTo(0.03, i * 0.004);
      c.quadraticCurveTo(-0.02, i * 0.013, -0.07, i * 0.02 + k.w * 0.03);
    }
    c.stroke();
    c.restore();
    if (k.flat) return;
    const stripe = (u, wide) => {
      c.beginPath();
      for (const v of [-1, -0.4, 0.3, 1]) c.lineTo(...at(u - 0.012 * (1 - v * v), v));
      for (const v of [1, 0.3, -0.4, -1]) c.lineTo(...at(u + wide - 0.012 * (1 - v * v), v));
      c.fill();
    };
    const n = k.count(4, 2, 7),
      wide = k.vary(0.034, 0.022, 0.2 / n);
    for (let i = 0; i < n; i++) {
      const u = k.dressed ? 0.19 + (i * 0.72) / n : [0.2, 0.42, 0.64, 0.82][i];
      c.fillStyle = k.o.f;
      stripe(u, wide);
      c.fillStyle = k.o.a;
      stripe(u + wide + 0.01, 0.014);
      stripe(u - 0.024, 0.014);
    }
  },
  // Ribbon Oarfish: scribbled silver sides
  scribble(c, k, at) {
    if (k.flat) return;
    const n = k.count(16, 8, 24);
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const u = 0.15 + (i * 0.8) / n,
        v = (i % 2 ? -0.45 : 0.05) + k.off(0.16);
      c.moveTo(...at(u, v));
      c.quadraticCurveTo(...at(u + 0.012, v - 0.35 + k.off(0.15)), ...at(u + 0.026, v + 0.12));
    }
    thread(c, k.o.a, k.vary(0.01, 0.008, 0.018), 0.85);
  },
};
// More points where the snout is round
const ALONG = [0, 0.002, 0.006, 0.013, ...Array.from({ length: 44 }, (_, i) => (i + 1) / 44)];
export function drawEel(c, k, { wave, thick, spine }) {
  const { o, C, flat, t, w, gulp } = k,
    n = ALONG.length - 1,
    // a point `out` from the middle of its body, towards its belly
    off = (u, out) => {
      const [x, y, lean] = spine(u);
      return [x + Math.sin(lean) * out, y + Math.cos(lean) * out];
    },
    at = (u, v) => off(u, wave(u) + thick(u) * v),
    P = ALONG.map((u) => {
      const [x, y, lean] = spine(u);
      return [x, y, Math.sin(lean), Math.cos(lean), wave(u), thick(u)];
    }),
    edge = (i, v) => {
      const [x, y, sin, cos, mid, half] = P[i],
        out = mid + half * v;
      return [x + sin * out, y + cos * out];
    },
    neck = off(1 / 22, wave(1 / 22))[1],
    side = (v) => {
      for (let i = 0; i <= n; i++) c.lineTo(...edge(i, v));
    },
    back = (v) => {
      for (let i = n; i >= 0; i--) c.lineTo(...edge(i, v));
    };
  at.lean = (u) => spine(u)[2];
  // The fins along its back and belly. A ribbon's are frilled.
  const frill = (i, from, most) =>
      1 + most * clamp((i - from) / 8, 0, 1) * (1 + 0.28 * Math.sin(i * 1.15 - t * 3)),
    rise = (u, from, most) => 1 + most * Math.sin((clamp((u - from) / 0.2, 0, 1) * Math.PI) / 2),
    above = o.stars ? (i) => frill(i, 6, 0.62) : (i) => rise(ALONG[i], 0.12, o.crest ? 1.15 : 0.85),
    below = o.stars ? (i) => frill(i, 17, 0.42) : (i) => rise(ALONG[i], 0.4, 0.6);
  c.fillStyle = C("f");
  if (!o.stem) {
    c.beginPath();
    c.moveTo(...edge(0, 0));
    for (let i = 1; i <= n; i++) c.lineTo(...edge(i, -above(i)));
    for (let i = n; i >= 0; i--) c.lineTo(...edge(i, below(i)));
    c.fill();
    if (!flat && !o.stars) {
      // the rays that hold the fin up
      c.beginPath();
      for (let i = 10; i < n - 1; i++) {
        const u = ALONG[i];
        c.moveTo(...at(u - 0.012, -0.9));
        c.lineTo(...at(u, -above(i)));
      }
      thread(c, INK, 0.004, 0.22);
    }
  }
  const mark = MARKS[o.mark];
  // Leaves grow from behind it.
  if (o.stem) mark(c, k, at);
  c.fillStyle = C("c");
  c.beginPath();
  side(-1);
  back(1);
  c.closePath();
  c.fill();
  if (o.stars) {
    if (!flat) drawStars(c, k, at);
  } else {
    if (!flat) {
      c.fillStyle = o.b;
      c.beginPath();
      side(0.42);
      back(1);
      c.fill();
    }
    mark?.(c, k, at, (u) => rise(u, 0.12, 0.85));
    if (!flat) {
      // gill and mouth
      c.beginPath();
      c.moveTo(...at(0.105, -0.35));
      c.quadraticCurveTo(...at(0.122, 0.05), ...at(0.105, 0.5));
      thread(c, INK, 0.008, 0.35);
      c.beginPath();
      c.moveTo(...at(0.004, 0.3));
      c.quadraticCurveTo(...at(0.03, 0.62 + gulp * 0.5), ...at(0.06, 0.36));
      if (gulp > 0.02) wash(c, { C: () => INK }, "", 0.7);
      thread(c, INK, 0.009, 0.6);
    }
  }
  if (o.crest) {
    c.strokeStyle = C("f");
    c.lineWidth = 0.012;
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.moveTo(0.46 - i * 0.014, neck - (o.stars ? 0.06 : 0.04));
      c.quadraticCurveTo(0.44 - i * 0.03, -0.14, 0.36 - i * 0.045, -0.19 + i * 0.012 + w * 0.02);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(...off(0.12, wave(3 / 22) + 0.05));
    c.quadraticCurveTo(0.3, 0.18, 0.16, 0.16 + w * 0.04);
    c.stroke();
    if (!o.stars) {
      // An oarfish has a small blade at the end of each long ray.
      c.fillStyle = C("f");
      dot(c, 0.145, 0.16 + w * 0.04, 0.03, 0.013, 0.1);
      for (let i = 0; i < 5; i++)
        dot(c, 0.355 - i * 0.045, -0.19 + i * 0.012 + w * 0.02, 0.014, 0.009, 0.3);
    }
  }
  k.eye(0.455, neck - (o.thin ? 0.006 : 0.012), o.thin ? 0.019 : 0.026);
}

/* ----- jellyfish ----- */
const SQUEEZE = 0.36, // how much of a beat the bell takes to draw in. It opens again in the rest.
  LAG = 0.7; // how long the beat takes to reach the tips of what hangs from it
const smooth = (u) => u * u * (3 - 2 * u),
  sheer = (color, alpha) =>
    color +
    Math.round(clamp(alpha, 0, 1) * 255)
      .toString(16)
      .padStart(2, "0");
// How far open a bell is, from 0 to 1. It draws in while `pulse` in roam.js and swim.js pushes it up.
const openAt = (t) => {
  const u = (((t * 2.2 - 1.75) / TAU) % 1) + 1,
    at = u % 1;
  return at < SQUEEZE ? 1 - smooth(at / SQUEEZE) : smooth((at - SQUEEZE) / (1 - SQUEEZE));
};
// A soft line through points, on from wherever the pen is unless it starts a new one
const flow = (c, points, start) => {
  start ? c.moveTo(...points[0]) : c.lineTo(...points[0]);
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i],
      [a, b] = points[i + 1];
    c.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2);
  }
  c.lineTo(...points.at(-1));
};
// Something that hangs from x, y, added to the path: a tentacle that comes to a point, or a frilled
// ribbon. It trails behind the beat, so it is drawn out straight by a push and spreads after it.
function trail(c, k, x, y, long, wide, seed, frill = 0) {
  const n = frill ? 15 : 9,
    left = [],
    right = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      open = k.open(u * LAG),
      mid =
        x * (1 + u * (open * 0.62 - 0.38)) +
        Math.sin(k.t * 1.5 - u * 4.6 + seed) * (0.012 + 0.03 * open) * u,
      down = y + long * u * (1.06 - 0.16 * open),
      half = frill ? wide * Math.sin(Math.PI * (0.14 + 0.86 * u)) ** 0.75 : wide * (1 - u) ** 0.7,
      edge = (side) => half * (1 + frill * Math.sin(i * 2.1 + seed + side * 1.3));
    left.push([mid - edge(-1), down]);
    right.unshift([mid + edge(1), down]);
  }
  flow(c, left, true);
  flow(c, right);
  c.closePath();
}
// Fills what hangs, fainter and fainter from y down to its tips
function fade(c, k, color, y, long, from, to) {
  if (k.flat) c.fillStyle = k.C(color);
  else {
    const g = c.createLinearGradient(0, y, 0, y + long);
    g.addColorStop(0, sheer(k.o[color], from));
    g.addColorStop(1, sheer(k.o[color], to));
    c.fillStyle = g;
  }
  c.fill();
}
// Light from inside: [how far out, color, how solid] from a point to `far` away
function lamp(c, y, far, ...stops) {
  const g = c.createRadialGradient(0, y, 0, 0, y, far);
  for (const [at, color, alpha] of stops) g.addColorStop(at, sheer(color, alpha));
  c.fillStyle = g;
}
// A hem of lobes from right to left. `deep` gives how far each one hangs, and its middle is `arch` higher.
function lobes(c, half, y, count, deep, arch = 0) {
  const at = (i) => {
    const u = 1 - (2 * i) / count;
    return [half * u, y - arch * (1 - u * u)];
  };
  for (let i = 0; i < count; i++) {
    const [x0, y0] = at(i),
      [x1, y1] = at(i + 1),
      d = deep(i);
    c.bezierCurveTo(x0 - half * 0.02, y0 + d, x1 + half * 0.02, y1 + d, x1, y1);
  }
}
const face = (c, k, y, gap, round) => {
  k.eye(-gap - 0.004, y, 0.026);
  k.eye(gap + 0.004, y, 0.026);
  if (k.flat) return;
  c.beginPath();
  if (round) oval(c, 0.004, y + 0.045, 0.012, 0.015 + k.gulp * 0.008);
  else c.arc(0.004, y + 0.018, 0.022, 0.5, Math.PI - 0.5);
  thread(c, INK, 0.009, 0.55);
};
export function drawJelly(c, k) {
  // A beat is small while it sinks and wide while it climbs.
  const wide = k.pose ? Math.min(1.25, 0.45 + 0.7 * k.power) : 1,
    own = { ...k, open: (ago) => 0.5 + (openAt(k.t - ago) - 0.5) * wide };
  (k.o.cup ? drawTeacup : k.o.ghost ? drawGhost : drawGlow)(c, own);
}
// The top of a bell, from its left side to its right. It is `side` wide to each side at `low`.
const crown = (c, side, low, top) => {
  const up = low - (low - top) * 0.56;
  c.bezierCurveTo(-side, up, -side * 0.53, top, 0, top);
  c.bezierCurveTo(side * 0.53, top, side, up, side, low);
};
// Where the light catches it, always just inside it
const gleam = (c, k, side, low, top) => {
  const high = low - top;
  c.beginPath();
  c.moveTo(-side * 0.82, low - high * 0.12);
  c.quadraticCurveTo(-side * 0.77, top + high * 0.34, -side * 0.38, top + high * 0.2);
  thread(c, k.o.b, 0.018, 0.9);
};
// Glow Jelly: a lit bell with a clover in its crown and drops of light along its hem
function drawGlow(c, k) {
  const { o, flat } = k,
    open = k.open(0),
    side = 0.262 + 0.055 * open,
    // the rim tucks in when it is shut and flares when it is open
    rim = side * (0.84 + 0.22 * open),
    top = -0.36 + 0.035 * open,
    hem = -0.03 - 0.03 * open,
    // where it is widest
    low = hem - 0.075 + 0.02 * open,
    arch = 0.014 + 0.012 * open,
    LOBES = 9,
    deep = (i) => 0.044 + 0.008 * Math.sin(i * 2.6 + 1);
  // fine tentacles, a few of them long
  c.beginPath();
  for (let i = 0; i < 12; i++) {
    const long = [0.44, 0.2, 0.29, 0.17, 0.38, 0.23][(i * 5) % 6];
    trail(c, k, ((i + 0.5) / 6 - 1) * rim * 0.95, hem, long, 0.0085, i * 1.7);
  }
  fade(c, k, "f", hem, 0.46, 1, 0.3);
  c.beginPath();
  trail(c, k, -rim * 0.36, hem, 0.32, 0.036, 0, 0.3);
  trail(c, k, rim * 0.36, hem, 0.34, 0.036, 2, 0.3);
  trail(c, k, 0, hem, 0.42, 0.042, 4, 0.3);
  fade(c, k, "b", hem, 0.44, 0.9, 0.18);
  // the inside of the bell, seen under its edge
  c.beginPath();
  oval(c, 0, hem, rim * 0.94, 0.022 + 0.026 * open);
  wash(c, k, "f", 0.9);
  const bell = () => {
    c.beginPath();
    c.moveTo(-rim, hem);
    c.bezierCurveTo(-rim - 0.012, hem - 0.025, -side, low + 0.03, -side, low);
    crown(c, side, low, top);
    c.bezierCurveTo(side, low + 0.03, rim + 0.012, hem - 0.025, rim, hem);
    lobes(c, rim, hem, LOBES, deep, arch);
    c.closePath();
  };
  bell();
  if (flat) {
    c.fillStyle = k.C("c");
    return c.fill();
  }
  lamp(c, -0.13, 0.33, [0, o.b, 1], [0.34, o.b, 0.92], [0.7, o.c, 0.9], [1, o.f, 0.82]);
  c.fill();
  c.save();
  c.clip();
  // from its crown to the hem
  c.beginPath();
  for (let i = 1; i < 10; i++) {
    const u = i / 5 - 1;
    c.moveTo(u * 0.11, top + 0.1);
    c.quadraticCurveTo(u * side * 1.1, top + 0.13, u * rim * 0.98, hem);
  }
  thread(c, o.f, 0.006, 0.3);
  c.beginPath();
  c.moveTo(-rim * 1.1, hem - 0.032);
  c.quadraticCurveTo(0, hem - 0.032 - arch * 2, rim * 1.1, hem - 0.032);
  thread(c, o.f, 0.012, 0.5);
  // what a moon jelly carries in its crown, seen from a little to the side
  const petals = k.count(4, 3, 6),
    size = Math.min(1.15, 4.4 / petals) * k.vary(1, 0.85, 1.15),
    turn = -Math.PI / 2 + k.off(0.3);
  c.beginPath();
  for (let i = 0; i < petals; i++) {
    const a = turn + (i * TAU) / petals,
      // as flat as a ring looks from there
      x = Math.cos(a) * 0.044,
      y = Math.sin(a) * 0.034,
      lean = Math.atan2(y, x),
      long = 0.024 * size;
    c.moveTo(x + Math.cos(lean) * long, top + 0.088 + y + Math.sin(lean) * long);
    oval(c, x, top + 0.088 + y, long, 0.02 * size, lean);
  }
  wash(c, k, "f", 0.5);
  thread(c, o.b, k.vary(0.007, 0.005, 0.01), 0.9);
  c.fillStyle = o.b;
  dot(c, 0, top + 0.088, 0.012, 0.01);
  bell();
  thread(c, o.b, 0.014, 0.5);
  c.restore();
  gleam(c, k, side, low, top);
  // the light that runs down it, gathered in drops
  const shine = 0.75 + 0.25 * (1 - k.open(0.35));
  for (let i = 0; i < LOBES; i++) {
    const u = 1 - (2 * i + 1) / LOBES,
      x = rim * u,
      y = hem - arch * (1 - u * u) + deep(i) * 0.7;
    c.fillStyle = sheer(o.b, 0.4 * shine);
    dot(c, x, y, 0.024);
    c.fillStyle = sheer("#ffffff", shine);
    dot(c, x, y, 0.011, 0.013);
  }
  face(c, k, -0.128, 0.056);
}
// Ghost Jelly: a sheet with nobody under it. Only its face is solid.
function drawGhost(c, k) {
  const { o, flat } = k,
    open = k.open(0),
    side = 0.19 + 0.03 * open,
    rim = 0.2 + 0.09 * open,
    top = -0.37 + 0.03 * open,
    hem = 0.015 - 0.03 * open,
    // torn, so no two parts of it are as long
    torn = [0.05, 0.1, 0.035, 0.085, 0.05, 0.11, 0.04],
    veils = [
      [-0.8, 0.34, 0.036, 1],
      [0.82, 0.3, 0.036, 3.4],
      [-0.34, 0.45, 0.05, 5],
      [0.3, 0.41, 0.048, 0],
    ];
  for (const [x, long, wide, seed] of veils) {
    c.beginPath();
    trail(c, k, x * rim, hem - 0.01, long, wide, seed, 0.16);
    fade(c, k, "c", hem, long, 0.62, 0.06);
    if (!flat) thread(c, o.b, 0.005, 0.28);
  }
  c.beginPath();
  oval(c, 0, hem, rim * 0.93, 0.018 + 0.022 * open);
  wash(c, k, "f", 0.5);
  c.beginPath();
  c.moveTo(-rim, hem);
  c.bezierCurveTo(-rim * 0.96, hem - 0.1, -side, hem - 0.12, -side, hem - 0.2);
  crown(c, side, hem - 0.2, top);
  c.bezierCurveTo(side, hem - 0.12, rim * 0.96, hem - 0.1, rim, hem);
  lobes(c, rim, hem, torn.length, (i) => torn[i], 0.01);
  c.closePath();
  if (flat) {
    c.fillStyle = k.C("c");
    return c.fill();
  }
  // thin in the middle and thicker round the edge, where there is more of it to look through
  lamp(c, -0.15, 0.32, [0, o.b, 0.72], [0.5, o.c, 0.6], [0.8, o.c, 0.7], [1, o.b, 0.66]);
  c.fill();
  thread(c, o.b, 0.008, 0.75);
  c.save();
  c.clip();
  // the folds it hangs in
  for (const [u, up, width] of [
    [-0.72, 0.15, 0.022],
    [-0.4, 0.1, 0.016],
    [0.14, 0.07, 0.014],
    [0.46, 0.11, 0.018],
    [0.76, 0.17, 0.022],
  ]) {
    c.beginPath();
    c.moveTo(u * rim - width, hem + 0.1);
    c.quadraticCurveTo(u * rim - width * 0.4, hem - 0.02, u * side * 0.95, hem - up);
    c.quadraticCurveTo(u * rim + width * 0.6, hem - 0.02, u * rim + width, hem + 0.1);
    wash(c, k, u < 0 ? "b" : "f", 0.42);
  }
  c.restore();
  gleam(c, k, side, hem - 0.2, top);
  face(c, k, -0.165, 0.056, true);
}
// Teacup Jelly: a cup upside down, with its foot in the air and its handle at the side. China does
// not give, so a frill under its rim does the swimming. It turns inside out when it opens.
function drawTeacup(c, k) {
  const { o, C, flat } = k,
    open = k.open(0),
    half = 0.27,
    y = -0.055,
    top = -0.315,
    // how far the frill hangs below the rim, or stands up over it
    drop = 0.075 - 0.125 * open,
    reach = half * (0.84 + 0.3 * open);
  c.save();
  c.translate(0, 0.012 * open - 0.006);
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const long = [0.4, 0.2, 0.3, 0.16, 0.35][(i * 3) % 5];
    trail(c, k, ((i + 0.5) / 5 - 1) * half * 0.82, y, long, 0.0085, i * 1.7);
  }
  fade(c, k, "f", y, 0.42, 1, 0.35);
  c.beginPath();
  trail(c, k, -0.075, y, 0.33, 0.036, 1, 0.3);
  trail(c, k, 0.08, y, 0.3, 0.036, 3, 0.3);
  fade(c, k, "a", y, 0.34, 0.9, 0.2);
  // it rocks a little, as one does on a saucer
  c.translate(0, y);
  c.rotate(Math.sin(k.t * 1.1) * 0.045);
  c.translate(0, -y);
  // the dark inside the cup
  c.beginPath();
  oval(c, 0, y, half * 0.95, 0.034);
  wash(c, k, "f", 0.85);
  // the handle
  c.beginPath();
  c.moveTo(half * 0.76, top + 0.075);
  c.bezierCurveTo(half + 0.13, top + 0.02, half + 0.14, y - 0.035, half * 0.93, y - 0.055);
  c.strokeStyle = C("c");
  c.lineWidth = 0.042;
  c.stroke();
  if (!flat) thread(c, o.a, 0.012, 0.9);
  // the foot
  c.fillStyle = C("c");
  c.beginPath();
  c.roundRect(-0.115, top - 0.034, 0.23, 0.06, 0.014);
  c.fill();
  const cup = () => {
    c.beginPath();
    c.moveTo(-half, y);
    c.bezierCurveTo(-half * 0.93, y - 0.13, -half * 0.72, top, -0.12, top);
    c.lineTo(0.12, top);
    c.bezierCurveTo(half * 0.72, top, half * 0.93, y - 0.13, half, y);
    c.quadraticCurveTo(0, y + 0.07, -half, y);
    c.closePath();
  };
  cup();
  wash(c, k, "c", 0.97);
  // from under the rim on one side to the other, and back along its own scalloped edge
  const frill = () => {
    c.beginPath();
    c.moveTo(-half * 0.99, y);
    c.quadraticCurveTo(0, y + 0.066, half * 0.99, y);
    c.quadraticCurveTo(reach * 1.06, y + drop * 0.2, reach, y + drop * 0.7);
    lobes(c, reach, y + drop * 0.7, 10, () => drop * 0.45, -0.03);
    c.quadraticCurveTo(-reach * 1.06, y + drop * 0.2, -half * 0.99, y);
  };
  if (flat) {
    frill();
    c.fill();
    return c.restore();
  }
  c.save();
  cup();
  c.clip();
  c.beginPath();
  c.moveTo(half * 0.45, top - 0.01);
  c.bezierCurveTo(half * 0.7, top + 0.1, half * 0.6, y - 0.06, half * 0.52, y + 0.05);
  c.lineTo(half * 1.2, y + 0.05);
  c.lineTo(half * 1.2, top);
  wash(c, k, "f", 0.28);
  // lit from below
  lamp(c, y + 0.02, 0.24, [0, o.a, 0.5], [1, o.a, 0]);
  c.fillRect(-half, top, half * 2, 0.4);
  // a painted rim and a few flowers
  for (const [up, width] of [
    [0.012, 0.024],
    [0.047, 0.007],
  ]) {
    c.beginPath();
    c.moveTo(-half * 1.05, y - up);
    c.quadraticCurveTo(0, y + 0.07 - up, half * 1.05, y - up);
    thread(c, o.a, width);
  }
  for (const [fx, fy, size] of [
    [-0.165, 0.125, 0.017],
    [0, 0.055, 0.015],
    [0.165, 0.125, 0.017],
  ]) {
    // painted by hand
    const x = fx + k.off(0.018),
      dy = fy + k.off(0.012),
      r = size * k.vary(1, 0.7, 1.7),
      turn = k.off(0.6);
    c.fillStyle = o.f;
    c.beginPath();
    leaf(c, x, top + dy, 0.35, r * 2.9, r * 0.8);
    leaf(c, x, top + dy, Math.PI - 0.35, r * 2.9, r * 0.8);
    c.fill();
    c.fillStyle = o.a;
    for (let i = 0; i < 5; i++)
      dot(c, x + Math.cos(i * 1.257 + turn) * r, top + dy + Math.sin(i * 1.257 + turn) * r, r * 0.68);
    c.fillStyle = o.b;
    dot(c, x, top + dy, r * 0.55);
  }
  c.restore();
  c.beginPath();
  c.moveTo(-0.085, top - 0.016);
  c.lineTo(0.02, top - 0.016);
  thread(c, o.b, 0.012);
  c.beginPath();
  c.moveTo(-half * 0.82, y - 0.085);
  c.quadraticCurveTo(-half * 0.74, top + 0.07, -half * 0.5, top + 0.028);
  thread(c, o.b, 0.016);
  // pink outside, and paler on the side it shows when it has turned
  frill();
  wash(c, k, "a", 0.94);
  if (drop < 0) wash(c, k, "b", clamp(-drop * 14, 0, 0.55));
  thread(c, o.b, 0.007, 0.8);
  face(c, k, -0.145, 0.05);
  c.restore();
}

/* ----- turtles ----- */
// A flipper from its shoulder at 0,0, out along x and curling back at the tip
function flipper(c, k, x, y, turn, long, wide, far) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.beginPath();
  c.moveTo(-0.04, -wide * 0.5);
  c.bezierCurveTo(long * 0.4, -wide * 1.05, long * 0.8, -wide * 0.7, long, wide * 0.5);
  c.bezierCurveTo(long * 0.82, wide * 0.62, long * 0.4, wide * 0.9, -0.04, wide * 0.55);
  c.closePath();
  c.fillStyle = k.C("f");
  c.fill();
  if (!k.flat) {
    if (far) wash(c, { C: () => INK }, "", 0.32);
    else {
      // scales, larger along the front edge
      const whole = c.globalAlpha;
      c.fillStyle = k.o.b;
      c.globalAlpha = whole * 0.5;
      for (let i = 0; i < 4; i++) {
        const u = 0.24 + i * 0.145;
        dot(c, long * u, -wide * (0.42 - u * 0.24), long * 0.056, wide * (0.23 - u * 0.09), 0.16);
        if (i < 3)
          dot(c, long * (u + 0.06), wide * (0.1 + u * 0.08), long * 0.04, wide * 0.12, 0.16);
      }
      c.globalAlpha = whole;
    }
  }
  c.restore();
}
// A spot on the shell: from its back edge at -1 to its front at 1, and from the rim at 0 to the top
const dome = (u, v) => [
  -0.025 + u * 0.315 * Math.sqrt(1 - Math.min(1, v * 0.95) ** 2),
  0.075 - v * (0.285 + 0.012 * (1 - u * u)),
];
const SCUTES = [
  // the plates round the edge, the large ones on its side and those along its back
  ...Array.from({ length: 9 }, (_, i) => [-0.985 + i * 0.219, 0, 0.21, 0.13]),
  ...[-0.9, -0.44, 0.02, 0.48].map((u) => [u, 0.18, 0.42, 0.44]),
  ...[-0.86, -0.28, 0.3].map((u) => [u, 0.67, 0.54, 0.3]),
];
function carapace(c, k) {
  const { o, flat } = k;
  c.beginPath();
  c.moveTo(-0.355, 0.085);
  c.bezierCurveTo(-0.32, -0.29, 0.21, -0.32, 0.3, 0.075);
  c.quadraticCurveTo(0, 0.165, -0.355, 0.085);
  c.fillStyle = k.C("c");
  c.fill();
  if (flat) return;
  // the seams are darker than the plates
  wash(c, { C: () => INK }, "", 0.34);
  SCUTES.forEach(([u, v, wide, tall], i) => {
    const bow = 0.035 * (1 - v),
      corner = (a, b) => {
        const [x, y] = dome(u + wide * a, v + tall * b);
        return [x, y + bow * (1 - (u + wide * a) ** 2)];
      };
    c.beginPath();
    if (i < 9)
      for (const p of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ])
        c.lineTo(...corner(...p));
    else
      for (const p of [
        [0.1, 0],
        [0.9, 0],
        [1, 0.5],
        [0.86, 1],
        [0.14, 1],
        [0, 0.5],
      ])
        c.lineTo(...corner(...p));
    c.closePath();
    c.fillStyle = o.c;
    c.fill();
    if (i < 9) return wash(c, k, "b", 0.32);
    // lit from above, and ringed like wood
    wash(c, k, "b", 0.1 + v * 0.22);
    c.beginPath();
    for (const [a, b] of [
      [0.28, 0.24],
      [0.72, 0.24],
      [0.76, 0.52],
      [0.68, 0.78],
      [0.32, 0.78],
      [0.24, 0.52],
    ])
      c.lineTo(...corner(a, b));
    c.closePath();
    wash(c, k, "b", k.vary(0.3, 0, 0.85));
  });
}
// The old ferry bell, with its rope still tied to it
function bellShell(c, k) {
  const { o, flat } = k,
    shape = () => {
      c.beginPath();
      c.moveTo(-0.385, 0.115);
      c.bezierCurveTo(-0.28, 0.05, -0.255, -0.03, -0.245, -0.14);
      c.bezierCurveTo(-0.235, -0.28, -0.15, -0.34, -0.02, -0.34);
      c.bezierCurveTo(0.11, -0.34, 0.2, -0.28, 0.21, -0.14);
      c.bezierCurveTo(0.22, -0.03, 0.245, 0.05, 0.335, 0.115);
      c.quadraticCurveTo(0, 0.17, -0.385, 0.115);
      c.closePath();
    };
  // the crown it hangs by
  c.strokeStyle = k.C("c");
  c.lineWidth = 0.028;
  c.beginPath();
  oval(c, -0.02, -0.372, 0.038, 0.042);
  c.stroke();
  c.fillStyle = k.C("c");
  shape();
  c.fill();
  if (flat) return;
  c.save();
  shape();
  c.clip();
  const across = (y, bow) => {
    c.beginPath();
    c.moveTo(-0.42, y);
    c.quadraticCurveTo(-0.02, y + bow, 0.38, y);
  };
  // bright on one side and dark on the other
  c.beginPath();
  c.moveTo(-0.13, -0.33);
  c.bezierCurveTo(-0.2, -0.2, -0.18, -0.04, -0.27, 0.13);
  c.lineTo(-0.18, 0.15);
  c.bezierCurveTo(-0.1, -0.04, -0.12, -0.2, -0.07, -0.33);
  wash(c, k, "b", 0.7);
  c.beginPath();
  c.moveTo(0.08, -0.35);
  c.bezierCurveTo(0.15, -0.2, 0.1, -0.02, 0.18, 0.16);
  c.lineTo(0.4, 0.16);
  c.lineTo(0.4, -0.35);
  wash(c, k, "a", 0.38);
  // the heavy lip, and rings cast into it
  across(0.105, 0.09);
  thread(c, o.a, 0.05, 0.4);
  for (const [y, bow, width, color] of [
    [0.055, 0.085, 0.014, o.b],
    [0.03, 0.08, 0.007, o.a],
    [-0.215, 0.05, 0.012, o.b],
    [-0.237, 0.05, 0.007, o.a],
  ]) {
    across(y, bow);
    thread(c, color, width, 0.85);
  }
  // the ferry, on a wave
  c.beginPath();
  c.moveTo(-0.115, -0.065);
  c.lineTo(0.085, -0.065);
  c.quadraticCurveTo(0.065, -0.02, 0.04, -0.012);
  c.lineTo(-0.08, -0.012);
  c.quadraticCurveTo(-0.105, -0.03, -0.115, -0.065);
  c.rect(-0.075, -0.098, 0.11, 0.024);
  c.rect(-0.03, -0.15, 0.028, 0.044);
  wash(c, k, "a", 0.85);
  c.beginPath();
  c.moveTo(-0.15, 0.012);
  for (let i = 0; i < 4; i++) {
    const x = -0.15 + i * 0.068;
    c.quadraticCurveTo(x + 0.017, -0.004, x + 0.034, 0.012);
    c.quadraticCurveTo(x + 0.051, 0.028, x + 0.068, 0.012);
  }
  thread(c, o.a, 0.009, 0.85);
  // green where the sea has been at it
  c.beginPath();
  for (const [x, y, a, b] of [
    [-0.23, -0.1, 0.035, 0.05],
    [-0.2, -0.05, 0.022, 0.03],
    [0.17, -0.25, 0.05, 0.03],
    [0.13, -0.275, 0.03, 0.02],
    [0.24, 0.075, 0.055, 0.026],
    [-0.3, 0.09, 0.05, 0.02],
    [0.16, 0.0, 0.02, 0.03],
  ]) {
    c.moveTo(x + a, y);
    oval(c, x, y, a, b, 0.3);
  }
  wash(c, k, "f", 0.6);
  c.restore();
  // a frayed end of rope
  c.beginPath();
  c.moveTo(-0.045, -0.4);
  c.quadraticCurveTo(-0.13, -0.43, -0.165, -0.345);
  c.quadraticCurveTo(-0.185, -0.29, -0.225, -0.285 + k.w * 0.012);
  thread(c, o.b, 0.02);
  c.beginPath();
  for (let i = 0; i < 5; i++) {
    const u = i / 5;
    c.moveTo(-0.075 - u * 0.09, -0.418 + u * 0.05);
    c.lineTo(-0.088 - u * 0.09, -0.4 + u * 0.055);
  }
  thread(c, o.a, 0.006, 0.8);
}
export function drawTurtle(c, k) {
  const { o, C, flat, t, pose } = k,
    s = Math.sin(t * 2.6) * 0.35 * k.stroke,
    late = Math.sin(t * 2.6 - 0.5) * 0.35 * k.stroke,
    shut = o.shut;
  // The pair on the far side. They tuck in as it turns, when the near ones stand for both.
  const far = pose ? clamp(1 - pose.turn * 4, 0, 1) : 1;
  if (!shut && far > 0.02) {
    flipper(c, k, 0.2, 0.06, 1.05 + late, 0.25 * far, 0.075, true);
    flipper(c, k, -0.17, 0.07, 1.95 - late * 0.6, 0.15 * far, 0.06, true);
  }
  // tail
  c.fillStyle = C("f");
  c.beginPath();
  c.moveTo(-0.28, 0.02);
  c.quadraticCurveTo(-0.38, 0.04, -0.44, 0.095);
  c.quadraticCurveTo(-0.36, 0.115, -0.28, 0.1);
  c.fill();
  // The soft underside
  c.beginPath();
  c.moveTo(-0.29, 0.07);
  c.quadraticCurveTo(-0.02, 0.2, 0.26, 0.07);
  c.closePath();
  wash(c, k, "b", 1);
  if (shut) {
    // All that shows of its feet
    c.fillStyle = C("f");
    dot(c, 0.17, 0.115, 0.055, 0.035);
    dot(c, -0.21, 0.115, 0.05, 0.03);
  } else {
    // neck and head, with a blunt beak
    c.fillStyle = C("f");
    c.beginPath();
    c.moveTo(0.2, -0.05);
    c.bezierCurveTo(0.27, -0.05, 0.29, -0.09, 0.37, -0.092);
    c.bezierCurveTo(0.45, -0.092, 0.485, -0.045, 0.5, 0.012);
    c.bezierCurveTo(0.49, 0.05, 0.43, 0.075, 0.375, 0.07);
    c.bezierCurveTo(0.3, 0.075, 0.28, 0.1, 0.2, 0.1);
    c.closePath();
    c.fill();
    if (!flat) {
      // folds in its neck and plates on its cheek
      c.beginPath();
      for (const x of [0.275, 0.3]) {
        c.moveTo(x, -0.045);
        c.quadraticCurveTo(x + 0.018, 0.015, x - 0.004, 0.07);
      }
      thread(c, INK, 0.007, 0.25);
      c.beginPath();
      for (const [x, y, a, b] of [
        [0.345, -0.045, 0.021, 0.017],
        [0.385, -0.072, 0.019, 0.011],
        [0.345, 0.002, 0.018, 0.018],
        [0.375, 0.037, 0.02, 0.013],
        [0.428, -0.071, 0.014, 0.008],
      ]) {
        c.moveTo(x + a, y);
        oval(c, x, y, a, b, 0.2);
      }
      wash(c, k, "b", 0.5);
      c.beginPath();
      c.moveTo(0.495, 0.014);
      c.quadraticCurveTo(0.445, 0.048 + k.gulp * 0.03, 0.4, 0.022);
      if (k.gulp > 0.02) wash(c, { C: () => INK }, "", 0.6);
      thread(c, INK, 0.01, 0.55);
    }
  }
  if (!shut) {
    flipper(c, k, 0.155, 0.06, 1.2 + s, 0.325, 0.085);
    flipper(c, k, -0.21, 0.06, 2.15 - s * 0.6, 0.22, 0.068);
  }
  if (o.bell) bellShell(c, k);
  else carapace(c, k);
  if (shut) {
    if (!flat) {
      // It looks out of the dark.
      c.fillStyle = INK;
      dot(c, o.bell ? 0.262 : 0.262, 0.065, 0.032, 0.024, 0.5);
      c.fillStyle = o.b;
      dot(c, 0.262, 0.06, 0.007);
      dot(c, 0.28, 0.067, 0.006);
    }
  } else {
    k.eye(0.415, -0.024, 0.027, o.f);
    if (o.bell && !flat) {
      // Old, and only half awake
      c.fillStyle = o.f;
      c.beginPath();
      c.arc(0.415, -0.024, 0.029, Math.PI * 1.03, Math.PI * 1.97);
      c.quadraticCurveTo(0.415, -0.008, 0.386, -0.027);
      c.fill();
      c.beginPath();
      c.moveTo(0.386, -0.027);
      c.quadraticCurveTo(0.415, -0.008, 0.444, -0.027);
      thread(c, INK, 0.008, 0.6);
    }
  }
  if (o.bloom) waterLily(c, k, -0.075, -0.212);
}
function waterLily(c, k, x, y) {
  // on a small leaf of its own
  c.fillStyle = k.C("f");
  dot(c, x, y + 0.008, 0.1, 0.02, -0.02);
  for (const [count, long, wide, spread, color, alpha] of [
    [6, 0.115, 0.026, 1.18, "a", 1],
    [5, 0.092, 0.026, 0.92, "a", 1],
    [3, 0.06, 0.022, 0.5, "b", 0.55],
  ])
    for (let i = 0; i < count; i++) {
      const u = (i / (count - 1)) * 2 - 1;
      c.beginPath();
      leaf(
        c,
        x + u * 0.012,
        y + 0.006,
        -Math.PI / 2 + u * spread,
        long * (1 - Math.abs(u) * 0.12),
        wide,
      );
      wash(c, k, color, alpha);
      if (!k.flat) thread(c, color === "a" ? "#ffffff" : k.o.a, 0.005, 0.6);
    }
  if (k.flat) return;
  c.fillStyle = "#fff3b8";
  dot(c, x, y - 0.012, 0.017, 0.013);
}

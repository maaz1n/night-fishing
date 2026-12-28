import { thread, wash } from "./finery.js";
import { TAU } from "./util.js";

/* ---------- How the myths look ---------- */
// drawFish calls these in place of its own parts, as it does for those in finery.js. What they do is in
// myths.js.
const INK = "#1a1d38";
const dot = (c, x, y, a, b = a, turn = 0) => {
  c.moveTo(x + Math.cos(turn) * a, y + Math.sin(turn) * a);
  c.ellipse(x, y, a, b, turn, 0, TAU);
};
const paint = (c, color, alpha = 1) => {
  const whole = c.globalAlpha;
  c.globalAlpha = whole * alpha;
  c.fillStyle = color;
  c.fill();
  c.globalAlpha = whole;
};
// Light around a point. `alpha` is how strong it is in the middle, as two hex digits.
function glow(c, x, y, r, color, alpha = "b0") {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color + alpha);
  g.addColorStop(0.35, color + "50");
  g.addColorStop(1, color + "00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/* ----- The Traveller ----- */
// A round fish in a straw hat, with a paper lantern on a string in its mouth
const LAMP = [0.478, 0.055],
  // where the middle of the brim is, how far it is turned, half its width, and its height
  HAT = { x: 0.212, y: -0.176, turn: 0.235, w: 0.268, h: 0.215 };
function lantern(c, k) {
  // In dark water the rest of it is only a shape, but its lantern is lit. In the sketchbook's outline
  // it is not.
  const off = k.flat && !k.pose?.lamp,
    frame = off ? k.C("f") : "#3a2c22";
  c.save();
  c.translate(...LAMP);
  c.rotate(k.w * 0.09);
  c.scale(1.35, 1.35);
  // Any wider and the edge of the picture would show as the fish turns round. See turn.js.
  if (!off) glow(c, 0, 0.115, 0.145, "#ffcf7a");
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, 0.05);
  thread(c, frame, 0.01);
  c.beginPath();
  dot(c, 0, 0.11, 0.05, 0.058);
  paint(c, off ? frame : "#f3a24e");
  if (!off) {
    c.save();
    c.clip();
    glow(c, 0, 0.12, 0.055, "#fff3c0", "ff");
    // the folds in the paper
    c.beginPath();
    for (const y of [0.075, 0.093, 0.111, 0.129, 0.147]) {
      c.moveTo(-0.055, y);
      c.quadraticCurveTo(0, y + 0.009, 0.055, y);
    }
    thread(c, "#a8532a", 0.004, 0.6);
    c.restore();
  }
  c.beginPath();
  c.roundRect(-0.022, 0.047, 0.044, 0.012, 0.004);
  c.roundRect(-0.022, 0.161, 0.044, 0.012, 0.004);
  paint(c, frame);
  // a tassel
  c.beginPath();
  for (const x of [-0.008, 0, 0.008]) {
    c.moveTo(x * 0.5, 0.172);
    c.lineTo(x, 0.205);
  }
  thread(c, off ? frame : "#c8483a", 0.005);
  c.restore();
}
function hat(c, k) {
  const { x, y, turn, w, h } = HAT,
    line = "#7a5a2c";
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.beginPath();
  c.moveTo(-w, 0.03);
  c.quadraticCurveTo(-w * 0.38, -h * 0.3, 0, -h);
  c.quadraticCurveTo(w * 0.38, -h * 0.3, w, 0.03);
  c.quadraticCurveTo(0, 0.085, -w, 0.03);
  c.closePath();
  paint(c, k.flat ? k.C("f") : "#e3c27c");
  if (!k.flat) {
    c.clip();
    // straw, from the point down
    c.beginPath();
    for (let i = -7; i <= 7; i++) {
      c.moveTo(0, -h);
      c.quadraticCurveTo(i * w * 0.052, -h * 0.3, i * w * 0.15, 0.09);
    }
    thread(c, line, 0.006, 0.5);
    // and round
    c.beginPath();
    for (const [up, out] of [
      [0.63, 0.23],
      [0.34, 0.42],
      [0.08, 0.7],
    ]) {
      c.moveTo(-w * out, -h * up);
      c.quadraticCurveTo(0, -h * up + 0.035, w * out, -h * up);
    }
    thread(c, line, 0.006, 0.4);
    c.beginPath();
    c.moveTo(-w * 1.02, 0.026);
    c.quadraticCurveTo(0, 0.08, w * 1.02, 0.026);
    thread(c, line, 0.02, 0.55);
  }
  c.restore();
}
const traveller = {
  eye: [0.285, 0.022, 0.058],
  coat(c, k) {
    // soft saddles over its back, and a few freckles
    c.beginPath();
    for (const [x, y, a, b] of [
      [0, -0.215, 0.055, 0.1],
      [-0.115, -0.165, 0.042, 0.085],
      [-0.205, -0.105, 0.03, 0.06],
    ])
      dot(c, x, y, a, b, 0.12);
    paint(c, k.o.f, 0.42);
    c.beginPath();
    for (const [x, y, r] of [
      [0.09, -0.02, 0.009],
      [0.05, 0.022, 0.007],
      [0.115, 0.03, 0.006],
      [-0.01, -0.03, 0.007],
      [-0.07, 0.005, 0.006],
    ])
      dot(c, x, y, r);
    paint(c, k.o.f, 0.5);
    // the shade of its hat
    c.save();
    c.translate(HAT.x, HAT.y);
    c.rotate(HAT.turn);
    c.beginPath();
    c.ellipse(0.02, 0.041, HAT.w * 0.85, 0.04, 0, 0, TAU);
    c.restore();
    paint(c, INK, 0.17);
    // Its lantern lights its chin.
    glow(c, 0.47, 0.2, 0.26, "#ffd98a", "90");
  },
  face(c, k) {
    c.beginPath();
    c.moveTo(0.466, 0.06);
    c.quadraticCurveTo(0.44, 0.09 + k.gulp * 0.05, 0.405, 0.075);
    if (k.gulp > 0.02) paint(c, INK, 0.7);
    thread(c, INK, 0.012, 0.6);
    // a warm cheek
    c.beginPath();
    dot(c, 0.325, 0.105, 0.03, 0.018);
    paint(c, "#e8806a", 0.55);
  },
  over(c, k) {
    if (!k.flat) {
      // the cord that keeps its hat on
      c.beginPath();
      c.moveTo(0.15, -0.145);
      c.bezierCurveTo(0.155, 0.002, 0.187, 0.132, 0.262, 0.182);
      thread(c, "#8a5a3a", 0.009, 0.9);
    }
    lantern(c, k);
    hat(c, k);
  },
};
// The light its lantern gives the water round about, for one `L` long
export function lampGlow(c, L, t) {
  const [x, y] = [LAMP[0] * L, (LAMP[1] + 0.15) * L];
  glow(c, x, y, 64 + Math.sin(t * 2.3) * 3, "#ffcf7a", "70");
}

/* ----- The Follower ----- */
// Smoke at one end and teeth at the other. `gape` in its pose is how far its mouth is open, 0 to 1.
const wisp = (c, x, y, long, rise, wide, t, n, power = 1) => {
  const s = (u) => Math.sin(t * 2.6 - u * 4.2 + n * 1.7) * 0.034 * u * power,
    up = [],
    low = [];
  for (let i = 0; i <= 20; i++) {
    const u = i / 20,
      px = x - long * u,
      py = y + rise * u * (0.5 + 0.5 * u) + s(u),
      w = wide * Math.sin(Math.min(1, u * 3.2) * 1.571) * (1 - u ** 1.4);
    up.push([px, py - w]);
    low.unshift([px, py + w]);
  }
  [...up, ...low].forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)));
  c.closePath();
};
const HINGE = [0.13, 0.055];
let jaw = 0; // set in tail, which drawFish calls first
const REST = 0.13;
const about = ([x, y], turn) => {
  const [a, b] = [x - HINGE[0], y - HINGE[1]],
    s = Math.sin(turn),
    q = Math.cos(turn);
  return [HINGE[0] + a * q - b * s, HINGE[1] + a * s + b * q];
};
const U = (x, y) => about([x, y], -jaw * 0.44), // with its upper jaw
  D = (x, y) => about([x, y], jaw * 0.62), // with its lower one
  half = (x, y) => about([x, y], -jaw * 0.2);
// the edges of its mouth, from the hinge at 0 to the tip at 1
const bez = (p, q, r, u) =>
  [0, 1].map((i) => (1 - u) ** 2 * p[i] + 2 * u * (1 - u) * q[i] + u * u * r[i]);
const upper = (u) => bez(HINGE, U(0.33, 0.075), U(0.49, 0.012), u),
  lower = (u) => bez(HINGE, D(0.33, 0.1), D(0.515, 0.03), u);
const body = (c) => {
  c.beginPath();
  c.moveTo(-0.37, -0.026);
  c.bezierCurveTo(-0.2, -0.06, -0.12, -0.165, 0.02, -0.178);
  c.bezierCurveTo(...half(0.12, -0.187), ...U(0.2, -0.185), ...U(0.285, -0.158));
  // a heavy brow, then a long flat snout
  c.bezierCurveTo(...U(0.35, -0.142), ...U(0.36, -0.1), ...U(0.41, -0.082));
  c.bezierCurveTo(...U(0.47, -0.066), ...U(0.51, -0.03), ...U(0.49, 0.012));
  for (let i = 9; i >= 0; i--) c.lineTo(...upper(i / 10));
  for (let i = 1; i <= 10; i++) c.lineTo(...lower(i / 10));
  c.bezierCurveTo(...D(0.53, 0.075), ...D(0.45, 0.135), ...D(0.33, 0.158));
  c.bezierCurveTo(...D(0.24, 0.178), 0.12, 0.172 + jaw * 0.03, 0.03, 0.165);
  c.bezierCurveTo(-0.1, 0.15, -0.2, 0.06, -0.37, 0.026);
  c.closePath();
};
// Long thin teeth, no two the same. They point into its mouth and a little back.
const TEETH = [
  [0.97, 0.062, 0],
  [0.88, 0.036, 0],
  [0.79, 0.075, 0],
  [0.7, 0.034, 0],
  [0.61, 0.055, 0],
  [0.51, 0.03, 0],
  [0.41, 0.038, 0],
  [0.31, 0.022, 0],
  [0.985, 0.088, 1],
  [0.9, 0.042, 1],
  [0.82, 0.03, 1],
  [0.735, 0.068, 1],
  [0.65, 0.032, 1],
  [0.56, 0.05, 1],
  [0.46, 0.028, 1],
  [0.36, 0.032, 1],
];
const teeth = (c, low) => {
  c.beginPath();
  for (const [u, long, which] of TEETH) {
    if (which !== low) continue;
    const at = low ? lower : upper,
      [x, y] = at(u),
      [a, b] = at(u - 0.02),
      n = Math.hypot(x - a, y - b),
      dx = (x - a) / n,
      dy = (y - b) / n,
      m = low ? 1 : -1, // into the mouth
      nx = dy * m,
      ny = -dx * m,
      wide = 0.0085 + long * 0.05;
    c.moveTo(x + dx * wide - nx * 0.006, y + dy * wide - ny * 0.006);
    c.quadraticCurveTo(
      x + nx * long * 0.5 + dx * wide * 0.5,
      y + ny * long * 0.5 + dy * wide * 0.5,
      x + nx * long - dx * long * 0.22,
      y + ny * long - dy * long * 0.22,
    );
    c.quadraticCurveTo(
      x + nx * long * 0.4 - dx * wide,
      y + ny * long * 0.4 - dy * wide,
      x - dx * wide - nx * 0.006,
      y - dy * wide - ny * 0.006,
    );
    c.closePath();
  }
};
const bones = (c, x, y, s) => {
  // head, spine, ribs and tail
  c.moveTo(x + s, y);
  c.quadraticCurveTo(x + s * 0.7, y - s * 0.36, x + s * 0.42, y - s * 0.26);
  c.lineTo(x + s * 0.42, y + s * 0.26);
  c.quadraticCurveTo(x + s * 0.7, y + s * 0.36, x + s, y);
  c.moveTo(x + s * 0.42, y);
  c.lineTo(x - s * 0.8, y);
  for (const [i, r] of [
    [0.18, 0.34],
    [-0.08, 0.3],
    [-0.34, 0.2],
  ]) {
    c.moveTo(x + s * i, y - s * r);
    c.lineTo(x + s * (i + 0.07), y);
    c.lineTo(x + s * i, y + s * r);
  }
  c.moveTo(x - s * 1.08, y - s * 0.3);
  c.lineTo(x - s * 0.8, y);
  c.lineTo(x - s * 1.08, y + s * 0.3);
};
const follower = {
  eye: [0.3, -0.09, 0.0001], // its own is in `over`
  body,
  tail(c, k) {
    jaw = k.pose?.gape ?? REST + k.gulp * 0.22;
    c.fillStyle = k.C("f");
    c.beginPath();
    wisp(c, 0.06, -0.02, 0.42, -0.17, 0.03, k.t, 0);
    wisp(c, 0.06, 0.02, 0.38, 0.17, 0.028, k.t, 2);
    wisp(c, 0.02, 0.012, 0.44, 0.07, 0.022, k.t, 3);
    c.fill();
    c.fillStyle = k.C("c");
    c.beginPath();
    wisp(c, 0.14, 0, 0.58, -0.02, 0.05, k.t, 1);
    c.fill();
  },
  fins(c, k) {
    c.fillStyle = k.C("f");
    c.beginPath();
    wisp(c, 0.2, -0.14, 0.46, -0.2, 0.05, k.t, 3, 0.8);
    wisp(c, 0.12, -0.14, 0.42, -0.15, 0.042, k.t, 4, 0.8);
    wisp(c, 0.03, -0.125, 0.4, -0.11, 0.036, k.t, 5, 0.8);
    wisp(c, -0.07, -0.085, 0.34, -0.08, 0.028, k.t, 6, 0.8);
    wisp(c, 0.12, 0.12, 0.34, 0.17, 0.04, k.t, 7, 0.8);
    wisp(c, 0, 0.11, 0.32, 0.11, 0.03, k.t, 8, 0.8);
    wisp(c, -0.1, 0.07, 0.28, 0.07, 0.022, k.t, 9, 0.8);
    c.fill();
    // the inside of its mouth, as deep as the skin between its jaws
    const a = upper(0.72),
      b = lower(0.72);
    if (!k.flat) {
      c.beginPath();
      c.moveTo(...HINGE);
      for (let i = 1; i <= 10; i++) c.lineTo(...upper(i / 10));
      c.quadraticCurveTo((a[0] + b[0]) / 2 - jaw * 0.05, (a[1] + b[1]) / 2, ...lower(1));
      for (let i = 9; i > 0; i--) c.lineTo(...lower(i / 10));
      c.closePath();
      const g = c.createRadialGradient(...HINGE, 0.02, ...HINGE, 0.36);
      g.addColorStop(0, "#05060f");
      g.addColorStop(0.45, "#2a0c25");
      g.addColorStop(1, "#6b2340");
      c.fillStyle = g;
      c.fill();
      // what it has just caught goes here, behind its teeth
      k.pose?.held?.(c);
    }
  },
  coat(c, k) {
    // it only has a colour near its face. The rest is as dark as the water.
    const g = c.createLinearGradient(0.5, 0, -0.3, 0);
    g.addColorStop(0, k.o.b + "ff");
    g.addColorStop(0.4, k.o.b + "70");
    g.addColorStop(1, k.o.b + "00");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(...HINGE);
    c.lineTo(...D(0.7, 0.07));
    c.lineTo(...D(0.6, 0.4));
    c.lineTo(-0.36, 0.4);
    c.lineTo(-0.36, 0.02);
    c.quadraticCurveTo(-0.08, 0.1, ...HINGE);
    c.fill();
    // light along the top of its snout and its brow
    c.beginPath();
    c.moveTo(...U(0.47, -0.043));
    c.bezierCurveTo(...U(0.43, -0.075), ...U(0.36, -0.07), ...U(0.335, -0.125));
    c.bezierCurveTo(...U(0.28, -0.155), ...half(0.14, -0.175), 0.03, -0.163);
    thread(c, k.o.a, 0.013, 0.2);
    // old scars
    c.beginPath();
    for (const x of [0.025, 0.057, 0.089]) {
      c.moveTo(x, -0.145);
      c.quadraticCurveTo(x - 0.03, -0.1, x - 0.024, -0.048);
    }
    thread(c, k.o.a, 0.007, 0.42);
    // everything it has followed home
    const whole = c.globalAlpha;
    for (const [i, x, y, s] of [
      [0, 0.035, 0.02, 0.052],
      [1, -0.075, -0.052, 0.042],
      [2, -0.085, 0.038, 0.04],
      [3, -0.185, -0.02, 0.031],
      [4, -0.19, 0.034, 0.024],
    ]) {
      c.globalAlpha = whole * (0.42 + 0.22 * Math.sin(k.t * 1.1 - i * 0.9));
      c.beginPath();
      bones(c, x, y, s);
      thread(c, k.o.a, 0.0065);
    }
    c.globalAlpha = whole;
  },
  face(c, k) {
    // gills like cuts
    c.beginPath();
    for (const x of [0.125, 0.098, 0.071]) {
      c.moveTo(x + 0.012, 0.085);
      c.quadraticCurveTo(x - 0.016, 0.115, x - 0.004, 0.148);
    }
    thread(c, "#05060f", 0.009, 0.7);
    // lips
    c.beginPath();
    c.moveTo(...upper(1));
    for (let i = 9; i >= 0; i--) c.lineTo(...upper(i / 10));
    for (let i = 1; i <= 10; i++) c.lineTo(...lower(i / 10));
    thread(c, "#05060f", 0.011, 0.75);
  },
  side(c, k) {
    c.beginPath();
    wisp(c, 0.06, 0.115, 0.27, 0.15, 0.028, k.t, 8, 0.7);
    wash(c, k, "f", 1);
  },
  over(c, k) {
    for (const low of [0, 1]) {
      teeth(c, low);
      c.fillStyle = k.flat ? k.C("c") : low ? "#f3f1df" : "#dcdccb";
      c.fill();
      if (!k.flat) thread(c, "#05060f", 0.004, 0.45);
    }
    if (k.flat) return;
    // a small cold eye, far back under its brow
    const [x, y] = U(0.292, -0.072),
      r = 0.03,
      g = c.createRadialGradient(x, y, 0, x, y, r * 4);
    g.addColorStop(0, k.o.g + "90");
    g.addColorStop(0.35, k.o.g + "38");
    g.addColorStop(1, k.o.g + "00");
    c.fillStyle = g;
    c.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
    c.save();
    c.translate(x, y);
    c.rotate(-jaw * 0.44 + 0.22);
    c.beginPath();
    // the lid cuts straight across the top of it
    c.moveTo(-r * 1.1, -r * 0.5);
    c.lineTo(r * 1.15, -r * 0.28);
    c.bezierCurveTo(r * 1.1, r * 0.8, r * 0.2, r * 1.15, -r * 0.35, r * 0.95);
    c.bezierCurveTo(-r * 0.95, r * 0.7, -r * 1.2, r * 0.1, -r * 1.1, -r * 0.5);
    c.closePath();
    c.fillStyle = k.o.g;
    c.fill();
    thread(c, "#05060f", 0.008, 0.8);
    c.beginPath();
    dot(c, r * 0.22, r * 0.22, r * 0.16, r * 0.6);
    c.fillStyle = "#05060f";
    c.fill();
    c.beginPath();
    c.moveTo(-r * 1.5, -r * 0.72);
    c.lineTo(r * 1.6, -r * 0.3);
    thread(c, "#0a0c20", 0.017);
    c.restore();
  },
};

/* ----- The Nothing ----- */
// What it can be dressed as, painted for a fish one unit long, one for each water in WORN in myths.js
const fill = (c, color, x, y, w, h) => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};
const dots = (c, color, places, alpha = 1) => {
  c.beginPath();
  for (const [x, y, a, b = a, turn] of places) dot(c, x, y, a, b, turn);
  paint(c, color, alpha);
};
const lines = (c, color, wide, places) => {
  c.beginPath();
  for (const [x, y, X, Y] of places) {
    c.moveTo(x, y);
    c.lineTo(X, Y);
  }
  c.strokeStyle = color;
  c.lineWidth = wide;
  c.stroke();
};
export const DISGUISE = [
  // posts of the jetty, with a rope and some mussels
  (c) => {
    fill(c, "#37568c", -0.75, -0.6, 1.5, 1.2);
    fill(c, "#2c477a", 0.18, -0.6, 0.06, 1.2);
    fill(c, "#2c477a", -0.52, -0.6, 0.05, 1.2);
    fill(c, "#1b2346", -0.27, -0.6, 0.2, 1.2);
    fill(c, "#313d68", -0.25, -0.6, 0.045, 1.2);
    fill(c, "#b99b69", -0.285, -0.13, 0.23, 0.13);
    lines(c, "#8a6f49", 0.012, [-0.105, -0.07, -0.035].map((y) => [-0.285, y, -0.055, y + 0.012]));
    dots(c, "#5a6fa8", [[-0.22, 0.1, 0.03, 0.017, 0.6], [-0.13, 0.13, 0.03, 0.017, -0.5], [-0.2, 0.19, 0.03, 0.017, 1.2], [-0.11, 0.21, 0.026, 0.016, 0.3]]);
    glow(c, 0.32, -0.2, 0.3, "#ffd48a", "60");
  },
  // reeds
  (c) => {
    fill(c, "#24544a", -0.75, -0.6, 1.5, 1.2);
    for (const [x, w, color, lean] of [[-0.6, 0.05, "#3f8a58", 0.03], [-0.46, 0.08, "#7fb356", -0.03], [-0.33, 0.05, "#3a7d5b", 0.02], [-0.22, 0.045, "#5f9e55", 0.05], [-0.1, 0.09, "#86ba58", -0.02], [0.04, 0.045, "#3f8a58", 0.03], [0.13, 0.055, "#6aa653", -0.04], [0.27, 0.04, "#356f55", 0.02], [0.42, 0.06, "#4d9356", 0.03]]) {
      c.beginPath();
      c.moveTo(x, -0.6);
      c.lineTo(x + w, -0.6);
      c.lineTo(x + w + lean, 0.6);
      c.lineTo(x + lean, 0.6);
      paint(c, color);
    }
  },
  // the fence on the lake bed, and the stones by it
  (c) => {
    fill(c, "#2d5a92", -0.75, -0.6, 1.5, 0.75);
    fill(c, "#274a7c", -0.75, 0.13, 1.5, 0.5);
    lines(c, "#7f9fd0", 0.034, [[-0.75, -0.07, 0.6, -0.11], [-0.75, 0.07, 0.6, 0.03]]);
    lines(c, "#93b2de", 0.055, [[-0.41, 0.26, -0.43, -0.2], [-0.13, 0.26, -0.12, -0.21], [0.13, 0.26, 0.15, -0.23], [0.42, 0.26, 0.41, -0.2]]);
    dots(c, "#5f7fb5", [[-0.29, 0.22, 0.09, 0.05], [0.02, 0.25, 0.1, 0.05], [0.3, 0.24, 0.08, 0.045]]);
    dots(c, "#8fabd6", [[-0.31, 0.205, 0.045, 0.014], [0.0, 0.23, 0.05, 0.014]], 0.7);
  },
  // the wall of the reef, and a shelf of coral
  (c) => {
    fill(c, "#5b3d78", -0.75, -0.6, 1.5, 1.2);
    dots(c, "#6f5190", [[-0.42, -0.16, 0.09, 0.03], [-0.3, -0.1, 0.07, 0.024], [-0.38, 0.12, 0.08, 0.026], [0.14, -0.19, 0.08, 0.026], [0.38, 0.09, 0.07, 0.024], [0.2, 0.2, 0.08, 0.026]]);
    c.beginPath();
    c.moveTo(-0.26, -0.02);
    c.quadraticCurveTo(-0.09, 0.05, -0.08, 0.3);
    c.lineTo(0.03, 0.3);
    c.quadraticCurveTo(0.03, 0.05, 0.2, -0.02);
    paint(c, "#a05c86");
    dots(c, "#d98cb2", [[-0.03, -0.03, 0.25, 0.045]]);
    dots(c, "#b96d97", [[-0.2, -0.03, 0.018, 0.009], [-0.12, -0.045, 0.02, 0.009], [-0.05, -0.02, 0.022, 0.01], [0.04, -0.045, 0.018, 0.008], [0.12, -0.025, 0.022, 0.01]]);
  },
  ,
  // a moonflower, wide open
  (c) => {
    fill(c, "#4a68a4", -0.75, -0.6, 1.5, 1.2);
    lines(c, "#5b9a80", 0.035, [[-0.14, 0.05, -0.3, 0.6], [0.42, -0.6, 0.36, 0.6]]);
    for (const [n, r, color] of [[9, 0.29, "#d98cb8"], [9, 0.225, "#f3b3d1"], [6, 0.145, "#ffe3ee"]])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + r * 5;
        dots(c, color, [[-0.12 + Math.cos(a) * r * 0.55, -0.02 + Math.sin(a) * r * 0.55, r * 0.5, r * 0.24, a]]);
      }
    dots(c, "#fff3b8", [[-0.12, -0.02, 0.05]]);
  },
  // a wall in the city, with the light on
  (c) => {
    fill(c, "#4d7187", -0.75, -0.6, 1.5, 1.2);
    for (const [x, y, w] of [[-0.6, -0.2, 0.2], [0.2, -0.2, 0.17], [-0.48, -0.02, 0.18], [0.12, -0.02, 0.2], [-0.6, 0.16, 0.24], [0.26, 0.16, 0.2]])
      fill(c, "#5c839a", x, y - 0.09, w, 0.17);
    lines(c, "#3c5d72", 0.012, [[-0.75, -0.11, 0.75, -0.11], [-0.75, 0.07, 0.75, 0.07], [-0.75, 0.25, 0.75, 0.25], [-0.4, -0.3, -0.4, -0.11], [0.3, -0.11, 0.3, 0.07], [-0.3, 0.07, -0.3, 0.25], [0.2, 0.07, 0.2, 0.25]]);
    const arch = (g) => {
      c.beginPath();
      c.moveTo(-0.19 - g, 0.15 + g);
      c.lineTo(-0.19 - g, -0.06);
      c.arc(-0.08, -0.06, 0.11 + g, Math.PI, 0);
      c.lineTo(0.03 + g, 0.15 + g);
    };
    arch(0.035);
    paint(c, "#7fa3b5");
    arch(0);
    paint(c, "#ffd98a");
    lines(c, "#6b5a4c", 0.016, [[-0.08, -0.17, -0.08, 0.15], [-0.19, 0.0, 0.03, 0.0]]);
  },
];
// Bits of what it has been that have not come off: x, y, how big, and the blobs that make the shape
const SCRAPS = [
  [6, -0.06, -0.12, 0.42, [[0, 0, 0.085, 0.062, 0.1], [0.085, -0.035, 0.04, 0.03], [-0.065, 0.045, 0.03, 0.024]]],
  [1, -0.12, 0.085, 0.5, [[0, 0, 0.06, 0.045, 0.5], [0.055, 0.045, 0.03, 0.022]]],
  [3, 0.06, -0.035, 0.36, [[0, 0, 0.045, 0.036, -0.2], [0.05, -0.035, 0.018, 0.015]]],
];
// A plump plain fish with loose skin along its back, a curl on its head and a worried brow
const nothing = {
  eye: [0.262, -0.045, 0.062],
  tail(c, k) {
    const s = 1 + k.w * 0.05 * k.stroke;
    c.beginPath();
    c.moveTo(0.04, -0.045);
    c.bezierCurveTo(-0.05, -0.09, -0.11 * s, -0.17, -0.19 * s, -0.165);
    c.quadraticCurveTo(-0.185 * s, -0.12, -0.215 * s, -0.09);
    c.quadraticCurveTo(-0.185 * s, -0.04, -0.222 * s, 0.005);
    c.quadraticCurveTo(-0.185 * s, 0.045, -0.21 * s, 0.095);
    c.quadraticCurveTo(-0.18 * s, 0.12, -0.18 * s, 0.165);
    c.bezierCurveTo(-0.11 * s, 0.165, -0.05, 0.09, 0.04, 0.045);
    paint(c, k.C("f"));
    if (k.flat) return;
    c.beginPath();
    for (const [y, Y] of [[-0.03, -0.125], [-0.01, -0.045], [0.01, 0.045], [0.03, 0.125]]) {
      c.moveTo(-0.03, y);
      c.lineTo(-0.175 * s, Y);
    }
    thread(c, INK, 0.007, 0.22);
  },
  fins(c, k) {
    const sway = k.w * 0.016,
      frill = (from, tucks, m) => {
        const [x0, y0] = from;
        c.beginPath();
        c.moveTo(x0, y0 - m * 0.05);
        c.lineTo(x0, y0);
        let [px, py] = from;
        for (const [x, y, s] of tucks) {
          c.bezierCurveTo(px - 0.012, py + m * s, x - 0.045 - sway, y + m * s * 1.25, x, y);
          [px, py] = [x, y];
        }
        c.lineTo(px, py - m * 0.06);
        c.lineTo(0, 0);
        paint(c, k.C("f"));
      };
    frill([0.15, -0.235], [[0.075, -0.25, 0.07], [0, -0.25, 0.085], [-0.075, -0.232, 0.08], [-0.15, -0.195, 0.07], [-0.215, -0.145, 0.055]], -1);
    frill([0.06, 0.245], [[-0.01, 0.24, 0.045], [-0.08, 0.22, 0.055], [-0.15, 0.18, 0.05], [-0.21, 0.135, 0.04]], 1);
    c.beginPath();
    c.moveTo(0.19, -0.22);
    c.bezierCurveTo(0.18, -0.29, 0.225, -0.355, 0.285, -0.335 + k.w * 0.012);
    c.bezierCurveTo(0.33, -0.315, 0.305, -0.26, 0.268, -0.285);
    thread(c, k.C("f"), 0.026);
  },
  coat(c) {
    for (const [w, x, y, size, blobs] of SCRAPS) {
      c.save();
      c.translate(x, y);
      c.beginPath();
      for (const b of blobs) dot(c, ...b);
      c.clip();
      c.scale(size, size);
      // the part of it that is worth seeing
      c.translate(w === 1 ? 0.06 : 0.07, 0);
      DISGUISE[w](c);
      c.restore();
    }
    dots(c, "#ab9a83", [[0.12, -0.12, 0.008], [0.085, -0.095, 0.006], [0.14, -0.08, 0.006], [-0.15, -0.09, 0.007], [0, 0.09, 0.007], [0.03, 0.06, 0.005]], 0.7);
  },
  face(c, k) {
    dots(c, "#ee7f78", [[0.33, 0.062, 0.043, 0.024, -0.1], [0.2, 0.068, 0.034, 0.02, 0.1]], 0.6);
    // a mouth that does not know what to say
    c.beginPath();
    if (k.gulp > 0.15) {
      dot(c, 0.41, 0.03, 0.013 + 0.01 * k.gulp, 0.009 + 0.018 * k.gulp);
      paint(c, INK, 0.75);
    } else {
      c.moveTo(0.43, 0.022);
      c.quadraticCurveTo(0.41, 0.012, 0.395, 0.03);
      c.quadraticCurveTo(0.385, 0.042, 0.37, 0.034);
      thread(c, INK, 0.011, 0.65);
    }
  },
  side(c, k) {
    c.save();
    c.translate(0.1, 0.06);
    c.rotate(0.35 + k.w * 0.12);
    c.beginPath();
    c.moveTo(0.02, -0.035);
    c.bezierCurveTo(-0.05, -0.05, -0.12, -0.05, -0.165, -0.02);
    c.quadraticCurveTo(-0.145, 0, -0.16, 0.02);
    c.quadraticCurveTo(-0.13, 0.03, -0.135, 0.055);
    c.quadraticCurveTo(-0.04, 0.075, 0.02, 0.03);
    paint(c, k.C("f"));
    if (!k.flat) {
      c.beginPath();
      for (const [x, y] of [[-0.14, -0.015], [-0.135, 0.018], [-0.115, 0.045]]) {
        c.moveTo(-0.01, 0);
        c.lineTo(x, y);
      }
      thread(c, INK, 0.006, 0.28);
    }
    c.restore();
  },
  over(c, k) {
    if (k.flat) return;
    c.beginPath();
    c.moveTo(0.225, -0.135);
    c.quadraticCurveTo(0.27, -0.165, 0.32, -0.128);
    thread(c, "#8a7762", 0.015, 0.9);
  },
};

/* ----- The One That Got Away ----- */
// An old heavy fish with other people's hooks in it. The three in its lip are yours, one for each time it
// got away, and `hooks` in its pose is how many there are so far.
// The line of its mouth, from the front to the corner
const GRIN = [[0.458, -0.008], [0.42, 0.012], [0.36, 0.05], [0.296, 0.032]];
const grinAt = (x) => {
  const on = (u, k) => {
    const v = 1 - u;
    return v ** 3 * GRIN[0][k] + 3 * u * v * v * GRIN[1][k] + 3 * u * u * v * GRIN[2][k] + u ** 3 * GRIN[3][k];
  };
  let a = 0,
    b = 1;
  for (let i = 0; i < 12; i++) {
    const u = (a + b) / 2;
    if (on(u, 0) > x) a = u;
    else b = u;
  }
  return on(a, 1);
};
// at: where it goes in. lean: which way it trails. long and r: its shank, and how wide it bends. line: the
// color of what is left of the line, which runs `far` back and hangs `drop` down. on: what it carries.
const lip = (x) => [x, grinAt(x)];
const KEPT = [
  { at: lip(0.446), lean: 0.72, long: 0.082, r: 0.028, metal: "#e6ecf6", line: "#c8892b", far: 0.33, drop: 0.1, on: "float" },
  { at: lip(0.312), lean: 1.02, long: 0.06, r: 0.026, metal: "#dba63f", line: "#3f8fa6", far: 0.17, drop: 0.085 },
  { at: lip(0.372), lean: 0.86, long: 0.066, r: 0.027, metal: "#b9c4d6", line: "#b9503f", far: 0.1, drop: 0.06, on: "spoon" },
];
// Somebody else's fly, in the fin on its back since before you came
const FLY = { at: [-0.03, -0.285], lean: 0.95, long: 0.07, r: 0.022, metal: "#e6c15c", line: "#c8892b", far: 0.09, drop: 0.02, on: "fly" };
const FEATHERS = [[0.5, "#4f8f9c"], [0.1, "#8fd0c8"], [-0.3, "#f0d9a0"]];
const CARRIED = {
  float(c, k, as) {
    c.rotate(-0.4 + k.w * 0.08);
    c.beginPath();
    c.moveTo(-0.055, 0);
    c.lineTo(0.05, 0);
    thread(c, as("#3a2c22"), 0.008);
    c.beginPath();
    dot(c, 0, 0, 0.034, 0.027);
    paint(c, as("#f6efe0"));
    if (k.flat) return;
    c.clip();
    c.fillStyle = "#d9524f";
    c.fillRect(-0.04, -0.04, 0.04, 0.08);
    c.globalAlpha *= 0.35;
    c.fillStyle = "#fff";
    c.fillRect(-0.04, -0.018, 0.08, 0.009);
  },
  spoon(c, k, as) {
    c.beginPath();
    dot(c, 0, 0.04, 0.018, 0.033);
    paint(c, as("#eef2f8"));
    if (k.flat) return;
    c.clip();
    c.beginPath();
    dot(c, 0.013, 0.04, 0.014, 0.036);
    paint(c, "#d9524f");
  },
  fly(c, k, as) {
    for (const [turn, color] of FEATHERS) {
      c.save();
      c.translate(0, -0.022);
      c.rotate(Math.PI / 2 + turn);
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(0.03, -0.019, 0.08, 0);
      c.quadraticCurveTo(0.03, 0.019, 0, 0);
      c.restore();
      paint(c, as(color));
    }
    c.beginPath();
    c.moveTo(0, -0.036);
    c.lineTo(0, -0.018);
    thread(c, as("#c8483a"), 0.016);
  },
};
function kept(c, k, hook, i) {
  const { at, lean, long, r, metal, line, far, drop, on } = hook,
    fly = hook === FLY,
    x = at[0],
    // the fin on its back sways, less at its foot than at its tips
    y = at[1] + (fly ? k.w * 0.006 : 0),
    turn = lean + k.w * 0.03 + Math.sin(k.t * 1.7 + i * 1.3) * 0.025,
    as = (color) => (k.flat ? k.C("f") : color),
    // How far round the bend it goes in. Its mouth hides the rest, so that it comes straight out over the lip.
    from = fly ? Math.PI : 4.45,
    px = r * Math.cos(from) - r,
    py = r * Math.sin(from),
    // the eye at the end of it, and along the line from there
    ex = x - px * Math.cos(turn) - (long - py) * Math.sin(turn),
    ey = y - px * Math.sin(turn) + (long - py) * Math.cos(turn),
    along = (u) => [ex - far * u, ey + drop * Math.sin(u * 2.3) + Math.sin(k.t * 2.4 - u * 6 + i) * 0.014 * u],
    carry = () => {
      c.save();
      CARRIED[on](c, k, as);
      c.restore();
    };
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(ex, ey);
  for (let j = 1; j <= 14; j++) c.lineTo(...along(j / 14));
  thread(c, as(line), 0.0065);
  if (on === "float") {
    c.save();
    c.translate(...along(1));
    carry();
    c.restore();
  }
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.translate(-px, -py);
  // The bend comes out of its mouth and round the lip, and the shank trails behind. On a shape there is
  // no mouth to see, so all of it shows.
  c.beginPath();
  c.arc(-r, 0, r, k.flat || k.shape ? Math.PI : from, TAU);
  c.lineTo(0, long - 0.009);
  if (!k.flat) thread(c, INK, 0.0155, 0.32);
  thread(c, as(metal), 0.0095);
  if (!k.flat) {
    // light along the bend
    c.beginPath();
    c.arc(-r, 0, r + 0.0015, Math.max(4.3, from + 0.35), 5.9);
    thread(c, "#fff", 0.003, 0.6);
  }
  c.beginPath();
  dot(c, 0, long, 0.0088);
  thread(c, as(metal), 0.006);
  c.translate(0, long);
  if (on && on !== "float") carry();
  c.restore();
  if (fly && !k.flat) {
    // where it goes into the fin
    c.beginPath();
    dot(c, x, y, 0.0085, 0.006);
    paint(c, "#2b0f20", 0.9);
  }
}
// Roses off old wallpaper, half worn away: where, how big and how far turned
const ROSES = [
  [0.045, -0.15, 0.052, 0.2],
  [-0.085, -0.09, 0.045, 1],
  [0.085, -0.035, 0.038, 2],
  [-0.03, 0.01, 0.036, 0.6],
  [-0.2, -0.035, 0.032, 1.5],
  [-0.17, -0.12, 0.024, 0.2],
  [0.15, -0.2, 0.03, 1.1],
];
function rose(c, color, x, y, s, turn) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.beginPath();
  for (let i = 0; i < 5; i++) dot(c, Math.cos((i / 5) * TAU) * s * 0.55, Math.sin((i / 5) * TAU) * s * 0.55, s * 0.46);
  paint(c, "#c9807a", 0.3);
  c.beginPath();
  for (let i = 0; i <= 26; i++) {
    const a = (i / 26) * TAU * 1.6,
      q = (s * 0.82 * i) / 26;
    c.lineTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  thread(c, color, 0.006, 0.5);
  c.restore();
}
// The rays of a fin, each from its foot to its tip
const rays = (c, list, wide, alpha) => {
  c.beginPath();
  for (const [x, y, X, Y] of list) {
    c.moveTo(x, y);
    c.lineTo(X, Y);
  }
  thread(c, "#d9a08a", wide, alpha);
};
// One tooth that never fitted. It grows out of the gap as well.
const TOOTH = lip(0.408);
function tooth(c) {
  c.translate(TOOTH[0], TOOTH[1] + 0.002);
  c.rotate(-0.36);
  c.beginPath();
  c.moveTo(-0.0125, 0);
  c.bezierCurveTo(-0.0125, -0.014, -0.006, -0.026, 0.003, -0.031);
  c.bezierCurveTo(0.009, -0.024, 0.0125, -0.012, 0.0125, 0);
  c.quadraticCurveTo(0, 0.0035, -0.0125, 0);
  paint(c, "#fbf3dc");
  // shade down one side
  c.clip();
  c.beginPath();
  c.moveTo(0.003, -0.034);
  c.quadraticCurveTo(0.006, -0.014, 0.004, 0.006);
  c.lineTo(0.02, 0.006);
  c.lineTo(0.02, -0.034);
  paint(c, "#dccda6", 0.8);
}
// In dark water its hooks still catch the light.
const glinting = (k) => (k.flat && k.pose?.glint ? { ...k, flat: false, shape: true } : k);
const gotaway = {
  eye: [0.272, -0.088, 0.05],
  body(c) {
    c.beginPath();
    c.moveTo(-0.37, -0.05);
    c.bezierCurveTo(-0.23, -0.08, -0.17, -0.232, 0.02, -0.27);
    c.bezierCurveTo(0.14, -0.294, 0.25, -0.258, 0.33, -0.18);
    c.bezierCurveTo(0.38, -0.132, 0.425, -0.1, 0.446, -0.045);
    c.quadraticCurveTo(0.456, -0.012, 0.45, 0.004);
    // its chin sticks out
    c.bezierCurveTo(0.475, -0.03, 0.522, -0.02, 0.52, 0.03);
    c.bezierCurveTo(0.515, 0.125, 0.37, 0.232, 0.16, 0.25);
    c.bezierCurveTo(-0.07, 0.268, -0.22, 0.1, -0.37, 0.05);
    c.closePath();
  },
  tail(c, k) {
    // somebody nearly had it by the tail
    c.beginPath();
    c.moveTo(0.04, -0.05);
    c.bezierCurveTo(-0.05, -0.07, -0.12, -0.17, -0.2, -0.235);
    c.quadraticCurveTo(-0.215, -0.17, -0.2, -0.125);
    for (const at of [[-0.155, -0.115], [-0.182, -0.085], [-0.142, -0.055], [-0.188, -0.035]]) c.lineTo(...at);
    c.quadraticCurveTo(-0.185, 0.06, -0.225, 0.13);
    c.lineTo(-0.2, 0.15);
    c.lineTo(-0.225, 0.215);
    c.bezierCurveTo(-0.12, 0.17, -0.05, 0.07, 0.04, 0.05);
    paint(c, k.C("f"));
    if (k.flat) return;
    rays(c, [[-0.02, -0.03, -0.175, -0.18], [-0.03, -0.018, -0.14, -0.09], [-0.03, 0.005, -0.165, 0.02], [-0.03, 0.02, -0.18, 0.09], [-0.02, 0.035, -0.18, 0.165]], 0.007, 0.35);
  },
  fins(c, k) {
    // spines, with the skin torn between two of them
    const s = k.w * 0.012;
    c.beginPath();
    c.moveTo(0.2, -0.23);
    c.quadraticCurveTo(0.17, -0.3, 0.135, -0.362 + s);
    c.quadraticCurveTo(0.115, -0.33, 0.075, -0.335);
    c.lineTo(0.05, -0.388 + s);
    c.quadraticCurveTo(0.03, -0.35, 0.012, -0.272); // the tear
    c.lineTo(-0.03, -0.355 + s);
    c.quadraticCurveTo(-0.045, -0.31, -0.085, -0.305);
    c.lineTo(-0.112, -0.335 + s);
    c.quadraticCurveTo(-0.125, -0.28, -0.16, -0.262);
    c.lineTo(-0.195, -0.275 + s);
    c.quadraticCurveTo(-0.2, -0.2, -0.24, -0.12);
    c.lineTo(0, -0.1);
    paint(c, k.C("f"));
    if (!k.flat)
      rays(c, [[0.17, -0.24, 0.135, -0.35], [0.1, -0.24, 0.052, -0.375], [0.02, -0.24, -0.03, -0.342], [-0.06, -0.22, -0.111, -0.322], [-0.13, -0.18, -0.193, -0.263]], 0.009, 0.4);
    c.beginPath();
    c.moveTo(-0.02, 0.2);
    c.quadraticCurveTo(-0.08, 0.29, -0.17, 0.315 - s);
    c.lineTo(-0.155, 0.265);
    c.lineTo(-0.2, 0.255);
    c.quadraticCurveTo(-0.17, 0.18, -0.2, 0.09);
    paint(c, k.C("f"));
  },
  coat(c, k) {
    // belly
    c.beginPath();
    c.moveTo(0.6, 0.045);
    c.bezierCurveTo(0.33, 0.045, 0.26, 0.09, 0.14, 0.105);
    c.bezierCurveTo(-0.02, 0.125, -0.2, 0.075, -0.38, 0.012);
    c.lineTo(-0.38, 0.5);
    c.lineTo(0.6, 0.5);
    paint(c, k.o.b);
    // light along its back, and shade below
    c.beginPath();
    c.moveTo(-0.33, -0.05);
    c.bezierCurveTo(-0.2, -0.09, -0.15, -0.22, 0.02, -0.253);
    c.bezierCurveTo(0.14, -0.276, 0.24, -0.243, 0.32, -0.166);
    thread(c, "#fff", 0.026, 0.13);
    c.beginPath();
    c.moveTo(0.53, 0.05);
    c.bezierCurveTo(0.51, 0.13, 0.37, 0.236, 0.16, 0.254);
    c.bezierCurveTo(-0.07, 0.272, -0.22, 0.104, -0.37, 0.054);
    thread(c, INK, 0.05, 0.1);
    for (const at of ROSES) rose(c, k.o.f, ...at);
    // scars: a line that ran across its back, and something with claws
    c.beginPath();
    c.moveTo(-0.09, -0.24);
    c.quadraticCurveTo(-0.02, -0.15, 0.1, -0.1);
    thread(c, "#eac0a8", 0.009, 0.75);
    c.beginPath();
    for (const u of [0.2, 0.42, 0.64, 0.84]) {
      const x = -0.09 + 0.14 * u + 0.05 * u * u,
        y = -0.24 + 0.18 * u - 0.04 * u * u;
      c.moveTo(x + 0.017, y - 0.02);
      c.lineTo(x - 0.013, y + 0.021);
    }
    for (const x of [-0.25, -0.222, -0.194]) {
      c.moveTo(x + 0.01, -0.03);
      c.quadraticCurveTo(x - 0.006, 0.01, x + 0.002, 0.045);
    }
    thread(c, "#eac0a8", 0.007, 0.72);
  },
  face(c) {
    c.beginPath();
    c.arc(0.05, -0.015, 0.152, -0.85, 0.85);
    thread(c, INK, 0.013, 0.38);
    // its lower lip
    c.lineCap = "round";
    for (const [color, wide] of [["#a85f5b", 0.036], ["#dc9d88", 0.028]]) {
      c.beginPath();
      c.moveTo(0.499, 0.006);
      c.bezierCurveTo(0.44, 0.024, 0.38, 0.071, 0.303, 0.051);
      thread(c, color, wide);
    }
  },
  side(c, k) {
    const s = k.w * 0.03;
    c.beginPath();
    c.moveTo(0.125, 0.05);
    c.quadraticCurveTo(0.02, 0.055, -0.065, 0.145 + s);
    c.lineTo(-0.03, 0.15);
    c.lineTo(-0.045, 0.185 + s);
    c.quadraticCurveTo(0.09, 0.195, 0.14, 0.095);
    c.closePath();
    paint(c, k.C("f"));
    if (!k.flat) rays(c, [[0.105, 0.078, -0.03, 0.128], [0.105, 0.078, 0, 0.155], [0.105, 0.078, 0.035, 0.172]], 0.007, 0.4);
  },
  over(c, k) {
    if (!k.flat) {
      // a heavy lid, and a bag under it
      const [x, y, r] = gotaway.eye;
      c.save();
      c.beginPath();
      dot(c, x, y, r * 1.08);
      c.clip();
      c.beginPath();
      c.moveTo(x - r * 1.3, y - r * 1.3);
      c.lineTo(x + r * 1.3, y - r * 1.3);
      c.lineTo(x + r * 1.3, y - r * 0.02);
      c.quadraticCurveTo(x, y - r * 0.42, x - r * 1.3, y - r * 0.34);
      paint(c, "#63303f");
      c.restore();
      c.beginPath();
      c.moveTo(x - r * 1.05, y - r * 0.36);
      c.quadraticCurveTo(x, y - r * 0.44, x + r * 1.06, y - r * 0.06);
      thread(c, INK, 0.01, 0.75);
      c.beginPath();
      c.moveTo(x - r, y + r * 1.12);
      c.quadraticCurveTo(x, y + r * 1.62, x + r * 0.9, y + r * 1.12);
      thread(c, INK, 0.008, 0.3);
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(x - r * 1.15, y - r * 1.5);
      c.quadraticCurveTo(x + r * 0.1, y - r * 1.75, x + r * 1.2, y - r * 0.92);
      thread(c, "#3d1c2b", 0.026);
      c.beginPath();
      c.moveTo(...GRIN[0]);
      c.bezierCurveTo(...GRIN[1], ...GRIN[2], ...GRIN[3]);
      c.quadraticCurveTo(0.274, 0.026, 0.268, 0);
      thread(c, "#2c1a33", 0.0125);
    }
    kept(c, glinting(k), FLY, 3);
    if (k.pose?.part !== "bare") gotaway.loose(c, k);
  },
  // What there is only one of, though its mouth goes round both sides. `spot` says where each goes while it
  // is turning, and how wide it looks from there.
  loose(c, k, spot) {
    const n = k.pose?.hooks ?? KEPT.length,
      put = ([x, y], side, yaw, draw) => {
        c.save();
        if (spot) {
          const [to, wide] = spot(x, y, side, yaw);
          c.translate(to, 0);
          c.scale(wide, 1);
          c.translate(-x, 0);
        }
        draw();
        c.restore();
      };
    // The hooks come out of the gap between its lips, so they go over the lower half of that line. From the
    // front there is one near each corner of its mouth and one in the middle.
    for (const i of [1, 2, 0]) if (i < n) put(KEPT[i].at, [0, 1, -1][i], [0.3, -0.7, 0.7][i], () => kept(c, glinting(k), KEPT[i], i));
    if (!k.flat) put(TOOTH, 1, -0.7, () => tooth(c));
  },
};

export const MYTH_ART = { traveller, follower, nothing, gotaway };

/* ----- the Follower in dark water ----- */
// Its fins are see-through, so each picture of it is painted apart and then faded as a whole.
let desk = null;
function apart(c, L, dots, alpha, picture) {
  if (alpha < 0.02) return;
  desk ??= document.createElement("canvas");
  const wide = Math.ceil(L * 1.7 * dots),
    q = desk.getContext("2d");
  if (desk.width < wide) desk.width = desk.height = wide;
  q.setTransform(1, 0, 0, 1, 0, 0);
  q.clearRect(0, 0, wide, wide);
  q.setTransform(dots, 0, 0, dots, wide / 2, wide / 2);
  picture(q);
  c.globalAlpha = alpha;
  c.drawImage(desk, 0, 0, wide, wide, -wide / dots / 2, -wide / dots / 2, wide / dots, wide / dots);
}
// A shape and one eye, until it comes into the light. `dim` is how far into it that is, and `draw`
// paints the fish the way it is told to.
export function drawProwler(c, L, dots, { a, dim }, draw) {
  apart(c, L, dots, a * 0.88 * (1 - dim * 0.6), (q) => draw(q, "flat", "#060d20"));
  apart(c, L, dots, a * dim, (q) => draw(q, "color", null));
  const [x, y] = [0.292 * L, -0.072 * L];
  c.globalAlpha = a * (1 - dim);
  glow(c, x, y, 13, "#e4f5a8", "e0");
  c.beginPath();
  c.ellipse(x, y, 2.6, 2, 0, 0, TAU);
  paint(c, "#f4ffd0");
}

/* ----- The One That Got Away in dark water ----- */
// A shape with one eye, half shut, and the light on its hooks. `seen` is how much of it the lamp shows.
// `draw` paints its side, and `round` turns what is painted the way it faces.
const DARK = "#081430";
export function drawVeteran(c, L, dots, { a, seen = 0, blink = 0 }, draw, round) {
  const shape = (q, l, mode, part) => {
    draw(q, l, "flat", DARK, part);
    if (part?.spot) return;
    const [x, y, r] = [0.272 * l, -0.08 * l, 0.022 * l * (1 - blink)];
    q.beginPath();
    q.ellipse(x, y, 0.036 * l, r, 0.12, 0, TAU);
    paint(q, "#f6edc8");
    q.beginPath();
    q.ellipse(x + 0.01 * l, y, 0.016 * l, r, 0, 0, TAU);
    paint(q, DARK);
  };
  apart(c, L, dots, seen > 0.98 ? 0 : a * 0.95 * (1 - seen * 0.6), (q) => round(q, shape));
  apart(c, L, dots, a * seen, (q) => round(q, (p, l, mode, part) => draw(p, l, "color", null, part)));
}

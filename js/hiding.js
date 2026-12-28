import { drawFish } from "./fish.js";
import { DISGUISE } from "./stray-art.js";
import { clamp, TAU } from "./util.js";

/* ---------- How the Nothing hides ---------- */
// It copies the picture behind it onto its own skin, a few pixels out of line, about once a second. So
// when it swims off it is still wearing the last place for a moment. Where it goes, and when it is found
// out, is in prowl.js for the water and in swim.js for the museum.
const EYE = { x: 0.262, y: -0.045, r: 0.062 }, // as in stray-art.js
  ROOM = 0.72, // half the size of its picture, for a length of one
  OUT = [4, 3], // how far out of line the copy is, in pixels
  CHANGE = 1.1, // seconds between copies
  BLEND = 0.55; // seconds to change from one to the next
const sheet = () => document.createElement("canvas");
// Three to work on, for everybody
const desks = [];
const desk = (n, size) => {
  const cv = (desks[n] ??= sheet()),
    q = cv.getContext("2d");
  // A new canvas is wider than it is tall.
  if (Math.min(cv.width, cv.height) < size) cv.width = cv.height = size;
  q.setTransform(1, 0, 0, 1, 0, 0);
  q.globalAlpha = 1;
  q.globalCompositeOperation = "source-over";
  q.clearRect(0, 0, cv.width, cv.height);
  return q;
};

/* ----- what it is wearing ----- */
export const newCoat = () => ({ now: null, last: null, mix: 1, age: 0, quick: false });
// Sizes close enough for one picture to be drawn at the other
const near = (a, b) => Math.abs(a / b - 1) < 0.25;
function change(coat, cv, size) {
  coat.last = coat.now;
  coat.now = { cv, size };
  coat.mix = coat.last && near(coat.last.size, size) ? 0 : 1;
  coat.age = 0;
}
// Look at the canvas it is about to be painted on. `x` and `y` are where its middle is there, and
// `size` is its length, all in the canvas's own dots. `hold` keeps it in what it has on.
export function copy(coat, c, x, y, size, dots, dt, hold = false) {
  coat.age += dt;
  coat.mix = Math.min(1, coat.mix + (dt / BLEND) * (coat.quick ? 3 : 1));
  // A picture taken at another size does not fit any more.
  const fits = coat.now && near(coat.now.size, size);
  if (fits && (hold || coat.age < CHANGE)) return;
  const { width, height } = c.canvas,
    S = Math.ceil(size * ROOM) * 2,
    // near an edge it looks as far across as there is something to see
    at = (v, all) => clamp(Math.round(v - S / 2), 0, Math.max(0, all - S));
  if (!(width > 0 && height > 0)) return;
  const cv = coat.last?.cv || sheet(),
    q = cv.getContext("2d");
  cv.width = cv.height = S;
  q.drawImage(
    c.canvas,
    at(x + OUT[0] * dots, width),
    at(y + OUT[1] * dots, height),
    S,
    S,
    0,
    0,
    S,
    S,
  );
  change(coat, cv, size);
}
// Put on something painted instead: `draw` gets a canvas on which the fish is one unit long, facing
// right, with its middle at 0, 0.
export function putOn(coat, size, dir, tilt, draw) {
  const S = Math.ceil(size * ROOM) * 2,
    cv = coat.last?.cv || sheet(),
    q = cv.getContext("2d");
  cv.width = cv.height = S;
  q.translate(S / 2, S / 2);
  q.rotate(tilt);
  q.scale(size * dir, size);
  draw(q);
  change(coat, cv, size);
}

/* ----- painting it ----- */
// Paint it with its middle at 0, 0. `face` is which way it faces, from -1 to 1, `tilt` how it leans and
// `dots` how many there are to a pixel. `open` is how open its eye is and `look` where it is looking.
// `show` is how much of its own color has come back, from the nose, and `edge` how easy it is to see.
export function drawHiding(
  c,
  f,
  L,
  t,
  pose,
  { coat, face = 1, tilt = 0, dots = 1, open = 0, look = [0, 0], show = 0, edge = 0.2 },
) {
  if (!coat.now) return;
  const R = L * ROOM,
    S = Math.ceil(R * dots) * 2,
    wide = Math.sign(face || 1) * Math.max(0.06, Math.abs(face)),
    whole = c.globalAlpha,
    // the fish itself, on a canvas of its own
    put = (q, mode, col) => {
      q.save();
      q.translate(S / 2, S / 2);
      q.scale(dots, dots);
      q.rotate(tilt);
      q.scale(wide, 1);
      drawFish(q, f, L, t, mode, col, pose);
      q.restore();
    },
    [skin, shape, own] = [desk(0, S), desk(1, S), desk(2, S)];
  put(shape, "flat", "#fff");
  put(own, "color", null);
  const lay = ({ cv, size }, alpha) => {
    skin.globalAlpha = alpha;
    // The copy may have been made when it was a little bigger or smaller.
    const s = (cv.width * L * dots) / size;
    skin.drawImage(cv, S / 2 - s / 2, S / 2 - s / 2, s, s);
  };
  if (coat.mix < 1 && coat.last) lay(coat.last, 1);
  lay(coat.now, coat.mix < 1 && coat.last ? coat.mix : 1);
  skin.globalAlpha = 1;
  const stamp = (q, from, mode, x = 0, y = 0) => {
    q.globalCompositeOperation = mode;
    q.drawImage(from.canvas, 0, 0, S, S, x, y, S, S);
  };
  stamp(skin, shape, "destination-in");
  // its own shape, only just
  skin.globalAlpha = edge * 0.25;
  stamp(skin, own, "source-atop");
  skin.globalAlpha = 1;
  if (show > 0) {
    // from the nose back
    const nose = S / 2 + Math.cos(tilt) * wide * L * 0.5 * dots,
      tail = nose - Math.cos(tilt) * wide * L * 1.1 * dots,
      g = own.createLinearGradient(nose, 0, tail, 0),
      at = -0.12 + show * 1.24;
    g.addColorStop(clamp(at - 0.12, 0, 1), "rgba(0,0,0,1)");
    g.addColorStop(clamp(at + 0.12, 0, 1), show >= 1 ? "rgba(0,0,0,1)" : "rgba(0,0,0,0)");
    own.globalCompositeOperation = "destination-in";
    own.fillStyle = g;
    own.fillRect(0, 0, S, S);
    stamp(skin, own, "source-over");
  }
  // a thin light along its back, and shade under its belly
  for (const [y, col, a] of [
    [1.1, "#e8f4ff", edge],
    [-1.3, "#040a1e", edge * 1.1],
  ]) {
    const rim = own;
    rim.globalCompositeOperation = "source-over";
    rim.clearRect(0, 0, S, S);
    stamp(rim, shape, "source-over");
    stamp(rim, shape, "destination-out", 0, y * dots);
    rim.globalCompositeOperation = "source-in";
    rim.fillStyle = col;
    rim.fillRect(0, 0, S, S);
    skin.globalAlpha = a * (1 - show);
    stamp(skin, rim, "source-atop");
  }
  skin.globalAlpha = 1;
  c.save();
  c.drawImage(skin.canvas, 0, 0, S, S, -S / dots / 2, -S / dots / 2, S / dots, S / dots);
  // Its own eye comes back with its own color.
  const seen = clamp(1 - show * 5, 0, 1);
  if (seen > 0.02 && Math.abs(face) > 0.4) {
    const r = EYE.r * L;
    c.rotate(tilt);
    c.scale(wide, 1);
    c.translate(EYE.x * L, EYE.y * L);
    c.globalAlpha = whole * seen;
    c.beginPath();
    if (open > 0.06) {
      const [dx, dy] = [look[0] * Math.sign(wide) * r * 0.34, look[1] * r * 0.34];
      c.ellipse(0, 0, r, r * open, 0, 0, TAU);
      c.fillStyle = "#fffdf2";
      c.fill();
      c.clip();
      c.beginPath();
      c.arc(dx, dy, r * 0.62, 0, TAU);
      c.fillStyle = "#1a1d38";
      c.fill();
      c.beginPath();
      c.arc(dx + r * 0.2, dy - r * 0.24, r * 0.2, 0, TAU);
      c.fillStyle = "#fff";
      c.fill();
    } else {
      c.arc(0, -r * 0.3, r * 0.85, 0.35, Math.PI - 0.35);
      c.globalAlpha = whole * seen * (0.2 + edge);
      c.strokeStyle = "#040a1e";
      c.lineWidth = r * 0.2;
      c.lineCap = "round";
      c.stroke();
    }
  }
  c.restore();
}

// Its picture in the sketchbook, dressed as it was in water `w`
export function paintDisguise(cv, f, w) {
  const dots = Math.min(devicePixelRatio || 1, 3),
    [wide, high] = [cv.clientWidth || 120, cv.clientHeight || 76],
    c = cv.getContext("2d"),
    L = Math.min(wide * 0.8, high * 1.25),
    coat = newCoat();
  [cv.width, cv.height] = [Math.floor(wide * dots), Math.floor(high * dots)];
  c.scale(dots, dots);
  c.translate(wide / 2 + L * 0.02, high / 2 + L * 0.03);
  putOn(coat, L * dots, 1, 0, DISGUISE[w]);
  drawHiding(c, f, L, 0.3, null, { coat, dots, open: 1, look: [-0.7, 0.4], edge: 0.4 });
}

/* ----- somewhere to hide ----- */
// Look for the places in a picture with the most going on. `W` and `H` are its size in pixels, `L` how
// long the fish is, and `fits` says whether it could be at x, y. Returns the best few, best first, as
// { x, y, busy }, none of them on top of another.
const CELLS = 96;
export function nooks(source, W, H, L, fits, most = 6) {
  const cv = (desks.small ??= sheet()),
    q = cv.getContext("2d", { willReadFrequently: true }),
    w = CELLS,
    h = Math.max(8, Math.round((CELLS * H) / W));
  if (cv.width !== w || cv.height !== h) [cv.width, cv.height] = [w, h];
  q.drawImage(source, 0, 0, w, h);
  const { data } = q.getImageData(0, 0, w, h),
    cell = W / w,
    // how much the colors change from each dot to the next
    change = new Float32Array(w * h),
    apart = (a, b) =>
      Math.abs(data[a] - data[b]) +
      Math.abs(data[a + 1] - data[b + 1]) +
      Math.abs(data[a + 2] - data[b + 2]);
  for (let y = 0; y < h - 1; y++)
    for (let x = 0; x < w - 1; x++) {
      const i = y * w + x;
      change[i] = Math.min(90, apart(i * 4, i * 4 + 4) + apart(i * 4, (i + w) * 4));
    }
  const found = [],
    rx = Math.max(1, Math.round((L * 0.42) / cell)),
    ry = Math.max(1, Math.round((L * 0.24) / cell));
  for (let y = ry; y < h - ry; y += 2)
    for (let x = rx; x < w - rx; x += 2) {
      const at = { x: (x + 0.5) * cell, y: (y + 0.5) * cell, busy: 0 };
      if (!fits(at.x, at.y)) continue;
      for (let j = -ry; j <= ry; j++)
        for (let i = -rx; i <= rx; i++) at.busy += change[(y + j) * w + x + i];
      at.busy /= (2 * rx + 1) * (2 * ry + 1);
      found.push(at);
    }
  found.sort((a, b) => b.busy - a.busy);
  const best = [];
  for (const at of found) {
    if (best.length === most) break;
    if (best.every((b) => Math.hypot(b.x - at.x, (b.y - at.y) * 1.4) > L * 0.9)) best.push(at);
  }
  return best;
}

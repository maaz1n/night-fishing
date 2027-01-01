import { clamp, lerp, mix, TAU, rng, R, calm } from "./util.js";
import { drawPearl } from "./moonlight.js";
import { drawRelic } from "./relics.js";
import { painting } from "./tank-brush.js";
import { drawEel, drawJelly, drawTurtle } from "./creatures.js";
import {
  backAt,
  drawBeak,
  drawChime,
  drawCurtains,
  drawFins,
  drawKype,
  drawTail,
  fin,
  flank,
  noseOf,
  onCurve,
  outline,
} from "./fins.js";
import { FINERY, drawLace, thread } from "./finery.js";
import { LEGENDS, drawFerry } from "./legends.js";
import { MYTH_ART } from "./myth-art.js";
import { DAY_ART } from "./day-art.js";
import { drawCrab, drawFlounder, drawNaut, drawOcto, drawPony, drawSquid } from "./oddities.js";

/* ---------- Drawing fish ---------- */
// The light around a fish that glows. A moonlit one has its own, in moonlight.js.
function halo(c, f, L) {
  if (!f.o.glow || f.lit) return;
  c.save();
  c.scale(L, L);
  c.globalCompositeOperation = "lighter";
  c.globalAlpha *= 0.32;
  const g = c.createRadialGradient(0, 0, 0.05, 0, 0, 0.75);
  g.addColorStop(0, f.o.a || f.o.c);
  g.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = g;
  c.fillRect(-0.8, -0.8, 1.6, 1.6);
  c.restore();
}
// The head of an eel, round at the end and a little wider than its neck. A ribbon has no neck.
const snout = (u, ribbon) =>
  ribbon
    ? u < 0.12
      ? Math.sqrt(1 - (1 - u / 0.12) ** 2)
      : 1
    : (u < 0.09 ? (1 - (1 - u / 0.09) ** 2) ** 0.58 : 1) *
      (u < 0.16 ? 1 + 0.16 * Math.sin((u / 0.16) * Math.PI) : 1);
// The wave that runs down an eel, and how thick it is, from its head at 0 to its tail at 1
const coil = (o, t, stroke) => ({
  wave: (u) => Math.sin(u * 7 - t * 4) * 0.085 * stroke * (0.25 + u),
  thick: (u) =>
    (o.thin ? 0.035 : o.stars ? 0.088 : 0.06) * snout(u, o.stars) * (1 - Math.pow(u, 2.4) * 0.92),
});
/* ----- the body most fish share ----- */
const INK = "#1a1d38",
  DRESSED = { ...FINERY, ...LEGENDS, ...MYTH_ART, ...DAY_ART };
// What has to be worked out once for each kind, and for each fish with a look of its own
const once = (make) => {
  const kept = new WeakMap();
  return (f) => {
    if (!kept.has(f)) kept.set(f, make(f));
    return kept.get(f);
  };
};
const seedOf = (id) => [...id].reduce((s, ch) => (Math.imul(s, 31) + ch.charCodeAt(0)) | 0, 7);
// The luck its markings are drawn with
const luckOf = (f) => rng(f.look || seedOf(f.id));
// Spots on its back, as x, y and size. They keep clear of each other, of its face and of the edge.
const spotsOf = once((f) => {
  const { o } = f,
    r = luckOf(f),
    // a few large ones, or a lot of small ones
    bold = f.look ? r() : 0,
    big = f.look ? 0.65 + bold * bold * 1.75 : 1,
    many = f.look ? 30 - bold * 23 : 16,
    spots = [];
  for (let i = 0; i < 160 && spots.length < many; i++) {
    const x = R2(r, -0.27, 0.21),
      size = R2(r, 0.009, 0.022) * big,
      y = R2(r, backAt(o, x) + size + 0.008, o.h * 0.12);
    if (spots.every((p) => Math.hypot(p[0] - x, p[1] - y) > p[2] + size + 0.012))
      spots.push([x, y, size]);
  }
  return spots;
});
// Prickles all the way round, but for its face, its tail and the fin on its back. Each is where it
// grows from and which way it points.
const pricklesOf = once(({ o }) =>
  [-1, 1].flatMap((side) => {
    const points = Array.from({ length: 61 }, (_, i) => onCurve(flank(o, side), i / 60)),
      far = [0];
    for (let i = 1; i < 61; i++)
      far.push(far[i - 1] + Math.hypot(...[0, 1].map((k) => points[i][k] - points[i - 1][k])));
    return Array.from({ length: 9 }, (_, n) => {
      const i = far.findIndex((d) => d >= far[60] * (0.3 + n * 0.073)),
        [ax, ay] = points[i - 1],
        [bx, by] = points[i + 1],
        long = Math.hypot(bx - ax, by - ay);
      return [...points[i], (side * (by - ay)) / long, (-side * (bx - ax)) / long];
    }).filter(([x]) =>
      side > 0
        ? x > -0.04 || x < -0.18
        : x > (o.dors ? 0.18 : 0.09) || x < (o.dors ? -0.18 : -0.11),
    );
  }),
);
// What one fish of a plain kind has on its side. Its kind has nothing there, and nor do a few of them.
function drawPlain(c, { o, h, lit, off, vary, count }, gill) {
  const whole = c.globalAlpha,
    style = count(0, 0, 6),
    dot = (x, y, a, b = a) => {
      c.beginPath();
      c.ellipse(x, y, a, b, 0, 0, TAU);
      c.fill();
    };
  // darker than its side, or paler on one that is dark already
  c.fillStyle = o.lure ? o.b : mix(o.c, "#000000", lit ? 0.2 : 0.42);
  c.globalAlpha = whole * vary(0.8, 0.65, 0.95);
  if (style < 2) {
    // a dark back, with a straight edge or a ragged one
    const deep = vary(0.3, 0.3, 0.55),
      n = 9;
    c.beginPath();
    c.moveTo(0.6, -h * 2);
    c.lineTo(0.42, -h * 0.35);
    for (let i = 0; i <= n; i++) {
      const x = 0.27 - (i * 0.63) / n,
        y = backAt(o, Math.max(-0.29, x)) * (1 - deep);
      c.lineTo(x, y + (style && i % 2 ? h * 0.2 : 0));
    }
    c.lineTo(-0.4, -h * 2);
    c.fill();
  }
  if (style === 2) {
    // flecks, a few or a lot
    const n = count(12, 8, 22),
      size = clamp(15 / n, 0.75, 1.5) * 0.011;
    for (let i = 0; i < n; i++) {
      const x = gill - 0.05 - ((i + 0.5) / n) * (gill + 0.2) + off(0.012);
      dot(x, backAt(o, x) * vary(0.5, 0.05, 0.78), size * 1.5, size);
    }
  }
  if (style === 3) {
    // saddles over its back
    const n = count(4, 2, 5),
      wide = (0.2 / n) * vary(0.7, 0.55, 0.85),
      deep = vary(0.6, 0.45, 0.8);
    for (let i = 0; i < n; i++) {
      const x = gill - 0.04 - ((i + 0.5) / n) * (gill + 0.23);
      dot(x, backAt(o, x), wide, h * deep * (1 + off(0.15)));
    }
  }
  if (style === 4 || style === 5) {
    // one spot behind its gill, or a row of them getting smaller
    const n = style === 4 ? 1 : count(5, 3, 7),
      // small enough not to touch
      size = Math.min(h * vary(0.2, 0.15, 0.24), n > 1 ? 0.17 / n : 1),
      x0 = gill - 0.06 - size;
    for (let i = 0; i < n; i++) {
      const x = x0 - (i * (x0 + 0.24)) / Math.max(1, n - 1);
      dot(x, backAt(o, x) * 0.38, size * (1 - (i / n) * 0.6));
    }
  }
  c.globalAlpha = whole;
}
// Facing right, centred on 0,0. mode: color | flat. A living fish also has a pose, each part from
// 0 to 1: power (how hard it swims, a little over 1 in a dart), turn (how fast it is turning
// round), blink and gulp (how far the eyes are shut and the mouth is open).
function drawFish(c, f, L, t, mode, col, pose) {
  if (f.lit && mode !== "flat") drawPearl(c, drawKind, f, L, t, pose, mode === "color");
  else drawKind(c, f, L, t, mode, col, pose);
}
// Half the room one needs above and below, for a length of one, with room for the fins
const tall = (f) =>
  f.form === "fish"
    ? Math.max(0.3, f.o.h + 0.27)
    : { eel: 0.36, squid: 0.34, naut: 0.5 }[f.form] || 0.6;
/* ----- ready-made pictures ----- */
// A fish of a plain kind that has no pose is always the same picture, but for its tail, its side fin and
// a little flutter in the rest of its fins. So its body is painted once for each step of the flutter and its
// tail once, when they are first wanted, and from then on they are only put together.
const LIVELY = ["aurora", "lantern"]; // these markings move
export const keepsStill = (f) =>
  f.form === "fish" && !f.lit && !f.o.fine && !f.o.sheer && !f.o.chime && !LIVELY.includes(f.o.pat);
const FLUTTER = 2; // steps to each side of the middle
const pictures = new WeakMap();
// One part of a fish, painted w by h dots. Flat ones are white until they are given a color.
function pictureOf(own, f, L, dots, flat, part, step, w, h) {
  return (own[part + step + flat] ??= painting(w, h, (c) => {
    c.setTransform(dots, 0, 0, dots, w / 2, h / 2);
    // when its fins are that far over
    const t = Math.asin(step / FLUTTER) / 5;
    drawKind(c, f, L, t, flat ? "flat" : "paper", "#fff", undefined, part);
  }));
}
// How many dots it needs across and down, with `size` dots to its length
const roomFor = (f, size) => [Math.ceil(ACROSS * 2 * size), Math.ceil(tall(f) * 2 * size)];
// Paint one solid on a sheet with its middle at x, y, from pictures if that can be done. L and dots are its
// length and how many dots there are to one of those units.
export function paintSolid(q, f, L, dots, t, mode, col, pose, x, y) {
  q.setTransform(dots, 0, 0, dots, x, y);
  if (pose || !keepsStill(f)) return drawFish(q, f, L, t, mode, col, pose);
  const own = pictures.get(f);
  if (own?.L !== L || own.dots !== dots) {
    // The first time at some size it is painted as it is, as one still growing has a new size every time.
    pictures.set(f, { L, dots });
    return drawFish(q, f, L, t, mode, col);
  }
  const flat = mode === "flat",
    [w, h] = roomFor(f, L * dots),
    stamp = (part, step) => q.drawImage(pictureOf(own, f, L, dots, flat, part, step, w, h), -w / 2, -h / 2),
    wag = wagOf(t);
  // The tail swings about the place where it joins the body.
  q.setTransform(1, wag, 0, 1, x, y + wag * 0.3 * L * dots);
  stamp("tail", 0);
  q.setTransform(1, 0, 0, 1, x, y);
  stamp("body", Math.round(Math.sin(t * 5) * FLUTTER));
  q.setTransform(dots, 0, 0, dots, x, y);
  drawKind(q, f, L, t, mode, "#fff", undefined, "side");
  if (!flat) return;
  q.setTransform(1, 0, 0, 1, x, y);
  q.globalCompositeOperation = "source-atop";
  q.fillStyle = col;
  q.fillRect(-w / 2, -h / 2, w, h);
  q.globalCompositeOperation = "source-over";
}
// How far its tail is to one side
const wagOf = (t, pose) =>
  Math.sin(t * 6) * 0.09 * (pose ? 0.35 + 0.7 * pose.power + 0.8 * pose.turn : 1);
/* ----- faint ones ----- */
// Painted faintly, a fish would show its fins through its body. So a faint one is painted solid on a sheet
// of its own and then faded as one picture. All of a frame's go on the sheet before any is taken off it,
// as going back and forth between two canvases is slow.
const ACROSS = 0.86, // half the room one needs from end to end
  GAP = 2; // dots between two of them
let tray = null,
  held = [], // what is on it
  paintedAt = 0;
// The bodies move slowly enough that a sheet can do for two frames of a fast screen.
const FRESH = 20; // milliseconds
// A fish to be drawn at this strength. mode: color | flat
const faint = (f, L, t, mode, col, pose, alpha) => ({ f, L, t, mode, col, pose, alpha });
// Paint those that need it. `dots` is how many there are to a pixel, and with `again` the last sheet will
// do if it is fresh and has the same fish on it. Returns true if it painted them.
function layOut(all, dots, again = false) {
  // A moonlit one in color is painted apart as it is.
  const some = all.filter((o) => o.alpha >= 0.02 && o.alpha <= 0.98 && !(o.f.lit && o.mode === "color"));
  if (!some.length) return;
  const now = performance.now();
  if (
    again &&
    now - paintedAt < FRESH &&
    held.length === some.length &&
    some.every((o, i) => {
      const p = held[i];
      return p.f === o.f && p.mode === o.mode && p.L === o.L && p.dots === dots;
    })
  ) {
    some.forEach((o, i) => {
      const { x, y, w, h } = held[i];
      Object.assign(o, { x, y, w, h, dots });
    });
    return;
  }
  held = some;
  paintedAt = now;
  let x = 0,
    y = 0,
    row = 0,
    wide = Math.max(1024, tray?.width || 0);
  for (const o of some) {
    [o.w, o.h] = roomFor(o.f, o.L * dots);
    if (x && x + o.w > wide) {
      x = 0;
      y += row;
      row = 0;
    }
    o.x = x;
    o.y = y;
    x += o.w + GAP;
    row = Math.max(row, o.h + GAP);
    wide = Math.max(wide, o.w);
  }
  const high = y + row;
  tray ??= document.createElement("canvas");
  const q = tray.getContext("2d");
  if (tray.width < wide || tray.height < high) {
    tray.width = wide;
    tray.height = Math.max(tray.height, high);
  }
  q.setTransform(1, 0, 0, 1, 0, 0);
  q.clearRect(0, 0, wide, high);
  for (const o of some) {
    paintSolid(q, o.f, o.L, dots, o.t, o.mode === "color" ? "paper" : o.mode, o.col, o.pose, o.x + o.w / 2, o.y + o.h / 2);
    o.dots = dots;
  }
  return true;
}
function drawFaint(c, { f, L, t, mode, col, pose, alpha, x, y, w, h, dots }) {
  if (alpha < 0.02) return;
  c.globalAlpha = alpha;
  if (!dots) return drawFish(c, f, L, t, mode, col, pose);
  // The light around it is added to the water, so it goes straight on.
  if (mode === "color") halo(c, f, L);
  c.drawImage(tray, x, y, w, h, -w / dots / 2, -h / dots / 2, w / dots, h / dots);
}
// One by itself
function drawFaded(c, dots, ...fish) {
  const o = faint(...fish);
  layOut([o], dots);
  drawFaint(c, o);
}
// `part` is for the pictures above: the tail held straight, the side fin, or the body with all the rest.
function drawKind(c, f, L, t, mode, col, pose, part) {
  const o = f.o,
    flat = mode === "flat",
    C = (k) => (flat ? col : o[k] || o.c),
    w = Math.sin(t * 5) * 0.5,
    power = pose ? pose.power : 0,
    gulp = pose ? pose.gulp : 0,
    // Strokes are small while it rests and wide when it is in a hurry.
    stroke = pose ? 0.45 + 0.65 * power : 1,
    r = luckOf(f),
    // How far one marking is from where its kind has it, at most. Only what is inside its outline
    // may move: the outline is the same for all of a kind.
    off = (most) => (f.look ? R2(r, -most, most) : 0),
    // How big or how many something is: `usual` for the kind, or from `low` to `high` for one fish
    vary = (usual, low, high) => (f.look ? R2(r, low, high) : usual),
    count = (usual, low, high) => (f.look ? low + Math.floor(r() * (high - low + 1)) : usual),
    k = {
      o,
      C,
      flat,
      lit: f.lit,
      t,
      w,
      gulp,
      power,
      stroke,
      pose,
      h: o.h,
      rays: L >= 38,
      dressed: !!f.look,
      off,
      vary,
      count,
      eye: (...at) => eye(...at),
    };
  if (mode === "color") halo(c, f, L);
  c.save();
  c.scale(L, L);
  c.lineJoin = c.lineCap = "round";
  const eye = (x, y, r, lid = o.c) => {
    if (flat) return;
    c.fillStyle = "#fffdf2";
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
    c.fillStyle = "#1a1d38";
    c.beginPath();
    c.arc(x + r * 0.2, y, r * 0.62, 0, TAU);
    c.fill();
    c.fillStyle = "#fff";
    c.beginPath();
    c.arc(x + r * 0.4, y - r * 0.28, r * 0.2, 0, TAU);
    c.fill();
    if (pose && pose.blink > 0.02) {
      // The lid comes down from the top.
      const shut = Math.acos(1 - 2 * Math.min(1, pose.blink));
      c.fillStyle = lid;
      c.beginPath();
      c.arc(x, y, r * 1.08, -Math.PI / 2 - shut, -Math.PI / 2 + shut);
      c.fill();
      if (pose.blink > 0.8) {
        c.strokeStyle = "rgba(26,29,56,.6)";
        c.lineWidth = r * 0.3;
        c.beginPath();
        c.arc(x, y - r * 0.2, r * 0.8, 0.5, Math.PI - 0.5);
        c.stroke();
      }
    }
  };
  if (f.form === "eel") {
    drawEel(c, k, coil(o, t, stroke));
  } else if (f.form === "ray" && o.flat) {
    drawFlounder(c, k);
  } else if (f.form === "ray") {
    const fl = Math.sin(t * 2.4) * 0.07 * stroke,
      ht = 0.3;
    if (o.lace) drawLace(c, k, ht + fl, ht + fl * 0.5);
    else if (o.panes) drawFerry(c, k, ht + fl, ht + fl * 0.5);
    else {
      c.strokeStyle = C("f");
      c.lineWidth = 0.022;
      c.beginPath();
      c.moveTo(-0.2, 0);
      c.quadraticCurveTo(-0.4, 0.03 + w * 0.05, -0.52, w * 0.1);
      c.stroke();
      c.fillStyle = C("c");
      c.beginPath();
      if (o.vein) leafEdge(c, ht + fl, ht + fl * 0.5);
      else {
        c.moveTo(0.42, 0);
        c.bezierCurveTo(0.34, -0.1, 0.22, -0.12, 0.06, -ht - fl);
        c.quadraticCurveTo(-0.08, -0.16, -0.26, -0.03);
        c.lineTo(-0.26, 0.03);
        c.quadraticCurveTo(-0.08, 0.16, 0.06, ht + fl * 0.5);
        c.bezierCurveTo(0.22, 0.12, 0.34, 0.1, 0.42, 0);
      }
      c.fill();
      if (!flat) {
        c.save();
        c.clip();
        const sown = f.look ? r : rng(f.name.length * 97),
          // a clear night or a hazy one
          stars = count(34, 14, 80),
          bright = f.look ? Math.min(1.5, Math.max(0.75, 36 / stars)) : 1,
          veins = count(6, 4, 9),
          fine = vary(0.011, 0.007, 0.019) * Math.min(1, 6 / veins);
        if (o.vein) {
          c.strokeStyle = o.a;
          c.lineWidth = fine;
          c.beginPath();
          c.moveTo(0.36, 0);
          c.lineTo(-0.26, 0);
          for (let i = 0; i < veins; i++) {
            for (const m of [-1, 1]) {
              const x = 0.26 - (i * 0.45) / veins + off(0.012);
              c.moveTo(x, 0);
              c.quadraticCurveTo(x - 0.05, m * 0.1, x - 0.13 + off(0.03), m * 0.3);
              c.moveTo(x - 0.045, m * 0.1);
              c.lineTo(x - 0.02 + off(0.02), m * 0.2);
            }
          }
          c.stroke();
        } else {
          c.fillStyle = o.a;
          for (let i = 0; i < stars; i++) {
            const x = R2(sown, -0.22, 0.32),
              y = R2(sown, -0.26, 0.26);
            c.globalAlpha = 0.85;
            c.beginPath();
            c.arc(x, y, R2(sown, 0.005, 0.014) * bright, 0, TAU);
            c.fill();
          }
          c.globalAlpha = 1;
          c.strokeStyle = o.b;
          c.globalAlpha = 0.5;
          c.lineWidth = 0.01;
          c.beginPath();
          c.moveTo(0.3, 0);
          c.lineTo(-0.24, 0);
          c.stroke();
          c.globalAlpha = 1;
        }
        c.restore();
      }
    }
    // the Ferryman's are further apart
    if (!o.panes) for (const m of [-1, 1]) eye(0.27, m * 0.055, 0.024);
  } else if (f.form === "jelly") {
    drawJelly(c, k);
  } else if (f.form === "relic") {
    drawRelic(c, f.id, flat ? col : null);
  } else if (f.form === "crab") {
    drawCrab(c, k);
  } else if (f.form === "turtle") {
    drawTurtle(c, k);
  } else if (f.form === "octo") {
    drawOcto(c, k);
  } else if (f.form === "naut") {
    drawNaut(c, k);
  } else if (f.form === "squid") {
    drawSquid(c, k);
  } else if (f.form === "pony") {
    drawPony(c, k);
  } else {
    const h = o.h,
      lit = f.lit,
      fine = DRESSED[o.fine] || {},
      beat = Math.sin(t * 6),
      wag = wagOf(t, pose);
    // The body gives a little against each beat of the tail.
    if (pose) c.rotate(-Math.sin(t * 6 - 0.9) * 0.02 * power);
    if (pose?.part?.spot) {
      // only what does not go round with its side, as in turn.js
      fine.loose(c, k, pose.part.spot);
      return c.restore();
    }
    // side fin: folded back at speed, paddling to keep still
    const sideFin = () => {
      c.save();
      // A dial is easier to read with nothing in front of it.
      if (o.pat === "clock") c.translate(0.075, h * 0.21);
      if (pose) {
        const still = 1 - Math.min(1, power);
        c.translate(0.13, h * 0.12);
        c.rotate(0.35 * (1 - still) + (Math.sin(t * 12) * 0.32 - 0.1) * still - 0.4 * pose.turn);
        c.translate(-0.13, -h * 0.12);
      }
      if (fine.side) {
        c.fillStyle = C("f");
        fine.side(c, k);
      } else
        fin(
          c,
          k,
          () => {
            c.moveTo(0.13, h * 0.12);
            c.quadraticCurveTo(0.02, h * 0.2 + w * 0.03, -0.03, h * 0.5 + w * 0.05);
            c.quadraticCurveTo(0.1, h * 0.55, 0.13, h * 0.12);
          },
          [0.13, h * 0.12, 0.13, h * 0.12],
          [-0.05, h * 0.36, 0.07, h * 0.6],
          5,
        );
      c.restore();
    };
    if (part === "side") {
      sideFin();
      return c.restore();
    }
    const shared = !fine.body,
      see = o.sheer && !flat;
    if (see) {
      // Its fins stop at its side, or they would show through it.
      c.save();
      c.beginPath();
      c.rect(-1, -1, 2, 2);
      outline(c, o);
      c.clip("evenodd");
    }
    // tail
    if (part !== "body") {
      c.save();
      c.translate(-0.3, 0);
      // It sweeps towards us and away, so it looks shorter at both ends of a beat.
      const reach = pose ? 1 - 0.26 * power * beat * beat : 1;
      if (part !== "tail") c.transform(reach, wag, 0, 1, 0, 0);
      const th = Math.max(0.13, h * 0.72);
      const fan = o.tail === "round" ? 0.17 : th * 1.35;
      c.fillStyle = C("f");
      if (fine.tail) fine.tail(c, k);
      else
        fin(
          c,
          k,
          () => drawTail(c, o, th),
          [0.02, -0.025, 0.02, 0.025],
          [-0.26, -fan, -0.26, fan],
          o.tail === "veil" ? 0 : 9,
        );
      if (o.tail === "veil" && !flat) {
        c.strokeStyle = o.a;
        c.lineWidth = 0.012;
        c.beginPath();
        for (let i = 0; i < 7; i++) {
          c.moveTo(-0.02, 0);
          c.quadraticCurveTo(-0.22, (i - 3) * th * 0.35, -0.44, (i - 3) * th * 0.58);
        }
        c.stroke();
      }
      c.restore();
    }
    if (part === "tail") return c.restore();
    // fins behind body
    c.fillStyle = C("f");
    if (fine.fins) fine.fins(c, k);
    else drawFins(c, k);
    if (see) c.restore();
    if (o.spine) {
      c.fillStyle = C("f");
      c.beginPath();
      for (const [x, y, nx, ny] of pricklesOf(f)) {
        c.moveTo(x - nx * 0.02 - ny * 0.016, y - ny * 0.02 + nx * 0.016);
        c.lineTo(x + nx * 0.055, y + ny * 0.055);
        c.lineTo(x - nx * 0.02 + ny * 0.016, y - ny * 0.02 - nx * 0.016);
      }
      c.fill();
      if (o.pins) {
        // It is a pincushion: every prickle has a round head.
        c.fillStyle = C("a");
        c.beginPath();
        for (const [x, y, nx, ny] of pricklesOf(f)) {
          c.moveTo(x + nx * 0.055 + 0.013, y + ny * 0.055);
          c.arc(x + nx * 0.055, y + ny * 0.055, 0.013, 0, TAU);
        }
        c.fill();
      }
    }
    // body
    const nose = noseOf(o),
      // where its eye is, and its gill just behind that
      sight = fine.eye || [0.31, -h * 0.24, clamp(h * 0.17, 0.026, 0.05)],
      gill = sight[0] - sight[2] - 0.022,
      body = () => {
        if (fine.body) return fine.body(c);
        c.beginPath();
        outline(c, o);
      };
    c.fillStyle = C("c");
    body();
    const whole = c.globalAlpha;
    if (o.sheer && !flat) c.globalAlpha = whole * 0.55;
    c.fill();
    c.globalAlpha = whole;
    if (!flat) {
      c.save();
      body();
      c.clip();
      c.fillStyle = o.b;
      if (o.sheer) c.globalAlpha = whole * 0.5;
      c.beginPath();
      c.moveTo(0.6, 0.02);
      c.bezierCurveTo(0.25, h * 0.2, -0.05, h * 0.32, -0.36, 0.03);
      c.lineTo(-0.36, 0.6);
      c.lineTo(0.6, 0.6);
      if (!fine.body) c.fill();
      c.globalAlpha = whole;
      if (shared) {
        // light along its back, and shade under its belly
        for (const [over, under, color, alpha] of [
          [0.84, 1, "#fff", 0.17],
          [1, 0.86, INK, 0.09],
        ]) {
          c.fillStyle = color;
          c.globalAlpha = whole * alpha;
          c.beginPath();
          c.rect(-1, -1, 2, 2);
          outline(c, o, over, under);
          c.fill("evenodd");
        }
        c.globalAlpha = whole;
      }
      if (fine.coat) fine.coat(c, k);
      if (f.look && !o.pat && !o.fine) drawPlain(c, k, gill);
      c.fillStyle = o.a || o.f;
      if (o.pat === "bands") {
        // three broad ones, six narrow ones or something between
        const n = count(4, 3, 6),
          wide = 0.024 * (4 / n) * vary(1, 0.75, 1.4),
          lean = 0.12 + off(0.16);
        for (let i = 0; i < n; i++) {
          c.beginPath();
          c.ellipse(
            0.17 - (i * 0.39) / (n - 1) + off(0.012),
            -0.02,
            wide * (1 + off(0.25)),
            h * 0.85,
            lean + off(0.05),
            0,
            TAU,
          );
          c.fill();
        }
      }
      if (o.pat === "bars") {
        const n = count(9, 5, 12),
          lean = 0.35 + off(0.5),
          wide = 0.02 * (n > 9 ? 0.8 : 1) * vary(1, 0.8, 1.5),
          long = vary(0.62, 0.4, 0.95);
        for (let i = 0; i < n; i++) {
          c.save();
          c.translate(0.2 - i * (0.522 / n), -h * 0.55);
          c.rotate(lean + off(0.1));
          c.fillRect(0, -h * 0.4, wide, h * (long + off(0.1)));
          c.restore();
        }
      }
      if (o.pat === "spots")
        for (const [x, y, size] of spotsOf(f)) {
          c.beginPath();
          c.arc(x, y, size, 0, TAU);
          c.fill();
        }
      if (o.pat === "line") {
        // whole, broken into dashes, or with a finer one under it
        const style = count(0, 0, 2),
          wide = vary(0.03, 0.017, 0.046),
          bow = vary(0.42, 0.25, 0.6),
          stripe = (down, width) => {
            c.lineWidth = width;
            c.beginPath();
            // It starts behind the eye.
            c.moveTo(0.3, -h * 0.2 + down);
            c.quadraticCurveTo(0.02, -h * bow + down, -0.34, down * 0.3);
            c.stroke();
          };
        c.strokeStyle = o.a;
        if (style === 1) {
          c.lineCap = "butt";
          c.setLineDash([vary(0, 0.045, 0.09), 0.028]);
        }
        stripe(0, wide);
        c.setLineDash([]);
        c.lineCap = "round";
        if (style === 2) stripe(wide * 0.5 + h * 0.14, wide * 0.4);
      }
      if (o.pat === "aurora") drawCurtains(c, k);
      if (o.pat === "dots") {
        const size = vary(0.012, 0.008, 0.019),
          gap = vary(0.058, 0.042, 0.08),
          // some have a second row
          rows = count(1, 1, 2);
        for (let row = 0; row < rows; row++)
          for (let x = 0.34 - (o.teeth ? 0.174 : 0) - row * gap * 0.5; x > -0.25; x -= gap) {
            c.beginPath();
            c.arc(
              x,
              h * (0.42 - row * 0.34) - Math.abs(0.108 - x) * 0.103,
              size * (row ? 0.7 : 1) * (1 + off(0.2)),
              0,
              TAU,
            );
            c.fill();
          }
      }
      if (o.pat === "scales") {
        c.strokeStyle = o.a || o.f;
        const a = c.globalAlpha,
          bold = vary(0.8, 0.45, 1),
          // one or two patches where they are filled in
          patches = Array.from({ length: count(0, 0, 2) }, () => [
            R2(r, -0.22, 0.14),
            R2(r, -h * 0.7, h * 0.15),
            R2(r, 0.07, 0.13),
          ]);
        c.lineWidth = 0.012 * vary(1, 0.8, 1.4);
        for (let y = -3; y < 3; y++)
          for (let x = 0; x < 8; x++) {
            const at = [0.16 - x * 0.065 - (y & 1) * 0.032, y * 0.062];
            if (patches.some(([px, py, far]) => Math.hypot(at[0] - px, at[1] - py) < far)) {
              c.globalAlpha = a * 0.55;
              c.beginPath();
              c.ellipse(at[0] + 0.004, at[1], 0.034, 0.031, 0, 0, TAU);
              c.fill();
            }
            c.globalAlpha = a * bold;
            c.beginPath();
            c.arc(...at, 0.036, -1.2, 1.2);
            c.stroke();
          }
        c.globalAlpha = a;
      }
      if (o.pat === "plates") {
        const n = count(7, 5, 10),
          big = Math.min(1.5, 7 / n) * vary(1, 0.85, 1.3);
        for (let i = 0; i < n; i++) {
          // They follow its back and get smaller towards the tail.
          const x = 0.2 - (i * 0.438) / (n - 1),
            size = (1 - (i * 0.45) / (n - 1)) * big,
            y = backAt(o, x) + 0.012;
          c.beginPath();
          c.moveTo(x + 0.031 * size, y + 0.045 * size);
          c.lineTo(x, y);
          c.lineTo(x - 0.031 * size, y + 0.045 * size);
          c.lineTo(x, y + 0.072 * size);
          c.fill();
        }
      }
      if (o.pat === "pane") {
        // a small lit window
        c.fillStyle = o.a;
        c.beginPath();
        c.roundRect(-0.13, -h * 0.5, 0.26, h * 0.86, 0.03);
        c.fill();
        c.strokeStyle = o.f;
        c.lineWidth = 0.02;
        c.beginPath();
        c.moveTo(0, -h * 0.5);
        c.lineTo(0, h * 0.36);
        c.moveTo(-0.13, -h * 0.07);
        c.lineTo(0.13, -h * 0.07);
        c.stroke();
      }
      if (o.pat === "tiles") drawTiles(c, k);
      if (o.pat === "buttons") {
        // a cushion: a seam round it, and buttons sewn on with crosses
        c.setLineDash([0.026, 0.02]);
        c.beginPath();
        c.moveTo(0.44, 0.045);
        c.bezierCurveTo(0.25, h * 0.32, -0.05, h * 0.42, -0.3, 0.05);
        thread(c, o.f, 0.011, 0.9);
        c.setLineDash([]);
        // whatever buttons there were in the tin
        const tin = [o.a, "#d9705f", "#5f9a94", o.a],
          first = count(0, 0, 3),
          // one may have come off
          missing = count(4, 1, 6);
        for (const [i, [bx, by, usual]] of [
          [0.075, -0.125, 0.068],
          [-0.095, -0.055, 0.054],
          [0.02, -0.255, 0.042],
          [-0.2, -0.02, 0.034],
        ].entries()) {
          if (i === missing) continue;
          const x = bx + off(0.014),
            y = by + off(0.014),
            size = usual * vary(1, 0.7, 1.35);
          c.fillStyle = lit ? o.a : tin[(first + i) % 4];
          c.beginPath();
          c.arc(x, y, size, 0, TAU);
          c.fill();
          c.beginPath();
          c.arc(x, y, size * 0.74, 0, TAU);
          thread(c, INK, size * 0.12, 0.25);
          c.beginPath();
          c.arc(x, y, size * 0.87, 3.4, 4.9);
          thread(c, "#fff", size * 0.13, 0.55);
          const n = size * 0.26;
          c.beginPath();
          c.moveTo(x - n, y - n);
          c.lineTo(x + n, y + n);
          c.moveTo(x + n, y - n);
          c.lineTo(x - n, y + n);
          thread(c, "#fff6dc", size * 0.17);
        }
      }
      if (o.pat === "lantern") {
        // the lamp at its tail end, in rings like a firefly's. It blinks.
        const on = 0.55 + 0.45 * Math.sin(t * 1.9 + 1),
          x = -0.2,
          g = c.createRadialGradient(x, 0, 0, x, 0, 0.2);
        g.addColorStop(0, o.a + "ff");
        g.addColorStop(0.45, o.a + "c0");
        g.addColorStop(1, o.a + "00");
        c.fillStyle = g;
        c.globalAlpha = whole * (0.45 + 0.55 * on);
        c.fillRect(x - 0.2, -0.2, 0.4, 0.4);
        c.globalAlpha = whole;
        c.beginPath();
        for (const at of [-0.25, -0.2, -0.15, -0.1]) {
          c.moveTo(at, -0.2);
          c.quadraticCurveTo(at + 0.03, 0, at, 0.2);
        }
        thread(c, o.c, 0.011, 0.75);
        // and a line of light from its eye to there
        c.beginPath();
        c.moveTo(0.3, -h * 0.2);
        c.quadraticCurveTo(0.08, -h * 0.42, -0.1, -0.02);
        thread(c, o.a, 0.016, 0.8);
      }
      if (o.pat === "penny") {
        c.beginPath();
        c.arc(-0.06, -h * 0.1, h * 0.42, 0, TAU);
        c.fill();
        c.strokeStyle = o.b;
        c.lineWidth = 0.012;
        c.beginPath();
        c.arc(-0.06, -h * 0.1, h * 0.31, 0, TAU);
        c.stroke();
      }
      if (o.pat === "clock") {
        const [cx, cy] = DIAL;
        c.fillStyle = o.b;
        c.strokeStyle = o.f;
        c.lineWidth = 0.022;
        c.beginPath();
        c.arc(cx, cy, 0.19, 0, TAU);
        c.fill();
        c.stroke();
        c.fillStyle = c.strokeStyle = o.a;
        for (let i = 0; i < 12; i++) {
          c.beginPath();
          const u = (i * TAU) / 12;
          c.arc(cx + Math.sin(u) * 0.15, cy - Math.cos(u) * 0.15, i % 3 ? 0.01 : 0.018, 0, TAU);
          c.fill();
        }
        c.lineWidth = 0.02;
        c.beginPath();
        c.moveTo(cx - 0.038, cy - 0.076);
        c.lineTo(cx, cy);
        c.lineTo(cx + 0.1, cy - 0.058);
        c.stroke();
      }
      if (o.pat === "seams") {
        c.strokeStyle = o.a;
        c.lineWidth = 0.014;
        c.beginPath();
        // Every one was broken and mended in a different place.
        const x1 = 0.06 + off(0.08),
          y1 = -h * (0.1 + off(0.4)),
          x2 = -0.08 + off(0.04),
          y2 = -h * (0.35 + off(0.4)),
          more = count(0, 0, 2);
        c.lineWidth = vary(0.014, 0.011, 0.022);
        // and some of them more than once
        if (more > 0) {
          c.moveTo(x1, y1);
          c.lineTo(0.2 + off(0.03), h * (0.25 + off(0.15)));
          c.lineTo(0.26, h);
        }
        if (more > 1) {
          c.moveTo(x2, y2);
          c.lineTo(-0.1 + off(0.03), h * (0.3 + off(0.1)));
          c.lineTo(-0.16 + off(0.04), h);
        }
        c.moveTo(0.24 + off(0.03), -h);
        c.lineTo(0.17, -h * 0.4);
        c.lineTo(x1, y1);
        c.lineTo(0.09 + off(0.05), h);
        c.moveTo(x1, y1);
        c.lineTo(x2, y2);
        c.lineTo(-0.06 + off(0.05), -h);
        c.moveTo(x2, y2);
        c.lineTo(-0.2 + off(0.03), h * (0.05 + off(0.2)));
        c.lineTo(-0.34, -h * 0.1);
        c.stroke();
      }
      if (o.pat === "bones") {
        const n = count(8, 5, 11),
          long = vary(0.5, 0.32, 0.68);
        c.strokeStyle = o.f;
        c.lineWidth = vary(0.01, 0.008, 0.019);
        c.beginPath();
        c.moveTo(0.18, 0);
        c.lineTo(-0.32, 0);
        for (let i = 0; i < n; i++) {
          const x = 0.12 - (i * 0.4) / n;
          c.moveTo(x, 0);
          c.lineTo(x - 0.03, -h * (long + off(0.06)));
          c.moveTo(x, 0);
          c.lineTo(x - 0.03, h * (long + off(0.06)));
        }
        c.stroke();
      }
      if (o.pat === "cap") {
        c.beginPath();
        c.ellipse(
          vary(0.25, 0.14, 0.25),
          -h * 0.8,
          vary(0.14, 0.1, 0.24),
          h * vary(0.33, 0.24, 0.42),
          vary(0.3, 0.1, 0.3),
          0,
          TAU,
        );
        c.fill();
      }
      // the hidden kinds
      if (o.pat === "moss") {
        // a thin cover, or thick and hanging down its side
        const thick = vary(1, 0.6, 1.6),
          flowers = count(7, 2, 14);
        for (let i = 0; i < 14; i++) {
          c.beginPath();
          c.arc(0.27 - i * 0.042, -h * 0.86 + R2(r, 0, 0.05) * thick, R2(r, 0.025, 0.045) * thick, 0, TAU);
          c.fill();
        }
        c.fillStyle = "#fffbe8";
        for (let i = 0; i < flowers; i++) {
          c.beginPath();
          c.arc(R2(r, -0.24, 0.24), R2(r, -h * 0.82, -h * 0.55), 0.012, 0, TAU);
          c.fill();
        }
      }
      if (o.pat === "mirror") {
        const a = c.globalAlpha;
        c.globalAlpha = a * 0.7;
        c.fillStyle = "#ffffff";
        for (const [at, wide] of [
          [0.2, 0.05],
          [0.04, 0.08],
          [-0.13, 0.035],
        ].slice(count(0, 0, 1))) {
          const x = at + off(0.06),
            w = wide * vary(1, 0.4, 1.9);
          c.beginPath();
          c.moveTo(x, -h);
          c.lineTo(x + w, -h);
          c.lineTo(x + w - 0.12, h);
          c.lineTo(x - 0.12, h);
          c.fill();
        }
        c.globalAlpha = a;
      }
      if (o.pat === "bolt") {
        c.strokeStyle = o.f;
        c.lineWidth = 0.024;
        c.beginPath();
        const x1 = 0.06 + off(0.05),
          y1 = -h * (0.42 + off(0.25)),
          x2 = -0.08 + off(0.05),
          y2 = h * (0.1 + off(0.3));
        c.lineWidth = vary(0.024, 0.015, 0.036);
        c.moveTo(0.3, -h * 0.5);
        c.lineTo(0.16 + off(0.03), -h * (0.05 + off(0.25)));
        c.lineTo(x1, y1);
        c.lineTo(x2, y2);
        c.lineTo(-0.16 + off(0.02), -h * (0.3 + off(0.25)));
        c.lineTo(-0.3, 0.02);
        c.moveTo(x1, y1);
        c.lineTo(off(0.05), -h * 0.9);
        c.moveTo(x2, y2);
        c.lineTo(-0.03 + off(0.05), h * 0.62);
        c.stroke();
      }
      if (o.pat === "gears") {
        c.strokeStyle = o.a;
        const heavy = vary(0.014, 0.011, 0.022);
        for (const [gx, gy, size] of [
          [0.07, -h * 0.3, h * 0.42],
          [-0.15, h * 0.12, h * 0.32],
          [-0.12, -h * 0.45, h * 0.18],
        ]) {
          const x = gx + off(0.018),
            y = gy + off(0.018),
            g = size * vary(1, 0.55, 1.3),
            turn = off(0.3);
          c.lineWidth = Math.min(heavy, g * 0.33);
          c.beginPath();
          for (let i = 0; i <= 20; i++) {
            const u = turn + (i * TAU) / 20,
              k = g * (i % 2 ? 0.8 : 1);
            c.lineTo(x + Math.cos(u) * k, y + Math.sin(u) * k);
          }
          c.closePath();
          c.stroke();
          c.beginPath();
          c.arc(x, y, g * 0.3, 0, TAU);
          c.stroke();
        }
      }
      c.restore();
      if (fine.face) fine.face(c, k);
      else {
        // gill, mouth
        c.strokeStyle = "rgba(26,29,56,.35)";
        c.lineWidth = 0.012;
        c.beginPath();
        {
          const r = Math.min(h * 0.52, 0.19) * (1 + 0.1 * gulp);
          c.arc(gill - r, 0, r + 0.01 * gulp, -0.9, 0.9);
        }
        c.stroke();
        c.strokeStyle = "rgba(26,29,56,.6)";
        c.beginPath();
        if (o.beak) drawBeak(c, k);
        else if (o.teeth) {
          c.moveTo(nose - 0.02, 0.02);
          c.lineTo(0.3, 0.07);
          c.stroke();
          c.fillStyle = "#fff";
          for (let i = 0; i < 4; i++) {
            c.beginPath();
            const x = 0.44 - i * 0.035;
            c.moveTo(x, 0.028 + i * 0.012);
            c.lineTo(x - 0.02, 0.032 + i * 0.012);
            c.lineTo(x - 0.01, 0.06 + i * 0.012);
            c.fill();
          }
        } else if (!o.kype) {
          c.moveTo(nose - 0.015, 0.022);
          c.quadraticCurveTo(0.44, 0.05 + gulp * 0.045, 0.41, 0.035);
          if (gulp > 0.02) {
            c.fillStyle = "rgba(26,29,56,.7)";
            c.fill();
          }
          c.stroke();
        }
      }
    }
    if (o.kype) drawKype(c, k);
    if (part !== "body") sideFin();
    if (fine.top) fine.top(c, k);
    if (o.chime) drawChime(c, k);
    if (o.barb) {
      c.strokeStyle = C("f");
      c.lineWidth = 0.013;
      for (let i = 0; i < o.barb + 1; i++) {
        c.beginPath();
        c.moveTo(0.45 - i * 0.03, 0.03);
        c.quadraticCurveTo(0.5 - i * 0.05, 0.12, 0.42 - i * 0.07, 0.17 + w * 0.02);
        c.stroke();
      }
    }
    if (o.lure) drawLure(c, k);
    eye(...sight);
    if (fine.over) fine.over(c, k);
  }
  c.restore();
}
const DIAL = [-0.065, 0];
// The edge of a leaf, with small teeth that point to its stem
function leafEdge(c, high, low) {
  const side = (m, wide) =>
    Array.from({ length: 13 }, (_, i) => {
      const u = i / 12,
        n = 1 - u;
      return [
        n ** 3 * 0.44 + 3 * n * n * u * 0.3 - 3 * n * u * u * 0.1 - u ** 3 * 0.29,
        m * (3 * n * n * u * wide * 0.92 + 3 * n * u * u * wide * 1.32),
      ];
    });
  c.moveTo(0.44, 0);
  for (const [m, wide, back] of [
    [-1, high, 0],
    [1, low, 1],
  ]) {
    const points = side(m, wide);
    if (back) points.reverse();
    for (let i = 1; i < 13; i++) {
      const [ax, ay] = points[i - 1],
        [bx, by] = points[i];
      // the tooth is at whichever end is nearer the stem
      if (back) {
        c.lineTo(ax - 0.012, ay + m * 0.012);
        c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + m * 0.008, bx, by);
      } else {
        c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + m * 0.008, bx - 0.012, by + m * 0.012);
        c.lineTo(bx, by);
      }
    }
  }
  c.closePath();
}
// What may be painted on a tile, each within 1 of its middle
const petals = (c, n, from, out, long, wide) => {
    for (let i = 0; i < n; i++) {
      const u = from + (i * TAU) / n;
      c.moveTo(0, 0);
      c.ellipse(Math.cos(u) * out, Math.sin(u) * out, long, wide, u, 0, TAU);
    }
  },
  corners = (c, points) => {
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  },
  star = (c, n, inner) =>
    corners(
      c,
      Array.from({ length: n * 2 }, (_, i) => {
        const u = (i * TAU) / n / 2 - TAU / 4,
          far = i % 2 ? inner : 0.86;
        return [Math.cos(u) * far, Math.sin(u) * far];
      }),
    ),
  PAINTED = [
    // a flower
    (c) => petals(c, 4, TAU / 8, 0.48, 0.453, 0.227),
    // a cross
    (c) => {
      c.rect(-0.8, -0.24, 1.6, 0.48);
      c.rect(-0.24, -0.8, 0.48, 1.6);
    },
    // a diamond
    (c) => star(c, 2, 0.61),
    // a star
    (c) => star(c, 4, 0.3),
    // a ring
    (c) => {
      c.arc(0, 0, 0.78, 0, TAU);
      c.moveTo(0.42, 0);
      c.arc(0, 0, 0.42, 0, TAU, true);
    },
    // a fan in each of two corners, so that they join up into waves
    (c) => {
      for (const m of [-1, 1]) {
        c.moveTo(m, m);
        c.arc(m, m, 1.05, m < 0 ? 0 : TAU / 2, m < 0 ? TAU / 4 : TAU * 0.75);
        c.closePath();
      }
    },
    // half of it, corner to corner
    (c) =>
      corners(c, [
        [-1, -1],
        [1, -1],
        [-1, 1],
      ]),
  ];
// Painted tiles on its side, with a flower on every other one. The face is left plain. Each fish has
// a design and a size of tile of its own.
function drawTiles(c, { o, lit, vary, count }) {
  const across = count(5, 3, 5),
    T = 0.75 / across,
    a = c.globalAlpha,
    face = 0.2,
    rows = across > 3 ? 2 : 1,
    paint = PAINTED[count(0, 0, PAINTED.length - 1)],
    // Every other tile is pale, or glazed all over with its design left white. Some have yellow in
    // them. A moonlit one has neither, to stay pale.
    glazed = count(0, 0, 2) === 1 && !lit,
    yellow = count(0, 0, 2) === 1 && !lit,
    // the same design on them all, or a dot on every other one
    all = count(0, 0, 1) === 1 || glazed || across < 4,
    dot = vary(0.253, 0.22, 0.42),
    spots = [];
  c.save();
  c.beginPath();
  c.rect(-0.6, -0.6, 0.6 + face, 1.2);
  c.clip();
  for (let i = 0; i < across; i++)
    for (let j = -rows; j <= rows; j++)
      spots.push([face - T * (i + 0.5), 0.005 + T * j, (i + j) & 1]);
  // a pale ground on every other tile, then the lines between them
  c.fillStyle = c.strokeStyle = o.a;
  c.globalAlpha = a * (glazed ? 0.92 : 0.16);
  for (const [x, y, odd] of spots) if (odd) c.fillRect(x - T / 2, y - T / 2, T, T);
  c.globalAlpha = a * 0.42;
  c.lineWidth = 0.008;
  c.beginPath();
  for (let i = 0; i <= across; i++) {
    c.moveTo(face - T * i, -0.5);
    c.lineTo(face - T * i, 0.5);
  }
  for (let j = -rows; j <= rows + 1; j++) {
    c.moveTo(-0.55, 0.005 + T * (j - 0.5));
    c.lineTo(face, 0.005 + T * (j - 0.5));
  }
  c.stroke();
  c.globalAlpha = a;
  for (const [x, y, odd] of spots) {
    c.save();
    c.translate(x, y);
    c.scale(T / 2, T / 2);
    c.fillStyle = odd && glazed ? o.b : o.a;
    if (!odd || all) {
      c.beginPath();
      paint(c);
      c.fill();
    }
    if (yellow || (odd && !all)) {
      c.fillStyle = yellow ? "#e2a53c" : o.a;
      c.beginPath();
      c.arc(0, 0, dot, 0, TAU);
      c.fill();
    }
    c.restore();
  }
  c.restore();
}
// A light on a stalk. The Lamplighter's is a small lantern.
function drawLure(c, { o, C, flat, lit, w, h }) {
  const lamp = o.lure > 1,
    x = lamp ? 0.455 : 0.48,
    y = -h * 0.5 + w * 0.02 - (lamp ? 0.1 : 0.02),
    mid = lamp ? y + 0.056 : y;
  c.strokeStyle = C("f");
  c.lineWidth = 0.016;
  c.beginPath();
  c.moveTo(0.2, -h * 0.75);
  c.quadraticCurveTo(0.36, -h - 0.25, x, y);
  c.stroke();
  if (!flat) {
    // soft to its edge, so it looks the same in the water and on paper
    const g = c.createRadialGradient(x, mid, 0, x, mid, 0.11);
    // The markings of a moonlit one are too dark to glow.
    const shine = lit ? o.b : o.a;
    g.addColorStop(0, shine + "d0");
    g.addColorStop(0.4, shine + "60");
    g.addColorStop(1, shine + "00");
    c.fillStyle = g;
    c.fillRect(x - 0.11, mid - 0.11, 0.22, 0.22);
  }
  c.fillStyle = C("a");
  c.beginPath();
  if (lamp) c.roundRect(x - 0.026, y + 0.026, 0.052, 0.06, 0.014);
  else c.arc(x, y, 0.034, 0, TAU);
  c.fill();
  if (!lamp) return;
  if (!flat) {
    c.fillStyle = "#fffdf0";
    c.beginPath();
    c.ellipse(x, y + 0.06, 0.01, 0.018, 0, 0, TAU);
    c.fill();
  }
  c.fillStyle = flat ? C("f") : "#3d2f63";
  c.beginPath();
  c.moveTo(x, y - 0.002);
  c.lineTo(x + 0.036, y + 0.028);
  c.lineTo(x - 0.036, y + 0.028);
  c.fill();
  c.beginPath();
  c.roundRect(x - 0.033, y + 0.083, 0.066, 0.015, 0.005);
  c.fill();
}
function R2(r, a, b) {
  return a + r() * (b - a);
}
const MOUTH = {
    jelly: [0, -0.3],
    pony: [0.27, -0.25],
    ray: [0.42, 0],
    crab: [0, -0.16],
    turtle: [0.49, 0.01],
    octo: [0, -0.42],
    naut: [0.42, 0.06],
    relic: [0, -0.4],
  },
  // these hang from the line instead of turning to face it
  HANGS = ["jelly", "pony", "crab", "octo", "relic"];
// How far the fins on its back stand up, or a crown
const ABOVE = {
  sail: 0.23,
  spike: 0.12,
  long: 0.11,
  petals: 0.23,
  blossom: 0.14,
  ice: 0.17,
  sun: 0.14,
  moon: 0,
  master: 0.1,
  grandmother: 0.1,
  traveller: 0.17,
  midnight: 0.11,
  follower: 0.17,
  nothing: 0.09,
  gotaway: 0.13,
};
const mouth = (f) => MOUTH[f.form] || [0.5, 0],
  hangs = (f) => HANGS.includes(f.form);
// Longer from top to bottom than from end to end
const upright = (f) => ["jelly", "pony", "octo", "relic"].includes(f.form);
// How long to draw a fish so that it fits in a box, and how far from the middle of the box to put it
function fitFish(f, w, h, scale = 1) {
  const tall = upright(f),
    hh = f.o.h
      ? 2 * (f.o.h + (ABOVE[f.o.fine || f.o.dors] || 0.09)) + 0.03
      : tall
        ? 1
        : { naut: 0.86, turtle: f.o.bell ? 0.88 : 0.74 }[f.form] || 0.62,
    // a veil or a train reaches well past the usual tail
    veil = f.o.tail === "veil" ? 1.38 : 1,
    train = f.o.fine === "ice" ? 1.14 : 1,
    wide = (w * 0.84 * (0.62 + 0.38 * clamp(f.px / 110, 0, 1))) / train,
    L = (Math.min(wide, (h * 0.92) / hh) * scale) / veil;
  return {
    L,
    x: tall || f.form === "ray" ? 0 : L * (0.02 + (veil * train - 1) / 2),
    y: f.form === "turtle" ? L * (f.o.bell ? 0.02 : -0.02) : 0,
  };
}
// A moonlit fish is drawn a little smaller, so that the light around it is not cut off.
const GLOW_ROOM = 0.88;
function paintInto(cv, f, known, scale = 1, t = 0.3, pose) {
  const r = Math.min(devicePixelRatio || 1, 3),
    w = cv.clientWidth || 150,
    h = cv.clientHeight || 84;
  const c = cv.getContext("2d"),
    W = Math.floor(w * r),
    H = Math.floor(h * r);
  if (cv.width !== W || cv.height !== H) {
    cv.width = W;
    cv.height = H;
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, H);
  c.scale(r, r);
  c.translate(w / 2, h / 2);
  const { L, x, y } = fitFish(f, w, h, f.lit ? scale * GLOW_ROOM : scale);
  c.translate(x, y);
  if (known) {
    c.save();
    c.translate(3, 4);
    drawFaded(c, r, f, L, t, "flat", "#1d2a4f", pose, 0.16);
    c.restore();
    drawFish(c, f, L, t, f.lit ? "color" : "paper", null, pose);
  } else drawFish(c, f, L, t, "flat", "#a9bccb", pose);
}
// A moving fish needs a little more room than a still one.
const IDLE_ROOM = 0.94;
// Where that one is in its box
const restsAt = (f, w, h) => fitFish(f, w, h, f.lit ? IDLE_ROOM * GLOW_ROOM : IDLE_ROOM);
// The same picture, idling in place for as long as `here` says so.
function swimInto(cv, f, here) {
  if (calm) return paintInto(cv, f, true);
  const start = performance.now(),
    // how far along a blink or gulp is, from 0 to 1 and back
    part = (now, from, long) => Math.sin(Math.PI * clamp((now - from) / long, 0, 1));
  let blink = R(0.8, 2),
    gulp = R(1.5, 3);
  const frame = () => {
    if (!here()) return;
    requestAnimationFrame(frame);
    // It waits while the tank picker has its place.
    if (!cv.isConnected) return;
    const now = (performance.now() - start) / 1000;
    if (now > blink + 0.22) blink = now + R(2.5, 6);
    if (now > gulp + 0.7) gulp = now + R(2.5, 5);
    paintInto(cv, f, true, IDLE_ROOM, 0.3 + now * 0.6, {
      power: 0.4,
      turn: 0,
      blink: part(now, blink, 0.22),
      gulp: part(now, gulp, 0.7),
    });
  };
  frame();
}

// How long a fish in the water is drawn: the smallest of a kind 15% under its usual length, the
// biggest 15% over. What the ferry left behind comes in one size.
const sizeOf = ({ f, q }) => f.px * (f.relic ? 1 : lerp(0.85, 1.15, q));
// The same, once it has been about for a moment. A current can bring a bigger one to the hook after
// it has been seen, so its length catches up little by little.
const longOf = (o) => o.long ?? sizeOf(o);

export { DRESSED, coil, drawFaded, drawFaint, drawFish, faint, halo, layOut, tall, mouth, hangs, fitFish, upright, restsAt, paintInto, swimInto, sizeOf, longOf };

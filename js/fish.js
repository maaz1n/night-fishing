import { clamp, TAU, rng, R, calm } from "./util.js";
import { drawRelic } from "./relics.js";
import { drawEel, drawJelly, drawTurtle } from "./creatures.js";
import { FINERY, drawLace, thread } from "./finery.js";

/* ---------- Drawing fish ---------- */
// The light around a fish that glows
function halo(c, f, L) {
  if (!f.o.glow) return;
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
const INK = "#1a1d38";
// The two curves of its outline, from the nose to the tail: over the back at -1, under the belly at 1
const flank = (o, side) => {
  const cheek = o.bill ? 0.36 : 0.42;
  return side < 0
    ? [
        [noseOf(o), 0.005],
        [cheek, -o.h * 1.12],
        [-0.04, -o.h * 1.22],
        [-0.32, -0.045],
      ]
    : [
        [noseOf(o), 0.005],
        [cheek, o.h * 1.04],
        [-0.04, o.h * 1.14],
        [-0.32, 0.045],
      ];
};
const noseOf = (o) => 0.5 + (o.bill || 0) * 0.06;
// over and under: how much of its height to keep above and below, for a slimmer one inside it
const outline = (c, o, over = 1, under = 1) => {
  const [nose, a, b, tail] = flank(o, -1),
    [, d, e, low] = flank(o, 1);
  c.moveTo(...nose);
  c.bezierCurveTo(a[0], a[1] * over, b[0], b[1] * over, ...tail);
  c.lineTo(...low);
  c.bezierCurveTo(e[0], e[1] * under, d[0], d[1] * under, ...nose);
  c.closePath();
};
const onCurve = ([a, b, d, e], t) => {
  const u = 1 - t;
  return [0, 1].map(
    (k) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * d[k] + t ** 3 * e[k],
  );
};
// How high its back is at x
const backAt = (o, x) => {
  const curve = flank(o, -1);
  let a = 0,
    b = 1;
  for (let i = 0; i < 12; i++) {
    const t = (a + b) / 2;
    onCurve(curve, t)[0] > x ? (a = t) : (b = t);
  }
  return onCurve(curve, a)[1];
};
// What has to be worked out once for each kind
const once = (make) => {
  const kept = new Map();
  return (f) => {
    if (!kept.has(f.id)) kept.set(f.id, make(f));
    return kept.get(f.id);
  };
};
const seedOf = (id) => [...id].reduce((s, ch) => (Math.imul(s, 31) + ch.charCodeAt(0)) | 0, 7);
// Spots on its back, as x, y and size. They keep clear of each other, of its face and of the edge.
const spotsOf = once((f) => {
  const { o } = f,
    r = rng(seedOf(f.id)),
    spots = [];
  for (let i = 0; i < 160 && spots.length < 16; i++) {
    const x = R2(r, -0.27, 0.21),
      size = R2(r, 0.009, 0.022),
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
    }).filter(([x]) => (side > 0 ? x > -0.04 || x < -0.18 : x > 0.09 || x < -0.11));
  }),
);
// Lines on a fin have to show on a dark one too.
const rayColor = (color) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return r * 0.3 + g * 0.59 + b * 0.11 < 95 ? "#dfe6ff" : INK;
};
// Fill a fin and draw the rays that hold it up, fanned from one line to another. A small fish has
// no room for them.
const fin = (c, k, path, [ax, ay, bx, by], [dx, dy, ex, ey], n) => {
  c.fillStyle = k.C("f");
  c.beginPath();
  path();
  c.fill();
  if (k.flat || !k.rays) return;
  c.save();
  c.clip();
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    c.moveTo(ax + (bx - ax) * u, ay + (by - ay) * u);
    c.lineTo(dx + (ex - dx) * u, dy + (ey - dy) * u);
  }
  thread(c, rayColor(k.o.f), 0.0055, 0.19);
  c.restore();
};
// Facing right, centred on 0,0. mode: color | flat. A living fish also has a pose, each part from
// 0 to 1: power (how hard it swims, a little over 1 in a dart), turn (how fast it is turning
// round), blink and gulp (how far the eyes are shut and the mouth is open).
function drawFish(c, f, L, t, mode, col, pose) {
  const o = f.o,
    flat = mode === "flat",
    C = (k) => (flat ? col : o[k] || o.c),
    w = Math.sin(t * 5) * 0.5,
    power = pose ? pose.power : 0,
    gulp = pose ? pose.gulp : 0,
    // Strokes are small while it rests and wide when it is in a hurry.
    stroke = pose ? 0.45 + 0.65 * power : 1,
    k = {
      o,
      C,
      flat,
      t,
      w,
      gulp,
      power,
      stroke,
      pose,
      h: o.h,
      rays: L >= 38,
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
  } else if (f.form === "ray") {
    const fl = o.flat ? 0 : Math.sin(t * 2.4) * 0.07 * stroke,
      ht = o.flat ? 0.27 + Math.sin(t * 8) * 0.018 * power : 0.3;
    if (o.lace) drawLace(c, k, ht + fl, ht + fl * 0.5);
    else {
      c.strokeStyle = C("f");
      c.lineWidth = 0.022;
      c.beginPath();
      c.moveTo(-0.2, 0);
      c.quadraticCurveTo(-0.4, 0.03 + w * 0.05, o.flat ? -0.36 : -0.52, w * 0.1);
      c.stroke();
      if (o.flat) {
        c.fillStyle = C("f");
        c.beginPath();
        c.moveTo(-0.3, 0);
        c.lineTo(-0.5, -0.12 + w * 0.05);
        c.lineTo(-0.46, 0);
        c.lineTo(-0.5, 0.12 + w * 0.05);
        c.fill();
        c.beginPath();
        c.ellipse(0.03, 0, 0.4, ht, 0, 0, TAU);
        c.fill();
      }
      c.fillStyle = C("c");
      c.beginPath();
      if (o.flat) c.ellipse(0.04, 0, 0.35, ht * 0.8, 0, 0, TAU);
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
        const r = rng(f.name.length * 97);
        if (o.flat) {
          [
            ["#6fa08e", 0.12, -0.09],
            ["#c9705e", -0.1, 0.07],
            ["#d9b765", 0.0, -0.15],
            ["#7d86b5", 0.2, 0.1],
            ["#c9a0b0", -0.18, -0.08],
          ].forEach((p) => {
            c.fillStyle = p[0];
            c.beginPath();
            c.moveTo(p[1] - 0.06, p[2] - 0.05);
            c.lineTo(p[1] + 0.06, p[2] - 0.06);
            c.lineTo(p[1] + 0.055, p[2] + 0.05);
            c.lineTo(p[1] - 0.05, p[2] + 0.055);
            c.fill();
            c.strokeStyle = "#fff8";
            c.lineWidth = 0.008;
            c.setLineDash([0.018, 0.016]);
            c.stroke();
            c.setLineDash([]);
          });
        } else if (o.panes) {
          // lit windows, in two rows down each wing
          c.fillStyle = o.a;
          const al = c.globalAlpha;
          for (let i = 0; i < 8; i++)
            for (const [k, y] of [
              [0, -0.055],
              [1, -0.125],
              [0, 0.04],
              [1, 0.11],
            ]) {
              if (k && (i < 1 || i > 5)) continue;
              c.globalAlpha = al * (0.86 + 0.14 * Math.sin(t * 1.6 + i + k * 2));
              c.beginPath();
              c.roundRect(0.2 - i * 0.055, y - 0.012, 0.028, 0.034, 0.006);
              c.fill();
            }
          c.globalAlpha = al;
        } else if (o.vein) {
          c.strokeStyle = o.a;
          c.lineWidth = 0.011;
          c.beginPath();
          c.moveTo(0.36, 0);
          c.lineTo(-0.26, 0);
          for (let i = 0; i < 6; i++) {
            const x = 0.26 - i * 0.075;
            for (const m of [-1, 1]) {
              c.moveTo(x, 0);
              c.quadraticCurveTo(x - 0.05, m * 0.1, x - 0.13, m * 0.3);
              c.moveTo(x - 0.045, m * 0.1);
              c.lineTo(x - 0.02, m * 0.2);
            }
          }
          c.stroke();
        } else {
          c.fillStyle = o.a;
          for (let i = 0; i < 34; i++) {
            const x = R2(r, -0.22, 0.32),
              y = R2(r, -0.26, 0.26);
            c.globalAlpha = 0.85;
            c.beginPath();
            c.arc(x, y, R2(r, 0.005, 0.014), 0, TAU);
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
    eye(0.27, -0.055, 0.024);
    eye(0.27, 0.055, 0.024);
  } else if (f.form === "jelly") {
    drawJelly(c, k);
  } else if (f.form === "relic") {
    drawRelic(c, f.id, flat ? col : null);
  } else if (f.form === "crab") {
    const s = Math.sin(t * 7);
    c.strokeStyle = C("f");
    c.lineWidth = 0.045;
    for (const m of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const k = Math.sin(t * 7 + i * 2 + m) * 0.025;
        c.beginPath();
        c.moveTo(m * 0.2, 0.06 + i * 0.03);
        c.lineTo(m * (0.36 + i * 0.015), 0.0 + i * 0.075 + k);
        c.lineTo(m * (0.44 - i * 0.02), 0.2 + i * 0.03 + k);
        c.stroke();
      }
    // claws
    for (const m of [-1, 1]) {
      c.lineWidth = 0.05;
      c.beginPath();
      c.moveTo(m * 0.22, -0.02);
      c.quadraticCurveTo(m * 0.4, -0.06, m * 0.36, -0.18 + s * m * 0.012);
      c.stroke();
      c.fillStyle = C("f");
      c.beginPath();
      // It snips now and then.
      const snip = gulp * 0.3;
      c.arc(
        m * 0.34,
        -0.23 + s * m * 0.012,
        0.095,
        (m > 0 ? -0.9 : -1.6) + snip,
        (m > 0 ? 4.7 : 4.05) - snip,
      );
      c.lineTo(m * 0.34, -0.22 + s * m * 0.012);
      c.fill();
    }
    c.lineWidth = 0.026;
    for (const m of [-1, 1]) {
      c.beginPath();
      c.moveTo(m * 0.08, -0.1);
      c.lineTo(m * 0.09, -0.21);
      c.stroke();
    }
    c.fillStyle = C("c");
    c.beginPath();
    c.ellipse(0, 0.04, 0.29, 0.2, 0, 0, TAU);
    c.fill();
    if (!flat) {
      c.fillStyle = o.b;
      c.beginPath();
      c.ellipse(-0.05, -0.02, 0.19, 0.1, -0.1, 0, TAU);
      c.fill();
      // biscuit holes
      c.fillStyle = o.a;
      for (let i = 0; i < 7; i++) {
        c.beginPath();
        c.arc(-0.15 + (i % 4) * 0.1 + (i > 3 ? 0.05 : 0), i > 3 ? 0.09 : 0, 0.014, 0, TAU);
        c.fill();
      }
      c.strokeStyle = "rgba(26,29,56,.55)";
      c.lineWidth = 0.014;
      c.beginPath();
      c.arc(0, 0.12, 0.05, 0.4, 2.7);
      c.stroke();
    }
    eye(-0.09, -0.22, 0.036);
    eye(0.09, -0.22, 0.036);
  } else if (f.form === "turtle") {
    drawTurtle(c, k);
  } else if (f.form === "octo") {
    // A jet stretches the head and draws the arms together.
    const trail = 1 - 0.45 * Math.min(1, power);
    if (pose) c.scale(1 - 0.06 * power, 1 + 0.08 * power);
    c.strokeStyle = C("f");
    for (let i = 0; i < 7; i++) {
      const u = (i - 3) / 3,
        k = Math.sin(t * 2.4 + i * 1.1) * 0.05 * (pose ? trail : 1);
      c.lineWidth = i % 2 ? 0.05 : 0.065;
      c.beginPath();
      c.moveTo(u * 0.13, 0.0);
      c.bezierCurveTo(
        u * 0.24,
        0.16,
        u * 0.2 * (pose ? trail : 1) + k,
        0.28,
        u * 0.4 * (pose ? trail : 1) + k,
        0.34 + (i % 2) * 0.09 - Math.abs(u) * 0.06,
      );
      c.stroke();
    }
    c.fillStyle = C("c");
    c.beginPath();
    c.moveTo(-0.17, 0.06);
    c.bezierCurveTo(-0.2, -0.06, -0.3, -0.18, -0.2, -0.34);
    c.bezierCurveTo(-0.1, -0.48, 0.12, -0.48, 0.21, -0.34);
    c.bezierCurveTo(0.3, -0.18, 0.2, -0.06, 0.17, 0.06);
    c.quadraticCurveTo(0, 0.13, -0.17, 0.06);
    c.fill();
    if (!flat) {
      c.fillStyle = o.b;
      const a = c.globalAlpha;
      c.globalAlpha = a * 0.55;
      c.beginPath();
      c.ellipse(-0.07, -0.33, 0.09, 0.05, -0.4, 0, TAU);
      c.fill();
      c.globalAlpha = a;
      // the mark it is named for
      c.fillStyle = "#4a2230";
      c.beginPath();
      c.arc(0.04, -0.27, 0.034, 0, TAU);
      c.fill();
      c.beginPath();
      c.moveTo(0.04, -0.27);
      c.lineTo(0.068, -0.17);
      c.lineTo(0.012, -0.17);
      c.fill();
      c.fillStyle = o.a;
      for (const [x, y] of [
        [-0.15, -0.2],
        [-0.12, -0.1],
        [0.16, -0.22],
        [0.14, -0.33],
      ]) {
        c.beginPath();
        c.arc(x, y, 0.014, 0, TAU);
        c.fill();
      }
    }
    eye(-0.075, -0.045, 0.044);
    eye(0.085, -0.045, 0.044);
  } else if (f.form === "naut") {
    c.strokeStyle = C("f");
    c.lineWidth = 0.032;
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.moveTo(0.18, 0.06 + i * 0.018);
      c.quadraticCurveTo(
        0.34,
        0.04 + i * 0.03,
        0.44 - i * 0.018,
        0.02 + i * 0.045 + Math.sin(t * 3 + i) * 0.025 * (pose ? 0.6 + power : 1),
      );
      c.stroke();
    }
    c.fillStyle = C("f");
    c.beginPath();
    c.ellipse(0.2, 0.06, 0.12, 0.13, 0.4, 0, TAU);
    c.fill();
    c.fillStyle = C("c");
    c.beginPath();
    c.moveTo(0.27, -0.02);
    c.bezierCurveTo(0.26, -0.36, -0.12, -0.44, -0.3, -0.2);
    c.bezierCurveTo(-0.46, 0.04, -0.3, 0.33, -0.04, 0.33);
    c.bezierCurveTo(0.12, 0.33, 0.18, 0.2, 0.13, 0.08);
    c.quadraticCurveTo(0.2, 0.04, 0.27, -0.02);
    c.fill();
    if (!flat) {
      c.save();
      c.clip();
      c.strokeStyle = o.a;
      c.lineWidth = 0.055;
      for (let i = 0; i < 8; i++) {
        const a = 1.9 + i * 0.52;
        c.beginPath();
        c.moveTo(-0.06 + Math.cos(a) * 0.17, 0.0 + Math.sin(a) * 0.17);
        c.quadraticCurveTo(
          -0.06 + Math.cos(a + 0.25) * 0.3,
          Math.sin(a + 0.25) * 0.3,
          -0.06 + Math.cos(a + 0.2) * 0.46,
          Math.sin(a + 0.2) * 0.46,
        );
        c.stroke();
      }
      c.restore();
      // a compass rose where the shell winds in
      c.fillStyle = "#3f4f86";
      for (let i = 0; i < 4; i++) {
        c.save();
        c.translate(-0.06, 0.0);
        c.rotate((i * TAU) / 4 + Math.sin(t * 0.8) * 0.5);
        c.beginPath();
        c.moveTo(0, -0.12);
        c.lineTo(0.028, 0);
        c.lineTo(-0.028, 0);
        c.fill();
        c.restore();
      }
      c.fillStyle = "#d9b765";
      c.beginPath();
      c.arc(-0.06, 0, 0.022, 0, TAU);
      c.fill();
    }
    eye(0.2, 0.035, 0.036);
  } else if (f.form === "squid") {
    const trail = pose ? 1 - 0.5 * Math.min(1, power) : 1;
    if (pose) c.scale(1 + 0.07 * power, 1 - 0.09 * power);
    c.strokeStyle = C("f");
    c.lineWidth = 0.035;
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.moveTo(0.12, i * 0.03);
      c.quadraticCurveTo(
        0.3,
        (i * 0.05 + Math.sin(t * 3 + i) * 0.04) * trail,
        0.44 + (i % 2 ? 0 : 0.05),
        (i * 0.065 + Math.sin(t * 3 + i + 1) * 0.03) * trail,
      );
      c.stroke();
    }
    c.fillStyle = C("f");
    c.beginPath();
    c.moveTo(-0.5, 0);
    c.quadraticCurveTo(-0.36, -0.24 - w * 0.05, -0.2, -0.09);
    c.lineTo(-0.2, 0.09);
    c.quadraticCurveTo(-0.36, 0.24 + w * 0.05, -0.5, 0);
    c.fill();
    c.fillStyle = C("c");
    c.beginPath();
    c.moveTo(-0.5, 0);
    c.bezierCurveTo(-0.3, -0.16, 0.02, -0.15, 0.17, -0.08);
    c.quadraticCurveTo(0.22, 0, 0.17, 0.08);
    c.bezierCurveTo(0.02, 0.15, -0.3, 0.16, -0.5, 0);
    c.fill();
    if (!flat) {
      c.fillStyle = o.a;
      [
        [-0.3, -0.02],
        [-0.2, 0.04],
        [-0.18, -0.06],
        [-0.08, 0.0],
        [-0.38, 0.02],
        [-0.05, -0.075],
      ].forEach((p) => {
        c.beginPath();
        c.arc(p[0], p[1], 0.013, 0, TAU);
        c.fill();
      });
    }
    eye(0.1, -0.02, 0.04);
  } else if (f.form === "pony") {
    c.lineWidth = 0.17;
    c.strokeStyle = C("c");
    c.beginPath();
    c.moveTo(0.02, -0.2);
    c.bezierCurveTo(-0.12, -0.05, 0.08, 0.08, 0.0, 0.22);
    c.stroke();
    c.lineWidth = 0.07;
    c.beginPath();
    c.moveTo(0.0, 0.2);
    c.bezierCurveTo(-0.05, 0.42, 0.14, 0.46, 0.13, 0.36);
    c.quadraticCurveTo(0.1, 0.3, 0.05, 0.35);
    c.stroke();
    c.fillStyle = C("f");
    c.beginPath();
    c.moveTo(-0.07, -0.05);
    // The fin on its back does all the work, so it never rests.
    const flutter = pose ? Math.sin(t * 21) * 0.5 : w;
    c.quadraticCurveTo(-0.24, -0.03 + flutter * 0.05, -0.2, 0.1);
    c.quadraticCurveTo(-0.1, 0.12, -0.06, 0.08);
    c.fill();
    c.beginPath();
    c.moveTo(-0.06, -0.36);
    c.lineTo(-0.1, -0.48);
    c.lineTo(0, -0.42);
    c.lineTo(0.05, -0.5);
    c.lineTo(0.09, -0.38);
    c.fill();
    c.fillStyle = C("c");
    c.beginPath();
    c.ellipse(0.03, -0.32, 0.115, 0.095, 0.2, 0, TAU);
    c.fill();
    c.lineWidth = 0.055;
    c.beginPath();
    c.moveTo(0.1, -0.3);
    c.lineTo(0.25, -0.26);
    c.stroke();
    if (!flat) {
      c.strokeStyle = o.b;
      c.lineWidth = 0.016;
      for (let i = 0; i < 6; i++) {
        const y = -0.12 + i * 0.06;
        c.beginPath();
        c.moveTo(-0.02, y);
        c.lineTo(0.07, y + 0.01);
        c.stroke();
      }
    }
    eye(0.05, -0.33, 0.034);
  } else {
    const h = o.h,
      fine = FINERY[o.fine] || {},
      beat = Math.sin(t * 6),
      wag = beat * 0.09 * (pose ? 0.35 + 0.7 * power + 0.8 * pose.turn : 1);
    // The body gives a little against each beat of the tail.
    if (pose) c.rotate(-Math.sin(t * 6 - 0.9) * 0.02 * power);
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
    c.save();
    c.translate(-0.3, 0);
    // It sweeps towards us and away, so it looks shorter at both ends of a beat.
    const reach = pose ? 1 - 0.26 * power * beat * beat : 1;
    c.transform(reach, wag, 0, 1, 0, 0);
    const th = Math.max(0.13, h * 0.72);
    const tail = () => {
      if (o.tail === "fork") {
        c.moveTo(0.03, -0.03);
        c.quadraticCurveTo(-0.08, -0.04, -0.2, -th);
        c.quadraticCurveTo(-0.13, 0, -0.2, th);
        c.quadraticCurveTo(-0.08, 0.04, 0.03, 0.03);
      } else if (o.tail === "lyre") {
        c.moveTo(0.03, -0.04);
        c.bezierCurveTo(-0.05, -0.05, -0.1, -th, -0.27, -th * 1.15);
        c.quadraticCurveTo(-0.1, -th * 0.3, -0.12, 0);
        c.quadraticCurveTo(-0.1, th * 0.3, -0.27, th * 1.15);
        c.bezierCurveTo(-0.1, th, -0.05, 0.05, 0.03, 0.04);
      } else if (o.tail === "shark") {
        c.moveTo(0.03, -0.03);
        c.lineTo(-0.22, -0.2);
        c.quadraticCurveTo(-0.1, -0.02, -0.14, 0.09);
        c.quadraticCurveTo(-0.05, 0.03, 0.03, 0.03);
      } else if (o.tail === "round") {
        c.moveTo(0.04, -0.04);
        c.bezierCurveTo(-0.05, -0.12, -0.19, -0.13, -0.19, 0);
        c.bezierCurveTo(-0.19, 0.13, -0.05, 0.12, 0.04, 0.04);
      } else if (o.tail === "veil") {
        // a fan far bigger than the fish, frilled at the edge
        c.moveTo(0.03, -0.04);
        c.quadraticCurveTo(-0.1, -th * 0.9, -0.38, -th * 2);
        for (let i = 1; i <= 4; i++) {
          const y = -th * 2 + i * th;
          c.quadraticCurveTo(-0.58, y - th * 0.5, -0.42 - (i % 2) * 0.05, y);
        }
        c.quadraticCurveTo(-0.1, th * 0.9, 0.03, 0.04);
      } else {
        c.moveTo(0.03, -0.04);
        c.quadraticCurveTo(-0.08, -0.06, -0.17, -th * 0.8);
        c.quadraticCurveTo(-0.22, 0, -0.17, th * 0.8);
        c.quadraticCurveTo(-0.08, 0.06, 0.03, 0.04);
      }
    };
    const fan = o.tail === "round" ? 0.17 : th * 1.35;
    c.fillStyle = C("f");
    if (fine.tail) fine.tail(c, k);
    else
      fin(
        c,
        k,
        tail,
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
    }
    // body
    const nose = noseOf(o),
      // where its eye is, and its gill just behind that
      sight = fine.eye || [0.31, -h * 0.24, clamp(h * 0.17, 0.026, 0.05)],
      gill = 0.31 - sight[2] - 0.022,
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
      c.fillStyle = o.a || o.f;
      const r = rng(seedOf(f.id));
      if (o.pat === "bands")
        for (let i = 0; i < 4; i++) {
          c.globalAlpha *= 1;
          c.beginPath();
          c.ellipse(0.17 - i * 0.13, -0.02, 0.024, h * 0.85, 0.12, 0, TAU);
          c.fill();
        }
      if (o.pat === "bars")
        for (let i = 0; i < 9; i++) {
          c.save();
          c.translate(0.2 - i * 0.058, -h * 0.55);
          c.rotate(0.35);
          c.fillRect(0, -h * 0.4, 0.02, h * 0.62);
          c.restore();
        }
      if (o.pat === "spots")
        for (const [x, y, size] of spotsOf(f)) {
          c.beginPath();
          c.arc(x, y, size, 0, TAU);
          c.fill();
        }
      if (o.pat === "line") {
        c.lineWidth = 0.03;
        c.strokeStyle = o.a;
        c.beginPath();
        // It starts behind the eye.
        c.moveTo(0.3, -h * 0.2);
        c.quadraticCurveTo(0.02, -h * 0.42, -0.34, 0);
        c.stroke();
      }
      if (o.pat === "dots")
        for (let i = o.teeth ? 3 : 0; i < 11; i++) {
          c.beginPath();
          c.arc(0.34 - i * 0.058, h * 0.42 - Math.abs(i - 4) * 0.006, 0.012, 0, TAU);
          c.fill();
        }
      if (o.pat === "scales") {
        c.strokeStyle = o.a || o.f;
        const a = c.globalAlpha;
        c.globalAlpha = a * 0.8;
        c.lineWidth = 0.012;
        for (let y = -3; y < 3; y++)
          for (let x = 0; x < 8; x++) {
            c.beginPath();
            c.arc(0.16 - x * 0.065 - (y & 1) * 0.032, y * 0.062, 0.036, -1.2, 1.2);
            c.stroke();
          }
        c.globalAlpha = a;
      }
      if (o.pat === "plates")
        for (let i = 0; i < 7; i++) {
          // They follow its back and get smaller towards the tail.
          const x = 0.2 - i * 0.073,
            size = 1 - i * 0.075,
            y = backAt(o, x) + 0.012;
          c.beginPath();
          c.moveTo(x + 0.031 * size, y + 0.045 * size);
          c.lineTo(x, y);
          c.lineTo(x - 0.031 * size, y + 0.045 * size);
          c.lineTo(x, y + 0.072 * size);
          c.fill();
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
      if (o.pat === "tiles") drawTiles(c, o);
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
        c.moveTo(0.24, -h);
        c.lineTo(0.17, -h * 0.4);
        c.lineTo(0.06, -h * 0.1);
        c.lineTo(0.09, h);
        c.moveTo(0.06, -h * 0.1);
        c.lineTo(-0.08, -h * 0.35);
        c.lineTo(-0.06, -h);
        c.moveTo(-0.08, -h * 0.35);
        c.lineTo(-0.2, h * 0.05);
        c.lineTo(-0.34, -h * 0.1);
        c.stroke();
      }
      if (o.pat === "bones") {
        c.strokeStyle = o.f;
        c.lineWidth = 0.01;
        c.beginPath();
        c.moveTo(0.18, 0);
        c.lineTo(-0.32, 0);
        for (let i = 0; i < 8; i++) {
          c.moveTo(0.12 - i * 0.05, 0);
          c.lineTo(0.09 - i * 0.05, -h * 0.5);
          c.moveTo(0.12 - i * 0.05, 0);
          c.lineTo(0.09 - i * 0.05, h * 0.5);
        }
        c.stroke();
      }
      if (o.pat === "cap") {
        c.beginPath();
        c.ellipse(0.25, -h * 0.8, 0.14, h * 0.33, 0.3, 0, TAU);
        c.fill();
      }
      // the hidden kinds
      if (o.pat === "moss") {
        for (let i = 0; i < 14; i++) {
          c.beginPath();
          c.arc(0.27 - i * 0.042, -h * 0.86 + R2(r, 0, 0.05), R2(r, 0.025, 0.045), 0, TAU);
          c.fill();
        }
        c.fillStyle = "#fffbe8";
        for (let i = 0; i < 7; i++) {
          c.beginPath();
          c.arc(R2(r, -0.24, 0.24), R2(r, -h * 0.82, -h * 0.55), 0.012, 0, TAU);
          c.fill();
        }
      }
      if (o.pat === "mirror") {
        const a = c.globalAlpha;
        c.globalAlpha = a * 0.7;
        c.fillStyle = "#ffffff";
        for (const [x, w] of [
          [0.2, 0.05],
          [0.04, 0.08],
          [-0.13, 0.035],
        ]) {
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
        c.moveTo(0.3, -h * 0.5);
        c.lineTo(0.16, -h * 0.05);
        c.lineTo(0.06, -h * 0.42);
        c.lineTo(-0.08, h * 0.1);
        c.lineTo(-0.16, -h * 0.3);
        c.lineTo(-0.3, 0.02);
        c.moveTo(0.06, -h * 0.42);
        c.lineTo(0, -h * 0.9);
        c.moveTo(-0.08, h * 0.1);
        c.lineTo(-0.03, h * 0.62);
        c.stroke();
      }
      if (o.pat === "gears") {
        c.strokeStyle = o.a;
        c.lineWidth = 0.014;
        for (const [x, y, g] of [
          [0.07, -h * 0.3, h * 0.42],
          [-0.15, h * 0.12, h * 0.32],
          [-0.12, -h * 0.45, h * 0.18],
        ]) {
          c.beginPath();
          for (let i = 0; i <= 20; i++) {
            const u = (i * TAU) / 20,
              k = g * (i % 2 ? 0.8 : 1);
            i ? c.lineTo(x + Math.cos(u) * k, y + Math.sin(u) * k) : c.moveTo(x + k, y);
          }
          c.closePath();
          c.stroke();
          c.beginPath();
          c.arc(x, y, g * 0.3, 0, TAU);
          c.stroke();
        }
      }
      if (o.pat === "craters")
        [
          [-0.05, -0.2, 0.075],
          [0.14, -0.27, 0.04],
          [-0.18, -0.06, 0.05],
          [0.05, -0.03, 0.035],
          [-0.02, 0.16, 0.06],
          [0.18, 0.12, 0.03],
          [-0.2, 0.12, 0.03],
        ].forEach((p) => {
          c.beginPath();
          c.arc(...p, 0, TAU);
          c.fill();
        });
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
        if (o.teeth) {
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
        } else {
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
    // side fin: folded back at speed, paddling to keep still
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
    if (fine.top) fine.top(c, k);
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
  }
  c.restore();
}
const DIAL = [-0.065, 0];
// The fins on its back and under its belly
function drawFins(c, k) {
  const { o, h, w } = k;
  if (o.dors === "spike") {
    fin(
      c,
      k,
      () => {
        c.moveTo(0.22, -h * 0.62);
        for (let i = 0; i < 5; i++) {
          const x = 0.16 - i * 0.085;
          c.lineTo(x, -h - 0.09 + i * 0.012 + w * 0.01);
          c.lineTo(x - 0.035, -h * 0.8 + i * 0.012);
        }
        c.lineTo(-0.24, -h * 0.25);
      },
      [0.15, -h * 0.6, -0.19, -h * 0.6],
      [0.16, -h - 0.09, -0.18, -h - 0.042],
      5,
    );
    under(c, k);
  } else if (o.dors === "sail") {
    fin(
      c,
      k,
      () => {
        c.moveTo(0.2, -h * 0.6);
        c.bezierCurveTo(0.14, -h - 0.22, -0.12, -h - 0.2, -0.2, -h * 0.8 - 0.06 + w * 0.02);
        c.lineTo(-0.16, -h * 0.4);
      },
      [0.13, -h * 0.6, -0.13, -h * 0.5],
      [0.12, -h - 0.22, -0.24, -h - 0.12],
      8,
    );
    under(c, k);
  } else if (o.dors === "long") {
    fin(
      c,
      k,
      () => {
        c.moveTo(0.2, -h * 0.62);
        c.quadraticCurveTo(0.08, -h - 0.1, -0.1, -h * 0.86 - 0.06);
        c.lineTo(-0.26, -h * 0.45 - 0.06 + w * 0.015);
        c.lineTo(-0.24, -h * 0.1);
      },
      [0.13, -h * 0.6, -0.2, -h * 0.2],
      [0.1, -h - 0.1, -0.31, -h * 0.5 - 0.09],
      10,
    );
    fin(
      c,
      k,
      () => {
        c.moveTo(0, h * 0.6);
        c.lineTo(-0.22, h * 0.5 + 0.09 - w * 0.015);
        c.lineTo(-0.24, h * 0.1);
      },
      [-0.03, h * 0.5, -0.2, h * 0.2],
      [-0.12, h * 0.6 + 0.09, -0.25, h * 0.5 + 0.09],
      5,
    );
  } else if (o.back) {
    for (const m of [-1, 1])
      fin(
        c,
        k,
        () => {
          c.moveTo(-0.1, m * h * 0.6);
          c.lineTo(-0.22, m * (h + 0.07));
          c.lineTo(-0.26, m * h * 0.2);
        },
        [-0.1, m * h * 0.5, -0.22, m * h * 0.3],
        [-0.19, m * (h + 0.09), -0.26, m * (h + 0.05)],
        5,
      );
  } else if (o.dors === "low") {
    // a low fin with a soft edge, and a small one near the tail
    fin(
      c,
      k,
      () => {
        c.moveTo(0.16, -h * 0.68);
        c.quadraticCurveTo(0.08, -h - 0.075, -0.02, -h * 0.94 - 0.045);
        c.quadraticCurveTo(-0.08, -h * 0.84 - 0.045, -0.125, -h * 0.7 - 0.05 + w * 0.01);
        c.quadraticCurveTo(-0.105, -h * 0.62, -0.12, -h * 0.4);
      },
      [0.12, -h * 0.6, -0.1, -h * 0.5],
      [0.07, -h - 0.075, -0.15, -h * 0.76 - 0.05],
      7,
    );
    c.beginPath();
    c.moveTo(-0.185, -h * 0.25);
    c.quadraticCurveTo(-0.215, -h * 0.42 - 0.07, -0.275, -h * 0.28 - 0.065 + w * 0.008);
    c.quadraticCurveTo(-0.25, -h * 0.2 - 0.02, -0.255, -h * 0.1);
    c.fill();
    under(c, k);
  } else {
    fin(
      c,
      k,
      () => {
        c.moveTo(0.09, -h * 0.7);
        c.quadraticCurveTo(0.03, -h * 0.95 - 0.045, -0.06, -h - 0.08 + w * 0.01);
        c.quadraticCurveTo(-0.055, -h * 0.86, -0.1, -h * 0.55);
      },
      [0.06, -h * 0.6, -0.08, -h * 0.5],
      [-0.02, -h - 0.09, -0.09, -h - 0.06],
      5,
    );
    under(c, k);
  }
}
// The one under its belly, on those without a long one
function under(c, k) {
  const { h } = k;
  fin(
    c,
    k,
    () => {
      c.moveTo(-0.05, h * 0.6);
      c.quadraticCurveTo(-0.1, h * 0.7 + 0.03, -0.18, h * 0.62 + 0.07);
      c.quadraticCurveTo(-0.155, h * 0.5, -0.175, h * 0.25);
    },
    [-0.07, h * 0.5, -0.16, h * 0.4],
    [-0.13, h * 0.62 + 0.08, -0.19, h * 0.62 + 0.06],
    4,
  );
}
// Painted tiles on its side, a flower where four of them meet. The face is left plain.
function drawTiles(c, o) {
  const T = 0.15,
    a = c.globalAlpha,
    face = 0.2,
    spots = [];
  c.save();
  c.beginPath();
  c.rect(-0.6, -0.6, 0.6 + face, 1.2);
  c.clip();
  for (let i = 0; i < 5; i++)
    for (let j = -2; j < 3; j++) spots.push([face - T * (i + 0.5), 0.005 + T * j, (i + j) & 1]);
  // a pale ground on every other tile, then the lines between them
  c.fillStyle = c.strokeStyle = o.a;
  c.globalAlpha = a * 0.16;
  for (const [x, y, odd] of spots) if (odd) c.fillRect(x - T / 2, y - T / 2, T, T);
  c.globalAlpha = a * 0.42;
  c.lineWidth = 0.008;
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    c.moveTo(face - T * i, -0.5);
    c.lineTo(face - T * i, 0.5);
    c.moveTo(-0.5, 0.005 + T * (i - 2.5));
    c.lineTo(face, 0.005 + T * (i - 2.5));
  }
  c.stroke();
  c.globalAlpha = a;
  for (const [x, y, odd] of spots) {
    if (!odd) {
      c.beginPath();
      for (let n = 0; n < 4; n++) {
        const u = (n * TAU) / 4 + TAU / 8;
        c.moveTo(x, y);
        c.ellipse(x + Math.cos(u) * 0.036, y + Math.sin(u) * 0.036, 0.034, 0.017, u, 0, TAU);
      }
      c.fill();
    } else {
      c.beginPath();
      c.arc(x, y, 0.019, 0, TAU);
      c.fill();
    }
  }
  c.restore();
}
// A light on a stalk. The Lamplighter's is a small lantern.
function drawLure(c, { o, C, flat, w, h }) {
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
    g.addColorStop(0, o.a + "d0");
    g.addColorStop(0.4, o.a + "60");
    g.addColorStop(1, o.a + "00");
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
const ABOVE = { sail: 0.23, spike: 0.12, long: 0.11, petals: 0.23, ice: 0.17 };
const mouth = (f) => MOUTH[f.form] || [0.5, 0],
  hangs = (f) => HANGS.includes(f.form);
// How long to draw a fish so that it fits in a box, and how far from the middle of the box to put it
function fitFish(f, w, h, scale = 1) {
  const tall = ["jelly", "pony", "octo", "relic"].includes(f.form),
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
  const { L, x, y } = fitFish(f, w, h, scale);
  c.translate(x, y);
  if (known) {
    c.save();
    c.globalAlpha = 0.16;
    c.translate(3, 4);
    drawFish(c, f, L, t, "flat", "#1d2a4f", pose);
    c.restore();
    drawFish(c, f, L, t, "paper", null, pose);
  } else drawFish(c, f, L, t, "flat", "#a9bccb", pose);
}
// A moving fish needs a little more room than a still one.
const IDLE_ROOM = 0.94;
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

export { coil, drawFish, halo, mouth, hangs, fitFish, paintInto, swimInto };

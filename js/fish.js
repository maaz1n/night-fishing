import { clamp, TAU, rng, R, calm } from "./util.js";
import { drawRelic } from "./relics.js";
import { FINERY, drawLace, drawStars } from "./finery.js";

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
// The wave that runs down an eel, and how thick it is, from its head at 0 to its tail at 1
const coil = (o, t, stroke) => ({
  wave: (u) => Math.sin(u * 7 - t * 4) * 0.085 * stroke * (0.25 + u),
  thick: (u) =>
    (o.thin ? 0.035 : o.stars ? 0.088 : 0.06) *
    (u < 0.12 ? (o.stars ? Math.sqrt(1 - (1 - u / 0.12) ** 2) : 0.65 + u * 3) : 1) *
    (1 - Math.pow(u, 2.4) * 0.92),
});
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
    k = { o, C, flat, t, w, gulp, h: o.h };
  if (mode === "color") halo(c, f, L);
  c.save();
  c.scale(L, L);
  c.lineJoin = c.lineCap = "round";
  const eye = (x, y, r) => {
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
      c.fillStyle = o.c;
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
    const { wave, thick } = coil(o, t, stroke),
      // how far down it each point is, with more of them where a ribbon's snout is round
      along = o.stars
        ? [0, 0.002, 0.006, 0.013, ...Array.from({ length: 44 }, (_, i) => (i + 1) / 44)]
        : Array.from({ length: 23 }, (_, i) => i / 22),
      n = along.length - 1,
      P = along.map((u) => [0.5 - u, wave(u), thick(u)]);
    const neck = wave(1 / 22);
    const strip = (m, off) => {
      c.beginPath();
      P.forEach((p, i) =>
        i
          ? c.lineTo(p[0], p[1] - p[2] * m + off)
          : c.moveTo(p[0] + (o.stars ? 0 : 0.012), p[1] - p[2] * m + off),
      );
      for (let i = n; i >= 0; i--) c.lineTo(P[i][0], P[i][1] + P[i][2]);
      c.closePath();
      c.fill();
    };
    // The fins along its back and belly. A ribbon's are frilled.
    const frill = (i, from, most) =>
        1 + most * clamp((i - from) / 8, 0, 1) * (1 + 0.28 * Math.sin(i * 1.15 - t * 3)),
      above = o.stars ? (i) => frill(i, 6, 0.62) : (i) => (i > 3 ? 1.9 : 1),
      below = o.stars ? (i) => frill(i, 17, 0.42) : (i) => (i > 8 ? 1.5 : 0.8);
    c.fillStyle = C("f");
    c.beginPath();
    P.forEach((p, i) => (i ? c.lineTo(p[0], p[1] - p[2] * above(i)) : c.moveTo(p[0], p[1])));
    for (let i = n; i >= 0; i--) c.lineTo(P[i][0], P[i][1] + P[i][2] * below(i));
    c.fill();
    c.fillStyle = C("c");
    strip(1, 0);
    if (o.stars) {
      if (!flat) drawStars(c, k, (u, v) => [0.5 - u, wave(u) + thick(u) * v]);
    } else if (!flat) {
      c.fillStyle = o.b;
      c.beginPath();
      P.forEach((p, i) =>
        i ? c.lineTo(p[0], p[1] + p[2] * 0.35) : c.moveTo(p[0], p[1] + p[2] * 0.4),
      );
      for (let i = n; i >= 0; i--) c.lineTo(P[i][0], P[i][1] + P[i][2]);
      c.fill();
      c.fillStyle = o.a;
      for (let i = 4; i < n - 2; i += 2) {
        c.beginPath();
        c.arc(P[i][0], P[i][1] - P[i][2] * 0.35, 0.011, 0, TAU);
        c.fill();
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
      c.moveTo(0.38, wave(3 / 22) + 0.05);
      c.quadraticCurveTo(0.3, 0.18, 0.16, 0.16 + w * 0.04);
      c.stroke();
    }
    eye(0.455, neck - 0.012, o.thin ? 0.02 : 0.026);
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
    const p = Math.sin(t * 2.2) * 0.03 * (pose ? 0.6 + power : 1);
    c.strokeStyle = C("f");
    c.lineWidth = 0.022;
    for (let i = -3; i <= 3; i++) {
      c.beginPath();
      c.moveTo(i * 0.075, -0.04);
      for (let k = 1; k <= 6; k++)
        c.lineTo(
          i * 0.07 + Math.sin(t * 2 + k * 0.9 + i) * 0.022 * k * 0.6,
          -0.04 + k * (0.075 - Math.abs(i) * 0.008),
        );
      c.stroke();
    }
    if (o.cup) {
      c.lineWidth = 0.05;
      c.beginPath();
      c.arc(0.31 + p, -0.17, 0.09, -1.7, 1.7);
      c.stroke();
    }
    c.fillStyle = C("c");
    const a = c.globalAlpha;
    if (!flat) c.globalAlpha = a * 0.88;
    c.beginPath();
    c.moveTo(-0.3 - p, -0.03);
    c.bezierCurveTo(-0.32, -0.42 + p, 0.32, -0.42 + p, 0.3 + p, -0.03);
    for (let i = 0; i < 5; i++) {
      const x = 0.3 + p - ((i + 1) * (0.6 + 2 * p)) / 5;
      c.quadraticCurveTo(x + 0.06, 0.045, x, -0.03);
    }
    c.fill();
    if (!flat) {
      c.fillStyle = o.b;
      c.globalAlpha = a * 0.6;
      c.beginPath();
      c.ellipse(-0.06, -0.2, 0.13, 0.07, -0.4, 0, TAU);
      c.fill();
      c.globalAlpha = a;
      if (o.cup) {
        c.strokeStyle = o.a;
        c.lineWidth = 0.028;
        c.beginPath();
        c.moveTo(-0.29 - p, -0.06);
        c.quadraticCurveTo(0, 0.0, 0.29 + p, -0.06);
        c.stroke();
      }
      eye(-0.05, -0.1, 0.022);
      eye(0.07, -0.1, 0.022);
    }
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
    const s = Math.sin(t * 2.6) * 0.35 * stroke,
      k = o.shut ? 0.55 : 1;
    c.fillStyle = C("f");
    // flippers and tail
    for (const [x, y, a, l] of [
      [0.16, 0.08, 1.05 + s * k, o.shut ? 0.09 : 0.26],
      [-0.2, 0.07, 2.2 - s * 0.6 * k, o.shut ? 0.07 : 0.17],
    ]) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.beginPath();
      c.ellipse(l * 0.5, 0, l * 0.62, 0.062, 0, 0, TAU);
      c.fill();
      c.restore();
    }
    c.beginPath();
    c.moveTo(-0.3, 0.03);
    c.lineTo(-0.44, 0.09);
    c.lineTo(-0.3, 0.1);
    c.fill();
    // neck and head
    if (!o.shut) {
      c.beginPath();
      c.ellipse(0.38, 0.0, 0.115, 0.082, -0.12, 0, TAU);
      c.fill();
      c.fillRect(0.2, -0.03, 0.14, 0.09);
    }
    c.fillStyle = C("c");
    c.beginPath();
    if (o.bell) {
      // a shell the shape of the bell it sleeps under
      c.moveTo(-0.37, 0.11);
      c.quadraticCurveTo(-0.27, 0.03, -0.24, -0.12);
      c.quadraticCurveTo(-0.2, -0.33, -0.02, -0.34);
      c.quadraticCurveTo(0.17, -0.33, 0.21, -0.12);
      c.quadraticCurveTo(0.23, 0.03, 0.32, 0.11);
      c.quadraticCurveTo(0, 0.16, -0.37, 0.11);
      c.fill();
      c.beginPath();
      c.arc(-0.02, -0.38, 0.045, 0, TAU);
    } else {
      c.moveTo(-0.34, 0.08);
      c.bezierCurveTo(-0.3, -0.3, 0.2, -0.32, 0.29, 0.08);
      c.quadraticCurveTo(0, 0.17, -0.34, 0.08);
    }
    c.fill();
    if (!flat) {
      c.strokeStyle = o.b;
      c.lineWidth = 0.018;
      c.beginPath();
      if (o.bell) {
        c.moveTo(-0.3, 0.04);
        c.quadraticCurveTo(-0.02, 0.09, 0.26, 0.04);
        c.moveTo(-0.25, -0.1);
        c.quadraticCurveTo(-0.02, -0.06, 0.21, -0.1);
        c.stroke();
        c.fillStyle = o.a;
        for (let i = 0; i < 7; i++) {
          c.beginPath();
          c.arc(-0.21 + i * 0.065, -0.005 + Math.sin((i / 6) * Math.PI) * 0.018, 0.016, 0, TAU);
          c.fill();
        }
      } else {
        for (const x of [-0.16, 0, 0.15]) {
          c.moveTo(x - 0.06, -0.06);
          c.lineTo(x - 0.03, -0.14);
          c.lineTo(x + 0.04, -0.14);
          c.lineTo(x + 0.07, -0.06);
          c.lineTo(x + 0.04, 0.02);
          c.lineTo(x - 0.03, 0.02);
          c.closePath();
        }
        c.stroke();
      }
      if (o.bloom) {
        c.fillStyle = o.a;
        for (let i = 0; i < 6; i++) {
          c.beginPath();
          c.ellipse(
            -0.08 + Math.cos(i * 1.047) * 0.05,
            -0.24 + Math.sin(i * 1.047) * 0.04,
            0.042,
            0.028,
            i * 1.047,
            0,
            TAU,
          );
          c.fill();
        }
        c.fillStyle = "#fff3b8";
        c.beginPath();
        c.arc(-0.08, -0.24, 0.026, 0, TAU);
        c.fill();
      }
      if (!o.shut) {
        c.strokeStyle = "rgba(26,29,56,.55)";
        c.lineWidth = 0.012;
        c.beginPath();
        c.moveTo(0.485, 0.018);
        c.quadraticCurveTo(0.44, 0.045, 0.4, 0.03);
        c.stroke();
      }
    }
    if (!o.shut) eye(0.41, -0.022, 0.028);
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
    // tail
    c.save();
    c.translate(-0.3, 0);
    // It sweeps towards us and away, so it looks shorter at both ends of a beat.
    const reach = pose ? 1 - 0.26 * power * beat * beat : 1;
    c.transform(reach, wag, 0, 1, 0, 0);
    c.fillStyle = C("f");
    c.beginPath();
    const th = Math.max(0.13, h * 0.72);
    if (fine.tail) fine.tail(c, k);
    else if (o.tail === "fork") {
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
    if (!fine.tail) c.fill();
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
    else if (o.dors === "spike") {
      c.beginPath();
      c.moveTo(0.22, -h * 0.62);
      for (let i = 0; i < 5; i++) {
        const x = 0.16 - i * 0.085;
        c.lineTo(x, -h - 0.09 + i * 0.012 + w * 0.01);
        c.lineTo(x - 0.035, -h * 0.8 + i * 0.012);
      }
      c.lineTo(-0.24, -h * 0.25);
      c.fill();
    } else if (o.dors === "sail") {
      c.beginPath();
      c.moveTo(0.2, -h * 0.6);
      c.bezierCurveTo(0.14, -h - 0.22, -0.12, -h - 0.2, -0.2, -h * 0.8 - 0.06 + w * 0.02);
      c.lineTo(-0.16, -h * 0.4);
      c.fill();
    } else if (o.dors === "long") {
      c.beginPath();
      c.moveTo(0.2, -h * 0.62);
      c.quadraticCurveTo(0.08, -h - 0.1, -0.1, -h * 0.86 - 0.06);
      c.lineTo(-0.26, -h * 0.45 - 0.06 + w * 0.015);
      c.lineTo(-0.24, -h * 0.1);
      c.fill();
      c.beginPath();
      c.moveTo(0, h * 0.6);
      c.lineTo(-0.22, h * 0.5 + 0.09 - w * 0.015);
      c.lineTo(-0.24, h * 0.1);
      c.fill();
    } else if (o.back) {
      c.beginPath();
      c.moveTo(-0.1, -h * 0.6);
      c.lineTo(-0.22, -h - 0.07);
      c.lineTo(-0.26, -h * 0.2);
      c.fill();
      c.beginPath();
      c.moveTo(-0.1, h * 0.6);
      c.lineTo(-0.22, h + 0.07);
      c.lineTo(-0.26, h * 0.2);
      c.fill();
    } else {
      c.beginPath();
      c.moveTo(0.08, -h * 0.75);
      c.lineTo(-0.06, -h - 0.08 + w * 0.01);
      c.lineTo(-0.1, -h * 0.6);
      c.fill();
      c.beginPath();
      c.moveTo(-0.06, h * 0.6);
      c.lineTo(-0.17, h * 0.62 + 0.07);
      c.lineTo(-0.17, h * 0.3);
      c.fill();
    }
    if (o.spine) {
      c.strokeStyle = C("f");
      c.lineWidth = 0.014;
      for (let i = 0; i < 13; i++) {
        const a = 0.5 + i * 0.42;
        c.beginPath();
        c.moveTo(0.08 + Math.cos(a) * 0.3, Math.sin(a) * h * 0.74);
        c.lineTo(0.08 + Math.cos(a) * 0.38, Math.sin(a) * h * 0.95);
        c.stroke();
      }
    }
    // body
    const nose = 0.5 + (o.bill || 0) * 0.06,
      body = () => {
        if (fine.body) return fine.body(c);
        c.beginPath();
        c.moveTo(nose, 0.005);
        c.bezierCurveTo(o.bill ? 0.36 : 0.42, -h * 1.12, -0.04, -h * 1.22, -0.32, -0.045);
        c.lineTo(-0.32, 0.045);
        c.bezierCurveTo(-0.04, h * 1.14, o.bill ? 0.36 : 0.42, h * 1.04, nose, 0.005);
        c.closePath();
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
      if (fine.coat) fine.coat(c, k);
      c.fillStyle = o.a || o.f;
      const r = rng(f.id.charCodeAt(0) * 131 + f.id.length);
      if (o.pat === "bands")
        for (let i = 0; i < 4; i++) {
          c.globalAlpha *= 1;
          c.beginPath();
          c.ellipse(0.2 - i * 0.13, -0.02, 0.024, h * 0.85, 0.12, 0, TAU);
          c.fill();
        }
      if (o.pat === "bars")
        for (let i = 0; i < 9; i++) {
          c.save();
          c.translate(0.24 - i * 0.058, -h * 0.55);
          c.rotate(0.35);
          c.fillRect(0, -h * 0.4, 0.02, h * 0.62);
          c.restore();
        }
      if (o.pat === "spots")
        for (let i = 0; i < 16; i++) {
          c.beginPath();
          c.arc(R2(r, -0.26, 0.28), R2(r, -h * 0.85, h * 0.12), R2(r, 0.009, 0.022), 0, TAU);
          c.fill();
        }
      if (o.pat === "line") {
        c.lineWidth = 0.03;
        c.strokeStyle = o.a;
        c.beginPath();
        c.moveTo(0.32, -0.015);
        c.quadraticCurveTo(0, -h * 0.35, -0.34, 0);
        c.stroke();
      }
      if (o.pat === "dots")
        for (let i = 0; i < 11; i++) {
          c.beginPath();
          c.arc(0.34 - i * 0.058, h * 0.42 - Math.abs(i - 4) * 0.006, 0.012, 0, TAU);
          c.fill();
        }
      if (o.pat === "scales") {
        c.strokeStyle = o.f;
        const a = c.globalAlpha;
        c.globalAlpha = a * 0.55;
        c.lineWidth = 0.009;
        for (let y = -3; y < 3; y++)
          for (let x = 0; x < 8; x++) {
            c.beginPath();
            c.arc(0.2 - x * 0.065 - (y & 1) * 0.032, y * 0.062, 0.036, -1.2, 1.2);
            c.stroke();
          }
        c.globalAlpha = a;
      }
      if (o.pat === "plates")
        for (let i = 0; i < 8; i++) {
          c.beginPath();
          const x = 0.28 - i * 0.075;
          c.moveTo(x + 0.03, -h * 0.42);
          c.lineTo(x, -h * 0.75);
          c.lineTo(x - 0.03, -h * 0.42);
          c.lineTo(x, -h * 0.25);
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
      if (o.pat === "tiles") {
        c.strokeStyle = o.a;
        c.lineWidth = 0.012;
        for (let x = -4; x < 6; x++)
          for (let y = -4; y < 4; y++) {
            const X = x * 0.085,
              Y = y * 0.085;
            c.strokeRect(X, Y, 0.085, 0.085);
            if ((x + y) & 1) {
              c.beginPath();
              c.arc(X + 0.042, Y + 0.042, 0.02, 0, TAU);
              c.fill();
            } else {
              c.beginPath();
              c.moveTo(X, Y);
              c.lineTo(X + 0.085, Y + 0.085);
              c.stroke();
            }
          }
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
        c.fillStyle = o.b;
        c.beginPath();
        c.arc(-0.02, 0.02, 0.225, 0, TAU);
        c.fill();
        c.fillStyle = c.strokeStyle = o.a;
        for (let i = 0; i < 12; i++) {
          c.beginPath();
          const u = (i * TAU) / 12;
          c.arc(
            -0.02 + Math.sin(u) * 0.185,
            0.02 - Math.cos(u) * 0.185,
            i % 3 ? 0.01 : 0.018,
            0,
            TAU,
          );
          c.fill();
        }
        c.lineWidth = 0.02;
        c.beginPath();
        c.moveTo(-0.02 - 0.045, 0.02 - 0.09);
        c.lineTo(-0.02, 0.02);
        c.lineTo(-0.02 + 0.12, 0.02 - 0.07);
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
        c.ellipse(0.27, -h * 0.72, 0.13, h * 0.34, 0.32, 0, TAU);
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
          [0.12, -h * 0.3, h * 0.42],
          [-0.12, h * 0.12, h * 0.32],
          [-0.25, -h * 0.45, h * 0.2],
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
        c.arc(0.17, 0.0, h * (0.52 + 0.05 * gulp), -0.9, 0.9);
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
    if (pose) {
      const still = 1 - Math.min(1, power);
      c.translate(0.13, h * 0.12);
      c.rotate(0.35 * (1 - still) + (Math.sin(t * 12) * 0.32 - 0.1) * still - 0.4 * pose.turn);
      c.translate(-0.13, -h * 0.12);
    }
    c.fillStyle = C("f");
    if (fine.side) fine.side(c, k);
    else {
      c.beginPath();
      c.moveTo(0.13, h * 0.12);
      c.quadraticCurveTo(0.02, h * 0.2 + w * 0.03, -0.03, h * 0.5 + w * 0.05);
      c.quadraticCurveTo(0.1, h * 0.55, 0.13, h * 0.12);
      c.fill();
    }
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
    if (o.lure) {
      c.strokeStyle = C("f");
      c.lineWidth = 0.016;
      c.beginPath();
      c.moveTo(0.22, -h * 0.75);
      c.quadraticCurveTo(0.4, -h - 0.25, 0.52, -h * 0.5 + w * 0.02);
      c.stroke();
      c.fillStyle = flat ? col : o.a;
      c.beginPath();
      c.arc(0.52, -h * 0.5 + w * 0.02, 0.034, 0, TAU);
      c.fill();
      if (!flat) {
        c.save();
        c.globalCompositeOperation = "lighter";
        c.globalAlpha *= 0.4;
        c.beginPath();
        c.arc(0.52, -h * 0.5 + w * 0.02, 0.09, 0, TAU);
        c.fill();
        c.restore();
      }
    }
    eye(...(fine.eye || [0.31, -h * 0.24, clamp(h * 0.17, 0.026, 0.05)]));
  }
  c.restore();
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
  const tall = ["jelly", "pony", "octo", "relic"].includes(f.form),
    hh = f.o.h
      ? 2 * (f.o.h + (ABOVE[f.o.fine || f.o.dors] || 0.09)) + 0.03
      : tall
        ? 1
        : { naut: 0.86, turtle: f.o.bell ? 0.86 : 0.66 }[f.form] || 0.62;
  // a veil or a train reaches well past the usual tail
  const veil = f.o.tail === "veil" ? 1.38 : 1,
    train = f.o.fine === "ice" ? 1.14 : 1,
    wide = (w * 0.84 * (0.62 + 0.38 * clamp(f.px / 110, 0, 1))) / train,
    L = (Math.min(wide, (h * 0.92) / hh) * scale) / veil;
  c.translate(
    tall || f.form === "ray" ? 0 : L * (0.02 + (veil * train - 1) / 2),
    f.o.bell ? L * 0.06 : 0,
  );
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

export { coil, drawFish, halo, mouth, hangs, paintInto, swimInto };

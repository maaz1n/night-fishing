import { PPM, WATERS } from "./data.js";
import { S, G } from "./state.js";
import { clamp, lerp, TAU, rng, calm } from "./util.js";
import { W, H, DPR, SURF, US } from "./scene.js";
import { boat } from "./render.js";
import { PASS, along, fisherX, rowingOff, facing, LONG, REACH } from "./passing.js";

/* ---------- Painting what passes by ---------- */
// The same painters fill the pages of the Night Journal, so none of them reads the scene.

/* ----- long bodies that bend ----- */
// A smooth line through a list of [place, value]
function curve(keys) {
  const slope = keys.map((_, i) => {
    const a = keys[Math.max(0, i - 1)],
      b = keys[Math.min(keys.length - 1, i + 1)];
    return (b[1] - a[1]) / (b[0] - a[0]);
  });
  return (u) => {
    let i = 0;
    while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
    const [a, y0] = keys[i],
      [b, y1] = keys[i + 1],
      h = b - a,
      k = clamp((u - a) / h, 0, 1),
      k2 = k * k,
      k3 = k2 * k;
    return (
      (2 * k3 - 3 * k2 + 1) * y0 +
      (k3 - 2 * k2 + k) * h * slope[i] +
      (3 * k2 - 2 * k3) * y1 +
      (k3 - k2) * h * slope[i + 1]
    );
  };
}
// spine gives the middle of the body from the nose (0) to the tail (1), facing right. on finds a
// place on it, v away towards its back, and which way the body runs there.
function bend(spine) {
  const on = (u, v = 0) => {
    const [x0, y0] = spine(u - 0.01),
      [x1, y1] = spine(u + 0.01),
      a = Math.atan2(y0 - y1, x0 - x1),
      [x, y] = spine(u);
    return [x + Math.sin(a) * v, y - Math.cos(a) * v, a];
  };
  return {
    on,
    // the skin between two lines along the body
    skin(c, up, down, from = 0, to = 1) {
      c.beginPath();
      for (let i = 0; i <= 26; i++) {
        const u = lerp(from, to, (i / 26) ** 1.35),
          [x, y] = on(u, up(u));
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      for (let i = 26; i >= 0; i--) {
        const u = lerp(from, to, (i / 26) ** 1.35),
          [x, y] = on(u, -down(u));
        c.lineTo(x, y);
      }
      c.closePath();
      c.fill();
    },
    line(c, v, from, to) {
      c.beginPath();
      for (let i = 0; i <= 14; i++) {
        const u = lerp(from, to, i / 14),
          [x, y] = on(u, v(u));
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.stroke();
    },
    // draw something fixed to the body, with x towards the nose
    fix(c, u, v, draw) {
      const [x, y, a] = on(u, v);
      c.save();
      c.translate(x, y);
      c.rotate(a);
      draw();
      c.restore();
    },
  };
}
// The tail of a whale or a dolphin lies flat, so from the side it is two slim blades
function flukes(c, l, tilt) {
  for (const [m, k] of [
    [-1, 1],
    [1, 0.72],
  ]) {
    c.beginPath();
    c.moveTo(l * 0.12, 0);
    c.quadraticCurveTo(-l * 0.25, m * l * 0.12 * k, -l * 0.85 * k, m * l * (0.62 + tilt * m * 0.2) * k);
    c.quadraticCurveTo(-l * 0.62, m * l * 0.16, -l * 0.36, 0);
    c.fill();
  }
}

/* ----- the whale ----- */
const WHALE_UP = curve([[0, 0.01], [0.05, 0.03], [0.16, 0.052], [0.36, 0.07], [0.58, 0.05], [0.8, 0.021], [1, 0.011]]),
  WHALE_DOWN = curve([[0, 0.014], [0.05, 0.05], [0.16, 0.086], [0.32, 0.1], [0.54, 0.06], [0.8, 0.02], [1, 0.011]]);
function whale(c, L, t) {
  const b = bend((u) => [(0.47 - u * 0.86) * L, Math.sin(t * 1.1 - u * 2.4) * 0.05 * u * u * L]),
    up = (u) => WHALE_UP(u) * L,
    down = (u) => WHALE_DOWN(u) * L,
    beat = Math.sin(t * 1.1 - 3),
    fin = (s, col) => {
      c.save();
      c.rotate(-0.5 + Math.sin(t * 0.8) * 0.12);
      c.scale(s, s);
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(0.035 * L, 0);
      c.bezierCurveTo(0, 0.1 * L, -0.09 * L, 0.2 * L, -0.19 * L, 0.235 * L);
      c.bezierCurveTo(-0.17 * L, 0.15 * L, -0.09 * L, 0.05 * L, -0.045 * L, 0);
      c.fill();
      c.restore();
    };
  c.lineCap = c.lineJoin = "round";
  // the fin on the far side
  b.fix(c, 0.27, -down(0.27) * 0.6, () => fin(0.72, "#26466d"));
  c.fillStyle = "#345a86";
  b.fix(c, 0.99, 0, () => flukes(c, L * 0.13, beat));
  b.skin(c, up, down);
  // the small fin on its back
  b.fix(c, 0.63, up(0.63) * 0.8, () => {
    c.beginPath();
    c.moveTo(0.035 * L, 0.004 * L);
    c.quadraticCurveTo(0.005 * L, -0.012 * L, -0.02 * L, -0.026 * L);
    c.quadraticCurveTo(-0.016 * L, -0.006 * L, -0.03 * L, 0.004 * L);
    c.fill();
  });
  // pale underneath, with folds in the throat
  c.fillStyle = "#a9c6d4";
  b.skin(c, (u) => -down(u) * (0.34 + 0.66 * clamp(u / 0.74, 0, 1) ** 2), down, 0.012, 0.74);
  c.strokeStyle = "#6f94ad";
  c.lineWidth = L * 0.0028;
  for (let i = 0; i < 6; i++)
    b.line(c, (u) => -down(u) * lerp(0.46 + i * 0.09, 0.62 + i * 0.062, clamp(u / 0.42, 0, 1)), 0.03, 0.43 - i * 0.02);
  // the mouth, and an eye at the end of it
  c.strokeStyle = "#1f3b60";
  c.lineWidth = L * 0.0042;
  b.line(c, (u) => -down(u) * lerp(0.16, 0.34, clamp(u / 0.17, 0, 1)), 0.004, 0.17);
  b.fix(c, 0.185, -down(0.185) * 0.24, () => {
    c.fillStyle = "#0e1c3a";
    c.beginPath();
    c.ellipse(0, 0, L * 0.0085, L * 0.007, 0, 0, TAU);
    c.fill();
    c.fillStyle = "#e6f3fa";
    c.beginPath();
    c.arc(L * 0.0025, -L * 0.0025, L * 0.0022, 0, TAU);
    c.fill();
  });
  // moonlight along its back
  c.strokeStyle = "#8db6d6";
  c.globalAlpha *= 0.8;
  c.lineWidth = L * 0.006;
  b.line(c, (u) => up(u) * 0.93, 0.05, 0.9);
  // and a long life's worth of marks
  c.fillStyle = "#c4d9e2";
  for (let i = 0; i < 13; i++) {
    const [x, y] = b.on(0.03 + ((i * 0.37) % 1) * 0.15, up(0.08) * (0.1 + ((i * 0.61) % 1) * 0.8));
    c.beginPath();
    c.arc(x, y, L * (0.0016 + (i % 3) * 0.0011), 0, TAU);
    c.fill();
  }
  c.globalAlpha /= 0.8;
  b.fix(c, 0.27, -down(0.27) * 0.55, () => fin(1, "#4a759d"));
}

/* ----- dolphins ----- */
const DOLPHIN_UP = curve([[0, 0.018], [0.06, 0.026], [0.1, 0.066], [0.27, 0.112], [0.46, 0.108], [0.7, 0.058], [0.9, 0.022], [1, 0.016]]),
  DOLPHIN_DOWN = curve([[0, 0.018], [0.07, 0.028], [0.14, 0.066], [0.32, 0.102], [0.52, 0.088], [0.75, 0.042], [0.92, 0.02], [1, 0.016]]);
const LEAP = 42, // how high and how deep, for a grown one
  DIVE = 27;
// beat: where its tail is, from -1 to 1
function dolphin(c, L, spine, beat) {
  const b = bend(spine),
    up = (u) => DOLPHIN_UP(u) * L,
    down = (u) => DOLPHIN_DOWN(u) * L;
  c.fillStyle = "#5b80a8";
  b.fix(c, 0.99, 0, () => flukes(c, L * 0.19, beat));
  b.fix(c, 0.47, up(0.47) * 0.85, () => {
    c.beginPath();
    c.moveTo(0.08 * L, 0.01 * L);
    c.quadraticCurveTo(0.02 * L, -0.07 * L, -0.075 * L, -0.105 * L);
    c.quadraticCurveTo(-0.045 * L, -0.045 * L, -0.06 * L, 0.01 * L);
    c.fill();
  });
  b.skin(c, up, down);
  c.fillStyle = "#e1edf3";
  b.skin(c, (u) => -down(u) * (0.3 + 0.7 * clamp(u / 0.74, 0, 1) ** 4), down, 0.02, 0.74);
  c.fillStyle = "#466a93";
  b.fix(c, 0.3, -down(0.3) * 0.4, () => {
    c.beginPath();
    c.moveTo(0.05 * L, 0);
    c.quadraticCurveTo(-0.01 * L, 0.09 * L, -0.1 * L, 0.125 * L);
    c.quadraticCurveTo(-0.08 * L, 0.05 * L, -0.04 * L, 0);
    c.fill();
  });
  b.fix(c, 0.13, up(0.13) * 0.16, () => {
    c.fillStyle = "#16233f";
    c.beginPath();
    c.arc(0, 0, L * 0.016, 0, TAU);
    c.fill();
  });
}
// One dolphin somewhere on its way over and under the surface, which is at y. q is 0 to 1 in the
// air and 1 to 2 in the water. dir is 1 or -1, or between them while it turns round.
function leaping(c, x, y, dir, q, s, wet = 0.55) {
  const L = 80 * s,
    path = (v) => {
      v = ((v % 2) + 2) % 2;
      return v < 1 ? -Math.sin(v * Math.PI) * LEAP * s : Math.sin((v - 1) * Math.PI) * DIVE * s + 2;
    },
    // its tail goes up and down four times in a leap and a dive, and hardly at all in the air
    kick = q * TAU * 2,
    push = 0.6 - 0.4 * Math.sin((q - 0.25) * Math.PI),
    // a body along a slope takes up less room from side to side
    spine = (u) => {
      const x = (0.5 - u) * LONG * s;
      return [x, path(q + x / (REACH * s)) + Math.sin(kick - u * 2.4) * push * 0.08 * u * u * L];
    };
  for (const above of [true, false]) {
    c.save();
    c.translate(x, y);
    c.beginPath();
    above ? c.rect(-L, -L * 2, L * 2, L * 2 + 1) : c.rect(-L, 1, L * 2, L * 2);
    c.clip();
    // never quite edge on, or it would be a line
    c.scale(Math.sign(dir) * Math.max(0.2, Math.abs(dir)), 1);
    if (!above) c.globalAlpha *= wet;
    dolphin(c, L, spine, Math.sin(kick - 3) * push);
    c.restore();
  }
}

/* ----- geese ----- */
// Facing right, sat on the water at 0,0. air: how much it is flying, tuck: how much it is asleep
function goose(c, t, air = 0, tuck = 0, flap = 0) {
  c.lineCap = c.lineJoin = "round";
  const wing = (k, col) => {
    const y = -Math.sin(flap) * 19 * k,
      x = -5 - Math.cos(flap) * 4;
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(7, -6);
    c.quadraticCurveTo(4, -6 + y * 0.7, x, -6 + y);
    c.quadraticCurveTo(-7, -6 + y * 0.35, -6, -5);
    c.fill();
    c.fillStyle = "#33405f";
    c.beginPath();
    c.moveTo(lerp(7, x, 0.66), -6 + y * 0.72);
    c.lineTo(x, -6 + y);
    c.lineTo(lerp(-6, x, 0.6), -6 + y * 0.6);
    c.fill();
  };
  if (air > 0.05) wing(air * 0.86, "#b9c6dc");
  // body
  c.fillStyle = "#eef3fa";
  c.beginPath();
  c.moveTo(-15, -7);
  c.quadraticCurveTo(-6, -11, 3, -10);
  c.quadraticCurveTo(12, -9, 12, -4);
  c.quadraticCurveTo(10, 2, 0, 2.5);
  c.quadraticCurveTo(-10, 2, -15, -7);
  c.fill();
  // neck and head: up when it is awake, out in front in the air, laid along its back asleep
  const at = (sit, fly, nap) => lerp(lerp(sit, nap, tuck), fly, air),
    hx = at(13, 24, 1),
    hy = at(-19, -9, -11),
    b = Math.sin(t * 1.3) * 0.6 * (1 - air);
  c.strokeStyle = "#eef3fa";
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(9, -5);
  c.quadraticCurveTo(at(15, 16, 14), at(-10, -7, -15), hx, hy + b);
  c.stroke();
  c.fillStyle = "#eef3fa";
  c.beginPath();
  c.ellipse(hx + at(0.8, 1, -0.6), hy + b, 3.5, 2.7, 0, 0, TAU);
  c.fill();
  if (tuck < 0.7) {
    c.fillStyle = "#eba05c";
    c.beginPath();
    c.moveTo(hx + 3.4, hy + b - 1.4);
    c.lineTo(hx + 8.4, hy + b + 0.6);
    c.lineTo(hx + 3.4, hy + b + 1.6);
    c.fill();
    c.fillStyle = "#1a1d38";
    c.beginPath();
    c.arc(hx + 1.8, hy + b - 0.6, 0.75, 0, TAU);
    c.fill();
  }
  if (air > 0.05) wing(air, "#dbe4f2");
  if (air < 0.95) {
    // wings folded
    c.globalAlpha *= 1 - air;
    c.fillStyle = "#d3ddec";
    c.beginPath();
    c.moveTo(6, -7);
    c.quadraticCurveTo(-3, -9.500, -14, -7);
    c.quadraticCurveTo(-5, -0.5, 6, -7);
    c.fill();
    c.fillStyle = "#33405f";
    c.beginPath();
    c.moveTo(-9, -7.2);
    c.lineTo(-18, -8.4);
    c.lineTo(-10, -4.4);
    c.fill();
  }
}

/* ----- the other fisher ----- */
// Facing left. dark: how covered the lantern is. pull: where the oar is, or null with it shipped
function dory(c, t, dark = 0, pull = null, wave = 0) {
  const light = 1 - dark,
    g = c.createRadialGradient(-34, -42, 3, -34, -42, 120);
  g.addColorStop(0, `rgba(190,236,200,${0.6 * light})`);
  g.addColorStop(0.35, `rgba(190,236,200,${0.17 * light})`);
  g.addColorStop(1, "rgba(190,236,200,0)");
  c.fillStyle = g;
  c.fillRect(-160, -165, 250, 250);
  c.lineCap = "round";
  c.strokeStyle = "#2f2b3a";
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(-42, -8);
  c.lineTo(-42, -56);
  c.quadraticCurveTo(-41, -60, -34, -58);
  c.stroke();
  c.fillStyle = "#2f2b3a";
  c.fillRect(-39, -55, 10, 3);
  c.fillRect(-38, -35, 8, 3);
  c.fillStyle = "#56606a";
  c.beginPath();
  c.roundRect(-39, -52, 10, 17, 3);
  c.fill();
  c.globalAlpha *= 0.08 + 0.92 * light;
  c.fillStyle = "#cdf3d3";
  c.fill();
  c.globalAlpha /= 0.08 + 0.92 * light;
  // somebody in a big coat and a knitted hat
  c.fillStyle = "#6d4a52";
  c.beginPath();
  c.moveTo(-3, -6);
  c.quadraticCurveTo(-5, -34, 10, -35);
  c.quadraticCurveTo(25, -34, 24, -6);
  c.fill();
  c.fillStyle = "#b9805f";
  c.beginPath();
  c.arc(10, -41, 7.5, 0, TAU);
  c.fill();
  c.fillStyle = "#e9e3da";
  c.beginPath();
  c.ellipse(8, -36, 6.5, 4.500, 0.1, 0, TAU);
  c.fill();
  c.fillStyle = "#3f7a80";
  c.beginPath();
  c.arc(10, -43, 8, Math.PI, 0);
  c.fill();
  c.beginPath();
  c.arc(11, -52, 2.8, 0, TAU);
  c.fill();
  // the arm that waves, or the one that rows
  const x = pull == null ? 0 : Math.cos(pull),
    hand =
      wave > 0.02 ? [-8 + Math.sin(t * 7) * 4 * wave, lerp(-22, -56, wave)] : [-6 - x * 6, -19];
  c.strokeStyle = "#5a3b44";
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(6, -27);
  c.quadraticCurveTo(0, lerp(-18, -34, wave), hand[0], hand[1]);
  c.stroke();
  c.fillStyle = "#b9805f";
  c.beginPath();
  c.arc(hand[0], hand[1], 3.4, 0, TAU);
  c.fill();
  // hull
  c.fillStyle = "#4d6b5c";
  c.beginPath();
  c.moveTo(-64, -15);
  c.quadraticCurveTo(0, -5, 60, -13);
  c.quadraticCurveTo(56, 7, 42, 11);
  c.lineTo(-42, 11);
  c.quadraticCurveTo(-57, 7, -64, -15);
  c.fill();
  c.strokeStyle = "#dfe3cf";
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(-64, -15);
  c.quadraticCurveTo(0, -5, 60, -13);
  c.stroke();
  if (pull != null) {
    const y = Math.sin(pull);
    c.strokeStyle = "#c79a68";
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(-6 - x * 6, -19);
    c.lineTo(-10 + x * 20, 16 + (y > 0 ? y * 2 : y * 15));
    c.stroke();
    c.lineWidth = 6.5;
    c.beginPath();
    c.moveTo(-10 + x * 15, 8 + (y > 0 ? y * 2 : y * 12));
    c.lineTo(-10 + x * 20, 16 + (y > 0 ? y * 2 : y * 15));
    c.stroke();
  }
}

/* ----- a turtle and nine more ----- */
function turtle(c, L, t, small) {
  const beat = Math.sin(t * (small ? 6 : 1.7)),
    skin = small ? "#a9c7b4" : "#7fa694",
    flipper = (x, y, a, l, w, col) => {
      c.save();
      c.translate(x * L, y * L);
      c.rotate(a);
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(-w * 0.5 * L, 0);
      c.quadraticCurveTo(-w * 0.7 * L, l * 0.6 * L, -w * 1.5 * L, l * L);
      c.quadraticCurveTo(w * 0.9 * L, l * 0.72 * L, w * 0.6 * L, 0);
      c.fill();
      c.restore();
    };
  // far side
  flipper(0.17, 0.02, 0.35 - beat * 0.55, 0.32, 0.1, small ? "#7c9c90" : "#557a75");
  flipper(-0.3, 0.05, 0.9 + beat * 0.2, 0.17, 0.08, small ? "#7c9c90" : "#557a75");
  // head
  c.fillStyle = skin;
  c.beginPath();
  c.moveTo(0.22 * L, -0.07 * L);
  c.quadraticCurveTo(0.36 * L, -0.12 * L, 0.45 * L, -0.07 * L);
  c.quadraticCurveTo(0.51 * L, -0.02 * L, 0.46 * L, 0.02 * L);
  c.quadraticCurveTo(0.36 * L, 0.06 * L, 0.22 * L, 0.06 * L);
  c.fill();
  // pale underneath
  c.fillStyle = small ? "#dfe9d2" : "#d9d6b0";
  c.beginPath();
  c.moveTo(-0.36 * L, 0.03 * L);
  c.quadraticCurveTo(-0.05 * L, 0.17 * L, 0.27 * L, 0.03 * L);
  c.fill();
  // shell
  c.fillStyle = small ? "#6d8f78" : "#8a6a4a";
  c.beginPath();
  c.moveTo(-0.42 * L, 0.05 * L);
  c.bezierCurveTo(-0.34 * L, -0.2 * L, 0.14 * L, -0.27 * L, 0.29 * L, 0.03 * L);
  c.quadraticCurveTo(-0.05 * L, 0.11 * L, -0.42 * L, 0.05 * L);
  c.fill();
  if (!small) {
    c.strokeStyle = "#d6b67e";
    c.lineWidth = 0.011 * L;
    c.lineJoin = c.lineCap = "round";
    c.beginPath();
    c.moveTo(-0.33 * L, 0.02 * L);
    c.quadraticCurveTo(-0.03 * L, 0.055 * L, 0.24 * L, 0.0);
    for (const [x, h] of [
      [-0.21, 0.115],
      [-0.07, 0.155],
      [0.08, 0.14],
    ]) {
      c.moveTo((x - 0.02) * L, 0.035 * L);
      c.quadraticCurveTo((x + 0.015) * L, -0.03 * L, x * L, -h * L);
    }
    c.stroke();
    c.strokeStyle = "#c9dfd0";
    c.globalAlpha *= 0.6;
    c.lineWidth = 0.012 * L;
    c.beginPath();
    c.moveTo(-0.34 * L, -0.045 * L);
    c.bezierCurveTo(-0.24 * L, -0.18 * L, 0.1 * L, -0.215 * L, 0.24 * L, -0.045 * L);
    c.stroke();
    c.globalAlpha /= 0.6;
    c.strokeStyle = "#3f5f5c";
    c.lineWidth = 0.009 * L;
    c.beginPath();
    c.moveTo(0.475 * L, 0.0);
    c.quadraticCurveTo(0.43 * L, 0.02 * L, 0.39 * L, 0.0);
    c.stroke();
  }
  c.fillStyle = "#16233f";
  c.beginPath();
  c.arc(0.405 * L, -0.045 * L, (small ? 0.032 : 0.015) * L, 0, TAU);
  c.fill();
  // near side
  flipper(-0.31, 0.05, 0.75 - beat * 0.22, 0.19, 0.09, skin);
  flipper(0.17, 0.03, 0.3 + beat * 0.6, 0.4, 0.12, skin);
}
// The whole family. u is how far they have gone, from 0 to 1, and place turns that into x
function family(c, place, y, t, s, u) {
  const L = 118 * s,
    // she waits in the middle, for the last one
    way = (u) => u + 0.1 * Math.sin(TAU * u),
    x = place(way(u));
  for (let i = 8; i >= 0; i--) {
    const stray = i === 8 ? 74 * Math.max(0, Math.sin(clamp((u - 0.28) / 0.42, 0, 1) * Math.PI)) : 0,
      gap = (78 + i * 19 + stray) * s,
      hurry = i === 8 && u > 0.5 && u < 0.72 ? 2 : 1;
    c.save();
    c.translate(x - gap, y + (14 + Math.sin(t * 1.3 - i * 0.9) * 9 + (i % 2) * 9) * s);
    c.rotate(Math.cos(t * 1.3 - i * 0.9) * -0.1);
    turtle(c, 19 * s, t * hurry + i, true);
    c.restore();
  }
  c.save();
  c.translate(x, y + Math.sin(t * 0.85) * 5 * s);
  c.rotate(Math.cos(t * 0.85) * -0.05);
  turtle(c, L, t);
  c.restore();
}

/* ----- a picture kept ready, for what is drawn many times or in one piece ----- */
const kept = new Map();
function sprite(key, w, h, draw) {
  const k = `${key} ${DPR}`;
  let cv = kept.get(k);
  if (!cv) {
    cv = document.createElement("canvas");
    cv.width = Math.ceil(w * DPR);
    cv.height = Math.ceil(h * DPR);
    const c = cv.getContext("2d");
    c.scale(DPR, DPR);
    draw(c);
    kept.set(k, cv);
  }
  return cv;
}

/* ----- jellyfish ----- */
const GLOWS = [
  ["122,232,255", "#d8fbff"],
  ["168,160,255", "#ebe6ff"],
  ["255,170,224", "#ffe6f5"],
];
const jelly = (i) =>
  sprite("jelly" + i, 64, 64, (c) => {
    const [rgb, pale] = GLOWS[i],
      g = c.createRadialGradient(32, 26, 1, 32, 26, 31);
    g.addColorStop(0, `rgba(${rgb},.6)`);
    g.addColorStop(0.4, `rgba(${rgb},.2)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    c.strokeStyle = `rgba(${rgb},.75)`;
    c.lineCap = "round";
    c.lineWidth = 1.3;
    for (let k = -2; k <= 2; k++) {
      c.beginPath();
      c.moveTo(32 + k * 4, 29);
      c.bezierCurveTo(32 + k * 5 + 3, 38, 32 + k * 4 - 4, 44, 32 + k * 4.6 + 1, 53 - Math.abs(k) * 4);
      c.stroke();
    }
    c.fillStyle = `rgba(${rgb},.62)`;
    c.beginPath();
    c.moveTo(20, 29);
    c.bezierCurveTo(20, 11, 44, 11, 44, 29);
    c.quadraticCurveTo(38, 26.500, 32, 29);
    c.quadraticCurveTo(26, 26.500, 20, 29);
    c.fill();
    c.fillStyle = pale;
    c.beginPath();
    c.ellipse(32, 21.500, 6.500, 4, 0, 0, TAU);
    c.fill();
  });
const roll = rng(4471),
  SWARM = Array.from({ length: 420 }, () => ({
    x: roll(),
    y: roll(),
    z: 0.24 + 0.76 * roll() ** 2.4,
    p: roll() * TAU,
    k: roll() < 0.6 ? 0 : roll() < 0.75 ? 1 : 2,
  })).sort((a, b) => a.z - b.z);
// where(j) gives a place for each one, or nothing if it is out of the picture
function swarm(c, t, size, where) {
  const a = c.globalAlpha;
  for (const j of SWARM) {
    const at = where(j);
    if (!at) continue;
    const beat = Math.sin(t * 1.9 + j.p),
      s = size * (0.3 + j.z * 0.9);
    // light runs through them in waves
    c.globalAlpha = a * (0.46 + 0.3 * j.z) * (1 + 0.55 * Math.sin(t * 0.9 - at[0] * 0.012 + at[1] * 0.006 + j.p * 0.12));
    c.drawImage(jelly(j.k), at[0] - (s * (1 + beat * 0.09)) / 2, at[1] - s / 2 - beat * s * 0.05, s * (1 + beat * 0.09), s * (1 - beat * 0.1));
  }
  c.globalAlpha = a;
}

/* ----- the ship ----- */
// In one piece, so that it can be seen through evenly. Facing right, its waterline at 100,176.
const SHIP = [200, 190];
const ghost = () =>
  sprite("ship", ...SHIP, (c) => {
    c.lineCap = c.lineJoin = "round";
    const wood = "#7da3b4",
      sail = (x, y, w, h, rip) => {
        c.fillStyle = "#dcefee";
        c.beginPath();
        c.moveTo(x - w / 2, y);
        c.lineTo(x + w / 2, y);
        c.quadraticCurveTo(x + w / 2 + 7, y + h * 0.5, x + w / 2 + 1, y + h);
        // a torn edge
        for (let i = 1; i < 6; i++)
          c.lineTo(x + w / 2 - (w * i) / 6, y + h - (((i * 7 + rip * 5) % 4) + 1) * (i === rip ? 6 : 1.7));
        c.lineTo(x - w / 2 + 1, y + h);
        c.quadraticCurveTo(x - w / 2 + 7, y + h * 0.5, x - w / 2, y);
        c.fill();
        c.strokeStyle = "#a9c9ce";
        c.lineWidth = 1;
        for (const k of [0.3, 0.62]) {
          c.beginPath();
          c.moveTo(x - w / 2 + w * k + 2, y + 2);
          c.quadraticCurveTo(x - w / 2 + w * k + 7, y + h * 0.5, x - w / 2 + w * k + 2, y + h * 0.8);
          c.stroke();
        }
      };
    // masts and rigging
    c.strokeStyle = wood;
    for (const [x, top] of [
      [56, 44],
      [98, 14],
      [136, 34],
    ]) {
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x, 152);
      c.lineTo(x, top);
      c.stroke();
      c.lineWidth = 0.8;
      c.beginPath();
      c.moveTo(x, top + 6);
      c.lineTo(x - 24, 150);
      c.moveTo(x, top + 6);
      c.lineTo(x + 24, 150);
      c.stroke();
    }
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(160, 148);
    c.lineTo(194, 130);
    c.stroke();
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(192, 131);
    c.lineTo(136, 40);
    c.lineTo(98, 20);
    c.lineTo(56, 50);
    c.lineTo(26, 132);
    c.stroke();
    // the sails that are left
    sail(98, 24, 32, 26, 2);
    sail(98, 56, 44, 36, 4);
    sail(98, 98, 50, 36, 3);
    sail(56, 56, 28, 28, 3);
    sail(56, 90, 36, 38, 2);
    sail(136, 46, 28, 28, 4);
    sail(136, 80, 38, 40, 1);
    c.fillStyle = "#cfe6e6";
    c.beginPath();
    c.moveTo(186, 132);
    c.quadraticCurveTo(162, 104, 147, 74);
    c.quadraticCurveTo(154, 112, 160, 140);
    c.fill();
    // a flag nobody knows
    c.fillStyle = "#a9c9ce";
    c.beginPath();
    c.moveTo(98, 13);
    c.quadraticCurveTo(88, 9, 78, 15);
    c.lineTo(84, 17);
    c.lineTo(77, 21);
    c.quadraticCurveTo(89, 17, 98, 21);
    c.fill();
    // hull, high at the back
    c.fillStyle = wood;
    c.beginPath();
    c.moveTo(22, 128);
    c.lineTo(48, 131);
    c.lineTo(52, 147);
    c.quadraticCurveTo(100, 156, 148, 146);
    c.lineTo(174, 141);
    c.quadraticCurveTo(166, 168, 146, 178);
    c.lineTo(40, 178);
    c.quadraticCurveTo(27, 160, 22, 128);
    c.fill();
    c.strokeStyle = "#c4dfe0";
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(27, 146);
    c.quadraticCurveTo(100, 166, 170, 151);
    c.stroke();
    c.fillStyle = "#4b6b83";
    for (let i = 0; i < 7; i++) c.fillRect(56 + i * 14, 161 + Math.sin((i / 6) * Math.PI) * 1.6, 5, 5);
    c.fillRect(30, 135, 5, 6);
    c.fillRect(39, 136, 5, 6);
  });
// y is the horizon
function ship(c, x, y, s, dir, t, a) {
  c.save();
  c.translate(x, y + Math.sin(t * 0.5) * 1.5 * s);
  c.scale(dir * s, s);
  c.rotate(Math.sin(t * 0.42) * 0.012);
  // a little light of its own, and mist at its foot
  const was = c.globalAlpha,
    g = c.createRadialGradient(0, -70, 10, 0, -70, 120);
  g.addColorStop(0, "rgba(196,240,232,.28)");
  g.addColorStop(1, "rgba(196,240,232,0)");
  c.globalAlpha = was * a;
  c.fillStyle = g;
  c.fillRect(-120, -190, 240, 192);
  c.globalAlpha = was * a * (0.6 + 0.07 * Math.sin(t * 0.9) + 0.03 * Math.sin(t * 2.3));
  c.drawImage(ghost(), -100, -176, ...SHIP);
  // one green light, at the back
  c.globalAlpha = was * a;
  const l = c.createRadialGradient(-80, -58, 1, -80, -58, 26);
  l.addColorStop(0, `rgba(150,255,190,${0.75 + 0.15 * Math.sin(t * 3.1)})`);
  l.addColorStop(1, "rgba(150,255,190,0)");
  c.fillStyle = l;
  c.fillRect(-108, -86, 56, 56);
  c.fillStyle = "#eafff0";
  c.beginPath();
  c.arc(-80, -58, 2.6, 0, TAU);
  c.fill();
  c.save();
  c.scale(1, 0.13);
  const m = c.createRadialGradient(0, 0, 10, 0, 0, 130);
  m.addColorStop(0, "rgba(222,238,240,.5)");
  m.addColorStop(1, "rgba(222,238,240,0)");
  c.fillStyle = m;
  c.fillRect(-130, -130, 260, 260);
  c.restore();
  c.restore();
}

/* ---------- In the scene ---------- */
// How far along, and how faint. With reduced motion the big ones appear, stay still and go again.
const EASE = 0.12;
const still = (p) => {
  const u = along(p);
  return calm ? [0.5, clamp(Math.min(u, 1 - u) / EASE, 0, 1)] : [u, 1];
};
// what would get in the way of a fight stands back
const quiet = () => (G.mode === "reel" ? 0.4 : 1);
// Far off, in front of the land
function passFar(c, sy, t) {
  const p = G.pass;
  if (!p || p.id !== "ship") return;
  const [u, a] = still(p),
    // all of it has to fit under the sky, even with the phone on its side
    s = Math.min(0.86 * US, (SURF - 14) / 168),
    x = lerp(-105 * s, W + 105 * s, p.dir > 0 ? u : 1 - u) + p.ox;
  c.save();
  c.beginPath();
  c.rect(0, -10, W, sy + 13);
  c.clip();
  // it comes out of nothing, and goes back
  ship(c, x, sy + 3, s, p.dir, t, a * clamp(Math.min(u, 1 - u) / 0.2, 0, 1));
  c.restore();
}
// Under the water, behind the sea bed's edge and the fish
function passUnder(c, sy, t) {
  const p = G.pass;
  if (!p || p.d == null) return;
  const [u, a] = still(p),
    y = sy + p.d * PPM,
    flip = (draw) => {
      // painted facing right, and turned round if it is going the other way
      c.save();
      if (p.dir < 0) {
        c.translate(W, 0);
        c.scale(-1, 1);
      }
      c.globalAlpha = a * quiet();
      draw(p.ox * p.dir);
      c.restore();
    };
  if (p.id === "whale") {
    const L = clamp(W * 1.3, 440, Math.min(700, H * 1.4));
    if (y < -L * 0.3 || y > H + L * 0.3) return;
    flip((ox) => {
      const x = lerp(-L * 0.6, W + L * 0.6, u) + ox,
        g = c.createRadialGradient(0, 0, 10, 0, 0, L * 0.55);
      c.translate(x, y + Math.sin(t * 0.4) * 6);
      c.rotate(Math.sin(u * 5 + 1) * 0.035);
      g.addColorStop(0, "rgba(140,186,220,.26)");
      g.addColorStop(1, "rgba(140,186,220,0)");
      c.save();
      c.scale(1, 0.42);
      c.fillStyle = g;
      c.fillRect(-L * 0.55, -L * 0.55, L * 1.1, L * 1.1);
      c.restore();
      whale(c, L, calm ? 0.6 : t);
    });
  } else if (p.id === "turtle") {
    if (y < -90 || y > H + 90) return;
    const s = US;
    flip((ox) => family(c, (v) => lerp(-70 * s, W + 330 * s, v) + ox, y, t, s, u));
  } else {
    const tall = 25 * PPM;
    if (y < -tall / 2 || y > H + tall / 2) return;
    const g = c.createRadialGradient(W / 2, y, 20, W / 2, y, Math.max(W, 420) * 0.8);
    g.addColorStop(0, "rgba(120,200,255,.2)");
    g.addColorStop(1, "rgba(120,200,255,0)");
    flip((ox) => {
      c.save();
      c.globalAlpha *= Math.sin(clamp(u, 0, 1) * Math.PI);
      c.fillStyle = g;
      c.fillRect(0, Math.max(0, sy), W, H);
      c.restore();
      swarm(c, t, 48 * US, (j) => {
        // the near ones go by faster
        const x = (j.x * 2.2 - 2.28 + u * (3.1 + j.z * 0.55)) * W + ox * (0.5 + j.z * 0.5),
          v = y + (j.y - 0.5) * tall + Math.sin(t * 0.6 + j.p) * 9;
        return x > -30 && x < W + 30 && v > sy + 16 && v < H + 30 ? [x, v] : null;
      });
    });
  }
}
// At the surface, behind the boat
function passSurface(c, sy, t) {
  const p = G.pass;
  if (!p || sy < -60) return;
  if (p.id === "dolphins") {
    const out = clamp((PASS.dolphins.time - p.t) / 1.5, 0, 1);
    for (const o of p.pod) {
      if (o.x < -90 || o.x > W + 90) continue;
      c.save();
      c.globalAlpha = out;
      leaping(c, o.x, sy, facing(o), o.q, o.s * US);
      c.restore();
    }
  } else if (p.id === "geese") {
    for (const b of p.birds) {
      const wait = b.down - p.t,
        gone = p.t - b.up;
      let x = b.x + p.ox,
        y = sy + 1 + Math.sin(t * 1.2 + b.p) * 1.3,
        air = 0,
        dir = b.dir,
        tilt = 0;
      if (wait > 0) {
        // gliding down, and braking at the end
        dir = p.dir;
        x -= dir * (wait * 62 + wait * wait * 5);
        y -= wait ** 1.5 * 17;
        air = clamp(wait * 1.6, 0, 1);
        tilt = -0.32 * clamp(1.2 - wait, 0, 1);
      } else if (gone > 0) {
        x += dir * (gone * 58 + gone * gone * 26);
        y -= gone ** 1.7 * 21;
        air = clamp(gone * 3, 0, 1);
        tilt = -0.3 * clamp(1.4 - gone * 0.5, 0, 1);
      } else if (dir !== p.dir) {
        // it lands facing the way it flew, and turns round
        const k = clamp((-wait - 1.4) / 1.6, 0, 1);
        dir = p.dir * (Math.cos(k * Math.PI) || 0.05);
        if (Math.abs(dir) < 0.25) dir = 0.25 * Math.sign(dir);
      }
      if (x < -40 || x > W + 40 || y < -30) continue;
      const doze = air ? 0 : clamp((-wait - 4 - b.p * 0.6) / 1.5, 0, 1) * clamp((b.up - p.t - 1.5) / 1.2, 0, 1);
      c.save();
      c.translate(x, y);
      c.scale(dir * b.s * US, b.s * US);
      c.rotate(tilt);
      goose(c, t + b.p, air, doze * doze * (3 - 2 * doze), wait > 1.2 && wait < 2.6 ? 0.5 : t * (gone > 0 ? 13 : 9) + b.p);
      c.restore();
    }
  } else if (p.id === "fisher") {
    const x = fisherX(p),
      row = !calm && rowingOff(p),
      since = p.answered == null ? -1 : p.t - p.answered - 5.2;
    c.save();
    c.globalAlpha = still(p)[1];
    c.translate(x, sy - 1 + Math.sin(t * 1.05 + 1) * 1.3);
    c.scale(0.58 * US, 0.58 * US);
    c.rotate(Math.sin(t * 0.7) * 0.02);
    dory(c, t, p.dark || 0, row ? t * 3.4 : null, calm ? 0 : clamp(Math.min(since, 3 - since) * 3, 0, 1));
    c.restore();
  }
}

/* ---------- In the Night Journal ---------- */
function canvasFor(cv) {
  const r = Math.min(devicePixelRatio || 1, 3),
    w = cv.clientWidth || 340,
    h = cv.clientHeight || 190,
    c = cv.getContext("2d");
  cv.width = Math.round(w * r);
  cv.height = Math.round(h * r);
  c.setTransform(r, 0, 0, r, 0, 0);
  return [c, w, h];
}
// A small painting of the night it was first seen, in the colours of that water. y is the horizon.
function backdrop(c, w, h, y, loc) {
  const q = WATERS[loc],
    r = rng(loc * 31 + 7);
  if (y > 0) {
    const g = c.createLinearGradient(0, 0, 0, y);
    q.sky.forEach((k, i) => g.addColorStop([0, 0.62, 1][i], k));
    c.fillStyle = g;
    c.fillRect(0, 0, w, y);
    c.fillStyle = "#fff7db";
    for (let i = 0; i < 34; i++) {
      c.globalAlpha = 0.35 + r() * 0.55;
      c.fillRect(r() * w, r() * y * 0.8, 1.3, 1.3);
    }
    c.globalAlpha = 1;
    if (y > h * 0.35) {
      c.fillStyle = "#f8ebc0";
      c.beginPath();
      c.arc(w * 0.84, y * 0.3, h * 0.07, 0, TAU);
      c.fill();
    }
    c.fillStyle = q.hill[1];
    c.beginPath();
    c.moveTo(0, y);
    for (let x = 0; x <= w + 8; x += 8) c.lineTo(x, y - 7 - Math.sin(x * 0.021 + loc) * 4 - Math.sin(x * 0.05) * 2);
    c.lineTo(w + 8, y);
    c.fill();
  }
  const g = c.createLinearGradient(0, y, 0, h * 1.25);
  q.water.forEach((k, i) => g.addColorStop([0, 0.45, 1][i], k));
  c.fillStyle = g;
  c.fillRect(0, y, w, h - y);
}
// the light on the water, painted last
function ripples(c, w, h, y) {
  c.strokeStyle = "#e8efff";
  c.globalAlpha = 0.5;
  c.lineWidth = 1.2;
  c.beginPath();
  for (let x = 0; x <= w + 6; x += 6) c.lineTo(x, y + Math.sin(x * 0.07) * 1.1);
  c.stroke();
  c.fillStyle = "#f9efcb";
  c.globalAlpha = 0.28;
  for (let i = 0; i < 16; i++)
    c.fillRect((i * 61.7) % w, y + 5 + ((i * 0.38) % 1) * Math.min(h - y - 6, 40), 6 + (i % 4) * 4, 1.2);
  c.globalAlpha = 1;
}
const put = (c, x, y, s, draw, dir = 1) => {
  c.save();
  c.translate(x, y);
  c.scale(dir * s, s);
  draw();
  c.restore();
};
// one: just the creature, for the outline on a page still empty
const SCENES = {
  whale(c, w, h, one) {
    if (!one) boat(c, h * 0.27, 0.6, S.wear, h / 520, w * 0.6);
    put(c, w * 0.5, h * (one ? 0.46 : 0.62), 1, () => whale(c, Math.min(w * 0.94, h * 2.3), 0.9));
  },
  dolphins(c, w, h, one) {
    const y = h * (one ? 0.7 : 0.66),
      s = h / 190;
    if (!one) boat(c, y, 0.6, S.wear, s * 0.72, w * 0.27);
    const jump = (x, q, k) => leaping(c, w * x, y, 1, q, k * s, one ? 1 : 0.5);
    jump(0.9, 1.6, 1);
    jump(0.73, 0.48, 1.25);
    jump(0.52, one ? 0.6 : 0.78, one ? 1.1 : 0.76);
    if (one) jump(0.26, 0.4, 0.8);
  },
  geese(c, w, h, one) {
    const y = h * 0.74,
      s = h / 130;
    for (const [x, up, k, nap] of [
      [0.2, 0.5, 0.8, 0],
      [0.42, 0.36, 0.95, 0],
    ])
      put(c, w * x, y - h * up, k * s, () => goose(c, 0, 1, 0, up * 3));
    for (const [x, k, nap, dir] of one
      ? [[0.5, 1.1, 0, 1], [0.72, 1.1, 1, 1], [0.27, 1, 0, -1]]
      : [
          [0.1, 0.8, 1, 1],
          [0.24, 0.9, 0, -1],
          [0.39, 0.86, 1, 1],
          [0.56, 1.15, 0, 1],
          [0.71, 1.05, 1, -1],
          [0.88, 1.2, 1, 1],
        ])
      put(c, w * x, y + k * 3, k * s, () => goose(c, x * 9, 0, nap), dir);
  },
  ship(c, w, h, one) {
    const s = h / (one ? 200 : 225);
    if (one) c.drawImage(ghost(), w / 2 - 100 * s, h - 190 * s, SHIP[0] * s, SHIP[1] * s);
    else ship(c, w * 0.5, h * 0.84, s, 1, 1.4, 1.2);
  },
  jellies(c, w, h, one) {
    if (one) {
      for (const [x, y, s] of [[0.5, 0.5, 1.5], [0.28, 0.6, 1], [0.7, 0.4, 0.95], [0.82, 0.72, 0.7], [0.14, 0.34, 0.7]])
        c.drawImage(jelly(0), w * x - (h * s) / 3, h * y - (h * s) / 3, (h * s) / 1.5, (h * s) / 1.5);
      return;
    }
    swarm(c, 2, h * 0.24, (j) => {
      // fewer than there were, or they would hide each other
      return j.p < 2.1 ? [j.x * w, h * (0.36 + j.y * 0.7)] : null;
    });
    boat(c, h * 0.27, 0.6, S.wear, h / 480, w * 0.42);
  },
  turtle(c, w, h, one) {
    const s = Math.min(w / 340, h / 130) * (one ? 0.95 : 1.05);
    family(c, () => w * 0.72, h * (one ? 0.42 : 0.5), 1.1, s, 0.36);
  },
  fisher(c, w, h, one) {
    const y = h * (one ? 0.86 : 0.74),
      s = h / 150;
    if (!one) boat(c, y, 0.6, S.wear, s * 0.8, w * 0.27);
    put(c, w * (one ? 0.5 : 0.76), y, s * (one ? 1.2 : 0.62), () => dory(c, 0, one ? 1 : 0, null, 1));
  },
};
const HORIZON = { whale: 0.27, dolphins: 0.66, geese: 0.72, ship: 0.84, jellies: 0.27, turtle: 0, fisher: 0.74 };
function paintPage(cv, id, loc) {
  const [c, w, h] = canvasFor(cv),
    y = h * HORIZON[id];
  backdrop(c, w, h, y, loc);
  if (id === "turtle") {
    // moonlight from above
    for (let i = 0; i < 4; i++) {
      const x = w * (0.24 + i * 0.19),
        g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "rgba(214,226,255,.2)");
      g.addColorStop(1, "rgba(214,226,255,0)");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + 22, 0);
      c.lineTo(x - 30, h);
      c.lineTo(x - 76, h);
      c.fill();
    }
  }
  SCENES[id](c, w, h);
  c.globalAlpha = 1;
  if (y) ripples(c, w, h, y);
}
// Only an outline, for one not met yet
function paintBlank(cv, id) {
  const [c, w, h] = canvasFor(cv);
  SCENES[id](c, w, h, true);
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-in";
  c.fillStyle = "#a9bccb";
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = "source-over";
}

export { passFar, passUnder, passSurface, paintPage, paintBlank };

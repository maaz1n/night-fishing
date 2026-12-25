import { PPM, WATERS, BY, FISH } from "./data.js";
import { S, G } from "./state.js";
import { clamp, lerp, TAU, mix, calm } from "./util.js";
import { drawFish, paintInto } from "./fish.js";
import { asCatch, drawRelic } from "./relics.js";
import { W, H, US, SURF, reach, span, offset, adrift, floorAt } from "./scene.js";
import { stems, POOL, beam, paradeX, houseX, RIBBON, WINDOWS, HANG, CROSS, WATCH_TIME } from "./voyage.js";

/* ---------- Painting the ferry route ---------- */
const PINK = "#f6b3d2";

/* ----- the shore, painted once onto the sky ----- */
function horizon(c, w, any, r, base, ridge) {
  if (S.loc === 5) {
    ridge(w.hill[0], 38, 14, 0.012);
    ridge(w.hill[1], 15, 8, 0.02);
    // blossom trees on both arms of the bay
    for (let i = 0; i < 13; i++) {
      const x = i < 7 ? W * (0.01 + i * 0.045) : W * (0.68 + (i - 7) * 0.058),
        h = 24 + r() * 20;
      c.fillStyle = w.hill[1];
      c.fillRect(x - 1.5, base - 14 - h, 3, h);
      for (let k = 0; k < 4; k++) {
        c.fillStyle = mix("#8a5a94", "#e79fbf", r() * 0.8);
        c.beginPath();
        c.arc(x + (k - 1.5) * 6, base - 16 - h - (k % 2) * 6, 7 + r() * 5, 0, TAU);
        c.fill();
      }
    }
    // the old pier, and its one lamp
    c.strokeStyle = "#2a2150";
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(W * 0.3, base - 12);
    c.lineTo(W * 0.43, base - 12);
    for (let i = 0; i < 4; i++) {
      c.moveTo(W * (0.31 + i * 0.037), base - 12);
      c.lineTo(W * (0.31 + i * 0.037), base);
    }
    c.moveTo(W * 0.425, base - 12);
    c.lineTo(W * 0.425, base - 30);
    c.stroke();
    c.fillStyle = "#ffd98a";
    c.beginPath();
    c.arc(W * 0.425, base - 32, 3, 0, TAU);
    c.fill();
  } else if (S.loc === 6) {
    // the town they moved up the hill
    ridge(w.hill[0], 62, 16, 0.009);
    for (let i = 0; i < 33; i++) {
      const x = any(),
        y = base - 34 - r() * 34;
      c.fillStyle = "#39426a";
      c.fillRect(x, y, 9, 9);
      c.beginPath();
      c.moveTo(x - 2, y);
      c.lineTo(x + 4.5, y - 6);
      c.lineTo(x + 11, y);
      c.fill();
      if (r() > 0.35) {
        c.fillStyle = "#ffd08a";
        c.fillRect(x + 3, y + 3, 2.6, 3);
      }
    }
    // and what still stands out of the water
    c.fillStyle = w.hill[1];
    const roof = (x, wd, h) => {
      c.beginPath();
      c.moveTo(x - wd, base);
      c.lineTo(x, base - h);
      c.lineTo(x + wd, base);
      c.fill();
    };
    roof(W * -0.16, 42, 30);
    roof(W * 0.1, 46, 34);
    roof(W * 0.86, 38, 26);
    roof(W * 0.98, 40, 38);
    [
      [0.135, 44],
      [0.05, 36],
      [0.89, 36],
      [0.63, 15],
    ].forEach(([x, h]) => {
      c.fillRect(W * x, base - h, 11, h);
      c.fillRect(W * x - 2, base - h - 3, 15, 4);
    });
    // clock tower, stopped at ten past eleven
    const tx = W * 0.31;
    c.fillRect(tx - 13, base - 88, 26, 88);
    c.fillRect(tx - 16, base - 92, 32, 5);
    c.beginPath();
    c.moveTo(tx - 15, base - 92);
    c.lineTo(tx, base - 124);
    c.lineTo(tx + 15, base - 92);
    c.fill();
    c.fillStyle = "#f3dfae";
    c.beginPath();
    c.arc(tx, base - 72, 8.5, 0, TAU);
    c.fill();
    c.strokeStyle = "#262e52";
    c.lineWidth = 1.5;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(tx - 2, base - 76.2);
    c.lineTo(tx, base - 72);
    c.lineTo(tx + 5.6, base - 75);
    c.stroke();
  } else {
    const peak = (x, h, wd, col) => {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(x - wd, base);
      c.lineTo(x - wd * 0.3, base - h * 0.72);
      c.lineTo(x, base - h);
      c.lineTo(x + wd * 0.36, base - h * 0.6);
      c.lineTo(x + wd, base);
      c.fill();
      c.fillStyle = "#cfe2ee";
      c.beginPath();
      c.moveTo(x, base - h);
      c.lineTo(x + wd * 0.25, base - h * 0.72);
      c.lineTo(x + wd * 0.08, base - h * 0.76);
      c.lineTo(x - wd * 0.04, base - h * 0.64);
      c.lineTo(x - wd * 0.14, base - h * 0.78);
      c.lineTo(x - wd * 0.26, base - h * 0.74);
      c.fill();
    };
    peak(W * 1.24, 58, 90, mix(w.hill[0], w.hill[1], 0.4));
    peak(W * -0.2, 110, 120, w.hill[0]);
    peak(W * 0.02, 96, 120, w.hill[0]);
    peak(W * 0.98, 118, 130, w.hill[0]);
    peak(W * 0.76, 66, 90, mix(w.hill[0], w.hill[1], 0.4));
    peak(W * 0.22, 60, 84, mix(w.hill[0], w.hill[1], 0.5));
    ridge(w.hill[1], 9, 4, 0.03);
  }
}

/* ----- under the water, behind the fish ----- */
function wayBack(c, sy, t) {
  if (S.loc === 5) flowers(c, sy, t);
  else if (S.loc === 6) ruins(c, sy, t);
  else ribbon(c, sy, t);
}
function flowers(c, sy, t) {
  const b = G.bloom,
    d0 = Math.max(1.6, -sy / PPM - 2);
  for (const { x: sx, s } of stems()) {
    const x0 = sx + s * 20,
      d1 = Math.min(floorAt(x0) + 0.4, (H - sy) / PPM + 2);
    if (d1 < d0) continue;
    const at = (d) => x0 + Math.sin(d * 0.3 + t * 0.35 + s) * 7;
    c.strokeStyle = "#3f7a72";
    c.lineWidth = 3.4;
    c.lineCap = "round";
    c.beginPath();
    for (let d = d0; d <= d1; d += 0.7)
      d === d0 ? c.moveTo(at(d), sy + d * PPM) : c.lineTo(at(d), sy + d * PPM);
    c.stroke();
    for (let k = Math.ceil((d0 - 2.4) / 2.1); 2.4 + k * 2.1 < d1; k++) {
      if (k < 0) continue;
      const d = 2.4 + k * 2.1,
        x = at(d),
        y = sy + d * PPM,
        m = k % 2 ? 1 : -1,
        a = 0.5 + Math.sin(t * 0.6 + k) * 0.08;
      if (k % 3) {
        c.fillStyle = k % 2 ? "#3f7a72" : "#54907c";
        c.save();
        c.translate(x, y);
        c.rotate(m * a);
        c.beginPath();
        c.ellipse(m * 14, 0, 14, 4.6, 0, 0, TAU);
        c.fill();
        c.restore();
      } else {
        // buds, shut for now
        c.strokeStyle = "#3f7a72";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + m * 12, y - 6, x + m * 15, y + 6);
        c.stroke();
        c.fillStyle = "#a8709f";
        c.beginPath();
        c.ellipse(x + m * 15, y + 12, 4.5, 8, 0, 0, TAU);
        c.fill();
      }
    }
  }
  if (!b || b.a < 0.01) return;
  const { x, px, a } = b,
    y = sy + b.d * PPM,
    py = y + 62;
  // a pool of light, hanging from the flower
  const g = c.createRadialGradient(px, py, 8, px, py, POOL);
  g.addColorStop(0, "rgba(255,214,232,.42)");
  g.addColorStop(0.55, "rgba(255,196,224,.16)");
  g.addColorStop(1, "rgba(255,196,224,0)");
  c.globalAlpha = a;
  c.fillStyle = g;
  c.save();
  c.translate(px, py);
  c.scale(1.12, 0.72);
  c.translate(-px, -py);
  c.fillRect(px - 120, py - 120, 240, 240);
  c.restore();
  c.globalAlpha = a * (0.4 + 0.15 * Math.sin(t * 2));
  c.strokeStyle = "#ffe1ee";
  c.lineWidth = 1.6;
  c.setLineDash([3, 9]);
  c.lineCap = "round";
  c.beginPath();
  c.ellipse(px, py, POOL, 54, 0, 0, TAU);
  c.stroke();
  c.setLineDash([]);
  c.globalAlpha = 1;
  moonflower(c, x, y, 30 * (0.35 + 0.65 * a), a, t);
}
function moonflower(c, x, y, r, a, t) {
  c.save();
  c.translate(x, y);
  c.rotate(Math.sin(t * 0.5) * 0.06);
  for (const [n, k, col] of [
    [8, 1, "#d98cb8"],
    [8, 0.8, PINK],
    [6, 0.52, "#ffe3ee"],
  ])
    for (let i = 0; i < n; i++) {
      const u = (i * TAU) / n + k * 2;
      c.save();
      c.rotate(u);
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(r * 0.52 * k * a, 0, r * 0.52 * k, r * 0.2 * (0.4 + 0.6 * a), 0, 0, TAU);
      c.fill();
      c.restore();
    }
  c.fillStyle = "#fff3b8";
  c.beginPath();
  c.arc(0, 0, r * 0.17, 0, TAU);
  c.fill();
  c.restore();
}
const wall = (i, s) => W * (0.15 + 0.045 * Math.sin(i * 2.7 + s * 2.1)) + 6;
function ruins(c, sy, t) {
  const lit = G.win;
  // towers further off
  c.fillStyle = "#1b3f58";
  c.globalAlpha = 0.5;
  for (const [x, wd, d] of [
    [0.33, 34, 25],
    [0.68, 46, 17],
    [0.52, 26, 38],
  ]) {
    // they are far off, so they go by slowly
    const X = adrift(W * x + offset() * 0.65),
      y = sy + d * PPM - G.cam * 0.06,
      b = Math.min(H + 20, sy + floorAt(X + wd) * PPM);
    if (y > H || b < y) continue;
    c.fillRect(X - wd / 2, Math.max(-20, y), wd, b - Math.max(-20, y));
    if (y > -60) {
      c.beginPath();
      c.moveTo(X - wd / 2 - 4, y);
      c.lineTo(X, y - wd * 0.9);
      c.lineTo(X + wd / 2 + 4, y);
      c.fill();
    }
  }
  c.globalAlpha = 1;
  WINDOWS.forEach((d, i) => {
    const y = sy + d * PPM,
      h = 6 * PPM;
    if (y > H + h || y < -h) return;
    // Each house is drawn in two halves, either side of its middle. From the start, one fills each
    // edge of the screen.
    const first = Math.floor(offset() / W);
    for (let k = 0; k < 6; k++) {
      const n = first + (k >> 1),
        s = k % 2,
        mid = houseX(n),
        wd = wall(i, s);
      const on = lit && lit.s === s && lit.n === n && lit.d === d ? lit.a : 0;
      // its light can reach the screen from a house that is off it
      if (!on && (mid < -W * 0.25 || mid > W * 1.25)) continue;
      if (floorAt(mid + W * 0.2) < d - 3) continue;
      const X = (x) => mid + (s ? -x : x),
        R = (x, yy, w, hh) => c.fillRect(s ? mid - x - w : mid + x, yy, w, hh);
      c.fillStyle = "#1a3a52";
      R(-4, y - h / 2, wd + 4, h + 1);
      c.fillStyle = "#24506a";
      R(wd - 3, y - h / 2, 3, h);
      // ledge
      c.fillStyle = "#2f5f78";
      R(-4, y - h / 2, wd + 10, 7);
      // stones
      c.fillStyle = "#204760";
      for (let k = 0; k < 5; k++)
        R(((k * 37 + i * 13) % Math.max(20, wd - 16)) + 1, y - h / 2 + 24 + k * 30, 13, 6);
      const wx = wd * 0.52,
        ww = 26 * US,
        wh = 40;
      // the window, arched
      c.fillStyle = mix("#0c2236", "#ffdf9a", on);
      const path = (e) => {
        c.beginPath();
        c.moveTo(X(wx - ww / 2 - e), y + wh / 2 + e);
        c.lineTo(X(wx - ww / 2 - e), y - wh / 4);
        c.quadraticCurveTo(X(wx - ww / 2 - e), y - wh / 2 - e, X(wx), y - wh / 2 - e);
        c.quadraticCurveTo(X(wx + ww / 2 + e), y - wh / 2 - e, X(wx + ww / 2 + e), y - wh / 4);
        c.lineTo(X(wx + ww / 2 + e), y + wh / 2 + e);
        c.closePath();
      };
      path(0);
      c.fill();
      c.strokeStyle = on > 0.2 ? "#8a6a3f" : "#3a6b84";
      c.lineWidth = 2.6;
      path(1);
      c.stroke();
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(X(wx), y - wh / 2);
      c.lineTo(X(wx), y + wh / 2);
      c.moveTo(X(wx - ww / 2), y);
      c.lineTo(X(wx + ww / 2), y);
      c.stroke();
      if (on > 0.02) {
        // light thrown right across the street
        const far = X(lit.r),
          g = c.createLinearGradient(X(wx), 0, far, 0);
        g.addColorStop(0, "rgba(255,222,150,.5)");
        g.addColorStop(0.6, "rgba(255,216,140,.2)");
        g.addColorStop(1, "rgba(255,216,140,0)");
        c.fillStyle = g;
        c.globalAlpha = on * (0.92 + 0.08 * Math.sin(t * 5));
        c.beginPath();
        c.moveTo(X(wx), y - wh / 2);
        c.lineTo(far, y - 40);
        c.lineTo(far, y + 40);
        c.lineTo(X(wx), y + wh / 2);
        c.fill();
        c.strokeStyle = "#ffe9b8";
        c.lineWidth = 1.4;
        c.globalAlpha = on * 0.45;
        c.setLineDash([2, 10]);
        c.beginPath();
        c.moveTo(X(wx), y - wh / 2);
        c.lineTo(far, y - 40);
        c.moveTo(X(wx), y + wh / 2);
        c.lineTo(far, y + 40);
        c.stroke();
        c.setLineDash([]);
        c.globalAlpha = 1;
        if (G.mode !== "wait" || !beam(lit, G.hk)) continue;
        if (lit.lo && !lit.done) arrow(c, G.hk, y + 16, t, -1);
        else if (!lit.lo) arrow(c, G.hk, y + 16, t, 1);
      }
    }
  });
  // The landing bell stays here. The ship carried its own smaller bell.
  const bx = W * 0.72 - offset() + span() * 0.3,
    by = sy + (floorAt(bx) - 7) * PPM;
  if (bx > -80 && bx < W + 80 && by < H + 60 && by > -260) landingBell(c, bx, by, t);
}
function landingBell(c, bx, by, t, alpha = 1) {
  c.save();
  c.globalAlpha = alpha;
  c.strokeStyle = "#2f5f78";
  c.lineWidth = 11;
  c.lineCap = "butt";
  c.beginPath();
  c.moveTo(bx - 44, by + 210);
  c.lineTo(bx - 44, by);
  c.quadraticCurveTo(bx - 44, by - 44, bx, by - 44);
  c.quadraticCurveTo(bx + 44, by - 44, bx + 44, by);
  c.lineTo(bx + 44, by + 210);
  c.stroke();
  c.translate(bx, by - 38);
  c.rotate(Math.sin(t * 0.7) * 0.05);
  c.translate(0, 34);
  c.scale(62, 62);
  c.globalAlpha = 0.85 * alpha;
  drawRelic(c, "r_bell");
  c.restore();
}
function arrow(c, x, y, t, d) {
  c.save();
  c.translate(x + 66, y - 16 + d * Math.sin(t * 4) * 5);
  c.strokeStyle = "#fff3cf";
  c.globalAlpha = 0.8;
  c.lineWidth = 3;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  c.moveTo(-7, -4 * d);
  c.lineTo(0, 4 * d);
  c.lineTo(7, -4 * d);
  c.stroke();
  c.restore();
}
function ribbon(c, sy, t) {
  const r = G.rib;
  if (!r) return;
  const y = sy + r.d * PPM,
    h = RIBBON * PPM;
  if (y > H + h * 2 || y < -h * 2) return;
  const on = G.ride > 0 ? 1 : 0.8,
    off0 = offset(),
    wave = (x, k) =>
      Math.sin((x + off0) * 0.014 + t * 0.5 + k) * 11 +
      Math.sin((x + off0) * 0.031 - t * 0.33 + k) * 5;
  c.save();
  c.lineCap = "butt";
  // strands of colour, each a soft stack of wide strokes
  for (const [col, off, k, s] of [
    ["#46d49a", 0.32, 0, 1],
    ["#46b8c8", -0.12, 0.7, 0.8],
    ["#9a78e0", -0.5, 1.5, 0.62],
    ["#a8f5cc", 0.42, 0.1, 0.3],
  ]) {
    c.strokeStyle = col;
    c.beginPath();
    for (let x = -20; x <= W + 30; x += 15) c.lineTo(x, y + off * h + wave(x, k) * 1.25);
    for (let i = 0; i < 5; i++) {
      c.lineWidth = h * s * (1.25 - i * 0.24);
      c.globalAlpha = 0.085 * on;
      c.stroke();
    }
  }
  c.restore();
  // its edges, for anyone who cannot make out the colour
  c.strokeStyle = "#d9fff0";
  c.lineWidth = 1.5;
  c.lineCap = "round";
  c.setLineDash([14, 12]);
  c.lineDashOffset = off0 - t * 14;
  c.globalAlpha = 0.34 * on;
  for (const m of [-1, 1]) {
    c.beginPath();
    for (let x = -10; x <= W + 20; x += 15) c.lineTo(x, y + m * h + wave(x, m < 0 ? 0 : 0.4));
    c.stroke();
  }
  c.setLineDash([]);
  c.globalAlpha = 1;
}

/* ----- in front of the fish ----- */
function wayFront(c, sy, t) {
  const r = G.relic;
  if (r) {
    const x = r.x,
      y = sy + r.d * PPM;
    if (y > -60 && y < H + 60) {
      const a = Math.min(1, r.l);
      c.save();
      c.translate(x, y + Math.sin(t * 0.9) * 3);
      c.globalAlpha = a;
      c.lineCap = "round";
      for (let i = 0; i < 9; i++) {
        c.strokeStyle = i % 2 ? "#4f7f5e" : "#6a9a68";
        c.lineWidth = 3;
        const u = i * 0.7 + 0.2;
        c.beginPath();
        c.moveTo(Math.cos(u) * 6, Math.sin(u) * 6);
        c.quadraticCurveTo(
          Math.cos(u) * 24,
          Math.sin(u) * 20 + Math.sin(t * 1.2 + i) * 5,
          Math.cos(u + 0.5) * 29,
          Math.sin(u + 0.5) * 25 + Math.sin(t + i) * 6,
        );
        c.stroke();
      }
      const g = c.createRadialGradient(0, 0, 2, 0, 0, 44);
      g.addColorStop(0, "rgba(255,236,170,.6)");
      g.addColorStop(1, "rgba(255,236,170,0)");
      c.fillStyle = g;
      c.fillRect(-46, -46, 92, 92);
      c.save();
      c.scale(27, 27);
      c.rotate(0.3);
      drawRelic(c, r.id);
      c.restore();
      const k = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.1));
      c.strokeStyle = "#fffbe4";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(10, -10 - 9 * k);
      c.lineTo(10, -10 + 9 * k);
      c.moveTo(10 - 9 * k, -10);
      c.lineTo(10 + 9 * k, -10);
      c.stroke();
      c.restore();
    }
  }
  const p = G.parade;
  if (p) {
    // A ferry's worth of windows, evenly spaced.
    for (let i = 0; i < 8; i++) {
      const x = paradeX(p, i),
        y = sy + p.d * PPM + Math.sin(t * 1.4 + i) * 2;
      if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
      pane(c, x, y, 19, t + i * 0.4, 1, 0.9);
    }
  }
}
function pane(c, x, y, L, t, dir, a) {
  c.save();
  c.translate(x, y);
  c.globalAlpha = a;
  if (dir < 0) c.scale(-1, 1);
  drawFish(c, BY.window, L, t, "color");
  c.restore();
}
// A close view of the drawing that goes to Bea and Ansel, wherever the hook is.
function sighting(c) {
  const t = G.watch,
    phase = (start, length) => clamp((t - start) / length, 0, 1),
    fade = phase(0, 0.5) * (1 - phase(WATCH_TIME - 0.65, 0.65)),
    arrive = calm ? 1 : 1 - (1 - phase(0.3, 2.35)) ** 2,
    leave = calm ? 0 : phase(3.35, 2.45) ** 1.4,
    y = H * 0.46,
    size = Math.min(29, W * 0.066),
    time = calm ? 0 : t;
  c.save();
  const wash = c.createLinearGradient(0, 0, 0, H);
  wash.addColorStop(0, "rgba(9,19,47,.56)");
  wash.addColorStop(0.44, WATERS[S.loc].water[1]);
  wash.addColorStop(0.72, WATERS[S.loc].water[2]);
  wash.addColorStop(1, "rgba(9,19,47,.6)");
  c.fillStyle = wash;
  c.globalAlpha = fade;
  c.fillRect(0, 0, W, H);
  if (S.loc === 5) {
    moonflower(c, W * 0.5, y - 65, 36, 1, time);
    for (let i = 0; i < 8; i++) {
      const x = W * (lerp(-0.05, 0.82, arrive) - i * 0.085 + leave * 0.9);
      pane(c, x, y, size, time, 1, fade);
    }
    const back = t >= 3.35,
      x = calm ? W * 0.43 : W * (0.46 * phase(1.7, 1.65) - 0.52 * leave);
    pane(c, x, y + 34, size, time, back ? -1 : 1, fade * phase(1.8, 0.65));
  } else if (S.loc === 6) {
    const bx = W * 0.73;
    c.fillStyle = "#32617a";
    for (let i = 0; i < 8; i++)
      c.fillRect(i * W * 0.08, y - 16 + i * 11, W * 0.08 + 1, 12);
    landingBell(c, bx, y, time, fade);
    for (let i = 0; i < 8; i++) {
      const x = W * (lerp(-0.05, 0.73, arrive) - i * 0.08 + leave * 0.9);
      pane(c, x, y + 36 - Math.max(0, (bx - x) / W) * 135, size, time, 1, fade);
    }
  } else {
    const x = W * 0.8;
    c.strokeStyle = "#b9c2d3";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, y - 14);
    c.stroke();
    lantern(c, x, y, W * 0.29, fade);
    for (let i = 0; i < 8; i++) {
      const a = (i - 3.5) * 0.36,
        px = W * (lerp(-0.05, 0.6, arrive) - i * 0.073 - leave * Math.cos(a) * 0.54),
        py = y + Math.sin(a) * leave * H * 0.36,
        alpha = 1 - phase(3.55 + i * 0.13, 0.95);
      pane(c, px, py, size, time, t > 3.35 ? -1 : 1, fade * alpha);
    }
  }
  c.restore();
}
function hanging(c, sy, t) {
  const g0 = G.hang;
  if (!g0) return;
  g0.a = Math.min(1, g0.a + 0.02);
  const x = G.hx - 112 * US,
    y = sy + g0.d * PPM,
    X = x + Math.sin(t * 0.7) * 3;
  c.strokeStyle = "rgba(240,246,255,.4)";
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(x + 6, Math.max(-10, sy - 8));
  c.lineTo(X, y - 14);
  c.stroke();
  if (y < -170 || y > H + 170) return;
  lantern(c, X, y, HANG * PPM, g0.a);
}
function lantern(c, X, y, radius, alpha) {
  c.save();
  const g = c.createRadialGradient(X, y, 3, X, y, radius);
  g.addColorStop(0, "rgba(255,224,150,.46)");
  g.addColorStop(0.4, "rgba(255,214,140,.15)");
  g.addColorStop(1, "rgba(255,214,140,0)");
  c.globalAlpha = alpha;
  c.fillStyle = g;
  c.fillRect(X - radius, y - radius, radius * 2, radius * 2);
  c.fillStyle = "#4a3a3a";
  c.fillRect(X - 7, y - 14, 14, 4);
  c.fillRect(X - 8, y + 10, 16, 4);
  c.fillStyle = "#ffdf9a";
  c.beginPath();
  c.roundRect(X - 6, y - 10, 12, 20, 3);
  c.fill();
  c.fillStyle = "#fffbe8";
  c.beginPath();
  c.ellipse(X, y, 2.4, 5, 0, 0, TAU);
  c.fill();
  c.restore();
}
// how nearly the flower, the ribbon or the weed has answered
function wayRing(c, x, y) {
  const k = Math.max(G.snag || 0, G.bloom && !G.bloom.done ? G.bloom.k : 0, G.ride || 0);
  if (k < 0.03 || (G.cur && G.cur.at)) return;
  c.lineCap = "round";
  c.lineWidth = 2.4;
  c.strokeStyle = "#fff3cf";
  c.globalAlpha = 0.25;
  c.beginPath();
  c.arc(x, y, 27, 0, TAU);
  c.stroke();
  c.globalAlpha = 0.9;
  c.beginPath();
  c.arc(x, y, 27, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, k));
  c.stroke();
  c.globalAlpha = 1;
}
// an octopus's opinion of the gauge
function inkCloud(c, x, y, t) {
  const a = G.ink || 0;
  if (a < 0.03) return;
  c.fillStyle = "#150f2a";
  for (let i = 0; i < 9; i++) {
    const u = i * 2.4 + t * 0.25;
    c.globalAlpha = a * 0.34;
    c.beginPath();
    c.arc(
      x + Math.cos(u) * (18 + i * 5),
      y + Math.sin(u * 1.2) * (16 + i * 4),
      30 + (i % 3) * 9,
      0,
      TAU,
    );
    c.fill();
  }
  c.globalAlpha = 1;
}
/* ----- the sounder: a strip down the side with a mark for everything in the water ----- */
function sounder(c, t) {
  if (!S.wear.sonar || !(G.hook > 0) || !["lower", "wait", "bite"].includes(G.mode)) return;
  const fl = WATERS[S.loc].floor,
    x = W - 30,
    y0 = Math.max(128, H * 0.2),
    h = H - y0 - 176;
  if (h < 90) return;
  const Y = (d) => y0 + (h * clamp(d, 0, fl)) / fl;
  c.fillStyle = "rgba(16,24,56,.72)";
  c.beginPath();
  c.roundRect(x - 13, y0 - 12, 32, h + 24, 13);
  c.fill();
  c.strokeStyle = "rgba(217,183,101,.75)";
  c.lineWidth = 1.6;
  c.stroke();
  c.fillStyle = "rgba(200,216,245,.5)";
  for (let d = 0; d <= fl; d += 10) c.fillRect(x - 10, Y(d), d % 20 ? 4 : 7, 1);
  if (reach() < fl - 1) {
    c.fillStyle = "rgba(6,9,32,.6)";
    c.fillRect(x - 11, Y(reach()), 28, Y(fl) - Y(reach()));
  }
  const sweep = Y(((t * 9) % (fl + 8)) - 4);
  c.fillStyle = "rgba(143,227,196,.35)";
  c.fillRect(x - 10, sweep, 26, 1.5);
  for (const o of G.fish) {
    if (o.x < 0 || o.x > W) continue;
    const big = o.legend || o.lit,
      nw = !S.sp[o.f.id],
      hid = o.f.hid && !o.peek;
    c.globalAlpha = (big ? 1 : 0.85) * o.a;
    c.fillStyle = big ? "#fff" : hid ? "#e7b6ff" : nw ? "#ffd362" : "#8fc7e6";
    c.beginPath();
    const X = x - 2 + (o.x / W) * 16;
    if (hid) {
      // a hidden kind: a small turning diamond
      const y = Y(o.d),
        k = 3.6 + Math.sin(t * 5) * 0.8;
      c.moveTo(X, y - k);
      c.lineTo(X + k * 0.7, y);
      c.lineTo(X, y + k);
      c.lineTo(X - k * 0.7, y);
    } else if (big) {
      c.ellipse(x + 5, Y(o.d), 8 + Math.sin(t * 4), 4, 0, 0, TAU);
    } else if (nw) c.rect(X - 2.2, Y(o.d) - 2.2, 4.4, 4.4);
    else c.arc(X, Y(o.d), 1.8, 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;
  const star = (d) => {
    const y = Y(d),
      k = 4 + Math.sin(t * 3) * 1.2;
    c.strokeStyle = "#fff3b8";
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(x + 5 - k, y);
    c.lineTo(x + 5 + k, y);
    c.moveTo(x + 5, y - k);
    c.lineTo(x + 5, y + k);
    c.stroke();
  };
  if (G.relic && G.relic.x > 0 && G.relic.x < W) star(G.relic.d);
  // the hook
  c.fillStyle = "#f6e3a8";
  c.beginPath();
  c.moveTo(x - 20, Y(G.hook) - 6);
  c.lineTo(x - 11, Y(G.hook));
  c.lineTo(x - 20, Y(G.hook) + 6);
  c.fill();
}

/* ----- at the surface ----- */
function wayTop(c, sy, t) {
  if (S.loc === 5)
    for (let i = 0; i < 6; i++) {
      const x = adrift([0.04, 0.14, 0.25, 0.79, 0.9, 0.985][i] * W),
        y = sy + 1 + Math.sin(t + i);
      c.fillStyle = i % 2 ? "#3f7a72" : "#54907c";
      c.beginPath();
      c.ellipse(x, y, 17, 4.5, 0, 0, TAU);
      c.fill();
      if (i % 2) continue;
      for (let k = -2; k <= 2; k++) {
        c.fillStyle = k % 2 ? "#ffe3ee" : PINK;
        c.beginPath();
        c.ellipse(x + k * 4, y - 7, 3.4, 8, k * 0.34, 0, TAU);
        c.fill();
      }
    }
  if (S.loc === 7)
    for (let i = 0; i < 4; i++) {
      const x = adrift([0.03, 0.17, 0.84, 1.0][i] * W),
        s = [26, 15, 13, 20][i],
        y = sy + Math.sin(t * 0.8 + i * 2) * 1.4;
      c.fillStyle = "#8fbdd4";
      c.globalAlpha = 0.5;
      c.beginPath();
      c.moveTo(x - s, y);
      c.lineTo(x - s * 0.5, y + s * 1.1);
      c.lineTo(x + s * 0.3, y + s * 0.8);
      c.lineTo(x + s, y);
      c.fill();
      c.globalAlpha = 1;
      c.fillStyle = "#e6f2f8";
      c.beginPath();
      c.moveTo(x - s, y + 1);
      c.lineTo(x - s * 0.7, y - s * 0.32);
      c.lineTo(x + s * 0.1, y - s * 0.45);
      c.lineTo(x + s * 0.8, y - s * 0.2);
      c.lineTo(x + s, y + 1);
      c.fill();
      c.fillStyle = "#b9d5e4";
      c.beginPath();
      c.moveTo(x + s * 0.1, y - s * 0.45);
      c.lineTo(x + s * 0.8, y - s * 0.2);
      c.lineTo(x + s, y + 1);
      c.lineTo(x + s * 0.25, y + 1);
      c.fill();
    }
}

/* ----- the crossing ----- */
function shoal(c, sy, t) {
  const T = G.cross;
  if (T == null) return;
  // the one in front
  const u = (T - CROSS.ray[0]) / (CROSS.ray[1] - CROSS.ray[0]);
  if (u > 0 && u < 1) {
    const L = Math.min(W * 0.92, H * 0.48, 520),
      x = calm ? W * 0.5 : lerp(-L * 0.55, W + L * 0.55, u);
    c.save();
    c.translate(x, sy + H * (H < 650 ? 0.29 : 0.36) + (calm ? 0 : Math.sin(u * 7) * 9));
    c.rotate(calm ? 0 : -0.04 + Math.sin(u * 5) * 0.04);
    c.globalAlpha = Math.pow(Math.sin(u * Math.PI), calm ? 0.8 : 0.35);
    const g = c.createRadialGradient(0, 0, 10, 0, 0, L * 0.62);
    g.addColorStop(0, "rgba(255,226,150,.3)");
    g.addColorStop(1, "rgba(255,226,150,0)");
    c.fillStyle = g;
    c.fillRect(-L * 0.65, -L * 0.65, L * 1.3, L * 1.3);
    drawFish(c, BY.ferry, L, calm ? 0.4 : T * 0.45, "color");
    c.restore();
  }
  // and the rest, in their rows: four long boats' worth of windows
  const n = 4,
    gap = 27,
    len = 8 * gap + 58,
    v = (W + n * len + 40) / (CROSS.shoal[1] - CROSS.shoal[0]),
    at = (T, k, i) => -20 + v * (T - CROSS.shoal[0]) - k * len - i * gap,
    y0 = sy + H * (H < 480 ? 0.12 : 0.19),
    // Turn at the same spot on every screen, once the rescuer is well ahead.
    turn = CROSS.shoal[0] + (W * 0.62 + 20 + (n - 1) * len + 7 * gap) / v,
    meet = turn + 1.9,
    mx = W * 0.24,
    v2 = W / 4.4;
  // more of them, further down, too many to count
  if (!calm && T > CROSS.shoal[0] - 1)
    for (let i = 0; i < 90; i++) {
      const lane = i % 5,
        x = -30 + (v * 0.62 + lane * 5) * (T - CROSS.shoal[0] + 1) - i * 11.5 - lane * 40;
      if (x < -10 || x > W + 10) continue;
      c.save();
      c.translate(x, y0 + 150 + lane * 27 + (i % 3) * 6 + Math.sin(T * 1.1 + i * 0.5) * 3);
      c.globalCompositeOperation = "lighter";
      c.fillStyle = "#ffcf73";
      for (const [r, q] of [
        [9, 0.06],
        [5.5, 0.12],
      ]) {
        c.globalAlpha = q;
        c.beginPath();
        c.arc(0, 0, r, 0, TAU);
        c.fill();
      }
      c.globalAlpha = 0.72 - lane * 0.09;
      c.beginPath();
      c.ellipse(1, 0, 4.6, 2.2, 0, 0, TAU);
      c.moveTo(-3, 0);
      c.lineTo(-6.5, -2.2);
      c.lineTo(-6.5, 2.2);
      c.fill();
      c.restore();
    }
  // In the still version, dissolve between two rows of eight and the returning pair.
  // Keep both pictures in the same clear water above the caption and Skip button.
  if (calm) {
    const y = sy + H * 0.23,
      rows = clamp((T - 12) / 1.5, 0, 1) * clamp((19 - T) / 2, 0, 1),
      pair = clamp((T - 18) / 1.5, 0, 1) * clamp((26 - T) / 2, 0, 1);
    if (rows)
      for (let r = 0; r < 2; r++)
        for (let i = 0; i < 8; i++)
          pane(c, W * 0.5 + (i - 3.5) * gap, y + (r - 0.5) * 32, 26, i, 1, rows);
    if (pair) {
      pane(c, W * 0.5 - 26, y, 38, 0, 1, pair);
      pane(c, W * 0.5 + 26, y, 38, 1, T < meet ? -1 : 1, pair);
    }
    return;
  }
  for (let k = 0; k < n; k++)
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 8; i++) {
        if (k === n - 1 && r && i === 7) continue;
        const x = at(T, k, i);
        if (x < -20 || x > W + 20) continue;
        pane(
          c,
          x,
          y0 + r * 28 + (k % 2) * 30 + Math.sin(T * 1.3 + i * 0.6 + k) * 3,
          26,
          T * 0.8 + i * 0.3 + k,
          1,
          1,
        );
      }
  // one left behind, and the one who noticed
  if (T > 16.5 && T < CROSS.end) {
    const yy = y0 + 60,
      q = T < meet ? lerp(-30, mx, clamp((T - 16.8) / 2.8, 0, 1) ** 0.6) : mx + v2 * (T - meet),
      home = at(turn, n - 1, 7),
      p =
        T < turn
          ? at(T, n - 1, 7)
          : T < meet
            ? lerp(home, mx + 30, 1 - (1 - (T - turn) / (meet - turn)) ** 2)
            : mx + 30 + v2 * (T - meet);
    pane(c, q, yy, 26, T * 0.8, 1, 1);
    pane(c, p, T < turn ? lerp(y0 + 58, yy, clamp((T - 17) / 2, 0, 1)) : yy,
      26, T + 1, T > turn && T < meet ? -1 : 1, 1);
  } else if (T > CROSS.shoal[0] && T <= 16.5)
    pane(c, at(T, n - 1, 7), y0 + 58, 26, T, 1, 1);
}

/* ----- the route chart, for a full second book ----- */
function chart(cv) {
  const r = Math.min(devicePixelRatio || 1, 3),
    w = cv.clientWidth || 340,
    h = cv.clientHeight || 420;
  cv.width = w * r;
  cv.height = h * r;
  const c = cv.getContext("2d");
  c.scale(r, r);
  c.lineCap = c.lineJoin = "round";
  c.fillStyle = "#f0e8d2";
  c.fillRect(0, 0, w, h);
  c.strokeStyle = "#b39a6a";
  c.lineWidth = 2;
  c.strokeRect(8, 8, w - 16, h - 16);
  c.lineWidth = 1;
  c.strokeRect(13, 13, w - 26, h - 26);
  // water lines
  c.strokeStyle = "#a9c3cc";
  for (let i = 0; i < 26; i++) {
    const x = 30 + ((i * 97) % (w - 80)),
      y = 34 + ((i * 61) % (h - 66));
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 5, y - 4, x + 10, y);
    c.quadraticCurveTo(x + 15, y + 4, x + 20, y);
    c.stroke();
  }
  const stops = [
    [0.52, 0.16, "lampl", 5],
    [0.47, 0.47, "bellk", 6],
    [0.53, 0.775, "ferry", 7],
  ];
  c.strokeStyle = "#8a4a3f";
  c.lineWidth = 2.4;
  c.setLineDash([2, 8]);
  c.beginPath();
  c.moveTo(w * 0.2, h * 0.05);
  c.bezierCurveTo(w * 0.3, h * 0.08, w * 0.4, h * 0.06, w * 0.52, h * 0.16);
  c.bezierCurveTo(w * 1.02, h * 0.3, w * 0.62, h * 0.36, w * 0.47, h * 0.47);
  c.bezierCurveTo(w * 0.0, h * 0.62, w * 0.4, h * 0.68, w * 0.53, h * 0.775);
  c.stroke();
  c.setLineDash([]);
  stops.forEach(([x, y, id, loc]) => {
    const f = BY[id],
      L = Math.min(150, w * 0.38) * (id === "lampl" ? 0.86 : 1);
    c.fillStyle = "#f0e8d2";
    c.beginPath();
    c.ellipse(w * x, h * y, L * 0.6, L * 0.36, 0, 0, TAU);
    c.fill();
    c.save();
    c.translate(w * x, h * y + (id === "bellk" ? 8 : 0));
    drawFish(c, f, L, 0.3, "paper");
    c.restore();
    c.fillStyle = "#f0e8d2";
    c.fillRect(w * x - 58, h * y + L * 0.36 + 2, 116, 36);
    c.fillStyle = "#4a3b3f";
    c.textAlign = "center";
    c.font = '700 15px "Averia Serif Libre",serif';
    c.fillText(WATERS[loc].name, w * x, h * y + L * 0.36 + 17);
    c.font = '400 12.5px "Averia Sans Libre",sans-serif';
    c.fillText(f.name, w * x, h * y + L * 0.36 + 33);
  });
  // the others, small, along the edges of the route
  const rest = FISH.filter((f) => f.w >= 5 && f.r < 3);
  rest.forEach((f, i) => {
    const side = i % 2,
      k = (i / 2) | 0,
      x = side ? w - 36 : 36,
      y = h * 0.17 + (k * h * 0.72) / 10;
    c.save();
    c.translate(x, y);
    if (side) c.scale(-1, 1);
    drawFish(c, f, ["jelly", "octo"].includes(f.form) ? 26 : 34, 0.3, "paper");
    c.restore();
  });
}
function paintRelic(cv, id, known) {
  paintInto(cv, asCatch(id), known);
}

export {
  sighting,
  horizon,
  wayBack,
  wayFront,
  wayTop,
  wayRing,
  hanging,
  inkCloud,
  sounder,
  shoal,
  chart,
  paintRelic,
};

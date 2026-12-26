import { WATERS } from "./data.js";
import { S } from "./state.js";
import { TAU, rng } from "./util.js";
import { drawFish, fitFish, hangs, mouth } from "./fish.js";
import { startOf, paintSky, paintShore, northern, rainClouds } from "./skies.js";
import { boat } from "./render.js";
import { card, catchWords } from "./postcard.js";

/* ---------- The picture on a catch's postcard ---------- */
// The night it was caught: the boat on its water, and the fish on the line below
const SURF = 104;
function night(c, w, h, { f, weather }) {
  const loc = f.w,
    water = WATERS[loc],
    W = 400,
    k = w / W,
    H = h / k,
    r = startOf(loc),
    rand = rng(loc * 53 + 9),
    wet = weather === "rain";
  c.scale(k, k);
  const moon = paintSky(c, loc, W, SURF, 1, r);
  c.fillStyle = "#fff";
  for (let i = 0; i < 60; i++) {
    c.globalAlpha = 0.25 + 0.5 * rand();
    c.fillRect(rand() * W, rand() * SURF * 0.7, 1, 1);
  }
  c.globalAlpha = 1;
  if (wet) rainClouds(c, loc, W, SURF, k, 0, 1);
  northern(c, loc, W, SURF, 2, wet ? 0.3 : 1);
  c.globalAlpha = 1;
  paintShore(c, loc, W, SURF, r);
  c.globalAlpha = 1;
  c.lineCap = "round";
  if (weather === "meteors") {
    for (const [x, y, long] of [[52, 34, 40], [150, 16, 30], [236, 40, 24], [270, 12, 34]]) {
      const g = c.createLinearGradient(x, y, x + long, y - long / 2);
      g.addColorStop(0, "#fff6d6");
      g.addColorStop(1, "rgba(255,246,214,0)");
      c.strokeStyle = g;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + long, y - long / 2);
      c.stroke();
    }
  }
  const g = c.createLinearGradient(0, SURF, 0, H * 1.1);
  water.water.forEach((q, i) => g.addColorStop([0, 0.45, 1][i], q));
  c.fillStyle = g;
  c.fillRect(0, SURF, W, H - SURF);
  // moonlight going down
  c.save();
  c.beginPath();
  c.rect(0, SURF, W, H);
  c.clip();
  c.globalCompositeOperation = "lighter";
  for (let i = 0; i < 5; i++) {
    const x = moon - 80 + i * 46,
      b = c.createLinearGradient(0, SURF, 0, H);
    b.addColorStop(0, `rgba(190,205,255,${wet ? 0.05 : 0.11})`);
    b.addColorStop(1, "rgba(190,205,255,0)");
    c.fillStyle = b;
    c.beginPath();
    c.moveTo(x, SURF);
    c.lineTo(x + 20, SURF);
    c.lineTo(x - 28, H);
    c.lineTo(x - 72, H);
    c.fill();
  }
  c.restore();
  const tide = weather === "glow";
  for (let i = 0; i < (tide ? 90 : 34); i++) {
    c.fillStyle = tide && i % 2 ? "#8ff5ea" : "#cfe0ff";
    c.globalAlpha = tide && i % 2 ? 0.3 + 0.5 * rand() : 0.2;
    c.beginPath();
    c.arc(rand() * W, SURF + 8 + rand() * (H - SURF - 8), 0.5 + rand() * (tide ? 1.3 : 0.9), 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;
  // the fish, as large as there is room for, under the line
  const boxW = 246,
    boxH = H - SURF - 26,
    cx = 236,
    cy = SURF + 15 + boxH / 2,
    { L, x, y } = fitFish(f, boxW, boxH),
    [mx, my] = mouth(f),
    fx = cx + x,
    fy = cy + y;
  const tip = boat(c, SURF + 2, 0.6, S.wear, 0.62, 62),
    // it faces the boat, unless it hangs from the line
    way = hangs(f) ? 1 : -1;
  c.strokeStyle = "rgba(240,246,255,.75)";
  c.lineWidth = 0.8;
  c.beginPath();
  c.moveTo(...tip);
  c.quadraticCurveTo(tip[0] + 1, (tip[1] + fy) / 2, fx + way * mx * L, fy + my * L);
  c.stroke();
  // the surface, over the bottom of the boat
  c.fillStyle = "#d9e6ff";
  c.globalAlpha = 0.35;
  c.fillRect(0, SURF, W, 1);
  c.fillStyle = "#f9efcb";
  for (let i = 0; i < 5; i++) {
    const long = 40 - i * 5 + rand() * 12;
    c.globalAlpha = (wet ? 0.2 : 0.46) - i * 0.05;
    c.fillRect(moon - long / 2 + (rand() - 0.5) * 12, SURF + 4 + i * 5, long, 1.4);
  }
  c.save();
  c.translate(fx, fy);
  c.scale(way, 1);
  if (f.lit) {
    c.globalAlpha = 0.45;
    const q = c.createRadialGradient(0, 0, 3, 0, 0, L * 0.72);
    q.addColorStop(0, "rgba(232,240,255,.95)");
    q.addColorStop(1, "rgba(232,240,255,0)");
    c.fillStyle = q;
    c.fillRect(-L, -L, L * 2, L * 2);
  }
  c.globalAlpha = 1;
  drawFish(c, f, L, 0.3, "color", null, { power: 0.5, turn: 0, gulp: 0.3, blink: 0 });
  c.restore();
  if (wet) {
    c.strokeStyle = "#cfdcf6";
    c.lineWidth = 0.8;
    c.globalAlpha = 0.4;
    c.beginPath();
    for (let i = 0; i < 90; i++) {
      const a = rand() * (W + 10),
        b = 22 + rand() * (SURF - 34);
      c.moveTo(a, b);
      c.lineTo(a - 2.4, b + 10);
    }
    c.stroke();
  }
  if (weather === "mist")
    for (let i = 0; i < 9; i++) {
      c.save();
      c.translate(rand() * W, SURF - 4 - (i % 4) * 15);
      c.scale(1, 0.2);
      const m = c.createRadialGradient(0, 0, 5, 0, 0, 130);
      m.addColorStop(0, "rgba(222,232,240,.4)");
      m.addColorStop(1, "rgba(222,232,240,0)");
      c.globalAlpha = 1;
      c.fillStyle = m;
      c.fillRect(-130, -130, 260, 260);
      c.restore();
    }
  c.globalAlpha = 1;
}

// e: what the catch card shows
export const catchPostcard = (e, at = Date.now()) =>
  card(880, (c, w, h) => night(c, w, h, e), catchWords(e, at));

import { PPM, WATERS, CH2, styleOf } from "./data.js";
import { S, G } from "./state.js";
import { clamp, lerp, TAU, mix, calm } from "./util.js";
import { drawFish } from "./fish.js";
import { drawRelic } from "./relics.js";
import { drawLure } from "./lures.js";
import {
  cx,
  W,
  H,
  DPR,
  SURF,
  US,
  bg,
  shore,
  decor,
  stars,
  START,
  offset,
  adrift,
  floorAt,
} from "./scene.js";
import { LOCK, stroke, bump, BANDS, stands, lampR, inReeds, snapAt, slackAt, nextMove } from "./game.js";
import { HANG, POOL, beam } from "./voyage.js";
import { passFar, passUnder, passSurface } from "./passing-art.js";
import { heave } from "./passing.js";
import { auroraFar, auroraWall } from "./aurora.js";
import { bayBed, bayFar } from "./bay.js";
import { coveBed, coveFar } from "./cove.js";
import { deepFar, deepWall } from "./deep.js";
import { lakeFar, lakeBed } from "./lake.js";
import { aboveMud, marshBed, marshFar } from "./marsh.js";
import { reefFar, reefWall } from "./reef.js";
import {
  wayBack,
  sighting,
  wayFront,
  wayTop,
  wayRing,
  hanging,
  inkCloud,
  sounder,
  shoal,
} from "./voyage-art.js";

/* ---------- Render ---------- */
function light(d, x) {
  const amb =
    (S.loc === 4 ? clamp(1 - d / 10, 0, 1) : clamp(1 - d / 34, 0.1, 1)) +
    (G.wxK === "glow" ? G.wxA * 0.3 : 0);
  const D = Math.hypot(x - G.hk, (d - G.hook) * PPM),
    rad = lampR(),
    hung = G.hang ? Math.max(0, 1 - Math.abs(d - G.hang.d) / HANG) * 0.8 : 0,
    pool = G.bloom
      ? Math.max(0, 1 - Math.abs(d - G.bloom.d - 2) / 3.2) *
        Math.max(0, 1 - ((x - G.bloom.px) / POOL) ** 2) *
        G.bloom.a *
        0.8
      : 0,
    pane = G.win
      ? Math.max(0, 1 - Math.abs(d - G.win.d) / 1.8) * beam(G.win, x) * G.win.a * 0.9
      : 0;
  return clamp(
    amb * 0.75 + (G.hook > 0 ? Math.max(0, 1 - D / rad) * 0.9 : 0) + Math.max(hung, pool, pane),
    0,
    1,
  );
}
const LAMP = {
  amber: "255,205,120",
  rose: "255,160,180",
  mint: "160,240,200",
  moonglass: "214,226,255",
  flower: "255,158,208",
  pane: "255,216,120",
  stars: "200,214,255",
  // for finishing each water's pages
  glass0: "255,176,96",
  glass1: "214,240,110",
  glass2: "130,214,255",
  glass3: "255,122,92",
  glass4: "130,140,255",
  glass5: "208,146,255",
  glass6: "104,226,212",
  glass7: "110,255,160",
};
function render() {
  const c = cx,
    w = WATERS[S.loc],
    cam = G.cam,
    sy = SURF - cam,
    off = offset(),
    t = G.t;
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  // water body
  const fl = w.floor * PPM,
    g = c.createLinearGradient(0, sy, 0, sy + Math.min(fl, 1300));
  g.addColorStop(0, w.water[0]);
  g.addColorStop(0.35, w.water[1]);
  g.addColorStop(1, w.water[2]);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  if (sy > -10) {
    // sky
    c.drawImage(bg, 0, -cam, W, SURF + 4);
    c.fillStyle = "#fff";
    for (const s of stars) {
      c.globalAlpha = 0.35 + 0.45 * Math.sin(t * 0.9 + s[3]) ** 2;
      c.fillRect(s[0], s[1] - cam, s[2], s[2]);
    }
    c.globalAlpha = 1;
    const land = W * 0.5 * (G.at - START);
    c.drawImage(shore, -W * 0.25 - land, -cam, W * 1.5, SURF + 4);
    if (S.loc === 2 || S.loc === 7) {
      c.globalCompositeOperation = "lighter";
      for (let k = 0; k < (S.loc === 7 ? 5 : 3); k++) {
        c.globalAlpha = S.loc === 7 ? 0.1 : 0.13;
        c.fillStyle = ["#6af0a8", "#5fd8c8", "#b98bff", "#58e6a0", "#ef8fc4"][k];
        c.beginPath();
        for (let x = -14; x <= W + 28; x += 14)
          c.lineTo(x, SURF * (0.2 + k * 0.07) - cam + Math.sin(x * 0.012 + t * 0.25 + k) * 20);
        for (let x = W + 28; x >= -28; x -= 14)
          c.lineTo(
            x,
            SURF * (0.36 + k * 0.07) - cam + Math.sin(x * 0.012 + t * 0.25 + k + 0.5) * 26,
          );
        c.fill();
      }
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
    }
    if (S.loc === 0) {
      const a = t * 0.35,
        lx = W * 0.13 - land,
        ly = SURF - 77 - cam;
      const ex = lx + Math.cos(a) * W * 0.9,
        bm = c.createLinearGradient(lx, 0, ex, 0);
      bm.addColorStop(0, "rgba(255,233,176,.34)");
      bm.addColorStop(1, "rgba(255,233,176,0)");
      c.fillStyle = Math.abs(ex - lx) < 2 ? "transparent" : bm;
      c.beginPath();
      c.moveTo(lx, ly);
      c.lineTo(ex, ly - 34);
      c.lineTo(ex, ly + 8);
      c.fill();
      c.globalAlpha = 1;
    }
    if (S.loc === 1 || S.loc === 3 || S.loc === 5)
      for (let i = 0; i < 14; i++) {
        const x = wrap(i * 83 + Math.sin(t * 0.3 + i) * 34 - off * (0.6 + (i % 3) * 0.15), W + 12) - 6,
          y = SURF - 16 - ((i * 37) % 90) + Math.sin(t * 0.5 + i * 2) * 10 - cam;
        c.globalAlpha = Math.max(0, Math.sin(t * 1.3 + i * 1.9)) * 0.9;
        c.fillStyle = S.loc === 1 ? "#f4f08a" : S.loc === 5 ? "#ffd3ea" : "#ffd0a0";
        c.beginPath();
        c.arc(x, y, 1.7, 0, TAU);
        c.fill();
        c.globalAlpha *= 0.25;
        c.beginPath();
        c.arc(x, y, 6, 0, TAU);
        c.fill();
      }
    c.globalAlpha = 1;
    c.lineCap = "round";
    for (const q of G.meteor) {
      c.globalAlpha = Math.sin(clamp(q.l, 0, 1) * Math.PI);
      c.strokeStyle = "#fff6d6";
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(q.x, q.y - cam);
      c.lineTo(q.x + 46, q.y - 23 - cam);
      c.stroke();
    }
    c.globalAlpha = 1;
    passFar(c, sy, t);
  }
  // depth shafts of moonlight
  if (sy > -520) {
    c.save();
    c.beginPath();
    c.rect(0, Math.max(0, sy), W, H);
    c.clip();
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 4; i++) {
      const x = G.moonX - 70 + i * 44 + Math.sin(t * 0.2 + i) * 12;
      const sg = c.createLinearGradient(0, sy, 0, sy + 430);
      sg.addColorStop(0, "rgba(190,205,255,.09)");
      sg.addColorStop(1, "rgba(190,205,255,0)");
      c.fillStyle = sg;
      c.beginPath();
      c.moveTo(x, sy);
      c.lineTo(x + 20, sy);
      c.lineTo(x - 70, sy + 430);
      c.lineTo(x - 130, sy + 430);
      c.fill();
    }
    c.restore();
  }
  if (S.loc === 0) coveFar(c, sy, t, off);
  if (S.loc === 1) marshFar(c, sy, t, off);
  if (S.loc === 2) lakeFar(c, off);
  if (S.loc === 3) {
    reefFar(c, off);
    streams(c, sy, t, off);
  }
  if (S.loc === 4) deepFar(c, sy, t, off);
  if (S.loc === 5) bayFar(c, sy, t, off);
  if (S.loc === 7) auroraFar(c, sy, t, off);
  if (S.loc >= CH2) wayBack(c, sy, t);
  // drifting motes
  const gl = G.wxK === "glow" ? G.wxA : 0;
  for (let i = 0; i < 34 + gl * 40; i++) {
    const yy = (i * 197.3) % (H + 40),
      x = wrap(i * 89.7 + Math.sin(t * 0.3 + i) * 16 - off * (0.8 + (i % 3) * 0.1), W),
      y = ((((yy - cam * (0.85 + (i % 3) * 0.05) - t * 3) % (H + 40)) + H + 40) % (H + 40)) - 20;
    if (y < sy + 6) continue;
    c.fillStyle = gl > 0.05 && i % 2 ? "#8ff5ea" : "#cfe0ff";
    c.globalAlpha = i % 2 && gl > 0.05 ? 0.25 + 0.6 * gl * Math.sin(t * 2 + i) ** 2 : 0.16;
    c.beginPath();
    c.arc(x, y, 1 + (i % 3) * 0.5 + (i % 2 ? gl : 0), 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;
  passUnder(c, sy, t);
  if (S.loc === 0) coveBed(c, sy, t, off);
  else if (S.loc === 1) marshBed(c, sy, t, off);
  else if (S.loc === 2) lakeBed(c, sy, t, off);
  else if (S.loc === 3) reefWall(c, sy, t, off);
  else if (S.loc === 4) deepWall(c, sy, t, off);
  else if (S.loc === 5) bayBed(c, sy, t, off);
  else if (S.loc === 7) auroraWall(c, sy, t, off);
  else bed(c, w, sy, t, off);
  hanging(c, sy, t);
  // hook light
  const hy =
    sy +
    G.hook * PPM +
    (G.nib > 0 ? Math.sin(G.nib * Math.PI) * 6 : 0) +
    (G.mode === "bite" ? 16 + Math.sin(t * 22) * 4 : 0);
  G.nib = Math.max(0, G.nib - 0.06);
  if (G.hook > 0 && !G.snapped) {
    const rad = lampR(),
      hg = c.createRadialGradient(G.hk, hy, 2, G.hk, hy, rad);
    hg.addColorStop(0, "rgba(255,226,160,.34)");
    hg.addColorStop(0.4, "rgba(255,214,150,.12)");
    hg.addColorStop(1, "rgba(255,214,150,0)");
    c.fillStyle = hg;
    c.fillRect(G.hk - rad, hy - rad, rad * 2, rad * 2);
  }
  // fish
  const ds = clamp(1 - 0, 0, 1);
  for (const o of G.fish) {
    const y = sy + o.d * PPM,
      L = o.f.px;
    if (y < -L || y > H + L || o.x < -L || o.x > W + L) continue;
    const li = o.st === "hooked" ? 1 : light(o.d, o.x),
      kn = o.f.relic || !!S.sp[o.f.id],
      shape = o.st === "hooked" && G.shut > 0.5 ? shutIn(o.f) : o.f;
    c.save();
    c.translate(o.x, y);
    if (o.rot) c.rotate(o.rot);
    if (o.dir < 0) c.scale(-1, 1);
    const T = o.p * (o.st === "flee" || (G.tug > 0 && o.st === "hooked") ? 2.4 : 1);
    if (o.st === "hooked") {
      const z = 1 + G.swell * 0.38;
      c.scale(
        z,
        G.ph === "beat"
          ? z * (1 - 0.16 * Math.sin(clamp(G.phT / styleOf(o.f).len, 0, 1) * Math.PI))
          : z,
      );
    }
    if (o.lit) {
      c.globalAlpha = (0.3 + 0.12 * Math.sin(t * 2.2)) * o.a;
      const q = c.createRadialGradient(0, 0, 3, 0, 0, L * 0.85);
      q.addColorStop(0, "#dfe8ff");
      q.addColorStop(1, "rgba(200,215,255,0)");
      c.fillStyle = q;
      c.fillRect(-L, -L, L * 2, L * 2);
    }
    if (o.legend) {
      c.globalAlpha = 0.35 + 0.15 * Math.sin(t * 2);
      const q = c.createRadialGradient(0, 0, 4, 0, 0, L * 0.8);
      q.addColorStop(0, "#fff3c8");
      q.addColorStop(1, "rgba(255,243,200,0)");
      c.fillStyle = q;
      c.fillRect(-L, -L, L * 2, L * 2);
    }
    const dm = G.mode === "reel" && o.st !== "hooked" ? 0.4 : 1;
    const sp = o.st === "hooked" || o.legend || o.lit,
      hid = inReeds(o),
      dk = S.loc === 4 && !sp ? clamp(li * 2.4, 0, 1) : 1;
    c.globalAlpha = o.a * dm * dk * (hid ? 0.3 : 1);
    if (c.globalAlpha > 0.02)
      drawFish(c, shape, L, T, "flat", mix(w.sil, w.silD, clamp(o.d / 14, 0, 1)));
    const ca =
      o.lit && o.st !== "hooked"
        ? o.a * dm * 0.92
        : o.a *
          dm *
          (o.st === "hooked"
            ? kn
              ? 1
              : 0.75
            : kn
              ? clamp(0.25 + li * 0.7, 0, 0.95)
              : clamp((li - 0.45) * 0.7, 0, 0.4));
    const cb = hid ? ca * 0.12 : dk < 1 ? Math.max(ca * dk, o.f.o.glow ? 0.2 * o.a * dm : 0) : ca;
    if (cb > 0.02) {
      c.globalAlpha = cb;
      drawFish(c, shape, L, T, "color");
    }
    if (o.f.hid && o.st !== "hooked") shimmer(c, o, L, t);
    if (dk < 0.45 && Math.sin(t * 0.7 + o.p * 0.3) > -0.82) {
      c.globalAlpha = (1 - dk * 2) * 0.75 * o.a * dm;
      c.fillStyle = "#d6ecff";
      const ey =
        o.f.form === "jelly"
          ? [0, -0.1]
          : o.f.form === "ray"
            ? [0.27, -0.05]
            : o.f.form === "squid"
              ? [0.1, -0.02]
              : o.f.form === "eel"
                ? [0.45, -0.02]
                : [0.31, -(o.f.o.h || 0.2) * 0.24];
      c.beginPath();
      c.arc(ey[0] * L, ey[1] * L, 1.9, 0, TAU);
      c.fill();
    }
    c.restore();
  }
  if (S.loc === 1) reeds(c, sy, t);
  if (S.loc >= CH2) wayFront(c, sy, t);
  if (G.dim > 0.01) {
    c.fillStyle = "#070b22";
    c.globalAlpha = G.dim * 0.42;
    c.fillRect(0, 0, W, H);
    c.globalAlpha = 1;
    shoal(c, sy, t);
  }
  // line & hook
  passSurface(c, sy, t);
  const b = boat(c, sy - heave(), t);
  if (G.hook > 0) {
    const tn = G.mode === "reel" ? G.ten : 0.4;
    c.strokeStyle = tn > 0.86 ? "#ff9d8e" : "rgba(240,246,255,.75)";
    c.lineWidth = tn > 0.86 ? 1.8 : 1.2;
    c.beginPath();
    c.moveTo(b[0], b[1]);
    const ex = G.hk + (G.mode === "reel" ? G.jx || 0 : 0);
    if (G.mode === "reel") {
      const sl = clamp((0.42 - tn) / 0.42, 0, 1),
        dy = hy - b[1];
      c.bezierCurveTo(
        lerp(b[0], ex, 0.33) + sl * 46 * Math.sin(t * 1.6),
        b[1] + dy * (0.33 + sl * 0.2),
        lerp(b[0], ex, 0.7) - sl * 54,
        b[1] + dy * (0.7 + sl * 0.25),
        ex + (tn > 0.86 ? Math.sin(t * 60) * 1.2 : 0),
        hy,
      );
    } else if (G.snapped)
      c.lineTo(lerp(b[0], ex, 0.6) + Math.sin(t * 9) * 8, b[1] + (hy - b[1]) * 0.6);
    else c.quadraticCurveTo(lerp(b[0], ex, 0.7), lerp(b[1], hy, 0.35), ex, hy - 9);
    c.stroke();
    if (G.mode !== "reel" && !G.snapped) {
      if (S.wear.bait) {
        // the lure sits just above the hook, and swings a little as the line moves
        c.save();
        c.translate(ex, hy - 23);
        c.rotate(clamp((G.hk - G.hx) * 0.002 + (G.mode === "lower" ? Math.sin(t * 5) * 0.08 : 0), -0.3, 0.3));
        drawLure(c, S.wear.bait, 20, t);
        c.restore();
      } else {
        c.fillStyle = "#ffe9ad";
        c.beginPath();
        c.arc(ex, hy - 6, 4.2, 0, TAU);
        c.fill();
      }
      c.strokeStyle = "#dfe7f7";
      c.lineWidth = 1.9;
      c.beginPath();
      c.moveTo(ex, hy - 2);
      c.lineTo(ex, hy + 5);
      c.arc(ex - 3.5, hy + 5, 3.5, 0, Math.PI * 0.95);
      c.stroke();
    }
    if (G.ring > 0 && G.mode === "wait") {
      c.strokeStyle = "#fff3cf";
      c.lineWidth = 1.6;
      c.globalAlpha = G.ring * 0.7;
      c.beginPath();
      c.arc(ex, hy, 10 + (1 - G.ring) * 46, 0, TAU);
      c.stroke();
      c.globalAlpha = 1;
    }
    if (S.loc === 2 && G.mode === "wait" && !G.cur && G.still > 0.03) {
      c.lineCap = "round";
      c.lineWidth = 2.4;
      c.strokeStyle = "#eaf4ff";
      c.globalAlpha = 0.25;
      c.beginPath();
      c.arc(ex, hy, 27, 0, TAU);
      c.stroke();
      c.globalAlpha = 0.85;
      c.beginPath();
      c.arc(ex, hy, 27, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, G.still));
      c.stroke();
      c.globalAlpha = 1;
    }
    if (S.loc >= CH2 && G.mode === "wait") wayRing(c, ex, hy);
    if (G.mode === "bite") {
      const p = (t * 1.6) % 1;
      c.strokeStyle = "#f6e3a8";
      c.lineWidth = 3;
      c.globalAlpha = 1 - p;
      c.beginPath();
      c.arc(ex, hy, 18 + p * 44, 0, TAU);
      c.stroke();
      c.globalAlpha = 1;
    }
    if (G.mode === "reel") {
      const gx = clamp(ex, 70, W - 70),
        gy = clamp(hy, 170, H - 150);
      gauge(c, gx, gy);
      inkCloud(c, gx, gy, t);
    }
  }
  // surface
  if (sy > -14 && sy < H + 14) {
    surface(c, sy, t, w, off);
  }
  for (const p of G.parts) {
    if (p.k === "o") {
      const u = 1 - p.l / 1.4;
      c.globalAlpha = (1 - u) * 0.5;
      c.strokeStyle = "#e8efff";
      c.lineWidth = 1.3;
      c.beginPath();
      c.ellipse(p.x, sy + p.y, 5 + u * 20, 1.2 + u * 3.4, 0, 0, TAU);
      c.stroke();
      continue;
    }
    c.globalAlpha = clamp(p.l * 1.4, 0, 0.8);
    c.beginPath();
    c.arc(p.x, sy + p.y, p.r, 0, TAU);
    if (p.k === "b") {
      c.strokeStyle = "#dcecff";
      c.lineWidth = 1;
      c.stroke();
    } else {
      c.fillStyle = p.k === "i" ? "#150f2a" : "#dcecff";
      c.fill();
    }
  }
  c.globalAlpha = 1;
  if (S.sent > 2 && (S.loc === 0 || S.loc === 7) && sy > -20) friends(c, sy, t);
  if (G.bottle && sy > 0) {
    const x = G.bottle.x,
      y = sy - 4 + Math.sin(t * 1.4) * 2.5;
    c.save();
    c.translate(x, y);
    c.globalAlpha = 0.3 + 0.2 * Math.sin(t * 2.4);
    c.fillStyle = "#f6e3a8";
    c.beginPath();
    c.arc(0, -2, 22, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
    c.rotate(-0.5 + Math.sin(t) * 0.12);
    c.fillStyle = "#9fd6c0";
    c.beginPath();
    c.roundRect(-13, -5.5, 20, 11, 5);
    c.fill();
    c.fillRect(6, -2.5, 8, 5);
    c.fillStyle = "#b98457";
    c.fillRect(13, -2.5, 4, 5);
    c.fillStyle = "#fff7df";
    c.fillRect(-9, -2.5, 12, 5);
    c.restore();
  }
  weather(c, sy, t, off);
  sounder(c, t);
  if (G.hook > 0 && !G.snapped) {
    c.font = '700 17px "Averia Sans Libre",sans-serif';
    const lf = G.mode !== "reel" && G.cur && G.cur.x > G.hk;
    c.textAlign = lf ? "right" : "left";
    c.fillStyle = "#fff";
    c.shadowColor = "#060920";
    c.shadowBlur = 6;
    c.fillText(
      Math.max(0, G.hook).toFixed(0) + " m",
      (G.mode === "reel" ? clamp(G.hk + (G.jx || 0), 70, W - 70) : G.hk) +
        (G.mode === "reel" ? (G.jx > 70 ? -104 : 74) : lf ? -18 : 18),
      (G.mode === "reel" ? clamp(hy, 120, H - 150) : hy) + (G.mode === "reel" ? -34 : 2),
    );
    c.shadowBlur = 0;
  }
  if (G.mode === "watch") sighting(c);
  if (G.fade > 0) {
    c.fillStyle = "#0b1130";
    c.globalAlpha = G.fade;
    c.fillRect(0, 0, W, H);
    c.globalAlpha = 1;
  }
}
// A few points of light about a hidden kind, so there is something to notice before it has a name
function shimmer(c, o, L, t) {
  c.fillStyle = "#fff6d0";
  for (let i = 0; i < 4; i++) {
    const k = Math.sin(t * 2.6 + o.p * 0.7 + i * 1.9);
    if (k < 0.3) continue;
    c.globalAlpha = (k - 0.3) * o.a * 0.9;
    const x = (((i * 0.37 + o.p * 0.05) % 1) - 0.5) * L * 0.9,
      y = Math.sin(i * 2.4 + o.p * 0.3) * L * 0.16,
      r = 1 + k * 1.6;
    c.beginPath();
    c.moveTo(x - r * 2, y);
    c.lineTo(x, y - r * 0.5);
    c.lineTo(x + r * 2, y);
    c.lineTo(x, y + r * 0.5);
    c.moveTo(x, y - r * 2);
    c.lineTo(x + r * 0.5, y);
    c.lineTo(x, y + r * 2);
    c.lineTo(x - r * 0.5, y);
    c.fill();
  }
  c.globalAlpha = 1;
}
// a turtle with its head and feet in
const SHUT = {};
const shutIn = (f) =>
  f.form === "turtle" ? SHUT[f.id] || (SHUT[f.id] = { ...f, o: { ...f.o, shut: 1 } }) : f;
function gauge(c, x, y) {
  const r = 54,
    a0 = Math.PI * 0.75,
    sp = Math.PI * 1.5,
    at = (v) => a0 + sp * v;
  c.lineCap = "round";
  c.lineWidth = 9;
  c.strokeStyle = "rgba(12,18,48,.72)";
  c.beginPath();
  c.arc(x, y, r, a0, a0 + sp);
  c.stroke();
  c.lineCap = "butt";
  c.lineWidth = 5;
  c.strokeStyle = "#8fe3c4";
  c.beginPath();
  c.arc(x, y, r, at(0.45), at(0.82));
  c.stroke();
  c.strokeStyle = "#f0887a";
  c.beginPath();
  c.arc(x, y, r, at(0.88), at(1));
  c.stroke();
  c.strokeStyle = "#8fb0e6";
  c.beginPath();
  c.arc(x, y, r, at(0), at(0.1));
  c.stroke();
  const wn =
    G.ten > 0.6 && G.strain > 0
      ? G.strain / snapAt()
      : G.ten < 0.3 && G.slack > 0.25
        ? G.slack / slackAt()
        : 0;
  if (wn > 0) {
    c.lineCap = "round";
    c.lineWidth = 4;
    c.globalAlpha = 0.95;
    c.strokeStyle = G.ten > 0.6 ? "#ff7a68" : "#a9c6ff";
    c.beginPath();
    c.arc(
      x,
      y,
      r + 11,
      -Math.PI / 2 - Math.PI * 0.75 * Math.min(1, wn),
      -Math.PI / 2 + Math.PI * 0.75 * Math.min(1, wn),
    );
    c.stroke();
    c.globalAlpha = 1;
  }
  const nx = G.cur ? G.ph || (G.tugT < 0.45 && G.sta > 0.06 ? nextMove() : null) : null;
  if (nx) {
    const sy = y - r - 27,
      on = !!G.ph,
      pull = nx === "rush" || nx === "dig" || nx === "ink";
    c.save();
    c.globalAlpha = on ? 1 : 0.5;
    c.fillStyle = "#141c3d";
    c.beginPath();
    c.arc(x, sy, 17, 0, TAU);
    c.fill();
    c.strokeStyle = c.fillStyle = pull ? "#8fe3c4" : nx === "twist" ? "#f6e3a8" : "#ffab9c";
    c.lineWidth = 2.6;
    c.lineCap = c.lineJoin = "round";
    c.beginPath();
    c.arc(x, sy, 17, 0, TAU);
    c.stroke();
    c.lineWidth = 3;
    c.beginPath();
    if (nx === "run" || nx === "rush") {
      const d = nx === "run" ? 1 : -1;
      c.moveTo(x, sy - 8 * d);
      c.lineTo(x, sy + 8 * d);
      c.moveTo(x - 6, sy + 2 * d);
      c.lineTo(x, sy + 8 * d);
      c.lineTo(x + 6, sy + 2 * d);
    } else if (nx === "dig") {
      c.moveTo(x, sy - 8);
      c.lineTo(x, sy + 7);
      c.moveTo(x - 8, sy + 1);
      c.quadraticCurveTo(x - 6, sy + 8, x, sy + 8);
      c.quadraticCurveTo(x + 6, sy + 8, x + 8, sy + 1);
      c.moveTo(x - 4, sy - 4);
      c.lineTo(x + 4, sy - 4);
    } else if (nx === "shell") {
      c.arc(x, sy + 4, 9, Math.PI, 0);
      c.lineTo(x - 9, sy + 4);
      c.moveTo(x - 3, sy + 4);
      c.lineTo(x, sy - 4);
      c.lineTo(x + 3, sy + 4);
    } else if (nx === "ink") {
      c.moveTo(x, sy - 9);
      c.bezierCurveTo(x + 9, sy + 1, x + 7, sy + 8, x, sy + 8);
      c.bezierCurveTo(x - 7, sy + 8, x - 9, sy + 1, x, sy - 9);
    } else if (nx === "puff") {
      c.arc(x, sy, on ? 6.5 + Math.sin(G.t * 5) : 4, 0, TAU);
    } else if (nx === "beat") {
      c.moveTo(x - 9, sy);
      c.lineTo(x - 4, sy);
      c.lineTo(x - 1, sy - 7);
      c.lineTo(x + 3, sy + 6);
      c.lineTo(x + 5, sy);
      c.lineTo(x + 9, sy);
    } else {
      c.moveTo(x - 9, sy + 4);
      c.lineTo(x - 4, sy - 5);
      c.lineTo(x, sy + 4);
      c.lineTo(x + 4, sy - 5);
      c.lineTo(x + 9, sy + 4);
    }
    c.stroke();
    c.restore();
  }
  if ((G.ph === "dig" || G.ph === "shell") && G.pry > 0) {
    c.lineCap = "round";
    c.lineWidth = 4;
    c.strokeStyle = "#8fe3c4";
    c.beginPath();
    c.arc(x, y, r - 10, a0, a0 + sp * Math.min(1, G.pry));
    c.stroke();
  }
  const p = at(G.ten),
    inz = G.ten > 0.45 && G.ten < 0.82,
    px = x + Math.cos(p) * r,
    py = y + Math.sin(p) * r;
  c.fillStyle = G.ten > 0.86 ? "#ffb3a6" : inz ? "#e6fff4" : "#f6e3a8";
  c.beginPath();
  c.arc(px, py, inz ? 10 : 8.5, 0, TAU);
  c.fill();
  c.strokeStyle = "#141c3d";
  c.lineWidth = 2;
  c.stroke();
}
// The boat rows through the waves, so they go by with everything else
const wrap = (x, n) => ((x % n) + n) % n,
  wave = (x, t) => Math.sin(x * 0.03 + t * 1.1) * 1.7 + Math.sin(x * 0.071 - t * 0.8) * 1.1;
function surface(c, sy, t, w, off) {
  c.fillStyle = w.water[0];
  c.beginPath();
  c.moveTo(0, sy + 12);
  for (let x = 0; x <= W + 8; x += 8)
    c.lineTo(x, sy + wave(x + off, t));
  c.lineTo(W, sy + 12);
  c.globalAlpha = 0.55;
  c.fill();
  c.globalAlpha = 0.5;
  c.strokeStyle = "#e8efff";
  c.lineWidth = 1.4;
  c.beginPath();
  for (let x = 0; x <= W + 8; x += 8) {
    const y = sy + wave(x + off, t);
    x ? c.lineTo(x, y) : c.moveTo(x, y);
  }
  c.stroke();
  c.fillStyle = "#f6e3a8";
  for (let i = 0; i < 7; i++) {
    c.globalAlpha = 0.34 - 0.04 * i;
    const ww = (34 - i * 3) * (0.7 + 0.3 * Math.sin(t * 1.5 + i * 2));
    c.beginPath();
    c.ellipse(G.moonX + Math.sin(t * 0.8 + i) * 5, sy + 5 + i * 6, ww / 2 + 3, 1.5, 0, 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;
  if (S.loc >= CH2) wayTop(c, sy, t);
  if (S.loc === 1)
    for (let i = 0; i < 6; i++) {
      const x = adrift([0.05, 0.13, 0.24, 0.8, 0.9, 0.97][i] * W),
        y = sy + 1 + Math.sin(t + i) * 1;
      c.fillStyle = i % 2 ? "#3f7a55" : "#569467";
      c.beginPath();
      c.ellipse(x, y, 17, 4.5, 0, 0, TAU);
      c.fill();
      if (i === 1 || i === 4) {
        c.fillStyle = "#f3c6d6";
        for (let k = -2; k <= 2; k++) {
          c.beginPath();
          c.ellipse(x + k * 3, y - 6, 3, 6, k * 0.35, 0, TAU);
          c.fill();
        }
      }
      c.strokeStyle = "rgba(86,148,103,.35)";
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(x, y + 4);
      c.quadraticCurveTo(x + 8 * Math.sin(t * 0.4 + i), y + 80, x + 4, y + 170);
      c.stroke();
    }
}
function streams(c, sy, t, off) {
  c.lineCap = "round";
  c.strokeStyle = "#d5fff6";
  for (const [a, b, s] of BANDS) {
    const y0 = sy + a * PPM,
      y1 = sy + b * PPM;
    if (y1 < 0 || y0 > H) continue;
    const n = Math.round((b - a) * 2.6);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        k = bump(a + (b - a) * u, a, b),
        L = 34 + ((i * 53) % 46),
        sp = 62 + ((i * 31) % 34),
        x = wrap(i * 149.3 + s * t * sp - off, W + 140) - 70,
        y = y0 + (y1 - y0) * u + Math.sin(t * 0.8 + i) * 4;
      c.globalAlpha = 0.2 * k;
      c.lineWidth = 1.4 + (i % 3) * 0.7;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + L / 2, y + Math.sin(t + i) * 5, x + L, y);
      c.stroke();
    }
  }
  c.globalAlpha = 1;
}
function reeds(c, sy, t) {
  const top = Math.max(-20, sy - 2);
  const g = c.createLinearGradient(0, sy, 0, sy + 820);
  g.addColorStop(0, "#5c9668");
  g.addColorStop(0.5, "#2f6a54");
  g.addColorStop(1, "#1d4a42");
  const g2 = c.createLinearGradient(0, sy, 0, sy + 820);
  g2.addColorStop(0, "#7dae68");
  g2.addColorStop(1, "#2d6350");
  const u = G.rus;
  stands().forEach(({ x: sx, k }) => {
    if (u && u.k === k) {
      const gy = sy + u.d * PPM,
        q = c.createRadialGradient(sx, gy, 4, sx, gy, 62);
      q.addColorStop(0, "rgba(240,232,150,.36)");
      q.addColorStop(1, "rgba(240,232,150,0)");
      c.fillStyle = q;
      c.globalAlpha = Math.min(1, u.l);
      c.fillRect(sx - 62, gy - 62, 124, 124);
      c.globalAlpha = 1;
    }
    c.lineCap = "round";
    c.save();
    aboveMud(c, sy, sx - 60, sx + 60);
    for (let i = 0; i < 9; i++) {
      const bx = sx + (i - 4) * 9.4 + Math.sin(i * 7.7 + k) * 3,
        bot = Math.min(H + 20, sy + floorAt(bx) * PPM + 22);
      if (bot < top) continue;
      c.strokeStyle = i % 4 === 1 ? g2 : g;
      c.lineWidth = 4 + ((i * 7) % 4);
      c.beginPath();
      c.lineCap = "butt";
      for (let y = top; ; y += u && u.k === k && Math.abs((y - sy) / PPM - u.d) < 4 ? 18 : 44) {
        const yy = Math.min(y, bot),
          d = (yy - sy) / PPM,
          sh =
            u && u.k === k
              ? Math.exp(-((d - u.d) ** 2) / 2.6) *
                Math.sin(t * 21 + i * 1.7) *
                6.5 *
                Math.min(1, u.l)
              : 0,
          x = bx + Math.sin(d * 0.42 + t * 0.7 + i * 0.8) * 4.5 + sh;
        yy === top ? c.moveTo(x, yy) : c.lineTo(x, yy);
        if (yy >= bot) break;
      }
      c.stroke();
    }
    c.restore();
  });
  c.globalAlpha = 1;
}
// The sea bed: shelves near the shore, then the fall
function bed(c, w, sy, t, off) {
  if (sy + floorAt(-20) * PPM > H + 110) return;
  const layer = (col, back, up) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-9, H + 9);
    for (let x = -9; x <= W + 15; x += 6)
      c.lineTo(x, sy + floorAt(x - back) * PPM - up + Math.sin((x + off) * 0.024) * 5);
    c.lineTo(W + 15, H + 9);
    c.fill();
  };
  layer(mix(w.bed, w.water[2], 0.35), 20, 12);
  for (const d of decor) {
    const x = d.x - off + G.hx;
    if (x < -60 || x > W + 60) continue;
    const by = sy + floorAt(x) * PPM + 2;
    if (by < -20 || by > H + 110) continue;
    // only coral holds on to the wall
    const steep = floorAt(x + 9) - floorAt(x - 9) > 0.9;
    if (!steep || d.k < 0.5) plant(c, w, steep ? { ...d, k: d.k * 0.5 } : d, x, by, t);
  }
  c.globalAlpha = 1;
  const g = c.createLinearGradient(0, sy + 60, 0, sy + 1500);
  g.addColorStop(0, mix(w.bed, w.sky[2], 0.24));
  g.addColorStop(0.3, w.bed);
  g.addColorStop(1, mix(w.bed, w.water[2], 0.6));
  layer(g, 0, -8);
  // ledges in the rock
  for (let i = 1; i < 5; i++) {
    c.globalAlpha = 0.13;
    layer("#0c1436", -16 * i * i, -8 - 26 * i);
  }
  c.globalAlpha = 1;
}
function plant(c, w, d, x, by, t) {
  const P = [
    ["#3f6f7a", "#4d5a86"],
    ["#4d7f4c", "#6d6a3c"],
    ["#5b8f9a", "#7f93b5"],
    ["#e0708a", "#f0a35c"],
    ["#5a4f9a", "#3f7fa0"],
    ["#b06a9c", "#4f8f7c"],
    ["#3f7080", "#5a7a72"],
    ["#4a7fb0", "#6fa8b8"],
  ][S.loc];
  c.strokeStyle = c.fillStyle = P[d.k > 0.5 ? 1 : 0];
  c.globalAlpha = 0.85;
  if (d.k < 0.55) {
    if (S.loc >= 3 && d.k < 0.3) {
      c.lineWidth = 6;
      c.lineCap = "round";
      for (let a = -1; a <= 1; a++) {
        c.beginPath();
        c.moveTo(x, by);
        c.quadraticCurveTo(
          x + a * 8,
          by - 14 - d.h * 14,
          x + a * (13 + d.h * 6),
          by - 24 - d.h * 24 + Math.abs(a) * 6,
        );
        c.stroke();
      }
      if (S.loc === 5) {
        c.fillStyle = "#ffd3ea";
        c.beginPath();
        c.arc(x, by - 26 - d.h * 24, 3 + Math.sin(t * 2 + d.p), 0, TAU);
        c.fill();
      }
    } else {
      c.lineWidth = 4;
      c.lineCap = "round";
      const h = 30 + d.h * 70;
      c.beginPath();
      c.moveTo(x, by);
      c.bezierCurveTo(
        x + Math.sin(t * 0.7 + d.p) * 7,
        by - h * 0.35,
        x - Math.sin(t * 0.7 + d.p) * 10,
        by - h * 0.7,
        x + Math.sin(t * 0.7 + d.p + 1) * 13,
        by - h,
      );
      c.stroke();
    }
  } else {
    c.fillStyle = mix(w.bed, "#8892b8", 0.12 + d.h * 0.2);
    c.beginPath();
    c.ellipse(x, by + 4, 12 + d.h * 18, 8 + d.h * 12, 0, Math.PI, 0);
    c.fill();
  }
}
// an oar turning in its rowlock
function oar(c, st, col) {
  const [x, y] = LOCK,
    bx = x + st.blade[0],
    by = y + st.blade[1];
  c.globalAlpha = clamp(G.oar * 1.4, 0, 1);
  c.strokeStyle = col;
  c.lineCap = "round";
  c.lineWidth = 2.8;
  c.beginPath();
  c.moveTo(x + st.hand[0], y + st.hand[1]);
  c.lineTo(x, y);
  c.lineTo(bx, by);
  c.stroke();
  c.lineWidth = 6.5;
  c.beginPath();
  c.moveTo(lerp(x, bx, 0.74), lerp(y, by, 0.74));
  c.lineTo(bx, by);
  c.stroke();
  c.globalAlpha = 1;
}
function boat(c, sy, t, wear = S.wear, s = US, bx = G.hx - 78 * s) {
  const by = sy + Math.sin(t * 1.1) * 1.8,
    ro = Math.sin(t * 0.8) * 0.018 - G.vx * 0.35 + (G.mode === "reel" ? 0.03 + G.ten * 0.045 : 0);
  const dip = G.mode === "reel" ? G.ten * 0.5 : G.mode === "bite" ? 0.3 : 0;
  const tip = [lerp(88, 85, G.oar), lerp(-52 + dip * 22, -70, G.oar)],
    co = Math.cos(ro),
    si = Math.sin(ro),
    out = [bx + (tip[0] * co - tip[1] * si) * s, by + (tip[0] * si + tip[1] * co) * s];
  if (by < -130 || by > H + 60) return out;
  const dark = Math.max(G.dim, G.wink || 0),
    lc = LAMP[wear.lamp || "amber"],
    pt = {
      midnight: ["#f4d586", "#365085"],
      red: ["#a8433f", "#7d2f35"],
      teal: ["#2f8a8c", "#1f6170"],
      aurora: [mix("#3f9a86", "#5f7fc4", 0.5 + 0.5 * Math.sin(t * 0.4)), "#4a3f86"],
      pearl: [mix("#f2dde6", "#d8efe6", 0.5 + 0.5 * Math.sin(t * 0.7)), "#a99fbf"],
    }[wear.paint] || ["#8a5f4a", "#643f38"];
  c.save();
  c.translate(bx, by);
  c.rotate(ro);
  c.scale(s, s);
  // glow
  const f = (0.92 + Math.sin(t * 7) * 0.03 + Math.sin(t * 3.1) * 0.04) * (1 - dark),
    lg = c.createRadialGradient(-44, -46, 3, -44, -46, 120);
  lg.addColorStop(0, `rgba(${lc},${0.5 * f})`);
  lg.addColorStop(0.35, `rgba(${lc},${0.16 * (1 - dark)})`);
  lg.addColorStop(1, `rgba(${lc},0)`);
  c.fillStyle = lg;
  c.fillRect(-170, -170, 250, 250);
  // trim behind
  if (wear.trim === "tree") {
    c.fillStyle = "#b5654a";
    c.fillRect(-31, -21, 13, 11);
    c.fillStyle = "#5a3d33";
    c.fillRect(-26, -34, 3, 14);
    c.fillStyle = "#4f8a5b";
    [
      [-25, -42, 10],
      [-31, -36, 7],
      [-18, -37, 7],
    ].forEach((p) => {
      c.beginPath();
      c.arc(...p, 0, TAU);
      c.fill();
    });
    c.fillStyle = "#f7d95a";
    [
      [-28, -40],
      [-20, -44],
      [-22, -35],
      [-32, -35],
    ].forEach((p) => {
      c.beginPath();
      c.arc(p[0], p[1], 2.2, 0, TAU);
      c.fill();
    });
  }
  // lantern pole
  c.strokeStyle = "#3a2a35";
  c.lineWidth = 2.5;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(-52, -8);
  c.lineTo(-52, -58);
  c.quadraticCurveTo(-51, -63, -44, -61);
  c.stroke();
  c.fillStyle = "#3a2a35";
  c.fillRect(-49, -58, 10, 3);
  c.fillRect(-48, -39, 8, 3);
  c.fillStyle = `rgb(${lc})`;
  c.globalAlpha = 1 - dark * 0.8;
  c.beginPath();
  c.roundRect(-49, -55, 10, 16, wear.lamp === "pane" ? 1 : 3);
  c.fill();
  c.fillStyle = "#fffbe8";
  c.beginPath();
  c.ellipse(-44, -46, 2.2, 4.2, 0, 0, TAU);
  c.fill();
  c.globalAlpha = 1;
  if (wear.lamp === "pane") {
    c.lineWidth = 1.2;
    c.strokeRect(-49, -55, 10, 16);
    c.beginPath();
    c.moveTo(-44, -55);
    c.lineTo(-44, -39);
    c.moveTo(-49, -47);
    c.lineTo(-39, -47);
    c.stroke();
  } else if (wear.lamp === "flower") {
    c.fillStyle = "#d98cb8";
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.ellipse(-44 + i * 3.4, -56 + Math.abs(i) * 1.6, 2.8, 6, i * 0.45, 0, TAU);
      c.fill();
    }
  }
  // the oar on the far side, and the person, who leans into each pull
  const seat = (k = G.face) => {
      c.translate(13, 0);
      c.scale(k, 1);
      c.translate(-13, 0);
    },
    st = stroke(),
    lean = calm ? 0 : -st.x * 0.17 * G.oar;
  if (G.oar > 0.03) {
    c.save();
    seat();
    c.translate(-4, -4);
    oar(c, st, "#96704d");
    c.restore();
  }
  c.save();
  // the arms swing right across as they turn round, but nobody is that thin from the front
  seat((G.face < 0 ? -1 : 1) * Math.max(0.86, Math.abs(G.face)));
  c.translate(13, -8);
  c.rotate(lean);
  c.translate(-13, 8);
  c.fillStyle = "#2f3f6e";
  c.beginPath();
  c.moveTo(1, -8);
  c.quadraticCurveTo(-1, -34, 13, -35);
  c.quadraticCurveTo(26, -33, 25, -8);
  c.fill();
  c.fillStyle = "#e3b08f";
  c.beginPath();
  c.arc(14, -41, 7.5, 0, TAU);
  c.fill();
  c.fillStyle = "#d9694f";
  c.beginPath();
  c.moveTo(5, -35);
  c.quadraticCurveTo(14, -30, 23, -35);
  c.lineTo(22, -31);
  c.quadraticCurveTo(14, -27, 5, -31);
  c.fill();
  c.fillStyle = "#d9b765";
  c.beginPath();
  c.ellipse(14, -45, 14, 3.2, -0.06, 0, TAU);
  c.fill();
  c.beginPath();
  c.moveTo(6, -46);
  c.quadraticCurveTo(14, -59, 22, -46);
  c.fill();
  c.restore();
  // the rod, in hand or stood in its holder at the bow
  const put = (a, b) => [lerp(a[0], b[0], G.oar), lerp(a[1], b[1], G.oar)],
    butt = put([20, -17], [59, -12]),
    grip = put([44, -29], [65, -34]);
  c.strokeStyle = wear.rod === "gold" ? "#e3b04b" : "#6b4836";
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(...butt);
  c.lineTo(...grip);
  c.stroke();
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(...grip);
  c.quadraticCurveTo(...put([70, -46 + dip * 2], [71, -52]), tip[0], tip[1]);
  c.stroke();
  // friend
  if (wear.friend === "cat") {
    c.fillStyle = "#e29a52";
    c.strokeStyle = "#e29a52";
    c.beginPath();
    c.ellipse(49, -15, 8, 8.5, 0, 0, TAU);
    c.fill();
    c.beginPath();
    c.arc(52, -26, 6, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(47, -29);
    c.lineTo(47.5, -36);
    c.lineTo(52, -31);
    c.lineTo(56.5, -36);
    c.lineTo(57.5, -28);
    c.fill();
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(43, -11);
    c.quadraticCurveTo(33, -12 + Math.sin(t * 1.3) * 3, 36, -21 + Math.sin(t * 1.3) * 3);
    c.stroke();
    c.fillStyle = "#1a1d38";
    const bl = t % 4.7 < 0.15 ? 0.4 : 1.3;
    c.beginPath();
    c.ellipse(51, -27, 0.9, bl, 0, 0, TAU);
    c.ellipse(55.5, -27, 0.9, bl, 0, 0, TAU);
    c.fill();
  }
  if (wear.friend === "duck") {
    c.fillStyle = "#e8edf5";
    c.beginPath();
    c.ellipse(48, -14, 10, 6.5, -0.1, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(39, -15);
    c.lineTo(34, -21);
    c.lineTo(42, -19);
    c.fill();
    c.fillStyle = "#3f8f78";
    c.beginPath();
    c.arc(55, -23 + Math.sin(t * 1.7) * 0.8, 5, 0, TAU);
    c.fill();
    c.fillStyle = "#f0a94e";
    c.beginPath();
    c.moveTo(59, -24 + Math.sin(t * 1.7) * 0.8);
    c.lineTo(66, -22);
    c.lineTo(59, -20.5);
    c.fill();
    c.fillStyle = "#1a1d38";
    c.beginPath();
    c.arc(56.5, -24.5 + Math.sin(t * 1.7) * 0.8, 1, 0, TAU);
    c.fill();
  }
  if (wear.friend === "owl") {
    // it looks round when something rare is about
    const rare = G.fish.some((o) => o.f.r > 1 || o.lit),
      hx = rare ? 3.4 : Math.sin(t * 0.4) > 0.8 ? -2.6 : 0,
      by2 = Math.sin(t * 1.2) * 0.4;
    c.fillStyle = "#7a6a86";
    c.beginPath();
    c.ellipse(50, -18, 8.5, 11, 0, 0, TAU);
    c.fill();
    c.fillStyle = "#c9bcd0";
    c.beginPath();
    c.ellipse(51, -15, 5, 7.5, 0, 0, TAU);
    c.fill();
    c.fillStyle = "#7a6a86";
    c.beginPath();
    c.arc(50, -30 + by2, 8.2, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(43, -33 + by2);
    c.lineTo(43.5, -41 + by2);
    c.lineTo(49, -37 + by2);
    c.lineTo(51, -37 + by2);
    c.lineTo(56.5, -41 + by2);
    c.lineTo(57, -33 + by2);
    c.fill();
    const wink = t % 5.3 < 0.16;
    for (const x of [-3.6, 3.6]) {
      c.fillStyle = "#fff3cf";
      c.beginPath();
      c.arc(50 + x + hx * 0.5, -30.5 + by2, 3.4, 0, TAU);
      c.fill();
      c.fillStyle = "#1a1d38";
      c.beginPath();
      c.ellipse(50 + x + hx * 0.8, -30.5 + by2, 1.7, wink ? 0.4 : 1.9, 0, 0, TAU);
      c.fill();
    }
    c.fillStyle = "#e0a04e";
    c.beginPath();
    c.moveTo(49 + hx * 0.7, -28.5 + by2);
    c.lineTo(52 + hx * 0.7, -28.5 + by2);
    c.lineTo(50.5 + hx * 0.7, -25 + by2);
    c.fill();
  }
  // hull
  c.fillStyle = pt[0];
  c.beginPath();
  c.moveTo(-66, -13);
  c.quadraticCurveTo(0, -6, 70, -17);
  c.quadraticCurveTo(62, 7, 44, 11);
  c.lineTo(-46, 11);
  c.quadraticCurveTo(-62, 6, -66, -13);
  c.fill();
  c.fillStyle = pt[1];
  c.beginPath();
  c.moveTo(-61, -1);
  c.quadraticCurveTo(0, 5, 63, -3);
  c.quadraticCurveTo(56, 8, 44, 11);
  c.lineTo(-46, 11);
  c.quadraticCurveTo(-57, 7, -61, -1);
  c.fill();
  c.strokeStyle = "#e8d3a6";
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(-66, -13);
  c.quadraticCurveTo(0, -6, 70, -17);
  c.stroke();
  // the near oar, over the side, and the arms
  c.save();
  seat();
  oar(c, st, "#c79a68");
  const at = [LOCK[0] + st.hand[0], LOCK[1] + st.hand[1]],
    arm = (sx, sy, hx, hy, bend, sleeve) => {
      c.strokeStyle = sleeve;
      c.lineWidth = 6;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(sx, sy);
      c.quadraticCurveTo((sx + hx) / 2, (sy + hy) / 2 + bend, hx, hy);
      c.stroke();
      c.fillStyle = "#e3b08f";
      c.beginPath();
      c.arc(hx + 1, hy - 1, 3.3, 0, TAU);
      c.fill();
    },
    // the shoulder goes with the lean
    sh = 17 + Math.sin(lean) * 19;
  if (G.oar > 0.03) {
    c.globalAlpha = G.oar;
    arm(sh + 1, -29, at[0] - 4, at[1] - 4, 5 + st.x * 2, "#26345d");
    c.globalAlpha = 1;
  }
  const hand = put([30, -21], at);
  arm(sh, -27, hand[0], hand[1], (4 + st.x * 3) * G.oar, "#2f3f6e");
  c.restore();
  if (wear.trim === "bell") {
    c.strokeStyle = "#3a2a35";
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-58, -13);
    c.lineTo(-62, -34);
    c.quadraticCurveTo(-64, -41, -72, -39);
    c.stroke();
    c.save();
    c.translate(-72, -37);
    c.rotate(Math.sin(t * 1.6) * 0.16);
    c.translate(0, 9);
    c.scale(19, 19);
    drawRelic(c, "r_bell");
    c.restore();
  }
  if (wear.trim === "flag") {
    c.strokeStyle = "#3a2a35";
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-52, -58);
    c.lineTo(-52, -96);
    c.stroke();
    const f1 = Math.sin(t * 2.2) * 3,
      f2 = Math.sin(t * 2.2 + 1) * 3;
    c.fillStyle = "#31437c";
    c.beginPath();
    c.moveTo(-52, -96);
    c.quadraticCurveTo(-68, -99 + f1, -86, -94 + f2);
    c.lineTo(-86, -71 + f2);
    c.quadraticCurveTo(-68, -76 + f1, -52, -72);
    c.fill();
    c.fillStyle = "#f6e3a8";
    c.beginPath();
    c.arc(-69, -90 + f1 * 0.6, 3.6, 0, TAU);
    c.fill();
    c.beginPath();
    c.arc(-69, -80 + f1 * 0.6, 3.6, 0, TAU);
    c.fill();
  }
  if (wear.trim === "celest") {
    // little stars from bow to stern, each turning on its own
    for (let i = 0; i < 7; i++) {
      const u = i / 6,
        x = lerp(-58, 63, u),
        y = -15 + Math.sin(u * Math.PI) * 6 - u * 2,
        k = 2.6 + 0.8 * Math.sin(t * 1.6 + i * 2.1);
      c.fillStyle = i % 2 ? "#fff3c4" : "#d6e0ff";
      c.globalAlpha = 0.75 + 0.25 * Math.sin(t * 2.3 + i);
      c.beginPath();
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4 + t * 0.4 + i,
          r = j % 2 ? k * 0.4 : k;
        j ? c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : c.moveTo(x + r * Math.cos(a), y + r * Math.sin(a));
      }
      c.fill();
    }
    c.globalAlpha = 1;
  }
  if (wear.trim === "bunting") {
    c.strokeStyle = "#1a1d3888";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-52, -58);
    c.quadraticCurveTo(-10, -60, 14, -59);
    c.moveTo(-64, -12);
    c.quadraticCurveTo(0, 2, 68, -16);
    c.stroke();
    for (let i = 0; i < 9; i++) {
      const u = i / 8,
        x = lerp(-60, 65, u),
        y = -12 + Math.sin(u * Math.PI) * 8 - u * 3;
      c.fillStyle = ["#ffd98a", "#ff9fae", "#9ff0d0"][i % 3];
      c.globalAlpha = 0.65 + 0.35 * Math.sin(t * 2 + i * 1.7);
      c.beginPath();
      c.arc(x, y, 2.6, 0, TAU);
      c.fill();
      c.globalAlpha *= 0.3;
      c.beginPath();
      c.arc(x, y, 6, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  c.restore();
  return out;
}
function friends(c, sy, t) {
  const x = W * 0.89 + (G.pals || 0),
    y = sy - 1 + Math.sin(t * 1.05 + 2) * 1.3;
  c.save();
  c.translate(x, y);
  c.scale(0.5 * US, 0.5 * US);
  c.rotate(Math.sin(t * 0.7) * 0.02);
  const g = c.createRadialGradient(0, -40, 3, 0, -40, 90);
  g.addColorStop(0, "rgba(255,205,120,.5)");
  g.addColorStop(1, "rgba(255,205,120,0)");
  c.fillStyle = g;
  c.globalAlpha = 1 - G.dim;
  c.fillRect(-90, -130, 180, 180);
  c.globalAlpha = 1;
  [
    [-20, "#7d4f73", "#e9e3da"],
    [24, "#3f6f6a", "#5a4636"],
  ].forEach((p) => {
    c.fillStyle = p[1];
    c.beginPath();
    c.moveTo(p[0] - 12, -6);
    c.quadraticCurveTo(p[0] - 12, -33, p[0], -34);
    c.quadraticCurveTo(p[0] + 12, -33, p[0] + 12, -6);
    c.fill();
    c.fillStyle = "#e3b08f";
    c.beginPath();
    c.arc(p[0], -40, 7.5, 0, TAU);
    c.fill();
    c.fillStyle = p[2];
    c.beginPath();
    c.arc(p[0], -42.5, 7.6, Math.PI, 0);
    c.fill();
  });
  c.fillStyle = "#3a2a35";
  c.fillRect(-3, -58, 9, 3);
  c.fillStyle = mix("#ffcd78", "#5a4a4a", G.dim);
  c.fillRect(-2, -55, 7, 13);
  c.strokeStyle = "#3a2a35";
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(1.5, -58);
  c.lineTo(1.5, -66);
  c.lineTo(-10, -30);
  c.stroke();
  c.fillStyle = "#eef4f7";
  c.fillRect(10, -22, 14, 10);
  c.fillStyle = "#4f6a94";
  c.beginPath();
  c.moveTo(-62, -12);
  c.quadraticCurveTo(0, -5, 62, -14);
  c.quadraticCurveTo(54, 9, 40, 10);
  c.lineTo(-42, 10);
  c.quadraticCurveTo(-56, 6, -62, -12);
  c.fill();
  c.strokeStyle = "#dfe7f0";
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(-62, -12);
  c.quadraticCurveTo(0, -5, 62, -14);
  c.stroke();
  c.restore();
}
function weather(c, sy, t, off) {
  const a = G.wxA;
  if (a < 0.02) return;
  const k = G.wxK;
  if (k === "rain" && sy > 0) {
    c.strokeStyle = "#cfdcf6";
    c.lineWidth = 1.1;
    c.globalAlpha = 0.36 * a;
    c.beginPath();
    for (let i = 0; i < 70; i++) {
      const x = wrap(i * 71.3 - t * 40 - off, W + 40),
        y = (i * 131.7 + t * 520) % sy;
      c.moveTo(x, y);
      c.lineTo(x - 3, y + 13);
    }
    c.stroke();
    for (let i = 0; i < 12; i++) {
      const p = (t * 1.3 + i * 0.37) % 1,
        x = wrap(i * 97 + Math.floor(t * 1.3 + i * 0.37) * 61 - off, W);
      c.globalAlpha = (1 - p) * 0.5 * a;
      c.beginPath();
      c.ellipse(x, sy + 4, p * 13, p * 2.5, 0, 0, TAU);
      c.stroke();
    }
  }
  if (k === "mist" && sy > -60) {
    for (let i = 0; i < 7; i++) {
      const x = wrap(i * 140 + t * (6 + (i % 3) * 3) - off * 0.8, W + 320) - 160,
        y = sy - 8 - (i % 4) * 22;
      const g = c.createRadialGradient(0, 0, 5, 0, 0, 150);
      g.addColorStop(0, "rgba(222,232,240,.34)");
      g.addColorStop(1, "rgba(222,232,240,0)");
      c.save();
      c.translate(x, y);
      c.scale(1, 0.2);
      c.globalAlpha = a;
      c.fillStyle = g;
      c.fillRect(-150, -150, 300, 300);
      c.restore();
    }
  }
  c.globalAlpha = 1;
}

// Preview the same boat on the current water without changing the saved decorations.
function previewBoat(canvas, wear, t) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  if (canvas.width !== Math.round(w * DPR) || canvas.height !== Math.round(h * DPR)) {
    canvas.width = Math.round(w * DPR);
    canvas.height = Math.round(h * DPR);
  } else if (calm && canvas.dataset.drawn) return;
  if (calm) canvas.dataset.drawn = "1";
  const c = canvas.getContext("2d"),
    y = h * 0.77,
    scale = Math.min(w / 205, h / (wear.trim === "flag" ? 138 : 105)),
    water = WATERS[S.loc];
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  const sky = c.createLinearGradient(0, 0, 0, y);
  sky.addColorStop(0, water.sky[0]);
  sky.addColorStop(0.58, water.sky[1]);
  sky.addColorStop(1, water.sky[2]);
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#fff7db";
  for (let i = 0; i < 38; i++) {
    c.globalAlpha = 0.5 + 0.35 * Math.sin(t + i * 19);
    c.fillRect((i * 73.3) % w, (i * 37.2) % (y * 0.7), 1.4, 1.4);
  }
  c.globalAlpha = 1;
  c.beginPath();
  c.arc(w * 0.87, y * 0.28, h * 0.087, 0, TAU);
  c.fill();
  c.drawImage(shore, -w * 0.25, 0, w * 1.5, y + 2);
  c.fillStyle = water.water[0];
  c.fillRect(0, y, w, h - y);
  boat(c, y, t, wear, scale, w / 2);
  c.fillStyle = "#f9efcb66";
  for (let i = 0; i < 22; i++) {
    const x = (i * 61.7) % w, v = (i * 0.38) % 1;
    if (Math.abs(x - w / 2) < 70 * scale && v < 0.55) continue;
    c.fillRect(x + Math.sin(t + i) * 4, y + 2 + v * (h - y - 3), 5 + (i % 4) * 3, 1.3);
  }
}

export { render, boat, previewBoat, LAMP };

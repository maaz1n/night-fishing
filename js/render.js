import { LEGENDS } from "./legends.js";
import { PPM, WATERS, FERRY_STOPS, styleOf } from "./data.js";
import { S, G } from "./state.js";
import { clamp, lerp, TAU, mix, calm, rng } from "./util.js";
import { blend } from "./tank-brush.js";
import { drawFaded, drawFaint, drawFish, faint, layOut, mouth, hangs, longOf } from "./fish.js";
import { dressed } from "./looks.js";
import { drawTurning, freshen, turning } from "./turn.js";
import { drawRelic } from "./relics.js";
import { drawLure } from "./lures.js";
import { lanternGlow, lanternPole, lemonTree, flag, stringLights, starRope } from "./boat-art.js";
import {
  cx,
  W,
  H,
  DPR,
  SURF,
  US,
  bg,
  shore,
  stars,
  START,
  offset,
  adrift,
  floorAt,
} from "./scene.js";
import { LOCK, stroke, bump, BANDS, stands, lampR, snapAt, slackAt, sign, slipsAt } from "./game.js";
import { HANG, POOL, beam } from "./voyage.js";
import { moonBeams, moonPath, wave } from "./moonbeams.js";
import { northern, LOW, rainClouds } from "./skies.js";
import { passFar, passUnder, passSurface } from "./passing-art.js";
import { heave } from "./passing.js";
import { REST, drawCompanion } from "./companion-art.js";
import { posed } from "./companion.js";
import { auroraFar, auroraWall } from "./aurora.js";
import { bayBed, bayFar } from "./bay.js";
import { cityBed, cityFar } from "./city.js";
import { coveBed, coveFar } from "./cove.js";
import { deepFar, deepWall } from "./deep.js";
import { lakeFar, lakeBed } from "./lake.js";
import { aboveMud, marshBed, marshFar } from "./marsh.js";
import { reefFar, reefWall } from "./reef.js";
import { drawProwler, drawVeteran, lampGlow } from "./myth-art.js";
import { disguised, paintHidden } from "./prowl.js";
import { guest } from "./myths.js";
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
const SHAFT = 460; // how far down moonlight reaches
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
// The pictures of those on their way round. Without the graphics chip, how many milliseconds a frame may
// spend on new ones, and how fine they are. They are only seen for a moment, so they need not be as sharp as the rest.
const bent = new Map(),
  SPARE = 3,
  ROUGH = 0.7;
// These two are drawn in a way of their own.
const ownWay = (o) => (o.f.id === "follower" && o.st !== "hooked") || o.f.id === "gotaway";
// How one looks in the water `w`: a dark shape (`shape`, `under` strong) with some of its own colors showing
// over it (`fish`, `over`)
function looksOf(o, w) {
  const hooked = o.st === "hooked",
    li = hooked ? 1 : light(o.d, o.x),
    kn = o.f.relic || !!S.sp[o.f.id],
    dress = dressed(o, o.f, o.look),
    own = hooked && G.shut > 0.5 ? shutIn(dress) : dress,
    // Those that face us never turn, and one on the line goes where that takes it.
    head = hooked ? null : o.head,
    round = head != null && turning(head, o.tail),
    T = o.beat ?? o.p,
    dm = G.mode === "reel" && !hooked ? 0.4 : 1,
    hid = o.cover || 0,
    dk = S.loc === 4 && !hooked && !guest(o) ? clamp(li * 2.4, 0, 1) : 1,
    under = o.a * dm * dk * lerp(1, 0.3, hid),
    col = mix(w.sil, w.silD, clamp(o.d / 14, 0, 1)),
    lit = hooked
      ? kn
        ? 1
        : 0.75
      : o.lit
        ? 0.92
        : kn
          ? clamp(0.25 + li * 0.7, 0, 0.95)
          : clamp((li - 0.45) * 0.7, 0, 0.4),
    ca = o.a * dm * lit,
    over = hid
      ? ca * lerp(1, 0.12, hid)
      : dk < 1
        ? Math.max(ca * dk, o.f.o.glow ? 0.2 * o.a * dm : 0)
        : ca,
    L = longOf(o);
  return {
    own, head, round, T, dm, dk, under, over, col,
    shape: faint(own, L, T, "flat", col, o.pose, under),
    fish: faint(own, L, T, "color", null, o.pose, over),
  };
}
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
    const wet = G.wxK === "rain" ? G.wxA : 0;
    c.save();
    c.translate(0, -cam);
    if (wet > 0.01) rainClouds(c, S.loc, W, SURF, DPR, t, wet);
    c.restore();
    const land = W * 0.5 * (G.at - START);
    c.drawImage(shore, -W * 0.25 - land, -cam, W * 1.5, SURF + 4);
    c.save();
    c.translate(0, -cam);
    northern(c, S.loc, W, SURF, t, 1 - wet * 0.8);
    c.restore();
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
  if (sy > -SHAFT) {
    c.save();
    c.beginPath();
    c.rect(0, Math.max(0, sy), W, H);
    c.clip();
    const strength = G.wxK === "rain" ? 1 - G.wxA * 0.6 : 1;
    moonBeams(c, S.loc, G.moonX, sy, { t, u: US, tall: SHAFT, strength, off });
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
  if (S.loc === 6) cityFar(c, off);
  if (S.loc === 7) auroraFar(c, sy, t, off);
  if (FERRY_STOPS.includes(S.loc)) wayBack(c, sy, t);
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
  else if (S.loc === 6) cityBed(c, sy, t, off);
  else if (S.loc === 7) auroraWall(c, sy, t, off);
  hanging(c, sy, t);
  // hook light
  const hy =
    sy +
    G.hook * PPM +
    (G.nib > 0 ? Math.sin(G.nib * Math.PI) * 6 : 0) +
    (G.mode === "bite" ? 16 + Math.sin(t * 22) * 4 : 0);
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
  const inView = G.fish.filter((o) => {
      const y = sy + o.d * PPM,
        L = longOf(o);
      return y >= -L && y <= H + L && o.x >= -L && o.x <= W + L && !disguised(o);
    }),
    looks = new Map(inView.filter((o) => !ownWay(o)).map((o) => [o, looksOf(o, w)]));
  const painted = layOut([...looks.values()].filter((q) => !q.round).flatMap((q) => [q.shape, q.fish]), DPR, true);
  freshen(
    bent,
    [...looks]
      .filter(([o, q]) => q.round && o.f.form !== "ray" && Math.max(q.under, q.over) > 0.02)
      .map(([o, q]) => ({
        who: o, f: q.own, L: longOf(o), t: q.T, pose: o.pose, head: q.head, tail: o.tail, seen: true,
        col: q.under > 0.02 ? q.col : null,
      })),
    DPR,
    // not in the same frame as the faint ones, if that can be helped
    { spare: SPARE, fresh: painted ? 40 : 20, rough: ROUGH },
  );
  for (const o of inView) {
    const y = sy + o.d * PPM,
      L = longOf(o),
      look = looks.get(o),
      own = look ? look.own : dressed(o, o.f, o.look);
    c.save();
    c.translate(o.x, y);
    if (o.rot) c.rotate(o.rot);
    if (o.f.id === "follower" && o.st !== "hooked") {
      c.scale(o.head === undefined ? o.dir : Math.cos(o.head), 1);
      drawProwler(c, L, DPR, o, (q, mode, color) => drawFish(q, own, L, o.beat ?? o.p, mode, color, o.pose));
      c.restore();
      continue;
    }
    if (o.f.id === "gotaway") {
      const T = o.beat ?? o.p,
        head = o.head ?? (o.dir > 0 ? 0 : Math.PI);
      drawVeteran(
        c, L, DPR, o,
        (q, l, mode, color, part) => drawFish(q, own, l, T, mode, color, part ? { ...o.pose, part } : o.pose),
        (q, paint) => drawTurning(q, own, L, T, o.pose, head, o.tail ?? head, DPR, { over: 1, paint }),
      );
      c.restore();
      continue;
    }
    const { head, round, T } = look,
      face = head == null ? o.dir : Math.cos(head);
    if (!round && face < 0) c.scale(-1, 1);
    if (o.st === "hooked") {
      const z = 1 + G.swell * 0.38;
      c.scale(
        z,
        G.ph === "beat"
          ? z * (1 - 0.16 * Math.sin(clamp(G.phT / styleOf(o.f).len, 0, 1) * Math.PI))
          : z,
      );
    }
    if (o.legend && o.keen > 0) {
      // it only shines while it is taking an interest, so the light says it is working, not where it is
      c.globalAlpha = (0.75 + 0.15 * Math.sin(t * 2)) * o.keen;
      const q = c.createRadialGradient(0, 0, 4, 0, 0, L * 0.8);
      q.addColorStop(0, "#fff3c8");
      q.addColorStop(1, "rgba(255,243,200,0)");
      c.fillStyle = q;
      c.fillRect(-L, -L, L * 2, L * 2);
    }
    const { under, over, col, dm, dk } = look;
    if (round) {
      if (Math.max(under, over) > 0.02)
        drawTurning(c, own, L, T, o.pose, head, o.tail, DPR, { col, under, over }, bent.get(o));
      // what else is drawn on it goes round with it
      c.scale(Math.sign(face) * Math.max(0.05, Math.abs(face)), 1);
    } else {
      drawFaint(c, look.shape);
      drawFaint(c, look.fish);
    }
    if (o.f.hid && o.st !== "hooked") shimmer(c, o, L, t);
    if (o.f.id === "traveller") {
      c.globalAlpha = o.a * dm;
      lampGlow(c, L, t);
    }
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
                : LEGENDS[o.f.o.fine]?.eye || [0.31, -(o.f.o.h || 0.2) * 0.24];
      c.beginPath();
      c.arc(ey[0] * L, ey[1] * L, 1.9, 0, TAU);
      c.fill();
    }
    c.restore();
  }
  if (S.loc === 1) reeds(c, sy, t);
  if (FERRY_STOPS.includes(S.loc)) wayFront(c, sy, t);
  paintHidden(c, DPR);
  if (G.dim > 0.01) {
    c.fillStyle = "#070b22";
    c.globalAlpha = G.dim * 0.42;
    c.fillRect(0, 0, W, H);
    c.globalAlpha = 1;
    shoal(c, sy, t);
  }
  // line & hook
  passSurface(c, sy, t);
  const b = boat(c, sy - heave(), t, S.wear, US, undefined, posed());
  if (G.landing) swingIn(c, G.landing, b, sy, t);
  if (G.hook > 0) {
    const tn = G.mode === "reel" ? G.ten : 0.4;
    c.strokeStyle = tn > 0.86 ? "#ff9d8e" : "rgba(240,246,255,.75)";
    c.lineWidth = tn > 0.86 ? 1.8 : 1.2;
    c.beginPath();
    c.moveTo(b[0], b[1]);
    // where the line ends: at the fish, or springing back from where the fish had it
    const ex = G.hk + (G.mode === "reel" ? G.jx || 0 : G.flingX),
      ey = hy - (G.mode === "reel" ? G.air * PPM : G.flingY + Math.sin(G.recoil * Math.PI) * 34);
    if (G.mode === "reel") {
      const sl = clamp((0.42 - tn) / 0.42, 0, 1),
        dy = ey - b[1],
        // a tight line shivers with the fish's tail, even when the rod is out of sight
        hum = calm || !G.cur ? 0 : Math.sin(G.cur.beat * 12) * 5 * G.cur.pow * clamp((tn - 0.3) * 2, 0, 1);
      c.bezierCurveTo(
        lerp(b[0], ex, 0.33) + sl * 46 * Math.sin(t * 1.6) + hum,
        b[1] + dy * (0.33 + sl * 0.2),
        lerp(b[0], ex, 0.7) - sl * 54 - hum,
        b[1] + dy * (0.7 + sl * 0.25),
        ex + (tn > 0.86 ? Math.sin(t * 60) * 1.2 : 0),
        ey,
      );
    } else if (G.snapped) {
      // what is left of the line flies back towards the rod
      const u = calm ? 1 : Math.min(1, G.snapT / 0.4),
        k = lerp(0.9, 0.45, u * (2 - u)),
        whip = Math.sin(G.snapT * 34) * 22 * (1 - u) + Math.sin(t * 9) * 8,
        y = b[1] + (ey - b[1]) * k;
      c.bezierCurveTo(
        lerp(b[0], ex, 0.2) - whip * 1.2,
        lerp(b[1], y, 0.35),
        lerp(b[0], ex, k * 0.7) + whip * 1.6,
        lerp(b[1], y, 0.7),
        lerp(b[0], ex, k) + whip,
        y,
      );
    } else c.quadraticCurveTo(lerp(b[0], ex, 0.7), lerp(b[1], ey, 0.35), ex, ey - 9);
    c.stroke();
    if (G.mode !== "reel" && !G.snapped) {
      if (S.wear.bait) {
        // the lure sits just above the hook, and swings a little as the line moves
        c.save();
        c.translate(ex, ey - 23);
        c.rotate(clamp((G.hk - G.hx) * 0.002 + (G.mode === "lower" ? Math.sin(t * 5) * 0.08 : 0), -0.3, 0.3));
        drawLure(c, S.wear.bait, 20, t);
        c.restore();
      } else {
        c.fillStyle = "#ffe9ad";
        c.beginPath();
        c.arc(ex, ey - 6, 4.2, 0, TAU);
        c.fill();
      }
      c.strokeStyle = "#dfe7f7";
      c.lineWidth = 1.9;
      c.beginPath();
      c.moveTo(ex, ey - 2);
      c.lineTo(ex, ey + 5);
      c.arc(ex - 3.5, ey + 5, 3.5, 0, Math.PI * 0.95);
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
    if (FERRY_STOPS.includes(S.loc) && G.mode === "wait") wayRing(c, ex, hy);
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
    c.fillStyle = "#ffd664";
    for (const x of [-8, -4, 0]) {
      c.beginPath();
      c.arc(x, 0, 2.7, 0, TAU);
      c.fill();
    }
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
// The fish comes up out of the water on the end of the line, and swings in towards the boat
function swingIn(c, q, b, sy, t) {
  const u = Math.min(1, q.t / q.long),
    L = q.size,
    up = Math.min(1, u / 0.6),
    // over a little too far, and back
    lift = 1 + 1.9 * Math.pow(up - 1, 3) + 0.9 * Math.pow(up - 1, 2),
    over = u * u * (3 - 2 * u),
    sway = Math.sin(q.t * 7) * (1 - u * 0.6),
    x = lerp(q.from, b[0] - 3, over) + sway * 5,
    y = sy + lerp(14, -clamp(18 + L * 0.42, 32, 68), lift),
    [mx, my] = mouth(q.f),
    hang = hangs(q.f) ? 0 : -1.4 * q.dir,
    // it thrashes, less and less
    rot = lerp(q.rot, hang, Math.min(1, u * 3)) + sway * 0.16 + Math.sin(q.t * 23) * 0.13 * (1 - u);
  q.x = x;
  q.y = y - sy;
  // One with some news is taken off the line here and held up. See js/reveal.js.
  const held = q.news && (q.show || q.cut != null) ? q.t - q.long : -1;
  if (held > 0.15) return;
  if (held < 0) {
    // where its middle is
    const a = -mx * L * q.dir,
      b = -my * L;
    q.at = { x: x + a * Math.cos(rot) - b * Math.sin(rot), y: y + a * Math.sin(rot) + b * Math.cos(rot), rot };
  }
  c.save();
  c.globalAlpha = held < 0 ? q.a : 1 - held / 0.15;
  c.strokeStyle = "rgba(240,246,255,.75)";
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(b[0], b[1]);
  c.lineTo(x, y);
  c.stroke();
  if (held >= 0) return c.restore();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(q.dir, 1);
  c.translate(-mx * L, -my * L);
  drawFaded(c, DPR, q.f, L, q.beat, "color", null, { power: 1.1 - 0.6 * u, turn: 0, gulp: 0.5, blink: 0 }, q.a);
  c.restore();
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
const SHUT = new WeakMap();
const shutIn = (f) => {
  if (f.form !== "turtle") return f;
  if (!SHUT.has(f)) SHUT.set(f, { ...f, o: { ...f.o, shut: 1 } });
  return SHUT.get(f);
};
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
  // how well it is hooked: a mark goes out each time the hook slips
  const slips = G.cur ? slipsAt() : 0;
  for (let i = 0; i < slips; i++) {
    const mx = x + (i - (slips - 1) / 2) * Math.min(15, 66 / slips),
      my = y + r * 0.84;
    c.beginPath();
    c.arc(mx, my, 4.5, 0, TAU);
    c.fillStyle = i < slips - G.slips ? "#f6e3a8" : "rgba(12,18,48,.72)";
    c.fill();
    c.lineWidth = 1.6;
    c.strokeStyle = i < slips - G.slips ? "#141c3d" : "#8f9ac4";
    c.stroke();
  }
  const { k: nx, a: plain } = sign() || {};
  if (plain > 0.01) {
    // a fish that leaps goes up past the gauge, so its sign is underneath
    const sy = nx === "leap" ? y + r + 27 : y - r - 27,
      on = !!G.ph,
      pull = nx === "rush" || nx === "dig" || nx === "ink";
    c.save();
    c.globalAlpha = plain;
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
    } else if (nx === "leap") {
      c.moveTo(x - 9, sy + 6);
      c.quadraticCurveTo(x - 1, sy - 17, x + 7, sy + 5);
      c.moveTo(x + 1, sy + 2);
      c.lineTo(x + 7, sy + 6);
      c.lineTo(x + 10, sy - 1);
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
const wrap = (x, n) => ((x % n) + n) % n;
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
  moonPath(c, S.loc, G.moonX, sy, { t, u: US, off });
  c.globalAlpha = 1;
  if (FERRY_STOPS.includes(S.loc)) wayTop(c, sy, t);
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
// The reeds that fish hide in. Each stand is laid out once from its number, so it is the same stand
// every time the boat rows past: thick in the middle and thinning to the edges, most stems up through
// the surface and some still growing, with a few narrow leaves rising off them. The back ones are dimmer.
const STANDS = new Map();
function standOf(k) {
  let s = STANDS.get(k);
  if (s) return s;
  const rand = rng(7919 + k * 131),
    stem = (back, i) => {
      const short = rand() < (back ? 0.2 : 0.32),
        blades = [];
      for (let n = short || rand() < 0.45 ? 0 : rand() < 0.75 ? 1 : 2; n > 0; n--)
        blades.push({
          at: 0.2 + rand() * (short ? 0.4 : 0.65),
          side: rand() < 0.5 ? -1 : 1,
          long: 26 + rand() * 30,
          p: rand() * TAU,
        });
      return {
        back,
        dx: (rand() + rand() - 1) * (back ? 54 : 44),
        w: back ? 2 + rand() * 1.8 : 2.8 + rand() * 2.6,
        // how far a short one reaches above the mud, in metres
        rise: short ? 3 + rand() * 9 : 0,
        lean: (rand() - 0.5) * (short ? 26 : 12),
        tone: i % 4 === 1 ? 1 : 0,
        p: rand() * TAU,
        blades,
      };
    };
  s = [...Array.from({ length: 7 }, (_, i) => stem(true, i)), ...Array.from({ length: 11 }, (_, i) => stem(false, i))];
  STANDS.set(k, s);
  return s;
}
function reeds(c, sy, t) {
  const top = Math.max(-20, sy - 2),
    shade = (stops) => {
      const g = c.createLinearGradient(0, sy, 0, sy + 820);
      stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color));
      return g;
    },
    deep = WATERS[1].water[1],
    // front stems, the lighter front stems, the back stems, and the blades
    paint = [
      shade(["#5c9668", "#2f6a54", "#1d4a42"]),
      shade(["#7dae68", "#3f7a5a", "#2d6350"]),
      shade([blend("#4a8460", deep, 0.45), blend("#2f6a54", deep, 0.5), blend("#1d4a42", deep, 0.55)]),
      shade(["#78aa6a", "#3b7656", "#24564a"]),
    ],
    u = G.rus;
  stands().forEach(({ x: sx, k }) => {
    const astir = u && u.k === k,
      // where the rustle is, how far it has stirred (easing in, and out in its last second), and how
      // hard it is pushing in this burst. Without motion it only parts the reeds.
      cx = sx + ((astir && u.px) || 0),
      rise = astir ? Math.min(1, (u.age || 0) / 0.35, u.l) : 0,
      hit = astir && !calm ? (u.hit || 0) ** 1.4 : 0,
      // how far the rustle moves a stem at x, at a height on the screen: away from it, and in a burst
      // back and forth as well
      stir = (x, y, i) => {
        if (!rise) return 0;
        const side = x - cx,
          near = Math.exp(-((((y - sy) / PPM - u.d) / 1.7) ** 2) / 2);
        return (
          near *
          rise *
          ((side / 26) * Math.exp(-((side / 26) ** 2) / 2) * (4.5 + 4 * hit) +
            Math.exp(-((side / 40) ** 2) / 2) * Math.sin(t * 19 + i * 1.7) * 5.5 * hit)
        );
      };
    if (rise) {
      const gy = sy + u.d * PPM,
        r = 62 * (1 + 0.12 * hit),
        q = c.createRadialGradient(cx, gy, 4, cx, gy, r);
      q.addColorStop(0, "rgba(240,232,150,.36)");
      q.addColorStop(1, "rgba(240,232,150,0)");
      c.fillStyle = q;
      c.globalAlpha = rise * (0.75 + 0.25 * hit);
      c.fillRect(cx - r, gy - r, r * 2, r * 2);
      c.globalAlpha = 1;
    }
    c.save();
    aboveMud(c, sy, sx - 110, sx + 110);
    standOf(k).forEach((o, i) => {
      const bx = sx + o.dx,
        floor = floorAt(bx),
        bot = Math.min(H + 20, sy + floor * PPM + 22),
        tip = o.rise && floor - o.rise > 1.5 ? sy + (floor - o.rise) * PPM : top;
      if (bot < top || tip >= bot) return;
      const mud = sy + floor * PPM,
        // where the stem is at a height on the screen: planted in the mud, swaying more higher up, and
        // pushed about where something rustles
        at = (y) => {
          const d = (y - sy) / PPM,
            up = clamp((mud - y) / 240, 0, 1),
            q = clamp((mud - y) / (mud - tip), 0, 1);
          return bx + Math.sin(d * 0.42 + t * 0.7 + o.p) * 4.5 * up + o.lean * q * q + stir(bx, y, i);
        },
        // full stems narrow a little upwards, and those still growing come to a point
        wide = (y) => {
          const q = clamp((mud - y) / (mud - tip), 0, 1);
          return o.w * (o.rise ? (1 - q) ** 0.6 : 1 - q * 0.3);
        },
        ys = [];
      for (let y = tip; ; y += rise && Math.abs((y - sy) / PPM - u.d) < 5 ? 14 : 30) {
        ys.push(Math.min(y, bot));
        if (y >= bot) break;
      }
      c.fillStyle = paint[o.back ? 2 : o.tone];
      c.beginPath();
      ys.forEach((y, n) => (n ? c.lineTo : c.moveTo).call(c, at(y) - wide(y) / 2, y));
      for (let n = ys.length - 1; n >= 0; n--) c.lineTo(at(ys[n]) + wide(ys[n]) / 2, ys[n]);
      c.fill();
      if (!o.back) {
        // moonlight down one side, and the joints in the stem
        c.strokeStyle = "rgba(214,236,190,.16)";
        c.lineWidth = 1;
        c.beginPath();
        ys.forEach((y, n) => (n ? c.lineTo : c.moveTo).call(c, at(y) + wide(y) * 0.22, y));
        c.stroke();
        c.strokeStyle = "rgba(8,30,28,.32)";
        c.beginPath();
        for (let y = mud - 46 - (i % 3) * 13; y > tip + 12; y -= 64 + (i % 4) * 9) {
          if (y > bot) continue;
          const x = at(y),
            h = wide(y) / 2 + 0.6;
          c.moveTo(x - h, y);
          c.lineTo(x + h, y + 1.4);
        }
        c.stroke();
      }
      // leaves, narrow, rising beside the stem and leaning out at the tip
      c.fillStyle = paint[o.back ? 2 : o.tone];
      for (const b of o.blades) {
        const y = mud - (mud - tip) * b.at;
        if (y < top - 40 || y > bot) continue;
        const x = at(y),
          bw = Math.max(1.1, wide(y) * 0.45),
          ex = x + b.side * b.long * 0.5 + Math.sin(t * 0.9 + b.p) * 3 + stir(bx, y - b.long, i + 3) * 0.8,
          ey = y - b.long;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + b.side * b.long * 0.08, y - b.long * 0.6, ex, ey);
        c.quadraticCurveTo(x + b.side * (b.long * 0.08 - bw * 2.2), y - b.long * 0.55, x - b.side * bw, y - bw * 3);
        c.fill();
      }
    });
    c.restore();
  });
  c.globalAlpha = 1;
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
// pose: how the companion sits. In a picture it is always at rest
function boat(c, sy, t, wear = S.wear, s = US, bx = G.hx - 78 * s, pose = REST) {
  const by = sy + Math.sin(t * 1.1) * 1.8,
    ro = Math.sin(t * 0.8) * 0.018 - G.vx * 0.35 + G.work * 0.03 + G.bend * 0.045;
  // the further the rod bends, the higher the angler lifts it
  const load = G.bend,
    up = G.heft,
    tip = [lerp(88 - load * 5 - up * 12, 85, G.oar), lerp(-52 + load * 30 - up * 42, -70, G.oar)],
    co = Math.cos(ro),
    si = Math.sin(ro),
    out = [bx + (tip[0] * co - tip[1] * si) * s, by + (tip[0] * si + tip[1] * co) * s];
  if (by < -130 || by > H + 60) return out;
  const dark = Math.max(G.dim, G.wink || 0),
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
  lanternGlow(c, wear.lamp, t, dark);
  if (wear.trim === "tree") lemonTree(c, t);
  lanternPole(c, wear.lamp, t, dark, ro);
  // the oar on the far side, and the person, who leans into each pull
  const seat = (k = G.face) => {
      c.translate(13, 0);
      c.scale(k, 1);
      c.translate(-13, 0);
    },
    st = stroke(),
    lean = calm ? 0 : -st.x * 0.17 * G.oar + G.lean * (1 - G.oar);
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
  const arm = (sx, sy, hx, hy, bend, sleeve) => {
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
  // the far hand comes up to hold the rod while a fish pulls
  const both = G.work * (1 - G.oar);
  if (both > 0.03) {
    c.save();
    seat();
    c.globalAlpha = Math.min(1, both * 1.5);
    arm(sh + 2, -29, lerp(30, 39, both), lerp(-22, -28 - load * 3 - up * 5, both), 3, "#26345d");
    c.restore();
  }
  // the rod, in hand or stood in its holder at the bow
  const put = (a, b) => [lerp(a[0], b[0], G.oar), lerp(a[1], b[1], G.oar)],
    butt = put([20, -17], [59, -12]),
    grip = put([44 - load * 2 - up * 3, -29 - load * 5 - up * 6], [65, -34]);
  c.strokeStyle = wear.rod === "gold" ? "#e3b04b" : "#6b4836";
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(...butt);
  c.lineTo(...grip);
  c.stroke();
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(...grip);
  c.quadraticCurveTo(...put([70 - load * 2 - up * 11, -46 - load * 14 - up * 27], [71, -52]), tip[0], tip[1]);
  c.stroke();
  // its reel
  c.fillStyle = "#c9b27c";
  c.strokeStyle = "#4a3428";
  c.lineWidth = 1.2;
  c.beginPath();
  c.arc(...put([33, -19], [62.5, -18]), 3.2, 0, TAU);
  c.fill();
  c.stroke();
  drawCompanion(c, wear.friend, calm ? 1 : t, pose);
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
  if (wear.trim === "bunting") stringLights(c, t);
  if (wear.trim === "celest") starRope(c, t);
  // the near oar, over the side, and the arms
  c.save();
  seat();
  oar(c, st, "#c79a68");
  const at = [LOCK[0] + st.hand[0], LOCK[1] + st.hand[1]];
  if (G.oar > 0.03) {
    c.globalAlpha = G.oar;
    arm(sh + 1, -29, at[0] - 4, at[1] - 4, 5 + st.x * 2, "#26345d");
    c.globalAlpha = 1;
  }
  // with a fish on, this hand winds the reel
  const hand = put(
    [30 + G.work * (2 + Math.cos(G.crank) * 2.8), -21 + G.work * (2 + Math.sin(G.crank) * 2.8)],
    at,
  );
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
  if (wear.trim === "flag") flag(c, t);
  c.restore();
  return out;
}
// a number from 0 to 1 for each raindrop, always the same and in no pattern
const scatter = (i) => {
  const n = Math.sin(i * 12.9898) * 43758.5453;
  return n - Math.floor(n);
};
function weather(c, sy, t, off) {
  const a = G.wxA;
  if (a < 0.02) return;
  const k = G.wxK;
  if (k === "rain" && sy > 0) {
    c.strokeStyle = "#cfdcf6";
    c.lineWidth = 1.1;
    c.globalAlpha = 0.36 * a;
    c.beginPath();
    const from = Math.min(sy - 20, SURF * (LOW - 0.06) - G.cam);
    for (let i = 0; i < 70; i++) {
      // out of the clouds, not from above them
      const x = wrap(scatter(i) * (W + 40) - t * 40 - off, W + 40),
        y = from + ((scatter(i + 90) * (sy - from) + t * (490 + (i % 7) * 12)) % (sy - from));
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
function previewBoat(canvas, wear, t, pose) {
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
  boat(c, y, t, wear, scale, w / 2, pose);
  c.fillStyle = "#f9efcb66";
  for (let i = 0; i < 22; i++) {
    const x = (i * 61.7) % w, v = (i * 0.38) % 1;
    if (Math.abs(x - w / 2) < 70 * scale && v < 0.55) continue;
    c.fillRect(x + Math.sin(t + i) * 4, y + 2 + v * (h - y - 3), 5 + (i % 4) * 3, 1.3);
  }
}

export { render, boat, previewBoat };

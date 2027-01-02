import { settle, putUp } from "./aquarium.js";
import { PPM, WATERS, FISH, RV, styleOf, leapsOf, POT, LEVELS, grip, sense, lightRadius } from "./data.js";
import { S, G, journeyGifts } from "./state.js";
import { save, applyPending } from "./save.js";
import { R, clamp, lerp, pick, fmt, calm } from "./util.js";
import { A, buzz } from "./audio.js";
import { gradeOf, has, sizePay } from "./mastery.js";
import { dressed } from "./looks.js";
import { mouth, hangs, sizeOf, longOf } from "./fish.js";
import {
  W,
  H,
  SURF,
  US,
  ROOM,
  span,
  offset,
  beside,
  floorAt,
  walks,
  shallow,
  reach,
  choose,
  addFish,
  crowd,
  popN,
  stock,
  comeMoonlit,
  setWx,
} from "./scene.js";
import { roam, glide, carry, facing, gather, gone, lost, notice, heedless, outrun, stalk, startle, foot } from "./roam.js";
import { noseAt, turning } from "./turn.js";
import { toast, UI } from "./ui.js";
import { tool, wayStep, wayLogic, watchStep, byLamp, dropRelic, landRelic, toFind, crossStep } from "./voyage.js";
import { passStep, rowPast } from "./passing.js";
import { companionStep, react, pat, underCompanion } from "./companion.js";
import { encounter, lureReach, peek } from "./lures.js";
import { callOff, curious, followed, hideStep, pretend, prowl, scent, tempted, travelStep, watched } from "./prowl.js";
import { breakaway, clearOf, grapple, offTheLine, veil, visited, visitStep, weary } from "./got-away.js";
import { considering, habitStep, holdsBack, instead, persuaded, stirred, won } from "./habits.js";
import { DROP, heldFor, newsOf, tagAt } from "./reveal.js";
import { guest, meetGotAway, meetNothing, meetTraveller, oneFewer } from "./myths.js";

/* ---------- Rules ---------- */
const level = () => LEVELS[S.level];
function press() {
  if (G.hold || UI.open || G.cool > 0 || G.fading || G.mode === "watch") return;
  // A tap does not wait for the card. One with some news has to be up first, though, or a last tap from
  // reeling it in would skip all of it.
  if (G.mode === "card") {
    if (!G.landing?.news || G.landing.t >= G.landing.long) showCatch();
    return;
  }
  G.hold = true;
  G.holdT = 0;
  if (G.mode === "idle") {
    if (G.bottle && G.px != null && Math.hypot(G.px - G.bottle.x, G.py - (SURF - 6)) < 40) {
      G.hold = false;
      return takeBottle();
    }
    // a tap on the companion is a pat, and only a hold there lowers the line
    if (underCompanion(G.px, G.py)) G.patting = true;
    else castOff();
  } else if (G.mode === "bite") setHook();
}
function castOff() {
  G.mode = "lower";
  G.holdT = 0;
  G.grab = false;
  G.snapped = false;
  G.hook = 0.4;
  G.wait = 0;
  A.plop();
  splash(G.hk, 3);
}
const PAT_FOR = 0.25; // seconds, and after that it is a hold
function patStep() {
  if (!G.patting) return;
  if (!G.hold || G.mode !== "idle" || UI.open || G.fading) G.patting = G.hold = false;
  else if (G.holdT > PAT_FOR) {
    G.patting = false;
    castOff();
  }
}
const TOP = 1.5;
/* Each water is fished in its own way: reeds to search, stillness, currents, darkness */
const bump = (d, a, b) => {
    const u = (d - a) / (b - a);
    return u <= 0 || u >= 1 ? 0 : Math.min(1, Math.sin(u * Math.PI) * 1.6);
  },
  BANDS = [
    [6, 14, 1],
    [20, 29, -1],
    [34, 43, 1],
  ];
const current = (d) =>
  S.loc === 3 ? BANDS.reduce((v, b) => v + b[2] * bump(d, b[0], b[1]), 0) : 0;
// The reeds grow in stands, one after another, and go by as the boat rows
function stands() {
  const gap = W * 0.72,
    o = offset() - W * 0.16,
    l = [];
  for (let k = Math.floor((o - 80) / gap); k * gap - o < W + 80; k++)
    if (k * gap - o > -80) l.push({ k, x: k * gap - o });
  return l;
}
const rustling = () => G.rus && stands().find((s) => s.k === G.rus.k),
  lampR = () => lightRadius(S.up.lamp) * (1 + 1.5 * (G.flare || 0));
const learnt = () => (S.play[S.loc] = (S.play[S.loc] || 0) + 1);
// How much of a fish the reeds hide, from 0 in open water to 1. It goes by how far its body is in.
function inReeds(o) {
  if (S.loc !== 1 || o.lit || o.legend || (o.st !== "swim" && o.st !== "flee")) return 0;
  const near = Math.min(...stands().map(({ x }) => Math.abs(o.x - x))),
    half = clamp(longOf(o) / 2, 16, 40),
    k = clamp((44 + half - near) / (half * 2), 0, 1);
  return k * k * (3 - 2 * k);
}
function better(d, n) {
  let b = null,
    v = -1;
  for (let i = 0; i < n; i++) {
    const f = choose(d, true);
    if (!f) continue;
    const q = f.r + Math.random() * 0.6 + (S.sp[f.id] ? 0 : 0.5);
    if (q > v) {
      v = q;
      b = f;
    }
  }
  return b;
}
/* ----- rowing ----- */
const ROW = 0.09, // of the whole run in a second
  SLOW = 0.1, // how far from either end the boat starts to ease off
  TURN = Math.PI * 2;
// the fastest the boat may go with this much of the run left ahead of it
const braking = (left) => ROW * 1.25 * Math.max(0.1, Math.sqrt(left / SLOW));
function rowStep(dt) {
  // the oars are put up once there is nowhere further to row
  const there = G.at === (G.row < 0 ? 0 : 1),
    go = G.mode === "idle" && !UI.open && !G.fading && !there ? G.row : 0;
  const close = toFind();
  // Let go of close to a find, the boat comes to rest over it, but not if it was being rowed away
  if (go && go !== G.pull) G.settle = close === null || close * go * span() > 4;
  G.pull = go;
  const left = G.settle && !go ? close : null;
  if (!go && left === null && Math.abs(G.vx) < 0.003) G.settle = false;
  if (left === null)
    // each pull gives the boat a little push
    G.vx += (go * ROW * (1 + 0.25 * Math.sin(G.stk)) - G.vx) * Math.min(1, dt * 2.6);
  else {
    G.vx += (clamp(left * 2.2, -ROW * 0.7, ROW * 0.7) - G.vx) * Math.min(1, dt * 5);
    if (Math.abs(left) * span() < 1.5 && Math.abs(G.vx) < 0.003) {
      G.vx = 0;
      G.settle = false;
    }
  }
  G.vx = clamp(G.vx, -braking(G.at), braking(1 - G.at));
  oars(go, dt);
  const was = G.at;
  G.at = clamp(was + G.vx * dt, 0, 1);
  if (G.at === was) {
    G.vx = 0;
    return;
  }
  // the boat stays where it is on the screen and everything else goes by
  const dx = (G.at - was) * span();
  for (const o of G.fish) o.x -= dx;
  for (const p of G.parts) p.x -= dx;
  if (G.bloom) {
    G.bloom.x -= dx;
    G.bloom.px -= dx;
  }
  for (const r of [G.relic, G.nest]) {
    if (!r) continue;
    r.x -= dx;
    if (r.to) r.to.x -= dx;
  }
  rowPast(dx);
  if (G.parade) G.parade.x -= dx;
  if (G.bottle) {
    G.bottle.x -= dx;
    // it floats where it is, but drifts back if it is out of sight or up against the boat
    const to = G.bottle.to - dx;
    G.bottle.to = G.bottle.x > G.hx ? clamp(to, G.hx + 45, W * 0.88) : clamp(to, W * 0.04, W * 0.1);
  }
  // the lantern hangs from the boat, and comes up with the sea bed
  if (G.hang) G.hang.d = Math.min(G.hang.d, Math.max(1.6, floorAt(G.hx - 112 * US) - 1.5));
  if (go) S.rowed += Math.abs(G.at - was);
}
// Where the oar is in its stroke, from the rowlock and with the rower facing right. The blade goes
// through the water in the first half and comes back over it in the second.
const LOCK = [28, -12];
function stroke() {
  const x = -Math.cos(G.stk),
    y = Math.sin(G.stk);
  return { x, blade: [x * 21, 28 + (y > 0 ? y * 3 : y * 17)], hand: [x * -9, -13 - Math.min(0, y) * 4] };
}
function oars(go, dt) {
  // a rower sits with their back to where they are going, and turns to the bow again to fish
  G.oar += ((go ? 1 : 0) - G.oar) * Math.min(1, dt * 8);
  G.face += ((go > 0 ? -1 : 1) - G.face) * Math.min(1, dt * 11);
  if (!go) {
    // ready to dip the blades when they next set off
    if (G.oar < 0.05) G.stk = 5.6;
    return;
  }
  const was = G.stk;
  G.stk += dt * 5.2;
  const blade = G.hx - (78 - 13 + go * (LOCK[0] - 13 + stroke().blade[0])) * US;
  if (was < TURN && G.stk >= TURN) {
    G.stk -= TURN;
    splash(blade, 1);
    A.note(210, { to: 130, d: 0.16, g: 0.03, type: "triangle" });
  } else if (was < Math.PI && G.stk >= Math.PI)
    // the ring it leaves behind
    G.parts.push({ x: blade, y: 3, vx: 0, vy: 0, l: 1.4, r: 0, k: "o" });
}
// The slope rises on the shore side, so the hook and the fish on it are kept out of the rock
function clear(x, dx) {
  const rock = (by) => floorAt(x + by) < G.hook + 0.6;
  if (dx >= 0 || !rock(dx)) return dx;
  // Right up to the rock and no further. In steps, a current pushing at it would make the hook shake.
  let out = 0;
  for (let i = 0; i < 12; i++) {
    const mid = (dx + out) / 2;
    if (rock(mid)) dx = mid;
    else out = mid;
  }
  return out;
}
function waterStep(dt) {
  rowStep(dt);
  wayStep(dt);
  G.drift =
    (G.drift || 0) +
    (current(G.hook) * Math.min(W * 0.27, 120) - (G.drift || 0)) * Math.min(1, dt * 1.5);
  if (G.mode === "idle" || G.mode === "title") G.drift = 0;
  G.drift = clear(G.hx, G.drift);
  G.hk = G.hx + G.drift;
  if (G.flare > 0) G.flare = Math.max(0, G.flare - dt / 3.4);
  if (S.loc === 2) {
    if (G.mode !== "wait" || Math.abs(G.hook - (G.hookP || 0)) > 0.004) G.still = 0;
    G.hookP = G.hook;
  }
  if (S.loc === 1) {
    const u = G.rus,
      s = rustling();
    if (u && !s) G.rus = null;
    else if (u) {
      // Something pushes through the reeds in bursts, stops, and pushes again a little way off. hit: how
      // hard it is pushing, from 1 as a burst starts down to 0. dx: where in the stand it is, and px:
      // where the reeds show it, catching up.
      u.l -= dt;
      u.age = (u.age || 0) + dt;
      u.dx ??= 0;
      u.px ??= u.dx;
      u.hit = Math.max(0, (u.hit || 0) - dt / (u.long || 0.5));
      u.px += (u.dx - u.px) * Math.min(1, dt * 3);
      if ((u.next = (u.next ?? 0.25) - dt) <= 0 && u.l > 1.2) {
        u.next = R(1.1, 2.4);
        u.long = R(0.35, 0.6);
        u.hit = 1;
        u.dx = clamp(u.dx + R(-16, 16), -24, 24);
        A.rustle(u.long, clamp(((s.x + u.dx) / W) * 2 - 1, -1, 1) * 0.6);
      }
      if (Math.random() < dt * (1.5 + 14 * u.hit))
        G.parts.push({
          x: s.x + u.px + R(-14, 14),
          y: u.d * PPM + R(-14, 14),
          vx: R(-14, 14),
          vy: R(-26, -8),
          l: R(0.6, 1.1),
          r: R(1, 2.4),
          k: "b",
        });
      if (u.l <= 0) {
        G.rus = null;
        G.rusT = R(3, 6);
      }
    } else if (
      (G.mode === "wait" || G.mode === "idle") &&
      !UI.open &&
      (G.rusT = (G.rusT == null ? 3 : G.rusT) - dt) <= 0
    ) {
      // in a stand that goes down as far as the hook, if there is one
      const all = stands().filter(({ x }) => x > -10 && x < W + 10 && floorAt(x) > 3.6),
        far = all.filter(({ x }) => floorAt(x) > (G.mode === "wait" ? G.hook + 1 : 6)),
        to = pick(far.length ? far : all);
      G.rusT = 3;
      if (!to) return;
      const low = Math.min(reach() - 0.4, floorAt(to.x) - 1),
        d =
          G.mode === "wait"
            ? clamp(G.hook + R(-4.5, 4.5), 2.2, low)
            : R(2.4, Math.max(2.5, Math.min(low, 13)));
      G.rus = { k: to.k, d, l: 11, dx: R(-18, 18), next: 0.25 };
    }
  }
}
// lifting the hook and pausing means something different in each water. true: it has been answered
function lifted() {
  if (S.loc === 1 && G.rus && Math.abs(G.rus.d - G.hook) < 2.7 && !(G.cur && G.cur.at)) {
    const u = G.rus,
      d = u.d,
      at = rustling().x;
    if (G.cur) {
      G.cur.st = "swim";
      G.cur = null;
    }
    G.rus = null;
    G.rusT = R(4, 7);
    const f = won(d, at) || better(d, 2),
      o = f && addFish(false, d, f);
    if (o) {
      G.techAt = G.t;
      o.x = at + (u.px || 0);
      o.a = 0.6;
      o.q = Math.max(o.q, Math.random());
      o.dir = o.x < G.hk ? 1 : -1;
      lureIn(o);
      G.wait = 0;
      learnt();
      UI.say = "Out it comes!";
      UI.sayT = 1.5;
      G.ring = 1;
      A.note(520, { to: 880, d: 0.16, g: 0.1, type: "triangle" });
      for (let i = 0; i < 12; i++)
        G.parts.push({
          x: o.x + R(-16, 16),
          y: d * PPM + R(-16, 16),
          vx: R(-46, 46),
          vy: R(-40, 20),
          l: R(0.5, 1),
          r: R(1.2, 3),
          k: "b",
        });
    }
    return true;
  }
  if (S.loc === 2) {
    for (const o of G.fish)
      if (
        o.st === "swim" &&
        !o.legend &&
        !o.lit &&
        Math.hypot(o.x - G.hk, (o.d - G.hook) * PPM) < 130
      ) {
        o.st = "flee";
        o.shy = 8.5;
        o.dir = o.x < G.hk ? -1 : 1;
      }
    return true;
  }
  if (S.loc === 4 && !(G.jigCd > 0)) {
    G.flare = 1;
    if (G.hook > 6) learnt();
    // the light draws one curious fish in from the dark
    const d = clamp(G.hook + R(-2.5, 2.5), 2, floorAt(G.hk) - 1),
      f = better(d, 2),
      o = f && G.hook > 6 && addFish(false, d, f);
    if (o) {
      beside(o, R(130, 190));
      o.a = 0;
      o.q = Math.max(o.q, Math.random());
      if (
        !G.cur &&
        !G.fish.some(
          (z) => (z.lit || z.legend) && Math.hypot(z.x - G.hk, (z.d - G.hook) * PPM) < lampR(),
        )
      ) {
        G.techAt = G.t;
        lureIn(o);
        G.wait = 0;
      }
    }
  }
  return false;
}
function raiseOn() {
  if (G.mode !== "wait" || UI.open) return;
  G.up = true;
  G.upT = 0;
  G.lift = 0;
  if (!S.raised) S.raised = 1;
}
function raiseOff() {
  if (!G.up) return;
  G.up = false;
  if (G.mode === "wait" && G.lift > 0.35 && (G.visit || !(stirred() || lifted())) && !(G.jigCd > 0)) {
    G.jig = 2.8;
    G.jigCd = 4.5;
    liftRing();
  }
}
function liftRing() {
  G.ring = 1;
  A.note(1500, { to: 1900, d: 0.12, g: 0.04 });
}
function release() {
  raiseOff();
  if (G.patting && G.hold && G.mode === "idle") pat();
  G.patting = G.hold = false;
  if (G.mode === "lower") {
    G.mode = "wait";
    G.hook = Math.max(G.hook, 1.6);
    G.wait = 0;
  }
}
function setHook() {
  const o = G.cur;
  o.st = "hooked";
  G.mode = "reel";
  G.ten = 0.32;
  G.zone = G.zoneT = G.reelT = 0;
  G.slip = 0;
  G.tug = 0;
  G.ph = null;
  G.phT = 0;
  G.seq = moves();
  G.q = 0;
  G.slips = G.wrong = G.miss = 0;
  G.told = false;
  G.next = G.leap = null;
  G.leapt = G.air = 0;
  G.flingX = G.flingY = G.recoil = 0;
  o.pow = 0.9;
  G.wind = false;
  G.pry = 0;
  G.free = 0;
  G.swell = 0;
  G.spin = 0;
  G.saw = {};
  G.rd = G.rdT = 0;
  G.tugT = R(1.1, 1.7);
  G.sta = 1;
  G.slack = G.strain = 0;
  G.side = Math.random() < 0.5 ? -1 : 1;
  G.snapped = false;
  G.hookedAt = G.hook;
  if (!o.f.relic) startle(G.hk, G.hook, 120, o);
  scent(o);
  grapple(o);
  buzz(60);
  A.note(440, { d: 0.2, g: 0.15, to: 700 });
}
// how hard fish pull in this water
const tough = () => WATERS[S.loc].tough ?? S.loc;
const power = (o) => 0.5 + o.f.r * 0.2 + o.q * 0.25 + tough() * 0.1;
const snapAt = () =>
    (0.8 + S.up.reel * 0.08 * level().reel - (G.cur ? G.cur.f.r * 0.05 : 0)) *
    (S.caught < 3 ? 1.8 : 1) *
    level().give,
  slackAt = () => (S.caught < 3 ? 3.2 : 2) * level().give;
function bringUp() {
  if (G.mode === "wait" || G.mode === "bite" || G.mode === "lower") {
    if (G.cur) {
      G.cur.st = "flee";
      G.cur.shy = 6;
      G.cur = null;
    }
    G.mode = "raise";
    G.hold = false;
  }
}
function step(dt) {
  G.t += dt;
  // before anything can return, so a nibble always dies away
  G.nib = Math.max(0, G.nib - dt * 3.6);
  if (G.mode === "watch") {
    watchStep(dt);
    UI.tick(dt);
    return;
  }
  if (G.cool > 0) G.cool -= dt;
  const w = WATERS[S.loc];
  // weather
  if (G.mode === "cross") crossStep(dt);
  else if (G.dim > 0) G.dim = Math.max(0, G.dim - dt * 0.8);
  if (G.mode !== "title" && G.mode !== "cross") {
    G.wxT -= dt;
    if (G.wxT <= 0 && G.mode !== "card" && !UI.open) {
      if (G.wx !== "clear") setWx("clear");
      else {
        // nobody waits long for a legend they have not caught, as it has to be met more than once
        const due = G.wxN > 0 && !legendMet();
        const k = due || Math.random() < 0.4 ? w.legend : pick(["rain", "mist", "meteors", "glow"]);
        G.wxN = k === w.legend ? 0 : (G.wxN || 0) + 1;
        setWx(k);
      }
    }
  }
  G.wxA += ((G.wx === "clear" ? 0 : 1) - G.wxA) * Math.min(1, dt * 0.7);
  if (G.wx !== "clear") G.wxK = G.wx;
  if (A.ctx && A.rain)
    A.rain.gain.setTargetAtTime(
      G.wxK === "rain" ? G.wxA * 0.05 * (G.cam > 200 ? 0.3 : 1) : 0,
      A.ctx.currentTime,
      0.3,
    );
  if (
    S.open > 2 &&
    (G.mode === "idle" || G.mode === "wait") &&
    !UI.open &&
    !G.fading &&
    (G.moonT -= dt) <= 0 &&
    !G.fish.some(guest)
  )
    comeMoonlit();
  travelStep(dt);
  hideStep(dt);
  visitStep(dt);
  habitStep(dt);
  if (S.peek === 1 && !UI.open && !G.fading) peek();
  // bottle
  if (G.mode !== "title" && G.mode !== "cross") {
    if (!G.bottle && G.pass?.id !== "fisher") {
      G.bottleT -= dt;
      if (G.bottleT <= 0) {
        G.bottle = { x: W + 30, to: R(W * 0.74, W * 0.86) };
        A.note(1320, { d: 0.5, g: 0.07 });
        A.note(1760, { t: 0.12, d: 0.7, g: 0.06 });
      }
    } else if (G.bottle) G.bottle.x += (G.bottle.to - G.bottle.x) * Math.min(1, dt * 0.22);
  }
  waterStep(dt);
  passStep(dt);
  // line
  if (G.hold) G.holdT += dt;
  patStep();
  const m = G.mode,
    nibbling = G.cur && G.nibLeft > 0 && G.cur.at;
  if (m === "lower" || (m === "wait" && G.hold && G.holdT > 0.14 && !nibbling)) {
    G.hook = Math.min(reach(), G.hook + dt * Math.min(15, 4.2 + G.holdT * 3.2));
    if (m === "wait") G.wait = 0;
    G.end = G.hook >= reach() - 0.01;
  }
  if (G.jig > 0) G.jig -= dt;
  if (G.jigCd > 0) G.jigCd -= dt;
  if (G.ring > 0) G.ring -= dt * 1.1;
  if (m !== "wait") G.up = false;
  else if (G.up) {
    G.upT += dt;
    const y0 = G.hook;
    G.hook = Math.max(Math.min(TOP, y0), y0 - dt * Math.min(4.5, 1.5 + G.upT * 1.6));
    const dy = y0 - G.hook;
    G.lift += dy;
    G.end = false;
    if (dy > 0) {
      G.tick -= dt;
      if (G.tick <= 0) {
        A.tick(0.1);
        G.tick = 0.16;
      }
      const o = G.cur;
      // The One That Got Away comes up with it.
      if (o && o.at && o.f.id !== "gotaway") {
        o.st = "flee";
        o.shy = 9;
        o.dir = o.x < G.hk ? -1 : 1;
        startle(o.x, o.d, 80, o);
        G.cur = null;
        G.wait = 0;
        UI.say = "You moved, and it swam off.";
        UI.sayT = 2.2;
      } else if (o && Math.hypot(o.x - G.hk, (o.d - G.hook) * PPM) > 240) {
        o.st = "swim";
        G.cur = null;
        G.wait = 0;
      }
    }
  }
  if (m === "wait" && G.cur && outrun(G.cur)) {
    // it turns back for its own depth, and is in no hurry to come again
    const o = G.cur;
    o.st = "swim";
    o.shy = 4;
    o.dir = o.x < G.hk ? -1 : 1;
    G.cur = null;
    G.wait = 0;
  }
  if (m === "raise") {
    G.hook -= dt * (14 + G.hook * 1.1);
    if (G.hook <= 0) {
      G.hook = 0;
      G.snapped = false;
      G.mode = "idle";
      G.end = false;
      applyPending();
      if (G.grab && !UI.open) takeBottle();
    }
  }
  if (m === "wait") {
    G.wait += dt;
    hookLogic(dt);
  }
  if (m === "bite") {
    G.biteT -= dt;
    if (G.biteT <= 0 && level().auto) {
      setHook();
    } else if (G.biteT <= 0) {
      G.cur.st = "flee";
      G.cur.shy = 9;
      G.cur = null;
      G.mode = "wait";
      G.wait = 0;
      UI.say = "It let go. Another will come.";
      UI.sayT = 2.4;
    }
  }
  if (m === "reel") reel(dt);
  // fish
  gather();
  // the lamp, once it has hung still for a moment
  if (m !== "wait" || G.up || G.hold) G.hung = 0;
  else G.hung += dt;
  const lamp = G.hung > 1 ? { x: G.hk, d: G.hook, r: lampR() } : null;
  for (let i = G.fish.length - 1; i >= 0; i--) {
    const o = G.fish[i];
    o.p += dt;
    liven(o, dt);
    o.long = lerp(longOf(o), sizeOf(o), Math.min(1, dt * 2));
    o.a = Math.min(1, o.a + dt * 0.8);
    if (o.shy > 0) o.shy -= dt;
    // the Follower goes where the fish on the line does
    if (o.f.id === "nothing") pretend(o, dt);
    else if (o.f.id === "gotaway") veil(o, dt);
    // these are moved by whoever put them there
    if (o.st === "trail" || o.st === "hide" || o.st === "circle" || o.st === "away") continue;
    if (o.life && o.st === "swim" && (o.life -= dt) <= 0) o.leave = true;
    if (o.st === "swim") {
      roam(o, dt, current(o.d), lamp);
      const e = longOf(o) * 0.7 + 10,
        out = Math.max(-o.x, o.x - W) - e;
      if (out > 0 && (o.leave || (!guest(o) && lost(o, e + W * 0.35)))) {
        G.fish.splice(i, 1);
        continue;
      }
      if (o.back > 0 || o.lead) {
        // already on its way home, or going where its school goes
      } else if (gone(o, e)) {
        if (o.leave) {
          G.fish.splice(i, 1);
          continue;
        }
        if (guest(o) || Math.random() < 0.45) {
          o.dir *= -1;
          if (!guest(o) && !walks(o.f))
            o.home = clamp(o.home + R(-1.5, 1.5), o.f.d0, o.f.d1);
        } else {
          for (const q of o.near || []) q.leave = true;
          G.fish.splice(i, 1);
          continue;
        }
      }
    } else if (o.st === "flee") {
      // one that has just got away bolts, down and out of the light
      const bolt = o.bolt || 0;
      o.bolt = Math.max(0, bolt - dt * 1.8);
      glide(o, o.dir * (95 + 190 * bolt), 0, dt, 9);
      o.rot += (o.dir * 0.5 * bolt - o.rot) * Math.min(1, dt * (bolt ? 7 : 4));
      if (o.d < 0.6) {
        // it was in the air, and falls back in
        o.fall = (o.fall || 0) + dt * GRAVITY;
        if (o.d < 0 && o.d + o.fall * dt >= 0) wet(o.x, longOf(o));
        o.d += o.fall * dt;
      } else {
        o.fall = 0;
        o.d += bolt * 2.4 * dt;
      }
      if (o.shy < 7.5) o.st = "swim";
      if (floorAt(o.x + o.dir * 14) < o.d + 0.6) o.dir = 1;
    } else if (o.st === "come") {
      // beside the reef there is only room for it on the open side of the hook
      const wall = floorAt(G.hk - longOf(o)) < G.hook + 0.8;
      if (wall) o.dir = -1;
      const [mx] = mouth(o.f);
      // a hook near the bottom has to be reached from above by one this tall
      if (o.f.id === "gotaway") o.tip = clearOf(o, G.hook, 0) * clamp(1.6 - Math.abs(G.hk - o.x) / longOf(o), 0, 1);
      const tip = o.tip || 0,
        tx = G.hk - o.dir * mx * longOf(o) * Math.cos(tip),
        ty = G.hook - ((mouth(o.f)[1] + mx * Math.sin(tip)) * longOf(o)) / PPM + 0.2;
      const dx = tx - o.x,
        dy = (ty - o.d) * PPM,
        D = Math.hypot(dx, dy);
      if (!o.at) {
        if (D < 7) {
          o.at = true;
        } else if (!stalk(o, dt, wall)) {
          const sp = Math.min(D * 2.2 + 14, 82 + S.up.lure * 8);
          if (Math.abs(dx) > 24 && !wall) o.dir = G.hk > o.x ? 1 : -1;
          // it has to come round before it gets up speed
          const go = sp * clamp(facing(o) * o.dir, 0.3, 1);
          glide(o, (dx / D) * go, ((dy / D) * go) / PPM, dt, 7);
        }
      } else {
        o.vx = o.vd = 0;
        o.x += (tx - Math.sin(o.p * 3) * 2 - o.x) * Math.min(1, dt * 6);
        o.d += (ty - o.d) * Math.min(1, dt * 6);
      }
    } else if (o.st === "hooked") {
      const [a, b] = mouth(o.f),
        L = longOf(o),
        k = G.ph,
        // before a move it starts to turn the way the move will take it
        hang = lerp(bearing(o, k), k ? 0 : bearing(o, nextMove()), brewing() * 0.45),
        big = o.f.id === "gotaway",
        want = !big ? hang : G.part?.go ? o.lean + Math.sin(G.t * 15) * 0.05 : o.dir * clearOf(o, G.hook, hang * o.dir);
      // one that is turning round on the line is level when it faces us
      const face = o.round ? Math.cos(o.head) : o.dir;
      if (o.round) o.rot = face < 0 ? -o.round * face : want * face;
      // and a heavy one takes its time
      else if (big) o.rot += clamp((want - o.rot) * Math.min(1, dt * 6), -5 * dt, 5 * dt);
      else o.rot += (want - o.rot) * Math.min(1, dt * (k === "leap" ? 16 : k === "twist" && !coils(o) ? 12 : 6));
      const ca = Math.cos(o.rot),
        sa = Math.sin(o.rot),
        mx = a * L * (o.round ? 2 * noseAt(o.f.form, o.head, o.tail) : face),
        my = b * L;
      o.x = G.hk + (G.jx || 0) - (mx * ca - my * sa);
      o.d = G.hook - G.air - (mx * sa + my * ca) / PPM;
    }
    carry(o, dt);
    // it comes out of the reeds little by little, even when it turns to the hook while in them
    const cover = inReeds(o);
    o.cover = clamp(cover, (o.cover ?? cover) - dt * 2, (o.cover ?? cover) + dt * 2);
    // out of the rock, except to reach a hook that is right beside it
    if (o.wall) o.wall = o.d > floorAt(o.x) - 0.5;
    else if (
      o.st !== "hooked" &&
      !(o.st === "come" && Math.abs(o.x - G.hk) < longOf(o))
    )
      o.d = Math.min(o.d, floorAt(o.x) - (walks(o.f) ? foot(o) : 0.5));
  }
  landingStep(dt);
  rodStep(dt);
  companionStep(dt);
  if (m !== "cross") stock(false);
  if (crowd() > popN() + 3 && Math.random() < dt) {
    const i = G.fish.findIndex(
      (o) => o.st === "swim" && !guest(o) && !o.school && (o.x < -20 || o.x > W + 20),
    );
    if (i >= 0) G.fish.splice(i, 1);
  }
  // where a find lies in the weed, the bottom is kept clear of the buttons
  const found = G.relic || G.nest,
    low = found && Math.abs(found.x - G.hx) < W * 0.4 ? 1 : 0;
  G.low = (G.low || 0) + (low - (G.low || 0)) * Math.min(1, dt * (calm ? 9 : 0.9));
  // camera
  const want =
    m === "idle" || m === "title" || m === "card"
      ? 0
      : m === "cross"
        ? H * 0.12
        : clamp(
            G.hook * PPM + SURF - H * (m === "reel" ? 0.5 : 0.46),
            0,
            floorAt(G.hx) * PPM + SURF - H * (0.86 - 0.1 * G.low),
          );
  G.cam += (Math.max(0, want) - G.cam) * Math.min(1, dt * (calm ? 9 : 4.2));
  // particles
  for (let i = G.parts.length - 1; i >= 0; i--) {
    const p = G.parts[i];
    p.l -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.g || 0) * dt;
    if (p.l <= 0) G.parts.splice(i, 1);
  }
  if (G.wxK === "meteors" && G.wx === "meteors" && Math.random() < dt * 0.9)
    G.meteor.push({ x: R(W * 0.1, W * 1.1), y: R(0, SURF * 0.35), l: 1 });
  for (let i = G.meteor.length - 1; i >= 0; i--) {
    const q = G.meteor[i];
    q.l -= dt * 1.1;
    q.x -= 170 * dt;
    q.y += 84 * dt;
    if (q.l <= 0) G.meteor.splice(i, 1);
  }
  A.music();
  UI.tick(dt);
}
const legendMet = () => FISH.some((f) => f.w === S.loc && f.r === 3 && S.sp[f.id]);
// fish are shy right under the boat: 0 at 4.5 m, rising to 1 at the surface
const hull = () => clamp(1 - G.hook / 4.5, 0, 1);
function hookLogic(dt) {
  if (visited()) return;
  const passer = curious(dt) || tempted() || persuaded();
  if (passer) return lureIn(passer);
  if (watched() || considering()) return;
  if (!G.visit && wayLogic(dt)) return;
  if (!G.cur && S.loc === 2) {
    if (G.up || G.wait < 0.4) return;
    G.still += (dt * (1 - hull() * 0.8) * (G.wx === "rain" ? 1.3 : 1) * (1 + S.up.lure * 0.07)) / 3.5;
    if (G.still < 1) return;
    let b = null,
      v = -1e9;
    for (const o of G.fish) {
      if (o.st !== "swim" || o.shy > 0 || o.leave || o.x < -10 || o.x > W + 10 || holdsBack(o.f)) continue;
      const D = Math.hypot(o.x - G.hk, (o.d - G.hook) * PPM);
      if (D > sense(S.up.lure) * 2.6 * lureReach()) continue;
      const q =
        (o.legend ? 20 : 0) +
        (o.lit || o.f.myth ? 12 : 0) +
        o.f.r * 0.75 +
        o.q * 1.7 +
        (S.sp[o.f.id] ? 0 : 1.2) +
        Math.random() * 1.7 -
        D / 130;
      if (q > v) {
        v = q;
        b = o;
      }
    }
    if (!b) {
      const d = clamp(G.hook + R(-0.6, 0.6), 1.2, floorAt(G.hk) - 1);
      b = addFish(false, d, choose(d, true));
    }
    if (b) {
      G.techAt = G.t;
      lureIn(b);
      G.wait = 0;
      G.still = 0;
      learnt();
    }
    return;
  }
  if (!G.cur) {
    if (G.up) return;
    const cu = Math.abs(current(G.hook)),
      jig = G.jig > 0,
      // fish are further apart than they might be, and notice it from as much further off
      s = sense(S.up.lure) * Math.sqrt(ROOM) * (G.wx === "rain" ? 1.25 : 1) * (jig ? 1.3 : 1) * lureReach();
    let best = null,
      bd = 1e9;
    for (const o of G.fish) {
      if (o.st !== "swim" || o.shy > 0 || o.leave || holdsBack(o.f)) continue;
      const D =
        Math.hypot(o.x - G.hk, (o.d - G.hook) * PPM) *
        (guest(o) ? 0.6 : heedless(o)) *
        (G.flare > 0 ? 1 - o.f.r * 0.25 : 1);
      if (D < s && D < bd && o.x > -10 && o.x < W + 10) {
        bd = D;
        best = o;
      }
    }
    const rate =
      (0.62 + S.up.lure * 0.16) *
      (G.wx === "rain" ? 1.6 : 1) *
      (jig ? 2.2 : 1) *
      (1 + cu * 1.2) *
      (tool("bait", "spoon") ? 1.5 : 1) *
      (byLamp(G.hook) ? 1.6 : 1) *
      (S.loc === 1 ? (G.rus ? 0.18 : 0.55) : 1) *
      (1 + shallow(G.hk) * 0.3) *
      (1 - hull());
    if (best && G.wait > 0.5 && Math.random() < dt * rate * (guest(best) ? 3 : 1)) {
      if (jig && (S.jigs || 0) < 3) {
        S.jigs = (S.jigs || 0) + 1;
        UI.say = "That caught its eye";
        UI.sayT = 1.6;
      }
      lureIn(best);
      return;
    }
    if (
      G.wait >
      Math.max(
        1.4,
        (S.loc === 1 ? (G.rus ? 11 : 7) : 4.8) -
          S.up.lure * 0.5 -
          cu * 1.8 -
          shallow(G.hk) * 0.5 +
          hull() * 6 -
          (tool("bait", "spoon") ? 0.8 : 0) -
          (byLamp(G.hook) ? 0.8 : 0),
      )
    ) {
      let o = null,
        bd = 1e9;
      for (const q of G.fish) {
        if (q.st !== "swim" || q.shy > 0 || q.leave || holdsBack(q.f)) continue;
        const dd = Math.abs(q.d - G.hook) * heedless(q);
        if (dd < 5 + Math.max(0, G.wait - 7) * 1.5 && q.x > -60 && q.x < W + 60 && dd < bd) {
          bd = dd;
          o = q;
        }
      }
      if (!o) {
        o = addFish(false, clamp(G.hook + R(-0.6, 0.6), 1.2, floorAt(G.hk) - 2), null, true);
      }
      if (o) lureIn(o);
    }
    return;
  }
  const o = G.cur;
  if (!o.at) {
    if (G.wait > 16) {
      o.st = "swim";
      G.cur = null;
      G.wait = 2;
    }
    return;
  }
  G.nibT -= dt;
  if (G.nibT <= 0) {
    if (G.nibLeft > 0) {
      G.nibLeft--;
      G.nib = 1;
      A.nib();
      buzz(30);
      G.nibT = R(0.45, 0.95);
    } else {
      G.mode = "bite";
      UI.sayT = 0;
      G.biteT = level().bite;
      G.nib = 0;
      A.bite();
      buzz([70, 60, 70]);
    }
  }
}
// This water's own way of fishing has just been used, which helps with its hidden kind
const technique = () =>
  G.t - (G.techAt ?? -9) < 0.6 ||
  (S.loc === 0 && shallow(G.hk) > 0.3) ||
  (S.loc === 3 && Math.abs(current(G.hook)) > 0.35);
function lureIn(o) {
  // the hidden kind may come instead, and the other swims on
  o = encounter(o, technique()) || instead(o) || o;
  if (Math.abs(current(G.hook)) > 0.35) {
    o.q = Math.max(o.q, Math.random());
    learnt();
  }
  o.st = "come";
  o.at = false;
  notice(o);
  G.cur = o;
  G.nibLeft = 1 + ((Math.random() * 2.4) | 0);
  G.nibT = 0.35;
}
// On Hard, rare fish and legends do not keep to their usual order
const wild = () => !!level().wild && G.cur.f.r > 1 && !G.cur.f.relic;
// The moves it makes before its next long rest
function moves() {
  const { seq } = styleOf(G.cur.f);
  if (!wild()) return seq;
  const out = [...seq];
  for (let i = out.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [out[i], out[j]] = [out[j], out[i]];
  }
  // one that only knows one move sometimes makes it once more
  if (out.every((k) => k === out[0]) && Math.random() < 0.4) out.push(out[0]);
  return out;
}
const nextMove = () => G.next || G.seq[G.q];
// Seconds before a move in which the fish shows that it is coming
const TELL = 0.5;
// How far into that it is, from 0 to 1
const brewing = () => (G.ph || !G.cur || G.sta <= 0.06 ? 0 : clamp(1 - G.tugT / TELL, 0, 1));
// The sign above the gauge: the move, and how plainly to show it. It fades as a player gets to know
// the move, so they watch the fish, and comes back when they misread it. Easy always shows it, and
// Hard keeps a little of the warning before a move, as a late answer costs more there.
function sign() {
  if (!G.cur) return null;
  const k = G.ph || (G.tugT < 0.45 && G.sta > 0.06 ? nextMove() : null);
  if (!k) return null;
  const known = level().auto ? 0 : clamp(((S.moves[k] || 0) - 3) / 5, 0, 1),
    lost = G.ph ? clamp((G.miss - 0.2) / 0.15, 0, 1) : 0;
  return { k, a: (G.ph ? 1 : 0.5) * lerp(1, G.ph ? 0.3 : level().early || 0, known * (1 - lost)) };
}
// How hard the fish on the line swims in a move, or between moves, a little over 1 at most
function effort(k) {
  const fresh = 0.5 + 0.5 * G.sta;
  if (k === "beat")
    return 0.25 + 0.9 * fresh * Math.sin(clamp(G.phT / styleOf(G.cur.f).len, 0, 1) * Math.PI);
  const hard = { leap: 1.2, run: 1.15, rush: 1.05, twist: 1.1, dig: 0.8, ink: 0.6, puff: 0.1, shell: 0 }[k];
  return hard === undefined ? (G.hold ? 0.55 : 0.3) * (0.3 + 0.7 * G.sta) : hard * fresh;
}
// An eel twists by bending its body, and the others by swinging round the hook
const coils = (o) => o.f.form === "eel";
// The tail, mouth and eyes. The beat of the tail speeds up and slows down but never skips.
function liven(o, dt) {
  const on = o.st === "hooked",
    k = on ? G.ph : null,
    soon = on ? brewing() : 0,
    to = (key, v, rate) => (o[key] = (o[key] ?? v) + (v - (o[key] ?? v)) * Math.min(1, dt * rate));
  if (o.pow !== undefined) {
    // only fish that have been on the line have a pose
    const tired = on && !o.f.relic ? 1 - G.sta : 0,
      tight = on ? clamp((G.ten - 0.4) / 0.45, 0, 1) : 0,
      shut = k === "puff" || k === "shell";
    to("pow", on ? lerp(effort(k), k ? 0 : effort(nextMove()), soon * 0.5) : o.st === "flee" ? 1.1 : 0.9, 8);
    to("gasp", !on || shut ? 0 : 0.2 + 0.6 * tight + tired * 0.35 * Math.sin(G.t * 5), 9);
    to("lids", k === "puff" || (on && G.strain > 0) ? 0.6 : k ? 0 : tired * 0.42, 9);
    o.pose = { power: o.pow, turn: 0, gulp: clamp(o.gasp, 0, 1), blink: o.lids };
    if (coils(o)) {
      to("writhe", k === "twist" ? 1 : on && nextMove() === "twist" ? soon * 0.4 : 0, on ? 6 : 12);
      o.pose.writhe = o.writhe;
      o.pose.round = !on && turning(o.head ?? 0, o.tail ?? 0);
    }
    // what only the myths have: a lit lantern, and a mouth with something in it
    if (o.f.myth) Object.assign(o.pose, { lamp: true, gape: o.gape, held: o.held });
    if (o.f.id === "gotaway")
      Object.assign(o.pose, { hooks: o.hooks, glint: true });
  }
  // tails keep time with the speed
  const pace = Math.abs(o.vx ?? o.v) / (o.v || 20);
  // a jellyfish swims to its own beat
  const own = o.f.form === "jelly" ? 0.9 : clamp(0.6 + 0.4 * pace, 0.6, 1.8);
  to("rate", on ? 0.55 + 1.6 * o.pow : o.st === "flee" ? 2.4 : own, 6);
  o.beat = (o.beat ?? o.p) + dt * o.rate;
}
// Which way a fish on the line points in a move, or between moves
function bearing(o, k) {
  const t = G.t,
    vert = hangs(o.f);
  if (k === "leap") {
    // nose up out of the water, over the top, and in head first
    const u = G.leap ? clamp((LEAP - G.phT - RISE) / AIR, 0, 1) : 0;
    return o.dir * (lerp(-1.4, 1.15, u) - (G.phT < SINK && G.leap ? 0.7 * (1 - G.phT / SINK) : 0));
  }
  if (k === "twist") return coils(o) ? -0.6 * o.dir + Math.sin(t * 3.1) * 0.3 : Math.sin(t * 9.5) * 1.25;
  if (k === "shell") return Math.sin(t * 1.6) * 0.12;
  if (k === "dig") return o.dir * (vert ? 0.32 : 0.5) + Math.sin(t * 21) * 0.05;
  if (k === "puff") return Math.sin(t * 2.4) * 0.15;
  if (k === "rush" && !vert) return -1.25 * o.dir + Math.sin(t * 15) * 0.14;
  if (k === "run") return vert ? Math.sin(t * 14) * 0.3 : o.dir * 0.75 + Math.sin(t * 17) * 0.2;
  // a tired fish hangs from the line
  const limp = o.f.relic ? 0 : 0.35 * (1 - G.sta);
  if (vert) return -limp * o.dir + Math.sin(t * 3) * 0.1;
  return -(0.9 + limp) * o.dir + Math.sin(t * 4) * (0.06 + 0.16 * G.sta);
}
// A leap, in seconds: up to the surface, through the air, and back down
const RISE = 0.3,
  AIR = 0.85,
  SINK = 0.5,
  LEAP = RISE + AIR + SINK,
  // metres a second, every second
  GRAVITY = 26;
// something this long going through the surface
function wet(x, long) {
  splash(x, 2 + long / 22);
  for (let i = 0; i < 2; i++)
    G.parts.push({ x: x + R(-6, 6), y: 2, vx: 0, vy: 0, l: 1.4 - i * 0.35, r: 0, k: "o" });
  A.note(190, { to: 70, d: 0.22, g: 0.12, type: "triangle" });
}
// Where a leap has got to. The hook waits just under the surface while the fish is over it.
function leapStep() {
  const q = G.leap,
    t = LEAP - G.phT,
    under = 0.7;
  if (t < RISE) G.hook = lerp(q.from, under, Math.pow(t / RISE, 1.4));
  else if (t < RISE + AIR) {
    const u = (t - RISE) / AIR;
    G.hook = under;
    G.air = 4 * u * (1 - u) * q.high;
  } else {
    const u = clamp((t - RISE - AIR) / SINK, 0, 1);
    G.air = 0;
    G.hook = lerp(under, q.to, 1 - (1 - u) * (1 - u));
  }
  const out = G.air > under;
  if (out !== q.out) {
    q.out = out;
    wet(G.hk + G.jx, longOf(G.cur));
    buzz(out ? 40 : 60);
  }
}
// The fish is swung in on the rod. What it earned is already counted and saved.
function landingStep(dt) {
  const q = G.landing;
  if (!q) return;
  q.t += dt;
  q.beat += dt * lerp(2.2, 0.8, clamp(q.t / q.long, 0, 1));
  if (q.show && q.t < q.long && Math.random() < dt * 26)
    G.parts.push({
      x: q.x + R(-7, 7), y: R(-22, -4), vx: R(-8, 8), vy: R(-6, 10), g: 210, l: 0.4, r: R(0.8, 1.7), k: "s",
    });
  // with some news it is held up for a moment before its card
  if (q.show && q.news && q.t >= q.long + tagAt(q.news)) q.cheer();
  if (q.show && q.t >= q.long + (q.news ? heldFor(q.news) : 0)) showCatch();
  if (!q.show && (q.a -= dt * (q.cut == null ? 3.5 : 1 / DROP)) <= 0) G.landing = null;
}
function showCatch() {
  const q = G.landing,
    show = q && q.show;
  if (!show) return;
  q.show = null;
  if (q.news && q.t >= q.long) q.cut = q.t;
  show();
}
// The rod is a spring: it bends with the line, and whips back when the line goes.
function rodStep(dt) {
  const on = G.mode === "reel",
    o = G.cur,
    to = (key, v, rate) => (G[key] += (v - G[key]) * Math.min(1, dt * rate)),
    swung = !!(G.landing && G.landing.show && G.landing.t < G.landing.long),
    // the fish's tail can be felt in it
    throb = on && o && !calm ? Math.sin(o.beat * 6) * 0.07 * o.pow * G.ten : 0,
    pull = on
      ? 0.1 + G.ten * 0.8 + (G.ph === "run" ? 0.12 : 0) + throb
      : G.mode === "bite"
        ? 0.24
        : swung
          ? 0.42
          : G.nib * 0.14;
  if (calm) {
    to("bend", pull, 8);
    G.bendV = 0;
  } else {
    G.bendV += ((pull - G.bend) * 170 - G.bendV * 13) * dt;
    G.bend = clamp(G.bend + G.bendV * dt, -0.35, 1.15);
  }
  to("work", on || swung ? 1 : 0, 8);
  to("heft", swung ? 1 : 0, swung ? 9 : 4);
  to("lean", swung ? -0.16 : !on || calm ? 0 : G.hold ? -0.05 - G.ten * 0.15 : G.ph === "run" ? 0.07 : -0.02, 5);
  // the handle turns as line comes in, and backwards as it goes out
  if (!calm && G.hook > 0 && G.mode !== "cross")
    G.crank += clamp((G.reeled - G.hook) * 5, -15 * dt, 15 * dt);
  G.reeled = G.hook;
  // the end of the line, after a fish has gone
  to("flingX", 0, 5);
  to("flingY", 0, 9);
  G.recoil = Math.max(0, G.recoil - dt * 1.9);
  G.snapT += dt;
}
// How many times the hook can slip before this fish is off it, or 0 if it never slips
const slipsAt = () => {
  const { slips } = level(),
    { f } = G.cur;
  return slips && !G.part ? styleOf(f).slips || slips[f.r] : 0;
};
// What each move wants from the line, for a player who has just got it wrong
const ANSWER = {
  dig: "Pull gently while it holds on.",
  puff: "Wait while it is puffed up.",
  beat: "Let go each time it pulls.",
  twist: "Use shorter taps.",
  shell: "Let go until it looks out.",
  ink: "Tap gently until the ink clears.",
  run: "Let go when it runs.",
  rush: "Reel when it swims at you.",
  leap: "Let go when it leaps.",
};
function startMove(o, P) {
  const F = styleOf(o.f),
    n = G.seq.length,
    i = G.q,
    leap = G.next === "leap",
    k = nextMove();
  G.ph = k;
  if (!o.f.relic) startle(G.hk, G.hook, 90, o);
  G.wrong = G.miss = 0;
  G.told = false;
  if (leap) {
    G.next = null;
    G.leapt++;
    // the hook ends up deeper if there is another leap to come
    const down = G.leapt < leapsOf(o.f) ? 6.5 : 3.6;
    G.leap = {
      from: G.hook,
      to: Math.min(G.hookedAt, floorAt(G.hx) - 1, down),
      high: ((60 + longOf(o) * 0.35) / PPM) * (calm ? 0.6 : 1),
      out: false,
      held: 0,
    };
    // it goes over away from the boat, and turns while it is nose up, where it hardly shows
    if (o.dir < 0) o.rot = -o.rot;
    o.dir = 1;
  } else if (++G.q === n) {
    G.seq = moves();
    G.q = 0;
  }
  G.side = leap ? 1 : -G.side;
  G.pry = 0;
  G.phT = leap
    ? LEAP
    : k === "dig" || k === "shell"
      ? 8
      : F.len * (k === "beat" ? 1 : R(0.85, 1.25) * (0.6 + 0.5 * G.sta)) * (1 + (F.grow || 0) * i) +
        (k === "run" ? o.f.r * 0.08 : 0);
  G.tugT = leap ? R(1.1, 1.6) : i < n - 1 ? (F.in ?? 0.7) : R(...F.gap) + (F.seq[0] === "beat" ? 0 : (1 - G.sta) * 1.7);
  if (!G.saw[k]) {
    G.saw[k] = 1;
    S.moves[k] = (S.moves[k] || 0) + 1;
  }
  buzz(k === "beat" ? 30 : 50);
  ({
    leap: () => A.note(240, { to: 720, d: 0.3, g: 0.12, type: "triangle" }),
    run: () => A.note(190, { to: 120, d: 0.25, g: 0.1, type: "triangle" }),
    rush: () => A.note(260, { to: 560, d: 0.32, g: 0.09, type: "triangle" }),
    dig: () => A.note(110, { to: 82, d: 0.3, g: 0.16, type: "triangle" }),
    puff: () => A.note(150, { to: 330, d: 0.45, g: 0.1 }),
    beat: () => A.note(165, { d: 0.35, g: 0.08 }),
    shell: () => A.note(98, { to: 73, d: 0.4, g: 0.17 }),
    ink: () => {
      A.note(240, { to: 90, d: 0.5, g: 0.1, type: "triangle" });
      for (let i = 0; i < 10; i++)
        G.parts.push({
          x: G.hk + R(-14, 14),
          y: G.hook * PPM + R(-10, 20),
          vx: R(-40, 40),
          vy: R(-30, 24),
          l: R(0.8, 1.6),
          r: R(5, 12),
          k: "i",
        });
    },
    twist: () => {
      A.note(300, { d: 0.09, g: 0.07, type: "triangle" });
      A.note(360, { t: 0.1, d: 0.09, g: 0.07, type: "triangle" });
    },
  })[k]();
}
// How long the line slips for on Easy, in seconds, instead of snapping
const SLIP = 0.55;
function reel(dt) {
  if (prowl(dt) || breakaway(dt)) return;
  // The fish has stamina. While it lasts it keeps making its moves, and each move wants a different answer from the line.
  const o = G.cur,
    F = styleOf(o.f),
    P = power(o),
    g = grip(S.up.reel),
    sp =
      Math.min(
        1.75 * (1 + S.up.reel * 0.26) * (1 + Math.min(1, G.hookedAt / 60) * 1.3),
        Math.max(1.2, G.hookedAt / 4.4),
      ) * (F.pace || 1);
  G.reelT += dt;
  if (G.slip > 0) G.slip -= dt;
  if (G.free > 0) G.free -= dt;
  if (G.ph) {
    G.phT -= dt;
    if (G.phT <= 0) {
      if (G.leap) {
        // a leap with a loose line takes a lot out of it
        if (G.leap.held < 0.4) {
          G.free = 1.2;
          G.sta = Math.max(0, G.sta - 0.2);
        }
        G.hook = G.leap.to;
        G.leap = null;
        G.air = 0;
      }
      G.ph = null;
    }
  } else {
    G.tugT -= dt;
    if (!G.told && brewing()) {
      G.told = true;
      for (let i = 0; i < 4; i++)
        G.parts.push({
          x: G.hk + (G.jx || 0) + R(-7, 7),
          y: G.hook * PPM + R(-6, 6),
          vx: R(-12, 12),
          vy: R(-52, -30),
          l: R(0.7, 1.1),
          r: R(1.6, 3.2),
          k: "b",
        });
    }
    if (G.tugT <= 0 && G.sta > 0.06) startMove(o, P);
  }
  if (!G.wind && wild() && G.hook < G.hookedAt * 0.45) {
    G.wind = true;
    G.sta = Math.max(G.sta, o.f.r > 2 ? 0.9 : 0.65);
    G.tugT = Math.min(G.tugT, 0.6);
    UI.say = "It has found a second wind.";
    UI.sayT = 2.2;
    buzz([60, 40, 60]);
    A.note(150, { to: 300, d: 0.4, g: 0.12, type: "triangle" });
  }
  // near the boat a leaper has one more thing to try, however tired it is
  const leaps = G.hookedAt > 5.5 && G.leapt < leapsOf(o.f);
  if (leaps && !G.ph && !G.next && G.hook < 4.2) {
    G.next = "leap";
    G.sta = Math.max(G.sta, 0.35);
    G.tugT = TELL + 0.1;
    G.told = false;
  }
  const k = G.ph;
  G.tug = k === "run" ? G.phT : 0;
  const inz = G.ten > 0.45 && G.ten < 0.82,
    up =
      Math.max(
        level().least,
        ((0.74 * P) / grip(S.up.reel * level().reel)) * (0.65 + 0.35 * G.sta),
      ) * level().pull,
    hard = o.f.r * 0.35,
    tired = 1 + 0.5 * (1 - G.sta),
    hold = G.hold && G.slip <= 0,
    ease = (to, v) => {
      G.ten += (to - G.ten) * Math.min(1, dt * v);
    };
  if (hold) {
    let rise = 1,
      pace = inz ? 1.5 : 0.6;
    if (k === "run") {
      rise = 3.3 + hard;
      pace = 0.12;
    } else if (k === "rush") {
      rise = 0;
      pace = 1.25;
      ease(0.66, 3.4);
    } else if (k === "leap") {
      rise = 2.7 + hard;
      pace = 0;
      G.leap.held += dt;
    } else if (k === "dig") {
      rise = 0.85;
      pace = 0;
    } else if (k === "shell") {
      rise = 2.1;
      pace = 0;
    } else if (k === "ink") {
      pace *= 0.6;
    } else if (k === "puff") {
      rise = 2.9 + hard;
      pace = 0.08;
    } else if (k === "beat") {
      rise = 2.7 + hard;
      pace = 0.2;
    } else if (k === "twist") {
      rise = 1.9;
      pace *= 0.75;
    } else if (G.free > 0) {
      rise = 0.55;
      pace *= 1.6;
    }
    // it will not be brought in while it gets ready to leap
    if (G.next) pace *= 0.3;
    if (followed()) pace *= 0.6;
    G.ten += dt * up * rise;
    G.hook -= dt * sp * pace * tired;
    G.tick -= dt;
    if (G.tick <= 0) {
      A.tick(G.ten);
      G.tick = pace < 0.3 ? 0.16 : 0.09;
    }
  } else if (G.slip > 0) {
    // the line is slipping, and runs out a little
    ease(0.4, 7);
    if (G.hook < G.hookedAt + 1) G.hook += (dt * 1.4) / SLIP;
  } else if (k === "run") {
    ease(0.62, 3.4);
    G.hook += dt * (1.4 + P * 1.3) * (0.4 + 0.6 * G.sta);
  } else if (k === "rush") {
    G.ten -= dt * 1.5;
    G.slack += dt * (G.ten < 0.1 ? 0.5 : 0);
  } else if (k === "dig") G.ten -= dt * 0.55;
  else if (k === "puff") ease(0.52, 2.2);
  else if (k === "leap") ease(0.34, 3);
  else if (k === "shell") ease(0.24, 1.9);
  else if (k === "beat") {
    ease(0.55, 3);
    G.hook += dt * (0.5 + P * 0.5);
  } else if (k === "twist") {
    G.ten -= dt * 1.05;
    G.hook += dt * 0.3;
  } else {
    G.ten -= dt * 0.72;
    G.hook += dt * 0.2;
  }
  if (k === "rush") G.hook -= dt * 0.5;
  if (k === "twist") G.ten += Math.sin(G.t * 13) * dt * 0.9;
  // steady tension works a digging fish loose, and it comes up easily for a moment.
  // a turtle is the other way round: it looks out when the line goes easy
  if (k === "dig" || k === "shell") {
    if (k === "dig" ? inz : !hold && G.ten < 0.42) G.pry += dt / (0.75 + P * 0.4);
    if (G.pry >= 1) {
      G.ph = null;
      G.free = 1.2;
      G.sta = Math.max(0, G.sta - 0.1);
      buzz([40, 50, 40]);
      A.note(330, { to: 520, d: 0.2, g: 0.12, type: "triangle" });
      for (let i = 0; i < 14; i++)
        G.parts.push({
          x: G.hk + R(-24, 24),
          y: G.hook * PPM + R(10, 34),
          vx: R(-26, 26),
          vy: R(-30, -4),
          l: R(0.7, 1.3),
          r: R(1.2, 3.2),
          k: "b",
        });
    }
  }
  G.ten = clamp(G.ten, 0, 1);
  G.hook = Math.min(G.hook, floorAt(G.hx) - 0.8, G.hookedAt + 7);
  if (k === "leap") leapStep();
  else if (leaps) G.hook = Math.max(G.hook, 1.6);
  const well =
    k === "rush"
      ? hold
      : k === "dig" || k === "ink"
        ? inz
        : k === "twist"
          ? G.ten > 0.3 && G.ten < 0.82
          : k
            ? !hold
            : inz;
  if (k && hold && (k === "run" || k === "puff" || k === "beat"))
    G.phT = Math.min(G.phT + dt * 1.35, 2.6);
  if (k) {
    G.rdT += dt;
    G.miss = Math.max(0, G.miss + (well ? -2 : 1) * dt);
    if (well) G.rd += dt;
    else if (slipsAt() && (G.wrong += dt) >= level().late) {
      // it has been misread for too long, and the hook works looser
      G.wrong = -0.5;
      if (++G.slips >= slipsAt()) return lose("hook");
      A.slip();
      buzz(80);
      UI.say = "The hook slipped. " + ANSWER[k];
      UI.sayT = 2.2;
    }
  }
  G.sta = Math.max(
    0,
    G.sta -
      (dt * (k ? (well ? 1.7 : 0.12) : well ? 1 : 0.35) * g * (F.tire || 1) * weary(o)) /
        ((4.2 + o.f.r * 3.4 + o.q * 2.6 + tough() * 0.8) * level().stamina),
  );
  // it takes a breath before it puffs up or pulls in time
  const swell = G.ph === "puff" ? 1 : ["puff", "beat"].includes(nextMove()) ? brewing() * 0.3 : 0;
  G.swell += (swell - G.swell) * Math.min(1, dt * 6);
  G.spin += ((k === "twist" ? 1 : 0) - G.spin) * Math.min(1, dt * 7);
  G.ink = (G.ink || 0) + ((k === "ink" ? 1 : 0) - (G.ink || 0)) * Math.min(1, dt * (k ? 5 : 2.5));
  G.shut = (G.shut || 0) + ((k === "shell" ? 1 : 0) - (G.shut || 0)) * Math.min(1, dt * 7);
  // it swims about on the end of the line
  const jx =
    k === "leap"
      ? Math.min(68, W - 56 - G.hk)
      : k === "run"
      ? G.side * (34 + P * 16) * F.sway + Math.sin(G.t * 11) * 6
      : k === "dig"
        ? Math.sin(G.t * 19) * 2.5
        : k === "twist"
          ? coils(o)
            ? Math.sin(G.t * 3.7) * 24
            : Math.sin(G.t * 7.5) * 26
          : k === "puff"
            ? Math.sin(G.t * 2.4) * 7
            : k === "shell"
              ? 0
              : k === "rush"
                ? G.side * 20
                : Math.sin(G.t * 1.7) * (8 + 16 * G.sta) * F.sway;
  G.jx =
    (G.jx || 0) +
    (jx - (G.jx || 0)) *
      Math.min(
        1,
        dt * (k === "leap" ? 2.6 : k === "twist" || k === "dig" ? 7 : k === "run" ? 3.6 * Math.max(1, F.sway) : 2.4),
      );
  G.jx = clear(G.hk, G.jx);
  // while it is in its shell the line has to be slack, and it takes a moment to tighten again
  // afterwards. Neither is held against a steady hand
  const slack = k === "shell" || (F.seq[0] === "shell" && G.free > 0 && G.ten <= 0.45);
  if (G.reelT > 0.7 && k !== "leap" && !slack) {
    G.zoneT += dt;
    if (inz) G.zone += dt;
  }
  // too tight, too loose
  const was = G.strain;
  G.strain =
    G.ten > 0.88 ? G.strain + dt * (G.ten >= 1 ? 1.35 : 0.75) : Math.max(0, G.strain - dt * 0.34);
  if (!was && G.strain) {
    buzz([45, 50, 45]);
    A.note(1250, { to: 900, d: 0.18, g: 0.07, type: "triangle" });
  }
  G.slack = G.ten < 0.1 ? G.slack + dt : Math.max(0, G.slack - dt * 0.7);
  if (followed()) G.slack = Math.min(G.slack, slackAt() * 0.8);
  // The line holds until the One That Got Away has shown what it came to show.
  if (level().give === Infinity || G.part) {
    G.slack = Math.min(G.slack, 0.9);
    if (G.slip > 0) G.strain = 0;
    else if (G.ten >= 1) {
      G.strain = 0;
      G.slip = SLIP;
      A.slip();
      buzz(80);
      UI.say = G.part ? "It took some line back." : "The line slipped. Ease off sooner.";
      UI.sayT = 1.8;
      G.zoneT += 0.6;
    }
  } else if (G.strain >= snapAt()) return lose("snap");
  else if (G.slack >= slackAt()) return lose("slack");
  if (Math.random() < dt * (k === "run" || k === "rush" ? 22 : k === "twist" ? 16 : 6))
    G.parts.push({
      x: G.hk + G.jx + R(-10, 10),
      y: G.hook * PPM + R(-4, 16),
      vx: R(-10, 10),
      vy: R(-40, -16),
      l: 1.2,
      r: R(1, 2.8),
      k: "b",
    });
  if (G.hook <= 0.5) land();
}
// why: "snap" too tight, "slack" too loose, "hook" misread too often, "gone" nothing could have held it
function lose(why) {
  const o = G.cur,
    k = G.ph;
  G.ph = null;
  G.free = G.swell = G.spin = G.ink = G.shut = 0;
  o.st = "flee";
  o.bolt = 1;
  o.fall = 0;
  if (!o.f.relic) startle(G.hk, G.hook, 140, o);
  G.next = G.leap = null;
  // the end of the line starts from where the fish had it
  G.flingX = G.jx || 0;
  G.flingY = G.air * PPM;
  G.recoil = calm ? 0 : 1;
  G.snapT = 0;
  if (!calm) G.lean = why === "snap" ? -0.34 : -0.24;
  for (let i = 0; i < 14; i++)
    G.parts.push({
      x: G.hk + G.flingX + R(-14, 14),
      y: Math.max(4, G.hook * PPM + R(-10, 16)),
      vx: -(G.side || 1) * R(0, 34),
      vy: R(-60, -20),
      l: R(0.7, 1.3),
      r: R(1.4, 3.6),
      k: "b",
    });
  G.air = 0;
  o.shy = 9.5;
  o.dir = G.side || 1;
  G.cur = null;
  if (o.f.relic) dropRelic(o);
  callOff();
  offTheLine(o);
  // the Follower does not come back for another go, and the Nothing finds somewhere else
  if (o.f.id === "follower" || o.f.id === "nothing") o.leave = true;
  G.hold = false;
  G.tug = 0;
  G.wait = 0;
  G.cool = 0.35;
  G.jx = 0;
  if (why === "snap" || why === "gone") {
    G.mode = "raise";
    G.snapped = true;
    A.note(900, { to: 140, d: 0.22, g: 0.22, type: "triangle" });
    buzz(150);
    UI.say =
      "The line snapped. " + ((k !== "rush" && ANSWER[k]) || "Ease off before the red.");
  } else {
    G.mode = "wait";
    A.slip();
    buzz(80);
    UI.say = o.f.relic
      ? "It sank back into the weed. Keep the line tight."
      : why === "hook"
        ? "It threw the hook. " + ANSWER[k]
        : k === "rush"
          ? "It outran your line. Reel when it swims at you."
          : "It shook the hook loose. Keep the line tight.";
  }
  UI.sayT = 3;
  S.away = (S.away || 0) + 1;
  react("lost");
}
function splash(x, n) {
  for (let i = 0; i < n * 4; i++)
    G.parts.push({
      x: x + R(-5, 5),
      y: -2,
      vx: R(-38, 38),
      vy: R(-80, -26),
      g: 210,
      l: 0.6,
      r: R(1, 2.4),
      k: "s",
    });
}
function land() {
  const o = G.cur,
    // as this one looks, for its card and wherever it goes after that
    f = dressed(o, o.f, o.look),
    size = longOf(o),
    x = G.hk + (G.jx || 0);
  G.fish.splice(G.fish.indexOf(o), 1);
  callOff();
  G.visit = null;
  // It is paid for and saved here, before it is swung in, so closing the page cannot lose it.
  const swing = (show, news, cheer) => {
    if (calm) return show();
    G.landing = {
      f,
      size,
      show,
      news,
      cheer,
      x,
      from: x,
      dir: o.dir,
      rot: o.rot,
      beat: o.beat ?? 0,
      t: 0,
      long: 0.62 + size / 400,
      a: 1,
    };
  };
  G.cur = null;
  G.jx = 0;
  G.ph = null;
  G.hook = 0;
  G.mode = "card";
  G.hold = false;
  G.cool = 0.45;
  G.ink = G.shut = 0;
  wet(x, 30 + size);
  react("catch");
  if (f.relic) return swing(landRelic(f));
  const cm = Math.round(lerp(f.c0, f.c1, o.q)),
    grade = gradeOf(f, cm, o.q),
    steady = G.zoneT > 0 ? G.zone / G.zoneT : 0,
    good = steady >= 0.55;
  const worth = RV[f.r] * WATERS[f.w].mult * (f.hid ? 1.5 : f.pays || 1);
  let pay = 1.12 * worth * sizePay(o.q, grade) * (1 + (good ? 0.3 : steady * 0.3));
  const wise = G.rdT > 0.8 && G.rd / G.rdT >= 0.8;
  if (wise) pay *= 1.2;
  if (G.wx === "mist") pay *= 1.2;
  if (f.lit) pay *= 2;
  pay = Math.max(1, Math.round(pay));
  const e = S.sp[f.id],
    isNew = !e,
    big = has(f, "trophy"),
    was = e?.best, // the longest before this one
    rec = !isNew && cm > was;
  if (isNew) {
    S.sp[f.id] = { n: 1, best: cm, w: 0 };
    delete S.hunt[f.id];
    delete S.signs[f.id];
  }
  else {
    e.n++;
    if (rec) e.best = cm;
  }
  const litNew = f.lit && !S.sp[f.id].m;
  if (f.lit) {
    S.sp[f.id].m = (S.sp[f.id].m || 0) + 1;
    S.moonlit = (S.moonlit || 0) + 1;
    if (litNew) S.sp[f.id].mw = 0; // not yet looked at in the Moonlit Sketchbook
  }
  // a steady hand and a good read together
  const clean = good && wise,
    cleanNew = clean && !has(f, "clean");
  if (clean) S.sp[f.id].c = (S.sp[f.id].c || 0) + 1;
  const n = S.sp[f.id].n,
    trophy = !big && has(f, "trophy");
  let bonus = 0,
    bt = "";
  const base = worth;
  if (isNew) {
    bonus = Math.round(base * 1.5);
    bt = "First sketch";
  } else if (n === 4) {
    bonus = Math.round(base * 2.5);
    bt = "Second study finished";
  } else if (n === 10) {
    bonus = Math.round(base * 5);
    bt = "Third study finished";
  }
  S.coins += pay + bonus;
  S.earned += pay + bonus;
  S.caught++;
  oneFewer();
  if (S.caught === 1) journeyGifts();
  const postcard = f.id === "traveller" ? meetTraveller() : null,
    ate = f.id === "follower" ? G.ate : "",
    guise = f.id === "nothing" ? meetNothing() : null,
    tale = f.id === "gotaway" ? meetGotAway() : null;
  const star = putUp(f.id);
  save();
  const card = { n, star, f, cm, q: o.q, weather: G.wx, wise, pay, bonus, bt, isNew, was, rec, good, litNew, trophy, clean, cleanNew, postcard, ate, guise, tale };
  let cheered = false;
  const cheer = () => {
    if (cheered) return;
    cheered = true;
    A.win(f.r);
    if (trophy || (rec && n > 3)) A.record(f.r);
    buzz(f.r > 1 ? [60, 60, 60, 60, 140] : 70);
  };
  swing(() => {
    cheer();
    UI.card(card);
  }, newsOf(card), cheer);
}
function takeBottle() {
  if (!G.bottle) return;
  G.bottle = null;
  G.grab = false;
  A.coin();
  splash(W * 0.8, 2);
  G.bottleT = R(200, 300);
  const coins = Math.round(RV[0] * WATERS[S.open - 1].mult) * 5;
  S.coins += coins;
  S.earned += coins;
  save();
  toast(`A bottle with coins inside. <b>+${fmt(coins)}</b>`);
  UI.refresh();
}
function awayPay() {
  settle();
  const h = Math.min(8, (Date.now() - S.last) / 36e5),
    p = Math.floor(h * POT[S.up.pot]);
  if (S.up.pot && h > 0.08 && p > 0) {
    S.coins += p;
    S.earned += p;
    save();
    toast(`Your crab pot filled up while you were away. <b>+${fmt(p)}</b>`);
    UI.refresh();
  }
}

export {
  better,
  lose,
  lureIn,
  learnt,
  setHook,
  press,
  splash,
  TOP,
  LOCK,
  stroke,
  bump,
  BANDS,
  current,
  stands,
  lampR,
  liftRing,
  raiseOn,
  raiseOff,
  release,
  snapAt,
  slackAt,
  bringUp,
  step,
  brewing,
  sign,
  slipsAt,
  takeBottle,
  awayPay,
};

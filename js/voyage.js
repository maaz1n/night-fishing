import { WATERS, CH2, FERRY_STOPS } from "./data.js";
import { RELICS, RBY, asCatch } from "./relics.js";
import { S, G } from "./state.js";
import { save } from "./save.js";
import { R, clamp, lerp, pick, seen, seenIn, calm } from "./util.js";
import { A, buzz } from "./audio.js";
import { W, reach, offset, floorAt, beside, addFish, choose, stock } from "./scene.js";
import { better, lureIn, learnt, setHook } from "./game.js";
import { clearPassing } from "./passing.js";
import { toast, UI } from "./ui.js";
import { guest } from "./myths.js";
import { leader, won } from "./habits.js";
import { shy } from "./lures.js";
import { SHUT, blush, dusk, patient, dawns, dayIn, sunStep, sunrise } from "./daylight.js";

/* ---------- The ferry route ---------- */
// How each of the three waters is fished, the things to find in them, and the crossing at the end

// The optional crossing needs a sighting and a few sketches at each stop.
const routeReady = (w) => !!S.sights[w] && seenIn(w) >= WATERS[w].goal;
const crossingReady = () => !!S.cross || FERRY_STOPS.every(routeReady);
const covered = (i) => (i === CH2 && S.ticket === "bay") || (S.ticket === "route" && FERRY_STOPS.includes(i)),
  fare = (i) => (covered(i) ? 0 : WATERS[i].cost),
  // enough sketches, or a ticket and whatever used to be asked of its holder
  charted = (i) =>
    seen() >= WATERS[i].need || (covered(i) && (i === CH2 || routeReady(i - 1))),
  canPass = (i) => i === S.open && i < WATERS.length && charted(i) && S.coins >= fare(i);
const tool = (slot, id) => (id ? S.wear[slot] === id : !!S.wear[slot]);

function clearWay() {
  G.bloom = G.win = G.rib = G.relic = G.hang = G.parade = null;
  G.watch = null;
  G.wayT = 2.5;
  G.relicT = R(22, 40);
  G.snag = G.ride = G.suns = G.sunT = 0;
  G.sunset = null;
  G.wxN = 0;
}

/* ----- flowers, windows and the ribbon ----- */
const UNDER = [0.3, 3.8], // how far below an open flower its light reaches
  POOL = 118, // and how far to either side of its middle, in pixels
  RIBBON = 2.8; // half the height of the ribbon
// The stems and the houses stand in the water at even gaps, and go by as the boat rows.
// s is which way a stem leans, or which side of the hook something is on.
function stems() {
  const gap = 2 * Math.min(W * 0.27, 104),
    o = offset() - G.hx,
    l = [];
  for (let n = Math.floor((o - 60) / gap) - 1; (n + 0.5) * gap - o < W + 60; n++) {
    const x = (n + 0.5) * gap - o;
    if (x > -60) l.push({ x, s: n % 2 ? -1 : 1 });
  }
  return l;
}
// the nearest stem that is not right behind the line
const flowerX = (s) =>
    stems()
      .map((q) => q.x)
      .filter((x) => (x - G.hx) * s > 24)
      .sort((a, b) => (a - b) * s)[0],
  houseX = (n) => n * W - offset(),
  // the nearest house far enough to that side to throw its light across the hook
  house = (s) =>
    s ? Math.ceil((G.hx + W * 0.2 + offset()) / W) : Math.floor((G.hx - W * 0.2 + offset()) / W);
// How far across the street from its house a place is, and how much of a lit window's light gets there
const across = (w, x) => (x - houseX(w.n)) * (w.s ? -1 : 1);
function beam(w, x) {
  const u = across(w, x);
  return u < 0 ? 0 : clamp((1 - u / w.r) * 6, 0, 1);
}
// Lights and finds stay where they are in the water, so the boat has to be over them
const NEAR = 50,
  inPool = () => Math.abs(G.hk - G.bloom.px) < POOL,
  inBeam = () => beam(G.win, G.hk) > 0,
  byRelic = () => Math.abs(G.hk - G.relic.x) < NEAR;
// The row of lit fish that swims by, from the first (0) to the last (7)
const paradeX = (p, i) => p.x - 40 + ((W + 260) * p.t) / 9 - i * 24;
// a depth near the hook if it is down, or near the surface if the boat is idle
function nearby(a, b, lo) {
  const top = reach() - b;
  return G.mode === "wait"
    ? clamp(G.hook + R(-6, 6), lo, Math.max(lo, top))
    : R(lo, Math.max(lo + 1, Math.min(top, a)));
}
const moving = () => G.up || (G.hold && G.holdT > 0.14);
const quiet = () => (G.mode === "wait" || G.mode === "idle") && !UI.open && !G.fading;
// nothing new lights up while the boat is rowing past
const still = () => quiet() && Math.abs(G.vx) < 0.01;

function wayStep(dt) {
  if (!FERRY_STOPS.includes(S.loc)) return;
  const p = G.parade;
  if (p && (p.t += dt) > 9 && (paradeX(p, 7) > W + 20 || paradeX(p, 0) < -20)) G.parade = null;
  if (S.loc === 5) {
    const b = G.bloom;
    if (b) {
      b.l -= dt;
      // it shuts once it is out of sight
      if (b.px < -POOL || b.px > W + POOL) b.l = Math.min(b.l, SHUT);
      blush(b, dt);
      b.a += ((b.l > SHUT ? 1 : 0) - b.a) * Math.min(1, dt * 2.2);
      if (b.l <= 0) {
        G.bloom = null;
        G.wayT = R(3, 6);
      }
    } else if (still() && (G.wayT -= dt) <= 0) {
      const d = nearby(12, 3.2, 2.4),
        side = pick([-1, 1]),
        s = floorAt(flowerX(side)) > d + 1.5 ? side : 1, // it is always deeper out to sea
        x = flowerX(s);
      // its light hangs towards the hook
      G.bloom = { d, x, px: lerp(x, G.hx, 0.72), l: 15, a: 0, k: 0 };
      [554, 740, 880].forEach((f, i) => A.note(f, { t: i * 0.14, a: 0.03, d: 0.9, g: 0.035 }));
      if (!S.play[5] && !G.parade) G.parade = { t: 0, d: G.bloom.d + 2.4, x: 0 };
    }
  } else if (S.loc === 6) {
    const w = G.win;
    if (w) {
      w.l -= dt;
      const u = across(w, G.hx);
      if (u < -W * 0.6 || u > w.r + W * 0.6) w.l = Math.min(w.l, 1.2);
      w.a += ((w.l > 1.2 && !w.done ? 1 : 0) - w.a) * Math.min(1, dt * 3);
      if (G.mode === "wait" && !w.done && inBeam()) {
        if (G.hook > w.d + 1) w.lo = true;
        if (w.lo && G.up && G.hook < w.d + 0.2) throughWindow(w);
      }
      if (w.l <= 0) {
        G.win = null;
        G.wayT = R(3, 6);
      }
    } else if (still() && (G.wayT -= dt) <= 0) {
      const d = WINDOWS.filter((d) => d < reach() - 1.4),
        // the Bell Keeper sleeps beside one
        big = G.fish.find((o) => o.legend && !o.leave),
        c = d.filter((d) => (big ? Math.abs(d - big.d) < 5 : G.mode === "wait" ? Math.abs(d - G.hook) < 8 : d < 16)),
        at = pick(c.length ? c : d),
        side = pick([0, 1]),
        s = floorAt(houseX(house(side))) > at + 2 ? side : 1,
        n = house(s);
      // r: its light goes right across the street and a little past the hook
      G.win = { d: at, s, n, r: Math.max(W * 0.86, Math.abs(G.hx - houseX(n)) + W * 0.2), l: 22, a: 0 };
      A.note(392, { a: 0.02, d: 0.7, g: 0.05, type: "triangle" });
      A.note(587, { t: 0.1, a: 0.02, d: 0.9, g: 0.04 });
    }
  } else {
    const top = reach() - 1.5,
      r = G.rib || (G.rib = { b: Math.min(9, top), d: 9, p: R(0, 60) });
    r.p += dt;
    // The Ferryman brings it along. Otherwise it wanders, but never so far from the hook that you
    // cannot catch it up
    const big = G.fish.find((o) => o.legend && !o.leave);
    if (big) r.b += (big.d - r.b) * Math.min(1, dt * 0.3);
    else if (G.mode === "wait" && Math.abs(r.b - G.hook) > 7) r.b += (G.hook - r.b) * dt * 0.07;
    sunStep(dt);
    // It keeps away from the small suns.
    if (G.suns) r.b += Math.sign(r.d - G.hook) * dt * 1.6;
    r.d = clamp(r.b + Math.sin(r.p * 0.2) * 5 + Math.sin(r.p * 0.083 + 1) * 3, 3, Math.max(3, top));
    if (G.mode !== "wait") G.ride = 0;
    else if (inRibbon()) {
      if (!(G.cur && G.cur.at)) G.ride += dt / 3.6;
    } else G.ride = Math.max(0, G.ride - dt / 7);
  }
  relicStep(dt);
}
const WINDOWS = Array.from({ length: 10 }, (_, i) => 4.5 + i * 6);
const inRibbon = () => !!G.rib && Math.abs(G.hook - G.rib.d) < RIBBON;

function arrive(f, d) {
  const o = f && addFish(false, clamp(d, 1.2, floorAt(G.hk) - 0.8), f);
  if (!o) return null;
  beside(o, R(125, 180));
  o.a = 0.15;
  o.q = Math.max(o.q, Math.random());
  return o;
}
// Hold the line and pause the bite while the player watches the first shoal.
const SIGHT = {
  5: ["Eight lights under the flower", "A ninth turns back on its own."],
  6: ["Down the old harbour steps", "They wait under the landing bell."],
  7: ["Right up to your lantern", "At the edge of the light they scatter."],
};
const WATCH_TIME = 6;
function watchStep(dt) {
  G.watch += dt;
  UI.say = SIGHT[S.loc][G.watch < 3.35 ? 0 : 1];
  UI.sayT = 0.2;
  if (G.watch < WATCH_TIME) return;
  S.sights[S.loc] = 1;
  save();
  UI.refresh();
  G.watch = null;
  G.mode = "wait";
  UI.say = "You make a quick sketch before they go.";
  UI.sayT = 1.6;
}
const special = () => G.cur && guest(G.cur);
// A shoal never displaces an approaching legend, moonlit fish or myth.
function draw(n, extra, say) {
  let big = null;
  if (!special()) {
    big = leader();
    const o = big || arrive(won() || better(G.hook, n), G.hook + R(-0.8, 0.8));
    if (o) {
      if (G.cur) G.cur.st = "swim";
      G.techAt = G.t;
      lureIn(o);
    }
  }
  for (let i = 0; i < extra; i++) arrive(choose(G.hook, true), G.hook + R(-2.6, 2.6));
  G.wait = 0;
  G.ring = 1;
  learnt();
  // a legend may be at the hook already, and would be off if it went on rising
  if (big) G.up = false;
  // and the message is the same as for any other fish
  UI.say = say;
  UI.sayT = 1.8;
  if (S.sights[S.loc] !== 1) {
    G.mode = "watch";
    G.watch = 0;
    G.hold = G.up = false;
    G.parade = null;
    UI.say = SIGHT[S.loc][0];
  }
  A.note(660, { to: 990, d: 0.2, g: 0.09, type: "triangle" });
  buzz(40);
}
// One of the two fish of the day is at the hook, ahead of anything else
function dayCome(f, text) {
  const o = shy(f);
  if (!o) return false;
  if (G.cur) G.cur.st = "swim";
  lureIn(o);
  G.wait = 0;
  G.ring = 1;
  UI.say = text;
  UI.sayT = 2.4;
  buzz(40);
  return true;
}
function throughWindow(w) {
  if (G.cur && G.cur.at) return;
  w.done = true;
  w.l = Math.min(w.l, 2.4);
  draw(3, 2, "Something followed you out.");
}
// true: this water has answered, so nothing else happens to the hook just now
function wayLogic(dt) {
  if (!FERRY_STOPS.includes(S.loc) || (G.cur && G.cur.at)) return false;
  const r = G.relic;
  if (r && !special() && byRelic() && Math.abs(G.hook - r.d) < 1.2) {
    if (moving()) return true;
    // the line draws the weed in
    r.x += (G.hk + r.s * 13 - r.x) * Math.min(1, dt * 3);
    if (G.cur) {
      G.cur.st = "swim";
      G.cur = null;
    }
    G.wait = 0;
    if ((G.snag += dt / 0.9) >= 1) snag();
    return true;
  }
  G.snag = 0;
  if (S.loc === 5) {
    const b = G.bloom,
      u = b ? G.hook - b.d : 0;
    if (b && !b.done && inPool() && u > UNDER[0] && u < UNDER[1] && !moving()) {
      const late = special() ? null : dusk(b);
      if (late !== null) {
        // Nothing else comes while it waits for the flower to shut.
        if (G.cur) G.cur.st = "swim";
        G.cur = null;
        b.k = late;
        if (late < 1) return true;
        b.done = true;
        const f = dayIn(5);
        if (!dawns(f) || !dayCome(f, "Something slipped out as it shut."))
          draw(2, 3, "It shut. Only the usual ones came out.");
        return !G.cur;
      }
      if ((b.k += dt / 1.3) >= 1) {
        b.done = true;
        b.l = Math.min(b.l, 4);
        draw(2, 3, "They have come to the light.");
      }
      return !G.cur;
    }
    if (b && !G.cur && !special() && patient(b)) return true;
  }
  if (S.loc === 7) {
    const sun = sunrise(dt, G.rib ? Math.abs(G.hook - G.rib.d) : 99, special() || G.fish.some(guest));
    if (sun === false) return true;
    if (sun === true) {
      UI.say = "They went out again, one by one.";
      UI.sayT = 2.4;
    } else if (sun) dayCome(sun, "It has brought its own light.");
    if (sun) return true;
  }
  if (S.loc === 7 && inRibbon()) {
    if (G.ride >= 1) {
      G.ride = 0;
      G.rib.b = clamp(G.hook + pick([-1, 1]) * R(5, 9), 5, Math.max(5, reach() - 4));
      G.parade = { t: 0, d: G.hook + 1.6, x: 0 };
      draw(3, 3, "A whole procession.");
      return true;
    }
    return !G.cur;
  }
  return false;
}
function wayTip() {
  const d = G.hook,
    q = G.relic;
  if (q && !G.cur && !byRelic() && Math.abs(d - q.d) < 3 && q.x > 0 && q.x < W)
    return "Something glints to one side. Bring the line up and row to it";
  if (S.loc === 5) {
    const b = G.bloom;
    if (!b || b.done || G.cur) return "";
    if (!inPool()) return "The flower's light is to one side. Bring the line up and row to it";
    if (b.dawn > 0 && dusk(b) !== null) return "It is about to shut. Wait there";
    return d < b.d + UNDER[0]
      ? "A flower is open below. Stop just under it"
      : d > b.d + UNDER[1]
        ? "A flower is open above. Raise to just under it"
        : "You are in its light. Wait there";
  }
  if (S.loc === 6) {
    const w = G.win;
    if (!w || w.done || G.cur) return "";
    if (!inBeam()) return "The window's light does not reach here. Bring the line up and row to it";
    return w.lo
      ? "Now hold Raise, back up through its light"
      : "A window is lit below. Go down past it";
  }
  const r = G.rib;
  if (!r || G.cur) return "";
  if (G.suns) return "Something is lighting up. Keep still";
  return inRibbon()
    ? "You are in the ribbon. Stay with it"
    : r.d < d
      ? "The ribbon is above. Raise to it"
      : "The ribbon is below. Go down to it";
}

/* ----- things to find ----- */
// in the weed, just to one side of the line
function putRelic(id, d, l) {
  const s = pick([-1, 1]);
  G.relic = { id, d, l, s, x: G.hk + s * 13 };
}
const missing = () => RELICS.filter((r) => r.w === S.loc && !S.art[r.id]);
function relicStep(dt) {
  const r = G.relic;
  if (r) {
    // one left behind is given up, and another turns up sooner
    const gone = r.x < -W * 0.5 || r.x > W * 1.5;
    if (gone || (G.mode !== "reel" && (r.l -= dt) <= 0)) {
      G.relic = null;
      G.relicT = gone ? R(12, 25) : R(40, 70);
    }
    return;
  }
  if (!still() || (G.relicT -= dt) > 0) return;
  const c = missing().filter((q) => q.d0 < reach() - 1),
    f = c.length ? pick(c) : RBY.r_coins,
    d = R(f.d0, Math.min(f.d1, reach() - 0.6));
  putRelic(f.id, d, 110);
  A.note(1568, { a: 0.02, d: 0.8, g: 0.04 });
  A.note(2093, { t: 0.15, a: 0.02, d: 1, g: 0.03 });
  toast(`Something glints in the weed at ${Math.round(d)} m.`);
}
function snag() {
  const r = G.relic,
    f = asCatch(r.id),
    o = { f, d: G.hook, home: G.hook, x: G.hk, dir: 1, v: 0, p: 0, shy: 0, q: 0.3, a: 1, rot: 0 };
  G.relic = null;
  G.snag = 0;
  G.fish.push(o);
  G.cur = o;
  setHook();
  UI.say = "It has caught. Bring it up steadily";
  UI.sayT = 1.8;
}
// the line went, and it drifted back into the weed
function dropRelic(o) {
  G.fish.splice(G.fish.indexOf(o), 1);
  // Drift beyond the snag radius even when the line is already at its limit.
  const d = G.hook + 2 <= reach() ? G.hook + 2 : Math.min(G.hook - 2, reach());
  putRelic(o.f.id, d, 70);
}
// Pays for a find at once, and gives back what shows it
function landRelic(f) {
  const isNew = !S.art[f.id] && f.id !== "r_coins",
    pay = Math.round(WATERS[S.loc].mult * (isNew ? 70 : 45));
  if (isNew) S.art[f.id] = 1;
  S.coins += pay;
  S.earned += pay;
  let gift = null;
  if (isNew && RELICS.every((r) => S.art[r.id]) && !S.own.includes("bell")) {
    S.own.push("bell");
    gift = "Little brass bell";
  }
  G.relicT = R(80, 130);
  save();
  return () => {
    A.win(isNew ? 2 : 0);
    buzz([60, 60, 110]);
    UI.find({ f, pay, isNew, gift, n: Object.keys(S.art).length });
  };
}

/* ----- the hanging lantern ----- */
const HANG = 4.5; // metres either way
function hangLamp() {
  if (G.mode !== "wait" || !tool("hang")) return;
  G.hang = G.hang && Math.abs(G.hang.d - G.hook) < 1.5 ? null : { d: G.hook, a: 0 };
  G.wait = 0;
  A.note(G.hang ? 440 : 330, { to: G.hang ? 587 : 262, d: 0.22, g: 0.09, type: "triangle" });
}
const byLamp = (d) => !!G.hang && Math.abs(d - G.hang.d) < HANG;

/* ----- the crossing ----- */
// The lamps go down, the ray leads the shoal underneath, one straggler goes back for another, the lamps come up
const CROSS = { ray: [3, 14], shoal: [7, 23], back: [17, 25], end: 29 },
  SAY = [
    [0.6, 4, "You cup a hand over your lantern."],
    [6, 10, "A familiar light."],
    [10, 14, "And a shadow with wings."],
    [14, 17, "Eight lights. Then eight more."],
    [20.6, 24.4, "One turns back for your little fish."],
    [25, 28.5, "You raise your lantern in reply."],
  ];
const canCross = () => S.loc === 7 && crossingReady();
function startCross() {
  if (G.mode !== "idle" || UI.open || G.fading || !canCross()) return;
  G.mode = "cross";
  G.cross = 0;
  G.wx = "clear";
  G.wxT = R(40, 60);
  G.fish = [];
  G.bottle = null;
  G.relic = G.hang = null;
  clearPassing();
  UI.sayT = 0;
  document.getElementById("toasts").replaceChildren();
  [392, 330, 262].forEach((f, i) => A.note(f, { t: i * 0.4, a: 0.05, d: 1.6, g: 0.06 }));
}
function crossStep(dt) {
  const was = G.cross,
    t = (G.cross += dt),
    at = (x) => was < x && t >= x;
  G.dim += ((t < CROSS.end - 3.5 ? 1 : 0) - G.dim) * Math.min(1, dt * (calm ? 6 : 1.3));
  const s = SAY.find((s) => t >= s[0] && t < s[1]);
  UI.say = s ? s[2] : "";
  UI.sayT = s ? 0.3 : 0;
  const n = (f, o) => A.note(f, { a: 0.4, d: 3.5, g: 0.06, ...o });
  if (at(3.4)) n(98, { g: 0.12, to: 110 });
  if (at(6)) n(147, { g: 0.09 });
  for (let i = 0; i < 16; i++)
    if (at(CROSS.shoal[0] + 0.4 + i * 0.8))
      n([523, 587, 659, 784, 880, 784, 659, 587][i % 8], { a: 0.03, d: 1.5, g: 0.035 });
  if (at(20.4)) n(988, { a: 0.02, d: 0.5, g: 0.05 });
  if (at(21.2)) n(1175, { a: 0.02, d: 0.9, g: 0.05 });
  if (t >= CROSS.end) endCross();
}
function endCross() {
  if (G.mode !== "cross") return;
  G.mode = "idle";
  G.cross = null;
  G.cool = 0.4;
  UI.sayT = 0;
  stock(true);
  if (!S.cross) {
    S.cross = 1;
    if (!S.own.includes("pane")) S.own.push("pane");
    save();
    UI.refresh();
    UI.home();
  }
}

export {
  SIGHT,
  WATCH_TIME,
  watchStep,
  fare,
  charted,
  canPass,
  routeReady,
  crossingReady,
  tool,
  clearWay,
  wayStep,
  wayLogic,
  wayTip,
  inRibbon,
  stems,
  POOL,
  beam,
  paradeX,
  houseX,
  RIBBON,
  WINDOWS,
  HANG,
  hangLamp,
  byLamp,
  dropRelic,
  landRelic,
  CROSS,
  canCross,
  startCross,
  crossStep,
  endCross,
};

import { BY, PPM, TROPHY } from "./data.js";
import { S, G } from "./state.js";
import { R, calm, clamp, lerp, TAU } from "./util.js";
import { A, buzz } from "./audio.js";
import { has } from "./mastery.js";
import { dressed } from "./looks.js";
import { drawFish, longOf, sizeOf } from "./fish.js";
import { addFish, floorAt, reach, H, SURF, W } from "./scene.js";
import { copy, drawHiding, newCoat, nooks, putOn } from "./hiding.js";
import { DISGUISE } from "./myth-art.js";
import { save } from "./save.js";
import { setHook } from "./game.js";
import { endTurn, guest, hideout, met, turnOf, whereabouts } from "./myths.js";
import { toast, UI } from "./ui.js";

/* ---------- The myths on the water ---------- */
// A myth belongs to whichever water it is met in.
export function arrive(id, d) {
  const o = addFish(false, d, { ...BY[id], w: S.loc });
  o.pow = 0.9; // so that it has a pose, and its lantern is lit
  o.v = 16;
  return o;
}
// It has been seen for the first time, so the sketchbook has an outline of it from now on.
export function sight(f) {
  if (met(f)) return;
  S.signs[f.id] = 1;
  save();
}

/* ----- the Traveller ----- */
// Whether it is in the picture. From far off its lantern shows.
const inView = (o) => {
  const y = SURF - G.cam + o.d * PPM;
  return o.x > 10 && o.x < W - 10 && y > 40 && y < H - 60;
};
const QUIET = ["idle", "wait"];
export function travelStep(dt) {
  const seen = G.fish.find((o) => o.f.id === "traveller" && !o.known && inView(o));
  if (seen) {
    seen.known = true;
    endTurn();
    sight(seen.f);
    save();
  }
  if (!QUIET.includes(G.mode) || UI.open || G.fading || (G.roadT -= dt) > 0) return;
  G.roadT = 15;
  const { d0, d1 } = BY.traveller,
    low = Math.min(d1, reach() - 0.4);
  if (!turnOf("traveller") || whereabouts(save) !== S.loc || low < d0 + 0.5 || G.fish.some(guest)) return;
  const o = arrive("traveller", R(d0, low));
  o.life = 80;
  G.roadT = o.life + R(60, 100);
  A.note(784, { a: 0.05, d: 1.1, g: 0.045 });
  A.note(1047, { t: 0.26, a: 0.05, d: 1.1, g: 0.04 });
  A.note(988, { t: 0.52, a: 0.05, d: 1.6, g: 0.035 });
  toast("A small light is going by, down in the water.");
}
// It is curious about any hook that hangs still near it, and comes ahead of the other fish. Returns it
// when it has made up its mind.
const NEAR = 160; // pixels
export function curious(dt) {
  if (G.up || G.wait < 0.5 || G.cur?.at || (G.cur && guest(G.cur))) return null;
  const o = G.fish.find(
    (o) => o.f.id === "traveller" && o.st === "swim" && !o.leave && !(o.shy > 0),
  );
  if (!o || Math.hypot(o.x - G.hk, (o.d - G.hook) * PPM) > NEAR || Math.random() > dt * 1.2)
    return null;
  if (G.cur) G.cur.st = "swim";
  return o;
}

/* ----- the Follower ----- */
// When it is its turn, it comes to the first fish that suits it.
const DEEP = 10, // how deep the fish has to be hooked, in metres
  SNACK = 88, // the longest fish it can swallow, as drawn
  LONG = 9; // how many seconds it follows for
// It leaves alone anything that would be a sad loss: a new kind, a first trophy, or a rare visitor.
const tempting = (o) =>
  !guest(o) &&
  !o.f.relic &&
  !o.f.hid &&
  !!S.sp[o.f.id] &&
  (has(o.f, "trophy") || o.q < TROPHY) &&
  sizeOf(o) <= SNACK &&
  G.hook >= DEEP &&
  floorAt(G.hx) > G.hook + 3.5;
// A fish has just been hooked.
export function scent(o) {
  G.tail = null;
  if (!turnOf("follower") || !tempting(o)) return;
  G.tail = { prey: o, o: null, wait: R(0.6, 1.1), t: 0, near: 0.12, idle: 0, bite: 0 };
}
// Whether it is behind the fish on the line. A frightened fish pulls back, but it does not shake the
// hook loose.
export const followed = () => !!G.tail?.o;
// These want a loose line.
const LET_GO = ["run", "puff", "beat", "shell", "leap"],
  PAUSE = 0.45; // seconds without reeling before it takes an interest
const ease = (u) => ((u = clamp(u, 0, 1)), u * u * (3 - 2 * u)),
  part = (t, a, b) => ease((t - a) / (b - a));
// The bite, in seconds
const BITE = 1.3;

// Where it is, with the point `along` its length held at x, y in the water
function place(o, along, x, d) {
  const L = longOf(o);
  o.x = x - o.dir * Math.cos(o.rot) * along * L;
  o.d = d - (o.dir * Math.sin(o.rot) * along * L) / PPM;
}
function appear(q) {
  const { prey } = q,
    o = arrive("follower", G.hook + 3);
  // from whichever side has the deeper water
  o.dir = floorAt(G.hk - 130) > G.hook + 4 && Math.random() < 0.5 ? 1 : -1;
  Object.assign(o, { st: "trail", a: 0, dim: 0, rot: -0.5 * o.dir });
  q.o = o;
  place(o, 0.36, prey.x - o.dir * 90, prey.d + 4);
  endTurn();
  sight(o.f);
  save();
  A.note(62, { to: 55, a: 0.3, d: 1.8, g: 0.16 });
  if (!S.sp.follower) {
    UI.say = "Something is following it.";
    UI.sayT = 2.4;
  }
}
// It loses interest, and goes back down.
function giveUp() {
  const { o } = G.tail;
  G.tail = null;
  if (!o) return;
  Object.assign(o, { st: "swim", leave: true, v: 34, head: undefined, vd: 0.7 });
  o.home = Math.min(floorAt(o.x) - 1, o.d + 5);
}
// Runs while a fish is being reeled in. Returns true once it has hold of the fish, when nothing the
// player does makes any difference.
export function prowl(dt) {
  const q = G.tail;
  if (!q) return false;
  if (!q.o) {
    if ((q.wait -= dt) <= 0 && !G.leap) {
      if (G.hook > DEEP * 0.7) appear(q);
      else G.tail = null;
    }
    return false;
  }
  if (q.bite) return bite(q, dt);
  const { o, prey } = q,
    was = q.near;
  q.t += dt;
  // Reeling leaves it behind. A fish that hangs still on the line is another matter. Short taps, and
  // letting go for a move that wants it, are not hanging still.
  q.idle = G.hold || LET_GO.includes(G.ph) ? 0 : q.idle + dt;
  q.near = clamp(q.near + dt * (G.hold ? -0.36 : q.idle > PAUSE ? 0.75 : 0.12), 0, 1);
  o.a = Math.min(1, o.a + dt * 1.3);
  o.dim += (0.3 * q.near ** 2 - o.dim) * Math.min(1, dt * 3);
  const back = 82 * (1 - q.near) + 34,
    k = Math.min(1, dt * 2.6),
    x = o.x,
    d = o.d;
  place(o, 0.36, prey.x - o.dir * back, prey.d + (back * 0.72) / PPM + Math.sin(G.t * 1.1) * 0.2);
  o.x = lerp(x, o.x, k);
  o.d = Math.min(lerp(d, o.d, k), floorAt(o.x) - 0.5);
  if (was < 0.6 && q.near >= 0.6) {
    A.note(58, { to: 74, a: 0.1, d: 0.9, g: 0.2 });
    buzz(40);
  }
  if (q.near >= 1 && !G.leap && G.next !== "leap") {
    q.bite = 0.001;
    q.x = o.x;
    q.d = o.d;
    G.ph = null;
    A.note(70, { to: 130, a: 0.25, d: 0.6, g: 0.2, type: "triangle" });
  } else if (q.t > LONG || G.hook < 5.5) giveUp();
  return false;
}
function bite(q, dt) {
  const { o, prey } = q,
    was = q.bite,
    t = (q.bite += dt),
    lunge = calm ? part(t, 0, 0.8) : part(t, 0.42, 0.8),
    shut = part(t, 0.82, 0.98),
    pull = part(t, 0.98, BITE);
  G.ten += (0.4 - G.ten) * Math.min(1, dt * 4);
  G.slack = G.strain = 0;
  o.a = 1;
  o.dim = Math.max(o.dim, part(t, 0, 0.55));
  o.gape = 0.13 + 0.87 * part(t, 0, 0.55) * (1 - shut) - 0.1 * shut;
  o.rot = -o.dir * (0.5 + 0.12 * Math.sin(lunge * Math.PI));
  // The middle of its mouth goes to the fish, and then its lip to the end of the line.
  const x = lerp(prey.x, G.hk + (G.jx || 0), pull),
    d = lerp(prey.d, G.hook, pull);
  place(o, lerp(0.36, 0.5, pull), x, d);
  o.x = lerp(q.x, o.x, lunge);
  o.d = lerp(q.d, o.d, lunge);
  if (was < 0.8 && t >= 0.8) {
    // The fish goes in. It is painted behind the teeth from now on, and it is gone for good.
    G.fish.splice(G.fish.indexOf(prey), 1);
    const own = dressed(prey, prey.f, prey.look),
      size = Math.min(longOf(prey), longOf(o) * 0.34);
    o.held = (c) => {
      const u = part(q.bite, 0.8, 0.96),
        L = longOf(o),
        s = lerp(size, size * 0.6, u) / L;
      if (u >= 0.95) return;
      c.save();
      c.translate(lerp(0.36, 0.26, u), 0.02);
      c.rotate(o.dir * (prey.rot - o.rot));
      c.scale(s * prey.dir * o.dir, s);
      drawFish(c, own, 1, prey.beat ?? 0, "color", null, prey.pose);
      c.restore();
    };
    A.note(120, { to: 48, d: 0.35, g: 0.3, type: "triangle" });
    A.plop();
    buzz([120, 40, 80]);
    for (let i = 0; i < 16; i++) {
      const a = R(0, TAU);
      G.parts.push({
        x: prey.x + Math.cos(a) * 12,
        y: prey.d * PPM + Math.sin(a) * 10,
        vx: Math.cos(a) * R(10, 46),
        vy: Math.sin(a) * R(10, 30) - 30,
        l: R(0.7, 1.4),
        r: R(1.4, 3.8),
        k: "b",
      });
    }
  }
  if (t < BITE) return true;
  // Now it is the one on the line.
  G.tail = null;
  o.held = o.gape = undefined;
  G.ate = prey.f.name;
  G.cur = o;
  setHook();
  UI.say = `It ate your ${prey.f.name}. Now you have hold of it.`;
  UI.sayT = 3;
  return true;
}
// The fish on the line has got away or come in, so there is nothing to follow.
export const callOff = () => G.tail && giveUp();

/* ----- the Nothing ----- */
// It is there already, dressed as whatever is behind it, and blinks now and then. A hook hung level with
// it, and left still, is more than it can stand. If the hook moves it goes back to being nothing.
const LEVEL = 1.4, // how far above or below it the hook can be, in metres
  BESIDE = 230, // and how far to the side, in pixels
  NERVE = 3, // how many seconds of a still hook it can stand
  FRIGHTS = 3, // how often it can be disturbed before it goes somewhere else
  PLAIN = 5.5, // how much there has to be behind it for it to look like. See nooks.
  PANIC = 0.45; // how long it wears each of the wrong things once it is on the hook
export const hiding = () => G.fish.find((o) => o.st === "hide");
function settle({ x, d }) {
  const o = arrive("nothing", d);
  if (!o) return;
  Object.assign(o, {
    st: "hide",
    x,
    home: d,
    a: 0,
    dir: x < G.hk ? 1 : -1,
    // It can be in front of a wall of rock, where others would be moved out of it.
    wall: d > floorAt(x) - 0.5,
    nerve: 0,
    frights: 0,
    wink: 2,
    lost: 0,
    life: 60,
  });
}
const leave = (o) => {
  G.fish.splice(G.fish.indexOf(o), 1);
  G.nookT = R(8, 14);
};
const say = (text) => {
  if (S.sp.nothing || UI.sayT > 0) return;
  UI.say = text;
  UI.sayT = 2.6;
};
export function hideStep(dt) {
  const o = hiding();
  if (!o) {
    if (G.mode !== "wait" || !(G.hung > 1) || UI.open || G.fading || G.fish.some(guest)) return;
    if (G.spot) {
      settle(G.spot);
      G.spot = null;
    } else if ((G.nookT -= dt) <= 0) {
      G.nookT = 5;
      // render.js has the picture, so it does the looking.
      G.seek = turnOf("nothing") && hideout(save) === S.loc;
    }
    return;
  }
  // It is still there after another fish has been brought in, unless that takes a long time.
  const y = SURF - G.cam + o.d * PPM;
  o.lost = y < -40 || y > H + 40 ? o.lost + dt : 0;
  if (o.lost > 90 || (o.lost && (o.x < 0 || o.x > W))) return leave(o);
  if (o.going) {
    o.a -= dt * 1.8;
    if (o.a <= 0) leave(o);
    return;
  }
  const level = Math.abs(o.d - G.hook) < LEVEL && Math.abs(o.x - G.hk) < BESIDE,
    before = o.nerve;
  if (level && G.mode === "wait" && G.hung > 0.3 && !G.cur?.at) {
    o.nerve += dt;
    if (before < 0.4 && o.nerve >= 0.4) {
      if (!o.known) endTurn();
      o.known = true;
      sight(o.f);
      save();
      A.note(1319, { a: 0.02, d: 0.5, g: 0.03 });
      say("Something over there just blinked.");
    }
  } else if (o.nerve > 0.6 && G.mode === "wait" && !G.hung) {
    o.nerve = 0;
    o.wink = 3;
    say("It went back to being nothing.");
    if (++o.frights >= FRIGHTS) o.going = true;
  } else o.nerve = Math.max(0, o.nerve - dt);
}
// Its eye and its color, from one moment to the next, wherever it is
export function pretend(o, dt) {
  const on = o.st === "hooked",
    hook = Math.hypot(G.hk - o.x, (G.hook - o.d) * PPM) || 1;
  if ((o.wink = (o.wink ?? 2) - dt) < -0.45) o.wink = R(2.8, 5);
  const open = o.st !== "hide" || o.nerve > 0.3 || o.wink < 0 ? 1 : 0;
  o.open = (o.open || 0) + (open - (o.open || 0)) * Math.min(1, dt * 14);
  o.look = [(G.hk - o.x) / hook, ((G.hook - o.d) * PPM) / hook];
  o.panic = on ? (o.panic || 0) + dt : 0;
  const plain = on && (calm || o.panic > PANIC * 3);
  o.show = clamp((o.show || 0) + (plain ? dt / 0.9 : -dt / 0.7), 0, 1);
}
// Once it is watching, nothing else gets to the hook first. Returns it when it has had enough.
export function tempted() {
  const o = hiding();
  if (!o || o.nerve < NERVE) return null;
  if (G.cur) G.cur.st = "swim";
  o.st = "swim";
  return o;
}
export function watched() {
  const o = hiding();
  if (!o || o.nerve < 0.5 || G.cur?.at || (G.cur && guest(G.cur))) return false;
  if (G.cur) G.cur.st = "swim";
  G.cur = null;
  return true;
}
/* On the picture, after everything it could be behind */
export const disguised = (o) => o.f.id === "nothing" && !((o.show || 0) >= 1);
function somewhere(c, sy) {
  const L = BY.nothing.px,
    { d0, d1 } = BY.nothing,
    low = Math.min(d1, reach() + 0.8),
    all = nooks(c.canvas, W, H, L, (x, y) => {
      const d = (y - sy) / PPM,
        aside = Math.abs(x - G.hk);
      return (
        d > d0 &&
        d < Math.min(low, floorAt(x) + 2.5) &&
        y > 70 &&
        y < H - 150 &&
        x > L * 0.6 &&
        x < W - L * 0.6 &&
        aside > 78 &&
        aside < BESIDE - 20 &&
        Math.abs(d - G.hook) * PPM < 190 &&
        G.fish.every((o) => Math.hypot(o.x - x, (o.d - d) * PPM) > L * 0.5 + longOf(o) * 0.6)
      );
    }),
    good = all.filter((at) => at.busy > Math.max(PLAIN, all[0].busy * 0.7)),
    at = good[Math.floor(Math.random() * good.length)];
  return at ? { x: at.x, d: (at.y - sy) / PPM } : null;
}
export function paintHidden(c, dots) {
  const sy = SURF - G.cam;
  if (G.seek) {
    G.seek = false;
    G.spot = somewhere(c, sy);
  }
  for (const o of G.fish) {
    if (!disguised(o)) continue;
    const L = longOf(o),
      y = sy + o.d * PPM,
      coat = (o.coat ??= newCoat()),
      dt = clamp(G.t - (o.seen ?? G.t), 0, 0.1),
      on = o.st === "hooked";
    o.seen = G.t;
    if (y < -L || y > H + L) continue;
    const n = Math.floor(o.panic / PANIC);
    if (on && !calm && n < 3 && coat.guise !== n) {
      const wrong = [6, 1, 5, 3].filter((w) => w !== S.loc);
      coat.guise = n;
      coat.quick = true;
      putOn(coat, L * dots, o.dir, o.rot, DISGUISE[wrong[n]]);
    }
    copy(coat, c, o.x * dots, y * dots, L * dots, dots, dt, on);
    if (!on) coat.quick = coat.guise = undefined;
    c.save();
    c.translate(o.x, y);
    c.globalAlpha = o.a;
    drawHiding(c, o.f, L, o.beat ?? o.p, o.pose, {
      coat,
      face: on || o.head === undefined ? o.dir : Math.cos(o.head),
      tilt: o.rot,
      dots,
      open: o.open,
      look: o.look,
      show: o.show,
      edge: o.st === "hide" ? (o.nerve > 0.3 ? 0.32 : 0.2) : 0.36,
    });
    c.restore();
  }
}

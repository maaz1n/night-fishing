import { BY, PPM, TROPHY } from "./data.js";
import { S, G } from "./state.js";
import { R, calm, clamp, lerp, TAU } from "./util.js";
import { A, buzz } from "./audio.js";
import { has } from "./mastery.js";
import { dressed } from "./looks.js";
import { drawFish, longOf, sizeOf } from "./fish.js";
import { addFish, floorAt, reach } from "./scene.js";
import { save } from "./save.js";
import { setHook } from "./game.js";
import { FROM, guest, whereabouts } from "./strays.js";
import { toast, UI } from "./ui.js";

/* ---------- The strays on the water ---------- */
// A stray belongs to whichever water it is met in.
function arrive(id, d) {
  const o = addFish(false, d, { ...BY[id], w: S.loc });
  o.pow = 0.9; // so that it has a pose, and its lantern is lit
  o.v = 16;
  return o;
}

/* ----- the Traveller ----- */
const QUIET = ["idle", "wait"];
export function travelStep(dt) {
  if (!QUIET.includes(G.mode) || UI.open || G.fading || (G.roadT -= dt) > 0) return;
  G.roadT = 15;
  const { d0, d1 } = BY.traveller,
    low = Math.min(d1, reach() - 0.4);
  if (whereabouts(save) !== S.loc || low < d0 + 0.5 || G.fish.some(guest)) return;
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
// `prowl` in the save is how many more suitable catches there are before it comes. That way nobody
// waits for it for ever.
const DEEP = 10, // how deep the fish has to be hooked, in metres
  SNACK = 88, // the longest fish it can swallow, as drawn
  LONG = 9; // how many seconds it follows for
// It leaves alone anything that would be a sad loss: a new kind, a first trophy, or a rare visitor.
const tempting = (o) =>
  S.caught >= FROM &&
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
  if (!tempting(o) || --S.prowl > 0) return;
  S.prowl = Math.round(S.sp.follower ? R(12, 22) : R(4, 7));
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

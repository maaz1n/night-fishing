import { S, G } from "./state.js";
import { R, calm, clamp, lerp } from "./util.js";
import { A, buzz } from "./audio.js";
import { longOf } from "./fish.js";
import { floorAt, W } from "./scene.js";
import { carry, facing, glide } from "./roam.js";
import { save } from "./save.js";
import { ESCAPES, gotLoose, guest } from "./myths.js";
import { arrive } from "./prowl.js";
import { lose, lureIn } from "./game.js";
import { UI } from "./ui.js";

/* ---------- The One That Got Away ---------- */
// It has three goes at the line that nobody could win, and comes further up each time. The first time it
// is only a shape, the second time it shows its face, and the third time it comes right up to the boat.
// After that it can be landed. How often it comes is in myths.js.
const DEEP = 8, // how deep the hook has to be before it comes, in metres
  HIGH = 5, // and how far that can be brought up before it thinks better of it
  SPEED = 125, // how fast it goes round the line, in pixels a second
  BERTH = 170; // how much room the other fish give it
const say = (text, time) => {
  UI.say = text;
  UI.sayT = time;
};

/* ----- coming to the hook ----- */
const HERE = [
  "Something glints, down in the dark.",
  "It is back. It still has your hook.",
  "It is back, with both of your hooks.",
  "Here it comes, with all three of your hooks.",
];
// The other fish clear off, well before there is anything to see.
function scatter(o, first) {
  for (const q of G.fish) {
    if (q === o || q.st !== "swim" || q.leave || guest(q)) continue;
    const near = Math.abs(q.x - G.hk) < BERTH && Math.abs(q.d - G.hook) < 8;
    if (!(first || near) || q.fright > 0.3) continue;
    q.dir = q.x < G.hk ? -1 : 1;
    q.fright = calm ? 0.5 : first ? 1.9 : 0.8;
    q.down = q.d < G.hook ? -0.7 : 0.7;
  }
}
const due = () =>
  S.one.wait <= 0 &&
  G.mode === "wait" &&
  !G.up &&
  G.wait > 0.6 &&
  G.hook >= DEEP &&
  !UI.open &&
  !G.fading &&
  !G.cur?.at &&
  !G.fish.some((o) => guest(o) || o.f.myth);
function begin() {
  if (G.cur) G.cur.st = "swim";
  G.cur = null;
  const o = arrive("gotaway", G.hook + 2),
    n = S.sp.gotaway?.n || 0;
  // There is only one of it. It has grown a little since the last time it was landed.
  Object.assign(o, { q: clamp(0.3 + n * 0.17 + R(0, 0.04), 0, 1), hooks: S.one.hooks.length, st: "circle", v: 60, a: 1, seen: 0 });
  // from the left only where there is water for it
  o.dir = floorAt(-longOf(o)) > G.hook + 4 && Math.random() < 0.5 ? 1 : -1;
  o.x = o.dir > 0 ? -longOf(o) : W + longOf(o);
  G.visit = { o, t: 0, leg: 0, side: o.dir, told: false };
  scatter(o, true);
  A.note(65, { to: 49, a: 0.4, d: 2.2, g: 0.16 });
  buzz(40);
  say("The other fish have all cleared off.", 2.6);
}
function goHome() {
  const { o } = G.visit;
  G.visit = null;
  if (G.cur === o) G.cur = null;
  Object.assign(o, { st: "swim", leave: true, v: 40, shy: 0 });
}
// Past the line on one side, back past it on the other, and in to the hook
function circle(v, dt) {
  const { o, side } = v;
  v.t += dt;
  if (v.t < 1.6) return;
  let x = G.hk + (v.leg ? -side : side) * W * 0.3;
  // no nearer the rock than it has room for
  while (x < G.hk - 30 && floorAt(x) < G.hook + 2.5) x += 6;
  const d = Math.min(G.hook + (v.leg ? -0.4 : 1.7), floorAt(o.x) - 1.6),
    dx = x - o.x,
    way = v.leg ? -side : side;
  if (dx * way > 0) o.dir = way;
  else if (v.leg) {
    // It has seen all there is to see.
    lureIn(o);
    Object.assign(o, { wait: 0, pass: false, eye: 0.1 });
    G.nibLeft = 1;
    return;
  } else v.leg = 1;
  glide(o, SPEED * facing(o), clamp((d - o.d) * 1.3, -1.8, 1.8), dt, 2.6);
  o.d = Math.min(o.d, floorAt(o.x) - 1);
  carry(o, dt);
  if (!v.told && o.x > 0 && o.x < W) {
    v.told = true;
    A.note(1760, { a: 0.02, d: 0.7, g: 0.035 });
    A.note(1661, { t: 0.2, a: 0.02, d: 0.9, g: 0.028 });
    say(S.sp.gotaway ? "It is back, hooks and all." : HERE[o.hooks], 3);
  }
}
export function visitStep(dt) {
  const v = G.visit;
  if (!v) {
    if (due()) begin();
    return;
  }
  const { o } = v;
  if (!G.fish.includes(o)) G.visit = null;
  else if (o.st === "hooked") scatter(o, false);
  else if ((G.mode !== "wait" && G.mode !== "bite") || G.hook < HIGH) goHome();
  else {
    scatter(o, false);
    // It let go of a bite that nobody answered, so it comes round again.
    if (o.st === "swim") {
      Object.assign(o, { st: "circle", shy: 0 });
      Object.assign(v, { leg: 1, side: o.x < G.hk ? -1 : 1 });
    }
    if (o.st === "circle") circle(v, dt);
  }
}
// Whether it has not come in for the hook yet. Nothing else does either.
export const visited = () => !!G.visit && G.visit.o.st !== "come";

/* ----- on the line ----- */
const LOOK = [0, 2.4, 3.2], // how long it stops to look at you, in seconds
  RUN = [4.4, 1.5, 1.5], // and how long it takes to be gone
  BOAT = 2.6; // how far under the boat it stops the third time, in metres
const HOOKED = [
    "Something very heavy has it.",
    "It is the same one.",
    "It has done this before. So have you.",
    "It has nothing left to show you. Bring it in.",
  ],
  LOOKS = ["", "So that is who has your hook.", "It is taking a good look at you."],
  GONE = ["The line is gone. So is the hook.", "It has two of yours now.", "It will be back. So will you."];
const story = (o) => o.f.id === "gotaway" && S.one.hooks.length < ESCAPES;
export function grapple(o) {
  G.part = null;
  if (o.f.id !== "gotaway") return;
  const n = (o.hooks = S.one.hooks.length),
    { more } = S.one;
  if (story(o)) G.part = { n, t: 0, look: 0, go: 0, from: G.hook };
  // It gets tired of coming back.
  else G.sta = Math.max(0.5, 1 - more * 0.12);
  if (!S.sp.gotaway) say(more ? "It is more tired than last time." : HOOKED[n], 2.8);
}
// How much faster it tires than it did the first time it could be landed
export const weary = (o) => (o.f.id === "gotaway" ? 1 + 0.25 * Math.min(4, S.one.more) : 1);
// It leaves for deeper water, and turns that way while its nose is up, where that hardly shows.
function turn(o) {
  if (o.dir < 0) o.rot = -o.rot;
  o.dir = 1;
}
// Runs while it is on the line and cannot be landed yet. Returns true while nothing the player does makes
// any difference. Until then they bring it up like any other fish.
export function breakaway(dt) {
  const q = G.part;
  if (!q) return false;
  const o = G.cur,
    { n } = q;
  q.t += dt;
  if (!q.look && !q.go) {
    if (n === 0 ? q.t < 0.9 : G.leap || G.hook > (n === 1 ? q.from / 2 : BOAT)) return false;
    turn(o);
    G.ph = null;
    G.tugT = 99;
    if (n) {
      q.look = dt;
      say(LOOKS[n], LOOK[n]);
      A.note(98, { a: 0.3, d: 2, g: 0.14 });
    } else q.go = dt;
  }
  G.slack = G.strain = 0;
  const to = (key, v, rate) => (G[key] = (G[key] || 0) + (v - (G[key] || 0)) * Math.min(1, dt * rate));
  if (!q.go) {
    // It hangs level at the end of the line, and blinks once, in its own time.
    q.look += dt;
    const u = q.look / LOOK[n];
    q.blink = Math.sin(clamp((u - 0.45) / 0.3, 0, 1) * Math.PI);
    to("ten", 0.5, 4);
    to("jx", 0, 3);
    if (n === 2) to("hook", BOAT, 3);
    if (u >= 1) q.go = dt;
    return true;
  }
  if (!G.ph) {
    G.ph = "run";
    G.phT = 99;
    q.blink = 0;
    A.note(150, { to: 60, d: 0.7, g: 0.2, type: "triangle" });
    buzz([60, 40, 90]);
    say(n ? "And there it goes." : "It is not stopping.", RUN[n] + 1);
  }
  q.go += dt;
  const u = q.go / RUN[n],
    was = G.hook;
  // Down and away, faster and faster, until the line has nothing left to give
  G.sta = 1;
  G.hook = Math.min(G.hook + dt * (n ? 4 + 9 * u : 3 + 4 * u), floorAt(G.hx) - 1);
  G.jx = (G.jx || 0) + dt * W * (n ? 0.15 + 0.5 * u : 0.02 + 0.2 * u);
  to("ten", u > 0.8 ? 1 : lerp(0.6, 0.86, u), 5);
  if ((G.tick -= dt * (was < G.hook ? 1 : 0.6)) <= 0) {
    A.tick(G.ten + u * 0.5);
    G.tick = 0.07;
  }
  if (u < 1) return true;
  G.part = null;
  lose("gone");
  say(GONE[n], 4.5);
  return true;
}
// It has got off, one way or the other.
export function offTheLine(o) {
  if (o.f.id !== "gotaway") return;
  gotLoose();
  o.hooks = S.one.hooks.length;
  // out to where the water is deepest
  Object.assign(o, { leave: true, v: 40, dir: 1 });
  G.visit = G.part = null;
  save();
}
// How much of it the lamp shows, and its eye, from one moment to the next
export function veil(o, dt) {
  const q = G.part,
    on = o.st === "hooked",
    seen = !on || q?.n === 0 ? 0 : q?.n === 1 ? (q.look || q.go ? 1 : clamp(1.7 - (2 * G.hook) / q.from, 0, 0.7)) : 1;
  o.seen = (o.seen || 0) + (seen - (o.seen || 0)) * Math.min(1, dt * 2.2);
  if ((o.wink = (o.wink ?? 3) - dt) < -0.3) o.wink = R(3, 6);
  o.blink = o.wink < 0 ? Math.sin((o.wink / -0.3) * Math.PI) : 0;
}

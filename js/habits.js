import { BY, PPM } from "./data.js";
import { S, G } from "./state.js";
import { R, clamp } from "./util.js";
import { A, buzz } from "./audio.js";
import { addFish, beside, floorAt, homeward, H, SURF, W } from "./scene.js";
import { lureWeight } from "./lures.js";
import { lureIn } from "./game.js";
import { save } from "./save.js";
import { toast, UI } from "./ui.js";

/* ---------- Habits ---------- */
// What has to be noticed about a kind before it is first caught. The rules are in docs/habits.md.
// clue: what the sketchbook says in place of a depth, and short: the same in a few words.
// way: a rare kind or a legend with one of these takes no hook until it has been done.
// plain: a plainer clue, once it has been met a few times. snub: what it does near any other hook.
export const HABITS = {
  // Lantern Cove
  wrasse: { short: "Off the shore, half way down", clue: "Swims about half way down, once the boat is a little way off the shore." },
  mack: { short: "Far out and well down", clue: "Never comes in to the shallows. Row out, and go well down." },
  flound: {
    way: "stir",
    short: "On the sand, far out",
    clue: "Lies flat on the bottom, far from the shore, and thinks nobody can see it. It only gets up when something stirs the sand.",
    plain: "Rest the hook right at the bottom for a moment, then lift it a little.",
    snub: "Something flat is lying there. It takes no notice.",
  },
  master: {
    way: "still",
    clue: "Comes up to inspect the rain, and looks into anything that is hanging about. It cannot abide fidgeting.",
    plain: "Hang the hook level with it, and do not move it until it bites.",
  },
  // Reed Marsh
  beel: { short: "Past the middle, well down", clue: "Winds about below the reeds, from the middle of the marsh outwards. It is hardly ever near the top." },
  whisk: { short: "Far out, near the mud", clue: "Feels its way along in the dark water, far out. The closer to the mud, the better." },
  tea: {
    way: "reeds",
    short: "Deep in the reeds",
    clue: "Sits deep in the reeds, far from the shore, and will not come out for a hook. When the reeds rustle, somebody has disturbed it.",
    plain: "Look for a rustle well down. Stop beside it, then lift the hook. It may take a few rustles.",
    snub: "Something round looked at the hook, and went back to its reeds.",
  },
  gran: {
    way: "chase",
    clue: "Goes from reed to reed in the mist. She has seen a great many hooks hanging still. She only turns round for something that is getting away.",
    plain: "Stop level with her, and lift the hook a little. Let it hang, then lift it again.",
  },
};
const ENOUGH = 3; // meetings before the plainer clue
const met = (f) => S.signs[f.id] || 0;
// It has a way of its own, and has not been caught yet. After that it bites like any other.
export const holdsBack = (f) => !!HABITS[f.id]?.way && !S.sp[f.id];
// What the sketchbook says of a kind not yet caught, or null if it just gives the depth. A legend has to
// be seen before there is anything to say of it.
export function clueTo(f) {
  const h = HABITS[f.id];
  if (!h || S.sp[f.id] || (f.r > 2 && !met(f))) return null;
  return { short: h.short, clue: h.clue, plain: met(f) >= ENOUGH ? h.plain : "" };
}

const say = (text, t = 2.8) => {
  UI.say = text;
  UI.sayT = t;
};

/* ----- rare kinds ----- */
// Doing the right thing brings it some of the time, and until it is caught, always by the last try.
// One that gets away leaves the count as it was, so a promised one is still promised.
export const LUCK = { stir: 0.2, reeds: 0.25 },
  TRIES = 6;
function tried(f) {
  const n = (S.hunt[f.id] || 0) + 1,
    first = !S.sp[f.id];
  if (first && n >= TRIES) return true;
  if (Math.random() < Math.min(0.6, LUCK[HABITS[f.id].way] * lureWeight(f))) return true;
  if (first) S.hunt[f.id] = n;
  return false;
}
// The hook has been lifted off the bottom, after resting there
const REST = 2, // seconds
  BOTTOM = 3; // how far above the sea bed still stirs it, in metres. The second line stops 2 m short out there.
function stirSand() {
  const f = BY.flound,
    floor = floorAt(G.hk);
  if (S.loc !== f.w || G.rest < REST || floor - G.hook > BOTTOM || homeward(f, G.hk)) return false;
  for (let i = 0; i < 9; i++)
    G.parts.push({
      x: G.hk + R(-22, 22), y: floor * PPM - R(0, 8), vx: R(-16, 16), vy: R(-26, -6), l: R(0.7, 1.4), r: R(1.2, 3), k: "b",
    });
  if (!tried(f)) {
    if (holdsBack(f)) say("Something shifted, down in the sand.");
    return false;
  }
  const o = addFish(false, Math.min(f.d1, floor - 0.55), f);
  if (!o) return false;
  beside(o, R(50, 90));
  o.a = 0;
  if (G.cur) G.cur.st = "swim";
  lureIn(o);
  G.wait = 0;
  say("Some of the sand got up.");
  return true;
}
// The hook has been lifted beside a rustle at this depth. Returns the kind that lives there, if it is
// the one that comes out.
export function fromReeds(d, x) {
  const f = BY.tea;
  return S.loc === f.w && d >= f.d0 && d <= f.d1 && !homeward(f, x) && tried(f) ? f : null;
}

/* ----- legends ----- */
const LEVEL = { still: 1.6, chase: 2.5 }, // how far above or below it the hook can be, in metres
  BESIDE = 175, // and how far to the side, in pixels
  PATIENCE = 7, // how long a hook has to hang still
  CHASES = 2, // or how many times it has to be lifted
  FORGETS = 9; // how long she remembers a lift for
const shadow = () =>
  G.fish.find((o) => o.legend && o.st === "swim" && !o.leave && !(o.shy > 0) && holdsBack(o.f));
const wayOf = (o) => HABITS[o.f.id].way,
  near = (o) => Math.abs(o.d - G.hook) < LEVEL[wayOf(o)] && Math.abs(o.x - G.hk) < BESIDE,
  wants = (o) => (wayOf(o) === "still" ? PATIENCE : CHASES);
// The first time it is seen it only goes by. After that it can be caught, if you know how.
function spy(o, dt) {
  const y = SURF - G.cam + o.d * PPM;
  if (o.x < 10 || o.x > W - 10 || y < 40 || y > H - 60) return;
  o.view = (o.view || 0) + dt;
  if (o.view < 2.5) return;
  o.spied = true;
  const first = !met(o.f);
  S.signs[o.f.id] = met(o.f) + 1;
  save();
  if (!first) return;
  o.leave = true;
  A.note(98, { to: 82, a: 0.3, d: 1.6, g: 0.14 });
  say("Something enormous went by. It never looked at the hook.", 3.6);
  toast("There is a new clue in your sketchbook.");
}
export function habitStep(dt) {
  if (UI.open || G.fading || !["idle", "lower", "wait"].includes(G.mode)) return;
  const o = shadow();
  if (o && !o.spied) spy(o, dt);
  else if (o) {
    const still = wayOf(o) === "still",
      was = o.nerve || 0;
    if (!still) {
      if (was && (o.recall -= dt) <= 0) o.nerve = 0;
    } else if (G.mode === "wait" && near(o) && G.hung > 0.3 && !G.cur?.at) {
      o.nerve = was + dt;
      if (was < 0.6 && o.nerve >= 0.6) say("It has stopped to look.");
    } else if (was > 0.6 && !G.hung) {
      o.nerve = 0;
      if (G.mode === "wait") say("The hook moved, and it lost interest.");
    } else o.nerve = Math.max(0, was - dt);
    // it stays about while it makes up its mind
    o.v = o.nerve > 0.5 ? 5 : 16;
  }
  // A rare kind near the hook shows that it is there, and that something else is wanted
  if (G.mode !== "wait" || G.up || G.wait < 2 || UI.sayT > 0 || G.t < (G.snubT || 0)) return;
  const q = G.fish.find(
    (o) =>
      o.st === "swim" && o.f.r < 3 && holdsBack(o.f) && Math.hypot(o.x - G.hk, (o.d - G.hook) * PPM) < 150,
  );
  if (!q) return;
  G.snubT = G.t + 45;
  S.signs[q.f.id] = met(q.f) + 1;
  say(HABITS[q.f.id].snub);
}
// Returns the legend when it has made up its mind
export function persuaded() {
  const o = shadow();
  if (!o || !(o.nerve >= wants(o)) || G.cur?.at) return null;
  if (G.cur) G.cur.st = "swim";
  return o;
}
// While it is making it up, nothing else comes to the hook
export function considering() {
  const o = shadow();
  if (!o || !(o.nerve > 0.6) || G.cur?.at) return false;
  if (G.cur) G.cur.st = "swim";
  G.cur = null;
  return true;
}
// The hook has been lifted. true: it has been answered.
export function stirred() {
  const o = shadow();
  if (o?.spied && wayOf(o) === "chase" && near(o)) {
    if (G.cur?.at) return false;
    o.nerve = clamp((o.nerve || 0) + 1, 0, CHASES);
    o.recall = FORGETS;
    o.dir = o.x < G.hk ? 1 : -1;
    G.ring = 1;
    buzz(40);
    A.note(110, { to: 160, d: 0.4, g: 0.14, type: "triangle" });
    say(o.nerve < CHASES ? "She turned round." : "Here she comes.");
    return true;
  }
  return stirSand();
}

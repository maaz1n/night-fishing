import { FISH, PPM } from "./data.js";
import { S, G } from "./state.js";
import { R, clamp } from "./util.js";
import { A, buzz } from "./audio.js";
import { addFish, beside, floorAt, homeward, H, SURF, W } from "./scene.js";
import { lureWeight } from "./lures.js";
import { current, lureIn } from "./game.js";
import { guest } from "./myths.js";
import { save } from "./save.js";
import { UI } from "./ui.js";

/* ---------- Habits ---------- */
// Each water has one way of fishing, which it shows the player on the way in. Until they are caught, its
// rare kind and its legend only come to that. The rules are in docs/habits.md.
// clue: what the sketchbook says in place of a depth, and short: the same in a few words.
// way: how a legend is won over. at: the depths a legend keeps to, if not all of its own.
export const HABITS = {
  // Lantern Cove: nothing to know but where to stop
  wrasse: { short: "Off the shore, half way down", clue: "Swims about half way down, a little way off the shore." },
  mack: { short: "Far out and well down", clue: "Never comes in to the shallows." },
  flound: { short: "On the bottom, far out", clue: "Lies flat on the bottom, far from the shore." },
  master: { way: "still", clue: "Likes a hook that hangs still." },
  // Reed Marsh: lift the hook beside a rustle
  beel: { short: "Past the middle, well down", clue: "Winds about below the reeds, and is hardly ever near the top." },
  whisk: { short: "Far out, near the mud", clue: "Feels its way along the mud, far out." },
  tea: { short: "Deep in the reeds", clue: "Sits deep in the reeds until something rustles." },
  gran: { way: "lift", clue: "Chases whatever gets away from her." },
  // Glass Lake: keep still
  ribbon: { short: "Past the middle, lower half", clue: "Writes its long letters in the lower half of the lake." },
  salmon: { short: "Off the shore, middle water", clue: "Keeps to the middle water, off the shore." },
  sturg: { short: "Far out, low down", clue: "Lies low in the deep end." },
  queen: { way: "still", clue: "Will not be hurried. Likes a hook that hangs still." },
  // Ember Reef: stop in a current
  pony: { short: "Not far out, upper half", clue: "Holds on to things in the upper half of the water." },
  button: { short: "Off the shore, not near the top", clue: "Bobs about at nearly any depth but the top." },
  lace: { short: "Far out, in the deepest current", clue: "Rides the deepest of the currents." },
  sun: { way: "still", at: [36, 41], clue: "Rests in the deepest current, and looks at whatever hangs there." },
  // The Long Deep: lift the hook to brighten it
  lamp: { short: "Far out, in the lower half", clue: "Fishes for itself in the lower half of the dark." },
  dragon: { short: "Past the middle, far down", clue: "Rings faintly, a long way down." },
  star: { short: "Far out, very deep", clue: "Glides over the deepest ground, looking for a bright light." },
  twin: { way: "lift", clue: "Comes to a light that brightens." },
  // Moonflower Bay: wait under an open flower
  teacup: { short: "Off the shore, not too deep", clue: "Beats its way about off the shore, and leaves the deepest water alone." },
  lily: { short: "Upper half, not the far end", clue: "Paddles about in the upper half of the bay." },
  skate: { short: "Far out, under the deep flowers", clue: "Lies under the deep flowers, far out." },
  lampl: { way: "light", clue: "Goes from flower to flower." },
  // Sunken City: rise through a lit window
  keyhole: { short: "Off the shore, upper streets", clue: "Lets itself in and out of the houses, above the lowest streets." },
  clock: { short: "Past the middle, half way down", clue: "Keeps time about half way down, or a little lower." },
  porc: { short: "Far out, by the lowest windows", clue: "Keeps to the lowest windows, far out." },
  bellk: { way: "light", clue: "Sleeps by the deep windows, and wakes when somebody goes up past one." },
  // Aurora Sound: stay in the ribbon
  scarf: { short: "Middle water, not the far end", clue: "Trails about in the upper half of the Sound." },
  naut: { short: "Off the shore, well down", clue: "Goes the other way, well down." },
  oar: { short: "Far out, very deep", clue: "Swims with the ribbon where it runs deepest." },
  ferry: { way: "light", clue: "Goes in front of the ribbon." },
};
// Only what the player can do wins these over, until they are caught. After that they bite like any other.
export const holdsBack = (f) => f.r > 1 && !!HABITS[f.id] && !S.sp[f.id];
// What the sketchbook says of a kind not yet caught, or null if it just gives the depth. A legend has to
// be seen before there is anything to say of it.
export const clueTo = (f) =>
  S.sp[f.id] || (f.r > 2 && !S.signs[f.id]) ? null : HABITS[f.id] || null;

const say = (text) => {
  UI.say = text;
  UI.sayT = 2.4;
};
const rare = () => FISH.find((f) => f.w === S.loc && f.r === 2);

/* ----- rare kinds ----- */
// This water's way of fishing brings it some of the time, and always by the last try. Where the way is
// only to stop in the right place, every fish that comes is a try, so there are more of them.
// One that gets away leaves the count as it was, so a promised one is still promised.
export const LUCK = { stop: 0.14, act: 0.25 },
  TRIES = { stop: 10, act: 6 };
const wayTo = (f) => ([0, 2, 3].includes(f.w) ? "stop" : "act");
// This water's way has been used at this depth and place. Returns the rare kind, if it comes.
export function won(d = G.hook, x = G.hk) {
  const f = rare(),
    way = wayTo(f);
  if (!holdsBack(f) || d < f.d0 || d > f.d1 || homeward(f, x)) return null;
  const n = (S.hunt[f.id] || 0) + 1;
  if (n >= TRIES[way] || Math.random() < Math.min(0.6, LUCK[way] * lureWeight(f))) return f;
  S.hunt[f.id] = n;
  return null;
}
function arrive(f) {
  const o = f && addFish(false, clamp(G.hook + R(-0.6, 0.6), f.d0, Math.min(f.d1, floorAt(G.hk) - 0.55)), f);
  if (!o) return null;
  beside(o, R(120, 170));
  o.a = 0;
  return o;
}
const BOTTOM = 3; // metres. The second line stops 2 m above the sea bed far out.
// Another fish is coming to the hook. Returns the rare kind if it comes instead, in the waters where it is
// enough to have stopped in the right place: at the bottom, anywhere still, or in a current.
export function instead(o) {
  if (guest(o) || o.f.hid || o.f.r === 2 || wayTo(rare()) === "act") return null;
  const here =
    S.loc === 0 ? floorAt(G.hk) - G.hook < BOTTOM : S.loc === 2 || Math.abs(current(G.hook)) > 0.35;
  return here ? arrive(won()) : null;
}

/* ----- legends ----- */
const LEVEL = { still: 2.5, lift: 4, light: 8 }, // how far above or below it the hook can be, in metres
  BESIDE = { still: 175, lift: 175, light: 215 }, // and how far to the side, in pixels
  PATIENCE = 5; // how long a hook has to hang still, in seconds
const shadow = () =>
  G.fish.find((o) => o.legend && o.st === "swim" && !o.leave && !(o.shy > 0) && holdsBack(o.f));
const wayOf = (o) => HABITS[o.f.id].way,
  near = (o) => Math.abs(o.d - G.hook) < LEVEL[wayOf(o)] && Math.abs(o.x - G.hk) < BESIDE[wayOf(o)];
// The first time it is seen it only goes by. After that it can be caught.
function spy(o, dt) {
  const y = SURF - G.cam + o.d * PPM;
  if (o.x < 10 || o.x > W - 10 || y < 40 || y > H - 60) return;
  o.view = (o.view || 0) + dt;
  if (o.view < 2.5) return;
  o.spied = true;
  if (S.signs[o.f.id]) return;
  S.signs[o.f.id] = 1;
  save();
  o.leave = true;
  A.note(98, { to: 82, a: 0.3, d: 1.6, g: 0.14 });
  say("Something enormous went by. It will be back.");
}
export function habitStep(dt) {
  // nor does it come to look while the One That Got Away is about
  if (UI.open || G.fading || G.visit || !["idle", "lower", "wait"].includes(G.mode)) return;
  const o = shadow();
  if (!o) return;
  if (!o.spied) return spy(o, dt);
  const was = o.nerve || 0;
  if (wayOf(o) === "still") {
    if (G.mode === "wait" && near(o) && G.hung > 0.3 && !G.cur?.at) {
      o.nerve = was + dt;
      if (was < 0.6 && o.nerve >= 0.6) say("It has stopped to look.");
    } else o.nerve = G.hung ? Math.max(0, was - dt) : 0;
  }
  // it stays about while it looks, and shines a little more
  o.keen = clamp((o.nerve || 0) / PATIENCE, 0, 1);
  o.v = o.keen > 0.1 ? 5 : 16;
}
// At the hook already, or too rare a visitor to be pushed aside
const taken = () => G.cur && (G.cur.at || guest(G.cur) || G.cur.f.hid);
// Even won over it may turn away at the last moment, as a rare kind may not come, but never more than
// REFUSALS times in a row. Then it keeps its distance for a while and comes round again. `hunt` in the
// save counts the times, so one that was promised is still promised in its next weather.
export const NERVE = 0.35, // the chance it takes the hook
  REFUSALS = 2,
  AWAY = 18; // seconds
function decide(o) {
  const n = S.hunt[o.f.id] || 0;
  if (n >= REFUSALS || Math.random() < NERVE) return true;
  S.hunt[o.f.id] = n + 1;
  save();
  Object.assign(o, { nerve: 0, keen: 0, v: 16, shy: AWAY, dir: o.x < G.hk ? -1 : 1 });
  A.note(98, { to: 74, a: 0.2, d: 1.2, g: 0.1 });
  say("It turned away at the last moment.");
  return false;
}
// Returns the legend when it has made up its mind
export function persuaded() {
  const o = shadow();
  if (!o || !(o.nerve >= PATIENCE) || taken()) return null;
  o.nerve = 0;
  if (!decide(o)) return null;
  if (G.cur) G.cur.st = "swim";
  return o;
}
// While it is making it up, nothing else comes to the hook
export function considering() {
  const o = shadow();
  if (!o || !(o.nerve > 0.6) || taken()) return false;
  if (G.cur) G.cur.st = "swim";
  G.cur = null;
  return true;
}
// This water's way has been used near a legend that likes it. false: it turned away.
function keen(way) {
  const o = shadow();
  if (!o?.spied || wayOf(o) !== way || !near(o)) return null;
  if (!decide(o)) return false;
  o.keen = 1;
  o.dir = o.x < G.hk ? 1 : -1;
  G.ring = 1;
  buzz(40);
  A.note(110, { to: 160, d: 0.4, g: 0.14, type: "triangle" });
  say("Here it comes.");
  return o;
}
// A flower's light, a window or the ribbon has been used
export const leader = () => keen("light") || null;
// The hook has been lifted. true: it has been answered, even if only by a legend turning away.
export function stirred() {
  if (taken()) return false;
  const big = keen("lift");
  if (big === false) return true;
  const deep = S.loc === 4,
    ready = !(G.jigCd > 0),
    o = big || (deep && ready && arrive(won()));
  if (!o) return false;
  if (G.cur) G.cur.st = "swim";
  if (deep) {
    G.flare = 1;
    G.jigCd = 4.5;
  }
  lureIn(o);
  G.wait = 0;
  return true;
}

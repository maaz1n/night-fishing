import { DAYLIGHT, HIDDEN } from "./data.js";
import { S, G } from "./state.js";
import { clamp } from "./util.js";
import { A, buzz } from "./audio.js";
import { floorAt, homeward } from "./scene.js";
import { save } from "./save.js";
import { UI } from "./ui.js";

/* ---------- The two fish of the day ---------- */
// The Daybreak Bream comes as a flower shuts, and the Midnight Sunfin to a hook that hangs still in the dark,
// away from the ribbon. Neither comes to a lure. The rules are in docs/lures.md. voyage.js runs the flowers
// and the ribbon, and asks here.
export const dayIn = (w) => DAYLIGHT.find((f) => f.w === w),
  // Each can be met once the hidden kind of its water has been sketched.
  dayOpen = (f) => !!(S.sp[f.id] || S.sp[HIDDEN.find((h) => h.w === f.w).id]),
  daysFound = () => DAYLIGHT.filter((f) => S.sp[f.id]).length;
// This water's, if it would come to a bare hook this deep
const wanting = (d) => {
  const f = dayIn(S.loc);
  return f && !S.wear.bait && dayOpen(f) && d >= f.d0 && d <= f.d1 && !homeward(f, G.hk) && floorAt(G.hk) > d + 0.8
    ? f
    : null;
};
const say = (text, time = 2.4) => {
  UI.say = text;
  UI.sayT = time;
};

/* ----- whether it comes ----- */
// One in three times until it is sketched, and always by the last try. After that it is one in five. Its
// weather helps. One that gets away leaves the count as it was, so a promised one is still promised.
export const LUCK = [0.34, 0.2],
  TRIES = 5;
export function dawns(f) {
  const first = !S.sp[f.id],
    n = (S.hunt[f.id] || 0) + 1;
  if ((first && n >= TRIES) || Math.random() < LUCK[first ? 0 : 1] * (G.wx === f.wx ? 1.5 : 1)) return true;
  if (first) {
    S.hunt[f.id] = n;
    save();
  }
  return false;
}

/* ----- a flower about to shut ----- */
export const SHUT = 1.2, // a flower folds up in this many seconds
  BLUSH = 9; // and turns the color of a sunrise this long before it is gone, if there is something to wait for
// How far it has turned, from 0 to 1. One that has already brought something does not turn.
export function blush(b, dt) {
  const on = !b.done && b.l < BLUSH && (b.dawn > 0 || wanting(b.d + 2));
  if (on && !b.dawn) {
    A.note(440, { a: 0.3, d: 1.4, g: 0.03 });
    if (!S.sp.daybreak && G.mode === "wait") say("The flower is turning the colour of a sunrise.");
  }
  b.dawn = clamp((b.dawn || 0) + (on ? dt : -dt * 1.5), 0, 1);
}
// A bare hook that hangs beside an open flower is waiting for something, and the other fish leave it alone.
export const patient = (b) => !b.done && b.l > SHUT && !!wanting(b.d + 2);
// A bare hook is in the light of one that has turned. Returns how far it is from shutting, from 0 to 1, or null.
export const dusk = (b) =>
  b.dawn > 0 && wanting(G.hook) ? clamp((BLUSH - b.l) / (BLUSH - SHUT), 0.04, 1) : null;

/* ----- seven suns ----- */
export const SUNS = 7; // one each second
const CLEAR = 4, // how far off the ribbon has to be when the first one rises, in metres
  REST = [24, 75], // seconds from one go to the next, before it is sketched and after
  STIRRED = 8, // and after the hook was moved half way
  NOTES = [784, 659, 587, 523, 587, 659, 784];
// They go out, over a second
function setSuns(rest) {
  G.sunset = { n: G.suns, t: 0 };
  G.suns = 0;
  G.sunT = rest;
}
// Every frame, whatever the line is doing
export function sunStep(dt) {
  if (G.sunT > 0) G.sunT -= dt;
  if (G.sunset && (G.sunset.t += dt) > 1) G.sunset = null;
  if (G.suns && (G.mode !== "wait" || !G.hung || G.visit)) setSuns(STIRRED);
}
// Every frame that the hook is down with nothing at it. `gap` is how far off the ribbon is, and `busy` whether
// something rare is about. Returns null while there is nothing to see, false while they rise, and then the
// fish, or true if it did not come.
export function sunrise(dt, gap, busy) {
  const f = wanting(G.hook);
  if (!G.suns && (!f || busy || G.cur || G.sunT > 0 || !(G.hung > 0.35) || gap < CLEAR)) return null;
  if (!f || busy) {
    setSuns(STIRRED);
    return null;
  }
  const was = Math.ceil(G.suns || 0);
  G.suns = (G.suns || 0) + dt;
  const now = Math.ceil(G.suns);
  if (now > was && now <= SUNS) {
    A.note(NOTES[now - 1], { a: 0.04, d: 1.1, g: 0.035 });
    if (now === 1 && !S.sp[f.id]) say("A small light. Keep still.");
  }
  if (G.suns < SUNS) return false;
  setSuns(REST[S.sp[f.id] ? 1 : 0]);
  buzz(40);
  return dawns(f) ? f : true;
}

import { MYTHS, WATERS } from "./data.js";
import { S } from "./state.js";
import { R, pick } from "./util.js";

/* ---------- Myths ---------- */
// Four kinds that belong to no water and need no lure. The Traveller is in one water at a time and
// moves on. The Follower comes up behind a fish that is being reeled in. The Nothing is in one water at
// a time as well, and looks like whatever is behind it. The One That Got Away has your hooks. This is who
// they are and where they have got to. What they do on the water is in prowl.js and got-away.js, and how
// the Nothing hides is in hiding.js.
export const myths = () => MYTHS.filter((f) => S.sp[f.id]);
// Whether it has been met, caught or not. Until then its place in the book has only a question mark.
export const met = (f) => !!(S.sp[f.id] || S.signs[f.id] || (f.id === "gotaway" && S.one.hooks.length));
export const mythNew = () => myths().filter((f) => !S.sp[f.id].w);
export const mythsOpen = () => S.open > 1 || myths().length > 0 || S.one.hooks.length > 0;
// Those that go by only now and then. Nothing else comes for the hook while one of them is about.
// The Nothing does not count until it has given itself away.
export const guest = (o) => !!(o.legend || o.lit || (o.f.myth && o.st !== "hide"));

/* ----- whose turn it is ----- */
// They share one clock, so that seeing any of them is rare. `turn` in the save has how many catches there
// are before one may come (wait), which one that is (who), how many catches it has had to be met in
// (late), and those whose turn is still to come (bag). Until its turn a myth is nowhere to be found, and
// nobody hears where it is.
const APART = [35, 50], // catches from one being met to the next one's turn
  CHANCE = 25, // catches in which it can be met, before it is somebody else's turn
  BOUND = ["traveller", "nothing"]; // these are only in one water at a time
export const turnOf = (id) => S.turn.wait <= 0 && S.turn.who === id;
function nextTurn() {
  const t = S.turn,
    was = t.who;
  if (!t.bag.length) {
    // The One That Got Away has to be met four times before it can be landed.
    const all = [...MYTHS.map((f) => f.id), ...(S.sp.gotaway ? [] : ["gotaway"])];
    while (all.length) t.bag.push(...all.splice(Math.floor(Math.random() * all.length), 1));
  }
  // After one that nobody found comes one that could be met anywhere.
  const can = (id) => id !== was && !(BOUND.includes(id) && (S.open < 2 || BOUND.includes(was))),
    i = t.bag.findIndex(can);
  t.who = i >= 0 ? t.bag.splice(i, 1)[0] : was === "gotaway" ? "follower" : "gotaway";
  if (was) t.bag.push(was);
  t.late = 0;
}
// A fish has been caught.
export function oneFewer() {
  const t = S.turn;
  if (t.wait > 0 ? --t.wait === 0 : ++t.late >= CHANCE || !t.who) nextTurn();
}
// It has been met, so none of them comes for a good while.
export function endTurn() {
  Object.assign(S.turn, { wait: Math.round(R(...APART)), who: "", late: 0 });
}

/* ----- where they are ----- */
const HOUR = 36e5,
  STAY = 4 * HOUR, // how long one stays in a water
  WALK = 0.25 * HOUR; // how long it is on the way after it has been caught
// Off to another of its waters. It goes where it has not been met yet, if you can get there.
function onward({ w }, waters, met, now, walk = 0) {
  const all = waters.filter((i) => i < S.open && i !== w),
    fresh = all.filter((i) => !met.includes(i));
  return { w: pick(fresh.length ? fresh : all), from: now + walk, till: now + walk + STAY };
}
// Whether it has to be sent somewhere new. A clock that has been put back must not keep it in one place.
const due = ({ w, from, till }, now) => !(w >= 0 && w < S.open) || !(now < till) || from > now + WALK;

/* ----- the Traveller ----- */

// What it writes from each water, and once it has been to all of them
export const CARDS = [
  "Everybody here has a lantern. I fitted in straight away.",
  "Lost my hat in the reeds. A frog had it on. We took turns.",
  "Met somebody with the same hat as me. It was me. The water is very clear.",
  "So warm that I took my hat off for a minute. Nobody laughed.",
  "Darker than I thought. I left my light on all night. A lot of the others had theirs on too.",
  "A flower shut while I was still inside. Slept very well.",
  "Went up some stairs. I did not know about stairs. Went down them again to make sure.",
  "The sky has gone green. I think that is normal here. I only miss home at supper.",
];
export const ALL_CARDS =
  "I have been everywhere now. I am going home to tell them, and then I am going round again.";
export const cards = () => CARDS.map((_, w) => w).filter((w) => S.post.includes(w));

const moveOn = (now, walk) =>
  (S.road = onward(S.road, WATERS.map((_, w) => w), S.post, now, walk));
// The water it is in now, or null while there is nowhere for it to go or it is on its way. `save` is
// called when it moves, so that what people say of it stays true.
export function whereabouts(save, now = Date.now()) {
  if (S.open < 2) return null;
  if (due(S.road, now)) {
    moveOn(now);
    save();
  }
  return now >= S.road.from ? S.road.w : null;
}
// What visitors to the museum may have heard, for small-talk.js
const HEARD = 12; // catches before they warn anybody
export const rumours = (save) => ({
  water: turnOf("traveller") ? WATERS[whereabouts(save)]?.name : undefined,
  behind: S.caught >= HEARD && !S.sp.follower,
  empty: turnOf("nothing") ? WATERS[hideout(save)]?.name : undefined,
  gone: S.caught >= HEARD && !S.sp.gotaway,
});
// It has been caught. It writes a card if it has not yet written one from here, and moves on. Returns
// the card.
export function meetTraveller() {
  const w = S.loc,
    first = !S.post.includes(w);
  if (first) S.post.push(w);
  moveOn(Date.now(), WALK);
  return first ? { w, text: CARDS[w] } : null;
}

/* ----- the Nothing ----- */
// The waters with something to look like. In the other two there is mostly dark. What it was dressed as
// in each when it was caught, and once it has been caught in all of them
export const WORN = [
  "As part of the jetty. Somebody had nearly tied a boat to it.",
  "As reeds. There was no wind, and it swayed anyway.",
  "As a fence. There was a gap in the fence as soon as it left.",
  "As a piece of reef. A shrimp had already moved in.",
  ,
  "As a flower. It was the only one that blushed.",
  "As a window. The light was on, and somebody was looking out.",
];
export const ALL_WORN =
  "It has run out of things to be. It would like it known that nobody found it the first time.";
const PLACES = Object.keys(WORN).map(Number);
export const HIDEOUTS = PLACES.length;
export const worn = () => PLACES.filter((w) => S.worn.includes(w));
// The water it is in now, or null
export function hideout(save, now = Date.now()) {
  if (S.open < 2) return null;
  if (due(S.nook, now)) {
    S.nook = onward(S.nook, PLACES, S.worn, now);
    save();
  }
  return now >= S.nook.from ? S.nook.w : null;
}
// It has been caught. Returns what it was dressed as, if that is a new one.
export function meetNothing() {
  const w = S.loc,
    first = PLACES.includes(w) && !S.worn.includes(w);
  if (first) S.worn.push(w);
  S.nook = onward(S.nook, PLACES, S.worn, Date.now(), WALK);
  return first ? { w, text: WORN[w] } : null;
}

/* ----- The One That Got Away ----- */
// `one` in the save has the hooks it has taken, each with its water and when that was, and how often it
// has got loose since it ran out of those (more). Its turn is not over until it has been on the line.
export const ESCAPES = 3; // and the time after that it can be landed
export const FLY = "Not yours. Somebody else has been trying too.";
export function gotLoose() {
  const { one } = S;
  if (one.hooks.length < ESCAPES) one.hooks.push({ w: S.loc, at: Date.now() });
  else one.more++;
  endTurn();
}
// It has been landed. Returns what people say about that, once there is more to say.
export function meetGotAway() {
  endTurn();
  S.one.more = 0;
  return S.sp.gotaway.n > 1 ? { text: `At the museum they say it was ${told()}.` } : null;
}
// How long it is by now, to hear people tell it. It is longer every time it is landed.
export function told({ n, best } = S.sp.gotaway) {
  const m = (best * 1.35 ** n) / 100;
  return m < 10 ? `${m.toFixed(1)} metres` : m < 30 ? `${Math.round(m)} metres` : "longer than the harbour";
}

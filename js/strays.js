import { STRAYS, WATERS } from "./data.js";
import { S } from "./state.js";
import { pick } from "./util.js";

/* ---------- Strays ---------- */
// Three kinds that belong to no water and need no lure. The Traveller is in one water at a time and
// moves on. The Follower comes up behind a fish that is being reeled in. The Nothing is in one water at
// a time as well, and looks like whatever is behind it. This is who they are and where they have got to.
// What they do on the water is in prowl.js, and how the Nothing hides is in hiding.js.
export const strays = () => STRAYS.filter((f) => S.sp[f.id]);
export const strayNew = () => strays().filter((f) => !S.sp[f.id].w);
export const straysOpen = () => S.open > 1 || strays().length > 0;
// Those that go by only now and then. Nothing else comes for the hook while one of them is about.
// The Nothing does not count until it has given itself away.
export const guest = (o) => !!(o.legend || o.lit || (o.f.stray && o.st !== "hide"));

// Catches before the Follower can come at all
export const FROM = 12;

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
export const rumours = (save) => ({
  water: WATERS[whereabouts(save)]?.name,
  behind: S.caught >= FROM && !S.sp.follower,
  empty: WATERS[hideout(save)]?.name,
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

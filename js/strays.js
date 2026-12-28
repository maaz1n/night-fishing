import { STRAYS, WATERS } from "./data.js";
import { S } from "./state.js";
import { pick } from "./util.js";

/* ---------- Strays ---------- */
// Two kinds that belong to no water and need no lure. The Traveller is in one water at a time and
// moves on. The Follower comes up behind a fish that is being reeled in. This is who they are and where
// the Traveller has got to. What they do on the water is in prowl.js.
export const strays = () => STRAYS.filter((f) => S.sp[f.id]);
export const strayNew = () => strays().filter((f) => !S.sp[f.id].w);
export const straysOpen = () => S.open > 1 || strays().length > 0;
// Those that go by only now and then. Nothing else comes for the hook while one of them is about.
export const guest = (o) => !!(o.legend || o.lit || o.f.stray);

// Catches before the Follower can come at all
export const FROM = 12;

/* ----- the Traveller ----- */
const HOUR = 36e5,
  STAY = 4 * HOUR, // how long it stays in a water
  WALK = 0.25 * HOUR; // how long it is on the way after it has been caught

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

// Off to another water. It goes where it has not written from yet, if you can get there.
function moveOn(now, walk = 0) {
  const all = WATERS.map((_, w) => w).filter((w) => w < S.open && w !== S.road.w),
    fresh = all.filter((w) => !S.post.includes(w));
  S.road = { w: pick(fresh.length ? fresh : all), from: now + walk, till: now + walk + STAY };
}
// The water it is in now, or null while there is nowhere for it to go or it is on its way. `save` is
// called when it moves, so that what people say of it stays true.
export function whereabouts(save, now = Date.now()) {
  if (S.open < 2) return null;
  const { w, from, till } = S.road;
  // A clock that has been put back must not keep it in one place.
  if (!(w >= 0 && w < S.open) || !(now < till) || from > now + WALK) {
    moveOn(now);
    save();
  }
  return now >= S.road.from ? S.road.w : null;
}
// What visitors to the museum may have heard, for small-talk.js
export const rumours = (save) => ({
  water: WATERS[whereabouts(save)]?.name,
  behind: S.caught >= FROM && !S.sp.follower,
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

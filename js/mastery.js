import { DAYLIGHT, DECOR, FISH, HIDDEN, RV, TROPHY, WATERS } from "./data.js";
import { S } from "./state.js";
import { lerp } from "./util.js";

/* ---------- Finishing the sketchbook ---------- */
// Three marks for each kind. They are worked out from the sketchbook, so older saves have theirs too.
export const STUDIES = [4, 10];
export const MARKS = {
  studied: "Studied",
  trophy: "Trophy",
  moonlit: "Moonlit",
};
// One more, for how a fish was brought in. It came later and older saves cannot know it, so it is
// kept apart: a finished water stays finished, and nothing is held back for it.
export const CLEAN = "Clean catch";
// The length on the page is a whole number, so this is the shortest one a trophy can show.
export const trophyCm = (f) => Math.round(lerp(f.c0, f.c1, TROPHY));
// How big one is for its kind. Trophies go by the length on the page, so that the card, the book and the
// museum never disagree about one.
export const GRADES = ["Ordinary", "Fine", "Exceptional", "Trophy"];
export const gradeOf = (f, cm, q) => (cm >= trophyCm(f) ? 3 : q >= 0.8 ? 2 : q >= 0.5 ? 1 : 0);
// What its size does to the pay. It goes up evenly, with something on top for the big ones.
const TOP_UP = [1, 1, 1.25, 2];
export const sizePay = (q, grade) => (0.85 + q * 0.6) * TOP_UP[grade];
const earned = {
  studied: (f, e) => e.n >= STUDIES[1],
  trophy: (f, e) => e.best >= trophyCm(f),
  moonlit: (f, e) => e.m > 0,
  clean: (f, e) => e.c > 0,
};
// Legends and myths never come up moonlit.
export const marksOf = (f) => Object.keys(MARKS).filter((k) => k !== "moonlit" || (f.r < 3 && !f.myth));
export const has = (f, k) => !!S.sp[f.id] && earned[k](f, S.sp[f.id]);

// How far along a water is: for each mark, how many kinds have it and how many can.
export const progress = (w) =>
  Object.keys(MARKS).map((k) => {
    const kinds = FISH.filter((f) => f.w === w && marksOf(f).includes(k));
    return { k, n: kinds.filter((f) => has(f, k)).length, of: kinds.length };
  });
export const cleanIn = (w) => FISH.filter((f) => f.w === w && has(f, "clean")).length;
export const mastered = (w) => progress(w).every((p) => p.n === p.of);

/* ---------- The Moonlit Sketchbook ---------- */
// The kinds that can be in it, and how many are. Hidden kinds are counted apart, as in the other book.
export const PALE = FISH.filter((f) => marksOf(f).includes("moonlit"));
export const paleSeen = (list = PALE) => list.filter((f) => has(f, "moonlit")).length;
// Moonlit fish come once Glass Lake is open.
export const paleOpen = () => S.open > 2 || S.moonlit > 0;
// Sketches not looked at yet. Those from before the book had its own pages do not count as new.
export const paleNew = () =>
  [...PALE, ...HIDDEN, ...DAYLIGHT].filter((f) => S.sp[f.id]?.mw === 0 && f.w < S.open && has(f, "moonlit"));

// Trophies are rare, so once a kind has been studied twice its big ones turn up more often,
// until there is one in the book.
export const bigOne = (f) =>
  S.sp[f.id]?.n >= STUDIES[0] && !has(f, "trophy") && Math.random() < 0.2;

export const prize = (w) => ({
  coins: RV[3] * WATERS[w].mult * 10,
  glass: DECOR.find((d) => d.book === w),
});
// The next water to be rewarded, if one is finished. Each is rewarded once.
export const finished = () => WATERS.findIndex((_, w) => !S.finished.includes(w) && mastered(w));
export function reward(w) {
  if (!WATERS[w] || S.finished.includes(w) || !mastered(w)) return false;
  const { coins, glass } = prize(w);
  S.finished.push(w);
  S.coins += coins;
  S.earned += coins;
  if (!S.own.includes(glass.id)) S.own.push(glass.id);
  return true;
}

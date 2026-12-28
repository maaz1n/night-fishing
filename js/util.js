import { FISH, CH2 } from "./data.js";
import { S } from "./state.js";

/* ---------- Helpers ---------- */
const $ = (id) => document.getElementById(id),
  R = (a, b) => a + Math.random() * (b - a),
  clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t,
  pick = (a) => a[(Math.random() * a.length) | 0],
  TAU = Math.PI * 2;
const rng = (s) => () =>
  ((s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0) >>> 0) / 4294967296;
const fmt = (n) => Math.round(n).toLocaleString("en-US");
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => {
  a = hex(a);
  b = hex(b);
  return "rgb(" + a.map((v, i) => Math.round(lerp(v, b[i], t))).join() + ")";
};
// kinds sketched: in one water, or in all of them
const seenIn = (w) => FISH.filter((f) => f.w === w && S.sp[f.id]).length,
  seen = () => FISH.filter((f) => S.sp[f.id]).length,
  // whether every kind is sketched in the first five waters, or in the three on the ferry route
  complete = (ferry) => FISH.every((f) => f.w >= CH2 !== !!ferry || S.sp[f.id]);
// Bea and Ansel have written together. Only the story waits for this
const reunited = () => S.sent > 2;
// The ferry route's gear is on sale. An invitation counts, even before the first trip
const onRoute = () => S.open > CH2 || reunited();
// A page that replaces another under the same finger ignores taps until a burst of them has ended.
const tapGuard = (ms = 400) => {
  let until = performance.now() + ms;
  return () => {
    const now = performance.now(),
      ok = now >= until;
    if (!ok) until = now + ms;
    return ok;
  };
};
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;

export { $, R, clamp, lerp, pick, TAU, rng, fmt, hex, mix, seen, seenIn, complete, reunited, onRoute, tapGuard, calm };

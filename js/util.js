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
const seen = () => Object.keys(S.sp).length;
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;

export { $, R, clamp, lerp, pick, TAU, rng, fmt, mix, seen, calm };

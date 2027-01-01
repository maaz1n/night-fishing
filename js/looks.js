import { BY, litOf, tone } from "./data.js";
import { clamp, rng } from "./util.js";

/* ---------- No two alike ---------- */
// Each fish has a number, `look`, for as long as it is about: in the water, on its card and in a
// tank. Its shade is worked out here from that number, and its markings in fish.js. Both stay close
// to its kind, so it is never taken for another or for a moonlit one.
const HUE = 10, // the furthest a color goes round the wheel, in degrees
  TINT = 0.05, // and towards amber or blue, which is what shows on a gray fish
  LIGHT = 0.07; // and towards light or dark
const FADED = ["bands", "bars", "spots", "line"];
export const newLook = () => 1 + Math.floor(Math.random() * 2 ** 30);

// A color moved round the wheel and made lighter or darker. It stays as vivid as it was, and white
// stays nearly white.
function shift(color, turn, light) {
  const v = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255),
    top = Math.max(...v),
    low = Math.min(...v),
    d = top - low,
    mid = (top + low) / 2,
    [r, g, b] = v,
    hue = !d ? 0 : top === r ? ((g - b) / d + 6) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4,
    vivid = d && d / (1 - Math.abs(2 * mid - 1)),
    l = clamp(mid + light * Math.min(1, 0.2 + (1 - mid) * 3), 0, 1),
    reach = vivid * Math.min(l, 1 - l),
    at = (n) => {
      const k = (n + hue * 2 + turn / 30 + 12) % 12;
      return l - reach * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    };
  return (
    "#" +
    [0, 8, 4]
      .map((n) =>
        Math.round(at(n) * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

// This kind as one fish of it looks. There is only one of each legend and myth, and what the ferry
// left is not alive, so those stay as they are. So does the kind itself, in the sketchbook.
export function dress(f, look) {
  if (!look || f.r === 3 || f.myth || f.relic) return f;
  const r = rng(look),
    turn = r() * 2 - 1,
    warm = r() * 2 - 1,
    pale = r() * 2 - 1,
    // `by` is how much of this shows
    shade = (color, by) =>
      shift(
        tone(color, warm > 0 ? "#ff9d5c" : "#5078ff", Math.abs(warm) * TINT * by),
        turn * HUE * by,
        pale * LIGHT * by,
      ),
    { c, b, f: fins, a } = f.o,
    o = { ...f.o, c: shade(c, 1), b: shade(b, 0.7), f: shade(fins, 1) };
  // its markings are a little stronger on some than on others
  if (a) o.a = tone(shade(a, 0.3), c, FADED.includes(o.pat) ? r() * 0.22 : 0);
  return { ...f, look, o };
}
// The same, worked out once for each fish. `x` is one in the water or one in the museum.
const seen = new WeakMap();
export function dressed(x, f, look) {
  if (!seen.has(x)) seen.set(x, dress(f, look));
  return seen.get(x);
}
// A legend in the water has no light around it until it is on the line, as that would show where it is.
const plain = new WeakMap();
export function unlit(f) {
  if (!f.o.glow) return f;
  if (!plain.has(f)) plain.set(f, { ...f, o: { ...f.o, glow: 0 } });
  return plain.get(f);
}
// Fish kept before they had looks of their own go by their number in the museum.
export const lookOf = (p) => (p.look ?? p.uid * 7919) | 0;
export const residentLook = (p) => dressed(p, p.lit ? litOf(BY[p.id]) : BY[p.id], lookOf(p));

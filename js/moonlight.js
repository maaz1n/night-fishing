/* ---------- Moonlit fish ---------- */
// The same fish by a paler light: its own colors made pale, the colors inside a pearl sliding along
// it, and a soft glow the shape of the fish. It is worked out from how the kind already looks, so
// no kind needs art of its own. Nothing is imported here, as data.js needs the colors.

/* ----- its colors ----- */
const rgb = (color) => {
    const h = color.length < 7 ? "#" + [...color.slice(1)].map((x) => x + x).join("") : color;
    return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  },
  hex = (v) =>
    "#" +
    v
      .map((x) =>
        Math.round(Math.min(255, Math.max(0, x)))
          .toString(16)
          .padStart(2, "0"),
      )
      .join(""),
  mix = (a, b, t) => {
    const to = rgb(b);
    return hex(rgb(a).map((v, i) => v + (to[i] - v) * t));
  },
  // how light a color is, from 0 to 1
  lightness = (color) => {
    const [r, g, b] = rgb(color);
    return (r * 0.3 + g * 0.59 + b * 0.11) / 255;
  },
  // more vivid, but as light as it was
  vivid = (color, by) => {
    const gray = lightness(color) * 255;
    return hex(rgb(color).map((v) => gray + (v - gray) * by));
  },
  // made as light as this
  lit = (color, to) => {
    const now = lightness(color);
    return now > to ? mix(color, "#000000", 1 - to / now) : mix(color, "#ffffff", (to - now) / (1 - now));
  },
  golden = (color) => rgb(color)[0] > rgb(color)[2] + 50 && lightness(color) > 0.6;
// Its markings are darker than its side, so they still show. The palest stay paler than it, and gold
// goes toward rose, because with violet it would turn gray.
const marking = (a, cup) =>
  golden(a)
    ? lit(mix(a, "#f08a9c", 0.5), 0.7)
    : lit(vivid(mix(a, "#7668d8", 0.45), 1.5), lightness(a) > 0.86 && !cup ? 0.98 : 0.54);
export const pearly = (o) => ({
  c: lit(vivid(mix(o.c, "#d4dcff", 0.4), 1.3), 0.87),
  b: "#fffaf0",
  f: lit(vivid(mix(o.f, "#a9a0ff", 0.42), 1.45), 0.72),
  a: marking(o.a || o.c, o.cup),
});

/* ----- its light ----- */
const GLOW = "#b9c8ff",
  BRIGHT = 0.6,
  REACH = 0.2, // in lengths of the fish
  SMALL = 48; // dots to a length of one. A glow is soft, so it is made small and drawn larger
const PEARL = [
  [0, "#7fa4ff"],
  [0.24, "#b99cff"],
  [0.44, "#ffc3dd"],
  [0.6, "#ffe6b8"],
  [0.76, "#a9f0e4"],
  [1, "#9dbcff"],
];
// Half the room a fish is drawn in, across and down, for a length of one
const WIDE = 0.86,
  TALL = 0.66;
// How many dots of the screen a length of one takes, the way it is being drawn
const dotsOf = (c) => {
  const m = c.getTransform();
  return Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
};
// Kept between fish: the picture, its outline, a copy of the picture, the light on its edge and the
// light around it
const sheets = [];
function sheet(i, w, h) {
  const c = (sheets[i] ||= document.createElement("canvas").getContext("2d")),
    { canvas } = c;
  if (canvas.width < w || canvas.height < h) {
    canvas.width = Math.max(canvas.width, w);
    canvas.height = Math.max(canvas.height, h);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";
  c.clearRect(0, 0, w, h);
  return c;
}
// A picture of a fish L long, with moonlight around it and on it. The picture is pw by ph dots and is
// drawn w by h in the middle. `shape` is its outline, where that is not the picture itself.
export function shine(c, picture, pw, ph, w, h, L, shape = picture) {
  const pad = Math.ceil(REACH * 2.2 * SMALL),
    sw = Math.ceil((w / L) * SMALL),
    sh = Math.ceil((h / L) * SMALL),
    gw = sw + pad * 2,
    gh = sh + pad * 2,
    around = sheet(4, gw, gh),
    k = L / SMALL;
  // The shape itself is drawn out of sight, and only its shadow lands here.
  around.save();
  around.shadowColor = GLOW;
  around.shadowBlur = REACH * SMALL;
  around.shadowOffsetX = 4000;
  around.drawImage(shape, 0, 0, pw, ph, pad - 4000, pad, sw, sh);
  around.restore();
  // Along every edge that faces up: its shape, less the same shape a little lower
  const edge = sheet(3, pw, ph);
  edge.drawImage(shape, 0, 0, pw, ph, 0, 0, pw, ph);
  edge.globalCompositeOperation = "destination-out";
  edge.drawImage(shape, 0, 0, pw, ph, 0, 0.022 * (ph / h) * L, pw, ph);
  edge.globalCompositeOperation = "source-in";
  edge.fillStyle = "#fff";
  edge.fillRect(0, 0, pw, ph);
  const whole = c.globalAlpha;
  c.globalAlpha = whole * BRIGHT;
  c.drawImage(around.canvas, 0, 0, gw, gh, (-gw / 2) * k, (-gh / 2) * k, gw * k, gh * k);
  c.globalAlpha = whole;
  c.drawImage(picture, 0, 0, pw, ph, -w / 2, -h / 2, w, h);
  c.globalAlpha = whole * 0.85;
  c.drawImage(edge.canvas, 0, 0, pw, ph, -w / 2, -h / 2, w, h);
  c.globalAlpha = whole;
}
// Draws a moonlit fish. `draw` is what draws its kind. Without `light` it has only its colors, for a
// picture that is still to be bent.
export function drawPearl(c, draw, f, L, t, pose, light) {
  const k = Math.max(8, Math.ceil(L * dotsOf(c))), // dots to a length of one
    w = Math.ceil(WIDE * k) * 2,
    h = Math.ceil(TALL * k) * 2,
    [side, shape, copy] = [0, 1, 2].map((i) => sheet(i, w, h)),
    lay = (to, from, how, alpha = 1) => {
      to.globalCompositeOperation = how;
      to.globalAlpha = alpha;
      to.drawImage(from.canvas, 0, 0, w, h, 0, 0, w, h);
    },
    wash = (to, style, how, alpha = 1) => {
      to.globalCompositeOperation = how;
      to.globalAlpha = alpha;
      to.fillStyle = style;
      to.fillRect(0, 0, w, h);
    };
  for (const [to, mode] of [
    [side, "paper"],
    [shape, "flat"],
  ]) {
    to.save();
    to.translate(w / 2, h / 2);
    draw(to, f, k, t, mode, "#fff", pose);
    to.restore();
  }
  lay(copy, side, "source-over");
  // the colors in a pearl, which slide along it as it swims
  const at = Math.sin(t * 0.9) * 0.16,
    pearl = side.createLinearGradient(
      w / 2 + (at - 0.6) * k,
      h / 2 + 0.25 * k,
      w / 2 + (at + 0.55) * k,
      h / 2 - 0.25 * k,
    );
  for (const [x, color] of PEARL) pearl.addColorStop(x, color);
  wash(side, pearl, "source-atop", 0.42);
  // its face and markings again, or they would be lost under that
  lay(side, copy, "multiply", 0.36);
  const above = side.createLinearGradient(0, h / 2 - 0.3 * k, 0, h / 2 + 0.2 * k);
  above.addColorStop(0, "#fff");
  above.addColorStop(1, "rgba(255,255,255,0)");
  wash(side, above, "soft-light", 0.3);
  lay(side, shape, "destination-in");
  const long = (w / k) * L,
    high = (h / k) * L;
  if (light) shine(c, side.canvas, w, h, long, high, L, shape.canvas);
  else c.drawImage(side.canvas, 0, 0, w, h, -long / 2, -high / 2, long, high);
}

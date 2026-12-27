/* ---------- Moonlit fish ---------- */
// The same fish by a paler light: its own colors made light and rich, the colors inside a pearl
// sliding along it, and a soft glow the shape of the fish. It is worked out from how the kind
// already looks, so no kind needs art of its own. Nothing is imported here, as data.js needs the
// colors.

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
  // from the dullest of red, green and blue to the brightest, up to 255
  range = (color) => Math.max(...rgb(color)) - Math.min(...rgb(color)),
  // at least this vivid, so that a gray or cream one has a color too
  rich = (color, least) => vivid(color, Math.max(1.2, least / Math.max(12, range(color)))),
  golden = (color) => rgb(color)[0] > rgb(color)[2] + 50 && lightness(color) > 0.6,
  // gold with hardly any orange in it
  yellow = (color) => golden(color) && rgb(color)[1] > 190 && rgb(color)[2] < 150,
  green = (color) => {
    const [r, g, b] = rgb(color);
    return g >= r && g > b + 15;
  };
// Its side. This is made as light as it will be first, as that dulls it.
const sided = (c) =>
  yellow(c) ? lit(vivid(c, 1.2), 0.8) : lit(rich(lit(mix(c, "#c9a4ff", 0.14), 0.7), 105), 0.7);
// Gold stays as light as it is, as it is brown when darker and gray with violet in it. Green goes
// toward aqua, as it is gray with violet too.
const finned = (f) =>
  golden(f) && range(f) > 100
    ? vivid(f, 1.3)
    : lit(rich(mix(f, green(f) ? "#2fc4d8" : "#c05cff", 0.22), 165), 0.54);
// Its markings are darker than its side, so they still show. The palest stay paler than it, and gold
// does too.
const marking = (a, cup) =>
  golden(a)
    ? lit(vivid(a, 1.3), 0.82)
    : lit(vivid(mix(a, "#6a5ae0", 0.25), 1.8), lightness(a) > 0.8 && !cup ? 0.95 : 0.42);
export const pearly = (o) => ({
  c: sided(o.c),
  b: lit(vivid(mix(o.b || "#fff3e6", "#fff3e6", 0.55), 1.3), 0.93),
  f: finned(o.f),
  a: marking(o.a || o.c, o.cup),
});

/* ----- its light ----- */
const GLOW = "#a9bcff",
  BRIGHT = 0.7,
  REACH = 0.2, // in lengths of the fish
  SMALL = 48; // dots to a length of one. A glow is soft, so it is made small and drawn larger
const PEARL = [
  [0, "#8a6bff"],
  [0.24, "#d27bff"],
  [0.44, "#ff8fc4"],
  [0.6, "#ffb9b0"],
  [0.76, "#bfe4ff"],
  [1, "#8ff0e6"],
];
// Half the room a fish is drawn in, across and down, for a length of one
const WIDE = 0.86,
  TALL = 0.66;
// How many dots of the screen a length of one takes, across and down, the way it is being drawn
const dotsOf = (c) => {
  const m = c.getTransform();
  return [Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)];
};
// Kept between fish: the picture, its outline, a copy of the picture, the light on its edge and the
// light around it. Then the picture and its copy again, for one that is still to be bent. Its dots
// are read back, which is slow from the graphics card, so those two are kept off it.
const BENT = 5;
const sheets = [];
function sheet(i, w, h) {
  const c = (sheets[i] ||= document
      .createElement("canvas")
      .getContext("2d", { willReadFrequently: i >= BENT })),
    { canvas } = c;
  if (canvas.width < w || canvas.height < h) {
    canvas.width = Math.max(canvas.width, w);
    canvas.height = Math.max(canvas.height, h);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";
  // All of it, as the last row of a bigger fish that was here before must not show at the edge.
  c.clearRect(0, 0, canvas.width, canvas.height);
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
  c.globalAlpha = whole * 0.9;
  c.drawImage(edge.canvas, 0, 0, pw, ph, -w / 2, -h / 2, w, h);
  c.globalAlpha = whole;
}
// Only what is solid in a picture. A soft glow has no edge for light to fall on, and each round here
// fades it further.
export function solidOf(picture, w, h) {
  const c = sheet(2, w, h);
  c.drawImage(picture, 0, 0, w, h, 0, 0, w, h);
  c.globalCompositeOperation = "destination-in";
  for (let i = 0; i < 3; i++) c.drawImage(c.canvas, 0, 0, w, h, 0, 0, w, h);
  return c.canvas;
}
// Draws a moonlit fish. `draw` is what draws its kind. Without `light` it has only its colors, for a
// picture that is still to be bent.
export function drawPearl(c, draw, f, L, t, pose, light) {
  const dots = dotsOf(c),
    // Dots to a length of one, across and down. One still to be bent has more across.
    [kx, k] = (light ? dots.fill(Math.max(...dots)) : dots).map((n) => Math.max(8, Math.ceil(L * n))),
    w = Math.ceil(WIDE * kx) * 2,
    h = Math.ceil(TALL * k) * 2,
    [side, copy] = (light ? [0, 2] : [BENT, BENT + 1]).map((i) => sheet(i, w, h)),
    lay = (to, from, how, alpha = 1) => {
      to.globalCompositeOperation = how;
      to.globalAlpha = alpha;
      to.drawImage(from.canvas, 0, 0, w, h, 0, 0, w, h);
    };
  const kind = (to, mode) => {
    to.save();
    to.translate(w / 2, h / 2);
    to.scale(kx / k, 1);
    draw(to, f, k, t, mode, "#fff", pose);
    to.restore();
  };
  kind(side, "paper");
  // Light on it, only as far as the picture goes. The plain shape would not do to keep it in, as a
  // beak, an eye on a stalk or the glow of a lamp is no part of that. It is soft, so the fish keeps
  // its own colors and markings under it.
  const shone = (light, alpha) => {
    lay(copy, side, "copy");
    copy.globalCompositeOperation = "source-in";
    copy.fillStyle = light;
    copy.save();
    copy.translate(w / 2, h / 2);
    copy.scale(kx, k);
    copy.fillRect(-1, -1, 2, 2);
    copy.restore();
    lay(side, copy, "soft-light", alpha);
  };
  // the colors in a pearl, which slide along it as it swims
  const at = Math.sin(t * 0.9) * 0.16,
    pearl = side.createLinearGradient(at - 0.6, 0.25, at + 0.55, -0.25);
  for (const [x, color] of PEARL) pearl.addColorStop(x, color);
  shone(pearl, 0.75);
  const above = side.createLinearGradient(0, -0.3, 0, 0.2);
  above.addColorStop(0, "#fff");
  above.addColorStop(1, "rgba(255,255,255,0)");
  shone(above, 0.12);
  const long = (w / kx) * L,
    high = (h / k) * L;
  if (!light) return c.drawImage(side.canvas, 0, 0, w, h, -long / 2, -high / 2, long, high);
  // Its outline is the plain shape, for a body that can be seen through, and whatever solid sticks out
  // of that.
  const shape = sheet(1, w, h);
  kind(shape, "flat");
  shape.globalCompositeOperation = "source-over";
  shape.drawImage(solidOf(side.canvas, w, h), 0, 0, w, h, 0, 0, w, h);
  shine(c, side.canvas, w, h, long, high, L, shape.canvas);
}

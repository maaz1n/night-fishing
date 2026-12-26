import { WATERS } from "./data.js";
import { calm, clamp, rng, TAU } from "./util.js";
import { H, SURF, W, span } from "./scene.js";
import { G } from "./state.js";
import { bedAt, reachOf, seabed, slopeOf, waterAt as waterOf } from "./seabed.js";
import {
  blend,
  coral,
  curve,
  fade,
  form,
  glow,
  line,
  oval,
  painting,
  rock,
  shape,
  veil,
} from "./tank-brush.js";
import { bones, fumes, seaPen, tubeWorm, vent } from "./tank-scenes.js";

/* ---------- The Long Deep, under the water ---------- */
// A cliff that goes down in ledges into the dark, and at the foot of it the bones of a whale and a
// warm spring. It is nearly black down there, so most of what can be seen gives its own light, and
// there is little of it.
const LIGHT = "#e2f0ff",
  DARK = "#040a1e",
  WATER = WATERS[4].water,
  GLOWS = ["#7fe6f0", "#b7a4ff"],
  DUSK = ["#6f66b4", "#8a5f9e", "#5480ac"],
  LEDGE = 140, // from one ledge to the next
  waterAt = waterOf(4);
const tone = (color, y) => blend(color, waterAt(y), clamp(0.12 + (y / 2250) * 0.42, 0, 0.9));
const rockAt = (y) => {
  const k = clamp(y / 2250, 0, 1);
  return k < 0.4 ? blend("#2c3770", "#1d2657", k / 0.4) : blend("#1d2657", "#121940", (k - 0.4) / 0.6);
};
// The cliff is cut into ledges where it is steep. They are not quite evenly spaced.
const turnAt = (y) => (y / LEDGE) * TAU + 1.2 * Math.sin(y / 190),
  rim = (x) => {
    const y = bedAt(x),
      sheer = clamp(((bedAt(x + 6) - bedAt(x - 6)) / 12 - 0.9) / 1.2, 0, 1);
    return y + 8 + Math.sin(x * 0.024) * 4 + (LEDGE / TAU) * 0.85 * sheer * Math.sin(turnAt(y));
  },
  rimBack = (x) => rim(x - 34) - 20 + Math.sin(x * 0.043) * 5,
  { steep, onward } = slopeOf(rim);

/* ----- what grows here ----- */
// A glass sponge: a pale vase of fine net, with its foot at 0, 0
const sponge = (c, color, tall) => {
  const wide = tall * 0.2;
  form(
    c,
    fade(
      c,
      -wide,
      0,
      wide,
      0,
      [0, blend(color, LIGHT, 0.2)],
      [0.45, color],
      [1, blend(color, DARK, 0.45)],
    ),
    () => {
      c.moveTo(-wide * 0.35, 3);
      c.bezierCurveTo(-wide * 0.5, -tall * 0.3, -wide * 1.1, -tall * 0.5, -wide * 0.9, -tall);
      c.lineTo(wide * 0.9, -tall);
      c.bezierCurveTo(wide * 1.1, -tall * 0.5, wide * 0.5, -tall * 0.3, wide * 0.35, 3);
    },
    () => {
      for (let k = -9; k < 12; k++)
        for (const way of [-1, 1])
          line(
            c,
            veil(way < 0 ? DARK : LIGHT, 0.13),
            0.7,
            [-wide * way * 1.2, -k * tall * 0.1],
            [wide * way * 1.2, -k * tall * 0.1 - tall * 0.24],
          );
    },
  );
  oval(c, 0, -tall, wide * 0.9, wide * 0.26, blend(color, LIGHT, 0.26));
  oval(c, 0, -tall + 0.5, wide * 0.66, wide * 0.16, blend(color, DARK, 0.6));
};
// Sea whips: a few long stems that bend with the water, each with a light at its tip
const whips = (c, { size, n, p, tint, glow: light }, t) => {
  c.lineCap = "round";
  c.strokeStyle = tint;
  c.lineWidth = 1.7;
  const tips = [];
  c.beginPath();
  for (let k = 0; k < 3 + n; k++) {
    const tall = (34 + ((k * 23 + n * 11) % 38)) * size,
      out = (k - (2 + n) / 2) * 7 * size,
      wave = Math.sin(t * 0.5 + p + k * 0.8) * 4;
    c.moveTo(k * 2 - 3, 3);
    c.quadraticCurveTo(out * 0.4, -tall * 0.6, out + wave, -tall);
    tips.push([out + wave, -tall]);
  }
  c.stroke();
  tips.forEach(([x, y], k) => {
    const on = 0.55 + 0.45 * Math.sin(t * 0.8 + k * 1.7 + p);
    c.globalAlpha = 0.25 + 0.35 * on;
    c.drawImage(spark(light), x - 9, y - 9, 18, 18);
    c.globalAlpha = 1;
    oval(c, x, y, 1.6, 1.6, veil(light, 0.6 + 0.4 * on));
  });
};
// A soft light to stamp, which is cheaper than a gradient for every one
const sparks = new Map();
const spark = (color) => {
  if (!sparks.has(color)) sparks.set(color, painting(48, 48, (c) => glow(c, 24, 24, 24, color, 0.9)));
  return sparks.get(color);
};

/* ----- laying it out ----- */
function plan() {
  const rand = rng(4021),
    [from, to] = reachOf(),
    back = [],
    face = [],
    front = [],
    live = [],
    put = (list, x, y, r, draw) => list.push({ x, y, r, draw });
  const place = (x, y, turn, reach, draw) =>
    put(front, x, y, reach, (c) => {
      c.save();
      c.translate(x, y);
      c.rotate(turn);
      draw(c);
      c.restore();
    });
  // where the bottom is flat, from the foot of the cliff to the furthest out
  const slope = WATERS[4].slope,
    foot = (slope[slope.length - 1][0] - 0.5) * span(),
    wide = to - 80 - foot;

  // the ledges
  const ledges = [];
  for (let x = from; x < foot - 10; x++) {
    const a = turnAt(bedAt(x)) / TAU - 0.5,
      b = turnAt(bedAt(x + 1)) / TAU - 0.5;
    if (Math.floor(a) < Math.floor(b) && bedAt(x + 6) - bedAt(x - 6) > 18) ledges.push(x);
  }
  for (const x of ledges) {
    // light along the top, and the shadow of it running back into the rock
    const y = rim(x),
      long = 36 + rand() * 66,
      drop = 7 + rand() * 9,
      fall = (rand() - 0.3) * 16;
    put(face, x, y, long + 30, (c) => {
      shape(
        c,
        veil(DARK, 0.2),
        [x + 8, y + 9],
        [x - long * 0.5, y + 8 + fall * 0.5],
        [x - long, y + 10 + fall],
        [x - long * 0.45, y + 9 + drop + fall * 0.5],
        [x + 9, y + 12 + drop * 1.6],
      );
      line(
        c,
        veil("#8fa6f0", 0.12),
        1.4,
        [x + 6, y + 7],
        [x - long * 0.5, y + 6 + fall * 0.5],
        [x - long, y + 9 + fall],
      );
    });
  }
  // a few seams further in, fainter
  for (let y = 420; y < 2200; y += 60 + rand() * 80) {
    let x = from;
    while (x < to && bedAt(x) < y) x += 4;
    const px = x - 70 - rand() * 170,
      long = 26 + rand() * 60,
      tilt = (rand() - 0.4) * 10;
    put(face, px, y, long, (c) => {
      line(c, veil(DARK, 0.2), 2.4, [px - long / 2, y], [px, y + tilt], [px + long / 2, y + tilt * 0.5]);
      line(c, veil(LIGHT, 0.04), 1.2, [px - long / 2, y + 2.4], [px, y + tilt + 2.4], [px + long / 2, y + tilt * 0.5 + 2.4]);
    });
  }
  // the bottom: ooze, and nodules of ore lying in it
  for (let x = foot - 20; x < to; x += 16 + rand() * 34) {
    const y = rim(x) + 14 + rand() ** 1.3 * 90,
      r = 2.5 + rand() * 4;
    if (rand() < 0.45)
      put(face, x, y, 46, (c) => {
        curve(c, veil(DARK, 0.16), 2, x - 26, y, x, y - 5, x + 26, y);
        curve(c, veil(LIGHT, 0.035), 1.2, x - 26, y - 2, x, y - 7, x + 26, y - 2);
      });
    else
      put(face, x, y, r * 2, (c) => {
        oval(c, x + r * 0.2, y + r * 0.5, r * 1.15, r * 0.5, veil(DARK, 0.35));
        oval(c, x, y, r, r * 0.7, blend(rockAt(y), DARK, 0.3));
        oval(c, x - r * 0.3, y - r * 0.3, r * 0.4, r * 0.18, veil("#9fb4ff", 0.25));
      });
  }

  // Things grow in small groups, with bare rock between
  let hue = 0;
  const grow = (kind, x, wall) => {
    const y = rim(x),
      a = steep(x),
      lean = clamp(a, 0, 1.2) * 0.45,
      size = 0.85 + rand() * 0.35,
      dusk = tone(DUSK[hue++ % 3], y),
      light = GLOWS[hue % 2];
    if (kind === "pens")
      for (const [far, tall] of [
        [0, 40],
        [19, 27],
        [-17, 22],
      ].slice(0, wall ? 1 : 3)) {
        const q = onward(x, far);
        live.push({ kind, x: q, y: rim(q) + 5, a: lean, tall: tall * size, light, n: rand() * 6 });
      }
    else if (kind === "whips")
      live.push({
        kind,
        x,
        y: y + 5,
        a: lean * 1.5,
        size,
        n: hue % 2,
        p: rand() * TAU,
        tint: blend(dusk, LIGHT, 0.12),
        glow: light,
      });
    else if (kind === "sponge")
      for (const [far, tall] of [
        [0, 46],
        [15, 30],
      ]) {
        const q = onward(x, far);
        place(q, rim(q) + 6, lean * 0.6, 60, (c) => sponge(c, tone("#93a2d6", y), tall * size));
      }
    else if (kind === "coral") {
      const seed = Math.floor(rand() * 99) + 1;
      put(front, x, y + 6, 90, (c) => coral(c, dusk, x, y + 6, 20 * size, 5.5 * size, 3, seed, lean));
    } else {
      const r = 15 + size * 10;
      put(front, x, y + 7, r * 1.4, (c) =>
        rock(c, { u: 1 }, x, y + 7, r, blend(rockAt(y), LIGHT, 0.06), { seed: 5 }),
      );
    }
  };
  const SLOPE = ["pens", "sponge", "coral", "whips"],
    WALL = ["whips", "coral", "pens"];
  let n = 0;
  for (let x = from + 30; x < foot - 30; x = onward(x, 85 + rand() * 70)) {
    // not on the cliff, nor where it would stand out of the water
    if (steep(x) < 1.05 && bedAt(x) > 200 && bedAt(x) < 1100) grow(SLOPE[n++ % SLOPE.length], x);
  }
  n = 0;
  ledges.forEach((x, k) => {
    if (bedAt(x) > 1000 && k % 3) grow(WALL[n++ % WALL.length], x + 2, true);
  });

  // Somebody very large came to rest at the foot of the cliff
  const size = 0.86,
    long = 470,
    start = foot + wide * 0.14 - long * 0.07 + (wide - 470) * 0.12,
    bed = rim(start + long * 0.4);
  put(front, start + long * 0.38, bed, long * 0.4, (c) => {
    c.save();
    c.translate(start, 0);
    bones(c, long, size, bed + 3, tone("#7f8cc0", 2250), blend(WATER[1], WATER[2], 0.5), "#050818");
    c.restore();
  });
  // and further out, warm water comes up
  const spring = foot + wide * 0.92;
  [
    [-24, 40, 11],
    [6, 66, 13],
  ].forEach(([far, tall, across], k) => {
    const x = spring + far,
      y = rim(x) + 8;
    put(front, x, y, 90, (c) => vent(c, 1, x, y, tall, across, tone("#5d5684", 1500), rng(k + 7)));
    live.push({ kind: "vent", x, y: y - tall - 6, n: k });
  });
  for (let k = 0; k < 9; k++) {
    const x = spring - 30 + k * 7 + rand() * 5,
      tall = 9 + rand() * 15,
      lean = (rand() - 0.5) * 7;
    put(front, x, rim(x) + 5, 34, (c) => {
      c.globalAlpha = 0.8;
      tubeWorm(c, 1, x, rim(x) + 5, tall, lean);
      c.globalAlpha = 1;
    });
  }
  grow("rock", foot + wide * 0.05);
  grow("pens", foot + wide * 0.1);
  grow("pens", foot + wide * 0.785);
  return { back, face, front, live };
}

/* ----- drawing ----- */
// The far side of the trench. It is painted small, so that stretching it puts it out of focus, and
// it is lost in the dark well above the bottom.
let cliff;
const far = () =>
  (cliff ??= painting(150, 400, (c) => {
    const rand = rng(31),
      tint = blend(WATER[0], WATER[1], 0.45),
      edge = [];
    for (let y = 0, x = 74; y < 400; ) {
      // straight down, then out along a ledge
      const drop = 22 + rand() * 34;
      edge.push([x, y], [x - 2 - rand() * 3, y + drop]);
      y += drop + 2;
      x -= 3 + rand() * 4;
    }
    form(
      c,
      fade(c, 0, 0, 0, 400, [0, veil(tint, 0)], [0.25, veil(tint, 0.5)], [0.6, veil(tint, 0.4)], [1, veil(tint, 0)]),
      [[151, 0], ...edge, [151, 400]],
    );
  }));
function deepFar(c, sy, t, off) {
  if (calm) t = 0;
  const top = SURF + 260 - G.cam * 0.82,
    side = W * 0.62 - off * 0.14;
  // always as far as the edge of the screen
  if (top < H && top + 1300 > 0) c.drawImage(far(), side, top, W - side + 20, 1300);
  // Small lights a long way off, coming and going
  const n = W + 60;
  for (let k = 0; k < 30; k++) {
    const down = SURF + 520 + ((k * 397) % 1500) - G.cam * 0.86 + Math.sin(t * 0.17 + k * 2) * 6;
    if (down < sy || down < -20 || down > H + 20) continue;
    const on = Math.max(0, Math.sin(t * 0.4 + k * 1.9));
    if (on < 0.05) continue;
    const x = ((((k * 151.7 + Math.sin(t * 0.2 + k) * 8 - off * 0.4) % n) + n) % n) - 30,
      r = 8 + (k % 4) * 3;
    c.globalAlpha = on * 0.5;
    c.drawImage(spark(GLOWS[k % 3 ? 0 : 1]), x - r, down - r, r * 2, r * 2);
  }
  c.globalAlpha = 1;
}
const deep = seabed({
  rim,
  rimBack,
  rockAt,
  backAt: (y) => blend(rockAt(y), waterAt(y), 0.55),
  plan,
  depth: 2250,
  into: 1000,
  tall: 110,
  edges: [0.11, 0.05],
});
function deepWall(c, sy, t, off) {
  if (calm) t = 0;
  const { live, x0, y0 } = deep.draw(c, sy, off);
  for (const o of live) {
    const x = o.x + x0,
      y = o.y + y0;
    if (x < -110 || x > W + 110 || y < -20 || y > H + 110) continue;
    if (o.kind === "vent") {
      fumes(c, 0.8, t, x, y, o.n);
      continue;
    }
    c.save();
    c.translate(x, y);
    c.rotate(o.a);
    if (o.kind === "pens") seaPen(c, 1, t, 0, 0, o.tall, o.light, o.n);
    else whips(c, o, t);
    c.restore();
    // a hump of rock over its foot
    oval(c, x - Math.sin(o.a) * 4, y + 3, 7, 4.5, rockAt(o.y), o.a);
  }
}

export { deepFar, deepWall };

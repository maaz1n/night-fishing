import { WATERS } from "./data.js";
import { calm, clamp, rng, TAU } from "./util.js";
import { DPR, H, SURF, US, W, span } from "./scene.js";
import { G } from "./state.js";
import { reachOf, bedAt, seabed, slopeOf, sway, tuft, waterAt as waterOf } from "./seabed.js";
import { blend, curve, fade, form, frond, glow, line, oval, painting, post, rock, rope, shape, veil } from "./tank-brush.js";
import { anchor, chain, crabPot, hung, scallop, starfish, whelk } from "./tank-scenes.js";

/* ---------- Lantern Cove, under the water ---------- */
// The quiet end of a harbour. There is a jetty at the shore, then sand with rocks and kelp, a buoy
// on a long chain, and a small boat that went down a long time ago. It is shallow, so the bottom is
// nearly always in view.
const LIGHT = "#e2f0ff",
  DARK = "#040a1e",
  { water: WATER, sil: SIL, silD: SILD, bed: BED } = WATERS[0],
  LOW = 600,
  // the tank's shells and starfish, placed in pixels rather than by a share of the width
  PLACED = { w: 1, h: 0, u: 1 },
  waterAt = waterOf(0);
const tone = (color, y, far = 0) => blend(color, waterAt(y), clamp(0.08 + (y / LOW) * 0.26 + far, 0, 0.9));
const rockAt = (y) => {
  const k = clamp(y / LOW, 0, 1.5);
  return k < 0.5 ? blend("#504c7c", "#3c3f70", k / 0.5) : blend("#3c3f70", "#232a58", k - 0.5);
};
const rim = (x) => bedAt(x) + 8 + Math.sin(x * 0.024) * 4 + Math.sin(x * 0.067) * 1.5,
  rimBack = (x) => rim(x - 30) - 20 + Math.sin(x * 0.041) * 7,
  { steep, onward } = slopeOf(rim);
// Where the jetty ends, just short of the boat at its closest to the shore, and where the buoy is
const jettyAt = () => -span() / 2 - 145 * US,
  buoyAt = () => span() * 0.16;

/* ----- what lies on the bottom ----- */
// A small rowing boat on its side in the sand, with its bow at the left. The middle of it is at 0, 0.
const wreck = (c, wood) => {
  const dim = blend(wood, DARK, 0.42),
    lit = blend(wood, LIGHT, 0.14),
    side = () => {
      c.moveTo(-70, -34);
      c.quadraticCurveTo(-10, -13, 58, -25);
      c.lineTo(52, 10);
      c.lineTo(-42, 10);
      c.quadraticCurveTo(-62, -6, -70, -34);
    };
  // the far side, seen over the near one, and the seats
  shape(c, dim, [-70, -35], [-40, -33], [8, -29], [56, -33], [58, -24], [0, -10], [-52, -18]);
  for (const x of [-24, 14]) line(c, blend(wood, DARK, 0.2), 4, [x, -30], [x + 7, -17]);
  form(c, fade(c, 0, -34, 0, 10, [0, wood], [1, blend(wood, DARK, 0.3)]), side, () => {
    for (let k = 1; k < 5; k++) {
      curve(c, veil(DARK, 0.3), 1.3, -70 + k * 5, -34 + k * 8.4, -10, -13 + k * 8, 58, -25 + k * 8);
      curve(c, veil(LIGHT, 0.08), 0.9, -70 + k * 5, -32.8 + k * 8.4, -10, -11.8 + k * 8, 58, -23.8 + k * 8);
    }
    // two planks have gone, and the ribs show
    shape(c, blend(wood, DARK, 0.68), [-8, -9], [23, -11.6], [28, -4], [25, 3.6], [-3, 5], [-12, -1]);
    for (const x of [-1, 9, 19]) curve(c, blend(wood, DARK, 0.18), 2.6, x, -11, x + 3, -3, x + 1, 6);
  });
  curve(c, lit, 2.4, -70, -34, -10, -13, 58, -25);
  line(c, wood, 4, [-70, -38], [-64, -18]);
  line(c, lit, 1.2, [-71.4, -38], [-66, -19]);
  // an oar, still where it was put down
  line(c, lit, 2, [-30, -28], [66, -44]);
  shape(c, lit, [62, -46], [84, -51], [86, -45], [64, -41]);
  const weed = blend("#3b7f88", wood, 0.3);
  for (const [x, y, long] of [[-52, -26, 14], [-46, -24, 9], [-20, -20, 12], [34, -21, 15], [40, -22, 9], [74, -46, 11]])
    curve(c, veil(weed, 0.85), 1.7, x, y, x + 3, y + long * 0.6, x, y + long);
};

/* ----- laying it out ----- */
function plan() {
  const rand = rng(1009),
    [from, to] = reachOf(),
    back = [],
    face = [],
    front = [],
    live = [],
    put = (list, x, y, r, draw) => list.push({ x, y, r, draw }),
    placed = (list, x, y, r, turn, size, draw) =>
      put(list, x, y, r * size, (c) => {
        c.save();
        c.translate(x, y);
        c.rotate(turn);
        c.scale(size, size);
        draw(c);
        c.restore();
      });

  // the sand: ripples close under the edge, and pebbles in drifts further in
  for (let x = from; x < to; x = onward(x, 22 + rand() * 42)) {
    const y = rim(x) + 12 + rand() ** 1.5 * 200,
      dim = clamp(1.1 - (y - rim(x)) / 220, 0.1, 1),
      long = 11 + rand() * 15,
      tilt = Math.tan(steep(x)) * long * 0.5;
    if (rand() < 0.62)
      put(face, x, y, long + 20, (c) => {
        curve(c, veil(DARK, 0.1 * dim), 1.8, x - long, y - tilt, x, y - 5, x + long, y + tilt);
        curve(c, veil(LIGHT, 0.06 * dim), 1.2, x - long, y - tilt - 2, x, y - 7, x + long, y + tilt - 2);
      });
    else
      for (let k = 0; k < 2 + rand() * 3; k++) {
        const r = 2 + rand() * 4,
          qx = x + (rand() - 0.5) * 40,
          qy = y + (rand() - 0.5) * 14;
        put(face, qx, qy, r * 2, (c) => {
          oval(c, qx + r * 0.15, qy + r * 0.4, r * 1.1, r * 0.6, veil(DARK, 0.18 * dim));
          oval(c, qx, qy, r, r * 0.64, blend(rockAt(qy), "#b9c6dc", 0.24 * dim));
          oval(c, qx - r * 0.25, qy - r * 0.22, r * 0.5, r * 0.22, veil(LIGHT, 0.13 * dim));
        });
      }
  }

  const boulder = (x, r, mossy) => {
    const y = rim(x) + r * 0.24,
      seed = Math.floor(rand() * 90);
    put(front, x, y, r * 1.5, (c) =>
      rock(c, { u: 1 }, x, y, r, tone(blend(BED, "#8f9cc4", 0.5), y), {
        growth: mossy ? tone("#3a7a80", y) : undefined,
        seed,
      }),
    );
  };
  const kelp = (x, highs) =>
    highs.forEach(([far, high], k) => {
      const q = onward(x, far),
        y = rim(q) + 6;
      live.push({ kind: "kelp", x: q, y, tall: Math.min(high, y - 46), color: tone(k % 2 ? "#2f6680" : "#33707e", y), k: 2 + live.length });
    });
  const grass = (x, spread, long, count) =>
    live.push(tuft(rim, rand, x, spread, long, count, [tone("#2f6078", rim(x)), tone("#418a90", rim(x))]));
  // on the sand a little below its edge
  const shell = (what, x, down, size, color, turn) => {
    const y = rim(x) + down;
    put(face, x, y, 16, (c) => what(c, PLACED, x, y, size, tone(color, y), turn));
  };

  // The big things first, then the rest where they leave room
  const buoy = buoyAt() + 46,
    pot = -span() * 0.1,
    boat = span() / 2 + 62,
    taken = [[jettyAt() - 200, jettyAt() + 20], [buoy - 60, buoy + 50], [pot - 44, pot + 60], [boat - 110, boat + 120]];
  placed(front, buoy, rim(buoy) + 1, 64, 0.32, 1.05, (c) => anchor(c, tone("#6f7d9c", rim(buoy)), rng(41)));
  placed(front, pot, rim(pot) + 4, 40, steep(pot) * 0.8, 1.15, (c) => crabPot(c, tone(BED, rim(pot))));
  placed(front, boat, rim(boat) - 5, 100, -0.1, 1.15, (c) => wreck(c, tone("#7d6a72", rim(boat), 0.08)));
  let turn = 0;
  for (let x = from + 30; x < to; x = onward(x, 88 + rand() * 52)) {
    if (taken.some(([a, b]) => x > a && x < b)) continue;
    const kind = turn++ % 4;
    if (kind === 0) kelp(x, [[0, 150 + rand() * 40], [15, 104 + rand() * 30]]);
    else if (kind === 1) {
      boulder(x, 18 + rand() * 9, true);
      boulder(onward(x, 26), 9 + rand() * 4);
      grass(onward(x, -26), 10, 26, 8);
    } else if (kind === 2) grass(x, 24, 40);
    else kelp(x, [[0, 122 + rand() * 40]]);
    if (kind === 2) shell(starfish, x + 34, 17, 1.3, "#b06a72", rand() * 2);
    if (kind === 0) shell(scallop, x + 42, 15, 1.2, "#a98fa6", rand() - 0.5);
    if (kind === 3) shell(whelk, x + 26, 16, 1.3, "#a7a0b8", 0.2);
  }
  boulder(boat - 104, 17, true);
  grass(boat - 82, 12, 30, 10);
  kelp(boat + 104, [[0, 170], [-16, 116]]);
  shell(starfish, boat + 34, 20, 1.4, "#b06a72", 0.6);
  return { back, face, front, live };
}

/* ----- drawing ----- */
// Kelp on a bank further out. It is painted small, so that stretching it puts it out of focus.
let forest;
const far = () =>
  (forest ??= painting(400, 250, (c) => {
    const rand = rng(8),
      bank = (x) => 128 - 14 * Math.sin(x * 0.017 + 1) - 5 * Math.sin(x * 0.051),
      tint = blend(WATER[1], WATER[0], 0.42);
    form(c, fade(c, 0, 105, 0, 245, [0, veil(tint, 0.6)], [1, veil(tint, 0)]), () => {
      c.moveTo(0, 250);
      for (let x = 0; x <= 400; x += 4) c.lineTo(x, bank(x));
      c.lineTo(400, 250);
    });
    for (let k = 0; k < 11; k++) {
      const x = 14 + k * 36 + rand() * 16,
        tall = 44 + rand() * 62;
      if (k % 5 === 3) continue;
      c.globalAlpha = 0.3;
      frond(c, 0.62, k, x, bank(x) + 4, tall, tint, WATER[1], k + 1);
    }
  }));
// The end of the jetty, with the water coming to 58 down the picture
const JETTY = { wide: 230, tall: 230, sea: 58 };
let planks, sized;
const jetty = () => {
  if (planks && sized === DPR) return planks;
  sized = DPR;
  return (planks = painting(JETTY.wide * DPR, JETTY.tall * DPR, (c) => {
    c.scale(DPR, DPR);
    const wood = blend(SIL, "#6a5a78", 0.42),
      wet = blend(SIL, SILD, 0.62),
      { wide, tall, sea } = JETTY,
      rand = rng(17);
    for (const [x, k] of [[wide - 30, 0], [wide - 104, 1], [wide - 178, 2]]) {
      // the post behind, then a brace, then the near one
      c.fillStyle = blend(wet, waterAt(60), 0.5);
      c.fillRect(x - 12, 30, 6, tall);
      if (k) line(c, blend(wet, DARK, 0.12), 4, [x + 4, sea + 58], [x + 72, sea - 14]);
      post(c, { u: 1 }, x, 26, tall, 10, wet, k + 3);
      c.fillStyle = fade(c, x, 0, x + 10, 0, [0, blend(wood, LIGHT, 0.1)], [1, blend(wood, DARK, 0.3)]);
      c.fillRect(x, 22, 10, sea - 22);
      // weed and mussels, up to where the tide leaves them
      for (let j = 0; j < 7; j++) {
        const y = sea + 12 + rand() * 70,
          out = (j % 2 ? 1 : -1) * (3 + rand() * 4),
          a = x + (j % 2 ? 10 : 0);
        curve(c, blend("#2f6a6c", wet, 0.3 + rand() * 0.3), 1.6, a, y, a + out, y + 3, a + out * 0.8, y + 10 + rand() * 8);
      }
      for (let j = 0; j < 26; j++) {
        const y = sea + 20 + rand() ** 0.7 * 92,
          a = x + rand() * 11,
          tilt = rand() * 2 - 1;
        oval(c, a, y, 1.6, 2.6, blend(SILD, j % 4 ? "#1a2350" : "#8fb0c4", 0.4), tilt);
        oval(c, a - 0.5, y - 0.6, 0.4, 1.2, veil(LIGHT, 0.24), tilt);
      }
    }
    // the deck
    form(c, fade(c, 0, 16, 0, 27, [0, blend(wood, LIGHT, 0.12)], [1, blend(wood, DARK, 0.35)]), () => c.rect(0, 16, wide - 12, 10), () => {
      for (let x = 6; x < wide; x += 13) {
        c.fillStyle = veil(DARK, 0.3);
        c.fillRect(x, 16, 1.6, 5.4);
      }
      c.fillStyle = veil(LIGHT, 0.16);
      c.fillRect(0, 16, wide, 1.2);
    });
    // a post to tie up to, with the rope still round it
    c.fillStyle = blend(wood, DARK, 0.1);
    c.beginPath();
    c.roundRect(wide - 40, 2, 9, 16, 2);
    c.fill();
    for (const y of [9, 11.6]) rope(c, "#8d8271", 2, wide - 41, y, wide - 35, y + 1.6, wide - 30, y - 0.4);
  }));
};
function coveFar(c, sy, t, off) {
  if (calm) t = 0;
  const wide = Math.max(560, W * 1.5),
    top = SURF + 130 - G.cam * 0.82;
  if (top < H) c.drawImage(far(), -W * 0.2 - off * 0.14, top, wide, wide * 0.7);
  // the jetty
  const x = jettyAt() + G.hx - off;
  if (x > -40 && sy > -240) {
    const { wide, tall, sea } = JETTY,
      hook = x - 58;
    c.drawImage(jetty(), x - wide, sy - sea, wide, tall);
    glow(c, hook, sy - 18, 62, "#ffc878", 0.42 + 0.03 * Math.sin(t * 1.7));
    // its light goes a little way down into the water
    shape(c, fade(c, 0, sy, 0, sy + 120, [0, "#ffc87824"], [1, "#ffc87800"]), [hook - 9, sy], [hook + 9, sy], [hook + 34, sy + 120], [hook - 34, sy + 120]);
    c.save();
    c.translate(hook, sy - 33);
    c.rotate(Math.sin(t * 0.6) * 0.1);
    hung(c);
    c.restore();
  }
}
// The chain hangs from the buoy, and keeps still while the buoy bobs
let links, linked;
function buoy(c, sy, t, x0, y0) {
  const at = buoyAt(),
    x = at + x0,
    foot = [at + 46 + 16, rim(at + 46) - 50],
    deep = Math.ceil(foot[1]) + 10,
    key = DPR + "," + deep;
  if (x < -100 || x > W + 40) return;
  if (linked !== key) {
    linked = key;
    links = painting(90 * DPR, deep * DPR, (p) => {
      p.scale(DPR, DPR);
      const ex = foot[0] - at + 10,
        ey = foot[1];
      chain(
        p,
        1,
        (k) => [
          (1 - k) ** 2 * ex + 2 * k * (1 - k) * 12 + k * k * 10,
          (1 - k) ** 2 * ey + 2 * k * (1 - k) * ey * 0.62 + k * k * 4,
        ],
        Math.round(ey / 5.4),
        blend("#6f7d9c", waterAt(ey), 0.3),
        WATER[0],
      );
    });
  }
  c.drawImage(links, x - 10, y0, 90, deep);
  if (sy < -40) return;
  c.save();
  c.translate(x, sy + Math.sin(t * 1.1 + 2) * 1.6);
  c.rotate(Math.sin(t * 0.8) * 0.07);
  form(c, fade(c, -11, 0, 11, 0, [0, "#a8565c"], [0.4, "#94484f"], [1, "#5a2f45"]), () => c.ellipse(0, -3, 11, 11, 0, 0, TAU), () => {
    c.fillStyle = "#c9c3cf";
    c.fillRect(-12, -6.4, 24, 4.6);
    c.fillStyle = veil(DARK, 0.22);
    c.fillRect(3, -16, 12, 28);
    // the part that is under the water
    c.fillStyle = veil(WATER[0], 0.5);
    c.fillRect(-12, 1.4, 24, 12);
  });
  c.strokeStyle = "#3a3658";
  c.lineWidth = 1.8;
  c.beginPath();
  c.arc(0, -16.4, 3, 0, TAU);
  c.stroke();
  c.restore();
}
const cove = seabed({
  rim,
  rimBack,
  rockAt,
  backAt: (y) => blend(rockAt(y), waterAt(y), 0.55),
  plan,
  depth: 900,
  into: 420,
  tall: 110,
  edges: [0.15, 0.06],
});
function coveBed(c, sy, t, off) {
  if (calm) t = 0;
  const snap = (n) => Math.round(n * DPR) / DPR;
  buoy(c, sy, t, snap(G.hx - off), snap(sy));
  const { live, x0, y0 } = cove.draw(c, sy, off);
  for (const o of live) {
    if (o.kind === "grass") {
      sway(c, o, t, x0, y0);
      continue;
    }
    const x = o.x + x0,
      y = o.y + y0;
    if (x < -60 || x > W + 60 || y < -20 || y > H + 220) continue;
    frond(c, 1, t, x, y, o.tall, o.color, waterAt(o.y), o.k);
    // a hump of sand over its foot
    oval(c, x, y + 3, 8, 4, rockAt(o.y), steep(o.x));
  }
}

export { coveBed, coveFar };

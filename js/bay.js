import { WATERS } from "./data.js";
import { calm, clamp, rng, TAU } from "./util.js";
import { DPR, H, SURF, US, W, span } from "./scene.js";
import { G } from "./state.js";
import { bedAt, reachOf, seabed, slopeOf, sway, tuft, waterAt as waterOf } from "./seabed.js";
import { blend, curve, fade, form, leaf, line, oval, painting, ring, rock, shape, veil } from "./tank-brush.js";
import { bloom, petal, scallop, seedling, starfish, urn } from "./tank-scenes.js";

/* ---------- Moonflower Bay, under the water ---------- */
// A garden that the sea came into. Its gate still stands at the shore, with a path going down from
// it to a fountain at the bottom. The tall vines whose flowers open are drawn by voyage-art.js, so
// the small flowers here stay nearly shut and give no light.
const LIGHT = "#e2f0ff",
  DARK = "#040a1e",
  { water: WATER, slope: SLOPE } = WATERS[5],
  LOW = 1200,
  // the tank's shells, placed in pixels rather than by a share of the width
  PLACED = { w: 1, h: 0, u: 1 },
  STONE = "#a79cc8",
  waterAt = waterOf(5);
const tone = (color, y, far = 0) => blend(color, waterAt(y), clamp(0.1 + (y / LOW) * 0.32 + far, 0, 0.9));
const earthAt = (y) => {
  const k = clamp(y / LOW, 0, 1);
  return k < 0.4 ? blend("#54427c", "#413672", k / 0.4) : blend("#413672", "#272659", (k - 0.4) / 0.6);
};
const rim = (x) => bedAt(x) + 7 + Math.sin(x * 0.024) * 3 + Math.sin(x * 0.067) * 1.2,
  rimBack = (x) => rim(x - 32) - 20 + Math.sin(x * 0.041) * 7,
  { steep, onward } = slopeOf(rim);
const gateAt = () => -span() / 2 - 188 * US,
  // The vines stand at even gaps, as stems() in voyage.js has it. This is the middle of a wide gap
  // between two of them, at the foot of the slope.
  fountainAt = () => {
    const gap = 4 * Math.min(W * 0.27, 104),
      foot = (SLOPE[SLOPE.length - 1][0] - 0.5) * span();
    return Math.ceil((foot + 50) / gap) * gap;
  };

/* ----- the garden ----- */
// Ivy growing about the places that `at` gives, with a flower here and there
const ivy = (c, rand, count, at, green, pink) => {
  for (let k = 0; k < count; k++) {
    const [x, y] = at(rand());
    oval(c, x, y, 2 + rand() * 2.2, 1.4 + rand() * 1.3, k % 9 ? blend(green, k % 2 ? DARK : LIGHT, rand() * 0.2) : pink, rand() * 3);
  }
};
// A fountain with two bowls and a stone bud on top, standing at 0, 0
const fountain = (c, stone, green, pink) => {
  const rand = rng(14),
    lit = blend(stone, LIGHT, 0.16),
    dim = blend(stone, DARK, 0.42),
    round = (wide) => fade(c, -wide, 0, wide, 0, [0, blend(stone, DARK, 0.16)], [0.35, lit], [1, dim]),
    trail = (x, y, long) => curve(c, green, 1.5, x, y, x + 3, y + long * 0.5, x - 1, y + long);
  // the steps it stands on
  form(c, round(78), [[-78, 10], [-78, -5], [78, -5], [78, 10]]);
  line(c, veil(LIGHT, 0.2), 1.2, [-78, -5], [78, -5]);
  form(c, round(68), [[-68, -5], [-68, -13], [68, -13], [68, -5]]);
  line(c, veil(LIGHT, 0.16), 1.2, [-68, -13], [68, -13]);
  // the lower bowl, with a piece out of its edge
  form(
    c,
    round(60),
    () => {
      c.moveTo(-60, -40);
      c.quadraticCurveTo(-54, -16, -40, -12);
      c.lineTo(40, -12);
      c.quadraticCurveTo(54, -16, 60, -40);
      c.lineTo(41, -40);
      c.lineTo(36, -33);
      c.lineTo(28, -35);
      c.lineTo(24, -40);
    },
    () => {
      for (let k = -5; k <= 5; k++) curve(c, veil(DARK, 0.2), 1.3, k * 11.4, -35, k * 10.4, -20, k * 7.4, -10);
      line(c, veil(DARK, 0.26), 3, [-60, -33.5], [60, -33.5]);
    },
  );
  line(c, lit, 3, [-61, -40], [23, -40]);
  line(c, lit, 3, [42, -40], [61, -40]);
  // the pillar and the upper bowl
  form(c, round(11), () => {
    c.moveTo(-9, -39);
    c.quadraticCurveTo(-3, -50, -8, -58);
    c.quadraticCurveTo(-3, -66, -7, -74);
    c.lineTo(7, -74);
    c.quadraticCurveTo(3, -66, 8, -58);
    c.quadraticCurveTo(3, -50, 9, -39);
  });
  form(c, round(33), () => {
    c.moveTo(-33, -86);
    c.quadraticCurveTo(-26, -72, -6, -71);
    c.lineTo(6, -71);
    c.quadraticCurveTo(26, -72, 33, -86);
  }, () => {
    for (let k = -3; k <= 3; k++) curve(c, veil(DARK, 0.18), 1.2, k * 9, -84, k * 8, -76, k * 4, -70);
  });
  line(c, lit, 2.6, [-34, -86], [34, -86]);
  // the bud
  form(c, round(5), [[-3.4, -87], [-2.4, -97], [2.4, -97], [3.4, -87]]);
  for (const [x, turn] of [[-4, -0.34], [4, 0.34], [0, 0]]) oval(c, x, -106, 5, 11.5, x ? blend(stone, DARK, 0.14) : lit, turn);
  // ivy over the edges
  for (const [x, y, long] of [[-50, -39, 21], [-46, -39, 13], [-28, -39, 17], [50, -39, 24], [54, -39, 15], [-26, -85, 19], [-22, -85, 12], [21, -85, 23], [26, -85, 14]]) {
    trail(x, y, long);
    ivy(c, rand, 7, (q) => [x + (rand() - 0.5) * 7, y + q * long], green, pink);
  }
  ivy(c, rand, 22, (q) => [-56 + q * 34, -42 + rand() * 4], green, pink);
  ivy(c, rand, 10, (q) => [44 + q * 16, -42 + rand() * 4], green, pink);
  ivy(c, rand, 12, (q) => [8 + q * 22, -88 + rand() * 4], green, pink);
};
// A slab of the old path
const slab = (c, long, stone, crack) => {
  form(c, fade(c, 0, -5, 0, 6, [0, blend(stone, LIGHT, 0.12)], [1, blend(stone, DARK, 0.34)]), () => c.roundRect(-long / 2, -5, long, 11, 2));
  line(c, veil(LIGHT, 0.2), 1.2, [-long / 2 + 1, -4.6], [long / 2 - 1, -4.6]);
  if (crack) line(c, veil(DARK, 0.42), 1.1, [long * 0.1, -5], [long * 0.02, -1], [long * 0.13, 5]);
};

/* ----- laying it out ----- */
function plan() {
  const rand = rng(1019),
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

  // the earth: soft folds, pebbles, and drifts of fallen petals
  for (let x = from; x < to; x = onward(x, 32 + rand() * 50)) {
    const down = 11 + rand() ** 1.6 * 190,
      y = rim(x) + down,
      dim = clamp(1.1 - down / 220, 0.1, 1),
      long = 12 + rand() * 17,
      tilt = Math.tan(steep(x)) * long * 0.5,
      kind = rand();
    if (kind < 0.34)
      put(face, x, y, long * 2 + 24, (c) => {
        curve(c, veil(DARK, 0.1 * dim), 2, x - long, y - tilt, x, y - 5, x + long, y + tilt);
        curve(c, veil(LIGHT, 0.04 * dim), 1.3, x - long, y - tilt - 2, x, y - 7.2, x + long, y + tilt - 2);
      });
    else
      for (let k = 0; k < 2 + rand() * 3; k++) {
        const qx = x + (rand() - 0.5) * 52,
          qy = rim(qx) + down + (rand() - 0.5) * 16,
          turn = rand() * TAU,
          r = 2 + rand() * 3.6,
          tint = blend("#d58fb8", earthAt(qy), 0.24 + rand() * 0.3 + (1 - dim) * 0.4);
        if (qy < rim(qx) + 7) continue;
        put(face, qx, qy, 12, (c) => {
          if (kind < 0.56) {
            oval(c, qx + r * 0.15, qy + r * 0.4, r * 1.1, r * 0.6, veil(DARK, 0.18 * dim));
            oval(c, qx, qy, r, r * 0.64, blend(earthAt(qy), "#b9a6dc", 0.26 * dim));
            return;
          }
          c.save();
          c.translate(qx, qy);
          c.scale(1, 0.62);
          c.rotate(turn);
          petal(c, 9, 2.8, tint, veil(LIGHT, 0.2 * dim));
          c.restore();
        });
      }
  }

  const boulder = (x, r, mossy) => {
    const y = rim(x) + r * 0.26,
      seed = Math.floor(rand() * 90);
    put(front, x, y, r * 1.5, (c) =>
      rock(c, { u: 1 }, x, y, r, tone(blend(earthAt(y), "#9a94cc", 0.4), y), {
        growth: mossy ? tone("#4a8080", y) : undefined,
        seed,
      }),
    );
  };
  const flowers = (x, all) =>
    all.forEach(([far, tall], k) => {
      const q = onward(x, far);
      live.push({ kind: "flower", x: q, y: rim(q) + 4, tall, open: 0.2 + rand() * 0.22, k: live.length + k });
    });
  const grass = (x, spread, long, count) =>
    live.push(tuft(rim, rand, x, spread, long, count, [tone("#46608f", rim(x)), tone("#4f8a8c", rim(x))]));
  const leaves = (x, count, long) => {
    const own = Array.from({ length: count }, (_, k) => {
      const q = x + (k - (count - 1) / 2) * 7 + (rand() - 0.5) * 3,
        out = (k - (count - 1) / 2) / count;
      return { x: q, y: rim(q) + 6, long: long * (1 - Math.abs(out) * 0.9) * (0.8 + rand() * 0.3), lean: out * long * 0.7, color: tone(k % 2 ? "#3f7a80" : "#46608f", rim(q)) };
    });
    live.push({ kind: "leaves", x, y: rim(x), own });
  };
  // on the earth a little below its edge
  const shell = (what, x, down, size, color, turn) => {
    const y = rim(x) + down;
    put(face, x, y, 16, (c) => what(c, PLACED, x, y, size, tone(color, y), turn));
  };
  // some of the path, from x on
  const path = (x, count) => {
    for (let k = 0; k < count; k++) {
      const long = 22 + rand() * 9,
        q = onward(x, long / 2),
        crack = rand() < 0.4;
      placed(front, q, rim(q) - 0.5, 20, steep(q) + (rand() - 0.5) * 0.08, 1, (c) => slab(c, long, tone(blend(earthAt(rim(q)), STONE, 0.5), rim(q)), crack));
      x = onward(x, long + 4 + rand() * 4);
    }
    return x;
  };

  // The big things first, then the rest where they leave room
  const middle = fountainAt(),
    walk = gateAt() + 52 * US,
    end = path(walk, 4),
    taken = [[from, end + 24], [-74, 86], [middle - 150, middle + 124]];
  placed(front, 4, rim(4) + 1, 32, steep(4) * 0.9 - 0.06, 1.7, (c) => urn(c, tone(blend(earthAt(rim(4)), STONE, 0.6), rim(4))));
  path(40, 2);
  path(middle - 142, 2);
  let picture;
  put(front, middle, rim(middle) - 52, 104, (c) => {
    // it stands across many tiles, so it is painted once by itself
    picture ??= painting(176 * DPR, 146 * DPR, (p) => {
      p.scale(DPR, DPR);
      p.translate(88, 128);
      p.scale(1.08, 1.08);
      fountain(p, blend(blend(earthAt(LOW), STONE, 0.62), waterAt(LOW), 0.16), tone("#3f8078", 800), tone("#c890b8", 700));
    });
    c.drawImage(picture, middle - 88, rim(middle) - 128, 176, 146);
  });
  let turn = 0;
  for (let x = from + 40; x < to; x = onward(x, 74 + rand() * 44)) {
    if (taken.some(([a, b]) => x > a && x < b)) continue;
    // little holds on where it is steep, and there are longer gaps
    const sheer = steep(x) > 0.98,
      kind = turn++ % (sheer ? 3 : 4);
    if (sheer && kind === 2) continue;
    if (kind === 0) flowers(x, [[0, 40 + rand() * 12], [13, 28 + rand() * 8]]);
    else if (kind === 1) {
      boulder(x, 17 + rand() * 8, true);
      boulder(onward(x, 25), 8 + rand() * 4);
    } else if (kind === 2) {
      leaves(x, 6, 54);
      shell(scallop, x + 36, 15, 1.2, "#c4a0c8", 0.3);
    } else {
      grass(x, 22, 34);
      flowers(x, [[-8, 38]]);
      shell(starfish, x + 34, 17, 1.2, "#a878b0", rand() * 2);
    }
  }
  // what grows round the urn and the fountain
  flowers(-46, [[0, 40], [12, 28]]);
  grass(-52, 12, 26, 8);
  leaves(middle + 104, 6, 56);
  grass(middle - 96, 14, 30, 10);
  flowers(middle - 92, [[0, 42], [-13, 30]]);
  return { back, face, front, live };
}

/* ----- drawing ----- */
// A flower only ever sways, so each is painted once.
const HEAD = 7.5,
  ROOM = HEAD * 1.3;
const headOf = (o) => {
  o.picture ??= painting(ROOM * 2 * DPR, ROOM * 2 * DPR, (c) => {
    c.scale(DPR, DPR);
    bloom(c, ROOM, ROOM, HEAD, o.open, Math.PI);
  });
  return (c) => c.drawImage(o.picture, -ROOM, -ROOM, ROOM * 2, ROOM * 2);
};
// The far side of the garden: arches along a terrace, and clipped trees. It is painted small, so
// that stretching it puts it out of focus.
let terrace, garlands;
const far = () =>
  (terrace ??= painting(420, 260, (c) => {
    const rand = rng(27),
      ground = (x) => 116 - 10 * Math.sin(x * 0.013 + 0.4) - 3 * Math.sin(x * 0.05),
      stone = blend(WATER[1], "#8fa0cc", 0.3),
      tree = blend(WATER[1], WATER[0], 0.34);
    // nothing shows through the bank that it all stands on
    c.save();
    c.beginPath();
    c.moveTo(0, 0);
    for (let x = 0; x <= 420; x += 4) c.lineTo(x, ground(x) + 0.5);
    c.lineTo(420, 0);
    c.clip();
    for (const [x, tall] of [[28, 50], [46, 38], [312, 54], [330, 42], [396, 46]]) {
      c.fillStyle = fade(c, 0, ground(x) - tall, 0, ground(x), [0, veil(tree, 0.55)], [1, veil(tree, 0.25)]);
      c.beginPath();
      c.ellipse(x, ground(x) - tall * 0.46, tall * 0.17, tall * 0.56, 0, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 0.42;
    for (let k = 0; k < 6; k++) {
      const x = 104 + k * 34,
        broken = k === 4,
        top = 66;
      c.fillStyle = stone;
      c.fillRect(x - 2.4, broken ? top + 16 : top, 4.8, ground(x) - top + 4);
      if (!broken) c.fillRect(x - 4, top - 2, 8, 2.6);
      if (k > 2) continue;
      c.strokeStyle = stone;
      c.lineWidth = 4;
      c.beginPath();
      c.ellipse(x + 17, top - 1, 17, 15, 0, Math.PI, 0);
      c.stroke();
    }
    for (let k = 0; k < 60; k++) {
      const a = Math.PI * (1 + rand());
      oval(c, 121 + Math.floor(rand() * 3) * 34 + Math.cos(a) * 17, 65 + Math.sin(a) * 15, 1.6 + rand() * 1.8, 1.2 + rand(), k % 8 ? "#336f76" : "#c890b8", rand() * 3);
    }
    c.restore();
    form(c, fade(c, 0, 100, 0, 250, [0, veil(tree, 0.6)], [1, veil(tree, 0)]), () => {
      c.moveTo(0, 260);
      for (let x = 0; x <= 420; x += 4) c.lineTo(x, ground(x));
      c.lineTo(420, 260);
    });
  }));
// Vines hanging from the surface a long way off
const hangings = () =>
  (garlands ??= painting(420, 110, (c) => {
    const rand = rng(6),
      color = blend(WATER[0], WATER[1], 0.8);
    for (const [at, count] of [[40, 4], [196, 3], [330, 4]])
      for (let k = 0; k < count; k++) {
        const x = at + (k - count / 2) * 11 + rand() * 4,
          long = 30 + rand() * 56;
        curve(c, veil(color, 0.22), 1.1, x, 0, x + 2, long * 0.5, x + 1, long);
        for (let y = 5, j = 0; y < long; y += 5, j++) oval(c, x + (j % 2 ? 3 : -2), y + 1, 3, 1.2, veil(color, 0.22), j % 2 ? 0.5 : -0.5);
        oval(c, x + 1, long + 4, 2.4, 4.6, veil(blend("#b0749f", WATER[0], 0.5), 0.28));
      }
  }));
// The garden gate. The water comes to SEA down the picture, and its middle is at MID.
const WIDE = 120,
  TALL = 250,
  MID = 60,
  SEA = 118;
let gate, sized;
const gateway = () => {
  if (gate && sized === DPR) return gate;
  sized = DPR;
  return (gate = painting(WIDE * DPR, TALL * DPR, (c) => {
    c.scale(DPR, DPR);
    const rand = rng(21),
      dry = blend("#3a2b62", "#a890bc", 0.42),
      wet = blend(blend(dry, waterAt(40), 0.42), DARK, 0.08),
      half = 32,
      top = SEA - 58;
    for (const side of [-1, 1]) {
      const x = MID + side * half,
        shade = (color) => fade(c, x - 7, 0, x + 7, 0, [0, blend(color, DARK, 0.26)], [0.6, color], [1, blend(color, LIGHT, 0.14)]);
      c.fillStyle = shade(wet);
      c.fillRect(x - 6.5, SEA, 13, TALL - SEA);
      c.fillStyle = shade(dry);
      c.fillRect(x - 6.5, top, 13, SEA - top);
      c.fillRect(x - 9, top - 3, 18, 5);
      c.fillRect(x - 8, SEA - 7, 16, 4);
      for (let y = top + 13; y < TALL; y += 14) line(c, veil(DARK, 0.2), 1, [x - 6, y], [x + 6, y]);
      // green where the tide comes and goes
      for (let k = 0; k < 16; k++) oval(c, x - 6 + rand() * 12, SEA - 2 + rand() * 22, 1.6 + rand() * 2, 1.4 + rand() * 1.6, veil(blend("#3f8078", wet, 0.4), 0.7));
    }
    // the arch, and the ring its lamp hung from
    c.strokeStyle = fade(c, MID - half, 0, MID + half, 0, [0, blend(dry, DARK, 0.2)], [1, blend(dry, LIGHT, 0.08)]);
    c.lineWidth = 9;
    c.beginPath();
    c.arc(MID, top - 2, half, Math.PI, 0);
    c.stroke();
    for (let k = 1; k < 9; k++) {
      const a = Math.PI * (1 + k / 9);
      line(c, veil(DARK, 0.2), 1, [MID + Math.cos(a) * 28, top - 2 + Math.sin(a) * 28], [MID + Math.cos(a) * 36, top - 2 + Math.sin(a) * 36]);
    }
    shape(c, blend(dry, LIGHT, 0.1), [MID - 6, top - 41], [MID + 6, top - 41], [MID + 4, top - 27], [MID - 4, top - 27]);
    ring(c, MID, top - 23.5, 3, 3.4, blend(dry, DARK, 0.5), 1.4);
    // vines in flower over the top and down one side
    const green = blend("#3a2b62", "#4f8a78", 0.6),
      pink = blend("#e79fbf", "#8a5a94", 0.2);
    ivy(c, rand, 130, (q) => {
      const a = Math.PI * (1.04 + q ** 0.8 * 0.98),
        r = half + (rand() - 0.4) * 10;
      return [MID + Math.cos(a) * r, top - 2 + Math.sin(a) * r];
    }, green, pink);
    for (const [x, long] of [[MID + half + 5, 52], [MID + half - 3, 38], [MID + half + 1, 60], [MID - half + 3, 26], [MID - 14, 18], [MID + 15, 16]]) {
      const y = Math.abs(x - MID) > 24 ? top - 6 : top - 28;
      curve(c, green, 1.3, x, y, x + 3, y + long * 0.5, x, y + long);
      ivy(c, rand, long * 0.4, (q) => [x + (rand() - 0.5) * 7, y + q * long], green, pink);
    }
  }));
};
function bayFar(c, sy, t, off) {
  const wide = Math.max(620, W * 1.7),
    y = SURF + 640 - G.cam * 0.82;
  if (y < H) c.drawImage(far(), -W * 0.3 - off * 0.14, y, wide, Math.max(400, wide * 0.6));
  if (sy > -190) c.drawImage(hangings(), -W * 0.3 - off * 0.2, sy + 1, wide, 180);
  const x = gateAt() + G.hx - off;
  if (x > -WIDE && sy > SEA - TALL) c.drawImage(gateway(), x - MID, sy - SEA, WIDE, TALL);
}
const bay = seabed({
  rim,
  rimBack,
  rockAt: earthAt,
  backAt: (y) => blend(earthAt(y), waterAt(y), 0.56),
  plan,
  depth: LOW,
  into: 460,
  tall: 150,
  edges: [0.14, 0.06],
  clear: () => (gate = null),
});
function bayBed(c, sy, t, off) {
  if (calm) t = 0;
  const { live, x0, y0 } = bay.draw(c, sy, off);
  for (const o of live) {
    if (o.kind === "grass") {
      sway(c, o, t, x0, y0);
      continue;
    }
    const x = o.x + x0,
      y = o.y + y0;
    if (x < -60 || x > W + 60 || y < -20 || y > H + 80) continue;
    if (o.kind === "flower") seedling(c, 1, x, y, o.tall, HEAD, Math.sin(t * 0.5 + o.k * 1.4) * 2 + (o.k % 2 ? 4 : -4), o.open, 0, headOf(o));
    else
      o.own.forEach((q, k) =>
        leaf(c, q.color, q.x + x0, q.y + y0, q.long, 6.4, q.lean + Math.sin(t * 0.7 + k * 0.7 + o.x) * q.long * 0.07),
      );
  }
  // a few petals coming down
  for (let k = 0; k < 7; k++) {
    const wide = W + 60,
      x = ((((k * 0.37 + 0.1) * wide - off * 0.9 + Math.sin(t * 0.4 + k * 2) * 14) % wide) + wide) % wide - 30,
      deep = (k * 167 + t * 7) % (LOW - 60),
      y = sy + 20 + deep,
      left = Math.min(rim(x - x0), LOW - 26) - deep - 34; // how far it still has to go
    if (y < 0 || y > H || left < 0) continue;
    c.save();
    c.globalAlpha = 0.5 * Math.min(1, deep / 60, left / 60);
    c.translate(x, y);
    c.rotate(Math.sin(t * 0.6 + k) * 0.8);
    c.scale(1, 0.55 + 0.45 * Math.sin(t * 0.8 + k * 1.7));
    petal(c, 9, 2.8, "#e3a3c4", "#fff0f640");
    c.restore();
  }
}

// what anything lying here needs to know of it
const bayGround = { rim, steep, tone };

export { bayGround, bayBed, bayFar };

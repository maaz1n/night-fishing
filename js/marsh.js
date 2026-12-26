import { WATERS } from "./data.js";
import { calm, clamp, rng } from "./util.js";
import { DPR, H, US, W, offset, span } from "./scene.js";
import { G } from "./state.js";
import { bedAt, reachOf, seabed, slopeOf, sway, tuft, waterAt as waterOf } from "./seabed.js";
import { blend, blob, curve, fade, form, leaf, oval, painting, rock, veil } from "./tank-brush.js";
import { fallen, log, milfoil, root, scallop, whelk } from "./tank-scenes.js";

/* ---------- Reed Marsh, under the water ---------- */
// Warm mud under old willows. One still stands at the shore with its roots in the water, a mossy
// log lies half way down, and at the bottom is a whole tree that fell in long ago. The tall reeds
// that fish hide in are drawn by render.js, so nothing here is as tall or as bright as they are.
const LIGHT = "#e2f0ff",
  DARK = "#040a1e",
  { water: WATER, sil: SIL, silD: SILD } = WATERS[1],
  LOW = 900,
  // the tank's shells, placed in pixels rather than by a share of the width
  PLACED = { w: 1, h: 0, u: 1 },
  waterAt = waterOf(1);
const tone = (color, y, far = 0) => blend(color, waterAt(y), clamp(0.08 + (y / LOW) * 0.32 + far, 0, 0.9));
const mudAt = (y) => {
  const k = clamp(y / LOW, 0, 1.3);
  return k < 0.45 ? blend("#4f5540", "#36473a", k / 0.45) : blend("#36473a", "#1c312d", (k - 0.45) / 0.85);
};
const rim = (x) => bedAt(x) + 8 + Math.sin(x * 0.024) * 2.4 + Math.sin(x * 0.067),
  rimBack = (x) => rim(x - 32) - 20 + Math.sin(x * 0.039) * 7,
  { steep, onward } = slopeOf(rim);
// The willow at the shore, just behind the boat at its closest
const willowAt = () => -span() / 2 - 192 * US;
// Where the reeds stand, as stands() in game.js has it
const inStand = (x, room) => {
  const gap = W * 0.72,
    q = (x + G.hx + W * 0.16) / gap;
  return Math.abs(q - Math.round(q)) * gap < room;
};

/* ----- what lies on the bottom ----- */
// A willow lying on its side, with its roots in the air at the left and its foot at 0, 0
const sunk = (c, bark) => {
  const rand = rng(31),
    dim = blend(bark, DARK, 0.34),
    limb = (x0, y0, x1, y1, x2, y2, thick, color = bark) => root(c, 1, x0, y0, x1, y1, x2, y2, thick, color),
    twigs = (x, y, count, turn) => {
      for (let k = 0; k < count; k++) {
        const a = turn + (k - (count - 1) / 2) * 0.42 + (rand() - 0.5) * 0.2,
          long = 18 + rand() * 20;
        curve(c, bark, 1.5, x, y, x + Math.cos(a) * long * 0.6, y + Math.sin(a) * long * 0.7, x + Math.cos(a) * long, y + Math.sin(a) * long + 5);
      }
    };
  // the far branches and roots
  limb(66, -30, 74, -66, 104, -92, 7, dim);
  limb(4, -26, -14, -52, -8, -74, 7, dim);
  limb(2, -20, -30, -34, -44, -30, 6, dim);
  // the near branches
  limb(104, -28, 118, -76, 154, -106, 10);
  twigs(153, -105, 3, -0.7);
  limb(126, -66, 146, -70, 168, -62, 4.4);
  limb(150, -24, 190, -48, 226, -46, 8);
  twigs(225, -46, 3, -0.2);
  // the trunk
  form(
    c,
    fade(c, 0, -46, 0, 2, [0, blend(bark, LIGHT, 0.14)], [0.45, bark], [1, blend(bark, DARK, 0.5)]),
    () => {
      c.moveTo(-6, -46);
      c.quadraticCurveTo(26, -40, 70, -37);
      c.quadraticCurveTo(140, -33, 204, -17);
      c.lineTo(206, -10);
      c.quadraticCurveTo(140, -8, 80, -6);
      c.quadraticCurveTo(24, -2, -4, 4);
      c.quadraticCurveTo(-14, -20, -6, -46);
    },
    () => {
      for (let k = 0; k < 34; k++) {
        const x = -8 + rand() * 170,
          y = -42 + x * 0.09 + rand() * 38,
          long = 14 + rand() * 30;
        curve(c, veil(k % 4 ? DARK : LIGHT, k % 4 ? 0.24 : 0.09), 1.1, x, y, x + long / 2, y + rand() * 3 - 1.5, x + long, y + long * 0.04);
      }
      // a hollow that something could live in
      oval(c, 54, -21, 9, 6, blend(bark, DARK, 0.76), 0.1);
      curve(c, veil(LIGHT, 0.12), 1.2, 45, -23, 54, -30, 63, -22);
    },
  );
  // the near roots, with the mud long gone from them
  limb(2, -34, -22, -60, -34, -86, 9);
  limb(0, -26, -40, -46, -62, -54, 8);
  limb(0, -16, -34, -20, -56, -4, 9);
  limb(4, -8, -14, -4, -26, 8, 10);
  for (const [x, y, ex, ey] of [[-20, -56, -46, -76], [-34, -42, -50, -30], [-30, -78, -20, -98], [-58, -53, -76, -44], [-10, -46, -22, -34]])
    curve(c, bark, 1.7, x, y, (x + ex) / 2 - 3, (y + ey) / 2 - 4, ex, ey);
  // moss along the top
  for (let k = 0; k < 120; k++) {
    const x = 6 + rand() ** 1.2 * 128;
    oval(c, x, -42.5 + x * 0.052 + rand() ** 2 * 7, 1.6 + rand() * 2.4, 1 + rand() * 1.2, blend(blend("#4a8a5c", bark, 0.35), k % 3 ? DARK : LIGHT, rand() * 0.22));
  }
};

/* ----- laying it out ----- */
function plan() {
  const rand = rng(1013),
    [from, to] = reachOf(),
    back = [],
    face = [],
    front = [],
    live = [],
    put = (list, x, y, r, draw) => list.push({ x, y, r, draw }),
    placed = (x, y, r, turn, size, draw) =>
      put(front, x, y, r * size, (c) => {
        c.save();
        c.translate(x, y);
        c.rotate(turn);
        c.scale(size, size);
        draw(c);
        c.restore();
      });

  // the mud: soft folds, and drifts of willow leaves, more of them near the shore
  for (let x = from; x < to; x = onward(x, 30 + rand() * 48)) {
    const down = 11 + rand() ** 1.6 * 180,
      y = rim(x) + down,
      dim = clamp(1.1 - down / 210, 0.1, 1),
      long = 13 + rand() * 18,
      tilt = Math.tan(steep(x)) * long * 0.5;
    if (rand() < 0.45)
      put(face, x, y, long + 24, (c) => {
        curve(c, veil(DARK, 0.1 * dim), 2.2, x - long, y - tilt, x, y - 5, x + long, y + tilt);
        curve(c, veil(LIGHT, 0.04 * dim), 1.4, x - long, y - tilt - 2, x, y - 7.4, x + long, y + tilt - 2);
      });
    else
      for (let k = 0; k < 2 + rand() * (y < 420 ? 4 : 2); k++) {
        const qx = x + (rand() - 0.5) * 54,
          qy = rim(qx) + down + (rand() - 0.5) * 16,
          turn = steep(qx) + (rand() - 0.5) * 1.6,
          tint = blend(k % 3 ? "#94794a" : "#84603f", mudAt(qy), 0.3 + rand() * 0.25 + (1 - dim) * 0.4);
        if (qy < rim(qx) + 7) continue;
        put(face, qx, qy, 10, (c) => {
          c.save();
          c.translate(qx, qy);
          c.rotate(turn);
          c.scale(1.3, 1.3);
          fallen(c, tint);
          c.restore();
        });
      }
  }

  const boulder = (x, r, mossy) => {
    const y = rim(x) + r * 0.26,
      seed = Math.floor(rand() * 90);
    put(front, x, y, r * 1.5, (c) =>
      rock(c, { u: 1 }, x, y, r, tone(blend(mudAt(y), "#93a08a", 0.42), y), {
        growth: mossy ? tone("#4a7f55", y) : undefined,
        seed,
      }),
    );
  };
  const feathers = (x, highs) =>
    highs.forEach(([far, high], k) => {
      const q = onward(x, far),
        y = rim(q) + 3;
      live.push({ kind: "milfoil", x: q, y, tall: Math.min(high, y - 40), color: tone(k % 2 ? "#3a7558" : "#4a8a62", y, 0.06), k: live.length * 2 + 1 });
    });
  const grass = (x, spread, long, count) =>
    live.push(tuft(rim, rand, x, spread, long, count, [tone("#2f6a54", rim(x)), tone("#4a8a5e", rim(x))]));
  // broad leaves in a clump, the tallest in the middle
  const leaves = (x, count, long) => {
    const own = Array.from({ length: count }, (_, k) => {
      const q = x + (k - (count - 1) / 2) * 7 + (rand() - 0.5) * 3,
        out = (k - (count - 1) / 2) / count;
      return { x: q, y: rim(q) + 6, long: long * (1 - Math.abs(out) * 0.9) * (0.8 + rand() * 0.3), lean: out * long * 0.7, color: tone(["#2f6a54", "#3b7a59", "#275a4a"][k % 3], rim(q)) };
    });
    live.push({ kind: "leaves", x, y: rim(x), own });
  };
  // on the mud a little below its edge
  const shell = (what, x, down, size, color, turn) => {
    const y = rim(x) + down;
    put(face, x, y, 16, (c) => what(c, PLACED, x, y, size, tone(color, y), turn));
  };

  // The big things first, then the rest where they and the reeds leave room
  const logAt = 0.02 * W - G.hx + W * 0.5,
    tree = span() * 0.4 + 26,
    taken = [[from, willowAt() + 96], [logAt - 84, logAt + 84], [tree - 96, tree + 270]],
    bark = "#87704f";
  placed(logAt, rim(logAt) - 5, 60, steep(logAt) * 0.92, 1.35, (c) => log(c, tone(blend(mudAt(300), bark, 0.62), rim(logAt)), mudAt(rim(logAt)), rng(5)));
  // the tree lies across many tiles, so it is painted once by itself
  let picture;
  put(front, tree + 85, rim(tree + 40) - 50, 185, (c) => {
    picture ??= painting(370 * DPR, 150 * DPR, (p) => {
      p.scale(DPR, DPR);
      p.translate(100, 130);
      sunk(p, tone(blend(mudAt(LOW), bark, 0.66), LOW * 0.8));
    });
    c.drawImage(picture, tree - 100, rim(tree + 40) - 127, 370, 150);
  });
  let turn = 0;
  for (let x = from + 40; x < to; x = onward(x, 70 + rand() * 40)) {
    if (taken.some(([a, b]) => x > a && x < b) || inStand(x, 62)) continue;
    // little holds on where it is steep
    const kind = turn++ % (steep(x) > 0.95 ? 2 : 4);
    if (kind === 0) {
      boulder(x, 17 + rand() * 8, true);
      boulder(onward(x, 25), 8 + rand() * 4);
    } else if (kind === 1) feathers(x, [[0, 74 + rand() * 24], [15, 48 + rand() * 14]]);
    else if (kind === 2) {
      leaves(x, 6, 58);
      shell(whelk, x + 34, 15, 1.2, "#8f8258", 0.2);
    } else {
      grass(x, 22, 36);
      shell(scallop, x + 30, 15, 1.1, "#7d8a76", rand() - 0.5);
    }
  }
  // what grows round the willow, the log and the fallen tree
  grass(willowAt() + 74 * US, 14, 26, 9);
  grass(logAt - 58, 14, 28, 9);
  feathers(logAt + 66, [[0, 70], [13, 46]]);
  boulder(tree - 78, 15, true);
  grass(tree + 118, 22, 32, 12);
  leaves(tree + 246, 6, 64);
  shell(whelk, tree + 30, 18, 1.2, "#8f8258", -0.2);
  return { back, face, front, live };
}

/* ----- drawing ----- */
// Reeds on a bank further out. They are painted small, so that stretching them puts them out of
// focus, and faint, so that nobody looks for fish in them.
let beyond;
const far = () =>
  (beyond ??= painting(420, 230, (c) => {
    const rand = rng(12),
      bank = (x) => 146 - 16 * Math.sin(x * 0.015 + 0.6) - 5 * Math.sin(x * 0.047),
      tint = blend(WATER[1], WATER[0], 0.5);
    form(c, fade(c, 0, 118, 0, 228, [0, veil(tint, 0.55)], [1, veil(tint, 0)]), () => {
      c.moveTo(0, 230);
      for (let x = 0; x <= 420; x += 4) c.lineTo(x, bank(x));
      c.lineTo(420, 230);
    });
    for (const [at, count, spread] of [[26, 9, 26], [118, 6, 15], [206, 10, 30], [318, 7, 18], [396, 8, 24]])
      for (let k = 0; k < count; k++) {
        const x = at + (rand() + rand() - 1) * spread,
          lean = (rand() - 0.5) * 12;
        curve(c, fade(c, 0, 0, 0, 150, [0, veil(WATER[1], 0.12)], [0.55, veil(WATER[1], 0.4)], [0.95, veil(WATER[1], 0)]), 1.4 + rand() * 1.3, x, bank(x) + 3, x, 70, x + lean, -4);
      }
  }));
// The willow at the shore, cut back every few years so that its shoots start from one thick head.
// The trunk is at MID, and the water comes to SEA down the picture.
const WIDE = 260,
  TALL = 270,
  MID = 120,
  SEA = 150;
let willow, sized;
const pollard = () => {
  if (willow && sized === DPR) return willow;
  sized = DPR;
  return (willow = painting(WIDE * DPR, TALL * DPR, (c) => {
    c.scale(DPR, DPR);
    const rand = rng(9),
      bark = blend(SIL, "#7a664c", 0.42),
      wet = blend(bark, waterAt(30), 0.34),
      shoot = (color, x, y, out, up, hang) => {
        // up and over, then straight down, with narrow leaves on the part that hangs
        const at = (q, a, b, d, e) => (1 - q) ** 3 * a + 3 * q * (1 - q) ** 2 * b + 3 * q * q * (1 - q) * d + q ** 3 * e,
          px = (q) => at(q, x, x + out * 0.35, x + out, x + out * 1.04),
          py = (q) => at(q, y, y - up * 1.5, y - up * 1.4, y + hang);
        c.strokeStyle = color;
        c.lineWidth = 1.1;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(x, y);
        for (let q = 0.05; q <= 1.001; q += 0.05) c.lineTo(px(q), py(q));
        for (let q = 0.36, k = 0; q <= 1; q += 4.6 / (up + hang), k++) {
          const side = k % 2 ? 1 : -1;
          c.moveTo(px(q), py(q));
          c.lineTo(px(q) + side * 2.4, py(q) + 5.4);
        }
        c.stroke();
      };
    // the roots, down to the mud, and some that have not found it yet
    const mud = (x) => SEA + rim(willowAt() + x - MID) + 8;
    for (const [out, high, thick] of [[-66, 16, 7], [52, 26, 6], [92, 20, 6]])
      root(c, 1, MID + Math.sign(out) * 6, SEA - 2, MID + out * 0.8, SEA + high, MID + out, mud(MID + out), thick, blend(wet, waterAt(60), 0.42));
    for (const [out, high, thick] of [[-42, 8, 9], [-14, 30, 10], [16, 34, 11], [40, 8, 10], [72, 4, 9]])
      root(c, 1, MID + Math.sign(out) * 8, SEA - 6, MID + out * 0.92, SEA + high, MID + out, mud(MID + out), thick, wet);
    for (let k = 0; k < 18; k++) {
      const x = MID + 8 + rand() * 66,
        y = SEA + 4 + (x - MID) * 0.16 + rand() * 8,
        long = 14 + rand() * 22;
      curve(c, blend(wet, waterAt(60), 0.3), 0.9, x, y, x + (rand() - 0.5) * 12, y + long * 0.5, x + (rand() - 0.5) * 8, y + long);
    }
    // the shoots behind the head
    const dark = blend(SILD, SIL, 0.45),
      green = blend(SILD, "#5f8a58", 0.42);
    for (let k = 0; k < 30; k++) {
      const q = (k + rand() * 0.8) / 30 - 0.5;
      shoot(k % 3 ? dark : blend(dark, green, 0.4), MID + q * 24, SEA - 68, q * 142, 46 - Math.abs(q) * 34 + rand() * 12, rand() * 26 + Math.abs(q) * 58);
    }
    // the trunk
    form(
      c,
      fade(c, MID - 18, 0, MID + 20, 0, [0, blend(bark, DARK, 0.3)], [0.6, bark], [1, blend(bark, LIGHT, 0.12)]),
      () => {
        c.moveTo(MID - 13, SEA - 66);
        c.quadraticCurveTo(MID - 11, SEA - 28, MID - 20, SEA + 3);
        c.quadraticCurveTo(MID, SEA + 12, MID + 21, SEA + 3);
        c.quadraticCurveTo(MID + 10, SEA - 28, MID + 14, SEA - 66);
      },
      () => {
        for (let k = 0; k < 9; k++) {
          const x = MID - 14 + k * 3.6;
          curve(c, veil(k % 3 ? DARK : LIGHT, k % 3 ? 0.26 : 0.08), 1.1, x, SEA - 64, x + (k % 2 ? 2 : -2), SEA - 30, x + (k - 4) * 1.1, SEA + 6);
        }
        oval(c, MID + 3, SEA - 34, 3.4, 6.4, blend(bark, DARK, 0.7), 0.1);
      },
    );
    form(c, fade(c, 0, SEA - 82, 0, SEA - 54, [0, blend(bark, LIGHT, 0.1)], [1, blend(bark, DARK, 0.28)]), () =>
      blob(c, [[-20, -66], [-19, -76], [-9, -78], [-2, -84], [8, -79], [18, -79], [21, -68], [12, -58], [0, -61], [-12, -57]].map(([x, y]) => [MID + x, SEA + y])),
    );
    // and those in front of it, a few of them down as far as the water
    for (let k = 0; k < 16; k++) {
      const q = (k + rand() * 0.8) / 16 - 0.5;
      if (Math.abs(q) > 0.12) shoot(k % 3 ? green : blend(green, dark, 0.5), MID + q * 28, SEA - 74, q * 120, 36 - Math.abs(q) * 24 + rand() * 10, 10 + rand() * 30 + Math.abs(q) * 60);
    }
  }));
};
function marshFar(c, sy, t, off) {
  if (sy > -420) {
    const wide = Math.max(600, W * 1.6);
    c.drawImage(far(), -W * 0.25 - off * 0.14, sy + 1, wide, 400);
  }
  const x = willowAt() + G.hx - off;
  if (x > -WIDE && sy > SEA - TALL) c.drawImage(pollard(), x - MID, sy - SEA, WIDE, TALL);
}
const marsh = seabed({
  rim,
  rimBack,
  rockAt: mudAt,
  backAt: (y) => blend(mudAt(y), waterAt(y), 0.58),
  plan,
  depth: LOW * 1.3,
  into: 440,
  tall: 150,
  edges: [0.12, 0.05],
  clear: () => (willow = null),
});
function marshBed(c, sy, t, off) {
  if (calm) t = 0;
  const { live, x0, y0 } = marsh.draw(c, sy, off);
  for (const o of live) {
    if (o.kind === "grass") {
      sway(c, o, t, x0, y0);
      continue;
    }
    const x = o.x + x0,
      y = o.y + y0;
    if (x < -60 || x > W + 60 || y < -20 || y > H + 130) continue;
    if (o.kind === "milfoil") milfoil(c, 1.35, t, x, y, o.tall / 1.35, o.color, o.k);
    else
      o.own.forEach((q, k) =>
        leaf(c, q.color, q.x + x0, q.y + y0, q.long, 6.4, q.lean + Math.sin(t * 0.7 + k * 0.7 + o.x) * q.long * 0.07),
      );
  }
}
// Keep what is drawn next above the mud between two places on the screen, so that the reeds go into
// it and are not cut off square
function aboveMud(c, sy, left, right) {
  const back = G.hx - offset();
  c.beginPath();
  c.moveTo(left, -40);
  for (let x = left; x <= right; x += 4) c.lineTo(x, sy + rim(x - back) + 1);
  c.lineTo(right, -40);
  c.clip();
}

export { aboveMud, marshBed, marshFar };

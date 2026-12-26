import { WATERS } from "./data.js";
import { calm, clamp, rng } from "./util.js";
import { DPR, H, SURF, W, span } from "./scene.js";
import { G } from "./state.js";
import { bedAt, reachOf, seabed, slopeOf, waterAt as waterOf } from "./seabed.js";
import { blend, curve, fade, form, line, oval, painting, rock, shape, veil } from "./tank-brush.js";
import { fence, pine } from "./tank-scenes.js";

/* ---------- Glass Lake, under the water ---------- */
// A valley that was flooded. The pines are still standing on the hillside, with a fence for sheep
// half way down, and at the bottom is the church of the village that was there. The water is so
// clear that the far side of the valley can be seen.
const LIGHT = "#e2f0ff",
  DARK = "#040a1e",
  WATER = WATERS[2].water,
  LOW = 1260,
  waterAt = waterOf(2);
const tone = (color, y, far = 0) => blend(color, waterAt(y), clamp(0.1 + (y / LOW) * 0.3 + far, 0, 0.9));
const rockAt = (y) => {
  const k = clamp(y / LOW, 0, 1);
  return k < 0.4 ? blend("#4a6890", "#2f4d7a", k / 0.4) : blend("#2f4d7a", "#1a315c", (k - 0.4) / 0.6);
};
const rim = (x) => bedAt(x) + 8 + Math.sin(x * 0.024) * 5 + Math.sin(x * 0.061) * 2,
  rimBack = (x) => rim(x - 34) - 20 + Math.sin(x * 0.037) * 7,
  { steep, onward } = slopeOf(rim);

/* ----- the village ----- */
// The church, with its foot at 0, 0. Part of the roof has gone, and the clock has stopped.
const church = (c, wall) => {
  const lit = blend(wall, LIGHT, 0.12),
    dim = blend(wall, DARK, 0.24),
    dark = blend(wall, DARK, 0.52),
    roof = blend(wall, DARK, 0.36),
    arch = (x, y, wide, tall) => {
      c.fillStyle = dark;
      c.beginPath();
      c.moveTo(x - wide / 2, y);
      c.lineTo(x - wide / 2, y - tall + wide / 2);
      c.quadraticCurveTo(x - wide / 2, y - tall, x, y - tall - wide * 0.2);
      c.quadraticCurveTo(x + wide / 2, y - tall, x + wide / 2, y - tall + wide / 2);
      c.lineTo(x + wide / 2, y);
      c.fill();
      curve(c, veil(LIGHT, 0.12), 1, x - wide / 2 - 1.5, y - tall + wide / 2, x - wide / 2 - 1, y - tall - 1, x, y - tall - wide * 0.2 - 2);
    };
  // the nave
  form(c, fade(c, 0, -46, 0, 0, [0, wall], [1, dim]), [[8, 8], [8, -44], [94, -44], [94, 8]]);
  shape(c, roof, [4, -42], [12, -76], [44, -76], [49, -66], [56, -69], [62, -52], [70, -57], [75, -76], [88, -76], [99, -42]);
  // rafters where the slates have slid off
  for (const x of [52, 59, 66]) line(c, dim, 1.8, [x, -76], [x + 5, -43]);
  line(c, dim, 2, [12, -76], [88, -76]);
  for (let k = 0; k < 4; k++) line(c, veil(DARK, 0.16), 1, [8, -48 - k * 7], [44 + k * 0.6, -48 - k * 7]);
  for (const x of [27, 51, 75]) arch(x, -10, 9, 25);
  // the tower
  form(
    c,
    fade(c, -19, 0, 19, 0, [0, lit], [0.35, wall], [1, dim]),
    [[-18, 8], [-16.5, -106], [16.5, -106], [18, 8]],
    () => {
      const rand = rng(5);
      for (let k = 0; k < 26; k++) {
        const x = -16 + rand() * 30,
          y = -102 + rand() * 104;
        line(c, veil(k % 3 ? DARK : LIGHT, 0.1), 1.2, [x, y], [x + 4 + rand() * 4, y]);
      }
    },
  );
  line(c, lit, 2.4, [-18.5, -106], [18.5, -106]);
  line(c, veil(DARK, 0.2), 1.6, [-17, -62], [17.4, -62]);
  shape(c, roof, [-20, -106], [1, -160], [20, -106]);
  shape(c, blend(roof, LIGHT, 0.1), [-20, -106], [1, -160], [-6, -106]);
  line(c, roof, 1.6, [1, -158], [2.4, -173]);
  line(c, roof, 1.6, [-2, -168], [6, -167.4]);
  arch(0, -74, 11, 22);
  oval(c, 0, -52, 7, 7, lit);
  oval(c, 0, -52, 5.6, 5.6, dim);
  line(c, lit, 1.1, [0, -52], [0.6, -56.4]);
  line(c, lit, 1.1, [0, -52], [3, -50.8]);
  arch(0, 8, 13, 31);
  // weed along the foot of the walls and hanging from the roof
  const weed = blend("#4f8f96", wall, 0.35);
  for (const [x, y, long] of [[12, -42, 13], [17, -42, 8], [40, -42, 11], [80, -42, 15], [86, -42, 9], [-16, -104, 14], [13, -104, 9]])
    curve(c, veil(weed, 0.7), 1.6, x, y, x + 2.4, y + long * 0.6, x - 0.6, y + long);
};
// A cottage without its roof
const ruin = (c, wall) => {
  const dim = blend(wall, DARK, 0.22);
  form(c, fade(c, 0, -40, 0, 0, [0, wall], [1, dim]), [[-28, 8], [-28, -22], [-20, -34], [-13, -27], [-3, -24], [8, -26], [12, -20], [28, -23], [28, 8]]);
  c.fillStyle = dim;
  c.fillRect(16, -46, 9, 26);
  c.fillStyle = blend(wall, DARK, 0.5);
  c.fillRect(-19, -17, 8, 9);
  c.fillRect(0, -16, 9, 24);
  line(c, veil(LIGHT, 0.14), 1.2, [-28, -22], [-20, -34], [-13, -27], [-3, -24], [8, -26]);
};

/* ----- laying it out ----- */
function plan() {
  const rand = rng(2017),
    [from, to] = reachOf(),
    back = [],
    face = [],
    front = [],
    live = [],
    put = (list, x, y, r, draw) => list.push({ x, y, r, draw });
  const slope = WATERS[2].slope,
    foot = (slope[slope.length - 1][0] - 0.5) * span(),
    wide = to - 80 - foot;

  // A pine has hundreds of twigs and stands across many tiles, so each is painted once by itself
  const tree = (list, x, tall, far) => {
    const y = (list === back ? rimBack(x) : rim(x)) + 9,
      size = Math.min(tall, y - 70),
      seed = Math.floor(rand() * 999),
      half = size * 0.3,
      color = blend(blend(WATERS[2].silD, WATERS[2].sil, 0.25), waterAt(y - size * 0.4), far);
    if (size < 60) return;
    let picture;
    put(list, x, y - size / 2, size * 0.62, (c) => {
      picture ??= painting(half * 2 * DPR, (size + 10) * DPR, (p) => {
        p.scale(DPR, DPR);
        pine(p, 1, half, size + 6, size, color, rng(seed), 0.5 - far * 0.4);
      });
      c.drawImage(picture, x - half, y - size - 6, half * 2, size + 10);
    });
  };
  const boulder = (x, r, mossy) => {
    const y = rim(x) + r * 0.22,
      seed = Math.floor(rand() * 90);
    put(front, x, y, r * 1.5, (c) =>
      rock(c, { u: 1 }, x, y, r, tone(blend(rockAt(y), "#c3d6e8", 0.66), y), {
        growth: mossy ? tone("#4b8794", y) : undefined,
        seed,
      }),
    );
  };
  // grass, thin and slow
  const grass = (x, spread, long, count = 15) => {
    const blades = Array.from({ length: count }, (_, k) => {
      const q = x + (rand() + rand() - 1) * spread;
      return { x: q, y: rim(q) + 4, tall: long * (0.45 + rand() * 0.6), lean: (rand() - 0.5) * 0.5, shade: k % 2 };
    });
    const y = rim(x);
    live.push({ x, y, blades, colors: [tone("#3f7690", y), tone("#5a9fae", y)] });
  };

  // pale stones in drifts on the hillside, fewer further in
  for (let x = from; x < to; x = onward(x, 34 + rand() * 70)) {
    const a = steep(x),
      into = 12 + rand() ** 1.5 * 170,
      px = x - Math.sin(a) * into,
      py = rim(x) + Math.cos(a) * into,
      dim = 1 - into / 230;
    for (let k = 0; k < 2 + rand() * 4; k++) {
      const r = 2.5 + rand() * 5.5,
        qx = px + (rand() - 0.5) * 52,
        qy = py + (rand() - 0.5) * 18;
      put(face, qx, qy, r * 2, (c) => {
        oval(c, qx + r * 0.15, qy + r * 0.4, r * 1.1, r * 0.6, veil(DARK, 0.16 * dim));
        oval(c, qx, qy, r, r * 0.64, blend(rockAt(qy), "#c9dcea", 0.2 * dim));
        oval(c, qx - r * 0.25, qy - r * 0.22, r * 0.5, r * 0.22, veil(LIGHT, 0.12 * dim));
      });
    }
  }
  /* the hillside: pines in twos and threes, then boulders, then grass, with open ground between */
  const fenceAt = 0.42 * span() - span() / 2, // the shelf half way down
    shelf = (x) => Math.abs(x - fenceAt) < 125;
  let turn = 0;
  for (let x = from + 24; x < foot - 30; x = onward(x, 74 + rand() * 46)) {
    if (shelf(x)) continue;
    // grass does not hold on where it is steep
    const kind = turn++ % (steep(x) > 0.95 ? 2 : 4);
    if (kind === 0) {
      tree(front, x, 170 + rand() * 90, 0.3);
      tree(back, x + 40, 130 + rand() * 60, 0.6);
    } else if (kind === 1) {
      boulder(x, 19 + rand() * 8, true);
      boulder(onward(x, 27), 9 + rand() * 4);
    } else if (kind === 2) grass(x, 24, 40);
    else {
      tree(back, x, 150 + rand() * 60, 0.55);
      if (steep(x + 26) < 0.95) grass(x + 26, 16, 26, 9);
    }
  }
  // the fence
  {
    const y = rim(fenceAt),
      wood = tone("#8fa3bb", y, 0.18);
    put(front, fenceAt - 60, y, 170, (c) => fence(c, 1.25, (k) => fenceAt - 150 + k * 18, (x) => rim(x) + 1, wood, rng(88)));
    grass(fenceAt - 6, 22, 30, 13);
    tree(back, fenceAt + 20, 210, 0.56);
  }

  /* the village */
  const wall = (far) => blend("#7f95b4", waterAt(LOW), far),
    stand = (list, share, size, far, r, draw) => {
      const x = foot + wide * share,
        y = (list === back ? rimBack(x) : rim(x)) + 4;
      put(list, x + 30 * size, y - r * 0.5, r, (c) => {
        c.save();
        c.translate(x, y);
        c.scale(size, size);
        draw(c, wall(far));
        c.restore();
      });
    };
  stand(back, 0.1, 0.9, 0.7, 60, ruin);
  stand(front, 0.4, 1.12, 0.56, 190, church);
  tree(back, foot + wide * 0.3, 190, 0.6);
  tree(back, foot + wide * 0.93, 240, 0.58);
  tree(front, foot + wide * 1.04, 170, 0.36);
  boulder(foot + wide * 0.17, 16, true);
  boulder(foot + wide * 0.9, 22, true);
  boulder(foot + wide * 0.82, 10);
  grass(foot + wide * 0.26, 20, 34);
  grass(foot + wide * 0.76, 18, 28, 11);
  return { back, face, front, live };
}

/* ----- drawing ----- */
// The far side of the valley, with its trees and the rest of the village. It is painted small, so
// that stretching it puts it out of focus.
let valley;
const far = () =>
  (valley ??= painting(420, 260, (c) => {
    const rand = rng(23),
      ridge = (x) => 96 - 58 * Math.sin((x / 420) * 2.2 + 3.7) - 6 * Math.sin(x * 0.06) - 2 * Math.sin(x * 0.17),
      tint = blend(WATER[1], WATER[0], 0.3),
      trees = blend(WATER[1], WATER[0], 0.12);
    form(c, fade(c, 0, 20, 0, 250, [0, veil(tint, 0.62)], [0.6, veil(tint, 0.4)], [1, veil(tint, 0)]), () => {
      c.moveTo(0, 260);
      for (let x = 0; x <= 420; x += 4) c.lineTo(x, ridge(x));
      c.lineTo(420, 260);
    });
    for (let k = 0; k < 28; k++) {
      const x = rand() * 420,
        y = ridge(x) + 3 + rand() * 40,
        tall = 14 + rand() * 20;
      shape(c, veil(trees, 0.5), [x - tall * 0.15, y], [x, y - tall], [x + tall * 0.15, y]);
    }
  }));
function lakeFar(c, off) {
  const wide = W * 1.7,
    tall = Math.max(560, wide * 0.62),
    y = SURF + 560 - G.cam * 0.82;
  if (y < H) c.drawImage(far(), -W * 0.3 - off * 0.14, y, wide, tall);
}
const lake = seabed({
  rim,
  rimBack,
  rockAt,
  backAt: (y) => blend(rockAt(y), waterAt(y), 0.55),
  plan,
  depth: LOW,
  into: 700,
  tall: 300,
  edges: [0.14, 0.06],
});
function lakeBed(c, sy, t, off) {
  if (calm) t = 0;
  const { live, x0, y0 } = lake.draw(c, sy, off);
  c.lineCap = "round";
  for (const o of live) {
    if (o.x + x0 < -60 || o.x + x0 > W + 60 || o.y + y0 < -60 || o.y + y0 > H + 80) continue;
    o.colors.forEach((color, shade) => {
      c.strokeStyle = color;
      c.lineWidth = 2.1 - shade * 0.4;
      c.beginPath();
      for (const b of o.blades) {
        if (b.shade !== shade) continue;
        const x = b.x + x0,
          y = b.y + y0,
          lean = (b.lean + Math.sin(t * 0.7 + b.x / 40) * 0.13) * b.tall;
        c.moveTo(x, y);
        c.quadraticCurveTo(x + lean * 0.15, y - b.tall * 0.6, x + lean, y - b.tall);
      }
      c.stroke();
    });
  }
}

export { lakeBed, lakeFar };

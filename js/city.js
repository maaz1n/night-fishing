import { WATERS } from "./data.js";
import { calm, clamp, rng } from "./util.js";
import { DPR, H, SURF, US, W, span } from "./scene.js";
import { G } from "./state.js";
import { bedAt, reachOf, seabed, slopeOf, sway, tuft, waterAt as waterOf } from "./seabed.js";
import { blend, curve, fade, form, frond, glow, line, masonry, oval, painting, ring, rock, shape, veil } from "./tank-brush.js";
import { column, jar, spire, starfish, viaduct, whelk } from "./tank-scenes.js";

/* ---------- Sunken City, under the water ---------- */
// Harbour Steps, as it was when the sea came up. The steps go down from the shore to a landing, then
// comes the harbour wall, and at the bottom is the street where people waited for the ferry. The
// houses stand where voyage-art.js puts them, because their windows light up; what they look like
// is here.
const LIGHT = "#e2f0ff",
  DARK = "#040a1e",
  { water: WATER, sil: SIL, silD: SILD } = WATERS[6],
  LOW = 1860,
  // the tank's shells, placed in pixels rather than by a share of the width
  PLACED = { w: 1, h: 0, u: 1 },
  WEED = "#357a72",
  STEP = 24,
  waterAt = waterOf(6);
const tone = (color, y, far = 0) => blend(color, waterAt(y), clamp(0.08 + (y / LOW) * 0.34 + far, 0, 0.9));
const stoneAt = (y) => {
  const k = clamp(y / LOW, 0, 1);
  return k < 0.4 ? blend("#4a5d74", "#31475f", k / 0.4) : blend("#31475f", "#1f334c", (k - 0.4) / 0.6);
};
// Places by the share of the way along the slope, as in data.js
const along = (share) => (share - 0.5) * span(),
  even = (x) => bedAt(x) + 8,
  { steep, onward } = slopeOf(even);
// The steps end at the landing. Each has a flat top, but one here and there has worn away.
const worn = (k) => ((k % 9) + 9) % 9 === 4;
const rim = (x) => {
  const end = along(0.29);
  if (x >= end) return even(x);
  const k = Math.floor((x - end) / STEP),
    level = (k) => (worn(k) ? even(end + (k + 1) * STEP) : even(end + (k + 0.5) * STEP)),
    into = x - end - k * STEP;
  if (worn(k)) return even(x);
  return into < 4 ? level(k - 1) + ((level(k) - level(k - 1)) * into) / 4 : level(k);
};
// the wall beside the steps
const rimBack = (x) => even(x - 34) - 26;

/* ----- the houses ----- */
// Half of one floor of a house, with the middle of the house at its left edge or, on side 1, its
// right. `wide` is how far it goes from there. A floor is always 180 high, with its window half way.
const FLOOR = 180,
  OVER = 12; // how far the ledge can stick out
const kept = new Map();
let sized;
const once = (key, draw) => {
  if (sized !== DPR) {
    sized = DPR;
    kept.clear();
  }
  if (!kept.has(key)) kept.set(key, draw());
  return kept.get(key);
};
const wallAt = (i) => blend("#24506a", "#17354f", i / 9);
const storey = (i, side, wide) =>
  once(i + "," + side + "," + wide, () =>
    painting((wide + OVER + 4) * DPR, (FLOOR + 1) * DPR, (c) => {
      c.scale(DPR, DPR);
      if (side) {
        c.translate(wide + OVER, 0);
        c.scale(-1, 1);
      } else c.translate(4, 0);
      const rand = rng(i * 7 + side * 3 + 1),
        wall = wallAt(i),
        lit = side ? 0.08 : 0,
        ledge = blend(wall, LIGHT, 0.17),
        middle = wide * 0.52,
        half = 13 * US,
        kind = (i * 3 + side * 2) % 4;
      form(
        c,
        // the light comes from the left, so the two halves are not alike
        fade(c, 0, 0, wide, 0, [0, blend(wall, LIGHT, 0.03)], [1, side ? blend(wall, LIGHT, lit) : blend(wall, DARK, 0.26)]),
        () => c.rect(-4, 0, wide + 4, FLOOR + 1),
        () => {
          masonry(c, { u: 1 }, -4, 0, wide + 6, FLOOR + 2, 15, 0.42, i * 2 + side + 1);
          // stains under the ledge
          for (let k = 0; k < 5; k++) {
            c.fillStyle = fade(c, 0, 10, 0, 40 + rand() * 60, [0, veil(DARK, 0.16)], [1, veil(DARK, 0)]);
            c.fillRect(rand() * wide, 8, 3 + rand() * 8, 100);
          }
          c.fillStyle = fade(c, 0, FLOOR - 50, 0, FLOOR, [0, veil(DARK, 0)], [1, veil(DARK, 0.2)]);
          c.fillRect(-4, FLOOR - 50, wide + 6, 52);
          // corner stones
          for (let y = 12, k = 0; y < FLOOR; y += 21, k++) {
            c.fillStyle = veil(LIGHT, 0.055);
            c.fillRect(wide - (k % 2 ? 9 : 15), y, 16, 18);
          }
        },
      );
      // the window: a stone arch round it, then the dark behind the glass
      const arch = (out, low) => {
        const x = half + out,
          top = FLOOR / 2 - 20 - out;
        c.moveTo(middle - x, FLOOR / 2 + 20 + low);
        c.lineTo(middle - x, FLOOR / 2 - 10);
        c.quadraticCurveTo(middle - x, top, middle, top);
        c.quadraticCurveTo(middle + x, top, middle + x, FLOOR / 2 - 10);
        c.lineTo(middle + x, FLOOR / 2 + 20 + low);
        c.closePath();
      };
      form(c, blend(wall, LIGHT, 0.13), () => arch(6, 2));
      form(c, fade(c, 0, 66, 0, 112, [0, "#081a2c"], [1, blend("#0c2236", wall, 0.3)]), () => arch(0, 0), () => {
        // what is left of a curtain, or a board across
        if (kind === 1) shape(c, veil(blend(wall, "#a87a70", 0.4), 0.55), [middle - half, 66], [middle - half + 9, 66], [middle - half + 5, 88], [middle - half + 8, 112], [middle - half, 112]);
        if (kind === 3) shape(c, blend(wall, "#8a7a68", 0.3), [middle - half - 2, 84], [middle + half + 2, 94], [middle + half + 2, 101], [middle - half - 2, 91]);
      });
      line(c, blend(wall, LIGHT, 0.2), 1.6, [middle, 71], [middle, 110]);
      line(c, blend(wall, LIGHT, 0.2), 1.6, [middle - half, 90], [middle + half, 90]);
      form(c, fade(c, 0, 110, 0, 117, [0, blend(ledge, LIGHT, 0.08)], [1, blend(wall, DARK, 0.2)]), () => c.rect(middle - half - 9, 111, half * 2 + 18, 5.5));
      // one shutter has come loose
      if (kind === 2) {
        c.save();
        c.translate(middle + half + 5, 74);
        c.rotate(0.13);
        form(c, blend(wall, "#7f9a90", 0.24), () => c.rect(0, 0, 11, 37), () => {
          for (let y = 4; y < 36; y += 4.4) line(c, veil(DARK, 0.24), 1.2, [1.5, y], [9.5, y]);
        });
        c.restore();
      }
      // weed where there was a window box
      if (kind === 0)
        for (let k = 0; k < 7; k++) {
          const x = middle - half + 2 + k * 4 + rand() * 2,
            long = 8 + rand() * 13;
          curve(c, veil(blend(WEED, wall, 0.25), 0.8), 1.7, x, 116, x + 2.4, 116 + long * 0.5, x - 1, 116 + long);
        }
      // the ledge, with weed hanging from it
      form(c, fade(c, 0, 0, 0, 8, [0, blend(ledge, LIGHT, 0.1)], [1, blend(ledge, DARK, 0.24)]), () => c.rect(-4, 0, wide + 11, 7));
      c.fillStyle = veil(DARK, 0.24);
      c.fillRect(-4, 7, wide + 4, 3);
      for (let k = 0; k < 2; k++) {
        const at = rand() * (wide - 20) + 14;
        for (let j = 0; j < 3; j++) {
          const x = at + j * 3.4,
            long = 9 + rand() * 24;
          curve(c, veil(blend(WEED, wall, 0.3), 0.75), 1.3 + rand() * 0.6, x, 7, x + 2.4, 7 + long * 0.5, x - 1.4, 7 + long);
        }
      }
    }),
  );
// The roof of a house that goes this far to the left and right of its middle. Its foot is at EAVES
// down the picture.
const EAVES = 42;
const roof = (left, right) =>
  once("roof," + left + "," + right, () =>
    painting((left + right + OVER * 2) * DPR, (EAVES + 4) * DPR, (c) => {
      c.scale(DPR, DPR);
      c.translate(left + OVER, 0);
      const rand = rng(77),
        slate = blend(wallAt(0), "#3f5470", 0.5),
        wall = blend(wallAt(0), LIGHT, 0.06);
      for (const [x, y, wide] of [[-left * 0.5, 5, 15], [right * 0.42, 2, 18]]) {
        form(c, fade(c, x, 0, x + wide, 0, [0, blend(wall, LIGHT, 0.08)], [1, blend(wall, DARK, 0.3)]), () => c.rect(x, y + 3, wide, 34), () => masonry(c, { u: 1 }, x, y + 3, wide, 34, 6, 0.6, 5));
        c.fillStyle = blend(wall, LIGHT, 0.14);
        c.fillRect(x - 2, y, wide + 4, 4);
      }
      form(
        c,
        fade(c, 0, 14, 0, EAVES, [0, blend(slate, LIGHT, 0.12)], [1, blend(slate, DARK, 0.16)]),
        [[-left - 9, EAVES + 2], [-left + 13, 15], [right - 13, 15], [right + 9, EAVES + 2]],
        () => {
          for (let y = EAVES + 2, row = 0; y > 12; y -= 6.4, row++)
            for (let x = -left - 12 + (row % 2) * 4.5; x < right + 12; x += 9) {
              const pick = rand();
              if (pick > 0.8) {
                c.fillStyle = veil(pick > 0.9 ? LIGHT : DARK, 0.07);
                c.fillRect(x, y - 6.4, 9, 6.4);
              }
              curve(c, veil(DARK, 0.26), 1, x, y - 2, x + 4.5, y + 1.6, x + 9, y - 2);
            }
          // where the slates have slid off, the rafters show
          const x = -left * 0.2;
          shape(c, "#0b2034", [x, 19], [x + 19, 21], [x + 27, 32], [x + 12, 35], [x - 7, 31]);
          for (let k = 0; k < 4; k++) line(c, blend(slate, DARK, 0.3), 1.8, [x - 2 + k * 7.4, 17], [x - 4 + k * 8, 38]);
        },
      );
      line(c, blend(slate, LIGHT, 0.2), 2.4, [-left + 12, 15], [right - 12, 15]);
    }),
  );

/* ----- what is left in the street ----- */
// A street lamp with its foot at 0, 0
const lamp = (c, iron, lit) => {
  const pale = blend(iron, LIGHT, 0.2);
  form(c, fade(c, -8, 0, 8, 0, [0, pale], [1, blend(iron, DARK, 0.3)]), [[-8, 6], [-7, -5], [-4, -9], [-2.6, -20], [2.6, -20], [4, -9], [7, -5], [8, 6]]);
  line(c, iron, 4, [0, -14], [0, -88]);
  line(c, veil(LIGHT, 0.2), 1, [-1, -16], [-1, -86]);
  for (const y of [-24, -80]) line(c, pale, 3, [-3.4, y], [3.4, y]);
  line(c, iron, 2.2, [-9, -74], [9, -74]);
  // the glass, with a pane out
  shape(c, lit ? "#ffdf9a" : blend(iron, "#7fa6b4", 0.3), [-5, -90], [-8, -107], [8, -107], [5, -90]);
  if (!lit) shape(c, blend(iron, DARK, 0.5), [0.6, -91], [0.6, -106], [6.6, -106], [4.4, -91]);
  for (const [a, b] of [[-5, -8], [0, 0], [5, 8]]) line(c, iron, 1.5, [a, -90], [b, -107]);
  line(c, iron, 2.6, [-6, -89.4], [6, -89.4]);
  shape(c, iron, [-11, -106], [-5, -114], [5, -114], [11, -106]);
  line(c, iron, 2.4, [0, -114], [0, -119]);
};
// A bench to wait on, with its foot at 0, 0
const bench = (c, wood, iron) => {
  for (const x of [-24, 24]) {
    line(c, iron, 2.6, [x - 4, 3], [x - 1, -14], [x + 5, 3]);
    line(c, iron, 2.4, [x - 1, -14], [x + 2, -35]);
    curve(c, iron, 2, x + 1, -22, x - 8, -26, x - 8, -15);
  }
  for (const y of [-34, -28, -22]) {
    line(c, wood, 3.6, [-29, y], [29, y]);
    line(c, veil(LIGHT, 0.13), 1, [-29, y - 1.2], [29, y - 1.2]);
  }
  line(c, blend(wood, LIGHT, 0.1), 4.6, [-31, -14], [31, -14]);
  line(c, veil(DARK, 0.3), 1.4, [-30, -11.4], [30, -11.4]);
};

/* ----- laying it out ----- */
// beside the house that stands under the boat at its closest to the shore
const lampAt = () => along(0) - W * 0.2 - 48 * US;
function plan() {
  const rand = rng(1109),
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
      }),
    // a joint between two rows of stone, going in from the edge and out of sight
    joint = (x, y, long, strength = 0.26) =>
      put(face, x - long / 2, y, long, (c) => {
        line(c, fade(c, x, 0, x - long, 0, [0, veil(DARK, strength)], [1, veil(DARK, 0)]), 1.4, [x, y], [x - long, y]);
        line(c, fade(c, x, 0, x - long, 0, [0, veil(LIGHT, strength * 0.24)], [1, veil(LIGHT, 0)]), 1, [x, y + 1.3], [x - long, y + 1.3]);
      }),
    upright = (x, y, tall, strength = 0.2) => put(face, x, y + tall / 2, tall, (c) => line(c, veil(DARK, strength), 1.3, [x, y + 1], [x, y + tall - 1])),
    steps = along(0.29),
    wall = along(0.4),
    street = along(0.665);

  // the steps, each a row of stone that goes on under the one above it
  for (let k = Math.floor((from - steps) / STEP); k < 0; k++) {
    const x = steps + k * STEP,
      y = rim(x + STEP / 2),
      above = rim(x - STEP / 2);
    if (worn(k)) {
      // rubble
      for (let j = 0; j < 3; j++) {
        const q = x + 3 + j * 8,
          r = 4 + rand() * 4,
          seed = Math.floor(rand() * 90);
        put(front, q, rim(q), r * 2, (c) => rock(c, { u: 1 }, q, rim(q) + 1, r, blend(stoneAt(rim(q)), LIGHT, 0.1), { seed, flat: 0.8 }));
      }
      continue;
    }
    joint(x + STEP - 2, y + 6, STEP * 0.9, 0.2);
    joint(x + 2, y, STEP * (1.6 + rand() * 1.4));
    if (y - above > 7) upright(x - STEP * (0.35 + rand() * 0.5), above + 6, y - above - 6);
  }
  // paving, on the landing and in the street
  const paving = (a, b) => {
    for (const [row, down, tall] of [[0, 0, 15], [1, 15, 18], [2, 33, 21]])
      for (let x = a - rand() * 30; x < b; ) {
        const long = 34 + rand() * 26,
          shade = rand(),
          q = x,
          y = even(x + long / 2) + down,
          tilt = steep(x + long / 2);
        // only one row where the ground is not level, or they would not meet
        if (tilt > 0.3 || (row && tilt > 0.1)) {
          x += long;
          continue;
        }
        placed(face, q + long / 2, y, long, tilt, 1, (c) => {
          c.fillStyle = veil(shade > 0.5 ? LIGHT : DARK, Math.abs(shade - 0.5) * (0.2 - row * 0.05));
          c.fillRect(-long / 2, 0, long, tall);
          line(c, veil(DARK, 0.28 - row * 0.08), 1.4, [long / 2, 1], [long / 2, tall]);
          line(c, veil(DARK, 0.26 - row * 0.07), 1.4, [-long / 2, tall], [long / 2, tall]);
          line(c, veil(LIGHT, 0.07 - row * 0.02), 1, [-long / 2 + 1, tall + 1.4], [long / 2 - 1, tall + 1.4]);
        });
        x += long;
      }
  };
  paving(steps, wall + 10);
  paving(street, to);
  // the harbour wall, in big stones
  for (let x = wall + 4, k = 0; x < street - 4; x = onward(x, 27), k++) {
    const y = even(x),
      next = even(onward(x, 27)),
      long = 58 + rand() * 60;
    joint(x, y, long, 0.3);
    if (next - y > 12) {
      upright(x - 16 - (k % 2) * 17 + 6, y, next - y);
      if (rand() < 0.7) upright(x - 54 - (k % 2) * 12, y, next - y, 0.12);
    }
    // a ring to tie up to
    if (k % 11 === 5)
      put(face, x - 9, y + 12, 16, (c) => {
        oval(c, x - 9, y + 8, 3.4, 3.4, tone("#6f8794", y));
        ring(c, x - 9, y + 15, 6, 7, tone("#6f8794", y), 2);
      });
  }
  // the low wall beside the steps and round the landing
  for (let x = from; x < wall - 10; x += 12)
    put(front, x + 6, rimBack(x + 6), 26, (c) => {
      const q = Math.min(x + 12.5, wall - 9);
      line(c, blend(blend(stoneAt(rimBack(x)), waterAt(rimBack(x)), 0.4), LIGHT, 0.1), 5, [x, rimBack(x) + 2], [q, rimBack(q) + 2]);
      line(c, veil(DARK, 0.2), 1.3, [x, rimBack(x) + 5.4], [q, rimBack(q) + 5.4]);
    });

  const grass = (x, spread, long, count) =>
    live.push(tuft(rim, rand, x, spread, long, count, [tone("#2a6470", rim(x)), tone("#3f8a86", rim(x))]));
  const kelp = (x, highs) =>
    highs.forEach(([far, high], k) => {
      const y = rim(x + far) + 6;
      live.push({ kind: "kelp", x: x + far, y, tall: Math.min(high, y - 60), color: tone(k % 2 ? "#2f6f78" : "#347678", y), k: live.length + 2 });
    });
  const boulder = (x, r) => {
    const y = rim(x) + r * 0.24,
      seed = Math.floor(rand() * 90);
    put(front, x, y, r * 1.5, (c) => rock(c, { u: 1 }, x, y, r, tone(blend(stoneAt(y), "#a4c0c6", 0.26), y), { seed, flat: 0.8, growth: r > 9 ? tone("#3f8a78", y) : undefined }));
  };
  // weed that hangs down the harbour wall
  const hanging = (x) => {
    const y = even(x);
    for (let k = 0; k < 6; k++) {
      const q = x + k * 1.4,
        a = even(q) + 2,
        long = 16 + rand() * 30;
      put(face, q - 6, a + long / 2, long, (c) => curve(c, veil(tone(WEED, y), 0.7), 1.8, q - 4 - k * 2, a, q - 1 - k * 2, a + long * 0.5, q - 6 - k * 2, a + long));
    }
  };
  const iron = (y) => tone("#33475c", y),
    clay = (y) => tone(blend(stoneAt(y), "#b8805c", 0.5), y);

  /* down the steps */
  const top = lampAt();
  placed(front, top, rim(top) - 5, 124, 0, 1, (c) => lamp(c, iron(rim(top)), true));
  for (let x = top + 90 * US, k = 0; x < steps - 30; x += 118 * US + rand() * 30, k++) {
    grass(x, 12, 26, 8);
    if (k % 2) kelp(x + 40, [[0, 96 + rand() * 30]]);
  }
  /* the landing */
  const landing = (steps + wall) / 2;
  placed(front, landing - 12, rim(landing - 12) - 1, 34, 0.05, 1.15, (c) => jar(c, clay(rim(landing)), rng(12)));
  // the other has fallen over, and lies along the slope
  const down = landing + 10;
  placed(front, down, rim(down) - 7, 34, Math.PI / 2 + Math.atan2(rim(down + 27) - rim(down), 27), 0.95, (c) => jar(c, clay(rim(landing)), rng(13)));
  placed(front, wall - 6, rim(wall - 6) - 3, 124, -0.08, 1, (c) => lamp(c, iron(rim(wall)), false));
  grass(landing - 34, 9, 24, 8);
  /* the harbour wall */
  for (const share of [0.17, 0.46, 0.75]) hanging(wall + (street - wall) * share);
  /* the street, with a bench beside the bell */
  const bell = W * 0.72 - G.hx + span() * 0.3,
    seat = bell + 88;
  boulder(street + 14, 11);
  boulder(street + 30, 6);
  grass(street + 44, 12, 28, 9);
  placed(front, seat, rim(seat) - 2, 44, 0, 1, (c) => bench(c, tone("#6d6a5c", LOW * 0.7), iron(LOW)));
  placed(front, seat + 44, rim(seat + 44) - 3, 124, 0.03, 1, (c) => lamp(c, iron(LOW), false));
  const pillar = seat + 112;
  placed(front, pillar, rim(pillar) - 3, 44, -0.05, 1.15, (c) => column(c, tone(blend(stoneAt(LOW), "#a4c0c6", 0.42), LOW * 0.6), rng(8)));
  kelp(pillar + 62, [[0, 128], [15, 88]]);
  boulder(pillar + 88, 9);
  for (let x = pillar + 170, k = 0; x < to; x += 120 + rand() * 40, k++) {
    if (k % 3 === 0) grass(x, 18, 32, 11);
    else if (k % 3 === 1) {
      boulder(x, 14);
      boulder(x + 20, 7);
    } else kelp(x, [[0, 120], [14, 84]]);
  }
  put(face, bell - 70, rim(bell - 70) + 24, 16, (c) => starfish(c, PLACED, bell - 70, rim(bell - 70) + 24, 1.3, tone("#a87a70", LOW * 0.7), 0.5));
  put(face, pillar + 30, rim(pillar) + 24, 16, (c) => whelk(c, PLACED, pillar + 30, rim(pillar) + 24, 1.2, tone("#a7a8a0", LOW * 0.7), 0.1));
  return { back, face, front, live };
}

/* ----- drawing ----- */
// The rest of the city, a long way off. It is painted small, so that stretching it puts it out of
// focus.
let skyline,
  arrived = false;
const far = () =>
  (skyline ??= painting(420, 400, (c) => {
    const s = { w: 420, h: 400, u: 1 },
      rand = rng(19),
      tint = (k) => blend(WATER[2], WATER[1], k);
    for (const [q, wide, k, top] of [[0.06, 26, 0.86, "spire"], [0.19, 42, 0.5, "dome"], [0.33, 20, 1.02, "spire"], [0.47, 34, 0.58, "broken"], [0.6, 22, 0.8, "spire"], [0.74, 50, 0.56, "dome"], [0.93, 26, 0.94, "spire"]])
      spire(c, s, rand, q, wide, k, tint(0.62), top, 0.12);
    // water between those and the nearer ones
    c.globalCompositeOperation = "source-atop";
    c.fillStyle = fade(c, 0, 60, 0, 400, [0, veil(WATER[2], 0)], [1, veil(WATER[2], 0.5)]);
    c.fillRect(0, 0, 420, 400);
    c.globalCompositeOperation = "source-over";
    spire(c, s, rand, 0.27, 30, 0.6, tint(0.5), "dome", 0.3);
    spire(c, s, rand, 0.86, 28, 0.7, tint(0.5), "spire", 0.3);
    viaduct(c, s, rand, 126, 56, 286, tint(0.46));
    // the water gets thicker towards the bottom
    c.globalCompositeOperation = "destination-out";
    c.fillStyle = fade(c, 0, 0, 0, 400, [0, "#00000030"], [0.6, "#00000060"], [1, "#000000b0"]);
    c.fillRect(0, 0, 420, 400);
  }));
function cityFar(c, off) {
  const wide = Math.max(640, W * 1.7),
    y = SURF + 620 - G.cam * 0.6;
  // it takes a moment to paint, so that is done just after arriving and not on the way down
  if (arrived) far();
  arrived = true;
  if (y < H) c.drawImage(far(), -W * 0.3 - off * 0.14, y, wide, Math.max(690, wide * 0.8));
}
const city = seabed({
  rim,
  rimBack,
  rockAt: stoneAt,
  backAt: (y) => blend(stoneAt(y), waterAt(y), 0.52),
  plan,
  depth: LOW,
  into: 700,
  tall: 150,
  edges: [0.2, 0.05],
  clear: () => kept.clear(),
});
function cityBed(c, sy, t, off) {
  if (calm) t = 0;
  const { live, x0, y0 } = city.draw(c, sy, off);
  for (const o of live) {
    if (o.kind === "grass") {
      sway(c, o, t, x0, y0);
      continue;
    }
    const x = o.x + x0,
      y = o.y + y0;
    if (x > -60 && x < W + 60 && y > -20 && y < H + 180) frond(c, 1, t, x, y, o.tall, o.color, waterAt(o.y), o.k);
  }
  // somebody still lights this one
  const x = lampAt() + x0,
    y = rim(lampAt()) + y0 - 103;
  if (x > -70 && x < W + 70 && y > -70 && y < H + 70) glow(c, x, y, 62, "#ffd98a", 0.4 + 0.04 * Math.sin(t * 1.3) + 0.03 * Math.sin(t * 3.7));
}

// what anything lying here needs to know of it
const cityGround = { rim, steep, tone };

export { cityGround, cityBed, cityFar, EAVES, OVER, roof, storey };

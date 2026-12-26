import { PPM, WATERS } from "./data.js";
import { calm, clamp, rng, TAU } from "./util.js";
import { G } from "./state.js";
import { DPR, H, SURF, W, floorAt, offset, span } from "./scene.js";
import {
  blend,
  coral,
  curve,
  fade,
  form,
  oval,
  painting,
  rock,
  veil,
} from "./tank-brush.js";
import {
  barrel,
  brain,
  table,
  tubes,
} from "./tank-scenes.js";

/* ---------- Ember Reef, under the water ---------- */
// A bright garden in the shallows, a wall of shelves and sea fans below it, and a sandy floor far
// down. The sea bed never changes shape as the boat rows, so it is painted once in square tiles and
// scrolled. Only the fans and anemones are drawn afresh, because they move.
//
// Places are in pixels: x along the sea bed from where the boat sets out, y down from the surface.
// Everything takes on the colour of the water with depth, so the fish stay the brightest things.
const LIGHT = "#e2f0ff",
  DARK = "#040a1e",
  WATER = WATERS[3].water,
  WARM = ["#c4607a", "#d98a78", "#d9806a", "#b0568c", "#cf7f8f", "#9a70b8"],
  COOL = ["#8a62b8", "#b0568c", "#5f7fae", "#4f9aa8", "#a9699a", "#c4607a"],
  // how far into the rock there is anything to see, and how far things stand out from it
  DEEP = 300,
  TALL = 100;

let world = null; // everything that grows, worked out once for each size of screen
let tiles = new Map();
const clearReef = () => {
  world = null;
  tiles = new Map();
  fans.clear();
};

// The water behind something this far down, as render() paints it
const waterAt = (y) => {
  const k = clamp(y / 1300, 0, 1);
  return k < 0.35 ? blend(WATER[0], WATER[1], k / 0.35) : blend(WATER[1], WATER[2], (k - 0.35) / 0.65);
};
const tone = (color, y, far = 0) =>
  blend(color, waterAt(y), clamp(0.08 + (y / 1700) * 0.48 + far, 0, 0.9));
// The top of the rock. The bed under a place is the same wherever the boat is.
const rim = (x) => floorAt(x + G.hx - offset()) * PPM + 8 + Math.sin((x + G.hx) * 0.024) * 5,
  // a second reef just behind it
  rimBack = (x) => rim(x - 40) - 24 + Math.sin(x * 0.05) * 5;
// How steep it is: the angle down towards deep water
const steep = (x) => Math.atan2(rim(x + 8) - rim(x - 8), 16);

/* ----- what grows only on the wall ----- */
// A plate of coral held out from the rock, seen from a little above
const shelf = (c, color) => {
  form(
    c,
    fade(c, 0, 0, 0, 17, [0, blend(color, DARK, 0.24)], [1, blend(color, DARK, 0.6)]),
    () => {
      c.moveTo(40, -3);
      c.quadraticCurveTo(10, 3, 3, 18);
      c.quadraticCurveTo(-3, 24, -10, 19);
      c.quadraticCurveTo(-6, 6, -14, -3);
    },
    () => {
      for (let k = 0; k < 8; k++) curve(c, veil(DARK, 0.22), 0.8, k - 8, 20, k * 2 - 4, 4, k * 6 - 8, -3);
    },
  );
  oval(c, 13, -2.6, 28, 5, blend(color, DARK, 0.26));
  oval(c, 13, -4, 28, 4.8, blend(color, LIGHT, 0.16));
  for (let k = 0; k < 52; k++) {
    const a = k * 2.4,
      r = Math.sqrt(k / 52);
    oval(
      c,
      13 + Math.cos(a) * r * 26,
      -4.3 + Math.sin(a) * r * 4,
      1.3,
      0.9,
      veil(k % 3 ? LIGHT : DARK, 0.15),
    );
  }
};

/* ----- laying it out ----- */
// Coral grows in groups of one colour with bare rock between them. A group has one large piece and a
// few small ones beside it. All of it is painted before the rock it stands on, so its foot is hidden.
function plan() {
  const rand = rng(3007),
    from = -span() / 2 - G.hx - 80,
    to = span() / 2 + W - G.hx + 80,
    of = (list) => list[Math.floor(rand() * list.length)],
    back = [],
    face = [],
    front = [],
    live = [];
  // r: how far from x, y it reaches
  const put = (list, x, y, r, draw) => list.push({ x, y, r, draw });
  // Scaled down from the size it is drawn at
  const place = (x, y, size, turn, reach, draw) =>
    put(front, x, y, reach * size, (c) => {
      c.save();
      c.translate(x, y);
      c.rotate(turn);
      c.scale(size, size);
      draw(c);
      c.restore();
    });
  // Go along the rock itself, so that the wall gets as much as the flat
  const along = (edge, least, most, each) => {
    for (let x = from; x < to; ) {
      const a = steep(x);
      each(x, edge(x), a);
      x = onward(x, least + rand() * (most - least));
    }
  };
  const bush = (list, x, y, lean, size, tint) => {
    const seed = Math.floor(rand() * 99) + 1;
    put(list, x, y, size * 3.6, (c) =>
      coral(c, tint, x, y, size, size * 0.3, size > 11 ? 3 : 2, seed, lean),
    );
  };

  // the reef behind: a few soft heads in the haze
  along(rimBack, 60, 170, (x, y, a) => {
    const tint = blend(blend(rockAt(y), waterAt(y), 0.6), tone(of(WARM), y), 0.16);
    for (let k = 0; k < 3; k++) {
      const q = onward(x, k * 13),
        r = 8 + rand() * 9;
      put(back, q, rimBack(q), r * 1.2, (c) => oval(c, q, rimBack(q) + 3, r, r * 0.8, tint, a));
    }
  });

  // low humps in the rock, in drifts, fainter further in
  along(rim, 26, 90, (x, y, a) => {
    const into = 14 + rand() ** 1.4 * DEEP * 0.8,
      px = x - Math.sin(a) * into,
      py = y + Math.cos(a) * into,
      far = into / DEEP;
    if (a < 0.12 && y > 1300) {
      // ripples in the sand
      const long = 30 + rand() * 50;
      put(face, px, py, long, (c) => {
        curve(c, veil(DARK, 0.1), 2, px, py, px + long / 2, py - 5, px + long, py);
        curve(c, veil(LIGHT, 0.04), 1.2, px, py - 2, px + long / 2, py - 7, px + long, py - 2);
      });
      return;
    }
    for (let k = 0; k < 2 + rand() * 3; k++) {
      const r = 7 + rand() * 15,
        qx = px + (rand() - 0.5) * 70,
        qy = py + (rand() - 0.5) * 34;
      put(face, qx, qy, r * 1.6, (c) => {
        oval(c, qx + r * 0.1, qy + r * 0.26, r, r * 0.36, veil(DARK, 0.13 * (1 - far * 0.7)));
        oval(c, qx, qy, r, r * 0.34, blend(rockAt(qy), LIGHT, 0.07 * (1 - far * 0.8)));
      });
    }
  });

  // What grows on the garden and the slopes, the sheer wall, and the bottom. Each is gone through in
  // turn, so that no kind is missing and none comes twice running.
  const KINDS = {
      slope: ["table", "fan", "brain", "stag", "tubes", "anemone", "stag", "barrel"],
      wall: ["shelves", "fan", "stag", "shelves", "fan"],
      low: ["fan", "rock", "tubes", "brain", "stag", "anemone"],
    },
    turn = { slope: 0, wall: 0, low: 0 };
  let hue = 0,
    next = from;
  along(rim, 6, 6, (x, y, a) => {
    if (x < next) return;
    const where = a > 1.05 ? "wall" : y > 1300 && a < 0.3 ? "low" : "slope",
      due = KINDS[where][turn[where]++ % KINDS[where].length],
      // nothing tall where it would stand out of the water
      kind = y < 260 && due !== "anemone" ? "brain" : due;
    next = onward(x, where === "slope" ? 62 + rand() * 50 : 95 + rand() * 80);
    // the next group never has the colour of this one
    const colors = y < 750 ? WARM : COOL;
    hue += 1 + Math.floor(rand() * (colors.length - 1));
    const tint = tone(colors[hue % colors.length], y),
      size = 0.85 + rand() * 0.4,
      // it reaches up for the light, and out from the wall
      lean = a * 0.5;
    if (kind === "shelves")
      // a broad one held out from the wall, and a small one under it
      for (const [down, wide] of [
        [0, 1.25],
        [24 + rand() * 14, 0.7],
      ]) {
        const q = onward(x, down);
        place(q + 9 * wide, rim(q), size * wide, 0, 46, (c) => shelf(c, tint));
      }
    else if (kind === "table") place(x, y + 8, size, 0, 44, (c) => table(c, tint));
    else if (kind === "stag") bush(front, x, y + 7, lean, 15 + rand() * 7, tint);
    else if (kind === "brain")
      place(x, y + 6, size * 1.1, a, 24, (c) => brain(c, tint, blend(tint, LIGHT, 0.3)));
    else if (kind === "tubes")
      place(x, y + 10, size, lean * 0.5, 50, (c) => tubes(c, tint, blend(tint, DARK, 0.62)));
    else if (kind === "barrel") place(x, y + 9, size, lean * 0.5, 42, (c) => barrel(c, tint));
    else if (kind === "rock") {
      const color = blend(rockAt(y), LIGHT, 0.06),
        r = 20 + size * 12;
      put(front, x, y + 8, r * 1.3, (c) => rock(c, { u: 1 }, x, y + 8, r, color, { seed: 3 }));
    } else live.push({ kind, x, y: y + 4, a, size, n: hue % 3, p: rand() * TAU, tint });
    if (kind === "shelves" || kind === "rock") return;
    // small ones beside it, of the same colour
    for (const side of rand() < 0.5 ? [-1, 1] : [1]) {
      const q = onward(x, side * (26 + rand() * 10)),
        soft = blend(tint, waterAt(y), 0.22);
      if (rand() < 0.6) bush(front, q, rim(q) + 5, steep(q) * 0.5, 7 + rand() * 4, soft);
      else
        place(q, rim(q) + 4, 0.4 + rand() * 0.2, steep(q), 24, (c) =>
          brain(c, soft, blend(soft, LIGHT, 0.25)),
        );
    }
  });
  return { back, face, front, live };
}
// The place this far along the rock from x
const onward = (x, far) => {
  const step = Math.sign(far) * 4;
  for (let gone = 0; gone < Math.abs(far); gone += 4) x += step * Math.max(0.12, Math.cos(steep(x)));
  return x;
};
// The bare rock this far down
const rockAt = (y) => {
  const k = clamp(y / 1700, 0, 1);
  return k < 0.4 ? blend("#7b4f78", "#4a3d72", k / 0.4) : blend("#4a3d72", "#1f2552", (k - 0.4) / 0.6);
};

/* ----- tiles ----- */
// Whole screen pixels, so that tiles meet without a seam
const cell = () => Math.round(128 * DPR) / DPR;
function paintTile(x, y, size) {
  const { back, face, front } = world,
    near = (list) =>
      list.filter(
        (o) => o.x + o.r > x && o.x - o.r < x + size && o.y + o.r > y && o.y - o.r < y + size,
      ),
    solid = (c, edge, color, inside) =>
      form(
        c,
        fade(c, 0, y, 0, y + size, ...[0, 0.25, 0.5, 0.75, 1].map((k) => [k, color(y + size * k)])),
        () => {
          c.moveTo(x - 9, y + size + 9);
          for (let q = x - 9; q <= x + size + 9; q += 3) c.lineTo(q, edge(q));
          c.lineTo(x + size + 9, y + size + 9);
          c.closePath();
        },
        inside,
      ),
    edging = (c, edge, strength) => {
      c.strokeStyle = veil(LIGHT, strength);
      c.lineWidth = 1.6;
      c.beginPath();
      for (let q = x - 9; q <= x + size + 9; q += 3) c.lineTo(q, edge(q));
      c.stroke();
    };
  return painting(size * DPR, size * DPR, (c) => {
    c.scale(DPR, DPR);
    c.translate(-x, -y);
    for (const o of near(back)) o.draw(c);
    solid(c, rimBack, (d) => blend(rockAt(d), waterAt(d), 0.6));
    edging(c, rimBack, 0.05);
    for (const o of near(front)) o.draw(c);
    solid(c, rim, rockAt, () => {
      for (const o of near(face)) o.draw(c);
    });
    edging(c, rim, 0.1);
  });
}
function tile(i, j, size) {
  const key = i + "," + j;
  let own = tiles.get(key);
  // the ones used last are at the end
  if (own) tiles.delete(key);
  else own = paintTile(i * size, j * size, size);
  tiles.set(key, own);
  return own;
}

/* ----- drawing ----- */
// Pinnacles out in the blue. They are far off, so they go by slowly.
const once = (make) => {
  let made;
  return () => (made ??= make());
};
const PEAKS = once(() =>
  [5, 17, 29].map((seed) =>
    // painted small, so that stretching it puts it out of focus
    painting(150, 480, (c) => {
      const rand = rng(seed),
        tint = blend(WATER[0], WATER[1], 0.3),
        colour = fade(
          c,
          0,
          30,
          0,
          470,
          [0, tint],
          [0.45, veil(tint, 0.6)],
          [1, veil(tint, 0)],
        ),
        side = (m) =>
          Array.from({ length: 34 }, (_, k) => {
            // narrow shoulders and broad ones, with ledges where coral has built out
            const v = k / 33,
              ledge = k % 5 === 1 ? 7 + rand() * 7 : 0;
            return [
              75 + m * (3 + 46 * v ** 0.75 * (0.75 + 0.3 * Math.sin(v * 11 + seed + m)) + ledge + rand() * 4),
              34 + 446 * v,
            ];
          }),
        left = side(-1),
        right = side(1);
      form(c, colour, [...left, ...right.reverse()]);
      // coral on every ledge, against the light
      c.strokeStyle = colour;
      c.lineCap = "round";
      for (const [x, y] of [...left, ...right, ...left.slice(0, 3)]) {
        if (rand() < 0.7 || y > 400) continue;
        const out = Math.sign(x - 75) * 3;
        c.lineWidth = 1.5;
        c.beginPath();
        for (const lean of [-4, 0, 4]) {
          c.moveTo(x, y + 2);
          c.lineTo(x + out + lean, y - 5 - rand() * 7);
        }
        c.stroke();
      }
    }),
  ),
);
function reefFar(c, off) {
  const near = 1 - 0.18; // how much of the way down they come with us
  [
    // x and top on the screen at the start, how wide, how tall, which one
    [0.2, 300, 230, 1000, 1, 0.16],
    [0.62, 170, 300, 1250, 0, 0.24],
    [1.42, 260, 280, 1200, 1, 0.24],
    [0.7, 900, 300, 900, 2, 0.24],
  ].forEach(([q, top, wide, tall, n, slide]) => {
    const x = W * q - off * slide - wide / 2,
      y = SURF + top - G.cam * near;
    if (x > W || x + wide < 0 || y > H || y + tall < 0) return;
    c.globalAlpha = 0.3;
    c.drawImage(PEAKS()[n], x, y, wide, tall);
    c.globalAlpha = 1;
  });
}

// Sea fans are pictures too, and only bend
const fans = new Map();
const fan = (tint, n) => {
  const key = tint + n;
  if (!fans.has(key))
    fans.set(
      key,
      painting(130 * DPR, 120 * DPR, (c) => {
        c.scale(DPR, DPR);
        coral(c, tint, 65, 117, 31, 7, 5, [5, 9, 14][n]);
      }),
    );
  return fans.get(key);
};
function anemone(c, { x, y, a, size, tint, p }, t) {
  const r = 13 * size;
  c.save();
  c.translate(x, y - 2);
  c.rotate(a * 0.6);
  oval(c, 0, -r * 0.1, r * 0.62, r * 0.42, blend(tint, DARK, 0.45));
  c.lineCap = "round";
  for (const row of [0, 1]) {
    const ends = [];
    c.strokeStyle = blend(tint, row ? LIGHT : DARK, 0.14);
    c.lineWidth = 2.6 * size;
    c.beginPath();
    for (let k = 0; k < 13; k++) {
      const v = (k / 12) * 2 - 1,
        way = -Math.PI / 2 + v * (row ? 1.15 : 1.4),
        long = r * (1.45 - row * 0.35 - Math.abs(v) * 0.25 + Math.sin(k * 5) * 0.12),
        wave = Math.sin(t * 0.9 + k * 0.7 + row + p) * 3 * size,
        ex = v * r * 0.5 + Math.cos(way) * long + wave,
        ey = -r * 0.3 + Math.sin(way) * long;
      c.moveTo(v * r * 0.5, -r * 0.3);
      c.quadraticCurveTo(v * r * 0.6 - wave * 0.4, -r * 0.4 + Math.sin(way) * long * 0.6, ex, ey);
      ends.push([ex, ey]);
    }
    c.stroke();
    c.fillStyle = blend(tint, LIGHT, 0.45);
    c.beginPath();
    for (const [ex, ey] of ends) {
      c.moveTo(ex + 1.4 * size, ey);
      c.arc(ex, ey, 1.4 * size, 0, TAU);
    }
    c.fill();
  }
  c.restore();
}
function reefWall(c, sy, t, off) {
  world ??= plan();
  if (calm) t = 0;
  const size = cell(),
    snap = (n) => Math.round(n * DPR) / DPR,
    // where the start of the reef is on the screen
    x0 = snap(G.hx - off),
    y0 = snap(sy);
  // A tile takes a moment to paint, so those about to come into view are painted early, one at a time
  let shown = 0,
    next = null;
  for (let i = Math.floor(-x0 / size) - 1; (i - 1) * size + x0 < W; i++) {
    const x = i * size,
      // it only gets deeper on the way out
      top = Math.min(rimBack(x), rim(x)) - TALL,
      solid = rim(x + size) + DEEP * 1.6,
      aside = x + size + x0 <= 0 || x + x0 >= W;
    for (let j = Math.max(0, Math.floor(-y0 / size) - 1); (j - 1) * size + y0 < H; j++) {
      const y = j * size;
      if (y + size < top) continue;
      if (y > solid) {
        // nothing but rock
        if (!aside) {
          c.fillStyle = fade(c, 0, y0, 0, y0 + 1700, [0, rockAt(0)], [0.4, rockAt(680)], [1, rockAt(1700)]);
          c.fillRect(x + x0, y + y0, size, H);
        }
        break;
      }
      shown++;
      if (aside || y + size + y0 <= 0 || y + y0 >= H) {
        if (tiles.has(i + "," + j)) tile(i, j, size);
        else next ??= [i, j];
      } else {
        const before = tiles.size,
          picture = tile(i, j, size);
        if (tiles.size > before) next = false;
        c.drawImage(picture, x + x0, y + y0, size, size);
      }
    }
  }
  if (next) tile(...next, size);
  // Keep some of the tiles just gone by, and let the rest go
  for (const key of tiles.keys()) {
    if (tiles.size <= shown + 24) break;
    tiles.delete(key);
  }
  for (const o of world.live) {
    const x = o.x + x0,
      y = o.y + y0;
    if (x < -110 || x > W + 110 || y < -110 || y > H + 110) continue;
    if (o.kind === "fan") {
      const s = o.size;
      c.save();
      c.translate(x, y);
      c.rotate(o.a * 0.55 + Math.sin(t * 0.6 + o.p) * 0.05);
      c.drawImage(fan(o.tint, o.n), -65 * s, -117 * s, 130 * s, 120 * s);
      c.restore();
    } else anemone(c, { ...o, x, y }, t);
    // a hump of rock over its foot
    const color = rockAt(o.y);
    oval(c, x - Math.sin(o.a) * 7, y + 3 + Math.cos(o.a) * 5, 13 * o.size, 7, color, o.a);
  }
}

export { clearReef, reefFar, reefWall };

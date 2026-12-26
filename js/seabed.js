import { PPM, WATERS } from "./data.js";
import { clamp } from "./util.js";
import { G } from "./state.js";
import { DPR, H, W, floorAt, offset, span } from "./scene.js";
import { blend, fade, form, glow, painting, veil } from "./tank-brush.js";

/* ---------- Painted sea beds ---------- */
// The sea bed never changes shape as the boat rows, so it is painted once in square tiles and
// scrolled. Only what moves is drawn afresh.
//
// Places are in pixels: x along the sea bed from where the boat sets out, y down from the surface.
const LIGHT = "#e2f0ff";

// The water behind something this far down, as render() paints it
const waterAt = (n) => {
  const { water, floor } = WATERS[n],
    deep = Math.min(floor * PPM, 1300);
  return (y) => {
    const k = clamp(y / deep, 0, 1);
    return k < 0.35 ? blend(water[0], water[1], k / 0.35) : blend(water[1], water[2], (k - 0.35) / 0.65);
  };
};
// How deep the bed is. That is the same wherever the boat is.
const bedAt = (x) => floorAt(x + G.hx - offset()) * PPM;
// The stretch that can ever come into view
const reachOf = () => [-span() / 2 - G.hx - 80, span() / 2 + W - G.hx + 80];
// For the top of some rock: how steep it is, as the angle down towards deep water, and the place
// this far along the rock itself from x
const slopeOf = (rim) => {
  const steep = (x) => Math.atan2(rim(x + 8) - rim(x - 8), 16);
  return {
    steep,
    onward(x, far) {
      const step = Math.sign(far) * 4;
      for (let gone = 0; gone < Math.abs(far); gone += 4)
        x += step * Math.max(0.12, Math.cos(steep(x)));
      return x;
    },
  };
};

// A soft light to stamp, which is cheaper than a gradient for every one
const sparks = new Map();
const spark = (color) => {
  if (!sparks.has(color)) sparks.set(color, painting(48, 48, (c) => glow(c, 24, 24, 24, color, 0.9)));
  return sparks.get(color);
};

// A tuft of grass, thin and slow. `sway` draws one, with the start of the bed at x0, y0.
const tuft = (rim, rand, x, spread, long, count = 15, colors) => {
  const blades = Array.from({ length: count }, (_, k) => {
    const q = x + (rand() + rand() - 1) * spread;
    return {
      x: q,
      y: rim(q) + 4,
      tall: long * (0.45 + rand() * 0.6),
      lean: (rand() - 0.5) * 0.5,
      shade: k % 2,
    };
  });
  return { kind: "grass", x, y: rim(x), blades, colors };
};
const sway = (c, { x, y, blades, colors }, t, x0, y0) => {
  if (x + x0 < -60 || x + x0 > W + 60 || y + y0 < -60 || y + y0 > H + 80) return;
  c.lineCap = "round";
  colors.forEach((color, shade) => {
    c.strokeStyle = color;
    c.lineWidth = 2.1 - shade * 0.4;
    c.beginPath();
    for (const b of blades) {
      if (b.shade !== shade) continue;
      const bx = b.x + x0,
        by = b.y + y0,
        lean = (b.lean + Math.sin(t * 0.7 + b.x / 40) * 0.13) * b.tall;
      c.moveTo(bx, by);
      c.quadraticCurveTo(bx + lean * 0.15, by - b.tall * 0.6, bx + lean, by - b.tall);
    }
    c.stroke();
  });
};
// Whole screen pixels, so that tiles meet without a seam
const cell = () => Math.round(128 * DPR) / DPR,
  snap = (n) => Math.round(n * DPR) / DPR;
const beds = [];
const clearBeds = () => beds.forEach((bed) => bed.clear());

// One water's bed.
//   rim, rimBack     the top of the rock, and of the rock behind it
//   rockAt, backAt   their colours this far down
//   plan             lays everything out: { back, face, front, live }, where all but live are lists
//                    of { x, y, r, draw } and r is how far from x, y it reaches
//   depth            where the colours stop changing
//   into, tall       how far into the rock there is anything to see, and how far things stand out
//   edges            how bright the edge of the rock is, and of the rock behind
function seabed({ rim, rimBack, rockAt, backAt, plan, depth, into, tall, edges, clear }) {
  let world = null, // worked out once for each size of screen
    tiles = new Map();
  const paint = (x, y, size) => {
    const near = (list) =>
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
      for (const o of near(world.back)) o.draw(c);
      solid(c, rimBack, backAt);
      edging(c, rimBack, edges[1]);
      for (const o of near(world.front)) o.draw(c);
      solid(c, rim, rockAt, () => {
        for (const o of near(world.face)) o.draw(c);
      });
      edging(c, rim, edges[0]);
    });
  };
  const tile = (i, j, size) => {
    const key = i + "," + j;
    let own = tiles.get(key);
    // the ones used last are at the end
    if (own) tiles.delete(key);
    else own = paint(i * size, j * size, size);
    tiles.set(key, own);
    return own;
  };
  const bed = {
    clear() {
      world = null;
      tiles = new Map();
      clear?.();
    },
    // Draw all that keeps still. Gives back what moves, and where the start of the bed is on the
    // screen.
    draw(c, sy, off) {
      world ??= plan();
      const size = cell(),
        x0 = snap(G.hx - off),
        y0 = snap(sy);
      // A tile takes a moment to paint, so those about to come into view are painted early, one at
      // a time
      let shown = 0,
        next = null;
      for (let i = Math.floor(-x0 / size) - 1; (i - 1) * size + x0 < W; i++) {
        const x = i * size,
          // it only gets deeper on the way out
          top = Math.min(rimBack(x), rim(x)) - tall,
          solid = rim(x + size) + into,
          aside = x + size + x0 <= 0 || x + x0 >= W;
        for (let j = Math.max(0, Math.floor(-y0 / size) - 1); (j - 1) * size + y0 < H; j++) {
          const y = j * size;
          if (y + size < top) continue;
          if (y > solid) {
            // nothing but rock
            if (!aside) {
              c.fillStyle = fade(
                c,
                0,
                y0,
                0,
                y0 + depth,
                ...[0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => [k, rockAt(depth * k)]),
              );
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
      return { live: world.live, x0, y0 };
    },
  };
  beds.push(bed);
  return bed;
}

export { bedAt, clearBeds, reachOf, seabed, slopeOf, spark, sway, tuft, waterAt };

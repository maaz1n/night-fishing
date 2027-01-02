import { LINE, PPM } from "./data.js";
import { S, G } from "./state.js";
import { calm, clamp, lerp, pick, rng, TAU } from "./util.js";
import { H, W, floorAt, offset, span } from "./scene.js";
import { drawRelic } from "./relics.js";
import { spark } from "./seabed.js";
import { blend, curve, glow, oval, veil } from "./tank-brush.js";
import { bayGround } from "./bay.js";
import { cityGround } from "./city.js";
import { auroraGround } from "./aurora.js";

/* ---------- Where the finds lie ---------- */
// What the ferry lost went to the bottom. It lies in the weed there, or is caught in what hangs from
// the rock where that is too steep to lie on. Each water, and the deep end of Aurora Sound, grows its
// own weed.
const groundOf = () => (S.loc === 5 ? bayGround : S.loc === 6 ? cityGround : auroraGround);
const LIFT = 0.6, // how far above the sea bed the hook stops, in metres
  STEEP = 0.8, // as an angle. Nothing lies still on rock any steeper.
  OUT = 15, // how far out from a wall one hangs, in pixels
  SIZE = 34,
  CAUGHT = 46; // on the line, as asCatch() has it
const LIGHT = "#e2f0ff",
  DARK = "#040a1e";

// from a place on the screen to one on the sea bed, which is in pixels from where the boat sets out
const bedX = (x) => x - G.hx + offset();
// A place for this find, or null if there is none the line can get to. The boat can row over all of
// them. A level one is better than a wall, and one in view better than one further off. `near` is how
// close to the hook it would be caught: with the line down, it does not turn up there by itself.
// out is how far it hangs from the rock, or 0 if it lies on it.
function lay(f, near = 0) {
  const ground = groundOf(),
    line = LINE[S.up.line],
    spots = [];
  for (let u = 0.01; u < 1; u += 6 / span()) {
    const x = G.hx + (u - G.at) * span(),
      hung = ground.steep(bedX(x)) >= STEEP,
      d = floorAt(x) + (hung ? LIFT : -LIFT);
    if (d >= f.d0 && d <= Math.min(f.d1, line)) spots.push({ x, d, hung, far: Math.abs(x - G.hx) });
  }
  if (!spots.length) return null;
  const some = (list, test) => (list.some(test) ? list.filter(test) : list),
    all = some(some(spots, (p) => !p.hung), (p) => p.far > near),
    far = Math.min(...all.map((p) => p.far)) + W * 0.6,
    { x, d, hung } = pick(all.filter((p) => p.far <= far));
  return { x: hung ? x + OUT : x, d, out: hung ? OUT : 0 };
}

/* ----- the weed ----- */
// A strand goes from p to q, bending towards m. `at` gives the places along it.
const along = ([x0, y0], [x1, y1], [x2, y2]) => (v) => {
  const w = 1 - v;
  return [w * w * x0 + 2 * w * v * x1 + v * v * x2, w * w * y0 + 2 * w * v * y1 + v * v * y2];
};
const stem = (c, color, width, p, m, q) => curve(c, color, width, ...p, ...m, ...q);
const STRANDS = {
  // Moonflower Bay: vines off the garden wall, in pairs of leaves, with a shut flower on some
  vine(c, tone, k, p, m, q) {
    const green = tone(k % 2 ? "#3f8078" : "#5a9a84"),
      at = along(p, m, q);
    stem(c, tone("#3f7a72"), 1.6, p, m, q);
    for (let j = 1; j < 6; j++) {
      const [x, y] = at(j / 6),
        [a, b] = at(j / 6 + 0.05),
        turn = Math.atan2(b - y, a - x),
        long = 5.4 - j * 0.45;
      for (const side of [-1, 1]) {
        const to = turn + side * 0.95;
        oval(c, x + Math.cos(to) * long, y + Math.sin(to) * long, long, 2.1, side < 0 ? green : blend(green, LIGHT, 0.14), to);
      }
    }
    if (k % 3) return;
    const [a, b] = at(0.94),
      turn = Math.atan2(q[1] - b, q[0] - a);
    oval(c, ...q, 5, 2.7, tone("#b0749f"), turn);
    oval(c, q[0] - 0.6, q[1] - 0.8, 3.6, 1.1, tone("#e0a8cc"), turn);
  },
  // Sunken City: bladder wrack, as on any harbour wall
  wrack(c, tone, k, p, m, q) {
    const color = tone(k % 2 ? "#6c7a45" : "#857f48"),
      at = along(p, m, q);
    stem(c, color, 3.4, p, m, q);
    stem(c, veil(DARK, 0.25), 1, p, m, q);
    for (let j = 1; j < 5; j++) {
      const [x, y] = at(j / 5),
        [a, b] = at(j / 5 + 0.05),
        turn = Math.atan2(b - y, a - x),
        side = (j + k) % 2 ? 1 : -1,
        fork = turn + side * 0.7,
        ex = x + Math.cos(fork) * 10,
        ey = y + Math.sin(fork) * 10;
      stem(c, color, 2.6, [x, y], [(x + ex) / 2 + 1, (y + ey) / 2], [ex, ey]);
      oval(c, ex, ey, 3.1, 2.3, blend(color, LIGHT, 0.14), fork);
      oval(c, x - Math.sin(turn) * side * 2.4, y + Math.cos(turn) * side * 2.4, 2.2, 2.2, blend(color, LIGHT, 0.2));
    }
    oval(c, ...q, 3.6, 2.5, blend(color, LIGHT, 0.2), Math.atan2(q[1] - m[1], q[0] - m[0]));
  },
  // Aurora Sound, as far down as there is light: ribbons of kelp with a crimped, frosted edge
  ribbon(c, tone, k, p, m, q) {
    const color = tone(k % 2 ? "#2f6f86" : "#3f8a94"),
      at = along(p, m, q),
      edge = (side) =>
        Array.from({ length: 13 }, (_, j) => {
          const v = j / 12,
            [x, y] = at(v),
            [a, b] = at(v + 0.02),
            turn = Math.atan2(b - y, a - x) + Math.PI / 2,
            wide = side * (1 + 4.6 * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1)) ** 0.7 + Math.sin(j * 2.4 + k) * 0.9);
          return [x + Math.cos(turn) * wide, y + Math.sin(turn) * wide];
        }),
      left = edge(-1);
    c.fillStyle = color;
    c.beginPath();
    for (const e of [...left, ...edge(1).reverse()]) c.lineTo(...e);
    c.fill();
    stem(c, veil(DARK, 0.2), 1.4, p, m, q);
    c.strokeStyle = veil("#d4eef6", 0.55);
    c.lineWidth = 1;
    c.beginPath();
    for (const e of left) c.lineTo(...e);
    c.stroke();
  },
  // and below that: pale feathers, which take on the colours of the sky like the anemones there
  feather(c, tone, k, p, m, q) {
    const sky = ["#7ff0cc", "#9fb0f0", "#c08fe6"][k % 3],
      color = tone(blend("#d8d0e4", sky, 0.35)),
      at = along(p, m, q);
    c.globalAlpha *= 0.3;
    c.drawImage(spark(sky), q[0] - 13, q[1] - 13, 26, 26);
    c.globalAlpha /= 0.3;
    c.strokeStyle = veil(color, 0.7);
    c.lineWidth = 0.9;
    c.beginPath();
    for (let j = 3; j < 16; j++) {
      const v = j / 16,
        [x, y] = at(v),
        [a, b] = at(v + 0.03),
        turn = Math.atan2(b - y, a - x),
        long = 9 * Math.sin(Math.PI * v) ** 0.6;
      for (const side of [-0.8, 0.8]) {
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(turn + side) * long, y + Math.sin(turn + side) * long);
      }
    }
    c.stroke();
    stem(c, color, 1.5, p, m, q);
  },
};
const DIM = 36; // metres: where the kelp gives out in Aurora Sound
const weedAt = (d) => (S.loc === 5 ? "vine" : S.loc === 6 ? "wrack" : d < DIM ? "ribbon" : "feather");

/* ----- painting ----- */
// four thin points, as a light catches on metal
function star(c, x, y, r) {
  c.fillStyle = "#fffbe4";
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const u = (i * TAU) / 8,
      far = i % 2 ? r * 0.17 : r;
    c.lineTo(x + Math.cos(u) * far, y + Math.sin(u) * far);
  }
  c.fill();
}
// The weed at r, behind the find or in front of it, low enough there to see what it is
function weed(c, sy, t, r, front) {
  const ground = groundOf(),
    x = r.x - (r.out || 0), // where it grows
    bx = bedX(x),
    top = (q) => sy + ground.rim(q),
    y = top(bx);
  if (x < -90 || x > W + 90 || y < -90 || y > H + 90) return;
  const strand = STRANDS[weedAt(r.d)],
    tone = (color) => ground.tone(color, ground.rim(bx)),
    rand = rng(Math.round(r.d * 97) + 1),
    // it leans after what is being pulled out of it
    wave = (i) => Math.sin(t * 0.8 + i * 1.3) * 3.5 + (r.lean || 0) * 7;
  c.lineCap = "round";
  if (r.out) {
    // from the rock above, down and out over the edge
    if (front) {
      const py = top(bx - 9) + 1;
      strand(c, tone, 1, [x - 9, py], [x + 13, py - 2], [x + 15 + wave(2), py + 50]);
    } else
      for (let i = 0; i < 6; i++) {
        const far = 3 + i * 2.4,
          px = x - far,
          py = top(bx - far) + 2,
          long = 34 + rand() * 24;
        strand(c, tone, i, [px, py], [px + 15 + i, py - 5], [px + 15 + i * 3.4 + wave(i), py + long]);
      }
  } else if (front)
    for (const [i, side] of [[1, -1], [2, 1]]) {
      const px = x + side * 21,
        py = top(bx + side * 21) + 4;
      strand(c, tone, i, [px, py], [px - side * 2, py - 11], [px - side * 9 + wave(i) * 0.6, py - 14 - i * 3]);
    }
  else
    for (let i = 0; i < 7; i++) {
      const far = (i - 3) * 6.5,
        px = x + far,
        py = top(bx + far) + 4,
        lean = (i - 3) * 5 + (rand() - 0.5) * 9,
        long = 32 + rand() * 20;
      strand(c, tone, i, [px, py], [px + lean * 0.1, py - long * 0.6], [px + lean + wave(i), py - long]);
    }
}
const shown = (r) => clamp(Math.min(r.l, r.a ?? 1), 0, 1);
// What one has just come out of, behind the fish and behind the find on the line
function nest(c, sy, t) {
  const r = G.nest;
  if (!r) return;
  c.save();
  c.globalAlpha = shown(r);
  for (const front of [false, true]) weed(c, sy, calm ? 0 : t, r, front);
  c.restore();
}
const SPECK = 30; // pixels from one to the next
function snagged(c, sy, t) {
  const r = G.relic;
  if (!r) return;
  if (calm) t = 0;
  const ground = groundOf(),
    x = r.x - (r.out || 0),
    bx = bedX(x),
    deep = ground.rim(bx),
    y = sy + deep,
    a = shown(r),
    // how far it has been pulled out of the weed
    k = (r.k || 0) ** 2 * (3 - 2 * (r.k || 0));
  c.save();
  // light coming up from it, so that it can be told from the boat where it lies
  if (r.x > -20 && r.x < W + 20) {
    const n = Math.floor((deep - 34) / SPECK);
    c.fillStyle = "#ffe6a3";
    for (let i = 0; i < n; i++) {
      const up = (i * SPECK + ((i * 37) % 23) + t * 13) % (n * SPECK), // not quite evenly
        py = y - 34 - up;
      if (py < Math.max(0, sy + 4) || py > H) continue;
      const px = r.x + Math.sin(i * 2.3 + t * 0.6) * (5 + (i % 4) * 2.5),
        size = 1.5 + (i % 3) * 0.5,
        bright = a * (1 - k) * Math.min(1, up / 30, (n * SPECK - up) / 30) * (0.72 + 0.28 * Math.sin(t * 2 + i * 1.7));
      c.globalAlpha = bright * 0.9;
      c.beginPath();
      c.arc(px, py, size, 0, TAU);
      c.fill();
      c.globalAlpha = bright * 0.2;
      c.beginPath();
      c.arc(px, py, size * 3, 0, TAU);
      c.fill();
    }
  }
  c.globalAlpha = a;
  weed(c, sy, t, r, false);
  // its shadow on the ground
  if (!r.out) oval(c, x, y + 2, 17, 3.6, veil(DARK, 0.3 * (1 - k)), ground.steep(bx));
  // half way out, it is clear of the weed
  const free = k > 0.5;
  if (free) weed(c, sy, t, r, true);
  const size = lerp(SIZE, CAUGHT, k),
    from = [r.x, y + (r.out ? 12 : -SIZE * 0.4)],
    // it hangs from the hook by its top, as mouth() in fish.js has it
    to = r.to ? [r.to.x, sy + r.to.d * PPM + CAUGHT * 0.4] : from,
    fx = lerp(from[0], to[0], k),
    fy = lerp(from[1], to[1], k);
  if (fx > -60 && fx < W + 60 && fy > -60 && fy < H + 60) {
    const tilt = r.out ? 0.22 : clamp(ground.steep(bx), 0, 0.5) * 0.7 - 0.3;
    c.save();
    c.globalAlpha = a * (1 - k);
    glow(c, fx, fy, 34, "#ffecaa", 0.3);
    c.restore();
    c.save();
    c.translate(fx, fy);
    c.rotate((tilt + Math.sin(t * 0.7) * 0.02) * (1 - k));
    c.scale(size, size);
    drawRelic(c, r.id);
    c.restore();
    // it catches the light now and then
    const flash = (calm ? 0.6 : Math.max(0, Math.sin(t * 1.9)) ** 6) * (1 - k);
    if (flash > 0.02) {
      c.globalAlpha = a * Math.min(1, flash * 1.6);
      star(c, fx + 13, fy - 14, 2 + 7 * flash);
      c.globalAlpha = a;
    }
  }
  if (!free) weed(c, sy, t, r, true);
  c.restore();
}

export { LIFT, OUT, lay, nest, snagged, weedAt };

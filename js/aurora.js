import { WATERS } from "./data.js";
import { calm, clamp, rng, TAU } from "./util.js";
import { H, SURF, W, span } from "./scene.js";
import { G } from "./state.js";
import { bedAt, reachOf, seabed, slopeOf, spark, waterAt as waterOf } from "./seabed.js";
import { blend, coral, curve, fade, form, frond, line, oval, painting, shape, veil } from "./tank-brush.js";
import { frosted, iceLump, plume, stack } from "./tank-scenes.js";

/* ---------- Aurora Sound, under the water ---------- */
// Kelp near the shore, then a wall of rock split by the frost, white along its ledges until the
// light gives out. A long way down, among stacks of dark rock, pale anemones take on the colours of
// the sky one after another. An iceberg hangs in the distance.
const LIGHT = "#e2f0ff",
  DARK = "#040a1e",
  WATER = WATERS[7].water,
  PALE = ["#d8d0e4", "#c9a6c8", "#b9cfe6"],
  SKY = ["#7ff0cc", "#9fb0f0", "#c08fe6"],
  LEDGE = 200, // from one ledge to the next
  LOW = 3300,
  waterAt = waterOf(7);
const tone = (color, y) => blend(color, waterAt(y), clamp(0.14 + (y / LOW) * 0.4, 0, 0.9));
const rockAt = (y) => {
  const k = clamp(y / LOW, 0, 1);
  return k < 0.4 ? blend("#3b5880", "#223763", k / 0.4) : blend("#223763", "#131e47", (k - 0.4) / 0.6);
};
// How much frost there is this far down
const frostAt = (y) => clamp(1.1 - y / 1500, 0, 1);
const turnAt = (y) => (y / LEDGE) * TAU + 0.6 * Math.sin(y / 230),
  rim = (x) => {
    const y = bedAt(x),
      sheer = clamp(((bedAt(x + 6) - bedAt(x - 6)) / 12 - 0.9) / 1.2, 0, 1);
    return y + 8 + Math.sin(x * 0.021) * 5 + (LEDGE / TAU) * 0.9 * sheer * Math.sin(turnAt(y));
  },
  rimBack = (x) => rim(x - 30) - 22 + Math.sin(x * 0.05) * 6,
  { steep, onward } = slopeOf(rim);

/* ----- laying it out ----- */
function plan() {
  const rand = rng(7043),
    [from, to] = reachOf(),
    back = [],
    face = [],
    front = [],
    live = [],
    put = (list, x, y, r, draw) => list.push({ x, y, r, draw });
  // where the bottom is flat, from the foot of the wall to the furthest out
  const slope = WATERS[7].slope,
    foot = (slope[slope.length - 1][0] - 0.5) * span(),
    wide = to - 80 - foot;

  // frost lying along the top of the rock from a to b
  const frost = (a, b, thick, strength) => {
    const under = [];
    for (let x = b; x >= a; x -= 5)
      under.push([x, rim(x) + 1 + thick * Math.sin(((x - a) / (b - a)) * Math.PI) ** 0.6 * (0.6 + rand() * 0.6)]);
    const y = rim((a + b) / 2);
    put(face, (a + b) / 2, y, (b - a) / 2 + Math.abs(rim(b) - rim(a)) + 12, (c) => {
      c.fillStyle = veil(blend(rockAt(y), "#d4eef6", 0.62), strength);
      c.beginPath();
      for (let x = a; x <= b; x += 3) c.lineTo(x, rim(x) - 1);
      for (const [px, py] of under) c.lineTo(px, py);
      c.fill();
    });
  };
  const ledges = [];
  for (let x = from; x < foot - 8; x++) {
    const a = turnAt(bedAt(x)) / TAU - 0.5,
      b = turnAt(bedAt(x + 1)) / TAU - 0.5;
    if (Math.floor(a) < Math.floor(b) && bedAt(x + 6) - bedAt(x - 6) > 18) ledges.push(x);
  }
  for (const x of ledges) {
    const y = rim(x),
      white = frostAt(y);
    if (white > 0.08) frost(x - 9, x + 7, 9, white * 0.85);
    // where slabs have come away below it, the face is darker
    for (let k = 0; k < 2; k++) {
      const px = x - 14 - k * (40 + rand() * 40) - rand() * 14,
        py = y + 16 + rand() * 46,
        long = 40 + rand() * 70,
        across = 14 + rand() * 22,
        skew = 4 + rand() * 12;
      put(face, px, py + long / 2, long, (c) => {
        shape(c, veil(DARK, 0.065), [px - across, py + skew], [px, py], [px + skew, py + long * 0.55], [px + skew * 0.6, py + long], [px - across * 0.7, py + long * 0.72]);
        line(c, veil(LIGHT, 0.04), 1.2, [px - across, py + skew], [px, py], [px + skew, py + long * 0.55]);
      });
    }
  }
  // patches of frost on the slope above the wall
  for (let x = from; x < foot; x += 60 + rand() * 70)
    if (steep(x) < 1 && bedAt(x) < 1100) frost(x, x + 26 + rand() * 30, 8, frostAt(bedAt(x)) * 0.7);
  // the bottom: ripples, and stones the ice let go of
  for (let x = foot - 10; x < to; x += 18 + rand() * 36) {
    const y = rim(x) + 14 + rand() ** 1.3 * 90,
      r = 2.5 + rand() * 5;
    put(face, x, y, 46, (c) => {
      if (r < 5) {
        curve(c, veil(DARK, 0.15), 2, x - 26, y, x, y - 5, x + 26, y);
        curve(c, veil(LIGHT, 0.04), 1.2, x - 26, y - 2, x, y - 7, x + 26, y - 2);
      } else {
        oval(c, x + r * 0.2, y + r * 0.5, r * 1.15, r * 0.5, veil(DARK, 0.3));
        oval(c, x, y, r, r * 0.66, blend(rockAt(y), LIGHT, 0.1));
        oval(c, x - r * 0.3, y - r * 0.25, r * 0.45, r * 0.2, veil(LIGHT, 0.12));
      }
    });
  }

  /* what grows here, in small groups with bare rock between */
  let n = 0;
  const plumes = (x, highs, a = 0) => {
    const color = PALE[n++ % 3];
    highs.forEach(([far, high]) => {
      const q = onward(x, far);
      live.push({ kind: "plume", x: q, y: rim(q) + 5, a, high, color: tone(color, rim(q)), k: live.length });
    });
  };
  const boulder = (x, r) => {
    const y = rim(x) + r * 0.3,
      seed = Math.floor(rand() * 90);
    put(front, x, y, r * 1.5, (c) =>
      frosted(c, 1, x, y, r, blend(rockAt(y), DARK, 0.1), blend(rockAt(y), "#d4eef6", 0.1 + 0.5 * frostAt(y)), seed, rng(seed + 1)),
    );
  };
  const bush = (x, long, lean) => {
    const y = rim(x),
      seed = Math.floor(rand() * 99) + 1,
      tint = tone(["#8a7ac0", "#5fa0a8"][n++ % 2], y);
    put(front, x, y + 5, 90, (c) => coral(c, tint, x, y + 5, long, long * 0.27, 3, seed, lean));
  };
  const KINDS = ["kelp", "plumes", "kelp", "boulder", "plumes", "coral"];
  let turn = 0;
  for (let x = from + 20; x < foot - 30; x = onward(x, 80 + rand() * 60)) {
    const y = bedAt(x);
    // not on the wall, nor where it would stand out of the water
    if (steep(x) > 1.05 || y < 170 || y > 1100) continue;
    const kind = KINDS[turn++ % KINDS.length];
    if (kind === "kelp")
      [0, 17].forEach((far, k) => {
        const q = onward(x, far),
          foot = rim(q) + 6;
        live.push({
          kind,
          x: q,
          y: foot,
          a: 0,
          tall: Math.min((k ? 84 : 128) + rand() * 24, foot - 50),
          color: tone(k ? "#2b5f78" : "#33788a", foot),
          k: 3 + live.length,
        });
      });
    else if (kind === "plumes") plumes(x, [[0, 30], [20, 20]], steep(x) * 0.3);
    else if (kind === "boulder") boulder(x, 15 + rand() * 7);
    else bush(x, 17, steep(x) * 0.5);
  }
  ledges.forEach((x, k) => {
    if (bedAt(x) < 700 || bedAt(x) > 3050 || k % 3 === 2) return;
    if (k % 3) bush(x + 2, 17 + rand() * 5, 0.65);
    else plumes(x + 3, [[0, 25 + rand() * 7]], 0.3);
  });

  // stacks of rock standing on the bottom, the further ones fainter
  for (const [share, tall, across, far] of [
    [0.24, 210, 46, 0.62],
    [0.86, 165, 58, 0.5],
    [0.98, 250, 60, 0.2],
  ]) {
    const x = foot + wide * share,
      y = rim(x) + 14,
      seed = Math.round(share * 100);
    put(far > 0.3 ? back : front, x, y - tall / 2, tall * 0.6 + across, (c) =>
      stack(c, 1, x, y, tall, across, blend(blend(rockAt(y), LIGHT, 0.05), waterAt(y), far), 0.8 - far, rng(seed)),
    );
  }
  // the garden
  boulder(foot + wide * 0.12, 17);
  plumes(foot + wide * 0.2, [[0, 40], [21, 27]]);
  plumes(foot + wide * 0.43, [[0, 34], [-20, 23], [24, 46], [46, 28]]);
  boulder(foot + wide * 0.6, 22);
  boulder(foot + wide * 0.655, 12);
  plumes(foot + wide * 0.76, [[0, 44], [-22, 28], [21, 24]]);
  const ice = foot + wide * 0.33;
  put(front, ice, rim(ice), 24, (c) => {
    c.save();
    c.translate(ice, rim(ice) + 3);
    c.rotate(0.15);
    c.globalAlpha = 0.6;
    iceLump(c, 11, waterAt(LOW));
    c.restore();
  });
  return { back, face, front, live };
}

/* ----- drawing ----- */
const once = (make) => {
  let made;
  return () => (made ??= make());
};
// An iceberg, with a little of it out of the water and a great foot under it. The water comes to a
// seventh of the way down. It is painted small, so that stretching it puts it out of focus.
const berg = once(() =>
  painting(150, 280, (c) => {
    const ice = "#b4dcea",
      top = [[18, 40], [30, 22], [44, 17], [58, 3], [74, 9], [88, 20], [112, 25], [130, 40]],
      foot = [[142, 58], [136, 96], [121, 124], [116, 168], [98, 204], [88, 252], [76, 276], [60, 246], [52, 196], [34, 160], [28, 112], [10, 84], [6, 56]];
    form(c, fade(c, 0, 0, 0, 40, [0, "#c3d8e6"], [1, "#86a8c4"]), top, () => {
      shape(c, veil("#5f83a8", 0.4), [58, 3], [66, 24], [60, 41], [131, 41], [112, 20], [74, 5]);
    });
    form(
      c,
      fade(c, 0, 40, 0, 276, [0, veil(ice, 0.42)], [0.5, veil(blend(WATER[0], ice, 0.35), 0.3)], [1, veil(blend(WATER[0], ice, 0.2), 0.06)]),
      [[18, 40], [130, 40], ...foot],
      () => {
        shape(c, veil(LIGHT, 0.07), [18, 40], [52, 40], [64, 120], [58, 190], [76, 280], [0, 280], [0, 40]);
        shape(c, veil(WATER[1], 0.22), [92, 40], [104, 92], [88, 150], [90, 210], [76, 280], [150, 280], [150, 40]);
      },
    );
  }),
);
// Stacks a long way off, rising from the bottom
const spires = once(() =>
  painting(170, 330, (c) => {
    const rand = rng(12),
      tint = blend(WATER[1], "#31558a", 0.4);
    for (const [x, top, half] of [[62, 10, 50], [128, 120, 40]]) {
      const left = [],
        right = [];
      // narrow at the top, and stepped where the frost has split them
      for (let k = 0; k < 12; k++) {
        const v = k / 11,
          y = top + (330 - top) * v + rand() * 8,
          out = half * v ** 0.75;
        left.push([x - out - rand() * 4, y], [x - out - 4 - rand() * 3, y + 4]);
        right.unshift([x + out + 5, y + 9], [x + 2 + out + rand() * 3, y + 5]);
      }
      form(c, fade(c, 0, top, 0, 330, [0, veil(tint, 0.36)], [0.6, veil(tint, 0.24)], [1, veil(tint, 0.04)]), [...left, ...right]);
    }
  }),
);
function auroraFar(c, sy, t, off) {
  if (calm) t = 0;
  for (const [q, wide, slide] of [
    [0.8, 210, 0.16],
    [1.5, 130, 0.12],
  ]) {
    const x = W * q - off * slide - wide / 2,
      tall = wide * 1.9,
      y = sy - tall / 7 + Math.sin(t * 0.3 + q) * 1.2;
    if (y + tall > 0 && x < W && x + wide > 0) c.drawImage(berg(), x, y, wide, tall);
  }
  const wide = Math.max(250, W * 0.55),
    y = SURF + 1560 - G.cam * 0.82;
  if (y < H) c.drawImage(spires(), W * 0.56 - off * 0.16, y, wide, 1270);
}
// Crystals of ice, turning as they sink
function crystals(c, sy, t, off) {
  c.strokeStyle = "#dff6ff";
  c.lineWidth = 0.9;
  c.lineCap = "round";
  const n = W + 40,
    m = H + 40;
  for (let k = 0; k < 15; k++) {
    const x = ((((k * 131.3 + Math.sin(t * 0.3 + k) * 10 - off * 0.9) % n) + n) % n) - 20,
      y = ((((k * 223.7 + t * (4 + (k % 3)) - G.cam * 0.95) % m) + m) % m) - 20,
      r = 2 + (k % 3) * 0.7;
    if (y < sy + 12) continue;
    c.globalAlpha = 0.16 + 0.3 * Math.abs(Math.sin(t * 0.6 + k * 1.9));
    c.beginPath();
    for (let j = 0; j < 3; j++) {
      const a = t * 0.2 + k + (j / 3) * Math.PI;
      c.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
      c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    c.stroke();
  }
  c.globalAlpha = 1;
}
const sound = seabed({
  rim,
  rimBack,
  rockAt,
  backAt: (y) => blend(rockAt(y), waterAt(y), 0.55),
  plan,
  depth: LOW,
  into: 1000,
  tall: 270,
  edges: [0.12, 0.05],
});
function auroraWall(c, sy, t, off) {
  if (calm) t = 0;
  crystals(c, sy, t, off);
  const { live, x0, y0 } = sound.draw(c, sy, off);
  for (const o of live) {
    const x = o.x + x0,
      y = o.y + y0;
    if (x < -80 || x > W + 80 || y < -20 || y > H + 170) continue;
    if (o.kind === "kelp") frond(c, 1, t, x, y, o.tall, o.color, waterAt(o.y), o.k);
    else {
      // the colours of the sky go over them from one side to the other
      const sweep = 0.5 + 0.5 * Math.sin(t * 0.5 - o.x * 0.021),
        lit = sweep ** 2 * clamp(o.y / 1600, 0.15, 1),
        sky = SKY[Math.floor(((o.x * 0.013) % 3) + 3) % 3],
        r = 14 + o.high * 0.5;
      c.save();
      c.translate(x, y);
      c.rotate(o.a);
      c.globalAlpha = 0.12 + lit * 0.5;
      c.drawImage(spark(sky), -r, -o.high - r * 1.1, r * 2, r * 2);
      c.globalAlpha = 1;
      plume(c, 1, t, 0, 0, o.high, blend(o.color, sky, 0.1 + lit * 0.5), waterAt(o.y), o.k);
      c.restore();
    }
    // a hump of rock over its foot
    oval(c, x - Math.sin(o.a) * 4, y + 3, 8, 4.5, rockAt(o.y), o.a);
  }
}

// what anything lying here needs to know of it
const auroraGround = { rim, steep, tone };

export { auroraGround, auroraFar, auroraWall };

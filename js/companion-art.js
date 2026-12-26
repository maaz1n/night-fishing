import { TAU, clamp, lerp } from "./util.js";

/* ---------- The animal in the bow ---------- */
/* A pose is a handful of numbers, eased from one to the next in companion.js. Each animal makes
   what it can of them.
   dir: which way it sits, 1 for the bow
   look, tip: where the head points, -1 to 1 from left to right and from up to down
   lift: stood or stretched up. low: crouched, or curled up asleep
   eye: how far open. ears: laid back, or for the duck, how far the head is on one side
   wag: anything quick, like a tail, wings or hops. puff: fluffed up
   act: its own habit. The cat washes, the duck preens, the owl looks right behind it, the otter
     has a pebble and the frog fills its throat. roll: over on its back */
const REST = {
  dir: 1, look: 0, tip: 0, lift: 0, low: 0, eye: 1, ears: 0, wag: 0, puff: 0, act: 0, roll: 0,
};
const INK = "#1a1d38";

/* ----- brushes ----- */
const oval = (c, x, y, rx, ry, color, turn = 0) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), turn, 0, TAU);
  c.fill();
};
const poly = (c, color, start, ...to) => {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(...start);
  for (const p of to) p.length > 2 ? c.quadraticCurveTo(...p) : c.lineTo(...p);
  c.fill();
};
const limb = (c, color, width, start, ...to) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  c.moveTo(...start);
  for (const p of to) p.length > 2 ? c.quadraticCurveTo(...p) : c.lineTo(...p);
  c.stroke();
};
// an eye, or the line it leaves when it is shut
function eye(c, x, y, rx, ry, open, color = INK) {
  if (open > 0.3) oval(c, x, y, rx, ry * open, color);
  else limb(c, color, 0.9, [x - rx * 1.4, y - 0.2], [x, y + 1.1, x + rx * 1.4, y - 0.2]);
}

/* ----- the animals ----- */
// Each stands on 0, 0 and faces right. The rail hides anything below about -2
function cat(c, t, p) {
  const fur = "#e29a52",
    dark = "#c67c3a",
    sway = Math.sin(t * 1.3) * 3 + Math.sin(t * 9) * 3.5 * p.wag,
    breath = Math.sin(t * 1.6) * 0.35,
    hx = 2 + p.look * 3 + p.low * 4.5,
    hy = -13 - p.lift * 4 + p.low * 5.5 + p.tip * 2 - p.puff;
  // the tail comes round its paws when it is curled up
  limb(
    c, fur, 3,
    [-7, 1 - p.low * 4],
    [lerp(-17, -15, p.low), lerp(1 + sway, -9, p.low), lerp(-14, -5, p.low), lerp(-8 + sway - p.lift * 5, -3.5, p.low)],
  );
  oval(c, -1, -2 - p.low * 2, 8 + p.low * 3, 8.5 - p.low * 2.6 + p.lift * 3 + breath, fur);
  for (const x of [-5, -1.6]) limb(c, dark, 1.4, [x, -9 + p.low * 2.6 - p.lift * 2], [x - 0.8, -5.5 + p.low]);
  c.save();
  c.translate(hx, hy);
  c.rotate(p.act * 0.22 - p.puff * 0.2);
  for (const s of [-1, 1]) {
    const x = 0.2 + s * 3.2;
    poly(c, fur, [x - 2.6, -2.4], [x + s * (1.4 + p.ears * 3.2), lerp(-10, -4.6, p.ears)], [x + 2.6, -2.4]);
  }
  oval(c, 0, 0, 6, 5.8, fur);
  limb(c, dark, 1.2, [0.6, -5.2], [0.8, -3.2]);
  const ex = 1.2 + p.look * 1.4;
  oval(c, ex + 0.4, 2, 2.6, 1.7, "#f6d9b4");
  oval(c, ex + 0.5, 1.1, 0.8, 0.55, "#a8544a");
  const open = p.eye * (t % 4.7 < 0.15 ? 0.2 : 1);
  eye(c, ex - 2.3, -1, 0.95, 1.4, open);
  eye(c, ex + 2.6, -1, 0.95, 1.4, open);
  c.restore();
  // washing a paw
  if (p.act > 0.05) {
    const k = clamp(p.act, 0, 1),
      y = hy + 3 + Math.sin(t * 6) * 1.8;
    limb(c, fur, 3.2, [4, -4], [9 * k + 2, -5, lerp(5, hx + 5, k), lerp(-3, y, k)]);
  }
}

function duck(c, t, p) {
  const white = "#e8edf5",
    shade = "#c3cddd",
    back = clamp(Math.max(p.low, p.act), 0, 1),
    waggle = Math.sin(t * 17) * 2.6 * p.puff,
    flap = p.wag * (0.55 + 0.45 * Math.sin(t * 19)),
    y0 = -p.lift * 2,
    // the head turns right round to reach its own feathers
    hx = lerp(5 + p.look * 1.6, -1.5, back),
    hy = lerp(-10 - p.lift * 6 + p.tip * 2, p.act > p.low ? -8.6 + Math.sin(t * 8) * 0.9 : -8, back) + Math.sin(t * 1.7) * 0.8 * (1 - back);
  poly(c, white, [-10, -2 + y0], [-16, -8 + y0 + waggle], [-8, -7 + y0]);
  oval(c, -2, -1.6 + y0, 10, 6.5 + p.puff * 0.8, white, -0.1 - p.lift * 0.16);
  limb(c, white, 5, [4, -4 + y0], [hx, hy + 2]);
  c.save();
  c.translate(hx, hy);
  c.scale(back > 0.5 ? -1 : 1, 1);
  c.rotate(p.ears * 0.55 + p.tip * 0.25);
  poly(c, "#f0a94e", [4, -1.6], [11, 0.9], [4, 2.4]);
  oval(c, 0, 0, 5, 5, "#3f8f78");
  eye(c, 1.6, -1.4, 1, 1.1, p.eye * (t % 5.1 < 0.15 ? 0.2 : 1));
  c.restore();
  // the wing lies along its side, over the beak when it is tucked in
  c.save();
  c.translate(1, -4.5 + y0);
  c.rotate(flap * 1.35 - 0.06);
  poly(c, shade, [0, 0], [-5, -4.5 - flap * 4, -12 - flap * 4, 0.5], [-5, 4.4, 0, 0]);
  c.restore();
}

function owl(c, t, p) {
  const feather = "#7a6a86",
    bob = Math.sin(t * 1.2) * 0.4,
    fat = 1 + p.puff * 0.22 + p.low * 0.1,
    hy = -17 + bob - p.lift * 3.4 + p.low * 3 + p.tip * 1.4,
    // the face goes round the head, and out of sight behind it
    turn = p.look * 0.75 + p.act * 2.7;
  c.save();
  c.scale(fat, 1);
  oval(c, 0, -5 - p.lift, 8.5, 11 + p.lift * 1.5, feather);
  oval(c, 1 + p.look, -2, 5, 7.5, "#c9bcd0");
  for (const [x, y] of [[-1, -5], [2.6, -5.6], [0.8, -2.8]]) limb(c, "#a394b0", 0.9, [x - 1, y], [x, y + 1.1, x + 1, y]);
  limb(c, "#665773", 3.2, [-6.6, -9 - p.lift], [-8.6, -4, -6.2, 0]);
  c.restore();
  c.save();
  c.translate(0, hy);
  oval(c, 0, 0, 8.2 + p.puff * 1.1, 8.2 + p.puff * 0.5, feather);
  const tuft = lerp(-11, -6.4, p.ears);
  poly(c, feather, [-7, -3], [-6.5 - p.ears * 2.4, tuft], [-1, -7], [1, -7], [6.5 + p.ears * 2.4, tuft], [7, -3]);
  const open = p.eye * (t % 5.3 < 0.16 ? 0.15 : 1);
  for (const s of [-1, 1]) {
    const a = turn + s * 0.46,
      k = Math.cos(a);
    if (k < 0.12) continue;
    const x = Math.sin(a) * 7.3,
      r = 3.4 * Math.min(1.14, 0.9 + p.eye * 0.1);
    if (open > 0.3) {
      c.save();
      oval(c, x, -0.5, r * Math.sqrt(k), r, "#fff3cf");
      c.clip();
      oval(c, x + p.look * 0.8, -0.5 + p.tip, 1.8 * k, 1.9 * Math.min(1.25, open), INK);
      // a lid comes down as it narrows them
      if (open < 0.9) {
        c.fillStyle = "#928199";
        c.fillRect(x - r, -0.5 - r, r * 2, r * (1.7 - open * 1.7));
      }
      c.restore();
    } else {
      oval(c, x, -0.5, r * Math.sqrt(k), r, "#928199");
      eye(c, x, 0.2, 1.7 * k, 1, 0);
    }
  }
  if (Math.cos(turn) > 0.1) {
    const x = Math.sin(turn) * 8.4;
    poly(c, "#e0a04e", [x - 1.6, 1.5], [x + 1.6, 1.5], [x + p.look * 0.3, 5]);
  } else for (const [x, y] of [[-3, -2.4], [2, -2.8], [-0.6, 0.6], [4, 0.9], [-4.6, 1.8]]) limb(c, "#a394b0", 0.9, [x - 1.1, y], [x, y + 1.2, x + 1.1, y]);
  c.restore();
}

function otter(c, t, p) {
  const fur = "#96694a",
    dark = "#74503a",
    pale = "#e3c49b",
    up = p.lift,
    wig = Math.sin(t * 13) * 1.8 * p.wag,
    breath = Math.sin(t * 1.5) * 0.3,
    // the hips stay put, and the neck goes from along the rail to straight up
    hip = [lerp(-9, -3, up), -4.5],
    mid = [lerp(-1, -4.5, up) + wig, lerp(-6.5, -10, up) - breath - wig * 0.3],
    neck = [lerp(8, 0.5, up) - p.low * 1.5, lerp(-6.5, -19, up) + p.tip * 1.4 * (1 - up)],
    head = [neck[0] + lerp(3.5, 1.4, up) + p.look * 1.6, neck[1] - lerp(3.6, 3.8, up) + p.tip * 1.6 + p.low * 2.8 + p.roll * 1.6];
  limb(c, dark, 3.6, [hip[0] - 2, hip[1] + 1], [hip[0] - 8, -2.5 - up, hip[0] - 11, -6 - Math.sin(t * 1.1) * 1.2 - wig]);
  limb(c, fur, 9.6, hip, [...mid, ...neck]);
  // its pale front, which is on top when it lies on its back
  const f = [lerp(1.6, 2.6, up), lerp(1.6, 0, up) - p.roll * 4];
  if (up > 0.3 || p.roll > 0.05) {
    c.save();
    c.globalAlpha *= clamp(Math.max((up - 0.3) * 2, p.roll), 0, 1);
    limb(c, pale, 4.6, [hip[0] + f[0], hip[1] + f[1]], [mid[0] + f[0], mid[1] + f[1], neck[0] + f[0] * 0.6, neck[1] + f[1] + 2 * up]);
    c.restore();
  }
  const pebble = clamp(p.act, 0, 1),
    chest = [lerp(neck[0] - 1, neck[0] + 5, up), neck[1] + lerp(-3, 5.5, up)];
  if (p.roll > 0.05)
    // four paws in the rain
    for (const [x, k] of [[-10, 0], [-7, 2], [1, 1], [4, 3]])
      limb(c, dark, 2.6, [x, -8], [x + Math.sin(t * 5 + k) * 1.6 * p.wag, -8 - 4.6 * p.roll]);
  c.save();
  c.translate(...head);
  c.rotate(p.tip * 0.25 - p.roll * 0.5);
  for (const x of [-3.6, 2.2]) oval(c, x, -4 + p.ears * 1.2, 1.6, 1.5, dark);
  oval(c, 0, 0, 5.8, 5, fur);
  const ex = 1.6 + p.look * 0.9;
  oval(c, ex + 1, 1.8, 3.5, 2.5, pale);
  oval(c, ex + 2, 0.5, 1.4, 0.95, INK);
  for (const y of [1.6, 2.8]) limb(c, "#fff3dc", 0.45, [ex + 1.6, y], [ex + lerp(6.4, -4, p.ears), y + (y - 2)]);
  const open = p.eye * (t % 4.1 < 0.14 ? 0.2 : 1);
  eye(c, ex - 2.7, -1.2, 0.95, 1.15, open);
  eye(c, ex + 1.9, -1.6, 0.95, 1.15, open);
  c.restore();
  // paws together, over the pebble if it has one
  if (p.roll < 0.5 && (up > 0.4 || pebble > 0.05)) {
    const [x, y] = [chest[0] + (1 - up) * 7.5, chest[1] + (1 - up) * 1.4],
      r = Math.sin(t * 4.2) * pebble;
    for (const s of [-1, 1])
      limb(c, dark, 2.7, [neck[0] + s * 1.5, neck[1] + lerp(2, 4, up)], [x + s * 1.2 + r * s, y + s * r * 0.9]);
    if (pebble > 0.3) oval(c, x + 1.4 + r, y - 2.4, 2.1, 1.8, "#c9d3de", r);
  }
}

function frog(c, t, p) {
  const skin = "#7dba62",
    dark = "#5a9650",
    pale = "#e2efb4",
    hop = Math.abs(Math.sin(t * 6)) * 8 * p.wag,
    gulp = Math.sin(t * 3.1) * 0.35,
    sit = p.lift * 0.42 - p.low * 0.1;
  c.save();
  c.translate(0, -hop - p.lift * 2.4 + p.low * 1.2);
  // the back legs trail when it is in the air
  limb(c, dark, 3.2, [-5, -4], [-10, -8 + hop * 0.6, -8.5 - hop * 0.3, -1 + hop * 0.4]);
  c.save();
  c.rotate(-sit);
  oval(c, -0.5, -5, 8.6, 5.8 - p.low * 0.8, skin);
  oval(c, 2.6, -3, 5.4, 3.6, pale);
  c.restore();
  const hx = 2.6 + p.look * 1.8 - p.lift,
    hy = -9 - p.lift * 3.6 + p.low * 1.6 + p.tip * 1.4,
    sac = clamp(p.act, 0, 1.2) * (0.72 + 0.28 * Math.sin(t * 15));
  oval(c, hx + 1.6, hy + 3.4 + sac * 1.4, 3.6 + gulp + sac * 2.8, 2.4 + gulp + sac * 3.4, pale);
  oval(c, hx, hy, 6.4, 4.4, skin);
  for (const x of [-3.4, 3.4]) {
    oval(c, hx + x, hy - 3.7, 2.7, 2.7, skin);
    const open = p.eye * (t % 3.9 < 0.16 ? 0.2 : 1);
    if (open > 0.3) {
      oval(c, hx + x + 0.3, hy - 3.9, 1.95, 1.95 * Math.min(1.1, open), "#ffe9a6");
      oval(c, hx + x + 0.4 + p.look * 0.6, hy - 3.8 + p.tip * 0.5, 1.15, 1.25 * Math.min(1, open), INK);
    } else eye(c, hx + x, hy - 3.6, 1.2, 1, 0, "#33593a");
  }
  limb(c, dark, 0.9, [hx - 3.4, hy + 0.7], [hx + 1.6, hy + 2.7, hx + 5.4, hy + 0.3]);
  // front legs
  for (const x of [2, 5.4]) limb(c, dark, 2.3, [x, -3.6 - p.lift * 1.4], [x + 0.9, 0.6 + p.lift * 2.4 + hop * 0.2]);
  c.restore();
}

const ANIMALS = { cat, duck, owl, otter, frog };
// c is the boat's own space. Nothing is drawn for an empty bow
function drawCompanion(c, id, t, pose = REST) {
  const draw = ANIMALS[id];
  if (!draw) return;
  const way = pose.dir < 0 ? -1 : 1;
  c.save();
  c.translate(50, -13);
  // it turns round quickly, and is never as thin as paper on the way
  c.scale(way * Math.max(0.6, Math.abs(pose.dir)), 1);
  draw(c, t, way < 0 ? { ...pose, look: -pose.look } : pose);
  c.restore();
}

export { REST, ANIMALS, drawCompanion };

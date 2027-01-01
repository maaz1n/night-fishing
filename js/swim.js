import { calm, clamp, rng, TAU } from "./util.js";
import { mouth } from "./fish.js";
import { schooling } from "./visitors.js";

/* ---------- How the residents of an exhibit get about ---------- */
// What is going on in one exhibit between frames: where everyone is, the food in the water, and
// which fish was picked.
export const newLife = () => ({
  food: [],
  drops: 0, // how many handfuls so far
  time: 0,
  pick: 0,
  hello: null, // the last tap on a fish
  nooks: [], // where there is something to look like, as parts of the width and height. See hiding.js
  people: 0, // visitors at the glass
  visitors: [], // where each of them was last drawn
  w: 0,
  h: 0,
  clock: 0,
  left: 0,
  fish: new Map(),
  schools: new Map(),
});
// A handful is this many pieces. They lie on the sand for a while before they are gone.
const HANDFUL = 14,
  ON_SAND = 6;
// With reduced motion food just hangs in the water for this long, in seconds.
export const MEAL = 6;
// Places are parts of the width and height, so food keeps its place in a bigger window. In a tank
// `wide` screens across, a handful still covers as much of the screen.
export function dropFood(life, x = 0.5, y = 0.05, wide = 1) {
  const rand = luck(++life.drops * 31);
  for (let k = 0; k < HANDFUL; k++)
    life.food.push({
      x: clamp(x + ((rand() - 0.5) * 0.17) / wide, 0.02, 0.98),
      y: clamp(y + rand() * 0.05, 0.02, 0.88),
      floor: 0.9 + rand() * 0.03,
      fall: 0.05 + rand() * 0.045, // tank sizes a second
      sway: rand() * TAU,
      landed: 0,
      at: null,
      gone: false,
    });
  // A tank only holds so much. The oldest crumbs go first.
  for (const crumb of life.food.splice(0, Math.max(0, life.food.length - HANDFUL * 3)))
    crumb.gone = true;
}
// Somebody tapped a fish, x across the tank.
export function greet(life, p, x) {
  life.pick = p.uid;
  life.hello = { x };
}
// Where each visitor stands, across the tank
export const standing = (j) => 0.1 + 0.8 * ((j * 0.37 + 0.06) % 1);

// What a personality changes. pace is how fast it swims and rest how long it stops. For a meal,
// late is how long it takes to notice and shares how little it minds others at the same piece.
const NATURES = {
  Curious: { pace: 1, rest: 1, late: 0.05, shares: 0.35 },
  Dreamy: { pace: 0.8, rest: 1.9, late: 1.1, shares: 0.35 },
  Playful: { pace: 1.4, rest: 0.8, late: 0.25, shares: 0.05 },
  Shy: { pace: 0.7, rest: 1.6, late: 2, shares: 0.8 },
};

// Movement runs in even steps, so it is the same at any frame rate. After a long gap everyone
// carries on from where they were.
const STEP = 1 / 60,
  CATCH_UP = 0.25;

// speed is in tank sizes a second, agility how fast it gets going and stops, band the depths it
// keeps to and rest how long it stops between trips. spin is how fast it turns round, and tilt how
// far it leans, in radians.
const STYLES = {
  fish: {
    spin: 7,
    tilt: 0.38,
    move: "glide",
    speed: 0.115,
    agility: 2.4,
    band: [0.1, 0.86],
    rest: [0.5, 3.2],
  },
  ray: {
    spin: 3.2,
    tilt: 0.24,
    move: "glide",
    speed: 0.08,
    agility: 0.9,
    band: [0.15, 0.85],
    rest: [0, 0.6],
  },
  eel: {
    spin: 4.5,
    tilt: 0.3,
    move: "glide",
    speed: 0.065,
    agility: 1.2,
    band: [0.5, 0.95],
    rest: [1, 4],
    weave: 0.5,
  },
  turtle: {
    spin: 3.6,
    tilt: 0.3,
    move: "glide",
    speed: 0.065,
    agility: 1.3,
    band: [0.3, 0.85],
    rest: [0.5, 2.5],
  },
  pony: {
    spin: 3.4,
    tilt: 0.08,
    move: "glide",
    speed: 0.025,
    agility: 1.5,
    band: [0.35, 0.9],
    rest: [2, 6],
    near: 0.14,
  },
  // Slow, with long stops wherever it is hiding
  nothing: {
    spin: 5,
    tilt: 0.3,
    move: "glide",
    speed: 0.08,
    agility: 1.8,
    band: [0.15, 0.88],
    rest: [8, 15],
  },
  // Slow and heavy. It does not move over for anybody.
  gotaway: {
    spin: 5,
    tilt: 0.22,
    move: "glide",
    speed: 0.05,
    agility: 1.1,
    band: [0.35, 0.86],
    rest: [2, 7],
    grand: true,
  },
  jelly: {
    tilt: 0.2,
    move: "pulse",
    speed: 0.02,
    agility: 1.6,
    band: [0.08, 0.8],
    rest: [0, 0],
    front: true,
  },
  squid: {
    spin: 5,
    tilt: 0.35,
    move: "jet",
    speed: 0.2,
    agility: 1.1,
    band: [0.1, 0.8],
    rest: [0.8, 3],
  },
  naut: {
    spin: 4,
    tilt: 0.2,
    move: "jet",
    speed: 0.12,
    agility: 1.2,
    band: [0.25, 0.9],
    rest: [1, 4],
  },
  octo: {
    tilt: 0.3,
    move: "jet",
    speed: 0.15,
    agility: 1.2,
    band: [0.35, 0.95],
    rest: [5, 11],
    front: true,
  },
  crab: {
    tilt: 0,
    move: "crawl",
    speed: 0.15,
    agility: 7,
    rest: [1.5, 5],
    front: true,
    hop: 0,
    foot: 0.28,
  },
  flounder: {
    spin: 4,
    tilt: 0.22,
    move: "crawl",
    speed: 0.13,
    agility: 2.6,
    rest: [4, 10],
    hop: 0.07,
    foot: 0.25,
  },
  goby: {
    spin: 8,
    tilt: 0.3,
    move: "crawl",
    speed: 0.17,
    agility: 6,
    rest: [1, 4.5],
    hop: 0.035,
    foot: 0.2,
  },
};
export const styleOf = (f) =>
  STYLES[["goby", "nothing", "gotaway"].includes(f.id) ? f.id : f.form === "ray" && f.o.flat ? "flounder" : f.form] ||
  STYLES.fish;
// Half the height of a drawing, for a length of one
const TALL = { jelly: 0.42, pony: 0.48, octo: 0.44, naut: 0.38, turtle: 0.32, ray: 0.3 };
export const half = (f) =>
  f.form === "fish" ? f.o.h + 0.09 : TALL[f.form] || { eel: 0.14, squid: 0.18 }[f.form] || 0.28;
const GROUND = 0.93;

const between = (rand, [a, b]) => a + rand() * (b - a);
// Every fish and every school has its own luck, so one leaving changes nothing for the others.
const luck = (n) => {
  const rand = rng(Math.imul(n + 11, 7919));
  rand();
  rand();
  return rand;
};

// Move everyone on to `time` and say where they are. bodies: { p, f, length }. The first body to
// arrive finds a free spot; later ones never push anybody out of theirs.
// `seen` is how much of the width fits on the screen. A wide tank gives more room, not more speed.
export function swim(life, bodies, w, h, time, still = calm, seen = w) {
  if (life.w && (life.w !== w || life.h !== h)) {
    // The same exhibit in a bigger or smaller window
    const sx = w / life.w,
      sy = h / life.h;
    // Fish that hold still cannot make room for each other in a new shape, so they start afresh.
    if (still && Math.max(sx, sy, 1 / sx, 1 / sy) > 1.25) {
      life.fish.clear();
      life.schools.clear();
    }
    for (const s of life.fish.values()) {
      s.x *= sx;
      s.y *= sy;
      s.vx *= sx;
      s.vy *= sy;
      s.from *= sx;
      if (s.goal) s.goal = { ...s.goal, x: s.goal.x * sx, y: s.goal.y * sy };
    }
    for (const g of life.schools.values()) {
      g.x *= sx;
      g.y *= sy;
    }
  }
  life.w = w;
  life.h = h;
  const size = Math.sqrt(seen * h);
  const here = new Set(bodies.map((b) => b.p.uid));
  for (const uid of life.fish.keys()) if (!here.has(uid)) life.fish.delete(uid);
  const kinds = new Map();
  for (const { p } of bodies) if (schooling(p.id)) kinds.set(p.id, (kinds.get(p.id) || 0) + 1);
  for (const id of life.schools.keys()) if (!(kinds.get(id) > 1)) life.schools.delete(id);

  const all = [],
    fresh = [];
  for (const { p, f, length } of bodies) {
    let s = life.fish.get(p.uid);
    if (!s) {
      const rand = luck(p.uid);
      s = {
        rand,
        ox: rand() * 2 - 1,
        oy: rand() * 2 - 1,
        // Small ones pass in front of large ones, and nobody changes places.
        layer: rand() * 30 - f.px,
        beat: rand() * 9,
        // Blinking and breathing have a luck of their own, so they never change where it swims.
        habit: luck(p.uid + 5000),
        chew: 0,
        appetite: 0,
        meal: 0,
        target: null,
        near: 0,
        play: 0,
        spun: 0,
        tilt: 0,
        power: 0,
        blink: life.clock + rand() * 6,
        gulp: life.clock + rand() * 4,
        way: rand() < 0.5 ? -1 : 1,
        vx: 0,
        vy: 0,
        goal: null,
        until: life.clock + rand() * 1.5,
        jet: 0,
        trip: 0,
        from: 0,
      };
      fresh.push(s);
    }
    s.p = p;
    s.f = f;
    s.style = styleOf(f);
    s.length = length;
    s.tall = half(f) * length;
    s.spin = (s.style.spin || 1) * Math.min(1, (70 / f.px) ** 0.4);
    s.bottom = s.style.move === "crawl";
    s.nature = NATURES[p.personality] || NATURES.Curious;
    s.pace = s.nature.pace;
    s.picked = p.uid === life.pick;
    // Where the middle of it can go
    const side = length / 2 + w * 0.012;
    s.x0 = Math.min(w / 2, side);
    s.x1 = w - s.x0;
    if (s.bottom) s.y0 = s.y1 = h * GROUND - s.style.foot * length;
    else {
      s.y0 = Math.min(h * 0.45, s.tall + h * 0.03);
      s.y1 = Math.max(s.y0, h * 0.88 - s.tall);
      const shy = p.personality === "Shy" ? 0.12 : 0,
        [top, low] = s.style.band;
      s.top = s.y0 + (s.y1 - s.y0) * Math.min(low, top + shy);
      s.low = s.y0 + (s.y1 - s.y0) * low;
    }
    s.school = null;
    all.push(s);
  }

  // Schools of one species travel together.
  for (const [id, n] of kinds) {
    if (n < 2) continue;
    const members = all.filter((s) => s.p.id === id);
    let g = life.schools.get(id);
    if (!g) {
      const rand = luck([...id].reduce((sum, ch) => sum * 31 + ch.charCodeAt(0), 7) | 0);
      g = { rand, x: w * (0.3 + 0.4 * rand()), y: h * (0.25 + 0.4 * rand()), at: 0, until: 0 };
      g.until = life.clock + 1 + rand() * 2;
      life.schools.set(id, g);
    }
    g.members = members;
    const reach = Math.sqrt(n) * members[0].length;
    g.rx = Math.min(w * 0.24, reach * 0.62);
    g.ry = Math.min(h * 0.2, reach * 0.34);
    for (const s of members) {
      s.school = g;
      s.pace = 1;
    }
  }

  // Newcomers take the emptiest of a handful of spots, the largest first.
  fresh.sort((a, b) => b.length - a.length);
  const placed = all.filter((s) => !fresh.includes(s));
  for (const s of fresh) {
    const g = s.school;
    let best = -1;
    for (let k = 0; k < 40; k++) {
      let x = s.x0 + (s.x1 - s.x0) * s.rand(),
        y = s.bottom ? s.y1 : s.top + (s.low - s.top) * s.rand();
      if (g) {
        x = clamp(g.x + (s.rand() * 2 - 1) * g.rx * 1.2, s.x0, s.x1);
        y = clamp(g.y + (s.rand() * 2 - 1) * g.ry * 1.2, s.y0, s.y1);
      }
      const free = Math.min(2, ...placed.map((o) => apart(s, o, x - o.x, y - o.y)));
      if (free > best) {
        best = free;
        s.x = x;
        s.y = y;
        // Its place in the school is where it started.
        if (g) {
          s.ox = clamp((x - g.x) / g.rx, -1.2, 1.2);
          s.oy = clamp((y - g.y) / g.ry, -1.2, 1.2);
        }
      }
    }
    if (s.f.hides && life.nooks.length) Object.assign(s, hide(s, w, h, life));
    s.from = s.x;
    if (g) s.way = g.x < w / 2 ? 1 : -1;
    if (s.style.front) s.way = 1;
    s.angle = s.rear = s.way > 0 ? 0 : Math.PI;
    placed.push(s);
    life.fish.set(s.p.uid, s);
  }
  for (const s of all) {
    s.x = clamp(s.x, s.x0, s.x1);
    s.y = clamp(s.y, s.bottom ? 0 : s.y0, s.y1);
  }

  const dt = clamp(time - life.time, 0, CATCH_UP);
  life.time = time;
  if (still) {
    life.left = 0;
    for (const crumb of life.food) crumb.at ??= time;
    life.food = life.food.filter((crumb) => time - crumb.at < MEAL);
  } else {
    life.left += dt;
    // The small slack keeps a rounding error from holding a step back until the next frame.
    while (life.left >= STEP - 1e-9) {
      life.left = Math.max(0, life.left - STEP);
      life.clock += STEP;
      step(life, all, size, w, h);
    }
  }
  return all
    .sort((a, b) => a.bottom - b.bottom || a.layer - b.layer || a.p.uid - b.p.uid)
    .map((s) => {
      // One that comes up to the glass looks a little bigger.
      const grown = 1 + 0.14 * s.near,
        side = Math.min(w / 2, s.x0 + (s.length * (grown - 1)) / 2),
        // Between two steps it keeps going the way it was.
        angle = s.angle + (s.spun || 0) * life.left;
      return {
        p: s.p,
        f: s.f,
        length: s.length * grown,
        bottom: s.bottom,
        face: Math.cos(angle),
        head: angle,
        tail: s.rear,
        beat: s.beat + (s.pulse || 0) * life.left,
        tilt: s.tilt,
        // Fish that hold still are drawn as they are in the sketchbook.
        pose: still
          ? null
          : {
              power: s.power,
              turn: Math.min(1, Math.abs(s.spun) / (s.spin * 1.16)),
              blink: moment(life.clock - s.blink, BLINK),
              gulp: moment(life.clock - s.gulp, GULP),
            },
        x: clamp(s.x + s.vx * life.left, side, w - side),
        y: clamp(s.y + s.vy * life.left, s.bottom ? 0 : s.y0, s.y1),
      };
    });
}

// How far apart two fish are, where less than one is too close
const apart = (a, b, dx, dy) =>
  Math.hypot(dx / ((a.length + b.length) * 0.6), dy / ((a.tall + b.tall) * 1.25));

function step(life, all, size, w, h) {
  const now = life.clock;
  sink(life, now, size, h);
  for (const g of life.schools.values()) lead(g, now, w, h, size);
  // Steer around each other, mostly up or down, the way passing fish do.
  for (const s of all) s.px = s.py = 0;
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i],
        b = all[j];
      const dx = a.x - b.x,
        dy = a.y - b.y,
        near = 1 - apart(a, b, dx, dy);
      if (near <= 0) continue;
      // They crowd in at a meal.
      const force = near * size * (a.feeding && b.feeding ? 0.16 : 0.4),
        up = (dy || (a.p.uid < b.p.uid ? -1 : 1)) / (a.tall + b.tall),
        along = (dx || (a.p.uid < b.p.uid ? -1 : 1)) / (a.length + b.length),
        long = Math.hypot(up, along);
      if (a.bottom === b.bottom) {
        a.px += (along / long) * force * (a.bottom ? 1 : 0.5);
        b.px -= (along / long) * force * (a.bottom ? 1 : 0.5);
      }
      if (!a.bottom) a.py += (b.bottom ? -1 : up / long) * force;
      if (!b.bottom) b.py -= (a.bottom ? 1 : up / long) * force;
    }
  for (const s of all) {
    const act = eats(s, life, now, size, w, h) ? feast : s.picked ? attend : MOVES[s.style.move];
    if (act !== s.act && (s.act === feast || s.act === attend || act === attend)) {
      // Look around for a moment before doing something else.
      s.goal = s.chase = null;
      s.dart = s.visit = false;
      s.until = now + 0.3 + s.rand() * 1.2;
    }
    s.act = act;
    s.feeding = act === feast;
    const [vx, vy, agility] = act(s, now, size, w, h, all, life);
    // The others make way for the one being looked at, and for a grand one.
    if (act === attend || s.style.grand) {
      s.px *= 0.2;
      s.py *= 0.2;
    }
    s.near += ((s.visit ? 1 : 0) - s.near) * (1 - Math.exp(-STEP * 1.5));
    const ease = 1 - Math.exp(-STEP * agility);
    s.vx += (vx + s.px - s.vx) * ease;
    s.vy += (vy + s.py - s.vy) * ease;
    s.x += s.vx * STEP;
    if (s.x < s.x0 || s.x > s.x1) {
      s.x = clamp(s.x, s.x0, s.x1);
      s.vx = 0;
    }
    if (s.bottom) {
      // Hops are an arc over the sand, however long the hop is.
      const way = s.goal ? s.goal.x - s.from : 0,
        done = way ? clamp((s.x - s.from) / way, 0, 1) : 0,
        lift = s.feeding ? 0 : Math.sin(done * Math.PI) * s.style.hop * h;
      s.vy = (s.y1 - lift - s.y) * 7;
      s.y += s.vy * STEP;
    } else {
      s.y += s.vy * STEP;
      if (s.y < s.y0 || s.y > s.y1) {
        s.y = clamp(s.y, s.y0, s.y1);
        s.vy = 0;
      }
    }
    carry(s, now, size);
    // Tails and legs keep time with the speed. A jellyfish swims to its own beat.
    const pace = Math.min(2, Math.hypot(s.vx, s.vy) / (size * s.style.speed));
    s.pulse =
      s.style.move === "pulse" ? 0.9 : s.style.front && s.bottom ? 0.04 + pace : 0.45 + 0.75 * pace;
    s.beat += STEP * s.pulse;
  }
}

// How long a blink and a gulp last, in seconds
const BLINK = 0.2,
  GULP = 0.4;
// Something that comes and goes once, from 0 up to 1 and back
const moment = (t, length) => (t > 0 && t < length ? Math.sin((t / length) * Math.PI) : 0);

// How closely the tail follows the head round
const FOLLOW = 0.6;
// How it holds itself: turning round, leaning into a climb or a dive, and how hard it works.
function carry(s, now, size) {
  const { style } = s,
    cruise = size * style.speed;
  // A turn starts gently, whips round and settles. Large fish take longer.
  if (!style.front) {
    s.spun +=
      ((s.way > 0 ? 0 : Math.PI) - s.angle) * s.spin * s.spin * STEP - 2 * s.spin * s.spun * STEP;
    s.angle += s.spun * STEP;
    // The tail comes round after the head.
    s.rear += (s.angle - s.rear) * (1 - Math.exp(-STEP * s.spin * FOLLOW));
  }
  // Those facing us lean the way they go. A squid goes backwards, so it leans the other way.
  const lean = style.front
    ? s.vx / cruise
    : ((s.act === MOVES.jet ? -1 : 1) * s.vy) / Math.max(Math.abs(s.vx), cruise * 0.6);
  s.tilt += (clamp(lean, -1, 1) * style.tilt - s.tilt) * (1 - Math.exp(-STEP * 3.5));
  const effort =
    style.move === "pulse" ? (s.rising ? 1 : 0.2) : Math.min(1.25, Math.hypot(s.vx, s.vy) / cruise);
  s.power += (effort - s.power) * (1 - Math.exp(-STEP * (effort > s.power ? 7 : 2.5)));
  if (now > s.blink + BLINK) s.blink = now + 2.5 + s.habit() * 6;
  // A slow breath now and then
  if (now > s.gulp + GULP) s.gulp = now + 1.5 + s.habit() * 4;
}

/* ---------- Food ---------- */
function sink(life, now, size, h) {
  for (const crumb of life.food) {
    if (crumb.landed) continue;
    crumb.y += ((crumb.fall * size) / h) * STEP;
    crumb.x = clamp(crumb.x + Math.sin(now * 2 + crumb.sway) * 0.012 * STEP, 0.02, 0.98);
    if (crumb.y >= crumb.floor) {
      crumb.y = crumb.floor;
      crumb.landed = now;
    }
  }
  life.food = life.food.filter((crumb) => {
    if (crumb.landed && now - crumb.landed > ON_SAND) crumb.gone = true;
    return !crumb.gone;
  });
}
// How solid a piece still looks, from 0 to 1
export const freshness = (life, crumb, still = calm) =>
  still
    ? clamp((MEAL - (life.time - (crumb.at ?? life.time))) / 1.5, 0, 1)
    : crumb.landed
      ? clamp((ON_SAND - (life.clock - crumb.landed)) / 1.5, 0, 1)
      : 1;

const reach = (s) => Math.max(8, s.length * (s.bottom || s.style.front ? 0.28 : 0.13));
// Those on the sand wait for what comes down to them. The others leave the sand alone.
const within = (s, crumb, h) =>
  s.bottom ? crumb.y > 0.6 : crumb.y * h < s.y1 + mouthOf(s)[1] * s.length + reach(s) * 0.7;
// Jellyfish and octopuses catch food with their arms.
const mouthOf = (s) => (["jelly", "octo"].includes(s.f.form) ? [0, 0.12] : mouth(s.f));

// Is there something for this one to eat, and has it noticed?
function eats(s, life, now, size, w, h) {
  if (!life.food.length) {
    s.target = null;
    return false;
  }
  if (s.meal !== life.drops) {
    // A new handful. Whoever is already at the table goes straight for it.
    s.meal = life.drops;
    s.appetite = clamp(Math.ceil(HANDFUL / life.fish.size) + 1, 1, 4);
    if (s.p.personality === "Dreamy") s.appetite = Math.max(1, s.appetite - 1);
    if (!s.feeding) s.notice = now + s.nature.late * (0.7 + 0.6 * s.habit());
  }
  if (!s.appetite || now < s.notice) return false;
  if (s.target?.gone || (s.target && !within(s, s.target, h))) s.target = null;
  if (!s.target || now > s.think) {
    s.think = now + 0.6;
    const others = new Map();
    for (const o of life.fish.values())
      if (o !== s && o.target) others.set(o.target, (others.get(o.target) || 0) + 1);
    let least = Infinity;
    s.target = null;
    for (const crumb of life.food) {
      const rivals = others.get(crumb) || 0;
      // One bitten a moment ago is still in the list.
      if (crumb.gone || rivals > 1 || !within(s, crumb, h)) continue;
      const far =
        Math.hypot(crumb.x * w - s.x, s.bottom ? 0 : crumb.y * h - s.y) +
        rivals * s.nature.shares * size;
      if (far < least) {
        least = far;
        s.target = crumb;
      }
    }
  }
  return !!s.target;
}

// Swim up to the chosen piece, mouth first, bite, and drift back for a moment.
function feast(s, now, size, w, h) {
  const crumb = s.target,
    [mx, my] = mouthOf(s);
  if (now < s.chew) return [s.style.front ? 0 : -s.way * size * 0.03, 0, 3];
  const x = crumb.x * w,
    y = crumb.y * h;
  if (!s.style.front) {
    const ahead = (x - s.x) * s.way;
    // Turn round for a piece behind it, or for one too close to the glass to reach backwards.
    const stuck = Math.abs(
      clamp(x - s.way * mx * s.length, s.x0, s.x1) + s.way * mx * s.length - x,
    );
    if (ahead < -s.length * 0.3 || (ahead < 0 && stuck > reach(s) * 0.8)) s.way = -s.way;
  }
  const lips = s.style.front ? 0 : Math.cos(s.angle) * mx * s.length,
    miss = Math.hypot(x - s.x - lips, s.bottom ? 0 : y - s.y - my * s.length);
  if (miss < reach(s) && (!s.bottom || y > s.y - s.tall)) {
    crumb.gone = true;
    s.target = null;
    s.appetite--;
    s.gulp = now - STEP;
    s.chew = now + 0.35 + s.habit() * 0.5;
    return [0, 0, 3];
  }
  s.goal = {
    x: clamp(x - (s.style.front ? 0 : s.way * mx * s.length), s.x0, s.x1),
    y: clamp(y - my * s.length, s.y0, s.y1),
  };
  const [vx, vy, agility] = seek(s, size, Math.max(0.09, Math.min(0.18, s.style.speed * 1.6)));
  // Keep up with it as it sinks.
  return [vx, vy + (crumb.landed || s.bottom ? 0 : crumb.fall * size), agility];
}

// Swim straight to the goal and slow down on arrival.
function seek(s, size, speed) {
  const dx = s.goal.x - s.x,
    dy = s.goal.y - s.y,
    d = Math.hypot(dx, dy) || 1,
    agility = Math.max(2, s.style.agility),
    go = Math.min(speed * size * Math.max(0.8, s.pace), d * agility * 0.45);
  return [(dx / d) * go, (dy / d) * go, agility];
}

/* ---------- Being looked at ---------- */
// The one whose placard is open turns to the finger, each in its own way, and stays close by.
function attend(s, now, size, w, h, all, life) {
  const { front } = s.style;
  if (s.hello !== life.hello) {
    s.hello = life.hello;
    s.met = now;
    s.blink = now + 0.35;
    s.goal = null;
    s.until = now + 7;
    const gap = life.hello ? life.hello.x * w - s.x : 0,
      to = Math.sign(gap) || 1;
    // Tapped right in the middle there is no side to turn to, so it just turns round.
    s.facing = Math.abs(gap) > s.length * 0.12 ? to : -s.way;
    s.visit = s.p.personality === "Curious";
    if (front) s.gulp = now;
    if (s.p.personality === "Shy") {
      // Backs away first, then looks round.
      s.goal = { x: clamp(s.x - to * s.length * 0.7, s.x0, s.x1), y: s.y };
      if (!front) s.way = -to;
    } else if (!front) s.way = s.p.personality === "Playful" ? -s.way : s.facing;
    // A twirl for the playful ones
    s.look = now + (s.p.personality === "Playful" ? 0.45 : 1.1);
  }
  if (s.look && now > s.look) {
    s.look = 0;
    if (!front) s.way = s.facing;
  }
  if (!s.goal && now > s.until) {
    // It has been a while. Potter about, but not far.
    const away = (s.rand() * 2 - 1) * size * 0.06;
    s.goal = { x: clamp(s.x + away, s.x0, s.x1), y: clamp(s.y + away * 0.2, s.y0, s.y1) };
    if (!front && Math.abs(away) > s.length * 0.15) s.way = Math.sign(away);
  }
  const lift =
    s.style.move === "pulse"
      ? (0.012 - 0.0377 * Math.max(0, -Math.cos(s.beat * 2.2))) * size
      : bob(s, now, size);
  if (!s.goal) return [0, lift, Math.max(3, s.style.agility)];
  if (Math.hypot(s.goal.x - s.x, s.goal.y - s.y) < Math.max(3, s.length * 0.05)) {
    s.goal = null;
    s.until = now + 3 + s.rand() * 4;
    return [0, lift, 3];
  }
  const [vx, vy, agility] = seek(s, size, now - s.met < 2 ? 0.16 : 0.035);
  return [vx, s.bottom ? 0 : vy + lift, agility];
}

/* ---------- Getting about ---------- */
// How much room there is at a spot, from 0 to 1.5, counting where the others are heading
const space = (s, x, y, all) => {
  let least = 1.5;
  for (const o of all) {
    if (o === s) continue;
    const at = o.goal || o;
    least = Math.min(least, apart(s, o, x - at.x, y - at.y));
  }
  return least;
};

// How much of its time the Nothing spends as itself. It takes a week to get used to people.
const WEEK = 7 * 864e5;
const brave = (p) => 0.45 * clamp((Date.now() - p.caught) / WEEK, 0, 1);
// Somewhere else to hide
function hide(s, w, h, life) {
  const far = life.nooks.filter((n) => Math.hypot(n.x * w - s.x, n.y * h - s.y) > s.length * 0.8),
    all = far.length ? far : life.nooks,
    { x, y } = all[Math.floor(s.rand() * all.length)];
  return {
    x: clamp(x * w + (s.rand() - 0.5) * s.length * 0.3, s.x0, s.x1),
    y: clamp(y * h, s.y0, s.y1),
  };
}

// The next place to go: some way off, not steeply up or down, and where there is room.
function choose(s, w, h, all, life) {
  const { near } = s.style,
    span = near ? w * near : s.x1 - s.x0,
    shy = s.p.personality === "Shy";
  let best = null;
  if (s.f.hides && life.nooks.length) {
    s.visit = false;
    s.bare = s.rand() < brave(s.p);
    return hide(s, w, h, life);
  }
  // The curious ones come to see who is at the glass.
  s.visit = s.p.personality === "Curious" && s.rand() < 0.35;
  if (s.visit && !near) {
    const x = life.people ? standing(Math.floor(s.rand() * life.people)) : 0.25 + 0.5 * s.rand();
    return {
      x: clamp(x * w, s.x0, s.x1),
      y: s.y0 + (s.y1 - s.y0) * (0.6 + 0.3 * s.rand()),
    };
  }
  for (let k = 0; k < 6; k++) {
    let x = near ? s.x + (s.rand() * 2 - 1) * span : s.x0 + span * s.rand();
    // The shy ones keep to the plants at the sides.
    if (shy && !near && s.rand() < 0.9) x = w * 0.27 * s.rand() + (s.rand() < 0.5 ? 0 : w * 0.73);
    x = clamp(x, s.x0, s.x1);
    const far = Math.abs(x - s.x);
    let y = s.top + (s.low - s.top) * s.rand();
    // A turtle comes up for air now and then.
    if (s.f.form === "turtle" && s.rand() < 0.25) y = s.y0;
    const steep = Math.max(h * 0.05, far * 0.5);
    y = clamp(clamp(y, s.y - steep, s.y + steep), s.y0, s.y1);
    const score =
      Math.min(1, far / (span * 0.4)) * (shy ? 0.3 : 1) + s.rand() * 0.5 + space(s, x, y, all);
    if (!best || score > best.score) best = { x, y, score };
  }
  return best;
}

const bob = (s, now, size) => Math.sin(now * 1.1 + s.ox * 9) * size * 0.006;
// Resting in the water. The dreamy ones are carried along a little.
const hover = (s, now, size) =>
  s.p.personality === "Dreamy" && !s.school
    ? [
        Math.sin(now * 0.45 + s.ox * 9) * size * 0.02,
        Math.sin(now * 0.7 + s.oy * 9) * size * 0.014,
        1.2,
      ]
    : [0, bob(s, now, size), s.style.agility];
const restFor = (s) => between(s.rand, s.style.rest) * s.nature.rest;

// A playful fish now and then follows another one about, which hurries off.
function chase(s, now, size, w, h, all, life) {
  if (s.f.form !== "fish" || s.p.personality !== "Playful" || now < s.play) return null;
  s.play = now + 8 + s.rand() * 10;
  const mates = all.filter(
    (o) =>
      o !== s &&
      o.act === MOVES.glide &&
      o.f.form === "fish" &&
      !o.school &&
      !o.chase &&
      o.p.personality !== "Shy" &&
      Math.hypot(o.x - s.x, o.y - s.y) < size * 0.7,
  );
  if (!mates.length) return null;
  const mate = mates[Math.floor(s.rand() * mates.length)];
  if (!mate.goal) mate.goal = choose(mate, w, h, all, life);
  mate.visit = false;
  mate.dart = true;
  mate.trip = now + 5;
  return { mate, until: now + 2.5 + s.rand() * 2.5 };
}

const MOVES = {
  // Go somewhere, slow down, stay a while and choose again.
  glide(s, now, size, w, h, all, life) {
    const { style } = s;
    let speed = style.speed * size * s.pace;
    if (s.school) {
      const g = s.school;
      // The turn runs through the school from the front to the back.
      if (now >= g.at + s.delay || !s.goal)
        s.goal = {
          x: clamp(g.x + s.ox * g.rx, s.x0, s.x1),
          y: clamp(g.y + s.oy * g.ry, s.y0, s.y1),
        };
    } else {
      if (!s.goal) {
        if (now < s.until) return hover(s, now, size);
        s.goal = choose(s, w, h, all, life);
        s.dart = s.f.form === "fish" && s.rand() < (s.p.personality === "Playful" ? 0.35 : 0.1);
        s.chase = chase(s, now, size, w, h, all, life);
        const d = Math.hypot(s.goal.x - s.x, s.goal.y - s.y);
        s.trip = now + 2 + (d / speed) * 1.8;
      }
      if (s.chase) {
        const { mate, until } = s.chase;
        if (now > until || mate.act !== MOVES.glide || !life.fish.has(mate.p.uid)) {
          s.goal = s.chase = null;
          s.until = now + restFor(s);
          return hover(s, now, size);
        }
        // Just behind its tail
        s.goal = {
          x: clamp(mate.x - mate.way * (mate.length + s.length) * 0.6, s.x0, s.x1),
          y: clamp(mate.y, s.y0, s.y1),
        };
        s.trip = now + 1;
        speed *= 1.6;
      } else if (s.dart) speed *= 2;
    }
    const dx = s.goal.x - s.x,
      dy = s.goal.y - s.y,
      d = Math.hypot(dx, dy);
    if (!s.school && !s.chase && (d < Math.max(5, s.length * 0.12) || now > s.trip)) {
      s.goal = null;
      s.until = now + restFor(s) + (s.visit ? 1.5 : 0);
      return [0, 0, style.agility];
    }
    if (d < 1) return [0, bob(s, now, size), style.agility];
    // A small correction is not worth turning round for.
    if (Math.abs(dx) > s.length * 0.35) s.way = Math.sign(dx);
    let go = Math.min(speed, d * style.agility * 0.45);
    // Each stroke of the flippers carries a turtle on.
    if (s.f.form === "turtle") go *= 0.65 + 0.7 * Math.max(0, Math.sin(s.beat * 2.6));
    const weave = style.weave ? Math.sin(now * 1.2 + s.ox * 9) * style.weave * go : 0;
    return [(dx / d) * go, (dy / d) * go + weave, style.agility * (s.dart ? 1.6 : 1)];
  },
  // Pulse upward for a while, then sink with the bell barely moving.
  pulse(s, now, size) {
    s.rising ??= s.y > (s.top + s.low) / 2;
    if (!s.goal || s.y <= s.goal.y === s.rising) {
      if (s.goal) s.rising = !s.rising;
      const middle = (s.top + s.low) / 2,
        reach = ((s.low - s.top) / 2) * (0.35 + 0.65 * s.rand());
      s.goal = {
        x: clamp(s.x + (s.rand() * 2 - 1) * size * 0.35, s.x0, s.x1),
        y: middle + (s.rising ? -reach : reach),
      };
      // Already past it: just turn over at the next step.
      if (s.y <= s.goal.y === s.rising) s.goal.y = s.y + (s.rising ? -4 : 4);
    }
    // In time with the bell, which draws in while this is above zero
    const thrust = Math.max(0, -Math.cos(s.beat * 2.2)) * s.pace;
    const vy = s.rising ? 0.014 - 0.17 * thrust : 0.026 - 0.03 * thrust;
    return [clamp((s.goal.x - s.x) * 0.3, -1, 1) * s.style.speed * size, vy * size, 2.2];
  },
  // Short bursts, drifting to a stop after each. Squid and nautilus go backwards, watching
  // where they came from.
  jet(s, now, size, w, h, all, life) {
    const { style } = s,
      speed = style.speed * size * Math.sqrt(s.pace);
    if (!s.goal) {
      if (now < s.until) return hover(s, now, size);
      s.goal = choose(s, w, h, all, life);
      s.trip = now + 14;
      s.jet = now;
    }
    const dx = s.goal.x - s.x,
      dy = s.goal.y - s.y,
      d = Math.hypot(dx, dy) || 1;
    if (d < Math.max(8, s.length * 0.2) || now > s.trip) {
      s.goal = null;
      s.until = now + restFor(s);
      return [0, 0, style.agility];
    }
    if (!style.front && Math.abs(dx) > s.length * 0.2) s.way = -Math.sign(dx);
    if (now >= s.jet) {
      s.burst = now + 0.3;
      s.jet = now + 1.2 + s.rand() * 1.1;
    }
    if (now >= s.burst) return [0, size * 0.006, style.agility];
    const go = Math.min(speed, d * 0.9);
    return [(dx / d) * go, (dy / d) * go, 8];
  },
  // Short trips over the sand, with long stops
  crawl(s, now, size, w, h, all) {
    const { style } = s;
    if (!s.goal) {
      if (now < s.until) return [0, 0, style.agility];
      s.from = s.x;
      let best = -1;
      for (let k = 0; k < 6; k++) {
        const far = w * (0.08 + 0.2 * s.rand());
        let way = s.rand() < 0.5 ? -1 : 1;
        if (s.x + way * far < s.x0 || s.x + way * far > s.x1) way = -way;
        const x = clamp(s.x + way * far, s.x0, s.x1),
          free = space(s, x, s.y1, all);
        if (free > best) {
          best = free;
          s.goal = { x, y: s.y1 };
        }
      }
      s.trip = now + 2 + (Math.abs(s.goal.x - s.x) / (style.speed * size * s.pace)) * 1.8;
      if (!style.front) s.way = Math.sign(s.goal.x - s.x) || s.way;
    }
    const dx = s.goal.x - s.x;
    if (Math.abs(dx) < 3 || now > s.trip) {
      s.goal = null;
      s.until = now + restFor(s);
      return [0, 0, style.agility];
    }
    const speed = style.speed * size * s.pace;
    return [clamp(dx * style.agility * 0.45, -speed, speed), 0, style.agility];
  },
};

// Take a school somewhere new once it has gathered and hung about for a bit.
function lead(g, now, w, h, size) {
  if (now < g.until) return;
  const n = g.members.length,
    [a] = g.members,
    x0 = Math.min(w / 2, a.x0 + g.rx),
    y0 = Math.min(h * 0.45, a.y0 + g.ry),
    y1 = Math.max(y0, Math.min(h * 0.72, a.y1 - g.ry));
  const old = g.x;
  // Cross the middle more often than not.
  g.x =
    x0 +
    (w - 2 * x0) * (g.rand() < 0.75 === old < w / 2 ? 0.55 + 0.45 * g.rand() : 0.45 * g.rand());
  g.y = clamp(y0 + (y1 - y0) * g.rand(), g.y - h * 0.22, g.y + h * 0.22);
  g.at = now;
  const way = Math.sign(g.x - old) || 1,
    front = Math.max(...g.members.map((s) => s.x * way));
  for (const s of g.members) s.delay = Math.min(1, (front - s.x * way) / (size * 0.4));
  const speed = STYLES.fish.speed * size;
  g.until = now + Math.abs(g.x - old) / speed + 1.4 + g.rand() * 2.4 + Math.min(1, n * 0.05);
}

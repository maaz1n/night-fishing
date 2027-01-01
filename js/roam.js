import { PPM } from "./data.js";
import { schooling } from "./visitors.js";
import { styleOf, half } from "./swim.js";
import { longOf } from "./fish.js";
import { G } from "./state.js";
import { R, calm, clamp, lerp } from "./util.js";
import { W, floorAt, stray, walks, full, SCHOOL } from "./scene.js";
import { guest } from "./myths.js";

/* ---------- How fish get about in open water ---------- */
// The aquarium has walls and the same fish all night, so it moves them its own way, in swim.js.
// Here they come and go. Speeds are pixels a second across (vx) and metres a second down (vd), and
// `dir` is the way a fish means to go. Its head and tail take a moment to come round to that.
const ease = (dt, rate) => 1 - Math.exp(-dt * rate),
  // The same angles as turn.js: 0 faces right, half a turn faces left
  bearing = (dir) => (dir > 0 ? 0 : Math.PI);
// Squid and nautilus swim backwards, watching where they came from. They come to the hook head first.
const behind = (o) =>
  styleOf(o.f).move === "jet" && !styleOf(o.f).front && (o.st === "swim" || o.st === "flee") ? -1 : 1;
// How far round it is to the way it is going, from -1 to 1. These face us and never turn.
export const facing = (o) =>
  styleOf(o.f).front ? o.dir : Math.cos(o.head ?? bearing(o.dir * behind(o))) * behind(o);

// Get going, or slow down, and move
export function glide(o, vx, vd, dt, rate) {
  const k = ease(dt, rate);
  o.vx = lerp(o.vx ?? o.dir * o.v, vx, k);
  o.vd = lerp(o.vd ?? 0, vd, k);
  o.x += o.vx * dt;
  o.d += o.vd * dt;
}

// How fast it turns round. Large fish take longer, and one that is getting away does not.
const spinOf = (o) =>
  (styleOf(o.f).spin || 8) * Math.min(1, (70 / o.f.px) ** 0.4) * (o.st === "flee" || o.round ? 1.7 : 1);
// How closely the tail follows the head round
const FOLLOW = 0.6;
// Turn round, and lean into a climb or a dive
export function carry(o, dt) {
  const { front, tilt } = styleOf(o.f),
    to = bearing(o.dir * behind(o));
  if ((o.st === "hooked" && !o.round) || o.head === undefined || (front && o.st === "come")) {
    // The line has it, or it was only just put here.
    o.head = o.tail = to;
    o.spun = 0;
    if (o.st === "hooked") o.vx = o.vd = 0;
    return;
  }
  if (!front) {
    // A turn starts gently, whips round and settles.
    const s = spinOf(o);
    o.spun += (to - o.head) * s * s * dt - 2 * s * o.spun * dt;
    o.head += o.spun * dt;
    o.tail += (o.head - o.tail) * ease(dt, s * FOLLOW);
  }
  // These have a lean of their own.
  if (o.st === "hooked" || o.st === "flee" || o.st === "away" || (o.st === "swim" && walks(o.f))) return;
  const lean = front ? 0 : Math.atan2((o.vd || 0) * PPM, 30 + Math.abs(o.vx || 0));
  // `tip` is how far its nose is down besides, to reach something at the bottom
  o.rot += ((clamp(lean, -tilt, tilt) + (o.tip || 0)) * facing(o) - o.rot) * ease(dt, 3.5);
}

/* ----- each in its own way ----- */
// Speeds here are parts of a fish's usual speed, v.
const DART = 0.18, // how often a rest ends in a dart
  BURST = 0.3; // how long a squid pushes for, in seconds
// Legends, moonlit fish, myths and those on their way out keep going.
const steady = (o) => guest(o) || o.leave || o.peek;
// Swim for a while, rest, and swim on. Nobody stops out of sight.
function mood(o, dt) {
  const { move, rest } = styleOf(o.f),
    stop = !steady(o) && o.x > 0 && o.x < W;
  o.spell = (o.spell ?? R(1, 9)) - dt;
  if (o.act === "rest" ? o.spell > 0 && stop : o.spell > 0) return o.act;
  if (o.act !== "rest" && stop && rest[1] > 0) {
    o.act = "rest";
    o.spell = R(...rest);
  } else if (o.act === "rest" && stop && o.f.form === "fish" && !calm && Math.random() < DART) {
    o.act = "dart";
    o.spell = R(0.35, 0.6);
  } else {
    o.act = "go";
    o.spell = move === "crawl" ? R(1.5, 4) : R(5, 12);
  }
  return o.act;
}
// Up or down to where it likes to be, no more steeply than it can swim
function climb(o, to = o.want ?? o.home) {
  const most = Math.max(0.3, (o.v / PPM) * 0.6),
    // a ray rises and falls as it glides
    [far, slow] = o.f.form === "ray" ? [0.7, 0.35] : [0.35, 0.5];
  return clamp(to + Math.sin(o.p * slow) * far - o.d, -most, most);
}
const MOVES = {
  glide(o, dt, act) {
    let go = { rest: 0.12, dart: 2.8 }[act] || 1.15;
    // Each stroke of the flippers carries a turtle on.
    if (o.f.form === "turtle") go *= 0.65 + 0.7 * Math.max(0, Math.sin((o.beat ?? o.p) * 2.6));
    const weave = o.f.form === "eel" ? Math.sin(o.p * 1.2) * 0.4 * (o.v / PPM) * go : 0;
    return [go, climb(o) + weave, act === "dart" ? 6 : Math.max(1.6, styleOf(o.f).agility)];
  },
  // Pulse upward for a while, in time with the bell, then sink with it barely moving.
  pulse(o) {
    const to = o.want ?? o.home;
    if (o.d < to - 1.1) o.rising = false;
    else if (o.d > to + 1.1) o.rising = true;
    o.rising ??= Math.random() < 0.5;
    const thrust = Math.max(0, -Math.cos((o.beat ?? o.p) * 2.2));
    return [1, o.rising ? 0.14 - 1.7 * thrust : 0.24 - 0.2 * thrust, 2.2];
  },
  // Short bursts, drifting to a stop after each
  jet(o, dt, act) {
    o.jet = (o.jet ?? R(0, 1.5)) - dt;
    // It finishes a turn before it pushes off.
    const set = facing(o) * o.dir > 0.4;
    if (o.jet <= 0 && act !== "rest" && set) {
      o.jet = R(1.4, 2.2);
      o.push = BURST;
    }
    o.push = (o.push || 0) - dt;
    return o.push > 0 && set ? [2.6, climb(o) * 2, 8] : [0.1, act === "rest" ? climb(o) * 0.5 : 0.1, 1.2];
  },
  // Short trips over the sand, with long stops
  crawl: (o, dt, act) => [act === "rest" ? 0 : 1.5, 0, 6],
};
// How high the middle of one that lives on the sand is above it, in metres
export const foot = (o) => (styleOf(o.f).foot * longOf(o)) / PPM;
// It settles on the sand, and lies the way that slopes.
function settle(o, dt) {
  o.home = floorAt(o.x) - foot(o);
  o.vd = 0;
  // one that was off the bottom takes a moment to get back down
  const off = o.home - o.d;
  o.d += Math.min(off, 3 * dt);
  const slope = off > 0.3 ? 0 : Math.atan(((floorAt(o.x + 8) - floorAt(o.x - 8)) * PPM) / 16);
  o.rot += (clamp(slope, -0.7, 0.7) - o.rot) * ease(dt, 5);
}

/* ----- on its own ----- */
const FADE = 120, // the current lets go of a fish over this many pixels before the end of its water
  STREAM = 36; // how fast the current carries one, in pixels a second
// How much water it likes there is ahead, from 0 to 1
function room(o, way) {
  for (let k = 1; k <= 4; k++)
    if (stray(o.f, o.d, o.x + (way * FADE * k) / 4) === -way) return (k - 1) / 4;
  return 1;
}
// Which way it means to go. `q` is the current there. Returns how fast that carries it.
function choose(o, dt, q, lamp) {
  let turn = 0;
  // It looks as many seconds ahead as it takes to come round and to lose its speed.
  const ahead = 1.7 / spinOf(o) + 1 / Math.max(1.6, styleOf(o.f).agility);
  if (!o.peek) turn = stray(o.f, o.d, o.x + (o.vx || 0) * ahead);
  // A school turns as one when any of them comes up against the sea bed.
  for (const m of o.near || [])
    if (floorAt(m.x + (m.vx || 0) * ahead) < m.d + 0.8) turn ||= 1;
  if (o.back > 0) o.back -= dt;
  const way = Math.abs(q) > 0.2 && !o.lit && !o.legend ? Math.sign(q) : 0,
    free = way ? room(o, way) : 0;
  o.want = null;
  o.slow = 1;
  if (way && !free && turn !== way) {
    // The current has brought it as far as it goes. It faces the stream and works its way back up.
    o.dir = -way;
    if (!(o.back > 2.5)) o.back = R(12, 30);
  } else if (turn) {
    // One that has strayed turns round, and swims on for a bit before anything else.
    o.dir = turn;
    o.back = 2.5;
  } else if (way && !(o.back > 0)) {
    o.dir = way;
    return q * STREAM * free;
  } else if (!way && !(o.back > 0)) heed(o, dt, lamp);
  return 0;
}
export function roam(o, dt, q, lamp) {
  if (startled(o, dt)) return;
  const { move } = styleOf(o.f);
  if (o.lead) follow(o, o.lead, dt);
  else {
    const push = choose(o, dt, q, lamp),
      [go, vd, rate] = MOVES[move](o, dt, mood(o, dt));
    // It makes way for others mostly up or down, as passing fish do.
    glide(o, o.v * go * (o.slow ?? 1) * facing(o) + push + (o.px || 0), vd + (o.pd || 0), dt, rate);
  }
  if (move === "crawl") settle(o, dt);
}

/* ----- the lamp ----- */
// `bold` runs from 0 to 1 for each fish. The bold are drawn to the lamp and hang about at the edge
// of its light until they have seen enough. The shy keep out of it.
const CURIOUS = 0.65,
  SHY = 0.3;
// lamp: { x, d, r } while it hangs still in the water, or null
function heed(o, dt, lamp) {
  if (o.sated > 0) o.sated -= dt;
  const { bold = 0.5 } = o;
  if (!lamp || steady(o) || walks(o.f) || (bold < CURIOUS && bold > SHY)) return;
  const dx = lamp.x - o.x,
    dy = (lamp.d - o.d) * PPM,
    to = Math.sign(dx) || 1,
    off = Math.hypot(dx, dy) / lamp.r;
  if (bold <= SHY) {
    if (off < 1.15) o.dir = -to;
  } else if (off < 1.9 && !(o.sated > 0)) {
    o.seen = (o.seen || 0) + dt;
    if (o.seen > 5 + bold * 6) {
      o.seen = 0;
      o.sated = R(12, 25);
      return;
    }
    // up or down a little for a better look
    o.want = clamp(lamp.d, Math.max(o.f.d0, o.home - 2), Math.min(o.f.d1, o.home + 2));
    if (off > 1) o.dir = to;
    else {
      o.dir = off < 0.75 ? -to : o.dir;
      o.slow = 0.35;
    }
  }
}

/* ----- frights ----- */
// Something thrashes here. Those within `reach` pixels start away from it, and soon settle.
export function startle(x, d, reach, but) {
  if (calm) return;
  for (const o of G.fish) {
    if (o === but || o.st !== "swim" || steady(o)) continue;
    const near = 1 - Math.hypot(o.x - x, (o.d - d) * PPM) / reach;
    if (near <= 0) continue;
    o.fright = 0.45 + 0.5 * near;
    o.dir = o.x < x ? -1 : 1;
    o.down = o.d < d ? -0.6 : 0.6;
  }
}
function startled(o, dt) {
  if (!(o.fright > 0)) return false;
  o.fright -= dt;
  const turn = stray(o.f, o.d, o.x + (o.vx || 0) * 0.5);
  if (turn) o.dir = turn;
  // It is quick to turn, and does not wait until it has.
  glide(o, o.dir * (45 + 110 * Math.max(0, o.fright)), walks(o.f) ? 0 : o.down, dt, 7);
  if (walks(o.f)) settle(o, dt);
  return true;
}

/* ----- room for each other ----- */
const WIDTH = 2.4; // how much more room everyone gives a legend
// How each one is pushed by the others. Goes before anybody moves.
function mingle() {
  const all = G.fish.filter(
    (o) => (o.st === "swim" && !walks(o.f)) || (o.legend && o.st !== "flee"),
  );
  for (const o of all) {
    o.px = o.pd = 0;
    o.tall = half(o.f) * longOf(o);
  }
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i],
        b = all[j],
        big = a.legend || b.legend,
        wide = big ? WIDTH : a.school && a.school === b.school ? 0.55 : 1,
        dx = a.x - b.x,
        dy = (a.d - b.d) * PPM || 1,
        near =
          1 -
          Math.hypot(
            dx / ((longOf(a) + longOf(b)) * 0.6 * wide),
            dy / ((a.tall + b.tall) * 1.25 * wide),
          );
      if (near <= 0) continue;
      const up = Math.sign(dy) * near * (big ? 1.6 : 0.5),
        along = Math.sign(dx) * near * (big ? 30 : 8);
      // A legend does not move over for anybody.
      if (!a.legend) {
        a.pd += up;
        a.px += along;
      }
      if (!b.legend) {
        b.pd -= up;
        b.px -= along;
      }
    }
}

/* ----- coming to the hook ----- */
// How far off the hook seems to a fish, for its distance. Those on the sand watch what is above
// them. Where a school is extra to the other fish there are many to see it, so each takes less notice,
// or they would crowd out the rest. Where they are not extra there are few schools, and a hook is less
// often near one than near as many fish spread out, so they notice it from further off.
export const heedless = (o) =>
  walks(o.f) ? 0.6 : o.lead || o.near?.length > 1 ? lerp(1.3, 0.6, full()) : 1;
// It has seen the hook. The common and bold come straight in, once they have looked. The rarer and
// shyer stop short of it for a while, and some go right past before they make up their minds.
export function notice(o) {
  const wary = clamp((o.legend ? 1.1 : o.f.r * 0.42) + (0.5 - (o.bold ?? 0.5)) * 0.6, 0, 1.3);
  o.eye = 0.2 + 0.25 * wary;
  o.wait = wary > 0.4 ? wary * R(0.4, 0.8) : 0;
  o.pass = wary > 0.75 && Math.random() < 0.5;
  o.side = o.x < G.hk ? -1 : 1;
  o.fright = 0;
  o.from = G.hook;
  o.chase = 5 - wary * 2;
}
// Whether the hook has been moved further up or down than it cares to follow, from where it was when
// the fish noticed it. The One That Got Away follows it anywhere.
export const outrun = (o) =>
  !o.at && o.f.id !== "gotaway" && Math.abs(G.hook - o.from) > o.chase;
// Moves it until it commits, and says whether it is still making up its mind.
export function stalk(o, dt, wall) {
  const to = Math.sign(G.hk - o.x) || 1;
  if (o.eye > 0) {
    o.eye -= dt;
    if (!wall && Math.abs(G.hk - o.x) > 24) o.dir = to;
    glide(o, 0, 0, dt, 4);
    return true;
  }
  // It does not dither for ever, or where there is only one side to come from.
  if (!(o.wait > 0) || wall || G.wait > 12) return false;
  const off = 30 + longOf(o) * 0.7,
    here = Math.abs(G.hk - o.x),
    across = o.side === to, // still on the other side
    dx = G.hk + o.side * (across ? off : Math.min(here, off)) - o.x,
    dy = (G.hook + (across ? 0.9 : 0.1) - o.d) * PPM,
    D = Math.hypot(dx, dy) || 1;
  if (!across && D < 16) {
    o.dir = to;
    o.wait -= dt;
    glide(o, 0, Math.sin(o.p * 2) * 0.1, dt, 3);
    if (o.wait <= 0 && o.pass) {
      o.pass = false;
      o.side = -o.side;
      o.wait = R(0.2, 0.5);
    }
    return true;
  }
  if (Math.abs(dx) > 12) o.dir = Math.sign(dx);
  const go = Math.min(D * 2 + 16, 85) * clamp(facing(o) * o.dir, 0.3, 1);
  glide(o, (dx / D) * go, ((dy / D) * go) / PPM, dt, 5);
  return true;
}

/* ----- in a school ----- */
const APART = 90, // pixels out of its place at which one stops keeping station and swims back
  CALL = 8; // metres up or down from which a lone one sees the others
const free = (o) => o.st === "swim" && !o.leave && !o.lit;
// Somewhere to swim among the others, behind the one in front
function join(o, g) {
  const { lead } = g;
  o.school = g;
  o.ox = lead.ox - lead.dir * R(0.5, 2.2) * o.f.px;
  o.od = lead.od + (R(-0.9, 0.9) * o.f.px) / PPM;
  o.far = true;
}
// Who leads each school, and who is with it. Goes before anybody moves.
export function gather() {
  const groups = new Map();
  for (const o of G.fish) {
    o.lead = o.near = null;
    if (o.school) groups.set(o.school, [...(groups.get(o.school) || []), o]);
  }
  for (const [g, all] of groups) {
    const able = all.filter(free);
    if (!able.includes(g.lead)) g.lead = able.find((o) => !o.far) || able[0];
    if (!g.lead) continue;
    for (const o of able) if (o !== g.lead) o.lead = g.lead;
    g.lead.far = false;
    g.lead.near = able.filter((o) => !o.far);
    g.size = all.length;
  }
  // One that is alone looks for others of its kind.
  for (const o of G.fish) {
    if (o.school || !schooling(o.f.id) || !free(o) || o.shy > 0) continue;
    const g = [...groups.keys()].find(
      ({ lead, size }) =>
        lead?.f.id === o.f.id &&
        size < SCHOOL[1] &&
        Math.abs(lead.x - o.x) < W &&
        Math.abs(lead.d - o.d) < CALL,
    );
    if (g) {
      join(o, g);
      g.size++;
    }
  }
  mingle();
}
function follow(o, lead, dt) {
  const gap = lead.x + o.ox - lead.ox - o.x;
  o.back = 0;
  o.want = null;
  o.home = clamp(lead.home + o.od - lead.od, o.f.d0, o.f.d1);
  o.far = Math.abs(gap) > (o.far ? 25 : APART);
  if (o.far) {
    o.dir = Math.sign(gap);
    o.late = null;
    glide(o, facing(o) * clamp(o.v * 2.2, 40, 60) + o.px, climb(o) + o.pd, dt, 3);
    return;
  }
  // A turn runs through the school, a moment later for some than for others.
  if (o.dir !== lead.dir) {
    o.late = (o.late ?? R(0.05, 0.45)) - dt;
    if (o.late <= 0) o.dir = lead.dir;
  } else o.late = null;
  // Nobody swims backwards to keep their place.
  const go = (lead.vx ?? lead.dir * lead.v) + clamp(gap * 0.6, -lead.v * 0.6, lead.v * 0.6);
  glide(o, go + o.px, climb(o) + o.pd, dt, 3);
}
// Whether it has gone this far past the side it is making for, and the rest of its school too
export const gone = (o, edge) =>
  [o, ...(o.near || [])].every((m) => (o.dir > 0 ? m.x > W + edge : m.x < -edge));
// Whether it has been left this far behind, and the rest of its school too
export const lost = (o, edge) =>
  [o, ...((o.lead || o).near || [])].every((m) => Math.max(-m.x, m.x - W) > edge);

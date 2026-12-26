import { PPM } from "./data.js";
import { schooling } from "./visitors.js";
import { styleOf } from "./swim.js";
import { G } from "./state.js";
import { R, clamp, lerp } from "./util.js";
import { W, floorAt, stray, walks, SCHOOL } from "./scene.js";

/* ---------- How fish get about in open water ---------- */
// The aquarium has walls and the same fish all night, so it moves them its own way, in swim.js.
// Here they come and go. Speeds are pixels a second across (vx) and metres a second down (vd), and
// `dir` is the way a fish means to go. Its head and tail take a moment to come round to that.
const ease = (dt, rate) => 1 - Math.exp(-dt * rate),
  // The same angles as turn.js: 0 faces right, half a turn faces left
  bearing = (dir) => (dir > 0 ? 0 : Math.PI);
// How much of it points the way it is going, from 1 to -1. These face us and never turn.
export const facing = (o) => (styleOf(o.f).front ? o.dir : Math.cos(o.head ?? bearing(o.dir)));

// Get going, or slow down, and move
export function glide(o, vx, vd, dt, rate) {
  const k = ease(dt, rate);
  o.vx = lerp(o.vx ?? o.dir * o.v, vx, k);
  o.vd = lerp(o.vd ?? 0, vd, k);
  o.x += o.vx * dt;
  o.d += o.vd * dt;
}

// How closely the tail follows the head round
const FOLLOW = 0.6;
// Turn round, and lean into a climb or a dive
export function carry(o, dt) {
  const { front, spin = 1, tilt } = styleOf(o.f),
    to = bearing(o.dir);
  if (o.st === "hooked" || o.head === undefined || (front && o.st === "come")) {
    // The line has it, or it was only just put here.
    o.head = o.tail = to;
    o.spun = 0;
    if (o.st === "hooked") o.vx = o.vd = 0;
    return;
  }
  if (!front) {
    // A turn starts gently, whips round and settles. Large fish take longer, and one that is
    // getting away does not.
    const s = spin * Math.min(1, (70 / o.f.px) ** 0.4) * (o.st === "flee" ? 1.7 : 1);
    o.spun += (to - o.head) * s * s * dt - 2 * s * o.spun * dt;
    o.head += o.spun * dt;
    o.tail += (o.head - o.tail) * ease(dt, s * FOLLOW);
  }
  if (o.st === "flee") return; // this has a lean of its own
  const lean = front ? 0 : Math.atan2((o.vd || 0) * PPM, 30 + Math.abs(o.vx || 0));
  o.rot += (clamp(lean, -tilt, tilt) * Math.cos(o.head) - o.rot) * ease(dt, 3.5);
}

/* ----- on its own ----- */
const FADE = 120, // the current lets go of a fish over this many pixels before the end of its water
  AHEAD = 0.6, // how far ahead it looks for the end of its water, in seconds
  STREAM = 36; // how fast it carries one, in pixels a second
// How much water it likes there is ahead, from 0 to 1
function room(o, way) {
  for (let k = 1; k <= 4; k++)
    if (stray(o.f, o.d, o.x + (way * FADE * k) / 4) === -way) return (k - 1) / 4;
  return 1;
}
// Which way it means to go. `q` is the current there. Returns how fast that carries it.
function choose(o, dt, q, near) {
  let turn = 0;
  // A school turns as one when any of them has strayed, or is about to: turning takes room.
  if (!o.peek) for (const m of near || [o]) turn ||= stray(m.f, m.d, m.x + (m.vx || 0) * AHEAD);
  if (o.back > 0) o.back -= dt;
  const way = Math.abs(q) > 0.2 && !o.lit && !o.legend ? Math.sign(q) : 0,
    ahead = way ? room(o, way) : 0;
  if (way && !ahead && turn !== way) {
    // The current has brought it as far as it goes. It faces the stream and works its way back up.
    o.dir = -way;
    if (!(o.back > 2.5)) o.back = R(12, 30);
  } else if (turn) {
    // One that has strayed turns round, and swims on for a bit before anything else.
    o.dir = turn;
    o.back = 2.5;
  } else if (way && !(o.back > 0)) {
    o.dir = way;
    return q * STREAM * ahead;
  }
  return 0;
}
export function roam(o, dt, q) {
  const { lead } = o,
    crab = walks(o.f);
  if (lead) follow(o, lead, dt);
  else {
    const push = choose(o, dt, q, o.near);
    glide(o, o.v * facing(o) + push, climb(o), dt, 3);
  }
  if (crab) {
    o.home = floorAt(o.x) - 0.55;
    o.vd = 0;
    o.d += clamp(o.home - o.d, -1.5, 1.5) * Math.min(1, dt);
  }
}
// Up or down to where it likes to be, no more steeply than it can swim
function climb(o) {
  const most = Math.max(0.3, (o.v / PPM) * 0.6);
  return walks(o.f) ? 0 : clamp(o.home + Math.sin(o.p * 0.5) * 0.35 - o.d, -most, most);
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
}
function follow(o, lead, dt) {
  const gap = lead.x + o.ox - lead.ox - o.x;
  o.back = 0;
  o.home = clamp(lead.home + o.od - lead.od, o.f.d0, o.f.d1);
  o.far = Math.abs(gap) > (o.far ? 25 : APART);
  if (o.far) {
    o.dir = Math.sign(gap);
    o.late = null;
    glide(o, facing(o) * clamp(o.v * 2.2, 40, 60), climb(o), dt, 3);
    return;
  }
  // A turn runs through the school, a moment later for some than for others.
  if (o.dir !== lead.dir) {
    o.late = (o.late ?? R(0.05, 0.45)) - dt;
    if (o.late <= 0) o.dir = lead.dir;
  } else o.late = null;
  // Nobody swims backwards to keep their place.
  const go = (lead.vx ?? lead.dir * lead.v) + clamp(gap * 0.6, -lead.v * 0.6, lead.v * 0.6);
  glide(o, go, climb(o), dt, 3);
}
// Whether it has gone this far past the side it is making for, and the rest of its school too
export const gone = (o, edge) =>
  [o, ...(o.near || [])].every((m) => (o.dir > 0 ? m.x > W + edge : m.x < -edge));
// Whether it has been left this far behind, and the rest of its school too
export const lost = (o, edge) =>
  [o, ...((o.lead || o).near || [])].every((m) => Math.max(-m.x, m.x - W) > edge);

import { PPM, WATERS, RW, TROPHY, FISH, HIDDEN, DAYLIGHT, litOf, LINE, WX } from "./data.js";
import { newLook } from "./looks.js";
import { S, G } from "./state.js";
import { HABITS, holdsBack } from "./habits.js";
import { $, R, clamp, lerp, pick, TAU } from "./util.js";
import { A } from "./audio.js";
import { toast, UI } from "./ui.js";
import { tool, clearWay } from "./voyage.js";
import { bigOne } from "./mastery.js";
import { clearPassing } from "./passing.js";
import { startOf, paintSky, paintShore } from "./skies.js";
import { lureWeight, wanted } from "./lures.js";
import { clearBeds } from "./seabed.js";
import { schooling } from "./visitors.js";
import { styleOf } from "./swim.js";
import { warm } from "./turn-gl.js";

/* ---------- Scene ---------- */
const cv = $("cv"),
  cx = cv.getContext("2d");
let W = 390,
  H = 800,
  DPR = 1,
  SURF = 330,
  US = 1,
  bg = null,
  shore = null,
  stars = [];

function resize() {
  const b = $("stage").getBoundingClientRect();
  if (!b.width) return;
  const hx = G.hx,
    long = span();
  W = b.width;
  H = b.height;
  DPR = Math.min(devicePixelRatio || 1, 2);
  cv.width = W * DPR;
  cv.height = H * DPR;
  SURF = Math.round(H * 0.42);
  US = clamp(W / 390, 0.85, 1.3);
  G.hx = Math.round(W * 0.5 + 16 * US);
  G.hk = G.hx + (G.drift || 0);
  // The sea bed is as long as the screen is wide, and a find keeps its place on it
  for (const r of [G.relic, G.nest]) {
    if (!r) continue;
    const out = r.out || 0;
    r.x = G.hx + ((r.x - out - hx) * span()) / long + out;
    if (r.far) r.far = (r.far * span()) / long;
    r.k = 0;
  }
  buildWater();
}
/* ----- a sea bed that falls away ----- */
// The boat keeps its place on the screen and the sea moves under it, so x is always a place on the
// screen. G.at is how far out the boat is, from 0 to 1.
const START = 0.5, // where it sets out from
  // How many times wider each water is than one that fills up. The fish in it are spread out by as
  // much, so there are as many in the whole of it and fewer in view.
  ROOM = 1.5,
  // pixels from one end of the boat's run to the other
  span = () => Math.max(780, W * 2) * ROOM,
  // how far everything in the water has gone by since the start
  offset = () => (G.at - START) * span(),
  // where something in the water is now, coming round again for ever
  adrift = (x) => {
    const n = W * 1.2,
      m = W * 0.1;
    return ((((x - offset() + m) % n) + n) % n) - m;
  };
function floorAt(x) {
  const q = WATERS[S.loc].slope,
    u = G.at + (x - G.hx) / span();
  if (u <= q[0][0]) return q[0][1];
  for (let i = 1; i < q.length; i++) {
    const [a, d0] = q[i - 1],
      [b, d1] = q[i];
    if (u < b) return d0 + (d1 - d0) * (0.5 - 0.5 * Math.cos((Math.PI * (u - a)) / (b - a)));
  }
  return q[q.length - 1][1];
}
// Which way a kind has to go for water it likes: 1 out to sea, -1 in to shore, 0 it is home
function homeward(f, x) {
  const h = WATERS[S.loc].homes[f.id],
    d = h && floorAt(x);
  return !h ? 0 : d < h[0] ? 1 : d > h[1] ? -1 : 0;
}
// The same, for a fish at this depth, which cannot swim into the sea bed either
// Crabs, gobies and flounders live on the bottom
const walks = (f) => styleOf(f).move === "crawl",
  stray = (f, d, x) => (!walks(f) && floorAt(x) < d + 0.8 ? 1 : homeward(f, x));
// 1 in the shallows, where there are more fish but they are small, falling to 0 half way down
const shallow = (x) => clamp((0.46 - floorAt(x) / WATERS[S.loc].floor) / 0.25, 0, 1),
  // 1 in the deepest water, where they are bigger and rarer, falling to 0 half way up
  farOut = (x) => clamp((floorAt(x) / WATERS[S.loc].floor - 0.46) / 0.43, 0, 1);
function moor() {
  G.at = START;
  G.vx = G.row = G.oar = G.stk = 0;
  G.face = 1;
}
// Put a fish this far to one side of the hook, where there is water for it
function beside(o, gap) {
  o.x = G.hk - o.dir * gap;
  if (floorAt(o.x) < o.d + 0.8) {
    o.dir = -1;
    o.x = G.hk + gap;
  }
}
function buildWater() {
  const r = startOf(S.loc);
  bg = document.createElement("canvas");
  bg.width = W * DPR;
  bg.height = (SURF + 4) * DPR;
  let c = bg.getContext("2d");
  c.scale(DPR, DPR);
  const { moon, clouded } = paintSky(c, S.loc, W, SURF, US, r);
  G.moonX = moon;
  // The land slides by as the boat rows, more slowly than the water. It has a picture of its own,
  // a quarter of a screen wider on each side.
  shore = document.createElement("canvas");
  shore.width = W * 1.5 * DPR;
  shore.height = (SURF + 4) * DPR;
  c = shore.getContext("2d");
  c.scale(DPR, DPR);
  c.translate(W * 0.25, 0);
  paintShore(c, S.loc, W, SURF, r);
  stars = [];
  for (let i = 0; i < 64; i++) stars.push([r() * W, r() * SURF * 0.62, 0.6 + r() * 1.1, r() * TAU]);
  stars = stars.filter(([x, y, size]) => !clouded(x + size / 2, y + size / 2));
  clearBeds();
  warm([...FISH, ...HIDDEN, ...DAYLIGHT].filter((f) => f.w === S.loc));
}
function enterWater(i, quiet) {
  S.loc = i;
  if (G.mode !== "title") G.mode = "idle";
  G.hold = false;
  G.wx = "clear";
  G.wxT = R(45, 70);
  G.wxA = 0;
  G.fish = [];
  G.cur = null;
  G.hook = 0;
  G.cam = 0;
  G.bottle = null;
  G.dim = 0;
  moor();
  clearWay();
  clearPassing();
  buildWater();
  stock(true);
  G.still = G.flare = 0;
  G.tail = G.visit = G.part = null;
  G.roadT = 40;
  G.nookT = 8;
  G.seek = false;
  G.spot = null;
  G.rus = null;
  G.rusT = 3;
  if (!quiet) {
    UI.refresh();
    if (WATERS[i].play && (S.play[i] || 0) < 2) toast(WATERS[i].play);
  }
}
const reach = () => Math.min(LINE[S.up.line], floorAt(G.hx) - 0.6);
function choose(d, force, at = G.hk) {
  const l = S.up.lure;
  let tot = 0;
  const c = [];
  for (const f of FISH) {
    if (f.w !== S.loc || f.r === 3 || d < f.d0 || d > f.d1 || homeward(f, at)) continue;
    // one with a habit is about, but does not come to just any hook
    if (force && holdsBack(f)) continue;
    let w = RW[f.r];
    if (f.r) w *= 1 + l * 0.16 * f.r;
    if (f.r) w *= 1 + farOut(at) * 0.15;
    if (G.wx === "meteors" && f.r) w *= 1.7;
    if (!S.sp[f.id]) w *= 1.25;
    w *= lureWeight(f);
    tot += w;
    c.push([f, w]);
  }
  if (!force && Math.random() > tot / 62) return null;
  let x = Math.random() * tot;
  for (const [f, w] of c) if ((x -= w) <= 0) return f;
  return c.length ? c[0][0] : null;
}
// Somewhere for a new fish to come from, out of sight
function opening(first) {
  if (first) return R(0, W);
  const v = Math.abs(G.vx) > 0.02 && Math.random() < 0.85 ? Math.sign(G.vx) : 0;
  if (!v && Math.random() < 0.4) return R(0, W);
  return (v || (Math.random() < 0.5 ? -1 : 1)) > 0 ? W + 50 : -50;
}
// The nearest place for this fish at this depth: past either edge, or else the first that suits it
function berth(f, d, dir) {
  for (const s of [-dir, dir]) {
    const x = s < 0 ? -f.px : W + f.px;
    if (!stray(f, d, x)) return x;
  }
  for (let k = 130; k < span(); k += 20)
    for (const s of [-dir, dir]) if (!stray(f, d, G.hk + s * k)) return G.hk + s * k;
  return W + f.px;
}
function addFish(first, d, f, force) {
  const forced = arguments.length === 4,
    roams = d == null;
  let x = null;
  if (d == null) {
    x = opening(first);
    const low = floorAt(x) - 1.2;
    d =
      G.hang && !first && Math.random() < 0.35
        ? clamp(G.hang.d + R(-4, 4), 1.6, Math.max(1.6, low))
        : R(1.6, Math.max(1.6, low));
    // never in plain sight
    const y = SURF - G.cam + d * PPM;
    if (!first && x > 0 && x < W && y > -50 && y < H + 50) return null;
  }
  f = f || choose(d, forced, x ?? G.hk);
  if (!f || (x != null && stray(f, d, x))) return null;
  const side = Math.random() < 0.5 ? 1 : -1;
  if (x == null) x = berth(f, d, side);
  // these keep to the bottom, but one that comes to the hook may have come up already
  if (walks(f) && (roams || f.lit || f.form === "crab")) d = floorAt(x) - 0.55;
  const o = {
    f,
    d,
    home: d,
    x,
    dir: x < 0 ? 1 : x > W ? -1 : side,
    v: R(13, 30) * ({ jelly: 0.4, crab: 0.5, turtle: 0.7, naut: 0.6, pony: 0.4, octo: 0.6 }[f.form] || 1),
    p: R(0, 99),
    look: newLook(),
    st: "swim",
    shy: 0,
    q: Math.pow(Math.random(), 1.5),
    bold: Math.random(), // how curious it is, or how shy
    a: first ? 1 : 0,
    rot: 0,
  };
  // the big ones are further out
  if (Math.random() < farOut(x) * 0.4) o.q = Math.max(o.q, Math.random());
  o.q *= 1 - shallow(x) * 0.5;
  if (bigOne(f)) o.q = R(TROPHY, 1);
  G.fish.push(o);
  return o;
}
// How many would fill the water in view
const plenty = () =>
  ((floorAt(0) + floorAt(G.hx) * 2 + floorAt(W)) / 4) *
  (0.42 + S.up.lamp * 0.045) *
  (1 + shallow(G.hx) * 0.6) *
  clamp(W / 390, 1, 1.4);
// How many there are. Water that never had more than a few is not thinned out any further.
const FEW = 4,
  popN = () => Math.round(Math.max(plenty() / ROOM, Math.min(plenty(), FEW)));
// Where there are few fish a school takes up the room of one, so there is as much else to see as
// there would be. Where there are many, everyone in it counts. From 0 to 1.
const full = () => clamp((plenty() - 12) / 18, 0, 1);
function crowd() {
  const n = new Set(G.fish.map((o) => o.school || o)).size;
  return n + (G.fish.length - n) * full();
}
function stock(first) {
  let n = popN(),
    g = 0;
  while (crowd() < n && g++ < (first ? 200 : 2)) {
    const o = addFish(first);
    if (!o || !schooling(o.f.id)) continue;
    // Where everyone in a school counts, fewer schools come, or there would be little else.
    if (Math.random() < 1 / (1 + full() * 2)) company(o, first);
    else G.fish.pop();
  }
}
// How many small fish keep together, from and to
const SCHOOL = [3, 6];
// Bring the rest of its school, behind it and a little above and below
function company(lead, first) {
  const g = (lead.school = { lead }),
    n = Math.round(R(...SCHOOL)),
    { f, dir } = lead;
  lead.ox = lead.od = 0;
  for (let k = 1; k < n; k++) {
    const ox = -dir * (k * 0.55 + R(-0.15, 0.15)) * f.px,
      od = ((k % 2 ? 1 : -1) * R(0.35, 0.8) * f.px) / PPM,
      d = clamp(lead.d + od, f.d0, f.d1),
      x = lead.x + ox;
    if (floorAt(x) < d + 0.8) continue;
    const o = addFish(first, d, f);
    Object.assign(o, { x, dir, v: lead.v, school: g, ox, od: d - lead.d });
  }
}
function comeMoonlit() {
  // a hidden kind, once sketched, can come moonlit too, but only to its own lure
  const c = [...FISH, ...HIDDEN, ...DAYLIGHT].filter(
    (f) =>
      f.w === S.loc &&
      f.r < 3 &&
      S.sp[f.id] &&
      (!f.hid || wanted(f)) &&
      f.d0 + 1 < reach() &&
      !homeward(f, G.hk),
  );
  if (!c.length) {
    G.moonT = 25;
    return;
  }
  // the ones you have not met moonlit come a little more often
  const nw = c.filter((f) => !S.sp[f.id].m),
    f = pick(nw.length && Math.random() < 0.7 ? nw : c),
    d = R(f.d0 + 0.4, Math.min(f.d1, reach() - 0.3)),
    o = addFish(false, d, litOf(f));
  o.lit = true;
  o.v = 14;
  o.life = 80;
  G.moonT = R(75, 125) * (tool("bait", "spinner") ? 0.5 : 1);
  A.note(1175, { a: 0.05, d: 1.4, g: 0.05 });
  A.note(1568, { t: 0.22, a: 0.05, d: 1.8, g: 0.045 });
  toast(
    S.moonlit
      ? `Something pale is swimming at ${Math.round(o.d)} m.`
      : `Something pale is swimming at ${Math.round(o.d)} m. You have not seen that before.`,
  );
}
function setWx(k) {
  G.wx = k;
  G.wxT = k === "clear" ? R(80, 130) : R(75, 95);
  if (k !== "clear") {
    toast(WX[k].say);
    if (WATERS[S.loc].legend === k) {
      const L = FISH.find((f) => f.w === S.loc && f.r === 3);
      // it keeps to its own water, which may be a row away
      const far = Math.min(LINE[S.up.line], WATERS[S.loc].floor - 0.6);
      const [d0, d1] = HABITS[L.id].at || [L.d0, L.d1],
        d = R(d0, Math.max(d0 + 0.5, Math.min(d1, Math.max(far, d0 + 0.5))));
      const o = addFish(false, d, L);
      o.legend = true;
      o.v = 16;
      // nothing says that it is here
    }
  } else
    G.fish.forEach((o) => {
      if (o.legend && o.st === "swim") o.leave = true;
    });
}

export {
  cv,
  cx,
  W,
  H,
  DPR,
  SURF,
  US,
  bg,
  shore,
  stars,
  resize,
  START,
  ROOM,
  span,
  offset,
  adrift,
  beside,
  floorAt,
  homeward,
  stray,
  walks,
  shallow,
  moor,
  enterWater,
  reach,
  choose,
  addFish,
  popN,
  full,
  crowd,
  SCHOOL,
  stock,
  comeMoonlit,
  setWx,
};

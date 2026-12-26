import { PPM, WATERS, CH2, RW, TROPHY, FISH, litOf, LINE, WX } from "./data.js";
import { S, G } from "./state.js";
import { $, R, clamp, lerp, pick, TAU, rng, mix } from "./util.js";
import { A } from "./audio.js";
import { toast, UI } from "./ui.js";
import { tool, clearWay } from "./voyage.js";
import { bigOne } from "./mastery.js";
import { clearPassing } from "./passing.js";
import { horizon } from "./voyage-art.js";
import { lureWeight, hiddenIn } from "./lures.js";
import { clearBeds } from "./seabed.js";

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
  decor = [],
  stars = [];

function resize() {
  const b = $("stage").getBoundingClientRect();
  if (!b.width) return;
  W = b.width;
  H = b.height;
  DPR = Math.min(devicePixelRatio || 1, 2);
  cv.width = W * DPR;
  cv.height = H * DPR;
  SURF = Math.round(H * 0.42);
  US = clamp(W / 390, 0.85, 1.3);
  G.hx = Math.round(W * 0.5 + 16 * US);
  G.hk = G.hx + (G.drift || 0);
  buildWater();
}
/* ----- a sea bed that falls away ----- */
// The boat keeps its place on the screen and the sea moves under it, so x is always a place on the
// screen. G.at is how far out the boat is, from 0 to 1.
const START = 0.5, // where it sets out from
  // pixels from one end of the boat's run to the other
  span = () => Math.max(780, W * 2),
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
const walks = (f) => f.form === "crab",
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
  const w = WATERS[S.loc],
    r = rng(S.loc * 7919 + 17);
  bg = document.createElement("canvas");
  bg.width = W * DPR;
  bg.height = (SURF + 4) * DPR;
  let c = bg.getContext("2d");
  c.scale(DPR, DPR);
  const g = c.createLinearGradient(0, 0, 0, SURF);
  g.addColorStop(0, w.sky[0]);
  g.addColorStop(0.62, w.sky[1]);
  g.addColorStop(1, w.sky[2]);
  c.fillStyle = g;
  c.fillRect(0, 0, W, SURF + 4);
  // painted cloud strokes
  for (let i = 0; i < 7; i++) {
    c.globalAlpha = 0.07;
    c.fillStyle = "#fff";
    c.beginPath();
    c.ellipse(r() * W, SURF * (0.35 + r() * 0.5), W * (0.15 + r() * 0.25), 4 + r() * 9, 0, 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;
  // moon
  const mr = (S.loc === 4 ? 44 : 27) * US,
    mx = W * (S.loc === 4 ? 0.7 : 0.77),
    my = SURF * (S.loc === 4 ? 0.46 : 0.36);
  const mg = c.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 4);
  mg.addColorStop(0, "rgba(246,227,168,.34)");
  mg.addColorStop(1, "rgba(246,227,168,0)");
  c.fillStyle = mg;
  c.fillRect(0, 0, W, SURF);
  c.fillStyle = "#f8ebc0";
  c.beginPath();
  c.arc(mx, my, mr, 0, TAU);
  c.fill();
  c.fillStyle = "#e9d59c";
  [
    [-0.3, -0.2, 0.22],
    [0.25, 0.2, 0.28],
    [0.2, -0.4, 0.13],
    [-0.25, 0.45, 0.14],
  ].forEach((p) => {
    c.beginPath();
    c.arc(mx + p[0] * mr, my + p[1] * mr, p[2] * mr, 0, TAU);
    c.fill();
  });
  G.moonX = mx;
  // The land slides by as the boat rows, more slowly than the water. It has a picture of its own,
  // a quarter of a screen wider on each side.
  shore = document.createElement("canvas");
  shore.width = W * 1.5 * DPR;
  shore.height = (SURF + 4) * DPR;
  c = shore.getContext("2d");
  c.scale(DPR, DPR);
  c.translate(W * 0.25, 0);
  const west = -W * 0.25,
    east = W * 1.25,
    any = () => west + r() * (east - west);
  const base = SURF + 3,
    ridge = (col, h, amp, f, jag) => {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(west, base);
      for (let x = west; x <= east + 6; x += 6) {
        let y = Math.sin(x * f + h) * amp + Math.sin(x * f * 2.3 + h * 2) * amp * 0.45;
        if (jag)
          y =
            (Math.abs(((x * f * 0.35 + h) % 2) - 1) * 2 - 1) * amp * 1.5 +
            Math.abs(((x * f * 0.9 + h) % 2) - 1) * amp * 0.7;
        c.lineTo(x, base - h - y);
      }
      c.lineTo(east, base);
      c.fill();
    };
  if (S.loc === 0) {
    ridge(w.hill[0], 44, 16, 0.013);
    ridge(w.hill[1], 17, 9, 0.022);
    c.fillStyle = w.hill[1];
    const lx = W * 0.13;
    c.beginPath();
    c.moveTo(lx - 6, base - 24);
    c.lineTo(lx - 4, base - 72);
    c.lineTo(lx + 4, base - 72);
    c.lineTo(lx + 6, base - 24);
    c.fill();
    c.fillRect(lx - 6, base - 76, 12, 4);
    c.fillStyle = "#ffdf9a";
    c.fillRect(lx - 3, base - 83, 6, 7);
    c.fillStyle = w.hill[1];
    c.beginPath();
    c.moveTo(lx - 6, base - 83);
    c.lineTo(lx, base - 90);
    c.lineTo(lx + 6, base - 83);
    c.fill();
    for (let i = 0; i < 9; i++) {
      const x = W * (0.52 + i * 0.052),
        hh = 10 + r() * 9;
      c.fillStyle = w.hill[1];
      c.fillRect(x, base - 14 - hh, 15, hh + 12);
      c.beginPath();
      c.moveTo(x - 2, base - 14 - hh);
      c.lineTo(x + 7.5, base - 22 - hh);
      c.lineTo(x + 17, base - 14 - hh);
      c.fill();
      if (r() > 0.3) {
        c.fillStyle = "#ffd58a";
        c.fillRect(x + 4 + r() * 4, base - 9 - hh, 3.5, 4);
      }
    }
  }
  if (S.loc === 0) {
    const x = W * 0.735;
    c.fillStyle = "#232650";
    c.fillRect(x, base - 40, 25, 40);
    c.beginPath();
    c.moveTo(x - 3, base - 40);
    c.lineTo(x + 12.5, base - 53);
    c.lineTo(x + 28, base - 40);
    c.fill();
    c.fillRect(x + 18, base - 57, 4, 12);
    const bg2 = c.createRadialGradient(x + 12.5, base - 28, 2, x + 12.5, base - 28, 26);
    bg2.addColorStop(0, "rgba(255,205,120,.55)");
    bg2.addColorStop(1, "rgba(255,205,120,0)");
    c.fillStyle = bg2;
    c.fillRect(x - 14, base - 55, 53, 54);
    c.fillStyle = "#ffdc93";
    c.beginPath();
    c.arc(x + 12.5, base - 28, 5.5, 0, TAU);
    c.fill();
    c.strokeStyle = "#232650";
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(x + 7, base - 28);
    c.lineTo(x + 18, base - 28);
    c.moveTo(x + 12.5, base - 33.5);
    c.lineTo(x + 12.5, base - 22.5);
    c.stroke();
    c.fillStyle = "#fff";
    [
      [20, 64, 3],
      [23, 71, 4.2],
      [21, 80, 5.4],
    ].forEach((p) => {
      c.globalAlpha = 0.13;
      c.beginPath();
      c.arc(x + p[0], base - p[1], p[2], 0, TAU);
      c.fill();
    });
    c.globalAlpha = 1;
  }
  if (S.loc === 1) {
    ridge(w.hill[0], 22, 8, 0.02);
    c.fillStyle = w.hill[0];
    c.beginPath();
    c.ellipse(W * 0.14, base - 64, 52, 34, 0, 0, TAU);
    c.fill();
    c.fillRect(W * 0.14 - 4, base - 60, 8, 60);
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.ellipse(W * 0.14 - 48 + i * 12, base - 44, 4, 24 + r() * 14, 0, 0, TAU);
      c.fill();
    }
    ridge(w.hill[1], 7, 3, 0.05);
    c.strokeStyle = w.hill[1];
    c.lineCap = "round";
    for (let i = 0; i < 90; i++) {
      const x = r() < 0.6 ? lerp(west, W * 0.24, r()) : W * (0.72 + r() * 0.3),
        hh = 26 + r() * 54;
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(x, base);
      c.quadraticCurveTo(x + 2, base - hh * 0.6, x + (r() - 0.5) * 14, base - hh);
      c.stroke();
      if (r() > 0.55) {
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(x + (r() - 0.5) * 4, base - hh);
        c.lineTo(x, base - hh + 11);
        c.stroke();
      }
    }
  }
  if (S.loc === 2) {
    const peak = (x, h, wd, col, snow) => {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(x - wd, base);
      c.lineTo(x, base - h);
      c.lineTo(x + wd, base);
      c.fill();
      if (snow) {
        c.fillStyle = "#dfeaf6";
        c.beginPath();
        c.moveTo(x, base - h);
        c.lineTo(x + wd * 0.26, base - h * 0.74);
        c.lineTo(x + wd * 0.1, base - h * 0.79);
        c.lineTo(x, base - h * 0.68);
        c.lineTo(x - wd * 0.11, base - h * 0.78);
        c.lineTo(x - wd * 0.25, base - h * 0.75);
        c.fill();
      }
    };
    peak(W * -0.18, 96, 104, w.hill[0], 1);
    peak(W * 1.22, 74, 100, w.hill[0], 1);
    peak(W * 0.12, 104, 110, w.hill[0], 1);
    peak(W * 0.55, 82, 96, w.hill[0], 1);
    peak(W * 0.95, 122, 120, w.hill[0], 1);
    peak(W * 0.34, 128, 104, mix(w.hill[0], w.hill[1], 0.4), 1);
    ridge(w.hill[1], 12, 5, 0.03);
    c.fillStyle = w.hill[1];
    for (let i = 0; i < 69; i++) {
      const x = any(),
        hh = 14 + r() * 22;
      c.beginPath();
      c.moveTo(x - hh * 0.24, base - 8);
      c.lineTo(x, base - 8 - hh);
      c.lineTo(x + hh * 0.24, base - 8);
      c.fill();
    }
  }
  if (S.loc === 3) {
    ridge(w.hill[0], 10, 6, 0.012);
    const palm = (x, y, h, l) => {
      c.strokeStyle = c.fillStyle = w.hill[1];
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + l * 0.2, y - h * 0.5, x + l, y - h);
      c.stroke();
      for (let a = 0; a < 7; a++) {
        const an = Math.PI * (1.05 + a * 0.15),
          R1 = 26 + (a % 2) * 6,
          ex = x + l + Math.cos(an) * R1,
          ey = y - h + Math.sin(an) * R1 * 0.55 + 10;
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(x + l, y - h);
        c.quadraticCurveTo(
          x + l + Math.cos(an) * R1 * 0.6,
          y - h + Math.sin(an) * R1 * 0.8 - 4,
          ex,
          ey,
        );
        c.stroke();
      }
    };
    c.fillStyle = w.hill[1];
    c.beginPath();
    c.ellipse(W * 0.1, base, 84, 20, 0, 0, TAU);
    c.fill();
    palm(W * 0.08, base - 14, 74, 16);
    palm(W * 0.15, base - 12, 54, -12);
    palm(W * 0.04, base - 12, 50, -10);
    c.beginPath();
    c.ellipse(W * 0.93, base, 66, 15, 0, 0, TAU);
    c.fill();
    palm(W * 0.92, base - 10, 60, -16);
    palm(W * 0.97, base - 8, 44, 8);
  }
  if (S.loc === 4) {
    c.globalAlpha = 0.55;
    for (let i = 0; i < 8; i++) {
      c.fillStyle = w.hill[i % 2];
      const x = any(),
        y = base - 14 - r() * 34;
      for (let k = 0; k < 5; k++) {
        c.beginPath();
        c.ellipse(x + k * 22 - 44, y - (2 - Math.abs(k - 2)) * 5, 26, 10, 0, 0, TAU);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }
  if (S.loc >= CH2) horizon(c, w, any, r, base, ridge);
  stars = [];
  for (let i = 0; i < 64; i++) stars.push([r() * W, r() * SURF * 0.62, 0.6 + r() * 1.1, r() * TAU]);
  clearBeds();
  // sea bed decoration
  decor = [];
  const far = span() / 2 + W * 1.2;
  for (let x = -far; x < far; x += 9 + r() * 14) decor.push({ x, k: r(), h: r(), p: r() * TAU });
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
  const forced = arguments.length === 4;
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
  // crabs keep to the bottom
  if (walks(f)) d = floorAt(x) - 0.55;
  const o = {
    f,
    d,
    home: d,
    x,
    dir: x < 0 ? 1 : x > W ? -1 : side,
    v: R(13, 30) * ({ jelly: 0.4, crab: 0.5, turtle: 0.7, naut: 0.6 }[f.form] || 1),
    p: R(0, 99),
    st: "swim",
    shy: 0,
    q: Math.pow(Math.random(), 1.5),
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
const popN = () =>
  Math.round(
    ((floorAt(0) + floorAt(G.hx) * 2 + floorAt(W)) / 4) *
      (0.42 + S.up.lamp * 0.045) *
      (1 + shallow(G.hx) * 0.6) *
      clamp(W / 390, 1, 1.4),
  );
function stock(first) {
  let n = popN(),
    g = 0;
  while (G.fish.length < n && g++ < (first ? 200 : 2)) addFish(first);
}
function comeMoonlit() {
  // a hidden kind, once sketched, can come moonlit too, but only to its own lure
  const c = [...FISH, hiddenIn(S.loc)].filter(
    (f) =>
      f.w === S.loc &&
      f.r < 3 &&
      S.sp[f.id] &&
      (!f.hid || S.wear.bait === f.hid) &&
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
      const d = R(L.d0, Math.max(L.d0 + 0.5, Math.min(L.d1, Math.max(far, L.d0 + 0.5))));
      const o = addFish(false, d, L);
      o.legend = true;
      o.v = 16;
      setTimeout(
        () =>
          G.fish.includes(o) &&
          toast(
            `Something large is moving at ${Math.round(d)} m${homeward(L, G.hk) > 0 ? ", out in deeper water" : ""}.`,
          ),
        3200,
      );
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
  decor,
  stars,
  resize,
  START,
  span,
  offset,
  adrift,
  beside,
  floorAt,
  homeward,
  stray,
  shallow,
  moor,
  enterWater,
  reach,
  choose,
  addFish,
  popN,
  stock,
  comeMoonlit,
  setWx,
};

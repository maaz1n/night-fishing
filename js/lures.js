import { LURES, TOOLS, HIDDEN, DAYLIGHT, FISH, WATERS, ODD, DECOR } from "./data.js";
import { S, G } from "./state.js";
import { R, clamp, TAU, onRoute, calm } from "./util.js";
import { A } from "./audio.js";
import { has, marksOf } from "./mastery.js";
import { addFish, beside, homeward, floorAt } from "./scene.js";
import { guest } from "./myths.js";

/* ---------- Lures and the hidden kinds ---------- */
// The rules are in docs/lures.md.

const owned = (l) => S.own.includes(l.id),
  forSale = (l) => !l.gift && (l.route ? onRoute() : S.open > l.w),
  known = (l) => owned(l) || forSale(l),
  lockedHint = (l) =>
    l.gift
      ? "Catch your first fish."
      : l.route
        ? "Sold once the ferry route is open."
        : `Sold once you can reach ${WATERS[l.w].name}.`,
  // Tackle has a tab of its own from the first lure there is to have
  tackleOpen = () => LURES.some(known) || TOOLS.some(owned),
  // lures that can be had but have not been looked at
  unseen = () => LURES.filter((l) => known(l) && !S.lseen.includes(l.id)),
  lureOn = () => LURES.find((l) => l.id === S.wear.bait) || null;

// The bare hook counts as one for the two fish that come to nothing else.
const NONE = { id: "hook", name: "Bare hook" },
  wanted = (f) => (S.wear.bait || NONE.id) === f.hid;

// Put a lure on the line, or take it off with null. The first feather earns a glimpse of something.
function useLure(id) {
  S.wear.bait = id;
  // a hidden kind that came moonlit to another lure loses interest
  for (const o of G.fish) if (o.f.hid && !wanted(o.f)) o.leave = true;
  if (id === "feather" && !S.peek) S.peek = 1;
}

/* ----- what each lure does ----- */
// The two smallest and two largest kinds of each water, leaving out its legend
const SMALL = [],
  LARGE = [];
WATERS.forEach((_, w) => {
  const o = FISH.filter((f) => f.w === w && f.r < 3).sort((a, b) => a.c0 + a.c1 - b.c0 - b.c1);
  SMALL[w] = o.slice(0, 2).map((f) => f.id);
  LARGE[w] = o.slice(-2).map((f) => f.id);
});
// How much more often a kind comes with the lure on the line
function lureWeight(f) {
  switch (S.wear.bait) {
    case "feather":
      return SMALL[f.w].includes(f.id) ? 2.5 : 1;
    case "silver":
      return LARGE[f.w].includes(f.id) ? 2 : 1;
    case "beetle":
      return S.sp[f.id] ? 1 : 2;
    case "stormfly":
      return G.wx === "rain" && f.r ? 2.5 : 1;
    case "rag":
      return ODD.includes(f.form) ? 3 : 1;
  }
  return 1;
}
// How much further off fish notice the hook
const deepThird = () => G.hook > (WATERS[S.loc].floor * 2) / 3,
  lureReach = () => (S.wear.bait === "glowworm" && deepThird() ? 1.6 : 1);

/* ----- the hidden kinds ----- */
const hiddenIn = (w) => HIDDEN.find((f) => f.w === w),
  hiddenFound = () => HIDDEN.filter((f) => S.sp[f.id]).length,
  lureFor = (f) => LURES.find((l) => l.id === f.hid) || NONE,
  PITY = 20;
// Of the fish that come to the right lure at the right depth, how many are the hidden one.
// tech: this water's own way of fishing has just been used. Its weather helps too.
const hiddenChance = (f, tech) => {
  const wx = G.wx === f.wx;
  return tech && wx ? 0.25 : tech ? 0.16 : wx ? 0.12 : 0.08;
};
// Whether the hook could meet this water's hidden kind
function hunting() {
  const f = hiddenIn(S.loc);
  return f && S.wear.bait === f.hid && G.hook >= f.d0 && G.hook <= f.d1 && !homeward(f, G.hk)
    ? f
    : null;
}
// A fish is coming to the hook. Sometimes the hidden kind comes instead, and until it has been
// sketched it always comes within twenty tries. One that gets away leaves the count as it was, so a
// promised one is still promised. Returns the fish to bring in, if it is a new one.
function encounter(o, tech) {
  const f = !o.f.hid && !guest(o) && hunting();
  if (!f) return null;
  const first = !S.sp[f.id],
    n = (S.hunt[f.id] || 0) + 1;
  if (!(first && n >= PITY) && Math.random() >= hiddenChance(f, tech)) {
    if (first) S.hunt[f.id] = n;
    return null;
  }
  return shy(f);
}
// Bring in a kind that is kept secret, beside the hook
function shy(f) {
  const low = Math.max(f.d0, Math.min(f.d1, floorAt(G.hk) - 1)),
    h = addFish(false, clamp(G.hook + R(-0.6, 0.6), f.d0, low), f);
  if (!h) return null;
  // one chance: if it gets away it swims off, and does not come back to the hook
  h.leave = true;
  h.a = 0;
  h.v = 18;
  h.q = Math.max(h.q, Math.random() * 0.8);
  beside(h, R(130, 180));
  // a chime the first time each night, and only a shimmer to go on
  G.met = G.met || {};
  if (!G.met[f.id]) {
    G.met[f.id] = 1;
    A.note(1568, { a: 0.04, d: 1.1, g: 0.04 });
    A.note(2093, { t: 0.16, a: 0.04, d: 1.3, g: 0.035 });
    A.note(2637, { t: 0.32, a: 0.04, d: 1.5, g: 0.03 });
  }
  return h;
}
// The first time the feather goes on, a tiny golden tail heads into the Lantern Cove shallows.
// It does not stop for the hook.
function peek() {
  if (S.peek !== 1 || S.loc !== 0 || !["idle", "wait"].includes(G.mode)) return;
  const f = hiddenIn(0),
    o = addFish(false, 1.6, f);
  if (!o) return;
  S.peek = 2;
  o.x = G.hk + R(30, 70);
  o.dir = -1;
  o.v = 64;
  o.a = 0.2;
  o.leave = true;
  o.peek = true;
  A.note(2093, { a: 0.03, d: 0.9, g: 0.03 });
}

/* ----- rewards for hidden discoveries ----- */
const CHEST = 13, // the museum ornament for six of them
  SUNDIAL = 14; // and the one for both fish of the day
const allMarks = () => HIDDEN.every((f) => marksOf(f).every((k) => has(f, k)));
// The next reward that is due, once. A boat thing, or an ornament for the museum.
function hiddenPrize() {
  const d = DECOR.find(
    (d) =>
      d.hidden &&
      !S.own.includes(d.id) &&
      (d.hidden === "marks" ? allMarks() : hiddenFound() >= d.hidden),
  );
  if (d) {
    S.own.push(d.id);
    return d;
  }
  const g = S.aquarium.gifts;
  if (hiddenFound() >= 6 && !g.includes(CHEST)) {
    g.push(CHEST);
    return { chest: true, name: "Treasure chest", text: "Six discoveries with lures. A chest for one of your exhibits, under Ornaments at the museum." };
  }
  if (DAYLIGHT.every((f) => S.sp[f.id]) && !g.includes(SUNDIAL)) {
    g.push(SUNDIAL);
    return { sundial: true, name: "Sundial", text: "You found both the Daybreak Bream and the Midnight Sunfin. A sundial for one of your exhibits, under Ornaments at the museum." };
  }
  return null;
}

/* ----- drawing ----- */
// A lure hanging from its eye at 0,0, about s pixels long, with the hook below. t: time, for the
// way each one moves in the water. Nothing moves with reduced motion.
function drawLure(c, id, s, t = 0) {
  if (calm) t = 0;
  c.save();
  c.scale(s / 2, s / 2);
  c.lineJoin = c.lineCap = "round";
  const fill = (col, f) => {
    c.fillStyle = col;
    c.beginPath();
    f();
    c.fill();
  };
  const line = (col, w, f) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    f();
    c.stroke();
  };
  const glow = (x, y, r, col, a) => {
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha *= a;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  };
  if (id === "hook") {
    // the bare hook, for the menus
    fill("#ffe9ad", () => c.arc(0, 0.5, 0.3, 0, TAU));
    line("#9fb1c4", 0.14, () => {
      c.moveTo(0, 0.85);
      c.lineTo(0, 1.55);
      c.arc(-0.32, 1.55, 0.32, 0, Math.PI * 0.95);
    });
  } else if (id === "feather") {
    // turquoise, with a yellow tip, fluttering as it goes down
    c.translate(0, 0.1);
    c.rotate(Math.sin(t * 6) * 0.16);
    fill("#4fb8b0", () => {
      c.moveTo(0, 0);
      c.bezierCurveTo(0.62, 0.35, 0.5, 1.3, 0.04, 1.9);
      c.bezierCurveTo(-0.5, 1.3, -0.56, 0.35, 0, 0);
    });
    fill("#f3d36b", () => {
      c.moveTo(0.33, 1.42);
      c.quadraticCurveTo(0.2, 1.8, 0.04, 1.9);
      c.quadraticCurveTo(-0.2, 1.75, -0.31, 1.42);
      c.quadraticCurveTo(0, 1.55, 0.33, 1.42);
    });
    line("#2b6f78", 0.06, () => {
      for (let i = 0; i < 5; i++) {
        const y = 0.45 + i * 0.25;
        c.moveTo(0, y);
        c.lineTo(0.32 - i * 0.03, y + 0.22);
        c.moveTo(0, y);
        c.lineTo(-0.3 + i * 0.03, y + 0.24);
      }
    });
    line("#f6f0d8", 0.07, () => {
      c.moveTo(0, -0.1);
      c.quadraticCurveTo(0.05, 1, 0.04, 1.85);
    });
  } else if (id === "silver") {
    // a little silver fish with a red eye, swaying and catching the light
    c.rotate(Math.sin(t * 3) * 0.2);
    fill("#c9d6e2", () => {
      c.moveTo(0, 0.05);
      c.bezierCurveTo(0.42, 0.4, 0.4, 1.2, 0, 1.55);
      c.bezierCurveTo(-0.4, 1.2, -0.42, 0.4, 0, 0.05);
    });
    fill("#8fa3ba", () => {
      c.moveTo(0, 1.45);
      c.lineTo(0.3, 1.95);
      c.lineTo(0, 1.8);
      c.lineTo(-0.3, 1.95);
    });
    fill("#eef4fa", () => c.ellipse(-0.1, 0.8, 0.12, 0.5, 0, 0, TAU));
    fill("#d84a4a", () => c.arc(0.12, 0.36, 0.1, 0, TAU));
    const g = 0.5 + 0.5 * Math.sin(t * 2.3);
    c.globalAlpha *= 0.3 + g * 0.7;
    fill("#ffffff", () => c.ellipse(0.12, 0.6 + g * 0.6, 0.06, 0.16, 0, 0, TAU));
  } else if (id === "beetle") {
    // a clear blue shell on gold legs, that sparkles now and then
    line("#d9b04a", 0.07, () => {
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++) {
          c.moveTo(s * 0.2, 0.55 + i * 0.32);
          c.lineTo(s * 0.62, 0.42 + i * 0.42);
          c.lineTo(s * 0.7, 0.62 + i * 0.42);
        }
      c.moveTo(-0.08, 0.2);
      c.lineTo(-0.25, -0.05);
      c.moveTo(0.08, 0.2);
      c.lineTo(0.25, -0.05);
    });
    c.globalAlpha *= 0.78;
    fill("#7fc3ef", () => c.ellipse(0, 1, 0.44, 0.78, 0, 0, TAU));
    c.globalAlpha /= 0.78;
    fill("#2f6fa8", () => c.ellipse(0, 0.26, 0.24, 0.17, 0, 0, TAU));
    line("#2f6fa8", 0.05, () => {
      c.moveTo(0, 0.42);
      c.lineTo(0, 1.76);
    });
    fill("#e8f6ff", () => c.ellipse(-0.18, 0.75, 0.08, 0.26, 0.2, 0, TAU));
    const k = Math.max(0, Math.sin(t * 1.7) * 3 - 2);
    if (k > 0) {
      c.globalAlpha *= k;
      line("#ffffff", 0.06, () => {
        c.moveTo(0.22, 1.05);
        c.lineTo(0.22, 1.45);
        c.moveTo(0.02, 1.25);
        c.lineTo(0.42, 1.25);
      });
    }
  } else if (id === "stormfly") {
    // dark feathers bound with copper thread, trailing little bubbles
    c.rotate(Math.sin(t * 4) * 0.06);
    fill("#3c3f58", () => {
      c.moveTo(0, 0.3);
      c.quadraticCurveTo(0.75, 0.9, 0.36, 1.95);
      c.quadraticCurveTo(0.12, 1.2, 0, 0.6);
      c.quadraticCurveTo(-0.12, 1.2, -0.36, 1.95);
      c.quadraticCurveTo(-0.75, 0.9, 0, 0.3);
    });
    fill("#5d6487", () => {
      c.moveTo(0, 0.4);
      c.quadraticCurveTo(0.35, 1, 0.12, 1.7);
      c.lineTo(0, 1);
      c.lineTo(-0.12, 1.7);
      c.quadraticCurveTo(-0.35, 1, 0, 0.4);
    });
    fill("#1f2136", () => c.roundRect(-0.13, 0.05, 0.26, 0.9, 0.12));
    line("#d98a4e", 0.07, () => {
      for (let i = 0; i < 4; i++) {
        c.moveTo(-0.14, 0.2 + i * 0.2);
        c.lineTo(0.14, 0.3 + i * 0.2);
      }
    });
    c.strokeStyle = "#dcecff";
    c.lineWidth = 0.05;
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.6 + i / 3) % 1;
      c.globalAlpha = (1 - u) * 0.8;
      c.beginPath();
      c.arc(0.5 + Math.sin(u * 6 + i) * 0.1, 1.2 - u * 1.6, 0.07 + u * 0.06, 0, TAU);
      c.stroke();
    }
    c.globalAlpha = 1;
  } else if (id === "glowworm") {
    // a green worm, curling, with a light that rises and falls
    const p = 0.6 + 0.4 * Math.sin(t * 2.2),
      wv = Math.sin(t * 2.6) * 0.18;
    glow(0, 1, 1.4, "#b6ff9a", 0.55 * p);
    const path = () => {
      c.moveTo(0, 0.1);
      c.bezierCurveTo(0.55 + wv, 0.5, -0.55 - wv, 0.95, 0.1, 1.35);
      c.quadraticCurveTo(0.5 + wv, 1.6, 0.15, 1.9);
    };
    line("#3f8f4a", 0.42, path);
    line(`rgb(${150 + p * 60},255,${120 + p * 40})`, 0.26, path);
    line("#e9ffd6", 0.06, () => {
      for (let i = 0; i < 5; i++) {
        const y = 0.35 + i * 0.3;
        c.moveTo(-0.1, y);
        c.lineTo(0.1, y + 0.04);
      }
    });
  } else if (id === "spoon") {
    // a hammered silver spoon, rocking from side to side
    c.rotate(Math.sin(t * 4.2) * 0.42);
    fill("#b9c6d4", () => {
      c.moveTo(0, 0.05);
      c.bezierCurveTo(0.55, 0.3, 0.6, 1.6, 0, 1.95);
      c.bezierCurveTo(-0.6, 1.6, -0.55, 0.3, 0, 0.05);
    });
    const g = 0.5 + 0.5 * Math.sin(t * 4.2);
    fill(`rgba(255,255,255,${0.35 + g * 0.5})`, () => c.ellipse(-0.18, 0.9, 0.12, 0.55, 0.15, 0, TAU));
    fill("#8d9bb0", () => {
      for (const [x, y] of [
        [0.18, 0.6],
        [0.05, 1.1],
        [0.25, 1.35],
        [-0.12, 1.55],
        [0.12, 1.7],
      ])
        c.ellipse(x, y, 0.07, 0.05, 0, 0, TAU);
    });
    fill("#e05d4f", () => c.arc(0, 1.86, 0.08, 0, TAU));
  } else if (id === "rag") {
    // a pink shrimp sewn from an old sleeve, legs drifting and threads loose
    const d = Math.sin(t * 2) * 0.12;
    line("#f3c3cf", 0.04, () => {
      c.moveTo(0.1, 0.2);
      c.quadraticCurveTo(0.6 + d, 0.1, 0.75, -0.2);
      c.moveTo(-0.05, 0.2);
      c.quadraticCurveTo(-0.5 - d, 0, -0.62, -0.25);
    });
    for (let i = 0; i < 5; i++)
      fill(i % 2 ? "#e98aa3" : "#f4a3b6", () =>
        c.ellipse(Math.sin(i * 0.7) * 0.2, 0.35 + i * 0.3, 0.3 - i * 0.025, 0.2, 0, 0, TAU),
      );
    fill("#e07a95", () => {
      c.moveTo(0.18, 1.6);
      c.lineTo(0.42, 1.98);
      c.lineTo(0, 1.82);
      c.lineTo(-0.42, 1.98);
      c.lineTo(-0.18, 1.6);
    });
    line("#c45d7a", 0.05, () => {
      for (let i = 0; i < 4; i++) {
        const y = 0.5 + i * 0.28;
        c.moveTo(-0.2, y);
        c.quadraticCurveTo(-0.45, y + 0.1, -0.5 + Math.sin(t * 3 + i) * 0.1, y + 0.32);
      }
    });
    line("#7a5aa0", 0.04, () => {
      c.moveTo(0.25, 1.2);
      c.quadraticCurveTo(0.55, 1.35 + d, 0.48, 1.7);
    });
    fill("#2b2238", () => c.arc(0.12, 0.3, 0.06, 0, TAU));
  } else if (id === "spinner") {
    // a pearl disc with a crescent blade, slowly turning, with a pale shimmer
    const k = Math.cos(t * 2.4);
    glow(0, 1.1, 1.1, "#e4e8ff", 0.35 + 0.15 * Math.abs(k));
    line("#c9cfe0", 0.06, () => {
      c.moveTo(0, 0);
      c.lineTo(0, 1.95);
    });
    c.save();
    c.translate(0, 0.62);
    c.scale(Math.max(0.12, Math.abs(k)), 1);
    fill(k > 0 ? "#f4f1ff" : "#cbd2ee", () => c.ellipse(0, 0, 0.5, 0.42, 0, 0, TAU));
    fill(k > 0 ? "#b9c2e8" : "#eef0ff", () => {
      c.arc(0.12, 0, 0.34, -1.2, 1.2);
      c.arc(0.3, 0, 0.3, 1.1, -1.1, true);
    });
    c.restore();
    fill("#e6ddc8", () => c.ellipse(0, 1.4, 0.2, 0.32, 0, 0, TAU));
    fill("#f4d58a", () => c.arc(0, 1.82, 0.12, 0, TAU));
  }
  c.restore();
}
// A lure on a canvas of its own, for the menus. dark: a silhouette, for one not yet sold.
function paintLure(cv, id, dark = false, t = 0) {
  const r = Math.min(globalThis.devicePixelRatio || 1, 3),
    w = cv.clientWidth || 64,
    h = cv.clientHeight || 64;
  if (cv.width !== Math.round(w * r)) cv.width = Math.round(w * r);
  if (cv.height !== Math.round(h * r)) cv.height = Math.round(h * r);
  const c = cv.getContext("2d");
  c.setTransform(r, 0, 0, r, 0, 0);
  c.clearRect(0, 0, w, h);
  const s = Math.min(w * 0.85, h * 0.78);
  c.save();
  c.translate(w / 2, (h - s) / 2 - s * 0.02);
  // the line it hangs from
  c.strokeStyle = dark ? "#8795ac" : "#9fb1c4";
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(0, -h);
  c.lineTo(0, 2);
  c.stroke();
  drawLure(c, id, s, t);
  c.restore();
  if (dark) {
    c.globalCompositeOperation = "source-in";
    c.fillStyle = "#8795ac";
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = "source-over";
  }
}

export {
  owned,
  forSale,
  known,
  lockedHint,
  tackleOpen,
  unseen,
  lureOn,
  useLure,
  SMALL,
  LARGE,
  lureWeight,
  lureReach,
  hiddenIn,
  hiddenFound,
  lureFor,
  hiddenChance,
  hunting,
  encounter,
  shy,
  wanted,
  PITY,
  peek,
  CHEST,
  SUNDIAL,
  hiddenPrize,
  drawLure,
  paintLure,
};

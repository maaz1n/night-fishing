import { S, G } from "./state.js";
import { W, H, SURF } from "./scene.js";
import { kit, person, rowboat } from "./sketches.js";
import { UI } from "./ui.js";
import { A } from "./audio.js";
import { save } from "./save.js";
import { $, calm, clamp, rng } from "./util.js";

/* ---------- The opening ---------- */
// A harbour artist borrows a boat. The bottles will tell you whose it is.
// The last panel is a hole in the page, with the game itself behind it.
const CREAM = "#f6ecd2",
  GOLD = "#f3cd6c",
  WOOD = "#b98a63",
  DUSK = ["#8791cd", "#a9a4d2", "#e8c0bd"],
  DEEP = "#6f8fc0";

// pic: the drawing, or nothing for the hole. at: how much room the drawing needs, across and down
const PANELS = [
  {
    say: "You’d drawn every boat in Lantern Cove.",
    see: "You sit on the pier with a sketchbook full of boats. One round window glows across the harbour.",
    pic: harbour,
    at: [250, 142],
  },
  {
    say: "Perhaps it was time to draw what swam beneath them.",
    see: "A notice on the pier reads, “The Night Museum. We buy sketches of fish. All kinds welcome.” A little fish with a crooked tail marks the corner.",
    pic: notice,
    at: [152, 122],
  },
  {
    say: "A note was tied to the little boat.",
    see: "“Take her out whenever you like. Sit on the right. The left side leaks.” You climb in with your sketchbook and sit opposite a wet seat.",
    pic: seats,
    at: [152, 166],
  },
  {
    say: "And so, one quiet night, you went fishing.",
    see: "You light the lantern and push off into the cove.",
  },
];

/* ----- what the drawings share ----- */
// b: the edges of the panel, as [left, top, right, bottom]
function sky(d, [l, t, r, b], y) {
  const { c } = d,
    g = c.createLinearGradient(0, t, 0, y),
    n = rng(7);
  DUSK.forEach((color, i) => g.addColorStop(i / 2, color));
  c.fillStyle = g;
  c.fillRect(l, t, r - l, y - t + 1);
  // where the brush went over it twice
  for (let i = 0; i < 5; i++)
    d.pool(l + n() * (r - l), t + n() * (y - t), 50 + n() * 40, 7 + n() * 7, i % 2 ? "#ffffff" : "#6a74ba", 0.3);
  for (let i = 0; i < 26; i++)
    d.dot(l + n() * (r - l), t + n() * (y - t) * 0.75, 0.5 + n() * 0.6, "#fffbe6");
  const w = c.createLinearGradient(0, y, 0, b);
  w.addColorStop(0, "#93add2");
  w.addColorStop(1, DEEP);
  c.fillStyle = w;
  c.fillRect(l, y, r - l, b - y);
}
// short lines on the water, further apart as they come nearer
function ripples(d, [l, , r, b], y, seed) {
  const n = rng(seed);
  for (let v = y + 7, k = 0; v < b; v += 6 + k * 1.6, k++)
    for (let x = l - n() * 40; x < r; x += 46 + n() * 50) {
      d.c.save();
      d.c.globalAlpha = 0.6;
      d.wave(v, x, x + 12 + n() * 22, 1, 1.2);
      d.c.restore();
    }
}
// paint that covers what is behind it, and then the ink
function solid(d, color, pts, w = 1.6) {
  d.tint(CREAM, pts, 1);
  d.shape(color, pts, w, 0.95);
}
const box = (x, y, w, h) => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
function pile(d, x, y, y1, w = 7) {
  solid(d, "#a07f6c", box(x - w / 2, y, w, y1 - y));
  d.hatch(x - w / 2, y + 5, w, 9, 2, 0.6);
}
const drop = (d, x, y, s = 1) => {
  const p = [
    [x, y - 5 * s],
    [x + 4 * s, y + 2 * s, x, y + 3 * s],
    [x - 4 * s, y + 2 * s, x, y - 5 * s],
  ];
  d.tint("#d9ecfa", p, 1);
  d.ink(p, 1.1);
};

// a rowing boat that hides what is behind it, with its lantern out
function moored(d, x, y, s, people) {
  const p = (u, v) => [x + u * s, y + v * s];
  d.tint(CREAM, [p(-54, -8), [...p(0, -1), ...p(56, -11)], [...p(48, 12), ...p(36, 14)], p(-36, 14), [...p(-50, 10), ...p(-54, -8)]], 1);
  d.tint(CREAM, box(...p(-43, -40), 10 * s, 14 * s), 1);
  rowboat(d, x, y, s, people, 0);
}

/* ----- the drawings ----- */
// Middle of each at 0, 0. They go on past the room they need, out to the edges of the panel.
function harbour(d, b) {
  const [l, , r, low] = b,
    { ink, ring, pool, c } = d,
    y = 22;
  sky(d, b, y);
  d.moon(12, -32, 9);
  // the hills and the lighthouse
  const hill = (color, pts) => {
    d.tint(color, [[l - 9, y], [l - 9, pts[0][1]], ...pts, [r + 9, y]], 0.85);
    ink([[l - 9, pts[0][1]], ...pts], 1.1);
  };
  hill("#8d86bb", [
    [l, 6],
    [-90, -12, -30, 6],
    [30, 14, 60, 4],
    [110, -10, r + 9, 2],
  ]);
  solid(
    d,
    "#a9a5c4",
    [
      [-94, 10],
      [-92, -16],
      [-86, -16],
      [-84, 10],
    ],
    1.2,
  );
  solid(d, GOLD, box(-92, -22, 6, 6), 1);
  ink(
    [
      [-94, -22],
      [-89, -28],
      [-84, -22],
    ],
    1.2,
  );
  // the houses, nearly all of them asleep
  const house = (x, w, h, color = "#8f86b4") => {
    solid(d, color, box(x, y - h, w, h), 1.2);
    solid(
      d,
      "#6f6a9e",
      [
        [x - 3, y - h],
        [x + w / 2, y - h - w * 0.55],
        [x + w + 3, y - h],
      ],
      1.2,
    );
  };
  for (let x = 102; x < r; x += 21) house(x, 16, 11 + ((x * 7) % 5));
  house(20, 14, 10);
  house(39, 14, 12);
  // and the one that is not
  const wx = 79;
  pool(wx, y - 14, 48, 42, GOLD, 1);
  house(wx - 17, 34, 27, "#b5a0b4");
  solid(d, "#8f86b4", box(wx + 8, y - 50, 5, 11), 1.1);
  ink(
    [
      [wx + 10, y - 53],
      [wx + 3, y - 58, wx + 11, y - 63],
      [wx + 18, y - 68, wx + 11, y - 73],
    ],
    0.9,
  );
  pool(wx, y - 14, 22, 22, "#ffe9a0", 1);
  ring(wx, y - 14, 8.5, 8.5, "#ffe39a", 1.7, 1);
  ink(
    [
      [wx - 8, y - 14],
      [wx + 8, y - 14],
    ],
    1.1,
  );
  ink(
    [
      [wx, y - 22],
      [wx, y - 6],
    ],
    1.1,
  );
  // its light on the water
  d.wave(y, l, r, 1.4, 1);
  for (let i = 0; i < 6; i++) pool(wx + (i % 2 ? 3 : -3), y + 5 + i * 5, 19 - i * 1.6, 2.6, "#ffe39a", 0.95);
  ripples(d, b, y, 3);
  // the pier, in from the left, and you on it
  const py = 34;
  for (const x of [-116, -78, -40]) pile(d, x, py + 3, low + 5);
  for (let x = -154; x > l - 20; x -= 38) pile(d, x, py + 3, low + 5);
  solid(d, "#c39c7c", [
    [l - 9, py - 3],
    [-32, py - 3],
    [-32, py + 4],
    [l - 9, py + 4],
  ]);
  for (let x = -44; x > l; x -= 13)
    ink(
      [
        [x, py - 3],
        [x, py + 4],
      ],
      0.8,
    );
  pile(d, -36, py - 14, py + 4, 6);
  c.save();
  // Legs over the edge of the pier, sketchbook open on your knees.
  c.translate(-66, py - 3);
  c.scale(1.25, 1.25);
  for (const x of [-4, 3]) ink([[x, 0], [x + 3, 10], [x + 6, 10]], 2.6);
  person(d, 0, 0, "y", 0.12);
  sketchbook(d, 6, -7, 1);
  c.restore();
  // the boat, with nobody in it
  ink(
    [
      [-36, py - 9],
      [-26, py + 12, -11, py + 5],
    ],
    1.2,
  );
  moored(d, 34, 40, 0.86, []);
  d.wave(51, -20, 88, 1.5, 1.6);
  d.wave(56, 0, 60, 1, 1.2);
}

function sketchbook(d, x, y, size) {
  const { c, ink } = d;
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.rotate(-0.14);
  solid(d, "#fff8e1", [
    [-14, -7], [-6, -9, 0, -5], [7, -8, 14, -6], [13, 6], [6, 4, 0, 7], [-7, 4, -13, 6],
  ], 1.2);
  ink([[0, -5], [0, 7]], 0.8);
  for (const u of [-7, 7]) ink([[u - 4, 0], [u, 2, u + 4, 0], [u + 2, 3], [u - 2, 3], [u - 4, 0]], 0.75);
  ink([[-8, 0], [-8, -5], [-5, -1], [-8, -1]], 0.75);
  c.restore();
}

function seats(d, b, wide) {
  const [l, , r] = b,
    { c, ink, pool, text } = d,
    x = wide ? 73 : 0,
    y = wide ? 12 : 51;
  sky(d, b, y - 21);
  d.wave(y - 21, l, r, 1.2, 1);
  ripples(d, b, y - 21, 5);
  // The note hangs from the lantern post. Its handwriting turns up again in the bottles.
  c.save();
  c.translate(wide ? -65 : 0, wide ? 0 : -36);
  c.rotate(0.028);
  pool(0, 4, 87, 56, "#3b4a78", 0.4);
  solid(d, "#fff7dc", [[-67, -37], [66, -37], [68, 37], [-66, 38]], 1.3);
  if (wide) {
    d.ring(58, -26, 3, 3, WOOD, 1, 1);
    ink([[58, -26], [73, -6, 90, -25]], 1.5);
  } else {
    d.ring(-58, 29, 3, 3, WOOD, 1, 1);
    ink([[-58, 29], [-79, 55, -49, 59]], 1.5);
  }
  text("Take her out", 0, -20, 16);
  text("whenever you like.", 0, -3, 16);
  text("Sit on the right.", 0, 14, 16);
  text("The left side leaks.", 3, 31, 15);
  c.restore();
  // The boat dips to the left, where the water comes in
  c.save();
  c.translate(x, y + 8);
  c.rotate(-0.05);
  pool(-22, -10, 26, 14, "#d9ecfa", 0.5);
  for (const x of [-28, -12]) solid(d, WOOD, box(x, -9, 4, 9), 1.2);
  solid(d, WOOD, box(-32, -13, 27, 5), 1.4);
  d.tint("#bfe0f5", [
    [-30, -13],
    [-19, -18, -8, -13],
  ], 1);
  ink(
    [
      [-30, -13],
      [-19, -18, -8, -13],
    ],
    1.1,
  );
  moored(d, 0, 0, 1.06, [[24, "y", 0.03]]);
  // a scarf, as you wear on the water
  c.save();
  c.translate(25.6, -4.3);
  c.scale(1.06, 1.06);
  solid(
    d,
    "#d4705c",
    [
      [-7, -23],
      [0, -19, 7, -23],
      [6, -19],
      [0, -15, -6, -19],
    ],
    1.1,
  );
  sketchbook(d, 0, -6, 0.57);
  c.restore();
  for (const [x, v, s] of [
    [-19, -26, 0.9],
    [-26, -23, 0.6],
    [-11, -22, 0.6],
  ])
    drop(d, x, v, s);
  c.restore();
  d.wave(y + 21, x - 64, x + 64, 1.6, 1.8);
  d.wave(y + 28, x - 48, x + 40, 1.1, 1.3);
}

function notice(d, b) {
  const [l, , r, low] = b,
    { c, ink, text, dot, pool } = d,
    y = 48;
  sky(d, b, y - 20);
  d.wave(y - 20, l, r, 1.2, 1);
  // the post it is nailed to
  pile(d, 0, -74, y + 4, 15);
  // the boards
  solid(d, "#c39c7c", [
    [l - 9, y],
    [r + 9, y],
    [r + 9, low + 9],
    [l - 9, low + 9],
  ]);
  for (let v = y + 11, k = 0; v < low; v += 13 + k * 3, k++)
    ink(
      [
        [l - 9, v],
        [r + 9, v],
      ],
      1,
    );
  c.save();
  c.translate(0, -3);
  c.rotate(-0.035);
  pool(3, 5, 78, 60, "#3b4a78", 0.35);
  const sheet = [
    [-67, -53],
    [67, -53],
    [66, 38],
    [53, 51],
    [-67, 50],
  ];
  c.fillStyle = "#fdf6e3";
  c.beginPath();
  sheet.forEach((p) => c.lineTo(...p));
  c.fill();
  ink([...sheet, sheet[0]], 1.8);
  // one corner has come up
  ink([[66, 38], [54, 38], [53, 51]], 1.2);
  dot(0, -47, 1.8);
  text("The Night Museum", 0, -29, 13.5, '"Averia Serif Libre"');
  ink([[-54, -22], [54, -22]], 0.9);
  text("We buy sketches", 0, -5, 16);
  text("of fish.", 0, 11, 16);
  text("All kinds welcome.", 0, 29, 14);
  d.fishlet(-38, 40, 0.75, "#8fb4d6");
  c.restore();
}

/* ----- the page ----- */
let at = 0, // how many panels are showing
  last = 0,
  after = null,
  watcher = null;
const figures = () => [...$("strip").children];

function draw(fig, p) {
  const cv = fig.querySelector("canvas"),
    q = Math.min(devicePixelRatio || 1, 3),
    w = fig.clientWidth,
    h = fig.clientHeight;
  if (!w || !h) return;
  cv.width = Math.round(w * q);
  cv.height = Math.round(h * q);
  const c = cv.getContext("2d");
  c.scale(q, q);
  c.lineCap = c.lineJoin = "round";
  if (p.pic) {
    // In landscape put the caption beside the poster, and the note beside the boat.
    const wide = w > h * 1.5,
      beside = wide && p.pic === notice;
    fig.classList.toggle("beside", beside);
    const [pw, ph] = wide && p.pic === seats ? [274, 86] : p.at,
      top = beside ? 0 : Math.min(fig.querySelector("figcaption").offsetHeight, h * 0.6),
      left = beside ? w * 0.44 : 0,
      s = Math.min((w - left) / pw, (h - top) / ph),
      x = (w + left) / 2,
      y = (h + top) / 2;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    p.pic(kit(c, 0.8), [-x / s, -y / s, (w - x) / s, (h - y) / s], wide);
    c.restore();
  }
  // the frame, gone round by hand
  const d = kit(c, 1.2);
  for (const [i, wide] of [
    [1.6, 2.6],
    [2.6, 0.9],
  ])
    d.ink([...box(i, i, w - i * 2, h - i * 2), [i, i]], wide);
}
// Where something on the page is, as [left, top, right, bottom] on the stage
function edges(el) {
  const s = $("stage").getBoundingClientRect(),
    b = el.getBoundingClientRect();
  return [b.left - s.left, b.top - s.top, b.left - s.left + b.width, b.top - s.top + b.height];
}
// The part of the game to show in the hole: the boat, on the waterline
function view([x, y, r, low]) {
  const w = r - x,
    h = low - y,
    k = Math.max(w / W, h / H),
    from = clamp(SURF - (h / k) * 0.68, 0, H - h / k);
  return `translate(${(x + r - W * k) / 2}px, ${y - from * k}px) scale(${k})`;
}
function layout() {
  if (!after) return;
  figures().forEach((fig, i) => draw(fig, PANELS[i]));
  if (at > 3) {
    $("cv").style.transformOrigin = "0 0";
    $("cv").style.transform = view(edges(figures()[3]));
  }
}
function turn() {
  const p = PANELS[at];
  figures()[at].classList.add("on");
  at++;
  last = performance.now();
  $("tale").textContent += ` ${p.say} ${p.see}`;
  if (at < PANELS.length) return;
  // nothing but the water behind the hole
  $("stage").classList.add("telling");
  $("skip").hidden = true;
  $("onward").textContent = "Start fishing";
  layout();
}
function next() {
  // a double tap turns one panel, not two
  if (!after || performance.now() - last < 250) return;
  if (at === PANELS.length) return finish();
  turn();
  A.tap();
}
const OPEN = 1500, // how long the last panel takes to open, in ms
  WAIT = 140; // and how long its words have to go first
// The edges of the last panel slide out to the edges of the screen, and take the paper and the other
// panels with them. The game grows into place behind, in step, and only then come the controls.
function open(hole) {
  const [x, y, r, low] = hole,
    page = $("page"),
    figs = figures(),
    last = figs[3],
    all = [],
    run = (el, frames, time) => all.push(el.animate(frames, time)),
    time = { duration: OPEN, delay: WAIT, easing: "cubic-bezier(0.6, 0, 0.2, 1)", fill: "both" },
    gone = { duration: WAIT + 80, fill: "forwards" },
    out = 5, // a little past the edge, so the ink goes too
    // each sheet: where it lies, and how far it has to go
    sheets = [
      [[0, 0, x, H], [-x - out, 0]],
      [[r, 0, W, H], [W - r + out, 0]],
      [[0, 0, W, y], [0, -y - out]],
      [[0, low, W, H], [0, H - low + out]],
    ],
    // each line of the frame, and where it ends up. They get longer as they go, but no thicker
    ink = 2.8,
    ends = [-out, -out, W + out, H + out],
    lines = [0, 1, 2, 3].map((i) =>
      [hole, ends].map((e) => {
        const l = [...e];
        i < 2 ? (l[i + 2] = l[i] + ink) : (l[i - 2] = l[i] - ink);
        return l;
      }),
    ),
    lay = (name, [a, b, c, d]) => {
      const el = document.createElement("i");
      el.className = name;
      Object.assign(el.style, { left: `${a}px`, top: `${b}px`, width: `${c - a}px`, height: `${d - b}px` });
      page.append(el);
      return el;
    },
    slide = ([u, v]) => [{ transform: "none" }, { transform: `translate(${u}px, ${v}px)` }];
  for (const [at, by] of sheets) run(lay("leaf", at), slide(by), time);
  for (const [a, b] of lines)
    run(
      lay("rule", a),
      [
        { transform: "none" },
        {
          transform: `translate(${b[0] - a[0]}px, ${b[1] - a[1]}px) scale(${(b[2] - b[0]) / (a[2] - a[0])}, ${(b[3] - b[1]) / (a[3] - a[1])})`,
        },
      ],
      time,
    );
  // each of the other panels goes with the sheet it is drawn on
  for (const fig of figs.slice(0, 3)) run(fig, slide(sheets[edges(fig)[3] <= y ? 2 : 0][1]), time);
  last.classList.add("open");
  for (const el of [last.querySelector("figcaption"), $("turn")]) run(el, [{ opacity: 1 }, { opacity: 0 }], gone);
  const cv = $("cv");
  cv.style.transformOrigin = "0 0";
  run(cv, [{ transform: view(hole) }, { transform: "none" }], time);
  for (const el of $("stage").children)
    if (el !== cv && el !== $("intro"))
      el.animate([{ opacity: 0, offset: 0 }], { duration: 500, delay: WAIT + OPEN * 0.72, fill: "backwards" });
  return all;
}
// Skipped, or read to the end. The last panel opens out into the game.
function finish() {
  if (!after) return;
  const el = $("intro"),
    whole = at === PANELS.length && !calm,
    hole = whole && edges(figures()[3]),
    then = after,
    clear = () => {
      el.hidden = true;
      $("strip").innerHTML = $("tale").textContent = "";
      for (const i of [...$("page").querySelectorAll("i")]) i.remove();
    };
  after = null;
  watcher?.disconnect();
  UI.open = null;
  A.tap();
  $("cv").style.transform = $("cv").style.transformOrigin = "";
  $("stage").classList.remove("telling");
  document.activeElement?.blur();
  then();
  // nothing can be cast before the water is there
  G.cool = whole ? (WAIT + OPEN) / 1000 : 0.3;
  if (calm) return clear();
  const all = whole ? open(hole) : [el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: "forwards" })];
  all[0].onfinish = () => {
    clear();
    $("cv").style.transformOrigin = "";
    for (const a of all) a.cancel();
  };
}
// then: what to do once it is over
function tell(then = () => {}) {
  if (after) return;
  after = then;
  at = 0;
  UI.open = "intro";
  UI.at = performance.now();
  G.hold = false;
  const el = $("intro");
  $("strip").innerHTML = PANELS.map(
    (p) => `<figure><canvas></canvas><figcaption>${p.say}</figcaption></figure>`,
  ).join("");
  $("tale").textContent = "";
  $("skip").hidden = false;
  $("onward").textContent = "Next";
  el.hidden = false;
  watcher = new ResizeObserver(layout);
  watcher.observe($("strip"));
  layout();
  hands().then(layout);
  if (calm) while (at < PANELS.length) turn();
  else {
    el.animate([{ opacity: 0 }, { opacity: 1 }], 350);
    turn();
  }
  $("onward").focus({ preventScroll: true });
}
// the handwriting and the museum's lettering, which the drawings cannot wait for by themselves
const hands = () =>
  Promise.all(
    ['16px "Patrick Hand"', '16px "Averia Serif Libre"'].map((f) => document.fonts.load(f)),
  ).catch(() => {});
// Nothing has ever been saved here, so this is somebody's first night
const newcomer = () => !S.rev && !S.caught;
// Told once. The save says so, by being there.
const tellOnce = (then) =>
  tell(() => {
    save();
    then();
  });

// A tap on the page leaves the keyboard where it was, on the button
$("intro").onmousedown = (e) => {
  if (!e.target.closest("button")) e.preventDefault();
};
$("intro").onclick = (e) => {
  if (e.target.closest("#skip")) finish();
  else next();
};

export { tell, tellOnce, finish, newcomer, hands };

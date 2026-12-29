import { TAU, rng } from "./util.js";
import { drawFish, fitFish } from "./fish.js";

/* ---------- Pen and watercolour for the comics and first catch ---------- */
const INK = "#3b4a78",
  GOLD = "#f3cd6c",
  PALE = "#f8ebb8",
  WOOD = "#b98a63",
  STONE = "#b9c1cf";

// The pens and brushes. A path is a list of points, [x, y] straight on or [cx, cy, x, y] round a
// curve.
function kit(c, shake) {
  const r = rng(41),
    off = () => (r() - 0.5) * 2 * shake,
    trace = (pts, steady) => {
      c.beginPath();
      let x = 0,
        y = 0;
      pts.forEach((p, i) => {
        const [a, b] = p.slice(-2);
        if (!i) c.moveTo(a, b);
        else if (p.length > 2) c.quadraticCurveTo(...p);
        else if (steady) c.lineTo(a, b);
        else c.quadraticCurveTo((x + a) / 2 + off(), (y + b) / 2 + off(), a, b);
        x = a;
        y = b;
      });
    },
    ink = (pts, w = 1.7, color = INK) => {
      trace(pts);
      c.strokeStyle = color;
      c.lineWidth = w;
      c.stroke();
    },
    // colour never quite keeps inside the lines
    tint = (color, pts, a = 0.6) => {
      c.save();
      c.translate(1.4, 1.2);
      trace(pts, true);
      c.globalAlpha *= a;
      c.fillStyle = color;
      c.fill();
      c.restore();
    },
    shape = (color, pts, w, a) => {
      if (color) tint(color, pts, a);
      ink([...pts, pts[0].slice(-2)], w);
    },
    ring = (x, y, rx, ry = rx, color, w = 1.7, a = 0.6) => {
      const turn = off() * 0.2;
      if (color) {
        c.save();
        c.globalAlpha *= a;
        c.fillStyle = color;
        c.beginPath();
        c.ellipse(x + 1.2, y + 1, rx, ry, 0, 0, TAU);
        c.fill();
        c.restore();
      }
      if (!w) return;
      c.strokeStyle = INK;
      c.lineWidth = w;
      c.beginPath();
      // the ends of the line pass each other
      c.ellipse(x, y, rx, ry, turn, 0.2, TAU + 0.2 + shake * 0.12);
      c.stroke();
    },
    dot = (x, y, q, color = INK) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, q, 0, TAU);
      c.fill();
    },
    // a pool of colour with no edge
    pool = (x, y, rx, ry, color, a = 0.5) => {
      c.save();
      c.translate(x, y);
      c.scale(rx, ry);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, color);
      g.addColorStop(0.45, color + "88");
      g.addColorStop(1, color + "00");
      c.globalAlpha *= a;
      c.fillStyle = g;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    },
    wave = (y, x0, x1, w = 1.6, high = 2.2) => {
      c.beginPath();
      for (let x = x0; x <= x1; x += 4) c.lineTo(x, y + Math.sin(x * 0.16) * high);
      c.strokeStyle = INK;
      c.lineWidth = w;
      c.stroke();
    },
    hatch = (x, y, w, h, n = 6, a = 0.5) => {
      c.save();
      c.globalAlpha *= a;
      for (let i = 0; i < n; i++) {
        const u = x + ((i + 0.5) / n) * w;
        ink(
          [
            [u + h * 0.18, y],
            [u - h * 0.18, y + h],
          ],
          0.9,
        );
      }
      c.restore();
    },
    text = (s, x, y, size, font = '"Patrick Hand"', align = "center") => {
      c.fillStyle = INK;
      c.font = `${size}px ${font}, cursive`;
      c.textAlign = align;
      c.fillText(s, x, y);
    },
    moon = (x, y, q) => {
      pool(x, y, q * 2.1, q * 2.1, GOLD, 0.45);
      ring(x, y, q, q, PALE, 1.7, 1);
      ring(x - q * 0.3, y - q * 0.2, q * 0.2, q * 0.17, null, 0.9);
      ring(x + q * 0.28, y + q * 0.3, q * 0.26, q * 0.22, null, 0.9);
    },
    fishlet = (x, y, s, color) => {
      const p = (u, v) => [x + u * s, y + v * s],
        body = [p(13, 0), [...p(3, -9), ...p(-9, 0)], [...p(3, 9), ...p(13, 0)]];
      if (color) tint(color, body, 0.7);
      ink(body, 1.4);
      ink([p(-9, 0), p(-18, -8), p(-15, 0.5), p(-21, 5), p(-9, 0)], 1.4);
      dot(...p(7, -1.4), 1.1 * Math.max(1, s * 0.8));
    };
  return {
    c,
    r,
    ink,
    tint,
    shape,
    ring,
    dot,
    pool,
    wave,
    hatch,
    text,
    moon,
    fishlet,
  };
}

// The fisherman, sitting with the seat at x, y.
function person(d, x, y, lean = 0) {
  const { c, tint, ink, ring, dot } = d,
    body = [
      [-9, 0],
      [-9, -20, -1, -21],
      [8, -20, 9, 0],
    ];
  c.save();
  c.translate(x, y);
  c.rotate(lean);
  tint("#5a70ac", body, 0.75);
  ink(body, 1.6);
  ring(0, -28, 6.4, 6.6, "#f0c9ab", 1.6, 0.9);
  tint(GOLD, [[-12, -31], [12, -31], [6, -32], [0, -42, -6, -32]], 0.9);
  ink([[-12, -31], [0, -29, 12, -31]], 1.5);
  ink([[-6, -32], [0, -43, 6, -32]], 1.5);
  d.shape("#d4705c", [[-7, -23], [0, -19, 7, -23], [6, -19], [0, -15, -6, -19]], 1.1, 1);
  dot(3.6, -28.5, 0.9);
  c.restore();
}
// Leave the seat empty for a moored boat.
function rowboat(d, x, y, s, seat, lean = 0, lamp = 1) {
  const { c, shape, ink, tint, pool } = d;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  if (lamp) pool(-38, -31, 34, 32, GOLD, 0.8 * lamp);
  ink(
    [
      [-45, -5],
      [-45, -44],
      [-44, -49, -38, -47],
    ],
    1.9,
  );
  shape(
    lamp ? GOLD : STONE,
    [
      [-42, -40],
      [-34, -40],
      [-33, -26],
      [-43, -26],
    ],
    1.4,
    0.9,
  );
  ink(
    [
      [-44, -40],
      [-38, -47],
      [-32, -40],
    ],
    1.4,
  );
  // down as far as the rail
  c.save();
  c.beginPath();
  c.moveTo(-90, -90);
  c.lineTo(-54, -8);
  c.quadraticCurveTo(0, -1, 56, -11);
  c.lineTo(90, -90);
  c.clip();
  if (seat != null) person(d, seat, -4, lean);
  c.restore();
  const hull = [
    [-54, -8],
    [0, -1, 56, -11],
    [48, 12, 36, 14],
    [-36, 14],
    [-50, 10, -54, -8],
  ];
  tint(WOOD, hull, 0.7);
  ink(hull, 1.8);
  ink(
    [
      [-50, 1],
      [0, 8, 51, -1],
    ],
    1,
  );
  c.restore();
}

// The first entry in your book. Use the catch's own silhouette and markings, in the
// same pose and at the same scale as paintInto so the ink meets the fish as it appears.
function firstSketch(cv, f) {
  const r = Math.min(devicePixelRatio || 1, 3),
    w = cv.clientWidth,
    h = cv.clientHeight,
    { L, x, y } = fitFish(f, w, h),
    c = cv.getContext("2d");
  cv.width = w * r;
  cv.height = h * r;
  c.scale(r, r);
  c.translate(w / 2 + x, h / 2 + y);
  // A slightly uneven pen line around the edges, then a wash and fine pencil shading.
  for (const [dx, dy] of [[-1.8, 0], [1.5, 0], [0, -1.6], [0, 2]]) {
    c.save();
    c.translate(dx, dy);
    drawFish(c, f, L, 0.3, "flat", INK);
    c.restore();
  }
  drawFish(c, f, L, 0.3, "flat", "#fff9e8");
  c.globalAlpha = 0.68;
  drawFish(c, f, L, 0.3, "paper");
  c.globalCompositeOperation = "source-atop";
  kit(c, 1).hatch(-L, -h / 2, L * 2, h, Math.ceil(L / 2), 0.36);
}

export { kit, person, rowboat, firstSketch };

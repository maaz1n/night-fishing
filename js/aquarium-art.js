import { BY, litOf, WATERS } from "./data.js";
import { calm, rng, TAU } from "./util.js";
import { drawFish } from "./fish.js";
import { freshness, newLife, standing, swim } from "./swim.js";

const COLORS = [
  "",
  "#ffcdab",
  "#81efe6",
  "#fff3da",
  "#ffd587",
  "#ff9885",
  "#d5edff",
  "#ffe791",
  "",
  "#ffe9a8",
  "#c98f6a",
  "#ffb07a",
  "#a9b7d4",
];
const FIREFLIES = 8;
// How wide a fish looks from the front, next to its length
const SLIM = 0.18;
// One ornament standing on the sand at x, y.
export function paintOrnament(c, n, x, y, t, rand, dark) {
  const color = COLORS[n];
  const oval = (x, y, a, b, fill) => {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, TAU);
    c.fill();
  };
  const shape = (fill, ...points) => {
    c.fillStyle = fill;
    c.beginPath();
    points.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.fill();
  };
  const light = (x, y, r, tint) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, tint);
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  light(x, y, 54, color + "55");
  c.save();
  c.translate(x, y);
  c.strokeStyle = color;
  c.lineWidth = 4;
  c.lineCap = "round";
  if (n === 4) {
    c.beginPath();
    c.arc(0, 0, 24, Math.PI, TAU);
    c.stroke();
  } else if (n === 6) {
    oval(0, -14, 14, 14, color);
    oval(6, -19, 12, 12, dark);
  } else if (n === 7) {
    shape(color, [-16, 0], [-22, -22], [-8, -12], [0, -29], [8, -12], [22, -22], [16, 0]);
  } else if (n === 9) {
    light(0, -47, 30 + 5 * Math.sin(t * 1.3), "#ffe9a8a0");
    shape("#eef3f8", [-10, 2], [-6, -39], [6, -39], [10, 2]);
    shape("#c4594f", [-8.6, -12], [-7.4, -24], [7.4, -24], [8.6, -12]);
    c.fillStyle = "#ffe9a8";
    c.fillRect(-5, -51, 10, 12);
    shape("#3a3f63", [-8, -51], [0, -59], [8, -51]);
  } else if (n === 10) {
    c.rotate(-0.16);
    shape("#7d5138", [-32, -14], [32, -14], [21, 3], [-22, 3]);
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-33, -14);
    c.lineTo(33, -14);
    c.moveTo(-28, -6);
    c.lineTo(27, -6);
    c.moveTo(4, -22);
    c.lineTo(30, 4);
    c.stroke();
  } else if (n === 11) {
    c.strokeStyle = "#5b4a5f";
    c.lineWidth = 2.5;
    c.beginPath();
    for (const side of [-28, 28]) {
      c.moveTo(side, 3);
      c.lineTo(side, -48);
    }
    c.moveTo(-28, -47);
    c.quadraticCurveTo(0, -33, 28, -47);
    c.stroke();
    [-16, 0, 16].forEach((lx, k) => {
      const ly = -33 + (k === 1 ? 3 : 0) + Math.sin(t + k) * 0.8;
      light(lx, ly, 17, "#ffb07a88");
      oval(lx, ly, 6, 7.5, ["#ffb07a", "#ffd98a", "#f58f8f"][k]);
    });
  } else if (n === 12) {
    c.fillStyle = "#7f8dae";
    c.fillRect(-13, -4, 26, 6);
    c.fillRect(-4, -20, 8, 17);
    c.fillStyle = "#a9b7d4";
    c.fillRect(-12, -36, 24, 16);
    c.fillStyle = "#ffe6a0";
    c.fillRect(-6, -33, 12, 10);
    shape("#8f9dbe", [-20, -35], [0, -50], [20, -35]);
    light(0, -28, 26, "#ffe6a066");
  } else
    for (let k = -3; k <= 3; k++) {
      c.save();
      c.rotate(k * 0.33);
      const length = 8 + rand() * 16;
      if (n === 5) {
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(0, -length - 8);
        c.lineTo(5, -length - 13);
        c.stroke();
      } else
        oval(0, n === 3 ? -13 : -6, n === 2 ? 3 : 5, n === 1 ? 12 : n === 2 ? length : 5, color);
      c.restore();
    }
  c.restore();
}

// Paint the exhibit independently of the fishing camera and random stream.
// Returns where each fish was drawn, so a tap can find one.
export function paintTank(canvas, tank, fish, time, { life = newLife(), people = 0 } = {}) {
  const { width: w, height: h } = canvas.getBoundingClientRect();
  if (!w || !h) return [];
  const scale = Math.min(devicePixelRatio, 2);
  if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
  }
  const c = canvas.getContext("2d"),
    t = calm ? 0 : time,
    water = WATERS[tank.habitat],
    rand = rng(500 + tank.habitat);
  c.setTransform(scale, 0, 0, scale, 0, 0);
  const oval = (x, y, a, b, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, TAU);
    c.fill();
  };
  const glow = (x, y, r, color) => {
    const light = c.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(1, "transparent");
    c.fillStyle = light;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const g = c.createLinearGradient(0, 0, 0, h);
  water.water.forEach((color, i) => g.addColorStop(i / 2, color));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  glow(w * 0.32, 0, w * 0.62, water.sky[2] + "8a");
  for (let j = 0; j < 7; j++) {
    const x = rand() * w + Math.sin(t * 0.21 + j) * 7;
    c.fillStyle = "#e6f5ff0d";
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + rand() * 32, 0);
    c.lineTo(x - w * 0.14 + 28, h);
    c.lineTo(x - w * 0.21, h);
    c.fill();
  }
  for (let j = 0; j < 75; j++) {
    const size = rand() * 1.6 + 0.3;
    oval(
      rand() * w + Math.sin(t * 0.45 + j) * 4,
      h - ((rand() * h + t * size * 4) % h),
      size,
      size,
      "#def7ff50",
    );
  }
  // Silhouettes from the home water sit behind the residents.
  if (tank.habitat === 6) {
    for (let j = 0; j < 8; j++) {
      const x = (w * j) / 8,
        y = h * (0.48 + 0.22 * rand());
      c.fillStyle = water.silD;
      c.fillRect(x, y, w / 9, h - y);
      for (let k = 0; k < 3; k++) {
        c.fillStyle = (j + k) % 4 === 0 ? "#ffe39a91" : water.sil;
        c.fillRect(x + w * 0.034, y + 10 + k * 21, w * 0.03, 10);
      }
    }
  } else if (tank.habitat === 7) {
    for (let j = 0; j < w; j += 3) {
      const y = h * (0.13 + 0.06 * Math.sin(j * 0.02 + t * 0.34));
      c.fillStyle = "#8affdd29";
      c.fillRect(j, y - 32, 2, 33 + Math.sin(j * 0.13 + t) * 8);
    }
  } else if (tank.habitat === 3) {
    c.strokeStyle = "#ef897d99";
    c.lineCap = "round";
    for (let j = 0; j < 12; j++) {
      const x = w * rand(),
        y = h * (0.64 + 0.21 * rand());
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(x, h);
      c.lineTo(x, y);
      c.lineTo(x - 8, y - 9);
      c.moveTo(x, y + 18);
      c.lineTo(x + 10, y + 8);
      c.lineTo(x + 10, y - 4);
      c.stroke();
    }
  }
  for (let side = 0; side < 2; side++) {
    const x = side ? w : 0,
      d = side ? -1 : 1;
    for (let j = 0; j < 18; j++) {
      const bx = x + d * rand() * w * 0.25,
        y = h * (0.35 + 0.57 * rand()),
        a = rand() * 24 * d + Math.sin(t * 0.7 + j) * 5;
      c.fillStyle = [water.silD, water.bed, "#50939990", "#77c5b963"][j % 4];
      c.beginPath();
      c.moveTo(bx, h);
      c.bezierCurveTo(bx + 10, h * 0.8, bx + a - 12, y + 18, bx + a, y);
      c.bezierCurveTo(bx + a - 24, y + 36, bx - 3, h * 0.85, bx - 12, h);
      c.fill();
      if (tank.habitat === 1 && j % 4 === 0) oval(bx + a, y, 3, 10, "#b58163");
      if (tank.habitat === 5 && j % 3 === 0) oval(bx + a, y, 6, 3, "#f9b8ca");
    }
  }
  oval(w * 0.48, h * 1.12, w * 0.85, h * 0.23, water.bed);
  for (let k = 0; k < 85; k++) {
    const x = rand() * w,
      y = h * (0.9 + rand() * 0.11),
      s = rand() * 7 + 2;
    oval(x, y, s, s * 0.58, [water.sil, water.silD, "#a0b9d548", "#96d3c533"][k % 4]);
  }
  tank.decor.forEach((n, slot) => {
    const own = rng(900 + n);
    if (n === FIREFLIES) {
      for (let j = 0; j < 12; j++) {
        const x = w * own() + Math.sin(j + t * 0.7) * 12,
          y = h * (0.45 + 0.46 * own()) + Math.cos(j + t) * 10;
        glow(x, y, 12, "#f1ff7190");
        oval(x, y, 1.7, 1.7, "#fff599");
      }
    } else paintOrnament(c, n, w * [0.74, 0.27, 0.5][slot], h * 0.88, t, own, water.water[2]);
  });
  const density = Math.min(1, Math.sqrt(11 / Math.max(fish.length, 1)));
  const bodies = fish.map((p) => {
    const f = p.lit ? litOf(BY[p.id]) : BY[p.id];
    const length = Math.min(
      w * 0.45 * density,
      h * 0.45,
      (f.px * 0.76 + 18) * density * (h > w ? 1.5 : 1) * (0.9 + p.grade * 0.07),
    );
    return { p, f, length };
  });
  life.people = people;
  const swimmers = swim(life, bodies, w, h, time);
  for (const crumb of life.food) {
    c.globalAlpha = freshness(life, crumb);
    oval(crumb.x * w, crumb.y * h, 2.4, 1.9, "#ffd287");
  }
  c.globalAlpha = 1;
  for (const { p, f, x, y, length, face, beat, tilt, pose } of swimmers) {
    if (p.uid === life.pick) glow(x, y, Math.max(30, length * 0.8), "#f6e3a87a");
    c.save();
    c.translate(x, y);
    // Seen from the front a fish is thin, but it never blinks out.
    c.scale((face < 0 ? -1 : 1) * Math.hypot(face, SLIM * (1 - face * face)), 1);
    // Side on it leans all the way. From the front the same lean would look far steeper.
    c.rotate(tilt * Math.abs(face));
    drawFish(c, f, length, beat, "color", null, pose);
    c.restore();
  }
  if (tank.premium) {
    c.strokeStyle = "#e7c584";
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(5, 5, w - 10, h - 10, 15);
    c.stroke();
    for (const x of [18, w - 18]) for (const y of [18, h - 18]) oval(x, y, 3, 3, "#ffe791");
  }
  // Visitors on this side of the glass. They come close, stay a while and wander off.
  for (let j = 0; j < people; j++) {
    const own = rng(70 + j),
      size = Math.min(h * 0.2, w * 0.17) * (j % 3 === 1 ? 0.66 : 0.9 + own() * 0.15),
      stay = calm ? 1 : Math.max(0, Math.min(1, 1.1 + 1.5 * Math.sin(t * 0.07 + j * 2.1 + 1))),
      x = w * standing(j) + Math.sin(t * 0.19 + j * 2) * 5,
      y = h + size * (1.05 - stay) + Math.sin(t * 0.8 + j) * 0.8;
    c.fillStyle = "#070c22";
    c.beginPath();
    c.arc(x, y - size * 0.74, size * 0.23, 0, TAU);
    c.fill();
    c.beginPath();
    c.roundRect(x - size * 0.4, y - size * 0.47, size * 0.8, size * 0.7, size * 0.26);
    c.fill();
    if (j % 3 === 0) c.fillRect(x - size * 0.34, y - size * 0.86, size * 0.68, size * 0.07);
    if (j % 3 === 0) c.fillRect(x - size * 0.2, y - size * 1.06, size * 0.4, size * 0.22);
  }
  return swimmers;
}

// The fish under a tap, with room for a finger around the small ones.
export function fishAt(swimmers, x, y) {
  let found = null,
    nearest = 1;
  for (const s of swimmers) {
    const d = Math.hypot(
      (x - s.x) / Math.max(26, s.length * 0.55),
      (y - s.y) / Math.max(24, s.length * 0.32),
    );
    if (d <= nearest) [found, nearest] = [s.p, d];
  }
  return found;
}

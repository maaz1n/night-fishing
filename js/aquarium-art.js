import { BY, litOf, WATERS } from "./data.js";
import { calm, rng, TAU } from "./util.js";
import { drawFish } from "./fish.js";
import { HOUR, schooling } from "./aquarium.js";

// Paint the exhibit independently of the fishing camera and random stream.
export function paintTank(canvas, tank, fish, time) {
  const { width: w, height: h } = canvas.getBoundingClientRect();
  if (!w || !h) return;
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
  const ornament = tank.decor;
  if (ornament === 8) {
    for (let j = 0; j < 12; j++) {
      const x = w * rand() + Math.sin(j + t * 0.7) * 12,
        y = h * (0.45 + 0.46 * rand()) + Math.cos(j + t) * 10;
      glow(x, y, 12, "#f1ff7190");
      oval(x, y, 1.7, 1.7, "#fff599");
    }
  } else if (ornament) {
    const color = ["", "#ffcdab", "#81efe6", "#fff3da", "#ffd587", "#ff9885", "#d5edff", "#ffe791"][
      ornament
    ];
    const x = w * 0.74,
      y = h * 0.88;
    glow(x, y, 54, color + "55");
    c.save();
    c.translate(x, y);
    c.strokeStyle = color;
    c.lineWidth = 4;
    c.lineCap = "round";
    if (ornament === 4) {
      c.beginPath();
      c.arc(0, 0, 24, Math.PI, TAU);
      c.stroke();
    } else if (ornament === 6) {
      oval(0, -14, 14, 14, color);
      oval(6, -19, 12, 12, water.water[2]);
    } else if (ornament === 7) {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(-16, 0);
      c.lineTo(-22, -22);
      c.lineTo(-8, -12);
      c.lineTo(0, -29);
      c.lineTo(8, -12);
      c.lineTo(22, -22);
      c.lineTo(16, 0);
      c.fill();
    } else
      for (let k = -3; k <= 3; k++) {
        c.save();
        c.rotate(k * 0.33);
        const length = 8 + rand() * 16;
        if (ornament === 5) {
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(0, -length - 8);
          c.lineTo(5, -length - 13);
          c.stroke();
        } else
          oval(
            0,
            ornament === 3 ? -13 : -6,
            ornament === 2 ? 3 : 5,
            ornament === 1 ? 12 : ornament === 2 ? length : 5,
            color,
          );
        c.restore();
      }
    c.restore();
  }
  const age = (Date.now() - (tank.fed - HOUR)) / 1000,
    feeding = !calm && age >= 0 && age < 8;
  // The food sinks to the fish as they gather, whatever the size of the view, and is eaten there.
  const approach = feeding ? Math.sin((Math.PI * age) / 8) : 0;
  if (feeding)
    for (let j = 0; j < 12; j++) {
      const x = w * (0.18 + rand() * 0.64),
        y = h * age * (0.035 + rand() * 0.035);
      if (y < h * 0.27) oval(x, y, 2, 1.5, "#ffd287");
    }
  const density = Math.min(1, Math.sqrt(11 / Math.max(fish.length, 1)));
  const swimmers = fish.map((p, j) => {
    const f = p.lit ? litOf(BY[p.id]) : BY[p.id];
    const length = Math.min(
      w * 0.45 * density,
      h * 0.45,
      (f.px * 0.76 + 18) * density * (h > w ? 1.5 : 1) * (0.9 + p.grade * 0.07),
    );
    const group = schooling(p.id),
      fast = p.personality === "Playful",
      shy = p.personality === "Shy";
    const phase = group ? 1 : p.uid * 1.73 + Math.sin(p.uid * 4.3);
    const a = t * (group ? 0.37 : fast ? 0.55 : shy ? 0.18 : 0.28) + phase;
    const range = w / 2 - length * 0.61;
    let x =
      w / 2 +
      Math.sin(a) * range * (group ? 0.7 : 0.94) +
      (group ? Math.sin(j * 4) * range * 0.26 : 0);
    const depth = 0.16 + 0.58 * ((j * 0.618 + 0.21) % 1) + (shy ? 0.07 : 0);
    let y = h * (depth + 0.05 * Math.sin(a * 2 + j));
    const bottom = f.form === "crab" || p.id === "goby";
    if (bottom) y = h * 0.83;
    else {
      x += (w * (0.18 + 0.64 * ((j * 0.41 + 0.09) % 1)) - x) * approach;
      y += (h * (0.16 + 0.24 * depth) - y) * approach;
    }
    return { f, x, y, length, bottom, a, phase, fast, depth: bottom ? 1 : depth };
  });
  // Spread passing fish vertically in busy exhibits, and in any exhibit as they gather to feed.
  // Keep the bottom dwellers on the gravel.
  const spread = fish.length > 8 ? 1 : approach;
  swimmers.sort((a, b) => a.depth - b.depth);
  if (spread) {
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < swimmers.length; i++) {
        const upper = swimmers[i];
        if (upper.bottom) continue;
        for (let j = i + 1; j < swimmers.length; j++) {
          const lower = swimmers[j];
          const span = (upper.length + lower.length) / 2;
          const overlap = 1 - Math.abs(upper.x - lower.x) / span;
          if (overlap <= 0) continue;
          const gap = Math.min(span * 0.5, h * 0.13) * Math.sqrt(overlap);
          const shift = (spread * Math.max(0, gap - (lower.y - upper.y))) / 2;
          upper.y = Math.max(h * 0.13, upper.y - shift);
          if (!lower.bottom) lower.y = Math.min(h * 0.8, lower.y + shift);
        }
      }
    }
  }
  for (const { f, x, y, length, a, phase, fast } of swimmers) {
    c.save();
    c.translate(x, y);
    c.scale(calm ? (Math.cos(a) < 0 ? -1 : 1) : Math.max(-1, Math.min(1, Math.cos(a) * 7)), 1);
    drawFish(c, f, length, t * (fast ? 1.7 : 0.82) + phase, "color");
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
}

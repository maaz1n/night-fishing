import { WATERS } from "./data.js";
import { copy, drawHiding, newCoat, nooks, putOn } from "./hiding.js";
import { drawFish } from "./fish.js";
import { residentLook } from "./looks.js";
import { calm, clamp, rng, TAU } from "./util.js";
import { oval } from "./tank-brush.js";
import { paintOrnament } from "./ornaments.js";
import { freshness, newLife, standing, swim } from "./swim.js";
import { ground, paintScene, sceneOf } from "./tank-scenes.js";
import { drawTurning, freshen, turning } from "./turn.js";

const FIREFLIES = 8;
// Every third visitor is a child.
export const isChild = (j) => j % 3 === 1;
// Visitors on this side of the glass. They come close, stay a while and wander off. `x` is across
// the screen, `top` is the top of the head or hat, and `stay` is 1 for somebody right at the glass.
export function atTheGlass(people, w, h, seen, left, t) {
  return Array.from({ length: people }, (_, j) => {
    const own = rng(70 + j),
      size = Math.min(h * 0.2, seen * 0.17) * (isChild(j) ? 0.66 : 0.9 + own() * 0.15),
      stay = calm ? 1 : Math.max(0, Math.min(1, 1.1 + 1.5 * Math.sin(t * 0.07 + j * 2.1 + 1))),
      x = w * standing(j) - left + Math.sin(t * 0.19 + j * 2) * 5,
      y = h + size * (1.05 - stay) + Math.sin(t * 0.8 + j) * 0.8;
    return { x, y, size, stay, top: y - size * (j % 3 ? 0.97 : 1.06) };
  });
}

/* ----- the Nothing in a tank ----- */
// Find where it could hide, whenever there is something new behind it. It takes a while to notice.
const NOTICE = 4; // seconds
function lookAround(life, canvas, tank, { left, view, w, h }) {
  const key = [tank.habitat, ...tank.decor].join();
  if (key === life.around) return;
  if (life.around) life.late = NOTICE;
  life.around = key;
  const L = Math.min(view * 0.25, h * 0.2);
  life.nooks = nooks(canvas, view, h, L, (x, y) => y > h * 0.25 && y < h * 0.86 && x > L * 0.6 && x < view - L * 0.6).map(
    ({ x, y }) => ({ x: (x + left) / w, y: y / h }),
  );
}
// Now and then it looks like the fish next to it instead, or nearly.
function ape(s, by, all, size) {
  if (s.apeT > 0) return;
  s.apeT = 1;
  const near = all.find(
    ({ f, x, y, length, head }) =>
      f.form === "fish" &&
      !f.hides &&
      Math.abs(Math.cos(head)) > 0.9 &&
      Math.hypot(x - by.x, y - by.y) < (length + by.length) * 1.1,
  );
  if (!near) return;
  const { c, h } = near.f.o,
    [wide, high] = [1.12, clamp(0.31 / h, 1, 1.8)];
  s.ape = 5;
  s.apeT = 50 + 40 * Math.random();
  putOn(s.coat, size, Math.sign(by.face) || 1, by.tilt * by.face, (q) => {
    q.fillStyle = c;
    q.fillRect(-1, -1, 2, 2);
    // so that its eye is where that of the other would be
    q.translate(0.262 - 0.31 * wide, -0.045 + h * 0.24 * high);
    q.scale(wide, high);
    drawFish(q, near.f, 1, near.beat, "color", null, null);
  });
}
// Returns false once it is quite plain, when it is painted like any other.
function paintHiding(c, life, by, all, { left, scale, zoom, dt }) {
  const { p, f, x, y, length, face, beat, tilt, pose } = by,
    s = life.fish.get(p.uid),
    size = length * scale,
    plain = s.picked || s.feeding || s.bare || life.show > 0 || (calm && life.food.length > 0);
  s.show = clamp((s.show ?? (s.bare ? 1 : 0)) + (plain ? dt / 0.9 : -dt / 1.4), 0, 1);
  if (calm) s.show = plain ? 1 : 0;
  s.coat ??= newCoat();
  s.apeT = (s.apeT ?? 20) - dt;
  s.ape = plain ? 0 : Math.max(0, (s.ape || 0) - dt);
  if (s.show >= 1) return false;
  if (!plain && !calm && !life.late && !s.goal && Math.abs(face) > 0.9) ape(s, by, all, size);
  copy(s.coat, c, (x - left) * scale, y * scale, size, scale, dt, life.late > 0 || s.ape > 0);
  if ((s.wink = (s.wink ?? 3) - dt) < -0.4) s.wink = 3 + 3 * Math.random();
  const open = life.late > 0 || s.ape > 0 || s.goal || s.wink < 0 ? 1 : 0;
  s.open = (s.open || 0) + (open - (s.open || 0)) * Math.min(1, dt * 12);
  c.save();
  c.translate(x, y);
  drawHiding(c, f, length, beat, pose, {
    coat: s.coat,
    face,
    tilt: tilt * face,
    dots: scale,
    open: s.open,
    look: [0.8 * Math.sign(face), life.late > 0 ? -0.3 : 0.15],
    show: s.show,
    // Zoomed out there is no hope of seeing a faint edge.
    edge: (zoom < 0.7 ? 0.36 : 0.22) + (open ? 0.08 : 0),
  });
  c.restore();
  return true;
}

const glow = (c, x, y, r, color) => {
  const light = c.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color);
  light.addColorStop(1, "transparent");
  c.fillStyle = light;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};

/* ----- scenery ----- */
// Everything behind the fish sways slowly, so in a tank that is painted over and over it is kept on a
// canvas of its own. It is painted anew this often, and only copied in between.
const SLOWLY = 30; // milliseconds
const behind = new WeakMap();
// `draw` paints it on the canvas it is given. `at` is where the painting starts along the tank and `from`
// to `to` what is on the screen, all in dots. `key` changes whenever the kept one will not do at all.
function paintBehind(c, key, at, from, to, draw) {
  const { width, height } = c.canvas,
    now = performance.now();
  let own = behind.get(c.canvas);
  if (!own) behind.set(c.canvas, (own = { c: document.createElement("canvas").getContext("2d") }));
  if (own.key !== key || now - own.painted >= SLOWLY || from < own.at || to > own.at + width) {
    const { canvas } = own.c;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    draw(own.c);
    Object.assign(own, { key, at, painted: now });
  }
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  // Nothing is left of the last painting where a panned one does not reach.
  if (own.at !== at) c.clearRect(0, 0, width, height);
  c.drawImage(own.c.canvas, own.at - at, 0);
  c.restore();
}

// Paint the exhibit independently of the fishing camera and random stream.
// Returns where each fish was drawn, so a tap can find one.
// A tank can be several screens wide. Then the canvas is a window onto it, `left` from its left end.
// Given the width of a whole `screen`, the canvas shows the same tank from end to end, zoomed out.
// With `near` as well it is not zoomed out, so the canvas can take in more than the screen does.
// The canvas can also reach past the screen, which then starts at `eye`.
// `frame` is whether to paint a premium frame around the canvas. One that is `live` is painted many times a
// second, and with `rest` nobody is panning it, so the fish well off the screen can be left out.
export function paintTank(
  canvas,
  tank,
  fish,
  time,
  { life = newLife(), people = 0, wide = 1, left = 0, eye = left, screen = 0, near = false, frame = true, live = false, rest = false } = {},
) {
  const box = canvas.getBoundingClientRect();
  if (!box.width || !box.height) return [];
  const pixels = Math.min(devicePixelRatio, 2),
    seen = screen || box.width,
    w = seen * wide,
    zoom = screen && !near ? box.width / w : 1,
    scale = pixels * zoom,
    h = box.height / zoom,
    view = box.width / zoom;
  left = Math.round(Math.max(0, Math.min(w - view, left)) * scale) / scale;
  if (
    canvas.width !== Math.round(box.width * pixels) ||
    canvas.height !== Math.round(box.height * pixels)
  ) {
    canvas.width = Math.round(box.width * pixels);
    canvas.height = Math.round(box.height * pixels);
  }
  const c = canvas.getContext("2d"),
    t = calm ? 0 : time,
    water = WATERS[tank.habitat];
  c.setTransform(scale, 0, 0, scale, 0, 0);
  const scenery = (c) => {
    c.save();
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.translate(-left, 0);
    paintScene(c, sceneOf(tank), w, h, t, scale, seen, left, view);
    tank.decor.forEach((n, slot) => {
      const own = rng(900 + n);
      if (n === FIREFLIES) {
        for (let j = 0; j < 12 * wide; j++) {
          const x = w * own() + Math.sin(j + t * 0.7) * 12,
            y = h * (0.45 + 0.46 * own()) + Math.cos(j + t) * 10;
          glow(c, x, y, 12, "#f1ff7190");
          oval(c, x, y, 1.7, 1.7, "#fff599");
        }
      } else {
        const x = w * [0.74, 0.27, 0.5][slot],
          grown = Math.sqrt(wide),
          // on a whole dot, so the picture stays sharp
          whole = (v) => Math.round(v * scale) / scale;
        c.save();
        c.translate(whole(x), whole(ground(w, h, x) + h * 0.012));
        c.scale(grown, grown);
        paintOrnament(c, n, t, water, scale * grown);
        c.restore();
      }
    });
    c.restore();
  };
  if (live) {
    const key = [tank.habitat, ...tank.decor, w, h, scale].join(),
      dots = (x) => Math.round(x * scale),
      shown = screen && near ? [eye, Math.min(eye + seen, w)] : [left, left + view];
    paintBehind(c, key, dots(left), Math.max(0, dots(shown[0])), dots(shown[1]), scenery);
  } else scenery(c);
  c.save();
  c.translate(-left, 0);
  const dt = clamp(time - (life.painted ?? time), 0, 0.25),
    shy = fish.some((p) => p.id === "nothing");
  life.painted = time;
  life.late = Math.max(0, (life.late || 0) - dt);
  life.show = Math.max(0, (life.show || 0) - dt);
  if (shy) lookAround(life, canvas, tank, { left, view, w, h });
  const density = Math.min(1, Math.sqrt((11 * wide) / Math.max(fish.length, 1)));
  const bodies = fish.map((p) => {
    const f = residentLook(p);
    const length = Math.min(
      seen * 0.45 * density,
      h * 0.45,
      (f.px * 0.76 + 18) * density * (h > seen ? 1.5 : 1) * (0.9 + p.grade * 0.07),
    );
    return { p, f, length };
  });
  life.people = people;
  const swimmers = swim(life, bodies, w, h, time, calm, seen);
  for (const crumb of life.food) {
    c.globalAlpha = freshness(life, crumb);
    // Never too small to see
    const size = Math.max(1, 0.5 / zoom);
    oval(c, crumb.x * w, crumb.y * h, 2.4 * size, 1.9 * size, "#ffd287");
  }
  c.globalAlpha = 1;
  // How far to either side of the screen there are fish. While it rests, that is only as far as it can be
  // panned before the next painting.
  const middle = rest ? eye + seen / 2 : left + view / 2,
    reach = rest ? seen * 0.7 : view / 2,
    inside = (x, length) => Math.abs(x - middle) <= reach + length * (rest ? 0.7 : 1.5);
  life.bent ??= new Map();
  freshen(
    life.bent,
    swimmers
      .filter(({ f, x, length, head, tail }) => inside(x, length) && !f.hides && f.form !== "ray" && turning(head, tail))
      .map(({ p, f, x, length: L, beat, pose, head, tail }) => ({
        who: p, f, L, t: beat, pose, head, tail,
        seen: !screen || Math.abs(x - eye - seen / 2) < seen / 2 + L * 0.6 ? 1 : 0,
      })),
    scale,
    // A frame of a fast screen is only 8 milliseconds long. Those bent dot by dot keep their picture for a
    // few of them.
    live ? { spare: 3, fresh: SLOWLY } : undefined,
  );
  for (const by of swimmers) {
    const { p, f, x, y, length, face, head, tail, beat, tilt, pose } = by;
    if (!inside(x, length)) continue;
    if (p.uid === life.pick) glow(c, x, y, Math.max(30, length * 0.8), "#f6e3a87a");
    if (f.hides && paintHiding(c, life, by, swimmers, { left, scale, zoom, dt })) continue;
    c.save();
    c.translate(x, y);
    // Side on it leans all the way. From the front the same lean would look far steeper.
    c.rotate(tilt * face);
    drawTurning(c, f, length, beat, pose, head, tail, scale, null, life.bent.get(p));
    c.restore();
  }
  c.restore();
  if (tank.premium && frame) {
    c.save();
    c.setTransform(pixels, 0, 0, pixels, 0, 0);
    c.strokeStyle = "#e7c584";
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(5, 5, box.width - 10, box.height - 10, 15);
    c.stroke();
    for (const x of [18, box.width - 18])
      for (const y of [18, box.height - 18]) oval(c, x, y, 3, 3, "#ffe791");
    c.restore();
  }
  life.visitors = atTheGlass(people, w, h, seen, left, t);
  life.visitors.forEach(({ x, y, size }, j) => {
    c.fillStyle = "#070c22";
    c.beginPath();
    c.arc(x, y - size * 0.74, size * 0.23, 0, TAU);
    c.fill();
    c.beginPath();
    c.roundRect(x - size * 0.4, y - size * 0.47, size * 0.8, size * 0.7, size * 0.26);
    c.fill();
    if (j % 3 === 0) c.fillRect(x - size * 0.34, y - size * 0.86, size * 0.68, size * 0.07);
    if (j % 3 === 0) c.fillRect(x - size * 0.2, y - size * 1.06, size * 0.4, size * 0.22);
  });
  return swimmers;
}

// The fish under a tap, with room for a finger around the small ones, however far out the view is.
export function fishAt(swimmers, x, y, zoom = 1) {
  let found = null,
    nearest = 1;
  for (const s of swimmers) {
    const d = Math.hypot(
      (x - s.x) / Math.max(26 / zoom, s.length * 0.55),
      (y - s.y) / Math.max(24 / zoom, s.length * 0.32),
    );
    if (d <= nearest) [found, nearest] = [s.p, d];
  }
  return found;
}

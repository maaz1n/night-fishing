import assert from "node:assert/strict";
import test from "node:test";
import { BY, FISH } from "../js/data.js";
Object.defineProperty(globalThis, "localStorage", { value: { getItem: () => null } });
globalThis.matchMedia = () => ({ matches: false });
const { newLife, dropFood, greet, swim, MEAL } = await import("../js/swim.js");
const { drawFish } = await import("../js/fish.js");
const { bend, spotOn, wrap } = await import("../js/turn.js");

const W = 390,
  H = 300,
  moods = ["Curious", "Dreamy", "Playful", "Shy"];
const everyKind = FISH.filter((f) => f.form !== "relic");
// The same sizes the exhibits use
const bodies = (ids, w = W, h = H) => {
  const density = Math.min(1, Math.sqrt(11 / Math.max(ids.length, 1)));
  return ids.map((id, j) => ({
    p: { id, uid: j + 1, personality: moods[j % 4] },
    f: BY[id],
    length: Math.min(w * 0.45 * density, h * 0.45, (BY[id].px * 0.76 + 18) * density),
  }));
};
const forms = [...new Set(everyKind.map((f) => f.form))].map(
  (form) => everyKind.find((f) => f.form === form).id,
);
const mixed = Array.from({ length: 33 }, (_, j) => everyKind[(j * 7) % everyKind.length].id);
// Calls `each` with every frame's fish, by uid.
function watch(
  life,
  fish,
  seconds,
  { fps = 60, from = 0, w = W, h = H, still = false, each } = {},
) {
  let seen;
  for (let i = 0; i <= seconds * fps; i++) {
    seen = new Map(swim(life, fish, w, h, from + i / fps, still).map((s) => [s.p.uid, s]));
    each?.(seen, i);
  }
  return seen;
}

test("every kind stays behind the glass, fed or not, and moves without jumping", () => {
  for (const [w, h] of [
    [390, 300],
    [390, 780],
    [180, 120],
  ])
    for (const ids of [
      everyKind.slice(0, 32).map((f) => f.id),
      everyKind.slice(32).map((f) => f.id),
      mixed,
      forms,
    ]) {
      const life = newLife(),
        fish = bodies(ids, w, h);
      let last;
      watch(life, fish, 60, {
        w,
        h,
        each(seen, i) {
          if (i === 1200) dropFood(life, 0.98, 0.9);
          if (i === 2000) dropFood(life, 0.02, 0.02);
          for (const s of seen.values()) {
            assert.ok(Number.isFinite(s.x + s.y + s.face + s.beat), s.p.id);
            assert.ok(s.x >= s.length / 2 && s.x <= w - s.length / 2, `${s.p.id} x ${s.x}`);
            assert.ok(s.y > 0 && s.y < h * 0.93, `${s.p.id} y ${s.y}`);
            const was = last?.get(s.p.uid);
            if (was)
              assert.ok(
                Math.hypot(s.x - was.x, s.y - was.y) < Math.sqrt(w * h) * 0.012,
                `${s.p.id} jumped`,
              );
          }
          last = seen;
        },
      });
    }
});

test("fish keep their places when others leave, arrive or the window changes", () => {
  const life = newLife(),
    fish = bodies(["bream", "sprat", "jelly", "sprat", "biscuit", "sprat", "goby", "naut"]);
  let before = watch(life, fish, 20);
  const same = (after, sx = 1, sy = 1) => {
    for (const [uid, s] of after) {
      const was = before.get(uid);
      if (was) assert.ok(Math.hypot(s.x - was.x * sx, s.y - was.y * sy) < 2, `${s.p.id} moved`);
    }
    before = after;
  };
  const show = (list, t, w = W, h = H) =>
    new Map(swim(life, list, w, h, t, false).map((s) => [s.p.uid, s]));
  const fewer = fish.filter((b) => b.p.uid !== 1 && b.p.uid !== 4);
  same(show(fewer, 20.016));
  same(show([...fewer].reverse(), 20.032));
  same(show([...fewer, { ...fish[0], p: { ...fish[0].p, uid: 99 } }], 20.048));
  assert.equal(before.size, 7);
  // Swimmers scale with the window; the ones on the sand find the new sand.
  const wide = show(fewer, 20.064, W * 2, H * 2);
  for (const [uid, s] of wide) {
    const was = before.get(uid);
    assert.ok(Math.abs(s.x - was.x * 2) < 3, s.p.id);
  }
});

test("movement is the same at any frame rate, and a long gap is not swum through", () => {
  const at = (fps) => watch(newLife(), bodies(forms), 30, { fps });
  const smooth = at(60);
  for (const fps of [12, 30, 120])
    for (const [uid, s] of at(fps)) {
      const o = smooth.get(uid);
      assert.ok(Math.hypot(s.x - o.x, s.y - o.y) < 2, `${s.p.id} at ${fps}`);
    }
  const life = newLife(),
    fish = bodies(forms),
    before = watch(life, fish, 5);
  for (const s of swim(life, fish, W, H, 5000, false)) {
    const was = before.get(s.p.uid);
    assert.ok(Math.hypot(s.x - was.x, s.y - was.y) < W * 0.08, s.p.id);
  }
});

test("each kind gets about in its own way", () => {
  const ids = ["bream", "biscuit", "goby", "flound", "jelly", "keyhole", "pony", "velvet", "naut"];
  for (const id of ids) {
    const life = newLife(),
      track = [];
    watch(life, bodies([id]), 90, { each: (seen) => track.push(seen.get(1)) });
    const xs = track.map((s) => s.x),
      ys = track.map((s) => s.y),
      wide = Math.max(...xs) - Math.min(...xs),
      tall = Math.max(...ys) - Math.min(...ys);
    let forward = 0,
      back = 0,
      resting = 0;
    track.forEach((s, i) => {
      if (!i) return;
      const d = s.x - track[i - 1].x;
      if (Math.abs(d) < 0.03) resting++;
      // Only while it is not turning
      else if (Math.abs(s.face) > 0.95)
        d * s.face > 0 ? (forward += Math.abs(d)) : (back += Math.abs(d));
    });
    if (["biscuit", "jelly", "keyhole"].includes(id))
      assert.ok(
        track.every((s) => s.face === 1),
        `${id} never flips`,
      );
    if (["velvet", "naut"].includes(id)) assert.ok(back > forward * 5, `${id} goes backwards`);
    if (["bream", "goby", "flound"].includes(id))
      assert.ok(forward > back * 5, `${id} goes forwards`);
    if (["biscuit", "goby", "flound"].includes(id)) {
      assert.ok(Math.min(...ys) > H * 0.7, `${id} stays low`);
      assert.ok(resting > track.length * 0.3, `${id} stops to rest`);
      assert.ok(wide > W * 0.1, `${id} gets about`);
    }
    if (id === "bream") assert.ok(wide > W * 0.4 && resting > 60);
    if (id === "jelly")
      assert.ok(tall > H * 0.2 && tall > wide * 0.5, "a jellyfish rises and sinks");
    if (id === "pony")
      assert.ok(Math.max(...track.map((s, i) => (i ? Math.abs(s.x - track[i - 1].x) : 0))) < 0.5);
  }
});

test("a school stays together and a lone one does as it likes", () => {
  const life = newLife(),
    fish = bodies([...Array(6).fill("sprat"), "bream", "minnow"]);
  let far = 0,
    frames = 0,
    low = W,
    high = 0;
  watch(life, fish, 90, {
    each(seen) {
      const xs = [1, 2, 3, 4, 5, 6].map((uid) => seen.get(uid).x);
      far += Math.max(...xs) - Math.min(...xs);
      frames++;
      const middle = xs.reduce((a, b) => a + b) / 6;
      low = Math.min(low, middle);
      high = Math.max(high, middle);
    },
  });
  assert.ok(far / frames < W * 0.5, `spread ${far / frames}`);
  assert.ok(high - low > W * 0.25, `travelled ${high - low}`);
  assert.deepEqual([...life.schools.keys()], ["sprat"]);
});

test("fish give each other room", () => {
  for (const [ids, most] of [
    [forms, 0.03],
    [mixed, 0.12],
  ]) {
    let close = 0,
      pairs = 0;
    watch(newLife(), bodies(ids), 60, {
      each(seen, i) {
        if (i % 10) return;
        const all = [...seen.values()];
        all.forEach((a, j) =>
          all.slice(j + 1).forEach((b) => {
            pairs++;
            const span = (a.length + b.length) / 2;
            if (Math.hypot((a.x - b.x) / span, (a.y - b.y) / (span * 0.4)) < 0.6) close++;
          }),
        );
      },
    });
    assert.ok(close / pairs < most, `${close / pairs} of pairs overlap`);
  }
});

test("with reduced motion everyone holds a well spaced place", () => {
  const life = newLife(),
    fish = bodies(forms),
    first = watch(life, fish, 0, { still: true });
  dropFood(life);
  const later = watch(life, fish, 3, { still: true, from: 1 });
  for (const [uid, s] of later) {
    assert.deepEqual(
      [s.x, s.y, s.face, s.beat],
      [first.get(uid).x, first.get(uid).y, first.get(uid).face, first.get(uid).beat],
    );
    assert.equal(Math.abs(s.face), 1);
  }
  assert.equal(life.food.length, 14);
  watch(life, fish, 0, { still: true, from: 1 + MEAL });
  assert.equal(life.food.length, 0);
  const fewer = swim(life, fish.slice(1), W, H, 8, true);
  for (const s of fewer) assert.equal(s.x, first.get(s.p.uid).x);
});

test("with reduced motion a much bigger window gets a layout of its own", () => {
  const ids = FISH.filter((f) => f.w === 1).map((f) => f.id),
    life = newLife(),
    big = bodies(ids, 390, 780);
  swim(life, bodies(ids, 335, 200), 335, 200, 0, true);
  const place = (l, h, t) =>
    swim(l, big, 390, h, t, true).map((s) => [s.p.uid, s.x, Math.round(s.y)]);
  const watching = place(life, 780, 1);
  assert.deepEqual(watching, place(newLife(), 780, 0));
  // A browser bar sliding away is not a new shape.
  assert.deepEqual(
    place(life, 730, 2).map((s) => s[1]),
    watching.map((s) => s[1]),
  );
});

test("fish lean into a climb, turn round swiftly and work harder when they hurry", () => {
  for (const id of forms.concat("goby", "flound")) {
    const life = newLife(),
      front = ["jelly", "biscuit", "keyhole"].includes(id);
    let last,
      turning = 0,
      turns = 0,
      busy = 0,
      idle = 2,
      blinks = 0,
      gulps = 0;
    watch(life, bodies([id]), 120, {
      each(seen) {
        const s = seen.get(1),
          { power, turn, blink, gulp } = s.pose;
        for (const n of [turn, blink, gulp]) assert.ok(n >= 0 && n <= 1, `${id} ${n}`);
        assert.ok(power >= 0 && power <= 1.25 && Math.abs(s.tilt) < 0.4, id);
        if (last) {
          assert.ok(Math.abs(s.tilt - last.tilt) < 0.04, `${id} jerks`);
          assert.ok(Math.abs(s.face - last.face) < 0.15, `${id} snaps round`);
          // Climbing with the nose up, whichever way it faces
          const up = (last.y - s.y) * 60;
          if (id === "bream" && up > 14 && Math.abs(s.face) > 0.9)
            assert.ok(s.tilt < 0.05, `${up}`);
          if (last.pose.blink === 0 && blink > 0) blinks++;
          if (last.pose.gulp === 0 && gulp > 0) gulps++;
        }
        turning = Math.abs(s.face) < 0.9 ? turning + 1 : 0;
        if (turning === 1) turns++;
        assert.ok(turning < 90, `${id} is stuck half way round`);
        busy = Math.max(busy, power);
        idle = Math.min(idle, power);
        last = s;
      },
    });
    if (front) assert.equal(turns, 0, id);
    else assert.ok(turns > 0, `${id} never turned`);
    assert.ok(busy > 0.7 && idle < 0.3, `${id} ${idle} to ${busy}`);
    assert.ok(blinks > 10 && blinks < 60 && gulps > 10, `${id} ${blinks} ${gulps}`);
  }
});

test("the head leads a turn, the tail follows, and both settle", () => {
  for (const id of ["bream", "ribbon", "lily", "naut", "velvet", "pony"]) {
    let widest = 0,
      settled = 0;
    watch(newLife(), bodies([id]), 120, {
      each(seen) {
        const { head, tail, face, pose } = seen.get(1);
        for (const a of [head, tail]) assert.ok(a > -0.02 && a < Math.PI + 0.02, `${id} ${a}`);
        assert.equal(face, Math.cos(head));
        widest = Math.max(widest, Math.abs(head - tail));
        if (pose.turn < 0.001 && Math.abs(head - tail) < 0.02) settled++;
      },
    });
    assert.ok(widest > 0.7 && widest < 2.2, `${id} bends ${widest}`);
    assert.ok(settled > 600, `${id} never straightens`);
  }
});

test("a bent body keeps its length and goes round its middle", () => {
  const n = 272,
    step = 1.36 / n;
  for (const [head, tail] of [
    [0, 0],
    [1.6, 0.4],
    [Math.PI, 1.9],
  ]) {
    const { x, z } = bend("fish", head, tail, n, step);
    let long = 0,
      sum = 0,
      count = 0;
    for (let i = 1; i <= n; i++) long += Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
    for (let i = 0; i <= n; i++)
      if (Math.abs((i + 0.5) * step - 0.68) <= 0.5) {
        sum += x[i];
        count++;
        assert.ok(z[i] <= 1e-6);
      }
    assert.ok(Math.abs(long - 1.36) < 0.01, `${long}`);
    assert.ok(Math.abs(sum / count) < 1e-5);
  }
});

test("a wrapped picture is itself side on, mirrored the other way and whole in between", () => {
  // A ball, red in front and blue behind
  const W = 136,
    H = 80,
    scale = 100,
    from = new Uint8ClampedArray(W * H * 4),
    body = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5 - W / 2) / scale,
        v = (y + 0.5 - H / 2) / scale,
        r = 0.09 - u * u - v * v;
      if (r <= 0) continue;
      body[y * W + x] = Math.sqrt(r);
      from.set(u > 0 ? [255, 0, 0, 255] : [0, 0, 255, 255], (y * W + x) * 4);
    }
  const turned = (angle) => {
    const to = new Uint8ClampedArray(W * H * 4);
    wrap(from, to, W, H, scale, { body, out: body }, bend("fish", angle, angle, W, 1 / scale));
    return to;
  };
  const dot = (data, x, y) => [...data.slice((y * W + x) * 4, (y * W + x) * 4 + 4)];
  for (const x of [45, 60, 76, 90]) {
    assert.deepEqual(dot(turned(0), x, 40), dot(from, x, 40), `${x}`);
    assert.deepEqual(dot(turned(Math.PI), x, 40), dot(from, W - 1 - x, 40), `${x}`);
  }
  // A ball is as wide from every side, with no gap down the middle, and faces us red.
  const front = turned(Math.PI / 2);
  for (let x = 41; x < 95; x++) {
    const [red, , blue, alpha] = dot(front, x, 40);
    assert.ok(alpha === 255 && red > 200 && blue === 0, `${x}: ${dot(front, x, 40)}`);
  }
});

test("what a fish has only one of is where it was side on, and in one place on the way round", () => {
  const W = 272,
    H = 100,
    k = 100,
    body = new Float32Array(W * H).fill(0.1),
    at = (angle, side, yaw = 0) => spotOn(bend("fish", angle, angle, W, 1 / (2 * k)), body, W, H, k)(0.3, 0, side, yaw);
  for (const side of [-1, 0, 1])
    for (const yaw of [-0.7, 0, 0.7])
      for (const [angle, way] of [[0, 1], [Math.PI, -1]]) {
        const [x, wide] = at(angle, side, yaw);
        assert.ok(Math.abs(x - way * 0.3) < 0.01 && Math.abs(wide - way) < 1e-6, `${x} ${wide}`);
      }
  // From the front, what is on either side of its mouth is on either side of the middle.
  const [left, middle, right] = [1, 0, -1].map((side) => at(Math.PI / 2, side)[0]);
  assert.ok(Math.abs(middle) < 0.01 && Math.abs(middle - left - 0.1) < 0.01 && Math.abs(right - middle - 0.1) < 0.01);
});

test("every pose of every kind can be drawn and leaves the canvas as it was", () => {
  for (const f of FISH)
    for (const mode of ["color", "flat"])
      for (const pose of [
        undefined,
        { power: 0, turn: 0, blink: 0, gulp: 0 },
        { power: 1.25, turn: 1, blink: 1, gulp: 1 },
      ]) {
        const saved = [];
        const c = new Proxy(
          { globalAlpha: 0.8, globalCompositeOperation: "source-over" },
          {
            get: (o, k) =>
              k in o
                ? o[k]
                : (...args) => {
                    for (const n of args)
                      if (typeof n === "number")
                        assert.ok(Number.isFinite(n), `${f.id} ${String(k)}`);
                    if (k === "save") saved.push({ ...o });
                    if (k === "restore") Object.assign(o, saved.pop());
                    assert.ok(k !== "arc" || args[2] >= 0, f.id);
                    return { addColorStop() {} };
                  },
          },
        );
        drawFish(c, f, 80, 2.3, mode, "#123456", pose);
        assert.equal(saved.length, 0, f.id);
        assert.equal(c.globalAlpha, 0.8, f.id);
      }
});

test("no two kinds in one water share their tail, fins and shape", () => {
  const met = new Map();
  for (const f of Object.values(BY).filter((f) => f.form === "fish" && !f.o.fine)) {
    const { o } = f,
      look = [f.w, o.tail, o.dors, o.back, o.barb, o.spine, o.lure, o.bill, o.kype].join();
    assert.ok(!met.has(look), f.id + " and " + met.get(look));
    met.set(look, f.id);
  }
});

test("no two spotted fish wear the same spots, and none has one on its face", () => {
  const worn = new Map();
  for (const f of everyKind.filter((f) => f.o.pat === "spots")) {
    const dots = [];
    const c = new Proxy(
      { globalAlpha: 1 },
      {
        get: (o, k) =>
          k in o ? o[k] : (...args) => void (k === "arc" && args[2] < 0.0221 && dots.push(args)),
        set: (o, k, v) => ((o[k] = v), true),
      },
    );
    drawFish(c, f, 80, 0, "paper");
    // the pupil and the light in its eye are arcs too
    const spots = dots.filter(([x]) => x < 0.3);
    assert.ok(spots.length > 8, f.id);
    assert.ok(spots.every(([x]) => x < 0.22), f.id);
    const look = spots.map(([x]) => x.toFixed(3)).join();
    assert.ok(!worn.has(look), f.id + " and " + worn.get(look));
    worn.set(look, f.id);
  }
});

// Every bite, as [uid, seconds since the food was dropped]
function dine(life, fish, seconds, from, each) {
  const bites = [];
  let last = new Map();
  watch(life, fish, seconds, {
    from,
    each(seen, i) {
      for (const [uid, s] of life.fish) {
        if (s.meal === life.drops && s.appetite < last.get(uid)) bites.push([uid, i / 60]);
        last.set(uid, s.meal === life.drops ? s.appetite : 0);
      }
      each?.(seen, i);
    },
  });
  return bites;
}

test("fish eat a handful piece by piece, and what sinks is for those on the sand", () => {
  for (const ids of [
    ["bream"],
    ["biscuit"],
    ["bream", "biscuit", "flound", "jelly", "goby"],
    mixed,
  ]) {
    const life = newLife(),
      fish = bodies(ids);
    watch(life, fish, 10);
    dropFood(life, 0.7, 0.05);
    const pieces = [...life.food];
    assert.equal(pieces.length, 14);
    const gone = new Set();
    let bitten = 0;
    const bites = dine(life, fish, 40, 10, (seen) => {
      for (const crumb of pieces) if (crumb.gone && !life.food.includes(crumb)) gone.add(crumb);
      for (const crumb of life.food) assert.ok(!crumb.gone || crumb.y <= 0.94);
      bitten += [...seen.values()].filter((s) => s.pose.gulp > 0.9).length;
    });
    // Eaten or faded away, and never the same piece twice
    assert.equal(gone.size, 14);
    assert.equal(life.food.length, 0);
    assert.ok(
      bites.length <= 14 && bites.length >= Math.min(14, ids.length * 4) - 5,
      `${bites.length}`,
    );
    assert.ok(bitten > 0);
    const low = bites.filter(([uid]) => ["biscuit", "flound", "goby"].includes(ids[uid - 1]));
    assert.equal(ids.length === 33 || low.length > 0, ids.length === 33 || ids.includes("biscuit"));
    // Everyone goes back to what they were doing.
    for (const s of life.fish.values()) assert.equal(s.feeding, false);
  }
});

test("a lot of tapping never fills the tank with food", () => {
  const life = newLife(),
    fish = bodies(["bream"]);
  for (let k = 0; k < 50; k++) dropFood(life, 0.5, 0.1);
  assert.equal(life.food.length, 42);
  watch(life, fish, 60);
  assert.equal(life.food.length, 0);
});

test("a tapped fish turns to the finger, stays close by, still eats, and leaves when let go", () => {
  for (const mood of moods)
    for (const id of ["bream", "biscuit", "flound", "jelly", "velvet", "naut", "pony", "keyhole"]) {
      const life = newLife(),
        fish = bodies([id, "perch"]);
      fish[0].p.personality = mood;
      const s = watch(life, fish, 12).get(1),
        side = s.x < W / 2 ? 1 : -1;
      greet(life, fish[0].p, (s.x + side * s.length * 0.3) / W);
      let blinked = false;
      const front = ["jelly", "biscuit", "keyhole"].includes(id);
      const near = watch(life, fish, 3, {
        from: 12,
        each: (seen) => (blinked ||= seen.get(1).pose.blink > 0.5),
      }).get(1);
      assert.ok(blinked, `${id} blinks`);
      if (!front) assert.equal(Math.sign(near.face), side, `${mood} ${id} looks round`);
      watch(life, fish, 25, {
        from: 15,
        each: (seen) =>
          assert.ok(Math.abs(seen.get(1).x - near.x) < W * 0.3, `${mood} ${id} wandered off`),
      });
      dropFood(life, near.x / W, 0.3);
      assert.ok(
        dine(life, fish, 30, 40).some(([uid]) => uid === 1),
        `${mood} ${id} ate`,
      );
      life.pick = 0;
      const xs = [];
      watch(life, fish, 60, { from: 70, each: (seen) => xs.push(seen.get(1).x) });
      if (id === "bream") assert.ok(Math.max(...xs) - Math.min(...xs) > W * 0.3, mood);
    }
});

test("each personality shows", () => {
  const habits = (mood) => {
    const sum = { glass: 0, sides: 0, chasing: 0, still: 0, stops: 0 };
    for (let k = 0; k < 6; k++) {
      const life = newLife(),
        fish = bodies(["bream", "master", "perch", "roach"]);
      fish.forEach((b, j) => {
        b.p.uid += k * 9;
        b.p.personality = j ? "Dreamy" : mood;
      });
      const uid = fish[0].p.uid;
      let moving = true;
      watch(life, fish, 60, {
        each() {
          const s = life.fish.get(uid);
          sum.glass += s.near > 0.5;
          sum.sides += s.x < W * 0.3 || s.x > W * 0.7;
          sum.chasing += !!s.chase;
          if (!s.goal && moving) sum.stops++;
          sum.still += !s.goal;
          moving = !!s.goal;
        },
      });
    }
    // How long it stops at a time
    sum.still /= sum.stops;
    return sum;
  };
  const [curious, dreamy, playful, shy] = moods.map(habits);
  for (const o of [dreamy, playful, shy]) assert.ok(curious.glass > 1000 && !o.glass);
  for (const o of [curious, dreamy, shy]) assert.ok(playful.chasing > 1000 && !o.chasing);
  for (const o of [curious, dreamy, playful]) assert.ok(shy.sides > o.sides);
  assert.ok(dreamy.still > playful.still * 1.3 && dreamy.still > curious.still * 1.1);
});

test("curious and playful fish are first to a meal, and shy ones last", () => {
  // Where everyone happens to be matters more in any one meal, so look at the middle of many.
  const usual = (mood) => {
    const first = [];
    for (let k = 0; k < 160; k++) {
      const life = newLife(),
        fish = bodies(["bream", "master", "perch", "roach"]);
      fish.forEach((b, j) => {
        b.p.uid += k * 9;
        b.p.personality = j ? "Dreamy" : mood;
      });
      watch(life, fish, 15);
      dropFood(life, 0.5, 0.1);
      const mine = dine(life, fish, 15, 15).find(([uid]) => uid === fish[0].p.uid);
      first.push(mine ? mine[1] : 15);
    }
    return first.sort((a, b) => a - b)[80];
  };
  const [curious, dreamy, playful, shy] = moods.map(usual);
  assert.ok(Math.max(curious, playful) < dreamy && dreamy < shy, [curious, dreamy, playful, shy].join(" "));
});

test("a wide tank gives everyone more room without making them faster", () => {
  const ids = mixed.slice(0, 24),
    // The size they have on one screen of a tank with room to spare
    fish = bodies(ids.slice(0, 11), 390, 780);
  // Two fish that rest side by side count for a lot in any one tank, so add up a dozen.
  const travel = (wide) => {
    let far = 0,
      close = 0;
    for (let k = 0; k < 12; k++) {
      const life = newLife(),
        last = new Map(),
        crowd = fish.map((b) => ({ ...b, p: { ...b.p, uid: b.p.uid + k * 50 } }));
      for (let i = 0; i < 60 * 60; i++) {
        const seen = swim(life, crowd, 390 * wide, 780, i / 60, false, 390);
        for (const s of seen) {
          assert.ok(s.x >= 0 && s.x <= 390 * wide);
          if (last.has(s.p.uid)) far = Math.max(far, Math.abs(s.x - last.get(s.p.uid)));
          last.set(s.p.uid, s.x);
        }
        for (const a of seen)
          for (const b of seen)
            if (a.p.uid < b.p.uid && Math.hypot(a.x - b.x, a.y - b.y) < (a.length + b.length) / 3)
              close++;
      }
    }
    return { far, close };
  };
  const one = travel(1),
    three = travel(3);
  assert.ok(three.far < one.far * 1.35, `${three.far} against ${one.far}`);
  assert.ok(three.close < one.close * 0.6, `${three.close} against ${one.close}`);
});

test("those on the sand finish their trips in the widest tank", () => {
  const sand = FISH.filter((f) => f.id === "goby" || f.form === "crab" || f.o.flat);
  assert.equal(sand.length, 3);
  for (const { id } of sand) {
    const life = newLife(),
      fish = bodies([id], 390, 844);
    let trips = 0;
    for (let i = 0; i < 60 * 240; i++) {
      const before = life.fish.get(fish[0].p.uid)?.goal;
      swim(life, fish, 390 * 4.5, 844, i / 60, false, 390);
      const s = life.fish.get(fish[0].p.uid);
      if (before && !s.goal) {
        trips++;
        assert.ok(Math.abs(s.x - before.x) < 12, `${id} stopped ${s.x - before.x} short`);
      }
    }
    assert.ok(trips > 5, id);
  }
});

test("a handful of food covers as much of the screen in a wide tank", () => {
  const spread = (wide) => {
    const life = newLife();
    dropFood(life, 0.5, 0.1, wide);
    const at = life.food.map((crumb) => crumb.x * wide);
    return Math.max(...at) - Math.min(...at);
  };
  assert.ok(Math.abs(spread(1) - spread(3)) < 1e-9);
});

test("on a fast screen everyone moves on in every frame, not in every other one", () => {
  const life = newLife(),
    fish = bodies(["sprat", "perch", "carp"].filter((id) => BY[id]), W, H);
  swim(life, fish, W, H, 0, false);
  let before = null,
    still = 0,
    frames = 0;
  for (let i = 1; i <= 1200; i++) {
    const now = swim(life, fish, W, H, i / 120, false);
    for (const s of now) {
      const old = before?.get(s.p.uid);
      if (!old) continue;
      frames++;
      if (s.beat <= old.beat) still++;
      assert.ok(Math.abs(s.head - old.head) < 0.2, "a turn has no jumps");
    }
    before = new Map(now.map((s) => [s.p.uid, s]));
  }
  assert.ok(frames > 1000);
  assert.ok(still < frames * 0.01, `${still} of ${frames} stood still`);
});

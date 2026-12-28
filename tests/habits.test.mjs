// Clues and habits. Run with node --test tests/habits.test.mjs. No browser, audio or storage.
import assert from "node:assert/strict";
import test from "node:test";

const noop = () => {};
const canvas = new Proxy({}, { get: (o, k) => o[k] ?? (() => canvas) });
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    innerHTML: "", style: {}, children: [], classList: { toggle: noop, add: noop, remove: noop, contains: () => true },
    append: noop, remove: noop, replaceChildren: noop, focus: noop, setAttribute: noop, getContext: () => canvas,
    getBoundingClientRect: () => ({ width: 390, height: 800 }),
    querySelector: element, querySelectorAll: () => [],
  });
  return elements.get(id);
}
Object.assign(globalThis, {
  document: { getElementById: element, createElement: element, querySelector: element },
  matchMedia: () => ({ matches: false }), devicePixelRatio: 1, setTimeout: noop, requestAnimationFrame: noop,
});
Object.defineProperty(globalThis, "localStorage", { value: { getItem: () => null, setItem: noop } });

const state = await import("../js/state.js");
const { G } = state;
const { UI } = await import("../js/ui.js");
const game = await import("../js/game.js");
const scene = await import("../js/scene.js");
const { HABITS, TRIES, holdsBack, clueTo } = await import("../js/habits.js");
const { rng } = await import("../js/util.js");
const { FISH, BY, WATERS } = await import("../js/data.js");
const initial = structuredClone(G);

function start(loc = 0, seed = 1, at = 0.85) {
  Math.random = rng(seed);
  state.resetSave();
  const s = state.S;
  Object.assign(s, { letters: 1, open: 2, sent: 3, loc, caught: 9, sound: false, music: false, vibrate: false });
  Object.assign(s.up, { line: loc + 1, lure: 1, reel: 1, lamp: 1 });
  Object.assign(G, structuredClone(initial), { mode: "idle", up: false, note: null, fading: null, snubT: 0, rest: 0 });
  UI.open = null;
  UI.sayT = 0;
  scene.resize();
  scene.enterWater(loc, true);
  G.at = at;
  G.fish = [];
  G.wxT = G.bottleT = G.passT = G.moonT = 1e9;
  return s;
}
const tick = (seconds, each = noop) => {
  for (let i = 0; i < seconds * 30; i++) {
    game.step(1 / 30);
    each();
  }
};
const hang = (d) => {
  G.mode = "wait";
  G.hook = d;
  G.wait = G.hung = 0;
};
// Raise the hook a little and let go
function lift() {
  game.raiseOn();
  for (let i = 0; i < 90 && G.lift <= 0.4; i++) game.step(1 / 30);
  game.raiseOff();
}
// Send a bite away, as a player who misses it does
function shoo() {
  if (G.mode !== "bite") return;
  G.cur.st = "flee";
  G.cur.shy = 9;
  G.cur = null;
  G.mode = "wait";
  G.wait = 0;
}
function legend(id, seen) {
  const s = state.S;
  if (seen) s.signs[id] = seen;
  scene.setWx(WATERS[s.loc].legend);
  G.wxT = 1e9;
  const o = G.fish.find((o) => o.legend);
  G.fish = [o];
  o.x = G.hk + 60;
  return o;
}

test("only the rare kinds and legends of the first two waters have to be won over", () => {
  start();
  assert.deepEqual(FISH.filter(holdsBack).map((f) => f.id), ["flound", "master", "tea", "gran"]);
  for (const [id, h] of Object.entries(HABITS)) {
    assert.ok(h.clue && (h.short || BY[id].r === 3), id);
    if (h.way) assert.ok(h.plain, id);
  }
  // enough of the others are left to reach the waters after them
  for (let w = 1; w < 4; w++)
    assert.ok(FISH.filter((f) => f.w < w && !holdsBack(f)).length > WATERS[w].need - (w === 1 ? 0 : 1));
});

test("the sketchbook gives a clue in place of the depth until the kind is caught", () => {
  const s = start(0);
  UI.tab = 0;
  UI.show("book");
  const html = () => element("body").innerHTML;
  assert.ok(html().includes(HABITS.flound.short) && !html().includes("14 to 20 m"));
  assert.ok(html().includes("1 to 8 m")); // common kinds still say
  const page = (id) => {
    UI.fid = id;
    UI.one(element("body"));
    return html();
  };
  assert.ok(page("flound").includes(HABITS.flound.clue) && !html().includes("14 to 20 m"));
  assert.ok(!html().includes("You have noticed"));
  s.signs.flound = 3;
  assert.ok(page("flound").includes(HABITS.flound.plain));
  // a legend says nothing until it has been seen
  assert.ok(!page("master").includes(HABITS.master.clue) && !html().includes("9 to 18 m"));
  s.signs.master = 1;
  assert.ok(page("master").includes(HABITS.master.clue) && html().includes("rises with rain"));
  s.sp.flound = { n: 1, best: 40, w: 1 };
  assert.equal(clueTo(BY.flound), null);
  assert.ok(page("flound").includes("14 to 20 m"));
  UI.close();
});

test("a rare kind takes no hook until its habit is known, and any hook after that", () => {
  for (const [loc, id, d] of [[0, "flound", 17], [1, "tea", 18]]) {
    const bites = (known) => {
      let n = 0;
      // a rare kind is only one bite in fifteen or so
      for (let seed = 1; seed <= (known ? 12 : 4) && !(known && n); seed++) {
        const s = start(loc, seed, 0.85);
        if (known) s.sp[id] = { n: 1, best: 1, w: 1 };
        hang(d);
        tick(150, () => {
          if (G.mode === "bite" && G.cur.f.id === id) n++;
          shoo();
        });
      }
      return n;
    };
    assert.equal(bites(false), 0, id);
    assert.ok(bites(true) > 0, id);
  }
});

test("stirring the sand brings the flounder within its number of tries", () => {
  let most = 0, total = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const s = start(0, seed);
    let n = 0;
    while (n < 20) {
      hang(scene.reach() - 0.1);
      G.fish = [];
      G.cur = null;
      tick(2.3);
      n++;
      lift();
      if (G.cur?.f.id === "flound") break;
    }
    assert.equal(s.hunt.flound || 0, n - 1);
    most = Math.max(most, n);
    total += n;
  }
  assert.ok(most <= TRIES && total / 30 > 2, `${most} ${total / 30}`);
  // not without a rest first, nor far off the bottom, nor by the shore
  for (const [at, up, rest] of [[0.85, 0.1, 0.5], [0.85, 6, 2.3], [0.3, 0.1, 2.3]]) {
    const s = start(0, 1, at);
    s.hunt.flound = TRIES;
    hang(scene.reach() - up);
    tick(rest);
    lift();
    assert.notEqual(G.cur?.f.id, "flound");
  }
});

test("the puffer comes out of deep reeds within its number of tries", () => {
  for (let seed = 1; seed <= 20; seed++) {
    start(1, seed, 0.62);
    let n = 0;
    while (n < 20) {
      hang(17);
      G.fish = [];
      G.cur = null;
      const near = game.stands().find((s) => s.x > 0 && s.x < scene.W && scene.floorAt(s.x) > 19) || game.stands()[1];
      G.rus = { k: near.k, d: 16.5, l: 11 };
      tick(0.2);
      n++;
      lift();
      if (G.cur?.f.id === "tea") break;
    }
    assert.ok(n <= TRIES, `${n}`);
  }
});

test("a legend only goes by the first time, and leaves a clue", () => {
  for (const [loc, id, d] of [[0, "master", 13], [1, "gran", 20]]) {
    const s = start(loc, 2),
      o = legend(id);
    hang(d);
    o.d = o.home = d;
    tick(4, shoo);
    assert.equal(s.signs[id], 1);
    assert.ok(o.leave && clueTo(BY[id]));
    tick(60, () => {
      assert.ok(G.cur !== o);
      shoo();
    });
    assert.equal(s.signs[id], 1);
  }
});

test("the Harbour Master comes to a hook that hangs still, and not to one that moves", () => {
  start(0, 3);
  let o = legend("master", 1);
  hang(o.d);
  tick(30, () => {
    if (G.mode === "bite" && G.cur !== o) shoo();
    if (G.mode === "bite") G.biteT = 9;
  });
  assert.ok(G.mode === "bite" && G.cur === o);
  start(0, 3);
  o = legend("master", 1);
  hang(o.d);
  for (let i = 0; i < 15; i++) {
    tick(2, shoo);
    lift();
    G.hook = o.d;
    assert.ok(G.cur !== o);
  }
});

test("Grandmother Pike comes to a hook that gets away, and not to one that hangs still", () => {
  start(1, 3);
  let o = legend("gran", 1);
  hang(o.d);
  tick(60, () => {
    assert.ok(G.cur !== o);
    shoo();
  });
  start(1, 3);
  o = legend("gran", 1);
  hang(o.d);
  tick(4, shoo);
  for (let i = 0; i < 2; i++) {
    G.hook = o.d;
    o.x = G.hk + 60;
    tick(0.5, shoo);
    lift();
  }
  tick(12, () => G.mode === "bite" && (G.biteT = 9));
  assert.ok(G.mode === "bite" && G.cur === o);
});

test("catching one clears what was noted about it", () => {
  const s = start(0, 1);
  s.signs.flound = 2;
  s.hunt.flound = 4;
  const o = scene.addFish(false, 1, BY.flound);
  o.st = "hooked";
  G.cur = o;
  game.setHook();
  G.hook = 0.4;
  tick(0.1);
  assert.ok(s.sp.flound && !("flound" in s.signs) && !("flound" in s.hunt));
  assert.ok(!holdsBack(BY.flound));
});

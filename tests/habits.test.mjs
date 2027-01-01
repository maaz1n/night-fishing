// Clues, and what each water's rare kind and legend come to. Run with node --test tests/habits.test.mjs. No browser, audio or storage.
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
const { HABITS, REFUSALS, AWAY, holdsBack, clueTo } = await import("../js/habits.js");
const { render } = await import("../js/render.js");
const { unlit } = await import("../js/looks.js");
const { rng } = await import("../js/util.js");
const { FISH, BY, WATERS } = await import("../js/data.js");
const initial = structuredClone(G);

function start(loc = 0, seed = 1, at = 0.85) {
  Math.random = rng(seed);
  state.resetSave();
  const s = state.S;
  Object.assign(s, { open: 8, sights: { 5: 1, 6: 1, 7: 1 }, play: { 5: 1, 6: 1, 7: 1 }, loc, caught: 9, sound: false, music: false, vibrate: false });
  Object.assign(s.up, { line: [1, 2, 3, 4, 5, 4, 5, 7][loc], lure: 1, reel: 1, lamp: 1 });
  Object.assign(G, structuredClone(initial), { mode: "idle", up: false, fading: null });
  UI.open = null;
  UI.sayT = 0;
  scene.resize();
  scene.enterWater(loc, true);
  G.at = at;
  G.fish = [];
  G.wxT = G.bottleT = G.passT = G.moonT = G.wayT = G.relicT = 1e9;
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
// Raise the hook this far and let go
function lift(m = 0.4) {
  game.raiseOn();
  for (let i = 0; i < 300 && G.up && G.lift <= m; i++) game.step(1 / 30);
  game.raiseOff();
}
// Send a bite away, as a player who misses it does
function shoo() {
  if (G.mode !== "bite" || G.cur.legend) return;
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

test("every water has a rare kind and a legend to win over, and clues to all but the common kinds", () => {
  start();
  assert.deepEqual(FISH.filter(holdsBack), FISH.filter((f) => f.r > 1));
  for (const f of FISH) {
    const h = HABITS[f.id];
    assert.equal(!!h, f.r > 0, f.id);
    if (h) assert.ok(h.clue.length < 90 && !!h.short === f.r < 3 && !!h.way === (f.r === 3), f.id);
  }
  // enough of the others are left to reach the waters after them, with one to spare
  for (let w = 1; w < WATERS.length; w++)
    assert.ok(FISH.filter((f) => f.w < w && !holdsBack(f)).length > WATERS[w].need, WATERS[w].name);
});

test("the sketchbook gives a clue in place of the depth until the kind is caught", () => {
  const s = start(0),
    html = () => element("body").innerHTML,
    page = (id) => {
      UI.fid = id;
      UI.one(element("body"));
      return html();
    };
  UI.tab = 0;
  UI.show("book");
  assert.ok(html().includes(HABITS.flound.short) && !html().includes("14 to 20 m"));
  assert.ok(html().includes("1 to 8 m")); // common kinds still say
  assert.ok(page("flound").includes(HABITS.flound.clue) && !html().includes("14 to 20 m"));
  // a legend says nothing until it has been seen
  assert.ok(!page("master").includes(HABITS.master.clue) && !html().includes("9 to 18 m"));
  s.signs.master = 1;
  assert.ok(page("master").includes(HABITS.master.clue) && html().includes("rises with rain"));
  s.sp.flound = { n: 1, best: 40, w: 1 };
  assert.equal(clueTo(BY.flound), null);
  assert.ok(page("flound").includes("14 to 20 m"));
  UI.close();
});

const flower = (d) => (G.bloom = { d: d - 2, x: G.hx + 60, px: G.hx, l: 15, a: 1, k: 0 });
// the ribbon at the top of its rise, where it hardly moves for a while
const ribbon = (d) => (G.rib = { b: d - 8, d, p: 7.85 });
// a lit window at d, with the hook in its light
function shine(d) {
  const n = Math.floor((G.hx + scene.offset()) / scene.W - 0.2);
  G.win = { d, s: 0, n, r: scene.W * 1.4, l: 22, a: 1 };
}
function rustle(d) {
  const s = game.stands().find((s) => s.x > 0 && s.x < scene.W && scene.floorAt(s.x) > d + 1.5) || game.stands()[1];
  G.rus = { k: s.k, d, l: 11 };
}
// What the player does in each water, with the hook at d. The first three only have to stop there.
const TRICKS = [
  () => tick(8),
  (d) => (rustle(d), tick(0.2), lift()),
  () => tick(8),
  () => tick(8),
  () => (tick(0.5), lift()),
  (d) => (flower(d), tick(1.6)),
  (d) => ((G.hook = d + 1.5), shine(d), tick(0.1), lift(2.6)),
  (d) => tick(4, () => ribbon(d)),
];
const clean = (d) => {
  Object.assign(G, { fish: [], cur: null, bloom: null, win: null, rib: null, rus: null, ride: 0, jigCd: 0, flare: 0, still: 0 });
  hang(d);
};
const DEPTH = { flound: 17, tea: 18, sturg: 33, lace: 38.5, star: 60, skate: 30, porc: 50, oar: 85 };
for (const [id, d] of Object.entries(DEPTH)) {
  const f = BY[id],
    { w } = f;
  test(`${f.name} comes to its water's way of fishing, before long`, () => {
    const tries = [];
    for (let seed = 1; seed <= 12; seed++) {
      const s = start(w, seed, 0.85);
      let n = 0;
      do {
        n++;
        clean(d);
        TRICKS[w](d);
      } while (G.cur?.f.id !== id && n < 30);
      assert.ok(n < 16, `${n}`);
      assert.ok((s.hunt[id] || 0) < 10);
      tries.push(n);
    }
    assert.ok(tries.some((n) => n > 1));
  });
  test(`${f.name} takes no other hook until it has been caught, and any hook after that`, () => {
    // somewhere else at its depth, or without the trick
    const wrong = { 0: 14.2, 3: 31.5 }[w] || d;
    const bites = (known) => {
      let n = 0;
      for (let seed = 1; seed <= (known ? 20 : 1) && !(known && n); seed++) {
        const s = start(w, seed, 0.85);
        if (known) s.sp[id] = { n: 1, best: 1, w: 1 };
        hang(wrong);
        tick(60, () => {
          G.rusT = 99; // no rustles, and nothing lit
          if (G.rib) G.ride = 0;
          if (G.mode === "bite" && G.cur.f.id === id) n++;
          shoo();
        });
      }
      return n;
    };
    // in Glass Lake keeping still is all there is to it
    if (w !== 2) assert.equal(bites(false), 0);
    assert.ok(bites(true) > 0);
  });
}

for (const f of FISH.filter((f) => f.r === 3)) {
  const { w, id } = f,
    { way, at } = HABITS[id],
    d = at ? at[0] + 2 : Math.min(f.d0 + 8, f.d1);
  test(`${f.name} goes by the first time, and comes to its water's way of fishing after that`, () => {
    // it has turned away as often as it may, so the way always works. Turning away is tested below.
    const meet = (seen, seed, trick) => {
      const s = start(w, seed, 0.95);
      s.hunt[id] = REFUSALS;
      const o = legend(id, seen);
      if (at) assert.ok(o.d >= at[0] && o.d <= at[1]);
      o.d = o.home = d;
      let came = false;
      const watch = () => {
        if (!o.leave) Object.assign(o, o.st === "swim" ? { x: G.hk + 60, vx: 0 } : {});
        came ||= G.cur === o;
        shoo();
      };
      // the hook is near enough to see it, but too far off for it to take an interest
      hang(d - 9);
      G.cam = Math.max(0, G.hook * 30 + scene.SURF - 368);
      tick(4, watch);
      assert.ok(o.spied && !came);
      assert.equal(s.signs[id], 1);
      assert.equal(!!o.leave, !seen);
      const fish = G.fish;
      clean(d);
      G.fish = fish.filter((q) => q === o);
      // the ribbon can come up to the hook by itself, and that is the trick in Aurora Sound
      if (!trick) tick(way === "still" ? 3 : 12, () => ((G.ride = 0), watch()));
      else if (way === "still") tick(12, watch);
      else TRICKS[w](d);
      watch();
      return came;
    };
    for (let seed = 1; seed <= 4; seed++) {
      assert.ok(!meet(0, seed, true), "first time");
      assert.ok(meet(1, seed, true), "trick");
      assert.ok(!meet(1, seed, false), "no trick");
    }
  });
}

test("a legend won over may turn away, but not more than twice, and comes round again after a while", () => {
  let turned = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const s = start(0, seed, 0.95),
      o = legend("master", 1);
    o.spied = true;
    hang(o.d);
    let came = 0,
      away = 0,
      was = 0;
    tick(120, () => {
      if (o.st === "swim") Object.assign(o, { x: G.hk + 60, vx: 0 });
      if (came) return;
      if (G.cur === o) came = G.t;
      const n = s.hunt.master || 0;
      if (n > was) {
        was = n;
        away = G.t;
        assert.ok(o.shy > 0 && !o.nerve);
      }
      // it keeps its distance while it is shy
      if (away && G.t - away < AWAY - 0.5) assert.ok(G.cur !== o);
    });
    assert.ok(came, `${seed}`);
    assert.ok(was <= REFUSALS, `${seed} ${was}`);
    turned += was;
  }
  assert.ok(turned > 0);
});

test("nothing says that a legend is about, likes the hook or has turned away", () => {
  // what it says for any fish: a missed bite, the first few lifts, or this water's own way of fishing
  const usual = (say, w) => ["", "It let go. Another will come.", "That caught its eye"].includes(say) || [, , , , , "They have come to the light.", "Something followed you out.", "A whole procession."][w] === say;
  for (const f of FISH.filter((f) => f.r === 3))
    for (const caught of [false, true])
      for (const sure of [0, 0.99]) {
        const s = start(f.w, 1, 0.95),
          notes = element("toasts"),
          said = [];
        const { append } = notes;
        notes.append = (q) => said.push(q.innerHTML);
        if (caught) s.sp[f.id] = { n: 1, best: 1, w: 1 };
        UI.say = "";
        const o = legend(f.id, 1);
        o.spied = true;
        hang(o.d);
        Math.random = () => sure;
        const look = () => {
          if (o.st === "swim" && !(o.shy > 0)) Object.assign(o, { x: G.hk + 60, vx: 0 });
          assert.ok(usual(UI.say, f.w), `${f.id}: ${UI.say}`);
        };
        tick(4, look);
        if (!caught) {
          G.hook = o.d;
          if (HABITS[f.id].way === "still") tick(3, look);
          else TRICKS[f.w](o.d);
          look();
          // it was won over, or turned away
          assert.ok(sure ? s.hunt[f.id] === 1 && o.shy > 0 : o.st === "come", `${f.id} ${sure}`);
        }
        render();
        notes.append = append;
        assert.ok(said.every((q) => !/large|enormous|\d m\b/.test(q)), `${f.id}: ${said}`);
      }
});

test("a legend that glows has no light around it until it is on the line", () => {
  for (const f of FISH.filter((f) => f.r === 3)) {
    const q = unlit(f);
    assert.ok(!q.o.glow && q.id === f.id && q.o.c === f.o.c);
    assert.equal(unlit(f), q); // its pictures are kept by kind
  }
  assert.ok(BY.sun.o.glow);
});

test("the lift that a legend turns away from brings nothing else", () => {
  const s = start(1, 1, 0.95);
  s.hunt.gran = 0;
  Math.random = () => 0.99;
  const o = legend("gran", 1);
  Object.assign(o, { spied: true, x: G.hk + 60 });
  hang(o.d);
  tick(1);
  lift();
  assert.equal(s.hunt.gran, 1);
  assert.ok(G.cur !== o && o.shy > 0);
  assert.ok(!G.cur || !G.cur.at);
});

test("a hook that moves puts off a legend that likes it still", () => {
  start(0, 3);
  const o = legend("master", 1);
  hang(o.d);
  for (let i = 0; i < 12; i++) {
    tick(2, shoo);
    lift();
    G.hook = o.d;
    assert.ok(G.cur !== o);
  }
});

test("catching one clears what was noted about it", () => {
  const s = start(0, 1);
  s.hunt.flound = 4;
  s.signs.flound = 1;
  const o = scene.addFish(false, 1, BY.flound);
  o.st = "hooked";
  G.cur = o;
  game.setHook();
  G.hook = 0.4;
  tick(0.1);
  assert.ok(s.sp.flound && !("flound" in s.signs) && !("flound" in s.hunt));
  assert.ok(!holdsBack(BY.flound));
});

test("the Ferryman brings the ribbon with it, and windows light up beside the Bell Keeper", () => {
  start(7, 1, 0.95);
  hang(20);
  tick(1);
  let o = legend("ferry", 1);
  tick(15);
  assert.ok(Math.abs(G.rib.d - o.d) < 14, `${G.rib.d} ${o.d}`);
  for (let seed = 1; seed <= 6; seed++) {
    start(6, seed, 0.95);
    o = legend("bellk", 1);
    hang(40);
    G.wayT = 0;
    tick(0.1);
    assert.ok(Math.abs(G.win.d - o.d) < 5);
  }
});

test("a legend does not push aside a myth, a moonlit fish or a hidden kind on its way to the hook", () => {
  for (const kind of ["traveller", "moonlit", "guppy"])
    for (let seed = 1; seed <= 5; seed++) {
      start(0, seed, 0.95);
      const big = legend("master", 1);
      Object.assign(big, { spied: true, nerve: 4.5 });
      hang(big.d);
      const o = scene.addFish(false, big.d, { ...BY[kind === "moonlit" ? "perch" : kind], w: 0 });
      Object.assign(o, { x: G.hk - 150, pow: 0.9, lit: kind === "moonlit" });
      game.lureIn(o);
      for (let i = 0; i < 300 && !o.at; i++) {
        game.step(1 / 30);
        assert.equal(G.cur, o, kind);
      }
      assert.ok(o.at, kind);
    }
});

test("myths are not held back, and a rare kind never comes instead of one", () => {
  for (const id of ["traveller", "nothing", "follower"]) {
    const s = start(0);
    assert.ok(!holdsBack(BY[id]) && !clueTo(BY[id]));
    s.hunt.flound = 99;
    hang(17);
    const o = scene.addFish(false, 17, { ...BY[id], w: 0 });
    game.lureIn(o);
    assert.equal(G.cur, o);
  }
});

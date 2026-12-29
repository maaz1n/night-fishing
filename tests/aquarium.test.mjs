import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import { BY, FISH, litOf } from "../js/data.js";
Object.defineProperty(globalThis, "localStorage", { value: { getItem: () => null } });
const state = await import("../js/state.js");
const { resetSave } = state;
let S;
function adopt(data) {
  const ok = state.adopt(data);
  S = state.S;
  return ok;
}

globalThis.matchMedia = () => ({ matches: false });
const {
  HOUR,
  HOLD,
  unlocked,
  specimen,
  appeal,
  quality,
  keep,
  buyStorageAndKeep,
  storagePrice,
  move,
  stats,
  shown,
  shownChange,
  putUp,
  posterLeft,
  postersUp,
  feed,
  settle,
  collect,
  capacity,
  screens,
  requirement,
  expand,
  upgrade,
  claim,
  ready,
  rate,
  ticket,
  offlineHours,
  requests,
  promote,
  swap,
  newStars,
  owned,
  residents,
  destinations,
  availableHomes,
  bestHome,
  forecast,
  advice,
  setOf,
  arrange,
  settleInto,
  openAsks,
  answered,
  claimAsk,
  passAsk,
  feedAll,
  toggleOrnament,
  scenery,
} = await import("../js/aquarium.js");

const { askTitle, askLine, askGoal, askFrom } = await import("../js/visitors.js");
const { chooseTank, museum, posterNote } = await import("../js/museum.js");

let time;
const close = (n, expected) => assert.ok(Math.abs(n - expected) < 1e-7, `${n} != ${expected}`);
const pass = (h) => {
  time += h * HOUR;
  settle();
};
const sketch = (n) => {
  for (const f of FISH.slice(0, n)) S.sp[f.id] = { n: 1, best: f.c0 };
};
function caught(id, q = 0.2, lit = false) {
  const f = BY[id];
  return specimen(lit ? litOf(f) : f, Math.round(f.c0 + (f.c1 - f.c0) * q), q, "mist");
}
beforeEach((t) => {
  time = +new Date(2026, 2, 4, 23, 30);
  t.mock.method(Date, "now", () => time);
  resetSave();
  S = state.S;
  S.coins = 500000;
  sketch(3);
});

test("old saves start with an empty tank and unlock on sketch three", () => {
  const old = { v: 1, coins: 9, sp: { sprat: { best: 15, n: 2 } } };
  assert.ok(adopt(old));
  assert.ok(!unlocked());
  assert.equal(keep(caught("sprat"), 0), false);
  sketch(3);
  assert.ok(unlocked());
  assert.equal(S.aquarium.fish.length, 0);
  assert.deepEqual(S.aquarium.hints, []);
  S.aquarium.hints.push("gallery");
  assert.equal(S.coins, 9);
  assert.equal(capacity(0), 3);
  assert.equal(screens(0), 2.5);
  const fish = caught("perch", 0.97, true);
  fish.name = "Sunny <3";
  assert.ok(keep(fish, 0));
  assert.ok(adopt(JSON.parse(JSON.stringify(S))));
  assert.deepEqual(S.aquarium.fish, [fish]);
  assert.deepEqual(S.aquarium.hints, ["gallery"]);
  resetSave();
  S = state.S;
  assert.equal(S.aquarium.fish.length, 0);
});

test("specimen quality uses unrounded size and preserves moonlight", () => {
  assert.deepEqual(
    [0.49, 0.5, 0.8, 0.95].map((q) => quality(caught("goby", q))),
    ["Ordinary", "Fine", "Exceptional", "Trophy"],
  );
  assert.equal(appeal(caught("goby", 0.96, true)), 6);
  assert.equal(appeal(caught("master")), 20);
  assert.equal(appeal(caught("master", 0.96)), 30);
  assert.equal(appeal(caught("flound")), 12);
  assert.equal(appeal(caught("wrasse")), 5);
});

test("three different public species open requests immediately, including in older museums", () => {
  keep(caught("sprat"), 0);
  keep(caught("sprat", 0.6, true), 0);
  keep(caught("perch"), 0);
  upgrade("hold");
  const goby = caught("goby");
  keep(goby, HOLD);
  assert.equal(S.aquarium.rank, 1);
  move(S.aquarium.fish[1], null);
  move(goby, 0);
  assert.equal(S.aquarium.visitors, 0);
  assert.equal(S.aquarium.rank, 2);
  close(rate(), 3.6);
  keep(caught("master"), 0, goby.uid);
  close(rate(), 14.4);
  assert.ok(ready(2));
  move(S.aquarium.fish[0], null);
  const old = structuredClone(S);
  old.aquarium.rank = 1;
  adopt(old);
  settle();
  assert.equal(S.aquarium.rank, 2);
  assert.ok(ready(2));
});

test("buy and keep uses the quoted holding upgrade once and never releases a resident", () => {
  for (const id of ["sprat", "perch", "goby"]) keep(caught(id), 0);
  const original = structuredClone(S.aquarium.fish);
  const legend = caught("master");
  S.coins = 149;
  assert.ok(!buyStorageAndKeep(legend, 150));
  assert.equal(legend.uid, undefined);
  assert.equal(capacity(HOLD), 0);
  S.coins = 518;
  assert.ok(buyStorageAndKeep(legend, 150));
  assert.equal(S.coins, 368);
  assert.equal(legend.tank, HOLD);
  assert.deepEqual(S.aquarium.fish.slice(0, 3), original);
  close(rate(), 3.6);
  S.coins = 6000;
  assert.ok(!buyStorageAndKeep(caught("goby"), 900));
  for (const price of [900, 5000]) {
    while (keep(caught("sprat"), HOLD)) {}
    assert.equal(storagePrice(), price);
    assert.ok(!buyStorageAndKeep(legend, price));
    assert.ok(!buyStorageAndKeep(caught("perch"), 150));
    assert.ok(buyStorageAndKeep(caught("perch"), price));
  }
  while (keep(caught("sprat"), HOLD)) {}
  assert.equal(storagePrice(), undefined);
  assert.ok(!buyStorageAndKeep(caught("goby"), undefined));
  assert.equal(S.coins, 100);
  assert.equal(capacity(HOLD), 12);
});

test("keep, replace, move to storage and release are capacity safe", () => {
  const one = caught("sprat"),
    two = caught("sprat"),
    three = caught("perch"),
    next = caught("goby");
  for (const p of [one, two, three]) assert.ok(keep(p, 0));
  assert.notEqual(one.uid, two.uid);
  assert.ok(!keep(next, 0));
  assert.ok(!keep(one, 0, two.uid));
  assert.ok(!keep(next, 0, 555));
  assert.ok(keep(next, 0, two.uid));
  assert.deepEqual(S.aquarium.fish, [one, three, next]);
  assert.ok(!move(one, HOLD));
  assert.ok(upgrade("hold"));
  assert.ok(move(one, HOLD));
  pass(1);
  assert.equal(one.earned, 0);
  assert.ok(three.earned > 0);
  assert.ok(move(one, 0));
  assert.ok(move(one, null));
  assert.ok(!move(one, 0));
  assert.ok(!keep(one, 0));
  assert.equal(S.aquarium.fish.length, 2);
});

test("holding lists open exhibits first and previews both sides before a swap", (t) => {
  sketch(5);
  expand(1);
  upgrade("hold");
  for (const id of ["sprat", "mack", "mack"]) keep(caught(id), 0);
  const held = caught("flound");
  held.name = 'Mr "Bubbles" & <Co>';
  keep(held, HOLD);
  const original = S.aquarium.fish.map((p) => p.tank);
  let now = 0;
  t.mock.method(performance, "now", () => now);

  // Only the sheet, dialog and resident grid bind actions on this path.
  function container() {
    return {
      querySelector: (key) => parts[key] || { focus() {} },
      querySelectorAll(selector) {
        if (selector !== "[data-act]") return [];
        this.buttons = [...this.innerHTML.matchAll(/data-act="(\d+)"[^>]*>(.*?)<\/button>/gs)]
          .map(([, act, label]) => ({ dataset: { act }, label }));
        return this.buttons;
      },
      press(label) {
        const button = this.buttons.find((b) => b.label.includes(label));
        assert.ok(button, `Missing ${label}`);
        button.onclick();
      },
    };
  }
  const sheet = container(), dialog = container(), grid = container();
  const parts = {
    dialog,
    ".residents": container(),
    ".resident-grid": grid,
    ".resident-pages": { querySelectorAll: () => [{}, {}], querySelector: () => ({}) },
  };
  globalThis.document = { getElementById: () => ({ focus() {} }) };
  t.after(() => delete globalThis.document);
  museum(sheet, () => {}, null, HOLD);
  assert.match(sheet.innerHTML, /Holding 1\/4/);
  assert.match(grid.innerHTML, /Mr &quot;Bubbles&quot; &amp; &lt;Co&gt;/);
  grid.press("Put on display");
  assert.match(dialog.innerHTML, /Harbour Tank.*Move.*Little Tank.*Swap…/s);
  dialog.press("Swap…");
  grid.press("Silver Sprat");
  assert.match(dialog.innerHTML, /Bubbles.*→ Little Tank.*Silver Sprat.*→ Holding tanks.*coins\/h.*Swap fish/s);
  dialog.press("Swap fish"); // Guard against tapping twice on the same spot.
  now = 500;
  dialog.press("Choose another fish");
  grid.press("Dusk Mackerel");
  assert.match(dialog.innerHTML, /Dusk Mackerel.*→ Holding tanks/s);
  assert.deepEqual(S.aquarium.fish.map((p) => p.tank), original);
});

test("residents of full tanks trade places at the old rates, and none are lost", () => {
  upgrade("hold");
  for (const id of ["perch", "goby", "sprat"]) keep(caught(id), 0);
  for (const id of ["master", "perch", "perch", "perch"]) assert.ok(keep(caught(id), HOLD));
  const [perch, , , master] = S.aquarium.fish;
  master.name = "Old Bill";
  const before = rate();
  time += HOUR;
  assert.equal(move(master, 0), false);
  assert.ok(swap(master, perch));
  close(S.aquarium.till, before);
  assert.deepEqual([master.tank, perch.tank, master.name], [0, HOLD, "Old Bill"]);
  assert.equal(S.aquarium.fish.length, 7);
  assert.ok(rate() > before);
  assert.equal(S.aquarium.record, 3);
  assert.equal(swap(perch, S.aquarium.fish[4]), false, "already in the same tank");
  move(perch, null);
  assert.equal(swap(perch, master), false, "released");
});

test("feeding expires precisely, caps apply once and collections preserve fractions", () => {
  const p = caught("perch");
  keep(p, 0);
  close(rate(), 0.92);
  assert.ok(feed(0));
  assert.ok(!feed(0));
  close(rate(), 1.012);
  pass(12);
  close(S.aquarium.till, 1.012 + 7 * 0.92);
  close(S.aquarium.today, 0.253 + 7 * 0.46);
  close(p.earned, S.aquarium.till);
  close(p.visitors, S.aquarium.visitors);
  const before = S.coins;
  assert.equal(collect(), 7);
  assert.equal(collect(), 0);
  assert.equal(S.coins, before + 7);
  assert.equal(S.earned, 7);
  close(S.aquarium.till, 0.452);
  assert.ok(upgrade("care"));
  assert.equal(offlineHours(), 12);
  pass(30);
  close(S.aquarium.till, 0.452 + 12 * 0.92);
  close(S.aquarium.today, 0);
});

test("income is settled at old rates before every edit, without clock rollback duplication", () => {
  keep(caught("perch"), 0);
  time += 2 * HOUR;
  upgrade("tickets");
  close(S.aquarium.till, 1.84);
  close(ticket(), 3);
  time += HOUR;
  upgrade("ads");
  close(S.aquarium.till, 3.22);
  close(rate(), 0.2 * 2 * 1.15 * 3 * 1.2);
  pass(-1);
  pass(1);
  close(S.aquarium.till, 3.22);
  time += HOUR;
  move(S.aquarium.fish[0], null);
  pass(10);
  close(S.aquarium.till, 3.22 + 0.2 * 2 * 1.15 * 3 * 1.2);
});

test("a corrected clock restarts tickets and keeps the feeding time that was left", () => {
  keep(caught("perch"), 0);
  time += 30 * 24 * HOUR;
  settle();
  assert.ok(feed(0));
  const till = S.aquarium.till;
  pass(-30 * 24);
  close(S.aquarium.till, till);
  close(S.aquarium.tanks[0].fed - time, HOUR);
  pass(1);
  close(S.aquarium.till, till + 0.2 * 2 * 1.15 * 1.1 * 2);
});

test("each new star is announced once, also after a reload", () => {
  assert.equal(newStars(), "");
  for (const id of ["perch", "goby", "sprat"]) keep(caught(id), 0);
  assert.match(newStars(), /★★ Harbour favourite.*requests/);
  assert.equal(newStars(), "");
  S.aquarium.rank = 4;
  assert.ok(adopt(JSON.parse(JSON.stringify(S))));
  assert.match(newStars(), /★★★★ Renowned aquarium.*Fireflies.*premium/);
  assert.equal(newStars(), "");
  // A museum saved before stars were announced hears about its current one.
  delete S.aquarium.told;
  assert.match(newStars(), /Renowned/);
});

test("schooling, duplicates and exhibit bonuses affect the correct tank", () => {
  for (let i = 0; i < 3; i++) keep(caught("sprat"), 0);
  close(stats(0).base, 6);
  upgrade("space");
  keep(caught("sprat"), 0);
  close(stats(0).base, 6.5);
  sketch(12);
  S.open = 2;
  assert.ok(expand(2));
  for (const f of FISH.slice(8, 16)) assert.ok(keep(caught(f.id), 2));
  close(stats(2).points / stats(2).base, 1.9);
  assert.equal(stats(2).fish.length, 8);
  assert.ok(expand(1));
  keep(caught("perch"), 1);
  keep(caught("perch", 0.98, true), 1);
  close(stats(1).base, 7);
  pass(2);
  close(
    S.aquarium.till,
    S.aquarium.fish.reduce((sum, p) => sum + p.earned, 0),
  );
});

test("expansion and upgrade gates follow the waters, legacy tickets, levels and balances", () => {
  assert.ok(!upgrade("shop"));
  assert.ok(!expand(1));
  sketch(40);
  assert.ok(!expand(5));
  S.open = 5;
  assert.equal(requirement(5), "Reach Moonflower Bay");
  S.ticket = "bay"; // already has passage
  assert.equal(requirement(5), "");
  S.ticket = "";
  S.open = 6;
  assert.ok(expand(5));
  assert.ok(!expand(6));
  S.open = 8;
  for (const i of [1, 2, 3, 4, 6, 7]) assert.ok(expand(i));
  assert.ok(!expand(6));
  for (let i = 0; i < 3; i++) assert.ok(upgrade("space"));
  assert.ok(!upgrade("space"));
  assert.equal(capacity(7), 30);
  // Every exhibit is wider than the screen, and a larger one more so.
  assert.equal(screens(7), 4.5);
  for (let i = 1; i < 8; i++) assert.ok(screens(i) >= screens(i - 1));
  S.coins = 1;
  assert.ok(!upgrade("lights"));
  assert.equal(S.coins, 1);
});

test("all seven requests are achievable and paid once, with permanent ranks and rewards", () => {
  sketch(64);
  S.open = 8;
  for (const i of [1, 2, 3, 4, 5, 6, 7]) expand(i);
  for (let j = 0; j < 3; j++) keep(caught("sprat", 0.98, true), 0);
  assert.ok(!ready(0));
  keep(caught("master"), 1);
  for (const id of ["jelly", "ghost", "teacup"]) keep(caught(id), 3);
  for (const f of FISH.slice(8, 16)) keep(caught(f.id), 2);
  for (const f of FISH.slice(24, 40)) keep(caught(f.id), 7);
  // two hidden kinds, for the request that waits for them
  for (const id of ["guppy", "mirror"]) keep(caught(id), 4);
  for (let day = 0; day < 5; day++) pass(8);
  assert.equal(S.aquarium.rank, 2);
  assert.ok(!promote(0));
  assert.ok(upgrade("shop"));
  for (const [n, req] of requests.entries()) {
    assert.ok(ready(n));
    const before = S.coins;
    assert.ok(claim(n));
    assert.ok(!claim(n));
    assert.equal(S.coins, before + req[2]);
  }
  assert.ok(promote(0));
  assert.ok(!promote(0));
  assert.equal(S.aquarium.rank, 5);
  for (const p of [...S.aquarium.fish]) move(p, null);
  assert.equal(S.aquarium.rank, 5);
  assert.deepEqual(S.own, ["midnight"]);
});

const museumOf = (tanks) => {
  sketch(64);
  S.open = 8;
  S.coins = 1e9;
  for (let i = 1; i < 8; i++) assert.ok(expand(i));
  tanks.forEach((ids, i) => ids.forEach((id) => assert.ok(keep(caught(id), i), `${id} in ${i}`)));
};
const waterOf = (w) => FISH.filter((f) => f.w === w).map((f) => f.id);
const legends = FISH.filter((f) => f.r === 3).map((f) => f.id);
// The same random numbers on every run
function seeded(seed) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
}

test("a newcomer keeps the bonuses of a complete set", () => {
  museumOf([[], [], waterOf(1)]);
  upgrade("space");
  close(rate(), 0.2 * 190);
  for (const id of ["sprat", "master", "gran"]) {
    const before = rate(),
      p = caught(id),
      { gain, set } = forecast([[p, 2]]);
    assert.ok(gain > 0, id);
    assert.equal(set, null);
    assert.ok(keep(p, 2));
    close(rate() - before, gain);
    move(p, null);
  }
});

test("another fish on display never lowers the total, whatever the museum looks like", () => {
  museumOf([]);
  for (const k of ["space", "space", "lights", "ads"]) upgrade(k);
  S.aquarium.tanks[3].premium = true;
  const random = seeded(7);
  for (let round = 0; round < 60; round++) {
    S.aquarium.fish = [];
    for (let i = 0; i < 8; i++) S.aquarium.tanks[i].habitat = Math.floor(random() * 8);
    // A narrow choice of species, so that there are many copies
    const pool = FISH.filter(() => random() < 0.35);
    for (let n = 0; n < 60; n++) {
      const i = Math.floor(random() * 8),
        before = rate();
      const p = caught(pool[Math.floor(random() * pool.length)].id, random(), random() < 0.1);
      if (!keep(p, i)) continue;
      assert.ok(rate() >= before - 1e-9, `round ${round}, fish ${n}`);
    }
  }
});

test("a real collection earns more than the same legends in every tank", () => {
  museumOf([[], [], ...[0, 1, 2, 3, 4, 5].map(waterOf)]);
  for (let i = 2; i < 8; i++) scenery(i, i - 2);
  const collection = rate();
  close(collection, 0.2 * 6 * 190);
  S.aquarium.fish = [];
  for (let i = 2; i < 8; i++) for (const id of legends) keep(caught(id), i);
  assert.ok(rate() < collection, `${rate()} < ${collection}`);
});

test("copies count across tanks, the most valuable first, and storage does not count", () => {
  museumOf([["perch"], ["perch"]]);
  S.aquarium.tanks[0].habitat = 0;
  S.aquarium.tanks[1].habitat = 1;
  close(stats(0).points, 2 * 1.15);
  close(stats(1).points, 1);
  upgrade("hold");
  const p = caught("perch", 0.98, true);
  keep(p, HOLD);
  close(stats(1).points, 1);
  assert.ok(forecast([[p, HOLD]]).gain === 0);
  move(p, 1);
  close(stats(1).points, 6 + 2 / 3);
  close(stats(0).points, (2 * 1.15) / 2);
});

test("quick keep uses a unique best exhibit and leaves ties to the picker", () => {
  const fish = caught("goby");
  assert.equal(bestHome(fish).i, 0);
  sketch(5);
  assert.ok(expand(1));
  assert.ok(upgrade("hold"));
  assert.equal(bestHome(fish), undefined);
  assert.ok(keep(caught("perch"), 1));
  const options = availableHomes(fish);
  assert.deepEqual(options.map(({ i }) => i), [1, 0, HOLD]);
  assert.deepEqual(bestHome(fish), options[0]);
  assert.ok(keep(fish, options[0].i));
  assert.equal(keep(fish, 0), false);
  assert.equal(residents(1).length, 2);
});

test("quick keep never replaces a resident or sends a catch to holding", () => {
  const fish = caught("perch");
  for (let n = 0; n < 3; n++) assert.ok(keep(caught("sprat"), 0));
  assert.equal(bestHome(fish), undefined);
  assert.deepEqual(availableHomes(fish), []);
  assert.ok(upgrade("hold"));
  assert.equal(bestHome(fish), undefined);
  assert.deepEqual(availableHomes(fish).map(({ i }) => i), [HOLD]);
  assert.equal(residents(0).length, 3);
  assert.equal(fish.uid, undefined);
});

// The picker fills its grids and previews after mounting the tank sections.
function picker(p) {
  const preview = {}, release = {}, input = {};
  const pages = { querySelectorAll: () => [{}, {}], querySelector: () => ({}) };
  const grid = {
    querySelectorAll(selector) {
      if (selector === "[data-act]") {
        this.buttons = [...this.innerHTML.matchAll(/data-act="(\d+)" data-uid="(\d+)"/g)].map(
          ([, act, uid]) => ({
            dataset: { act, uid },
            setAttribute(key, value) { this[key] = value; },
          }),
        );
        return this.buttons;
      }
      return selector === ".resident" ? this.buttons : [];
    },
  };
  const parts = {
    ".income-preview": preview,
    ".danger": release,
    ".resident-grid": grid,
    ".resident-pages": pages,
    input,
  };
  const card = {
    querySelectorAll: (selector) => selector === ".replacement" ? [card] : [],
    querySelector: (selector) => parts[selector] || { focus() {} },
  };
  // The inner resident list uses its own container.
  parts[".residents"] = { querySelector: card.querySelector };
  chooseTank(card, p, () => {}, () => {});
  return { html: card.innerHTML, grid, preview, release, input };
}

test("a card previews the selection and one press replaces exactly that resident", (t) => {
  let now = 0;
  t.mock.method(performance, "now", () => now);
  for (const id of ["mack", "sprat", "mack"]) keep(caught(id), 0);
  const fish = caught("flound");
  const { html, grid, preview, release } = picker(fish);
  assert.match(html, /Back to catch.*Replace which fish.*Change in coins\/h/s);
  assert.match(html, />Release and replace<\/button>.*Add 4 holding spaces/s);
  assert.match(grid.innerHTML, /Silver Sprat.*↑ 6 more.*Dusk Mackerel.*↑ 5\.8 more/s);
  assert.doesNotMatch(grid.innerHTML, /Best for income/);
  assert.match(preview.innerHTML, /5\.6 → 11\.6 coins\/h.*↑ 6 more coins\/h/s);
  assert.equal(grid.buttons[0]["aria-pressed"], "true");
  release.onclick();
  now = 500;
  grid.buttons[2].onclick();
  assert.equal(grid.buttons[0]["aria-pressed"], "false");
  assert.equal(grid.buttons[2]["aria-pressed"], "true");
  assert.match(preview.innerHTML, /5\.6 → 11\.4 coins\/h.*↑ 5\.8 more coins\/h/s);
  assert.equal(fish.uid, undefined);
  const [first, sprat] = residents(0);
  release.onclick();
  assert.deepEqual(residents(0), [first, sprat, fish]);
});

test("the best choice comes first across open spaces and replacement groups", () => {
  for (const id of ["sprat", "mack", "mack"]) keep(caught(id), 0);
  upgrade("hold");
  assert.match(picker(caught("flound")).html, /Little Tank.*Holding tanks/s);
  assert.match(picker(caught("sprat")).html, /Holding tanks.*Keep here.*Little Tank/s);
  sketch(5);
  expand(1);
  assert.match(picker(caught("flound")).html, /Little Tank.*Harbour Tank.*Holding tanks/s);
  for (const id of ["sprat", "sprat", "sprat", "sprat", "sprat"]) keep(caught(id), 1);
  const { html, input, release, grid } = picker(caught("flound"));
  assert.match(html, /<details class="replace-list" open>.*Harbour Tank.*Little Tank/s);
  assert.equal(grid.buttons.length, 5);
  input.value = "no match";
  input.oninput();
  assert.ok(release.hidden);
  assert.equal(release.onclick, null);
});

test("losses and unchanged income match the displayed totals even while fed", () => {
  for (const id of ["sprat", "mack", "mack"]) keep(caught(id), 0);
  feed(0);
  const fish = caught("sprat");
  const { grid, preview } = picker(fish);
  assert.match(grid.innerHTML, /Silver Sprat.*No change.*Dusk Mackerel.*↓ 0\.3 fewer/s);
  assert.match(preview.innerHTML, /5\.6 → 5\.6 coins\/h.*No income change/s);
  // 5.55 to 5.28 rounds to 5.6 to 5.3, even though the exact loss is only 0.27.
  grid.buttons[1].onclick();
  assert.match(preview.innerHTML, /5\.6 → 5\.3 coins\/h.*↓ 0\.3 fewer coins\/h/s);
  assert.match(preview.innerHTML, /before food and posters/);
  upgrade("hold");
  assert.match(picker(fish).html, /Choose a home.*Off display · No income change/s);
});

test("forecasts match what then happens, and announce a finished set", () => {
  museumOf([["perch"], [], waterOf(1).slice(1)]);
  scenery(2, 1);
  const last = caught("minnow");
  const change = forecast([[last, 2]]);
  assert.equal(change.set, 1);
  assert.deepEqual(bestHome(last), { i: 2, change });
  const before = rate();
  close(change.before, before);
  keep(last, 2);
  close(change.after, rate());
  close(rate() - before, change.gain);
  const [perch] = residents(0),
    [carp] = residents(2),
    trade = forecast([
      [perch, 2],
      [carp, 0],
    ]).gain,
    old = rate();
  swap(perch, carp);
  close(rate() - old, trade);
  close(forecast([[perch, null]]).gain < 0 ? 1 : 0, 1);
});

test("advice names a change that really helps, and the outlines show what is missing", () => {
  museumOf([[], [], waterOf(1).slice(0, 6)]);
  scenery(2, 4);
  assert.deepEqual([advice(2).kind, advice(2).w], ["scenery", 1]);
  const before = rate(),
    { gain } = advice(2);
  scenery(2, 1);
  close(rate() - before, gain);
  assert.deepEqual(advice(2), { kind: "set", w: 1, left: 2 });
  assert.equal(setOf(2).count, 6);
  assert.equal(setOf(2).members.filter((e) => !e.here).length, 2);
  upgrade("hold");
  keep(caught("gran"), HOLD);
  assert.equal(advice(2).kind, "move");
  assert.equal(setOf(2).members.find((e) => e.f.id === "gran").elsewhere.tank, HOLD);
  assert.equal(advice(0), null);
});

test("arranging never loses a fish, a coin of income or a favourite's place, and can be undone", () => {
  const random = seeded(3);
  museumOf([]);
  upgrade("hold");
  for (let round = 0; round < 8; round++) {
    S.aquarium.fish = [];
    for (let n = 0; n < 70; n++) {
      const homes = destinations().filter((i) => residents(i).length < capacity(i));
      const p = caught(FISH[Math.floor(random() * 64)].id, random(), random() < 0.1);
      if (keep(p, homes[Math.floor(random() * homes.length)])) p.fav = random() < 0.15;
    }
    const homes = new Map(S.aquarium.fish.map((p) => [p.uid, p.tank])),
      before = rate(),
      plan = arrange(40);
    assert.ok(plan.gain > 0);
    const old = settleInto(plan.homes);
    assert.deepEqual(old, homes);
    close(rate() - before, plan.gain);
    assert.equal(S.aquarium.fish.length, homes.size);
    for (const i of destinations()) assert.ok(residents(i).length <= capacity(i));
    for (const p of S.aquarium.fish) if (p.fav) assert.equal(p.tank, homes.get(p.uid));
    assert.ok(settleInto(old));
    close(rate(), before);
  }
  const some = new Map([...arrange(1).homes].slice(1));
  assert.equal(settleInto(some), null, "someone has no home");
});

test("arranging reports the change in the rate on screen, whichever tanks are fed", () => {
  const signs = new Set();
  for (const homes of [
    [["perch"], ["master"]],
    [["sprat"], ["perch", "master"]],
    [["goby"], ["flound"]],
  ])
    for (const fed of [[], [0], [1], [0, 1]]) {
      resetSave();
      S = state.S;
      museumOf(homes);
      const lasting = arrange().gain;
      for (const i of fed) assert.ok(feed(i));
      const before = rate(),
        plan = arrange();
      close(plan.gain, lasting);
      assert.ok(plan.gain > 0);
      assert.ok(settleInto(plan.homes));
      assert.equal(plan.liveGain, shownChange(before, rate()));
      if (!fed.length) assert.ok(plan.liveGain >= 0);
      signs.add(Math.sign(plan.liveGain));
    }
  assert.ok(signs.has(1) && signs.has(-1), "food can hide a lasting gain");
});

test("two requests stay open, need a new catch, pay once and bring presents", () => {
  assert.deepEqual(openAsks(), []);
  museumOf([[], [], waterOf(0)]);
  for (let i = 0; i < 3; i++) upgrade("space");
  const a = S.aquarium;
  assert.equal(a.rank, 2);
  const gifts = [],
    kinds = new Set();
  let places = 0;
  for (let n = 0; n < 200; n++) {
    const asks = openAsks();
    assert.equal(asks.length, 2);
    assert.notEqual(asks[0].who, asks[1].who);
    const ask = asks[n % 2];
    kinds.add(ask.t);
    for (const text of [askTitle(ask), askLine(ask), askGoal(ask), askFrom(ask)])
      assert.ok(text && !/undefined|NaN/.test(text), text);
    assert.ok(ask.pay >= 10);
    a.fish = a.fish.filter((p) => p.tank !== 7);
    // Nobody already here is enough
    assert.ok(!answered(ask), askGoal(ask));
    assert.ok(!claimAsk(n % 2));
    // Whatever is asked for can be brought from the water
    const fits = FISH.flatMap((f) =>
      [0, 0.97].map((q) => Object.assign(caught(f.id, q), { personality: ask.mood || "Shy" })),
    ).filter((p) => {
      const alone = { ...p, uid: 1e9, tank: 7 };
      a.fish.push(alone);
      const yes = answered({ ...ask, n: 1 });
      a.fish.pop();
      return yes;
    });
    const used = new Set();
    for (let k = 0; residents(7).length < ask.n; k++) {
      const p = { ...fits[k % fits.length] };
      if (!["mood", "school"].includes(ask.t) && used.has(p.id)) continue;
      used.add(p.id);
      assert.ok(keep(p, 7));
    }
    assert.ok(answered(ask), askGoal(ask));
    const coins = S.coins;
    assert.ok(claimAsk(n % 2));
    assert.equal(S.coins, coins + ask.pay);
    if (ask.gift === "place") places++;
    else if (ask.gift) gifts.push(ask.gift);
  }
  assert.equal(a.asked, 200);
  assert.deepEqual(
    [...gifts].sort((x, y) => x - y),
    [9, 10, 11, 12],
  );
  assert.deepEqual(
    [...a.gifts].sort((x, y) => x - y),
    [9, 10, 11, 12],
  );
  assert.ok(places >= 24);
  assert.ok(Object.values(a.tanks).every((t) => t.extra === 3));
  assert.equal(capacity(0), 3 + 6 + 3);
  assert.equal(kinds.size, 9);
});

test("passing on a request keeps its present on offer, and anybody may ask next", () => {
  sketch(16);
  S.open = 2;
  for (const id of ["perch", "goby", "sprat"]) keep(caught(id), 0);
  openAsks();
  S.aquarium.asks[0].gift = 9;
  const asked = new Set();
  for (let n = 0; n < 200; n++) {
    assert.ok(passAsk(0));
    assert.equal(S.aquarium.asks[0].gift, 9);
    asked.add(S.aquarium.asks[0].who);
    assert.notEqual(S.aquarium.asks[0].who, S.aquarium.asks[1].who);
    assert.ok(S.aquarium.asks[0].n <= capacity(0));
  }
  // everybody but the one at the other door, who has not moved
  asked.add(S.aquarium.asks[1].who);
  assert.deepEqual([...asked].sort(), ["a", "b", "k", "n", "p", "s"]);
  assert.equal(S.aquarium.asked, 0);
});

test("feeding everyone, three ornaments and older saves with one", () => {
  museumOf([["perch"], ["carp"]]);
  assert.equal(feedAll(), 2);
  assert.equal(feedAll(), 0);
  S.aquarium.done = [0, 1, 2, 3];
  assert.ok(!toggleOrnament(0, 5), "not earned");
  for (const n of [1, 2, 3, 4]) assert.ok(toggleOrnament(0, n));
  assert.deepEqual(S.aquarium.tanks[0].decor, [2, 3, 4]);
  toggleOrnament(0, 3);
  assert.deepEqual(S.aquarium.tanks[0].decor, [2, 4]);
  const old = structuredClone(S);
  old.aquarium.tanks[0].decor = 2;
  old.aquarium.tanks[1].decor = 0;
  for (const k of ["asks", "asked", "askTurn", "gifts", "front"]) delete old.aquarium[k];
  assert.ok(adopt(old));
  assert.deepEqual(S.aquarium.tanks[0].decor, [2]);
  assert.deepEqual(S.aquarium.tanks[1].decor, []);
  assert.equal(S.aquarium.asked, 0);
  settle();
  assert.ok(owned(0));
});

test("a sketch of a kind on display brings that kind a crowd, for four hours at a time up to twelve", () => {
  museumOf([["perch", "goby"]]);
  assert.equal(putUp("carp"), null, "not here");
  assert.equal(postersUp(), 0);
  const [perch, goby] = S.aquarium.fish,
    each = 2 * 1.5; // full appeal with variety, the same water and the scenery
  close(rate(), 0.2 * 2 * each * 2);
  assert.equal(putUp("perch"), perch);
  assert.equal(posterLeft("perch"), 4 * HOUR);
  close(rate(), (2 + 0.2) * each * 2);
  // The crowd leaves after four hours, wherever the museum was last looked at
  pass(1);
  pass(5);
  close(perch.visitors, each * (2 * 4 + 0.2 * 2));
  close(goby.visitors, each * 0.2 * 6);
  close(S.aquarium.till, (perch.visitors + goby.visitors) * 2);
  close(S.aquarium.visitors, perch.visitors + goby.visitors);
  assert.equal(postersUp(), 0);
  for (const h of [4, 8, 12, 12]) {
    putUp("perch");
    assert.equal(posterLeft("perch"), h * HOUR);
  }
});

test("food and posters overlap for as long as both last, and today starts at midnight", () => {
  keep(caught("perch"), 0);
  feed(0);
  putUp("perch");
  close(rate(), 2 * 2 * 1.15 * 1.1 * 2);
  pass(8);
  close(S.aquarium.visitors, 2.3 * (2 * 1.1 + 2 * 3 + 0.2 * 4));
  close(S.aquarium.today, 2.3 * (2 * 1.1 * 0.5 + 2 * 3 + 0.2 * 4));
});

test("a poster needs its kind on display before the catch, and keeps while fish are moved", () => {
  upgrade("hold");
  assert.equal(putUp("perch"), null);
  const p = caught("perch");
  keep(p, HOLD);
  assert.equal(putUp("perch"), null, "in holding");
  move(p, 0);
  assert.equal(posterLeft("perch"), 0, "nothing for only moving in");
  putUp("perch");
  move(p, HOLD);
  assert.equal(postersUp(), 0);
  assert.equal(rate(), 0);
  move(p, 0);
  assert.equal(postersUp(), 1);
  S.sp = {};
  assert.equal(putUp("perch"), null, "the museum is not open yet");
});

test("people ask for a favourite, then one with a name, then the most appealing", () => {
  museumOf([["perch", "perch"], ["perch"]]);
  const [a, b, c] = S.aquarium.fish;
  c.lit = true;
  assert.equal(putUp("perch"), c);
  b.name = "Biscuit <3";
  assert.equal(putUp("perch"), b);
  assert.match(posterNote(b), /asking for <b>Biscuit &lt;3<\/b>.*for 8 h\./);
  a.fav = true;
  assert.equal(putUp("perch"), a);
  assert.equal(posterNote(null), "");
});

test("comparisons and advice leave posters out", () => {
  museumOf([["perch"], [], waterOf(1).slice(0, 6)]);
  scenery(2, 4);
  const [p] = residents(0),
    plain = [forecast([[p, 1]]), advice(2)];
  putUp("perch");
  putUp("carp");
  assert.deepEqual([forecast([[p, 1]]), advice(2)], plain);
});

test("time away before there were posters is paid in full, once", () => {
  keep(caught("perch"), 0);
  const old = structuredClone(S);
  delete old.aquarium.posters;
  time += 3 * HOUR;
  assert.ok(adopt(old));
  settle();
  close(S.aquarium.till, 3 * 4.6);
  assert.ok(adopt(JSON.parse(JSON.stringify(S))));
  pass(1);
  close(S.aquarium.till, 3 * 4.6 + 0.92);
});

test("a corrected clock keeps the time a poster had left", () => {
  keep(caught("perch"), 0);
  time += 30 * 24 * HOUR;
  putUp("perch");
  pass(-30 * 24);
  assert.equal(posterLeft("perch"), 4 * HOUR);
});

test("small amounts keep a decimal", () => {
  assert.deepEqual([0.92, 99.94, 100.4, -0.04].map(shown), [0.9, 99.9, 100, -0]);
  assert.equal(shownChange(0.1, 0.4), 0.3);
});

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
  feed,
  settle,
  collect,
  capacity,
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
} = await import("../js/aquarium.js");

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
  assert.equal(S.coins, 9);
  assert.equal(capacity(0), 3);
  const fish = caught("perch", 0.97, true);
  fish.name = "Sunny <3";
  assert.ok(keep(fish, 0));
  assert.ok(adopt(JSON.parse(JSON.stringify(S))));
  assert.deepEqual(S.aquarium.fish, [fish]);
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
  close(rate(), 18);
  keep(caught("master"), 0, goby.uid);
  close(rate(), 72);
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
  close(rate(), 18);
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
  close(rate(), 4.6);
  assert.ok(feed(0));
  assert.ok(!feed(0));
  close(rate(), 5);
  pass(12);
  close(S.aquarium.till, 5 + 7 * 4.6);
  close(S.aquarium.today, 1.25 + 7 * 2.3);
  close(p.earned, S.aquarium.till);
  close(p.visitors, S.aquarium.visitors);
  const before = S.coins;
  assert.equal(collect(), 37);
  assert.equal(collect(), 0);
  assert.equal(S.coins, before + 37);
  assert.equal(S.earned, 37);
  close(S.aquarium.till, 0.2);
  assert.ok(upgrade("care"));
  assert.equal(offlineHours(), 12);
  pass(30);
  close(S.aquarium.till, 0.2 + 12 * 4.6);
  close(S.aquarium.today, 0);
});

test("income is settled at old rates before every edit, without clock rollback duplication", () => {
  keep(caught("perch"), 0);
  time += 2 * HOUR;
  upgrade("tickets");
  close(S.aquarium.till, 9.2);
  close(ticket(), 3);
  time += HOUR;
  upgrade("ads");
  close(S.aquarium.till, 16.1);
  close(rate(), 2 * 1.15 * 3 * 1.2);
  pass(-1);
  pass(1);
  close(S.aquarium.till, 16.1);
  time += HOUR;
  move(S.aquarium.fish[0], null);
  pass(10);
  close(S.aquarium.till, 16.1 + 2 * 1.15 * 3 * 1.2);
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
  close(S.aquarium.till, till + 2 * 1.25 * 2);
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
  close(stats(2).factor, 1.9);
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

test("expansion and upgrade gates follow both chapters, levels and balances", () => {
  assert.ok(!upgrade("shop"));
  assert.ok(!expand(1));
  sketch(40);
  assert.ok(!expand(5));
  S.sent = 3;
  assert.ok(expand(5));
  assert.ok(!expand(6));
  S.open = 8;
  for (const i of [1, 2, 3, 4, 6, 7]) assert.ok(expand(i));
  assert.ok(!expand(6));
  for (let i = 0; i < 3; i++) assert.ok(upgrade("space"));
  assert.ok(!upgrade("space"));
  assert.equal(capacity(7), 30);
  S.coins = 1;
  assert.ok(!upgrade("lights"));
  assert.equal(S.coins, 1);
});

test("all six requests are achievable and paid once, with permanent ranks and rewards", () => {
  sketch(64);
  S.sent = 3;
  S.open = 8;
  for (const i of [1, 2, 3, 4, 5, 6, 7]) expand(i);
  for (let j = 0; j < 3; j++) keep(caught("sprat", 0.98, true), 0);
  assert.ok(!ready(0));
  keep(caught("master"), 1);
  for (const id of ["jelly", "ghost", "teacup"]) keep(caught(id), 3);
  for (const f of FISH.slice(8, 16)) keep(caught(f.id), 2);
  for (const f of FISH.slice(24, 40)) keep(caught(f.id), 7);
  pass(8);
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

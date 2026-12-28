import { BY, CH2, FISH, TROPHY, WATERS } from "./data.js";
import { S } from "./state.js";
import { onRoute, reunited } from "./util.js";
import { schooling, answers, headway, couldBe, newAsk } from "./visitors.js";

export const HOUR = 3600000;
export const HOLD = -1;
export const exhibits = [
  ["Little Tank", 3, 0, 3],
  ["Harbour Tank", 5, 250, 5],
  ["Freshwater Gallery", 8, 800, 12],
  ["Coral Gallery", 10, 2500, 18],
  ["Deep Sea Gallery", 12, 6000, 26],
  ["Moonflower Garden", 12, 15000],
  ["Sunken Gallery", 16, 30000],
  ["Grand Oceanarium", 24, 60000],
].map(([name, size, cost, need], i) => ({
  name,
  size,
  cost,
  need,
  water: [0, 0, 1, 3, 4, 5, 6, 7][i],
}));
export const upgrades = {
  tickets: ["Ticket booth", "One more coin per admission", [300, 2200, 12000]],
  ads: ["Advertising", "20% more visitors", [200, 1600, 9000]],
  space: ["Larger tanks", "Two more places in every exhibit", [600, 3000, 16000]],
  lights: ["Better lighting", "15% more appeal", [250, 1800, 8000]],
  shop: ["Gift shop", "25% more income per visitor", [750, 3500, 18000], 2],
  care: ["Museum caretaker", "Four extra hours of offline income", [500, 2500, 12500]],
  hold: ["Holding tanks", "Four more places behind the scenes", [150, 900, 5000]],
  desk: [
    "Research desk",
    "Show size range, habitat advice, then arrange the museum for you",
    [100, 500, 2000],
  ],
};
export const ranks = [
  "Local curiosity",
  "Harbour favourite",
  "Coastal attraction",
  "Renowned aquarium",
  "Wonder of the night",
];
// What each star opens, for the message when it is earned.
const rewards = [
  "",
  "Visitor requests and the gift shop are open.",
  "Fireflies can light your tanks.",
  "You can add a premium frame to any exhibit.",
  "Your gilded hull is in Gear, and a crown of stars is ready for your tanks.",
];
export const personalities = ["Curious", "Dreamy", "Playful", "Shy"];
export const ornaments = [
  "Bare sand",
  "Shells",
  "Sea glass",
  "Pearls",
  "Golden arch",
  "Star coral",
  "Silver moon",
  "Crown of stars",
  "Fireflies",
  // Brought by visitors whose requests are met
  "Little lighthouse",
  "Rowing boat",
  "Paper lanterns",
  "Stone lantern",
  // For six hidden discoveries
  "Treasure chest",
];
const GIFTS = [9, 10, 11, 12];
export const MAX_ORNAMENTS = 3;
const MAX_EXTRA = 3;
const m = () => S.aquarium;
export const level = (k) => m().levels[k] || 0;
export const discovered = () => Object.keys(S.sp).length;
export const unlocked = () => discovered() >= 3;
export function requirement(i) {
  const { need } = exhibits[i];
  if (need) return discovered() >= need ? "" : `Sketch ${need} species (${discovered()} so far)`;
  if (i === CH2 && onRoute()) return "";
  return S.open > i ? "" : `Reach ${WATERS[i].name}`;
}
export const owned = (i) => (i === HOLD ? level("hold") > 0 : !!m().tanks[i] && unlocked());
export const capacity = (i) =>
  i === HOLD
    ? 4 * level("hold")
    : exhibits[i].size + 2 * level("space") + (m().tanks[i]?.extra || 0);
// How many screens wide an exhibit is. Even the smallest has room to swim out of sight.
export const screens = (i) => Math.min(4.5, 2.5 + (capacity(i) - 3) / 13.5);
export const residents = (i) => m().fish.filter((p) => p.tank === i);
export const room = (i) => owned(i) && residents(i).length < capacity(i);
export const destinations = () =>
  Object.keys(m().tanks)
    .map(Number)
    .sort((a, b) => a - b)
    .concat(level("hold") ? [HOLD] : []);
export const tankName = (i) => (i === HOLD ? "Holding tanks" : exhibits[i].name);
export const displayName = (p) => (p.lit ? "Moonlit " : "") + BY[p.id].name;
export const quality = (p) => ["Ordinary", "Fine", "Exceptional", "Trophy"][p.grade];
// Hidden kinds and strays draw a crowd somewhere between a rare fish and a legend.
export const appeal = (p) =>
  (BY[p.id].hid || BY[p.id].stray ? 16 : [2, 5, 12, 20][BY[p.id].r]) * (p.lit ? 2 : 1) * (p.grade === 3 ? 1.5 : 1);
export function specimen(f, cm, q, weather) {
  return {
    id: f.id,
    cm,
    lit: !!f.lit,
    ...(f.look && { look: f.look }), // see looks.js
    weather,
    grade: q >= TROPHY ? 3 : q >= 0.8 ? 2 : q >= 0.5 ? 1 : 0,
    personality: personalities[Math.floor(Math.random() * personalities.length)],
    name: "",
    caught: Date.now(),
    visitors: 0,
    earned: 0,
  };
}
const kinds = (fish) => new Set(fish.map((p) => p.id)).size;
const allShown = () => m().fish.filter((p) => p.tank !== HOLD);
export const requests = [
  [
    "A little crowd",
    "Show three Silver Sprats together.",
    80,
    (fs) => fs.filter((p) => p.id === "sprat").length >= 3,
  ],
  [
    "By moonlight",
    "Show two moonlit fish together.",
    200,
    (fs) => fs.filter((p) => p.lit).length >= 2,
  ],
  [
    "Beneath the pier",
    "Show the Harbour Master in a Lantern Cove habitat.",
    400,
    (fs, t) => t.habitat === 0 && fs.some((p) => p.id === "master"),
  ],
  [
    "Soft lights",
    "Show three different jellyfish together.",
    1500,
    (fs) => kinds(fs.filter((p) => BY[p.id].form === "jelly")) >= 3,
  ],
  [
    "Back to the reeds",
    "Show all eight species from Reed Marsh together.",
    2400,
    (fs) => kinds(fs.filter((p) => BY[p.id].w === 1)) === 8,
  ],
  [
    "Big night",
    "Show three trophy fish together.",
    1000,
    (fs) => fs.filter((p) => p.grade === 3).length >= 3,
  ],
  [
    "Hidden wonders",
    "Show two different hidden kinds together.",
    1500,
    (fs) => kinds(fs.filter((p) => BY[p.id].hid)) >= 2,
  ],
];
export const ready = (n) =>
  m().rank >= 2 &&
  !m().done.includes(n) &&
  Object.entries(m().tanks).some(([i, t]) => requests[n][3](residents(+i), t));
export const nextRank = [
  [0, 0, 0],
  [3, 0, 0],
  [8, 100, 1],
  [16, 500, 2],
  [24, 2000, 4],
];
export const requestsMet = () => m().done.length + m().asked;
function reputation() {
  const a = m();
  a.record = Math.max(a.record, kinds(allShown()));
  while (a.rank < 5) {
    const [count, visitors, jobs] = nextRank[a.rank];
    if (a.record < count || a.visitors < visitors || requestsMet() < jobs) break;
    a.rank++;
    if (a.rank === 5 && !S.own.includes("midnight")) S.own.push("midnight");
  }
}
// The message for stars earned since the last one, given once.
export function newStars() {
  const a = m(),
    from = a.told || 1;
  if (a.rank <= from) return "";
  a.told = a.rank;
  return `<b>${"★".repeat(a.rank)} ${ranks[a.rank - 1]}.</b> ${rewards.slice(from, a.rank).join(" ")}`;
}
export const offlineHours = () => 8 + level("care") * 4;
export const ticket = () => (2 + level("tickets")) * (1 + 0.25 * level("shop"));
const best = (a, b) => appeal(b) - appeal(a) || (a.uid ?? Infinity) - (b.uid ?? Infinity);
// What every fish on display is worth to visitors. Each bonus belongs to the fish that qualify for
// it, so a newcomer never costs the others theirs. Copies of a kind count across the whole museum:
// the most valuable earns in full, the second half, and so on. Together this means that one more
// fish on display can never lower the total.
export function values(all = m().fish, tanks = m().tanks) {
  const result = new Map(),
    copies = new Map();
  for (const i of Object.keys(tanks)) {
    const t = tanks[i],
      fish = all.filter((p) => p.tank === +i),
      ids = new Set(fish.map((p) => p.id)),
      waters = WATERS.map((_, w) => [...ids].filter((id) => BY[id].w === w).length),
      // a set is the eight everyday kinds of a water, whatever hidden one swims with them
      sets = WATERS.map((_, w) => [...ids].filter((id) => BY[id].w === w && !BY[id].hid).length),
      finest = new Map();
    for (const p of fish)
      if (!finest.has(p.id) || best(p, finest.get(p.id)) < 0) finest.set(p.id, p);
    for (const p of fish) {
      const w = BY[p.id].w,
        bonuses = [];
      if (ids.size > 1 && finest.get(p.id) === p) bonuses.push(["Variety", 15]);
      if (waters[w] > 1) bonuses.push(["Same water", 20]);
      if (w === t.habitat) bonuses.push(["Scenery", 15]);
      if (sets[w] === 8 && !BY[p.id].hid) bonuses.push(["Complete set", 40]);
      if (t.premium) bonuses.push(["Premium frame", 25]);
      if (level("lights")) bonuses.push(["Lighting", 15 * level("lights")]);
      const full = appeal(p) * (1 + bonuses.reduce((s, b) => s + b[1], 0) / 100);
      result.set(p, { bonuses, full });
      if (!copies.has(p.id)) copies.set(p.id, []);
      copies.get(p.id).push(p);
    }
  }
  for (const [id, list] of copies) {
    list.sort((a, b) => result.get(b).full - result.get(a).full || best(a, b));
    list.forEach((p, index) => {
      const v = result.get(p);
      v.copy = schooling(id) && index < 3 ? 1 : 1 + index;
      v.worth = v.full / v.copy;
    });
  }
  return result;
}
const FED = 0.1;
const perPoint = () => 1 + 0.2 * level("ads");
// The museum pins up each sketch it buys. While a kind has a poster up, people come to see the ones
// on display. Without one, only the regulars do. Both are shares of what a fish is worth.
const REGULARS = 0.2,
  CROWD = 2;
export const POSTER_HOURS = 4;
export const POSTER_LIMIT = 12;
export const posterLeft = (id, now = Date.now()) => Math.max(0, (m().posters[id] || 0) - now);
const draw = (id, now) => (posterLeft(id, now) ? CROWD : REGULARS);
export const postersUp = () =>
  new Set(allShown().map((p) => p.id).filter((id) => posterLeft(id))).size;
// Puts up a sketch just made, if its kind is on display. Returns the resident people will ask for:
// a favourite, then one with a name, then the one with the most appeal.
export function putUp(id) {
  settle();
  const kin = unlocked() ? allShown().filter((p) => p.id === id) : [];
  if (!kin.length) return null;
  const now = Date.now();
  m().posters[id] =
    now + Math.min(POSTER_LIMIT * HOUR, posterLeft(id, now) + POSTER_HOURS * HOUR);
  return kin.sort((a, b) => !!b.fav - !!a.fav || !!b.name - !!a.name || best(a, b))[0];
}
// An hourly amount as players see it. Small ones keep a decimal, so that one fish still counts.
export const shown = (n) => (Math.abs(n) < 100 ? Math.round(n * 10) / 10 : Math.round(n));
export const shownChange = (before, after) => shown(shown(after) - shown(before));
export function stats(i, now = Date.now(), worth = values()) {
  const fish = residents(i),
    counts = new Map();
  let points = 0,
    base = 0,
    drawn = 0;
  for (const p of fish) {
    const v = worth.get(p);
    points += v.worth;
    drawn += v.worth * draw(p.id, now);
    base += appeal(p) / v.copy;
    for (const [name, percent] of v.bonuses) {
      const entry = counts.get(name) || [name, percent, 0];
      entry[2]++;
      counts.set(name, entry);
    }
  }
  const fed = m().tanks[i].fed > now,
    visitors = drawn * perPoint() * (fed ? 1 + FED : 1);
  return {
    fish,
    base,
    points,
    fed,
    visitors,
    rate: visitors * ticket(),
    bonuses: [...counts.values()],
  };
}
export function rate(all = m().fish, tanks = m().tanks, now = Date.now()) {
  let points = 0;
  for (const [p, v] of values(all, tanks))
    points += v.worth * draw(p.id, now) * (tanks[p.tank].fed > now ? 1 + FED : 1);
  return points * perPoint() * ticket();
}

// What income would become after some moves, leaving out food and posters, which soon wear off.
// Each change is [fish, tank], or [fish, null] for a release. A new catch works the same way.
const kindsFrom = (fish, i, w) =>
  kinds(fish.filter((p) => p.tank === i && BY[p.id].w === w && !BY[p.id].hid));
export function forecast(changes) {
  const now = m().fish,
    moved = new Set(changes.map(([p]) => p)),
    next = now.filter((p) => !moved.has(p));
  for (const [p, tank] of changes) if (tank !== null) next.push({ ...p, tank });
  const [p, tank] = changes[0],
    w = BY[p.id].w,
    done = tank !== null && tank !== HOLD && kindsFrom(next, tank, w) === 8,
    before = rate(now, undefined, Infinity),
    after = rate(next, undefined, Infinity);
  return {
    before,
    after,
    gain: after - before,
    set: done && kindsFrom(now, tank, w) < 8 ? w : null,
  };
}
// Keep the picker and the catch shortcut in the same order. Holding is always last.
export function availableHomes(p) {
  return destinations()
    .filter(room)
    .map((i) => ({ i, change: forecast([[p, i]]) }))
    .sort((x, y) => (x.i === HOLD) - (y.i === HOLD) || y.change.gain - x.change.gain);
}
export function bestHome(p) {
  const [first, second] = availableHomes(p);
  if (!first || first.i === HOLD) return;
  // A difference smaller than the displayed precision looks like a tie.
  if (second && second.i !== HOLD && shown(first.change.gain) === shown(second.change.gain)) return;
  return first;
}

// The water an exhibit is closest to completing, and where its eight kinds are now.
export function setOf(i) {
  const fish = residents(i),
    { habitat } = m().tanks[i];
  let water = habitat;
  WATERS.forEach((_, w) => {
    if (kindsFrom(fish, i, w) > kindsFrom(fish, i, water)) water = w;
  });
  const members = FISH.filter((f) => f.w === water).map((f) => {
    const own = m().fish.filter((p) => p.id === f.id);
    return { f, here: own.some((p) => p.tank === i), elsewhere: own.find((p) => p.tank !== i) };
  });
  return { water, members, count: members.filter((e) => e.here).length };
}
// The one change that would help an exhibit most.
export function advice(i) {
  const a = m(),
    t = a.tanks[i],
    fish = residents(i),
    options = [];
  if (!fish.length) return null;
  const before = rate(undefined, undefined, Infinity);
  for (let w = 0; w < S.open; w++)
    if (w !== t.habitat)
      options.push({
        kind: "scenery",
        w,
        gain: rate(a.fish, { ...a.tanks, [i]: { ...t, habitat: w } }, Infinity) - before,
      });
  for (const p of residents(HOLD)) {
    if (p.fav) continue;
    if (room(i)) options.push({ kind: "move", p, gain: forecast([[p, i]]).gain });
    else
      for (const q of fish)
        if (!q.fav)
          options.push({
            kind: "swap",
            p,
            q,
            gain: forecast([
              [p, i],
              [q, HOLD],
            ]).gain,
          });
  }
  options.sort((x, y) => y.gain - x.gain);
  if (options[0]?.gain >= REGULARS) return options[0];
  const { water, count } = setOf(i);
  return count >= 4 && count < 8 && capacity(i) >= 8
    ? { kind: "set", w: water, left: 8 - count }
    : null;
}

// A better home for everyone. Favourites stay where they are and nobody is released.
export function arrange(limit = 80) {
  const a = m(),
    places = destinations(),
    score = (fish) => rate(fish, undefined, Infinity),
    copy = () => a.fish.map((p) => ({ ...p }));
  // Start by keeping each water together: the fullest sets go into the exhibits that suit them.
  const fresh = copy(),
    waiting = new Set(fresh.filter((p) => !p.fav));
  for (const p of waiting) p.tank = null;
  const space = (i) => capacity(i) - fresh.filter((p) => p.tank === i).length;
  const put = (p, i) => {
    p.tank = i;
    waiting.delete(p);
  };
  const sets = WATERS.map((_, w) => {
    const kind = new Map();
    for (const p of [...waiting].filter((p) => BY[p.id].w === w).sort(best))
      if (!kind.has(p.id)) kind.set(p.id, p);
    return { w, fish: [...kind.values()] };
  }).sort((x, y) => y.fish.length - x.fish.length || y.w - x.w);
  for (const { w, fish } of sets) {
    const home = places
      .filter((i) => i !== HOLD && space(i) > 0)
      .sort((x, y) => {
        const fits = (i) => space(i) >= fish.length;
        return (
          fits(y) - fits(x) ||
          (a.tanks[y].habitat === w) - (a.tanks[x].habitat === w) ||
          (fits(x) ? space(x) - space(y) : space(y) - space(x))
        );
      })[0];
    if (home !== undefined) for (const p of fish.slice(0, space(home))) put(p, home);
  }
  for (const p of [...waiting].sort(best)) {
    let home = HOLD,
      top = -1;
    for (const i of places) {
      if (i === HOLD || space(i) <= 0) continue;
      p.tank = i;
      const n = score(fresh.filter((q) => q.tank !== null));
      if (n > top) [top, home] = [n, i];
    }
    put(p, home);
  }
  // Then improve the better of the two layouts by trading places, for a moment at most.
  const current = copy(),
    before = score(current);
  const layout = score(fresh) > before ? fresh : current;
  let now = score(layout),
    better = true;
  const end = performance.now() + limit,
    free = layout.filter((p) => !p.fav);
  while (better && performance.now() < end) {
    better = false;
    for (let x = 0; x < free.length && performance.now() < end; x++)
      for (let y = x + 1; y < free.length; y++) {
        const p = free[x],
          q = free[y];
        if (p.tank === q.tank || (p.id === q.id && appeal(p) === appeal(q))) continue;
        [p.tank, q.tank] = [q.tank, p.tank];
        const n = score(layout);
        if (n > now + 1e-9) {
          now = n;
          better = true;
        } else [p.tank, q.tank] = [q.tank, p.tank];
      }
  }
  // Keep food and posters out of the search, but compare the two displayed rates
  // at the same instant so the receipt matches the change players see.
  const at = Date.now();
  return {
    gain: now - before,
    liveGain: shownChange(rate(a.fish, a.tanks, at), rate(layout, a.tanks, at)),
    homes: new Map(layout.map((p) => [p.uid, p.tank])),
  };
}
// Put everyone where a list of homes says, and return the old homes so it can be undone.
export function settleInto(homes) {
  settle();
  const { fish } = m(),
    old = new Map(fish.map((p) => [p.uid, p.tank])),
    count = new Map();
  if (homes.size !== fish.length || fish.some((p) => !homes.has(p.uid))) return null;
  for (const i of homes.values()) count.set(i, (count.get(i) || 0) + 1);
  for (const [i, n] of count) if (!owned(i) || n > capacity(i)) return null;
  for (const p of fish) p.tank = homes.get(p.uid);
  reputation();
  return old;
}

// Account for the old layout before moving a fish or changing a price.
// Fractions stay in the till. Each fish counts the visitors who came for it.
export function settle(now = Date.now()) {
  const a = m();
  // Older museums may already have displayed three kinds under the old visitor rule.
  if (a.rank === 1 && a.record >= nextRank[1][0]) reputation();
  // The device clock was ahead and has been corrected. Start again from now, or tickets would stop
  // until it caught up. Shorter steps back just wait, so no hour is ever paid twice.
  const ahead = a.last - now;
  if (ahead > offlineHours() * HOUR) {
    for (const t of Object.values(a.tanks)) t.fed -= ahead;
    for (const id in a.posters) a.posters[id] -= ahead;
    a.last = now;
  }
  if (now <= a.last) return;
  const from = a.last,
    // Time from before there were posters is paid as it was then: in full.
    regulars = a.unposted ? 1 : REGULARS;
  a.last = now;
  delete a.unposted;
  const midnight = new Date(now).setHours(0, 0, 0, 0);
  if (from < midnight) a.today = 0;
  if (!from || !a.fish.length) return;
  const end = Math.min(now, from + offlineHours() * HOUR),
    worth = values();
  for (const p of allShown()) {
    const { fed } = a.tanks[p.tank],
      poster = a.posters[p.id] || 0,
      // Hours from the start until something wears off, with the extra visits food brings
      hours = (start, until) =>
        (Math.max(0, Math.min(until, end) - start) +
          Math.max(0, Math.min(until, fed, end) - start) * FED) /
        HOUR,
      visitsSince = (start) =>
        worth.get(p).worth *
        perPoint() *
        (regulars * hours(start, end) + (CROWD - regulars) * hours(start, poster)),
      visits = visitsSince(from);
    a.today += visitsSince(Math.max(from, midnight));
    a.visitors += visits;
    a.till += visits * ticket();
    p.visitors += visits;
    p.earned += visits * ticket();
  }
  reputation();
}
function credit(n) {
  S.coins += n;
  S.earned += n;
}
export function collect() {
  settle();
  const n = Math.floor(m().till);
  m().till -= n;
  credit(n);
  return n;
}
export function keep(p, i, replace) {
  settle();
  const a = m();
  if (!owned(i) || p.uid !== undefined) return false;
  if (replace !== undefined) {
    const old = a.fish.find((f) => f.uid === replace && f.tank === i);
    if (!old) return false;
    a.fish.splice(a.fish.indexOf(old), 1);
  } else if (!room(i)) return false;
  a.fish.push(Object.assign(p, { uid: ++a.serial, tank: i }));
  reputation();
  return true;
}
export const storagePrice = () => upgrades.hold[2][level("hold")];
export function buyStorageAndKeep(p, quotedPrice) {
  if (p.uid !== undefined || room(HOLD) || quotedPrice !== storagePrice()) return false;
  if (!upgrade("hold")) return false;
  return keep(p, HOLD);
}
export function move(p, i) {
  settle();
  if (!m().fish.includes(p) || p.tank === i) return false;
  if (i === null) m().fish.splice(m().fish.indexOf(p), 1);
  else if (room(i)) p.tank = i;
  else return false;
  reputation();
  return true;
}
export function expand(i) {
  settle();
  const e = exhibits[i];
  if (!e || !unlocked() || m().tanks[i] || requirement(i) || S.coins < e.cost) return false;
  S.coins -= e.cost;
  m().tanks[i] = { habitat: Math.min(e.water, S.open - 1), fed: 0, decor: [] };
  return true;
}
export function upgrade(key) {
  settle();
  const entry = upgrades[key],
    n = level(key),
    cost = entry[2][n];
  if (!unlocked() || m().rank < (entry[3] || 1) || cost == null || S.coins < cost) return false;
  S.coins -= cost;
  m().levels[key] = n + 1;
  return true;
}
export function claim(n) {
  settle();
  if (!ready(n)) return false;
  m().done.push(n);
  credit(requests[n][2]);
  reputation();
  return true;
}
// Two requests from visitors are always open. Meeting one brings the next.
const unclaimed = () =>
  GIFTS.filter((n) => !m().gifts.includes(n) && !m().asks.some((q) => q.gift === n));
const roomToGrow = () => Object.values(m().tanks).some((t) => (t.extra || 0) < MAX_EXTRA);
// `k` is the one it takes the place of.
function nextAsk(gift, k) {
  const a = m();
  if (gift === undefined) {
    // Every third brings something for the tanks and every third an extra place.
    const turn = a.askTurn++ % 3;
    gift = turn === 1 ? unclaimed()[0] || 0 : turn === 2 && roomToGrow() ? "place" : 0;
  }
  const ask = newAsk({
    known: (id) => !!S.sp[id],
    open: S.open,
    bea: reunited(),
    room: Math.max(...Object.keys(a.tanks).map((i) => capacity(+i))),
    after: a.serial,
    avoid: a.asks.map((q) => q.t).concat(a.lastAsk || []),
    beside: a.asks.find((_, j) => j !== k)?.who,
  });
  a.lastAsk = ask.t;
  return { ...ask, gift };
}
export function openAsks() {
  const a = m();
  if (a.rank < 2) return [];
  while (a.asks.length < 2) a.asks.push(nextAsk());
  return a.asks;
}
const exhibitFor = (ask) => Object.keys(m().tanks).find((i) => answers(ask, residents(+i)));
export const answered = (ask) => exhibitFor(ask) !== undefined;
// The exhibit where one more fish would bring a request closer, if any
export function helps(ask, p) {
  const all = Object.keys(m().tanks).map(Number),
    now = Math.max(...all.map((i) => headway(ask, residents(i)))),
    after = all.map((i) => headway(ask, [...residents(i), { ...p, uid: Infinity }])),
    top = Math.max(...after);
  return !answered(ask) && top > now ? all[after.indexOf(top)] : undefined;
}
// The open request a new catch would help with, and where to keep it
export function askedFor(p) {
  for (const ask of openAsks()) {
    const tank = helps(ask, p);
    if (tank !== undefined) return { ask, tank };
  }
}
export const claimable = () =>
  openAsks().filter(answered).length + requests.filter((_, n) => ready(n)).length;
// The request to show on the water, and the kinds that would help with it. One that can be
// helped along in this water comes first.
export function wanted(w) {
  const all = openAsks()
    .filter((ask) => !answered(ask))
    .map((ask) => ({
      ask,
      kinds: FISH.filter((f) => f.r < 3 && S.sp[f.id] && helps(ask, couldBe(ask, f)) !== undefined),
    }));
  return all.find((e) => e.kinds.some((f) => f.w === w)) || all[0];
}
export function claimAsk(k) {
  settle();
  const a = m(),
    ask = a.asks[k],
    i = ask && exhibitFor(ask);
  if (i === undefined) return false;
  credit(ask.pay);
  if (ask.gift === "place") {
    const grow = [a.tanks[i], ...Object.values(a.tanks)].find((t) => (t.extra || 0) < MAX_EXTRA);
    if (grow) grow.extra = (grow.extra || 0) + 1;
  } else if (ask.gift && !a.gifts.includes(ask.gift)) a.gifts.push(ask.gift);
  a.asked++;
  a.asks[k] = nextAsk(undefined, k);
  reputation();
  return true;
}
// Ask somebody else instead. The present stays on offer, so passing never costs one.
export function passAsk(k) {
  const a = m();
  if (!a.asks[k]) return false;
  a.asks[k] = nextAsk(a.asks[k].gift, k);
  return true;
}
export const ornamentsOwned = () =>
  ornaments
    .map((_, n) => n)
    .filter(
      (n) =>
        (n >= 1 && n <= 6 && m().done.includes(n - 1)) ||
        (n === 7 && m().rank === 5) ||
        (n === 8 && m().rank >= 3) ||
        m().gifts.includes(n),
    );
// Up to three ornaments. A fourth takes the place of the one put in first.
export function toggleOrnament(i, n) {
  const t = m().tanks[i];
  if (!t || !ornamentsOwned().includes(n)) return false;
  if (t.decor.includes(n)) t.decor = t.decor.filter((x) => x !== n);
  else t.decor = [...t.decor, n].slice(-MAX_ORNAMENTS);
  return true;
}
export function scenery(i, w) {
  settle();
  const t = m().tanks[i];
  if (!t || w < 0 || w >= S.open) return false;
  t.habitat = w;
  return true;
}

// Two residents trade places, so full tanks can be rearranged without releasing anyone.
export function swap(p, q) {
  settle();
  const { fish } = m();
  if (!fish.includes(p) || !fish.includes(q) || p.tank === q.tank) return false;
  [p.tank, q.tank] = [q.tank, p.tank];
  reputation();
  return true;
}
export function feed(i, now = Date.now()) {
  settle(now);
  const t = m().tanks[i];
  if (!t || !residents(i).length || t.fed > now) return false;
  t.fed = now + HOUR;
  return true;
}
export const hungry = () =>
  Object.keys(m().tanks)
    .map(Number)
    .filter((i) => residents(i).length && m().tanks[i].fed <= Date.now());
export function feedAll() {
  const all = hungry();
  for (const i of all) feed(i);
  return all.length;
}

export const premiumCost = 5000;
export function promote(i) {
  settle();
  const tank = m().tanks[i];
  if (!tank || tank.premium || m().rank < 4 || S.coins < premiumCost) return false;
  S.coins -= premiumCost;
  tank.premium = true;
  return true;
}

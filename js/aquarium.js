import { BY, WATERS } from "./data.js";
import { S } from "./state.js";
import { chapter2 } from "./util.js";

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
    "Show size range, habitat advice, then duplicate appeal on catches",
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
];
const m = () => S.aquarium;
export const level = (k) => m().levels[k] || 0;
export const discovered = () => Object.keys(S.sp).length;
export const unlocked = () => discovered() >= 3;
export function requirement(i) {
  const { need } = exhibits[i];
  if (need) return discovered() >= need ? "" : `Sketch ${need} species (${discovered()} so far)`;
  if (i === 5) return chapter2() ? "" : "Open chapter two";
  return S.open > i ? "" : `Reach ${WATERS[i].name}`;
}
export const owned = (i) => (i === HOLD ? level("hold") > 0 : !!m().tanks[i] && unlocked());
export const capacity = (i) =>
  i === HOLD ? 4 * level("hold") : exhibits[i].size + 2 * level("space");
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
export const appeal = (p) =>
  [2, 5, 12, 20][BY[p.id].r] * (p.lit ? 2 : 1) * (p.grade === 3 ? 1.5 : 1);
export const schooling = (id) => ["sprat", "minnow", "window", "glass", "smelt"].includes(id);
export function specimen(f, cm, q, weather) {
  return {
    id: f.id,
    cm,
    lit: !!f.lit,
    weather,
    grade: q >= 0.95 ? 3 : q >= 0.8 ? 2 : q >= 0.5 ? 1 : 0,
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
function reputation() {
  const a = m();
  a.record = Math.max(a.record, kinds(allShown()));
  while (a.rank < 5) {
    const [count, visitors, jobs] = nextRank[a.rank];
    if (a.record < count || a.visitors < visitors || a.done.length < jobs) break;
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
export function share(p, fish) {
  const copies = fish
    .filter((f) => f.id === p.id)
    .sort((a, b) => appeal(b) - appeal(a) || a.uid - b.uid);
  const index = copies.indexOf(p);
  return appeal(p) / (schooling(p.id) && index < 3 ? 1 : 1 + index);
}
export function stats(i, now = Date.now()) {
  const fish = residents(i),
    t = m().tanks[i],
    bonuses = [];
  const count = kinds(fish),
    native = fish.length && fish.every((p) => BY[p.id].w === BY[fish[0].id].w);
  if (count > 1 && count === fish.length) bonuses.push(["All different", 15]);
  if (native && count > 1) bonuses.push(["Same water", 20]);
  if (native && BY[fish[0].id].w === t.habitat) bonuses.push(["Habitat", 15]);
  if (native && count === 8) bonuses.push(["Complete set", 40]);
  if (t.premium) bonuses.push(["Premium exhibit", 25]);
  if (level("lights")) bonuses.push(["Lighting", 15 * level("lights")]);
  const base = fish.reduce((s, p) => s + share(p, fish), 0);
  const factor = 1 + bonuses.reduce((s, b) => s + b[1], 0) / 100;
  const fed = t.fed > now;
  if (fed) bonuses.push(["Fed", 10]);
  const perPoint = base * (1 + 0.2 * level("ads"));
  const visitors = perPoint * (factor + (fed ? 0.1 : 0));
  return { fish, base, bonuses, visitors, rate: visitors * ticket(), perPoint, factor };
}
export const rate = () => Object.keys(m().tanks).reduce((sum, i) => sum + stats(+i).rate, 0);

// Account for the old layout before moving a fish or changing a price.
// Fractions stay in the till. Each fish gets its proportional share of visits.
export function settle(now = Date.now()) {
  const a = m();
  // Older museums may already have displayed three kinds under the old visitor rule.
  if (a.rank === 1 && a.record >= nextRank[1][0]) reputation();
  // The device clock was ahead and has been corrected. Start again from now, or tickets would stop
  // until it caught up. Shorter steps back just wait, so no hour is ever paid twice.
  const ahead = a.last - now;
  if (ahead > offlineHours() * HOUR) {
    for (const t of Object.values(a.tanks)) t.fed -= ahead;
    a.last = now;
  }
  if (now <= a.last) return;
  const from = a.last;
  a.last = now;
  const midnight = new Date(now).setHours(0, 0, 0, 0);
  if (from < midnight) a.today = 0;
  if (!from || !a.fish.length) return;
  const end = Math.min(now, from + offlineHours() * HOUR);
  for (const [i, t] of Object.entries(a.tanks)) {
    const { fish, base, perPoint, factor } = stats(+i, from);
    if (!base) continue;
    const visitsSince = (start) => {
      const fed = Math.max(0, Math.min(t.fed, end) - start);
      return (perPoint * (Math.max(0, end - start) * factor + fed * 0.1)) / HOUR;
    };
    const visits = visitsSince(from);
    a.today += visitsSince(Math.max(from, midnight));
    a.visitors += visits;
    a.till += visits * ticket();
    for (const p of fish) {
      const v = (visits * share(p, fish)) / base;
      p.visitors += v;
      p.earned += v * ticket();
    }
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
  m().tanks[i] = { habitat: Math.min(e.water, S.open - 1), fed: 0, decor: 0 };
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

export const premiumCost = 5000;
export function promote(i) {
  settle();
  const tank = m().tanks[i];
  if (!tank || tank.premium || m().rank < 4 || S.coins < premiumCost) return false;
  S.coins -= premiumCost;
  tank.premium = true;
  return true;
}

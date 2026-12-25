import { CH2, FISH, LEVELS, WATERS } from "./data.js";

/* ---------- State ---------- */
// S: the saved game. G: everything about the current moment on the water.
const KEY = "night-fishing-save";
const fresh = () => ({
  v: 1,
  epoch: 0,
  rev: 0,
  coins: 0,
  aquarium: {
    tanks: { 0: { habitat: 0, fed: 0, decor: [] } },
    fish: [],
    serial: 0,
    levels: {},
    done: [],
    rank: 1,
    told: 1, // the last star the player has been told about
    record: 0,
    last: 0,
    till: 0,
    visitors: 0,
    today: 0,
    front: 0, // the exhibit shown first
    hints: [], // museum introductions already seen
    asks: [], // the two open requests, how many have been met, and what visitors have brought
    asked: 0,
    askTurn: 0,
    gifts: [],
  },
  earned: 0,
  caught: 0,
  sp: {},
  up: { line: 0, reel: 0, lure: 0, lamp: 0, pot: 0 },
  loc: 0,
  open: 1,
  own: [],
  wear: {},
  letters: 0,
  moves: {},
  play: {},
  lr: [],
  mus: 0,
  sent: 0,
  sound: true,
  music: true,
  vol: 0.7,
  level: "normal",
  gentle: false,
  calm: false,
  last: Date.now(),
  full: false,
  // chapter two: things found, whether the crossing has been seen, whether its book is full
  art: {},
  sights: {},
  cross: 0,
  full2: false,
});
let S = fresh();
// other modules cannot reassign S, so clearing the save goes through here
function resetSave() {
  S = fresh();
}

function adopt(o) {
  if (!o || typeof o !== "object" || o.v !== 1) return false;
  const f = fresh();
  S = Object.assign(f, JSON.parse(JSON.stringify(o)));
  S.up = Object.assign(fresh().up, S.up);
  S.aquarium = Object.assign(fresh().aquarium, S.aquarium);
  if (!Object.hasOwn(LEVELS, S.level)) S.level = "normal";
  // Exhibits used to hold a single ornament.
  for (const t of Object.values(S.aquarium.tanks))
    if (!Array.isArray(t.decor)) t.decor = t.decor ? [t.decor] : [];
  // Keep every ticket and letter earned under the old five-sketch rule.
  // These players can still see the new scene the first time they use the technique.
  if (!o.sights) {
    for (let w = CH2; w < WATERS.length; w++) {
      if (S.open > w + 1 || S.cross || FISH.filter((f) => f.w === w && S.sp[f.id]).length >= 5)
        S.sights[w] = "legacy";
    }
  }
  delete S.reqs;
  delete S.reqDone;
  return true;
}
try {
  const r = localStorage.getItem(KEY);
  if (r) adopt(JSON.parse(r));
} catch (e) {}

const G = {
  mode: "title",
  t: 0,
  cam: 0,
  hook: 0,
  hx: 200,
  hv: 0,
  hold: false,
  holdT: 0,
  fish: [],
  cur: null,
  wait: 0,
  biteT: 0,
  nib: 0,
  nibT: 0,
  nibLeft: 0,
  ten: 0,
  zone: 0,
  zoneT: 0,
  reelT: 0,
  slip: 0,
  tugT: 2,
  tug: 0,
  tick: 0,
  hookedAt: 0,
  parts: [],
  wx: "clear",
  wxT: 80,
  wxA: 0,
  bottle: null,
  bottleT: 40,
  legendDone: false,
  moonT: 50,
  meteor: [],
  fade: 0,
  cool: 0,
  plan: null,
  dim: 0,
};

export { KEY, S, adopt, G, resetSave };

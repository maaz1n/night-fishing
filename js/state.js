import { CH2, FERRY_STOPS, FISH, LEVELS, WATERS } from "./data.js";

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
    posters: {}, // for each kind with a sketch pinned up, when it comes down
  },
  earned: 0,
  caught: 0,
  sp: {},
  up: { line: 0, reel: 0, lure: 0, lamp: 0, pot: 0 },
  loc: 0,
  open: 1,
  own: [],
  wear: {},
  moves: {},
  play: {},
  sound: true,
  vibrate: true,
  music: true,
  vol: 0.7,
  level: "normal",
  last: Date.now(),
  full: false,
  rowed: 0, // how much the player has rowed about, until the hint has done its job
  told: 0, // the last water the player has been told they can reach
  // Legacy passage, covering the bay or the entire ferry route.
  ticket: "",
  // the ferry route: things found, whether the crossing has been seen, whether its chart is full
  art: {},
  sights: {},
  cross: 0,
  full2: false,
  finished: [], // the waters whose pages are finished and rewarded
  lseen: [], // lures looked at in Gear, so the rest are marked new
  // for each hidden or rare kind not yet sketched, how many tries at it have brought something else
  hunt: {},
  signs: {}, // the legends and myths that have been seen, and not caught yet
  // the Night Journal: for each thing that has passed by, how many times (n), the water (loc) and the
  // time (at) it was first seen, whether joining in added a line (more), and whether it has been read
  journal: {},
  // the myths: where the Traveller is, from when and until when, which waters it has written from, where
  // the Nothing is, and which waters it has been caught dressed as. For `turn` and `one`, see myths.js
  road: { w: -1, from: 0, till: 0 },
  post: [],
  nook: { w: -1, from: 0, till: 0 },
  worn: [],
  one: { hooks: [], more: 0 },
  turn: { wait: 45, who: "", late: 0, bag: [] },
  peek: 0, // 1 once the feather has gone on, 2 once the glimpse it earns has been seen
});
let S = fresh();
// other modules cannot reassign S, so clearing the save goes through here
function resetSave() {
  S = fresh();
}

// The same milestones apply on arrival and when resuming an older game.
function grant(id) {
  if (!S.own.includes(id)) S.own.push(id);
}
function journeyGifts() {
  const before = S.own.length;
  if (S.caught) grant("feather");
  if (S.open > 2) grant("moonglass");
  if (S.open > 4) grant("flag");
  return S.own.slice(before);
}

function adopt(o) {
  if (!o || typeof o !== "object" || o.v !== 1) return false;
  const f = fresh();
  S = Object.assign(f, JSON.parse(JSON.stringify(o)));
  S.up = Object.assign(fresh().up, S.up);
  S.aquarium = Object.assign(fresh().aquarium, S.aquarium);
  S.one = Object.assign(fresh().one, S.one);
  S.turn = Object.assign(fresh().turn, S.turn);
  // Each myth used to have a count of its own.
  delete S.prowl;
  delete S.one.wait;
  if (!Object.hasOwn(LEVELS, S.level)) S.level = "normal";
  // Easy hook and Calm line used to be switches of their own. Easy now does both.
  if (S.gentle || S.calm) S.level = "easy";
  delete S.gentle;
  delete S.calm;
  // Exhibits used to hold a single ornament.
  for (const t of Object.values(S.aquarium.tanks))
    if (!Array.isArray(t.decor)) t.decor = t.decor ? [t.decor] : [];
  // Until posters came, every fish drew a full crowd. The time away before then is still paid so.
  if (o.aquarium && !o.aquarium.posters) S.aquarium.unposted = true;
  // Honour old ferry tickets, including a fare already earned but still in the post.
  if (!("ticket" in o) && o.sent > 2) S.ticket = "route";
  if (!S.ticket && (o.sent > 0 || (o.letters >= 15 && o.mus >= 2 && S.sp.twin))) {
    if (S.open > CH2) {
      S.ticket = "refund";
      S.coins += WATERS[CH2].cost;
    } else S.ticket = "bay";
  }
  for (const key of ["letters", "lr", "mus", "sent", "offered"]) delete S[key];
  // Keep progress earned under the old five-sketch rule.
  // These players can still see the new scene the first time they use the technique.
  if (!o.sights) {
    for (const w of FERRY_STOPS) {
      if (S.open > w + 1 || S.cross || FISH.filter((f) => f.w === w && S.sp[f.id]).length >= 5)
        S.sights[w] = "legacy";
    }
  }
  delete S.goal;
  delete S.reqs;
  delete S.reqDone;
  if (o.letters > 0) grant("feather");
  journeyGifts();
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
  // rowing: how far out the boat is (0 to 1), its speed, the way it is told to go
  at: 0.5,
  vx: 0,
  row: 0,
  oar: 0, // 0 with the rod in hand, 1 with the oars
  face: 1, // which way the rower sits, 1 for the bow
  stk: 0, // how far through a stroke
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
  pass: null, // what is passing by, and how long until the next
  passNext: null,
  passT: 100,
  wink: 0, // how far the lantern is covered, to signal with
  fade: 0,
  cool: 0,
  plan: null,
  dim: 0,
  // the rod and the angler: how far the rod bends and how fast that changes, how far they lean
  // (back is negative), how much they are at work on a fish, and the turn of the reel
  bend: 0,
  bendV: 0,
  lean: 0,
  work: 0,
  crank: 0,
  reeled: 0, // where the hook was a moment ago
  miss: 0, // how long the fish's move has just been misread
  seq: [], // the moves of the fish on the line, and which comes next
  q: 0,
  next: null, // a move that comes before the rest of them
  leapt: 0, // how many times it has leapt
  leap: null, // the leap it is in
  air: 0, // how far out of the water that has taken it, in metres
  landing: null, // the fish being swung in, until its card is up
  heft: 0, // how far the rod is lifted to swing it in
  // after a fish is lost, how far the end of the line still is from where it hangs, and its recoil
  flingX: 0,
  flingY: 0,
  recoil: 0,
  snapT: 0,
  told: false, // whether the fish has shown that a move is coming
  roadT: 30, // how long until the Traveller goes by, if it is in this water
  tail: null, // the Follower, while it is after the fish on the line
  ate: "", // what it had
  nookT: 8, // how much longer the line has to be down before the Nothing may be there
  seek: false, // whether render.js is to look for somewhere it could hide
  spot: null, // what it found
  visit: null, // the One That Got Away, from when the other fish clear off until it is hooked or gone
  part: null, // the part it plays on the line, until it can be landed
  hung: 0, // how long the hook has hung still
  suns: 0, // how many small suns are up beside it, for the Midnight Sunfin
  sunT: 0, // how long until there can be more
  sunset: null, // those going out
  mate: null, // the companion: its mood and how it sits
  patting: false, // a finger is down on it
};

export { KEY, S, fresh, adopt, journeyGifts, G, resetSave };

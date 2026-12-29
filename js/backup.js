import { BY, GEAR, MYTHS, WATERS } from "./data.js";
import { S, fresh } from "./state.js";
import { ESCAPES } from "./myths.js";
import { save } from "./save.js";
import { handOver, today } from "./share.js";

/* ---------- Copies of the save, as a file ---------- */
const GAME = "night-fishing";
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const kind = (v) =>
  Array.isArray(v) ? "list" : v === null ? "null" : typeof v === "boolean" ? "number" : typeof v;

// Whatever a copy does include has to be the same sort of thing as in a new game. Copies from older
// versions leave some of it out, and adopt() fills that in.
const alike = (o, like) =>
  isObj(o) && Object.keys(like).every((k) => !(k in o) || kind(o[k]) === kind(like[k]));
// Saved words go straight into the page, so only plain ones are let in. A fish's name can be
// anything, because it is escaped where it is shown.
const plain = (v, k) =>
  typeof v === "string"
    ? k === "name" || /^[\w .'-]*$/.test(v)
    : !v ||
      typeof v !== "object" ||
      Object.entries(v).every(([k, x]) => (Array.isArray(v) || plain(k)) && plain(x, k));

// A damaged save would be stored and stop the game from opening, so look it over first.
function sound(o) {
  const f = fresh();
  if (!alike(o, f) || o.v !== 1 || !plain(o)) return false;
  const { sp = {}, up = {}, open = 1, loc = 0, aquarium = {}, journal = {}, road = {}, post = [], nook = {}, worn = [], one = {}, turn = {} } = o,
    { tanks = {}, fish = [], levels = {}, posters = {} } = aquarium;
  return (
    alike(up, f.up) &&
    Object.keys(up).every(
      (k) => GEAR[k] && whole(up[k], 0, GEAR[k].cost.length + GEAR[k].more.length),
    ) &&
    whole(open, 1, WATERS.length) &&
    whole(loc, 0, open - 1) &&
    Object.entries(sp).every(([id, e]) => Object.hasOwn(BY, id) && isObj(e) && e.n > 0) &&
    Object.values(journal).every(
      (e) => isObj(e) && e.n > 0 && whole(e.loc, 0, WATERS.length - 1) && Number.isFinite(e.at),
    ) &&
    alike(road, f.road) &&
    alike(nook, f.nook) &&
    alike(one, f.one) &&
    (one.hooks || []).length <= ESCAPES &&
    (one.hooks || []).every((h) => isObj(h) && whole(h.w, 0, WATERS.length - 1) && Number.isFinite(h.at)) &&
    alike(turn, f.turn) &&
    [turn.who || MYTHS[0].id, ...(turn.bag || [])].every((id) => MYTHS.some((m) => m.id === id)) &&
    [...post, ...worn].every((w) => whole(w, 0, WATERS.length - 1)) &&
    alike(aquarium, f.aquarium) &&
    Object.entries(tanks).every(([i, t]) => whole(+i, 0, WATERS.length - 1) && isObj(t)) &&
    Object.values(levels).every((n) => whole(n, 0, 3)) &&
    Object.entries(posters).every(([id, t]) => Object.hasOwn(BY, id) && Number.isFinite(t)) &&
    fish.every(
      (p) =>
        isObj(p) &&
        Object.hasOwn(BY, p.id) &&
        [p.uid, p.cm].every(Number.isFinite) &&
        (p.tank === -1 || Object.hasOwn(tanks, p.tank)) &&
        typeof p.personality === "string" &&
        typeof (p.name ?? "") === "string",
    )
  );
}

const pack = () => JSON.stringify({ game: GAME, saved: Date.now(), save: S });
// The copy in a file, or null if it is not one
function unpack(text) {
  try {
    const o = JSON.parse(text);
    return o.game === GAME && Number.isFinite(o.saved) && sound(o.save) ? o : null;
  } catch (e) {
    return null;
  }
}

// Returns the copy's name if it went to the player's downloads.
async function saveCopy() {
  save();
  return handOver(new File([pack()], `${GAME}-${today()}.json`, { type: "application/json" }));
}

export { pack, unpack, saveCopy };

import { BY, GEAR, WATERS } from "./data.js";
import { S, fresh } from "./state.js";
import { save } from "./save.js";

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
  const { sp = {}, up = {}, open = 1, loc = 0, aquarium = {}, journal = {} } = o,
    { tanks = {}, fish = [], levels = {} } = aquarium;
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
    alike(aquarium, f.aquarium) &&
    Object.entries(tanks).every(([i, t]) => whole(+i, 0, WATERS.length - 1) && isObj(t)) &&
    Object.values(levels).every((n) => whole(n, 0, 3)) &&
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

// Hands the player a file. Returns its name if it went to their downloads.
async function saveCopy() {
  save();
  const d = new Date(),
    two = (n) => String(n).padStart(2, "0"),
    name = `${GAME}-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`,
    file = new File([pack()], name, { type: "application/json" });
  // An iPhone keeps a file more reliably through its share sheet, above all from the home screen.
  if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return "";
    } catch (e) {
      if (e.name === "AbortError") return "";
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return name;
}

export { pack, unpack, saveCopy };

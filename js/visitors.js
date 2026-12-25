import { BY, FISH, WATERS } from "./data.js";
import { pick } from "./util.js";

/* ---------- Museum visitors: what they ask for and what they say ---------- */
const kinds = (fish) => new Set(fish.map((p) => p.id)).size;
export const schooling = (id) => ["sprat", "minnow", "window", "glass", "smelt"].includes(id);
const plainFish = ["fish", "ray", "eel"];
const words = ["no", "one", "two", "three", "four", "five"];

// Every request can be met by a group of fish in one exhibit. `is` picks the fish that count,
// `can` the species that could, and `count` says whether repeats of a kind are welcome.
const asks = {
  one: {
    is: (a, p) => p.id === a.id && p.grade >= a.grade,
    title: (a) => BY[a.id].name,
    goal: (a) =>
      `Show a newly caught ${BY[a.id].name}${a.grade ? " of Fine quality or better" : ""}.`,
    lines: [
      "I spilled tea on my drawing of this one. Could I look at a real one?",
      "I've read about it for years and never seen it.",
      "My mother used to talk about this one.",
    ],
  },
  water: {
    is: (a, p) => BY[p.id].w === a.w,
    can: (a, f) => f.w === a.w,
    title: (a) => `A corner of ${WATERS[a.w].name}`,
    what: (a) => `kinds from ${WATERS[a.w].name}`,
    lines: ["I grew up near there. I'd like to hear it again, or at least look at it."],
  },
  glow: {
    is: (a, p) => !!BY[p.id].o.glow,
    can: (a, f) => !!f.o.glow,
    title: () => "Little lights",
    what: () => "kinds that glow",
    lines: ["The lamps are out on our street. This will do nicely."],
  },
  odd: {
    is: (a, p) => !plainFish.includes(BY[p.id].form),
    can: (a, f) => !plainFish.includes(f.form),
    title: () => "Not a fish",
    what: () => "kinds that are not fish",
    lines: ["My daughter says fish are all the same. Please help."],
  },
  eel: {
    is: (a, p) => BY[p.id].form === "eel",
    can: (a, f) => f.form === "eel",
    title: () => "Long company",
    what: () => "kinds of eel",
    lines: ["I knit scarves. I'm looking for ideas."],
  },
  small: {
    is: (a, p) => p.cm <= 15,
    can: (a, f) => f.c0 <= 12,
    title: () => "Pocket size",
    what: () => "kinds no longer than 15 cm",
    lines: ["The big ones get all the attention."],
  },
  large: {
    is: (a, p) => p.cm >= 100,
    can: (a, f) => f.c1 >= 120,
    title: () => "Something enormous",
    what: () => "kinds over a metre long",
    lines: ["I walked a long way. I'd like to feel small."],
  },
  mood: {
    is: (a, p) => p.personality === a.mood,
    title: (a) => `${a.mood} company`,
    what: (a) => `${a.mood.toLowerCase()} residents`,
    count: true,
    lines: ["I've had a loud week. I know the sort of company I need."],
  },
  school: {
    is: (a, p) => p.id === a.id,
    title: () => "Keeping together",
    what: (a) => BY[a.id].name + (/Sprat|Minnow/.test(BY[a.id].name) ? "s" : ""),
    count: true,
    lines: ["They look happier in a crowd. So am I, sometimes."],
  },
};
const people = {
  a: "Ansel",
  b: "Bea",
  p: "The harbour postman",
  s: "A schoolteacher",
  k: "Somebody very small",
  n: "The night nurse",
};
export const askTitle = (a) => asks[a.t].title(a);
export const askFrom = (a) => people[a.who];
export const askLine = (a) => asks[a.t].lines[a.line];
export const askGoal = (a) =>
  asks[a.t].goal?.(a) ||
  `Show ${words[a.n]} ${asks[a.t].count ? "" : "different "}${asks[a.t].what(a)} together, at least one of them newly caught.`;
// Something caught since the request was made has to be among them, so the same fish
// cannot be shuffled between tanks to be paid again.
export function answers(a, fish) {
  const def = asks[a.t],
    match = fish.filter((p) => def.is(a, p));
  return (def.count ? match.length : kinds(match)) >= a.n && match.some((p) => p.uid > a.after);
}
// How near a group of fish comes to it: the ones that count, and one more for a new catch
export function headway(a, fish) {
  const def = asks[a.t],
    match = fish.filter((p) => def.is(a, p));
  return Math.min(a.n, def.count ? match.length : kinds(match)) + match.some((p) => p.uid > a.after);
}
// The likeliest fish of a kind to suit a request
export const couldBe = (a, f) => ({
  id: f.id,
  cm: a.t === "small" ? f.c0 : f.c1,
  grade: 3,
  personality: a.mood,
});
// The request in a few words, and where to look, for the label on the water
export const askShort = (a) =>
  a.t === "one" ? BY[a.id].name : `${words[a.n]} ${asks[a.t].what(a)}`;
export function askWhere(a, near, w) {
  if (a.t === "mood") return "Any kind of fish";
  const here = near.filter((f) => f.w === w);
  if (a.id && here.length)
    return `Here, ${here[0].d0} to ${here[0].d1} m${a.grade ? ". Fine or better" : ""}`;
  return here.length ? "Some live here" : near.length ? `Try ${WATERS[near[0].w].name}` : "";
}
// Only ask for species already sketched, and for groups the largest exhibit can hold.
export function newAsk({ known, open, bea, room, after, avoid = [] }) {
  const mine = FISH.filter((f) => known(f.id)),
    options = [];
  // A request for an early water still pays something worth having later on.
  const reach = WATERS[open - 1].mult,
    value = (w) => Math.max(WATERS[w].mult, reach / 2);
  const add = (ask, worth) => options.push({ ...ask, worth });
  const ordinary = mine.filter((f) => f.r < 3);
  for (let j = 0; j < 3 && ordinary.length; j++) {
    const f = pick(ordinary);
    add(
      { t: "one", id: f.id, n: 1, grade: f.r < 2 && Math.random() < 0.5 ? 1 : 0 },
      [5, 7, 14][f.r] * value(f.w),
    );
  }
  const group = (ask, worth) => {
    if (ask.n <= room && mine.filter((f) => asks[ask.t].can(ask, f)).length >= ask.n)
      add(ask, worth);
  };
  for (let w = 0; w < open; w++) group({ t: "water", w, n: 4 }, 10 * value(w));
  group({ t: "glow", n: 3 }, 5 * reach);
  group({ t: "odd", n: 2 }, 5 * reach);
  group({ t: "eel", n: 2 }, 5 * reach);
  group({ t: "small", n: 3 }, 4 * reach);
  group({ t: "large", n: 2 }, 6 * reach);
  if (room >= 3)
    add({ t: "mood", mood: pick(["Curious", "Dreamy", "Playful", "Shy"]), n: 3 }, 4 * reach);
  const school = mine.filter((f) => schooling(f.id));
  if (room >= 5 && school.length) {
    const f = pick(school);
    add({ t: "school", id: f.id, n: 5 }, 8 * value(f.w));
  }
  const types = [...new Set(options.map((o) => o.t))],
    fresh = types.filter((t) => !avoid.includes(t)),
    type = pick(fresh.length ? fresh : types);
  const { worth, ...ask } = pick(options.filter((o) => o.t === type));
  return {
    ...ask,
    who: pick(["a", ...(bea ? ["b"] : []), "p", "s", "k", "n"]),
    line: Math.floor(Math.random() * asks[type].lines.length),
    pay: Math.round((8 * worth) / 10) * 10,
    after,
  };
}

// What somebody at the glass says about one of the residents. Names are already safe to print.
const the = (n) => (/^(The |Grandmother)/.test(n) ? n : "The " + n);
export function remark(p, name) {
  const f = BY[p.id],
    lines = {
      Curious: `${the(f.name)} is looking right at us.`,
      Dreamy: `${the(f.name)} has no idea we're here.`,
      Playful: `${the(f.name)} wants to race me.`,
      Shy: `Shh. ${the(f.name)} came out.`,
    },
    options = [lines[p.personality]];
  if (p.name)
    options.push(
      `That one's called ${name}.`,
      `Good evening, ${name}.`,
      `I came back to see ${name}.`,
    );
  if (p.lit) options.push("Is it glowing, or is that the moon?");
  if (p.grade === 3) options.push(`I didn't know they grew that big.`);
  if (f.r === 3) options.push(`${the(f.name)}. So it's true.`);
  if (f.hid)
    options.push(
      `I've never even heard of ${the(f.name).replace(/^The/, "the")}.`,
      "Where did they find that one?",
      "It isn't in any of my books.",
    );
  return pick(options);
}
// Where a speech bubble goes over somebody at x: inside the screen, with its tail over their head.
// When they leave the screen the bubble goes with them.
export function bubble(x, width, seen, edge = 12, corner = 20) {
  const inside = Math.max(edge, Math.min(seen - edge - width, x - width / 2)),
    left = Math.max(x - width + corner, Math.min(x - corner, inside));
  return { left, tail: x - left };
}

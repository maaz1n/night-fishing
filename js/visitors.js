import { BY, FISH, WATERS } from "./data.js";
import { pick } from "./util.js";

/* ---------- Museum visitors: what they ask for, and in whose words ---------- */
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
  },
  water: {
    is: (a, p) => BY[p.id].w === a.w,
    can: (a, f) => f.w === a.w,
    title: (a) => `A corner of ${WATERS[a.w].name}`,
    what: (a) => `kinds from ${WATERS[a.w].name}`,
  },
  glow: {
    is: (a, p) => !!BY[p.id].o.glow,
    can: (a, f) => !!f.o.glow,
    title: () => "Little lights",
    what: () => "kinds that glow",
  },
  odd: {
    is: (a, p) => !plainFish.includes(BY[p.id].form),
    can: (a, f) => !plainFish.includes(f.form),
    title: () => "Not a fish",
    what: () => "kinds that are not fish",
  },
  eel: {
    is: (a, p) => BY[p.id].form === "eel",
    can: (a, f) => f.form === "eel",
    title: () => "Long company",
    what: () => "kinds of eel",
  },
  small: {
    is: (a, p) => p.cm <= 15,
    can: (a, f) => f.c0 <= 12,
    title: () => "Pocket size",
    what: () => "kinds no longer than 15 cm",
  },
  large: {
    is: (a, p) => p.cm >= 100,
    can: (a, f) => f.c1 >= 120,
    title: () => "Something enormous",
    what: () => "kinds over a metre long",
  },
  mood: {
    is: (a, p) => p.personality === a.mood,
    title: (a) => `${a.mood} company`,
    what: (a) => `${a.mood.toLowerCase()} residents`,
    count: true,
  },
  school: {
    is: (a, p) => p.id === a.id,
    title: () => "Keeping together",
    what: (a) => BY[a.id].name + (/Sprat|Minnow/.test(BY[a.id].name) ? "s" : ""),
    count: true,
  },
};
// Everybody asks in their own words. {it} is what they want to see: a kind of fish, a water or a mood.
const people = {
  a: {
    name: "An artist",
    one: [
      "I have drawn {it} three times from memory. The tail is still crooked.",
      "I would like to check something about {it}. It may take me some time.",
    ],
    water: ["I know what {it} looks like from above. I would like to see the other half."],
    glow: ["I have been trying to draw light. It would help to look at some."],
    odd: ["I have drawn a great many fish. I should like to be surprised."],
    eel: ["I bought a very long sheet of paper. I would hate to waste it."],
    small: ["I have sharpened my pencil for this."],
    large: ["I have never got a large one to fit on the page."],
    mood: ["{It} company, please. I don't mind either way. But that, if you have it."],
    school: ["Drawing one is easy. I want to see what they do with the space in between."],
    thanks: [
      "Excellent. I have used up a whole pencil.",
      "I stayed until the lamp ran out. Thank you.",
      "It is better than my drawing. I am very pleased.",
    ],
  },
  b: {
    name: "The baker",
    one: [
      "I iced {it} on a cake and the postman said it looked like a boot. I want to see who's right.",
      "I told a customer all about {it}. Now I'd better find out if any of it was true.",
    ],
    water: ["I'd have a row round {it} myself, but my knees won't hear of it."],
    glow: ["I'm up before the sun every day. It'd be nice if somebody else was lit."],
    odd: ["I've done fish biscuits all week. Show me something that isn't one."],
    eel: ["I'm working on a new loaf. A long one. It needs a bit of wriggle."],
    small: ["I like a small thing done well. Ask anybody about my buns."],
    large: ["I've seen one look at me from under a boat. I'd like a wall in between this time."],
    mood: ["I've had flour in my ears since four. {It} company would do me good."],
    school: ["It's like the bakery on a Saturday, only they don't push."],
    thanks: [
      "Oh, that was worth shutting the shop for.",
      "I've left a bun on the desk for you. Don't let the postman have it.",
      "I laughed out loud. The fish didn't mind.",
    ],
  },
  p: {
    name: "The harbour postman",
    one: [
      "I delivered a postcard of {it} once. I shouldn't have looked, but I did.",
      "Somebody on my round swears they've seen {it}. I'd like to be able to join in.",
    ],
    water: ["I've got {it} on my round. I only ever see the letterboxes."],
    glow: ["I do the last round in the dark. I'd like to see somebody doing it properly."],
    odd: ["I get a lot of odd parcels. I'm never allowed to see what's inside."],
    eel: ["I'd like to see something that would fit through any letterbox."],
    small: ["Small things get lost in the post. I like to see them turn up."],
    large: ["I'd like to look at something and know I don't have to carry it."],
    mood: ["Three dogs chased me today. {It} company, please."],
    school: ["All going to the same address. Imagine that."],
    thanks: [
      "First class. I don't say that lightly.",
      "I'll be late with the evening post, and I'm not sorry.",
      "I'll tell every door on my round.",
    ],
  },
  s: {
    name: "A schoolteacher",
    one: [
      "I told the class about {it}. They asked how I knew. It was a fair question.",
      "Somebody drew {it} in the margin of a spelling test. I'd like to know how to mark it.",
    ],
    water: ["We've done {it} in geography. Nobody believed me."],
    glow: ["I've been asked how a fish can glow. I said I'd find out by Monday."],
    odd: ["I told them everything in the sea is a fish. I've had letters."],
    eel: ["I need a good letter S. Several, if you can."],
    small: ["It's the quiet ones at the back I worry about. I'd like to see them at the front."],
    large: ["We measured one out in the playground. We ran out of playground."],
    mood: ["There are thirty-one of them, and it rained all day. {It} company would be lovely."],
    school: ["I want to know how they stay in line. Mine can't."],
    thanks: [
      "Full marks. I've brought a star for you somewhere.",
      "I've written it all down. Monday is saved.",
      "I learned something. Please don't tell the class.",
    ],
  },
  k: {
    name: "Somebody very small",
    one: [
      "I've got {it} on my pyjamas. I want to see if they did it right.",
      "I drew {it} but it came out as a potato. Can I look at a real one?",
    ],
    water: ["Is {it} real? My brother says it isn't. I've bet him a biscuit."],
    glow: ["I'm not scared of the dark. I just want to see some that aren't either."],
    odd: ["I've seen a fish. What else have you got?"],
    eel: ["Which end is the front? I need to see more than one to be sure."],
    small: ["I want to see somebody smaller than me."],
    large: ["I want one bigger than my dad. I've told him about it."],
    mood: ["I want to make friends with some {it} ones. I've been practising."],
    school: ["We have to hold hands when we go out. Do they?"],
    thanks: [
      "That was the best one. Can I see it again?",
      "I waved, and I think one of them waved back.",
      "These are all my coins. One of them's a button.",
    ],
  },
  n: {
    name: "The night nurse",
    one: [
      "There's a sailor on my ward who talks about {it} in his sleep. I'd like to know how it ends.",
      "Everybody else has seen {it} by day. I'm never up.",
    ],
    water: ["Somebody on the ward grew up near {it}. I said I'd look in on it on their behalf."],
    glow: ["I carry a small lamp about all night. It'd be nice to meet some others."],
    odd: ["I've seen all sorts on a night shift. I doubt you'll shock me."],
    eel: ["I roll bandages for hours. I want to see something do it by itself."],
    small: ["The little ones are always the bravest. I'd like to look in on them."],
    large: ["I'd like to look at something that doesn't need tucking in."],
    mood: ["My shift starts at ten. A little {it} company first, if I may."],
    school: ["Nobody left on their own. That's how it should be."],
    thanks: [
      "I'll think of that at about four in the morning. Thank you.",
      "My feet have stopped hurting. I didn't expect that.",
      "I'll tell them all about it on the ward.",
    ],
  },
};
export const askTitle = (a) => asks[a.t].title(a);
export const askFrom = (a) => people[a.who].name;
// Requests from older saves were counted against a different list, so the number can be too high.
export function askLine(a) {
  const lines = people[a.who][a.t],
    it =
      a.t === "one"
        ? (/^[AEIOU]/.test(BY[a.id].name) ? "an " : "a ") + BY[a.id].name
        : a.t === "water"
          ? WATERS[a.w].name.replace(/^The/, "the")
          : a.mood || "";
  return lines[a.line % lines.length]
    .replace("{It}", it)
    .replace("{it}", a.t === "mood" ? it.toLowerCase() : it);
}
export const askThanks = (a) => pick(people[a.who].thanks);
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
// Only ask for species already sketched, and for groups the largest exhibit can hold. `beside` is
// whoever is at the door already.
export function newAsk({ known, open, room, after, avoid = [], beside }) {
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
    type = pick(fresh.length ? fresh : types),
    who = pick(["a", "b", "p", "s", "k", "n"].filter((w) => w !== beside));
  const { worth, ...ask } = pick(options.filter((o) => o.t === type));
  return {
    ...ask,
    who,
    line: Math.floor(Math.random() * people[who][type].length),
    pay: Math.round((8 * worth) / 10) * 10,
    after,
  };
}

// Where a speech bubble goes over somebody at x: inside the screen, with its tail over their head.
// When they leave the screen the bubble goes with them.
export function bubble(x, width, seen, edge = 12, corner = 20) {
  const inside = Math.max(edge, Math.min(seen - edge - width, x - width / 2)),
    left = Math.max(x - width + corner, Math.min(x - corner, inside));
  return { left, tail: x - left };
}

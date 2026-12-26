import test from "node:test";
import assert from "node:assert/strict";

globalThis.matchMedia = () => ({ matches: !!process.env.REDUCED_MOTION });
globalThis.localStorage ??= { getItem: () => null };
globalThis.document = { getElementById: () => null };

const { atTheGlass } = await import("../js/aquarium-art.js");
const { bubble, askLine, askThanks, askFrom } = await import("../js/visitors.js");
const { ABOUT, reading, smallTalk } = await import("../js/small-talk.js");
const { BY, FISH, WATERS } = await import("../js/data.js");

const resident = (id, more) => ({ id, personality: "Shy", grade: 0, ...more });
const clean = (text) => assert.ok(text && !/undefined|NaN|[{}]|\bthe The\b/.test(text), text);

test("a speech bubble points at whoever is talking and stays on the screen", () => {
  for (const seen of [320, 390, 844])
    for (const width of [110, 250])
      for (let x = 24; x <= seen - 24; x += 7) {
        const { left, tail } = bubble(x, width, seen);
        assert.equal(left + tail, x);
        assert.ok(tail >= 12 && tail <= width - 12, `${seen} ${width} ${x}`);
        assert.ok(left >= 4 && left + width <= seen - 4, `${seen} ${width} ${x}`);
      }
  // Somebody panned out of view takes the bubble along.
  assert.ok(bubble(-300, 200, 390).left + 200 < 0);
  assert.ok(bubble(700, 200, 390).left > 390);
});

test("visitors move with the tank when it is panned", () => {
  for (const t of [0, 40, 9000]) {
    const from = atTheGlass(5, 1170, 844, 390, 0, t),
      to = atTheGlass(5, 1170, 844, 390, 200, t);
    from.forEach((v, j) => {
      assert.ok(Math.abs(v.x - to[j].x - 200) < 1e-9);
      assert.equal(v.top, to[j].top);
      assert.ok(v.top < v.y && v.stay >= 0 && v.stay <= 1);
      if (v.stay === 1) assert.ok(v.top > 844 * 0.7 && v.top < 844);
    });
  }
});

test("there is something to say about every kind of fish, and it fits in a bubble", () => {
  assert.deepEqual(Object.keys(ABOUT).sort(), Object.keys(BY).sort());
  for (const id of Object.keys(BY))
    for (const personality of ["Curious", "Dreamy", "Playful", "Shy"]) {
      const p = resident(id, { personality, name: "W".repeat(24), fav: true, lit: true, grade: 3 }),
        said = [];
      for (let n = 0; n < 60; n++)
        for (const { text } of smallTalk(p, [false, true], said, { alone: true, school: 3, supper: true })) {
          clean(text);
          assert.ok(text.length <= 100, text);
          assert.ok(reading(text) >= 3 && reading(text) <= 7);
        }
    }
});

test("an exchange is between two people, and a child speaks first", () => {
  let answered = 0;
  for (let n = 0; n < 500; n++) {
    const lines = smallTalk(resident("perch"), [false, true, false], []);
    if (lines.length < 2) continue;
    answered++;
    assert.notEqual(lines[0].by, lines[1].by);
    assert.ok(lines[1].by !== 1);
  }
  assert.ok(answered > 100);
  // Nobody talks to themselves.
  for (let n = 0; n < 200; n++)
    for (const p of [resident("perch"), undefined])
      assert.equal(smallTalk(p, [false], []).length, 1);
});

test("children and grown-ups keep to their own remarks", () => {
  const heard = (child) => {
    const all = new Set(),
      said = [];
    for (let n = 0; n < 300; n++) all.add(smallTalk(resident("perch"), [child], said)[0].text);
    return all;
  };
  assert.ok(heard(true).has("I'm allowed to stay up."));
  assert.ok(!heard(true).has("My feet hurt. I'm not leaving."));
  assert.ok(!heard(false).has("I'm allowed to stay up."));
  assert.ok(heard(false).has("My feet hurt. I'm not leaving."));
});

test("nothing is said twice until everything else has been", () => {
  for (const p of [resident("perch", { name: "Bill" }), undefined]) {
    const said = [],
      lines = [];
    let first;
    while (lines.length < 200) {
      const text = smallTalk(p, [false, true], said).map((l) => l.text).join();
      if (lines.includes(text)) {
        first ??= lines.length;
        // Then the one from longest ago comes round.
        assert.equal(text, lines.at(-first));
      }
      lines.push(text);
    }
    assert.ok(first >= 5);
  }
});

test("a name is said as it was given", () => {
  const p = resident("perch", { name: "$& <b>{the}</b>" }),
    heard = new Set();
  for (let n = 0; n < 300; n++) smallTalk(p, [false], []).forEach((l) => heard.add(l.text));
  assert.ok(heard.has("Good evening, $& <b>{the}</b>."));
});

test("everybody has their own words for every request, older saves included", () => {
  const seen = new Map();
  for (const who of ["a", "b", "p", "s", "k", "n"]) {
    clean(askFrom({ who }));
    clean(askThanks({ who }));
    for (const t of ["one", "water", "glow", "odd", "eel", "small", "large", "mood", "school"])
      for (const line of [0, 1, 2]) {
        const text = askLine({ who, t, line, id: "perch", w: 4, mood: "Shy" });
        clean(text);
        assert.equal(seen.get(text) ?? who, who, text);
        seen.set(text, who);
      }
    for (const f of FISH.filter((f) => f.r < 3)) clean(askLine({ who, t: "one", line: 0, id: f.id }));
    WATERS.forEach((_, w) => clean(askLine({ who, t: "water", line: 0, w })));
  }
  assert.match(askLine({ who: "k", t: "one", line: 1, id: "tang" }), /^I drew an Inkcap Tang /);
  assert.match(askLine({ who: "k", t: "water", line: 0, w: 4 }), /^Is the Long Deep real/);
  assert.match(askLine({ who: "k", t: "mood", line: 0, mood: "Shy" }), /some shy ones/);
  assert.match(askLine({ who: "p", t: "mood", line: 0, mood: "Shy" }), /\. Shy company/);
});

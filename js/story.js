import { rowboat } from "./sketches.js";

// Each page sets off from the water before. It starts with a wide view there, then two details. The
// fourth frame is the new water itself, so nothing on the page gives away what is in it.
const GOLD = "#ffcf61", LIGHT = "#fff4bd", INK = "#394977", MINT = "#95efd0", RED = "#ff5f6d";
// Coordinates are relative to the centre of the space below the caption.
function wash(d, [l, t, r, b], colors, surface) {
  const { c, r: random } = d, [sky, rim, sea, deep] = colors;
  function fill(top, bottom, a, z) {
    const g = c.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, a);
    g.addColorStop(1, z);
    c.fillStyle = g;
    c.fillRect(l, top, r - l, bottom - top + 1);
  }
  if (surface) {
    fill(t, 4, sky, rim);
    for (let i = 0; i < 34; i++) d.dot(l + random() * (r - l), t * random(), 0.8, LIGHT);
  }
  fill(surface ? 4 : t, b, sea, deep);
  for (let i = 0; i < 14; i++)
    d.pool(l + random() * (r - l), t + random() * (b - t), 54, 12, i % 2 ? "#ffffff" : INK, 0.19);
  if (surface) {
    d.wave(4, l, r, 1.4, 1);
    for (let y = 14; y < b; y += 10)
      for (let x = l + random() * 46; x < r; x += 42 + random() * 60)
        d.wave(y, x, x + 12 + random() * 18, 0.85, 1.2);
  } else {
    for (let i = 0; i < 22; i++) {
      const x = l + random() * (r - l), y = t + random() * (b - t);
      d.dot(x, y, random() * 1.4, "#d9f3ee");
    }
    for (let i = 0; i < 5; i++) d.ring(48 - 6 * (i % 2), 46 - i * 22, 1 + i * 0.65, 2 + i * 0.55, "#dbf4fc", 0.8);
  }
}

function glow(d, x, y, size = 3) {
  d.pool(x, y, size * 6, size * 6, GOLD, 1);
  d.dot(x, y, size, LIGHT);
}

// A bright square on its flank, like a window in the dark.
function sprat(d, x, y, size, angle = 0) {
  const { c, shape, ink } = d;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(size, Math.abs(size));
  d.pool(0, 0, 59, 43, GOLD, 0.8);
  shape("#ed995b", [[-15, 0], [-34, -14], [-29, 0], [-34, 12]], 1.5, 1);
  shape("#ed995b", [[-11, -6], [-7, -17], [6, -7]], 1.3, 1);
  shape(GOLD, [[-20, 0], [3, -22, 24, 0], [5, 20, -20, 0]], 1.8, 1);
  ink([[10, -7], [4, 0, 11, 7]], 1.2);
  d.dot(15, -2, 2.2);
  d.dot(15.6, -2.7, 0.8, "#fff");
  shape(LIGHT, [[-8, -5], [3, -5], [3, 5], [-8, 5]], 1, 1);
  c.restore();
}

function reeds(d, x, y) {
  for (let i = 0; i < 5; i++) {
    const u = x + i * 7, top = y - 34 - (i * 19) % 44;
    d.ink([[u, y], [u + 5, top + 26, u, top]], 2.4, "#415f65");
    d.shape("#8a6959", [[u - 2, top], [u, top - 9, u + 3, top], [u, top + 21, u - 2, top]], 1.3, 1);
    d.shape("#83ab77", [[u, y], [u - 4, y - 24, u - 15, y - 37], [u - 2, y - 7]], 1.1);
    if (y < 40) glow(d, u + 8, top - 6, 1.8);
    else d.ink([[u, y], [u - 5, y + 66]], 2.4, "#415f65");
  }
}

function pencil(d, x, y, tilt, size = 1) {
  d.c.save();
  d.c.translate(x, y);
  d.c.rotate(tilt);
  d.c.scale(size, size);
  d.shape("#eb7857", [[-37, -4], [29, -4], [29, 4], [-37, 4]], 1.5, 1);
  d.shape("#ffe3b3", [[29, -4], [41, 0], [29, 4]], 1.5, 1);
  d.ink([[37, 0], [41, 0]], 2.6);
  d.ink([[-28, -4], [-28, 4]], 2.5);
  d.c.restore();
}
function lamp(d, x, y, lit) {
  d.ink([[x, y - 24], [x, y - 105]], 2);
  if (lit) d.pool(x, y, 65, 61, GOLD, 1);
  d.shape(lit ? LIGHT : "#94a2b2", [[x - 13, y - 14], [x + 13, y - 14], [x + 16, y + 18], [x - 16, y + 18]], 2, 1);
  d.shape("#b2795b", [[x - 19, y - 14], [x, y - 29], [x + 19, y - 14]], 2, 1);
  d.ink([[x - 17, y + 18], [x + 17, y + 18]], 4);
  if (lit) d.shape(GOLD, [[x, y + 14], [x - 11, y + 9, x + 2, y - 8], [x + 1, y + 1, x + 6, y + 5], [x + 8, y + 11, x, y + 14]], 1.2);
}
function bloom(d, x, y) {
  d.ink([[x, y], [x + 18, y + 44, x - 4, y + 112]], 3, "#406b76");
  d.pool(x, y, 55, 44, "#ffcddd", 1);
  for (const i of [-2, 2, -1, 1, 0]) {
    const u = x + i * 15, v = y - 29 + Math.abs(i) * 10;
    d.shape(i % 2 ? "#ffaccd" : "#ffe1ea", [[x, y], [x - 12, y - 5, u, v], [x + 12, y - 8, x, y]], 1.2, 1);
  }
  glow(d, x, y - 4);
}
function house(d, x, y) {
  d.shape("#8189ac", [[x - 25, y], [x + 25, y], [x + 25, y + 122], [x - 25, y + 122]], 1.7, 1);
  d.shape("#626698", [[x - 31, y], [x - 6, y - 22], [x + 31, y]], 1.7, 1);
  for (const a of [y + 12, y + 44, y + 76]) {
    d.pool(x, a + 8, 35, 32, GOLD, 0.7);
    d.shape(LIGHT, [[x - 10, a], [x + 10, a], [x + 10, a + 18], [x - 10, a + 18]], 1.6, 1);
    d.ink([[x, a], [x, a + 18]], 1.3);
    d.ink([[x - 10, a + 8], [x + 10, a + 8]], 1.3);
  }
}
function ribbon(d, y) {
  for (let i = -32; i < 33; i++) {
    const x = i * 5, a = y + 14 * Math.sin(i / 6);
    d.pool(x, a, 12, 36, MINT, 0.33);
    d.ink([[x - 6, a - 27], [x, a + 5 + (i % 4)]], 1.5, MINT);
  }
}
// Lantern Cove, far enough off to be asleep
function shore(d) {
  d.shape("#8d86bb", [[-190, 4], [-190, -8], [-120, -24, -62, -5], [10, -14, 60, -5], [120, -24, 190, -8], [190, 4]], 1.1, 0.85);
  d.shape("#c9c4da", [[-108, 4], [-105, -27], [-98, -27], [-95, 4]], 1.2, 1);
  d.shape(GOLD, [[-105, -27], [-98, -27], [-101, -35]], 1.1, 1);
  for (const x of [84, 102, 120]) {
    d.shape("#9b92bd", [[x, 4], [x, -8], [x + 13, -8], [x + 13, 4]], 1.1, 1);
    d.shape("#6f6a9e", [[x - 3, -8], [x + 6, -16], [x + 16, -8]], 1.1, 1);
  }
}
function peaks(d) {
  for (const x of [-101, -53, 97]) {
    d.shape("#8c99c2", [[x - 49, 4], [x, -42], [x + 48, 4]], 1.3, 1);
    d.shape("#e3eff8", [[x - 17, -26], [x, -42], [x + 17, -26], [x, -32]], 1.1, 1);
  }
}
function palm(d, x, lean) {
  d.shape("#8d6a94", [[x - 30, 5], [x, -9, x + 30, 5]], 1.3, 1);
  const u = x + lean * 12, y = -40;
  d.ink([[x, -2], [x - lean * 4, -22, u, y]], 4, "#7a5a78");
  for (const [a, b] of [[-26, 5], [-20, -12], [20, -12], [26, 5]])
    d.shape("#5f9c94", [[u, y], [u + a * 0.5, y - 13 + b * 0.3, u + a, y + b], [u + a * 0.4, y - 3 + b * 0.4, u, y]], 1.1, 1);
}
function stripy(d, x, y, size) {
  d.c.save();
  d.c.translate(x, y);
  d.c.scale(size, Math.abs(size));
  d.shape("#f4f0ff", [[-15, 0], [-31, -13], [-27, 0], [-31, 13]], 1.4, 1);
  d.shape("#f4f0ff", [[-19, 0], [0, -34, 23, 0], [0, 34, -19, 0]], 1.6, 1);
  for (const [u, h] of [[-9, 10], [-1, 15], [7, 12]]) d.ink([[u, -h], [u + 3, 0, u, h]], 4, "#6b5fae");
  d.dot(15, -3, 2);
  d.c.restore();
}
function fleet(d, x, y, dir = 1) {
  for (let i = 0; i < 8; i++)
    sprat(d, x + (i % 4) * 26 + (i < 4 ? 0 : 9), y + (i < 4 ? 0 : 21) + Math.sin(i) * 4, dir * 0.38);
}

function page(title, { colors, moon = true }, wide, left, right, say, see) {
  const panel = ([say, see, paint, surface = false], index) => ({
    say, see,
    at: index ? [136, 118] : [264, 124],
    pic(d, bounds) {
      wash(d, bounds, colors, !index || surface);
      if (!index && moon) d.moon(68, -33, 12);
      paint(d);
    },
  });
  return { title, panels: [...[wide, left, right].map(panel), { say, see }] };
}

// One for each water after the first, in order
export const journeys = [
  page("The stray light",
    { colors: ["#8791cd", "#e8c0bd", "#93add2", "#6f8fc0"], moon: false },
    ["In Lantern Cove, a firefly circled your boat.", "A speck of light loops over the water beside you. The harbour is asleep.", (d) => {
      shore(d);
      rowboat(d, -24, -3, 1.05, 17, 0.3);
      for (let i = 0; i < 17; i++)
        d.dot(47 + Math.cos(i * 0.36) * 17 - i * 0.7, -17 + Math.sin(i * 0.36) * 9, 0.9, LIGHT);
      glow(d, 65, -16, 2.6);
    }],
    ["It fell in.", "The speck of light sinks below the ripples.", (d) => {
      d.ring(10, -34, 24, 5);
      d.ring(10, -34, 12, 2);
      for (let i = 0; i < 6; i++) d.dot(10 + Math.sin(i) * 4, -24 + i * 7, 1.6, LIGHT);
      glow(d, 8, 23, 6);
    }],
    ["It had a tail.", "A golden fish with a bright square on its side looks up at you.", (d) => sprat(d, 7, 4, 1.65, -0.35)],
    "You followed it into Reed Marsh.", "Reeds close in on either side of the boat."),
  page("Hold still",
    { colors: ["#737eab", "#f6cc9c", "#83b6ad", "#476c80"] },
    ["In Reed Marsh, you tried to draw the little fish.", "You lean over the side with your sketchbook. The golden fish darts about beside the boat.", (d) => {
      for (const x of [-119, 88]) reeds(d, x, 26);
      rowboat(d, -8, 3, 1.1, 21, 0.46);
      d.shape(LIGHT, [[15, -11], [32, -15], [38, -8], [20, -4]], 1, 1);
      pencil(d, 29, -16, 0.94, 0.16);
      sprat(d, 56, 38, -0.62, 0.42);
    }],
    ["It wouldn’t sit still.", "The fish whizzes round in a loop.", (d) => {
      for (let i = 0; i < 26; i++) {
        const a = 0.5 + i * 0.2;
        d.dot(4 + Math.cos(a) * 40, 4 + Math.sin(a) * 34, 1.3, LIGHT);
      }
      sprat(d, 12, -29, 1.15, 0.12);
      for (const y of [-42, -32, -22]) d.ink([[-34, y - 2], [-50, y + 3]], 1.5);
    }],
    ["One fish. Three tails.", "Your sketch shows a tail everywhere the fish has just been.", (d) => {
      d.shape("#fff5d8", [[-54, -45], [49, -50], [57, 52], [-49, 56]], 2, 1);
      for (const a of [2.3, Math.PI, 3.98]) {
        const tip = (turn, far) => [-8 + Math.cos(a + turn) * far, -5 + Math.sin(a + turn) * far];
        d.shape("#ed995b", [[-8, -5], tip(-0.33, 31), tip(0, 23), tip(0.33, 31)], 1.4, 0.8);
      }
      d.shape(GOLD, [[-12, -5], [12, -27, 36, -5], [12, 17, -12, -5]], 1.7, 1);
      d.dot(26, -8, 2.2);
      d.shape(LIGHT, [[1, -10], [12, -10], [12, 1], [1, 1]], 1, 1);
      pencil(d, 22, 36, -0.4, 0.85);
    }, true],
    "So you tried somewhere calmer: Glass Lake.", "Snowy peaks rise ahead."),
  page("Overboard",
    { colors: ["#737eba", "#c7dcf7", "#aacde8", "#557ba3"] },
    ["On Glass Lake, you tried again.", "Your red pencil tumbles over the bow.", (d) => {
      peaks(d);
      rowboat(d, -34, 1, 1.08, 25, 0.55);
      pencil(d, 45, 6, 0.62, 0.42);
      for (const [x, y] of [[27, -13], [35, -19], [45, -20]]) d.ink([[x, y], [x + 3, y + 8]], 1.4);
      for (const x of [44, 57, 67]) d.ink([[x, 17], [x + (x - 55) * 0.4, 10]], 1.3);
    }],
    ["Down went your pencil.", "The pencil sinks past the lake weed.", (d) => {
      for (let i = 0; i < 4; i++) d.dot(-8 + Math.sin(i * 2) * 5, -31 - i * 9, 1.6, LIGHT);
      pencil(d, 5, 4, 1.15);
      for (const [x, h] of [[-53, 40], [-41, 24], [44, 34], [55, 20]])
        d.ink([[x, 140], [x - 9, 100, x, 80], [x + 9, 64, x - 2, h]], 4, "#5f97a0");
    }],
    ["Up it came.", "The little fish pushes the pencil up with its nose.", (d) => {
      pencil(d, 8, -24, 0.16);
      sprat(d, 0, 10, 1.3, -1.27);
    }],
    "You owed it a favour, so you followed it to Ember Reef.", "The air turns warm. Palm trees lean over the water."),
  page("Not that one",
    { colors: ["#916baf", "#ffb897", "#80cccf", "#3969a6"] },
    ["At Ember Reef, your little fish looked for its family.", "It swims ahead of the boat, past the palm trees.", (d) => {
      palm(d, -104, 1);
      palm(d, 104, -1);
      rowboat(d, -30, -1, 1, 20, 0.36);
      sprat(d, 52, 32, 0.68, 0.1);
    }],
    ["Too stripy.", "It peers at a group of striped fish. They peer back.", (d) => {
      stripy(d, 34, -20, -0.9);
      stripy(d, 44, 11, -1);
      stripy(d, 28, 43, -0.85);
      sprat(d, -34, 8, 0.85);
    }],
    ["Far too big.", "An enormous eye looks down at the little fish.", (d) => {
      d.shape("#8a6fae", [[150, -78], [20, -72, -14, 2], [-4, 34, 26, 44], [70, 70, 150, 74]], 2.2, 1);
      d.ink([[-12, 8], [12, 18, 24, 10]], 1.8);
      d.ring(34, -21, 14, 14, "#fff5d8", 1.8, 1);
      d.dot(28, -17, 6.5);
      d.dot(26, -20, 2, "#fff");
      sprat(d, -41, 30, 0.62, -0.3);
    }],
    "So you looked further out, in the Long Deep.", "The shore slips out of sight."),
  page("An answer",
    { colors: ["#3e528c", "#9caadd", "#587ab3", "#27385e"] },
    ["On the Long Deep, there was no sign of its family.", "Open sea stretches in every direction. The little fish stays close to your boat.", (d) => {
      rowboat(d, -8, -1, 0.8, 18, 0.2);
      sprat(d, 34, 31, 0.5);
    }],
    ["You lowered the lamp.", "Your lantern casts a pool of gold.", (d) => {
      lamp(d, -12, -6, true);
      sprat(d, 23, 35, -0.65, 0.47);
    }],
    ["Far off, a reply.", "Several tiny lights blink out of the darkness.", (d) => {
      sprat(d, -27, 23, 1, -0.45);
      for (let i = 0; i < 5; i++) glow(d, i * 13 - 7, -16 - i * 4, 2.6);
    }],
    "You followed the lights to Moonflower Bay.", "The night turns pink."),
  page("Nearly",
    { colors: ["#8d75b4", "#ffc7d2", "#b2a5d9", "#4f629e"] },
    ["Then, one night in Moonflower Bay, the lights moved on.", "A line of lights slips away between the flowers.", (d) => {
      for (const x of [-104, 12]) bloom(d, x, 33);
      rowboat(d, -46, -3, 0.98, 21, 0.36);
      for (let i = 0; i < 6; i++) glow(d, 58 + i * 12, 34 - i * 4, 2.8 - i * 0.2);
    }],
    ["They had tails, too.", "Golden fish with bright squares on their sides swim out of view.", (d) => {
      sprat(d, 66, -25, 1.15, -0.12);
      sprat(d, 26, 5, 1.15, -0.12);
      sprat(d, 64, 37, 1.15, -0.12);
    }],
    ["Yours couldn’t keep up.", "The little fish paddles hard, a long way behind the others.", (d) => {
      sprat(d, -20, 25, 0.95, -0.25);
      for (const y of [18, 28, 38]) d.ink([[-60, y + 5], [-73, y + 8]], 1.4);
      for (let i = 0; i < 4; i++) glow(d, 38 + i * 9, -16 - i * 5, 1.6);
    }],
    "So you rowed on together, to the Sunken City.", "Rooftops rise out of the water ahead."),
  page("Hide and seek",
    { colors: ["#646ca0", "#d2b8c9", "#7b9ab5", "#334877"] },
    ["In the Sunken City, your little fish vanished.", "You look over the side. There are only lit windows below.", (d) => {
      for (const x of [-106, -33, 36, 101]) house(d, x, 39 - x * 0.12);
      rowboat(d, -46, -6, 1, 25, 0.55);
    }],
    ["Every window looked just like it.", "Square lights shine from the houses. A tail pokes out from behind one of them.", (d) => {
      sprat(d, -27, 20, 1.1);
      house(d, -23, -20);
      house(d, 38, 4);
    }],
    ["So you rang the old ferry bell.", "The bell swings under the water. The little fish hurries towards it.", (d) => {
      d.ink([[0, -120], [6, -31]], 3);
      d.c.save();
      d.c.translate(6, -31);
      d.c.rotate(0.2);
      d.ring(-3, 41, 5, 6, GOLD, 1.5, 1);
      d.shape(GOLD, [[-22, 38], [-13, 33, -14, 19], [0, -5, 14, 19], [13, 33, 22, 38]], 2, 1);
      d.c.restore();
      for (const side of [-1, 1])
        for (const a of [34, 43]) d.ink([[side * a, -18], [side * (a + 8), -4, side * a, 10]], 1.5, LIGHT);
      sprat(d, -26, 41, 0.8, -0.35);
    }],
    "Back it came. The lights had gone north, to Aurora Sound.", "Ice drifts past the boat. The little fish keeps close."),
];

// After the crossing, where the little fish finds the others. The light is for the next water.
export const homecoming = page("Beyond the ice",
  { colors: ["#3e548a", "#91dbd0", "#6eacc6", "#384f91"], moon: false },
  ["At last, your little fish had found its family.", "Under a green ribbon of light, it looks back at you with its family around it.", (d) => {
    ribbon(d, -25);
    rowboat(d, -62, -2, 1, 21, 0.46);
    fleet(d, 27, 17);
    sprat(d, -8, 36, -0.72);
  }],
  ["You drew it one last time.", "A neat sketch shows the little fish swimming with its family. This time it has just one tail.", (d) => {
    d.shape("#fff5d8", [[-56, -45], [50, -51], [57, 50], [-49, 56]], 2, 1);
    for (const [x, y] of [[-27, -25], [6, -30], [34, -19]]) sprat(d, x, y, 0.38, -0.05);
    sprat(d, 0, 10, 1.15, -0.08);
    pencil(d, 29, 43, -0.5, 0.8);
  }, true],
  ["Then a light winked beyond the ice.", "A small red light shines through a gap between the ice floes.", (d) => {
    for (const side of [-1, 1]) {
      d.c.save();
      d.c.scale(side, 1);
      const y = side < 0 ? 12 : 23;
      d.shape("#8199c4", [[17, y], [39, -15], [52, -9], [76, -34], [96, y]], 1.5, 1);
      d.shape("#e7f6ff", [[17, y], [39, -15], [52, -9], [36, -5]], 1, 1);
      d.wave(y, 12, 85, 1.1);
      d.c.restore();
    }
    d.pool(0, -9, 24, 24, RED, 1);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4, far = i % 2 ? 10 : 15;
      d.ink([[Math.cos(a) * 6, -9 + Math.sin(a) * 6], [Math.cos(a) * far, -9 + Math.sin(a) * far]], 1.3, RED);
    }
    d.dot(0, -9, 3.4, "#fff0ea");
    for (let i = 0; i < 5; i++) d.pool(i % 2 ? 2 : -2, 9 + i * 6, 9 - i, 2.4, RED, 0.8 - i * 0.1);
  }, true],
  "You turned to a fresh page.", "You keep your pencil handy and watch the horizon.");

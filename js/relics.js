import { TAU } from "./util.js";

/* ---------- Things from the ferry ---------- */
// Four in each water of the ferry route. They lie in the weed on the sea bed and come up on the line like a fish that only drags.
// id, water, depth from, to, name, note
const T = (id, w, d0, d1, name, note) => ({ id, w, d0, d1, name, note });
const RELICS = [
  T("r_punch", 5, 5, 16, "Ticket punch", "It bites a hole in the shape of a small fish."),
  T(
    "r_float",
    5,
    4,
    20,
    "Glass float",
    "Green, and thick as a bottle. A net maker's breath is still inside it.",
  ),
  T(
    "r_cup",
    5,
    12,
    30,
    "Picnic cup",
    "Blue enamel, one chip. Somebody was careful with it for years, and then it was windy.",
  ),
  T(
    "r_whistle",
    5,
    18,
    38,
    "Conductor's whistle",
    "Eight little nicks in the brass, all the same distance apart. A ninth on the other side.",
  ),
  T(
    "r_tile",
    6,
    6,
    24,
    "Half a swallow",
    "A painted tile. The other half of the bird is still on a wall down there.",
  ),
  T(
    "r_key",
    6,
    12,
    40,
    "Key to number nine",
    "Harbour Steps, it says. Number nine has fish in it now.",
  ),
  T(
    "r_clock",
    6,
    20,
    50,
    "Landing clock",
    "Stopped at ten past eleven. Two pencil marks on the dial, two minutes apart. Time enough to let somebody aboard.",
  ),
  T(
    "r_scope",
    6,
    26,
    54,
    "Pocket telescope",
    "Whoever dropped this was leaning out a long way to look at something.",
  ),
  T(
    "r_port",
    7,
    10,
    45,
    "Brass window",
    "The ferry had eight on each side. The glass goes dark when you hold it up to the lamp. A shutter, fitted on the inside.",
  ),
  T(
    "r_compass",
    7,
    18,
    52,
    "Captain's compass",
    "It does not point north. You turn it round twice to be sure. The needle follows the ribbon.",
  ),
  T(
    "r_log",
    7,
    24,
    54,
    "The ferry's log",
    "Most of it is washed clean. Two entries remain. 'Lamps out.' Eleven minutes later, 'Under way again. Worth the wait.'",
  ),
  T(
    "r_bell",
    7,
    30,
    54,
    "The ship's bell",
    "A little thing beside the great bell at Harbour Steps. Inside the rim someone has scratched, 'One ring when the last light passes.'",
  ),
];
const RBY = {};
RELICS.forEach((r) => (RBY[r.id] = r));
RBY.r_coins = T("r_coins", 5, 3, 110, "A purse of old coins", "The ferry only took exact change.");
// the shape the line understands
const FORM = {},
  asCatch = (id) =>
    FORM[id] ||
    (FORM[id] = {
      ...RBY[id],
      relic: true,
      form: "relic",
      r: 1,
      px: 46,
      o: { c: "#d9b765", b: "#f6e3a8", f: "#8a5f4a", a: "#fff6d6" },
    });

const BRASS = "#d9b765",
  DARK = "#8a6336",
  PALE = "#f6e3a8",
  INK = "#3a3a4a";
// How each is drawn, facing forward, centred on 0,0 and about one unit tall. b has the brushes and
// col, the one colour to use when only the outline is wanted.
const LOOKS = {
  // a pair of pliers with a ticket in its jaws
  r_punch(c, { F, K, P, O, down, col }) {
    // the lower handle, and the jaw that goes under the ticket
    K("#76809e", 0.08);
    c.beginPath();
    c.moveTo(-0.44, 0.1);
    c.quadraticCurveTo(-0.24, 0.06, -0.06, -0.18);
    c.stroke();
    F("#76809e");
    P([-0.1, -0.24], [0.4, -0.2], [0.4, -0.12], [0, -0.1]);
    c.fill();
    c.save();
    c.translate(0.2, -0.18);
    c.rotate(-0.08);
    F("#f0dfb4");
    P([-0.2, 0], [0.2, 0], [0.2, 0.55], [0.13, 0.62], [-0.13, 0.62], [-0.2, 0.55]);
    c.fill();
    if (!col) {
      K("#c9925c", 0.018);
      c.strokeRect(-0.155, 0.13, 0.31, 0.4);
      K("#c9925c", 0.024);
      P([-0.08, 0.46], [0.08, 0.46]);
      c.stroke();
      // the hole it has bitten
      F("#33456f");
      c.beginPath();
      c.ellipse(0.025, 0.29, 0.085, 0.052, 0, 0, TAU);
      c.fill();
      P([-0.035, 0.29], [-0.115, 0.235], [-0.115, 0.345]);
      c.fill();
    }
    c.restore();
    // the upper half, on top
    K("#b3bdd4", 0.08);
    c.beginPath();
    c.moveTo(-0.45, -0.37);
    c.quadraticCurveTo(-0.26, -0.36, -0.08, -0.24);
    c.stroke();
    F("#b3bdd4");
    if (!col) down(-0.4, -0.16, "#d3daea", "#9aa5c0");
    c.beginPath();
    c.moveTo(-0.17, -0.27);
    c.quadraticCurveTo(-0.08, -0.4, 0.06, -0.38);
    c.lineTo(0.4, -0.31);
    c.lineTo(0.4, -0.21);
    c.lineTo(0.02, -0.21);
    c.quadraticCurveTo(-0.06, -0.12, -0.13, -0.15);
    c.fill();
    K("#d9694f", 0.115);
    P([-0.43, -0.37], [-0.3, -0.355]);
    c.stroke();
    P([-0.42, 0.09], [-0.31, 0.055]);
    c.stroke();
    // the spring that opens it again
    K("#c7cfe2", 0.024);
    P(
      [-0.25, -0.29],
      [-0.2, -0.23],
      [-0.29, -0.19],
      [-0.21, -0.14],
      [-0.29, -0.09],
      [-0.23, -0.05],
    );
    c.stroke();
    F(BRASS);
    O(-0.06, -0.25, 0.05);
    c.fill();
  },
  // green glass in a knotted net
  r_float(c, { F, K, O, glass, col }) {
    F("#5fae92");
    O(0, 0.05, 0.38);
    c.fill();
    if (!col) {
      glass(-0.13, -0.1, 0.05, 0.05, 0.42, "#b6ecd2", "#4f9f86", "#2f7568");
      O(0, 0.05, 0.38);
      c.fill();
      c.save();
      c.clip();
      K("#d8bd8c", 0.028);
      for (const x of [-0.42, -0.21, 0, 0.21, 0.42])
        for (const m of [-1, 1]) {
          c.beginPath();
          c.moveTo(x * 0.5 - m * 0.18, -0.36);
          c.quadraticCurveTo(x * 1.35, 0.05, x * 0.5 + m * 0.18, 0.46);
          c.stroke();
        }
      c.restore();
      c.strokeStyle = "rgba(235,255,244,.75)";
      c.lineWidth = 0.035;
      c.beginPath();
      c.arc(0, 0.05, 0.3, 3.5, 4.2);
      c.stroke();
    }
    K("#b9986a", 0.04);
    O(0, 0.05, 0.38);
    c.stroke();
    F("#b9986a");
    c.beginPath();
    c.moveTo(-0.11, -0.31);
    c.quadraticCurveTo(-0.03, -0.36, -0.03, -0.42);
    c.lineTo(0.03, -0.42);
    c.quadraticCurveTo(0.03, -0.36, 0.11, -0.31);
    c.fill();
    c.beginPath();
    c.ellipse(0.03, -0.45, 0.06, 0.035, -0.4, 0, TAU);
    c.stroke();
  },
  // blue enamel with a white inside, and one chip
  r_cup(c, { F, K, side, col }) {
    K("#3f6cab", 0.075);
    c.beginPath();
    c.moveTo(0.25, -0.13);
    c.bezierCurveTo(0.5, -0.17, 0.5, 0.21, 0.23, 0.17);
    c.stroke();
    F("#4a78b8");
    c.beginPath();
    c.moveTo(-0.34, -0.25);
    c.lineTo(-0.28, 0.28);
    c.quadraticCurveTo(-0.27, 0.36, -0.02, 0.36);
    c.quadraticCurveTo(0.23, 0.36, 0.24, 0.28);
    c.lineTo(0.3, -0.25);
    if (!col) side(-0.34, 0.3, "#6d9bd6", "#4a78b8", "#34588f");
    c.fill();
    F("#2c4a80");
    c.beginPath();
    c.ellipse(-0.02, -0.26, 0.335, 0.095, 0, 0, TAU);
    c.fill();
    if (col) return;
    F("#f2f7fb");
    c.beginPath();
    c.ellipse(-0.02, -0.26, 0.295, 0.07, 0, 0, TAU);
    c.fill();
    F("#c5d6e6");
    c.beginPath();
    c.ellipse(-0.02, -0.225, 0.22, 0.035, 0, 0, Math.PI);
    c.fill();
    // the chip shows the iron underneath
    F("#f2f7fb");
    c.beginPath();
    c.ellipse(-0.17, 0.13, 0.085, 0.07, 0.5, 0, TAU);
    c.fill();
    F("#2a3450");
    c.beginPath();
    c.ellipse(-0.17, 0.13, 0.05, 0.038, 0.5, 0, TAU);
    c.fill();
    F("#dbe9f7");
    for (const [x, y] of [
      [0.08, -0.06],
      [0.17, 0.12],
      [0.02, 0.24],
      [-0.06, 0.02],
      [0.13, 0.28],
      [-0.22, -0.09],
    ]) {
      c.beginPath();
      c.arc(x, y, 0.014, 0, TAU);
      c.fill();
    }
  },
  // a round chamber with a pea in it, and a mouthpiece
  r_whistle(c, { F, K, O, P, glass, col }) {
    K("#a8433f", 0.045);
    c.beginPath();
    c.moveTo(-0.36, -0.12);
    c.bezierCurveTo(-0.58, -0.42, -0.1, -0.56, 0.02, -0.36);
    c.bezierCurveTo(0.08, -0.24, 0.3, -0.3, 0.4, -0.44);
    c.stroke();
    K("#b08a45", 0.035);
    O(-0.36, -0.08, 0.065);
    c.stroke();
    F(BRASS);
    if (!col) glass(-0.2, -0.02, 0.02, 0.14, 0.62, "#fbeebb", "#d9b765", "#a27a3c");
    c.beginPath();
    c.moveTo(0.47, -0.15);
    c.lineTo(0.47, 0.03);
    c.lineTo(0.16, 0.05);
    c.arc(-0.1, 0.13, 0.27, -0.1, Math.PI * 1.55);
    c.lineTo(-0.1, -0.15);
    c.fill();
    if (col) return;
    // the slot the sound comes out of, with the pea just showing
    F("#5a3f22");
    P([0.0, -0.16], [0.17, -0.16], [0.1, -0.03], [0.0, -0.03]);
    c.fill();
    F("#c9764c");
    c.beginPath();
    c.arc(0.02, -0.035, 0.05, Math.PI, 0);
    c.fill();
    K("#8a6336", 0.02);
    P([0.36, -0.145], [0.36, 0.03]);
    c.stroke();
    O(-0.1, 0.13, 0.19);
    c.stroke();
    // eight nicks in a row
    K("#6e4c24", 0.022);
    for (let i = 0; i < 8; i++) {
      const u = 0.35 + i * 0.36;
      P(
        [-0.1 + Math.cos(u) * 0.2, 0.13 + Math.sin(u) * 0.2],
        [-0.1 + Math.cos(u) * 0.255, 0.13 + Math.sin(u) * 0.255],
      );
      c.stroke();
    }
  },
  // broken down the middle of the bird
  r_tile(c, { F, K, P, col }) {
    const broken = [
        [0.3, -0.42],
        [0.2, -0.26],
        [0.29, -0.1],
        [0.17, 0.03],
        [0.27, 0.2],
        [0.14, 0.3],
        [0.2, 0.42],
      ],
      slab = (dx, dy) =>
        P([-0.42 + dx, -0.42 + dy], ...broken.map(([x, y]) => [x + dx, y + dy]), [
          -0.42 + dx,
          0.42 + dy,
        ]);
    F("#b98d6d");
    slab(0.05, 0.05);
    c.fill();
    F("#f3f6f7");
    slab(0, 0);
    c.fill();
    if (col) return;
    c.save();
    c.clip();
    K("#8fb0dc", 0.028);
    P([0.4, -0.35], [-0.35, -0.35], [-0.35, 0.35], [0.4, 0.35]);
    c.stroke();
    K("#8fb0dc", 0.024);
    for (const y of [-1, 1]) {
      c.beginPath();
      c.arc(-0.35, 0.35 * y, 0.13, y > 0 ? -TAU / 4 : 0, y > 0 ? 0 : TAU / 4);
      c.stroke();
    }
    // The swallow flies off the broken edge: a forked tail, two long wings and no head
    F("#2f539b");
    c.beginPath();
    c.moveTo(0.3, -0.03);
    c.quadraticCurveTo(0.14, 0.07, -0.02, 0.05);
    c.quadraticCurveTo(-0.16, 0.09, -0.32, 0.23);
    c.quadraticCurveTo(-0.22, 0.09, -0.14, 0.03);
    c.quadraticCurveTo(-0.24, 0.02, -0.34, 0.06);
    c.quadraticCurveTo(-0.2, -0.06, -0.02, -0.06);
    c.quadraticCurveTo(-0.02, -0.24, -0.2, -0.33);
    c.quadraticCurveTo(0.12, -0.31, 0.17, -0.1);
    c.fill();
    c.beginPath();
    c.moveTo(0.02, 0.03);
    c.quadraticCurveTo(0.0, 0.2, -0.12, 0.31);
    c.quadraticCurveTo(0.13, 0.25, 0.18, 0.02);
    c.fill();
    F("#d9694f");
    c.beginPath();
    c.ellipse(0.24, 0.02, 0.07, 0.04, -0.3, 0, TAU);
    c.fill();
    c.restore();
  },
  // iron, with a wooden tag on a string
  r_key(c, { F, K, P, O, B, col }) {
    K("#8b8f9c", 0.075);
    for (const [x, y] of [
      [0.06, -0.35],
      [0.17, -0.22],
      [0.28, -0.33],
    ]) {
      O(x + 0.02, y, 0.085);
      c.stroke();
    }
    P([0.18, -0.15], [0.18, 0.42]);
    c.stroke();
    F("#8b8f9c");
    B(0.115, -0.12, 0.13, 0.05, 0.02);
    c.fill();
    P(
      [0.18, 0.16],
      [0.4, 0.16],
      [0.4, 0.24],
      [0.33, 0.24],
      [0.33, 0.28],
      [0.4, 0.28],
      [0.4, 0.38],
      [0.18, 0.38],
    );
    c.fill();
    if (!col) {
      K("#c3c8d4", 0.02);
      P([0.165, -0.04], [0.165, 0.4]);
      c.stroke();
    }
    K("#b9986a", 0.024);
    c.beginPath();
    c.moveTo(0.1, -0.3);
    c.quadraticCurveTo(-0.12, -0.32, -0.2, -0.13);
    c.stroke();
    c.save();
    c.translate(-0.22, 0.1);
    c.rotate(0.12);
    F("#c98f58");
    P([-0.09, -0.27], [0.09, -0.27], [0.18, -0.15], [0.18, 0.27], [-0.18, 0.27], [-0.18, -0.15]);
    c.fill();
    if (!col) {
      F("#6b4630");
      O(0, -0.19, 0.03);
      c.fill();
      F("#fff2d2");
      O(0, 0.05, 0.13);
      c.fill();
      K("#5a3b2c", 0.042);
      O(0, 0.01, 0.045);
      c.stroke();
      c.beginPath();
      c.moveTo(0.045, 0.01);
      c.quadraticCurveTo(0.05, 0.1, -0.02, 0.125);
      c.stroke();
    }
    c.restore();
  },
  // the clock that hung over the landing steps
  r_clock(c, { F, K, P, O, B, col }) {
    // a bracket for the wall, and the scroll under it
    F("#4c6672");
    B(-0.48, -0.49, 0.07, 0.42, 0.025);
    c.fill();
    K("#4c6672", 0.05);
    P([-0.44, -0.42], [0.16, -0.42]);
    c.stroke();
    K("#4c6672", 0.03);
    c.beginPath();
    c.moveTo(-0.44, -0.14);
    c.quadraticCurveTo(-0.38, -0.36, -0.16, -0.4);
    c.stroke();
    P([0.06, -0.42], [0.06, -0.3]);
    c.stroke();
    F("#4c6672");
    O(0.06, 0.09, 0.4);
    c.fill();
    if (col) return;
    K("#86a3ad", 0.022);
    O(0.06, 0.09, 0.365);
    c.stroke();
    F("#f7f0dc");
    O(0.06, 0.09, 0.33);
    c.fill();
    c.save();
    c.translate(0.06, 0.09);
    for (let i = 0; i < 12; i++) {
      const u = (i * TAU) / 12,
        big = i % 3 === 0;
      K(INK, big ? 0.034 : 0.018);
      P(
        [Math.sin(u) * (big ? 0.23 : 0.255), -Math.cos(u) * (big ? 0.23 : 0.255)],
        [Math.sin(u) * 0.285, -Math.cos(u) * 0.285],
      );
      c.stroke();
    }
    // the ferry's two minutes, in pencil
    K("#b0603f", 0.014);
    for (const m of [10, 12]) {
      const u = (m * TAU) / 60;
      P([Math.sin(u) * 0.17, -Math.cos(u) * 0.17], [Math.sin(u) * 0.31, -Math.cos(u) * 0.31]);
      c.stroke();
    }
    K(INK, 0.046);
    P([0, 0], [-0.06, -0.13]);
    c.stroke();
    K(INK, 0.03);
    P([0, 0], [0.195, -0.113]);
    c.stroke();
    F(BRASS);
    O(0, 0, 0.03);
    c.fill();
    c.restore();
  },
  // three brass draws, each inside the next
  r_scope(c, { F, B, down, col }) {
    c.rotate(-0.55);
    const barrel = (x, w, r, main) => {
      F(main || BRASS);
      if (!col)
        main
          ? down(-r, r, "#b07a58", main, "#5c3a30")
          : down(-r, r, "#fbeebb", "#d9b765", "#9a7238");
      B(x, -r, w, r * 2, 0.015);
      c.fill();
    };
    barrel(-0.55, 0.05, 0.095);
    barrel(-0.5, 0.2, 0.065);
    barrel(-0.32, 0.05, 0.105);
    barrel(-0.28, 0.2, 0.09);
    barrel(-0.1, 0.05, 0.135);
    barrel(-0.06, 0.46, 0.125, "#8a5f4a");
    barrel(0.38, 0.13, 0.155);
    if (col) return;
    F("#6b4636");
    for (const x of [0.06, 0.16, 0.26]) {
      B(x, -0.125, 0.014, 0.25);
      c.fill();
    }
    F("#cdeef6");
    c.beginPath();
    c.ellipse(0.51, 0, 0.035, 0.125, 0, 0, TAU);
    c.fill();
    F("#ffffff");
    c.beginPath();
    c.ellipse(0.505, -0.05, 0.012, 0.035, 0, 0, TAU);
    c.fill();
  },
  // a window off the ferry, its shutter half down
  r_port(c, { F, K, P, O, B, glass, col }) {
    F(DARK);
    B(-0.47, -0.2, 0.1, 0.13, 0.03);
    c.fill();
    B(-0.47, 0.09, 0.1, 0.13, 0.03);
    c.fill();
    B(0.38, -0.05, 0.1, 0.12, 0.04);
    c.fill();
    F(BRASS);
    if (!col) glass(-0.2, -0.24, 0, 0, 0.62, "#fbeebb", "#d9b765", "#a87f40");
    B(-0.42, -0.42, 0.84, 0.84, 0.17);
    c.fill();
    if (col) return;
    F("#6e4c2a");
    B(-0.3, -0.3, 0.6, 0.6, 0.1);
    c.fill();
    c.save();
    B(-0.27, -0.27, 0.54, 0.54, 0.08);
    c.clip();
    glass(0, 0.14, 0, 0.14, 0.36, "#fff6cf", "#ffd97e", "#e6a24e");
    c.fillRect(-0.3, -0.3, 0.6, 0.6);
    K("#6e4c2a", 0.03);
    P([0, -0.3], [0, 0.3]);
    c.stroke();
    P([-0.3, 0.12], [0.3, 0.12]);
    c.stroke();
    // the slats of the shutter
    for (let y = -0.28; y < -0.04; y += 0.066) {
      F("#33435f");
      B(-0.3, y, 0.6, 0.066);
      c.fill();
      F("#51658a");
      B(-0.3, y, 0.6, 0.02);
      c.fill();
    }
    F(BRASS);
    B(-0.05, -0.045, 0.1, 0.04, 0.015);
    c.fill();
    c.restore();
    F(DARK);
    for (const x of [-0.345, 0.345])
      for (const y of [-0.345, 0.345]) {
        O(x, y, 0.03);
        c.fill();
      }
  },
  // Its needle lies along the ribbon painted on the dial, not to the north
  r_compass(c, { F, K, P, O, glass, col }) {
    K("#a27a3c", 0.045);
    O(0, -0.41, 0.06);
    c.stroke();
    F(BRASS);
    if (!col) glass(-0.15, -0.14, 0, 0.05, 0.46, "#fbeebb", "#d9b765", "#96703a");
    O(0, 0.06, 0.4);
    c.fill();
    P([-0.07, -0.33], [0.07, -0.33], [0.05, -0.38], [-0.05, -0.38]);
    c.fill();
    if (col) return;
    F(DARK);
    O(0, 0.06, 0.325);
    c.fill();
    F("#f7f0dc");
    O(0, 0.06, 0.295);
    c.fill();
    c.save();
    c.clip();
    c.translate(0, 0.06);
    for (const [color, d, w] of [
      ["#c3aeea", -0.045, 0.06],
      ["#9fdcbd", 0.02, 0.075],
    ]) {
      K(color, w);
      c.beginPath();
      c.moveTo(-0.34, 0.2 + d);
      c.bezierCurveTo(-0.12, 0.2 + d, 0.1, -0.2 + d, 0.34, -0.2 + d);
      c.stroke();
    }
    for (let i = 0; i < 16; i++) {
      const u = (i * TAU) / 16,
        far = i % 4 ? 0.255 : 0.225;
      K(INK, i % 4 ? 0.012 : 0.026);
      P([Math.sin(u) * far, -Math.cos(u) * far], [Math.sin(u) * 0.28, -Math.cos(u) * 0.28]);
      c.stroke();
    }
    c.rotate(0.93);
    F("#c9504a");
    P([0, -0.225], [0.052, 0], [-0.052, 0]);
    c.fill();
    F(INK);
    P([0, 0.225], [0.052, 0], [-0.052, 0]);
    c.fill();
    F(BRASS);
    O(0, 0, 0.032);
    c.fill();
    c.restore();
  },
  // washed out and swollen, with the ferry on its cover
  r_log(c, { F, K, P, B, col }) {
    c.rotate(-0.06);
    K("#c9504a", 0.045);
    P([0.12, 0.3], [0.13, 0.49]);
    c.stroke();
    F("#372b49");
    B(-0.34, -0.42, 0.68, 0.85, 0.05);
    c.fill();
    F("#e9dcbb");
    c.beginPath();
    c.moveTo(-0.27, 0.27);
    c.lineTo(0.37, 0.27);
    c.quadraticCurveTo(0.33, 0.34, 0.37, 0.4);
    c.lineTo(-0.27, 0.4);
    c.fill();
    if (!col) {
      K("#b9a57c", 0.012);
      for (const y of [0.33, 0.365]) {
        P([-0.27, y], [0.345, y]);
        c.stroke();
      }
    }
    F("#5b4877");
    B(-0.34, -0.44, 0.7, 0.75, 0.05);
    c.fill();
    if (col) return;
    F("#443460");
    B(-0.34, -0.44, 0.13, 0.75, 0.05);
    c.fill();
    F(BRASS);
    for (const y of [-0.34, 0.17]) {
      B(-0.34, y, 0.13, 0.03);
      c.fill();
    }
    P([0.36, -0.3], [0.36, -0.44], [0.22, -0.44]);
    c.fill();
    P([0.36, 0.17], [0.36, 0.31], [0.22, 0.31]);
    c.fill();
    F(PALE);
    B(-0.13, -0.29, 0.39, 0.36, 0.03);
    c.fill();
    // the ferry, with a row of windows, on a line of water
    F("#5b4877");
    P([-0.09, -0.07], [0.22, -0.07], [0.18, 0.0], [-0.05, 0.0]);
    c.fill();
    B(-0.05, -0.15, 0.22, 0.08);
    c.fill();
    B(0.04, -0.24, 0.05, 0.1);
    c.fill();
    F(PALE);
    for (let i = 0; i < 4; i++) {
      B(-0.033 + i * 0.053, -0.128, 0.026, 0.034);
      c.fill();
    }
    K("#5b4877", 0.014);
    P([-0.09, 0.034], [0.22, 0.034]);
    c.stroke();
    // a tide mark
    c.fillStyle = "rgba(220,214,240,.16)";
    c.beginPath();
    c.moveTo(-0.21, 0.31);
    c.lineTo(-0.21, 0.16);
    c.bezierCurveTo(-0.02, 0.06, 0.1, 0.24, 0.36, 0.13);
    c.lineTo(0.36, 0.31);
    c.fill();
  },
  r_bell(c, { F, K, P, O, col }) {
    F(BRASS);
    c.beginPath();
    c.moveTo(-0.36, 0.3);
    c.quadraticCurveTo(-0.24, 0.2, -0.22, -0.06);
    c.quadraticCurveTo(-0.2, -0.32, 0, -0.33);
    c.quadraticCurveTo(0.2, -0.32, 0.22, -0.06);
    c.quadraticCurveTo(0.24, 0.2, 0.36, 0.3);
    c.fill();
    K(BRASS, 0.05);
    O(0, -0.4, 0.07);
    c.stroke();
    F(DARK);
    O(0, 0.35, 0.08);
    c.fill();
    if (!col) {
      F(PALE);
      c.globalAlpha *= 0.7;
      c.beginPath();
      c.ellipse(-0.1, -0.08, 0.035, 0.16, 0.12, 0, TAU);
      c.fill();
      c.globalAlpha /= 0.7;
      K(DARK, 0.025);
      P([-0.27, 0.2], [0.27, 0.2]);
      c.stroke();
    }
  },
  // tied at the neck, with a few that got out
  r_coins(c, { F, K, O, glass, col }) {
    F("#8f4a48");
    if (!col) glass(-0.16, 0.0, 0, 0.1, 0.5, "#b86960", "#8f4a48", "#63303a");
    c.beginPath();
    c.moveTo(-0.11, -0.2);
    c.bezierCurveTo(-0.5, 0.06, -0.44, 0.38, -0.06, 0.38);
    c.bezierCurveTo(0.36, 0.38, 0.46, 0.06, 0.11, -0.2);
    c.fill();
    c.beginPath();
    c.moveTo(-0.1, -0.2);
    c.quadraticCurveTo(-0.14, -0.32, -0.25, -0.38);
    c.quadraticCurveTo(-0.12, -0.44, -0.05, -0.37);
    c.quadraticCurveTo(0.02, -0.46, 0.09, -0.37);
    c.quadraticCurveTo(0.18, -0.43, 0.25, -0.35);
    c.quadraticCurveTo(0.13, -0.3, 0.1, -0.2);
    c.fill();
    if (!col) {
      K("#5c2c36", 0.02);
      for (const [x, y, u] of [
        [-0.05, -0.16, -0.17],
        [0.05, -0.16, 0.17],
        [0, -0.16, 0.0],
      ]) {
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + u * 0.8, y + 0.1, x + u, y + 0.25);
        c.stroke();
      }
    }
    K(PALE, 0.05);
    c.beginPath();
    c.moveTo(-0.12, -0.2);
    c.quadraticCurveTo(0, -0.16, 0.12, -0.2);
    c.stroke();
    K(PALE, 0.028);
    c.beginPath();
    c.moveTo(0.1, -0.19);
    c.quadraticCurveTo(0.24, -0.16, 0.24, -0.02);
    c.stroke();
    for (const [x, y] of [
      [0.36, 0.33],
      [0.2, 0.37],
      [-0.31, 0.38],
    ]) {
      F("#a87f40");
      O(x, y + 0.014, 0.092);
      c.fill();
      F("#e6c56e");
      O(x, y, 0.09);
      c.fill();
      if (col) continue;
      K("#a87f40", 0.016);
      O(x, y, 0.058);
      c.stroke();
    }
  },
};
function drawRelic(c, id, col) {
  const paint = (g, ...colors) => {
      colors.forEach((k, i) => g.addColorStop(i / (colors.length - 1), k));
      c.fillStyle = g;
    },
    b = {
      col,
      F: (x) => (c.fillStyle = col || x),
      K: (x, w) => {
        c.strokeStyle = col || x;
        c.lineWidth = w;
      },
      O: (x, y, r) => {
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
      },
      P: (...a) => {
        c.beginPath();
        a.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
      },
      B: (x, y, w, h, r) => {
        c.beginPath();
        c.roundRect(x, y, w, h, r || 0);
      },
      // light on something round, from the light's place to its far edge
      glass: (x, y, x1, y1, r, ...colors) =>
        paint(c.createRadialGradient(x, y, 0, x1, y1, r), ...colors),
      // from one side to the other, and from top to bottom
      side: (x0, x1, ...colors) => paint(c.createLinearGradient(x0, 0, x1, 0), ...colors),
      down: (y0, y1, ...colors) => paint(c.createLinearGradient(0, y0, 0, y1), ...colors),
    };
  c.save();
  c.lineCap = c.lineJoin = "round";
  (LOOKS[id] || LOOKS.r_coins)(c, b);
  c.restore();
}

export { RELICS, RBY, asCatch, drawRelic };

import { TAU } from "./util.js";

/* ---------- Things from the ferry ---------- */
// Four in each water of chapter two. They snag in drifting weed and come up on the line like a fish that only drags.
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
    "Eight on each side, just as Ansel said. The glass goes dark when you hold it up to the lamp. A shutter, fitted on the inside.",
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

// facing forward, centred on 0,0, about one unit tall. col: draw it as one flat shape
function drawRelic(c, id, col) {
  const F = (x) => (c.fillStyle = col || x),
    K = (x, w) => {
      c.strokeStyle = col || x;
      c.lineWidth = w;
    },
    O = (x, y, r) => {
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
    },
    P = (...a) => {
      c.beginPath();
      a.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
    },
    B = (x, y, w, h, r) => {
      c.beginPath();
      c.roundRect(x, y, w, h, r || 0);
    },
    brass = "#d9b765",
    dark = "#8a6336",
    pale = "#f6e3a8";
  c.lineCap = c.lineJoin = "round";
  if (id === "r_punch") {
    K("#77809c", 0.09);
    P([-0.3, 0.38], [0.02, -0.06], [0.24, -0.3]);
    c.stroke();
    K("#a3adc6", 0.09);
    P([0.22, 0.4], [0.02, -0.06], [-0.06, -0.34]);
    c.stroke();
    F("#d9694f");
    B(-0.36, 0.2, 0.13, 0.26, 0.06);
    c.fill();
    B(0.15, 0.2, 0.13, 0.26, 0.06);
    c.fill();
    F(brass);
    O(0.02, -0.06, 0.07);
    c.fill();
  } else if (id === "r_float") {
    F("#5fae92");
    O(0, 0.02, 0.34);
    c.fill();
    if (!col) {
      c.globalAlpha *= 0.5;
      F("#c9f5e0");
      c.beginPath();
      c.ellipse(-0.12, -0.12, 0.12, 0.07, -0.7, 0, TAU);
      c.fill();
      c.globalAlpha *= 2;
    }
    K("#c9a878", 0.035);
    [-0.16, 0, 0.16].forEach((x) => {
      c.beginPath();
      c.ellipse(0, 0.02, Math.abs(x) * 1.6 + 0.02, 0.35, 0, 0, TAU);
      c.stroke();
    });
    P([-0.34, 0.02], [0.34, 0.02]);
    c.stroke();
    P([0, -0.33], [0.04, -0.48]);
    c.stroke();
  } else if (id === "r_cup") {
    K("#4a78b8", 0.07);
    c.beginPath();
    c.arc(0.27, 0.02, 0.14, -1.4, 1.5);
    c.stroke();
    F("#4a78b8");
    P([-0.3, -0.26], [0.28, -0.26], [0.22, 0.32], [-0.24, 0.32]);
    c.fill();
    F("#eef4fa");
    B(-0.33, -0.31, 0.64, 0.09, 0.04);
    c.fill();
    if (!col) {
      F("#2a3450");
      P([-0.14, 0.32], [-0.06, 0.2], [0.01, 0.32]);
      c.fill();
    }
  } else if (id === "r_whistle") {
    F(brass);
    O(-0.08, 0.08, 0.24);
    c.fill();
    B(-0.1, -0.16, 0.5, 0.2, 0.03);
    c.fill();
    if (!col) {
      F(dark);
      B(0.08, -0.16, 0.09, 0.1);
      c.fill();
      F(pale);
      O(-0.12, 0.04, 0.09);
      c.fill();
    }
    K("#a8433f", 0.04);
    c.beginPath();
    c.moveTo(-0.28, -0.02);
    c.bezierCurveTo(-0.5, -0.3, -0.2, -0.5, -0.05, -0.36);
    c.stroke();
  } else if (id === "r_tile") {
    F("#eef3f6");
    P([-0.36, -0.34], [0.24, -0.34], [0.1, -0.12], [0.2, 0.06], [0.04, 0.36], [-0.36, 0.36]);
    c.fill();
    if (!col) {
      F("#3f63a8");
      c.beginPath();
      c.moveTo(-0.28, -0.16);
      c.quadraticCurveTo(-0.08, -0.14, 0, 0.0);
      c.lineTo(0.12, -0.04);
      c.lineTo(0.05, 0.12);
      c.quadraticCurveTo(-0.08, 0.14, -0.2, 0.28);
      c.quadraticCurveTo(-0.14, 0.02, -0.28, -0.16);
      c.fill();
      K("#8fb0dc", 0.025);
      B(-0.32, -0.3, 0.02, 0.62);
      c.stroke();
    }
  } else if (id === "r_key") {
    K("#8f8a80", 0.08);
    O(0, -0.28, 0.14);
    c.stroke();
    P([0, -0.14], [0, 0.42]);
    c.stroke();
    P([0, 0.4], [0.16, 0.4]);
    c.stroke();
    P([0, 0.26], [0.12, 0.26]);
    c.stroke();
    F("#e9d5a8");
    P([-0.12, -0.06], [-0.4, 0.02], [-0.34, 0.24], [-0.06, 0.16]);
    c.fill();
    if (!col) {
      c.fillStyle = "#5a4636";
      c.font = '700 0.17px "Averia Serif Libre",serif';
      c.textAlign = "center";
      c.fillText("9", -0.23, 0.15);
    }
  } else if (id === "r_clock") {
    F("#4a5a66");
    O(0, 0, 0.4);
    c.fill();
    if (!col) {
      F("#f4efdf");
      O(0, 0, 0.32);
      c.fill();
      F("#3a3a4a");
      for (let i = 0; i < 12; i++) {
        O(Math.sin((i * TAU) / 12) * 0.26, -Math.cos((i * TAU) / 12) * 0.26, i % 3 ? 0.013 : 0.024);
        c.fill();
      }
      K("#3a3a4a", 0.035);
      P([0, 0], [-0.075, -0.145]);
      c.stroke();
      P([0, 0], [0.2, -0.115]);
      c.stroke();
    }
    F("#4a5a66");
    B(-0.06, -0.5, 0.12, 0.13, 0.03);
    c.fill();
  } else if (id === "r_scope") {
    c.save();
    c.rotate(-0.6);
    F("#8a5f4a");
    B(-0.12, -0.13, 0.36, 0.26, 0.03);
    c.fill();
    F(brass);
    B(-0.32, -0.1, 0.2, 0.2, 0.02);
    c.fill();
    B(-0.46, -0.07, 0.14, 0.14, 0.02);
    c.fill();
    B(0.22, -0.16, 0.09, 0.32, 0.03);
    c.fill();
    if (!col) {
      F("#bfe3ef");
      B(0.31, -0.11, 0.03, 0.22, 0.015);
      c.fill();
    }
    c.restore();
  } else if (id === "r_port") {
    F(brass);
    B(-0.36, -0.36, 0.72, 0.72, 0.16);
    c.fill();
    if (!col) {
      F("#ffe6a0");
      B(-0.25, -0.25, 0.5, 0.5, 0.09);
      c.fill();
      K(dark, 0.035);
      P([0, -0.25], [0, 0.25]);
      c.stroke();
      P([-0.25, 0], [0.25, 0]);
      c.stroke();
      F(dark);
      [-0.3, 0.3].forEach((x) =>
        [-0.3, 0.3].forEach((y) => {
          O(x, y, 0.024);
          c.fill();
        }),
      );
    }
  } else if (id === "r_compass") {
    F(dark);
    O(0, 0.03, 0.38);
    c.fill();
    F(brass);
    O(0, 0.03, 0.33);
    c.fill();
    B(-0.06, -0.48, 0.12, 0.14, 0.05);
    c.fill();
    if (!col) {
      F("#f4efdf");
      O(0, 0.03, 0.26);
      c.fill();
      F("#c9504a");
      P([-0.16, 0.17], [0.03, -0.02], [-0.03, 0.08]);
      c.fill();
      P([-0.17, 0.18], [-0.035, -0.02], [0.04, 0.07]);
      c.fill();
      F("#3a3a4a");
      P([0.17, -0.12], [0.04, 0.07], [-0.035, -0.02]);
      c.fill();
    }
  } else if (id === "r_log") {
    F("#4f3f63");
    B(-0.32, -0.38, 0.62, 0.76, 0.04);
    c.fill();
    if (!col) {
      F("#efe6cf");
      B(-0.27, 0.3, 0.55, 0.05);
      c.fill();
      F("#3b2f4b");
      B(-0.32, -0.38, 0.1, 0.76, 0.04);
      c.fill();
      F(pale);
      B(-0.12, -0.22, 0.32, 0.19, 0.02);
      c.fill();
      K("#4f3f63", 0.022);
      c.beginPath();
      c.moveTo(-0.06, -0.12);
      c.quadraticCurveTo(0.03, -0.2, 0.12, -0.12);
      c.quadraticCurveTo(0.03, -0.05, -0.06, -0.12);
      c.stroke();
    }
  } else if (id === "r_bell") {
    F(brass);
    c.beginPath();
    c.moveTo(-0.36, 0.3);
    c.quadraticCurveTo(-0.24, 0.2, -0.22, -0.06);
    c.quadraticCurveTo(-0.2, -0.32, 0, -0.33);
    c.quadraticCurveTo(0.2, -0.32, 0.22, -0.06);
    c.quadraticCurveTo(0.24, 0.2, 0.36, 0.3);
    c.fill();
    K(brass, 0.05);
    O(0, -0.4, 0.07);
    c.stroke();
    F(dark);
    O(0, 0.35, 0.08);
    c.fill();
    if (!col) {
      F(pale);
      c.globalAlpha *= 0.7;
      c.beginPath();
      c.ellipse(-0.1, -0.08, 0.035, 0.16, 0.12, 0, TAU);
      c.fill();
      c.globalAlpha /= 0.7;
      K(dark, 0.025);
      P([-0.27, 0.2], [0.27, 0.2]);
      c.stroke();
    }
  } else {
    F("#8f4a48");
    c.beginPath();
    c.moveTo(-0.12, -0.2);
    c.bezierCurveTo(-0.5, 0.1, -0.36, 0.4, 0, 0.4);
    c.bezierCurveTo(0.36, 0.4, 0.5, 0.1, 0.12, -0.2);
    c.fill();
    P([-0.2, -0.36], [0.2, -0.36], [0.1, -0.2], [-0.1, -0.2]);
    c.fill();
    K(pale, 0.05);
    P([-0.12, -0.2], [0.12, -0.2]);
    c.stroke();
    if (!col) {
      F(brass);
      O(0.1, 0.18, 0.09);
      c.fill();
      O(-0.06, 0.24, 0.09);
      c.fill();
    }
  }
}

export { RELICS, RBY, asCatch, drawRelic };

import { WATERS } from "./data.js";
import { TAU } from "./util.js";
import { handOver, canShare, today } from "./share.js";

/* ---------- Postcards: a picture of a catch or a tank, to keep or send ---------- */
// The picture on a catch's card is in postcard-art.js.
const WIDE = 1500, // the whole card, in pixels
  EDGE = 40, // the paper round the picture
  FOOT = 190, // the paper under it, for writing on
  INNER = WIDE - EDGE * 2;
const HOME = "maaz1n.github.io/night-fishing";
const SERIF = '"Averia Serif Libre", Georgia, serif',
  HAND = '"Patrick Hand", "Trebuchet MS", sans-serif';
const INK = "#1d2a4f",
  SOFT = "#4d5b80";
const day = (t) =>
  new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const SKY = {
  rain: "in the rain",
  mist: "in the mist",
  meteors: "under falling stars",
  glow: "on a glowing tide",
};

// What is written on each kind of card
export const catchWords = ({ f, cm, weather, trophy, clean }, at) => ({
  title: f.name,
  lines: [
    [`${cm} cm`, trophy && "a trophy", clean && "a clean catch"].filter(Boolean).join(", "),
    `${WATERS[f.w].name}${SKY[weather] ? " " + SKY[weather] : ""}, ${day(at)}`,
  ],
});
export const tankWords = (name, count, at) => ({
  title: name,
  lines: [`${count} ${count === 1 ? "resident" : "residents"} at the Night Museum`, day(at)],
});

// The largest a line of writing can be, up to `size`, and still fit
function fitted(c, text, font, size, room) {
  c.font = font(size);
  const wide = c.measureText(text).width;
  if (wide > room) c.font = font(Math.floor((size * room) / wide));
}

// A stamp with the moon hook on it, over the corner of the picture
function stamp(c, x, y) {
  const w = 168,
    h = 204;
  c.save();
  c.translate(x, y);
  c.rotate(0.035);
  // perforated all the way round, with a shadow of the same shape
  c.beginPath();
  c.rect(-8, -8, w + 16, h + 20);
  c.clip();
  const edge = new Path2D();
  edge.rect(0, 0, w, h);
  const bite = (a, b, from) => {
    edge.moveTo(a, b);
    edge.arc(a, b, 5.5, from, from + Math.PI);
  };
  for (let i = 1; i < 10; i++) {
    bite((w * i) / 10, 0, 0);
    bite((w * i) / 10, h, Math.PI);
  }
  for (let i = 1; i < 12; i++) {
    bite(0, (h * i) / 12, -Math.PI / 2);
    bite(w, (h * i) / 12, Math.PI / 2);
  }
  c.save();
  c.translate(3, 6);
  c.fillStyle = "rgba(11,17,48,.35)";
  c.fill(edge, "evenodd");
  c.restore();
  c.fillStyle = "#f3efe2";
  c.fill(edge, "evenodd");
  const g = c.createLinearGradient(0, 14, 0, h - 14);
  g.addColorStop(0, "#101737");
  g.addColorStop(1, "#284579");
  c.fillStyle = g;
  c.fillRect(14, 14, w - 28, h - 28);
  c.save();
  c.beginPath();
  c.rect(14, 14, w - 28, h - 28);
  c.clip();
  c.translate(20, 14);
  // the same drawing as favicon.svg
  c.strokeStyle = c.fillStyle = "#fff8cd";
  c.lineWidth = 4;
  c.stroke(new Path2D("M89 0V23"));
  c.lineWidth = 7;
  c.beginPath();
  c.arc(89, 31, 9, 0, TAU);
  c.stroke();
  const gold = c.createLinearGradient(0, 34, 0, 100);
  gold.addColorStop(0, "#fff8cd");
  gold.addColorStop(1, "#ffc65f");
  c.fillStyle = gold;
  c.fill(
    new Path2D(
      "M85 39C92 85 39 91 32 56L46 59L24 34C14 53 15 74 29 88C53 112 99 96 99 60Q99 49 93 38Z",
    ),
  );
  c.fillStyle = "#fff0ae";
  c.fill(new Path2D("M56 24Q58 40 71 42Q58 44 56 59Q54 45 41 42Q54 40 56 24"));
  c.restore();
  c.fillStyle = "#f6e3a8";
  c.textAlign = "center";
  c.font = `700 19px ${SERIF}`;
  c.fillText("NIGHT", w / 2, h - 50);
  c.fillText("FISHING", w / 2, h - 28);
  c.restore();
}

// The paper, the picture and the writing. `picture` paints a view `w` by `h` pixels, from its corner.
export function card(tall, picture, { title, lines }) {
  const cv = document.createElement("canvas");
  cv.width = WIDE;
  cv.height = EDGE + tall + FOOT;
  const c = cv.getContext("2d");
  c.fillStyle = "#dde6ec";
  c.fillRect(0, 0, cv.width, cv.height);
  c.save();
  c.beginPath();
  c.roundRect(EDGE, EDGE, INNER, tall, [18, 14, 20, 15]);
  c.clip();
  c.translate(EDGE, EDGE);
  picture(c, INNER, tall);
  c.restore();
  stamp(c, WIDE - EDGE - 196, EDGE + 26);
  const base = EDGE + tall,
    right = 470;
  c.textBaseline = "alphabetic";
  c.textAlign = "left";
  c.fillStyle = INK;
  fitted(c, title, (n) => `700 ${n}px ${SERIF}`, 66, INNER - 30);
  c.fillText(title, EDGE + 12, base + 74);
  c.fillStyle = SOFT;
  const [one, two] = lines;
  fitted(c, one, (n) => `400 ${n}px ${HAND}`, 42, INNER - 30);
  c.fillText(one, EDGE + 12, base + 124);
  fitted(c, two, (n) => `400 ${n}px ${HAND}`, 42, INNER - right);
  c.fillText(two, EDGE + 12, base + 168);
  c.textAlign = "right";
  c.font = `400 28px ${HAND}`;
  c.fillText(HOME, WIDE - EDGE - 12, base + 168);
  return cv;
}

// view: a canvas with the tank already painted on it
export const tankPostcard = (view, name, count, at = Date.now()) =>
  card(
    Math.round((INNER * view.height) / view.width),
    (c, w, h) => c.drawImage(view, 0, 0, w, h),
    tankWords(name, count, at),
  );

// Canvas text does not wait for a font the page has not used yet. Without one the card is still legible.
const fonts = () =>
  Promise.race([
    Promise.all(
      [`700 60px ${SERIF}`, `400 40px ${HAND}`].map((font) => document.fonts.load(font)),
    ).catch(() => {}),
    new Promise((done) => setTimeout(done, 2500)),
  ]);

let last = "";
// Show the card in `root` before it goes anywhere, with a button to share or save it.
// The file is made first, because a browser only opens its share sheet straight after a tap.
export async function showPostcard(root, make, name) {
  root.innerHTML = '<p class="lead" role="status">Painting your postcard…</p>';
  let blob = null;
  try {
    await fonts();
    const cv = make();
    blob = await new Promise((done) => cv.toBlob(done, "image/jpeg", 0.92));
  } catch (e) {}
  if (!root.isConnected) return;
  const say = root.querySelector("[role=status]");
  if (!blob) {
    say.textContent = "The postcard could not be painted. Go back and try again.";
    return;
  }
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    file = new File([blob], `night-fishing-${slug}-${today()}.jpg`, { type: "image/jpeg" });
  if (last) URL.revokeObjectURL(last);
  last = URL.createObjectURL(blob);
  const img = document.createElement("img"),
    send = document.createElement("button");
  img.src = last;
  img.alt = `Postcard: ${name}`;
  send.className = "wide";
  send.textContent = canShare(file) ? "Share or save" : "Save picture";
  say.textContent = "";
  root.prepend(img, send);
  send.onclick = async () => {
    const saved = await handOver(file);
    if (saved) say.textContent = `Look for ${saved} in your downloads.`;
  };
}
export const CARD_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v12H3zM15 9h3v3.500h-3zM6 10h5M6 13h5"/></svg>';

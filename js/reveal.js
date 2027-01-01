import { S, G } from "./state.js";
import { $, clamp, lerp, TAU } from "./util.js";
import { W, H, DPR } from "./scene.js";
import { drawFish, fitFish, restsAt, upright } from "./fish.js";
import { kindOf, UI } from "./ui.js";

/* ---------- Held up ---------- */
// A catch with some news is held up for a moment before its card: how long it is, and one headline.
// Any other goes straight to its card.

// The biggest piece of news, with a smaller line under it. Everything else is on the card.
export function newsOf({ f, cm, was, isNew, litNew, trophy, rec, n }) {
  // the very first one has its own card, where the sketch is drawn
  if (S.caught === 1) return null;
  const longer = rec ? `${cm - was} cm longer than your best` : "",
    found = f.day ? "A fish of the day" : f.hid ? "Hidden discovery" : f.myth ? "A myth for your sketchbook" : "New in your sketchbook",
    say = (tag, sub = longer) => ({
      tag,
      sub,
      was: rec ? was : 0,
      cm,
      tone: trophy ? GOLD : rec ? MINT : PALE,
      glow: trophy || f.r === 3 || f.hid || f.myth ? 1 : 0,
      // a big name takes a little longer to measure
      long: f.r === 3 || f.myth ? 0.9 : 0.6,
    });
  if (isNew && (f.hid || f.myth)) return say(found, trophy ? "First trophy of its kind" : "");
  if (trophy) return say("First trophy of its kind", isNew ? found : longer);
  if (isNew) return say(found);
  if (litNew) return say("First moonlit sketch of its kind");
  // A second or third one is often the longest so far, and that is no great event.
  if (rec && n > 3) return say("Your largest yet", `${cm - was} cm longer`);
  return null;
}
const GOLD = "#f4c95d",
  MINT = "#8fe3c4",
  PALE = "#eef3ff",
  KIND = ["", MINT, "#cdb0f7", GOLD];
// In seconds, from when it has been swung in
const RISE = 0.42,
  NAME = 0.3,
  RULE = 0.45,
  READ = 3;
export const tagAt = (news) => RULE + news.long + 0.1;
export const heldFor = (news) => tagAt(news) + READ;
// and for it to drop into its place on the card
export const DROP = 0.38;

const part = (t, from, long) => clamp((t - from) / long, 0, 1),
  ease = (u) => u * u * (3 - 2 * u),
  out = (u) => 1 - (1 - u) ** 3;
const el = (k) => $("reveal").querySelector(k);
let up = null, // the one being held up
  place = null, // where it is held, and for which size of window
  hid = null; // the picture on the card, until this one gets there

function put(q) {
  const f = q.f,
    rarity = el(".rarity"),
    tag = el(".tag");
  up = q;
  place = null;
  el(".name").textContent = f.name;
  rarity.textContent = f.r || f.hid || f.myth ? kindOf(f) : "";
  rarity.style.color = f.hid || f.myth ? "#f0b3e6" : KIND[f.r];
  tag.textContent = q.news.tag;
  if (q.news.sub) {
    const small = document.createElement("small");
    small.textContent = q.news.sub;
    tag.append(small);
  }
  $("reveal").classList.add("on");
}
function away() {
  up = null;
  $("reveal").classList.remove("on");
  $("dusk").style.opacity = 0;
  if (hid) hid.style.opacity = "";
  hid = null;
}
function settle(f) {
  const cv = el("canvas"),
    box = el(".fish");
  if (place?.w === W && place.h === H && place.f === f) return;
  const fit = fitFish(f, box.offsetWidth, box.offsetHeight);
  cv.width = W * DPR;
  cv.height = H * DPR;
  place = {
    f, w: W, h: H,
    L: fit.L,
    x: box.offsetLeft + box.offsetWidth / 2 + fit.x,
    y: box.offsetTop + box.offsetHeight / 2 + fit.y,
    rule: el(".rule").offsetTop + 10,
  };
}
// Where it is, t seconds after it was swung in
function poseAt(q, t) {
  const u = ease(part(t, 0, RISE)),
    from = q.at,
    thud = Math.sin(part(t, tagAt(q.news) + 0.07, 0.22) * Math.PI) * 5;
  return {
    x: lerp(from.x, place.x, u),
    y: lerp(from.y, place.y, u) - Math.sin(u * Math.PI) * 26 + thud,
    L: lerp(q.size, place.L, u),
    rot: lerp(from.rot, Math.sin(t * 2.2) * 0.025, u),
    // One that was facing the other way is turned over like a page.
    face: lerp(q.dir, 1, u),
  };
}
// Its place on the card. The card may still be sliding in, and these leave that out.
function onCard(f) {
  const card = $("card"),
    cv = card.querySelector("canvas");
  if (UI.open !== "card" || !cv) return null;
  if (hid !== cv) {
    hid = cv;
    cv.style.opacity = 0;
  }
  const { L, x, y } = restsAt(f, cv.clientWidth, cv.clientHeight);
  return {
    x: card.offsetLeft + cv.offsetLeft + cv.clientWidth / 2 + x,
    y: card.offsetTop + cv.offsetTop + cv.clientHeight / 2 + y,
    L, rot: 0, face: 1,
  };
}
// Once a frame, after the lake
export function holdUp() {
  const q = G.landing;
  // `cut` is when it was let go of, if it had been held up at all by then
  if (!q?.news || !q.at || q.t < q.long || (!q.show && q.cut == null)) return up && away();
  if (up !== q) put(q);
  settle(q.f);
  const { news, f } = q,
    cv = el("canvas"),
    num = el(".num"),
    tag = el(".tag"),
    t = (q.cut ?? q.t) - q.long,
    drop = q.show ? 0 : out(1 - q.a),
    left = q.show ? 1 : clamp(1 - (1 - q.a) * 4, 0, 1),
    c = cv.getContext("2d");
  const p = poseAt(q, t);
  const to = drop && onCard(f);
  if (to) for (const k in p) p[k] = lerp(p[k], to[k], drop);
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  c.clearRect(0, 0, W, H);
  const risen = ease(part(t, 0, RISE));
  $("dusk").style.opacity = risen * 0.64 * q.a;
  if (news.glow) glow(c, q.t, risen * left);
  measure(c, f, news, t, left);
  c.globalAlpha = 1;
  c.save();
  c.translate(p.x, p.y);
  c.rotate(p.rot);
  c.scale(p.face, 1);
  drawFish(c, f, p.L, q.beat, f.lit ? "color" : "paper", null, { power: 0.45, turn: 0, blink: 0, gulp: 0.2 });
  c.restore();

  const named = out(part(t, NAME, 0.3));
  for (const e of [el(".name"), el(".rarity")]) {
    e.style.opacity = named * left;
    e.style.transform = `translateY(${(1 - named) * 8}px)`;
  }
  const run = ease(part(t, RULE, news.long));
  num.firstChild.textContent = Math.round(news.cm * run);
  num.style.color = tone(news, run);
  num.style.opacity = part(t, RULE, 0.12) * left;
  num.style.transform = `scale(${1 + 0.14 * Math.sin(part(t, RULE + news.long, 0.22) * Math.PI)})`;
  const land = part(t, tagAt(news), 0.15);
  tag.style.opacity = Math.min(1, land * 2) * left;
  tag.style.transform = `rotate(-2.5deg) scale(${lerp(1.5, 1, out(land))})`;
}
// It takes its color as it passes the longest one before it.
const tone = (news, run) => (news.was ? news.cm * run > news.was : run === 1) ? news.tone : PALE;
// A line along it, or beside one that hangs, with a mark for the longest one before it
function measure(c, f, news, t, a) {
  const run = ease(part(t, RULE, news.long));
  if (!run || !a) return;
  const long = place.L * 0.96,
    tall = upright(f);
  c.save();
  if (tall) {
    c.translate(place.x + place.L * 0.44, place.y + long / 2);
    c.rotate(-Math.PI / 2);
  } else c.translate(place.x - long / 2, place.rule);
  c.lineCap = "round";
  c.lineWidth = 2.5;
  c.strokeStyle = tone(news, run);
  c.globalAlpha = a;
  const to = long * run;
  c.beginPath();
  c.moveTo(0, -7);
  c.lineTo(0, 7);
  c.moveTo(0, 0);
  c.lineTo(to, 0);
  c.moveTo(to, -7);
  c.lineTo(to, 7);
  c.stroke();
  if (news.was) {
    const x = (long * news.was) / news.cm;
    c.globalAlpha = a * 0.8 * part(t, RULE, 0.2);
    c.strokeStyle = PALE;
    c.beginPath();
    c.moveTo(x, -11);
    c.lineTo(x, 11);
    c.stroke();
    c.fillStyle = "#cbd8e1";
    c.font = '700 15px "Averia Sans Libre", "Trebuchet MS", sans-serif';
    c.textAlign = tall ? "left" : "center";
    c.textBaseline = "middle";
    c.translate(x, tall ? 16 : 25);
    if (tall) c.rotate(Math.PI / 2);
    c.fillText(`before: ${news.was}`, 0, 0);
  }
  c.restore();
}
// Lantern light behind it, and a few points of it round about
function glow(c, t, a) {
  const { x, y } = place,
    L = Math.max(place.L, 180),
    g = c.createRadialGradient(x, y, 0, x, y, L);
  g.addColorStop(0, "rgba(246,227,168,.46)");
  g.addColorStop(0.5, "rgba(246,227,168,.15)");
  g.addColorStop(1, "rgba(246,227,168,0)");
  c.globalAlpha = a;
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, L, 0, TAU);
  c.fill();
  c.fillStyle = "#fff6d0";
  for (let i = 0; i < 12; i++) {
    const k = Math.sin(t * 2.6 + i * 1.9);
    if (k < 0) continue;
    const far = (L / 2) * (0.78 + ((i * 0.37) % 1) * 0.45),
      px = x + Math.cos(i * 2.4) * far,
      py = y + Math.sin(i * 2.4) * far * 0.66,
      r = 1 + k * 2;
    c.globalAlpha = k * a;
    c.beginPath();
    for (let j = 0; j < 8; j++) {
      const s = j % 2 ? r * 0.6 : r * 2;
      c.lineTo(px + Math.cos((j * TAU) / 8) * s, py + Math.sin((j * TAU) / 8) * s);
    }
    c.fill();
  }
}

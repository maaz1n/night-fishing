import { shop, canUpgrade } from "./gear.js";
import { unseen, hiddenIn, hiddenFound, lureFor, hiddenPrize, useLure, owned as lureOwned, paintLure } from "./lures.js";
import { clueTo, HABITS } from "./habits.js";
import { museum, posterNote, catchNote, catchActions, chooseTank, firstTime } from "./museum.js";
import { HOLD, keep, specimen, unlocked, tankName, newStars, claimable, wanted } from "./aquarium.js";
import { askShort, askWhere } from "./visitors.js";
import {
  MARKS,
  CLEAN,
  STUDIES,
  trophyCm,
  marksOf,
  has,
  progress,
  cleanIn,
  prize,
  finished,
  reward,
  PALE,
  paleSeen,
  paleOpen,
  paleNew,
} from "./mastery.js";
import {
  WATERS,
  CH2,
  RAR,
  FISH,
  BY,
  litOf,
  styleOf,
  leapsOf,
  LEVELS,
  LINE,
  DECOR,
  WXN,
  HIDDEN,
  MYTHS,
  LURES,
} from "./data.js";
import { RELICS } from "./relics.js";
import { S, G, resetSave } from "./state.js";
import { cloudReady, saveFailed, save, restore, pushCloud, applyPending } from "./save.js";
import { saveCopy, unpack } from "./backup.js";
import { $, calm, fmt, seen, seenIn, complete, reunited, tapGuard } from "./util.js";
import { A, buzz } from "./audio.js";
import { paintInto, swimInto } from "./fish.js";
import { ITEM, NOTE_AT, FERRY, ferryN, found, unread, canSend } from "./letters.js";
import { doodle, firstSketch } from "./sketches.js";
import { enterWater, floorAt } from "./scene.js";
import { TOP, current } from "./game.js";
import { SIGHT, fare, charted, canPass, wayTip, canCross } from "./voyage.js";
import { PASSING, written, journalOpen, unreadPages, canSignal } from "./passing.js";
import { paintPage, paintBlank } from "./passing-art.js";
import { CARD_ICON, showPostcard } from "./postcard.js";
import { catchPostcard } from "./postcard-art.js";
import { tell } from "./intro.js";
import { ALL_CARDS, ALL_WORN, CARDS, FLY, HIDEOUTS, WORN, cards, hideout, met, myths, mythNew, mythsOpen, told, worn } from "./myths.js";
import { paintDisguise } from "./hiding.js";
import { chart, paintRelic } from "./voyage-art.js";
import { paintPlace } from "./skies.js";

/* ---------- Interface ---------- */
function toast(html, ms = 3600) {
  const d = document.createElement("div");
  d.className = "toast";
  d.innerHTML = html;
  const T = $("toasts");
  T.append(d);
  while (T.children.length > 3) T.firstChild.remove();
  setTimeout(() => (d.style.opacity = 0), ms);
  setTimeout(() => d.remove(), ms + 600);
  return d;
}
// The marks for a finished sketchbook page. Filled ones are earned.
const ICONS = {
  studied: '<path d="M3 13l1-3.500L10.500 3 13 5.500 6.500 12z"/>',
  trophy: '<path d="M4.500 3h7v3.500a3.500 3.500 0 0 1-7 0zM8 10v3M5.500 13.500h5M4.500 4.500h-2c0 2 1 3 2 3M11.500 4.500h2c0 2-1 3-2 3"/>',
  moonlit: '<path d="M10.500 2.500A5.800 5.800 0 1 0 13.500 10 5 5 0 0 1 10.500 2.500z"/>',
  clean: '<path d="M9.500 2v7.500a3.200 3.200 0 1 1-6.400 0V7.200l2.500 2.300M9.500 2h2.800"/>',
};
const mark = (k, on) =>
  `<svg class="mark ${k}${on ? " on" : ""}" viewBox="0 0 16 16" aria-hidden="true">${ICONS[k]}</svg>`;
const marks = (f) => {
  const list = [...marksOf(f), "clean"],
    got = list.filter((k) => has(f, k));
  return `<span class="marks" role="img" aria-label="${got.length ? got.map((k) => MARKS[k] || CLEAN).join(", ") : "No marks yet"}">${list.map((k) => mark(k, got.includes(k))).join("")}</span>`;
};
// The exhibit where a kind of fish is on display, if any
const home = (id) => {
  const p = S.aquarium.fish.find((p) => p.id === id && p.tank !== HOLD);
  return p && tankName(p.tank);
};
// The exhibit where a moonlit one is on display, if any
const paleHome = (id) => {
  const p = S.aquarium.fish.find((p) => p.id === id && p.lit && p.tank !== HOLD);
  return p && tankName(p.tank);
};
const times = (n) => `${fmt(n)} ${n === 1 ? "time" : "times"}`;
// A book kept inside the sketchbook, with how full it is or that something in it is new
const inside = (id, name, fresh, n, of) =>
  `<button class="lrow" id="${id}">${name}<span class="${fresh ? "n" : ""}">${fresh ? "New" : `${n} of ${of}`}</span></button>`;
const tabRow = (tabs, on) =>
  `<div class="tabs">${tabs.map(([id, name, fresh]) => {
    const dot = fresh ? ` class="dot" aria-label="${name}, new sketches"` : "";
    return `<button data-t="${id}" aria-pressed="${id === on}"${dot}>${name}</button>`;
  }).join("")}</div>`;
// The header stays within reach even on a long page. Both buttons go back one page.
function pageBack(button, go) {
  const back = $("bBack");
  back.hidden = false;
  back.ariaLabel = button.textContent;
  back.onclick = button.onclick = go;
  back.focus({ preventScroll: true });
}
const kindOf = (f) => (f.hid ? "Hidden" : f.myth ? "Myth" : RAR[f.r]);
// The depth of a kind with a habit is something to find out.
const livesAt = (f) =>
  (f.myth ? f.lives : WATERS[f.w].name) +
  (HABITS[f.id] && !S.sp[f.id] ? "" : `, ${f.d0} to ${f.d1} m`);
// What the Traveller has written, one card for each water it was met in
const postcards = () => {
  const got = cards();
  return `<h2 class="sec">Postcards, ${got.length} of ${CARDS.length}</h2>${got.map((w) => `<article class="sent"><h3>${WATERS[w].name}</h3><p>${CARDS[w]}</p></article>`).join("")}${got.length === CARDS.length ? `<article class="sent"><h3>On the way</h3><p>${ALL_CARDS}</p></article>` : `<p class="lead">It writes from every water you meet it in.</p>`}`;
};
// What the Nothing was dressed as, one for each water it was caught in
const disguises = () => {
  const got = worn();
  return `<h2 class="sec">Disguises, ${got.length} of ${HIDEOUTS}</h2>${got.map((w) => `<article class="sent worn"><canvas data-worn="${w}" aria-hidden="true"></canvas><h3>${WATERS[w].name}</h3><p>${WORN[w]}</p></article>`).join("")}${got.length === HIDEOUTS ? `<article class="sent"><h3>Afterwards</h3><p>${ALL_WORN}</p></article>` : `<p class="lead">It looks like something else in every water it hides in.</p>`}`;
};
// The hooks the One That Got Away has kept, where it took them and when
const day = (t) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const hooks = () =>
  `<h2 class="sec">Your hooks</h2>${S.one.hooks.map(({ w, at }) => `<article class="sent"><h3>${WATERS[w].name}</h3><p>${day(at)}</p></article>`).join("")}<article class="sent"><h3>A feathered one, in its back</h3><p>${FLY}</p></article><p class="lead">You offered to take them out. It wouldn’t hear of it.</p>`;
// How many of them it has, on its empty place in the book
const KEEPS = ["", "It has one of your hooks.", "It has two of your hooks.", "It has all three of your hooks."];
// A water's hidden kind, under the other eight. It says more as the water's page fills, and once
// its lure is in the tackle box.
function hiddenEntry(f) {
  const e = S.sp[f.id],
    l = lureFor(f),
    clue = seenIn(f.w) >= 4,
    lure = lureOwned(l);
  if (e)
    return `<h3 class="hid-rule"><span>Hidden discovery</span></h3><div class="grid"><button class="fishb hid" data-f="${f.id}"><canvas></canvas><b>${f.name}</b>${marks(f)}<span>${e.w ? "" : "New. "}${e.best} cm best${home(f.id) ? " · On display" : ""}</span></button></div>`;
  return `<h3 class="hid-rule"><span>Hidden discovery</span></h3><div class="hid-mystery"><canvas data-h="${f.id}" aria-hidden="true"></canvas><p class="letter">${f.hint}</p><dl><div><dt>Lure</dt><dd>${lure ? `<canvas data-lure="${l.id}" aria-hidden="true"></canvas>${l.name}` : "Not known"}</dd></div><div><dt>Depth</dt><dd>${clue ? `${f.d0} to ${f.d1} m` : "Not known"}</dd></div></dl><p class="${clue ? "letter" : "lead"}">${clue ? f.clue : "Sketch four kinds here for a clue."}</p></div>`;
}
// What the museum sends for hidden discoveries
const FOUND = {
  pearl: "Two kinds nobody had drawn before. The museum's painter borrowed your sketches for a week and gave them back with a tin of paint that will not keep to one colour.",
  stars: "Four hidden kinds. The museum's lamp maker pricked a lantern all over with tiny holes, one for every star she could see from the roof.",
  chest: "Six hidden kinds. Somebody found an old sea chest in the museum's stores and thought the fish might like something to hide in.",
  gold: "Dear fisher,\n\nEight kinds that were never in any book, each one found on the end of the right lure in the right water. We have given them a room of their own, with a sign over the door that says only: Look closer.\n\nThe rod is from all of us.\n\nThe Night Museum",
  celest: "Every mark on every hidden kind. Somebody at the museum sat up for three nights sewing little stars onto a length of rope.",
};
const UI = {
  open: null,
  say: "",
  sayT: 0,
  hintNow: "",
  shown: 0,
  tab: 0,
  bookAt: 0,
  bookTab: 0,
  news: null, // the message that a water is open
  // Bea's invitation. It asks once, and then waits under Letters
  invite() {
    if (reunited() && !S.lr.includes("F0")) this.show("letter", { id: "F0", fresh: true });
  },
  sail(i) {
    this.close();
    if (i >= S.open) {
      if (!canPass(i)) return;
      // No need to say it is open to someone on the way there
      if (this.news) this.news.remove();
      this.news = null;
      const mail = ferryN();
      S.coins -= fare(i);
      S.open = i + 1;
      save();
      A.win(2);
      if (ferryN() > mail) setTimeout(() => toast("There is a letter waiting for you here."), 2600);
    }
    G.fading = { to: i, p: 0 };
  },
  holding(B) {
    $("sh").textContent = "Safe in the holding tank";
    B.innerHTML = `<p>Your fish will earn tickets once it’s on display. Open Holding in the museum and choose <b>Put on display</b> when you’re ready.</p>
      <div class="lfoot"><button class="wide">View holding tank</button><button class="wide alt">Keep fishing</button></div>`;
    const [view, resume] = B.querySelectorAll("button");
    view.onclick = () => this.show("museum", HOLD);
    resume.onclick = () => this.close();
  },
  museum(B, exhibit) {
    $("bBack").hidden = true;
    this.visit = museum(
      B,
      () => {
        save();
        this.refresh();
      },
      (fish, from) => {
        A.tap();
        this.visit = null;
        this.open = "one";
        this.fid = fish;
        this.from = from;
        B.innerHTML = "";
        B.scrollTop = 0;
        this.one(B);
      },
      exhibit,
    );
  },
  tick(dt) {
    if (this.open === "museum") this.visit(performance.now());
    else if (this.open === "shop") this.gear();
    // Inside the museum the page itself says so.
    else if (!this.open && !G.landing?.show && !["title", "watch", "cross"].includes(G.mode)) {
      const star = newStars();
      if (star) {
        save();
        A.win(2);
        toast(star, 6000);
      }
    }
    // A sighting can finish the stop even if the player brings the hook up empty.
    if (G.note && G.mode === "idle" && !this.open && !G.fading) {
      const id = G.note;
      G.note = null;
      this.show("letter", { id, fresh: true });
    }
    if (G.mode === "idle" && !this.open && !G.fading) {
      if (saveFailed && !cloudReady && !this.warned) {
        this.warned = true;
        toast("This browser is not saving your progress. <b>Save a copy</b> in Settings.", 8000);
      } else if (!S.offered && canSend()) {
        S.offered = true;
        save();
        this.show("send");
      } else if (S.told < S.open && canPass(S.open)) {
        S.told = S.open;
        save();
        this.news = toast(`<b>${WATERS[S.open].name}</b> is open. See Waters to row there.`, 6000);
      } else if (this.leafed !== `${S.epoch} ${S.rev}`) {
        // Only look through the sketchbook again when something has been saved
        this.leafed = `${S.epoch} ${S.rev}`;
        const w = finished();
        let prize;
        if (reward(w)) {
          save();
          A.win(3);
          this.show("bound", w);
        } else if ((prize = hiddenPrize())) {
          save();
          A.win(3);
          this.show("hidden", prize);
        }
      }
    }
    if (this.sayT > 0) this.sayT -= dt;
    const n = S.caught,
      m = G.mode;
    let h = "";
    if (this.sayT > 0) h = this.say;
    else if (m === "idle" && !this.open && !canSignal())
      h =
        n < 3
          ? "Hold anywhere to lower your line"
          : S.rowed < 0.25
            ? "Hold an arrow to row. Bigger fish live further out"
            : "";
    else if (m === "lower")
      h = G.end
        ? LINE[S.up.line] < floorAt(G.hx)
          ? "End of your line"
          : "Close to the bottom"
        : n < 3
          ? "Let go to stop"
          : "";
    else if (
      m === "wait" &&
      n > 2 &&
      S.loc &&
      ((S.play[S.loc] || 0) < 3 || (S.loc >= CH2 && !S.sights[S.loc])) &&
      !(G.cur && G.cur.at) &&
      this.wayHint()
    )
      h = this.wayHint();
    else if (m === "wait")
      h =
        n < 3
          ? G.cur
            ? G.cur.at
              ? "A nibble. Wait for it"
              : "Something is coming to look"
            : G.end
              ? "End of your line. Wait for a fish"
              : "Wait here, or hold to go deeper"
          : !S.raised && !G.cur && !G.hold
            ? "Hold Raise to lift the hook a little"
            : G.end && G.hold
              ? LINE[S.up.line] < floorAt(G.hx)
                ? "End of your line"
                : "Close to the bottom"
              : "";
    else if (m === "bite") h = LEVELS[S.level].auto ? "A bite!" : "Tap!";
    else if (m === "reel")
      h =
        G.ten > 0.88
          ? "Too tight, let go!"
          : G.ten < 0.1 && G.slack > 0.25
            ? "Too loose, reel in!"
            : G.ph && (n < 6 || S.moves[G.ph] <= 3)
              ? {
                  run: G.hold ? "It is running. Let go" : "Let it run",
                  rush: G.hold ? "Keep reeling" : "It is swimming at you. Reel!",
                  dig:
                    G.ten < 0.45
                      ? "It is holding on. Pull steadily"
                      : G.ten > 0.78
                        ? "A little less"
                        : "Good. Keep it in the green",
                  puff: G.hold ? "It has puffed up. Let go" : "Wait for it to shrink",
                  beat: G.hold ? "It pulls in time. Let go" : "Let it pull, then reel",
                  twist: "It is twisting. Short taps",
                  leap: G.hold ? "It is leaping. Let go!" : "Let it leap",
                  shell: G.hold
                    ? "It is in its shell. Let go"
                    : "Let the line rest until it looks out",
                  ink:
                    G.ten < 0.45
                      ? "Ink! Reel gently"
                      : G.ten > 0.78
                        ? "Ink! A little less"
                        : "Ink! Keep it steady",
                }[G.ph]
              : n < 6
                ? G.ten > 0.76
                  ? "Ease off"
                  : G.hold
                    ? "Keep it in the green"
                    : "Hold to reel"
                : "";
    if (h !== this.hintNow) {
      this.hintNow = h;
      $("hint").textContent = h;
      $("hint").style.fontSize = m === "bite" ? "32px" : "";
    }
    $("nav").classList.toggle("away", m !== "idle");
    $("bot").classList.toggle("off", !(G.bottle && !G.fading && (m === "idle" || m === "wait")));
    $("ctl").classList.toggle("away", m !== "wait");
    const lamp = S.wear.hang;
    if ($("hang").hidden === !!lamp) $("hang").hidden = !lamp;
    if (lamp) {
      const here = G.hang && Math.abs(G.hang.d - G.hook) < 1.5,
        l = here ? "Take lantern" : G.hang ? "Move lantern" : "Hang lantern";
      if ($("hang").textContent !== l) $("hang").textContent = l;
    }
    // rowing, and changing lures while the line is up
    const busy = m !== "idle" || !!this.open || !!G.fading;
    $("row").classList.toggle("away", busy);
    $("lureBtn").classList.toggle("away", busy);
    this.lureButton(m);
    $("rowIn").classList.toggle("end", G.at <= 0);
    $("rowOut").classList.toggle("end", G.at >= 1);
    this.where();
    this.asking(m);
    const cr = m === "cross",
      dim = $("dim"),
      dl = cr ? "Skip" : "Dim the lantern";
    dim.classList.toggle(
      "away",
      !(cr || (m === "idle" && !this.open && !G.fading && this.sayT <= 0 && canCross())),
    );
    dim.classList.toggle("skip", cr);
    if (dim.textContent !== dl) dim.textContent = dl;
    $("signal").classList.toggle("away", !(canSignal() && !this.open && !G.fading && this.sayT <= 0));
    $("raise").classList.toggle("on", !!G.up);
    $("raise").classList.toggle("top", G.hook <= TOP + 0.05);
    if (this.shown !== S.coins) {
      const d = S.coins - this.shown;
      this.shown = Math.abs(d) < 1 ? S.coins : this.shown + d * Math.min(1, dt * 7);
      if (Math.abs(S.coins - this.shown) < 0.6) this.shown = S.coins;
      $("coinN").textContent = fmt(this.shown);
    }
  },
  // The lure on the line, under Settings, once there is more than the bare hook to choose from
  lureButton(m) {
    const b = $("lureBtn"),
      any = LURES.some(lureOwned),
      key = `${any} ${S.wear.bait || ""}`;
    if ((m !== "idle" || this.open) && $("lurePick").hidden === false) this.pickLure(false);
    if (key === this.lureKey) return;
    this.lureKey = key;
    b.hidden = !any;
    if (!any) return;
    const l = LURES.find((l) => l.id === S.wear.bait);
    b.setAttribute("aria-label", `Lure: ${l ? l.name : "bare hook"}. Change lure`);
    paintLure(b.querySelector("canvas"), l ? l.id : "hook");
  },
  // A short list of the lures already in the tackle box. Buying and reading about them is in Gear.
  pickLure(show = $("lurePick").hidden) {
    const P = $("lurePick");
    P.hidden = !show;
    $("lureBtn").setAttribute("aria-expanded", String(show));
    if (!show) return;
    const list = [{ id: "", name: "Bare hook" }, ...LURES.filter(lureOwned)];
    P.innerHTML = list
      .map(
        (l) =>
          `<button data-pick="${l.id}" aria-pressed="${(S.wear.bait || "") === l.id}"><canvas aria-hidden="true"></canvas>${l.name}</button>`,
      )
      .join("");
    P.querySelectorAll("[data-pick]").forEach((b) => {
      paintLure(b.querySelector("canvas"), b.dataset.pick || "hook");
      b.onclick = () => {
        useLure(b.dataset.pick || null);
        save();
        A.tap();
        this.pickLure(false);
        $("lureBtn").focus({ preventScroll: true });
        this.refresh();
      };
    });
    (P.querySelector("[aria-pressed=true]") || P.firstElementChild).focus({ preventScroll: true });
  },
  wayHint() {
    if (S.loc >= CH2) return wayTip();
    const u = G.rus,
      d = G.hook;
    return S.loc === 1
      ? !u
        ? ""
        : Math.abs(u.d - d) < 2.3
          ? "Beside the rustle. Hold Raise, then let go"
          : u.d < d
            ? "A rustle in the reeds above. Raise to it"
            : "A rustle in the reeds below. Go down to it"
      : G.cur
        ? ""
        : S.loc === 2
          ? G.still > 0.1
            ? "Good. Keep still"
            : "Fish are wary here. Keep the hook still"
          : S.loc === 3
            ? Math.abs(current(d)) > 0.35
              ? "The current has your hook. Bigger fish feed here"
              : "Look for moving streaks. Fish feed in the current"
            : d > 7
              ? "It is dark. Lift the hook to brighten its light"
              : "";
  },
  // the water, and how deep it is under the boat
  where() {
    const l = `${WATERS[S.loc].name}, ${Math.round(floorAt(G.hx))} m deep`;
    if (l !== this.placed) $("place").textContent = this.placed = l;
  },
  // One request from the museum's visitors, to keep in mind while fishing
  asking(m) {
    const E = $("ask"),
      out = !["idle", "lower", "wait"].includes(m) || !!G.fading,
      // Every change to the museum or the sketchbook is saved, so nothing else needs a new look
      now = `${S.epoch} ${S.rev} ${S.loc} ${S.aquarium.rank}`;
    if (!out && now !== this.wishAt) {
      this.wishAt = now;
      const met = claimable(),
        w = !met && wanted(S.loc);
      this.wish = met
        ? "<b>Request met</b><span>Claim it at the museum</span>"
        : w
          ? `<b>Wanted: ${askShort(w.ask)}</b><span>${askWhere(w.ask, w.kinds, S.loc)}</span>`
          : "";
      E.innerHTML = this.wish;
    }
    // It gives up its place to a bottle, and only opens with the line in
    E.classList.toggle("off", out || !this.wish || !$("bot").classList.contains("off"));
    E.classList.toggle("still", m !== "idle");
  },
  refresh() {
    this.where();
    document.querySelector("[data-open=museum]").classList.toggle("dot", S.aquarium.till >= 1);
    document.querySelector("[data-open=shop]").classList.toggle("dot", canUpgrade() || unseen().length > 0);
    document.querySelector("[data-open=mail]").classList.toggle("dot", unread() > 0 || canSend());
    document.querySelector("[data-open=map]").classList.toggle("dot", canPass(S.open));
    document.querySelector("[data-open=book]").classList.toggle(
      "dot",
      Object.values(S.sp).some((e) => !e.w) || unreadPages() > 0 || paleNew().length > 0,
    );
    $("prog").textContent = S.caught ? `${seen()} of ${FISH.length} fish in your book` : "";
  },
  show(k, a) {
    if (G.mode !== "idle" || G.fading) return;
    this.open = k;
    this.at = performance.now();
    if (k === "book") this.tab = S.loc;
    G.hold = false;
    this.last = document.activeElement;
    const B = $("body");
    $("bBack").hidden = true;
    B.innerHTML = "";
    B.scrollTop = 0;
    this[k](B, a);
    $("sheet").classList.add("on");
    $("veil").classList.add("on");
    A.tap();
    $("bX").focus({ preventScroll: true });
  },
  close() {
    if (!this.open) return;
    const was = this.open;
    this.visit = null;
    this.gear = null;
    this.open = null;
    G.cool = 0.2;
    $("sheet").classList.remove("on");
    $("card").classList.remove("on");
    $("veil").classList.remove("on");
    if (was === "card") {
      G.mode = "idle";
      A.tap();
    }
    this.refresh();
    applyPending();
    if (was !== "card" && this.last?.dataset?.open === "book") this.last.focus({ preventScroll: true });
    else if (document.activeElement) document.activeElement.blur();
    this.last = null;
  },
  re() {
    if (!this.open) return;
    const B = $("body"),
      y = B.scrollTop,
      k = this.open;
    B.innerHTML = "";
    this[k](B);
    B.scrollTop = y;
    this.refresh();
  },
  card(e) {
    this.open = "card";
    this.at = performance.now();
    const f = e.f,
      C = $("card"),
      first = S.caught === 1,
      total = fmt(e.pay + e.bonus),
      tags = [];
    const p = specimen(f, e.cm, e.q, e.weather);
    if (e.isNew && f.hid) tags.push("Hidden discovery");
    else if (e.isNew && f.myth) tags.push("A myth for your sketchbook");
    else if (e.isNew) tags.push(first ? "Your first sketch" : "New in your sketchbook");
    else if (e.litNew) tags.push("First moonlit sketch of its kind");
    if (e.trophy) tags.push("First trophy of its kind");
    else if (e.rec && !tags.length) tags.push("Your largest yet");
    if (e.ate) tags.push(`It ate your ${e.ate}`);
    if (e.postcard) tags.push(`A postcard from ${WATERS[e.postcard.w].name.replace(/^The /, "the ")}`);
    if (e.guise) tags.push(`A new disguise, from ${WATERS[e.guise.w].name}`);
    if (e.cleanNew) tags.push("First clean catch of its kind");
    // What the pay includes, on one quiet line
    const extra = [
      e.clean ? "clean catch: steady hand, good read" : e.good ? "steady hand" : e.wise && "good read",
      e.bonus && (first ? `Includes ${fmt(e.bonus)} bonus coins` : `${e.bt.toLowerCase()} +${fmt(e.bonus)}`),
    ]
      .filter(Boolean)
      .join(first ? " · " : ", ");
    C.innerHTML = `
      ${first ? '<div class="first-sketch"><canvas></canvas><canvas class="ink"></canvas></div>' : "<canvas></canvas>"}
      ${tags.length ? `<p class="new">${tags.join("<br>")}</p>` : ""}
      <h2>${f.name}</h2>
      ${e.isNew ? `<p class="note">${f.note}</p>` : e.postcard || e.guise || e.tale ? `<p class="note">${(e.postcard || e.guise || e.tale).text}</p>` : ""}
      <dl>
        <div><dt>Length</dt><dd>${e.cm} cm</dd></div>
        <div><dt>Kind</dt><dd class="kind${f.hid || f.myth ? "h" : f.r}">${kindOf(f)}</dd></div>
        ${first ? "" : `<div><dt>You earned</dt><dd class="earned">+${total}</dd></div>`}
      </dl>
      ${first ? `<p class="lead">The Night Museum paid you <b class="earned">${total} coins</b>.</p>` : ""}
      ${extra ? `<p class="extra">${extra[0].toUpperCase() + extra.slice(1)}</p>` : ""}
      ${posterNote(e.star)}${catchNote(p, save)}${catchActions(p)}
      <button class="to-postcard" aria-label="Make a postcard">${CARD_ICON}Postcard</button>`;
    C.scrollTop = 0;
    C.classList.add("on");
    $("veil").classList.add("on");
    const at = this.at,
      fish = C.querySelector("canvas");
    if (first) {
      const ink = C.querySelector(".ink");
      firstSketch(ink, f);
      if (!calm) {
        paintInto(fish, f, true);
        ink.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }], {
          delay: 500, duration: 950, easing: "ease-in-out", fill: "backwards",
        });
      }
    } else swimInto(fish, f, () => this.open === "card" && this.at === at);
    let ready = tapGuard(350);
    const finish = () => {
      const full = !S.full && complete(),
        full2 = !S.full2 && complete(true);
      this.close();
      if (full) {
        S.full = true;
        save();
        this.show("full");
      } else if (full2) {
        S.full2 = true;
        save();
        this.show("chart", true);
      }
    };
    const release = C.querySelector("button");
    release.onclick = () => {
      if (ready()) finish();
    };
    // Something else in the card's place for a while. Going back brings the same card back.
    const aside = (from) => {
      const original = [...C.children],
        back = () => {
          C.replaceChildren(...original);
          ready = tapGuard(350);
          from.focus();
          this.cancelCatch = null;
        };
      this.cancelCatch = back;
      return back;
    };
    const post = C.querySelector(".to-postcard");
    post.onclick = () => {
      if (!ready()) return;
      A.tap();
      const back = aside(post);
      C.innerHTML = `<div class="picker-head"><button class="picker-back" aria-label="Back to catch">‹ Catch</button><h3>Postcard</h3></div><div class="postcard"></div>`;
      C.scrollTop = 0;
      const b = C.querySelector(".picker-back");
      b.onclick = back;
      b.focus({ preventScroll: true });
      const card = { ...e, trophy: e.cm >= trophyCm(f) };
      showPostcard(C.querySelector(".postcard"), () => catchPostcard(card), f.name);
    };
    if (unlocked()) {
      const kept = (i) => {
        this.cancelCatch = null;
        save();
        finish();
        if (i === HOLD && !this.open && firstTime("holding", save)) {
          this.show("holding");
          return;
        }
        toast(`Moved to <b>${tankName(i)}</b>`);
      };
      const choose = () => {
        if (!ready()) return;
        chooseTank(C, p, kept, aside(release));
      };
      const picker = C.querySelector("#chooseHome"),
        quick = C.querySelector("[data-keep]");
      if (picker) picker.onclick = choose;
      if (quick) quick.onclick = () => {
        if (!ready()) return;
        const i = +quick.dataset.keep;
        if (keep(p, i)) kept(i);
        else choose();
      };
    }
    this.refresh();
  },
  // something other than a fish
  find(e) {
    this.open = "card";
    this.at = performance.now();
    const C = $("card"),
      purse = e.f.id === "r_coins",
      to = reunited() ? "Ansel" : "the museum";
    C.innerHTML = `<canvas></canvas>${e.isNew ? `<p class="new">Found: ${e.n} of ${RELICS.length}</p>` : ""}<h2>${e.f.name}</h2><p class="note">${e.f.note}</p><dl><div><dt>${purse ? "Inside" : "The museum pays"}</dt><dd class="earned">+${fmt(e.pay)}</dd></div></dl>${e.gift ? `<p class="tip" style="margin:0 0 16px"><b>${e.gift}</b>That is everything the ferry lost. ${to === "Ansel" ? to : "The museum"} has sent you something. It is with your boat things, under Gear.</p>` : ""}<div class="foot"><button class="wide">${purse ? "Pocket them" : `Send it to ${to}`}</button></div>`;
    C.classList.add("on");
    $("veil").classList.add("on");
    C.querySelector("canvas").style.cssText = "";
    paintRelic(C.querySelector("canvas"), e.f.id, true);
    const t0 = performance.now();
    C.querySelector("button").onclick = () => {
      if (performance.now() - t0 < 350) return;
      this.close();
    };
    this.refresh();
  },
  leaveBook(B, page) {
    this.bookTab = this.tab;
    this.bookAt = B.scrollTop;
    this.open = page;
    B.scrollTop = 0;
    this[page](B, true); // first visit, as opposed to changing tabs or coming back
  },
  returnToBook(B, selector) {
    this.tab = this.bookTab;
    this.open = "book";
    this.re();
    B.scrollTop = this.bookAt;
    B.querySelector(selector).focus({ preventScroll: true });
  },
  book(B, tab) {
    $("bBack").hidden = true;
    if (tab != null) this.tab = tab;
    $("sh").textContent = "Sketchbook";
    const tabs = WATERS.slice(0, S.open).map((w, i) => [i, w.name]),
      ferry = S.open > CH2;
    if (ferry) tabs.push([99, "Finds"]);
    if (!tabs.some((t) => t[0] === this.tab)) this.tab = S.loc;
    const hn = hiddenFound();
    let h = `<p class="lead">${seen()} of ${FISH.length} fish sketched${hn ? `, and ${hn} of ${HIDDEN.length} hidden kinds` : ""}. ${S.caught} caught. ${S.aquarium.fish.length} at the museum.</p>`;
    const books =
      (paleOpen() ? inside("toMoonlit", "Moonlit Sketchbook", paleNew().length, paleSeen(), PALE.length) : "") +
      (journalOpen() ? inside("toJournal", "Night Journal", unreadPages(), written().length, PASSING.length) : "") +
      (mythsOpen() ? inside("toMyths", "Myths", mythNew().length, myths().length, MYTHS.length) : "");
    if (books) h += `<div class="books">${books}</div>`;
    h += tabRow(tabs, this.tab);
    if (this.tab === 99) {
      const n = Object.keys(S.art).length;
      h += `<p class="lead">${n ? `${n} of ${RELICS.length} things from the old ferry. They go to the museum; you keep the drawings.` : "Things from the old ferry turn up in the weed out here. Look for a glint, stop beside it and wait."}</p><div class="grid">${RELICS.map((r) => `<div class="fishb" data-r="${r.id}"><canvas></canvas><b>${S.art[r.id] ? r.name : "Not yet found"}</b><span>${S.art[r.id] ? r.note : r.w < S.open ? `${WATERS[r.w].name}, ${r.d0} to ${r.d1}&nbsp;m` : "Further along"}</span></div>`).join("")}</div>`;
      B.innerHTML = h;
    } else {
      const L = FISH.filter((f) => f.w === this.tab);
      if (S.aquarium.serial)
        h += `<p class="lead">${L.filter((f) => home(f.id)).length} of ${L.length} on display at the museum.</p>`;
      const { coins, glass } = prize(this.tab);
      h += `<div class="tally">${progress(this.tab)
        .map((p) => `<span>${mark(p.k, p.n === p.of)}${MARKS[p.k]} <b>${p.n}/${p.of}</b></span>`)
        .join("")}</div><p class="lead">${
        S.finished.includes(this.tab)
          ? `Finished. Your ${glass.name.toLowerCase()} is with your boat things, under Gear.`
          : `Finish all three for ${fmt(coins)} coins and ${glass.name.toLowerCase()} for your lantern.`
      }</p>`;
      const clean = cleanIn(this.tab);
      h += `<div class="tally apart"><span>${mark("clean", clean === L.length)}Clean catches <b>${clean}/${L.length}</b></span><span>Just for the pleasure of it</span></div>`;
      h += `<div class="grid">${L.map((f) => {
        const e = S.sp[f.id];
        return `<button class="fishb" data-f="${f.id}"><canvas></canvas><b>${e ? f.name : "Not yet seen"}</b>${e ? marks(f) : ""}<span>${e ? (e.w ? "" : "New. ") + `${e.best} cm best${home(f.id) ? " · On display" : ""}` : f.r === 3 ? `Rises with ${WXN[WATERS[f.w].legend]}` : clueTo(f)?.short || `${f.d0} to ${f.d1} m`}</span></button>`;
      }).join("")}</div>`;
      const hf = hiddenIn(this.tab);
      h += hiddenEntry(hf);
      L.push(hf);
      B.innerHTML = h;
      B.querySelectorAll("button.fishb").forEach((b) => {
        b.onclick = () => {
          A.tap();
          this.fid = b.dataset.f;
          this.from = null;
          this.leaveBook(B, "one");
        };
      });
      let ch = false;
      L.forEach((f) => {
        const e = S.sp[f.id];
        if (e && !e.w) {
          e.w = 1;
          ch = true;
        }
      });
      if (ch) save();
    }
    this.tabs(B);
    if ($("toMoonlit"))
      $("toMoonlit").onclick = () => {
        A.tap();
        this.leaveBook(B, "moonlit");
      };
    if ($("toJournal"))
      $("toJournal").onclick = () => {
        A.tap();
        this.leaveBook(B, "journal");
      };
    if ($("toMyths"))
      $("toMyths").onclick = () => {
        A.tap();
        this.leaveBook(B, "myths");
      };
  },
  // The waters along the top of a book, with the open page's tab in view
  tabs(B) {
    B.querySelectorAll("[data-t]").forEach(
      (b) =>
        (b.onclick = () => {
          this.tab = +b.dataset.t;
          A.tap();
          this.re();
          B.querySelector("[aria-pressed=true]").focus({ preventScroll: true });
        }),
    );
    this.paintBook(B);
  },
  // On rotation, refit the pictures and the tab strip without replacing focused buttons.
  paintBook(B) {
    if (this.open === "journal") {
      B.querySelectorAll("[data-page]").forEach((cv) => paintPage(cv, cv.dataset.page, S.journal[cv.dataset.page].loc));
      B.querySelectorAll("[data-blank]").forEach((cv) => paintBlank(cv, cv.dataset.blank));
      return;
    }
    if (this.open === "myths") {
      for (const cv of B.querySelectorAll("[data-myth]")) {
        const f = BY[cv.dataset.myth];
        // The outline of the One That Got Away has your hooks in it, once it has.
        const pose = f.id === "gotaway" && !S.sp[f.id] ? { power: 0.35, turn: 0, gulp: 0, blink: 0, hooks: S.one.hooks.length } : undefined;
        paintInto(cv, f, !!S.sp[f.id], 1, 0.3, pose);
      }
      return;
    }
    if (this.open === "one" || this.open === "pale") {
      const f = BY[this.fid];
      paintInto(B.querySelector("canvas"), this.open === "pale" ? litOf(f) : f, !!S.sp[f.id]);
      B.querySelectorAll("[data-worn]").forEach((cv) => paintDisguise(cv, f, +cv.dataset.worn));
      return;
    }
    if (this.open === "book") {
      B.querySelectorAll("[data-r]").forEach((b) =>
        paintRelic(b.querySelector("canvas"), b.dataset.r, !!S.art[b.dataset.r]),
      );
      B.querySelectorAll("[data-h]").forEach((cv) => paintInto(cv, BY[cv.dataset.h], false));
      B.querySelectorAll(".hid-mystery [data-lure]").forEach((cv) => paintLure(cv, cv.dataset.lure));
      B.querySelectorAll("button.fishb").forEach((b) =>
        paintInto(b.querySelector("canvas"), BY[b.dataset.f], !!S.sp[b.dataset.f]),
      );
    } else if (this.open === "moonlit") {
      B.querySelectorAll("[data-pale]").forEach((cv) => {
        const f = BY[cv.dataset.pale],
          got = has(f, "moonlit");
        // Leave a little space for the highest fins when a wide cell is limited by its height.
        paintInto(cv, got ? litOf(f) : f, got, 0.95);
      });
    } else return;
    const T = B.querySelector(".tabs"),
      p = T.querySelector("[aria-pressed=true]");
    if (p) T.scrollLeft = p.offsetLeft - T.offsetLeft - (T.clientWidth - p.offsetWidth) / 2;
  },
  // The same fish by a paler light, in a book of their own. Legends are never in it.
  moonlit(B, first) {
    $("sh").textContent = "Moonlit Sketchbook";
    const unread = paleNew();
    if (first && unread.length) this.tab = unread[0].w;
    if (!(this.tab < S.open)) this.tab = S.loc;
    const L = PALE.filter((f) => f.w === this.tab),
      hf = hiddenIn(this.tab),
      hn = paleSeen(HIDDEN),
      n = paleSeen(L),
      entry = (f) => {
        const e = S.sp[f.id],
          art = `<canvas data-pale="${f.id}" aria-hidden="true"></canvas>`;
        if (e?.m)
          return `<button class="fishb" data-f="${f.id}">${art}<b>${f.name}</b><span>${e.mw === 0 ? '<strong class="fresh">New</strong> ' : ""}Caught ${times(e.m)}${paleHome(f.id) ? " · On display" : ""}</span></button>`;
        return `<div class="fishb blank${e ? " sketched" : ""}">${art}<b>${e ? f.name : "Not yet seen"}</b><span>${e ? (f.hid ? `Comes to the ${lureFor(f).name.toLowerCase()}` : `${f.d0} to ${f.d1} m`) : "Sketch it first"}</span></div>`;
      };
    B.innerHTML = `<p class="lead">${paleSeen()} of ${PALE.length} fish drawn by moonlight${hn ? `, and ${hn} of ${HIDDEN.length} hidden kinds` : ""}. Now and then a pale one swims by, and a message says how deep.</p>${tabRow(
      WATERS.slice(0, S.open).map((w, i) => [i, w.name, unread.some((f) => f.w === i)]),
      this.tab,
    )}<div class="tally"><span>${mark("moonlit", n === L.length)}${MARKS.moonlit} <b>${n}/${L.length}</b></span></div><div class="grid">${L.map(entry).join("")}</div>${
      S.sp[hf.id] ? `<h3 class="hid-rule"><span>Hidden discovery</span></h3><div class="grid">${entry(hf)}</div>` : ""
    }<p class="lead" style="margin:16px 0 0">Legends never come up moonlit.</p><button class="wide alt" id="toBook" style="margin-top:18px">Back to sketchbook</button>`;
    B.querySelectorAll("button.fishb").forEach(
      (b) =>
        (b.onclick = () => {
          A.tap();
          this.toPale(b.dataset.f, "moonlit");
        }),
    );
    this.tabs(B);
    pageBack($("toBook"), () => {
      A.tap();
      this.returnToBook(B, "#toMoonlit");
    });
    if (first && unread.length) {
      const next = B.querySelector(`[data-f="${unread[0].id}"]`);
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: "nearest" });
    }
  },
  // Opens a moonlit sketch from its book or from the fish's ordinary page, and goes back there after
  toPale(id, back) {
    const B = $("body");
    this.open = "pale";
    this.fid = id;
    this.paleBack = back;
    this.paleAt = B.scrollTop; // where that page had been scrolled to
    B.innerHTML = "";
    B.scrollTop = 0;
    this.pale(B);
  },
  pale(B) {
    const f = litOf(BY[this.fid]),
      e = S.sp[f.id],
      own = this.paleBack === "one";
    $("sh").textContent = f.name;
    B.innerHTML = `<canvas style="width:100%;height:190px;display:block"></canvas><p class="letter" style="margin:8px 0 14px">${f.note}</p><div class="row"><h3>Lives at</h3><p>${WATERS[f.w].name}, ${f.d0} to ${f.d1} m</p></div>${f.hid ? `<div class="row"><h3>Comes to</h3><p>${lureFor(f).name}</p></div>` : ""}<div class="row"><h3>${mark("moonlit", true)}Caught moonlit</h3><p>${times(e.m)}</p></div>${S.aquarium.serial ? `<div class="row"><h3>At the museum</h3><p>${paleHome(f.id) || "Not on display"}</p></div>` : ""}<button class="wide alt" style="margin-top:18px">${own ? `Back to ${BY[f.id].name}` : "Back to Moonlit Sketchbook"}</button>`;
    this.paintBook(B);
    pageBack(B.querySelector(".wide"), () => {
      A.tap();
      this.open = this.paleBack;
      this.re();
      B.scrollTop = this.paleAt;
      B.querySelector(own ? "#toPale" : `[data-f="${f.id}"]`).focus({ preventScroll: true });
    });
    if (e.mw === 0) {
      e.mw = 1;
      save();
      this.refresh();
    }
  },
  // What has passed the boat. The newest page comes first
  journal(B) {
    $("sh").textContent = "Night Journal";
    const got = written().sort((a, b) => S.journal[b.id].at - S.journal[a.id].at),
      left = PASSING.filter((k) => !S.journal[k.id]);
    B.innerHTML = `<p class="lead">${
      !got.length
        ? "Not everything out here is a fish. Now and then something goes by, and all there is to do is look up."
        : left.length
          ? "For things that are not fish. The museum has not asked to buy it, and it is not for sale."
          : "Every page is full. They still go by, whether anyone writes it down or not."
    }</p>${got
      .map((k) => {
        const e = S.journal[k.id],
          extra = k.more ? (e.more ? `<p>${k.more}</p>` : `<p class="nudge">${k.nudge}</p>`) : "";
        return `<article class="page"><canvas data-page="${k.id}" aria-hidden="true"></canvas><h3>${k.name}</h3><time>${WATERS[e.loc].name}, ${day(e.at)}${e.n > 1 ? `. Seen ${e.n} times` : ""}</time><p>${k.text}</p>${extra}</article>`;
      })
      .join("")}${
      left.length
        ? `${got.length ? `<h2 class="sec">Empty pages</h2>` : ""}<div class="grid">${left.map((k) => `<div class="fishb blank"><canvas data-blank="${k.id}" aria-hidden="true"></canvas><b>Not yet seen</b><span>${k.hint}</span></div>`).join("")}</div>`
        : ""
    }<button class="wide alt" style="margin-top:18px">Back to sketchbook</button>`;
    this.paintBook(B);
    pageBack(B.querySelector(".wide"), () => {
      A.tap();
      this.returnToBook(B, "#toJournal");
    });
    if (unreadPages()) {
      for (const k of got) S.journal[k.id].read = 1;
      save();
      this.refresh();
    }
  },
  // Those that belong to no water. An empty place has a question mark, and an outline once it has been met.
  myths(B) {
    $("sh").textContent = "Myths";
    const n = myths().length;
    B.innerHTML = `<p class="lead">${
      n === MYTHS.length
        ? "They still come and go as they please."
        : "Some belong to no water and care for no lure. People at the museum may have heard something."
    }</p><div class="grid">${MYTHS.map((f) => {
      const e = S.sp[f.id],
        kept = f.id === "gotaway" ? S.one.hooks.length : 0,
        known = met(f),
        art = known ? `<canvas data-myth="${f.id}" aria-hidden="true"></canvas>` : `<div class="unmet" aria-hidden="true">?</div>`;
      return e
        ? `<button class="fishb hid" data-f="${f.id}">${art}<b>${f.name}</b>${marks(f)}<span>${e.w ? "" : "New. "}${e.best} cm best${home(f.id) ? " · On display" : ""}</span></button>`
        : `<div class="fishb blank">${art}<b>${kept ? "Not yet landed" : known ? "Not yet caught" : f.hides ? "Nothing here" : "Not yet seen"}</b><span>${KEEPS[kept] || f.wants}</span></div>`;
    }).join("")}</div><button class="wide alt" id="toBook" style="margin-top:18px">Back to sketchbook</button>`;
    B.querySelectorAll("button.fishb").forEach(
      (b) =>
        (b.onclick = () => {
          A.tap();
          this.fid = b.dataset.f;
          this.from = null;
          this.open = "one";
          B.scrollTop = 0;
          this.one(B);
        }),
    );
    this.paintBook(B);
    pageBack($("toBook"), () => {
      A.tap();
      this.returnToBook(B, "#toMyths");
    });
    if (mythNew().length) {
      for (const f of myths()) S.sp[f.id].w = 1;
      save();
      this.refresh();
    }
  },
  one(B) {
    const f = BY[this.fid],
      e = S.sp[f.id],
      hint = clueTo(f);
    $("sh").textContent = e ? f.name : "Not yet seen";
    const st = e ? 1 + STUDIES.filter((n) => e.n >= n).length : 0,
      goal = (k, title, value, text) =>
        `<div class="row"><h3>${mark(k, has(f, k))}${title}</h3><p>${value}</p><p style="grid-column:1/-1">${text}</p></div>`;
    B.innerHTML = `<canvas style="width:100%;height:170px;display:block"></canvas><p class="letter" style="margin:8px 0 14px">${e ? f.note : f.r === 3 ? `Something large. It rises with ${WXN[WATERS[f.w].legend]}.` : hint?.clue || "Only an outline so far."}</p>${hint && f.r === 3 ? `<p class="letter" style="margin:0 0 14px">${hint.clue}</p>` : ""}
  <div class="row"><h3>Lives at</h3><p>${livesAt(f)}</p></div><div class="row"><h3>Kind</h3><p>${kindOf(f)}</p></div>${f.hid ? `<div class="row"><h3>Comes to</h3><p>${lureFor(f).name}</p></div>` : ""}${e ? `<div class="row"><h3>On the line</h3><p style="grid-column:1/-1">${styleOf(f).t}${["", " Leaps near the boat. Let go until it is back in the water.", " Leaps twice near the boat. Let go until it is back in the water."][leapsOf(f)]}${LEVELS[S.level].wild && f.r > 1 ? " On Hard it mixes up its moves, and finds a second wind near the boat." : ""}</p></div>${S.aquarium.serial ? `<div class="row"><h3>At the museum</h3><p>${home(f.id) || "Not on display"}</p></div>` : ""}${goal("studied", "Studies", `${st} of 3`, st === 3 ? `Caught ${e.n} times. You know this one well.` : `Caught ${e.n} ${e.n === 1 ? "time" : "times"}. Next study at ${STUDIES[st - 1]}, with a coin bonus.`)}${goal("trophy", "Largest", `${e.best} cm`, has(f, "trophy") ? "A trophy." : `A trophy is ${trophyCm(f)} cm or longer. ${st > 1 ? "You know where to look for the big ones now." : "The big ones are easier to find after the second study."}`)}${f.id === "gotaway" ? `<div class="row"><h3>As they tell it</h3><p>${told()}</p></div>` : ""}${goal("clean", CLEAN, e.c ? `${fmt(e.c)} ${e.c === 1 ? "time" : "times"}` : "Not yet", "Keep the line in the green and answer its moves, all the way in. It has to put up a fight first.")}${f.r < 3 && !f.myth && !e.m ? goal("moonlit", "Moonlit", "Not yet", S.open > 2 ? (f.hid ? `Now and then a pale one swims by, if the ${lureFor(f).name.toLowerCase()} is on the line.` : "Now and then a pale one swims by. A message says how deep.") : `Pale ones are seen once you can reach ${WATERS[2].name}.`) : ""}` : ""}${e && e.m ? `<div class="row"><h3>${mark("moonlit", true)}Moonlit</h3><button class="buy alt" id="toPale">See the sketch</button><p style="grid-column:1/-1">Caught ${times(e.m)}. It is in your Moonlit Sketchbook.</p></div>` : ""}${e && f.id === "traveller" ? postcards() : ""}${e && f.id === "nothing" ? disguises() : ""}${e && f.id === "gotaway" ? hooks() : ""}<button class="wide alt" style="margin-top:18px">${this.from != null ? "Back to the museum" : f.myth ? "Back to myths" : "Back to sketchbook"}</button>`;
    this.paintBook(B);
    if (e && e.m)
      $("toPale").onclick = () => {
        A.tap();
        this.toPale(f.id, "one");
      };
    pageBack(B.querySelector(".wide"), () => {
      A.tap();
      if (this.from != null) {
        this.open = "museum";
        B.scrollTop = 0;
        this.museum(B, this.from);
        this.from = null;
        return;
      }
      if (f.myth) {
        this.open = "myths";
        this.re();
        B.querySelector(`[data-f="${f.id}"]`).focus({ preventScroll: true });
        return;
      }
      this.returnToBook(B, `[data-f="${f.id}"]`);
    });
  },
  shop(B) {
    this.gear = shop(B, () => this.refresh());
  },
  map(B) {
    $("sh").textContent = "Waters";
    const next = WATERS[S.open],
      n = seen(),
      // Something in one of the pictures blinks.
      eye = hideout(save),
      view = (i) =>
        `<div class="view" aria-hidden="true"><canvas class="place" data-place="${i}"></canvas>${i === eye ? `<i class="peep" data-w="${i}"></i>` : ""}</div>`;
    B.innerHTML =
      (next
        ? `<p class="lead">Fill your sketchbook to reach new waters. You have ${n} of ${FISH.length} fish and ${fmt(S.coins)} coins.</p>`
        : "") +
      WATERS.map((w, i) => {
        if (i > S.open)
          return `<div class="row"><div><h3>${w.name}</h3><p>After ${WATERS[i - 1].name}</p></div></div>`;
        const here = i === S.loc;
        if (i < S.open) {
          const hint =
            i === 7 && ferryN() > 7 && !S.cross ? "Bring in the line and dim your lantern." : w.play;
          return `<div class="row">${view(i)}<div><h3>${w.name}</h3><p>${w.text}</p>${hint ? `<p style="color:var(--ink)">${hint}</p>` : ""}${S.sights[i] === 1 ? `<p><i>${SIGHT[i][1]}</i></p>` : ""}<p>${seenIn(i)} of 8 sketched, ${w.floor} m deep</p></div><button class="buy ${here ? "" : "alt"}" ${here ? "disabled" : `data-s="${i}"`}>${here ? "You are here" : "Row there"}</button></div>`;
        }
        const cost = fare(i),
          state = !charted(i)
            ? `Needs ${w.need} fish in your book. You have ${n}.`
            : `${w.floor} m deep${cost ? "" : ". Bea's ticket covers the fare."}`;
        return `<div class="row" id="next">${view(i)}<div><h3>${w.name}</h3><p>${w.text}</p><p>${state}</p></div><button class="buy" data-s="${i}" ${canPass(i) ? "" : "disabled"}>${cost ? fmt(cost) : "Row there"}</button></div>`;
      }).join("") +
      (S.full2
        ? `<button class="wide alt" id="ch" style="margin-top:16px">Look at the route chart</button>`
        : "");
    B.querySelectorAll("[data-place]").forEach((cv) => {
      const i = +cv.dataset.place;
      paintPlace(cv, i, { wear: i === S.loc && S.wear, far: i === S.open && !canPass(i) });
    });
    // Further along, the next water starts below the fold.
    if (next) {
      const below = $("next").getBoundingClientRect().bottom - B.getBoundingClientRect().bottom;
      if (below > 0) B.scrollTop = below + 16;
    }
    B.querySelectorAll("[data-s]").forEach((b) => (b.onclick = () => this.sail(+b.dataset.s)));
    if ($("ch"))
      $("ch").onclick = () => {
        A.tap();
        this.open = "chart";
        B.innerHTML = "";
        B.scrollTop = 0;
        this.chart(B);
      };
  },
  // A water whose pages are finished
  bound(B, w) {
    const { coins, glass } = prize(w),
      legend = FISH.find((f) => f.w === w && f.r === 3);
    $("sh").textContent = `${WATERS[w].name}, finished`;
    B.innerHTML = `<p class="letter">Every kind from ${WATERS[w].name}, studied three times over. A trophy of each, and all but ${legend.name.replace(/^The /, "the ")} by moonlight.\n\nThe museum has bound the pages into a book of their own. There was a little coloured glass left over from the cover.</p><p class="tip"><b>${glass.name}, and ${fmt(coins)} coins</b>${glass.text} It is with your boat things, under Gear.</p><div class="lfoot"><button class="wide alt">Later</button><button class="wide">Use it now</button></div>`;
    const [later, use] = B.querySelectorAll("button");
    later.onclick = () => this.close();
    use.onclick = () => {
      S.wear.lamp = glass.id;
      save();
      this.close();
    };
  },
  hidden(B, d) {
    const id = d.chest ? "chest" : d.id;
    $("sh").textContent = d.hidden === 8 ? "Look closer" : "Hidden discoveries";
    B.innerHTML = `<p class="letter">${FOUND[id]}</p><p class="tip"><b>${d.name}</b>${d.text}${d.chest ? "" : " It is with your boat things, under Gear."}</p><div class="lfoot">${d.chest ? '<button class="wide">Back to the water</button>' : '<button class="wide alt">Later</button><button class="wide">Use it now</button>'}</div>`;
    const [later, use] = B.querySelectorAll("button");
    later.onclick = () => this.close();
    if (use)
      use.onclick = () => {
        S.wear[d.slot] = d.id;
        save();
        this.close();
      };
  },
  full(B) {
    $("sh").textContent = "The first five waters";
    B.innerHTML = `<p class="letter">All forty kinds from Lantern Cove to The Long Deep, drawn from life.\n\nYour pages hang in the long room by the window, where the lamps are kept low. People stand there longer than they mean to.\n\nThe water is still here whenever you like.</p><button class="wide" style="margin-top:20px">Back to the water</button>`;
    B.querySelector("button").onclick = () => this.close();
  },
  chart(B, first) {
    $("sh").textContent = "The route chart";
    B.innerHTML = `<p class="letter" style="margin-bottom:14px">${first ? `All twenty-four, from the smallest window to the one who goes in front.\n\n${reunited() ? "Ansel drew this for you. Bea did the lettering, and says the crooked bits are the sea." : "The keeper of the Night Museum drew this for you, and says the crooked bits are the sea."}` : reunited() ? "Drawn by Ansel, lettered by Bea." : "Drawn for you by the keeper of the Night Museum."}</p><canvas id="chart" role="img" aria-label="A map of the ferry's three stops, with every creature you sketched along the way" style="width:100%;height:470px;display:block;border-radius:6px 9px 5px 8px"></canvas><button class="wide" style="margin-top:20px">Back to the water</button>`;
    chart($("chart"));
    B.querySelector("button").onclick = () => this.close();
  },
  letter(B, o) {
    if (o) this.lt = o;
    const { id, fresh } = this.lt,
      L = ITEM(id),
      mus = id[0] === "M" || id === "E0" || L.from === "a",
      go = L.go && canPass(L.go) && !fare(L.go) ? L.go : 0,
      F = found(),
      nx = F[F.indexOf(id) + 1],
      g = L.gift && [...DECOR, ...LURES].find((d) => d.id === L.gift),
      tf = L.tip && BY[L.tip];
    $("sh").textContent = L.t;
    let caption;
    if (id[0] === "L") {
      const to = id === "L14" ? "whoever finds the boat" : "her brother";
      caption = `Bottle ${Number(id.slice(1)) + 1} · Bea to ${to}`;
    } else if (L.from) caption = `From ${L.from === "a" ? "Ansel" : "Bea"} to you`;
    else if (id[0] === "M") caption = "From the Night Museum to you";
    else caption = id === "E0" ? "From Ansel to you" : "From Bea and Ansel to you";
    B.innerHTML = `<p class="lead">${caption}</p>
      <div class="ltr${mus ? " mus" : ""}"><canvas></canvas><p></p></div>
      ${id === "L0" && !S.lr.includes(id) ? '<p class="glance">You glance at the wet seat beside you.</p>' : ""}
      ${g ? `<p class="tip"><b>Tucked inside: ${g.name}</b>${g.slot === "bait" ? `${g.note} It is with your tackle, under Gear.` : "It is with your boat things, under Gear."}</p>` : ""}
      ${tf ? `<p class="tip"><b>Worth remembering</b>${tf.name} rises with ${WXN[WATERS[tf.w].legend]}${HABITS[tf.id] && !S.sp[tf.id] ? "" : `, at ${tf.d0} to ${tf.d1} m`} in ${WATERS[tf.w].name}.</p>` : ""}
      ${L.go ? `<p class="tip"><b>${L.go === CH2 ? "Tucked inside: a ferry ticket" : "The next stop"}</b>${L.go === CH2 && S.ticket === "refund" ? `You already know the way to ${WATERS[CH2].name}, so your fare of ${fmt(WATERS[CH2].cost)} coins has been paid back.` : `${WATERS[L.go].name}. ${go ? "The passage is paid. You can also find it under Waters." : "It is under Waters."}`}</p>` : ""}
      <div class="lfoot">${go ? `<button class="wide alt" data-x="${fresh ? "keep" : "back"}">${fresh ? "Later" : "All letters"}</button><button class="wide" data-x="go">Row there</button>` : fresh ? `<button class="wide" data-x="keep">Keep the letter</button>` : `<button class="wide alt" data-x="back">All letters</button>${nx ? `<button class="wide" data-x="next">Next</button>` : ""}`}</div>`;
    B.querySelector(".ltr p").textContent = L.x;
    doodle(B.querySelector(".ltr canvas"), L.pic);
    const read = () => {
      if (!S.lr.includes(id)) {
        S.lr.push(id);
        save();
      }
    };
    if (!fresh) read();
    B.querySelectorAll("[data-x]").forEach(
      (b) =>
        (b.onclick = () => {
          read();
          A.tap();
          if (b.dataset.x === "go") this.sail(go);
          else if (b.dataset.x === "keep") {
            this.close();
            if (id === "E1") this.invite();
            else if (id === "F0" && ferryN() > 1)
              toast("More has come from Bea and Ansel. See Letters.");
            else if (id === "L14" && !S.sp.twin) toast("Bea has one favour to ask. See Letters.");
          } else if (b.dataset.x === "next") {
            this.at = performance.now();
            B.innerHTML = "";
            B.scrollTop = 0;
            this.letter(B, { id: nx });
          } else {
            this.open = "mail";
            B.innerHTML = "";
            B.scrollTop = 0;
            this.mail(B);
          }
        }),
    );
  },
  mail(B) {
    $("sh").textContent = "Letters";
    const F = found(),
      N = S.letters,
      row = (id) =>
        `<button class="lrow" data-l="${id}">${ITEM(id).t}<span class="${S.lr.includes(id) ? "" : "n"}">${S.lr.includes(id) ? (id[0] === "M" ? "Museum" : ITEM(id).from ? (ITEM(id).from === "a" ? "Ansel" : "Bea") : "Read") : "New"}</span></button>`;
    let summary;
    if (!N)
      summary = "Bottles drift past the boat now and then. Pick one up to see what is inside.";
    else if (S.sent > 2) summary = "All the letters, and how they ended.";
    else {
      const story =
        N < 3
          ? "Bea wrote to her little brother, A., to say she was sorry."
          : "Bea wrote these letters while searching for the second moon her brother saw as a boy.";
      summary = `${story} You've found ${N} of her 15 bottles.`;
    }
    let h = "";
    if (reunited()) {
      const n = ferryN();
      h +=
        `<h2 class="sec" style="margin-top:0">The Last Ferry</h2>` +
        F.filter((i) => i[0] === "F")
          .reverse()
          .map(row)
          .join("");
      if (n < FERRY.length)
        h = h.replace("</h2>", `</h2><div class="lrow">Next letter: ${FERRY[n].hint}</div>`);
      h += `<h2 class="sec">The second moon</h2>`;
    }
    h += `<p class="lead">${summary}</p>`;
    if (S.sent > 1)
      h +=
        `<h2 class="sec" style="margin-top:0">After</h2>` +
        F.filter((i) => i[0] === "E")
          .map(row)
          .join("") +
        (S.sent === 2 ? '<div class="lrow">One more is on its way</div>' : "");
    else if (S.sent === 1)
      h += `<p class="tip" style="margin:0 0 8px"><b>Your parcel is on its way</b>Keep an eye on the water for an answer.</p>`;
    else if (N >= 15) {
      const ready = canSend();
      const hint = ready
        ? "You have every letter, and you have drawn the second moon. He should see them."
        : !S.sp.twin
          ? "Sketch The Moon's Twin. It rises with falling stars, at 50 to 71 m in The Long Deep."
          : S.mus === 0
            ? "The museum will write after each of your next two catches."
            : "Catch one more fish first. The museum has something to tell you.";
      h += `<div class="tip" style="margin:0 0 8px"><b>For her brother</b>${hint}${ready ? '<button class="wide" id="send" style="margin-top:12px">Send them to the museum</button>' : ""}</div>`;
    }
    WATERS.slice(0, CH2).forEach((w, c) => {
      if (c >= S.open) {
        if (c === S.open)
          h += `<h2 class="sec">${w.name}</h2><div class="lrow">Three more, once you row there</div>`;
        return;
      }
      h += `<h2 class="sec">${w.name}</h2>`;
      for (let i = c * 3; i < c * 3 + 3; i++) {
        h += i < N ? row("L" + i) : `<div class="lrow">Still adrift</div>`;
        NOTE_AT.forEach((n, k) => {
          if (n === i + 1 && N >= n)
            h +=
              S.mus > k
                ? row("M" + k)
                : `<div class="lrow">The museum may write after your next catch</div>`;
        });
      }
    });
    if (N >= NOTE_AT[0]) {
      h += `<div class="mcard"><p>The Night Museum buys sketches of fish. All kinds welcome.</p>`;
      if (N >= NOTE_AT[1])
        h += `<p>${S.sent > 1 ? "A second moon. Received, with thanks." : "<s>A second moon, if there is such a thing</s>"}</p>`;
      h += `<p>A., Night Keeper</p></div>`;
    }
    B.innerHTML = h;
    B.querySelectorAll("[data-l]").forEach(
      (b) =>
        (b.onclick = () => {
          A.tap();
          this.open = "letter";
          this.at = performance.now();
          B.innerHTML = "";
          B.scrollTop = 0;
          this.letter(B, { id: b.dataset.l });
        }),
    );
    const sd = B.querySelector("#send");
    if (sd)
      sd.onclick = () => {
        if (this.post()) this.re();
      };
  },
  post() {
    if (!canSend()) return false;
    S.sent = 1;
    G.bottle = null;
    G.bottleT = 20;
    save();
    A.win(3);
    return true;
  },
  // Offered once, as soon as the parcel is ready. After that it waits under Letters
  send(B) {
    $("sh").textContent = "For her brother";
    B.innerHTML = `<p class="letter">You have every one of Bea's letters, and you have drawn the second moon.\n\nHe should see them.</p><div class="lfoot"><button class="wide alt" id="later">Later</button><button class="wide" id="send">Send them to the museum</button></div>`;
    $("later").onclick = () => {
      A.tap();
      this.close();
      toast("They are under Letters when you are ready.");
    };
    $("send").onclick = () => {
      const sent = this.post();
      this.close();
      if (sent) toast("Your parcel is on its way. Keep an eye on the water for an answer.", 6000);
    };
  },
  set(B) {
    $("sh").textContent = "Settings";
    const row = (k, n, p) =>
      `<div class="row"><div><h3 id="l-${k}">${n}</h3><p>${p}</p></div><button class="sw" role="switch" aria-labelledby="l-${k}" aria-checked="${!!S[k]}" data-s="${k}"></button></div>`;
    B.innerHTML =
      row("sound", "Sound", "Water, fish and music") +
      row("music", "Music", "A slow tune for each water") +
      `<div class="row"><h3 id="l-vol">Music volume</h3><input type="range" id="vol" min="5" max="100" value="${Math.round(S.vol * 100)}" aria-labelledby="l-vol"></div>` +
      (navigator.vibrate ? row("vibrate", "Vibration", "Bites and pulls. Your phone must not be on silent.") : "") +
      `<div class="row pick"><div><h3 id="l-level">Difficulty</h3><p id="lvT" aria-live="polite">${LEVELS[S.level].text}</p></div><div class="tabs" role="group" aria-labelledby="l-level">${Object.entries(
        LEVELS,
      )
        .map(
          ([k, l]) => `<button data-level="${k}" aria-pressed="${k === S.level}">${l.name}</button>`,
        )
        .join("")}</div></div>` +
      (cloudReady
        ? `<p class="lead" style="margin:16px 0">Your progress is saved to your account.</p>`
        : `<div class="backup"><h3>Backup</h3><p class="lead">${saveFailed ? "This browser is not saving your progress. Save a copy before you leave." : "Your progress is saved in this browser only. Save a copy to keep it safe or move it to another device."}</p><div id="bk"><button class="wide alt" id="bkS">Save a copy</button><button class="wide alt" id="bkR">Restore a copy</button><input type="file" id="bkF" accept=".json,application/json" hidden></div><p id="bkT" role="status"></p></div>`) +
      `<div class="row"><div><h3>The opening</h3><p>How you came by the boat</p></div><button class="buy alt" id="story">Watch</button></div>` +
      `<p style="margin-bottom:16px"><claude-share></claude-share></p><div id="rs"><button class="wide alt">Start over</button></div>`;
    B.querySelectorAll("[data-s]").forEach(
      (b) =>
        (b.onclick = () => {
          const k = b.dataset.s;
          S[k] = !S[k];
          b.setAttribute("aria-checked", S[k]);
          A.apply();
          save();
          A.tap();
          if (k === "vibrate") buzz(100);
        }),
    );
    const levels = B.querySelectorAll("[data-level]");
    levels.forEach(
      (b) =>
        (b.onclick = () => {
          S.level = b.dataset.level;
          levels.forEach((o) => o.setAttribute("aria-pressed", o === b));
          $("lvT").textContent = LEVELS[S.level].text;
          save();
          A.tap();
        }),
    );
    $("vol").oninput = (e) => {
      S.vol = e.target.value / 100;
      A.apply();
    };
    $("vol").onchange = () => save();
    if (!cloudReady) this.backup();
    $("story").onclick = () => {
      this.close();
      tell();
    };
    $("rs").firstChild.onclick = () => {
      $("rs").innerHTML =
        `<p style="margin-bottom:10px;font-weight:700">This clears your sketchbook, aquarium, coins and gear. It cannot be undone.</p><button class="wide" id="rY" style="background:#a33d3a">Clear everything</button><button class="wide alt" id="rN" style="margin-top:10px">Keep my progress</button>`;
      $("rN").onclick = () => this.re();
      $("rY").onclick = () => {
        const o = S;
        resetSave();
        S.epoch = o.epoch + 1;
        S.rev = 1;
        S.sound = o.sound;
        S.vibrate = o.vibrate;
        S.music = o.music;
        S.vol = o.vol;
        S.level = o.level;
        save();
        pushCloud(true);
        this.close();
        enterWater(0);
        this.shown = -1;
        this.tab = 0;
      };
    };
  },
  backup() {
    const say = (t) => ($("bkT").textContent = t);
    $("bkS").onclick = async () => {
      A.tap();
      const name = await saveCopy();
      if (name && $("bkT")) say(`Look for ${name} in your downloads.`);
    };
    $("bkR").onclick = () => {
      A.tap();
      $("bkF").click();
    };
    $("bkF").onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      e.target.value = ""; // so the same file can be picked again
      const copy = unpack(await file.text().catch(() => ""));
      if (this.open !== "set" || !$("bkF")) return;
      if (!copy) return say("That file is not a copy of Night Fishing, or it is damaged.");
      const about = (o) =>
        `${Object.keys(o.sp || {}).length} of ${FISH.length} fish and ${fmt(o.coins || 0)} coins`;
      say("");
      $("bk").innerHTML =
        `<p><b>Copy from ${new Date(copy.saved).toLocaleDateString()}:</b> ${about(copy.save)}.</p><p><b>Now:</b> ${about(S)}.</p><p>Restoring replaces everything in this game. It cannot be undone.</p><button class="wide" id="bkY">Restore this copy</button><button class="wide alt" id="bkN">Keep my progress</button>`;
      $("bkN").focus();
      $("bkN").onclick = () => this.re();
      $("bkY").onclick = () => {
        restore(copy.save);
        this.close();
        this.shown = -1;
        this.tab = S.loc;
        toast("Your copy is restored.");
      };
    };
  },
};

export { toast, UI };

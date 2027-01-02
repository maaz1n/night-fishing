import { shop, canUpgrade } from "./gear.js";
import { unseen, lureFor, hiddenPrize, useLure, owned as lureOwned, paintLure } from "./lures.js";
import { clueTo, HABITS } from "./habits.js";
import { dayOpen } from "./daylight.js";
import { museum, posterNote, catchNote, catchActions, chooseTank, firstTime } from "./museum.js";
import { HOLD, keep, specimen, unlocked, tankName, newStars, claimable, wanted, askedFor } from "./aquarium.js";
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
  FERRY_STOPS,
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
  DISCOVERIES,
  MYTHS,
  LURES,
} from "./data.js";
import { RELICS } from "./relics.js";
import { S, G, journeyGifts, resetSave } from "./state.js";
import { cloudReady, saveFailed, save, restore, pushCloud, applyPending } from "./save.js";
import { saveCopy, unpack } from "./backup.js";
import { $, calm, fmt, seen, seenIn, complete, tapGuard } from "./util.js";
import { A, buzz } from "./audio.js";
import { paintInto, swimInto } from "./fish.js";
import { firstSketch } from "./sketches.js";
import { enterWater, floorAt } from "./scene.js";
import { TOP, current } from "./game.js";
import { SIGHT, fare, charted, canPass, wayTip, findTip, canCross, crossingReady } from "./voyage.js";
import { PASSING, written, journalOpen, unreadPages, canSignal } from "./passing.js";
import { paintBlank } from "./passing-art.js";
import { bookmark, lantern } from "./book-art.js";
import { sketch } from "./journal-art.js";
import { CARD_ICON, showPostcard } from "./postcard.js";
import { catchPostcard } from "./postcard-art.js";
import { tell, chapters, homecoming } from "./intro.js";
import { ALL_CARDS, ALL_WORN, CARDS, FLY, HIDEOUTS, WORN, cards, hideout, met, myths, mythNew, mythsOpen, told, turnOf, worn } from "./myths.js";
import { paintDisguise } from "./hiding.js";
import { chart, paintRelic } from "./voyage-art.js";
import { paintPlace } from "./skies.js";

/* ---------- Interface ---------- */
const CROSSING = FERRY_STOPS.at(-1);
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
// Keep the count visible even when there are unread pages.
function inside(id, name, label, art, fresh, n, of) {
  return `<button id="${id}" class="bookmark${fresh ? " dot" : ""}" aria-label="${name}, ${n} of ${of}${fresh ? ", new" : ""}">${art}<b>${label}</b><small>${n} / ${of}</small></button>`;
}

function waterProgress(w, fish, open) {
  const tallies = progress(w),
    earned = tallies.reduce((sum, p) => sum + p.n, 0),
    total = tallies.reduce((sum, p) => sum + p.of, 0),
    { coins, glass } = prize(w),
    line = (icon, name, n, of) =>
      `<div>${icon ? mark(icon, n === of) : ""}${name}<b>${n} / ${of}</b></div>`;
  return `<details class="water-progress"${open ? " open" : ""}>
    <summary>${lantern}<b>Water progress</b><span>${earned} / ${total}</span></summary>
    <p>${WATERS[w].text}${WATERS[w].play ? " " + WATERS[w].play : ""}</p>
    ${S.sights[w] === 1 && SIGHT[w] ? `<p><i>${SIGHT[w][1]}</i></p>` : ""}
    ${tallies.map((p) => line(p.k, MARKS[p.k], p.n, p.of)).join("")}
    <p>${S.finished.includes(w)
      ? `Finished. Your ${glass.name.toLowerCase()} is with your boat things, under Gear.`
      : `Earn all ${total} marks for ${fmt(coins)} coins and ${glass.name.toLowerCase()} for your lantern.`}</p>
    ${line("clean", "Clean catches · optional", cleanIn(w), fish.length)}
    ${line(null, "Discoveries · all waters", DISCOVERIES.filter((f) => S.sp[f.id]).length, DISCOVERIES.length)}
    ${S.aquarium.serial ? line(null, "On display at the museum", fish.filter((f) => home(f.id)).length, fish.length) : ""}
  </details>`;
}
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
const kindOf = (f) => (f.hid ? "Discovery" : f.myth ? "Myth" : RAR[f.r]);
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
// A bare-hook clue appears only after the first discovery in its water.
const discoveriesIn = (w) => DISCOVERIES.filter((f) => f.w === w && (!f.day || dayOpen(f)));
function discoverySection(fish, entry) {
  if (!fish.length) return "";
  return `<h3 class="hid-rule"><span>Discoveries</span></h3><div class="grid">${fish.map(entry).join("")}</div>`;
}
function discoveryClue(f) {
  const l = lureFor(f),
    clue = f.day || seenIn(f.w) >= 4,
    lure = f.day || lureOwned(l);
  return `<div class="hid-mystery"><canvas data-h="${f.id}" aria-hidden="true"></canvas><p class="prose">${f.hint}</p><dl><div><dt>Lure</dt><dd>${lure ? `<canvas data-lure="${l.id}" aria-hidden="true"></canvas>${l.name}` : "Not known"}</dd></div><div><dt>Depth</dt><dd>${clue ? `${f.d0} to ${f.d1} m` : "Not known"}</dd></div></dl><p class="${clue ? "prose" : "lead"}">${clue ? f.clue : "Sketch four kinds here for a clue."}</p></div>`;
}
// What the museum sends for hidden discoveries
const FOUND = {
  pearl: "Two kinds nobody had drawn before. The museum's painter borrowed your sketches for a week and gave them back with a tin of paint that will not keep to one colour.",
  stars: "Four discoveries with lures. The museum's lamp maker pricked a lantern all over with tiny holes, one for every star she could see from the roof.",
  chest: "Six discoveries with lures. Somebody found an old sea chest in the museum's stores and thought the fish might like something to hide in.",
  sundial: "One fish that is up too early, and one that never goes to bed. The museum had a sundial nobody could find a use for at night. Somebody thought of your sketches.",
  gold: "You made a discovery with every lure. Your sketches have a room of their own at the museum. The sign over the door says “Look closer.”",
  celest: "Every mark on all eight discoveries made with lures. Somebody at the museum sat up for three nights sewing little stars onto a length of rope.",
};
// A single line in the space between the payment and the catch actions.
function studyLine(n) {
  const target = STUDIES.find((count) => count > n);
  if (!target || n < 2 || STUDIES.includes(n)) return "";
  const name = target === STUDIES[0] ? "Second study" : "Third study";
  const dots = Array.from({ length: target }, (_, i) => i < n ? '<i class="f"></i>' : "<i></i>");
  return `<p class="study">${name} · ${n} of ${target}<span class="pips" aria-hidden="true">${dots.join("")}</span></p>`;
}

function passageProgress(next) {
  if (canPass(S.open)) return "Ready to set off";
  return `${Math.min(seen(), next.need)}/${next.need} sketches`;
}

function crossingGoals() {
  if (S.open <= CH2 || S.cross) return "";
  if (crossingReady()) return '<h2 class="sec">The crossing</h2><p class="lead">Bring in the line and dim your lantern in Aurora Sound.</p>';
  const stops = FERRY_STOPS.filter((i) => i < S.open).map((i) => {
    const w = WATERS[i], left = w.goal - seenIn(i);
    const hint = [
      left > 0 && `Sketch ${left} more ${left === 1 ? "kind" : "kinds"} here.`,
      !S.sights[i] && w.task,
    ].filter(Boolean).join(" ");
    return `<div class="row"><div><h3>${w.name}</h3><p>${hint || "Complete"}</p></div></div>`;
  });
  return `<h2 class="sec">The crossing</h2><p class="lead">Follow the lights through all three waters. Then dim your lantern in Aurora Sound so they can pass.</p>${stops.join("")}`;
}

const UI = {
  open: null,
  say: "",
  sayT: 0,
  hintNow: "",
  shown: 0,
  tab: 0,
  bookAt: 0,
  bookTab: 0,
  progressOpen: false,
  news: null, // the message that a water is open
  sail(i) {
    this.close();
    if (i < S.open) {
      G.fading = { to: i, p: 0 };
      return;
    }
    if (!canPass(i)) return;
    this.news?.remove();
    this.news = null;
    S.coins -= fare(i);
    S.open = i + 1;
    // Save the arrival before the strip. Skipping or closing halfway costs nothing extra.
    enterWater(i, true);
    const gifts = journeyGifts();
    save();
    this.refresh();
    A.win(2);
    tell(i, () => {
      for (const id of gifts) {
        const item = [...DECOR, ...LURES].find((d) => d.id === id);
        toast(`<b>${item.name}</b> unlocked in Gear.`, 6000);
      }
      toast(WATERS[i].play, 6500);
    });
  },
  // The first crossing is over, and the little fish is home
  home() {
    tell(CROSSING, () => toast("Ferry window lantern unlocked. Find it under Gear.", 6000), homecoming);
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
    if (this.open === "museum") this.visit();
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
    if (G.mode === "idle" && !this.open && !G.fading) {
      if (saveFailed && !cloudReady && !this.warned) {
        this.warned = true;
        toast("This browser is not saving your progress. <b>Save a copy</b> in Settings.", 8000);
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
        findTip() ||
        (n < 3
          ? "Hold anywhere to lower your line"
          : S.rowed < 0.25
            ? "Hold an arrow to row. Bigger fish live further out"
            : "");
    else if (m === "lower")
      h = G.end
        ? LINE[S.up.line] < floorAt(G.hx)
          ? "End of your line"
          : "Close to the bottom"
        : n < 3
          ? "Let go to stop"
          : "";
    else if (m === "wait" && !(G.cur && G.cur.at) && findTip()) h = findTip();
    else if (
      m === "wait" &&
      n > 2 &&
      S.loc &&
      ((S.play[S.loc] || 0) < 3 || (FERRY_STOPS.includes(S.loc) && !S.sights[S.loc])) &&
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
    if (FERRY_STOPS.includes(S.loc)) return wayTip();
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
            : S.loc === 4 && d > 7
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
    document.querySelector("[data-open=map]").classList.toggle("dot", canPass(S.open));
    document.querySelector("[data-open=book]").classList.toggle(
      "dot",
      Object.values(S.sp).some((e) => !e.w) || unreadPages() > 0 || paleNew().length > 0,
    );
    const next = S.caught && WATERS[S.open];
    $("nextWater").textContent = next ? next.name : "";
    $("prog").textContent = next ? passageProgress(next) : "";
  },
  show(k, a) {
    if (G.mode !== "idle" || G.fading) return;
    this.open = k;
    this.at = performance.now();
    if (k === "book") {
      this.tab = S.loc;
      this.progressOpen = false;
    }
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
    const p = specimen(f, e.cm, e.q, e.weather),
      asked = unlocked() && askedFor(p);
    if (e.isNew && f.hid) tags.push("New discovery");
    else if (e.isNew && f.myth) tags.push("A myth for your sketchbook");
    else if (e.isNew) tags.push(first ? "Your first sketch" : "New in your sketchbook");
    else if (e.litNew) tags.push("First moonlit sketch of its kind");
    if (e.trophy) tags.push("First trophy of its kind");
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
      ${first ? `<p class="lead">The Night Museum paid you <b class="earned">${total} coins</b>. Your painted feather is in Gear.</p>` : ""}
      ${extra ? `<p class="extra">${extra[0].toUpperCase() + extra.slice(1)}</p>` : ""}
      ${tags.length || asked || e.star ? "" : studyLine(e.n)}
      ${posterNote(e.star)}${catchNote(p, save, asked)}${catchActions(p)}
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
      purse = e.f.id === "r_coins";
    C.innerHTML = `<canvas></canvas>${e.isNew ? `<p class="new">Found: ${e.n} of ${RELICS.length}</p>` : ""}<h2>${e.f.name}</h2><p class="note">${e.f.note}</p><dl><div><dt>${purse ? "Inside" : "The museum pays"}</dt><dd class="earned">+${fmt(e.pay)}</dd></div></dl>${e.gift ? `<p class="tip" style="margin:0 0 16px"><b>${e.gift}</b>That is everything the ferry lost. The museum has sent you something. It is with your boat things, under Gear.</p>` : ""}<div class="foot"><button class="wide">${purse ? "Pocket them" : "Send it to the museum"}</button></div>`;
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
    let h = `<p class="book-count">${seen()} of ${FISH.length} fish sketched</p>`;
    const books =
      (paleOpen() ? inside("toMoonlit", "Moonlit Sketchbook", "Moonlit", bookmark.moonlit, paleNew().length, paleSeen(), PALE.length) : "") +
      (journalOpen() ? inside("toJournal", "Night Journal", "Journal", bookmark.journal, unreadPages(), written().length, PASSING.length) : "") +
      (mythsOpen() ? inside("toMyths", "Myths", "Myths", bookmark.myths, mythNew().length, myths().length, MYTHS.length) : "");
    if (books) h += `<div class="books">${books}</div>`;
    h += tabRow(tabs, this.tab);
    if (this.tab === 99) {
      const n = Object.keys(S.art).length;
      h += `<p class="lead">${n ? `${n} of ${RELICS.length} things from the old ferry. They go to the museum; you keep the drawings.` : "Things from the old ferry lie in the weed at the bottom out here. Look for a glint, row over it, let the line down beside it and wait."}</p><div class="grid">${RELICS.map((r) => `<div class="fishb" data-r="${r.id}"><canvas></canvas><b>${S.art[r.id] ? r.name : "Not yet found"}</b><span>${S.art[r.id] ? r.note : r.w < S.open ? `${WATERS[r.w].name}, ${r.d0} to ${r.d1}&nbsp;m` : "Further along"}</span></div>`).join("")}</div>`;
      B.innerHTML = h + crossingGoals();
    } else {
      const L = FISH.filter((f) => f.w === this.tab);
      h += waterProgress(this.tab, L, this.progressOpen);
      const entry = (f) => {
        const e = S.sp[f.id];
        if (!e && f.hid) return discoveryClue(f);
        return `<button class="fishb" data-f="${f.id}"><canvas></canvas><b>${e ? f.name : "Not yet seen"}</b>${e ? marks(f) : ""}<span>${e ? (e.w ? "" : "New. ") + `${e.best} cm best` : f.r === 3 ? `Rises with ${WXN[WATERS[f.w].legend]}` : clueTo(f)?.short || `${f.d0} to ${f.d1} m`}</span></button>`;
      };
      const discoveries = discoveriesIn(this.tab);
      h += `<div class="grid">${L.map(entry).join("")}</div>`;
      h += discoverySection(discoveries, entry);
      L.push(...discoveries);
      B.innerHTML = h;
      const details = B.querySelector(".water-progress");
      details.ontoggle = () => {
        if (details.isConnected) this.progressOpen = details.open;
      };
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
      hn = paleSeen(DISCOVERIES),
      n = paleSeen(L),
      entry = (f) => {
        const e = S.sp[f.id],
          art = `<canvas data-pale="${f.id}" aria-hidden="true"></canvas>`;
        if (e?.m)
          return `<button class="fishb" data-f="${f.id}">${art}<b>${f.name}</b><span>${e.mw === 0 ? '<strong class="fresh">New</strong> ' : ""}Caught ${times(e.m)}${paleHome(f.id) ? " · On display" : ""}</span></button>`;
        return `<div class="fishb blank${e ? " sketched" : ""}">${art}<b>${e ? f.name : "Not yet seen"}</b><span>${e ? (f.hid ? `Comes to the ${lureFor(f).name.toLowerCase()}` : `${f.d0} to ${f.d1} m`) : "Sketch it first"}</span></div>`;
      };
    B.innerHTML = `<p class="lead">${paleSeen()} of ${PALE.length} fish drawn by moonlight${hn ? `, and ${hn} of ${DISCOVERIES.length} discoveries` : ""}. Now and then a pale one swims by, and a message says how deep.</p>${tabRow(
      WATERS.slice(0, S.open).map((w, i) => [i, w.name, unread.some((f) => f.w === i)]),
      this.tab,
    )}<div class="tally"><span>${mark("moonlit", n === L.length)}${MARKS.moonlit} <b>${n}/${L.length}</b></span></div><div class="grid">${L.map(entry).join("")}</div>${
      discoverySection(discoveriesIn(this.tab).filter((f) => S.sp[f.id]), entry)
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
    B.innerHTML = `<canvas style="width:100%;height:190px;display:block"></canvas><p class="prose" style="margin:8px 0 14px">${f.note}</p><div class="row"><h3>Lives at</h3><p>${WATERS[f.w].name}, ${f.d0} to ${f.d1} m</p></div>${f.hid ? `<div class="row"><h3>Comes to</h3><p>${lureFor(f).name}</p></div>` : ""}<div class="row"><h3>${mark("moonlit", true)}Caught moonlit</h3><p>${times(e.m)}</p></div>${S.aquarium.serial ? `<div class="row"><h3>At the museum</h3><p>${paleHome(f.id) || "Not on display"}</p></div>` : ""}<button class="wide alt" style="margin-top:18px">${own ? `Back to ${BY[f.id].name}` : "Back to Moonlit Sketchbook"}</button>`;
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
    B.innerHTML = `<p class="book-count">${got.length} of ${PASSING.length} pages written</p>${got
      .map((k) => {
        const e = S.journal[k.id],
          extra = k.more ? (e.more ? `<p>${k.more}</p>` : `<p class="nudge">${k.nudge}</p>`) : "";
        return `<article class="page">${sketch(k.id)}<h3>${k.name}</h3><time>${WATERS[e.loc].name}, ${day(e.at)}${e.n > 1 ? `. Seen ${e.n} times` : ""}</time><p>${k.text}</p>${extra}</article>`;
      })
      .join("")}${
      left.length
        ? `${got.length ? `<h2 class="sec">Empty pages</h2>` : ""}<div class="grid empty-pages" aria-hidden="true">${left.map((k) => `<canvas data-blank="${k.id}"></canvas>`).join("")}</div>`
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
        ? `<button class="fishb hid" data-f="${f.id}">${art}<b>${f.name}</b>${marks(f)}<span>${e.w ? "" : "New. "}${e.best} cm best</span></button>`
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
    B.innerHTML = `<canvas style="width:100%;height:170px;display:block"></canvas><p class="prose" style="margin:8px 0 14px">${e ? f.note : f.r === 3 ? `Something large. It rises with ${WXN[WATERS[f.w].legend]}.` : hint?.clue || "Only an outline so far."}</p>${hint && f.r === 3 ? `<p class="prose" style="margin:0 0 14px">${hint.clue}</p>` : ""}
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
      // Something in one of the pictures blinks, when it is there to be found.
      eye = turnOf("nothing") ? hideout(save) : null,
      view = (i) =>
        `<div class="view" aria-hidden="true"><canvas class="place" data-place="${i}"></canvas>${i === eye ? `<i class="peep" data-w="${i}"></i>` : ""}</div>`;
    B.innerHTML =
      (next ? `<p class="lead">${n}/${FISH.length} sketched · ${fmt(S.coins)} coins</p>` : "") +
      WATERS.map((w, i) => {
        if (i > S.open)
          return `<div class="row"><div><h3>${w.name}</h3><p>After ${WATERS[i - 1].name}</p></div></div>`;
        const here = i === S.loc;
        if (i < S.open) {
          const total = FISH.filter((f) => f.w === i).length;
          return `<div class="row">${view(i)}<div><h3>${w.name}</h3><p>${seenIn(i)}/${total} sketched · ${w.floor} m</p></div><button class="buy ${here ? "" : "alt"}" ${here ? "disabled" : `data-s="${i}"`}>${here ? "You are here" : "Row there"}</button></div>`;
        }
        const cost = fare(i),
          count = !cost && charted(i) ? "Ticket" : `${Math.min(n, w.need)}/${w.need} to unlock`;
        return `<div class="row" id="next">${view(i)}<div><h3>${w.name}</h3><p>${count} · ${w.floor} m</p></div><button class="buy" data-s="${i}" ${canPass(i) ? "" : "disabled"}>${cost ? fmt(cost) : "Row there"}</button></div>`;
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
    B.innerHTML = `<p class="prose">Every kind from ${WATERS[w].name}, studied three times over. A trophy of each, and all but ${legend.name.replace(/^The /, "the ")} by moonlight.\n\nThe museum has bound the pages into a book of their own. There was a little coloured glass left over from the cover.</p><p class="tip"><b>${glass.name}, and ${fmt(coins)} coins</b>${glass.text} It is with your boat things, under Gear.</p><div class="lfoot"><button class="wide alt">Later</button><button class="wide">Use it now</button></div>`;
    const [later, use] = B.querySelectorAll("button");
    later.onclick = () => this.close();
    use.onclick = () => {
      S.wear.lamp = glass.id;
      save();
      this.close();
    };
  },
  hidden(B, d) {
    const id = d.chest ? "chest" : d.sundial ? "sundial" : d.id,
      // one for the museum, and not for the boat
      away = d.chest || d.sundial;
    $("sh").textContent = d.sundial ? "Day and night" : d.hidden === 8 ? "Look closer" : "Discoveries";
    B.innerHTML = `<p class="prose">${FOUND[id]}</p><p class="tip"><b>${d.name}</b>${d.text}${away ? "" : " It is with your boat things, under Gear."}</p><div class="lfoot">${away ? '<button class="wide">Back to the water</button>' : '<button class="wide alt">Later</button><button class="wide">Use it now</button>'}</div>`;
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
    B.innerHTML = `<p class="prose">All forty kinds from Lantern Cove to The Long Deep, drawn from life.\n\nYour pages hang in the long room by the window, where the lamps are kept low. People stand there longer than they mean to.\n\nThe water is still here whenever you like.</p><button class="wide" style="margin-top:20px">Back to the water</button>`;
    B.querySelector("button").onclick = () => this.close();
  },
  chart(B, first) {
    $("sh").textContent = "The route chart";
    B.innerHTML = `<p class="prose" style="margin-bottom:14px">${first ? "All twenty-four, from the smallest window to the one who goes in front. " : ""}Your sketches trace the old ferry route.</p><canvas id="chart" role="img" aria-label="A map of the ferry's three stops, with every creature you sketched along the way" style="width:100%;height:470px;display:block;border-radius:6px 9px 5px 8px"></canvas><button class="wide" style="margin-top:20px">Back to the water</button>`;
    chart($("chart"));
    B.querySelector("button").onclick = () => this.close();
  },
  // y: how far down Settings was, to go back to
  story(B, y = 0) {
    $("sh").textContent = "Your story";
    const back = $("bBack");
    back.hidden = false;
    back.ariaLabel = "Back to Settings";
    back.onclick = () => {
      this.show("set");
      B.scrollTop = y;
    };
    const pages = chapters.slice(0, S.open).map((page, i) => ({ page, i, place: WATERS[i].name })),
      tips = [];
    // The crossing's page keeps its place when there are waters beyond it.
    if (S.cross) pages.splice(CROSSING + 1, 0, { page: homecoming, i: CROSSING, place: "After the crossing" });
    else if (S.open > CROSSING) tips.push(`Make the crossing in ${WATERS[CROSSING].name} for another comic.`);
    if (S.open < WATERS.length) tips.push(`Unlock ${WATERS[S.open].name} for the next comic.`);
    B.innerHTML = pages.map(({ page: { title }, place }, n) =>
      `<div class="row"><div><p>${n + 1} · ${place}</p><h3>${title}</h3></div><button class="buy alt" data-story="${n}" aria-label="Replay ${title}">Replay</button></div>`,
    ).join("") + tips.map((tip) => `<p class="tip">${tip}</p>`).join("");
    B.querySelectorAll("[data-story]").forEach((button) => {
      button.onclick = () => {
        const { page, i } = pages[+button.dataset.story];
        this.close();
        tell(i, undefined, page);
      };
    });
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
      `<div class="row"><div><h3 id="l-story">Your story</h3><p>Replay any comic you have seen</p></div><button class="buy alt" id="story" aria-describedby="l-story">Open</button></div>` +
      (cloudReady
        ? `<p class="lead" style="margin:16px 0">Your progress is saved to your account.</p>`
        : `<div class="backup"><h3>Backup</h3><p class="lead">${saveFailed ? "This browser is not saving your progress. Save a copy before you leave." : "Your progress is saved in this browser only. Save a copy to keep it safe or move it to another device."}</p><div id="bk"><button class="wide alt" id="bkS">Save a copy</button><button class="wide alt" id="bkR">Restore a copy</button><input type="file" id="bkF" accept=".json,application/json" hidden></div><p id="bkT" role="status"></p></div>`) +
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
    $("story").onclick = () => this.show("story", B.scrollTop);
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

export { kindOf, toast, UI };

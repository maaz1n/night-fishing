import { museum, catchNote, catchActions, chooseTank } from "./museum.js";
import { HOLD, keep, specimen, unlocked, tankName, newStars } from "./aquarium.js";
import {
  WATERS,
  CH2,
  RAR,
  FISH,
  BY,
  litOf,
  styleOf,
  GEAR,
  LEVELS,
  LINE,
  DECOR,
  TOOLS,
  WXN,
} from "./data.js";
import { RELICS } from "./relics.js";
import { S, G, resetSave } from "./state.js";
import { cloudReady, save, pushCloud, applyPending } from "./save.js";
import { $, fmt, seen, seenIn, book, chapter2, tapGuard } from "./util.js";
import { A, buzz } from "./audio.js";
import { paintInto, swimInto } from "./fish.js";
import { ITEM, NOTE_AT, FERRY, ferryN, routeHint, found, unread, canSend, doodle } from "./letters.js";
import { enterWater, stock } from "./scene.js";
import { TOP, current } from "./game.js";
import { SIGHT, canPass, wayTip, canCross } from "./voyage.js";
import { chart, paintRelic } from "./voyage-art.js";

/* ---------- Interface ---------- */
// what the next upgrade costs. The last two of each are only sold once the ferry route is open
const steps = (k) => GEAR[k].cost.concat(chapter2() ? GEAR[k].more : []),
  price = (k) => steps(k)[S.up[k]];
function toast(html, ms = 3600) {
  const d = document.createElement("div");
  d.className = "toast";
  d.innerHTML = html;
  const T = $("toasts");
  T.append(d);
  while (T.children.length > 3) T.firstChild.remove();
  setTimeout(() => (d.style.opacity = 0), ms);
  setTimeout(() => d.remove(), ms + 600);
}
// The exhibit where a kind of fish is on display, if any
const home = (id) => {
  const p = S.aquarium.fish.find((p) => p.id === id && p.tank !== HOLD);
  return p && tankName(p.tank);
};
const UI = {
  open: null,
  say: "",
  sayT: 0,
  hintNow: "",
  shown: 0,
  tab: 0,
  back: null,
  // Bea's invitation. It asks once, and then waits under Letters
  invite() {
    if (chapter2() && !S.lr.includes("F0")) this.show("letter", { id: "F0", fresh: true });
  },
  sail(i) {
    this.close();
    if (i >= S.open) {
      S.open = i + 1;
      save();
      A.win(2);
      if (i > CH2) setTimeout(() => toast("There is a letter waiting for you here."), 2600);
    }
    G.fading = { to: i, p: 0 };
  },
  museum(B, exhibit) {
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
    // Inside the museum the page itself says so.
    else if (!this.open && !["title", "watch", "cross"].includes(G.mode)) {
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
    if (this.sayT > 0) this.sayT -= dt;
    const n = S.caught,
      m = G.mode;
    let h = "";
    if (this.sayT > 0) h = this.say;
    else if (m === "idle" && !this.open) h = n < 3 ? "Hold anywhere to lower your line" : "";
    else if (m === "lower")
      h = G.end
        ? LINE[S.up.line] < WATERS[S.loc].floor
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
              ? LINE[S.up.line] < WATERS[S.loc].floor
                ? "End of your line"
                : "Close to the bottom"
              : "";
    else if (m === "bite") h = "Tap!";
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
    const cr = m === "cross",
      dim = $("dim"),
      dl = cr ? "Skip" : "Dim the lantern";
    dim.classList.toggle(
      "away",
      !(cr || (m === "idle" && !this.open && !G.fading && this.sayT <= 0 && canCross())),
    );
    dim.classList.toggle("skip", cr);
    if (dim.textContent !== dl) dim.textContent = dl;
    $("raise").classList.toggle("on", !!G.up);
    $("raise").classList.toggle("top", G.hook <= TOP + 0.05);
    if (this.shown !== S.coins) {
      const d = S.coins - this.shown;
      this.shown = Math.abs(d) < 1 ? S.coins : this.shown + d * Math.min(1, dt * 7);
      if (Math.abs(S.coins - this.shown) < 0.6) this.shown = S.coins;
      $("coinN").textContent = fmt(this.shown);
    }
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
  refresh() {
    $("place").textContent = WATERS[S.loc].name;
    const can = Object.keys(GEAR).some((k) => S.coins >= price(k));
    document.querySelector("[data-open=museum]").classList.toggle("dot", S.aquarium.till >= 1);
    document.querySelector("[data-open=shop]").classList.toggle("dot", can);
    document.querySelector("[data-open=mail]").classList.toggle("dot", unread() > 0 || canSend());
    const w = WATERS[S.open];
    document
      .querySelector("[data-open=map]")
      .classList.toggle(
        "dot",
        S.open < CH2 ? seen() >= w.need && S.coins >= w.cost : canPass(S.open),
      );
    document.querySelector("[data-open=book]").classList.toggle(
      "dot",
      Object.values(S.sp).some((e) => !e.w),
    );
    $("prog").textContent = S.caught
      ? S.open > CH2
        ? `Chapter two: ${seen(1)} of ${book(1).length} in your book`
        : `${seen()} of ${book().length} fish in your book`
      : "";
  },
  show(k, a) {
    if (G.mode !== "idle" || G.fading) return;
    this.open = k;
    this.at = performance.now();
    if (k === "book") this.tab = S.loc;
    G.hold = false;
    this.last = document.activeElement;
    const B = $("body");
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
    if (document.activeElement) document.activeElement.blur();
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
      tags = [];
    const p = specimen(f, e.cm, e.q, e.weather);
    if (e.isNew) tags.push("New in your sketchbook");
    else if (e.litNew) tags.push("First moonlit sketch of its kind");
    else if (e.rec) tags.push("Your largest yet");
    // What the pay includes, on one quiet line
    const extra = [
      e.good && "steady hand",
      e.wise && "good read",
      e.bonus && `${e.bt.toLowerCase()} +${fmt(e.bonus)}`,
    ]
      .filter(Boolean)
      .join(", ");
    C.innerHTML = `<canvas></canvas>${tags.length ? `<p class="new">${tags[0]}</p>` : ""}<h2>${f.name}</h2>${e.isNew ? `<p class="note">${f.note}</p>` : ""}<dl><div><dt>Length</dt><dd>${e.cm} cm</dd></div><div><dt>Kind</dt><dd class="kind${f.r}">${RAR[f.r]}</dd></div><div><dt>You earned</dt><dd class="earned">+${fmt(e.pay + e.bonus)}</dd></div></dl>${extra ? `<p class="extra">${extra[0].toUpperCase() + extra.slice(1)}</p>` : ""}${S.caught === 1 ? '<p class="lead">The Night Museum buys your sketches, so the fish can swim home.</p>' : ""}${catchNote(p, save)}${catchActions(p)}`;
    C.scrollTop = 0;
    C.classList.add("on");
    $("veil").classList.add("on");
    C.querySelector("canvas").style.cssText = f.lit
      ? "background:#22305f;border-radius:12px 9px 13px 8px;margin-bottom:12px"
      : "";
    const at = this.at;
    swimInto(C.querySelector("canvas"), f, () => this.open === "card" && this.at === at);
    let ready = tapGuard(350);
    const finish = () => {
      const full = !S.full && seen() === book().length,
        full2 = !S.full2 && seen(1) === book(1).length;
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
    if (unlocked()) {
      const kept = (i) => {
        this.cancelCatch = null;
        save();
        finish();
        toast(`Moved to <b>${tankName(i)}</b>`);
      };
      const choose = () => {
        if (!ready()) return;
        const original = [...C.children];
        const back = () => {
          C.replaceChildren(...original);
          ready = tapGuard(350);
          release.focus();
          this.cancelCatch = null;
        };
        this.cancelCatch = back;
        chooseTank(C, p, kept, back);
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
    C.innerHTML = `<canvas></canvas>${e.isNew ? `<p class="new">Found: ${e.n} of ${RELICS.length}</p>` : ""}<h2>${e.f.name}</h2><p class="note">${e.f.note}</p><dl><div><dt>${purse ? "Inside" : "The museum pays"}</dt><dd class="earned">+${fmt(e.pay)}</dd></div></dl>${e.gift ? `<p class="tip" style="margin:0 0 16px"><b>${e.gift}</b>That is everything the ferry lost. Ansel has sent you something. It is with your boat things, under Gear.</p>` : ""}<div class="foot"><button class="wide">${purse ? "Pocket them" : "Send it to Ansel"}</button></div>`;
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
  book(B, tab) {
    if (tab != null) this.tab = tab;
    $("sh").textContent = "Sketchbook";
    const tabs = WATERS.slice(0, S.open).map((w, i) => [i, w.name]),
      two = S.open > CH2;
    if (two) tabs.push([99, "Finds"]);
    if (!tabs.some((t) => t[0] === this.tab)) this.tab = S.loc;
    let h = `<p class="lead">${seen()} of ${book().length} fish sketched${two ? `, and ${seen(1)} of ${book(1).length} on the ferry route` : ""}. ${S.caught} caught. ${S.aquarium.fish.length} at the museum.${S.moonlit ? ` ${FISH.filter((f) => S.sp[f.id] && S.sp[f.id].m).length} seen moonlit.` : ""}</p><div class="tabs">${tabs.map((t) => `<button data-t="${t[0]}" aria-pressed="${t[0] === this.tab}">${t[1]}</button>`).join("")}</div>`;
    if (this.tab === 99) {
      const n = Object.keys(S.art).length;
      h += `<p class="lead">${n ? `${n} of ${RELICS.length} things from the old ferry. They go to the museum; you keep the drawings.` : "Things from the old ferry turn up in the weed out here. Look for a glint, stop beside it and wait."}</p><div class="grid">${RELICS.map((r) => `<div class="fishb" data-r="${r.id}"><canvas></canvas><b>${S.art[r.id] ? r.name : "Not yet found"}</b><span>${S.art[r.id] ? r.note : r.w < S.open ? `${WATERS[r.w].name}, ${r.d0} to ${r.d1}&nbsp;m` : "Further along"}</span></div>`).join("")}</div>`;
      B.innerHTML = h;
      B.querySelectorAll("[data-r]").forEach((b) =>
        paintRelic(b.querySelector("canvas"), b.dataset.r, !!S.art[b.dataset.r]),
      );
    } else {
      const L = FISH.filter((f) => f.w === this.tab);
      if (S.aquarium.serial)
        h += `<p class="lead">${L.filter((f) => home(f.id)).length} of ${L.length} on display at the museum.</p>`;
      h += `<div class="grid">${L.map((f) => {
        const e = S.sp[f.id];
        return `<button class="fishb" data-f="${f.id}"><canvas></canvas><b>${e ? f.name : "Not yet seen"}${e && e.m ? '<i class="crescent" role="img" aria-label="Moonlit sketch"></i>' : ""}</b><span>${e ? (e.w ? "" : "New. ") + `${e.best} cm best${home(f.id) ? " · On display" : ""}` : f.r === 3 ? `Rises with ${WXN[WATERS[f.w].legend]}` : `${f.d0} to ${f.d1} m`}</span></button>`;
      }).join("")}</div>`;
      B.innerHTML = h;
      B.querySelectorAll(".fishb").forEach((b) => {
        const f = BY[b.dataset.f];
        paintInto(b.querySelector("canvas"), f, !!S.sp[f.id]);
        b.onclick = () => {
          A.tap();
          this.open = "one";
          this.fid = f.id;
          this.from = null;
          $("body").innerHTML = "";
          $("body").scrollTop = 0;
          this.one($("body"));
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
    B.querySelectorAll("[data-t]").forEach(
      (b) =>
        (b.onclick = () => {
          this.tab = +b.dataset.t;
          A.tap();
          this.re();
        }),
    );
    // keep the open page's tab in view
    const T = B.querySelector(".tabs"),
      p = T.querySelector("[aria-pressed=true]");
    if (p) T.scrollLeft = p.offsetLeft - T.offsetLeft - (T.clientWidth - p.offsetWidth) / 2;
  },
  one(B) {
    const f = BY[this.fid],
      e = S.sp[f.id];
    $("sh").textContent = e ? f.name : "Not yet seen";
    const st = e ? (e.n >= 10 ? 3 : e.n >= 4 ? 2 : 1) : 0;
    B.innerHTML = `<canvas style="width:100%;height:170px;display:block"></canvas><p class="letter" style="margin:8px 0 14px">${e ? f.note : f.r === 3 ? `Something large. It rises with ${WXN[WATERS[f.w].legend]}.` : "Only an outline so far."}</p>
  <div class="row"><h3>Lives at</h3><p>${WATERS[f.w].name}, ${f.d0} to ${f.d1} m</p></div><div class="row"><h3>Kind</h3><p>${RAR[f.r]}</p></div>${e ? `<div class="row"><h3>On the line</h3><p style="grid-column:1/-1">${styleOf(f).t}</p></div><div class="row"><h3>Largest</h3><p>${e.best} cm</p></div>${S.aquarium.serial ? `<div class="row"><h3>At the museum</h3><p>${home(f.id) || "Not on display"}</p></div>` : ""}<div class="row"><h3>Studies</h3><p>${st} of 3</p><p style="grid-column:1/-1">${e.n >= 10 ? `Caught ${e.n} times. You know this one well.` : `Caught ${e.n} ${e.n === 1 ? "time" : "times"}. Next study at ${e.n < 4 ? 4 : 10}, with a coin bonus.`}</p></div>` : ""}${e && e.m ? `<div class="row" style="display:block"><h3>Moonlit</h3><canvas id="lit" style="width:100%;height:120px;display:block;margin-top:6px;border-radius:9px 7px 10px 6px;background:#22305f"></canvas></div>` : ""}<button class="wide alt" style="margin-top:18px">${this.from == null ? "Back to sketchbook" : "Back to the museum"}</button>`;
    paintInto(B.querySelector("canvas"), f, !!e);
    if (e && e.m) paintInto($("lit"), litOf(f), true);
    B.querySelector(".wide").onclick = () => {
      A.tap();
      if (this.from != null) {
        this.open = "museum";
        B.scrollTop = 0;
        this.museum(B, this.from);
        this.from = null;
        return;
      }
      this.open = "book";
      this.re();
    };
  },
  shop(B) {
    $("sh").textContent = "Gear and boat";
    let h = `<p class="lead">You have ${fmt(S.coins)} coins.</p>`;
    for (const k in GEAR) {
      const g = GEAR[k],
        l = S.up[k],
        all = steps(k),
        c = price(k),
        mx = c == null;
      h += `<div class="row"><div><h3>${g.name}</h3><p>${g.text(l)}${!mx && g.next ? `, ${g.next(l)}` : ""}</p><div class="pips">${all.map((_, i) => `<i class="${i < l ? "f" : ""}"></i>`).join("")}</div></div><button class="buy" data-k="${k}" ${mx || S.coins < c ? "disabled" : ""} aria-label="${mx ? g.name + " is finished" : "Upgrade " + g.name + " for " + c + " coins"}">${mx ? "Finished" : fmt(c)}</button></div>`;
    }
    const item = (d) => {
      const own = S.own.includes(d.id),
        on = S.wear[d.slot] === d.id;
      return `<div class="row"><div><h3>${d.name}</h3><p>${d.text}</p></div><button class="buy ${own ? "alt" : ""}" data-d="${d.id}" ${!own && S.coins < d.cost ? "disabled" : ""}>${own ? (on ? "Put away" : "Use") : fmt(d.cost)}</button></div>`;
    };
    if (chapter2())
      h +=
        `<h2 class="sec">For the ferry route</h2><p class="lead" style="margin:4px 0 0">They work in every water. Only one lure at a time.</p>` +
        TOOLS.map(item).join("");
    h +=
      `<h2 class="sec">For the boat</h2>` +
      DECOR.filter((d) => (d.gift ? S.own.includes(d.id) : !d.ch2 || chapter2()))
        .map(item)
        .join("");
    B.innerHTML = h;
    B.querySelectorAll("[data-k]").forEach(
      (b) =>
        (b.onclick = () => {
          const k = b.dataset.k,
            c = price(k);
          if (c == null || S.coins < c) return;
          S.coins -= c;
          S.up[k]++;
          save();
          A.coin();
          buzz(15);
          this.re();
          stock(true);
        }),
    );
    B.querySelectorAll("[data-d]").forEach(
      (b) =>
        (b.onclick = () => {
          const d = DECOR.concat(TOOLS).find((q) => q.id === b.dataset.d);
          if (S.own.includes(d.id)) {
            S.wear[d.slot] = S.wear[d.slot] === d.id ? null : d.id;
            A.tap();
          } else {
            if (S.coins < d.cost) return;
            S.coins -= d.cost;
            S.own.push(d.id);
            S.wear[d.slot] = d.id;
            A.coin();
          }
          save();
          this.re();
        }),
    );
  },
  map(B) {
    $("sh").textContent = "Waters";
    // chapter two, as far as you know about it
    const ferry = () => {
      if (S.open < CH2) return "";
      let h = `<h2 class="sec">The Last Ferry</h2>`;
      if (!chapter2())
        return (
          h +
          `<div class="row"><div><h3>An old ferry ticket</h3><p>It was tucked into the back of your book. The stops are too faded to read. ${S.sent ? "Somebody is sure to write about it soon." : "Bea's letters might explain it, once she and her brother have found each other."}</p></div></div>`
        );
      for (let i = CH2; i < WATERS.length; i++) {
        const w = WATERS[i],
          op = i < S.open;
        if (i > S.open) {
          h += `<div class="row"><div><h3>${w.name}</h3><p>After ${WATERS[i - 1].name}</p></div></div>`;
          continue;
        }
        const state = op
          ? `${seenIn(i)} of 8 sketched, ${w.floor} m deep`
          : canPass(i) ? `${w.floor} m deep. Your ticket covers it.` : `Finish at ${WATERS[i - 1].name} first.`;
        const note = S.sights[i] === 1 ? `<p><i>${SIGHT[i][1]}</i></p>` : "";
        const task = op && i === S.open - 1 ? routeHint(i) : "";
        const hint = task || (i === 7 && op && !S.cross ? "Bring in the line and dim your lantern." : w.play);
        h += `<div class="row"><div><h3>${w.name}</h3><p>${w.text}</p>${op ? `<p style="color:var(--ink)">${hint}</p>${note}` : ""}<p>${state}</p></div>${i === S.loc ? `<button class="buy" disabled>You are here</button>` : `<button class="buy ${op ? "alt" : ""}" data-s="${i}" ${op || canPass(i) ? "" : "disabled"}>Row there</button>`}</div>`;
      }
      if (S.full2)
        h += `<button class="wide alt" id="ch" style="margin-top:16px">Look at the route chart</button>`;
      return h;
    };
    B.innerHTML =
      (S.open >= CH2 ? "" : `<p class="lead">Fill your sketchbook to hear about new places.</p>`) +
      (S.open > CH2 || chapter2()
        ? ferry().replace('class="sec"', 'class="sec" style="margin-top:0"') +
          `<h2 class="sec">Bea's waters</h2>`
        : "") +
      WATERS.slice(0, CH2)
        .map((w, i) => {
          const n = FISH.filter((f) => f.w === i && S.sp[f.id]).length,
            op = i < S.open,
            nx = i === S.open;
          if (i > S.open)
            return `<div class="row"><div><h3>${w.name}</h3><p>After ${WATERS[i - 1].name}</p></div></div>`;
          const ok = seen() >= w.need;
          return `<div class="row"><div><h3>${w.name}</h3><p>${w.text}</p>${op && w.play ? `<p style="color:var(--ink)">${w.play}</p>` : ""}<p>${op ? `${n} of 8 sketched, ${w.floor} m deep` : ok ? `${w.floor} m deep` : `Needs ${w.need} fish in your book. You have ${seen()}.`}</p></div>${op ? (i === S.loc ? `<button class="buy" disabled>You are here</button>` : `<button class="buy alt" data-g="${i}">Row there</button>`) : `<button class="buy" data-o="${i}" ${ok && S.coins >= w.cost ? "" : "disabled"}>${fmt(w.cost)}</button>`}</div>`;
        })
        .join("") +
      (S.open >= CH2 && !chapter2() ? ferry() : "");
    B.querySelectorAll("[data-s]").forEach(
      (b) =>
        (b.onclick = () => {
          const i = +b.dataset.s;
          if (i < S.open || canPass(i)) this.sail(i);
        }),
    );
    if ($("ch"))
      $("ch").onclick = () => {
        A.tap();
        this.open = "chart";
        B.innerHTML = "";
        B.scrollTop = 0;
        this.chart(B);
      };
    const go = (i) => {
      this.close();
      G.fading = { to: i, p: 0 };
    };
    B.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => go(+b.dataset.g)));
    B.querySelectorAll("[data-o]").forEach(
      (b) =>
        (b.onclick = () => {
          const i = +b.dataset.o,
            w = WATERS[i];
          if (S.coins < w.cost || seen() < w.need || i !== S.open) return;
          S.coins -= w.cost;
          S.open++;
          S.loc = i;
          save();
          S.loc = i;
          A.win(2);
          go(i);
        }),
    );
  },
  full(B) {
    $("sh").textContent = "Your book is full";
    B.innerHTML = `<p class="letter">All forty, drawn from life.\n\nYour pages hang in the long room by the window, where the lamps are kept low. People stand there longer than they mean to.\n\nThe water is still here whenever you like.</p><button class="wide" style="margin-top:20px">Back to the water</button>`;
    B.querySelector("button").onclick = () => this.close();
  },
  chart(B, first) {
    $("sh").textContent = "The route chart";
    B.innerHTML = `<p class="letter" style="margin-bottom:14px">${first ? "All twenty-four, from the smallest window to the one who goes in front.\n\nAnsel drew this for you. Bea did the lettering, and says the crooked bits are the sea." : "Drawn by Ansel, lettered by Bea."}</p><canvas id="chart" role="img" aria-label="A map of the ferry's three stops, with every creature you sketched along the way" style="width:100%;height:470px;display:block;border-radius:6px 9px 5px 8px"></canvas><button class="wide" style="margin-top:20px">Back to the water</button>`;
    chart($("chart"));
    B.querySelector("button").onclick = () => this.close();
  },
  letter(B, o) {
    if (o) this.lt = o;
    const { id, fresh } = this.lt,
      L = ITEM(id),
      mus = id[0] === "M" || id === "E0" || L.from === "a",
      go = L.go && canPass(L.go) ? L.go : 0,
      F = found(),
      nx = F[F.indexOf(id) + 1],
      g = L.gift && DECOR.find((d) => d.id === L.gift),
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
      ${g ? `<p class="tip"><b>Tucked inside: ${g.name}</b>It is with your boat things, under Gear.</p>` : ""}
      ${tf ? `<p class="tip"><b>Worth remembering</b>${tf.name} rises with ${WXN[WATERS[tf.w].legend]}, at ${tf.d0} to ${tf.d1} m in ${WATERS[tf.w].name}.</p>` : ""}
      ${L.go ? `<p class="tip"><b>${L.go === CH2 ? "Tucked inside: a ferry ticket" : "The next stop on your ticket"}</b>${WATERS[L.go].name}. ${go ? "The passage is paid. You can also find it under Waters." : "It is under Waters."}</p>` : ""}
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
            if (id === "L14")
              toast(
                S.sp.twin
                  ? "You've already drawn the second moon. See Letters."
                  : "Bea has one favour to ask. See Letters.",
              );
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
    if (chapter2()) {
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
        if (!canSend()) return;
        S.sent = 1;
        G.bottle = null;
        G.bottleT = 20;
        save();
        A.win(3);
        this.re();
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
      `<div class="row pick"><div><h3 id="l-level">Difficulty</h3><p id="lvT" aria-live="polite">${LEVELS[S.level].text}</p></div><div class="tabs" role="group" aria-labelledby="l-level">${Object.entries(
        LEVELS,
      )
        .map(
          ([k, l]) => `<button data-level="${k}" aria-pressed="${k === S.level}">${l.name}</button>`,
        )
        .join("")}</div></div>` +
      row("gentle", "Easy hook", "Fish hook themselves, so there is nothing to time") +
      row("calm", "Calm line", "The line never snaps and fish never get away") +
      `<p class="lead" style="margin:16px 0">${cloudReady ? "Your progress is saved to your account." : "Your progress is saved on this device."}</p><p style="margin-bottom:16px"><claude-share></claude-share></p><div id="rs"><button class="wide alt">Start over</button></div>`;
    B.querySelectorAll("[data-s]").forEach(
      (b) =>
        (b.onclick = () => {
          const k = b.dataset.s;
          S[k] = !S[k];
          b.setAttribute("aria-checked", S[k]);
          A.apply();
          save();
          A.tap();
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
        S.music = o.music;
        S.vol = o.vol;
        S.level = o.level;
        S.gentle = o.gentle;
        S.calm = o.calm;
        save();
        pushCloud(true);
        this.close();
        enterWater(0);
        this.shown = -1;
        this.tab = 0;
      };
    };
  },
};

export { toast, UI };

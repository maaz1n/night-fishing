import { settle } from "./aquarium.js";
import { S, adopt, G } from "./state.js";
import {
  cloud,
  cloudReady,
  save,
  store,
  protect,
  pushCloud,
  ahead,
  pullCloud,
  applyPending,
  bootCloud,
} from "./save.js";
import { WATERS } from "./data.js";
import { $ } from "./util.js";
import { A } from "./audio.js";
import { cv, resize, enterWater, moor, stock } from "./scene.js";
import { press, raiseOn, raiseOff, release, bringUp, step, takeBottle, awayPay } from "./game.js";
import { render } from "./render.js";
import { UI } from "./ui.js";
import { signal } from "./passing.js";
import { tellOnce, finish, newcomer, hands } from "./intro.js";
import { clearWay, hangLamp, startCross, endCross } from "./voyage.js";

/* ---------- Input and loop ---------- */
cv.addEventListener("pointerdown", (e) => {
  if (e.button) return;
  e.preventDefault();
  const b = cv.getBoundingClientRect();
  G.px = e.clientX - b.left;
  G.py = e.clientY - b.top;
  A.start();
  press();
});
["pointerup", "pointercancel", "blur"].forEach((n) =>
  addEventListener(n, () => {
    G.row = 0;
    release();
  }),
);
// Rowing: hold an arrow, on the screen or the keyboard
const ROWS = { rowIn: -1, rowOut: 1 },
  rowKey = (e) =>
    e.key === "ArrowLeft"
      ? -1
      : e.key === "ArrowRight"
        ? 1
        : e.code === "Space" || e.key === "Enter"
          ? ROWS[e.target.id] || 0
          : 0;
for (const id in ROWS)
  $(id).addEventListener("pointerdown", (e) => {
    if (e.button) return;
    e.preventDefault();
    A.start();
    G.row = ROWS[id];
  });
addEventListener("contextmenu", (e) => {
  // a postcard can be kept with a long press
  if (!e.target.closest?.(".postcard img")) e.preventDefault();
});
addEventListener("keydown", (e) => {
  if (e.target.matches?.("input, select") && !["Escape", "Tab"].includes(e.key)) return;
  if (e.key === "Escape" && !UI.open && !$("lurePick").hidden) {
    UI.pickLure(false);
    $("lureBtn").focus({ preventScroll: true });
    return;
  }
  if (e.key === "Escape") {
    if (UI.open === "intro") finish();
    else if (UI.open === "card") {
      if (UI.cancelCatch) UI.cancelCatch();
      else $("card").querySelector("button").click();
    } else UI.open ? UI.close() : G.mode === "cross" ? endCross() : bringUp();
    return;
  }
  if (
    (e.code === "Space" || e.key === "Enter") &&
    !e.repeat &&
    !UI.open &&
    G.mode !== "title" &&
    (e.target === document.body || (G.mode !== "idle" && !e.target.closest?.("#ctl, #dim, #row")))
  ) {
    e.preventDefault();
    G.px = null;
    A.start();
    press();
  }
  if (!e.repeat && !UI.open && rowKey(e)) G.row = rowKey(e);
  if (
    !e.repeat &&
    !UI.open &&
    (e.key === "ArrowUp" || ((e.code === "Space" || e.key === "Enter") && e.target.id === "raise"))
  )
    raiseOn();
  if (
    (e.code === "Space" || e.key === "ArrowUp") &&
    !UI.open &&
    e.target.id !== "up" &&
    G.mode !== "idle" &&
    G.mode !== "title"
  )
    e.preventDefault();
  if (e.key === "Tab" && UI.open) {
    const s = $({ card: "card", intro: "intro" }[UI.open] || "sheet"),
      q = [
        ...s.querySelectorAll("button:not(:disabled), input:not(:disabled), select, summary"),
      ].filter((node) => node.getClientRects().length);
    if (q.length) {
      const i = q.indexOf(document.activeElement);
      e.preventDefault();
      q[(i + (e.shiftKey ? -1 : 1) + q.length) % q.length].focus();
    }
  }
});
addEventListener("keyup", (e) => {
  if (e.code === "Space" || e.key === "Enter") release();
  if (e.key === "ArrowUp") raiseOff();
  if (rowKey(e) === G.row) G.row = 0;
});
$("raise").addEventListener("pointerdown", (e) => {
  if (e.button) return;
  e.preventDefault();
  A.start();
  raiseOn();
});
$("up").onclick = () => {
  bringUp();
  A.tap();
};
$("hang").onclick = () => hangLamp();
$("dim").onclick = () => {
  A.start();
  if (G.mode === "cross") endCross();
  else startCross();
  $("dim").blur();
};
$("signal").onclick = () => {
  A.start();
  signal();
  $("signal").blur();
};
$("bX").onclick = () => UI.close();
$("lureBtn").onclick = () => {
  A.start();
  A.tap();
  UI.pickLure();
};
// the lure list closes at a tap anywhere else, and one on the water does only that
addEventListener(
  "pointerdown",
  (e) => {
    if ($("lurePick").hidden || e.target.closest?.("#lurePick, #lureBtn")) return;
    UI.pickLure(false);
    if (e.target === cv) {
      e.preventDefault();
      e.stopPropagation();
    }
  },
  true,
);
let veilDown = false,
  downAt = 0;
$("veil").addEventListener("pointerdown", () => (veilDown = true));
addEventListener(
  "pointerdown",
  (e) => {
    downAt = performance.now();
    if (e.target !== $("veil")) veilDown = false;
  },
  true,
);
$("veil").onclick = () => {
  if (veilDown && UI.open !== "card" && UI.open !== "letter") UI.close();
  veilDown = false;
};
$("stage").addEventListener(
  "click",
  (e) => {
    if (UI.open && e.detail && downAt <= UI.at) {
      e.stopPropagation();
      e.preventDefault();
    }
  },
  true,
);
$("bot").onclick = () => {
  A.start();
  if (!G.bottle || UI.open) return;
  if (G.mode === "idle") takeBottle();
  else if (G.mode === "wait") {
    G.grab = true;
    bringUp();
  }
};
$("ask").onclick = () => {
  A.start();
  UI.show("museum", "requests");
};
$("bSet").onclick = () => {
  A.start();
  if (G.mode === "idle") UI.show("set");
  else if (G.mode === "wait") {
    bringUp();
  }
};
document.querySelectorAll("[data-open]").forEach(
  (b) =>
    (b.onclick = () => {
      A.start();
      UI.show(b.dataset.open);
    }),
);
$("bGo").onclick = () => {
  if (G.mode !== "title" || UI.open) return;
  A.start();
  if (!newcomer()) return begin();
  tellOnce(() => {
    $("title").hidden = true;
    begin();
  });
};
function begin() {
  G.mode = "idle";
  G.cool = 0.3;
  $("title").classList.add("gone");
  setTimeout(() => ($("title").hidden = true), 650);
  $("top").style.opacity = 1;
  $("bGo").blur();
  awayPay();
  UI.refresh();
  applyPending();
  if (S.caught) protect();
  // Bea's ferry letter, for anyone whose first story is already finished
  setTimeout(() => {
    if (!UI.open) UI.invite();
  }, 1100);
}
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    hiddenAt = Date.now();
    release();
    if (G.mode !== "title") {
      settle();
      S.last = Date.now();
      store();
    }
    pushCloud(true);
    A.ctx && A.ctx.suspend && A.ctx.suspend().catch(() => {});
  } else {
    A.ctx && A.ctx.resume().catch(() => {});
    last = performance.now();
    if (G.mode !== "title" && hiddenAt) awayPay();
    pullCloud();
  }
});
function fadeStep(dt) {
  const f = G.fading;
  if (!f) return;
  f.p += dt * 1.6;
  if (f.p >= 1 && !f.done) {
    f.done = true;
    enterWater(f.to);
    save();
  }
  G.fade = f.p < 1 ? f.p : Math.max(0, 2 - f.p);
  if (f.p >= 2) {
    G.fading = null;
    G.fade = 0;
  }
}
let last = performance.now(),
  auto = true,
  odd = false;
function loop(n) {
  requestAnimationFrame(loop);
  if (document.hidden || !auto) return;
  // 120 times a second is twice the work for a lake this calm
  if (n - last < 10) return;
  const dt = Math.min(0.05, (n - last) / 1000);
  last = n;
  if (dt <= 0) return;
  step(dt);
  fadeStep(dt);
  // A tank in fullscreen hides the lake.
  // Any other sheet covers most of it, so every other frame will do.
  odd = !odd;
  const sheet = UI.open && UI.open !== "card" && UI.open !== "intro";
  if (!sheet || (odd && !document.querySelector(".watching"))) render();
  if (!drawn) {
    drawn = true;
    cv.classList.add("on");
  }
}
// Keep active play separate from the caretaker’s offline limit.
setInterval(() => {
  if (!document.hidden && G.mode !== "title" && S.aquarium.fish.length) {
    settle();
    UI.refresh();
  }
}, 60000);
let drawn = false;
let tries = 0;
setInterval(() => {
  if (cloud && !cloudReady && tries++ < 20) pullCloud();
  pushCloud();
}, 4000);
new ResizeObserver(() => {
  resize();
  UI.paintBook($("body"));
}).observe($("stage"));
function start(d) {
  if (d && d.S && ahead(d.S, S)) adopt(d.S);
  if (S.loc >= S.open || !WATERS[S.loc]) S.loc = 0;
  clearWay();
  moor();
  resize();
  stock(true);
  UI.shown = -1;
  UI.tab = S.loc;
  UI.refresh();
  if (newcomer()) hands();
  if (d && d.playing) {
    $("bGo").click();
  }
  requestAnimationFrame(loop);
  bootCloud();
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ S, playing: G.mode !== "title" }));
if (hot && hot.ready) hot.ready(start);
else start(hot && hot.data);

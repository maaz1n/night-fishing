import { S } from "./state.js";
import { BY, WATERS, WXN, litOf } from "./data.js";
import { $, clamp, fmt, calm, pick, tapGuard } from "./util.js";
import { paintInto } from "./fish.js";
import { dress, lookOf } from "./looks.js";
import { isChild, paintTank, fishAt } from "./aquarium-art.js";
import { CARD_ICON, showPostcard, tankPostcard } from "./postcard.js";
import { paintOrnament } from "./ornaments.js";
import { newLife, dropFood, greet } from "./swim.js";
import { bubble, askTitle, askFrom, askLine, askGoal, askThanks } from "./visitors.js";
import { reading, smallTalk } from "./small-talk.js";
import { rumours } from "./myths.js";
import { A } from "./audio.js";
import {
  newStars,
  promote,
  premiumCost,
  HOLD,
  MAX_ORNAMENTS,
  exhibits,
  upgrades,
  ranks,
  requests,
  requestsMet,
  claimable,
  askedFor,
  ornaments,
  ornamentsOwned,
  toggleOrnament,
  scenery,
  screens,
  nextRank,
  level,
  quality,
  appeal,
  displayName,
  discovered,
  unlocked,
  requirement,
  owned,
  destinations,
  tankName,
  residents,
  capacity,
  room,
  stats,
  rate,
  shown,
  shownChange,
  POSTER_HOURS,
  POSTER_LIMIT,
  posterLeft,
  postersUp,
  forecast,
  availableHomes,
  bestHome,
  setOf,
  advice,
  arrange,
  settleInto,
  ticket,
  offlineHours,
  ready,
  settle,
  collect,
  claim,
  openAsks,
  answered,
  claimAsk,
  passAsk,
  expand,
  upgrade,
  storagePrice,
  buyStorageAndKeep,
  keep,
  move,
  swap,
  feed,
  feedAll,
  hungry,
} from "./aquarium.js";

const escapeName = (name) =>
  name.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const name = (p) => (p.name ? escapeName(p.name) : displayName(p));
const info = (p) => `${p.cm} cm · ${quality(p)} · ${appeal(p)} appeal`;
const occupancy = (i) => `${residents(i).length}/${capacity(i)}`;
const lead = (text) => `<p class="lead">${text}</p>`;
const row = (title, text, button = "", picture = "") =>
  `<div class="row${picture ? " pictured" : ""}">${picture}<div><h3>${title}</h3><p>${text}</p></div>${button}</div>`;
// A small picture of a fish, painted once it is on the page.
const mini = (id, lit, known = true, look = 0) =>
  `<canvas class="mini${lit ? " lit" : ""}" data-fish="${id}" data-look="${look}" ${known ? "" : "data-shadow"} aria-hidden="true"></canvas>`;
const picture = (p) => mini(p.id, p.lit, true, lookOf(p));
function paintMinis(el) {
  el.querySelectorAll("canvas[data-fish]").forEach((cv) => {
    const f = BY[cv.dataset.fish];
    paintInto(
      cv,
      dress(cv.classList.contains("lit") ? litOf(f) : f, +cv.dataset.look),
      !("shadow" in cv.dataset),
    );
  });
}
const hourly = (n) => shown(n).toLocaleString("en-US");
// How long a poster has left
function remaining(ms) {
  const min = Math.ceil(ms / 60000),
    h = Math.floor(min / 60);
  return [h && `${h} h`, min % 60 && `${min % 60} min`].filter(Boolean).join(" ");
}
// Food and posters wear off, so comparisons leave them out.
const passing = () =>
  postersUp() > 0 || Object.values(S.aquarium.tanks).some((t) => t.fed > Date.now());
// What a change does to the whole museum's income
const setNote = (set) => (set === null ? "" : ` · Completes ${WATERS[set].name}`);
function effect({ gain, set }) {
  const coins = shown(gain);
  const text = coins
    ? `<b class="${coins > 0 ? "gain" : "loss"}">${coins > 0 ? "+" : "−"}${hourly(Math.abs(coins))} coins/h</b>`
    : "Same income";
  return text + setNote(set);
}

// Subtract the two numbers players see, so the picker and confirmation always agree.
function incomeChange(change, compact = false) {
  const coins = shownChange(change.before, change.after);
  const amount = Math.abs(coins);
  const unit = compact ? "" : amount === 1 ? " coin/h" : " coins/h";
  const label = coins
    ? `<b class="${coins > 0 ? "gain" : "loss"}">${coins > 0 ? "↑" : "↓"} ${hourly(amount)} ${coins > 0 ? "more" : "fewer"}${unit}</b>`
    : compact
      ? "No change"
      : "No income change";
  return compact ? label : label + setNote(change.set);
}

// Buttons bind only to the current page, even when a nested choice redraws it.
// A guarded page waits out a burst of taps, so one cannot run on into a permanent choice.
function page(el, html, actions, guarded = false) {
  el.innerHTML = html;
  el.scrollTop = 0;
  paintMinis(el);
  const ready = guarded ? tapGuard() : () => true;
  el.querySelectorAll("[data-act]").forEach(
    (b) => (b.onclick = () => ready() && actions[+b.dataset.act]()),
  );
}
function controls(actions) {
  return (text, action, style = "buy", disabled = false, attrs = "") =>
    `<button class="${style}" data-act="${actions.push(action) - 1}" ${attrs} ${disabled ? "disabled" : ""}>${text}</button>`;
}

// Touch screens and trackpads scroll by themselves. This lets a mouse take hold of the water.
function dragToPan(pan) {
  let from = null;
  pan.onpointerdown = (e) => {
    if (e.pointerType === "mouse" && e.button === 0) from = { x: e.clientX, left: pan.scrollLeft };
  };
  pan.onpointermove = (e) => {
    if (!from) return;
    const by = e.clientX - from.x;
    // Once it is held, letting go is not a tap on the fish underneath.
    if (!pan.hasPointerCapture(e.pointerId)) {
      if (Math.abs(by) < 6) return;
      pan.setPointerCapture(e.pointerId);
    }
    pan.scrollLeft = from.left - by;
  };
  pan.onpointerup = pan.onpointercancel = () => (from = null);
  // Let go outside before the drag began
  pan.onpointerleave = (e) => pan.hasPointerCapture(e.pointerId) || (from = null);
}

const orders = {
  oldest: ["Oldest first", (a, b) => a.uid - b.uid],
  newest: ["Newest first", (a, b) => b.uid - a.uid],
  name: ["Name A–Z", (a, b) => (a.name || displayName(a)).localeCompare(b.name || displayName(b))],
  appeal: ["Most appeal", (a, b) => appeal(b) - appeal(a)],
  lowest: ["Least appeal", (a, b) => appeal(a) - appeal(b)],
  size: ["Longest first", (a, b) => b.cm - a.cm],
  grade: ["Best quality", (a, b) => b.grade - a.grade || b.cm - a.cm],
};
// Only scroll the open sheet. Scrolling the whole stage can hide the title and close button.
function showResidents(root) {
  const sheet = root.closest("dialog, #card, #body");
  sheet.scrollTop += root.getBoundingClientRect().top - sheet.getBoundingClientRect().top - 6;
}
// For swaps and replacements, sort and label the choices using the same forecasts.
function residentList(root, fish, list, select, { changes, replacement = false, display } = {}) {
  const perPage = replacement ? 6 : 8;
  const sorts = changes
    ? {
        gain: ["Best change", (a, b) => changes.get(b).gain - changes.get(a).gain || a.uid - b.uid],
        ...orders,
      }
    : orders;
  root.innerHTML = `<div class="resident-tools">
    <input type="search" aria-label="Find a resident by species or nickname" placeholder="Find a fish" autocomplete="off">
    <select aria-label="Sort residents">${Object.entries(sorts)
      .map(([key, [label]]) => `<option value="${key}">${label}</option>`)
      .join("")}</select>
    </div><div class="resident-grid"></div>
    <div class="resident-pages"><button class="buy alt">Previous</button><span aria-live="polite"></span><button class="buy alt">Next</button></div>`;
  const input = root.querySelector("input"),
    sort = root.querySelector("select"),
    grid = root.querySelector(".resident-grid"),
    pages = root.querySelector(".resident-pages"),
    [prev, next] = pages.querySelectorAll("button");
  if (fish.length <= 4) {
    root.querySelector(".resident-tools").hidden = true;
    list.query = "";
    list.sort = changes ? "gain" : "oldest";
  }
  let selected;
  function choose(p) {
    if (!replacement) return select(p);
    selected = p;
    grid.querySelectorAll(".resident").forEach((card) => {
      card.setAttribute("aria-pressed", String(+card.dataset.uid === p?.uid));
    });
    select(p);
  }
  input.value = list.query;
  sort.value = list.sort;
  function render() {
    const query = list.query.trim().toLowerCase();
    const matches = fish
      .filter((p) => (displayName(p) + " " + p.name).toLowerCase().includes(query))
      .sort(sorts[list.sort][1]);
    const count = Math.ceil(matches.length / perPage);
    list.page = Math.max(0, Math.min(list.page, count - 1));
    const start = list.page * perPage;
    const visible = matches.slice(start, start + perPage);
    const actions = [],
      button = controls(actions);
    page(
      grid,
      visible
        .map((p) => {
          const change = changes?.get(p);
          const detail = replacement
            ? incomeChange(change, true)
            : change
              ? effect(change)
              : `${appeal(p)} appeal`;
          const card = button(
            `${picture(p)}<b>${p.fav ? "♥ " : ""}${name(p)}</b><span>${p.cm} cm${replacement ? "<br>" : " · "}${quality(p)}</span><span>${detail}</span>`,
            () => choose(p),
            "resident",
            false,
            replacement ? `data-uid="${p.uid}"` : "",
          );
          if (!display) return card;
          const action = button(
            "Put on display",
            () => display(p),
            "buy",
            false,
            `aria-label="Put on display · ${name(p)}"`,
          );
          return `<div class="held-fish">${card}${action}</div>`;
        })
        .join("") || '<p role="status">No matching fish.</p>',
      actions,
    );
    if (replacement) choose(visible.includes(selected) ? selected : visible[0]);
    pages.hidden = count <= 1;
    prev.disabled = !list.page;
    next.disabled = list.page + 1 >= count;
    pages.querySelector("span").textContent = `${list.page + 1} / ${count}`;
  }
  input.oninput = sort.onchange = () => {
    list.query = input.value;
    list.sort = sort.value;
    list.page = 0;
    render();
  };
  function turn(delta) {
    list.page += delta;
    render();
    showResidents(root);
  }
  prev.onclick = () => turn(-1);
  next.onclick = () => turn(1);
  render();
}

export function firstTime(key, saveChanges) {
  const { hints } = S.aquarium;
  if (hints.includes(key)) return false;
  hints.push(key);
  saveChanges();
  return true;
}

// The resident a new sketch brings people to see
export const posterNote = (p) =>
  p
    ? `<p class="wish">Your poster has people asking for <b>${name(p)}</b>. A bigger crowd for ${remaining(posterLeft(p.id))}.</p>`
    : "";
export function catchNote(p, saveChanges) {
  if (!unlocked()) return lead(`Sketch ${3 - discovered()} more species to open the aquarium.`);
  const f = BY[p.id],
    desk = level("desk"),
    same = S.aquarium.fish
      .filter((q) => q.id === p.id)
      .sort((a, b) => appeal(b) - appeal(a) || b.cm - a.cm);
  const lines = [];
  const opening =
    S.aquarium.serial || !firstTime("opening", saveChanges)
      ? ""
      : '<p class="new">The aquarium is open</p>' +
        lead("Keep a fish to welcome visitors. You’re paid either way.<br>Catch its kind again and your sketch brings it a crowd.");
  if (same.length) lines.push(`Best one you keep: ${same[0].cm} cm, ${appeal(same[0])} appeal`);
  if (desk) lines.push(`Size range: ${f.c0}–${f.c1} cm`);
  if (desk >= 2 && !f.myth) lines.push(`Prefers ${WATERS[f.w].name} scenery`);
  const asked = askedFor(p);
  return (
    opening +
    (lines.length ? lead(lines.join("<br>")) : "") +
    (asked
      ? `<p class="wish"><b>${askFrom(asked.ask)} is hoping to see one like this.</b> Keep it in the ${tankName(asked.tank)}.</p>`
      : "")
  );
}
export function catchActions(p) {
  if (!unlocked())
    return '<div class="foot"><button class="wide">Release and keep fishing</button></div>';
  const best = bestHome(p);
  const release = '<button class="wide alt">Release fish</button>';
  if (!best)
    return `<div class="foot">${release}<button class="wide" id="chooseHome">Keep in aquarium<small>${appeal(p)} appeal</small></button></div>`;
  const quick = `<button class="wide" data-keep="${best.i}">Keep in ${tankName(best.i)}<small>${appeal(p)} appeal · ${incomeChange(best.change)}</small></button>`;
  const single = destinations().length === 1;
  if (single && !residents(best.i).some((q) => q.id === p.id))
    return `<div class="foot">${release}${quick}</div>`;
  return `<div class="foot quick-keep">${release}
    <button class="wide alt" id="chooseHome">${single ? "Replace…" : "Choose another tank"}</button>
    ${quick}</div>`;
}
function incomePreview(change) {
  return `<small>Museum income${passing() ? " before food and posters" : ""}</small>
    <strong>${hourly(change.before)} → ${hourly(change.after)} coins/h</strong>
    ${incomeChange(change)}`;
}

// A card only selects a resident. The release button acts on the visible selection.
function replacementList(root, fish, changes, place) {
  const preview = root.querySelector(".income-preview"),
    release = root.querySelector(".danger"),
    ready = tapGuard();
  const select = (old) => {
    release.hidden = preview.hidden = !old;
    if (!old) {
      release.onclick = null;
      return;
    }
    preview.innerHTML = incomePreview(changes.get(old));
    release.onclick = () => {
      if (ready()) place(old.tank, old);
    };
  };
  residentList(
    root.querySelector(".residents"),
    fish,
    { sort: "gain", query: "", page: 0 },
    select,
    { changes, replacement: true },
  );
}

export function chooseTank(el, p, finish, back) {
  const actions = [],
    btn = controls(actions),
    groups = [],
    changes = new Map();
  const place = (i, old) => {
    if (keep(p, i, old?.uid)) finish(i);
  };
  const available = availableHomes(p);
  const choices = available.map(({ i, change }) => ({ i, change, gain: change.gain }));
  for (const i of destinations()) {
    const full = !room(i);
    const fish = residents(i).filter((q) => full || q.id === p.id);
    if (!fish.length) continue;
    for (const old of fish) {
      changes.set(
        old,
        forecast([
          [p, i],
          [old, null],
        ]),
      );
    }
    const gain = Math.max(...fish.map((old) => changes.get(old).gain));
    choices.push({ i, full, fish, gain });
  }
  // Rank each tank by its best replacement. On a tie, keep the open space first.
  choices.sort((a, b) => b.gain - a.gain);
  const single = choices.length === 1 && choices[0].full;
  let html = `<div class="catch-picker">
    <div class="picker-head">
      ${btn("‹ Catch", back, "picker-back", false, 'aria-label="Back to catch"')}
      <h3>${single ? tankName(choices[0].i) + " · Full" : "Choose a home"}</h3>
    </div>
    <div class="new-catch">${picture(p)}
      <div><h2>${displayName(p)}</h2>${lead(info(p))}</div>
    </div>`;
  for (const choice of choices) {
    const { i, full, fish, change } = choice;
    if (!fish) {
      html += row(
        tankName(i),
        `${occupancy(i)} · ${i === HOLD ? "Off display · " : ""}${incomeChange(change)}`,
        btn("Keep here", () => place(i)),
      );
      continue;
    }
    groups.push(fish);
    const cards = `<div class="replacement">
      <div class="replace-title"><h3>Replace which fish?</h3><small>Change in coins/h</small></div>
      <div class="residents"></div>
      <div class="income-preview" aria-live="polite"></div>
      <button class="wide danger" hidden>Release and replace</button>
    </div>`;
    html += single
      ? cards
      : `<details class="replace-list"${choice === choices[0] ? " open" : ""}>
          <summary>Replace in ${tankName(i)} · ${full ? "Full" : occupancy(i)}</summary>${cards}</details>`;
  }
  const price = storagePrice();
  if (!available.length && price != null) {
    html += `<details class="holding-offer">
      <summary>Add 4 holding spaces <b>${fmt(price)} coins</b></summary>` +
      row(
        "Keep off display",
        `No income change. You have ${fmt(S.coins)} coins.`,
        btn(
          "Buy & keep",
          () => {
            if (buyStorageAndKeep(p, price)) finish(HOLD);
          },
          "buy",
          S.coins < price,
        ),
      ) + "</details>";
  }
  page(el, html + "</div>", actions, true);
  el.querySelectorAll(".replacement").forEach((root, index) => {
    replacementList(root, groups[index], changes, place);
  });
  el.querySelector(".picker-back").focus({ preventScroll: true });
}

const posterRule = `Catch a kind you have on display and its poster goes up for ${POSTER_HOURS} hours. More catches keep it up for as long as ${POSTER_LIMIT}. Fish without a poster draw a smaller crowd.`;

// `openSketch` shows a species in the sketchbook. Start at an exhibit, HOLD or "requests".
export function museum(el, saveChanges, openSketch, start) {
  const a = S.aquarium;
  const lists = new Map(),
    lives = new Map(),
    said = []; // at the glass, during this visit
  settle();
  let actions,
    btn,
    scene,
    update,
    at = start === HOLD ? a.front : start, // the exhibit in the middle of the gallery
    lastSecond = -1;
  const lifeOf = (i) => {
    if (!lives.has(i)) lives.set(i, newLife());
    return lives.get(i);
  };
  function reset(title) {
    $("sh").textContent = title;
    actions = [];
    btn = controls(actions);
    scene = null;
    update = null;
  }
  function show(html, scroll = 0) {
    const star = html.includes("watching") ? "" : newStars();
    if (star) html = `<p role="status" class="star">${star}</p>` + html;
    page(el, `<div class="museum">${html}</div>`, actions);
    el.scrollTop = star ? 0 : scroll;
    if (star) {
      saveChanges();
      A.win(2);
    }
    $("bX").focus({ preventScroll: true });
  }
  function commit(action, next) {
    if (!action()) return home("The museum has changed. Check the available spaces and prices.");
    saveChanges();
    A.tap();
    next();
  }
  const back = () => btn("‹ Museum", () => home(), "back");
  const wallet = () => lead(`You have ${fmt(S.coins)} coins.`);
  const onShow = () => destinations().filter((i) => i !== HOLD);
  // More people come to the exhibits that draw more.
  const crowd = (i) => {
    const n = stats(i).visitors;
    return n ? Math.max(1, Math.min(5, Math.round(Math.sqrt(n) / 2.4))) : 0;
  };
  // In fullscreen somebody at the glass says something, perhaps somebody else answers, and then it
  // is quiet for a while. The bubble stays over whoever is talking as they sway or the tank is panned.
  function chatter(i, box) {
    const life = lifeOf(i);
    let people = [], // as they are on the screen
      lines = [], // still to be said, by whom
      who = -1,
      speaking = false,
      next = 0;
    // Somebody close to the glass and on the screen
    const here = (v, seen, stay = 0.5, edge = 0) =>
      v && v.stay >= stay && v.x >= edge && v.x <= seen - edge;
    function start(swimmers, left, seen) {
      const near = people.flatMap((v, j) => (here(v, seen, 1, 24) ? [j] : []));
      // With nobody in view, the next one to be seen speaks.
      if (!near.length || !swimmers.length) return;
      // They talk about a fish that is in view as well.
      const fish = swimmers.filter((s) => s.x > left && s.x < left + seen).map((s) => s.p),
        known = fish.filter((p) => p.name || p.fav),
        p = pick(known.length && Math.random() < 0.6 ? known : fish);
      lines = smallTalk(p, near.map(isChild), said, {
        alone: swimmers.length === 1,
        school: fish.filter((q) => q.id === p.id).length,
        supper: life.food.length > 0,
        ...rumours(saveChanges),
      }).map(({ by, text }) => ({ who: near[by], text }));
    }
    function say({ who: j, text }, time) {
      who = j;
      box.textContent = text;
      // Wrapped text would leave the bubble wider than its words.
      const range = document.createRange();
      range.selectNodeContents(box);
      box.style.width = "";
      box.style.width = Math.ceil(range.getBoundingClientRect().width) + "px";
      speaking = true;
      next = time + reading(text);
    }
    // `from` is where the painting starts, and `left` where the screen does.
    return (time, swimmers, left, from) => {
      const seen = box.parentElement.clientWidth;
      people = life.visitors.map((v) => ({ ...v, x: v.x + from - left }));
      next ||= time + 2;
      if (speaking) {
        const gone = !here(people[who], seen);
        if (time >= next || gone) {
          speaking = false;
          if (gone) lines = [];
          // An answer comes as soon as the first bubble has faded.
          next = time + (lines.length ? 0.7 : 7);
        }
      } else if (time >= next) {
        if (!lines.length) start(swimmers, left, seen);
        const line = lines.shift();
        if (line && here(people[line.who], seen)) say(line, time);
        else if (line) {
          lines = [];
          next = time + 7;
        }
      }
      box.classList.toggle("on", speaking);
      const v = people[who];
      if (!v) return;
      const { left: x, tail } = bubble(v.x, box.offsetWidth, seen);
      box.style.setProperty("--tail", tail + "px");
      box.style.transform = `translate(${x}px, calc(${v.top - 14}px - 100%))`;
    };
  }

  /* ---------- The gallery ---------- */
  // Hints live in the save so returning players can go straight to the controls.
  const intro = (key, text) => (firstTime(key, saveChanges) ? lead(text) : "");

  // Short tasks stay over the current view (including fullscreen and filtered lists).
  function panel(title, content, guarded = false) {
    let dialog = el.querySelector("dialog");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "museum-panel";
      dialog.setAttribute("aria-labelledby", "panelTitle");
      el.querySelector(".museum").append(dialog);
      dialog.showModal();
      // Let the native modal handle Escape and Tab inside the game's sheet.
      dialog.onkeydown = (e) => e.stopPropagation();
      dialog.onclick = (e) => {
        if (e.target === dialog) dialog.close();
      };
      dialog.onclose = () => {
        if (!el.contains(dialog)) return;
        dialog.remove();
        for (const life of lives.values()) life.pick = 0;
        if (dialog.dataset.changed && !el.querySelector(".watching")) {
          if (el.querySelector(".residents"))
            return fishList(+dialog.dataset.changed, el.scrollTop);
          return home();
        }
        update?.();
      };
    }
    const acts = [],
      b = controls(acts);
    page(
      dialog,
      `<div class="panel-body"><div class="panel-title"><h3 id="panelTitle">${title}</h3>` +
        b("×", () => dialog.close(), "x", false, 'aria-label="Close details"') +
        "</div>" +
        content(b) +
        "</div>",
      acts,
      guarded,
    );
    dialog.querySelector(".x").focus({ preventScroll: true });
    return dialog;
  }

  // How wide a tank is on the screen in fullscreen
  const fullWidth = () => $("stage").clientWidth;
  // The gallery and fullscreen share the same swimming fish and tap targets. In fullscreen `pan` is
  // the strip that a wide tank scrolls along. The gallery shows the whole tank zoomed out.
  // The canvas in `pan` is two screens wide and scrolls with the strip, so the browser can slide it
  // along by itself however long a painting takes. Each painting moves it back under the screen.
  function liveTank(cv, i, pan = null) {
    const life = lifeOf(i),
      wide = screens(i),
      talk = pan && chatter(i, el.querySelector(".says")),
      people = Math.round((crowd(i) * (1 + wide)) / 2.5);
    let swimmers = [],
      from = 0, // where the canvas is along the tank
      last = 0; // how far it was scrolled at the last painting
    life.pick = 0;
    cv.onclick = (e) => {
      if (at !== i) return;
      const box = cv.getBoundingClientRect(),
        across = fullWidth() * wide,
        zoom = pan ? 1 : box.width / across,
        x = (e.clientX - box.left) / zoom + from,
        y = (e.clientY - box.top) / zoom,
        p = fishAt(swimmers, x, y, zoom);
      if (p) {
        A.tap();
        greet(life, p, x / across);
        resident(p);
      } else if (residents(i).length) {
        dropFood(life, x / across, (y * zoom) / box.height, wide);
        A.plop();
        if (feed(i)) saveChanges();
        update?.();
      }
    };
    // A picture for a postcard: what is on the screen, and more to either side
    const picture = () => {
      const { height } = cv.getBoundingClientRect(),
        screen = fullWidth(),
        width = Math.min(screen * wide, height * 1.45),
        shot = document.createElement("canvas");
      shot.getBoundingClientRect = () => ({ width, height });
      const left = pan.scrollLeft + (screen - width) / 2;
      paintTank(shot, a.tanks[i], residents(i), performance.now() / 1000, {
        life, people, wide, left, screen, near: true,
      });
      return shot;
    };
    const paint = (time) => {
      const screen = fullWidth(),
        view = { life, people, wide, screen, live: true };
      if (pan) {
        // Half a screen to spare on both sides, and more on the side it is moving toward
        const left = pan.scrollLeft,
          ahead = clamp((left - last) * 2, -screen / 4, screen / 4);
        from = clamp(Math.round(left + ahead - screen / 2), 0, screen * (wide - 2));
        Object.assign(view, { left: from, eye: left, near: true, frame: false, rest: left === last });
        last = left;
        cv.style.transform = `translateX(${from}px)`;
      }
      swimmers = paintTank(cv, a.tanks[i], residents(i), time, view);
      talk?.(time, swimmers, pan.scrollLeft, from);
      return swimmers;
    };
    // The canvas is already moving with the strip. Paint only if its end is about to show.
    const scrolled = (time) => {
      const screen = fullWidth(),
        left = pan.scrollLeft,
        spare = screen / 5;
      if (
        from > Math.max(0, left - spare) ||
        from + screen * 2 < Math.min(screen * wide, left + screen + spare)
      )
        paint(time);
      else talk(time, swimmers, left, from);
    };
    return Object.assign(paint, { picture, scrolled });
  }

  function visit(i) {
    if (i === HOLD) return fishList(HOLD);
    at = i;
    home();
  }
  function home(message = "", undo = null) {
    reset("Night Museum");
    if (!unlocked()) {
      show(
        lead("Sketch three kinds of fish to open your aquarium.") +
          lead(`${discovered()} of 3 species sketched`),
      );
      return;
    }
    const front = owned(a.front) ? a.front : 0,
      list = [front, ...onShow().filter((i) => i !== front)];
    if (!list.includes(at)) at = front;
    const rank = a.rank,
      waiting = claimable();
    let html =
      btn(`${"★".repeat(rank)} ${ranks[rank - 1]} ›`, reputation, "rating") +
      '<div class="viewfinder"><div class="gallery">' +
      list
        .map(
          (i) =>
            `<div class="tank exhibit" data-tank="${i}"><canvas role="img" aria-label="${tankName(i)}, ${residents(i).length} fish"></canvas></div>`,
        )
        .join("") +
      "</div>" +
      btn(
        '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 7V2H7 M13 2H18V7 M18 13V18H13 M7 18H2V13"/></svg>',
        () => watch(at),
        "over fullscreen",
        false,
        'aria-label="Fullscreen"',
      ) +
      "</div>";
    if (list.length > 1)
      html += `<div class="dots">${list
        .map((i) =>
          btn(
            "<i></i>",
            () => slide(i),
            "dot-button",
            false,
            `aria-label="${tankName(i)}" data-dot="${i}"`,
          ),
        )
        .join("")}</div>`;
    html +=
      '<div class="current-tank"></div>' +
      '<div class="museum-nav">' +
      btn("Fish", () => fishList(at), "buy alt") +
      (owned(HOLD) ? btn(`Holding ${occupancy(HOLD)}`, () => fishList(HOLD), "buy alt holding") : "") +
      btn("Decorate", () => decorate(at), "buy alt") +
      "</div>" +
      '<div class="till">' +
      btn('<b id="income"></b> ›<p id="visits"></p>', () => earnings(at), "total") +
      btn(
        "Collect",
        () => {
          const n = collect();
          saveChanges();
          A.coin();
          home(`Collected ${fmt(n)} coins.`);
        },
        "buy collect",
      ) +
      "</div>";
    if (message)
      html += `<div class="receipt"><p role="status">${message}</p>${undo ? btn("Undo", undo, "buy alt") : ""}</div>`;
    const canFeed = a.fish.some((p) => p.tank !== HOLD),
      canArrange = level("desk") === 3 && a.fish.length > 1;
    if (canFeed || canArrange) {
      html +=
        '<div class="museum-nav">' +
        (canFeed
          ? btn(
              "Feed all",
              () => {
                const unfed = hungry();
                if (!feedAll()) return;
                for (const i of unfed) dropFood(lifeOf(i), 0.5, 0.05, screens(i));
                saveChanges();
                A.plop();
                update();
              },
              "buy alt feed",
            )
          : "") +
        (canArrange ? btn("Arrange", organise, "buy alt") : "") +
        "</div>";
    }
    html +=
      '<div class="museum-nav">' +
      btn("Upgrades", () => shop(), "buy alt") +
      btn(
        waiting
          ? `Requests<i class="count" aria-label="${waiting} to claim">${waiting}</i>`
          : "Requests",
        () => visitors(),
        "buy alt",
      ) +
      "</div>";
    const newcomer = !a.hints.includes("gallery");
    if (!a.fish.length) html += intro("welcome", "Keep your next catch here to welcome visitors.");
    else
      html += intro(
        "gallery",
        "Tap a fish to meet it or the water to feed this tank. Feeding brings 10% more visitors for an hour.",
      );
    html += '<div class="suggestion"></div>';
    show(html);

    const gallery = el.querySelector(".gallery"),
      cards = [...gallery.children],
      dots = el.querySelectorAll("[data-dot]"),
      collectButton = el.querySelector(".collect"),
      feedButton = el.querySelector(".feed"),
      paint = cards.map((card, n) => liveTank(card.querySelector("canvas"), list[n]));
    const middle = (card) => card.offsetLeft - (gallery.clientWidth - card.offsetWidth) / 2;
    function slide(i) {
      gallery.scrollTo({
        left: middle(cards[list.indexOf(i)]),
        behavior: calm ? "auto" : "smooth",
      });
    }
    function summary() {
      const i = at,
        acts = [],
        b = controls(acts),
        { water, count } = setOf(i);
      dots.forEach((d) => d.setAttribute("aria-current", String(+d.dataset.dot === i)));
      const pinLabel = front === i ? "Shown first" : "Show first";
      const spaces = capacity(i) - residents(i).length;
      const pin =
        list.length > 1
          ? b(
              front === i ? "★" : "☆",
              () => {
                a.front = i;
                saveChanges();
                A.tap();
                home();
              },
              "pin",
              front === i,
              `aria-label="${pinLabel}" title="${pinLabel}"`,
            )
          : "";
      page(
        el.querySelector(".current-tank"),
        `<div class="plate"><h3>${tankName(i)}</h3>${pin}</div>` +
          b(
            `${occupancy(i)} fish · <span id="tankRate"></span> ›`,
            () => earnings(i),
            "tank-rate",
          ) +
          b(`${WATERS[water].name} · ${count}/8 ›`, () => shelf(i), "progress") +
          (spaces > 0 && residents(HOLD).length
            ? b(
                `Add fish from holding <small>${spaces} ${spaces === 1 ? "space" : "spaces"} free</small>`,
                () => addFromHolding(i),
                "buy add-held",
              )
            : ""),
        acts,
      );
      const tips = [];
      page(el.querySelector(".suggestion"), tip(i, controls(tips)), tips);
      update();
    }
    gallery.scrollLeft = middle(cards[list.indexOf(at)]);
    gallery.onscroll = () => {
      if (!el.contains(gallery)) return;
      const near = cards.reduce((x, y) =>
        Math.abs(middle(y) - gallery.scrollLeft) < Math.abs(middle(x) - gallery.scrollLeft) ? y : x,
      );
      if (at === +near.dataset.tank) return;
      at = +near.dataset.tank;
      summary();
    };
    // Only a sliver of each neighbour is visible between swipes.
    let previousLeft,
      besides = 0; // when they were last painted, as they need it less often
    scene = (time) => {
      const left = gallery.scrollLeft,
        moving = left !== previousLeft;
      previousLeft = left;
      const all = moving || time - besides > 0.16;
      if (all) besides = time;
      cards.forEach((card, n) => {
        if (!all && list[n] !== at) return;
        if (
          card.offsetLeft < left + gallery.clientWidth &&
          card.offsetLeft + card.offsetWidth > left
        )
          paint[n](time);
      });
    };
    update = () => {
      if (rank !== a.rank && !el.querySelector("dialog")) return home();
      const posters = postersUp();
      $("visits").textContent =
        fmt(Math.floor(a.today)) +
        " visitors today" +
        (posters ? ` · ${posters} ${posters === 1 ? "poster" : "posters"} up` : "");
      $("income").textContent = hourly(rate()) + " coins/h";
      const current = stats(at);
      $("tankRate").textContent = hourly(current.rate) + " coins/h" + (current.fed ? " · Fed" : "");
      collectButton.disabled = a.till < 1;
      collectButton.textContent = "Collect " + fmt(Math.floor(a.till));
      if (feedButton) {
        feedButton.disabled = !hungry().length;
        feedButton.textContent = feedButton.disabled ? "All fed" : "Feed all";
      }
    };
    summary();
    scene(performance.now() / 1000);
    // Once somebody lives here, and not together with the first hint
    if (canFeed && !newcomer && firstTime("posters", saveChanges)) posterHint();
  }
  function posterHint() {
    panel(
      "Harbour posters",
      (b) =>
        lead("Your sketches draw visitors to the fish on display.") +
        lead(posterRule) +
        b("Back to the museum", () => el.querySelector("dialog").close(), "wide"),
    );
  }
  function organise() {
    const plan = arrange();
    if (plan.gain < 0.1) return home("Everyone is already in a good place.");
    const old = settleInto(plan.homes);
    if (!old) return home("The museum has changed. Try again.");
    saveChanges();
    A.win(1);
    let receipt = `Rearranged · ${effect({ gain: plan.liveGain, set: null })} now`;
    // Food and posters can cancel out the gain for now, so say what it is without them.
    if (plan.liveGain <= 0 && passing())
      receipt += `<br>${effect({ gain: plan.gain, set: null })} once food and posters wear off`;
    home(receipt, () => {
      const done = settleInto(old);
      saveChanges();
      home(done ? "Everyone is back where they were." : "The museum has changed since then.");
    });
  }
  function tabs(options, active) {
    return (
      '<div class="tabs">' +
      options
        .map(([label, action], n) =>
          btn(label, action, "", false, `aria-pressed="${n === active}"`),
        )
        .join("") +
      "</div>"
    );
  }
  const shopTabs = (active) =>
    back() +
    tabs(
      [
        ["Tanks", () => shop()],
        ["Facilities", () => facilities()],
      ],
      active,
    ) +
    wallet();

  function shop() {
    reset("Upgrades");
    show(
      shopTabs(0) +
        exhibits
          .map(({ name, size, cost }, i) => {
            const reason = requirement(i);
            return row(
              name,
              `${owned(i) ? capacity(i) : size + 2 * level("space")} places${reason ? " · " + reason : ""}`,
              owned(i)
                ? btn("Visit", () => visit(i), "buy alt")
                : btn(
                    fmt(cost),
                    () =>
                      commit(
                        () => expand(i),
                        () => visit(i),
                      ),
                    "buy",
                    !!reason || cost > S.coins,
                  ),
            );
          })
          .join(""),
    );
  }
  function buyFacility(key) {
    const y = el.scrollTop;
    commit(
      () => upgrade(key),
      () => {
        facilities(y);
        if (key === "hold" && firstTime("holding", saveChanges))
          panel("Holding tank ready", (b) =>
            lead("Keep fish here when your exhibits are full. To start earning tickets, open Holding in the museum and choose Put on display.") +
            b("View holding tank", () => fishList(HOLD), "wide") +
            b("Back to upgrades", () => facilities(y), "wide alt"),
          );
      },
    );
  }
  function facilities(scroll = 0) {
    reset("Upgrades");
    show(
      shopTabs(1) +
        intro(
          "facilities",
          `Each visitor pays ${ticket().toFixed(2)} coins. Each upgrade adds its effect per level.`,
        ) +
        Object.entries(upgrades)
          .map(([k, [title, text, costs, rank = 1]]) => {
            const cost = costs[level(k)],
              locked = rank > a.rank;
            return row(
              title + ` · ${level(k)}/3`,
              text + (locked ? " · Needs two stars" : ""),
              btn(
                cost ? fmt(cost) : "Finished",
                () => buyFacility(k),
                "buy",
                locked || !cost || cost > S.coins,
              ),
            );
          })
          .join(""),
      scroll,
    );
  }

  /* ---------- Requests ---------- */
  function reputation() {
    panel(`${"★".repeat(a.rank)} ${ranks[a.rank - 1]}`, () => {
      if (a.rank === 5)
        return lead("Your gilded hull is in Gear. A crown of stars awaits in every tank.");
      const [sp, v, r] = nextRank[a.rank];
      return (
        lead(`Next star · ${ranks[a.rank]}`) +
        row(
          "Species on display",
          "Most at once, excluding holding tanks",
          `<b>${a.record}/${sp}</b>`,
        ) +
        (v ? row("Lifetime visitors", "", `<b>${fmt(Math.floor(a.visitors))}/${fmt(v)}</b>`) : "") +
        (r ? row("Requests met", "", `<b>${requestsMet()}/${r}</b>`) : "") +
        lead(
          "Two stars open the gift shop and requests. Three unlock fireflies, four unlock premium frames and five bring museum and boat decorations.",
        )
      );
    });
  }
  function visitors(message = "", scroll = 0) {
    reset("Requests");
    let html = back();
    if (message) html += `<p role="status" class="receipt">${message}</p>`;
    if (a.rank === 1) {
      html +=
        lead("Requests open at two stars.") + btn("View star progress", reputation, "buy alt");
    } else {
      html += intro(
        "requests",
        "Visitors ask for new catches. Standing requests use any fish in one exhibit. Neither expires.",
      );
      const groups = { ready: [], door: [], standing: [], done: [] };
      openAsks().forEach((ask, k) => {
        const gift =
            ask.gift === "place"
              ? "an extra place"
              : ask.gift
                ? ornaments[ask.gift].toLowerCase()
                : "",
          met = answered(ask);
        groups[met ? "ready" : "door"].push(
          `<div class="ask"><h3>${askTitle(ask)}</h3><p class="quote">“${askLine(ask)}”<br><span>${askFrom(ask)}</span></p><p>${askGoal(ask)}</p><p><b>${fmt(ask.pay)} coins${gift ? " and " + gift : ""}</b></p><div class="ask-foot">` +
            (met
              ? btn("Claim", () => {
                  if (!claimAsk(k)) return visitors();
                  saveChanges();
                  A.coin();
                  visitors(
                    `“${askThanks(ask)}” ${askFrom(ask)} left ${fmt(ask.pay)} coins${ask.gift === "place" ? ". One exhibit has an extra place" : gift ? " and brought " + gift + " for your tanks" : ""}.`,
                  );
                })
              : btn(
                  "Ask somebody else",
                  () => {
                    const y = el.scrollTop;
                    commit(
                      () => passAsk(k),
                      () => visitors("", y),
                    );
                  },
                  "buy alt",
                )) +
            "</div></div>",
        );
      });
      requests.forEach(([title, desc, pay], n) => {
        const met = ready(n),
          done = a.done.includes(n),
          // the first six each bring an ornament as well
          gets = `${fmt(pay)} coins${n < 6 ? ` and ${ornaments[n + 1].toLowerCase()}` : ""}`;
        // the request for hidden kinds is kept quiet until there is one
        if (n === 6 && !done && !S.aquarium.fish.some((p) => BY[p.id].hid)) return;
        groups[done ? "done" : met ? "ready" : "standing"].push(
          row(
            title,
            `${desc}<br>${gets}`,
            met
              ? btn("Claim", () =>
                  commit(
                    () => claim(n),
                    () => visitors(`Claimed ${gets}.`),
                  ),
                )
              : "",
          ),
        );
      });
      for (const [key, heading] of [
        ["ready", "Ready to claim"],
        ["door", "At the door"],
        ["standing", "Standing requests"],
      ])
        if (groups[key].length)
          html += `<h3 class="requests-heading">${heading}</h3>` + groups[key].join("");
      if (groups.done.length)
        html += `<details><summary>Completed · ${groups.done.length}</summary>${groups.done.join("")}</details>`;
      saveChanges();
    }
    show(html, scroll);
    const rank = a.rank;
    update = () => {
      if (rank !== a.rank && !el.querySelector("dialog")) visitors();
    };
  }

  function watch(i) {
    reset(tankName(i));
    const look = (way) =>
      pan.scrollBy({ left: way * pan.clientWidth * 0.8, behavior: calm ? "auto" : "smooth" });
    show(
      `<div class="tank watching"><div class="pan" tabindex="0" role="group" aria-label="${tankName(i)}, scroll sideways to look around">` +
        `<div style="--wide:${screens(i)}"><canvas role="img" aria-label="${tankName(i)}"></canvas></div></div>` +
        (a.tanks[i].premium ? '<div class="gilt"></div>' : "") +
        '<div class="says" aria-hidden="true"></div>' +
        btn("‹ Back", () => home(), "over") +
        btn(CARD_ICON, postcard, "over to-postcard", false, 'aria-label="Make a postcard"') +
        btn("‹", () => look(-1), "look", false, 'aria-label="Look left"') +
        btn("›", () => look(1), "look right", false, 'aria-label="Look right"') +
        "</div>",
    );
    // Painted at once, so the picture is of the moment the button was pressed
    function postcard() {
      const view = paint.picture(),
        dialog = panel("Postcard", () => '<div class="postcard"></div>');
      A.tap();
      showPostcard(
        dialog.querySelector(".postcard"),
        () => tankPostcard(view, tankName(i), residents(i).length),
        tankName(i),
      );
    }
    const pan = el.querySelector(".pan"),
      paint = liveTank(pan.querySelector("canvas"), i, pan);
    scene = paint;
    const fish = paint(performance.now() / 1000);
    // Start where most of the fish are.
    const around = (x) =>
        fish.reduce((n, s) => n + Math.max(0, 1 - Math.abs(s.x - x) / pan.clientWidth), 0),
      middle = fish.map((s) => s.x).sort((x, y) => around(y) - around(x))[0] ?? pan.scrollWidth / 2;
    pan.scrollLeft = middle - pan.clientWidth / 2;
    const [left, right] = el.querySelectorAll(".look");
    const moved = () => {
      if (!pan.isConnected) return;
      left.classList.toggle("end", pan.scrollLeft < 2);
      right.classList.toggle("end", pan.scrollLeft > pan.scrollWidth - pan.clientWidth - 2);
      paint.scrolled(performance.now() / 1000);
    };
    pan.onscroll = moved;
    moved();
    dragToPan(pan);
    el.querySelector(".over").focus();
  }
  function earnings(i) {
    const current = stats(i),
      left = Math.ceil((a.tanks[i].fed - Date.now()) / 60000);
    panel(
      "Ticket income",
      () =>
        row(
          "Night Museum",
          `${ticket().toFixed(2)} coins per visitor · Up to ${offlineHours()} hours away`,
          `<b>${hourly(rate())} coins/h</b>`,
        ) +
        row(
          tankName(i),
          `${hourly(current.visitors)} visitors/h`,
          `<b>${hourly(current.rate)} coins/h</b>`,
        ) +
        lead(
          `${current.base.toFixed(1)} points` +
            current.bonuses
              .map(
                ([k, n, count]) =>
                  `<br>${k} · +${n}% for ${count === current.fish.length ? "everyone" : count + " of " + current.fish.length}`,
              )
              .join("") +
            (left > 0 ? `<br>Fed · 10% more visitors for ${left} min` : ""),
        ) +
        lead(posterRule) +
        "<details><summary>How appeal works</summary>" +
        lead(
          "Common fish are worth 2 points, uncommon 5, rare 12 and legends 20. Moonlit fish are worth double, and trophies half as much again. Ten points bring two visitors an hour, or twenty while a poster is up.",
        ) +
        lead(
          "Bonuses go only to the fish that qualify. A second fish of the same kind anywhere in the museum earns half, a third a third. Small schooling fish earn in full up to three.",
        ) +
        "</details>",
    );
  }

  function shelf(i) {
    const { water, members, count } = setOf(i);
    panel(
      `${WATERS[water].name} · ${count}/8`,
      (b) =>
        '<div class="shelf">' +
        members
          .map(({ f, here, elsewhere }) => {
            const seen = !!S.sp[f.id],
              where = here
                ? "Here"
                : elsewhere
                  ? tankName(elsewhere.tank)
                  : seen
                    ? "Not kept"
                    : "Not yet seen";
            return b(
              `${mini(f.id, false, here)}<b>${seen ? f.name : "?"}</b><span>${where}</span>`,
              () => openSketch(f.id, i),
              "kind" + (here ? " here" : ""),
            );
          })
          .join("") +
        "</div>" +
        lead("A complete set earns 40% more."),
    );
  }

  // One thing worth doing, with the button that does it.
  function tip(i, btn) {
    const best = advice(i);
    if (!best) return "";
    if (best.kind === "set")
      return `<p class="lead tip-line">${best.left === 1 ? "One more kind completes" : `${best.left} more kinds complete`} ${WATERS[best.w].name}. A complete set earns 40% more.</p>`;
    const again = () => visit(i);
    if (best.kind === "scenery")
      return row(
        `Try ${WATERS[best.w].name} scenery`,
        effect({ gain: best.gain, set: null }),
        btn("Change", () => commit(() => scenery(i, best.w), again)),
      );
    return row(
      best.kind === "move"
        ? `Bring in ${name(best.p)}`
        : `Swap ${name(best.q)} for ${name(best.p)}`,
      effect({ gain: best.gain, set: null }) + " · From the holding tanks",
      best.kind === "move"
        ? btn("Move", () => commit(() => move(best.p, i), again))
        : btn("Swap…", () => confirmSwap(best.p, best.q)),
      picture(best.p),
    );
  }
  function fishList(i, scroll = 0) {
    reset(i === HOLD ? "Holding tank" : "Fish");
    const fish = residents(i);
    let html = back();
    if (owned(HOLD))
      html += tabs(
        [
          [tankName(at), () => fishList(at)],
          [`Holding ${occupancy(HOLD)}`, () => fishList(HOLD)],
        ],
        i === HOLD ? 1 : 0,
      );
    if (i === HOLD)
      html += lead("Fish here are safe. Only fish on display earn tickets and count toward requests and stars.");
    else html += `<h3>${tankName(i)} · ${occupancy(i)}</h3>`;
    if (fish.length) html += '<div class="residents"></div>';
    else
      html += lead(
        i === HOLD
          ? "Keep your next catch here or move a fish here from an exhibit."
          : "Keep your next catch here or move a fish from another tank.",
      );
    show(html);
    if (!fish.length) return;
    if (!lists.has(i)) lists.set(i, { sort: "oldest", query: "", page: 0 });
    const open = (p) => {
      // It shows itself for a while, so that it can be found in its tank afterwards.
      if (BY[p.id].hides) lifeOf(i).show = 8;
      resident(p);
    };
    residentList(el.querySelector(".residents"), fish, lists.get(i), open, {
      display: i === HOLD ? (p) => relocate(p, true) : undefined,
    });
    el.scrollTop = scroll;
  }

  const posterState = (p) => {
    if (p.tank === HOLD) return "";
    const left = posterLeft(p.id);
    return lead(
      left
        ? `Poster up · A bigger crowd for ${remaining(left)}`
        : "No poster up. Catch another of its kind to bring a crowd.",
    );
  };
  function resident(p) {
    panel(
      name(p),
      (b) =>
        `<div class="placard">${picture(p)}<div><p>${p.name ? displayName(p) + " · " : ""}${info(p)}</p><p class="note">${BY[p.id].note}</p></div>` +
        b(
          p.fav ? "♥" : "♡",
          () => {
            p.fav = !p.fav;
            el.querySelector("dialog").dataset.changed = p.tank;
            saveChanges();
            A.tap();
            resident(p);
          },
          "heart",
          false,
          `aria-label="Favourite" aria-pressed="${!!p.fav}"`,
        ) +
        "</div>" +
        posterState(p) +
        '<div class="museum-nav">' +
        b("Rename", () => rename(p), "buy alt") +
        b("Move", () => relocate(p), "buy alt") +
        "</div>" +
        b("More details ›", () => detail(p), "more"),
    );
  }
  const backToFish = (p, b) => b("‹ " + name(p), () => resident(p), "back");
  function rename(p) {
    const dialog = panel(
      "Rename",
      (b) =>
        backToFish(p, b) +
        '<div class="naming"><input aria-label="Fish name" placeholder="Give me a name" maxlength="24" autocomplete="off">' +
        b("Done", () => resident(p)) +
        "</div>",
    );
    const input = dialog.querySelector("input");
    input.value = p.name;
    input.oninput = () => {
      p.name = input.value.trim().slice(0, 24);
      dialog.dataset.changed = p.tank;
      saveChanges();
    };
    input.onkeydown = (e) => {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        resident(p);
      }
    };
    input.focus();
    input.select();
  }
  function detail(p) {
    panel(
      "Resident",
      (b) =>
        backToFish(p, b) +
        `<h3>${displayName(p)}</h3>` +
        lead(info(p)) +
        lead(
          `${p.personality} · ${BY[p.id].myth ? "A myth" : WATERS[BY[p.id].w].name} · ${WXN[p.weather] || "clear skies"} · ${new Date(p.caught).toLocaleDateString()}`,
        ) +
        lead(
          `${fmt(Math.floor(p.visitors))} visitors attracted · ${fmt(Math.floor(p.earned))} coins earned`,
        ) +
        (p.fav ? lead("Visitors notice favourites, and Arrange leaves them in place.") : "") +
        b("Release…", () => confirmRelease(p), "wide alt"),
    );
  }
  function confirmRelease(p) {
    const i = p.tank,
      fromList = !!el.querySelector(".residents"),
      scroll = el.scrollTop;
    panel(
      "Release this fish?",
      (b) =>
        lead(
          `Release ${name(p)} ${BY[p.id].myth ? "and let it go its own way" : `back into ${WATERS[BY[p.id].w].name}`}? You won’t be paid again, and this cannot be undone.`,
        ) +
        b(
          "Release for good",
          () =>
            commit(
              () => move(p, null),
              () => (fromList ? fishList(i, scroll) : home()),
            ),
          "wide danger",
        ) +
        b("Keep this fish", () => resident(p), "wide alt"),
      true,
    );
  }
  function addFromHolding(dest) {
    const dialog = panel(`Add to ${tankName(dest)}`, () =>
      lead("Tap a fish to move it from holding into this exhibit.") + '<div class="residents"></div>',
    );
    const fish = residents(HOLD);
    residentList(
      dialog.querySelector(".residents"),
      fish,
      { sort: "gain", query: "", page: 0 },
      (p) => commit(() => move(p, dest), () => visit(dest)),
      { changes: new Map(fish.map((p) => [p, forecast([[p, dest]])])) },
    );
  }
  function relocate(p, fromHoldingList = false) {
    const others = destinations()
      .filter((d) => d !== p.tank)
      .sort((a, b) => Number(room(b)) - Number(room(a)));
    panel(
      "Move fish",
      (b) =>
        (fromHoldingList ? lead(`Choose an exhibit for ${name(p)}.`) : backToFish(p, b)) +
        (others.length
          ? others
              .map((dest) =>
                row(
                  tankName(dest),
                  `${occupancy(dest)} · ${room(dest) ? effect(forecast([[p, dest]])) : "Full"}`,
                  room(dest)
                    ? b("Move", () =>
                        commit(
                          () => move(p, dest),
                          () => visit(dest),
                        ),
                      )
                    : b("Swap…", () => trade(p, dest, () => relocate(p, fromHoldingList)), "buy alt"),
                ),
              )
              .join("")
          : lead("Add another tank to move this fish.") + b("Upgrades", () => shop(), "buy alt")),
    );
  }
  function trade(p, dest, backToMove, list = { sort: "gain", query: "", page: 0 }) {
    const dialog = panel(
      "Swap",
      (b) =>
        b("‹ Move fish", backToMove, "back") +
        lead(`Choose a fish from ${tankName(dest)} to trade places with ${name(p)}.`) +
        '<div class="residents"></div>',
    );
    const fish = residents(dest);
    residentList(
      dialog.querySelector(".residents"),
      fish,
      list,
      (q) => confirmSwap(p, q, () => trade(p, dest, backToMove, list)),
      { changes: new Map(fish.map((q) => [q, swapForecast(p, q)])) },
    );
  }
  function swapForecast(p, q) {
    return forecast([
      [p, q.tank],
      [q, p.tank],
    ]);
  }
  function confirmSwap(p, q, backToList) {
    const dest = q.tank;
    const journey = (fish, to) =>
      row(`${name(fish)}<br>→ ${tankName(to)}`, `${fish.cm} cm · ${quality(fish)}`, "", picture(fish));
    panel(
      "Swap these fish?",
      (b) =>
        (backToList ? b("‹ Choose another fish", backToList, "back") : "") +
        journey(p, dest) + journey(q, p.tank) +
        `<div class="income-preview">${incomePreview(swapForecast(p, q))}</div>` +
        b("Swap fish", () => commit(() => swap(p, q), () => visit(dest)), "wide") +
        b("Cancel", () => el.querySelector("dialog").close(), "wide alt"),
      true,
    );
  }
  function decorate(i, scroll = 0) {
    reset("Decorate");
    const t = a.tanks[i],
      owned = ornamentsOwned(),
      lasting = () => rate(undefined, undefined, Infinity),
      before = lasting();
    const choice = (attr, n, label, on, act) =>
      btn(
        `<canvas></canvas><b>${label}</b>`,
        act,
        "swatch",
        false,
        `aria-pressed="${on}" data-${attr}="${n}"`,
      );
    const redo = (note) => {
      const y = el.scrollTop;
      saveChanges();
      A.tap();
      decorate(i, y);
      $("sceneNote").innerHTML = note;
    };
    show(
      back() +
        '<div class="tank preview"><canvas></canvas></div>' +
        '<div id="sceneNote" role="status">' +
        intro("decor", "Fish from the water you choose earn 15% more.") +
        "</div>" +
        '<div class="swatches">' +
        WATERS.slice(0, S.open)
          .map((w, n) =>
            choice("water", n, w.name, t.habitat === n, () => {
              if (scenery(i, n)) redo(effect({ gain: lasting() - before, set: null }));
            }),
          )
          .join("") +
        "</div><h3>Ornaments</h3>" +
        (owned.length
          ? intro(
              "ornaments",
              `Choose up to ${MAX_ORNAMENTS} ornaments. They only change how the tank looks.`,
            )
          : lead("Earn decorations through requests and stars.")) +
        '<div class="swatches">' +
        owned
          .map((n) =>
            choice("ornament", n, ornaments[n], t.decor.includes(n), () => {
              if (toggleOrnament(i, n))
                redo(`${t.decor.length} of ${MAX_ORNAMENTS} ornaments in place.`);
            }),
          )
          .join("") +
        "</div>" +
        (a.rank >= 4
          ? row(
              "Premium frame",
              t.premium
                ? "Gilded · 25% more appeal"
                : `25% more appeal · ${fmt(S.coins)} coins available`,
              t.premium
                ? "Owned"
                : btn(
                    fmt(premiumCost),
                    () =>
                      commit(
                        () => promote(i),
                        () => decorate(i, el.scrollTop),
                      ),
                    "buy",
                    S.coins < premiumCost,
                  ),
            )
          : ""),
      scroll,
    );
    const cv = el.querySelector(".preview canvas"),
      fish = residents(i),
      life = lifeOf(i);
    life.pick = 0;
    scene = (time) => paintTank(cv, t, fish, time, { life, wide: screens(i), screen: fullWidth(), live: true });
    scene(performance.now() / 1000);
    el.querySelectorAll("[data-water]").forEach((b) =>
      paintTank(b.querySelector("canvas"), { habitat: +b.dataset.water, decor: [] }, [], 0),
    );
    el.querySelectorAll("[data-ornament]").forEach((b) => {
      const small = b.querySelector("canvas"),
        n = +b.dataset.ornament;
      if (n === 8) return void paintTank(small, { habitat: t.habitat, decor: [8] }, [], 0);
      const scale = Math.min(devicePixelRatio, 2),
        w = (small.width = small.clientWidth * scale),
        h = (small.height = small.clientHeight * scale),
        c = small.getContext("2d");
      c.fillStyle = WATERS[t.habitat].water[1];
      c.fillRect(0, 0, w, h);
      c.fillStyle = WATERS[t.habitat].bed;
      c.fillRect(0, h * 0.88, w, h);
      // a little smaller than in the tank, to fit the tallest
      c.translate(w / 2, h * 0.93);
      c.scale(scale * 0.95, scale * 0.95);
      paintOrnament(c, n, 0, WATERS[t.habitat], scale * 0.95);
    });
  }
  if (start === "requests") visitors();
  else if (start === HOLD && owned(HOLD)) fishList(HOLD);
  else home();
  let lastPaint = 0,
    cost = 0; // how long a painting takes, in milliseconds
  return () => {
    // The time of this frame, which is as even as the screen. The clock is not, as there is work before this.
    const now = document.timeline.currentTime;
    // Up to 120 times a second, like the lake. Where painting is slow, a third of the time is left for the
    // rest, so that it settles on fewer frames that are evenly apart.
    if (scene && now - lastPaint > (calm ? 1000 : Math.max(6, cost * 1.5))) {
      const start = performance.now();
      scene(now / 1000);
      cost += (Math.min(performance.now() - start, 20) - cost) * 0.05;
      lastPaint = now;
    }
    if (Math.floor(now / 1000) !== lastSecond) {
      lastSecond = Math.floor(now / 1000);
      settle();
      update?.();
    }
  };
}

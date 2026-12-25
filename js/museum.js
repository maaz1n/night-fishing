import { S } from "./state.js";
import { BY, WATERS, WXN, litOf } from "./data.js";
import { $, fmt, calm, tapGuard } from "./util.js";
import { paintInto } from "./fish.js";
import { paintTank, paintOrnament, fishAt } from "./aquarium-art.js";
import { newLife, dropFood, greet } from "./swim.js";
import { remark, askTitle, askFrom, askLine, askGoal } from "./visitors.js";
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
  ornaments,
  ornamentsOwned,
  toggleOrnament,
  scenery,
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
  forecast,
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
  name.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const name = (p) => (p.name ? escapeName(p.name) : displayName(p));
const info = (p) => `${p.cm} cm · ${quality(p)} · ${appeal(p)} appeal`;
const occupancy = (i) => `${residents(i).length}/${capacity(i)}`;
const lead = (text) => `<p class="lead">${text}</p>`;
const row = (title, text, button = "", picture = "") =>
  `<div class="row${picture ? " pictured" : ""}">${picture}<div><h3>${title}</h3><p>${text}</p></div>${button}</div>`;
// A small picture of a fish, painted once it is on the page.
const mini = (id, lit, known = true) =>
  `<canvas class="mini${lit ? " lit" : ""}" data-fish="${id}" ${known ? "" : "data-shadow"} aria-hidden="true"></canvas>`;
const picture = (p) => mini(p.id, p.lit);
function paintMinis(el) {
  el.querySelectorAll("canvas[data-fish]").forEach((cv) => {
    const f = BY[cv.dataset.fish];
    paintInto(cv, cv.classList.contains("lit") ? litOf(f) : f, !("shadow" in cv.dataset));
  });
}
// What a change does to the whole museum's income
function effect({ gain, set }) {
  const coins = Math.round(gain);
  const text = coins
    ? `<b class="${coins > 0 ? "gain" : "loss"}">${coins > 0 ? "+" : "−"}${fmt(Math.abs(coins))} coins/h</b>`
    : "Same income";
  return text + (set === null ? "" : ` · Completes ${WATERS[set].name}`);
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
  return (text, action, style = "buy", disabled = false) =>
    `<button class="${style}" data-act="${actions.push(action) - 1}" ${disabled ? "disabled" : ""}>${text}</button>`;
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
  const sheet = root.closest("#card, #body");
  sheet.scrollTop += root.getBoundingClientRect().top - sheet.getBoundingClientRect().top - 6;
}
// `change` gives the forecast for choosing a fish, when choosing one changes the income.
function residentList(root, fish, list, select, change) {
  const perPage = 8,
    changes = new Map(change ? fish.map((p) => [p, change(p)]) : []);
  const sorts = change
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
    const actions = [],
      button = controls(actions);
    page(
      grid,
      matches
        .slice(start, start + perPage)
        .map((p) =>
          button(
            `${picture(p)}<b>${p.fav ? "♥ " : ""}${name(p)}</b><span>${p.cm} cm · ${quality(p)}</span><span>${changes.has(p) ? effect(changes.get(p)) : `${appeal(p)} appeal`}</span>`,
            () => select(p),
            "resident",
          ),
        )
        .join("") || '<p role="status">No matching fish.</p>',
      actions,
    );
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

export function catchNote(p) {
  if (!unlocked()) return lead(`Sketch ${3 - discovered()} more species to open the aquarium.`);
  const f = BY[p.id],
    desk = level("desk"),
    same = S.aquarium.fish
      .filter((q) => q.id === p.id)
      .sort((a, b) => appeal(b) - appeal(a) || b.cm - a.cm);
  let text = quality(p) + " · " + appeal(p) + " appeal";
  // Until the first resident moves in
  const opening = S.aquarium.serial
    ? ""
    : '<p class="new">The aquarium is open</p>' +
      lead("Keep this fish to welcome your first visitors. You’re paid either way.");
  if (same.length)
    text += `<br>Best kept · ${same[0].cm} cm · ${quality(same[0])} · ${appeal(same[0])} appeal`;
  if (desk) text += `<br>Size range · ${f.c0}–${f.c1} cm`;
  if (desk >= 2) text += `<br>Prefers ${WATERS[f.w].name} scenery`;
  return opening + lead(text);
}
export function chooseTank(el, p, finish, back, replace) {
  const actions = [],
    btn = controls(actions),
    groups = [];
  let html = `${picture(p)}<h2>${displayName(p)}</h2>${lead(info(p))}`;
  const place = (i, old) => {
    if (keep(p, i, old?.uid)) finish(i);
  };
  const trading = (old) =>
    forecast([
      [p, old.tank],
      [old, null],
    ]);
  if (replace) {
    html +=
      lead(`Release ${name(replace)} from ${tankName(replace.tank)}? You won’t be paid again, and this cannot be undone.`) +
      lead(info(replace) + "<br>" + effect(trading(replace))) +
      btn("Release and replace", () => place(replace.tank, replace), "wide danger") +
      btn("Keep my resident", () => chooseTank(el, p, finish, back), "wide alt");
  } else {
    html += lead("Choose a home. Your sketch payment stays the same.");
    // Put every available home before the list of possible replacements.
    const available = destinations()
      .filter(room)
      .map((i) => ({ i, change: forecast([[p, i]]) }))
      .sort((x, y) => (x.i === HOLD) - (y.i === HOLD) || y.change.gain - x.change.gain);
    for (const { i, change } of available)
      html += row(
        tankName(i),
        `${occupancy(i)} · ${i === HOLD ? "Off display" : effect(change)}`,
        btn("Keep here", () => place(i)),
      );
    const price = storagePrice();
    if (!available.length && price != null) {
      html += row(
        "Add 4 holding spaces",
        `Keep this fish off display. You have ${fmt(S.coins)} coins.`,
        btn(
          `Buy & keep<br>${fmt(price)} coins`,
          () => {
            if (buyStorageAndKeep(p, price)) finish(HOLD);
          },
          "buy",
          S.coins < price,
        ),
      );
    }
    html += btn("Back to catch", back, "wide alt");
    for (const i of destinations()) {
      const can = room(i);
      const candidates = residents(i).filter((q) => !can || q.id === p.id);
      if (!candidates.length) continue;
      if (candidates.length > 4) {
        groups.push(candidates);
        html += `<details class="replace-list"><summary>Replace in ${tankName(i)} · ${occupancy(i)}</summary><div class="residents"></div></details>`;
        continue;
      }
      html += `<h3 class="replace-title">${tankName(i)}${can ? "" : " · Full"}</h3>`;
      const changes = candidates.map((old) => [old, trading(old)]);
      changes.sort((x, y) => y[1].gain - x[1].gain);
      for (const [old, change] of changes)
        html += row(
          name(old),
          `${old.cm} cm · ${quality(old)}<br>${i === HOLD ? "Off display" : effect(change)}`,
          btn("Replace…", () => chooseTank(el, p, finish, back, old), "buy alt"),
          picture(old),
        );
    }
  }
  page(el, html, actions, true);
  el.querySelectorAll(".residents").forEach((root, index) => {
    residentList(
      root,
      groups[index],
      { sort: "gain", query: "", page: 0 },
      (old) => chooseTank(el, p, finish, back, old),
      trading,
    );
  });
  el.querySelector(replace ? ".alt" : "button:not(:disabled)").focus({ preventScroll: true });
}

// `openSketch` shows a species in the sketchbook, and `start` is the exhibit to come back to.
export function museum(el, saveChanges, openSketch, start) {
  const a = S.aquarium;
  const lists = new Map(),
    lives = new Map();
  settle();
  let actions,
    btn,
    scene,
    update,
    at = null, // the exhibit in the middle of the gallery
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
  function show(html, scroll = 0, guarded = false) {
    const star = html.includes("watching") ? "" : newStars();
    if (star) html = `<p role="status" class="star">${star}</p>` + html;
    page(el, `<div class="museum">${html}</div>`, actions, guarded);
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
  // Somebody at the glass says something, then it is quiet for a while.
  function chatter(i) {
    let slot = -1;
    return (time) => {
      const now = Math.floor(time / 7);
      if (now === slot) return;
      slot = now;
      const box = el.querySelector(`[data-says="${i}"]`),
        fish = residents(i);
      if (!box) return;
      box.classList.toggle("on", now % 2 === 1 && fish.length > 0);
      if (now % 2 === 0 || !fish.length) return;
      const known = fish.filter((p) => p.name || p.fav),
        from = known.length && Math.random() < 0.6 ? known : fish,
        p = from[Math.floor(Math.random() * from.length)];
      box.innerHTML = remark(p, escapeName(p.name));
    };
  }
  const says = (i) => `<q class="says" data-says="${i}" aria-hidden="true"></q>`;

  /* ---------- The gallery ---------- */
  function home(message = "", undo = null) {
    reset("Night Museum");
    if (!unlocked()) {
      show(
        `<p class="letter">I found a little tank behind the stairs. It still holds water.\n\nSketch three kinds of fish and we can open an aquarium together.\n\nA., Night Keeper</p>` +
          lead(`${discovered()} of 3 species sketched`),
      );
      return;
    }
    const front = owned(a.front) ? a.front : 0,
      list = [front, ...onShow().filter((i) => i !== front)];
    if (!list.includes(at))
      at = residents(front).length ? front : (list.find((i) => residents(i).length) ?? front);
    let html =
      `<div class="gallery${list.length > 1 ? "" : " single"}">` +
      list
        .map(
          (i) =>
            `<div class="exhibit" data-tank="${i}">` +
            btn(`<canvas></canvas>${says(i)}`, () => tank(i), "tank").replace(
              "<button",
              `<button aria-label="Visit ${tankName(i)}"`,
            ) +
            `<div class="plate"><h3>${tankName(i)}</h3><p>${occupancy(i)} fish · <span data-rate="${i}"></span> coins/h</p></div></div>`,
        )
        .join("") +
      "</div>";
    if (list.length > 1)
      html += `<div class="dots">${list
        .map((i) =>
          btn("<i></i>", () => slide(i), "dot-button").replace(
            "<button",
            `<button aria-label="${tankName(i)}" data-dot="${i}"`,
          ),
        )
        .join("")}</div>`;
    html +=
      `<div class="till"><div><b id="rank"></b><p id="visits"></p><p id="income"></p></div>` +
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
      `</div>`;
    if (message)
      html += `<div class="receipt"><p role="status">${message}</p>${undo ? btn("Undo", undo, "buy alt") : ""}</div>`;
    const asks = openAsks(),
      waiting = asks.filter(answered).length + requests.filter((_, n) => ready(n)).length;
    html +=
      `<div class="museum-nav">` +
      btn("Expand", build, "buy alt") +
      btn("Upgrades", () => shop(), "buy alt") +
      btn(
        waiting
          ? `Visitors<i class="count" aria-label="${waiting} to claim">${waiting}</i>`
          : "Visitors",
        () => visitors(),
        "buy alt",
      ) +
      "</div>";
    if (!a.fish.length)
      html += lead(
        "Your Little Tank is ready. Choose Keep on a catch to welcome your first visitors.",
      );
    if (a.rank === 1)
      html += lead(
        `Display three different species at once to open visitor requests. Best so far · ${a.record}/3.`,
      );
    if (hungry().length)
      html += row(
        "Feeding time",
        "10% more visitors for an hour",
        btn(
          hungry().length > 1 ? "Feed all" : "Feed",
          () => {
            const unfed = hungry();
            feedAll();
            for (const i of unfed) dropFood(lifeOf(i));
            saveChanges();
            A.plop();
            home(
              unfed.length > 1 ? "Everyone has been fed." : `${tankName(unfed[0])} has been fed.`,
            );
          },
          "buy alt",
        ),
      );
    if (level("desk") === 3 && a.fish.length > 1)
      html += row(
        "Arrange the museum",
        "Find everyone a better home. Favourites stay put",
        btn("Arrange", organise, "buy alt"),
      );
    if (owned(HOLD))
      html += row(
        tankName(HOLD),
        `${occupancy(HOLD)} fish · Off display`,
        btn("Visit", () => tank(HOLD), "buy alt"),
      );
    html += lead(
      `Tickets accumulate for up to ${offlineHours()} hours away. Collect them to spend on fishing or the museum.`,
    );
    show(html);

    const gallery = el.querySelector(".gallery"),
      cards = [...gallery.children],
      dots = el.querySelectorAll("[data-dot]");
    const middle = (card) => card.offsetLeft - (gallery.clientWidth - card.offsetWidth) / 2;
    function slide(i) {
      gallery.scrollTo({
        left: middle(cards[list.indexOf(i)]),
        behavior: calm ? "auto" : "smooth",
      });
    }
    function mark() {
      const near = cards.reduce((x, y) =>
        Math.abs(middle(y) - gallery.scrollLeft) < Math.abs(middle(x) - gallery.scrollLeft) ? y : x,
      );
      at = +near.dataset.tank;
      dots.forEach((d) => d.setAttribute("aria-current", String(+d.dataset.dot === at)));
    }
    gallery.scrollLeft = middle(cards[list.indexOf(at)]);
    gallery.onscroll = mark;
    mark();
    const talk = new Map(list.map((i) => [i, chatter(i)])),
      people = new Map(list.map((i) => [i, crowd(i)]));
    // Nobody is being looked at from out here.
    for (const i of list) lifeOf(i).pick = 0;
    let frame = 0,
      was = null;
    scene = (time) => {
      const left = gallery.scrollLeft,
        // The neighbours peeking in at the edges can move more slowly, unless they are sliding by.
        everyone = left !== was || frame++ % 5 === 0;
      was = left;
      for (const card of cards) {
        // Only the exhibits in view are alive.
        if (
          card.offsetLeft > left + gallery.clientWidth ||
          card.offsetLeft + card.offsetWidth < left
        )
          continue;
        const i = +card.dataset.tank;
        if (i !== at && !everyone) continue;
        paintTank(card.querySelector("canvas"), a.tanks[i], residents(i), time, {
          life: lifeOf(i),
          people: people.get(i),
        });
        if (i === at) talk.get(i)(time);
      }
    };
    scene(performance.now() / 1000);
    const collectButton = el.querySelector(".collect"),
      rank = a.rank;
    update = () => {
      if (rank !== a.rank) return home();
      $("rank").textContent = "★".repeat(a.rank) + " " + ranks[a.rank - 1];
      $("visits").textContent = fmt(Math.floor(a.today)) + " visitors today";
      $("income").textContent = fmt(rate()) + " coins/h";
      el.querySelectorAll("[data-rate]").forEach(
        (x) => (x.textContent = fmt(stats(+x.dataset.rate).rate)),
      );
      collectButton.disabled = a.till < 1;
      collectButton.textContent = "Collect " + fmt(Math.floor(a.till));
    };
    update();
  }
  function organise() {
    const plan = arrange();
    if (plan.gain < 0.5) return home("Everyone is already in a good place.");
    const old = settleInto(plan.homes);
    if (!old) return home("The museum has changed. Try again.");
    saveChanges();
    A.win(1);
    home(`Rearranged for ${fmt(plan.gain)} more coins an hour.`, () => {
      const done = settleInto(old);
      saveChanges();
      home(done ? "Everyone is back where they were." : "The museum has changed since then.");
    });
  }
  function build() {
    reset("Expand");
    show(
      back() +
        wallet() +
        exhibits
          .map(({ name, size, cost }, i) => {
            const reason = requirement(i);
            return row(
              name,
              `${owned(i) ? capacity(i) : size + 2 * level("space")} places${reason ? " · " + reason : ""}`,
              owned(i)
                ? btn("Visit", () => tank(i), "buy alt")
                : btn(
                    fmt(cost),
                    () =>
                      commit(
                        () => expand(i),
                        () => tank(i),
                      ),
                    "buy",
                    !!reason || cost > S.coins,
                  ),
            );
          })
          .join(""),
    );
  }
  function shop(scroll = 0) {
    reset("Upgrades");
    show(
      back() +
        wallet() +
        lead(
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
                () => {
                  const y = el.scrollTop;
                  commit(
                    () => upgrade(k),
                    () => shop(y),
                  );
                },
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
  function visitors(message = "", scroll = 0) {
    reset("Visitors");
    let html = back() + `<h3>${"★".repeat(a.rank)} ${ranks[a.rank - 1]}</h3>`;
    if (message) html += `<p role="status" class="receipt">${message}</p>`;
    if (a.rank === 1) {
      html += lead(
        `Next star · Display three different species at once. Best so far · ${a.record}/3. Fish in holding tanks don't count.`,
      );
    } else if (a.rank < 5) {
      const [sp, v, r] = nextRank[a.rank];
      html += lead(
        `Next star · ${a.record}/${sp} species on display at once (best), <span id="visitorProgress">${fmt(Math.floor(a.visitors))}</span>/${fmt(v)} visitors and ${Math.min(requestsMet(), r)}/${r} requests.`,
      );
    } else html += lead("Your gilded hull is in Gear. A crown of stars awaits in every tank.");
    const asks = openAsks();
    if (asks.length) {
      html += "<h3>At the door</h3>" + lead("There is no hurry. They will come back tomorrow.");
      asks.forEach((ask, k) => {
        const gift =
            ask.gift === "place"
              ? "an extra place"
              : ask.gift
                ? ornaments[ask.gift].toLowerCase()
                : "",
          met = answered(ask);
        html +=
          `<div class="ask"><h3>${askTitle(ask)}</h3><p class="quote">“${askLine(ask)}”<br><span>${askFrom(ask)}</span></p><p>${askGoal(ask)}</p><p><b>${fmt(ask.pay)} coins${gift ? ` and ${gift}` : ""}</b></p><div class="ask-foot">` +
          btn(
            met ? "Claim" : "Waiting",
            () => {
              if (!claimAsk(k)) return visitors();
              saveChanges();
              A.coin();
              visitors(
                `${askFrom(ask)} left ${fmt(ask.pay)} coins${ask.gift === "place" ? ". One exhibit has an extra place" : gift ? ` and brought ${gift} for your tanks` : ""}.`,
              );
            },
            "buy",
            !met,
          ) +
          btn(
            "Ask somebody else",
            () => {
              const y = el.scrollTop;
              commit(
                () => passAsk(k),
                () => visitors("", y),
              );
            },
            "buy alt",
          ) +
          "</div></div>";
      });
      saveChanges();
    }
    if (a.rank >= 2) {
      html +=
        "<h3>Standing requests</h3>" +
        lead("Arrange the fish in one exhibit, then collect your reward. Requests never expire.");
      const order = requests
        .map((_, n) => n)
        .sort((x, y) => a.done.includes(x) - a.done.includes(y));
      for (const n of order) {
        const [title, desc, pay] = requests[n],
          done = a.done.includes(n);
        html += row(
          title,
          desc + ` · ${fmt(pay)} coins and ${ornaments[n + 1].toLowerCase()}`,
          btn(
            done ? "Done" : ready(n) ? "Claim" : "Waiting",
            () =>
              commit(
                () => claim(n),
                () => visitors(),
              ),
            "buy",
            !ready(n),
          ),
        );
      }
    }
    html += lead(
      "Two stars open the gift shop and requests. Three unlock fireflies, four unlock premium exhibits and five bring museum and boat decorations.",
    );
    show(html, scroll);
    const rank = a.rank;
    update = () => {
      if (rank !== a.rank) return visitors();
      const progress = $("visitorProgress");
      if (progress) progress.textContent = fmt(Math.floor(a.visitors));
    };
  }

  /* ---------- One exhibit ---------- */
  const HINT = "Tap a fish to meet it, or the water to drop some food.";
  // A live tank that answers taps: a fish shows its placard, the water gets food.
  function liven(i) {
    const cv = el.querySelector(".tank canvas"),
      card = el.querySelector(".placard"),
      life = lifeOf(i),
      talk = chatter(i),
      people = crowd(i);
    let swimmers = [];
    life.pick = 0;
    scene = (time) => {
      swimmers = paintTank(cv, a.tanks[i], residents(i), time, { life, people });
      talk(time);
    };
    scene(performance.now() / 1000);
    function meet(p) {
      life.pick = p ? p.uid : 0;
      card.hidden = false;
      card.classList.toggle("met", !!p);
      if (!p) return void (card.innerHTML = HINT);
      const acts = [],
        b = controls(acts);
      const html =
        `${picture(p)}<div><h3>${name(p)}</h3><p>${p.name ? displayName(p) + " · " : ""}${p.cm} cm · ${quality(p)} · ${p.personality}</p><p class="note">${BY[p.id].note}</p></div><div class="placard-foot">` +
        b(
          p.fav ? "♥ Favourite" : "♡ Favourite",
          () => {
            p.fav = !p.fav;
            saveChanges();
            A.tap();
            meet(p);
          },
          "buy alt",
        ) +
        b("More", () => detail(p), "buy alt") +
        "</div>";
      card.innerHTML = html;
      paintMinis(card);
      card.querySelectorAll("[data-act]").forEach((x) => (x.onclick = acts[+x.dataset.act]));
    }
    cv.onclick = (e) => {
      const box = cv.getBoundingClientRect(),
        x = e.clientX - box.left,
        y = e.clientY - box.top,
        p = fishAt(swimmers, x, y);
      if (p) {
        A.tap();
        greet(life, p, x / box.width);
        meet(p);
      } else if (residents(i).length) {
        // The hint has been understood, so clear the view.
        card.hidden = card.parentElement.classList.contains("watching") && !life.pick;
        dropFood(life, x / box.width, y / box.height);
        A.plop();
        if (feed(i)) saveChanges();
        update?.();
      }
    };
  }
  function watch(i) {
    reset(tankName(i));
    show(
      `<div class="tank watching"><canvas role="img" aria-label="${tankName(i)}"></canvas>${says(i)}${btn("‹ Back", () => tank(i), "over")}<div class="placard" aria-live="polite">${HINT}</div></div>`,
    );
    liven(i);
    el.querySelector(".over").focus();
  }
  // Eight outlines for the water this exhibit is closest to completing
  function shelf(i) {
    const { water, members, count } = setOf(i);
    return (
      `<h3>${WATERS[water].name} · ${count}/8</h3><div class="shelf">` +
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
          return btn(
            `${mini(f.id, false, here)}<b>${seen ? f.name : "?"}</b><span>${where}</span>`,
            () => openSketch(f.id, i),
            "kind" + (here ? " here" : ""),
          );
        })
        .join("") +
      "</div>"
    );
  }
  // One thing worth doing, with the button that does it.
  function tip(i) {
    const t = a.tanks[i],
      best = advice(i);
    if (!best)
      return a.rank >= 4 && !t.premium && S.coins >= premiumCost
        ? row(
            "Premium frame",
            "25% more appeal for everyone here",
            btn(fmt(premiumCost), () =>
              commit(
                () => promote(i),
                () => tank(i),
              ),
            ),
          )
        : "";
    if (best.kind === "set")
      return `<p class="lead tip-line">${best.left === 1 ? "One more kind completes" : `${best.left} more kinds complete`} ${WATERS[best.w].name}. A complete set earns 40% more.</p>`;
    const again = () => tank(i, el.scrollTop);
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
      btn(best.kind === "move" ? "Move" : "Swap", () =>
        commit(() => (best.kind === "move" ? move(best.p, i) : swap(best.p, best.q)), again),
      ),
      picture(best.p),
    );
  }
  function tank(i, scroll = 0) {
    reset(tankName(i));
    if (i !== HOLD) at = i;
    const fish = residents(i),
      t = a.tanks[i];
    let html = back();
    if (t && fish.length > 4)
      html += btn(
        "Manage fish ↓",
        () => {
          const root = el.querySelector(".residents");
          showResidents(root);
          root.querySelector("select").focus({ preventScroll: true });
        },
        "back jump",
      );
    if (t) {
      html +=
        `<div class="tank"><canvas role="img" aria-label="${tankName(i)}, ${fish.length} fish"></canvas>${says(i)}${btn("Watch", () => watch(i), "over")}</div>` +
        `<div class="placard" aria-live="polite">${fish.length ? HINT : "Keep your next catch here or move a fish from another tank."}</div>` +
        `<div class="till"><div><b id="tankRate"></b><p id="fed"></p></div>` +
        btn(
          "Feed",
          () => {
            if (!feed(i)) return;
            dropFood(lifeOf(i));
            saveChanges();
            A.plop();
            update();
          },
          "buy feed",
        ) +
        "</div>" +
        tip(i) +
        shelf(i);
    } else html += lead("Fish here earn no tickets. Move them to an exhibit when you have space.");
    html += `<h3 class="sec-title">Residents · ${occupancy(i)}</h3>`;
    if (!fish.length)
      html += lead(t ? "Nobody lives here yet." : "Keep a catch here when your exhibits are full.");
    else html += '<div class="residents"></div>';
    if (t) {
      const front = (owned(a.front) ? a.front : 0) === i;
      html +=
        '<div class="museum-nav tank-nav">' +
        btn("Scenery", () => decorate(i), "buy alt") +
        btn(
          front ? "Shown first" : "Show first",
          () => {
            a.front = i;
            saveChanges();
            A.tap();
            tank(i, el.scrollTop);
          },
          "buy alt",
          front,
        ) +
        "</div>" +
        '<details><summary>What this exhibit earns</summary><div id="sums"></div>' +
        lead(
          "Common fish are worth 2 points, uncommon 5, rare 12 and legends 20. Moonlit fish are worth double, and trophies half as much again. Each point brings one visitor an hour.",
        ) +
        lead(
          "Bonuses go only to the fish that qualify, so a newcomer never costs the others theirs. A second fish of the same kind anywhere in the museum earns half, a third a third. Small schooling fish earn in full up to three.",
        ) +
        "</details>";
      if (a.rank >= 4 && !t.premium)
        html += row(
          "Premium exhibit",
          "Gilded frame and 25% more appeal · " + fmt(S.coins) + " coins available",
          btn(
            fmt(premiumCost),
            () =>
              commit(
                () => promote(i),
                () => tank(i),
              ),
            "buy",
            S.coins < premiumCost,
          ),
        );
    }
    show(html);
    if (fish.length) {
      if (!lists.has(i)) lists.set(i, { sort: "oldest", query: "", page: 0 });
      const list = lists.get(i);
      residentList(el.querySelector(".residents"), fish, list, (p) => {
        list.scroll = el.scrollTop;
        detail(p);
      });
    }
    el.scrollTop = scroll;
    if (t) {
      liven(i);
      const b = el.querySelector(".feed");
      update = () => {
        const left = Math.ceil((t.fed - Date.now()) / 60000),
          current = stats(i);
        $("tankRate").textContent = fmt(current.rate) + " coins/h";
        $("fed").textContent =
          fmt(current.visitors) + " visitors an hour" + (left > 0 ? ` · Fed, ${left} min` : "");
        $("sums").innerHTML = lead(
          `${current.base.toFixed(1)} points` +
            current.bonuses
              .map(
                ([k, n, count]) =>
                  `<br>${k} · +${n}% for ${count === fish.length ? "everyone" : `${count} of ${fish.length}`}`,
              )
              .join("") +
            (left > 0 ? "<br>Fed · 10% more visitors" : ""),
        );
        b.disabled = left > 0 || !fish.length;
        b.textContent = left > 0 ? "Fed" : "Feed";
      };
      update();
    }
  }
  function decorate(i, scroll = 0) {
    reset("Scenery");
    const t = a.tanks[i],
      owned = ornamentsOwned(),
      before = rate();
    const choice = (attr, n, label, on, act) =>
      btn(`<canvas></canvas><b>${label}</b>`, act, "swatch").replace(
        "<button",
        `<button aria-pressed="${on}" data-${attr}="${n}"`,
      );
    const redo = (note) => {
      const y = el.scrollTop;
      saveChanges();
      A.tap();
      decorate(i, y);
      $("sceneNote").innerHTML = note;
    };
    show(
      btn("‹ Exhibit", () => tank(i), "back") +
        '<div class="tank preview"><canvas></canvas></div>' +
        `<p class="lead" id="sceneNote" role="status">Fish from the water you choose earn 15% more.</p>` +
        '<div class="swatches">' +
        WATERS.slice(0, S.open)
          .map((w, n) =>
            choice("water", n, w.name, t.habitat === n, () => {
              if (scenery(i, n)) redo(effect({ gain: rate() - before, set: null }));
            }),
          )
          .join("") +
        "</div><h3>Ornaments</h3>" +
        lead(
          owned.length
            ? `Choose up to ${MAX_ORNAMENTS}. They are only for looking at.`
            : "Earn decorations through requests and stars.",
        ) +
        '<div class="swatches">' +
        owned
          .map((n) =>
            choice("ornament", n, ornaments[n], t.decor.includes(n), () => {
              if (toggleOrnament(i, n))
                redo(`${t.decor.length} of ${MAX_ORNAMENTS} ornaments in place.`);
            }),
          )
          .join("") +
        "</div>",
      scroll,
    );
    const cv = el.querySelector(".preview canvas"),
      fish = residents(i),
      life = lifeOf(i);
    life.pick = 0;
    scene = (time) => paintTank(cv, t, fish, time, { life });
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
      c.scale(scale, scale);
      const ground = small.clientHeight * 0.88;
      paintOrnament(c, n, small.clientWidth / 2, ground, 0, () => 0.5, WATERS[t.habitat].water[2]);
    });
  }
  function detail(p, confirm = false) {
    const i = p.tank;
    reset("Resident");
    const go = () => tank(i, lists.get(i)?.scroll || 0);
    let html =
      btn("‹ " + tankName(i), go, "back") +
      `<canvas class="portrait"></canvas><h3>${displayName(p)}</h3>` +
      lead(info(p));
    if (confirm) {
      html +=
        lead(`Release ${name(p)} back into ${WATERS[BY[p.id].w].name}? You won’t be paid again, and this cannot be undone.`) +
        btn("Release for good", () => commit(() => move(p, null), go), "wide danger") +
        btn("Keep this fish", () => detail(p), "wide alt");
    } else {
      html +=
        `<p class="note">${BY[p.id].note}</p>` +
        `<div class="naming"><input id="nickname" aria-label="Fish name" placeholder="Give me a name" maxlength="24" autocomplete="off">` +
        btn("Rename", () => detail(p)) +
        "</div>" +
        lead(
          `${p.personality} · ${WATERS[BY[p.id].w].name} · ${WXN[p.weather] || "clear skies"} · ${new Date(p.caught).toLocaleDateString()}`,
        ) +
        lead(
          `${fmt(Math.floor(p.visitors))} visitors attracted · ${fmt(Math.floor(p.earned))} coins earned`,
        ) +
        row(
          p.fav ? "♥ Favourite" : "Favourite",
          "Visitors notice favourites, and arranging never moves them",
          btn(
            p.fav ? "Remove" : "Add",
            () => {
              p.fav = !p.fav;
              saveChanges();
              A.tap();
              detail(p);
            },
            "buy alt",
          ),
        );
      for (const dest of destinations().filter((d) => d !== i))
        html += row(
          tankName(dest),
          `${occupancy(dest)} · ${room(dest) ? effect(forecast([[p, dest]])) : "Full"}`,
          room(dest)
            ? btn("Move", () =>
                commit(
                  () => move(p, dest),
                  () => tank(dest),
                ),
              )
            : btn("Swap…", () => trade(p, dest), "buy alt"),
        );
      html += btn("Release…", () => detail(p, true), "wide alt");
    }
    show(html, 0, confirm);
    if (!confirm) {
      // Save while typing, so moving the fish or going back keeps the name.
      const input = $("nickname");
      input.value = p.name;
      input.oninput = () => {
        p.name = input.value.trim().slice(0, 24);
        saveChanges();
      };
      input.onkeydown = (e) => {
        if (e.key === "Enter" && !e.isComposing) detail(p);
      };
    }
    paintInto(el.querySelector(".portrait"), p.lit ? litOf(BY[p.id]) : BY[p.id], true);
  }
  function trade(p, dest) {
    reset("Swap");
    show(
      btn("‹ " + name(p), () => detail(p), "back") +
        lead(info(p)) +
        lead(`Choose a fish from ${tankName(dest)} to trade places with ${name(p)}.`) +
        '<div class="residents"></div>',
    );
    residentList(
      el.querySelector(".residents"),
      residents(dest),
      { sort: "gain", query: "", page: 0 },
      (q) =>
        commit(
          () => swap(p, q),
          () => tank(dest),
        ),
      (q) =>
        forecast([
          [p, dest],
          [q, p.tank],
        ]),
    );
  }
  if (start !== undefined && owned(start)) tank(start);
  else home();
  let lastPaint = 0;
  return (now) => {
    if (scene && now - lastPaint > (calm ? 1000 : 33)) {
      scene(now / 1000);
      lastPaint = now;
    }
    if (Math.floor(now / 1000) !== lastSecond) {
      lastSecond = Math.floor(now / 1000);
      settle();
      update?.();
    }
  };
}

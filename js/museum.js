import { S } from "./state.js";
import { BY, WATERS, WXN, litOf } from "./data.js";
import { $, fmt, calm, tapGuard } from "./util.js";
import { paintInto } from "./fish.js";
import { paintTank } from "./aquarium-art.js";
import { A } from "./audio.js";
import {
  newStars,
  promote,
  premiumCost,
  HOLD,
  exhibits,
  upgrades,
  ranks,
  requests,
  ornaments,
  nextRank,
  level,
  quality,
  appeal,
  share,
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
  ticket,
  offlineHours,
  ready,
  settle,
  collect,
  claim,
  expand,
  upgrade,
  storagePrice,
  buyStorageAndKeep,
  keep,
  move,
  swap,
  feed,
} from "./aquarium.js";

const escapeName = (name) =>
  name.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const name = (p) => (p.name ? escapeName(p.name) : displayName(p));
const info = (p) => `${p.cm} cm · ${quality(p)} · ${appeal(p)} appeal`;
const occupancy = (i) => `${residents(i).length}/${capacity(i)}`;
const lead = (text) => `<p class="lead">${text}</p>`;
const row = (title, text, button = "") =>
  `<div class="row"><div><h3>${title}</h3><p>${text}</p></div>${button}</div>`;

// Buttons bind only to the current page, even when a nested choice redraws it.
// A guarded page waits out a burst of taps, so one cannot run on into a permanent choice.
function page(el, html, actions, guarded = false) {
  el.innerHTML = html;
  el.scrollTop = 0;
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
function residentList(root, fish, list, select) {
  const perPage = 8;
  root.innerHTML = `<div class="resident-tools">
    <input type="search" aria-label="Find a resident by species or nickname" placeholder="Find a fish" autocomplete="off">
    <select aria-label="Sort residents">${Object.entries(orders)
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
      .sort(orders[list.sort][1]);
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
            `<b>${name(p)}</b><span>${p.cm} cm · ${quality(p)}</span><span>${appeal(p)} appeal</span>`,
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
      lead("Keep this fish to welcome your first visitors.");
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
  let html = `<h2>${displayName(p)}</h2>${lead(info(p))}`;
  const place = (i, old) => {
    if (keep(p, i, old?.uid)) finish(i);
  };
  if (replace) {
    html +=
      lead(`Release ${name(replace)} from ${tankName(replace.tank)}? This cannot be undone.`) +
      lead(info(replace)) +
      btn("Release and replace", () => place(replace.tank, replace), "wide danger") +
      btn("Keep my resident", () => chooseTank(el, p, finish, back), "wide alt");
  } else {
    html += lead("Choose a home. Your sketch payment stays the same.");
    // Put every available home before the list of possible replacements.
    const available = destinations().filter(room);
    for (const i of available) {
      const fish = residents(i);
      const extra =
        level("desk") === 3 && i !== HOLD
          ? ` · Worth ${share(p, [...fish, p]).toFixed(1)} appeal before bonuses`
          : "";
      html += row(
        tankName(i),
        occupancy(i) + extra,
        btn("Keep here", () => place(i)),
      );
    }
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
      const candidates = residents(i)
        .filter((q) => !can || q.id === p.id)
        .sort((a, b) => appeal(a) - appeal(b) || a.grade - b.grade);
      if (!candidates.length) continue;
      if (candidates.length > 4) {
        groups.push(candidates);
        html += `<details class="replace-list"><summary>Replace in ${tankName(i)} · ${occupancy(i)}</summary><div class="residents"></div></details>`;
        continue;
      }
      html += `<h3 class="replace-title">${tankName(i)}${can ? "" : " · Full"}</h3>`;
      for (const old of candidates)
        html += row(
          name(old),
          info(old),
          btn("Replace…", () => chooseTank(el, p, finish, back, old), "buy alt"),
        );
    }
  }
  page(el, html, actions, true);
  el.querySelectorAll(".residents").forEach((root, index) => {
    residentList(root, groups[index], { sort: "lowest", query: "", page: 0 }, (old) =>
      chooseTank(el, p, finish, back, old),
    );
  });
  el.querySelector(replace ? ".alt" : "button:not(:disabled)").focus({ preventScroll: true });
}

export function museum(el, saveChanges) {
  const a = S.aquarium;
  const lists = new Map();
  settle();
  let actions,
    btn,
    scene,
    update,
    lastSecond = -1;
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
  const view = (i, large = false) =>
    `<button class="tank${large ? " watching" : ""}" aria-label="${large ? "Return to exhibit" : "Watch " + tankName(i)}" data-act="${actions.push(() => tank(i, !large)) - 1}"><canvas></canvas>${large ? "" : "<span>Watch</span>"}</button>`;
  function animate(i) {
    const cv = el.querySelector(".tank canvas"),
      fish = residents(i);
    scene = (time) => paintTank(cv, a.tanks[i], fish, time);
    scene(performance.now() / 1000);
  }
  function home(message = "") {
    reset("Night Museum");
    if (!unlocked()) {
      show(
        `<p class="letter">I found a little tank behind the stairs. It still holds water.\n\nSketch three kinds of fish and we can open an aquarium together.\n\nA., Night Keeper</p>` +
          lead(`${discovered()} of 3 species sketched`),
      );
      return;
    }
    const featured = destinations().find((i) => i !== HOLD && residents(i).length) || 0;
    let html =
      view(featured) +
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
    if (message) html += `<p role="status" class="receipt">${message}</p>`;
    html +=
      `<div class="museum-nav">` +
      btn("Expand", build, "buy alt") +
      btn("Upgrades", () => shop(), "buy alt") +
      btn("Visitors", visitors, "buy alt") +
      "</div>";
    if (!a.fish.length)
      html += lead(
        "Your Little Tank is ready. Choose Keep on a catch to welcome your first visitors.",
      );
    if (a.rank === 1)
      html += lead(
        `Display three different species at once to open visitor requests. Best so far · ${a.record}/3.`,
      );
    for (const i of destinations()) {
      const income =
        i === HOLD ? "Off display" : `<span id="rate-${i}">${fmt(stats(i).rate)}</span> coins/h`;
      html += row(
        tankName(i),
        `${occupancy(i)} fish · ${income}`,
        btn("Visit", () => tank(i)),
      );
    }
    html += lead(
      `Tickets accumulate for up to ${offlineHours()} hours away. Collect them to spend on fishing or the museum.`,
    );
    show(html);
    animate(featured);
    const collectButton = el.querySelector(".collect"),
      rank = a.rank;
    update = () => {
      if (rank !== a.rank) return home();
      $("rank").textContent = "★".repeat(a.rank) + " " + ranks[a.rank - 1];
      $("visits").textContent = fmt(Math.floor(a.today)) + " visitors today";
      $("income").textContent = fmt(rate()) + " coins/h";
      for (const i of Object.keys(a.tanks)) $("rate-" + i).textContent = fmt(stats(+i).rate);
      collectButton.disabled = a.till < 1;
      collectButton.textContent = "Collect " + fmt(Math.floor(a.till));
    };
    update();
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
              `${size + 2 * level("space")} places${reason ? " · " + reason : ""}`,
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
  function visitors() {
    reset("Visitors");
    let html = back() + `<h3>${"★".repeat(a.rank)} ${ranks[a.rank - 1]}</h3>`;
    if (a.rank === 1) {
      html += lead(
        `Next star · Display three different species at once. Best so far · ${a.record}/3. Fish in holding tanks don't count.`,
      );
    } else if (a.rank < 5) {
      const [sp, v, r] = nextRank[a.rank];
      html += lead(
        `Next star · ${a.record}/${sp} species on display at once (best), <span id="visitorProgress">${fmt(Math.floor(a.visitors))}</span>/${fmt(v)} visitors and ${a.done.length}/${r} requests.`,
      );
    } else html += lead("Your gilded hull is in Gear. A crown of stars awaits in every tank.");
    html += lead(
      "Two stars open the gift shop and requests. Three unlock fireflies, four unlock premium exhibits and five bring museum and boat decorations.",
    );
    if (a.rank >= 2) {
      html +=
        "<h3>Visitor requests</h3>" +
        lead("Arrange the fish in one exhibit, then collect your reward. Requests never expire.");
      requests.forEach(([title, desc, pay], n) => {
        const done = a.done.includes(n);
        html += row(
          title,
          desc + ` · ${fmt(pay)} coins and ${ornaments[n + 1].toLowerCase()}`,
          btn(
            done ? "Done" : ready(n) ? "Claim" : "Waiting",
            () => commit(() => claim(n), visitors),
            "buy",
            !ready(n),
          ),
        );
      });
    }
    show(html);
    const rank = a.rank;
    update = () => {
      if (rank !== a.rank) return visitors();
      const progress = $("visitorProgress");
      if (progress) progress.textContent = fmt(Math.floor(a.visitors));
    };
  }
  function tank(i, watch = false, scroll = 0) {
    reset(tankName(i));
    if (watch) {
      show(view(i, true));
      animate(i);
      el.querySelector(".tank").focus();
      return;
    }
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
      const s = stats(i);
      html +=
        view(i) +
        `<div class="till"><div><b id="tankRate"></b><p id="fed"></p></div>` +
        btn(
          "Feed",
          () =>
            commit(
              () => feed(i),
              () => tank(i),
            ),
          "buy feed",
        ) +
        "</div>";
      html +=
        lead(
          `${WATERS[t.habitat].name} · ${ornaments[t.decor]} · ${s.base.toFixed(1)} base appeal`,
        ) + btn("Change scenery", () => decorate(i), "wide alt");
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
      html +=
        "<details><summary>How appeal works</summary>" +
        lead(
          "Common fish earn 2 points, uncommon 5, rare 12 and legends 20. Moonlit fish earn double. Trophies in the top 5% of their size range earn 50% extra.",
        ) +
        lead(
          "Each point attracts one visitor per hour. Different species give +15%, a shared home water +20%, matching scenery +15%, all eight native species +40% and food +10% for an hour. Repeats earn less, except the first three schooling fish.",
        ) +
        "</details>";
    } else html += lead("Fish here earn no tickets. Move them to an exhibit when you have space.");
    html += `<h3>Residents · ${occupancy(i)}</h3>`;
    if (!fish.length) html += lead("Keep your next catch here or move a fish from another tank.");
    else html += '<div class="residents"></div>';
    show(html);
    if (fish.length) {
      if (!lists.has(i)) lists.set(i, { sort: "oldest", query: "", page: 0 });
      const list = lists.get(i);
      residentList(el.querySelector(".residents"), fish, list, (p) => {
        list.scroll = el.scrollTop;
        detail(p);
      });
      el.scrollTop = scroll;
    }
    if (t) {
      animate(i);
      const b = el.querySelector(".feed");
      update = () => {
        const left = Math.ceil((t.fed - Date.now()) / 60000),
          current = stats(i);
        $("tankRate").textContent = fmt(current.rate) + " coins/h";
        $("fed").textContent =
          current.bonuses.map(([k, n]) => k + " +" + n + "%").join(" · ") +
          (left > 0 ? ` (${left} min)` : "");
        b.disabled = left > 0 || !fish.length;
        b.textContent = left > 0 ? "Fed" : "Feed";
      };
      update();
    }
  }
  function decorate(i) {
    reset("Scenery");
    const t = a.tanks[i];
    const pick = (key, value) => () => {
      settle();
      t[key] = value;
      saveChanges();
      tank(i);
    };
    const choices = (list, key) =>
      list.map(([n, label]) => btn(label, pick(key, n), t[key] === n ? "buy" : "buy alt")).join("");
    const available = ornaments
      .map((label, n) => [n, label])
      .filter(
        ([n]) =>
          !n || a.done.includes(n - 1) || (n === 8 && a.rank >= 3) || (n === 7 && a.rank === 5),
      );
    show(
      btn("‹ Exhibit", () => tank(i), "back") +
        lead("Match the home water of every resident for 15% more appeal.") +
        '<div class="scenery">' +
        choices(
          WATERS.slice(0, S.open).map((w, n) => [n, w.name]),
          "habitat",
        ) +
        "</div><h3>Ornaments</h3>" +
        lead("Earn decorations through requests and stars.") +
        '<div class="scenery">' +
        choices(available, "decor") +
        "</div>",
    );
  }
  function detail(p, confirm = false) {
    const i = p.tank;
    reset("Resident");
    const go = () => tank(i, false, lists.get(i).scroll);
    let html =
      btn("‹ " + tankName(i), go, "back") +
      `<canvas class="portrait"></canvas><h3>${displayName(p)}</h3>` +
      lead(info(p));
    if (confirm) {
      html +=
        lead(`Release ${name(p)} back into ${WATERS[BY[p.id].w].name}? This cannot be undone.`) +
        btn("Release for good", () => commit(() => move(p, null), go), "wide danger") +
        btn("Keep this fish", () => detail(p), "wide alt");
    } else {
      html +=
        `<div class="naming"><input id="nickname" aria-label="Fish name" placeholder="Give me a name" maxlength="24" autocomplete="off">` +
        btn("Rename", () => detail(p)) +
        "</div>" +
        lead(
          `${p.personality} · ${WATERS[BY[p.id].w].name} · ${WXN[p.weather] || "clear skies"} · ${new Date(p.caught).toLocaleDateString()}`,
        ) +
        lead(
          `${fmt(Math.floor(p.visitors))} visitors attracted · ${fmt(Math.floor(p.earned))} coins earned`,
        );
      for (const dest of destinations().filter((d) => d !== i))
        html += row(
          tankName(dest),
          occupancy(dest) + (room(dest) ? "" : " · Full"),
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
      { sort: "lowest", query: "", page: 0 },
      (q) =>
        commit(
          () => swap(p, q),
          () => tank(dest),
        ),
    );
  }
  home();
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

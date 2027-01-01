import { GEAR, DECOR, TOOLS, LURES, HIDDEN, DAYLIGHT, WATERS, LINE, POT, PPM, grip, sense, lightRadius } from "./data.js";
import { S, G } from "./state.js";
import { $, fmt, onRoute, tapGuard, calm } from "./util.js";
import { A, buzz } from "./audio.js";
import { save } from "./save.js";
import { stock } from "./scene.js";
import { previewBoat } from "./render.js";
import { paintLantern } from "./boat-art.js";
import { greeting, greet } from "./companion.js";
import { dayOpen } from "./daylight.js";
import { known, forSale, lockedHint, unseen, useLure, tackleOpen, paintLure } from "./lures.js";

const price = (k) => {
  const g = GEAR[k], l = S.up[k];
  return g.cost[l] ?? (onRoute() ? g.more[l - g.cost.length] : undefined);
};
const canUpgrade = () => Object.keys(GEAR).some((k) => S.coins >= price(k));

// One drawing for each permanent upgrade. The feather stands for the hook's attraction.
const drawings = {
  line: `<g transform="rotate(19 24 24)">
    <path d="M12 12h24v19H12z" fill="#8fbec6"/>
    <path d="M12 15l24 3-24 2 24 3-24 2 24 3" stroke="#f8f2d4"/>
    <path d="M10 8h28q4 2 0 5H10q-4-3 0-5Zm0 22h28q4 2 0 5H10q-4-3 0-5Z" fill="#d99b64"/>
    <path d="M35 26q11 0 8 13-3 7-9 2l-1-4 4 2" fill="none"/>
  </g>`,
  reel: `<path d="M11 11L33 6M22 9l2 6" stroke-width="3"/>
    <circle cx="21" cy="26" r="15" fill="#80a9b4"/>
    <circle cx="21" cy="26" r="11.5" fill="#f5d08d"/>
    <path d="M15 24q2-5 6-5m-5 11 3 2m6-12 2 3" fill="none" stroke-width="3"/>
    <path d="M21 26l17 8" stroke-width="3"/>
    <circle cx="21" cy="26" r="3" fill="#edaa6f"/>
    <rect x="35" y="29" width="7" height="11" rx="3" fill="#cf7254" transform="rotate(23 39 34)"/>`,
  lure: `<path d="M10 33C3 18 26 6 39 5l-2 9-7 3 6 1q-2 6-10 8l4 1q-9 8-20 6Z" fill="#78b5aa"/>
    <path d="M10 33Q31 26 39 5Q18 21 10 33" fill="#f4d283" stroke="none"/>
    <path d="M6 39Q21 19 36 9M16 26l1-8m5 2 2-8M12 32l7 4q12 6 13-6l-4 3" fill="none"/>
    <path d="M36 32l2 5 4 1-4 1-2 5-1-5-4-1 4-1Z" fill="#f5d08d" stroke="none"/>`,
  lamp: `<circle cx="24" cy="22" r="18" fill="#f6df9e" stroke="none"/>
    <path d="M24 2v6m0 20v11q1 7 7 4 4-2 2-8l-3 4" fill="none"/>
    <rect x="15" y="11" width="18" height="19" rx="6" fill="#f8ba5e"/>
    <path d="M18 12v-2q6-6 12 0v2Zm0 17h12v4H18z" fill="#738795"/>
    <path d="M24 15q8 12 0 12t0-12" fill="#fffbe3" stroke="none"/>
    <path d="M8 15l3 2m-4 8 4-1m26-7 3-2m-3 9 4 1" stroke="#b47a3e"/>`,
  pot: `<path d="M6 36l1-15q2-10 13-9l13 1q8 1 9 13v10l-14 5Z" fill="#c19064"/>
    <path d="M6 36l1-13q1-11 11-10 10 0 10 14v14Zm22-10 14-4M7 24l21 3M7 30l21 4 14-5M13 18v19m9-20v22m13-20v19" fill="none"/>
    <ellipse cx="17" cy="26" rx="6" ry="5" fill="#4c5868"/>
    <path d="M20 13Q24 0 34 9" fill="none"/>
    <circle cx="36" cy="9" r="5" fill="#df7658"/>`,
};
const stats = {
  line: ["Depth", (l) => LINE[l] + " m"],
  reel: ["Grip", (l) => Math.round(grip(l) * 100) + "%"],
  lure: ["Range", (l) => (sense(l) / PPM).toFixed(1) + " m"],
  lamp: ["Radius", (l) => (lightRadius(l) / PPM).toFixed(1) + " m"],
  pot: ["", (l) => fmt(POT[l])],
};
const coins = (n) => `<span class="gear-coins"><i></i>${fmt(n)}</span>`;
function upgrade(k) {
  const g = GEAR[k], l = S.up[k], cost = price(k),
    max = g.cost.length + g.more.length,
    [label, value] = stats[k],
    pips = Array.from({ length: max }, (_, i) =>
      `<i class="${i < l ? "f" : i >= g.cost.length && !onRoute() ? "later" : ""}"></i>`,
    ).join("");
  const action = cost == null
    ? `<strong class="gear-state">${l === max ? "Finished" : "More on the ferry route"}</strong>`
    : `<button class="buy" data-up="${k}" aria-label="Upgrade ${g.name} for ${fmt(cost)} coins" ${S.coins < cost ? "disabled" : ""}>${coins(cost)}</button>`;
  return `<div class="row upgrade" data-gear="${k}">
    <svg viewBox="0 0 48 48" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawings[k]}</svg>
    <div><h3>${g.name}</h3>
      <div class="pips" role="img" aria-label="Level ${l} of ${max}">${pips}</div>
      <div class="gear-stat">${label} ${value(l)}${cost == null ? "" : ` <b>→ ${value(l + 1)}</b>`}${k === "pot" ? " coins/h" : ""}</div>
      <p>${g.text(l)}</p>
    </div>${action}</div>`;
}

// The bare hook is a choice like any lure, and the one every boat starts with.
const BARE = { id: "", name: "Bare hook", note: "Plain and honest.", text: "No lure. Every kind comes as it always has." };
const lureBy = (id) => (id ? LURES.find((l) => l.id === id) : BARE);
function lureState(l) {
  if (!l.id) return S.wear.bait ? "Owned" : "On the line";
  if (S.wear.bait === l.id) return "On the line";
  if (S.own.includes(l.id)) return "Owned";
  // where it will be sold
  return forSale(l) ? coins(l.cost) : l.gift ? "First catch" : l.route ? "Ferry route" : WATERS[l.w].name;
}
// What comes to the bare hook and to nothing else, as far as anybody knows
const bareSecret = () => {
  const open = DAYLIGHT.filter(dayOpen),
    left = open.filter((f) => !S.sp[f.id]).map((f) => WATERS[f.w].name);
  return [
    ...open.filter((f) => S.sp[f.id]).map((f) => `The ${f.name}, in ${WATERS[f.w].name}, comes to nothing else.`),
    left.length && `Something in ${left.join(" and something in ")} ${left[1] ? "want" : "wants"} no lure at all.`,
  ]
    .filter(Boolean)
    .join(" ");
};
// The one lure being looked at, kept in view above the rest
function lureShow(l) {
  const on = (S.wear.bait || "") === l.id,
    have = !l.id || S.own.includes(l.id),
    f = l.id && HIDDEN.find((h) => h.hid === l.id),
    // each lure has one hidden kind that comes to nothing else
    secret = !l.id ? bareSecret() : !f ? "" : S.sp[f.id]
      ? `The only lure for the ${f.name}, in ${WATERS[f.w].name}.`
      : S.open > f.w
        ? `Something in ${WATERS[f.w].name} will only come to this.`
        : "Somewhere, something will only come to this.";
  let action;
  if (!known(l) && l.id) action = `<strong class="gear-state lock">${lockedHint(l)}</strong>`;
  else if (on) action = l.id
    ? `<button class="buy alt" data-lureuse aria-label="Put away ${l.name}">Put away</button>`
    : '<strong class="gear-state">On the line</strong>';
  else if (have) action = `<button class="buy" data-lureuse aria-label="Use ${l.name}">Use</button>`;
  else action = `<button class="buy" data-lureuse aria-label="Buy and use ${l.name} for ${fmt(l.cost)} coins"
      ${S.coins < l.cost ? "disabled" : ""}>Buy &amp; use<br>${coins(l.cost)}</button>`;
  return `<div class="lure-show" aria-live="polite">
    <canvas aria-hidden="true"></canvas>
    <div><h3>${known(l) || !l.id ? l.name : "Not yet"}</h3>
      ${known(l) || !l.id ? `<p class="lure-note">${l.note}</p><p>${l.text}</p>${secret ? `<p class="lure-secret">${secret}</p>` : ""}` : ""}
    </div>${action}</div>`;
}
function tackle(sel) {
  const have = LURES.filter((l) => S.own.includes(l.id)).length,
    fresh = unseen(),
    card = (l) => {
      const k = !l.id || known(l);
      return `<button class="lure" data-lure="${l.id}" aria-pressed="${l.id === sel.id}"
        aria-label="${k ? l.name : "A lure not yet sold"}">
        <canvas aria-hidden="true"></canvas><b>${k ? l.name : "Not yet"}</b>
        <span>${lureState(l)}</span>${fresh.includes(l) ? '<em>New</em>' : ""}</button>`;
    };
  const tools = onRoute() || TOOLS.some((d) => S.own.includes(d.id));
  return lureShow(sel) +
    `<h3>Lures <small>${have} of ${LURES.length}</small></h3>
    <p class="lead">One on the line at a time, in any water.</p>
    <div class="lure-grid">${[BARE, ...LURES].map(card).join("")}</div>` +
    (tools ? `<h3>Tools</h3><p class="lead">These work together, and with any lure.</p>` + TOOLS.map(item).join("") : "");
}
function item(d) {
  const have = owned(d), on = equipped(d),
    action = on ? "Put away" : have ? "Equip" : "Buy and equip";
  return `<div class="row"><div><h3>${d.name}</h3><p>${d.text}</p>
    ${have ? `<strong class="gear-state">${on ? "Equipped" : "Owned"}</strong>` : ""}</div>
    <button class="buy ${have ? "alt" : ""}" data-tool="${d.id}"
      aria-label="${action} ${d.name}${have ? "" : " for " + fmt(d.cost) + " coins"}"
      ${!have && S.coins < d.cost ? "disabled" : ""}>${have ? action : coins(d.cost)}</button></div>`;
}
// Paint every lure on the page. Only the one being looked at moves.
function paintLures(root, sel, t) {
  const big = root.querySelector(".lure-show canvas");
  if (big) paintLure(big, sel.id || "hook", sel.id && !known(sel), t);
  if (t != null) return;
  root.querySelectorAll("[data-lure]").forEach((b) => {
    const l = lureBy(b.dataset.lure);
    paintLure(b.querySelector("canvas"), l.id || "hook", l.id && !known(l));
  });
}

const slots = {
  paint: ["Hull", "Wooden hull", "The original varnished wood."],
  lamp: ["Lantern", "Amber lantern", "A warm light on the water."],
  friend: ["Companion", "Just you", "A quiet night to yourself."],
  trim: ["Trim", "No trim", "Clear from bow to stern."],
  rod: ["Rod", "Ash rod", "The one you started with."],
};
// The rod only has a tab once there is another to choose
const slotsShown = () => Object.keys(slots).filter((k) => k !== "rod" || DECOR.some((d) => d.slot === k && S.own.includes(d.id)));
const equipped = (d) => (S.wear[d.slot] ?? null) === d.id;
const owned = (d) => d.id === null || S.own.includes(d.id);
function choices(slot) {
  const [, name, text] = slots[slot];
  return [{ id: null, slot, name, text }, ...DECOR.filter((d) =>
    d.slot === slot && (d.gift ? owned(d) : !d.ch2 || onRoute()),
  )];
}
function boatMenu(items, choice) {
  const on = equipped(choice), have = owned(choice);
  const options = items.map((d) => {
    const swatch = d.slot === "lamp" ? `<canvas data-lamp="${d.id || "amber"}" aria-hidden="true"></canvas>` : "";
    return `<button class="boat-option" data-preview="${d.id || ""}" aria-pressed="${d === choice}">
      ${swatch}<span>${d.name}${d.gift ? " <small>★ Earned</small>" : ""}</span>
      ${equipped(d) ? '<strong class="gear-state">Equipped</strong>' : owned(d) ? "Owned" : coins(d.cost)}
    </button>`;
  });
  return `<div class="boat-preview">
      <canvas aria-label="Boat with ${choice.name}"></canvas>
      ${on ? "" : "<span>Preview</span>"}
    </div>
    <div class="boat-choice" aria-live="polite"><div><h3>${choice.name}</h3><p>${choice.text}${choice.slot === "friend" && choice.id && have ? " Tap to pat, out on the water." : ""}</p></div>
      ${on ? '<strong class="gear-state">Equipped</strong>' :
        `<button class="buy" data-equip
          aria-label="${have ? "Equip " + choice.name : "Buy and equip " + choice.name + " for " + fmt(choice.cost) + " coins"}"
          ${!have && S.coins < choice.cost ? "disabled" : ""}>
          ${have ? "Equip" : "Buy &amp; use<br>" + coins(choice.cost)}</button>`}
    </div>
    <div class="gear-tabs slots">${slotsShown().map((slot) =>
      `<button data-slot="${slot}" aria-pressed="${choice.slot === slot}">${slots[slot][0]}</button>`,
    ).join("")}</div>
    <div class="gear-list" role="group" aria-label="Preview ${slots[choice.slot][0]}">${options.join("")}</div>`;
}

// A lure looked at in Tackle is no longer new
function seen(l) {
  if (l.id && known(l) && !S.lseen.includes(l.id)) {
    S.lseen.push(l.id);
    save();
  }
}
// Choices belong to this visit only. Only an explicit purchase or equip action changes the save.
function shop(B, refresh) {
  let tab = "Upgrades", slot = "paint", choice, items, canvas, balance, wear, mate, at = 0, sel = lureBy(S.wear.bait || "");
  // "Put away" takes the place of the button that was just tapped, so the second half of a double tap
  // is not meant for it
  let ready = () => true;
  $("sh").innerHTML = 'Gear <span id="gear-balance" aria-live="polite"></span>';
  B.innerHTML = '<div class="gear"></div>';
  const root = B.firstElementChild;
  function render(reset = false) {
    const y = reset ? 0 : root.querySelector(".gear-list")?.scrollTop || 0;
    const focus = root.contains(document.activeElement) && document.activeElement.dataset;
    const tabs = tackleOpen() ? ["Upgrades", "Tackle", "Boat"] : ["Upgrades", "Boat"];
    balance = S.coins;
    $("gear-balance").innerHTML = coins(balance) + " coins";
    if (tab === "Boat" && !choice) {
      items = choices(slot);
      choice = items.find(equipped) || items[0];
    }
    if (tab === "Tackle") seen(sel);
    const dot = unseen().length ? " dot" : "";
    root.innerHTML = `<div class="gear-tabs">${tabs.map((name) =>
      `<button data-tab="${name}" aria-pressed="${tab === name}"${name === "Tackle" ? ` class="${dot}"` : ""}>${name}</button>`,
    ).join("")}</div>` + (tab === "Boat" ? boatMenu(items, choice) :
      `<div class="gear-list${tab === "Tackle" ? " tackle" : ""}">${tab === "Tackle" ? tackle(sel) : Object.keys(GEAR).map(upgrade).join("")}</div>`);
    root.querySelector(".gear-list").scrollTop = y;
    if (tab === "Tackle") paintLures(root, sel);
    if (tab === "Boat") root.querySelectorAll("[data-lamp]").forEach((k) => paintLantern(k, k.dataset.lamp));
    canvas = root.querySelector(".boat-preview canvas");
    if (canvas) {
      wear = { ...S.wear, [slot]: choice.id };
      // a companion says hello the first time it is looked at
      const id = slot === "friend" ? choice.id : null;
      if ((mate?.id ?? null) !== id) mate = calm ? null : greeting(id);
      at = G.t;
      previewBoat(canvas, wear, calm ? 1 : G.t, mate?.pose);
    }
    if (focus) {
      const key = Object.keys(focus)[0];
      const target = "equip" in focus || "lureuse" in focus
        ? root.querySelector("[data-preview][aria-pressed=true], [data-lure][aria-pressed=true]")
        : root.querySelector(`button[data-${key}="${focus[key]}"]:enabled`);
      (target || root.querySelector("[data-tab][aria-pressed=true]")).focus({ preventScroll: true });
    }
  }
  root.onclick = (event) => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    const d = button.dataset;
    if ("lure" in d) {
      sel = lureBy(d.lure);
      A.tap();
      render();
      return;
    }
    if ("lureuse" in d) {
      const cost = sel.id && !S.own.includes(sel.id) ? sel.cost : 0;
      if (sel.id && !known(sel)) return;
      const off = (S.wear.bait || "") === sel.id;
      if (off && !ready()) return;
      if (cost) {
        if (S.coins < cost) return;
        S.coins -= cost;
        S.own.push(sel.id);
      }
      useLure(off ? null : sel.id || null);
      if (!off) ready = tapGuard();
      save();
      if (cost) {
        A.coin();
        buzz(35);
      } else A.tap();
      render();
      refresh();
      return;
    }
    if (d.tab || d.slot || "preview" in d) {
      if (d.tab) tab = d.tab;
      if (d.slot) slot = d.slot;
      choice = "preview" in d ? items.find((q) => (q.id || "") === d.preview) : null;
      A.tap();
      render(!choice);
      return;
    }
    let cost = 0;
    if (d.up) {
      cost = price(d.up);
      if (cost == null || S.coins < cost) return;
      S.up[d.up]++;
    } else {
      const item = d.tool ? TOOLS.find((q) => q.id === d.tool) : choice,
        off = equipped(item);
      if (off && !ready()) return;
      if (!owned(item)) {
        cost = item.cost;
        if (cost == null || S.coins < cost) return;
        S.own.push(item.id);
      }
      S.wear[item.slot] = off ? null : item.id;
      if (!off) ready = tapGuard();
    }
    S.coins -= cost;
    save();
    if (cost) {
      A.coin();
      buzz(35);
    } else A.tap();
    if (d.up) stock(true);
    render();
    refresh();
    if (d.up) root.querySelector(`[data-gear="${d.up}"]`).classList.add("improved");
  };
  render();
  return () => {
    if (balance !== S.coins) render(); // a crab pot can pay while the sheet is open
    if (canvas) {
      if (mate) greet(mate, G.t - at);
      at = G.t;
      previewBoat(canvas, wear, calm ? 1 : G.t, mate?.pose);
    }
    if (tab === "Tackle" && !calm) paintLures(root, sel, G.t);
  };
}

export { shop, canUpgrade, BARE };

import { KEY, S, adopt, G } from "./state.js";
import { enterWater } from "./scene.js";
import { awayPay } from "./game.js";
import { UI } from "./ui.js";

/* ---------- Save ---------- */
let cloud = null,
  cloudReady = false,
  cloudBusy = false,
  cloudDirty = false,
  cloudLast = 0,
  lastAway = 0;

function save() {
  S.rev++;
  S.last = Date.now();
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch (e) {}
  cloudDirty = true;
}
async function pushCloud(force) {
  if (
    !cloudReady ||
    !cloudDirty ||
    cloudBusy ||
    pendingSave ||
    (!force && Date.now() - cloudLast < 8000)
  )
    return;
  cloudBusy = true;
  cloudDirty = false;
  cloudLast = Date.now();
  try {
    await cloud.set(JSON.parse(JSON.stringify(S)));
  } catch (e) {
    cloudDirty = true;
  }
  cloudBusy = false;
}
const ahead = (a, b) =>
  (a.epoch || 0) !== (b.epoch || 0) ? (a.epoch || 0) > (b.epoch || 0) : (a.rev || 0) > (b.rev || 0);
async function pullCloud() {
  if (!cloud) return;
  try {
    const s = await cloud.get();
    if (s.exists) {
      const d = s.data();
      if (d && d.v === 1 && ahead(d, S)) {
        pendingSave = d;
        applyPending();
      }
    } else if (s.metadata && s.metadata.fromCache) return;
    if (!(s.metadata && s.metadata.fromCache)) {
      cloudReady = true;
      if (S.rev && !pendingSave) cloudDirty = true;
    }
  } catch (e) {}
}
let pendingSave = null;
function applyPending() {
  if (!pendingSave || !(G.mode === "title" || G.mode === "idle") || UI.open) return;
  if (ahead(pendingSave, S)) {
    adopt(pendingSave);
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {}
    pendingSave = null;
    enterWater(S.loc, true);
    UI.refresh();
    if (G.mode === "idle") awayPay();
  }
  pendingSave = null;
}
async function bootCloud() {
  try {
    const c = window.claude;
    if (!c || !c.use) return;
    const [db, user] = await Promise.all([c.use("db"), c.use("user")]);
    if (!db || !user) return;
    const id = await user.id();
    if (!id) return;
    cloud = db.doc("data/users/" + id + "/night-fishing");
    await pullCloud();
  } catch (e) {}
}

export { cloud, cloudReady, save, pushCloud, ahead, pullCloud, applyPending, bootCloud };

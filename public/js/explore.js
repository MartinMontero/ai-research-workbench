// Explore: search, quick filters, the full filter sheet, and results in small batches.
import { D, el, icon, btn, iconBtn, disclose, label, layerName, layerShort, giftName, values, sheet, plural } from "./core.js";
import { card } from "./item.js";

const FACETS = [["gift", "What it gives"], ["layer", "Part of the system"], ["kind", "Kind"], ["runsLocally", "Where it runs"], ["cost", "Cost"], ["openness", "Openness"], ["maturity", "Stage"], ["tags", "Topics"]];
const QUICK = [["Runs on my machine", "laptop", "runsLocally", "yes"], ["Free", "cost", "cost", "free"], ["Open source", "open", "openness", "open-source"], ["In real use", "stage", "maturity", "production"], ["Teaches me", "training", "gift", "training"], ["Helps me check", "judgment", "gift", "judgment"]];
const SORT = [["ready", "Ready to use first"], ["layer", "By part of the system"], ["title", "A to Z"], ["year", "Newest first"], ["saved", "Order saved"]];
const BATCH = 24;
const S = { f: {}, q: "", sort: "ready", shown: BATCH };

// Ready means: in real use, free, something you can open rather than read about, and able to run locally.
const ready = it => (it.maturity === "production" ? 4 : 0) + (["tool", "guide"].includes(it.kind) ? 3 : 0) + (it.cost === "free" ? 2 : it.cost === "freemium" ? 1 : 0) + (it.runsLocally === "yes" ? 1 : 0);
const nameOf = (k, v) => k === "layer" ? layerName(v) : k === "tags" ? v : k === "gift" ? giftName(v) : label(k === "kind" ? "kinds" : k, v);

function matches(it, skip) {
  for (const k in S.f) {
    if (k === skip || !S.f[k].length) continue;
    const v = values(it, k);
    if (!S.f[k].some(x => v.includes(x))) return false;
  }
  if (!S.q) return true;
  const hay = [it.title, it.summary, it.gift, it.giftWhy, it.whyItMatters, it.org, (it.tags || []).join(" "), it.kind, layerName(it.layer), layerShort(it.layer)].join(" ").toLowerCase();
  return S.q.toLowerCase().split(/\s+/).filter(Boolean).every(w => hay.includes(w));
}
// Reference material and example apps sit below everything else in the default order.
const later = it => ((it.tags || []).some(t => t === "reference" || t === "example-app") ? 1 : 0);
function results() {
  const t = (a, b) => a.title.localeCompare(b.title), by = {
    ready: (a, b) => later(a) - later(b) || ready(b) - ready(a) || t(a, b), title: t, year: (a, b) => (b.year || 0) - (a.year || 0) || t(a, b), saved: (a, b) => (a.savedIndex ?? 1e9) - (b.savedIndex ?? 1e9),
    layer: (a, b) => D.layer[a.layer].i - D.layer[b.layer].i || t(a, b)
  };
  return D.items.filter(it => matches(it)).sort(by[S.sort]);
}
export function readQuery(q) {
  const p = new URLSearchParams(q || "");
  S.f = {}; S.q = p.get("q") || ""; S.shown = BATCH;
  if (SORT.some(s => s[0] === p.get("sort"))) S.sort = p.get("sort");
  FACETS.forEach(([k]) => { const v = p.get(k); if (v) S.f[k] = v.split(","); });
  return p.get("item");
}
function writeQuery() {
  const p = new URLSearchParams();
  Object.keys(S.f).forEach(k => { if (S.f[k].length) p.set(k, S.f[k].join(",")); });
  if (S.q) p.set("q", S.q);
  if (S.sort !== "ready") p.set("sort", S.sort);
  history.replaceState(null, "", "#explore" + (p.size ? "?" + p : ""));
}
const active = () => Object.entries(S.f).flatMap(([k, a]) => a.map(v => [k, v]));
const isOn = (k, v) => (S.f[k] || []).includes(v);
function toggle(k, v) { S.f[k] = isOn(k, v) ? S.f[k].filter(x => x !== v) : [...(S.f[k] || []), v]; S.shown = BATCH; writeQuery(); }

export function renderExplore(root) {
  const list = el("div", { class: "cards" }), count = el("p", { class: "count-line", role: "status" }), chips = el("div", { class: "chips scroll", role: "group", "aria-label": "Quick filters" }), applied = el("div", { class: "chips" }), more = el("div", { class: "center" });
  const q = el("input", { type: "search", id: "q", value: S.q, placeholder: "Try “voice”, “maps” or “privacy”", "aria-label": "Search the library", oninput: e => { S.q = e.target.value.trim(); S.shown = BATCH; writeQuery(); draw(); } });
  const clear = () => { S.f = {}; S.q = ""; q.value = ""; S.shown = BATCH; writeQuery(); draw(); };
  root.append(el("h1", { tabindex: -1, text: "Explore" }),
    el("div", { class: "searchbar" }, el("div", { class: "search" }, icon("search"), q), btn("tonal", "Filters", () => filterSheet(draw), { icon: "filter" })),
    chips, applied,
    el("div", { class: "row between" }, count, el("label", { class: "sort" }, el("span", { class: "sr", text: "Sort" }), el("select", { onchange: e => { S.sort = e.target.value; writeQuery(); draw(); } }, SORT.map(([v, t]) => el("option", { value: v, selected: v === S.sort, text: t }))))),
    el("h2", { class: "sr", text: "Results" }), list, more);
  function draw() {
    const r = results(), held = chips.contains(document.activeElement) && [...chips.children].indexOf(document.activeElement);
    chips.replaceChildren(...QUICK.map(([t, i, k, v]) => el("button", { type: "button", class: "chip", "aria-pressed": String(isOn(k, v)), onclick: () => { toggle(k, v); draw(); } }, icon(isOn(k, v) ? "check" : i), t)));
    if (held !== false && held >= 0) chips.children[held].focus();
    const extra = active().filter(([k, v]) => !QUICK.some(x => x[2] === k && x[3] === v));
    applied.replaceChildren(...extra.map(([k, v]) => el("button", { type: "button", class: "chip", "aria-pressed": "true", "aria-label": "Remove filter " + nameOf(k, v), onclick: () => { toggle(k, v); draw(); q.focus(); } }, nameOf(k, v), icon("close"))));
    applied.hidden = !extra.length;
    count.replaceChildren(r.length === D.items.length ? plural(r.length, "item") : r.length + " of " + plural(D.items.length, "item"), active().length || S.q ? btn("text", "Clear all", () => { clear(); q.focus(); }) : "");
    list.replaceChildren(...(r.length ? r.slice(0, S.shown).map(it => card(it)) : [el("div", { class: "empty" }, icon("search"), el("h2", { text: "Nothing matches all of that" }), el("p", { text: "Remove a filter or try a broader word." }), btn("filled", "Clear and start again", clear))]));
    more.replaceChildren(r.length > S.shown ? btn("tonal", "Show " + Math.min(BATCH, r.length - S.shown) + " more", () => { const n = S.shown; S.shown += BATCH; draw(); list.children[n].querySelector(".open").focus(); }) : "");
  }
  draw();
}

function filterSheet(done) {
  const d = sheet("side", "Filters"), body = el("div", { class: "sheet-body" }), foot = el("footer", { class: "sheet-foot" });
  d.addEventListener("close", done);
  d.append(el("div", { class: "sheet-head" }, el("h2", { class: "grow", text: "Filters" }), iconBtn("close", "Close", () => d.close())), body, foot);
  const open = new Set(["gift", "layer"]);
  draw();
  function draw(focus) {
    body.replaceChildren(...FACETS.map(([k, title]) => {
      const c = {};
      D.items.forEach(it => { if (matches(it, k)) values(it, k).forEach(v => { c[v] = (c[v] || 0) + 1; }); });
      const order = k === "layer" ? D.meta.layers.map(l => l.id) : k === "tags" ? Object.keys(c).sort((a, b) => c[b] - c[a] || a.localeCompare(b)) : Object.keys(D.meta[k === "kind" ? "kinds" : k] || {});
      const keys = order.filter(v => c[v] || isOn(k, v));
      const chip = v => el("button", { type: "button", class: "chip", "data-key": k + ":" + v, "aria-pressed": String(isOn(k, v)), onclick: () => { toggle(k, v); draw(k + ":" + v); } }, isOn(k, v) && icon("check"), nameOf(k, v), el("span", { class: "n", text: String(c[v] || 0) }));
      const lim = k === "tags" ? 14 : 99, n = (S.f[k] || []).length;
      const box = disclose(title + (n ? " (" + n + " on)" : ""), [el("div", { class: "chips" }, keys.slice(0, lim).map(chip)), keys.length > lim ? all(k, keys.slice(lim), chip) : null], { open: open.has(k) });
      box.addEventListener("toggle", e => { if (e.target === box) box.open ? open.add(k) : open.delete(k); });
      return box;
    }));
    const n = results().length;
    foot.replaceChildren(btn("text", "Clear", () => { S.f = {}; writeQuery(); draw(); }), btn("filled", "Show " + plural(n, "item"), () => d.close()));
    if (focus) { const b = [...body.querySelectorAll("[data-key]")].find(x => x.dataset.key === focus); if (b) b.focus({ preventScroll: true }); }
  }
  function all(k, rest, chip) {
    const box = disclose("All other topics", el("div", { class: "chips" }, rest.map(chip)), { count: rest.length, open: open.has(k + "+") });
    box.addEventListener("toggle", () => { box.open ? open.add(k + "+") : open.delete(k + "+"); });
    return box;
  }
}

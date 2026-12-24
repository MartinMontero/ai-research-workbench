// Shared helpers, loaded data, saved state, dialogs and snackbar.
import ICONS from "./icons.js";

export const GIFTS = ["fire", "training", "judgment"];
export const D = { items: [], meta: null, guide: null, depth: null, choices: null, byId: {}, layer: {} };

/* ---------- small DOM helpers ---------- */
export const $ = (s, r) => (r || document).querySelector(s);
export function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const k in attrs || {}) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "value" || k === "checked") e[k] = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  add(e, kids);
  return e;
}
function add(e, kids) {
  kids.flat(9).forEach(c => { if (c != null && c !== false) e.append(c); });
}
export function svg(tag, attrs, ...kids) {
  const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const k in attrs || {}) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  add(e, kids);
  return e;
}
export function icon(name, cls) {
  const s = svg("svg", { viewBox: "0 0 24 24", class: "icon " + (cls || ""), "aria-hidden": "true", focusable: "false" });
  s.innerHTML = ICONS[name] || "";
  return s;
}
// tier: filled (primary), tonal (secondary), text (tertiary)
export function btn(tier, text, onclick, opts) {
  const o = opts || {};
  return el(o.href ? "a" : "button", {
    class: "btn btn-" + tier + (o.class ? " " + o.class : ""), type: o.href ? null : "button", href: o.href, onclick,
    disabled: o.disabled, "aria-label": o.label, "aria-pressed": o.pressed
  }, o.icon && icon(o.icon), el("span", { text }), o.after && icon(o.after));
}
export function iconBtn(name, label, onclick, opts) {
  return el("button", { type: "button", class: "icon-btn", "aria-label": label, title: label, onclick, ...(opts || {}) }, icon(name));
}
export function disclose(title, kids, opts) {
  const o = opts || {};
  return el("details", { class: "disclose", open: o.open },
    el("summary", null, o.icon && icon(o.icon), el("span", { class: "grow", text: title }), o.count != null && el("span", { class: "count", text: String(o.count) }), icon("down", "chev")),
    el("div", { class: "disclose-body" }, kids));
}
export const extLink = (href, text) => el("a", { href, target: "_blank", rel: "noopener noreferrer", class: "ext" }, text, icon("external"), el("span", { class: "sr", text: " (opens in a new tab)" }));
export const safeUrl = u => (/^https:\/\//i.test(u || "") ? u : null);
export const plural = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");

/* ---------- data ---------- */
export async function load() {
  const get = f => fetch("data/" + f).then(r => { if (!r.ok) throw new Error(f + " returned " + r.status); return r.json(); });
  const [meta, raw, guide, depth, choices] = await Promise.all([get("meta.json"), get("items.json"), get("guide.json"), get("depth.json"), get("choices.json")]);
  D.meta = meta; D.guide = guide; D.depth = depth; D.choices = choices; D.items = raw.items || raw;
  meta.layers.forEach((l, i) => { D.layer[l.id] = { ...l, ...guide.layers[l.id], i }; });
  D.items.forEach(it => { D.byId[it.id] = it; });
}
export const label = (group, key) => (D.meta[group] || {})[key] || key || "Not stated";
export const layerName = id => (D.layer[id] || {}).name || id;
export const layerShort = id => (D.layer[id] || {}).short || id;
export const giftName = g => (D.meta.giftShort || {})[g] || g;
export function values(it, f) {
  if (f === "tags") return it.tags || [];
  if (f === "layer") return [...new Set([it.layer, ...(it.layers || [])].filter(Boolean))];
  if (f === "gift") return [...new Set([it.gift || "fire", ...(it.gifts || [])])];
  return [it[f] || "unknown"];
}
export function tally(f, list) {
  const c = {};
  (list || D.items).forEach(it => [].concat(typeof f === "function" ? f(it) : values(it, f)).forEach(v => { if (v) c[v] = (c[v] || 0) + 1; }));
  return c;
}
export function thinLayers() {
  const c = tally("layer"), max = Math.max(...Object.values(c), 1);
  return D.meta.layers.map(l => l.id).filter(id => (c[id] || 0) <= Math.max(1, Math.round(max * 0.15)));
}

/* ---------- saved state (this browser only) ---------- */
const WB_KEY = "airw.workbench.v1", P_KEY = "airw.progress.v1";
let memory = {};
function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return memory[k] || null; } }
function write(k, v) {
  memory[k] = v;
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { snack("This browser is blocking storage, so your work will not be kept after you close the page."); }
}
export function newBoard(name) {
  return { name, goal: "", items: [], notes: {}, rules: { local: false, open: false, free: false }, created: new Date().toISOString().slice(0, 10) };
}
export function wb() {
  const w = read(WB_KEY);
  if (w && Array.isArray(w.boards) && w.boards.length) {
    if (!w.boards[w.current]) w.current = 0;
    w.boards.forEach(b => { b.items = b.items || []; b.notes = b.notes || {}; b.rules = b.rules || {}; });
    return w;
  }
  return { current: 0, boards: [newBoard("My first build")] };
}
export const board = () => { const w = wb(); return w.boards[w.current]; };
export const pieces = b => b.items.map(id => D.byId[id]).filter(Boolean);
export function saveWb(w) { write(WB_KEY, w); dispatchEvent(new Event("board")); }
export function editBoard(fn) { const w = wb(); fn(w.boards[w.current], w); saveWb(w); }
export const hasItem = id => board().items.includes(id);
export function toggleItem(id, quiet) {
  const was = hasItem(id), note = board().notes[id];
  editBoard(b => { if (was) b.items = b.items.filter(x => x !== id); else b.items.push(id); });
  const undoAdd = () => { editBoard(b => { b.items = b.items.filter(x => x !== id); }); dispatchEvent(new Event("refresh")); };
  if (!quiet) snack(was ? "Removed from " + board().name : "Added to " + board().name, was
    ? ["Undo", () => { editBoard(b => { if (!b.items.includes(id)) b.items.push(id); if (note) b.notes[id] = note; }); dispatchEvent(new Event("refresh")); }]
    : location.hash.startsWith("#build") ? ["Undo", undoAdd] : ["Open build", () => { location.hash = "build/pieces"; }]);
  return !was;
}
// Handoff drafts: reasoning answers and piece roles for the WeCan export. Kept apart from builds so the backup format stays as it is.
const H_KEY = "airw.handoff.v1";
const draftKey = b => (b.created || "") + "|" + b.name;
export const handoffDrafts = () => (read(H_KEY) || {});
export const handoffDraft = b => ({ answers: {}, open: {}, roles: {}, ...(handoffDrafts()[draftKey(b)] || {}) });
export function saveHandoffDraft(b, d) { const all = handoffDrafts(); all[draftKey(b)] = d; write(H_KEY, all); }
export function progress() { return { insights: {}, answers: {}, verdicts: {}, walked: false, rounds: 0, ...(read(P_KEY) || {}) }; }
export function editProgress(fn) { const p = progress(); fn(p); write(P_KEY, p); }

/* ---------- rules and gaps ---------- */
export function ruleBreaks(it, r) {
  const out = [];
  if (r.local && it.runsLocally === "no") out.push("cloud only");
  if (r.open && it.openness === "closed") out.push("closed");
  if (r.free && it.cost === "paid") out.push("paid");
  return out;
}
export function gaps(b) {
  const chosen = pieces(b), out = [];
  if (!chosen.length) return out;
  const have = new Set(chosen.flatMap(it => values(it, "layer"))), gift = new Set(chosen.flatMap(it => values(it, "gift")));
  (D.meta.needs || []).forEach(n => { if (have.has(n.layer) && !n.anyOf.some(l => have.has(l))) out.push({ why: n.why, layer: n.anyOf[0] }); });
  if (!gift.has("judgment")) out.push({ why: D.meta.giftGaps.judgment, gift: "judgment" });
  if (!gift.has("training")) out.push({ why: D.meta.giftGaps.training, gift: "training" });
  if (!have.has("evaluation")) out.push({ why: "Nothing on this board checks whether the build works. Add something from Evaluation and observability.", layer: "evaluation" });
  if (!have.has("governance")) out.push({ why: "Nothing on this board covers safety, trust or governance.", layer: "governance" });
  return out.filter((g, i) => out.findIndex(x => x.why === g.why) === i);
}

/* ---------- snackbar and dialogs ---------- */
let snackTimer;
export function snack(text, action) {
  const s = $("#snackbar");
  clearTimeout(snackTimer);
  // An open modal dialog makes the rest of the page inert, so show the message inside it.
  ([...document.querySelectorAll("dialog[open]")].pop() || document.body).append(s);
  s.replaceChildren(el("span", { text }), action ? el("button", { type: "button", class: "btn btn-text", text: action[0], onclick: () => { hideSnack(); document.querySelectorAll("dialog[open]").forEach(d => d.close()); action[1](); } }) : "");
  s.classList.add("show");
  snackTimer = setTimeout(hideSnack, action ? 8000 : 5000);
}
function hideSnack() { const s = $("#snackbar"); s.classList.remove("show"); s.replaceChildren(); }

export function sheet(cls, name) {
  const d = el("dialog", { class: cls, "aria-label": name });
  const back = document.activeElement;
  d.addEventListener("click", e => { if (e.target === d) d.close(); });
  d.addEventListener("close", () => {
    const s = $("#snackbar"); if (d.contains(s)) document.body.append(s);
    d.remove();
    if (back && back.isConnected) back.focus();
  });
  document.body.append(d);
  d.showModal();
  return d;
}
export function ask({ title, text, value, ok, danger }) {
  return new Promise(resolve => {
    let result = null;
    const d = sheet("dialog", title);
    if (danger) d.setAttribute("role", "alertdialog");
    const input = value != null && el("input", { type: "text", value, "aria-label": title, maxlength: 80 });
    const form = el("form", { method: "dialog", onsubmit: e => { e.preventDefault(); result = input ? input.value.trim() : true; d.close(); } },
      el("h2", { text: title }), text && el("p", { text }), input,
      el("div", { class: "row end" }, btn("text", "Cancel", () => d.close()), el("button", { class: "btn btn-filled" + (danger ? " danger" : ""), type: "submit" }, el("span", { text: ok || "Save" }))));
    d.append(form);
    d.addEventListener("close", () => resolve(result));
    if (input) input.select();
  });
}
export async function copyText(text, done) {
  try { await navigator.clipboard.writeText(text); snack(done || "Copied"); }
  catch { snack("Copying is blocked here. Download the file instead."); }
}
export function download(name, text, type) {
  const a = el("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name.replace(/[^\w.\- ]+/g, "_") });
  document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

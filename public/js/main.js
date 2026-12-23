// Starts the site and moves between views.
import { $, el, load, board, pieces, btn, icon } from "./core.js";
import { renderStart, renderAbout } from "./start.js";
import { renderLearn } from "./learn.js";
import { renderExplore, readQuery } from "./explore.js";
import { renderBuild } from "./build.js";
import { openItem } from "./item.js";

// Addresses from the first version of the site still work.
const OLD = { library: "explore", map: "learn", patterns: "learn/insights", workbench: "build", about: "story" };
const VIEWS = { start: renderStart, learn: renderLearn, explore: renderExplore, build: renderBuild, story: renderAbout };
const view = $("#view");
let first = true;

function parse() {
  let [path, query] = location.hash.replace(/^#/, "").split("?");
  const [head, ...rest] = path.split("/");
  if (OLD[head]) path = [OLD[head], ...rest].join("/");
  const parts = path.split("/").filter(Boolean);
  return { name: VIEWS[parts[0]] ? parts[0] : "start", parts: parts.slice(1), query, path };
}
function route() {
  const r = parse(), item = r.name === "explore" ? readQuery(r.query) : new URLSearchParams(r.query).get("item");
  document.querySelectorAll("dialog[open]").forEach(d => d.close());
  draw(r);
  scrollTo(0, 0);
  if (!first) { const h = $("h1", view); if (h) h.focus({ preventScroll: true }); }
  first = false;
  if (item) openItem(item);
}
function draw(r) {
  view.replaceChildren();
  view.dataset.view = r.name;
  VIEWS[r.name](view, r.parts);
  document.querySelectorAll("[data-nav]").forEach(a => { if (a.dataset.nav === r.name) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  const h = $("h1", view);
  document.title = (h && r.name !== "start" ? h.textContent + " · " : "") + "Augmented Intelligence and Promethean Workbench";
}
// Redraw in place, keeping the reader where they were.
function refresh() {
  // Learn does not show the build, and redrawing it would lose a practice round, so leave it alone.
  if (document.querySelector("dialog[open]") || parse().name === "learn") return;
  redraw();
}
function redraw() {
  const y = scrollY, a = document.activeElement, key = a && view.contains(a) && (a.getAttribute("aria-label") || a.textContent), open = [...view.querySelectorAll("details")].map(d => [$("summary", d)?.textContent, d.open]);
  draw(parse());
  // Questions in a build open the next unanswered one by themselves, so they are left alone.
  view.querySelectorAll("details:not([data-slot])").forEach(d => { const was = open.find(o => o[0] === $("summary", d)?.textContent); if (was) d.open = was[1]; });
  scrollTo(0, y);
  if (key) { const b = [...view.querySelectorAll("button,a,summary")].find(x => (x.getAttribute("aria-label") || x.textContent) === key); if (b) b.focus({ preventScroll: true }); else if (!view.contains(document.activeElement)) ($("[data-slot][open] > summary", view) || $("h1", view))?.focus({ preventScroll: true }); }
}
function badge() {
  const n = pieces(board()).length;
  document.querySelectorAll("[data-count]").forEach(b => { b.hidden = !n; b.replaceChildren(String(n), el("span", { class: "sr", text: " in your build" })); });
}

document.querySelectorAll("[data-icon]").forEach(s => s.replaceWith(icon(s.dataset.icon)));
$(".skip").addEventListener("click", e => { e.preventDefault(); view.focus(); });
load().then(() => {
  badge(); route();
  addEventListener("hashchange", () => { route(); });
  addEventListener("board", badge);
  addEventListener("storage", () => { badge(); });
  addEventListener("refresh", refresh);
  matchMedia("(max-width: 599px)").addEventListener("change", () => { if ($(".sysmap", view)) redraw(); });
}).catch(e => {
  view.replaceChildren(el("div", { class: "empty" }, icon("alert"), el("h1", { text: "The library did not load" }), el("p", { text: "Check your connection and try again. (" + e.message + ")" }), btn("filled", "Try again", () => location.reload())));
});

// The phone navigation can wrap onto two rows when text is enlarged. Its real height keeps focused items and the end of the page clear of it.
const rail = document.querySelector(".rail");
if (rail && "ResizeObserver" in window) new ResizeObserver(() => document.documentElement.style.setProperty("--rail-h", rail.offsetHeight + "px")).observe(rail);

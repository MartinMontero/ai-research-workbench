// Choices: open or closed, local or cloud, free or paid, chatbot or harness. The text lives in data/choices.json.
import { D, $, el, icon, btn, extLink, copyText, layerShort } from "./core.js";
import { openItem } from "./item.js";

const MARK = { "+": ["check", "good"], "-": ["minus", "bad"], "~": ["alert", "mixed"] };
// The first letter of a cell says how it compares. The words always say it too, so the mark is only a visual aid.
const cell = (t, head) => {
  const m = MARK[t[0]];
  return el("td", { role: "cell", class: m && m[1] }, el("span", { class: "cmp-col", "aria-hidden": "true", text: head }), el("span", { class: "cmp-val" }, m && icon(m[0]), el("span", { text: m ? t.slice(1) : t })));
};
// On narrow screens each row becomes a small stack, so the table roles are written out to survive the change of display.
const compare = (t, name) => el("table", { class: "cmp", role: "table", "aria-label": name },
  el("thead", { role: "rowgroup" }, el("tr", { role: "row" }, t.head.map(h => h ? el("th", { role: "columnheader", scope: "col", text: h }) : el("td", { role: "cell" })))),
  el("tbody", { role: "rowgroup" }, t.rows.map(r => el("tr", { role: "row" }, el("th", { role: "rowheader", scope: "row", text: r[0] }), r.slice(1).map((c, i) => cell(c, t.head[i + 1]))))));
const points = list => el("dl", { class: "points" }, list.map(([t, d]) => el("div", { class: "panel" }, el("dt", { text: t }), el("dd", { text: d }))));

function count() {
  const m = D.items.filter(it => it.kind === "model"), n = k => m.filter(it => it.openness === k).length;
  return el("p", { class: "tallyline" }, icon("dataset"), el("span", null, "In this library, ", el("strong", { text: n("open-weights") + " of " + m.length + " models" }), " are listed as open weights. Only ", el("strong", { text: String(n("open-source")) }), " are listed as open source."));
}
function routes(r) {
  const side = ([name, steps], ic, cls) => el("div", { class: "panel route " + cls }, el("h4", null, icon(ic), name), el("ol", { role: "list" }, steps.map(s => el("li", { text: s }))));
  return el("div", { class: "routes" }, el("h3", { text: r.title }), el("div", { class: "pairing" }, side(r.a, "interface", "by-hand"), side(r.b, "agents", "by-ai")));
}
const care = c => el("div", { class: "panel care" }, el("h3", null, icon("alert"), c.title), el("p", { class: "prose", text: c.text }),
  el("ol", { role: "list", class: "first" }, c.steps.map(([t, d]) => el("li", null, el("strong", { text: t }), el("span", { text: d })))));

function part(p) {
  const h = "choice-" + p.id, date = new Date(D.choices.checked + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const library = p.items.map(id => D.byId[id]).filter(Boolean);
  return el("section", { class: "choice", "aria-labelledby": h },
    el("h2", { id: h, tabindex: -1 }, icon(p.icon), el("span", { text: p.title })),
    el("p", { class: "short", text: p.short }), p.text.map(t => el("p", { class: "prose", text: t })),
    compare(p.table, p.title), p.count && count(), p.routes && routes(p.routes), points(p.points), p.care && care(p.care),
    el("div", { class: "panel" }, el("h3", null, icon("agents"), "Ask your AI"), el("p", { class: "prose", text: p.ask }),
      el("div", { class: "row" }, btn("tonal", "Copy this request", () => copyText(p.ask, "Copied. Paste it into your AI assistant."), { icon: "copy" }))),
    el("div", { class: "two" },
      library.length ? el("div", null, el("h3", { text: "In the library" }), el("ul", { role: "list", class: "linklist" }, library.map(it => el("li", null,
        el("button", { type: "button", onclick: () => openItem(it.id) }, icon(it.kind), el("span", { class: "grow", text: it.title }), el("span", { class: "hint", text: layerShort(it.layer) })))))) : null,
      el("div", null, el("h3", { text: "Sources, checked " + date }), el("ul", { role: "list", class: "links" }, p.sources.map(([t, u]) => el("li", null, extLink(u, t)))))));
}

// The four questions as links, used here and on Start.
export const choiceLinks = () => el("ul", { role: "list", class: "choice-links" }, D.choices.parts.map(p => el("li", null,
  el("a", { href: "#learn/choices/" + p.id }, icon(p.icon), el("strong", { text: p.nav }), icon("next")))));

export function renderChoices(root, at) {
  const c = D.choices;
  root.append(el("h1", { tabindex: -1, text: c.title }), el("p", { class: "prose", text: c.lead }),
    el("nav", { "aria-label": "The four choices" }, choiceLinks()),
    el("section", null, el("h2", { text: c.map.title }), el("p", { class: "prose", text: c.map.text }), compare(c.map, c.map.title)),
    ...c.parts.map(part),
    el("section", { class: "choice" }, el("h2", { text: c.path.title }), el("p", { class: "prose", text: c.path.text }),
      el("dl", { class: "points" }, c.path.rows.map(([ic, need, pick]) => el("div", { class: "panel" }, el("dt", null, icon(ic), need), el("dd", { text: pick })))),
      el("div", { class: "row" }, btn("filled", "Plan a build", null, { href: "#build/goal", after: "next" }), btn("text", "See how the parts fit together", null, { href: "#learn" }))));
  // A link to one question opens the page there. This waits for the router, which puts every new view at the top.
  const h = at && D.choices.parts.some(p => p.id === at) && $("#choice-" + at, root);
  if (h) queueMicrotask(() => { h.scrollIntoView({ block: "start", behavior: "instant" }); h.focus({ preventScroll: true }); });
}

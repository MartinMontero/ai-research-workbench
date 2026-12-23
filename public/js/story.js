// The feature story: what this is, why it has its name, and how to read the library.
// Every number is counted from the data when the page opens, so the story cannot drift from the library.
import { D, GIFTS, el, svg, icon, btn, disclose, label, layerName, giftName, tally, plural } from "./core.js";
import { openItem } from "./item.js";

const WORDS = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const say = n => WORDS[n] || String(n);
const longDate = d => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const isOpen = it => it.openness === "open-source" || it.openness === "open-weights";
const holdable = it => isOpen(it) && it.cost === "free" && it.runsLocally === "yes";

export function figures() {
  const all = D.items, by = f => tally(it => f(it)), gift = by(it => it.gift), status = by(it => it.check.status);
  return {
    total: all.length, gift, anyGift: tally("gift"), layer: by(it => it.layer),
    found: status.ok || 0, moved: status.moved || 0, unsure: all.length - (status.ok || 0) - (status.moved || 0),
    hold: all.filter(holdable).length
  };
}

/* ---------- drawings ---------- */
const FLAME = [[[50, 130], [20, 130], [2, 108], [2, 82]], [[2, 82], [2, 58], [20, 48], [24, 26]], [[24, 26], [30, 38], [34, 45], [41, 48]], [[41, 48], [38, 30], [46, 10], [63, 0]], [[63, 0], [60, 22], [72, 34], [84, 50]], [[84, 50], [94, 62], [98, 70], [98, 84]], [[98, 84], [98, 110], [80, 130], [50, 130]]];
const EDGE = FLAME.flatMap(([a, b, c, d]) => Array.from({ length: 16 }, (_, i) => { const t = i / 16, u = 1 - t; return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); }));
const inside = (x, y) => EDGE.reduce((on, [x1, y1], i) => { const [x2, y2] = EDGE[(i + 1) % EDGE.length]; return (y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1 ? !on : on; }, false);
const AREA = Math.abs(EDGE.reduce((s, [x1, y1], i) => { const [x2, y2] = EDGE[(i + 1) % EDGE.length]; return s + x1 * y2 - x2 * y1; }, 0)) / 2;
// Exactly n points that fill the flame, lowest first. The area gives a spacing close to the answer, and the result is kept.
const kept = {};
function flame(n) {
  if (kept[n]) return kept[n];
  for (let p = Math.sqrt(AREA / (0.87 * n)) * 1.03; p > 0.5; p *= 0.995) {
    const pts = [];
    for (let r = 0, y = 130 - p / 2; y > 0; y -= p * 0.87, r++) for (let x = 50 - Math.ceil(50 / p) * p + (r % 2 ? p / 2 : 0); x < 100; x += p) if (inside(x, y)) pts.push([x, y]);
    if (pts.length < n) continue;
    const near = new Map(pts.map(q => [q, Math.min(...EDGE.map(([a, b]) => Math.hypot(a - q[0], b - q[1])))]));
    const drop = new Set([...pts].sort((a, b) => near.get(a) - near.get(b)).slice(0, pts.length - n));
    return kept[n] = { p, pts: pts.filter(q => !drop.has(q)) };
  }
  return { p: 1, pts: [] };
}
const ORDER = ["judgment", "training", "fire"];
const byGift = () => [...D.items].sort((a, b) => ORDER.indexOf(a.gift) - ORDER.indexOf(b.gift));

function flameArt() {
  const { p, pts } = flame(D.items.length), list = byGift(), g = figures().gift;
  return svg("svg", { viewBox: "-2 -4 104 138", class: "flame", role: "img", "aria-label": `A flame made of ${D.items.length} dots, one for each item: ${g.fire} for fire, ${g.training} for training and ${g.judgment} for judgment` },
    pts.map(([x, y], i) => svg("circle", { cx: x.toFixed(2), cy: y.toFixed(2), r: (p * 0.36).toFixed(2), class: "s-" + list[i].gift, style: `animation-delay:${Math.round((130 - y) * 7)}ms` })));
}

// One field of dots that regroups as the reader moves through the story.
const VIEWS = ["flame", "count", "hold"];
function dotField() {
  const f = figures(), { p, pts } = flame(f.total), k = 2.85, dots = new Map(D.items.map(it => [it, {}]));
  byGift().forEach((it, i) => { dots.get(it).flame = [200 + (pts[i][0] - 50) * k, 14 + pts[i][1] * k, p * 0.36 * k, "s-" + it.gift]; });
  const block = (view, list, x, y, cols, cls) => list.forEach((it, i) => { dots.get(it)[view] = [x + (i % cols) * 18, y + Math.floor(i / cols) * 18, 6.6, cls]; });
  const gi = g => D.items.filter(it => it.gift === g);
  block("count", gi("fire"), 29, 50, 20, "s-fire"); block("count", gi("training"), 29, 326, 10, "s-training"); block("count", gi("judgment"), 227, 326, 9, "s-judgment");
  block("hold", D.items.filter(holdable), 29, 50, 20, "s-fire"); block("hold", D.items.filter(it => !holdable(it)), 29, 190, 20, "s-dim");
  const says = {
    flame: [[200, 416, plural(f.total, "item"), "middle"]],
    count: [[20, 28, f.gift.fire + " give capability"], [20, 304, f.gift.training + " teach it"], [218, 304, f.gift.judgment + " help judge it"]],
    hold: [[20, 28, f.hold + " you could hold yourself"], [20, 168, (f.total - f.hold) + " with a condition, or no answer"]]
  };
  const nodes = [...dots.values()].map(v => [svg("circle", { r: 1 }), v]);
  const labels = VIEWS.map(v => svg("g", { class: "says", "data-says": v }, says[v].map(([x, y, text, anchor]) => svg("text", { x, y, "text-anchor": anchor, text }))));
  const root = svg("svg", { viewBox: "0 0 400 430", class: "field-art", role: "img" }, nodes.map(n => n[0]), labels);
  const show = view => {
    if (root.dataset.view === view) return;
    root.dataset.view = view;
    root.setAttribute("aria-label", "Chart with one dot for each item: " + says[view].map(s => s[2]).join(", "));
    nodes.forEach(([c, v], i) => { const [x, y, r, cls] = v[view]; c.setAttribute("class", cls); c.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${r.toFixed(2)})`; c.style.transitionDelay = i % 40 * 8 + "ms"; });
    labels.forEach(g => g.classList.toggle("on", g.dataset.says === view));
  };
  show("flame");
  return { root, show };
}

/* ---------- why it has this name ---------- */
// The fire in the bowl is the same drawing as the logo.
const BOWL = "M413 408C335 462 312 560 356 640C392 700 452 722 501 722C550 722 610 700 646 640C690 560 668 474 603 422C632 500 596 604 501 612C404 604 380 494 413 408Z";
const FIRE = "M491 250C497 316 545 362 566 414C581 452 582 482 577 512L553 516C556 472 548 430 519 395C506 452 440 492 438 582C410 536 404 490 425 448C448 405 476 372 481 322C485 290 488 270 491 250Z";
const put = (name, x, y, size, cls) => { const i = icon(name, cls); for (const [k, v] of Object.entries({ x, y, width: size, height: size })) i.setAttribute(k, v); return i; };
const art = (...kids) => svg("svg", { viewBox: "0 0 240 160", class: "name-art", "aria-hidden": "true" }, kids);
const NAME_ART = {
  augmented: () => art(svg("circle", { cx: 92, cy: 80, r: 62, class: "a-you" }), svg("circle", { cx: 148, cy: 80, r: 62, class: "a-ai" }), svg("path", { d: "M120 24.700A62 62 0 0 1 120 135.300A62 62 0 0 1 120 24.700Z", class: "a-both" }),
    put("interface", 44, 64, 32), put("agents", 164, 64, 32), put("judgment", 102, 62, 36, "on-both")),
  promethean: () => art(svg("g", { transform: "translate(-34 -70) scale(.3075)" }, svg("path", { d: BOWL, class: "a-bowl" }), svg("path", { d: FIRE, class: "a-fire" }))),
  workbench: () => art(svg("rect", { x: 22, y: 104, width: 196, height: 12, rx: 4, class: "a-bench" }), svg("path", { d: "M46 116V148M194 116V148", class: "a-legs" }),
    svg("rect", { x: 38, y: 58, width: 46, height: 46, rx: 8, class: "a-block-1" }), svg("rect", { x: 97, y: 58, width: 46, height: 46, rx: 8, class: "a-block-2" }), svg("rect", { x: 156, y: 58, width: 46, height: 46, rx: 8, class: "a-gap" }),
    put("fire", 48, 68, 26, "on-block"), put("training", 107, 68, 26, "on-block"), put("judgment", 166, 68, 26, "in-gap"), svg("path", { d: "M179 18V46M171 38L179 47L187 38", class: "a-drop" }))
};
const NAME = [
  ["augmented", "Augmented Intelligence", "AI that sharpens human thinking instead of replacing it.", "It brings speed, reach and patience. You bring purpose, taste and judgment. It should show its sources and leave the conclusion to the person who has to live with it."],
  ["promethean", "Promethean", "Prometheus gave people fire. Fire was not enough.", "In Plato's telling, people had fire and the skill to use it, but could not live together until they were also given justice and respect. AI is a fire like that. It needs craft, and it needs judgment that belongs to everyone."],
  ["workbench", "Workbench", "A place to make something, not only to read about it.", "Bring a goal and your own rules. Choose the pieces, see what is missing, and leave with a plan your AI developer can build from."]];
const nameSpread = h => el("div", { class: "name-spread" }, el(h, { text: "Why it is called that" }),
  el("ul", null, NAME.map(([id, word, line, text]) => el("li", { class: "n-" + id }, NAME_ART[id](), el(h === "h2" ? "h3" : "h4", { text: word }), el("p", { class: "name-line", text: line }), el("p", { text })))));

/* ---------- pieces shared with Start ---------- */
const giftKey = () => el("ul", { class: "story-key" }, GIFTS.map(g => el("li", null, el("span", { class: "swatch b-" + g }), giftName(g))));
function cover(tag, more) {
  return el("div", { class: "cover" },
    el("div", { class: "cover-text" },
      el("p", { class: "kicker", text: "What this is, and why it has this name" }),
      el(tag, { tabindex: tag === "h1" ? -1 : null }, el("span", null, "AI is a new ", el("b", { class: "t-fire", text: "fire" }), "."), " ", el("span", null, "Learn to ", el("b", { class: "t-training", text: "work" }), " with it.")),
      el("p", { class: "dek", text: tag === "h1" ? `This is a library of ${D.items.length} AI tools, models, papers and guides, and a workbench for turning them into something real. One idea runs through all of it: AI should make people more capable, and leave people in charge.` : "One idea runs through everything here: AI should make people more capable, and leave people in charge. The name makes the same case in three parts." }),
      more),
    el("figure", null, flameArt(), el("figcaption", null, el("span", { text: "Each dot is one item in the library, coloured by what it mainly gives people." }), giftKey())));
}
// The lead package on Start.
export const storyLead = () => el("section", { class: "story lead-story" }, cover("h2", btn("paper", "Read the full story", null, { href: "#story", after: "next" })), nameSpread("h3"));

// The first sentence of a passage, and the rest. Used to keep the overview short and put the "why" one tap away.
export function firstSentence(text) {
  const m = /^(.+?[.!?])\s+(\S[\s\S]*)$/.exec(text || "");
  return m ? [m[1], m[2]] : [text, ""];
}

// compact: the overview on Start, with the second half of each description behind "Why it matters". The story shows all of it.
export function giftSpread(h = "h3", compact = false) {
  const f = figures();
  return el("ul", { class: "gift-spread story" + (compact ? " compact" : "") }, GIFTS.map(g => {
    const t = D.meta.giftText[g], [lead, rest] = compact ? firstSentence(t.text) : [t.text, ""];
    const question = el("p", { class: "question", text: t.ask });
    return el("li", { class: "g-" + g },
      el("p", { class: "numeral", "aria-hidden": "true", text: f.gift[g] }),
      el(h, null, icon(g), label("gift", g)),
      compact ? question : null,
      el("p", { class: "gift-text", text: lead }),
      rest ? el("details", { class: "why" }, el("summary", null, el("span", { text: "Why it matters" }), icon("down", "chev")), el("p", { text: rest })) : null,
      compact ? null : question,
      el("a", { class: "more", href: "#explore?gift=" + g }, `${f.gift[g]} mainly do this, ${f.anyGift[g]} do it at all`, icon("next")));
  }));
}

// One item seen two ways: which layer it sits in, and which gift it carries.
function lensArt() {
  const lens = (cx, title, sub, kids) => svg("g", null, svg("path", { d: `M${cx + 59} 159L${cx + 84} 184`, class: "a-handle" }), svg("circle", { cx, cy: 100, r: 82, class: "a-glass" }), kids, svg("text", { x: cx, y: 222, class: "a-title", text: title }), svg("text", { x: cx, y: 244, text: sub }));
  return svg("svg", { viewBox: "0 0 420 256", class: "lens-art", role: "img", "aria-label": "Two magnifying lenses over the same item. One shows its layer, meaning where it sits in a system. The other shows its gift, meaning what it gives people." },
    lens(104, "Layer", "where it sits", Array.from({ length: 11 }, (_, i) => { const y = 45 + i * 11, w = Math.sqrt(68 * 68 - (y - 100) ** 2); return svg("path", { d: `M${(104 - w).toFixed(1)} ${y}H${(104 + w).toFixed(1)}`, class: i === 4 ? "a-line on" : "a-line" }); })),
    lens(312, "Gift", "what it gives people", [put("fire", 288, 34, 48, "i-fire"), put("training", 254, 98, 48, "i-training"), put("judgment", 322, 98, 48, "i-judgment")]));
}
export function howRead(h) {
  const [lead, rest] = firstSentence(D.meta.about[1]);
  return el("div", { class: "how-read story" }, el("figure", null, lensArt()), el("div", null, el(h, { text: "How it is read" }), el("p", { class: "lead-line", text: lead }), rest ? el("p", { text: rest }) : null));
}

function strata() {
  const n = figures().layer, rows = [...D.meta.layers].reverse();
  return el("ol", { class: "strata" }, rows.map((l, i) => {
    const c = n[l.id] || 0, cols = 23;
    return el("li", { style: `--depth:${Math.round(i / (rows.length - 1) * 100)}%` }, el("a", { href: "#explore?layer=" + l.id },
      icon(l.id), el("span", { class: "what" }, el("strong", { text: l.name }), el("span", { text: l.q })),
      el("span", { class: "core" }, el("span", { class: "n", text: c }), el("span", { class: "sr", text: c === 1 ? " item" : " items" }),
        svg("svg", { viewBox: `0 0 ${cols * 10} ${Math.ceil(c / cols) * 10}`, "aria-hidden": "true", style: `aspect-ratio:${cols * 10}/${Math.max(1, Math.ceil(c / cols)) * 10}` }, Array.from({ length: c }, (_, j) => svg("circle", { cx: j % cols * 10 + 5, cy: Math.floor(j / cols) * 10 + 5, r: 3.6 }))))));
  }));
}
// What happened to every saved post, as four large counts.
function trail() {
  const f = figures();
  return el("ol", { class: "trail" }, [["note", f.total, "items saved", "Each one began as a saved LinkedIn post, a GitHub star or repository, the recent work of a person or organisation the curator follows, or a resource page he named."], ["check", f.found, "found at their source", "The paper, repository or product page was read."], ["swap", f.moved, "had moved", "A new address, a new name or a replacement."], ["alert", f.unsure, "not confirmed", "Kept, and labelled so you know."]]
    .map(([ic, n, what, why]) => el("li", null, icon(ic), el("strong", { class: "numeral", text: n }), el("span", { class: "trail-what", text: what }), el("span", { text: why }))));
}
// A real item, with each label explained beside it.
function anatomy() {
  const it = D.byId["qwen3-6-27b"] || D.items[0], row = (ic, name, value, means) => el("div", null, el("dt", null, icon(ic), name), el("dd", null, el("strong", { text: value }), el("span", { text: means })));
  return el("figure", { class: "anatomy" },
    el("div", { class: "specimen" }, el("p", { class: "kicker", text: "A real item, labelled" }), el("h3", { text: it.title }), el("p", { text: it.summary }), btn("paper", "Open this item", () => openItem(it.id), { after: "next" })),
    el("dl", null,
      row("learn", "Layer", layerName(it.layer), "Where it mainly sits in an AI system."),
      row(it.gift, "Gift", giftName(it.gift), "What it mainly gives people."),
      row("open", "Openness", label("openness", it.openness), "Whether you can inspect, keep and change it."),
      row("cost", "Cost", label("cost", it.cost), "What it costs to use."),
      row("stage", "Maturity", label("maturity", it.maturity), "How finished it is."),
      row("laptop", "Your own machine", label("runsLocally", it.runsLocally), "Whether it can run without someone else's computer."),
      row("check", "Checked", longDate(it.check.date), "When its source was last read.")));
}

/* ---------- the story ---------- */
export function renderStory(root, extras) {
  const f = figures(), m = D.meta, { root: chart, show } = dotField();
  const step = (view, title, ...ps) => el("div", { class: "beat", "data-view": view }, el("h2", { text: title }), ps.map(text => el("p", { text })));
  const beats = [
    step("flame", "Now look at all of it at once", `Every dot is something somebody made: a paper, a model, a tool, a dataset, a guide. There are ${f.total}.`, "One person's saves are not a census of AI. They show what reached one reader who was paying attention."),
    step("count", "There is far more fire than training", `Of the ${f.total}, ${f.gift.fire} mainly hand people a new capability. Another ${f.gift.judgment} mainly help people judge what that capability does. Only ${f.gift.training} mainly teach anyone to use it.`, `That is about ${Math.round(f.gift.fire / f.gift.training)} items of power for each one of instruction. It is the reason this site is a workbench and not only a list.`),
    step("hold", "Some of it can be truly yours", "A capability you rent can be repriced or withdrawn. So ask three things: is it free, is it open, and can it run on a machine you own?", `${f.hold} of the ${f.total} pass all three. The others cost money, stay closed, depend on someone else's computers or do not say. Some are papers and guides, which you read and do not run.`)];
  const unsure = D.items.filter(it => it.check.status !== "ok" && it.check.status !== "moved"), moved = D.items.filter(it => it.check.status === "moved");
  const receipts = list => el("ul", { class: "receipts" }, list.map(it => el("li", null, el("button", { type: "button", onclick: () => openItem(it.id) }, el("span", { text: it.title }), icon("next")))));
  const column = (title, ...ps) => el("div", { class: "column" }, el("h2", { text: title }), ps.map(text => el("p", { text })));

  root.append(el("article", { class: "story" },
    cover("h1", el("p", { class: "record", text: `Sources last checked on ${longDate(m.checkedOn)}` })),
    nameSpread("h2"),
    el("section", { class: "chapter" }, column("Where it came from", m.about[0], m.sourceNote), trail()),
    howRead("h2"),
    el("section", { class: "chapter" }, column("Two lenses", m.giftIntro), giftSpread()),
    el("section", { class: "chapter" },
      column("The other lens: eleven layers", "What most people meet is the surface: the app, the chat window, the map. Ten more layers sit below it. Each one has a question that is fair to ask, whether or not you can read code."),
      strata(), el("p", { class: "credit", text: "One dot for each item, placed in its main layer. Many items touch others too." })),
    el("section", { class: "chapter" },
      column("How items are described", "Each item has one main layer and may list others it touches. Openness, cost, maturity and whether it runs on your own machine come from the item's own source; where the source does not say, the item reads \"Not stated\"."),
      anatomy(), el("p", { class: "promise" }, icon("judgment"), el("span", { text: m.about[2] }))),
    el("section", { class: "scrolly" }, el("figure", { class: "stage" }, chart), el("div", { class: "beats" }, beats)),
    el("section", { class: "chapter column" }, el("h2", { text: "The part that is yours" }),
      el("p", { text: "AI can write the code now. It cannot tell you what deserves to exist, who it should serve or when to stop. Those answers still have to come from a person, and no collection of tools will supply them." }),
      el("p", { text: "So start with something you want to exist. Build it, check that it works, and show the next person how." }),
      el("div", { class: "row" }, btn("filled", "Start building", null, { href: "#build/goal", after: "next" }), btn("text", "Explore the library", null, { href: "#explore" })))));

  root.append(el("section", { class: "about-record" }, el("h2", { text: "The record" }),
    el("p", { class: "hint", text: "This story, the starting points in Build and the explanations in Learn are an editorial guide, drafted with AI from the library's records. The numbers in the story are counted from the data each time the page opens." }),
    el("div", { class: "narrow" },
      disclose("The " + say(unsure.length) + " that could not be confirmed", receipts(unsure), { icon: "alert" }),
      disclose("The " + say(moved.length) + " that had moved", receipts(moved), { icon: "swap" }), extras)));

  const watch = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) show(e.target.dataset.view); }), { rootMargin: "-62% 0px -37% 0px" });
  beats.forEach(b => watch.observe(b));
}

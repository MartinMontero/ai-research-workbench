// Learn: the system map, the insights, practice, and the numbers.
import { D, GIFTS, $, el, icon, btn, disclose, label, layerName, layerShort, giftName, values, tally, thinLayers, progress, editProgress, wb, saveWb, newBoard, snack, plural, copyText } from "./core.js";
import { systemMap, isCompact, giftSplit, loopArt, bars } from "./art.js";
import { openItem, giftTag } from "./item.js";
import { renderChoices } from "./choices.js";

const TABS = [["", "System", "learn"], ["choices", "Choices", "open"], ["insights", "Insights", "eye"], ["practice", "Practice", "target"], ["numbers", "Numbers", "dataset"]];
const tabs = on => el("nav", { class: "subnav", "aria-label": "Learn sections" }, TABS.map(([k, t, i]) => el("a", { href: "#learn" + (k ? "/" + k : ""), "aria-current": k === on ? "page" : null }, icon(i), t)));
const explore = (k, v) => { location.hash = "explore?" + k + "=" + encodeURIComponent(v); };

export function renderLearn(root, parts) {
  const p = parts[0] || "";
  if (p === "insights" && parts[1]) return insight(root, +parts[1] - 1);
  root.append(tabs(p));
  ({ "": system, choices: r => renderChoices(r, parts[1]), insights, practice, numbers }[p] || system)(root);
}

/* ---------- system ---------- */
let sel = null, at = -1; // kept while the page is open, so people return to where they were
function system(root) {
  const counts = tally("layer"), thin = thinLayers(), steps = D.guide.walk.flatMap(c => c.steps.map(s => ({ s, c: c.chapter })));
  const map = el("div", { class: "map" }), side = el("div", { class: "panel map-side", "aria-live": "polite" }), deep = el("section", { class: "deep", id: "deep" });
  root.append(el("h1", { tabindex: -1, text: "How an AI system fits together" }),
    el("p", { class: "prose", text: "Each circle is one part of an AI system. Arrows show what each part depends on or feeds. You do not need to build these by hand, but you do need to know what each one does, what can go wrong there, and what is yours to decide." }),
    el("div", { class: "map-view" }, map, side), deep);
  function draw(focus) {
    map.replaceChildren(systemMap({ counts, thin, sel, edge: at >= 0 ? steps[at].s : null, pick: l => { at = -1; sel = sel === l ? null : l; draw(l); } }));
    side.replaceChildren(...(at >= 0 ? walk() : sel ? part() : intro()).filter(Boolean));
    deep.replaceChildren(...(sel ? depth(sel) : []));
    deep.hidden = !sel;
    if (focus) { const n = map.querySelector(`[data-layer="${focus}"]`); if (n) n.focus({ preventScroll: true }); }
    if (isCompact() && (sel || at >= 0)) {
      // On a phone the panel covers the lower part of the screen, so bring the active part above it.
      const n = map.querySelector(`[data-layer="${sel || steps[at].s[1]}"]`).getBoundingClientRect();
      scrollBy({ top: n.top - innerHeight * 0.2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }
  function intro() {
    return [el("h2", { text: "Eleven parts, one loop" }), el("p", { text: "Choose any part to see how it works, what you decide there and what to ask your AI. Or take the tour: sixteen links, one at a time. The numbers show how many items the library has for each part." }),
      btn("filled", progress().walked ? "Take the tour again" : "Take the tour", () => { sel = null; at = 0; draw(); $(".tour-next", side).focus({ preventScroll: true }); }, { after: "next" }),
      el("p", { class: "hint key" }, el("span", { class: "dash" }), "Dashed parts are thin: the library has little there, and builds often get stuck there.")];
  }
  function walk() {
    const { s: [a, b], c } = steps[at], why = D.meta.flows.find(f => f[0] === a && f[1] === b)[2], last = at === steps.length - 1;
    const step = n => { at = n; draw(); const x = $(".tour-next", side); if (x) x.focus({ preventScroll: true }); };
    return [el("p", { class: "eyebrow", text: c }),
      el("p", { class: "pair" }, icon(a), layerShort(a), icon("next"), icon(b), layerShort(b)),
      el("h2", { text: why }), el("p", { text: D.depth.flows[a + ">" + b] }),
      el("div", { class: "meter", role: "img", "aria-label": `Step ${at + 1} of ${steps.length}` }, el("span", { style: `width:${(at + 1) / steps.length * 100}%` })),
      el("div", { class: "row" },
        at > 0 ? btn("text", "Back", () => step(at - 1)) : btn("text", "Stop", () => { at = -1; draw(); }),
        last ? btn("filled", "Try some practice", () => { editProgress(p => { p.walked = true; }); location.hash = "learn/practice"; }, { after: "next", class: "tour-next" }) : btn("filled", "Next", () => step(at + 1), { after: "next", class: "tour-next" }))];
  }
  function part() {
    const l = D.layer[sel], list = D.items.filter(it => values(it, "layer").includes(sel));
    return [el("p", { class: "eyebrow", text: l.name }), el("h2", { text: l.q }), el("p", { text: l.like }),
      giftSplit(list), thin.includes(sel) ? el("p", { class: "note" }, icon("alert"), "Thin: few items here, so plan this part early.") : null,
      el("div", { class: "row" }, btn("filled", "How it works", () => { const h = $("h2", deep); h.scrollIntoView({ block: "start" }); h.focus({ preventScroll: true }); }, { after: "down" }), btn("text", "See " + plural(list.length, "item"), () => explore("layer", sel)))];
  }
  // The technical reading of one part, and what it asks of the person directing the work.
  function depth(id) {
    const d = D.depth.layers[id], ins = D.meta.flows.filter(f => f[1] === id), outs = D.meta.flows.filter(f => f[0] === id);
    const links = (f, i) => el("ul", { role: "list", class: "flowlist" }, f.map(x => el("li", null, icon(x[i]), el("span", null, el("strong", { text: layerShort(x[i]) + ". " + x[2] + "." }), " " + D.depth.flows[x[0] + ">" + x[1]]))));
    return [el("h2", { tabindex: -1, text: "How it works: " + layerName(id) }), el("p", { class: "prose", text: d.how }),
      el("div", { class: "two" },
        el("div", { class: "panel" }, el("h3", null, icon("interface"), "You decide"), el("p", { text: d.decide })),
        el("div", { class: "panel" }, el("h3", null, icon("agents"), "Ask your AI"), el("p", { text: d.ask }), btn("tonal", "Copy this request", () => copyText(d.ask, "Copied. Paste it into your AI assistant."), { icon: "copy" })),
        ins.length ? el("div", { class: "panel" }, el("h3", { text: "Depends on" }), links(ins, 0)) : null, outs.length ? el("div", { class: "panel" }, el("h3", { text: "Feeds" }), links(outs, 1)) : null),
      el("div", { class: "panel" }, el("h3", { text: "Words you will meet" }), el("dl", { class: "words" }, d.words.map(([w, t]) => el("div", null, el("dt", { text: w }), el("dd", { text: t })))))];
  }
  draw();
}

/* ---------- insights ---------- */
function insights(root) {
  const done = progress().insights, list = D.meta.patterns;
  root.append(el("h1", { tabindex: -1, text: ["Zero","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen","Twenty"][list.length] + " insights" }),
    el("p", { class: "prose", text: D.meta.patternsIntro }),
    el("ul", { role: "list", class: "insights" }, list.map((p, i) => el("li", null, el("a", { class: "insight", href: "#learn/insights/" + (i + 1) },
      giftTag(p.gift), el("strong", { text: D.guide.insights[p.title].hook }), el("span", { class: "hint", text: p.title }), done[p.title] ? el("span", { class: "done" }, icon("check"), "Practised") : null)))));
}
function insight(root, i) {
  const all = D.meta.patterns, p = all[i];
  if (!p) { location.replace("#learn/insights"); return; }
  const g = D.guide.insights[p.title], ids = p.items.filter(id => D.byId[id]);
  const read = (ic, title, text) => el("div", { class: "read" }, el("h2", null, icon(ic), title), el("p", { text }));
  const apply = () => {
    const w = wb(), b = newBoard(p.title);
    b.items = ids.slice(); b.goal = p.questions[0]; b.step = "check";
    w.boards.push(b); w.current = w.boards.length - 1; saveWb(w);
    location.hash = "build/check"; snack("Opened as a new build. Your other builds are kept.");
  };
  root.append(el("a", { class: "back", href: "#learn/insights" }, icon("back"), "All insights"),
    el("div", { class: "insight-head" }, giftTag(p.gift), el("span", { class: "hint", text: p.title })),
    el("h1", { tabindex: -1, text: g.hook }),
    el("div", { class: "insight-view" },
      el("figure", { class: "panel" }, loopArt(g.loop, p.loop, p.gift), el("figcaption", { class: "hint", text: label("loops", p.loop) })),
      el("div", { class: "panel" }, read("eye", "What keeps happening", p.what), read("why", "Why it happens", p.why))),
    el("div", { class: "two" }, el("div", { class: "panel" }, read("push", "Where a small push helps", p.leverage)), el("div", { class: "panel" }, read("alert", "What could go wrong", p.risk))),
    el("section", { class: "panel apply" }, el("h2", null, icon("note"), "Use it"),
      p.questions.map((q, k) => {
        const key = p.title + "|" + k;
        return el("label", { class: "field" }, el("span", { text: q }), el("textarea", { rows: 2, value: progress().answers[key] || "", placeholder: "One sentence is enough", oninput: e => editProgress(s => { const v = e.target.value; if (v.trim()) s.answers[key] = v; else delete s.answers[key]; s.insights[p.title] = p.questions.some((_, n) => s.answers[p.title + "|" + n]); if (!s.insights[p.title]) delete s.insights[p.title]; }) }));
      }),
      el("p", { class: "hint", text: "Saved in this browser. Your answers come with you when you export a build." }),
      el("div", { class: "row" }, btn("filled", "Next insight", null, { href: "#learn/insights/" + (i + 1 < all.length ? i + 2 : 1), after: "next" }), btn("text", "Open these items as a build", apply))),
    disclose("The evidence", el("ul", { role: "list", class: "linklist" }, ids.map(id => { const it = D.byId[id]; return el("li", null, el("button", { type: "button", onclick: () => openItem(id) }, icon(it.kind), el("span", { class: "grow", text: it.title }), el("span", { class: "hint", text: layerShort(it.layer) }))); })), { icon: "docs", count: ids.length }));
}

/* ---------- practice ---------- */
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
function makeRound() {
  const used = new Set();
  return [0, 1, 2, 3, 4].map(n => {
    const want = n < 3 ? shuffle(GIFTS)[0] : null;
    const pool = D.items.filter(it => !used.has(it.id) && (!want || it.gift === want)), it = pick(pool);
    used.add(it.id);
    if (want) return { it, q: "What does this mostly give people?", options: GIFTS, right: values(it, "gift"), name: giftName, icon: g => g, why: () => [giftTag(it.gift), el("p", { text: it.giftWhy })] };
    const others = shuffle(D.meta.layers.map(l => l.id).filter(l => !values(it, "layer").includes(l))).slice(0, 2);
    return { it, q: "Where does this mainly sit?", options: shuffle([it.layer, ...others]), right: [it.layer], name: layerShort, icon: l => l, why: () => [el("p", null, el("strong", { text: layerName(it.layer) + ". " }), D.layer[it.layer].q)] };
  });
}
function practice(root) {
  let round = makeRound(), at = 0, score = 0;
  const box = el("div", { class: "panel quiz" });
  root.append(el("h1", { tabindex: -1, text: "Train your eye" }), el("p", { class: "lead", text: "Five real examples. Read, decide, then compare with the library's reading." }), box);
  question();
  function question(focus) {
    const r = round[at], out = el("div", { class: "answer", "aria-live": "polite" });
    const opts = r.options.map(o => el("button", { type: "button", class: "option", onclick: () => reveal(o) }, icon(r.icon(o)), r.name(o)));
    const head = el("h2", { tabindex: -1, text: r.it.title });
    box.replaceChildren(el("div", { class: "meter", role: "img", "aria-label": `Example ${at + 1} of 5` }, el("span", { style: `width:${(at + 1) * 20}%` })), head, el("p", { text: r.it.summary }), el("p", { class: "ask", text: r.q }), el("div", { class: "options" }, opts), out);
    if (focus) head.focus();
    function reveal(o) {
      const ok = r.right.includes(o);
      if (ok) score++;
      opts.forEach((b, k) => { const v = r.options[k]; b.disabled = true; if (r.right.includes(v)) b.classList.add("right"); else if (v === o) b.classList.add("chosen"); });
      const next = btn("filled", at < 4 ? "Next example" : "Finish", () => { at++; if (at < 5) question(true); else finish(); }, { after: "next" });
      out.replaceChildren(el("p", { class: "verdict" }, icon(ok ? "check" : "eye"), ok ? "That matches the library." : "The library reads it as " + r.name(r.right[0]) + "."), ...r.why(), el("div", { class: "row" }, next, btn("text", "Look closer", () => openItem(r.it.id))));
      next.focus();
    }
  }
  function finish() {
    editProgress(p => { p.rounds++; });
    const i = Math.floor(Math.random() * D.meta.patterns.length), p = D.meta.patterns[i], head = el("h2", { tabindex: -1, text: score + " of 5 matched" });
    box.replaceChildren(head, el("p", { text: "Where you differed is worth a second look. The library's reading is a judgment too." }),
      el("p", { class: "ask", text: "One to think about: " + p.questions[0] }),
      el("div", { class: "row" }, btn("filled", "Work on this question", null, { href: "#learn/insights/" + (i + 1), after: "next" }), btn("text", "Another five", () => { round = makeRound(); at = 0; score = 0; question(true); }, { icon: "retry" })));
    head.focus();
  }
}

/* ---------- numbers ---------- */
function numbers(root) {
  const top = (c, n, min) => Object.keys(c).filter(k => c[k] >= (min || 1)).sort((a, b) => c[b] - c[a] || a.localeCompare(b)).slice(0, n);
  const gift = tally("gift"), layer = tally("layer"), thin = thinLayers(), tags = tally("tags"), orgs = tally(it => it.org), years = tally(it => it.year && String(it.year));
  const pairs = tally(it => { const t = (it.tags || []).slice().sort(), o = []; t.forEach((a, i) => t.slice(i + 1).forEach(b => o.push(a + " + " + b))); return o; });
  const bridges = D.items.filter(it => (it.layers || []).length).sort((a, b) => b.layers.length - a.layers.length).slice(0, 12);
  const low = GIFTS.slice().sort((a, b) => gift[a] - gift[b])[0];
  const simple = (title, f, group, ic) => { const c = tally(f); return disclose(title, bars(c, top(c, 99), k => label(group || f, k), k => explore(f, k)), { icon: ic }); };
  root.append(el("h1", { tabindex: -1, text: "The collection in numbers" }),
    el("div", { class: "two" },
      el("section", { class: "panel" }, el("h2", { text: "By gift" }), bars(gift, GIFTS, giftName, k => explore("gift", k)), gift[low] * 4 < D.items.length ? el("p", { class: "note" }, icon("alert"), D.meta.giftImbalance[low].replace("{n}", gift[low])) : null),
      el("section", { class: "panel" }, el("h2", { text: "By part of the system" }), bars(layer, D.meta.layers.map(l => l.id), layerShort, k => explore("layer", k), thin))),
    el("h2", { text: "Look closer" }),
    el("div", { class: "narrow" },
      simple("By kind", "kind", "kinds", "tool"), simple("How open", "openness", null, "open"), simple("Runs on your own machine", "runsLocally", null, "laptop"), simple("Cost", "cost", null, "cost"), simple("Stage", "maturity", null, "stage"),
      disclose("Most common topics", bars(tags, top(tags, 15), k => k, k => explore("tags", k)), { icon: "docs" }),
      disclose("Topics that appear together", bars(pairs, top(pairs, 12, 2), k => k), { icon: "link" }),
      disclose("Bridges: items that span parts", [el("p", { text: "These connect parts of the system, so they are often the best place to start learning or building." }), el("ul", { role: "list", class: "linklist" }, bridges.map(it => el("li", null, el("button", { type: "button", onclick: () => openItem(it.id) }, icon(it.kind), el("span", { class: "grow", text: it.title }), el("span", { class: "hint", text: [it.layer, ...it.layers].map(layerShort).join(" → ") })))))], { icon: "learn" }),
      disclose("Makers who appear more than once", bars(orgs, top(orgs, 12, 2), k => k, k => explore("q", k)), { icon: "interface" }),
      disclose("By year", bars(years, Object.keys(years).sort(), k => k), { icon: "stage" })));
}

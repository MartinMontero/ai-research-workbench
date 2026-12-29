// Build: five short steps from a goal to a plan someone can act on.
import { D, GIFTS, $, el, icon, btn, iconBtn, disclose, label, layerName, giftName, values, wb, saveWb, board, editBoard, newBoard, pieces, gaps, ruleBreaks, toggleItem, progress, snack, ask, sheet, copyText, download, safeUrl, plural, handoffDraft, saveHandoffDraft, deleteHandoffDraft } from "./core.js";
import { toHandoff, validateHandoff, handoffFilename, PROMPTS, ROLES, roleFor } from "./handoff.js";
import { planLink, WECAN_BUILD } from "./handoff-link.js";
import { systemMap, giftSplit } from "./art.js";
import { card, openItem, addBtn, factRow } from "./item.js";
import { STEPS, recipeTiles } from "./start.js";

const RULES = [["local", "laptop", "Keep it on my own computer", "Flags anything that is cloud only. Your data stays with you, and your hardware sets the limit."], ["open", "open", "Only open tools", "Flags anything closed. Open tools can be inspected, changed and kept if the maker goes away."], ["free", "cost", "Nothing paid", "Flags anything without a free option. Ask about usage charges too: a free tool can call a paid model."]];
const recipeOf = b => D.guide.recipes.find(r => r.id === b.recipe);
const set = fn => editBoard(fn);

export function renderBuild(root, parts) {
  const step = STEPS.some(s => s[0] === parts[0]) ? parts[0] : board().step || "goal", i = STEPS.findIndex(s => s[0] === step), b = board();
  if (b.step !== step && (b.goal || b.items.length)) set(x => { x.step = step; });
  const ready = { goal: !!b.goal, rules: i > 1 && !!b.goal, pieces: pieces(b).length > 0, check: !!b.decision, take: false };
  root.append(path(),
    el("div", { class: "row between" }, el("p", { class: "board-name" }, icon("build"), el("span", { text: b.name })), el("button", { type: "button", class: "btn btn-text", onclick: boards }, icon("more"), el("span", { text: "My builds" }))),
    el("nav", { class: "steps", "aria-label": "Build steps" }, el("ol", { role: "list" }, STEPS.map(([k, t], n) => el("li", null, el("a", { href: "#build/" + k, "aria-current": k === step ? "step" : null, class: ready[k] && k !== step ? "done" : null }, el("span", { class: "dot" }, ready[k] && k !== step ? icon("check") : String(n + 1)), t))))));
  ({ goal, rules, pieces: choose, check, take }[step])(root, b);
}
// The whole trip, in the same words WeCan uses. The builder is on the first step for as long as they are here.
function path() {
  const steps = ["Learn and plan at the Workbench", el("a", { href: WECAN_BUILD, text: "Check and blueprint at WeCan" }), "Build with your agent"];
  return el("ol", { class: "path", role: "list", "aria-label": "From plan to build" }, steps.map((s, n) => el("li", { "aria-current": n ? null : "step" }, el("span", null, s), n < 2 ? icon("next") : null)));
}
function nextBar(root, text, to, back) {
  root.append(el("div", { class: "nextbar" }, back ? btn("text", "Back", null, { href: "#build/" + back, icon: "back" }) : el("span"), btn("filled", text, null, { href: "#build/" + to, after: "next" })));
}

/* 1 */
function goal(root, b) {
  const own = el("label", { class: "field" }, el("span", { text: b.goal ? "Your goal" : "Or say it in your own words" }),
    el("textarea", { rows: 2, value: b.goal || "", placeholder: "I want to help my neighbours…", oninput: e => set(x => { x.goal = e.target.value; x.step = "goal"; }) }));
  const tiles = el("section", null, el("h2", { text: b.goal ? "Start a different build" : "Pick a starting point" }), recipeTiles());
  root.append(el("h1", { tabindex: -1, text: "What do you want to build, and why?" }), el("p", { class: "prose", text: "Say what should be different for someone once it works. This is the part no AI can supply. A clear purpose is the most useful thing you can give a developer, human or not." }));
  root.append(...(b.goal ? [own] : [tiles, own]));
  nextBar(root, "Next: set rules", "rules");
  if (b.goal) root.append(tiles);
}
/* 2 */
function rules(root, b) {
  root.append(el("h1", { tabindex: -1, text: "Set your rules and your standard" }), el("p", { class: "prose", text: "Rules are limits the plan must respect. Pieces that break one get flagged, and you can still keep them. Turn on only what matters, because each rule also removes options." }),
    el("div", { class: "switches" }, RULES.map(([k, i, t, s]) => el("label", { class: "switch" }, icon(i), el("span", { class: "grow" }, el("strong", { text: t }), el("span", { class: "hint", text: s })),
      el("input", { type: "checkbox", role: "switch", checked: !!b.rules[k], onchange: e => set(x => { x.rules[k] = e.target.checked; }) }), el("span", { class: "track", "aria-hidden": "true" })))));
  root.append(el("section", { class: "panel apply" }, el("h2", null, icon("judgment"), "What does good look like?"),
    el("label", { class: "field" }, el("span", { class: "hint", text: "Your taste, written down. How will you know it works? Who has to be happy with it? What would make you send it back? Your AI will use this as its test." }),
      el("textarea", { rows: 3, value: b.good || "", placeholder: "My neighbour can use it without help. Every answer shows its source. It feels calm, not clever.", oninput: e => set(x => { x.good = e.target.value; }) }))));
  nextBar(root, "Next: choose pieces", "pieces", "goal");
}
/* 3 */
function slotsFor(b) {
  const r = recipeOf(b), got = pieces(b), seen = new Set();
  const slots = r ? r.slots.map(s => ({ ...s, got: [] })) : [];
  slots.forEach(s => { s.got = got.filter(it => s.items.includes(it.id) && !seen.has(it.id)); s.got.forEach(it => seen.add(it.id)); });
  got.filter(it => !seen.has(it.id)).forEach(it => { const s = slots.find(x => (x.layer ? it.layer === x.layer : values(it, "gift").includes(x.gift))); if (s) { s.got.push(it); seen.add(it.id); } });
  return { slots, rest: got.filter(it => !seen.has(it.id)) };
}
const browse = s => "#explore?" + (s.layer ? "layer=" + s.layer : "gift=" + s.gift);
const total = s => D.items.filter(it => values(it, s.layer ? "layer" : "gift").includes(s.layer || s.gift)).length;

function choose(root, b) {
  const r = recipeOf(b), { slots, rest } = slotsFor(b), box = el("div", { class: "slots" });
  const again = () => dispatchEvent(new Event("refresh"));
  const firstOpen = slots.findIndex(s => !s.got.length);
  root.append(el("h1", { tabindex: -1, text: "Choose your pieces" }), el("p", { class: "lead", text: slots.length ? "Start with one piece for each question. A small build you understand is easier to direct and to check than a large one you do not." : "Add pieces from the library, or from any part below." }), r ? el("div", { class: "two" }, el("div", { class: "panel" }, el("h2", { text: "How this kind of build works" }), el("p", { text: D.depth.recipes[r.id].how })), el("div", { class: "panel" }, el("h2", null, icon("alert"), "What to watch"), el("p", { text: D.depth.recipes[r.id].watch }))) : "", el("h2", { class: r ? null : "sr", text: "Choose for each question" }), box);
  slots.forEach((s, n) => {
    const opts = s.items.map(id => D.byId[id]).filter(it => it && !s.got.includes(it));
    box.append(el("details", { class: "slot" + (s.got.length ? " filled" : ""), open: n === firstOpen, "data-slot": n },
      el("summary", null, el("span", { class: "slot-icon" }, icon(s.got.length ? "check" : s.layer || s.gift)), el("span", { class: "grow" }, el("strong", { text: s.ask }), el("span", { class: "hint", text: s.got.length ? s.got.map(i => i.title).join(", ") : s.why })), icon("down", "chev")),
      el("div", { class: "slot-body" },
        s.got.map(it => piece(it, b, again)),
        opts.length ? [s.got.length ? el("h3", { class: "eyebrow", text: "Other starting points" }) : null, opts.map(it => card(it, { compact: true, rules: b.rules, after: again }))] : null,
        btn("text", "Browse all " + total(s), null, { href: browse(s), after: "next" }))));
  });
  if (rest.length) box.append(el("section", { class: "panel" }, el("h2", { text: slots.length ? "Also in this build" : "In this build" }), rest.map(it => piece(it, b, again))));
  const have = new Set(pieces(b).flatMap(it => values(it, "layer")));
  root.append(disclose("Every part of the system", el("ul", { role: "list", class: "parts" }, D.meta.layers.map(l => { const n = total({ layer: l.id }); return el("li", null, el("a", { href: "#explore?layer=" + l.id }, icon(l.id), el("span", { class: "grow" }, el("strong", { text: l.name }), el("span", { class: "hint", text: l.q })), el("span", { class: "hint", text: have.has(l.id) ? "In build" : String(n) }))); })), { icon: "learn", open: !slots.length }));
  nextBar(root, "Next: check the plan", "check", "rules");
}
function piece(it, b, after) {
  const br = ruleBreaks(it, b.rules);
  return el("div", { class: "piece" },
    el("div", { class: "row between" }, el("button", { type: "button", class: "open", onclick: () => openItem(it.id), text: it.title }), addBtn(it, after)),
    br.length ? el("p", { class: "breaks" }, icon("alert"), "Breaks your rules: " + br.join(", ")) : factRow(it),
    el("label", { class: "field" }, el("span", { class: "sr", text: "Your note on " + it.title }), el("textarea", { rows: 1, value: b.notes[it.id] || "", placeholder: "Note: what will you use it for, and what will you test?", oninput: e => set(x => { if (e.target.value) x.notes[it.id] = e.target.value; else delete x.notes[it.id]; }) })));
}
/* 4 */
function check(root, b) {
  const got = pieces(b);
  root.append(el("h1", { tabindex: -1, text: "Check the plan" }));
  if (!got.length) {
    root.append(el("div", { class: "empty" }, icon("build"), el("h2", { text: "Nothing to check yet" }), el("p", { text: "Choose a piece or two first." }), btn("filled", "Choose pieces", null, { href: "#build/pieces", after: "next" })));
    return;
  }
  const miss = gaps(b), broken = got.filter(it => ruleBreaks(it, b.rules).length), have = new Set(got.flatMap(it => values(it, "layer"))), missing = new Set(miss.map(g => g.layer || (g.gift === "judgment" ? "evaluation" : null)).filter(l => l && !have.has(l)));
  const n = miss.length + broken.length;
  root.append(el("p", { class: "lead", text: n ? plural(n, "thing") + " to look at before you build." : "Every part you need is covered. One question left." }),
    el("div", { class: "map-view" },
      el("div", { class: "map" }, systemMap({ have, missing, label: "Your build on the system map", pick: l => { location.hash = "explore?layer=" + l; } }),
        el("p", { class: "hint key" }, el("span", { class: "solid" }), "In your build", missing.size ? [el("span", { class: "dash" }), "Missing"] : null)),
      el("div", { class: "panel" }, el("h2", { text: n ? "To look at" : "Covered" }),
        n ? el("ul", { role: "list", class: "fixes" }, miss.map(g => el("li", null, icon(g.layer || g.gift), el("div", { class: "grow" }, el("strong", { text: g.layer ? "No " + needName(g) : g.gift === "judgment" ? "No way to judge it" : "Nothing that teaches the craft" }), el("p", { text: g.why })), btn("tonal", "Find one", () => finder(g), { label: "Find a piece for: " + (g.layer ? layerName(g.layer) : giftName(g.gift)) }))),
          broken.map(it => el("li", null, icon("alert"), el("button", { type: "button", class: "open grow", onclick: () => openItem(it.id), text: it.title + " is " + ruleBreaks(it, b.rules).join(", ") }), btn("tonal", "Remove", () => { toggleItem(it.id); dispatchEvent(new Event("refresh")); }, { label: "Remove " + it.title })))) : el("p", { class: "verdict" }, icon("check"), "Nothing missing, no rules broken."),
        el("h3", { class: "eyebrow", text: "Balance of this build" }), giftSplit(got), el("p", { class: "hint", text: "This checks that the parts are there. Whether they work well together is for your tests, and your judgment, to show." }))),
    el("section", { class: "panel apply" }, el("h2", null, icon("judgment"), "What will a person always decide?"),
      el("label", { class: "field" }, el("span", { class: "hint", text: "Name one decision in this project that AI must never make alone. Think about what cannot be undone, and who would be hurt if it were wrong." }), el("textarea", { rows: 2, value: b.decision || "", placeholder: "A person approves anything before it is sent", oninput: e => set(x => { x.decision = e.target.value; }) }))));
  if (got.length > 1) root.append(disclose("Compare side by side", compare(got), { icon: "dataset" }));
  nextBar(root, "Next: take it with you", "take", "pieces");
}
const needName = g => ({ models: "model to call", evaluation: "way to test it", governance: "safety piece", data: "data source", compute: "place to run training" }[g.layer] || layerName(g.layer).toLowerCase());

function compare(got) {
  const rows = [["Gift", it => giftName(it.gift)], ["Kind", it => label("kinds", it.kind)], ["Part", it => layerName(it.layer)], ["Openness", it => label("openness", it.openness)], ["Licence", it => it.license || "Not stated"], ["Cost", it => label("cost", it.cost)], ["Stage", it => label("maturity", it.maturity)], ["Runs", it => label("runsLocally", it.runsLocally)], ["Made by", it => it.org || "Not stated"]];
  return el("div", { class: "table", tabindex: 0, role: "region", "aria-label": "Comparison table" }, el("table", null,
    el("thead", null, el("tr", null, el("td"), got.map(it => el("th", { scope: "col", text: it.title })))),
    el("tbody", null, rows.map(([k, f]) => el("tr", null, el("th", { scope: "row", text: k }), got.map(it => el("td", { text: f(it) })))))));
}
function finder(g) {
  const d = sheet("side", "Find a piece"), b = board(), slot = g.layer ? { layer: g.layer } : { gift: g.gift };
  d.addEventListener("close", () => dispatchEvent(new Event("refresh")));
  const score = it => (it.gift === "judgment" && g.gift ? 2 : 0) + (it.layer === g.layer ? 3 : 0) + (it.maturity === "production" ? 2 : 0) + (it.cost === "free" ? 1 : 0) + (["tool", "guide", "repo", "model"].includes(it.kind) ? 1 : 0) - ruleBreaks(it, b.rules).length * 10;
  const picks = D.guide.recipes.flatMap(r => r.slots).filter(s => g.layer ? s.layer === g.layer : s.gift === g.gift).flatMap(s => s.items);
  const list = D.items.filter(it => values(it, g.layer ? "layer" : "gift").includes(g.layer || g.gift) && !b.items.includes(it.id)).sort((x, y) => score(y) + (picks.includes(y.id) ? 5 : 0) - score(x) - (picks.includes(x.id) ? 5 : 0)).slice(0, 5);
  d.append(el("div", { class: "sheet-head" }, el("h2", { class: "grow", text: g.layer ? layerName(g.layer) : giftName(g.gift) }), iconBtn("close", "Close", () => d.close())),
    el("div", { class: "sheet-body" }, el("p", { text: g.why }), list.map(it => card(it, { compact: true, rules: b.rules })), btn("text", "Browse all " + total(slot), () => { d.close(); location.hash = browse(slot).slice(1); }, { after: "next" })),
    el("footer", { class: "sheet-foot" }, el("span"), btn("filled", "Done", () => d.close())));
}
/* 5 */
function take(root, b) {
  const got = pieces(b);
  root.append(el("h1", { tabindex: -1, text: "Take it with you" }), el("p", { class: "lead", text: got.length ? "This brief makes you the architect and the AI the developer. A coding agent, which can create and run files, can start building from it. A chat assistant can help you think it through first." : "Your plan is empty so far. Add a few pieces first." }));
  if (!got.length) { root.append(btn("filled", "Choose pieces", null, { href: "#build/pieces", after: "next" })); return; }
  root.append(el("div", { class: "panel take" },
    el("div", { class: "row" }, btn("filled", "Copy the brief", () => copyText(brief(b), "Brief copied. Paste it into your AI assistant."), { icon: "copy" }),
      btn("tonal", "Download the plan", () => download(b.name + ".md", markdown(b), "text/markdown"), { icon: "download" }),
      btn("tonal", "Check this plan at WeCan", () => handoffSheet(b), { after: "next" })),
    el("ol", { role: "list", class: "first" }, [["Agree the design", "Ask for two or three ways to build it and what each one costs you. Choose one and say why."], ["Build the smallest version", "Try it on something that does not matter, with copies of your files."], ["Test it against your standard", "Use your own description of good. Open the sources. Try to break it."], ["Show someone it affects", "Watch them use it without helping. Then decide what changes."]].map(([t, s]) => el("li", null, el("strong", { text: t }), el("span", { text: s }))))),
    disclose("See the brief", el("pre", { tabindex: 0, text: brief(b) }), { icon: "docs" }),
    disclose("See the plan", el("pre", { tabindex: 0, text: markdown(b) }), { icon: "docs" }),
    disclose("Share or back up", [el("p", { text: "A backup file lets someone else open this build here, or lets you move it to another browser." }), btn("tonal", "Download a backup", () => download(b.name + ".json", JSON.stringify(b, null, 2), "application/json"), { icon: "download" })], { icon: "upload" }));
  root.append(el("div", { class: "nextbar" }, btn("text", "Back", null, { href: "#build/check", icon: "back" }), btn("text", "Test it against an insight", null, { href: "#learn/insights", after: "next" })));
}
const ruleText = b => [b.rules.local && "runs on my own machine", b.rules.open && "open only", b.rules.free && "no paid tools"].filter(Boolean);
const line = t => String(t).replace(/\s*\n\s*/g, " ").trim();
export function markdown(b, o = {}) {
  const out = ["# " + b.name, ""], r = ruleText(b), got = pieces(b);
  if (b.goal) out.push("Goal: " + line(b.goal), "");
  if (r.length) out.push("Rules: " + r.join(", "), "");
  if (b.good) out.push("What good looks like: " + line(b.good), "");
  if (b.decision) out.push("A person always decides: " + line(b.decision), "");
  D.meta.layers.forEach(l => {
    const its = got.filter(it => it.layer === l.id);
    if (!its.length) return;
    out.push("## " + l.name);
    its.forEach(it => {
      out.push(`- [${it.title}](${safeUrl(it.url) || ""}) (${giftName(it.gift)}): ${it.summary}`);
      const v = progress().verdicts[it.id];
      if (b.notes[it.id]) out.push("  - Notes: " + line(b.notes[it.id]));
      if (v) out.push("  - My check: " + GIFTS.filter(g => v[g]).map(g => giftName(g).toLowerCase() + " " + { yes: "good", unsure: "not sure", no: "worrying" }[v[g]]).join(", "));
    });
    out.push("");
  });
  const g = gaps(b);
  if (g.length) out.push("## Missing", ...g.map(x => "- " + x.why), "");
  const a = progress().answers, mine = D.meta.patterns.flatMap(p => p.questions.map((q, k) => [q, a[p.title + "|" + k]])).filter(x => x[1]);
  if (mine.length && o.reflections !== false) out.push("## My reflections", ...mine.map(([q, t]) => "- " + q + " " + line(t)), "");
  return out.join("\n");
}
export function brief(b) {
  const r = ruleText(b), g = gaps(b);
  return ["You are the developer on this project and I am the architect. I decide what we build, who it is for and what good looks like. The code is yours to write, run, test and explain. I review the results and make the decisions.", "",
    b.goal && "My goal: " + line(b.goal), b.good && "What good looks like: " + line(b.good), r.length && "My rules: " + r.join(", "), b.decision && "A person must always decide this: " + line(b.decision), "",
    "Pieces I am considering:", ...pieces(b).map(it => `- ${it.title} (${safeUrl(it.url)}): ${it.giftWhy}${b.notes[it.id] ? " My note: " + line(b.notes[it.id]) : ""}`),
    ...(g.length ? ["", "What my plan is still missing:", ...g.map(x => "- " + x.why)] : []), "",
    "How we work together:",
    "- First, ask me the questions whose answers would change the design.",
    "- Then offer two or three ways to build it, with the trade-offs in cost, privacy, effort and how hard it would be to leave. Recommend one and wait for my choice.",
    "- Read each piece's own page before using it. Check its current version, licence and requirements, and tell me if it has changed or does not fit.",
    "- Build the smallest version I can try, then continue in small steps. Before each step, tell me what it does, why, and what could go wrong.",
    b.good ? "- Turn my description of good into tests. Run them after each change and show me the results, including the failures." : "- I have not yet said what good looks like. Ask me, then turn my answer into tests. Run them after each change and show me the results, including the failures.",
    "- Show me how I can check each result myself.",
    "- Keep earlier versions so we can go back to one that worked.",
    "- Keep passwords and keys out of the code and out of this conversation.",
    "- Ask before anything that costs money, shares my data, goes public or cannot be undone.",
    "- Show your sources, say when you are not sure, and tell me when a qualified person should review the work."]
    .filter(x => x === "" || x).join("\n").replace(/\n{3,}/g, "\n\n");
}

/* ---------- handoff to WeCan ---------- */
function handoffSheet(b) {
  const d = sheet("side", "Check this plan at WeCan"), draft = handoffDraft(b), got = pieces(b), noted = got.filter(it => b.notes[it.id]).length;
  if (draft.answers.human_decision == null && b.decision) draft.answers.human_decision = b.decision;
  let includeNotes = false;
  const problems = el("div", { "aria-live": "polite" }), travel = el("p", { class: "meta", "aria-live": "polite" }), foot = el("footer", { class: "sheet-foot" });
  const keep = () => { saveHandoffDraft(b, draft); clearTimeout(timer); timer = setTimeout(offer, 400); };
  const plan = () => toHandoff(b, { byId: D.byId, gaps: gaps(b), draft, includeNotes, markdown: markdown(includeNotes ? b : { ...b, notes: {} }, { reflections: includeNotes }), libraryItems: D.items.length, checkedOn: D.meta.checkedOn });
  // The plan, or null with the problems listed on screen.
  const checked = () => {
    const h = plan(), bad = validateHandoff(h);
    problems.replaceChildren(...(bad.length ? [el("p", { class: "breaks" }, icon("alert"), "Fix these first:"), el("ul", { role: "list" }, bad.map(t => el("li", { text: t })))] : []));
    if (bad.length) problems.scrollIntoView({ block: "nearest" });
    return bad.length ? null : h;
  };
  const save = () => {
    const h = checked();
    if (!h) return;
    download(handoffFilename(b), JSON.stringify(h, null, 2), "application/json");
    snack("Plan saved to your downloads. Nothing was sent anywhere.");
    d.close();
  };
  const go = async () => {
    const h = checked(), link = h && await planLink(h);
    if (link) location.assign(link); else if (h) { await offer(); $(".btn-filled", foot).focus(); }
  };
  // One filled button: the link when the plan fits in one, the file when it does not. Drawn again only when that changes,
  // so typing never moves the focus. `turn` drops an answer that a later change has overtaken.
  let timer, turn = 0, shown;
  async function offer() {
    const mine = ++turn, link = includeNotes ? null : await planLink(plan()), now = link ? "link" : includeNotes ? "notes" : "file";
    if (mine !== turn || shown === now) return;
    shown = now;
    travel.textContent = { link: "Your plan travels inside the link. It is not uploaded, but the link stays in this browser's history. To leave no trace there, save a file instead.", notes: "Notes only travel in a file. Save it, then open it on WeCan's Build page.", file: "This plan is too big for a link, or this browser cannot make one. Save it as a file, then open it on WeCan's Build page." }[now];
    foot.replaceChildren(el("div", { class: "row" }, link ? [btn("tonal", "Save as a file", save, { icon: "download" }), btn("filled", "Check this plan at WeCan", go, { after: "next" })] : btn("filled", "Save as a file", save, { icon: "download" })));
  }
  const prompt = p => {
    const box = el("textarea", { rows: p.list ? 3 : 2, value: draft.answers[p.key] || "", disabled: !!draft.open[p.key], oninput: e => { draft.answers[p.key] = e.target.value; keep(); } });
    return el("div", { class: "field" }, el("label", { class: "field" }, el("span", { text: p.ask }), el("span", { class: "hint", text: p.hint }), box),
      p.key === "open_questions" ? null : el("label", { class: "row leave-open" }, el("input", { type: "checkbox", checked: !!draft.open[p.key], onchange: e => { draft.open[p.key] = e.target.checked; box.disabled = e.target.checked; keep(); } }), el("span", { text: "Leave this open for now" })));
  };
  const role = it => el("label", { class: "field" }, el("span", { text: it.title }),
    el("select", { onchange: e => { draft.roles[it.id] = e.target.value; keep(); } }, ROLES.map(([k, t]) => el("option", { value: k, selected: (draft.roles[it.id] || roleFor(it)) === k ? true : null, text: t }))));
  d.append(el("div", { class: "sheet-head" }, el("h2", { class: "grow", text: "Check this plan at WeCan" }), iconBtn("close", "Close", () => d.close())),
    el("div", { class: "sheet-body" },
      el("p", { class: "prose", text: "Your goal, rules, pieces and reasoning go to WeCan Just Build Things, the forge where a plan meets a checked catalog and a policy that refuses to call unknown things safe. You stay the architect. The plan proposes, WeCan checks every piece, and you decide what changes." }),
      travel,
      el("div", { class: "callout" }, el("p", { class: "callout-lead", text: "This plan is not yet policy-checked." }), el("p", { text: "WeCan will compare it with its catalog. The link checks in this library say a source was reachable on a date. They are not WeCan's policy check." })),
      el("h3", { text: "What each piece is for" }), el("p", { class: "hint", text: "Only software you build on can become something to install. Papers, guides and data stay as references." }), got.map(role),
      disclose("Check your reasoning (optional)", [el("p", { class: "prose", text: "Six questions WeCan will ask when it writes your project's rules. Answer the ones you can. Leaving one open is an honest answer: WeCan shows open questions before it writes anything, and a persuasive answer never lets a blocked piece in." }), PROMPTS.map(prompt)], { icon: "judgment" }),
      el("label", { class: "switch" }, icon("closed"), el("span", { class: "grow" }, el("strong", { text: "Include my notes" }), el("span", { class: "hint", text: noted ? "Notes only travel in a file. They can hold private details, and anyone you give the file to can read them." : "You have no notes on these pieces yet." })),
        el("input", { type: "checkbox", role: "switch", checked: false, onchange: e => { includeNotes = e.target.checked; offer(); } }), el("span", { class: "track", "aria-hidden": "true" })),
      problems), foot);
  offer();
}

/* ---------- all builds ---------- */
function boards() {
  const d = sheet("side", "My builds"), body = el("div", { class: "sheet-body" });
  d.addEventListener("close", () => dispatchEvent(new Event("refresh")));
  const file = el("input", { type: "file", accept: "application/json,.json", class: "sr", tabindex: -1, "aria-hidden": "true", onchange: e => importBoard(e.target.files[0], d) });
  d.append(el("div", { class: "sheet-head" }, el("h2", { class: "grow", text: "My builds" }), iconBtn("close", "Close", () => d.close())), body,
    el("footer", { class: "sheet-foot" }, btn("text", "Open a backup", () => file.click(), { icon: "upload" }), file, btn("filled", "New build", async () => { const n = await ask({ title: "Name the new build", value: "New build", ok: "Create" }); if (!n) return; const w = wb(); w.boards.push(newBoard(n)); w.current = w.boards.length - 1; saveWb(w); d.close(); location.hash = "build/goal"; }, { icon: "plus" })));
  draw();
  function draw() {
    const w = wb();
    body.replaceChildren(el("ul", { role: "list", class: "boards" }, w.boards.map((b, i) => el("li", { class: i === w.current ? "on" : null },
      el("button", { type: "button", class: "grow pick", "aria-current": i === w.current ? "true" : null, onclick: () => { const x = wb(); x.current = i; saveWb(x); d.close(); location.hash = "build/" + (b.step || "goal"); } }, el("strong", { text: b.name }), el("span", { class: "hint", text: plural(pieces(b).length, "piece") + (i === w.current ? ", open now" : "") })),
      iconBtn("edit", "Rename " + b.name, async () => { const n = await ask({ title: "Rename build", value: b.name }); if (!n) return; const x = wb(); x.boards[i].name = n; saveWb(x); draw(); }),
      w.boards.length > 1 ? iconBtn("trash", "Delete " + b.name, async () => { if (!await ask({ title: "Delete “" + b.name + "”?", text: "Its pieces and notes will be removed from this browser. This cannot be undone.", ok: "Delete", danger: true })) return; const x = wb(), [gone] = x.boards.splice(i, 1); if (gone) deleteHandoffDraft(gone.id); if (x.current > i || x.current >= x.boards.length) x.current = Math.max(0, x.current - 1); saveWb(x); draw(); }) : null))));
  }
}
async function importBoard(file, d) {
  if (!file) return;
  try {
    const b = JSON.parse(await file.text());
    if (!b || !Array.isArray(b.items)) throw new Error("it is not a build backup");
    const n = newBoard(String(b.name || "Imported build").slice(0, 80)), s = v => typeof v === "string" ? v : "";
    n.goal = s(b.goal); n.decision = s(b.decision); n.good = s(b.good); n.items = b.items.filter(x => typeof x === "string");
    if (D.guide.recipes.some(r => r.id === b.recipe)) n.recipe = b.recipe;
    Object.entries(b.notes || {}).forEach(([k, v]) => { n.notes[k] = String(v); });
    RULES.forEach(([k]) => { n.rules[k] = !!(b.rules || {})[k]; });
    const w = wb(); w.boards.push(n); w.current = w.boards.length - 1; saveWb(w);
    d.close(); location.hash = "build/pieces"; snack("Opened " + n.name);
  } catch (e) { snack("That file could not be opened: " + e.message); }
}

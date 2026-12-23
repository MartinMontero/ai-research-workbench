// One library item: the card, and the sheet with layers of detail.
import { D, GIFTS, $, el, icon, btn, iconBtn, disclose, extLink, safeUrl, label, layerName, giftName, values, hasItem, toggleItem, progress, editProgress, sheet, copyText, ruleBreaks } from "./core.js";
import { placeStrip } from "./art.js";

export const giftTag = g => el("span", { class: "gift-tag g-" + g }, icon(g), giftName(g));
const CHECK = { ok: ["check", "Source checked"], moved: ["link", "Source has moved"], dead: ["close", "Source is gone"], unverified: ["alert", "Source not confirmed"] };
const checkOf = it => CHECK[(it.check || {}).status] || ["alert", "Source not checked"];

// Only the facts that help someone decide at a glance. Everything else is in the sheet.
function quickFacts(it) {
  const f = [];
  if (it.runsLocally === "yes") f.push(["laptop", "Your machine"]);
  else if (it.runsLocally === "partly") f.push(["laptop", "Partly local"]);
  else if (it.runsLocally === "no") f.push(["external", "Cloud only"]);
  if (it.cost === "free") f.push(["cost", "Free"]);
  else if (it.cost === "freemium") f.push(["cost", "Free tier"]);
  else if (it.cost === "paid") f.push(["cost", "Paid"]);
  if (it.openness === "open-source" || it.openness === "open-weights") f.push(["open", label("openness", it.openness)]);
  else if (it.openness === "closed") f.push(["closed", "Closed"]);
  return f;
}
export const factRow = it => el("ul", { role: "list", class: "facts" }, quickFacts(it).map(([i, t]) => el("li", null, icon(i), t)));

export function addBtn(it, after) {
  const b = el("button", { type: "button", class: "add" });
  const draw = () => {
    const on = hasItem(it.id);
    b.setAttribute("aria-pressed", String(on));
    b.setAttribute("aria-label", (on ? "Remove from build: " : "Add to build: ") + it.title);
    b.title = on ? "In your build" : "Add to your build";
    b.replaceChildren(icon(on ? "check" : "plus"));
  };
  b.addEventListener("click", () => { toggleItem(it.id); draw(); if (after) after(); });
  draw();
  return b;
}
export function card(it, o) {
  const opt = o || {}, br = opt.rules ? ruleBreaks(it, opt.rules) : [];
  return el("article", { class: "card" + (opt.compact ? " compact" : "") },
    el("span", { class: "kind" }, icon(it.kind)),
    el("div", { class: "card-main" },
      el("h3", null, el("button", { type: "button", class: "open", onclick: () => openItem(it.id, opt.after), text: it.title })),
      el("p", { class: "hint", text: [label("kinds", it.kind), [it.org, it.year].filter(Boolean).join(", "), layerName(it.layer)].filter(Boolean).join(" · ") }),
      el("p", { class: "sum", text: it.summary }),
      opt.compact ? null : giftTag(it.gift),
      br.length ? el("p", { class: "breaks" }, icon("alert"), "Breaks your rules: " + br.join(", ")) : factRow(it)),
    addBtn(it, opt.after));
}

function related(it) {
  const out = {};
  (it.related || []).forEach(id => { if (D.byId[id]) out[id] = 100; });
  D.items.forEach(o => {
    if (o.id === it.id) return;
    const s = (o.tags || []).filter(t => (it.tags || []).includes(t)).length * 2 + (o.layer === it.layer ? 1 : 0) + (o.org && o.org === it.org ? 3 : 0);
    if (s >= 3) out[o.id] = Math.max(out[o.id] || 0, s);
  });
  return Object.keys(out).sort((a, b) => out[b] - out[a]).slice(0, 8).map(id => D.byId[id]);
}

/* Three questions, what the library knows about each, and the person's own answer. */
function judge(it) {
  const known = {
    fire: [label("openness", it.openness), label("runsLocally", it.runsLocally), it.license ? "Licence: " + it.license : "Licence not stated"].join(" · "),
    training: label("kinds", it.kind) + (it.org ? " from " + it.org : "") + ". " + (values(it, "gift").includes("training") ? it.giftWhy : "Not mainly a teaching resource."),
    judgment: checkOf(it)[1] + ((it.check || {}).date ? " on " + it.check.date : "") + ". " + (values(it, "gift").includes("judgment") ? it.giftWhy : "It does not check itself; plan how you will.")
  };
  const tip = el("p", { class: "hint", "aria-live": "polite" });
  const say = () => {
    const v = progress().verdicts[it.id] || {}, a = GIFTS.map(g => v[g]).filter(Boolean);
    tip.textContent = a.length < 3 ? "Your answers are saved in this browser." : a.includes("no") ? "You found a reason to pause. Look for a better fit, or plan around it." : a.includes("unsure") ? "Open the source and look for the answer you are unsure about." : "It passes your own test. Now try it on something small.";
  };
  say();
  return [GIFTS.map(g => el("fieldset", { class: "judge" },
    el("legend", null, icon(g, "g-ink g-" + g), D.meta.giftText[g].ask),
    el("p", { class: "hint", text: known[g] }),
    el("div", { class: "seg" }, [["yes", "Good answer"], ["unsure", "Not sure"], ["no", "Worrying"]].map(([v, t]) => el("label", null,
      el("input", { type: "radio", name: "judge-" + g, value: v, checked: (progress().verdicts[it.id] || {})[g] === v, onchange: () => { editProgress(p => { p.verdicts[it.id] = { ...p.verdicts[it.id], [g]: v }; }); say(); } }), el("span", { text: t })))))), tip];
}

export function openItem(id, after) {
  const it = D.byId[id];
  if (!it) return;
  const d = sheet("side", it.title);
  d.addEventListener("close", () => dispatchEvent(new Event("refresh")));
  const go = h => { d.close(); location.hash = h; };
  draw(it);

  function draw(it) {
    const url = safeUrl(it.url), found = safeUrl(it.foundVia), [ci, ct] = checkOf(it), c = it.check || {};
    d.setAttribute("aria-label", it.title);
    const main = el("button", { type: "button", class: "btn" });
    const paint = () => {
      const on = hasItem(it.id);
      main.className = "btn " + (on ? "btn-tonal" : "btn-filled");
      main.replaceChildren(icon(on ? "check" : "plus"), el("span", { text: on ? "In your build" : "Add to my build" }));
      main.setAttribute("aria-pressed", String(on));
    };
    main.addEventListener("click", () => { toggleItem(it.id); paint(); if (after) after(); });
    paint();
    const dl = el("dl", { class: "kv" });
    const row = (k, v) => { if (v) dl.append(el("dt", { text: k }), el("dd", null, v)); };
    row("Gift", label("gift", it.gift) + (it.gifts && it.gifts.length ? " (also " + it.gifts.map(giftName).join(", ") + ")" : ""));
    row("Part of the system", layerName(it.layer) + ((it.layers || []).length ? " (also " + it.layers.map(layerName).join(", ") + ")" : ""));
    row("Kind", label("kinds", it.kind));
    row("Made by", it.org);
    row("Year", it.year && String(it.year));
    row("Licence", it.license || "Not stated");
    const rel = related(it), head = el("h2", { tabindex: -1, text: it.title });
    const more = (it.links || []).filter(l => safeUrl(l.url));

    d.replaceChildren(
      el("div", { class: "sheet-head" },
        el("div", { class: "row" }, giftTag(it.gift), (it.gifts || []).map(giftTag)),
        iconBtn("link", "Copy a link to this item", () => copyText(location.origin + location.pathname + "#explore?item=" + it.id, "Link copied")),
        iconBtn("close", "Close", () => d.close())),
      el("div", { class: "sheet-body" },
        head,
        el("p", { class: "lead", text: it.giftWhy }),
        el("ul", { role: "list", class: "tiles" }, [["laptop", "Runs", label("runsLocally", it.runsLocally)], ["cost", "Cost", label("cost", it.cost)], [it.openness === "closed" ? "closed" : "open", "Openness", label("openness", it.openness)], ["stage", "Stage", label("maturity", it.maturity)]]
          .map(([i, k, v]) => el("li", null, icon(i), el("span", { class: "k", text: k }), el("span", { text: v })))),
        el("div", { class: "row" }, main, url && el("a", { class: "btn btn-text", href: url, target: "_blank", rel: "noopener noreferrer" }, el("span", { text: "Visit its page" }), icon("external"), el("span", { class: "sr", text: "(opens in a new tab)" }))),
        disclose("What it does", [el("p", { text: it.summary }), it.whyItMatters && el("p", { text: it.whyItMatters }), placeStrip(it.layer, it.layers || []), el("p", { class: "hint", text: layerName(it.layer) + ". " + D.layer[it.layer].q })], { icon: "info", open: true }),
        disclose("What these labels mean", el("dl", { class: "words" }, ["openness", "maturity", "runsLocally"].filter(k => it[k]).map(k => el("div", null, el("dt", { text: label(k, it[k]) === "Not stated" ? { openness: "Openness", maturity: "Stage", runsLocally: "Where it runs" }[k] + " not stated" : label(k, it[k]) }), el("dd", { text: D.depth.labels[k][it[k]] })))), { icon: "eye" }),
        disclose("Judge it yourself", judge(it), { icon: "judgment" }),
        disclose(ct, [el("p", { text: c.note || "No note." }), c.date && el("p", { class: "hint", text: "Checked on " + c.date })], { icon: ci }),
        disclose("Details and links", [dl,
          el("ul", { role: "list", class: "links" }, more.map(l => el("li", null, extLink(safeUrl(l.url), l.label || "Link"))), found && el("li", null, extLink(found, /^https:\/\/github\.com\//.test(found) ? "Where it was found (GitHub)" : /^https:\/\/www\.anthropic\.com\//.test(found) ? "Where it was found (Anthropic)" : /^https:\/\/bc-ai\.ca\//.test(found) ? "Where it was found (BC + AI)" : /^https:\/\/www\.linkedin\.com\/newsletters\//.test(found) ? "Where it was found (LinkedIn newsletter)" : /^https:\/\/www\.linkedin\.com\/(in|company)\//.test(found) ? "Whose work it came from (LinkedIn profile)" : "Where it was found (LinkedIn)"))),
          el("div", { class: "chips" }, (it.tags || []).map(t => el("button", { type: "button", class: "chip", text: t, "aria-label": "Show items about " + t, onclick: () => go("explore?tags=" + encodeURIComponent(t)) })))], { icon: "docs" }),
        rel.length ? disclose("Connected items", el("ul", { role: "list", class: "linklist" }, rel.map(o => el("li", null, el("button", { type: "button", onclick: () => { draw(o); d.scrollTop = 0; $("h2", d).focus(); } }, icon(o.kind), el("span", { class: "grow", text: o.title }), el("span", { class: "hint", text: D.layer[o.layer].short }))))), { icon: "learn", count: rel.length }) : null));
    if (!d.dataset.ready) { d.dataset.ready = "1"; head.focus(); }
  }
}

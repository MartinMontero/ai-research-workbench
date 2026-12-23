// The site's drawings: the system map, the three gifts, loop diagrams and bars.
import { D, GIFTS, svg, el, icon, tally, layerShort, layerName, giftName, plural } from "./core.js";
import ICONS from "./icons.js";


const WIDE = {
  box: "24 20 872 530", r: 36, name: "wide",
  at: { compute: [80, 80], data: [80, 330], adaptation: [235, 205], models: [385, 205], serving: [520, 80], retrieval: [385, 440], evaluation: [430, 325], agents: [630, 265], applications: [800, 265], interface: [735, 420], governance: [800, 80] },
  bend: { "applications>evaluation": 0.2, "serving>agents": -0.12, "interface>agents": 0.1, "applications>interface": -0.12 },
  path: { "applications>data": "M834,265 C885,265 885,535 800,535 L130,535 Q80,535 80,396" }
};
const TALL = {
  box: "0 0 370 610", r: 29, name: "tall",
  at: { compute: [58, 46], data: [300, 46], adaptation: [180, 128], models: [180, 236], serving: [58, 236], retrieval: [300, 236], evaluation: [58, 372], agents: [180, 350], applications: [180, 478], interface: [290, 400], governance: [58, 500] },
  bend: { "evaluation>adaptation": -0.12, "applications>evaluation": 0.1 },
  path: { "applications>data": "M180,544 C180,600 357,600 357,500 L357,110 Q357,46 336,46" }
};
export const isCompact = () => matchMedia("(max-width: 599px)").matches;

function glyph(name, x, y, size, cls) {
  const g = svg("svg", { x: x - size / 2, y: y - size / 2, width: size, height: size, viewBox: "0 0 24 24", class: "icon " + (cls || "") });
  g.innerHTML = ICONS[name] || "";
  return g;
}
let uid = 0;

/* One map for learning, placing an item, and checking a build.
   o: pick(id), sel, edge [from,to], have Set, missing Set, counts {}, thin [], label, small */
export function systemMap(o) {
  const L = isCompact() ? TALL : WIDE, R = L.r, id = "arrow" + (++uid);
  const marker = (suffix) => svg("marker", { id: id + suffix, class: "arrow" + suffix, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto" }, svg("path", { d: "M1,1 L9,5 L1,9" }));
  const root = svg("svg", { viewBox: L.box, class: "sysmap " + L.name + (o.pick ? "" : " still") + (o.sel || o.edge ? " focused" : ""), role: o.pick ? "group" : "img", "aria-label": o.label || "Map of the eleven parts of an AI system" });
  root.append(svg("defs", null, marker(""), marker("-on")));

  const near = new Set();
  D.meta.flows.forEach(([a, b]) => {
    const on = o.edge ? o.edge[0] === a && o.edge[1] === b : o.sel && (a === o.sel || b === o.sel);
    if (on) { near.add(a); near.add(b); }
    const p = svg("path", { d: route(L, a, b), class: "edge" + (on ? " on" : ""), "marker-end": `url(#${id}${on ? "-on" : ""})` });
    root.append(p);
    if (on && o.edge) root.append(svg("path", { d: route(L, a, b), class: "pulse", pathLength: 100 }));
  });

  D.meta.layers.forEach(({ id: l }) => {
    const [x, y] = L.at[l], n = (o.counts || {})[l];
    const cls = ["node"];
    if (o.sel === l) cls.push("sel");
    if (near.has(l)) cls.push("near");
    if (o.have) cls.push(o.have.has(l) ? "have" : o.missing && o.missing.has(l) ? "missing" : "idle");
    if ((o.thin || []).includes(l)) cls.push("thin");
    // The spoken name starts with the label people see under the circle, so voice control and screen readers match it. The count badge is in the name, so its own text is hidden from them.
    const says = layerShort(l) + (n != null ? ", " + plural(n, "item") : "") + (layerName(l) !== layerShort(l) ? ". " + layerName(l) : "") + ((o.thin || []).includes(l) ? ", thin" : "") + (o.have ? (o.have.has(l) ? ", in your build" : o.missing && o.missing.has(l) ? ", missing" : ", not in your build") : "");
    const act = o.pick && (() => o.pick(l));
    root.append(svg("g", {
      class: cls.join(" "), "data-layer": l, tabindex: act ? 0 : null, role: act ? "button" : null, "aria-pressed": act ? String(o.sel === l) : null, "aria-label": act ? says : null,
      onclick: act || null, onkeydown: act ? e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } } : null
    },
      svg("circle", { cx: x, cy: y, r: R + 7, class: "ring" }),
      svg("circle", { cx: x, cy: y, r: R, class: "disc" }),
      glyph(l, x, y, R * 0.88),
      svg("text", { x, y: y + R + (L === WIDE ? 23 : 19), class: "name", text: layerShort(l) }),
      n != null && " ", // keeps the label and the count apart as words, as people read them
      n != null && svg("g", { class: "badge", "aria-hidden": "true" }, svg("rect", L === WIDE ? { x: x + 12, y: y - R - 9, width: 42, height: 25, rx: 12.5 } : { x: x + 10, y: y - R - 8, width: 34, height: 21, rx: 10.5 }), svg("text", L === WIDE ? { x: x + 33, y: y - R + 10, text: n } : { x: x + 27, y: y - R + 7, text: n })),
      o.have && o.missing && o.missing.has(l) && svg("g", { class: "badge warn", "aria-hidden": "true" }, svg("circle", { cx: x + 24, cy: y - 24, r: 11 }), glyph("plus", x + 24, y - 24, 15))
    ));
  });
  return root;
}
function route(L, a, b) {
  const key = a + ">" + b;
  if (L.path[key]) return L.path[key];
  const [x1, y1] = L.at[a], [x2, y2] = L.at[b], k = L.bend[key] != null ? L.bend[key] : 0.06;
  const cx = (x1 + x2) / 2 + (y2 - y1) * k, cy = (y1 + y2) / 2 - (x2 - x1) * k;
  const edge = (x, y, out) => {
    const d = Math.hypot(cx - x, cy - y) || 1, R = L.r;
    // Names sit under each node, so lines that meet a node from below stop further out.
    const r = R + out + (cy - y > Math.abs(cx - x) * 0.9 ? 24 : 0);
    return (x + (cx - x) / d * r).toFixed(1) + "," + (y + (cy - y) / d * r).toFixed(1);
  };
  return `M${edge(x1, y1, 5)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${edge(x2, y2, 8)}`;
}

/* A row of eleven parts with the item's own part filled. */
export function placeStrip(main, others) {
  return el("div", { class: "strip", role: "img", "aria-label": "Sits in " + layerName(main) + (others.length ? ", also touches " + others.map(layerName).join(", ") : "") },
    D.meta.layers.map(l => el("span", { class: l.id === main ? "main" : others.includes(l.id) ? "also" : "" }, icon(l.id))));
}

/* The working loop: direction goes one way, work to check comes back. */
export function partnerArt() {
  const id = "pair" + (++uid);
  const who = (x, name, role, ic, cls) => svg("g", { class: cls }, svg("circle", { cx: x, cy: 118, r: 46, class: "disc" }), glyph(ic, x, 118, 44), svg("text", { x, y: 190, class: "who", text: name }), svg("text", { x, y: 210, text: role }));
  return svg("svg", { viewBox: "0 0 380 236", class: "partner", role: "img", "aria-label": "A loop between you, the architect, and AI, the developer. You give goals, rules and taste. AI returns working versions and evidence. You check them and direct again." },
    svg("defs", null, svg("marker", { id, viewBox: "0 0 10 10", refX: 7, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto" }, svg("path", { d: "M1,1 L9,5 L1,9" }))),
    svg("path", { d: "M104,80 Q190,20 274,78", class: "arc", "marker-end": `url(#${id})` }), svg("path", { d: "M276,156 Q190,216 106,158", class: "arc", "marker-end": `url(#${id})` }),
    svg("text", { x: 190, y: 24, class: "say", text: "Goals, rules, taste" }), svg("text", { x: 190, y: 112, text: "You check it," }), svg("text", { x: 190, y: 131, text: "then direct again" }), svg("text", { x: 190, y: 214, class: "say", text: "Versions, evidence" }),
    who(60, "You", "Architect", "interface", "you"), who(320, "AI", "Developer", "agents", "ai"));
}

/* A feedback loop: what keeps causing what. */
export function loopArt(steps, kind, gift) {
  const n = steps.length, W = 520, H = 350, cx = W / 2, cy = H / 2, rx = 168, ry = 118, id = "loop" + (++uid);
  const pt = a => [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  const ang = i => -Math.PI / 2 + i * 2 * Math.PI / n;
  const root = svg("svg", { viewBox: `0 0 ${W} ${H}`, class: "loop g-" + gift, role: "img", "aria-label": "Loop: " + steps.join(", then ") + ", and round again. " + (D.meta.loops[kind] || "") });
  root.append(svg("defs", null, svg("marker", { id, viewBox: "0 0 10 10", refX: 7, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto" }, svg("path", { d: "M1,1 L9,5 L1,9" }))));
  steps.forEach((_, i) => {
    // Arrows run between boxes, so they start and stop clear of them.
    const a = ang(i), b = a + 2 * Math.PI / n, side = t => Math.abs(Math.cos(t)), s = a + 0.3 + 0.28 * (1 - side(a)), e = b - 0.3 - 0.28 * (1 - side(b));
    const p = pt(s), q = pt(e);
    root.append(svg("path", { d: `M${p.map(v => v.toFixed(1))} A${rx},${ry} 0 0 1 ${q.map(v => v.toFixed(1))}`, class: "arc", "marker-end": `url(#${id})` }));
  });
  steps.forEach((t, i) => {
    const [x, y] = pt(ang(i)), lines = wrap(t, 17), h = 20 + lines.length * 18, w = 152;
    root.append(svg("g", { class: "step" }, svg("rect", { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 12 }),
      lines.map((s, j) => svg("text", { x, y: y - (lines.length - 1) * 9 + j * 18 + 5, text: s }))));
  });
  root.append(glyph(kind === "balancing" ? "judgment" : "swap", cx, cy - 12, 30, "mid"), svg("text", { x: cx, y: cy + 24, class: "mid", text: kind === "balancing" ? "Pushes back" : "Builds on itself" }));
  return root;
}
function wrap(t, max) {
  return t.split(" ").reduce((a, w) => { const l = a[a.length - 1]; if (l && (l + " " + w).length <= max) a[a.length - 1] = l + " " + w; else a.push(w); return a; }, []);
}

export function bars(counts, keys, name, pick, thin) {
  const max = Math.max(...keys.map(k => counts[k] || 0), 1);
  return el("ul", { role: "list", class: "bars" }, keys.map(k => {
    const n = counts[k] || 0, low = (thin || []).includes(k);
    const inner = [el("span", { class: "bar-name", text: name(k) }), el("span", { class: "bar-track" }, el("span", { class: "bar" + (low ? " thin" : "") + (GIFTS.includes(k) ? " g-" + k : ""), style: `width:${Math.max(1, n / max * 100)}%` })), el("span", { class: "bar-n", text: n + (low ? " thin" : "") })];
    return el("li", null, pick ? el("button", { type: "button", class: "bar-row", onclick: () => pick(k) }, inner) : el("div", { class: "bar-row" }, inner));
  }));
}
export function giftSplit(list) {
  const n = tally("gift", list), total = GIFTS.reduce((s, g) => s + (n[g] || 0), 0) || 1;
  return el("div", { class: "split" },
    el("div", { class: "split-bar", "aria-hidden": "true" }, GIFTS.filter(g => n[g]).map(g => el("span", { class: "g-" + g, style: `flex:${n[g] / total}` }))),
    el("div", { class: "split-key" }, GIFTS.map(g => el("span", { class: "gift-tag g-" + g }, icon(g), giftName(g) + " " + (n[g] || 0)))));
}

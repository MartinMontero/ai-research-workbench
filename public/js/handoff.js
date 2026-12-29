// The handoff to WeCan Just Build Things: a versioned file built from a build, checked before it leaves this browser.
// The contract is aiw.handoff/1.0; a copy of it, with the schema and fixtures, is in spec/handoff/.
// Pure on purpose: no page, storage or network access, so `npm run check` runs the same code the site does.

export const SCHEMA = "aiw.handoff/1.0";
export const SOURCE = { app: "ai-research-workbench", url: "https://fire.wecanjustbuildthings.dev" };
export const LIMITS = { maxBytes: 262144, maxDepth: 8, reservedKeys: ["__proto__", "constructor", "prototype"] };
export const ROLES = [
  ["dependency", "Part of what gets built", "A tool or library the AI developer installs and builds on."],
  ["model_provider", "The model it calls", "The model the finished product runs on."],
  ["dataset", "Data it learns from or uses", "Data the project reads. It never goes into the list of software to install."],
  ["reference", "Something to read", "A paper, guide or example that informs the work. It never goes into the list of software to install."]
];
const ROLE_IDS = ROLES.map(r => r[0]);
// What a library item most likely is in a build: the role written on the item, or a default for its kind. The builder can change it.
// A tool people only visit, such as a website with nothing to install, carries `role: "reference"`.
export const roleFor = it => it.role || { repo: "dependency", tool: "dependency", model: "model_provider", dataset: "dataset" }[it.kind] || "reference";

// Six optional questions drawn from WeCan's Ten Questions. Each fills one field of the reasoning block.
// `list` answers are one per line. Any question can be left open, which carries it forward as an open question.
export const PROMPTS = [
  { key: "irreducible_need", ask: "Strip away the format. In one sentence, what must exist when this is done?", hint: "Not the app or the screen. The thing a person has afterwards that they did not have before." },
  { key: "why", ask: "What goal does this serve? Is what you asked for standing in for something else?", hint: "Sometimes the tool is a proxy. Naming the real goal lets the AI developer suggest a smaller way to reach it." },
  { key: "inherited_assumptions", ask: "Which of your rules or habits are not real requirements?", hint: "One per line. Things you assumed because that is how it is usually done.", list: true },
  { key: "non_negotiable_success", ask: "What must be true before anyone uses this for real?", hint: "One per line. These become tests the AI developer has to pass and show you.", list: true },
  { key: "human_decision", ask: "What must a person always decide, never the AI?", hint: "Start from what you wrote in the check step. Think about what cannot be undone, and who would be hurt if it were wrong." },
  { key: "open_questions", ask: "What have you not decided yet?", hint: "One per line. It is fine to arrive with questions. WeCan shows them before it writes anything.", list: true }
];

const clean = t => String(t == null ? "" : t).replace(/\s*\n\s*/g, " ").trim();
const lines = t => String(t || "").split(/\n+/).map(s => s.trim()).filter(Boolean);
const isHttps = u => typeof u === "string" && /^https:\/\/[^\s/?#]+[^\s]*$/.test(u) && u.length <= 2048;

// The reasoning block from the builder's draft answers. Empty answers are left out; a question marked open moves to open_questions.
export function reasoningFrom(draft) {
  const d = draft || {}, out = {}, open = [];
  for (const p of PROMPTS) {
    const a = (d.answers || {})[p.key];
    if (p.key !== "open_questions" && (d.open || {})[p.key]) { open.push("Not decided yet: " + p.ask); continue; }
    if (p.list) { const l = lines(a).slice(0, 20); if (l.length) out[p.key] = l; }
    else if (clean(a)) out[p.key] = clean(a);
  }
  if (open.length) out.open_questions = [...(out.open_questions || []), ...open].slice(0, 20);
  return out;
}

// ctx: { byId, gaps, draft: { answers, open, roles }, includeNotes, markdown, libraryItems, checkedOn, now, id }
export function toHandoff(b, ctx) {
  const c = ctx || {}, now = (c.now || new Date()).toISOString().replace(/\.\d{3}Z$/, "Z"), roles = (c.draft || {}).roles || {};
  const project = { name: clean(b.name), goal: clean(b.goal) };
  if (clean(b.good)) project.success_definition = clean(b.good);
  if (clean(b.decision)) project.human_decision = clean(b.decision);
  const pieces = [...new Set(b.items || [])].map(id => (c.byId || {})[id]).filter(Boolean).map(it => {
    const p = { source_id: it.id, title: String(it.title).slice(0, 200), url: it.url, kind: it.kind, role: ROLE_IDS.includes(roles[it.id]) ? roles[it.id] : roleFor(it), license: it.license || null, org: it.org || null };
    const facts = {};
    if (it.openness) facts.openness = it.openness;
    if (it.cost) facts.cost = it.cost;
    if (it.runsLocally) facts.runs_locally = it.runsLocally;
    if (Object.keys(facts).length) p.facts = facts;
    if (it.check && it.check.status) p.verification = it.check.date ? { status: it.check.status, date: it.check.date } : { status: it.check.status };
    if (c.includeNotes && clean((b.notes || {})[it.id])) p.notes = clean(b.notes[it.id]);
    return p;
  });
  const out = { schema: SCHEMA, brief_id: c.id || globalThis.crypto.randomUUID(), created_at: now, source: { ...SOURCE }, project, rules: { local_only: !!(b.rules || {}).local, open_only: !!(b.rules || {}).open, free_only: !!(b.rules || {}).free }, pieces };
  const gaps = (c.gaps || []).map(g => { const x = { why: clean(g.why) }; if (g.layer) x.layer = g.layer; if (g.gift) x.gift = g.gift; return x; }).slice(0, 50);
  if (gaps.length) out.gaps = gaps;
  const r = reasoningFrom(c.draft);
  if (Object.keys(r).length) out.reasoning = r;
  if (c.markdown && c.markdown.length <= 65536) out.source_brief_markdown = c.markdown;
  out.provenance = { exported_at: now, notes_included: !!c.includeNotes };
  if (Number.isInteger(c.libraryItems)) out.provenance.library_items = c.libraryItems;
  if (/^\d{4}-\d{2}-\d{2}$/.test(c.checkedOn || "")) out.provenance.library_checked_on = c.checkedOn;
  return out;
}

// Checks a handoff against aiw.handoff/1.0 and the limits every consumer applies. Returns plain-language problems; none means valid.
export function validateHandoff(o) {
  const bad = [], str = (v, max, min = 0) => typeof v === "string" && [...v].length >= min && [...v].length <= max;
  const list = v => Array.isArray(v) && v.length <= 20 && v.every(x => str(x, 1000, 1));
  const isObj = v => v !== null && typeof v === "object" && !Array.isArray(v);
  if (!isObj(o)) return ["The handoff is not an object."];
  let text;
  try { text = JSON.stringify(o); } catch { return ["The handoff cannot be written as a file."]; }
  if (new TextEncoder().encode(text).length > LIMITS.maxBytes) bad.push("The file would be larger than 256 KB. Leave your notes out, or remove some pieces.");
  (function walk(v, depth, path) {
    if (v === null || typeof v !== "object") return;
    if (depth > LIMITS.maxDepth) { bad.push(path + " nests too deeply."); return; }
    for (const k of Object.keys(v)) { if (LIMITS.reservedKeys.includes(k)) bad.push(path + " uses the reserved name " + k + "."); walk(v[k], depth + 1, path + "." + k); }
  })(o, 1, "handoff");
  if (!/^aiw\.handoff\/1\.\d+$/.test(o.schema || "")) bad.push(/^aiw\.handoff\/\d+\./.test(o.schema || "") ? "This file uses a version this workbench does not know: " + o.schema + "." : "This is not an aiw.handoff file.");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(o.brief_id || "")) bad.push("The brief has no valid id.");
  const ts = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/, day = /^\d{4}-\d{2}-\d{2}$/;
  if (!ts.test(o.created_at || "")) bad.push("The brief has no valid creation time.");
  if (!isObj(o.source) || o.source.app !== SOURCE.app || !isHttps(o.source.url)) bad.push("The brief does not say it came from the AI Research Workbench.");
  const p = o.project;
  if (!isObj(p)) bad.push("The brief has no project.");
  else {
    if (!str(p.name, 120, 1)) bad.push("The build needs a name of 120 characters or fewer.");
    if (!str(p.goal, 2000, 1)) bad.push(p.goal ? "Your goal is longer than 2,000 characters." : "Add a goal first, in the Goal step.");
    if (p.success_definition != null && !str(p.success_definition, 2000)) bad.push("What good looks like is longer than 2,000 characters.");
    if (p.human_decision != null && !str(p.human_decision, 1000)) bad.push("What a person always decides is longer than 1,000 characters.");
  }
  const r = o.rules;
  if (!isObj(r) || ["local_only", "open_only", "free_only"].some(k => typeof r[k] !== "boolean")) bad.push("The brief's rules are missing.");
  else if (r.custom != null && !list(r.custom)) bad.push("Custom rules must be up to 20 lines of 1,000 characters or fewer.");
  if (!Array.isArray(o.pieces) || o.pieces.length > 200) bad.push("The brief needs a list of up to 200 pieces.");
  else {
    // Each piece is acknowledged and reconciled by its id, so two pieces may never share one.
    const ids = o.pieces.map(x => isObj(x) ? x.source_id : undefined), dup = ids.filter((id, i) => id !== undefined && ids.indexOf(id) !== i);
    if (dup.length) bad.push("Two pieces share the id " + [...new Set(dup)].join(", ") + ". Each piece needs its own.");
  }
  if (Array.isArray(o.pieces) && o.pieces.length <= 200) o.pieces.forEach((x, i) => {
    const at = isObj(x) && typeof x.title === "string" ? x.title : "Piece " + (i + 1);
    if (!isObj(x)) { bad.push(at + " is not a piece."); return; }
    if (!/^[a-z0-9-]{1,80}$/.test(x.source_id || "")) bad.push(at + " has no valid id.");
    if (!str(x.title, 200, 1)) bad.push(at + " needs a title of 200 characters or fewer.");
    if (!isHttps(x.url)) bad.push(at + " does not have a secure (https) address.");
    if (!["paper", "repo", "tool", "model", "dataset", "project", "guide"].includes(x.kind)) bad.push(at + " has an unknown kind.");
    if (!ROLE_IDS.includes(x.role)) bad.push(at + " has an unknown role.");
    for (const k of ["license", "org"]) if (x[k] != null && !str(x[k], 200)) bad.push(at + ": " + k + " is too long.");
    if (x.facts != null) {
      const f = x.facts, allow = { openness: ["open-source", "open-weights", "open-access", "closed", "unknown"], cost: ["free", "freemium", "paid", "unknown"], runs_locally: ["yes", "partly", "no", "n/a", "unknown"] };
      if (!isObj(f) || Object.entries(allow).some(([k, v]) => f[k] != null && !v.includes(f[k]))) bad.push(at + " has facts this workbench does not recognise.");
    }
    if (x.verification != null && (!isObj(x.verification) || !["ok", "moved", "dead", "unverified"].includes(x.verification.status) || (x.verification.date != null && !day.test(x.verification.date)))) bad.push(at + " has an unreadable link check.");
    if (x.notes != null && !str(x.notes, 2000)) bad.push("Your note on " + at + " is longer than 2,000 characters.");
  });
  if (o.gaps != null && (!Array.isArray(o.gaps) || o.gaps.length > 50 || o.gaps.some(g => !isObj(g) || !str(g.why, 1000, 1) || (g.layer != null && !/^[a-z0-9-]{1,80}$/.test(g.layer)) || (g.gift != null && !/^[a-z0-9-]{1,80}$/.test(g.gift))))) bad.push("The list of missing parts is unreadable.");
  if (o.reasoning != null) {
    const q = o.reasoning;
    if (!isObj(q)) bad.push("The reasoning is unreadable.");
    else {
      if (q.irreducible_need != null && !str(q.irreducible_need, 1000)) bad.push("Your answer on what must exist is longer than 1,000 characters.");
      if (q.why != null && !str(q.why, 2000)) bad.push("Your answer on why is longer than 2,000 characters.");
      if (q.human_decision != null && !str(q.human_decision, 1000)) bad.push("Your answer on what a person decides is longer than 1,000 characters.");
      for (const k of ["inherited_assumptions", "non_negotiable_success", "open_questions"]) if (q[k] != null && !list(q[k])) bad.push("Keep each list answer to 20 lines of 1,000 characters or fewer.");
    }
  }
  if (o.source_brief_markdown != null && !str(o.source_brief_markdown, 65536)) bad.push("The written plan is too long to include.");
  const v = o.provenance;
  if (v != null && (!isObj(v) || !ts.test(v.exported_at || "") || typeof v.notes_included !== "boolean" || (v.library_items != null && !(Number.isInteger(v.library_items) && v.library_items >= 0)) || (v.library_checked_on != null && !day.test(v.library_checked_on)))) bad.push("The export record is unreadable.");
  return [...new Set(bad)];
}

// A safe file name from the build's name: lower-case letters, digits and dashes only.
export function handoffFilename(b) {
  const slug = String((b && b.name) || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return (slug || "build") + ".handoff.json";
}

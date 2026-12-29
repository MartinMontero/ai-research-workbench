// Checks data/items.json against data/meta.json. Run: node scripts/validate.mjs
// Exits with code 1 and lists every problem if anything is wrong.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "data");
const meta = JSON.parse(readFileSync(join(root, "meta.json"), "utf8"));
const raw = JSON.parse(readFileSync(join(root, "items.json"), "utf8"));
const items = raw.items || raw;
const layers = new Set(meta.layers.map(l => l.id));
const enums = { gift: meta.gift, kind: meta.kinds, openness: meta.openness, cost: meta.cost, maturity: meta.maturity, runsLocally: meta.runsLocally };
const problems = []; const ids = new Set(); const urls = new Map();
for (const [i, it] of items.entries()) {
  const at = `item ${i} (${it.id || "no id"})`;
  if (!it.id || !/^[a-z0-9-]+$/.test(it.id)) problems.push(`${at}: id must be lower-case letters, digits and dashes`);
  if (ids.has(it.id)) problems.push(`${at}: duplicate id`); ids.add(it.id);
  if (!it.title) problems.push(`${at}: missing title`);
  if (!it.summary) problems.push(`${at}: missing summary`);
  if (!/^https:\/\//.test(it.url || "")) problems.push(`${at}: url must start with https://`);
  else { const k = it.url.replace(/\/$/, "").toLowerCase(); if (urls.has(k)) problems.push(`${at}: same url as ${urls.get(k)}`); urls.set(k, it.id); }
  if (!layers.has(it.layer)) problems.push(`${at}: unknown layer "${it.layer}"`);
  for (const l of it.layers || []) if (!layers.has(l)) problems.push(`${at}: unknown secondary layer "${l}"`);
  for (const [f, allowed] of Object.entries(enums)) if (it[f] != null && !(it[f] in allowed)) problems.push(`${at}: ${f} "${it[f]}" not in meta.json`);
  if (it.foundVia && !/^https:\/\/(www\.linkedin\.com|github\.com|www\.anthropic\.com|bc-ai\.ca)\//.test(it.foundVia)) problems.push(`${at}: foundVia must be a linkedin.com, github.com, anthropic.com or bc-ai.ca address`);
  if (!Array.isArray(it.tags) || !it.tags.length) problems.push(`${at}: needs at least one tag`);
  if (!it.gift) problems.push(`${at}: missing gift`);
  if (!it.check || !["ok", "moved", "dead", "unverified"].includes(it.check.status)) problems.push(`${at}: check.status must be ok, moved, dead or unverified`);
}
for (const it of items) for (const r of it.related || []) if (!ids.has(r)) problems.push(`item ${it.id}: related id "${r}" does not exist`);
for (const p of meta.patterns || []) for (const r of p.items || []) if (!ids.has(r)) problems.push(`pattern "${p.title}": item "${r}" does not exist`);
const guide = JSON.parse(readFileSync(join(root, "guide.json"), "utf8"));
for (const l of layers) if (!guide.layers[l]?.short || !guide.layers[l]?.like) problems.push(`guide.json: layer "${l}" needs short and like`);
for (const p of meta.patterns) if (!guide.insights[p.title]?.hook || !(guide.insights[p.title].loop?.length > 2)) problems.push(`guide.json: insight "${p.title}" needs a hook and a loop`);
const steps = guide.walk.flatMap(c => c.steps.map(s => s.join(">"))).sort().join(), flows = meta.flows.map(f => f[0] + ">" + f[1]).sort().join();
if (steps !== flows) problems.push("guide.json: the walk must use every flow in meta.json exactly once");
for (const r of guide.recipes) for (const s of r.slots) {
  if (s.layer ? !layers.has(s.layer) : !(s.gift in meta.gift)) problems.push(`guide.json: recipe "${r.id}" has a slot with no valid layer or gift`);
  for (const id of s.items) if (!ids.has(id)) problems.push(`guide.json: recipe "${r.id}" uses unknown item "${id}"`);
}
const depth = JSON.parse(readFileSync(join(root, "depth.json"), "utf8"));
for (const l of layers) for (const k of ["how", "decide", "ask", "words"]) if (!depth.layers[l]?.[k]?.length) problems.push(`depth.json: layer "${l}" needs ${k}`);
for (const f of meta.flows) if (!depth.flows[f[0] + ">" + f[1]]) problems.push(`depth.json: link "${f[0]}>${f[1]}" needs a reason`);
for (const r of guide.recipes) if (!depth.recipes[r.id]?.how || !depth.recipes[r.id]?.watch) problems.push(`depth.json: starting point "${r.id}" needs how and watch`);
for (const g of ["openness", "maturity", "runsLocally"]) for (const k in meta[g]) if (!depth.labels[g][k]) problems.push(`depth.json: label "${g}.${k}" needs a meaning`);
// Every suggested piece must be one WeCan can check, so the suggestions equal the list WeCan tests its Catalog against.
const { starting_points: agreed } = JSON.parse(readFileSync(join(root, "..", "..", "spec", "handoff", "fixtures", "starting-points.json"), "utf8"));
const { roleFor, ROLES } = await import(pathToFileURL(join(root, "..", "js", "handoff.js")).href);
const byId = Object.fromEntries(items.map(it => [it.id, it]));
for (const it of items) if (it.role != null && !ROLES.some(r => r[0] === it.role)) problems.push(`item ${it.id}: unknown role "${it.role}"`);
if (agreed.map(a => a.id).join() !== guide.recipes.map(r => r.id).join()) problems.push("guide.json: the starting points differ from spec/handoff/fixtures/starting-points.json");
for (const a of agreed) {
  const here = [...new Set((guide.recipes.find(r => r.id === a.id)?.slots || []).flatMap(s => s.items))].map(id => byId[id]).filter(Boolean).map(it => [it.id, it.title, it.url, it.kind, roleFor(it)].join(" | "));
  const there = a.pieces.map(p => [p.source_id, p.title, p.url, p.kind, p.role].join(" | "));
  for (const x of here) if (!there.includes(x)) problems.push(`guide.json: starting point "${a.id}" suggests a piece WeCan does not test: ${x}`);
  for (const x of there) if (!here.includes(x)) problems.push(`guide.json: starting point "${a.id}" is missing a piece WeCan tests: ${x}`);
  if (here.join("\n") !== there.join("\n") && here.length === there.length && here.every(x => there.includes(x))) problems.push(`guide.json: starting point "${a.id}" lists its pieces in a different order from WeCan's list`);
}
const choices = JSON.parse(readFileSync(join(root, "choices.json"), "utf8"));
for (const p of choices.parts) {
  for (const k of ["title", "short", "text", "points", "ask", "sources"]) if (!p[k]?.length) problems.push(`choices.json: "${p.id}" needs ${k}`);
  for (const r of p.table.rows) if (r.length !== p.table.head.length) problems.push(`choices.json: "${p.id}" row "${r[0]}" has the wrong number of cells`);
  for (const id of p.items) if (!ids.has(id)) problems.push(`choices.json: "${p.id}" uses unknown item "${id}"`);
  for (const [, u] of p.sources) if (!/^https:\/\//.test(u)) problems.push(`choices.json: "${p.id}" source must start with https://`);
}
// Start reshapes two passages by their sentences, using the same code as the site. These do not block a deploy:
// the page still shows the text, only in a plainer layout, so they are warnings.
const { firstSentence, stepsFrom } = await import(pathToFileURL(join(root, "..", "js", "text.js")).href);
const warnings = [];
const asksSteps = stepsFrom(depth.roles?.asks);
if (!asksSteps) warnings.push('depth.json roles.asks no longer reads as "intro. Lead-in: one, two, and three." Start will show it as a plain paragraph instead of numbered steps.');
for (const g of Object.keys(meta.giftText || {})) if (!firstSentence(meta.giftText[g].text)[1]) warnings.push(`meta.json giftText.${g} has one sentence, so Start shows it with no "Why it matters" row.`);
if (warnings.length) console.warn(warnings.map(w => "WARNING: " + w).join("\n"));
else console.log(`OK: Start's staff-engineer passage reads as ${asksSteps.steps.length} steps.`);
if (problems.length) { console.error(problems.join("\n")); console.error(`\n${problems.length} problem(s) in ${items.length} items.`); process.exit(1); }
console.log(`OK: ${items.length} items, ${(meta.patterns || []).length} patterns.`);

// Checks the handoff to WeCan. Run: node scripts/validate-handoff.mjs (part of npm run check)
// 1. The copy of the contract in spec/handoff/ is unedited: the schema matches its recorded checksum.
// 2. public/js/handoff.js accepts and rejects every contract fixture as spec/handoff/fixtures/index.json says.
// 3. A handoff built from a real starting point in this library passes both this site's check and the schema,
//    keeps notes and reflections out unless asked, and never lists a paper or guide as something to install.
// Pass --write <file> to save that generated handoff, for example as a fixture in the contract repository.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const spec = join(root, "spec", "handoff"), data = join(root, "public", "data");
const imp = f => import(pathToFileURL(f).href);
const { toHandoff, validateHandoff, handoffFilename, roleFor } = await imp(join(root, "public", "js", "handoff.js"));
const { validate, consumerLimits } = await imp(join(spec, "scripts", "validator.mjs"));
const { D, gaps } = await imp(join(root, "public", "js", "core.js"));
const problems = [];

const schemaText = readFileSync(join(spec, "schema", "aiw.handoff-1.0.schema.json"), "utf8"), schema = JSON.parse(schemaText);
const want = readFileSync(join(spec, "schema", "SHA256SUMS"), "utf8").split(/\s+/)[0];
if (createHash("sha256").update(schemaText).digest("hex") !== want) problems.push("spec/handoff: the schema copy has been edited; it no longer matches SHA256SUMS");

const { fixtures } = JSON.parse(readFileSync(join(spec, "fixtures", "index.json"), "utf8"));
for (const f of fixtures) {
  const text = readFileSync(join(spec, "fixtures", f.file), "utf8");
  let errs = consumerLimits(text);
  if (!errs.length) errs = validateHandoff(JSON.parse(text));
  if ((errs.length === 0) !== f.valid) problems.push(`fixture ${f.file}: expected ${f.valid ? "valid" : "invalid"}, handoff.js said ${errs.length ? errs.join(" ") : "valid"}`);
}

// A build from the first starting point, one piece per question, with a note on every piece.
const read = f => JSON.parse(readFileSync(join(data, f), "utf8"));
const raw = read("items.json");
Object.assign(D, { meta: read("meta.json"), guide: read("guide.json"), items: raw.items || raw });
D.items.forEach(it => { D.byId[it.id] = it; });
const r = D.guide.recipes[0], ids = [...new Set(r.slots.map(s => s.items[0]))];
const board = { name: r.title, goal: r.goal, items: ids, notes: Object.fromEntries(ids.map(id => [id, "My private note on " + id])), rules: { local: true, open: true, free: false }, good: "My neighbour can use it without help.", decision: "A person approves anything before it is sent.", created: "2026-12-24" };
const ctx = { byId: D.byId, gaps: gaps(board), libraryItems: D.items.length, checkedOn: D.meta.checkedOn, now: new Date("2026-12-24T12:00:00Z"), id: "5c0ffee0-1234-4abc-8def-0123456789ab" };
const draft = { answers: { irreducible_need: "A private place to ask questions about my own files.", non_negotiable_success: "Nothing leaves my computer\nEvery answer names its source" }, open: { why: true }, roles: {} };
const without = toHandoff(board, { ...ctx, draft, includeNotes: false, markdown: "# " + board.name }), withNotes = toHandoff(board, { ...ctx, draft, includeNotes: true });
for (const [name, h] of [["without notes", without], ["with notes", withNotes]]) {
  const mine = validateHandoff(h), theirs = validate(schema, h), limits = consumerLimits(JSON.stringify(h));
  if (mine.length) problems.push(`generated handoff (${name}) fails handoff.js: ${mine.join(" ")}`);
  if (theirs.length) problems.push(`generated handoff (${name}) fails the schema: ${theirs.join("; ")}`);
  if (limits.length) problems.push(`generated handoff (${name}) breaks a consumer limit: ${limits.join("; ")}`);
}
if (JSON.stringify(without).includes("My private note")) problems.push("notes leaked into a handoff exported without notes");
if (without.provenance.notes_included !== false || withNotes.provenance.notes_included !== true) problems.push("provenance.notes_included does not match the export choice");
if (!withNotes.pieces.some(p => p.notes)) problems.push("notes are missing from a handoff exported with notes");
if (without.pieces.length !== ids.length) problems.push(`expected ${ids.length} pieces in the generated handoff, got ${without.pieces.length}`);
for (const p of without.pieces) if (["paper", "guide", "project"].includes(p.kind) && p.role !== "reference") problems.push(`${p.source_id} is a ${p.kind} but was given role ${p.role}`);
if (!(without.reasoning?.open_questions || []).some(q => q.startsWith("Not decided yet:"))) problems.push("a question left open did not carry forward as an open question");
if (without.reasoning?.why) problems.push("an answer marked open was still exported");
if (roleFor("paper") !== "reference" || roleFor("repo") !== "dependency") problems.push("roleFor gives the wrong default role");
if (handoffFilename({ name: "../../Café: plan" }) !== "cafe-plan.handoff.json") problems.push(`handoffFilename made "${handoffFilename({ name: "../../Café: plan" })}"`);

const at = process.argv.indexOf("--write");
if (at > 0 && process.argv[at + 1]) writeFileSync(process.argv[at + 1], JSON.stringify(without, null, 2) + "\n");
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log(`OK: handoff contract copy is current; ${fixtures.length} fixtures behave as expected; a build of ${without.pieces.length} pieces from "${r.title}" exports cleanly with and without notes.`);

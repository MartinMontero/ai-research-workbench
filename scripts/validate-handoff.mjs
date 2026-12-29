// Checks the handoff to WeCan. Run: node scripts/validate-handoff.mjs (part of npm run check)
// 1. The copy of the contract in spec/handoff/ is unedited: the schema matches its recorded checksum.
// 2. public/js/handoff.js accepts and rejects every contract fixture as spec/handoff/fixtures/index.json says.
// 3. Handoff drafts belong to one build: two builds with the same name never share one, a rename keeps it,
//    a delete removes it, and drafts saved under the early "date|name" key move only when exactly one build matches.
// 4. A handoff built from a real starting point in this library passes both this site's check and the schema,
//    keeps notes and reflections out unless asked, and never lists a paper or guide as something to install.
// 5. A plan put in a link for WeCan comes back the same without the written plan. A plan with notes, or one too big, gets no link.
// Pass --write <file> to save that generated handoff, for example as a fixture in the contract repository.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { inflateRawSync } from "node:zlib";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const spec = join(root, "spec", "handoff"), data = join(root, "public", "data");
const imp = f => import(pathToFileURL(f).href);
// core.js keeps state in localStorage and announces saves with dispatchEvent; stand both in for this check.
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); }, removeItem: k => { store.delete(k); } };
globalThis.dispatchEvent = () => true;
const { toHandoff, validateHandoff, handoffFilename, roleFor } = await imp(join(root, "public", "js", "handoff.js"));
const { planLink } = await imp(join(root, "public", "js", "handoff-link.js"));
const { validate, consumerLimits } = await imp(join(spec, "scripts", "validator.mjs"));
const { D, gaps, wb, saveWb, newBoard, handoffDraft, saveHandoffDraft, deleteHandoffDraft, handoffDrafts } = await imp(join(root, "public", "js", "core.js"));
const problems = [];

const schemaText = readFileSync(join(spec, "schema", "aiw.handoff-1.0.schema.json"), "utf8"), schema = JSON.parse(schemaText);
const want = readFileSync(join(spec, "schema", "SHA256SUMS"), "utf8").split(/\s+/)[0];
if (createHash("sha256").update(schemaText).digest("hex") !== want) problems.push("spec/handoff: the schema copy has been edited; it no longer matches SHA256SUMS");

const { fixtures } = JSON.parse(readFileSync(join(spec, "fixtures", "index.json"), "utf8"));
for (const f of fixtures) {
  const text = readFileSync(join(spec, "fixtures", f.file), "utf8");
  // handoff.js must reach the contract's verdict on its own, without the contract's validator in front of it.
  const mine = validateHandoff(JSON.parse(text)), theirs = consumerLimits(text);
  if (!theirs.length) theirs.push(...validate(schema, JSON.parse(text)));
  if ((mine.length === 0) !== f.valid) problems.push(`fixture ${f.file}: expected ${f.valid ? "valid" : "invalid"}, handoff.js said ${mine.length ? mine.join(" ") : "valid"}`);
  if ((theirs.length === 0) !== f.valid) problems.push(`fixture ${f.file}: expected ${f.valid ? "valid" : "invalid"}, the contract validator said ${theirs.length ? theirs.join("; ") : "valid"}`);
}

// Drafts follow the build, not its name.
{
  const w = wb(); w.boards = [newBoard("New build"), newBoard("New build")]; saveWb(w);
  const [a, b] = wb().boards;
  if (!a.id || a.id === b.id) problems.push("two new builds did not get two different ids");
  saveHandoffDraft(a, { answers: { why: "Private reasoning for build A" }, open: {}, roles: {} });
  if (handoffDraft(wb().boards[1]).answers.why) problems.push("a build named like another read the other build's handoff draft");
  const x = wb(); x.boards[0].name = "Renamed build"; saveWb(x);
  if (handoffDraft(wb().boards[0]).answers.why !== "Private reasoning for build A") problems.push("renaming a build lost its handoff draft");
  if (wb().boards[0].id !== a.id) problems.push("a build's id changed between reads");
  deleteHandoffDraft(a.id);
  if (a.id in handoffDrafts()) problems.push("deleting a build left its handoff draft behind");
  // Builds saved before ids existed, with drafts under the early "date|name" key.
  store.set("airw.workbench.v1", JSON.stringify({ current: 0, boards: [
    { name: "Solo", created: "2026-12-24", items: [], notes: {}, rules: {} },
    { name: "Twin", created: "2026-12-24", items: [], notes: {}, rules: {} },
    { name: "Twin", created: "2026-12-24", items: [], notes: {}, rules: {} }] }));
  store.set("airw.handoff.v1", JSON.stringify({ "2026-12-24|Solo": { answers: { why: "solo" } }, "2026-12-24|Twin": { answers: { why: "twin" } } }));
  const m = wb().boards, drafts = handoffDrafts();
  if (new Set(m.map(b => b.id)).size !== 3) problems.push("older builds did not each get their own id");
  if (handoffDraft(m[0]).answers.why !== "solo") problems.push("an older draft with exactly one matching build was not kept");
  if (handoffDraft(m[1]).answers.why || handoffDraft(m[2]).answers.why) problems.push("an older draft shared by two same-named builds was given to one of them");
  if (Object.keys(drafts).some(k => k.includes("|"))) problems.push("older draft keys were left behind after moving to ids");
  if (wb().boards[0].id !== m[0].id) problems.push("ids given to older builds were not saved");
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
if (roleFor({ kind: "paper" }) !== "reference" || roleFor({ kind: "tool" }) !== "dependency") problems.push("roleFor gives the wrong default role");
if (roleFor({ kind: "tool", role: "reference" }) !== "reference") problems.push("roleFor ignores the role an item carries");
if (handoffFilename({ name: "../../Café: plan" }) !== "cafe-plan.handoff.json") problems.push(`handoffFilename made "${handoffFilename({ name: "../../Café: plan" })}"`);

// The link to WeCan.
{
  const start = "https://wecanjustbuildthings.dev/build/#plan=1.", open = u => JSON.parse(inflateRawSync(Buffer.from(u.slice(start.length), "base64url")).toString("utf8"));
  const accented = structuredClone(without);
  accented.project.goal = "Ayudar a mis vecinos · مساعدة جيراني · 🔥";
  for (const [name, h] of [["starting point", without], ["accented", accented]]) {
    const link = await planLink(h), { source_brief_markdown, ...rest } = h;
    if (!link || !link.startsWith(start)) { problems.push(`${name}: planLink gave ${link && link.slice(0, 60)}`); continue; }
    if (!/^[A-Za-z0-9_-]+$/.test(link.slice(start.length))) problems.push(`${name}: the link holds characters that are not base64url`);
    if (JSON.stringify(open(link)) !== JSON.stringify(rest)) problems.push(`${name}: the plan in the link is not the same plan without the written plan`);
  }
  if (!without.source_brief_markdown) problems.push("the test plan has no written plan, so the link check proves nothing");
  if (await planLink(withNotes) !== null) problems.push("a plan with notes was put in a link");
  if (await planLink({ ...without, provenance: { ...without.provenance, notes_included: true } }) !== null) problems.push("a plan marked as holding notes was put in a link");
  // Random text does not compress, so this one is well over the limit.
  const big = structuredClone(without);
  big.reasoning = { ...big.reasoning, open_questions: Array.from({ length: 20 }, () => Array.from({ length: 30 }, () => crypto.randomUUID()).join("").slice(0, 1000)) };
  if (await planLink(big) !== null) problems.push("a plan over 16,000 characters was put in a link");
  const kept = globalThis.CompressionStream;
  globalThis.CompressionStream = class { constructor() { throw new TypeError("Unsupported"); } };
  if (await planLink(without) !== null) problems.push("a browser that cannot compress did not fall back to a file");
  globalThis.CompressionStream = kept;
}

const at = process.argv.indexOf("--write");
if (at > 0 && process.argv[at + 1]) writeFileSync(process.argv[at + 1], JSON.stringify(without, null, 2) + "\n");
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log(`OK: handoff contract copy is current; ${fixtures.length} fixtures behave as expected; a build of ${without.pieces.length} pieces from "${r.title}" exports cleanly with and without notes.`);

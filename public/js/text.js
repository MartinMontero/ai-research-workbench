// Plain-text helpers with no page or data dependencies, so scripts/validate.mjs can run the same code the site does.

// Words that end in a full stop without ending the sentence. Kept short on purpose: "etc.", "no." and "Inc." often do end
// a sentence, so they are left out and a split there is the safer mistake.
const ABBREV = /(?:\b(?:e\.g|i\.e|vs|cf|approx|incl|mr|mrs|ms|dr|st|fig|vol|al)|(?:^|\s)[A-Z])\.\s*$/i;
const seg = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("en", { granularity: "sentence" }) : null;

// Sentences, using the browser's own sentence rules where it has them. Either way a full stop with no space after it,
// as in 2.0 or fire.wecanjustbuildthings.dev, never splits, and a split after one of the words above is undone.
export function sentences(text) {
  const t = String(text || "").trim();
  if (!t) return [];
  const raw = seg ? [...seg.segment(t)].map(s => s.segment) : t.split(/(?<=[.!?]["'”’)\]]*\s+)(?=["'“‘(\[]?[A-Z0-9])/);
  const out = [];
  for (const piece of raw) {
    if (out.length && ABBREV.test(out[out.length - 1])) out[out.length - 1] += piece;
    else out.push(piece);
  }
  return out.map(s => s.trim()).filter(Boolean);
}

// The first sentence of a passage, and the rest. The rest is "" when there is only one sentence, so callers can leave out
// anything that would only hold it, such as an empty "Why it matters" row.
export function firstSentence(text) {
  const all = sentences(text);
  return all.length ? [all[0], all.slice(1).join(" ")] : ["", ""];
}

// "Intro. More intro. Lead-in: one, two, three, and four." becomes the intro, the lead-in and the steps.
// Returns null when the passage does not have that shape, and Start then shows it as a plain paragraph.
export function stepsFrom(text) {
  const all = sentences(text), last = all[all.length - 1] || "", m = /^(.+?:)\s+(.+?)\.?$/.exec(last);
  if (all.length < 2 || !m) return null;
  const steps = m[2].split(/,\s+(?:and\s+)?|\s+and\s+(?=[^,]*$)/).map(s => s.trim()).filter(Boolean).map(s => s.charAt(0).toUpperCase() + s.slice(1));
  return steps.length >= 2 ? { intro: all.slice(0, -1).join(" "), lead: m[1], steps } : null;
}

// Start and About.
import { D, el, icon, btn, disclose, wb, saveWb, newBoard, pieces, snack, plural } from "./core.js";
import { partnerArt } from "./art.js";
import { choiceLinks } from "./choices.js";
import { storyLead, giftSpread, howRead, figures, renderStory } from "./story.js";
import { WECAN_BUILD } from "./handoff-link.js";
import { firstSentence, stepsFrom } from "./text.js";

export const STEPS = [["goal", "Goal"], ["rules", "Rules"], ["pieces", "Pieces"], ["check", "Check"], ["take", "Take it"]];

export function startRecipe(r) {
  const w = wb(), cur = w.boards[w.current];
  // Reuse the board only if nothing has been put in it yet.
  if (cur.items.length || cur.goal || cur.recipe) { w.boards.push(newBoard(r.title)); w.current = w.boards.length - 1; }
  const b = w.boards[w.current];
  Object.assign(b, { name: r.title, goal: r.goal, recipe: r.id, rules: { ...r.rules }, step: "rules" });
  saveWb(w);
  location.hash = "build/rules";
}
export const recipeTiles = () => el("ul", { role: "list", class: "goals" }, D.guide.recipes.map(r => el("li", null,
  el("button", { type: "button", class: "goal", onclick: () => startRecipe(r) }, icon(r.icon), el("strong", { text: r.title }), el("span", { text: r.line })))));

// Who does what. Shown on Start and About, because everything else here depends on it.
export function roles(h = "h3") {
  const r = D.depth.roles, side = (name, role, ic, rows, cls) => el("div", { class: "panel role " + cls }, el(h, null, icon(ic), el("span", { text: name }), el("span", { class: "hint", text: role })),
    el("dl", null, rows.map(([t, d]) => el("div", null, el("dt", { text: t }), el("dd", { text: d })))));
  return [el("div", { class: "pairing" }, side("You", "Architect and staff engineer", "interface", r.you, "you"), side("AI", "Developer", "agents", r.ai, "ai")),
    asks(r.asks), el("p", { class: "note prose" }, icon("alert"), el("span", { text: r.limit }))];
}
// "...as a staff engineer would: give clear direction, break it into small steps, ... and ask why." becomes a short numbered list.
// If the sentence is ever rewritten without that shape, it is shown as a plain paragraph, and npm run check warns about it.
function asks(text) {
  const s = stepsFrom(text);
  if (!s) return el("p", { class: "prose", text });
  return el("div", { class: "callout" },
    el("p", { text: s.intro }),
    el("p", { class: "callout-lead", text: s.lead }),
    el("ol", { class: "steps-list", role: "list" }, s.steps.map(t => el("li", { text: t }))));
}

export function renderStart(root) {
  const b = wb().boards[wb().current], busy = b.goal || b.items.length;
  const step = STEPS.find(s => s[0] === b.step) || STEPS[0], f = figures();
  // One numbered step: the first sentence at body size, any second sentence in the quieter tier, then the takeaway.
  const does = (n, ic, title, text, get, href, link) => {
    const [lead, more] = firstSentence(text);
    return el("li", { class: "panel does" }, el("span", { class: "step-num", "aria-hidden": "true", text: n }), el("h3", null, icon(ic), title), el("p", { text: lead }), more ? el("p", { class: "meta", text: more }) : null,
      el("p", { class: "get" }, el("strong", { text: "You leave with: " }), get), btn("text", link, null, { href, after: "next" }));
  };
  root.append(
    el("section", { class: "hero" },
      el("div", { class: "hero-text" },
        el("p", { class: "kicker", text: "A library and a workbench for building with AI" }),
        el("h1", { tabindex: -1 }, el("span", { text: "You are the architect." }), " ", el("span", { text: "AI is the developer." })),
        el("p", { class: "standfirst", text: "Building software used to belong to people who could code. Now it belongs to anyone who can think a problem through." }),
        el("div", { class: "hero-beats" },
          el("p", { class: "hero-body", text: "This workbench helps you do that thinking, then gives your AI a plan it can build from." }),
          el("div", null,
            el("p", { class: "hero-body" }, "Behind it are ", el("strong", { text: f.total + " AI tools, models, papers and guides" }), " to choose from and learn from."),
            el("p", { class: "meta", text: (f.found + f.moved) + " were traced to their source. The other " + f.unsure + " are marked unconfirmed." })),
          el("p", { class: "hero-body" }, el("strong", { text: "You are the architect and staff engineer." }), " Your agents write the code. You bring the purpose, the taste and the judgment: what to build, who it is for, what good looks like, and what must never be handed over.")),
        el("div", { class: "row" },
          busy ? btn("filled", "Continue my build", null, { href: "#build/" + step[0], after: "next" }) : btn("filled", "Start building", null, { href: "#build/goal", after: "next" }),
          btn("text", "First, show me how AI works", null, { href: "#learn" })),
        busy ? el("p", { class: "hint", text: b.name + ": " + plural(pieces(b).length, "piece") + ", at " + step[1] }) : null),
      el("figure", { class: "hero-side" }, partnerArt(), el("figcaption", { class: "hint", text: "Your mind and will are the source. Each turn of this loop makes the result more yours." }))),
    storyLead(),
    el("section", null, el("h2", { text: "What this site helps you do" }),
      el("ol", { class: "trio", role: "list" },
        does(1, "learn", "Understand", "See the eleven parts of an AI system, how each one works, and where builds break. Then read nineteen insights from the whole collection: what keeps happening, why, where a small push helps, and what could go wrong.", "enough of the mechanics to question what an AI tells you.", "#learn", "Learn how it works"),
        does(2, "judgment", "Judge", "Compare items by what they give people, how open they are, what they cost, where they run and how finished they are. Each one shows what was checked, when, and what could not be confirmed.", "reasons for choosing a piece, and reasons for refusing one.", "#explore", "Explore " + D.items.length + " items"),
        does(3, "build", "Build", "Go from a goal to a plan: your rules, your standard for good, the pieces, the gaps between them, and the decision only a person may make.", "a brief that tells your AI developer what to build and how to work with you.", "#build/goal", "Plan a build")),
      el("p", { class: "prose" }, "When your plan is ready, WeCan Just Build Things checks every piece and turns it into a blueprint. ", el("a", { href: WECAN_BUILD, text: "Check and blueprint your plan at WeCan" }), ".")),
    el("section", { class: "reading" }, howRead("h2"), giftSpread("h3", true)),
    el("section", null, el("h2", { text: "Who does what" }), roles()),
    el("section", null, el("h2", { text: "Open, local, free, paid: know what you are choosing" }), el("p", { class: "prose", text: "Before you pick a tool, look at four differences. They decide what your AI can reach, what it costs, who sees your work and how much of it you control." }), choiceLinks()),
    el("section", null, el("h2", { text: "What would you like to build?" }), el("p", { class: "prose", text: "Each starting point comes with a goal, rules, suggested pieces and an explanation of how they work together. Change any of it." }), recipeTiles()));
}
export const renderAbout = root => renderStory(root, [
  disclose("Who does what: you and the AI", roles(), { icon: "interface" }),
  disclose("Your privacy", [el("p", { text: "The site makes no requests to any other server. Your builds, notes and answers are stored only in this browser. They leave it only when you save a file or send a plan to WeCan." }), btn("tonal", "Download everything I saved", () => exportAll(), { icon: "download" })], { icon: "closed" })]);
function exportAll() {
  import("./core.js").then(({ download, progress, handoffDrafts }) => { download("my-ai-workbench.json", JSON.stringify({ boards: wb().boards, progress: progress(), handoffDrafts: handoffDrafts() }, null, 2), "application/json"); snack("Saved to your downloads"); });
}

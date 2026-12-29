# Augmented Intelligence & Promethean Workbench

A plain-language library and planning workbench for people who build by directing AI agents, as the architect and staff engineer.

**Open the live workbench:** [fire.wecanjustbuildthings.dev](https://fire.wecanjustbuildthings.dev)  
*Free to use. No account, no API key, and no software to install.*

![The Start page of the Augmented Intelligence and Promethean Workbench, showing the opening orientation, role breakdown, and six starting goals](fire-start-screenshot.jpg)

---

## Why This Exists

Most AI resources are either written for machine-learning engineers or buried in marketing hype. If you have a real problem to solve and want to direct AI agents to build it, you need clear mental models, trustworthy references, and a structured way to hand off what you want built.

This workbench is built around a straightforward division of labor:

* **You are the architect and staff engineer.** You hold the purpose, the taste, and the judgment.
* **AI is the developer.** It writes, runs, tests, and explains the code.

Behind the interface sits a curated library of **2,063 AI papers, tools, models, datasets, and guides**, each carrying a dated record showing when its source link was last verified.

---

## How to Use the Workbench

The site is organized as a five-part journey. You can move through it in order or jump straight to the view you need.

### 1. Start — Get your bearings
A quick orientation to what the workbench is, how the human-and-AI roles split, and six concrete goals you can pick to jump straight into building.

### 2. Story — Understand the framework
An illustrated, chapter-by-chapter read explaining why the library exists, how its three core themes (*fire*, *training*, and *judgment*) fit together, and how to read the collection. All collection counts calculate live from the underlying data.

### 3. Learn — Build your mental model
Plain-English reference material designed to help you make informed decisions before you prompt:
* **System Map:** A guided tour and deeper reading of the eleven parts of an AI system.
* **Four Practical Choices:** Clear trade-offs on open source vs. open weights, local vs. cloud, free vs. paid, and chat interfaces vs. local harnesses.
* **Eighteen Insights & Practice:** Core engineering ideas drawn as visual loops, followed by a five-question practice round and the collection in numbers.

### 4. Explore — Search the library
Search and filter all 2,063 items without getting buried in jargon. Every item opens to a plain, short summary first; its source-check status, license, links, and related concepts sit one tap deeper.

### 5. Build — Leave with a working brief
A five-step guided workspace (**Goal → Rules → Pieces → Check → Take it**) that maps your plan against the eleven-part system diagram to flag anything you may have overlooked. When you finish, export a clean brief ready to paste into an AI assistant, a Markdown plan, a local backup file, or send the plan to [WeCan Just Build Things](https://wecanjustbuildthings.dev), where it is checked against a verified catalog and its policy. The plan travels inside a link or in a file you save; nothing is uploaded. See [docs/HANDOFF.md](docs/HANDOFF.md).

---

## Private and Lightweight by Design

* **Your work stays on your device.** Saved builds, notes, and practice answers live in your browser—nothing is uploaded to a remote database.
* **No tracking or third-party servers.** The workbench is a self-contained static site (HTML, CSS, JavaScript, and five JSON data files) hosted on Cloudflare Workers.
* **Built for comfortable reading.** Automatically adapts to your device's light or dark theme, supports full keyboard navigation, and meets WCAG 2.2 AA accessibility standards across desktop, tablet, and phone screens.

---

## Running or Deploying Your Own Copy

The site needs nothing installed. If you want to run a local copy, customize the library, or deploy your own version to Cloudflare Workers (free static-asset tier), you will need [Node.js 20 or newer](https://nodejs.org/).

```bash
# 1. Verify that all 2,063 library records and formatting checks pass
npm run check

# 2. Preview the site locally at http://localhost:8787
npx wrangler dev
```

To publish your own copy to Cloudflare Workers, change `"name"` in `wrangler.jsonc` first, then run:

```bash
npx wrangler login
npm run deploy
```

> **Tip:** If you want to customize the library or layout without editing files by hand, open this repository in an AI coding assistant—the project includes data validation checks (`npm run check`) and self-contained files designed for safe, assisted edits.

---

<details>
<summary><strong>For Contributors &amp; AI Assistants: Project Files, Design Rules, and Data Schema</strong></summary>

### Project Structure

```text
public/index.html        Page shell
public/tokens.css        Design tokens (the only place raw colors and sizes live)
public/app.css           Shared components and layout primitives
public/js/main.js        Navigation and mobile bar clearance
public/js/text.js        Shared sentence splitting and prose-list helpers
public/js/story.js       Feature story and illustrations
public/js/core.js        Shared helpers, data loading, saved state, dialogs
public/js/art.js         Visualizations: system map, gifts, loops, bars
public/js/start.js       Start view (plus learn.js, choices.js, explore.js, build.js, item.js)
public/js/handoff.js     The handoff file for WeCan: build it from a plan and check it (no page or network access)
public/js/handoff-link.js  The link that carries a plan to WeCan (no page or network access)
public/js/icons.js       Lucide icons (ISC license)
public/data/items.json   The 2,063-item library
public/data/meta.json    Layers, cross-layer links, labels, and insights
public/data/guide.json   Plain-language labels, tour, starting points, loop diagrams
public/data/depth.json   How each part works, human decisions, and prompts to ask an AI
public/data/choices.json The four choices: prose, tables, and dated sources
public/logo.svg          Promethean fire mark (favicon.svg for small sizes)
public/llms.txt          Plain-text summary for AI tools
scripts/validate.mjs     Pre-deploy data and prose-parsing validator
scripts/validate-handoff.mjs  Checks the handoff against its contract (part of npm run check)
spec/handoff/            Copy of the aiw.handoff/1.0 contract (CC0); do not edit here
docs/HANDOFF.md          What the handoff file holds, what WeCan does with it, and what it does not do
wrangler.jsonc           Cloudflare Workers static-asset config
```

### Design & Accessibility Rules
* **Tokens:** Material 3 color tokens generated from seed `#23395B` with restrained spacing and typography. Never hardcode raw colors or sizes inside components—define them in `public/tokens.css`.
* **Restraint:** Keep one filled primary button per view. Navigation renders as a bottom bar under `600px` and a side rail at `600px` and wider.
* **Accessibility:** Maintain WCAG 2.2 AA contrast in light and dark modes, `200%` text-zoom reflow without horizontal overflow, and full keyboard navigation.

### Adding or Correcting Library Items
Edit `public/data/items.json`. Every entry requires:
* `id`, `title`, `kind`, `url`, `layer`, `tags`, `summary`
* `gift`: `"fire"`, `"training"`, or `"judgment"`
* `role` (optional): how the item counts in a WeCan plan, when its kind gives the wrong answer. A website with nothing to install is `"reference"`.
* `check`: `{ "status": "ok" | "moved" | "dead" | "unverified", "date": "YYYY-MM-DD" }`

Allowed values for `kind`, `openness`, `cost`, `maturity`, and `runsLocally` are defined in `public/data/meta.json`. If you rename an insight in `meta.json`, update its matching entry in `public/data/guide.json`. Because pricing plans and tool figures age over time, recheck `public/data/choices.json` periodically and update its `"checked"` date. The pieces each starting point suggests must match `spec/handoff/fixtures/starting-points.json`, the list WeCan tests its catalog against. Change that list at WeCan first. Always run `npm run check` before deploying.

</details>

---

## License

Released under the [MIT License](LICENSE).

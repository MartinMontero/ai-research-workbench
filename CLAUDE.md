# CLAUDE.md — `ai-research-workbench` (`fire.wecanjustbuildthings.dev`)

## Core UX Principle: "Potential Ease"
This project is a static Cloudflare Workers workbench that turns complex AI workflows into approachable, practical guidance. Every view should look as effortless at first glance as the content feels once read:
- **Restage, do not gut substance:** Preserve full educational depth and the author's direct, practical voice. Reduce density through pacing, structure, and progressive disclosure rather than deleting nuance or rewriting prose into generic marketing copy.
- **Match density to view role:**
  - **Entry / orientation (`Start`):** Prioritize scannable beats, clear chapter breaks, compact leads, and expandable `.why` disclosures.
  - **Deep-read & workbench views (`Story`, `Learn` / `Choices`, `Explore`, `Build`):** Preserve full uncut descriptions and ensure prose width caps do not cramp multi-column panels, chips, inputs, or interactive tools.

## Architecture & Styling Guardrails
- **Vanilla, zero-dependency stack:** Use native HTML, CSS custom properties, and vanilla JS modules (`public/js/*.js`). Do not add external UI or CSS frameworks.
- **Single source of tokens (`public/tokens.css`):** Material 3 tokens seeded from `#23395B` live in `public/tokens.css`—the only place raw colors and sizes belong. Reuse existing tokens (`--measure-prose: 64ch`, `--measure-hero: 62ch`, `--leading-prose: 1.65`, lead sizing, section spacing, outline tokens) instead of inventing one-off values.
- **Navigation & button restraint:** Keep **one filled button per view**. Navigation switches between the bottom bar below `600px` and the side rail at `600px` and wider.
- **Reuse structural primitives (`public/app.css`):**
  - `.prose` for readable body copy measure and line height.
  - `.meta` for quiet secondary counts, caveats, and small print.
  - `.callout` and `.steps-list` for high-leverage rules of thumb and ordered multi-step takeaways.
  - `.why` (native `<details>` / `<summary>`) for secondary "why it matters" depth and edge cases.
- **Avoid "card soup":** Aim for 2–3 clear visual focal points per viewport height. Keep spacing *inside* grouped elements noticeably tighter than spacing *between* major sections, and use thin chapter rules or whitespace before reaching for extra bordered boxes.

## Prose-Splitting & Data Resilience
- **Use `public/js/text.js`:** Sentence splitting and prose-to-list transforms live in `public/js/text.js` (shared by the site and `npm run check`). Never write raw `.split('.')` or brittle inline regexes in view modules (`public/js/*.js`).
- **Safe boundaries & warnings:** Keep `Intl.Segmenter` with abbreviation/initial guards and single-sentence toggle suppression (never render an empty `<details>`). Respect `npm run check` warnings for `depth.json` `roles.asks` and gift-card sentence counts; if intentional copy changes trigger them, update the data/check deliberately rather than silencing the warning.

## Accessibility & Cross-Browser Baseline (WCAG 2.2 AA)
- **Contrast:** Maintain at least `4.5:1` contrast for normal and `.meta` muted text (`3:1` for interactive controls/boundaries) across light and `prefers-color-scheme: dark` modes.
- **Focus clearance:** Preserve dynamic mobile bottom-nav height measurement (`ResizeObserver`) so focused controls and page bottoms stay clear of wrapped navigation at `200%` text zoom.
- **Safari / WebKit semantics:**
  - Logical heading hierarchy (`h1`–`h6`) with no skipped levels.
  - Native `<details>`/`<summary>` or `<button>` with `aria-expanded` (no clickable `<div>` triggers); keep `summary::-webkit-details-marker { display: none; }` when hiding markers.
  - Add `role="list"` to any `<ol>` or `<ul>` styled with `list-style: none`.
- **Interaction & motion:** Visible `:focus-visible` outlines with breathing room, keyboard (`Tab`, `Enter`/`Space`) support, `>= 44x44` CSS px preferred tap targets (`24x24` minimum), and `@media (prefers-reduced-motion: reduce)` fallbacks.

## Verification Before Opening or Updating a PR
1. Run `npm run check` and `node --check` on every modified `public/js/*.js` file.
2. Inspect rendered pages in a real browser at **`1280px` (desktop)**, **`768px` (tablet)**, and **`390px` (mobile)**—including `200%` text zoom and dark mode on affected views.
3. Keep binary review screenshots off `main` (store PR visual diffs on a disposable branch).

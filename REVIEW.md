# REVIEW.md — PR Review Checklist for `ai-research-workbench`

Use this checklist when reviewing pull requests or local diffs on `fire.wecanjustbuildthings.dev`. Report findings ordered by severity (`Blocker`, `Major`, `Minor`, `Polish`) and distinguish static diff checks from live browser verification.

## Severity Scale
- **Blocker:** Lost instructional copy, broken interactivity, runtime/check failure, horizontal overflow at normal zoom, or critical keyboard/screen-reader barrier.
- **Major:** Fails WCAG 2.2 AA contrast or semantics, obscures focused elements behind fixed navigation, overflows or overlaps cards at `200%` text zoom, or breaks data-driven rendering silently.
- **Minor:** Awkward mid-width card wrapping (`2 + 1` orphan rows at `600px`–`768px`), uneven header alignment across side-by-side panels, or "card soup" (nested bordered boxes inside callouts).
- **Polish:** Subtle token drift, measure inconsistencies (`> 68ch` on prose notes), or minor focus-ring spacing tweaks.

## 1. Content Integrity & Prose-Splitting Safety
- **No silent substance loss:** Confirm layout edits restage dense copy rather than deleting concepts, caveats, or examples, and keep the direct builder voice intact.
- **View-appropriate density:** Compact disclosures (`<details class="why">`) belong on orientation views like `Start`; deep-read views like `Story` should keep primary arguments uncut unless explicitly requested.
- **Shared text helpers (`public/js/text.js`):** Flag raw `.split('.')` or fragile inline regexes in view modules (`public/js/*.js`). Sentence splitting and prose-to-list transforms must stay in `public/js/text.js` and remain covered by `npm run check` warnings.

## 2. Visual Pacing, Tokens & Anti-"Card Soup"
- **Token & design-rule discipline:** Raw colors/sizes must live in `public/tokens.css` (Material 3 seeded from `#23395B`). Flag more than one filled button per view, nav swaps outside the `600px` bottom-bar/rail rule, or one-off layout values bypassing `.prose`, `.meta`, `.callout`, `.steps-list`, and `.why`.
- **No boxes inside boxes:** Flag bordered pills or sub-cards nested inside `.callout` or panel containers when plain numbered lines, hairlines, or whitespace convey structure with less visual weight.
- **Sibling panel symmetry:** Side-by-side panels should align headings and `.meta` hints cleanly across `600px`–`1280px` without one-sided wrapping.

## 3. Responsive Grids & `200%` Text Reflow
- **Mid-width breakpoints (`600px`, `680px`, `768px`, `1100px`):** Flag 3-column or 4-column grids that create `2 + 1` orphan rows or overflow around `600px`. Grids should adapt by available text room and use `minmax(0, 1fr)`.
- **`200%` text scaling & `320px` width:** Verify headings wrap, cards do not overlap, and links do not break letter-by-letter at `200%` text scale on both `1280px` and `390px`.

## 4. WCAG 2.2 AA, Focus Clearance & Safari Quirks
- **Theme contrast:** Check changed text (including `.meta` and badges, `>= 4.5:1`) and non-decorative control/boundary elements (`>= 3:1`) in both light and `prefers-color-scheme: dark` modes.
- **Focus not obscured (WCAG 2.4.11):** Confirm interactive controls stay clear of the mobile bottom navigation bar, including when wrapped at `200%` text zoom via `ResizeObserver` height tracking.
- **Target sizes & focus rings:** Verify `>= 44x44` CSS px preferred targets (`24x24` minimum) and clear, uncramped `:focus-visible` outlines.
- **WebKit / VoiceOver semantics:** Confirm `role="list"` on `<ol>`/`<ul>` with `list-style: none` and `summary::-webkit-details-marker { display: none; }` on custom-styled `<summary>` controls.

## 5. Repo & Verification Hygiene
- Confirm `npm run check` and `node --check` pass on all modified `public/js/*.js` files.
- Flag any binary screenshot files committed toward `main` (keep PR visual diffs on disposable branches).

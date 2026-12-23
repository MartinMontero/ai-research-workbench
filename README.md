# Augmented Intelligence and Promethean Workbench

A library and workbench for people who build with AI by directing it. The person is the architect: they hold the purpose, the taste and the judgment. AI is the developer: it writes, runs, tests and explains the code. Behind it is a library of 2,063 AI papers, tools, models, datasets and guides, each with a record of its source check.

It is a static site: HTML, CSS and JavaScript plus five JSON data files. It makes no requests to any other server, needs no account or key, and fits Cloudflare Workers' free static-asset serving.

## The journey

- **Start:** what this is, the opening of the story, what the site helps you do, who does what, and six goals to begin from.
- **Story:** an illustrated feature on what this is and how to read the library. Its numbers are counted from the data when the page opens. It opens with what the site is and why it has its name, then sets the curator's About text as illustrated chapters.
- **Learn:** a map of the eleven parts of an AI system with a guided tour and a technical reading of each part, a plain-English guide to four choices (open source or open weights, local or cloud, free or paid, chatbot or local harness), eighteen insights drawn as loops, a five-question practice round, and the collection in numbers.
- **Explore:** search and filter every item. Each item opens to a short answer first, with the source check, licence, links and connections one tap further.
- **Build:** goal, rules, pieces, check, take it. The check step uses the same map to show what is missing. The result is a brief to paste into an AI assistant, a Markdown plan, or a backup file.

Builds, notes and answers stay in the browser. Links and saved boards from the first version still work.

## Files

```
public/index.html       page shell
public/tokens.css       design tokens: the only place raw colours and sizes live
public/app.css          components
public/js/main.js       navigation
public/js/story.js      the feature story and its drawings
public/js/core.js       shared helpers, data, saved state, dialogs
public/js/art.js        the drawings: system map, gifts, loops, bars
public/js/start.js, learn.js, choices.js, explore.js, build.js, item.js   the views
public/js/icons.js      Lucide icons (ISC licence)
public/data/items.json  the library
public/data/meta.json   layers, links between them, labels, insights
public/data/guide.json  plain-language labels, the tour, starting points, loop diagrams
public/data/depth.json  how each part works, what people decide, what to ask an AI
public/data/choices.json  the four choices: text, tables, sources. Plans and figures age, so recheck them and update "checked"
public/logo.svg         the Promethean fire logo, favicon.svg is its small version
public/llms.txt         a summary for AI tools
scripts/validate.mjs    checks the data before deploy
wrangler.jsonc          Cloudflare Workers config (static assets only)
```

## Design rules

Material 3 tokens with Apple-style restraint. Colour comes from Material Color Utilities with the seed `#23395B`. Use tokens in components, never raw values. One filled button per view. Bottom bar under 600px, rail above. WCAG 2.2 AA in light and dark.

## Run it yourself

You need Node.js 20 or newer.

```powershell
npm run check     # validate the data
npx wrangler dev  # local preview at http://localhost:8787
```

## Deploy your own copy

```powershell
npx wrangler login
npm run deploy
```

Change `name` in `wrangler.jsonc` first if you deploy to your own account.

## Adding or correcting an item

Edit `public/data/items.json`. Each item needs `id`, `title`, `kind`, `url`, `layer`, `tags`, `summary` and a `gift` (`fire`, `training` or `judgment`), and a `check` with `status` (`ok`, `moved`, `dead` or `unverified`) and the date it was checked. Allowed values for `kind`, `openness`, `cost`, `maturity` and `runsLocally` are listed in `meta.json`. If you rename an insight in `meta.json`, rename it in `guide.json` too. Run `npm run check` before deploying.

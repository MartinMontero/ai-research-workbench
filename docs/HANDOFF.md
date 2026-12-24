# Hand off to WeCan

The workbench is the hearth. It is where you learn how the fire works, question what you want it for, and decide what to build. [WeCan Just Build Things](https://wecanjustbuildthings.dev) is the forge. It takes a decision like yours and checks every piece against a verified catalog and a policy that refuses to call unknown things safe, then helps you hand the work to an AI developer.

The handoff is the file that carries your plan from one to the other. You stay the architect the whole way. The file proposes, WeCan checks, and you decide what changes.

## How to export one

1. Finish the Build steps, at least a goal and one piece.
2. In **Take it with you**, choose **Export handoff for WeCan**.
3. Check what each piece is for. Software you build on can become something to install. Papers, guides and data stay as references and never enter a list of software to install.
4. If you want, answer the six reasoning questions. You can leave any of them open.
5. Decide whether to include your notes.
6. Choose **Download handoff**. The file is saved to your device as `your-build-name.handoff.json`.

## What the file holds

- **Your project:** the name of your build, your goal, what good looks like, and what a person must always decide.
- **Your rules:** keep it on my own computer, only open tools, nothing paid.
- **Your pieces:** each piece's name, address, kind, the role you gave it, its licence and maker as this library records them, this library's reading of how open it is, what it costs and where it runs, and the date its link was last checked.
- **What your plan is missing:** the gaps the check step found. A gap is about completeness, not policy.
- **Your reasoning, if you gave it:** the answers to the six questions below, and anything you left open.
- **Your written plan**, the same text as **Download the plan**, without your notes and reflections unless you include them.
- **A record of the export:** when it was made, how many items the library held, the date the library was last checked, and whether notes are included.

The exact format is `aiw.handoff/1.0`. A copy of its contract lives in `spec/handoff/` here.

## What it is not

**This export is not a policy approval.** The link checks in this library say a source was reachable on a date. They do not say a piece is allowed in a WeCan starter. Only WeCan's catalog and enforcement engine can say that, and WeCan does not take this library's word for it.

It is not uploaded. The site makes no request to any other server, and the export is no exception. You choose where the file goes.

It does not decide anything for you. WeCan will show you what it found and leave the choices to you.

## Your notes

Notes are left out unless you tick **Include my notes in the handoff file**. Notes and learning reflections can hold private details, about you or about other people. The file only lives on your device, but anyone you give it to can read everything in it. Leave notes out when the file is going to anyone but you.

## The six reasoning questions

These come from the Ten Questions WeCan uses when it writes a project's rules for an AI developer. Answering them here means you arrive at WeCan with reasons, not only words.

1. **What must exist?** Strip away the format. In one sentence, what must exist when this is done?
2. **Why?** What goal does this serve? Is what you asked for standing in for something else?
3. **Inherited assumptions.** Which of your rules or habits are not real requirements?
4. **Non-negotiable success.** What must be true before anyone uses this for real?
5. **The human edge.** What must a person always decide, never the AI?
6. **Open questions.** What have you not decided yet?

Any question can be left open. That is an honest answer, and it is carried forward: WeCan shows open questions before it writes anything. Reasoning shapes your project's rules. It never overrides WeCan's policy: a persuasive answer to "why" cannot let a blocked piece in.

Your answers are saved in this browser with the build they belong to, so you can come back to them. They stay with that build if you rename it, and are deleted with it. They are included in **Download everything I saved**, on the About page.

## For maintainers

- The exporter is `public/js/handoff.js`. It has no page, storage or network access, so `npm run check` runs the same code the site does.
- `npm run check` runs `scripts/validate-handoff.mjs`, which confirms the copy of the contract is unedited, runs every contract fixture through the exporter's check, and builds a handoff from the first starting point to confirm it passes both this site's check and the schema, with and without notes.
- Every build now has a permanent `id`, given when it is created, or once on first load for builds saved before ids existed. Backups carry it as one extra field; older copies of the site ignore it, and opening a backup always makes a new build with a new id.
- Reasoning drafts and piece roles are stored under a separate browser key, `airw.handoff.v1`, keyed by build id. Renaming a build keeps its draft, deleting a build deletes it, and two builds with the same name never share one. Drafts saved under the first, name-based key move to the build they belong to when exactly one build matches, and are dropped when several do.
- Each piece's id must be unique in a handoff. The check refuses a file where two pieces share one, because WeCan records your acknowledgements by piece.
- To change the contract, change the canonical copy first, then copy `schema/`, `fixtures/` and `scripts/validator.mjs` with `scripts/validator.d.mts` into `spec/handoff/`. The canonical copy is meant to live in its own repository, `MartinMontero/wecan-handoff`; until that exists it is `spec/handoff/` in `MartinMontero/wecanjustbuildthings.dev`.

| This workbench | Exports | WeCan reads |
|---|---|---|
| This version | `aiw.handoff/1.0` | `aiw.handoff/1.x` (import is off until it is switched on) |

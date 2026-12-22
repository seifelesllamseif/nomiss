---
status: in-progress
guidance: 1
---

## Decision

The map page is a canvas of the 14 phases with a card per step, a sidebar, and dialogs with tabs for a step, a phase and the project.

## Tasks

- Every route in the code appears in the map, and every map entry has a route or is marked planned: no route map is written. The Decision names the canvas, sidebar and dialogs only, and lists none of the routes in the code: the commands in src/cli/mod.rs:76-97 (init, hook, check, view, data, serve, working, name, self check, update, path, help; aliases i, c, s in src/cli/args.rs:48-50), the page's `#<step or phase id>` links (ui/src/app.tsx:67, 101, 140) and the HTTP routes in src/server/routes.rs (/, /events, /activity, /update, POST /api/task|note|skip|phase|step|stop|update).
- Each core concept has one name used in the UI, routes and data model, or the differences are written down: the same thing is a "node" in FORMAT.md (lines 11-18, the `nodes:` key of `_phase.md`) and AGENTS.md, and a "step" in the page, the CLI output and README.md; nothing says the two names mean the same.

## Evidence

- ui/src/dialogs.tsx
- README.md
- Holds: Any route that has moved has a redirect from the old address. Checked: `git log -M --diff-filter=DR -- blueprint src/cli` lists no renamed or deleted step file or command, and the history of src/server/routes.rs only adds routes (/events and /api/(task|note|skip|phase|step|stop) in 53635c8, /activity in f18fb90, /update and /api/update in cfc4e52). No route has moved, so none needs a redirect.

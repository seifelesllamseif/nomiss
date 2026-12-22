---
status: in-progress
guidance: 1
---

## Decision

The CLI flow is init, fill, check, then agents keep it current: `nomiss working` before and after a piece of work, `nomiss review` for the second look; the page flow is open a card, read the guidance beside the project's decision, tick tasks, add a note.

## Tasks

- Every core flow from the MVP is drawn, with at least the error, permission and abandoned-halfway branches: no flow is drawn. The Decision is one sentence per flow; README.md, docs/usage.md and skills/nomiss/SKILL.md describe them in prose, with no error branch (no map, a write the server refuses with 400 or 403), permission branch or abandoned-halfway branch (an init or fill stopped midway).
- Every external round trip in a flow says where the user returns and what state is restored: not written for the round trips the flows have: updating from the page (POST /api/update restarts nomiss and ui/src/app.tsx:491 reloads the page when the version changes), `nomiss name` and `nomiss update` going online. The page keeps the open dialog in sessionStorage (ui/src/app.tsx:89) but no flow says so.
- Each core flow has an end-to-end test, or a task to add one: the CLI flow has one (tests/init.rs:67 runs the built binary's init, then check), but the page flow (open a card, tick a task, add a note through `nomiss serve`) has none: no test in tests/ talks to the server over HTTP (no TcpStream or /api/ in tests/), and there is no task to add one. tests/agent/run.sh checks only that the skill fires, not the fill flow's result.

## Evidence

- README.md
- skills/nomiss/SKILL.md

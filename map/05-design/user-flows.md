---
status: in-progress
guidance: 1
---

## Decision

The CLI flow is init, fill, check, then agents keep it current: `nomiss working` before and after a piece of work, `nomiss review` for the second look; the page flow is open a card, read the guidance beside the project's decision, tick tasks, add a note. The last task ticked by the person closes the step, unless another box in it is still open, and one unticked opens it again; Mark as done is for closing it before that. An agent is started from the page the person is on, which stays, in one card above the toolbar: what to work on, whose steps light up on the map as one points at it, and below a line how: which agent on which model, both in one press, and whether it asks. Which agent is asked once in a project, never assumed: the likely one is suggested and the others are a tap away; a page with an old link says so before it asks. Then come its questions one at a time, what it is on and for how long, what it did, the next step. A person never has to fill a step by hand: "You decide" answers any question, or all that are left.

Thinking the idea over is a round trip: Open in noguess opens a tab of its own while the map stays where it was, and what changes there comes back as tasks of the idea's steps. When noguess does not open, the tab closes again and the page says why. The way there can be taken off the page in Settings, and Unlink in noguess lets go of the project.

## For now

- Where noguess is not installed, the tab leads to its page on GitHub. Could be: one press installs it from npm, as noguess does with nomiss; no button without it.
- What an agent could work on is shown on the map itself while one points at it. The map moves only where that is out of sight, and goes back after, to where a hand moved it meanwhile. Could be: only named in the card; the map stays there.
- Starting or following an agent moves the map behind, never the page the person is on. Could be: it leads to the step on the map.

## Tasks

- Every core flow from the MVP is drawn, with at least the error, permission and abandoned-halfway branches: no flow is drawn. The Decision is one sentence per flow; README.md, docs/usage.md and skills/nomiss/SKILL.md describe them in prose, with no error branch (no map, a write the server refuses with 400 or 403), permission branch or abandoned-halfway branch (an init or fill stopped midway).
- Every external round trip in a flow says where the user returns and what state is restored: not written for the round trips the flows have: updating from the page (POST /api/update restarts nomiss and ui/src/app.tsx:491 reloads the page when the version changes), `nomiss name` and `nomiss update` going online. The page keeps the open dialog in sessionStorage (ui/src/app.tsx:89) but no flow says so.

## Evidence

- README.md
- skills/nomiss/SKILL.md
- ui/src/run.tsx
- ui/check.mjs
- Holds: Each core flow has an end-to-end test, or a task to add one. Checked: tests/init.rs runs init, then check; in ui/check.mjs `writing` ticks a task and adds a note, `agents` starts one, answers it and sees it done, `fitting` takes the smaller map, all through `nomiss serve` in Chrome.

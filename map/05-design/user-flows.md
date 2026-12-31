---
status: in-progress
guidance: 1
---

## Decision

The CLI flow is init, fill, check, then agents keep it current: `nomiss working` before and after a piece of work, `nomiss review` for the second look; the page flow is open a card, read the guidance beside the project's decision, tick tasks, add a note. The last task ticked by the person closes the step, unless another box in it is still open, and one unticked opens it again; Mark as done is for closing it before that. An agent is started from the page the person is on, which stays, in one card above the toolbar: what to work on, whose steps light up on the map as one points at it, and below a line how: which agent on which model, both in one press, and whether it asks. Which agent is asked once in a project, never assumed: the likely one is suggested and the others are a tap away; a page with an old link says so before it asks. What it asks has the whole window, one question at a time in large type, with what it said beside it: a press marks an answer, and Send, or Enter on the marked one, sends it. Answer later, or Escape, puts it away to one line above the toolbar, and it waits there by itself while a window is open, someone writes in a field or a hand holds something down. In the card again: what it is on and for how long, what it did, the next step. A person never has to fill a step by hand: "You decide" answers any question, or all that are left. While nothing is built and no stack is written, one of the things to start an agent on is Suggest a stack: it takes what the map answers already, asks only what still narrows it, and writes one whole stack into its step, with what each part could be instead. It sets nothing up, and ends with that step with Auto on too.

Thinking the idea over is a round trip: Open in noguess opens a tab of its own while the map stays where it was, and what changes there comes back as tasks of the idea's steps. When noguess does not open, the tab closes again and the page says why. The way there can be taken off the page in Settings, and Unlink in noguess lets go of the project.

## For now

- Where noguess is not installed, the tab leads to its page on GitHub. Could be: one press installs it from npm, as noguess does with nomiss; no button without it.
- What an agent could work on is shown on the map itself while one points at it. The map moves only where that is out of sight, and goes back after, to where a hand moved it meanwhile. Could be: only named in the card; the map stays there.
- Starting or following an agent moves the map behind, never the page the person is on. Could be: it leads to the step on the map.
- A stack is suggested by the person's own agent, from the catalog and from what the map answers, so the options grow without a release. Could be: a table of kinds of product and their stacks built into nomiss, which needs no agent; one question on the page for each part of the stack.
- Suggest a stack is offered while the project says it is before phase 8, its stack step is not started, and git shows no manifest of its own; the page and the terminal ask one rule. Could be: only on a new map, right after its first questions; on every map whose stack step is open.
- Once the stack is kept, the same run checks prices and support for what was kept, and leaves setting the project up as the step's task. Could be: it stops when the stack is written, and the check waits for the next run; it goes on and sets the project up.
- A question does not come up over a window that is open, a field someone writes in or a hand that holds something down: it waits in its line until Answer is pressed. Could be: it comes up as soon as that is over; it comes up at once, whatever is open.
- The way out of a question says Answer later, on every page. Could be: Back to the map, as on the board; a cross alone.
- The first answer of a question with one answer carries the word Suggested, since agents are told to put theirs first. Could be: no word; agents mark the one they suggest themselves.
- Nod sits on the question at his own size, and in the bar above it once that has scrolled away; on a phone he waits under the window, as on the board. Could be: three times as large there, as on the board; in the bar on a phone too.
- Draw the system is offered from phase 6 on while no step has its parts, and an agent on those steps is told how to write them until they are there, on a done step too. Could be: from the first day of a map; only when the person asks for it.
- The agent writes the parts before it asks, so the map draws them while the person answers, and asks one thing: build on this, or which part should be another. Could be: it asks about each part; it asks nothing and the person changes the lines.

## Tasks

- Every core flow from the MVP is drawn, with at least the error, permission and abandoned-halfway branches: no flow is drawn. The Decision is one sentence per flow; README.md, docs/usage.md and skills/nomiss/SKILL.md describe them in prose, with no error branch (no map, a write the server refuses with 400 or 403), permission branch or abandoned-halfway branch (an init or fill stopped midway).
- Every external round trip in a flow says where the user returns and what state is restored: not written for the round trips the flows have: updating from the page (POST /api/update restarts nomiss and ui/src/app.tsx:491 reloads the page when the version changes), `nomiss name` and `nomiss update` going online. The page keeps the open dialog in sessionStorage (ui/src/app.tsx:89) but no flow says so.

## Evidence

- README.md
- skills/nomiss/SKILL.md
- ui/src/run.tsx
- ui/check.mjs
- Holds: Each core flow has an end-to-end test, or a task to add one. Checked: tests/init.rs runs init, then check; in ui/check.mjs `writing` ticks a task and adds a note, `agents` starts one, answers it and sees it done, `fitting` takes the smaller map, all through `nomiss serve` in Chrome.

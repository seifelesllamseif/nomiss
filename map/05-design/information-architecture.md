---
status: in-progress
guidance: 1
---

## Decision

The map page is a canvas of the 14 phases with a card per step, a sidebar, and dialogs with tabs for a step, a phase and the project.

Beside it stands one more page, Idea, above Lifecycle in the sidebar: the seven steps the idea is made of (`IDEA` in ui/src/idea.tsx) as a folder: a paper for each, with what was decided, and on its front one flower: six are its petals, what is hard to copy is the stem that holds them up, each as full as its step is settled. It opens the same dialogs, is still there after a reload and while an agent works, and goes when its phase is skipped. While it is in front, the map behind it stays where the person left it, and a step it does not have, opened from a link, the search or the layers, leads to the map.

The search finds a step by its title first, then by the words of its Decision, the one that says a word earliest first, so that someone new to a project gets from the name of a tool to why it is there.

A name or a picture of a person, wherever it stands, opens all they did on the map; what the reader did is under the name git has for them.

A phase the project added has no number. It goes by its name, wears the mark of a phase where the blueprint's 14 have theirs, and says which phase it comes after (`num`, `numbered`, `inWords` and `place` in ui/src/data.ts).

Lines join a step only while it is picked, to the steps it is connected to. They run through a tie where they leave the card, which the reader can move, add and cut; that stays in their browser, like the phases they moved.

The map keeps to what it was sent to, all of it, a phase or a step: when a panel opens on it, the window changes or the map itself does, it moves so that this stays in view. Moving or zooming it by hand lets go of that, and of an agent one follows.

## For now

- Moving or zooming the map by hand ends Follow, and the bar has it to press again. Could be: it goes on, and takes the map along at the agent's next step.
- The map opens first and the idea is one press away. Could be: the idea first while the project is in phase 01; the page left last, in a new tab too.
- The flower has the seven steps noguess knows, so both draw the same one. Could be: all nine of the phase, feasibility and the opportunity with them.
- Each part of a step folds by itself and stays so in every step, in that browser; what is looked up now and then (evidence, notes, tools, what done looks like) starts closed, and what someone writes opens the part it goes to. Could be: one part open at a time, the first at the start, which moves what is being read; everything open at the start.
- System is the third page, below Lifecycle, and it is there only once a step holds lines for it. Could be: always there, with one button that starts an agent on it; a view of the map itself, like the phases.
- A press on a part or a card of the system opens the step that says so. Could be: what one can do with it as cards on wires around it, as on the Idea page; a panel beside the drawing.
- More than six things kept in a row hang as small cards in columns; what one is tied to shows while it is pointed at, and a note over its column says all it keeps. Could be: every table a whole card on a canvas that pans and zooms; only the main tables drawn and the rest counted.
- The system makes itself as small as the window asks, down to two thirds, and scrolls from there; on a phone it is a list. Could be: a zoom and a hand of its own, like the map's; the drawing on a phone too.

## Rationale

The steps depend on each other across phases, and a canvas shows that together with how far the project is; what one step says needs room of its own.

Turned down:

- An added phase numbered after the one before it, as 01+ (until 0.3.4): the one who made nomiss read it as a part of phase 1, and the same number gave "Phase 1.5 of 15".
- The name of an added phase in the path on a phone, beside its mark (tried 2026-12-29): at 390 px it and the name of the step were both cut to a few letters. The mark stands alone there, as the number of the others does.
- A fixed panel at the right for the step picked, as the first page had (`view.html`, 68299a7): it took width from the map at all times and gave long guidance a narrow column. Dialogs took its place.
- Hiding a phase in one browser: each person then saw another map. A phase is skipped in the map itself, for everyone, or the ones that only wait are put away with the eye.
- Menus and popups over a panel or dialog: they cover what is being decided. A choice opens inside, below its row.
- All of noguess on a page of the map: a second program's weight, and its calls to a model, for a map that asks none. The page draws what the map has already.
- A plain list or board as the main view: it loses the connections; the sidebar is that list, beside the map (weighed later).

What would reopen this: maps so large, or phones so common, that people work from the sidebar alone.

## Tasks

- Every route in the code appears in the map, and every map entry has a route or is marked planned: no route map is written. The Decision names the canvas, sidebar and dialogs only, and lists none of the routes in the code: the commands in src/cli/mod.rs:76-97 (init, hook, check, view, data, serve, working, name, self check, update, path, help; aliases i, c, s in src/cli/args.rs:48-50), the page's `#<step or phase id>` links (ui/src/app.tsx:67, 101, 140) and the HTTP routes in src/server/routes.rs (/, /events, /activity, /update, POST /api/task|note|skip|phase|step|stop|update).
- Each core concept has one name used in the UI, routes and data model, or the differences are written down: the same thing is a "node" in FORMAT.md (lines 11-18, the `nodes:` key of `_phase.md`) and AGENTS.md, and a "step" in the page, the CLI output and README.md; nothing says the two names mean the same.

## Evidence

- ui/src/dialogs.tsx
- README.md
- Holds: Any route that has moved has a redirect from the old address. Checked: `git log -M --diff-filter=DR -- blueprint src/cli` lists no renamed or deleted step file or command, and the history of src/server/routes.rs only adds routes (/events and /api/(task|note|skip|phase|step|stop) in 53635c8, /activity in f18fb90, /update and /api/update in cfc4e52). No route has moved, so none needs a redirect.

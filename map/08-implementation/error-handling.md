---
status: in-progress
guidance: 2
---

## Decision

Commands print a plain message and exit non-zero; a file nomiss cannot read as text is left alone and `init` exits 1; a closed pipe ends output quietly. `check` fails when git cannot read the repository, instead of finding nothing changed. Never lose what a user wrote: the page holds a change back while someone writes, says why a save failed and keeps the words, and says when its server is gone. nomiss runs on its user's own computer and sends nothing home, so an error may show its cause, and nothing tracks errors.

## Tasks

- A search finds no empty catch, or one that only logs, on an I/O path: `grep -rn 'let _ = \|unwrap_or_default()\|\.ok()' src` still finds some. Read one by one for 0.2.26: a file `read` (src/helpers/fs.rs) cannot open comes back empty, and `check` reports that step as invalid or missed; git refusing the repository is reported by `check` and `scan`; `serve` drops the error of a connection the browser closed. Left: a single git call that fails in a repository git can read (a damaged one) still counts as nothing changed (src/check/changed.rs, src/check/review.rs) or no history (src/page/history.rs).

## Evidence

- src/main.rs
- src/cli/init.rs
- src/server/routes.rs
- ui/src/data.ts
- ui/check.mjs
- tests/init.rs
- tests/cli.rs
- Holds: With the API failing, each main screen shows a useful message and keeps the user's input. Checked: ui/check.mjs (writing, stopped) for a note, a tick and a phase being typed; with every save refused by hand, adding a step or a phase, a growth switch and skipping a phase each gave the reason, and the words stayed in the field.
- Holds: A forced server error returns no internal details and shows in error tracking with its request id. Checked: vacuous: the server answers only its own user on this computer (`is_local` in src/server/http.rs, tests/server.rs), who needs the cause to fix it, and there is no telemetry (11-production-operations/error-tracking).
- Holds: An unknown address and a forced error show the product's own pages, in its language, with a way back, never a framework or host default. Checked: `apology` in src/server/routes.rs answers both with a link back to the map; tests/server.rs asks for an unknown address.
- Holds: Where pages come from the product's server: with that server stopped, visitors get the static error page. Checked: vacuous: the page comes from `nomiss serve` on the user's own computer, with nothing in front of it. A page already open says the server is stopped and goes on when it is back (ui/check.mjs, stopped).

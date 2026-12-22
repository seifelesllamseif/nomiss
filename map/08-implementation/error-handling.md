---
status: in-progress
guidance: 2
---

## Decision

Commands print a plain message and exit non-zero; a file nomiss cannot read as text is left alone and `init` exits 1; a closed pipe ends output quietly. Never lose what a user wrote.

## Tasks

- A search finds no empty catch, or one that only logs, on an I/O path: `grep -rn 'let _ =\|unwrap_or_default()' src` finds errors dropped on I/O paths, e.g. src/server/mod.rs:24 `let _ = routes::handle(...)` discards every connection error; src/check/mod.rs:81 and src/check/review.rs:15-16 turn a failed git call into empty output, so `check` silently reports nothing changed or unreviewed; src/helpers/fs.rs:6 and src/activity.rs:31 read a failed file as empty; src/page/history.rs:34,55 hide a failed git log. In the page, ui/src/agents.tsx:54 swallows a failed /activity fetch.
- With the API failing, each main screen shows a useful message and keeps the user's input: in the page, a failed note write closes the dialog and drops the dictated note with no message (ui/src/dialogs.tsx:216 `write("note", ...).catch(onClose)`), and a failed task toggle reloads the page with no message (dialogs.tsx:187). Only Add phase (ui/src/add-phase.tsx:21) shows the error.
- A forced server error returns no internal details and shows in error tracking with its request id: the page's 500 returns the raw error text (src/server/routes.rs:88 `Could not read the map: {error}`) and there is no request id. Error tracking is n/a by design (map/11-production-operations/error-tracking.md, no telemetry), so that half is vacuous; decide whether raw error text is acceptable for a page served only to its own user on 127.0.0.1.
- An unknown address and a forced error show the product's own pages, in its language, with a way back, never a framework or host default: an unknown address on `nomiss serve` gets a 404 with an empty body (src/server/routes.rs:33), so the browser shows its own default page; the 500 is plain text with no way back (routes.rs:88).
- Where pages come from the product's server: with that server stopped, visitors get the static error page: the page comes from `nomiss serve` on 127.0.0.1 with nothing in front of it, so a reload after the server stops shows the browser's connection error. The page shows "The server is stopped" (ui/src/app.tsx:220-226) only when it was stopped from the page itself; stopped from the terminal, the open page says nothing (no onerror on the EventSource in src/server/routes.rs:14, and agents.tsx:54 swallows the failure). Decide what stands in for the static error page here, or record why it is n/a.

## Evidence

- src/main.rs
- src/cli/init.rs
- tests/init.rs

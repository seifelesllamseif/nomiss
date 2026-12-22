---
status: in-progress
guidance: 2
---

## Decision

The live page binds 127.0.0.1 only, answers only to a 127.0.0.1 or localhost Host header, can be framed only by pages on this computer and by editors, and accepts writes only from its own origin as JSON. nomiss reads and writes a project's files only inside the project, links followed, and what it keeps in the temp folder is private to the user. The install scripts verify the archive's sha256 from `checksums.txt` before installing; no telemetry; npm packages are published with provenance.

## Tasks

- A header scanner shows transport security, a content security policy and frame protection on the production site: not checked: this repo has no production site (the landing page is in nomiss-site, not scanned here). The live page sends frame protection (`FRAMED_BY` in src/server/http.rs) and no script policy: it is one file with its script inside.

## Evidence

- src/server/http.rs
- packaging/install.sh
- packaging/npm/publish.sh
- SECURITY.md
- Holds: Every public write endpoint has auth or a rate limit, and a scripted burst against one is cut off. Checked: vacuous: there is no public write endpoint. src/server/mod.rs binds 127.0.0.1 only, `handle` in src/server/routes.rs refuses every request without a 127.0.0.1 or localhost Host, and `write` refuses any POST /api/* without a same-origin Origin and a JSON content type (tests/server.rs); nomiss runs no other server.
- Holds: Searching the production bundle finds no server-only key. Checked: grep for private-key, GitHub token, npm token, AWS, Slack and `sk-` patterns in ui/dist/view.html and the released binary /opt/homebrew/Cellar/nomiss/0.2.22/bin/nomiss: 0 matches each; the code reads no secret (the only one, HOMEBREW_TAP_KEY, is used in release.yml).

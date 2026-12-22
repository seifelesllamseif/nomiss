---
status: in-progress
guidance: 2
---

## Decision

The live page binds 127.0.0.1 only and accepts writes only with a local Host header, a same-origin check and JSON; the install scripts verify the archive's sha256 from `checksums.txt` before installing; no telemetry; npm packages are published with provenance.

## Tasks

- A header scanner shows transport security, a content security policy and frame protection on the production site: not checked: this repo has no production site (the landing page is in nomiss-site, not scanned here), and the page `nomiss serve` serves sends no content security policy or frame protection (src/server/http.rs:70-81 writes only Content-Type and Cache-Control; ui/dist/view.html has no CSP meta), so another site can frame the live page and its write buttons.

## Evidence

- src/server/http.rs
- packaging/install.sh
- packaging/npm/publish.sh
- SECURITY.md
- Holds: Every public write endpoint has auth or a rate limit, and a scripted burst against one is cut off. Checked: vacuous: there is no public write endpoint. src/server/mod.rs:30-33 binds 127.0.0.1 only, and src/server/routes.rs:51-58 with src/server/http.rs:61-67 refuse any POST /api/* without a 127.0.0.1 or localhost Host, a same-origin Origin and a JSON content type; nomiss runs no other server.
- Holds: Searching the production bundle finds no server-only key. Checked: grep for private-key, GitHub token, npm token, AWS, Slack and `sk-` patterns in ui/dist/view.html and the released binary /opt/homebrew/Cellar/nomiss/0.2.22/bin/nomiss: 0 matches each; the code reads no secret (the only one, HOMEBREW_TAP_KEY, is used in release.yml).

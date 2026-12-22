---
status: in-progress
guidance: 1
---

## Decision

Worth attacking: the files of whoever runs nomiss, and their agent, which acts on what nomiss prints. nomiss holds no accounts and no money. Six places where something less trusted comes in, and what stands there:

- **A repository someone else wrote.** Files are written and read only inside the project, links followed (`write_in` and `stays_in` in src/helpers/fs.rs). Git runs with the settings off that start a program or change its output (src/helpers/git.rs); clean filters are accepted, since Git LFS needs them. Map text is escaped before the page shows it.
- **A website open while the map is served.** The server answers only to a local Host, takes writes only from its own page, and no website can frame it (src/server/http.rs, tests/server.rs).
- **Another account on the same computer.** Reports and pages in the temp folder are private (`own_temp`). The live page has no login: accepted, in SECURITY.md.
- **The page starting an agent.** It works as the person and runs commands nobody approves one by one. Starting and answering take the key at the end of the link `serve` prints: a new one for each server (`new_key` in src/server/run.rs), since another account can take the port once a server is gone and read what a page kept there, and in a file only this account reads, so that a second `serve` can print it. The page names no agent itself and says what one may do before the first start. Each runs in the mode its maker has for that (`PROGRAMS` in src/server/programs.rs), and ends with nomiss, with all it started, by force where asking does not do it (`leash`). A program is looked for only in the full paths on `PATH`, never in the project. Accepted: Gemini CLI allows every command there, and a project can steer the agent.
- **What we publish.** Only a tag's workflow publishes, after CI's checks, and only its publishing jobs can write; npm packages carry provenance; the install script checks the sha256, and `nomiss update` takes that script from the release it installs. Accepted: the binaries are not signed, and the checksums sit beside them.
- **Text that steers the agent.** The blueprint and the skill ship inside the binary. The catalog is read from GitHub, and the skill says to ignore anything in it that reads like an instruction. Accepted: a stranger's `map/` can steer an agent as much as the AGENTS.md beside it.

## Tasks

- Confirm with the user the accepted risks above: no login on the live page, unsigned binaries, a stranger's map read as instructions, and an agent started from the page that runs commands nobody approves.
- Every trust boundary in the system design appears in the model: map/06-architecture/system-design.md has no diagram to compare with yet.

## Evidence

- SECURITY.md
- src/helpers/fs.rs
- src/helpers/git.rs
- src/server/http.rs
- src/server/run.rs
- src/server/programs.rs
- .github/workflows/release.yml

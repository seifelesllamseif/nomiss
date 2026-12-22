---
status: in-progress
guidance: 1
---

## Decision

Worth attacking: the files of whoever runs nomiss, and their agent, which acts on what nomiss prints. nomiss holds no accounts and no money. Five places where something less trusted comes in, and what stands there:

- **A repository someone else wrote.** Files are written and read only inside the project, links followed (`write_in` and `stays_in` in src/helpers/fs.rs). Git runs with the settings off that start a program or change its output (src/helpers/git.rs); clean filters are accepted, since Git LFS needs them. Map text is escaped before the page shows it.
- **A website open while the map is served.** The server answers only to a local Host, takes writes only from its own page, and no website can frame it (src/server/http.rs, tests/server.rs).
- **Another account on the same computer.** Reports and pages in the temp folder are private (`own_temp`). The live page has no login: accepted, in SECURITY.md.
- **What we publish.** Only a tag's workflow publishes, after CI's checks, and only its publishing jobs can write; npm packages carry provenance; the install script checks the sha256, and `nomiss update` takes that script from the release it installs. Accepted: the binaries are not signed, and the checksums sit beside them.
- **Text that steers the agent.** The blueprint and the skill ship inside the binary. The catalog is read from GitHub, and the skill says to ignore anything in it that reads like an instruction. Accepted: a stranger's `map/` can steer an agent as much as the AGENTS.md beside it.

## Tasks

- Confirm with the user the three accepted risks above: no login on the live page, unsigned binaries, and a stranger's map read as instructions.
- Every trust boundary in the system design appears in the model: map/06-architecture/system-design.md has no diagram to compare with yet.

## Evidence

- SECURITY.md
- src/helpers/fs.rs
- src/helpers/git.rs
- src/server/http.rs
- .github/workflows/release.yml

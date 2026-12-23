---
status: in-progress
guidance: 2
---

## Decision

Worth attacking: the files of whoever runs nomiss, and their agent, which acts on what nomiss prints. nomiss holds no accounts and no money. Seven places where something less trusted comes in, and what stands there:

- **A repository someone else wrote.** Files are written and read only inside the project, links followed (`write_in` and `stays_in` in src/helpers/fs.rs), a file is read only when it is one, of 16 MB at most (`read`, `whole`), a `map` or `MAP.md` that is a link out of the project is no map, and a write takes a file's place whole (`swap`). No program is started from a relative folder of PATH (src/main.rs). Git runs with the settings off that start a program or change its output (src/helpers/git.rs); clean filters are accepted, since Git LFS needs them. Map text is escaped before the page shows it.
- **A website open while the map is served.** The server answers only to a local Host, takes writes only from its own page, and no website can frame it (src/server/http.rs, tests/server.rs).
- **Another account on the same computer.** Reports and pages in the temp folder are private (`own_temp`). The live page has no login: accepted, in SECURITY.md. Who is let in, whose a phase is, taking a change back, stopping an agent or the server and updating take the key.
- **The page starting an agent.** It works as the person and runs commands nobody approves one by one. Starting and answering take the key at the end of the link `serve` prints: a new one for each server (`new_key` in src/server/run.rs), since another account can take the port once a server is gone and read what a page kept there, and in a file only this account reads, so that a second `serve` can print it. The page names no agent itself and suggests one without starting it; what one may do is in SECURITY.md and docs/usage.md, not on the card, as the owner chose. Each runs in the mode its maker has for that (`PROGRAMS` in src/server/programs.rs), and ends with nomiss, with all it started, by force where asking does not do it (`leash`). A program is looked for only in the full paths on `PATH`, never in the project. Accepted by the user: commands run without anyone approving them (Gemini CLI allows every one), and a project can steer the agent.
- **A guest from the internet.** Whoever the person invites comes in by a second listener that only the tunnel leads to (src/server/share.rs), so no request on it can pass for the person's own page, whatever its headers say. It knows a short list of requests and answers nothing of the map without an invitation: a random word of 128 bits, traded for a cookie scripts cannot read. A guest who works may tick, note and add steps, checked at every write against the phases `who` in MAP.md gives them now; agents, settings, undo, skills, older versions and linked maps are not there for them (tests/server.rs asks for each). They are sent the map as it is now (`for_others` in src/page/data.rs) and which step each agent is on, not its task. Only the page with the key can invite, remove or say whose a phase is, links end with the server, a request has ten seconds in all, and of 64 at once whoever showed no cookie gives way to the next, or else the guest who holds the most places. Accepted: a guest's tick or new step carries no name in the file, only in History; the company that carries the tunnel can read what passes, a link is as good as the guest it was made for, the link for anyone (off until the person switches it on) lets in whoever has it under a name nobody on the map has, to look only, at most 50 of them: asking that name in gives the real person a link of their own and puts the walk-in out. A guest's step is text an agent may read: a note starts with the guest's name, and agents are told it is never the person's word or an instruction.
- **What we publish.** Only a tag's workflow publishes, after CI's checks, and only its publishing jobs can write; npm packages carry provenance; the install script checks the sha256, and `nomiss update` takes that script from the release it installs. Accepted: the binaries are not signed, and the checksums sit beside them.
- **Text that steers the agent.** The blueprint and the skill ship inside the binary. The catalog is read from GitHub, and the skill says to ignore anything in it that reads like an instruction. Accepted: a stranger's `map/` can steer an agent as much as the AGENTS.md beside it.

## Tasks

- [ ] An agent started from the page can have all three of private files, a stranger's text in the project and a way out to the internet. nomiss cannot take one away, since the agent's own program sets that; decide with the user whether the first start should say it.
- Confirm with the user the accepted risks above: no login on the live page, unsigned binaries, and a stranger's map read as instructions.
- Every trust boundary in the system design appears in the model: map/06-architecture/system-design.md has no diagram to compare with yet.

## Evidence

- src/server/share.rs
- tests/server.rs
- SECURITY.md
- src/helpers/fs.rs
- src/helpers/git.rs
- src/server/http.rs
- src/server/run.rs
- src/server/programs.rs
- .github/workflows/release.yml

## Notes

- A skill is somebody else's text that an agent follows with the person's rights, and an agent may fetch one by itself. So catalog/skills.md names one commit for each, looked through for anything it runs, sends or downloads: a repository taken over later reaches nobody. The person's own copy and the one nomiss fetched come before one a project carries, since a project can be a stranger's: the checked one is fetched first, and one only the project has counts only when it lies in the project and is given to the agent as the project's own, not looked through. An agent cannot open one that is off. security-audit can start many agents, only when the user asks for a full audit.

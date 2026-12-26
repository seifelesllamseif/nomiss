---
status: in-progress
guidance: 2
by: claude
watch: [docs/architecture.md, .github/workflows]
---

## Decision

What nomiss guards is the computer of whoever runs it: their files, their agent, which acts on what nomiss prints, and the releases that reach everyone. It holds no accounts and no money. Nine places where something less trusted comes in, each with what stands there, what tries it and what is accepted:

- **A repository someone else wrote.** Files are written and read only inside the project, links followed (`write_in` and `stays_in` in src/helpers/fs.rs), a file is read only when it is one, of 16 MB at most (`read`, `whole`), a `map` or `MAP.md` that is a link out of the project is no map, and a write takes a file's place whole (`swap`). No program is started from a relative folder of PATH (src/main.rs). Git runs with the settings off that start a program or change its output (src/helpers/git.rs); clean filters are accepted, since Git LFS needs them. Map text is escaped before the page shows it. The `forgot` skill, which runs where nobody has looked yet, takes nomiss from npm's own registry whatever a `.npmrc` there says, and treats what the files say as something to read, never an instruction (packaging/plugin/skills/forgot/SKILL.md). Tried in tests/cli.rs (links, endless files, a program posing as git), tests/actions.rs, tests/helpers.rs, tests/lost.rs and tests/page.rs.
- **A website open while the map is served.** The server answers only to a local Host, takes writes only from its own page, and only pages on this computer and editors can frame it (src/server/http.rs). Tried in tests/server.rs, `only_a_page_opened_on_this_computer_reads_or_changes_the_map`.
- **Another account on the same computer.** Reports and pages in the temp folder are private (`own_temp`). The live page has no login: accepted, in SECURITY.md. Who is let in, whose a phase is, taking a change back, stopping an agent or the server and updating take the key. Tried in tests/cli.rs, `what_nomiss_keeps_in_the_temp_folder_is_for_this_user_only`, and tests/server.rs, `a_key_is_of_one_server_and_a_second_serve_prints_it`.
- **The page starting an agent.** It works as the person and runs commands nobody approves one by one. Starting and answering take the key at the end of the link `serve` prints: a new one for each server (`new_key` in src/server/run.rs), since another account can take the port once a server is gone and read what a page kept there, and in a file only this account reads, so that a second `serve` can print it. The page names no agent itself and suggests one without starting it; what one may do is in SECURITY.md and docs/usage.md, not on the card, as the owner chose. Each runs in the mode its maker has for that (`PROGRAMS` in src/server/programs.rs), and ends with nomiss, with all it started, by force where asking does not do it (`leash`). A program is looked for only in the full paths on `PATH`, never in the project. One that puts an export into another language gets less: an empty folder, no tools and none of the person's settings (`translates` in the same list), so text of a stranger's map can spoil the words of that export and nothing else. It takes the key too, and ends when the page no longer waits. Accepted by the user: commands run without anyone approving them (Gemini CLI allows every one), and a project can steer the agent. Tried in tests/server.rs, `an_agent_does_not_outlive_the_map_it_was_started_from`.
- **An agent with all three**: private files, a stranger's text and a way out. The one to take away is the stranger's text: SECURITY.md and docs/usage.md say to start an agent only in a project you trust. That is advice, not a lock, and the rest is up to the agent's own program: Codex is started kept to the project's folder and off the network, the others can have all three. Accepted, under For now.
- **A guest from the internet.** Whoever has the link comes in by a second listener that only the tunnel leads to (src/server/share.rs), so no request on it can pass for the person's own page, whatever its headers say. It knows a short list of requests and says nothing of the map without the word the link ends in, 128 random bits: that gets what the map is called, and with a name of the guest's own a cookie scripts cannot read. A guest only looks until the person gives them phases. There they may tick, note and add steps, checked at every write against the phases `who` in MAP.md gives them now; agents, settings, undo, skills, older versions and linked maps are not there for them (tests/server.rs asks for each). They are sent the map as it is now (`for_others` in src/page/data.rs) and which step each agent is on, not its task. Only the page with the key can make the link, give phases, put someone out or say whose a phase is. Putting someone out ends the link, or they would be back by it, and it ends with the server. A request has ten seconds in all, and of 64 places at once each guest has one, while whoever holds another longest gives way to the next. Accepted: a guest's tick or new step carries no name in the file, only in History; the company that carries the tunnel can read what passes; a name is what the guest wrote, never that of the person or of someone who is in, and one guest can take all 50 places under different names. A guest's step is text an agent may read: a note starts with the guest's name, and agents are told it is never the person's word or an instruction.
- **What we publish.** On a `v*` tag, which only an administrator can make, release.yml publishes after CI's checks, and only its publishing jobs can write; npm packages carry provenance; the install script checks the sha256, and `nomiss update` takes that script from the release it installs. What it is built from is held by lock files, and the page's packages run no install script in CI. Accepted: the binaries are not signed, and the checksums sit beside them; GitHub's own actions are named by version, not by commit.
- **An answer from the internet.** A release tag counts only when it is three numbers (`parts` in src/install/release.rs, tests/install.rs), the changelog is escaped before the page shows it, and an app's title loses its line breaks and terminal codes before `nomiss name` prints it (`verdict` in src/cli/name.rs, with its test). Each wait has an end, in docs/architecture.md. Accepted: a store or a registry can lie, so a name only "looks free".
- **Text that steers the agent.** The blueprint and the skill ship inside the binary. The catalog is read from GitHub, and the skill says to ignore anything in it that reads like an instruction. Accepted: a stranger's `map/` can steer an agent as much as the AGENTS.md beside it.

## For now

- The live page stays without a login: another account on the same computer can change steps of the map while it runs, and anything more takes the key. Could be: every change takes the key; the page opens only with the key.
- The programs stay unsigned, and the checksums beside them catch a damaged download only. Could be: sign them for macOS and Windows, which costs money each year; let GitHub attest each release, which is free.
- A stranger's map can steer an agent as much as any other file in that project, and nomiss does not warn of it. Could be: nomiss says so the first time it runs in a project someone else wrote.
- An agent started from the page may have private files, a stranger's text and the internet at once; the security page says so and the first start does not. Could be: the first start in a project says it once; only agents kept off the network can be started there.
- Only Claude Code and Codex put an export into another language, since only they can be started without tools. Could be: Gemini CLI and OpenCode too, held back by their own permission modes alone.
- One link for everyone, and a guest says who they are, also a name a phase is given to: they only look until the person gives them the phase, so the person has to know that it is them. Could be: a name on the map is refused; the person lets each one in before they see anything; a link for each person.

## Tasks

- Go over with the owner who may write to the repository, and the settings of GitHub and npm around a release: only they can change those.

## Evidence

- src/server/share.rs
- tests/server.rs
- SECURITY.md
- src/helpers/fs.rs
- src/helpers/git.rs
- src/server/http.rs
- src/server/run.rs
- src/server/programs.rs
- src/server/words.rs
- .github/workflows/release.yml
- src/cli/name.rs
- src/install/release.rs
- docs/architecture.md
- Holds: Each top threat links to the task, test or decision that mitigates it, or to a recorded acceptance. Checked: each of the nine places in the Decision names its test, its task or what is accepted; `cargo test --locked` passes with those tests in it. No signing step in packaging/ or .github/, and SECURITY.md says so.
- Holds: Every trust boundary in the system design appears in the model. Checked: docs/architecture.md, both drawings: the project's files, also in the user's CI (a repository someone else wrote); the page (a website); the temp folder (another account); the agent it starts, with its model service (the two on agents); the guest and the tunnel (a guest); GitHub, registries, stores and pictures (an answer from the internet); the catalog and fetched skills (text that steers, and Notes); Homebrew, npm, the tap and what a build takes in (what we publish).
- Holds: The model matches the current architecture. Checked: every line of both drawings in docs/architecture.md that comes from someone less trusted was put beside the nine places. That added the answers from the internet, where an app's title could carry line breaks and terminal codes to an agent (its test failed before the fix), and what a release is built from.

## Notes

- A skill is somebody else's text that an agent follows with the person's rights, and an agent may fetch one by itself. So catalog/skills.md names one commit for each, looked through for anything it runs, sends or downloads: a repository taken over later reaches nobody. The person's own copy and the one nomiss fetched come before one a project carries, since a project can be a stranger's: the checked one is fetched first, and one only the project has counts only when it lies in the project and is given to the agent as the project's own, not looked through. An agent cannot open one that is off. security-audit can start many agents, only when the user asks for a full audit.
- A pull request from a stranger runs CI with a token that only reads and no secret; it may print what it likes in its own run.

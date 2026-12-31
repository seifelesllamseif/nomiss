---
status: done
guidance: 2
by: claude
---

## Decision

One program on the user's computer and no server of its own; docs/architecture.md draws it as text, with every part, every connection and what each does when the other end is slow, down or answers twice. The CLI reads the blueprint and the project's `map/` files and prints the check. `serve` adds a local HTTP server that watches both and writes the edits the page offers. People the person invites reach a second listener of the same process through a tunnel program (src/server/share.rs), and ask it every few seconds for what changed. Agents' reports live in the temp folder and the history in `.git/nomiss`, neither ever committed. An outside service that fails breaks what asked for it and nothing else.

What crosses systems has one driver and a way to finish: a release is driven by release.yml and finished with GitHub's Re-run failed jobs; an update by `nomiss update`, run again. The table for all of them is in docs/architecture.md, What finishes or undoes a run that stopped halfway.

## For now

- The drawing is a page of the public docs, linked from the README, kept as text beside the code. Could be: only in this map; a picture made in a drawing tool.
- A release that stops halfway is finished by a person pressing Re-run failed jobs. Could be: the workflow tries again by itself; it takes back what it published.

## Rationale

Text in the repository changes in the same commit as the code, and GitHub draws it. A test holds it to the code, since a drawing nobody checks goes wrong without a sign.

## Evidence

- docs/architecture.md
- tests/architecture.rs
- src/server/mod.rs
- src/server/share.rs
- src/activity.rs
- src/assets.rs
- packaging/install.sh
- .github/workflows/release.yml
- Holds: Every deployable and third party in the code appears on the diagram. Checked: `cargo test --test architecture` finds every host named in src/, ui/src, packaging/, the workflows, action.yml and flake.nix, and every job of release.yml, in docs/architecture.md; the deployables of 10-deployment/deployables were compared with it by hand. Both drawings were rendered with mermaid's own program and looked at.
- Holds: A change that alters how the parts connect updates the diagram in the same pull request. Checked: AGENTS.md (part B) and CONTRIBUTING.md (Code) ask for it, and the same test failed while the hosts and jobs were not in the page yet. A new part with no host and no release job, such as another local program, is held by the rule alone.
- Holds: The main workflow can be traced through it, with a failure behaviour for each step. Checked: docs/architecture.md, The main workflow, step by step: eight steps from install to the check in CI, each read in the code (packaging/install.sh, src/assets.rs, src/cli/init.rs, src/cli/working.rs, src/server/mod.rs, src/server/actions.rs, src/server/undo.rs, action.yml).
- Holds: Every workflow that crosses systems says what finishes or undoes a run that stopped halfway. Checked: the table in docs/architecture.md, against release.yml, next.yml, packaging/npm/publish.sh, src/cli/update.rs, src/server/update.rs, src/server/run.rs and src/server/share.rs. `cargo test --test install` runs the install script with a move that stops halfway: the old nomiss stays, and with the script as it was before it did not. `cargo test --test unpack` ends an unpacking halfway: the kept edit stays, and without the fix it did not. The changes to release.yml were read and not run: only a release runs them.

## Notes

- What a stop halfway broke was fixed with this: the install script could leave no nomiss that runs; an update that ended while it replaced `~/.nomiss` wrote over the edits it had kept; a bottle job run again stopped at its own first file; and on Linux Update on the page failed without a word once the program had been replaced (read, not run on Linux).
- Run on macOS and Linux: the tests, and the install script against the real release. The changes to release.yml are run by the next release.
- Still holds: Auto is on in every new map now, and an agent on it is told to leave what cannot be undone and what reaches other people to the person; a way in that closed is told apart from the new one by its process, not its address.
- Still holds: everyone invited shares one link and writes their own name; the door is the same second listener (docs/architecture.md, Sharing the map).
- An export in another language is a new line in docs/architecture.md, in the drawing and in three of its tables: someone waits for it, Stop ends it, and what came is kept.
- Still holds: the lines of an export come back one by one over the request that asked; who waits, what ends it and what is kept are as docs/architecture.md says.
- Still holds: the guests' door tells the browser to come back by https only (`SAFE` in src/server/share.rs); the parts and what goes between them are the same.
- How long a new link waits, and what takes over when it does not come, is in docs/architecture.md; the parts and what goes between them are the same.
- noguess is a new part in docs/architecture.md, in the drawing and in the table of what is slow or down: `serve` starts it, waits ten seconds for its address and does not end it.
- Still holds: a guest's page asks again for a map that was lost on its way, and guests who ask at once wait for the same one, as docs/architecture.md says; the parts and what goes between them are the same.
- Still holds: docs/architecture.md says that a CI job which hangs ends by itself; no part and no connection changed.
- Still holds: the server also remembers when an agent began with its step and how long the ones before took (src/server/run.rs), in its memory like the rest of a run; no part and no connection was added.
- Still holds: a second update asked for while one runs waits for it (`UPDATE` in src/server/update.rs), and the page that asked goes on once the new version answers; no part and no connection was added.
- Still holds: the door takes what nobody sees out of a guest's name, so that it cannot look like somebody else's, and `check` takes it that nobody knows yet what the project is; no part and no connection was added.
- Still holds: no part and no connection was added; `forgot` reads the files it read and the page searches the data it has.
- Still holds: only the page's own looks and the words of two skills changed; no part and no connection was added.
- Still holds: only imports changed; no part and no connection was added.
- Still holds: only which steps a commit names and the size limit changed; no part and no connection was added.
- Still holds: only how the page's font is made changed in CONTRIBUTING.md; no part and no connection was added.
- Still holds: a skill goes on record at the moment its call came back, a report says which checkout it is from where that is not the first, and when the reports are shortened each agent keeps the end of its last work, and the beginning, the step and the skills of the one it is on (src/activity.rs); no part and no connection was added.
- Still holds: for a suggested stack the agent reads the newest catalog from GitHub, the connection docs/architecture.md already draws, and the copy packed with nomiss where that does not answer; no part and no connection was added.
- Still holds: the watcher tells the page's own writes from an agent's by the file the server left, and looks at the map with the lock a write for the page holds (src/server/watch.rs, src/server/actions.rs, src/server/undo.rs); no part and no connection was added.
- Still holds: the System page is drawn in the browser from the step files the page has already; nothing new runs, listens or is asked.

---
status: done
by: claude
guidance: 1
---

## Decision

A release that breaks something public raises the second number of the version while nomiss is at 0.x, the first one after that.

- Public: the commands and their options, the exit codes (`check` exits 1 on anything missed, 2 when it could not run), the names in the `--json` output, the map file format in FORMAT.md, the environment variables docs/usage.md lists and the Action's inputs.
- Breaking: one of these goes, is renamed or means something else, a default changes, something optional becomes required, a map that read before no longer does, or a system is dropped. Adding is not breaking.
- Such a release says so first in its changelog section, with what to do instead. Where both can work, the old way stays for at least one release and says what replaces it.
- Fixes go into the latest release only, as SECURITY.md says.
- Private, and free to change in any release: the text for people, the page, `nomiss data`, an environment variable docs/usage.md does not list, and the Rust code, which is not a library.
- CONTRIBUTING.md publishes all of this under What stays stable, and docs/usage.md links to it beside `--json`.

## For now

- A breaking release raises the second number while nomiss is at 0.x, the first one after that. Could be: go to 1.0 now, so that a break always raises the first number; no promise about versions before 1.0
- A changed default or a dropped system counts as breaking too, not only something removed or renamed. Could be: only what is removed, renamed or means something else
- The old way keeps working for at least one release before it goes, where both can work. Could be: remove at once in the breaking release; keep it until the next first number
- What a system is made of is plain lines under four headings of a step file (Parts, Needs, Remembers, Belongs), which the page draws and a person can change by hand; a map without them reads as before. Could be: a diagram language inside the step; a file of its own beside the steps; fields in the step's head

## Rationale

Agents, scripts and CI run nomiss with nobody watching, so a break has to show in the number they pin. At 0.x the second number is where package managers expect it: npm's `^0.3.1` takes 0.3.2 and not 0.4.0.

Turned down:

- 1.0 now: it says the interface has settled, and options are still being added with each release.
- No promise before 1.0: allowed by the usual rules, but docs/usage.md already has people run nomiss in their CI.
- Making the page, its data and the Rust code public too: each redesign would then be a break, for users nobody has seen.
- Removing the old way in the release that brings the new: a script nobody watches would fail with no warning.

What would reopen this: a release after which nothing public had to change for a long while, which is when 1.0 is due.

## Evidence

- FORMAT.md
- CONTRIBUTING.md
- docs/usage.md
- tests/cli.rs
- Holds: Every exported symbol, command and flag is documented as public or marked private. Checked: `nomiss --help` lists every command and option the parser takes (src/cli/args.rs against HELP in src/cli/mod.rs); docs/usage.md lists the exit codes and the environment variables; CONTRIBUTING.md marks `nomiss data`, unlisted environment variables (`NOMISS_FROM_THE_MAP`, src/server/programs.rs) and the whole Rust crate as private.
- Holds: The versioning rule and the definition of breaking are published with the project. Checked: read What stays stable in CONTRIBUTING.md: both are there, with which versions get fixes, and docs/usage.md links to it. The names tests of v0.3.0 and v0.3.1 against today's show names added and none gone, so 0.3.2 may keep its number.
- Holds: CI fails when a public signature or output format changes without a breaking version. Checked: `cargo test --test cli names` compares the commands, options, Action inputs, environment variables and the names in every `--json` output with written lists; renaming one in `self check --json` and one in install.sh made it fail. ci.yml runs it on every push. It fails on any change to a name, whatever the version, so whoever changes the list picks the number; a changed default or meaning is left to review.

## Notes

- New commands `forgot` and `prove`, with `--run`: public like the others, in the help, the docs and the names test (tests/cli.rs).
- Still holds: `auto` in map/MAP.md means the same as before; `nomiss init` writes it into new maps, and with no such line agents ask.
- Still holds: docs/usage.md gained lines on sharing, sounds and ties; no command, option, exit code, name in `--json` or line of a map changed.
- Still holds: exports in other languages are of the page, which is private; no command, option, exit code, name in `--json` or line of a map changed.
- Still holds: docs/usage.md says how long the first link of a shared map can take and until when one lasts; no command, option, exit code, name in `--json` or line of a map changed.
- Still holds for 0.3.3: the new version number, in Cargo.toml and in the workflow example of docs/usage.md.
- Still holds: docs/usage.md gained the Idea page; no command, option, exit code, name in `--json` or line of a map changed.
- Still holds: docs/usage.md says that the parts of a step fold, that its last task closes it and what the two new switches do; no command, option, exit code, name in `--json` or line of a map changed.
- New line of a map: `unsure`, what nobody knows yet of its types, features and situation (FORMAT.md). It is optional, and 0.3.3 passes over it, so nothing breaks; `nomiss scan` prints it in the line an agent fills in. No command, option, exit code or name in `--json` changed.
- Still holds: `forgot` says one thing more in its text for people, and two steps have another title (Technology stack, Analytics events) with the id they had. No command, option, exit code, name in `--json` or line of a map changed.
- Still holds: JSON is written by nomiss's own `json!` with the same names in the same order; no command, option, exit code, name in `--json` or line of a map changed.
- Still holds: a commit and the end of a piece of work name fewer steps, which is text for people, and the size limit in CONTRIBUTING.md came down. No command, option, exit code, name in `--json` or line of a map changed.
- Still holds: the blueprint has one step more, 01-idea/hard-to-copy, and docs/usage.md counts it. For a map that is there it is new, so `nomiss check` asks for it where strangers use the product or it earns money, as with every step that was added before. No command, option, exit code, name in `--json` or line of a map changed.
- Still holds: `nomiss working` prints more for the stack step of a project with nothing built, which is text for people, `nomiss skill stack` prints one file more, and the page has one offer more. No command, option, exit code, name in `--json` or line of a map changed.
- Still holds: the page asks in a window where it asked in a card, and docs/usage.md says so. No command, option, exit code, name in `--json` or line of a map changed.

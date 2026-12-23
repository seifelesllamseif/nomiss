---
status: in-progress
guidance: 1
---

## Decision

Public: the commands and their options, the exit codes (`check` exits 1 on anything missed, 2 when it could not run), the names in the `--json` output, the map file format in FORMAT.md, the environment variables and the Action's inputs. Breaking is any of these going, or meaning something else. Everything else may change in any release: the text for people, the page, `nomiss data`, and the Rust code, which is not a library. CONTRIBUTING.md says so under What stays stable.

## Tasks

- [ ] Confirm with the user the rule for versions: a release that breaks one of these raises the second number while nomiss is at 0.x, the first one after that, and says so first in its changelog.

## Evidence

- FORMAT.md
- CONTRIBUTING.md
- tests/cli.rs
- Holds: Every exported symbol, command and flag is documented as public or marked private. Checked: `nomiss --help` lists every command and option the parser takes (src/cli/args.rs against HELP in src/cli/mod.rs), docs/usage.md the environment variables and exit codes; CONTRIBUTING.md marks `nomiss data` and the whole Rust crate as private.
- Holds: CI fails when a public signature or output format changes without a breaking version. Checked: `commands_options_and_inputs_keep_their_names` and `the_json_keeps_its_names` (tests/cli.rs) compare each name in the help, the Action's inputs and `check --json` with a written list, and the exit codes are asserted in tests/cli.rs; ci.yml runs them on every push. The JSON of `self check` and `name`, which need the network, is not compared.

## Notes

- New commands `forgot` and `prove`, with `--run`: public like the others, in the help, the docs and the names test (tests/cli.rs).

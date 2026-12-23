---
status: in-progress
guidance: 2
---

## Decision

README for the first minute, `docs/usage.md` and `docs/install.md` for the commands, `docs/architecture.md` for how the parts connect, FORMAT.md for the file format, CONTRIBUTING.md and AGENTS.md for changes, CHANGELOG.md per release, a catalog README. The blueprint `version` is bumped only when guidance changes a decision already recorded in a project.

## Tasks

- Someone new, or a fresh machine, gets the project running from the README alone: no record of anyone following README.md's Quick start (install, `nomiss init`, `nomiss serve`) on a fresh machine. The closest proof, release.yml's verify job (lines 147-167), only runs `--version` after installing, and whether it passed for the last release cannot be seen from the repository.
- Every variable the code reads is in an example env file with a description: there is no example env file. The code reads NOMISS_PORT (src/cli/args.rs:32), NO_COLOR (src/cli/mod.rs:46), HOME/USERPROFILE (src/helpers/path.rs:21), NOMISS_INSTALL_DIR and NOMISS_VERSION (packaging/install.sh:5,25; install.ps1:6) and NOMISS_PROJECT (ui/vite.config.ts). Only NOMISS_PORT (docs/usage.md, Seeing the map, live) and NOMISS_INSTALL_DIR (docs/install.md:96) are described anywhere; NO_COLOR, NOMISS_VERSION and NOMISS_PROJECT are not.
- The README's deploy section matches how production is actually deployed: README.md has no deploy or release section, and no doc says how a release goes out (push a `v*` tag matching Cargo.toml, which runs release.yml: build five targets, GitHub release, npm, Homebrew tap and bottles, verify).

## Evidence

- README.md
- docs/install.md
- FORMAT.md
- CONTRIBUTING.md
- catalog/README.md
- Holds: The README links the one place for each kind of document that is not code. Checked: README.md lines 86-99 link docs/usage.md (commands), docs/install.md (install), FORMAT.md (file format), catalog/README.md, docs/prior-art.md, docs/architecture.md, CHANGELOG.md, CONTRIBUTING.md (which links AGENTS.md), CODE_OF_CONDUCT.md, SECURITY.md and LICENSE; every page in docs/ (architecture.md, install.md, prior-art.md, usage.md) is among them.

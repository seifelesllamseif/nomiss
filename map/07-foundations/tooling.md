---
status: in-progress
guidance: 1
---

## Decision

Cargo, an npm build in `ui/` whose output `ui/dist/view.html` is committed, `npm run check` there to open the page in Chrome, `tests/agent/run.sh` for the skill, and packaging scripts. Dependabot is on for crates, actions and the viewer.

## Tasks

- Every command CI runs is a committed script a developer can run locally: cargo clippy, cargo test and packaging/install.ps1 can, but much of CI is inline shell in the YAML: release.yml's tar packaging, checksums, release-notes awk and `gh release create`, the tap update, bottle build and bottle merge, and the verify loop; ci.yml's `action` job setup; action.yml's check step.

## Evidence

- ui/package.json
- tests/agent/run.sh
- .github/dependabot.yml
- Holds: No script that writes to a shared database or deploys runs without an explicit target. Checked: no database; packaging/npm/publish.sh and packaging/homebrew/formula.sh stop under `set -u` without their version and dist or checksums arguments, publish.sh skips a version already on npm, formula.sh only prints, and release.yml names the tap explicitly (git@github.com:seifelesllamseif/homebrew-tap.git).
